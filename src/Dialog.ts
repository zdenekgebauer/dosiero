import {CssSelectors} from "./CssSelectors";
import {Dosiero} from "./Dosiero";

export default class Dialog {
    protected app: Dosiero;

    /* created in the constructor: a field initializer runs before `app` is assigned */
    protected header: HTMLElement;
    protected panelBody: HTMLElement;
    protected panelFooter: HTMLElement;
    protected buttonClose: HTMLButtonElement;
    private background: HTMLDivElement;
    protected dialog: HTMLDivElement;

    constructor(app: Dosiero) {
        this.app = app;

        this.header = app.document.createElement("header");
        this.panelBody = app.document.createElement("main");
        this.panelFooter = app.document.createElement("footer");
        this.buttonClose = app.document.createElement("button");
        this.background = app.document.createElement("div");
        this.dialog = app.document.createElement("div");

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
