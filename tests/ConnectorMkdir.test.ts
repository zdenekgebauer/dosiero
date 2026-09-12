import Connector from "../src/Connector";
import {Events} from "../src/Events";
import {Dosiero} from "../src/Dosiero";
import {FileData} from "../src/FileData";

describe("ConnectorMkDir", () => {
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

    it("should trigger event about connection timeout", () => {
        const xhrMock = createXHRMock(""),
            dosieroMock = createDosieroMock(),
            spyError = jest.fn();

        dosieroMock.document.addEventListener(Events.CONNECTION_ERROR, spyError);

        const connector = new Connector(dosieroMock, "https://localhost/");
        connector.mkdir("local", "/", "new-folder").catch(() => {});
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
        const pending = connector.mkdir("local", "/", "new-folder").catch(() => {});
        (xhrMock.onreadystatechange as EventListener)(new Event(""));
        await pending;

        expect(spyError).toHaveBeenCalled();
        expect(spyError.mock.calls[0][0].detail).toEqual("invalid request");
    });

    it("should trigger event after make directory", async () => {
        const expectFiles = [
                {
                    name: "file1.txt",
                    type: FileData.TYPE_FILE,
                    size: 1234,
                    modified: new Date("2021-10-20T12:14:15.000Z"),
                    url: "https://localhost/files/file1.txt",
                    width: null,
                    height: null,
                    thumbnail: null,
                },
                {
                    name: "new-folder",
                    type: "dir",
                    size: null,
                    modified: null,
                    url: "https://localhost/files/new-folder",
                    width: null,
                    height: null,
                    thumbnail: null,
                },
            ],
            expectStorage = {
                name: "Local",
                read_only: false,
                folders: [],
            },
            xhrMock = createXHRMock(JSON.stringify({files: expectFiles, storage: expectStorage})),
            dosieroMock = createDosieroMock(),
            spyLoad = jest.fn(),
            spyLoadStorage = jest.fn();
        dosieroMock.document.addEventListener(Events.FILES_LOADED, spyLoad);
        dosieroMock.document.addEventListener(Events.STORAGE_SINGLE_LOADED, spyLoadStorage);

        const connector = new Connector(dosieroMock, "https://localhost/");
        const pending = connector.mkdir("local", "/", "new-folder");
        (xhrMock.onreadystatechange as EventListener)(new Event(""));
        await pending;

        expect(xhrMock.open).toHaveBeenCalledWith(
            "POST",
            "https://localhost/?action=mkdir&storage=local&path=%2F",
            true,
        );
        const expectFormData = new FormData();
        expectFormData.append("folder", "new-folder");
        expect(xhrMock.send).toHaveBeenCalledWith(expectFormData);
        expect(spyLoad).toHaveBeenCalled();
        expect(spyLoad.mock.calls[0][0].detail).toEqual(expectFiles);
        expect(spyLoadStorage).toHaveBeenCalled();
        expect(spyLoadStorage.mock.calls[0][0].detail).toMatchObject(expectStorage);
    });

    it("should not trigger storage event if response has no storage", async () => {
        const xhrMock = createXHRMock(JSON.stringify({files: []})),
            dosieroMock = createDosieroMock(),
            spyLoad = jest.fn(),
            spyLoadStorage = jest.fn();
        dosieroMock.document.addEventListener(Events.FILES_LOADED, spyLoad);
        dosieroMock.document.addEventListener(Events.STORAGE_SINGLE_LOADED, spyLoadStorage);

        const connector = new Connector(dosieroMock, "https://localhost/");
        const pending = connector.mkdir("local", "/", "new-folder");
        (xhrMock.onreadystatechange as EventListener)(new Event(""));
        await pending;

        expect(spyLoad).toHaveBeenCalled();
        expect(spyLoadStorage).not.toHaveBeenCalled();
    });
});
