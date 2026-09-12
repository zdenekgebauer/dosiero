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

    const finishRequest = (xhrMock: Partial<XMLHttpRequest>) => {
        (xhrMock.onreadystatechange as EventListener)(new Event(""));
    };

    it("should trigger event about connection timeout", async () => {
        const xhrMock = createXHRMock(""),
            dosieroMock = createDosieroMock(),
            spyError = jest.fn();

        dosieroMock.document.addEventListener(Events.UPLOAD_ERROR, spyError);

        const connector = new Connector(dosieroMock, "https://localhost/"),
            file = new File(["dummy"], "dummy.txt", {type: "text/plain"}),
            upload = new Upload(file),
            pending = connector.upload("local", "/", upload);
        (xhrMock.ontimeout as EventListener)(new Event(""));

        await expect(pending).rejects.toThrow("timeout");
        expect(spyError).toHaveBeenCalled();
    });

    /* the refusal arrives as an http status on the response, not as a transfer error - firing
       xhr.upload.onerror by hand is what let the connector report a rejected upload as stored */
    it("should report a request the server refused", async () => {
        const xhrMock = createXHRMock(JSON.stringify({msg: "invalid request"}), 400),
            dosieroMock = createDosieroMock(),
            spyError = jest.fn(),
            spyEnd = jest.fn();

        dosieroMock.document.addEventListener(Events.UPLOAD_ERROR, spyError);
        dosieroMock.document.addEventListener(Events.UPLOAD_END, spyEnd);

        const connector = new Connector(dosieroMock, "https://localhost/"),
            file = new File(["dummy"], "dummy.txt", {type: "text/plain"}),
            upload = new Upload(file),
            pending = connector.upload("local", "/", upload);
        finishRequest(xhrMock);

        await expect(pending).rejects.toThrow();
        expect(spyError).toHaveBeenCalled();
        expect(spyEnd).not.toHaveBeenCalled();
    });

    it.each([400, 403, 413, 500])("reports http %i as a failed upload", async (status: number) => {
        const xhrMock = createXHRMock(JSON.stringify({msg: "nope"}), status),
            dosieroMock = createDosieroMock(),
            spyEnd = jest.fn();

        dosieroMock.document.addEventListener(Events.UPLOAD_END, spyEnd);

        const connector = new Connector(dosieroMock, "https://localhost/"),
            upload = new Upload(new File(["dummy"], "dummy.txt", {type: "text/plain"})),
            pending = connector.upload("local", "/", upload);
        finishRequest(xhrMock);

        await expect(pending).rejects.toThrow();
        expect(spyEnd).not.toHaveBeenCalled();
    });

    it("treats a body that is not json as a failed upload", async () => {
        const xhrMock = createXHRMock("<html>error</html>"),
            dosieroMock = createDosieroMock(),
            spyEnd = jest.fn();

        dosieroMock.document.addEventListener(Events.UPLOAD_END, spyEnd);

        const connector = new Connector(dosieroMock, "https://localhost/"),
            upload = new Upload(new File(["dummy"], "dummy.txt", {type: "text/plain"})),
            pending = connector.upload("local", "/", upload);
        finishRequest(xhrMock);

        await expect(pending).rejects.toThrow();
        expect(spyEnd).not.toHaveBeenCalled();
    });

    /* the whole body being on the wire says nothing about it having been stored, so the upload stays
       unresolved until the server answers */
    it("does not report success just because the body was sent", () => {
        const xhrMock = createXHRMock(JSON.stringify({files: []})),
            dosieroMock = createDosieroMock(),
            spyEnd = jest.fn();

        dosieroMock.document.addEventListener(Events.UPLOAD_END, spyEnd);

        const connector = new Connector(dosieroMock, "https://localhost/"),
            upload = new Upload(new File(["dummy"], "dummy.txt", {type: "text/plain"}));
        connector.upload("local", "/", upload).catch(() => {});
        (xhrMock.upload?.onprogress as EventListener)(new ProgressEvent("progress", {loaded: 2048, total: 2048}));

        expect(spyEnd).not.toHaveBeenCalled();
        expect(upload.resolved).toBe(false);
    });

    it("must trigger event after upload file", async () => {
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
            upload = new Upload(file),
            pending = connector.upload("local", "/", upload);
        finishRequest(xhrMock);
        await pending;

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

    /* the cancel button reached a map keyed by upload id with the whole Upload object, so it matched
       nothing and the transfer carried on while the dialog said it had been cancelled */
    it("should abort upload", async () => {
        const xhrMock = createXHRMock(""),
            dosieroMock = createDosieroMock(),
            spyError = jest.fn();

        dosieroMock.document.addEventListener(Events.UPLOAD_ERROR, spyError);

        const connector = new Connector(dosieroMock, "https://localhost/"),
            file = new File(["dummy"], "dummy.txt", {type: "text/plain"}),
            upload = new Upload(file),
            pending = connector.upload("local", "/", upload);
        connector.uploadAbort(upload.uploadId);

        expect(xhrMock.abort).toHaveBeenCalled();

        /* abort() drives the request to readyState 4 before the abort event, and a cancelled upload
           must not surface as a failure */
        Object.defineProperty(xhrMock, "status", {value: 0, configurable: true});
        finishRequest(xhrMock);

        await expect(pending).rejects.toThrow("aborted");
        expect(spyError).not.toHaveBeenCalled();
        expect(upload.resolved).toBe(true);
    });

    it("ignores an abort for an upload that already finished", async () => {
        const xhrMock = createXHRMock(JSON.stringify({files: []})),
            connector = new Connector(createDosieroMock(), "https://localhost/"),
            upload = new Upload(new File(["dummy"], "dummy.txt", {type: "text/plain"})),
            pending = connector.upload("local", "/", upload);
        finishRequest(xhrMock);
        await pending;

        connector.uploadAbort(upload.uploadId);

        expect(xhrMock.abort).not.toHaveBeenCalled();
    });

    it("aborts everything still running when the manager goes away", async () => {
        const xhrMock = createXHRMock(""),
            connector = new Connector(createDosieroMock(), "https://localhost/"),
            upload = new Upload(new File(["dummy"], "dummy.txt", {type: "text/plain"})),
            pending = connector.upload("local", "/", upload);

        connector.abortAll();

        expect(xhrMock.abort).toHaveBeenCalled();

        Object.defineProperty(xhrMock, "status", {value: 0, configurable: true});
        finishRequest(xhrMock);
        await expect(pending).rejects.toThrow("aborted");
    });

    it("should emmit upload progress event", () => {
        const xhrMock = createXHRMock(JSON.stringify({})),
            dosieroMock = createDosieroMock(),
            spyLoad = jest.fn();

        dosieroMock.document.addEventListener(Events.UPLOAD_PROGRESS, spyLoad);

        const connector = new Connector(dosieroMock, "https://localhost/"),
            file = new File(["dummy"], "dummy.txt", {type: "text/plain"}),
            upload = new Upload(file);
        connector.upload("local", "/", upload).catch(() => {});
        (xhrMock.upload?.onprogress as EventListener)(new ProgressEvent("progress", {loaded: 1024, total: 2048}));

        expect(spyLoad).toHaveBeenCalled();
        expect(spyLoad.mock.calls[0][0].detail.loaded).toEqual(1024);
    });
});
