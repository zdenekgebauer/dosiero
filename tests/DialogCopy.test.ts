import {Dosiero} from "../src/Dosiero";
import {Events} from "../src/Events";
import DialogCopy from "../src/DialogCopy";
import Storage from "../src/Storage";
import StorageFolder from "../src/StorageFolder";
import {CssSelectors} from "../src/CssSelectors";

describe("DialogCopy", () => {
    const dosieroMock = <Dosiero>{
        document: document,
        translate(token: string): string {
            return token;
        },
        getStorages(): Array<Storage> {
            return [
                new Storage("local", false, [
                    new StorageFolder("folder", "folder", [new StorageFolder("subfolder", "folder/subfolder", [])]),
                ]),
            ];
        },
    };

    test("create instance", () => {
        new DialogCopy(dosieroMock, false);

        const liTarget = dosieroMock.document.querySelector(
            '.dsr-dialog-body li[data-storage="local"][data-path="folder"]',
        ) as HTMLInputElement;
        expect(liTarget).toBeTruthy();

        const button = dosieroMock.document.querySelector(
            '.dsr-dialog-footer button[type="submit"]',
        ) as HTMLButtonElement;
        expect(button).toBeTruthy();
        expect(button.innerText).toEqual("buttonCopy");
        expect(button.disabled).toBeTruthy();
    });

    it("must trigger event on submit", () => {
        new DialogCopy(dosieroMock, false);

        const liTarget = dosieroMock.document.querySelector(
                '.dsr-dialog-body li[data-storage="local"][data-path="folder"]',
            ) as HTMLLIElement,
            liTargetSubFolder = dosieroMock.document.querySelector(
                '.dsr-dialog-body li[data-storage="local"][data-path="folder/subfolder"]',
            ) as HTMLLIElement,
            button = dosieroMock.document.querySelector(
                '.dsr-dialog-footer button[type="submit"]',
            ) as HTMLButtonElement;

        expect(button.disabled).toBeTruthy();
        liTarget.dispatchEvent(new Event("click"));
        expect(liTarget.classList.contains(CssSelectors.SELECTED)).toBeTruthy();
        liTargetSubFolder.dispatchEvent(new Event("click"));
        expect(liTargetSubFolder.classList.contains(CssSelectors.SELECTED)).toBeTruthy();
        expect(liTarget.classList.contains(CssSelectors.SELECTED)).toBeFalsy();
        expect(button.disabled).toBeFalsy();

        const handler = jest.fn();
        dosieroMock.document.addEventListener(Events.COPY, handler);

        button.dispatchEvent(new MouseEvent("click"));

        expect(handler).toHaveBeenCalled();
        expect(handler.mock.calls[0][0].detail.target_storage).toBe("local");
        expect(handler.mock.calls[0][0].detail.target_path).toBe("folder/subfolder");
    });
});
