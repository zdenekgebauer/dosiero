import Connector from "../src/Connector";
import {Events} from "../src/Events";
import {FileData} from "../src/FileData";
import {Dosiero} from "../src/Dosiero";
import Upload from "../src/Upload";

describe("ConnectorUpload", () => {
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
            abort: jest.fn(),
            upload: {
                onload: jest.fn(),
                onloadstart: jest.fn(),
                onloadend: jest.fn(),
                onerror: jest.fn(),
                onabort: jest.fn(),
                ontimeout: jest.fn(),
                onprogress: jest.fn(),
                addEventListener: jest.fn(),
                removeEventListener: jest.fn(),
                dispatchEvent: jest.fn(),
            },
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

        dosieroMock.document.addEventListener(Events.UPLOAD_ERROR, spyError);

        const connector = new Connector(dosieroMock, "https://localhost/"),
            file = new File(["dummy"], "dummy.txt", {type: "text/plain"}),
            upload = new Upload(file);
        connector.upload("local", "/", upload).catch(() => {});
        (xhrMock.upload?.ontimeout as EventListener)(new Event(""));

        expect.assertions(1);
        expect(spyError).toHaveBeenCalled();
    });

    it("should trigger event invalid request", () => {
        const xhrMock = createXHRMock(JSON.stringify({msg: "invalid request"}), 400),
            dosieroMock = createDosieroMock(),
            spyError = jest.fn();

        dosieroMock.document.addEventListener(Events.UPLOAD_ERROR, spyError);

        const connector = new Connector(dosieroMock, "https://localhost/"),
            file = new File(["dummy"], "dummy.txt", {type: "text/plain"}),
            upload = new Upload(file);
        connector.upload("local", "/", upload).catch(() => {});
        (xhrMock.upload?.onerror as EventListener)(new Event(""));

        expect(spyError).toHaveBeenCalled();
    });

    it("must trigger event after upload file", () => {
        const expectFiles = [
                {
                    name: "dummy.txt",
                    type: FileData.TYPE_FILE,
                    size: 1234,
                    modified: new Date("2021-10-20T12:14:15.000Z"),
                    url: "https://localhost/files/dummy.txt",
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
            spyLoad = jest.fn();

        dosieroMock.document.addEventListener(Events.UPLOAD_END, spyLoad);

        const connector = new Connector(dosieroMock, "https://localhost/"),
            file = new File(["dummy"], "dummy.txt", {type: "text/plain"}),
            upload = new Upload(file);
        connector.upload("local", "/", upload);
        (xhrMock.upload?.onload as EventListener)(new Event(""));

        expect(xhrMock.open).toHaveBeenCalledWith(
            "POST",
            "https://localhost/?action=upload&storage=local&path=%2F",
            true,
        );
        const expectFormData = new FormData();
        expectFormData.append("file", file);
        expect(xhrMock.send).toHaveBeenCalledWith(expectFormData);
        expect(spyLoad).toHaveBeenCalled();
        expect(spyLoad.mock.calls[0][0].detail.upload).toEqual(upload);
    });

    it("should abort upload", () => {
        const dosieroMock = createDosieroMock(),
            spyAbort = jest.fn();

        dosieroMock.document.addEventListener(Events.UPLOAD_ABORT, spyAbort);

        const connector = new Connector(dosieroMock, "https://localhost/"),
            file = new File(["dummy"], "dummy.txt", {type: "text/plain"}),
            upload = new Upload(file);
        connector.upload("local", "/", upload);
        connector.uploadAbort(upload.uploadId);
    });

    it("should emmit upload progress event", () => {
        const xhrMock = createXHRMock(JSON.stringify({})),
            dosieroMock = createDosieroMock(),
            spyLoad = jest.fn();

        dosieroMock.document.addEventListener(Events.UPLOAD_PROGRESS, spyLoad);

        const connector = new Connector(dosieroMock, "https://localhost/"),
            file = new File(["dummy"], "dummy.txt", {type: "text/plain"}),
            upload = new Upload(file);
        connector.upload("local", "/", upload);
        (xhrMock.upload?.onprogress as EventListener)(new ProgressEvent("progress", {loaded: 1024, total: 2048}));

        expect(spyLoad).toHaveBeenCalled();
        expect(spyLoad.mock.calls[0][0].detail.loaded).toEqual(1024);
    });
});
