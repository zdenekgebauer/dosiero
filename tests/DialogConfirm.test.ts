import {Dosiero} from "../src/Dosiero";
import DialogConfirm from "../src/DialogConfirm";

describe("DialogConfirm", () => {
    const dosieroMock = <Dosiero>{
        document: document,
        translate(token: string): string {
            return token;
        },
    };

    test("create instance", () => {
        const button = document.createElement("button");
        button.innerText = "custom button";
        const handlerButton = jest.fn();
        button.addEventListener("click", handlerButton);

        new DialogConfirm(dosieroMock, ["message1", "message2"], [button]);

        const body = dosieroMock.document.querySelector(".dsr-dialog-body")?.innerHTML as string;
        expect(body).toContain("message1");
        expect(body).toContain("message2");

        const allButtons: Array<HTMLButtonElement> = Array.from(
                dosieroMock.document.querySelectorAll(".dsr-dialog-footer button"),
            ),
            customButton = allButtons.filter((e) => e.innerText === "custom button");

        expect(customButton[0]).toBeTruthy();
        customButton[0].dispatchEvent(new MouseEvent("click"));
        expect(handlerButton).toHaveBeenCalled();
    });
});
