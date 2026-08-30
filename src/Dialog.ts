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
        this.background.classList.add("dialog__overlay");
        this.dialog.classList.add("dialog");
        this.header.classList.add("dialog__header");

        this.panelBody.classList.add("dialog__body");
        this.panelFooter.classList.add("dialog__footer");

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
