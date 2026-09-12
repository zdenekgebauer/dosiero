import Connector from "../src/Connector";
import {Events} from "../src/Events";
import {Dosiero} from "../src/Dosiero";
import {FileData} from "../src/FileData";

describe("ConnectorFiles", () => {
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
        connector.loadFiles("local").catch(() => {});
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
        const pending = connector.loadFiles("local").catch(() => {});
        (xhrMock.onreadystatechange as EventListener)(new Event(""));
        await pending;

        expect.assertions(2);
        expect(spyError).toHaveBeenCalled();
        expect(spyError.mock.calls[0][0].detail).toEqual("invalid request");
    });

    it("should trigger event after load files", async () => {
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
                    name: "subfolder",
                    type: FileData.TYPE_DIR,
                    size: null,
                    modified: null,
                    url: "https://localhost/files/subfolder",
                    width: null,
                    height: null,
                    thumbnail: null,
                },
                {
                    name: "image2.jpg",
                    type: FileData.TYPE_FILE,
                    size: 78978,
                    modified: new Date("2020-01-12T00:01:10.000Z"),
                    url: "https://localhost/files/image2.jpg",
                    width: 255,
                    height: 128,
                    thumbnail: "data:image/jpg...",
                },
            ],
            xhrMock = createXHRMock(JSON.stringify({files: expectFiles})),
            dosieroMock = createDosieroMock(),
            spyLoad = jest.fn();
        dosieroMock.document.addEventListener(Events.FILES_LOADED, spyLoad);

        const connector = new Connector(dosieroMock, "https://localhost/");
        const pending = connector.loadFiles("local", "/");
        (xhrMock.onreadystatechange as EventListener)(new Event(""));
        await pending;

        expect(xhrMock.open).toHaveBeenCalledWith(
            "GET",
            "https://localhost/?action=files&storage=local&path=%2F",
            true,
        );
        expect(spyLoad).toHaveBeenCalled();
        expect(spyLoad.mock.calls[0][0].detail).toEqual(expectFiles);
    });

    it("should force reload files", async () => {
        const expectFiles = [
                {
                    name: "file1.txt",
                    type: "file",
                    size: 1234,
                    modified: new Date("2021-10-20T12:14:15.000Z"),
                    url: "https://localhost/files/file1.txt",
                    width: null,
                    height: null,
                    thumbnail: null,
                },
            ],
            xhrMock = createXHRMock(JSON.stringify({files: expectFiles})),
            dosieroMock = createDosieroMock(),
            connector = new Connector(dosieroMock, "https://localhost/");
        const pending = connector.loadFiles("local", "/", true);
        (xhrMock.onreadystatechange as EventListener)(new Event(""));
        await pending;

        expect(xhrMock.open).toHaveBeenCalledWith(
            "GET",
            "https://localhost/?action=files-reload&storage=local&path=%2F",
            true,
        );
    });
});
