import {Dosiero} from "../src/Dosiero";
import Dialog from "../src/Dialog";

describe("Dialog", () => {
    const dosieroMock = <Dosiero>{
        document: document,
        translate(token: string): string {
            return token;
        },
    };

    test("create and destroy instance", () => {
        new Dialog(dosieroMock);

        const dialog = dosieroMock.document.querySelector(".dsr-dialog") as HTMLDivElement;
        expect(dialog).toBeTruthy();
        expect(dialog.querySelector(".dsr-dialog-header")).toBeTruthy();
        expect(dialog.querySelector(".dsr-dialog-body")).toBeTruthy();
        expect(dialog.querySelector(".dsr-dialog-footer")).toBeTruthy();

        const buttonClose = dialog.querySelector('.dsr-dialog-footer button[type="reset"]') as HTMLButtonElement;
        expect(buttonClose).toBeTruthy();
        expect(buttonClose.innerText).toEqual("buttonClose");

        buttonClose.dispatchEvent(new MouseEvent("click"));
        expect(dosieroMock.document.querySelector(".dsr-dialog")).toBeFalsy();
    });
});
