import {Dosiero} from "../src/Dosiero";
import Dialog from "../src/Dialog";
import DialogMkDir from "../src/DialogMkDir";
import {Events} from "../src/Events";
import {FileData} from "../src/FileData";

describe('DialogMkDir', () => {

    const dosieroMock = <Dosiero>{
        document: document,
        translate(token: string): string {
            return token;
        }
    };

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
        jest.spyOn(window, 'XMLHttpRequest').mockImplementation(() => xhrMock as XMLHttpRequest);
        return xhrMock;
    }

    test('create instance', () => {

        new DialogMkDir(dosieroMock);

        const input = dosieroMock.document.querySelector('.dialog__body input[type="text"]') as HTMLInputElement;
        expect(input).toBeTruthy();

        const button = dosieroMock.document.querySelector('.dialog__footer button[type="submit"]') as HTMLButtonElement;
        expect(button).toBeTruthy();
        expect(button.innerText).toEqual('buttonCreate');
        expect(button.disabled).toBeTruthy();

    });

    it('must trigger event with new folder ', () => {

        new DialogMkDir(dosieroMock);

        const input = dosieroMock.document.querySelector('.dialog__body input[type="text"]') as HTMLInputElement;
        const button = dosieroMock.document.querySelector('.dialog__footer button[type="submit"]') as HTMLButtonElement;

        input.value = 'new/folder\\with*name';
        input.dispatchEvent(new Event('input'));
        input.dispatchEvent(new Event('keyup'));
        expect(button.disabled).toBeFalsy();

        const handler = jest.fn();
        dosieroMock.document.addEventListener(Events.MKDIR, handler);

        button.dispatchEvent(new MouseEvent('click'));

        expect(handler).toHaveBeenCalled();
        expect(handler.mock.calls[0][0].detail).toBe('newfolderwithname');
    });
});
