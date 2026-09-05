import {CssSelectors} from "./CssSelectors";
import {Dosiero} from "./Dosiero";

export default class Dialog {
    protected app: Dosiero;
    protected header: HTMLElement = document.createElement("header");
    protected panelBody: HTMLElement = document.createElement("main");
    protected panelFooter: HTMLElement = document.createElement("footer");
    protected buttonClose: HTMLButtonElement = document.createElement("button");
    private background: HTMLDivElement = document.createElement("div");
    protected dialog: HTMLDivElement = document.createElement("div");

    constructor(app: Dosiero) {
        this.app = app;
        this.background.classList.add(CssSelectors.DIALOG_OVERLAY);
        this.dialog.classList.add(CssSelectors.DIALOG);
        this.header.classList.add(CssSelectors.DIALOG_HEADER);

        this.panelBody.classList.add(CssSelectors.DIALOG_BODY);
        this.panelFooter.classList.add(CssSelectors.DIALOG_FOOTER);

        this.buttonClose.type = "reset";
        this.buttonClose.innerText = this.app.translate("buttonClose");
        this.buttonClose.addEventListener("click", this.close.bind(this));
        this.panelFooter.appendChild(this.buttonClose);

        this.dialog.appendChild(this.header);
        this.dialog.appendChild(this.panelBody);
        this.dialog.appendChild(this.panelFooter);

        this.background.appendChild(this.dialog);
        this.app.document.body.appendChild(this.background);
    }

    protected close() {
        this.app.document.body.removeChild(this.background);
    }
}
