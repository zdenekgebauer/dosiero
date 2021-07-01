import {Dosiero} from "../src/Dosiero";
import Dialog from "../src/Dialog";

describe('Dialog', () => {

    const dosieroMock = <Dosiero>{
        document: document,
        translate(token: string): string {
            return token;
        }
    };

    test('create and destroy instance', () => {

        new Dialog(dosieroMock);

        const dialog = dosieroMock.document.querySelector('.dialog') as HTMLDivElement;
        expect(dialog).toBeTruthy();
        expect(dialog.querySelector('.dialog__header')).toBeTruthy();
        expect(dialog.querySelector('.dialog__body')).toBeTruthy();
        expect(dialog.querySelector('.dialog__footer')).toBeTruthy();

        const buttonClose = dialog.querySelector('.dialog__footer button[type="reset"]') as HTMLButtonElement;
        expect(buttonClose).toBeTruthy();
        expect(buttonClose.innerText).toEqual('buttonClose');

        buttonClose.dispatchEvent(new MouseEvent('click'));
        expect(dosieroMock.document.querySelector('.dialog')).toBeFalsy();
    });
});
