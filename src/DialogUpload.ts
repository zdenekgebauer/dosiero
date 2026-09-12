import {CssSelectors} from "./CssSelectors";
import Dialog from "./Dialog";
import {Dosiero} from "./Dosiero";
import {Events} from "./Events";
import Storage from "./Storage";
import Upload from "./Upload";
import Utils from "./Utils";

export default class DialogUpload extends Dialog {
    private readonly uploads: Map<string, Upload> = new Map();

    /* one list for both directions, so an added event cannot be forgotten on close */
    private static readonly EVENTS = [
        Events.UPLOAD_ABORT,
        Events.UPLOAD_END,
        Events.UPLOAD_ERROR,
        Events.UPLOAD_PROGRESS,
    ];

    constructor(app: Dosiero, files: FileList) {
        super(app);
        this.dialog.classList.add(CssSelectors.DIALOG_UPLOAD);

        DialogUpload.EVENTS.forEach((event) => this.app.document.addEventListener(event, this));

        this.header.innerText = this.app.translate("headerUpload");

        const storage = this.app.currentStorageInfo();
        this.appendLimits(storage);

        const table = this.app.document.createElement("table");
        const tbody = this.app.document.createElement("tbody");

        this.uploads.clear();
        for (let i = 0; i < files.length; i++) {
            const upload = new Upload(files[i]),
                tr = this.app.document.createElement("tr"),
                tdName = this.app.document.createElement("td"),
                tdSize = this.app.document.createElement("td"),
                tdProgress = this.app.document.createElement("td"),
                spanProgress = this.app.document.createElement("span"),
                spanProgressGraph = this.app.document.createElement("span"),
                tdResult = this.app.document.createElement("td"),
                buttonAbort = this.app.document.createElement("button");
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
            /* the server refuses the same file anyway, so sending it would only waste the transfer */
            const reason = storage === null ? "" : storage.rejectionReason(upload.file);
            if (reason !== "") {
                upload.resolved = true;
                this.reject(upload, this.app.translate(reason === "size" ? "txtUploadTooBig" : "txtUploadBadType"));
                continue;
            }
            this.app.document.dispatchEvent(
                new CustomEvent(Events.UPLOAD_START, {
                    detail: {upload: upload},
                }),
            );
        }
        this.setButtonClose();
    }

    private appendLimits(storage: Storage | null) {
        if (storage === null || (storage.maxFileSize === 0 && storage.allowedExtensions.length === 0)) {
            return;
        }

        const limits = [];
        if (storage.allowedExtensions.length > 0) {
            limits.push(this.app.translate("labelUploadTypes") + " " + storage.allowedExtensions.join(", "));
        }
        if (storage.maxFileSize > 0) {
            limits.push(this.app.translate("labelUploadMaxSize") + " " + Utils.formatSize(storage.maxFileSize));
        }

        const note = this.app.document.createElement("p");
        note.classList.add(CssSelectors.UPLOAD_LIMITS);
        note.innerText = limits.join(" · ");
        this.panelBody.appendChild(note);
    }

    private reject(upload: Upload, message: string) {
        const row = this.panelBody.querySelector<HTMLTableRowElement>('[data-upload="' + upload.uploadId + '"]');
        if (row === null) {
            return;
        }
        row.classList.add(CssSelectors.UPLOAD_REJECTED);
        const progress = row.querySelector<HTMLTableCellElement>('[data-col="progress"]');
        if (progress !== null) {
            progress.innerText = "";
        }
        const result = row.querySelector<HTMLTableCellElement>('[data-col="result"]');
        if (result !== null) {
            result.innerText = message;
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

    /* a new dialog per upload, so without this each one leaves four listeners behind */
    protected override close() {
        DialogUpload.EVENTS.forEach((event) => this.app.document.removeEventListener(event, this));
        super.close();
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
