import {Dosiero} from "../src/Dosiero";
import DialogUpload from "../src/DialogUpload";
import {Events} from "../src/Events";
import Storage from "../src/Storage";

describe("DialogUpload", () => {
    let storageInfo: Storage | null = null;

    const dosieroMock = <Dosiero>{
        document: document,
        translate(token: string): string {
            return token;
        },
        currentStorageInfo(): Storage | null {
            return storageInfo;
        },
    };

    const fileListOf = (...files: File[]): FileList =>
        <FileList>{
            ...files,
            length: files.length,
            item: (index: number) => files[index],
            [Symbol.iterator]: function* () {
                yield* files;
            },
        };

    beforeEach(() => {
        storageInfo = null;
        document.body.innerHTML = "";
    });

    test("process upload", () => {
        const file = new File(["dummy"], "dummy.txt", {type: "text/plain"});
        const file2 = new File(["dummy2"], "dummy2.jpg", {type: "image/jpeg"});
        const fileList = <FileList>{
            0: file,
            1: file2,
            length: 2,
            item: (index: number) => [file, file2][index],
            [Symbol.iterator]: function* () {
                yield file;
                yield file2;
            },
        };
        const spyUploadStart = jest.fn();
        dosieroMock.document.addEventListener(Events.UPLOAD_START, spyUploadStart);
        const spyUploadResolved = jest.fn();
        dosieroMock.document.addEventListener(Events.UPLOAD_RESOLVED, spyUploadResolved);

        new DialogUpload(dosieroMock, fileList);
        expect(spyUploadStart).toHaveBeenCalled();
        const upload1 = spyUploadStart.mock.calls[0][0].detail.upload;
        const upload2 = spyUploadStart.mock.calls[1][0].detail.upload;

        const buttonClose = dosieroMock.document.querySelector(
            '.dsr-dialog-footer button[type="reset"]',
        ) as HTMLButtonElement;
        expect(buttonClose.innerText).toEqual("buttonUploadAbortAll");
        const trs = dosieroMock.document.querySelectorAll(".dsr-dialog-body tr");
        expect(trs.length).toEqual(2);

        const spanProgress = dosieroMock.document.querySelector(
            '[data-upload="' + upload1.uploadId + '"] span.dsr-upload-progress-value',
        ) as HTMLSpanElement;

        dosieroMock.document.dispatchEvent(
            new CustomEvent(Events.UPLOAD_PROGRESS, {
                detail: {
                    upload: upload1,
                    loaded: 1024,
                    total: 2048,
                },
            }),
        );

        expect(spanProgress.innerText).toEqual("50%");
        upload1.resolved = true;
        dosieroMock.document.dispatchEvent(
            new CustomEvent(Events.UPLOAD_END, {
                detail: {
                    upload: upload1,
                },
            }),
        );

        expect(spanProgress.innerText).toEqual("100%");
        upload2.resolved = true;
        dosieroMock.document.dispatchEvent(
            new CustomEvent(Events.UPLOAD_END, {
                detail: {
                    upload: upload2,
                },
            }),
        );
        expect(buttonClose.innerText).toEqual("buttonClose");
        expect(spyUploadResolved).toHaveBeenCalled();
        buttonClose.dispatchEvent(new MouseEvent("click"));
    });

    test("handle abort upload", () => {
        const file = new File(["dummy3"], "dummy3.txt", {type: "text/plain"});
        const fileList = <FileList>{
            0: file,
            length: 1,
            item: (_index: number) => file,
            [Symbol.iterator]: function* () {
                yield file;
            },
        };

        const spyUploadStart = jest.fn();
        dosieroMock.document.addEventListener(Events.UPLOAD_START, spyUploadStart);
        const spyUploadAbort = jest.fn();
        dosieroMock.document.addEventListener(Events.UPLOAD_ABORT, spyUploadAbort);
        const spyUploadResolved = jest.fn();
        dosieroMock.document.addEventListener(Events.UPLOAD_RESOLVED, spyUploadResolved);

        new DialogUpload(dosieroMock, fileList);
        expect(spyUploadStart).toHaveBeenCalled();
        const upload1 = spyUploadStart.mock.calls[0][0].detail.upload;
        const buttonClose = document.querySelector('.dsr-dialog-footer button[type="reset"]') as HTMLButtonElement;
        const tdResult = document.querySelector('.dsr-dialog-body [data-col="result"]') as HTMLTableCellElement;
        const buttonAbort = tdResult.querySelector("button") as HTMLButtonElement;
        buttonAbort.dispatchEvent(new MouseEvent("click"));

        upload1.resolved = true;

        expect(tdResult.innerText).toEqual("txtUploadAborted");
        expect(spyUploadAbort).toHaveBeenCalled();
        expect(spyUploadAbort.mock.calls[0][0].detail.upload.uploadId).toEqual(upload1.uploadId);

        buttonClose.dispatchEvent(new MouseEvent("click"));
    });

    test("handle error", () => {
        const file = new File(["dummy4"], "dummy4.txt", {type: "text/plain"});
        const fileList = <FileList>{
            0: file,
            length: 1,
            item: (_index: number) => file,
            [Symbol.iterator]: function* () {
                yield file;
            },
        };

        const spyUploadStart = jest.fn();
        dosieroMock.document.addEventListener(Events.UPLOAD_START, spyUploadStart);
        const spyUploadResolved = jest.fn();
        dosieroMock.document.addEventListener(Events.UPLOAD_RESOLVED, spyUploadResolved);

        new DialogUpload(dosieroMock, fileList);
        expect(spyUploadStart).toHaveBeenCalled();
        const upload1 = spyUploadStart.mock.calls[0][0].detail.upload;
        const buttonClose = document.querySelector('.dsr-dialog-footer button[type="reset"]') as HTMLButtonElement;
        const tdResult = document.querySelector('.dsr-dialog-body [data-col="result"]') as HTMLTableCellElement;

        upload1.resolved = true;
        dosieroMock.document.dispatchEvent(new CustomEvent(Events.UPLOAD_ERROR, {detail: {upload: upload1}}));
        expect(tdResult.innerText).toEqual("error");

        expect(buttonClose.innerText).toEqual("buttonClose");
        expect(spyUploadResolved).toHaveBeenCalled();
        buttonClose.dispatchEvent(new MouseEvent("click"));
    });

    /**
     * The server refuses the same file anyway, so a file that cannot pass is never sent - the point
     * of shipping the limits to the client is saving that transfer.
     */
    describe("limits reported by the server", () => {
        const started = (): jest.Mock => {
            const spy = jest.fn();
            dosieroMock.document.addEventListener(Events.UPLOAD_START, spy);
            return spy;
        };

        it("does not upload a file over the size limit", () => {
            storageInfo = new Storage("local", false, [], 4, []);
            const spy = started();

            new DialogUpload(dosieroMock, fileListOf(new File(["far too long"], "big.txt")));

            expect(spy).not.toHaveBeenCalled();
            expect(document.querySelector(".dsr-upload-rejected")).toBeTruthy();
            expect((document.querySelector('[data-col="result"]') as HTMLElement).innerText).toBe("txtUploadTooBig");
        });

        it("does not upload a file whose extension is not allowed", () => {
            storageInfo = new Storage("local", false, [], 0, ["jpg"]);
            const spy = started();

            new DialogUpload(dosieroMock, fileListOf(new File(["x"], "notes.txt")));

            expect(spy).not.toHaveBeenCalled();
            expect((document.querySelector('[data-col="result"]') as HTMLElement).innerText).toBe("txtUploadBadType");
        });

        it("uploads what the limits allow, and only that", () => {
            storageInfo = new Storage("local", false, [], 1024, ["txt"]);
            const spy = started();

            new DialogUpload(dosieroMock, fileListOf(new File(["x"], "notes.txt"), new File(["x"], "photo.jpg")));

            expect(spy).toHaveBeenCalledTimes(1);
            expect(spy.mock.calls[0][0].detail.upload.file.name).toBe("notes.txt");
        });

        it("shows the limits, so they are not discovered by being refused", () => {
            storageInfo = new Storage("local", false, [], 1024, ["jpg", "png"]);

            new DialogUpload(dosieroMock, fileListOf(new File(["x"], "photo.jpg")));

            const note = document.querySelector(".dsr-upload-limits") as HTMLElement;
            expect(note.innerText).toContain("jpg, png");
            expect(note.innerText).toContain("1.00 kB");
        });

        it("says nothing when the server states no limits", () => {
            storageInfo = new Storage("local", false, [], 0, []);

            new DialogUpload(dosieroMock, fileListOf(new File(["x"], "photo.jpg")));

            expect(document.querySelector(".dsr-upload-limits")).toBeNull();
        });

        /* an older connector sends neither field, and that must not mean "nothing is allowed" */
        it("uploads normally when the storage is not known yet", () => {
            storageInfo = null;
            const spy = started();

            new DialogUpload(dosieroMock, fileListOf(new File(["x"], "anything.xyz")));

            expect(spy).toHaveBeenCalledTimes(1);
        });
    });
});
