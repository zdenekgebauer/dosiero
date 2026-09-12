import {CssSelectors} from "./CssSelectors";
import {Events} from "./Events";
import Dialog from "./Dialog";
import {Dosiero} from "./Dosiero";

export default class DialogMkDir extends Dialog {
    constructor(app: Dosiero) {
        super(app);
        this.dialog.classList.add(CssSelectors.DIALOG_MKDIR);

        const input: HTMLInputElement = this.app.document.createElement("input"),
            label: HTMLLabelElement = this.app.document.createElement("label"),
            button = this.app.document.createElement("button");

        this.header.innerText = this.app.translate("headerNewFolder");
        label.innerText = this.app.translate("labelName");
        input.type = "text";
        input.addEventListener("keyup", () => {
            button.disabled = input.value.trim() === "";
        });
        input.addEventListener("input", () => {
            input.value = input.value.replace(/[/\\?%*:|"'`<>&#]/g, "");
            button.disabled = input.value.trim() === "";
        });
        button.type = "submit";
        button.innerText = this.app.translate("buttonCreate");
        button.disabled = true;
        button.addEventListener("click", () => {
            const dirName = input.value.trim();
            this.app.document.dispatchEvent(
                new CustomEvent(Events.MKDIR, {
                    detail: dirName,
                }),
            );
            input.value = "";
            this.close();
        });

        label.appendChild(input);
        this.panelBody.appendChild(label);
        this.panelFooter.insertBefore(button, this.buttonClose);
    }
}
