import {CssSelectors} from "./CssSelectors";
import {FileData} from "./FileData";
import Utils from "./Utils";
import {Events} from "./Events";
import {Dosiero} from "./Dosiero";

export default class BoxStatusbar {
    private readonly box: HTMLElement;
    private readonly placeholderName: HTMLSpanElement;
    private readonly placeholderSize: HTMLSpanElement;
    private readonly placeholderDate: HTMLSpanElement;
    private readonly translationFiles: string;

    constructor(app: Dosiero, box: HTMLElement) {
        this.translationFiles = app.translate("txtFiles");
        this.box = box;
        this.box.hidden = true;

        this.placeholderName = document.createElement("span");
        this.placeholderName.classList.add(CssSelectors.STATUSBAR_ITEM, CssSelectors.STATUSBAR_NAME);
        this.box.appendChild(this.placeholderName);

        this.placeholderSize = document.createElement("span");
        this.placeholderSize.classList.add(CssSelectors.STATUSBAR_ITEM, CssSelectors.STATUSBAR_SIZE);
        this.box.appendChild(this.placeholderSize);

        this.placeholderDate = document.createElement("span");
        this.placeholderDate.classList.add(CssSelectors.STATUSBAR_ITEM, CssSelectors.STATUSBAR_DATE);
        this.box.appendChild(this.placeholderDate);

        app.document.addEventListener(Events.FILE_SELECT, this);
    }

    public handleEvent(event: CustomEvent) {
        switch (event.type) {
            case Events.FILE_SELECT:
                this.showFileInfo(event.detail && event.detail.files.length > 0 ? event.detail.files : []);
                break;
        }
    }

    private showFileInfo(fileData: FileData[]) {
        let name = "",
            size = "",
            date = "",
            hidden = false;

        if (fileData.length < 1) {
            hidden = true;
        } else if (fileData.length === 1) {
            name = fileData[0].name;
            size = Utils.formatSize(fileData[0].size);
            date = Utils.formatDate(fileData[0].modified);
        } else {
            name = fileData.length + " " + this.translationFiles;
            size = Utils.formatSize(fileData.reduce((a, b: FileData) => a + (b.size || 0), 0));
        }

        this.placeholderName.innerText = name;
        this.placeholderSize.innerText = size;
        this.placeholderDate.innerText = date;
        this.box.hidden = hidden;
    }
}
