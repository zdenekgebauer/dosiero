import {Dosiero} from "../src/Dosiero";
import DialogUpload from "../src/DialogUpload";
import {Events} from "../src/Events";

describe("DialogUpload", () => {
    const dosieroMock = <Dosiero>{
        document: document,
        translate(token: string): string {
            return token;
        },
    };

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
        const upload1 = spyUploadStart.mock.calls[0][0].detail;
        const upload2 = spyUploadStart.mock.calls[1][0].detail;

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
        const upload1 = spyUploadStart.mock.calls[0][0].detail;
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
        const upload1 = spyUploadStart.mock.calls[0][0].detail;
        const buttonClose = document.querySelector('.dsr-dialog-footer button[type="reset"]') as HTMLButtonElement;
        const tdResult = document.querySelector('.dsr-dialog-body [data-col="result"]') as HTMLTableCellElement;

        upload1.resolved = true;
        dosieroMock.document.dispatchEvent(new CustomEvent(Events.UPLOAD_ERROR, {detail: {upload: upload1}}));
        expect(tdResult.innerText).toEqual("error");

        expect(buttonClose.innerText).toEqual("buttonClose");
        expect(spyUploadResolved).toHaveBeenCalled();
        buttonClose.dispatchEvent(new MouseEvent("click"));
    });
});
