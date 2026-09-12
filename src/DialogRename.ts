import {CssSelectors} from "./CssSelectors";
import Dialog from "./Dialog";
import {Dosiero} from "./Dosiero";
import {Events} from "./Events";

export default class DialogRename extends Dialog {
    constructor(app: Dosiero) {
        super(app);
        this.dialog.classList.add(CssSelectors.DIALOG_RENAME);

        const file = this.app.selectedFiles[0],
            label: HTMLLabelElement = this.app.document.createElement("label"),
            input: HTMLInputElement = this.app.document.createElement("input"),
            button = this.app.document.createElement("button");
        this.header.innerText = this.app.translate("headerRename");
        label.innerText = this.app.translate("labelName");
        input.type = "text";
        input.value = file.name;
        input.addEventListener("keyup", () => {
            const newName = input.value.trim();
            button.disabled = newName === "" || newName === file.name;
        });
        input.addEventListener("input", () => {
            input.value = input.value.replace(/[/\\?%*:|"'`<>&#]/g, "");
        });

        button.type = "submit";
        button.innerText = this.app.translate("buttonRename");
        button.disabled = true;
        button.addEventListener("click", () => {
            const newName = input.value.trim();
            if (newName !== "" && newName !== file.name) {
                this.app.document.dispatchEvent(
                    new CustomEvent(Events.RENAME, {
                        detail: {
                            old: file.name,
                            new: newName,
                        },
                    }),
                );
            }
            input.value = "";
            this.close();
        });

        label.appendChild(input);
        this.panelBody.appendChild(label);
        this.panelFooter.insertBefore(button, this.buttonClose);
        input.focus();
    }
}
