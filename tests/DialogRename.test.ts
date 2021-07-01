import {Dosiero} from "../src/Dosiero";
import DialogMkDir from "../src/DialogMkDir";
import {Events} from "../src/Events";
import DialogRename from "../src/DialogRename";
import {FileData} from "../src/FileData";

describe('DialogRename', () => {

    const dosieroMock = <Dosiero>{
        document: document,
        translate(token: string): string {
            return token;
        },

    };

    test('create instance', () => {

        dosieroMock.selectedFiles = [new FileData('file.txt', 'https://localhost/file.txt', FileData.TYPE_FILE)];
        new DialogRename(dosieroMock);

        const input = dosieroMock.document.querySelector('.dialog__body input[type="text"]') as HTMLInputElement;
        expect(input.value).toEqual('file.txt');

        const button = dosieroMock.document.querySelector('.dialog__footer button[type="submit"]') as HTMLButtonElement;
        expect(button).toBeTruthy();
        expect(button.innerText).toEqual('buttonRename');
        expect(button.disabled).toBeTruthy();

    });

    it('must trigger event with new name', () => {

        new DialogRename(dosieroMock);

        const input = dosieroMock.document.querySelector('.dialog__body input[type="text"]') as HTMLInputElement;
        const button = dosieroMock.document.querySelector('.dialog__footer button[type="submit"]') as HTMLButtonElement;

        dosieroMock.selectedFiles = [new FileData('file.txt', 'https://localhost/file.txt', FileData.TYPE_FILE)];
         input.value = 'new/name?.txt';
         input.dispatchEvent(new Event('input'));
         input.dispatchEvent(new Event('keyup'));
         expect(button.disabled).toBeFalsy();

         const handler = jest.fn();
         dosieroMock.document.addEventListener(Events.RENAME, handler);

         button.dispatchEvent(new MouseEvent('click'));

         expect(handler).toHaveBeenCalled();
         expect(handler.mock.calls[0][0].detail.old).toBe('file.txt');
         expect(handler.mock.calls[0][0].detail.new).toBe('newname.txt');
     });
});
