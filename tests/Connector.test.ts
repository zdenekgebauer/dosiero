import Connector from "../src/Connector";
import {Events} from "../src/Events";
import {Dosiero} from "../src/Dosiero";
import {FileData} from "../src/FileData";
import Upload from "../src/Upload";

describe("Connector", () => {
    const oldXMLHttpRequest = window.XMLHttpRequest;

    afterEach(() => {
        window.XMLHttpRequest = oldXMLHttpRequest;
    });

    const createXHRMock = (response: string, status: number = 200) => {
        const xhrMock: Partial<XMLHttpRequest> = {
            open: jest.fn(),
            send: jest.fn(),
            onreadystatechange: jest.fn(),
            setRequestHeader: jest.fn(),
            /* upload() attaches its progress handlers here before it opens the request */
            upload: {} as XMLHttpRequestUpload,
            readyState: 4,
            status: status,
            response: response,
        };
        jest.spyOn(window, "XMLHttpRequest").mockImplementation(() => xhrMock as XMLHttpRequest);
        return xhrMock;
    };

    const createDosieroMock = () => {
        const dosieroMock: Dosiero = <Dosiero>{
            document: document,
        };
        return dosieroMock;
    };

    describe("protocol header", () => {
        /* the header is what makes a browser preflight a cross-origin request, so a request that
           left without it would be indistinguishable from a form someone else submitted */
        it("goes out with every request", () => {
            const xhrMock = createXHRMock("{}"),
                connector = new Connector(createDosieroMock(), "https://localhost/"),
                file = new FileData("file.txt", "https://localhost/file.txt", FileData.TYPE_FILE);

            /* all eight, because one method forgetting it would be a hole nothing else closes */
            connector.loadStorages().catch(() => {});
            connector.loadFiles("local").catch(() => {});
            connector.mkdir("local", "", "folder").catch(() => {});
            connector.rename("local", "", "old.txt", "new.txt").catch(() => {});
            connector.delete("local", "", [file]).catch(() => {});
            connector.copy("local", "", [file]).catch(() => {});
            connector.move("local", "", [file]).catch(() => {});
            connector.upload("local", "", new Upload(new File(["x"], "file.txt"))).catch(() => {});

            expect(xhrMock.setRequestHeader).toHaveBeenCalledTimes(8);
            expect(xhrMock.setRequestHeader).toHaveBeenCalledWith("X-Dosiero-Protocol", "1");
        });

        it("does not send credentials unless asked to", () => {
            const xhrMock = createXHRMock("{}"),
                connector = new Connector(createDosieroMock(), "https://localhost/");

            connector.loadStorages().catch(() => {});

            expect(xhrMock.withCredentials).toBeUndefined();
        });

        it("sends credentials when the option is on", () => {
            const xhrMock = createXHRMock("{}"),
                connector = new Connector(createDosieroMock(), "https://localhost/", true);

            connector.loadStorages().catch(() => {});

            expect(xhrMock.withCredentials).toBe(true);
        });
    });

    it("should trigger event about server error", async () => {
        const xhrMock = createXHRMock("Internal Server Error", 500),
            dosieroMock = createDosieroMock(),
            spyError = jest.fn();

        dosieroMock.document.addEventListener(Events.SERVER_ERROR, spyError);

        const connector = new Connector(dosieroMock, "https://localhost/");
        const pending = connector.loadStorages().catch(() => {});
        (xhrMock.onreadystatechange as EventListener)(new Event(""));
        await pending;
        expect(spyError).toHaveBeenCalled();
    });

    it("should trigger event about connection timeout", () => {
        const xhrMock = createXHRMock(""),
            dosieroMock = createDosieroMock(),
            spyError = jest.fn();

        dosieroMock.document.addEventListener(Events.CONNECTION_ERROR, spyError);

        const connector = new Connector(dosieroMock, "https://localhost/");
        connector.loadStorages().catch(() => {});
        (xhrMock.ontimeout as EventListener)(new Event(""));

        expect.assertions(1);
        expect(spyError).toHaveBeenCalled();
    });

    it("should trigger event invalid request", async () => {
        const xhrMock = createXHRMock(JSON.stringify({msg: "invalid request"}), 400),
            dosieroMock = createDosieroMock(),
            spyError = jest.fn();

        dosieroMock.document.addEventListener(Events.CONNECTION_ERROR, spyError);

        const connector = new Connector(dosieroMock, "https://localhost/");
        const pending = connector.loadStorages().catch(() => {});
        (xhrMock.onreadystatechange as EventListener)(new Event(""));
        await pending;

        expect.assertions(2);
        expect(spyError).toHaveBeenCalled();
        expect(spyError.mock.calls[0][0].detail).toEqual("invalid request");
    });

    it("should trigger event about invalid json", async () => {
        const xhrMock = createXHRMock("invalid json}", 200),
            dosieroMock = createDosieroMock(),
            spyError = jest.fn();

        dosieroMock.document.addEventListener(Events.SERVER_ERROR, spyError);

        const connector = new Connector(dosieroMock, "https://localhost/");
        const pending = connector.loadStorages().catch(() => {});
        (xhrMock.onreadystatechange as EventListener)(new Event(""));
        await pending;

        expect(spyError).toHaveBeenCalled();
        expect(spyError.mock.calls[0][0].detail).toEqual("invalid response from server");
    });

    it("should trigger event after load storages", async () => {
        const expectStorages = [
            {
                name: "Local",
                read_only: false,
                folders: [
                    {
                        name: "a",
                        path: "a",
                        folders: [
                            {
                                name: "aa",
                                path: "a/aa",
                                folders: [],
                            },
                        ],
                    },
                ],
            },
            {
                name: "Other",
                read_only: true,
                folders: [],
            },
        ];
        const xhrMock = createXHRMock(JSON.stringify({storages: expectStorages})),
            dosieroMock = createDosieroMock(),
            spyLoad = jest.fn();

        dosieroMock.document.addEventListener(Events.STORAGES_ALL_LOADED, spyLoad);

        const connector = new Connector(dosieroMock, "https://localhost/");
        const pending = connector.loadStorages();
        (xhrMock.onreadystatechange as EventListener)(new Event(""));
        await pending;

        expect(xhrMock.open).toHaveBeenCalledWith("GET", "https://localhost/?action=storages", true);
        expect(spyLoad).toHaveBeenCalled();
        expect(spyLoad.mock.calls[0][0].detail).toMatchObject(expectStorages);
    });

    describe("upload limits reported per storage", () => {
        const loadStorages = async (storages: unknown[]) => {
            const xhrMock = createXHRMock(JSON.stringify({storages: storages})),
                dosieroMock = createDosieroMock(),
                spyLoad = jest.fn();

            dosieroMock.document.addEventListener(Events.STORAGES_ALL_LOADED, spyLoad);
            const pending = new Connector(dosieroMock, "https://localhost/").loadStorages();
            (xhrMock.onreadystatechange as EventListener)(new Event(""));
            await pending;

            return spyLoad.mock.calls[0][0].detail[0];
        };

        it("carries the limits through to the model", async () => {
            const storage = await loadStorages([
                {name: "Local", read_only: false, max_file_size: 5242880, allowed_extensions: ["jpg", "png"]},
            ]);

            expect(storage.maxFileSize).toBe(5242880);
            expect(storage.allowedExtensions).toEqual(["jpg", "png"]);
        });

        /* a connector older than 1.0 sends neither field, and that has to mean "no limit stated"
           rather than "nothing may be uploaded" */
        it("treats missing fields as no limit, not as a total ban", async () => {
            const storage = await loadStorages([{name: "Local", read_only: false}]);

            expect(storage.maxFileSize).toBe(0);
            expect(storage.allowedExtensions).toEqual([]);
            expect(storage.rejectionReason(new File(["x"], "anything.xyz"))).toBe("");
        });
    });

    describe("endpoint url", () => {
        /* the action used to be appended with a bare "?", so an endpoint that already carried
           parameters produced /api?tenant=1?action=files and the action was never a parameter */
        it("keeps parameters the endpoint already carries", () => {
            const xhrMock = createXHRMock("{}"),
                connector = new Connector(createDosieroMock(), "https://localhost/api?tenant=1");
            connector.loadFiles("local", "sub").catch(() => {});

            const url = new URL((xhrMock.open as jest.Mock).mock.calls[0][1]);
            expect(url.searchParams.get("tenant")).toBe("1");
            expect(url.searchParams.get("action")).toBe("files");
            expect(url.searchParams.get("storage")).toBe("local");
            expect(url.searchParams.get("path")).toBe("sub");
        });

        /* a fragment is never sent to the server, so parameters placed after it would be lost */
        it("drops a fragment instead of building the url around it", () => {
            const xhrMock = createXHRMock("{}"),
                connector = new Connector(createDosieroMock(), "https://localhost/api#editor");
            connector.loadStorages().catch(() => {});

            const url = (xhrMock.open as jest.Mock).mock.calls[0][1];
            expect(url).not.toContain("#");
            expect(new URL(url).searchParams.get("action")).toBe("storages");
        });

        it("replaces an action the endpoint already carried", () => {
            const xhrMock = createXHRMock("{}"),
                connector = new Connector(createDosieroMock(), "https://localhost/api?action=other");
            connector.loadStorages().catch(() => {});

            expect(new URL((xhrMock.open as jest.Mock).mock.calls[0][1]).searchParams.getAll("action")).toEqual([
                "storages",
            ]);
        });
    });

    describe("request lifecycle", () => {
        /* every method registered ontimeout while xhr.timeout stayed at its default of 0, so the
           handler was unreachable and an unanswered request hung for good */
        it("sets a timeout, so an unanswered request cannot hang forever", () => {
            const xhrMock = createXHRMock("{}"),
                connector = new Connector(createDosieroMock(), "https://localhost/");
            connector.loadStorages().catch(() => {});

            expect(xhrMock.timeout).toBe(Connector.DEFAULT_TIMEOUT);
        });

        it("takes a timeout of its own", () => {
            const xhrMock = createXHRMock("{}"),
                connector = new Connector(createDosieroMock(), "https://localhost/", false, 1234);
            connector.loadStorages().catch(() => {});

            expect(xhrMock.timeout).toBe(1234);
        });

        /* valid json of the wrong shape used to reach toFiles(), where the TypeError escaped the
           promise executor - the request never settled and the manager waited on it forever */
        it.each([
            ['{"files":{}}', "files as an object"],
            ['{"storages":"none"}', "storages as a string"],
            ['{"files":[],"storage":"local"}', "storage as a string"],
            ["[]", "a bare array"],
            ["null", "null"],
        ])("rejects %s (%s) instead of throwing out of the promise", async (response: string) => {
            const xhrMock = createXHRMock(response),
                dosieroMock = createDosieroMock(),
                spyError = jest.fn();
            dosieroMock.document.addEventListener(Events.SERVER_ERROR, spyError);

            const connector = new Connector(dosieroMock, "https://localhost/"),
                pending = connector.loadFiles("local");
            (xhrMock.onreadystatechange as EventListener)(new Event(""));

            await expect(pending).rejects.toThrow();
            expect(spyError).toHaveBeenCalled();
        });

        /* status 0 is a request that never got an answer; reporting it as an invalid response sent
           the user looking at the server rather than at the connection */
        it("tells a failed connection apart from a bad response", async () => {
            const xhrMock = createXHRMock("", 0),
                dosieroMock = createDosieroMock(),
                spyConnection = jest.fn();
            dosieroMock.document.addEventListener(Events.CONNECTION_ERROR, spyConnection);

            const connector = new Connector(dosieroMock, "https://localhost/"),
                pending = connector.loadStorages();
            (xhrMock.onreadystatechange as EventListener)(new Event(""));

            await expect(pending).rejects.toThrow();
            expect(spyConnection.mock.calls[0][0].detail).toBe("connection failed");
        });
    });

    describe("out of order responses", () => {
        /* two folders asked for in a row can answer in the opposite order. The older listing used to
           win, leaving the files of folder A on screen while the manager stood in folder B - and the
           next operation was then aimed at a name that is not in B. */
        it("drops a listing that is no longer the one asked for", async () => {
            const dosieroMock = createDosieroMock(),
                spyLoad = jest.fn();
            dosieroMock.document.addEventListener(Events.FILES_LOADED, spyLoad);

            const first: Partial<XMLHttpRequest> = {
                    open: jest.fn(),
                    send: jest.fn(),
                    setRequestHeader: jest.fn(),
                    readyState: 4,
                    status: 200,
                    response: JSON.stringify({files: [{name: "from-a.txt", type: "file"}]}),
                },
                second: Partial<XMLHttpRequest> = {
                    open: jest.fn(),
                    send: jest.fn(),
                    setRequestHeader: jest.fn(),
                    readyState: 4,
                    status: 200,
                    response: JSON.stringify({files: [{name: "from-b.txt", type: "file"}]}),
                };
            const queue = [first, second];
            jest.spyOn(window, "XMLHttpRequest").mockImplementation(() => queue.shift() as XMLHttpRequest);

            const connector = new Connector(dosieroMock, "https://localhost/"),
                pendingA = connector.loadFiles("local", "a"),
                pendingB = connector.loadFiles("local", "b");

            /* b answers first, a afterwards - the order the network happened to produce */
            (second.onreadystatechange as EventListener)(new Event(""));
            await pendingB;
            (first.onreadystatechange as EventListener)(new Event(""));
            await pendingA;

            expect(spyLoad).toHaveBeenCalledTimes(1);
            expect(spyLoad.mock.calls[0][0].detail[0].name).toBe("from-b.txt");
        });
    });
});
