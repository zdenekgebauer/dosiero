import {CssSelectors} from "./CssSelectors";
import Dialog from "./Dialog";
import {Dosiero} from "./Dosiero";
import {Events} from "./Events";
import Upload from "./Upload";
import Utils from "./Utils";

export default class DialogUpload extends Dialog {
    private readonly uploads: Map<string, Upload> = new Map();

    constructor(app: Dosiero, files: FileList) {
        super(app);
        this.dialog.classList.add(CssSelectors.DIALOG_UPLOAD);

        this.app.document.addEventListener(Events.UPLOAD_PROGRESS, this);
        this.app.document.addEventListener(Events.UPLOAD_END, this);
        this.app.document.addEventListener(Events.UPLOAD_ABORT, this);
        this.app.document.addEventListener(Events.UPLOAD_ERROR, this);

        this.header.innerText = this.app.translate("headerUpload");

        const table = document.createElement("table");
        const tbody = document.createElement("tbody");

        this.uploads.clear();
        for (let i = 0; i < files.length; i++) {
            const upload = new Upload(files[i]),
                tr = document.createElement("tr"),
                tdName = document.createElement("td"),
                tdSize = document.createElement("td"),
                tdProgress = document.createElement("td"),
                spanProgress = document.createElement("span"),
                spanProgressGraph = document.createElement("span"),
                tdResult = document.createElement("td"),
                buttonAbort = document.createElement("button");
            tr.dataset.upload = upload.uploadId;
            tdName.innerText = files[i].name;
            tdName.classList.add(CssSelectors.UPLOAD_NAME);
            tdSize.innerText = Utils.formatSize(files[i].size);
            tdSize.classList.add(CssSelectors.UPLOAD_SIZE);
            tdProgress.dataset.col = "progress";
            tdProgress.classList.add(CssSelectors.UPLOAD_PROGRESS);
            spanProgress.classList.add(CssSelectors.UPLOAD_PROGRESS_VALUE);
            spanProgressGraph.classList.add(CssSelectors.UPLOAD_PROGRESS_BAR);
            tdProgress.appendChild(spanProgressGraph);
            tdProgress.appendChild(spanProgress);
            tdResult.dataset.col = "result";
            tdResult.classList.add(CssSelectors.UPLOAD_RESULT);
            buttonAbort.innerText = this.app.translate("buttonUploadAbort");
            buttonAbort.addEventListener("click", () => {
                this.app.document.dispatchEvent(new CustomEvent(Events.UPLOAD_ABORT, {detail: {upload: upload}}));
                buttonAbort.closest("td")!.innerText = this.app.translate("txtUploadAborted");
            });
            tdResult.appendChild(buttonAbort);
            tr.appendChild(tdName);
            tr.appendChild(tdSize);
            tr.appendChild(tdProgress);
            tr.appendChild(tdResult);
            tbody.appendChild(tr);
            this.uploads.set(upload.uploadId, upload);
        }
        table.appendChild(tbody);

        this.panelBody.appendChild(table);
        this.buttonClose.innerText = this.app.translate("buttonUploadAbortAll");
        this.buttonClose.addEventListener("click", () => {
            for (const upload of this.uploads.values()) {
                this.app.document.dispatchEvent(new CustomEvent(Events.UPLOAD_ABORT, {detail: {upload: upload}}));
            }
        });

        for (const upload of this.uploads.values()) {
            this.app.document.dispatchEvent(
                new CustomEvent(Events.UPLOAD_START, {
                    detail: upload,
                }),
            );
        }
    }

    public handleEvent(event: CustomEvent) {
        const tdProgress = this.panelBody.querySelector<HTMLTableCellElement>(
            '[data-upload="' + event.detail.upload.uploadId + '"] [data-col="progress"]',
        );
        const tdResult = this.panelBody.querySelector<HTMLTableCellElement>(
            '[data-upload="' + event.detail.upload.uploadId + '"] [data-col="result"]',
        );
        switch (event.type) {
            case Events.UPLOAD_PROGRESS: {
                const percentComplete = Math.ceil((event.detail.loaded / event.detail.total) * 100);
                tdProgress!.querySelector<HTMLSpanElement>("." + CssSelectors.UPLOAD_PROGRESS_VALUE)!.innerText =
                    percentComplete + "%";
                tdProgress!.querySelector<HTMLSpanElement>("." + CssSelectors.UPLOAD_PROGRESS_BAR)!.style.width =
                    percentComplete + "%";
                break;
            }
            case Events.UPLOAD_ABORT:
                this.setButtonClose();
                break;
            case Events.UPLOAD_END:
                tdProgress!.querySelector<HTMLSpanElement>("." + CssSelectors.UPLOAD_PROGRESS_VALUE)!.innerText =
                    "100%";
                tdProgress!.querySelector<HTMLSpanElement>("." + CssSelectors.UPLOAD_PROGRESS_BAR)!.style.width =
                    "100%";
                if (tdResult !== null) {
                    tdResult.innerText = "";
                }
                this.setButtonClose();
                break;
            case Events.UPLOAD_ERROR:
                if (tdResult !== null) {
                    tdResult.innerText = "error";
                }
                this.setButtonClose();
                break;
        }
    }

    private setButtonClose() {
        let allUploadsResolved = true;
        for (const upload of this.uploads.values()) {
            if (!upload.resolved) {
                allUploadsResolved = false;
                break;
            }
        }
        if (allUploadsResolved) {
            this.buttonClose.innerText = this.app.translate("buttonClose");
            this.app.document.dispatchEvent(new CustomEvent(Events.UPLOAD_RESOLVED));
        }
    }
}
