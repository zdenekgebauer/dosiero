import {CssSelectors} from "./CssSelectors";
import {Dosiero} from "./Dosiero";
import Dialog from "./Dialog";

export default class DialogConfirm extends Dialog {
    constructor(app: Dosiero, messages: Array<string>, buttons: Array<HTMLButtonElement> = []) {
        super(app);
        this.dialog.classList.add(CssSelectors.DIALOG_CONFIRM);
        this.header.innerText = this.app.translate("headerMessage");

        for (const message of messages) {
            const holder = this.app.document.createElement("p");
            holder.innerHTML = message.toString();
            this.panelBody.appendChild(holder);
        }

        buttons.forEach((button) => {
            button.addEventListener("click", () => {
                this.close();
            });
            this.panelFooter.appendChild(button);
        });
    }
}
