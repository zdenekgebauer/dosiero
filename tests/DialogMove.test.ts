import {Dosiero} from "../src/Dosiero";
import {Events} from "../src/Events";
import DialogCopy from "../src/DialogCopy";
import Storage from "../src/Storage";
import StorageFolder from "../src/StorageFolder";

describe("DialogMove", () => {
    const dosieroMock = <Dosiero>{
        document: document,
        translate(token: string): string {
            return token;
        },
        currentStorage(): string {
            return "local";
        },
        getStorages(): Array<Storage> {
            return [new Storage("local", false, [new StorageFolder("folder", "folder", [])])];
        },
    };

    beforeEach(() => {
        document.body.innerHTML = "";
    });

    test("create instance", () => {
        new DialogCopy(dosieroMock, true);

        const liTarget = dosieroMock.document.querySelector(
            '.dsr-dialog-body li[data-storage="local"][data-path="folder"]',
        ) as HTMLInputElement;
        expect(liTarget).toBeTruthy();

        const button = dosieroMock.document.querySelector(
            '.dsr-dialog-footer button[type="submit"]',
        ) as HTMLButtonElement;
        expect(button).toBeTruthy();
        expect(button.innerText).toEqual("buttonMove");
        expect(button.disabled).toBeTruthy();
    });

    it("must trigger event on submit", () => {
        new DialogCopy(dosieroMock, true);

        const liTarget = dosieroMock.document.querySelector(
            '.dsr-dialog-body li[data-storage="local"][data-path="folder"]',
        ) as HTMLInputElement;
        const button = dosieroMock.document.querySelector(
            '.dsr-dialog-footer button[type="submit"]',
        ) as HTMLButtonElement;

        //dosieroMock.selectedFiles = [new FileData('file.txt', 'https://localhost/file.txt', FileData.TYPE_FILE)];

        liTarget.dispatchEvent(new Event("click"));
        expect(button.disabled).toBeFalsy();

        const handler = jest.fn();
        dosieroMock.document.addEventListener(Events.MOVE, handler);

        button.dispatchEvent(new MouseEvent("click"));

        expect(handler).toHaveBeenCalled();
        expect(handler.mock.calls[0][0].detail.target_storage).toBe("local");
        expect(handler.mock.calls[0][0].detail.target_path).toBe("folder");
    });
});
