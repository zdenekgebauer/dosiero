import ConfigInterface from "./ConfigInterface";
import {FileData} from "./FileData";
import BoxStatusbar from "./BoxStatusbar";
import BoxFolders from "./BoxFolders";
import BoxFiles from "./BoxFiles";
import Connector from "./Connector";
import TranslationInterface from "./TranslationInterface";
import {Events} from "./Events";
import Storage from "./Storage";
import DialogMkDir from "./DialogMkDir";
import DialogConfirm from "./DialogConfirm";
import DialogRename from "./DialogRename";
import DialogCopy from "./DialogCopy";
import DialogUpload from "./DialogUpload";

class Dosiero {
    static readonly MODE_WINDOW = "window";
    static readonly MODE_IFRAME = "iframe";

    private buttonSelectFile: HTMLButtonElement = document.createElement("button");
    private buttonUpload: HTMLButtonElement = document.createElement("button");
    private buttonMkDir: HTMLButtonElement = document.createElement("button");
    private buttonDelete: HTMLButtonElement = document.createElement("button");
    private buttonRename: HTMLButtonElement = document.createElement("button");
    private buttonCopy: HTMLButtonElement = document.createElement("button");
    private buttonMove: HTMLButtonElement = document.createElement("button");
    private buttonList: HTMLButtonElement = document.createElement("button");
    private buttonTiles: HTMLButtonElement = document.createElement("button");

    private options: ConfigInterface;

    private window: Window | null = null;
    private translations: TranslationInterface = {};
    private connector: Connector;

    private storages: Array<Storage> = [];
    private storageName: string = "";
    private folderPath: string = "";

    selectedFiles: Array<FileData> = [];

    readonly document: Document = new Document();

    constructor(options: ConfigInterface) {
        if (!options.mode || (options.mode !== Dosiero.MODE_WINDOW && options.mode !== Dosiero.MODE_IFRAME)) {
            throw new Error('missing or invalid mode (expect "window" or "iframe")');
        }
        if (
            options.mode === Dosiero.MODE_IFRAME &&
            (!options.iframe || !(options.iframe instanceof HTMLIFrameElement))
        ) {
            throw new Error("missing or invalid iframe element");
        }
        if (!options.endpoint || !options.endpoint.startsWith("http")) {
            throw new Error("missing or invalid endpoint");
        }

        this.options = options;

        this.translations = {
            buttonUploadAbort: "Abort",
            buttonUploadAbortAll: "Abort all",
            buttonUpload: "Upload",
            buttonNewFolder: "New folder",
            buttonCreate: "Create",
            buttonReload: "Reload",
            buttonDelete: "Delete",
            buttonRename: "Rename",
            buttonCopy: "Copy",
            buttonMove: "Move",
            buttonFilesList: "List",
            buttonFilesTiles: "Tiles",
            labelName: "Name:",
            labelSearch: "Search:",
            buttonSelectFile: "OK",
            buttonClose: "Close",
            headerNewFolder: "Create new folder",
            headerRename: "Rename",
            headerMessage: "Message",
            headerCopy: "Copy to",
            headerMove: "Move to",
            headerUpload: "Uploading",
            txtFiles: "files",
            txtReallyDelete: "Do you really want to delete?",
            txtUploadAborted: "Canceled",
        };
        if (typeof options.translations === "object") {
            for (const key in options.translations) {
                if (Object.prototype.hasOwnProperty.call(this.translations, key)) {
                    this.translations[key] = options.translations[key];
                }
            }
        }

        this.options.theme = options.theme || "themes/default.min.css";
        this.options.windowWidth = options.windowWidth || 640;
        this.options.windowHeight = options.windowHeight || 480;
        let documentFileManager: Document;

        if (this.options.mode === Dosiero.MODE_IFRAME) {
            documentFileManager = this.options.iframe?.contentDocument as Document;
        } else {
            const browserLeft = window.screenX,
                browserTop = window.screenY,
                browserWidth: number = window.innerWidth,
                browserHeight: number = window.innerHeight;
            let winTop: number = browserTop,
                winLeft: number = browserLeft;

            if (browserHeight > this.options.windowHeight) {
                winTop = (browserHeight - this.options.windowHeight) / 2 + browserTop;
            }
            if (browserWidth > this.options.windowWidth) {
                winLeft = (browserWidth - this.options.windowWidth) / 2 + browserLeft;
            }
            this.window = window.open(
                "",
                Math.random().toString(36),
                "width=" +
                    this.options.windowWidth +
                    ",height=" +
                    this.options.windowHeight +
                    ",top=" +
                    winTop +
                    ",left=" +
                    winLeft,
            );
            documentFileManager = this.window?.document as Document;
        }
        documentFileManager.replaceChild(
            documentFileManager.importNode(document.implementation.createHTMLDocument("Dosiero").documentElement, true),
            documentFileManager.documentElement,
        );

        this.document = documentFileManager;
        this.createPage(documentFileManager);

        this.document.addEventListener(Events.STORAGES_ALL_LOADED, this);
        this.document.addEventListener(Events.FOLDER_SELECT, this);
        this.document.addEventListener(Events.SET_DISPLAY_FILES, this);
        this.document.addEventListener(Events.FILE_SELECT, this);
        this.document.addEventListener(Events.MKDIR, this);
        this.document.addEventListener(Events.RENAME, this);
        this.document.addEventListener(Events.COPY, this);
        this.document.addEventListener(Events.MOVE, this);
        this.document.addEventListener(Events.UPLOAD_START, this);
        this.document.addEventListener(Events.UPLOAD_ABORT, this);
        this.document.addEventListener(Events.UPLOAD_RESOLVED, this);
        this.document.addEventListener(Events.CONNECTION_ERROR, this);
        this.document.addEventListener(Events.SERVER_ERROR, this);

        this.connector = new Connector(this, this.options.endpoint);
        // then and catch just for tests
        this.connector
            .loadStorages()
            .then(() => {})
            .catch(() => {});
        return this;
    }

    public handleEvent(event: CustomEvent) {
        switch (event.type) {
            case Events.STORAGES_ALL_LOADED:
                this.storages = event.detail;
                break;
            case Events.FOLDER_SELECT:
                this.storageName = event.detail.storage;
                this.folderPath = event.detail.path;
                this.selectedFiles = [];
                this.setButtons();
                this.connector
                    .loadFiles(this.storageName, this.folderPath)
                    .then(() => {})
                    .catch(() => {});
                break;
            case Events.FILE_SELECT:
                this.selectedFiles = event.detail.files;
                this.setButtons();
                if (event.detail.confirmed) {
                    this.onSelectFile();
                }
                break;
            case Events.SET_DISPLAY_FILES:
                this.setButtonsDisplayFiles(event.detail.toString());
                break;
            case Events.MKDIR:
                this.connector
                    .mkdir(this.storageName, this.folderPath, event.detail.toString())
                    .then(() => {})
                    .catch(() => {});
                break;
            case Events.RENAME:
                this.connector
                    .rename(this.storageName, this.folderPath, event.detail.old.toString(), event.detail.new.toString())
                    .then(() => {})
                    .catch(() => {});
                break;
            case Events.COPY:
                this.connector
                    .copy(
                        this.storageName,
                        this.folderPath,
                        this.selectedFiles,
                        event.detail.target_storage.toString(),
                        event.detail.target_path.toString(),
                    )
                    .then(() => {})
                    .catch(() => {});
                break;
            case Events.MOVE:
                this.connector
                    .move(
                        this.storageName,
                        this.folderPath,
                        this.selectedFiles,
                        event.detail.target_storage.toString(),
                        event.detail.target_path.toString(),
                    )
                    .then(() => {})
                    .catch(() => {});
                break;
            case Events.UPLOAD_START:
                this.connector
                    .upload(this.storageName, this.folderPath, event.detail)
                    .then(() => {})
                    .catch(() => {});
                break;
            case Events.UPLOAD_ABORT:
                this.connector.uploadAbort(event.detail);
                break;
            case Events.UPLOAD_RESOLVED:
                this.connector
                    .loadFiles(this.storageName, this.folderPath, true)
                    .then(() => {})
                    .catch(() => {});
                break;
            case Events.CONNECTION_ERROR:
            case Events.SERVER_ERROR:
                new DialogConfirm(this, [event.detail.toString()]);
                break;
        }
    }

    public translate(token: string): string {
        return this.translations[token] || token;
    }

    private createPage(document: Document) {
        this.appendCss(document);
        this.appendHeader(document);

        const blockFolders = document.createElement("div");
        document.body.appendChild(blockFolders);
        new BoxFolders(this, blockFolders);

        const blockFiles = document.createElement("div");
        document.body.appendChild(blockFiles);

        new BoxFiles(this, blockFiles, this.options.filesAs || BoxFiles.MODE_FILES_LIST);

        this.appendFooter(document);
    }

    private appendCss(currentDocument: Document) {
        const css: HTMLLinkElement = document.createElement("link");
        css.rel = "stylesheet";
        css.type = "text/css";
        css.href = this.options.theme;
        currentDocument.querySelector("head")!.appendChild(css);
    }

    private appendHeader(currentDocument: Document) {
        const blockHeader = document.createElement("header");
        blockHeader.classList.add("header");

        const group1 = document.createElement("div"),
            inputFile = document.createElement("input");
        group1.classList.add("header__buttons");
        inputFile.type = "file";
        inputFile.hidden = true;
        inputFile.multiple = true;
        inputFile.addEventListener("change", () => {
            if (inputFile.files && inputFile.files.length) {
                new DialogUpload(this, inputFile.files);
            }
        });

        this.buttonUpload.dataset.action = "upload";
        this.appendIcon(this.buttonUpload, "buttonUpload");
        this.buttonUpload.disabled = true;
        this.buttonUpload.addEventListener("click", () => inputFile.click());

        this.buttonMkDir.dataset.action = "mkdir";
        this.appendIcon(this.buttonMkDir, "buttonNewFolder");
        this.buttonMkDir.disabled = true;
        this.buttonMkDir.addEventListener("click", () => {
            new DialogMkDir(this);
        });

        const buttonReload = document.createElement("button");
        buttonReload.dataset.action = "reload";
        this.appendIcon(buttonReload, "buttonReload");
        buttonReload.addEventListener("click", () => {
            this.connector.loadFiles(this.storageName, this.folderPath, true).then(() => {});
        });

        group1.appendChild(inputFile);
        group1.appendChild(this.buttonUpload);
        group1.appendChild(this.buttonMkDir);
        group1.appendChild(buttonReload);
        blockHeader.appendChild(group1);

        const group2 = document.createElement("div");
        group2.classList.add("header__buttons");

        this.buttonDelete.dataset.action = "delete";
        this.appendIcon(this.buttonDelete, "buttonDelete");
        this.buttonDelete.disabled = true;
        this.buttonDelete.addEventListener("click", () => {
            if (this.selectedFiles) {
                const buttonDelete = document.createElement("button");
                buttonDelete.innerText = this.translate("buttonDelete");
                buttonDelete.type = "submit";
                buttonDelete.addEventListener("click", (event) => {
                    event.stopPropagation();
                    this.connector.delete(this.storageName, this.folderPath, this.selectedFiles).then(() => {});
                });
                new DialogConfirm(this, [this.translate("txtReallyDelete")], [buttonDelete]);
            }
        });
        group2.appendChild(this.buttonDelete);

        this.buttonRename = document.createElement("button");
        this.buttonRename.dataset.action = "rename";
        this.appendIcon(this.buttonRename, "buttonRename");
        this.buttonRename.disabled = true;
        this.buttonRename.addEventListener("click", () => {
            if (this.selectedFiles.length === 1) {
                new DialogRename(this);
            }
        });
        group2.appendChild(this.buttonRename);

        this.buttonCopy = document.createElement("button");
        this.buttonCopy.dataset.action = "copy";
        this.appendIcon(this.buttonCopy, "buttonCopy");
        this.buttonCopy.disabled = true;
        this.buttonCopy.addEventListener("click", () => {
            if (this.selectedFiles) {
                new DialogCopy(this, false);
            }
        });
        group2.appendChild(this.buttonCopy);

        this.buttonMove = document.createElement("button");
        this.buttonMove.dataset.action = "move";
        this.appendIcon(this.buttonMove, "buttonMove");
        this.buttonMove.disabled = true;
        this.buttonMove.addEventListener("click", () => {
            if (this.selectedFiles) {
                new DialogCopy(this, true);
            }
        });
        group2.appendChild(this.buttonMove);
        blockHeader.appendChild(group2);

        const group3 = document.createElement("div");
        group3.classList.add("header__buttons");

        this.appendIcon(this.buttonList, "buttonFilesList");
        this.buttonList.dataset.action = "list";
        this.buttonList.classList.add("list");
        this.buttonList.addEventListener("click", (event) => {
            event.stopPropagation();
            this.document.dispatchEvent(new CustomEvent(Events.SET_DISPLAY_FILES, {detail: BoxFiles.MODE_FILES_LIST}));
        });
        group3.appendChild(this.buttonList);
        this.appendIcon(this.buttonTiles, "buttonFilesTiles");
        this.buttonTiles.dataset.action = "tiles";
        this.buttonTiles.classList.add("tiles");
        this.buttonTiles.addEventListener("click", (event) => {
            event.stopPropagation();
            this.document.dispatchEvent(new CustomEvent(Events.SET_DISPLAY_FILES, {detail: BoxFiles.MODE_FILES_TILES}));
        });
        group3.appendChild(this.buttonTiles);
        this.setButtonsDisplayFiles(BoxFiles.MODE_FILES_LIST); // same as default mode in BoxFiles
        blockHeader.appendChild(group3);

        const groupSearch = document.createElement("div"),
            groupSearchInner = document.createElement("p"),
            labelSearch = document.createElement("label"),
            iconSearch = document.createElement("span");
        groupSearch.classList.add("header__search");
        labelSearch.setAttribute("for", "fSearch");
        iconSearch.classList.add("icon");
        iconSearch.textContent = this.translate("labelSearch");
        const inputSearch = document.createElement("input");
        inputSearch.type = "search";
        inputSearch.id = "fSearch";
        inputSearch.placeholder = this.translate("labelSearch");
        inputSearch.autocomplete = "off";
        inputSearch.addEventListener("keyup", () => {
            this.document.dispatchEvent(new CustomEvent(Events.SET_FILTER_FILES, {detail: inputSearch.value.trim()}));
        });
        inputSearch.addEventListener("search", () => {
            this.document.dispatchEvent(new CustomEvent(Events.SET_FILTER_FILES, {detail: inputSearch.value.trim()}));
        });

        labelSearch.appendChild(iconSearch);
        labelSearch.appendChild(inputSearch);
        groupSearchInner.appendChild(labelSearch);
        groupSearch.appendChild(groupSearchInner);
        blockHeader.appendChild(groupSearch);

        currentDocument.body.appendChild(blockHeader);
    }

    private appendIcon(button: HTMLButtonElement, buttonText: string) {
        const innerIcon = document.createElement("span");
        innerIcon.classList.add("icon");
        const innerText = document.createElement("span");
        innerText.innerText = this.translate(buttonText);
        button.title = this.translate(buttonText);
        button.appendChild(innerText);
        button.appendChild(innerIcon);
    }

    private appendFooter(currentDocument: Document) {
        const blockFooter = document.createElement("footer");
        blockFooter.classList.add("footer");

        const blockStatusbar = document.createElement("div");
        blockStatusbar.classList.add("footer__statusbar");
        blockFooter.appendChild(blockStatusbar);
        new BoxStatusbar(this, blockStatusbar);

        const blockButtons = document.createElement("div");
        blockButtons.classList.add("footer__buttons");
        blockFooter.appendChild(blockButtons);
        this.buttonSelectFile.innerText = this.translate("buttonSelectFile");
        this.buttonSelectFile.dataset.action = "select";
        this.buttonSelectFile.disabled = true;
        this.buttonSelectFile.addEventListener("click", this.onSelectFile.bind(this));
        blockButtons.appendChild(this.buttonSelectFile);
        const buttonClose = document.createElement("button");
        buttonClose.innerText = this.translate("buttonClose");
        buttonClose.dataset.action = "close";
        buttonClose.addEventListener("click", this.onClose.bind(this));
        blockButtons.appendChild(buttonClose);

        currentDocument.body.appendChild(blockFooter);
    }

    private onSelectFile() {
        if (typeof this.options.onSelectFile === "function") {
            this.options.onSelectFile(this.selectedFiles);
        }
        this.onClose();
    }

    private onClose() {
        if (this.window) {
            this.window.close();
        }
        if (this.options.mode === Dosiero.MODE_IFRAME) {
            const documentFileManager = this.options.iframe?.contentDocument as Document;
            documentFileManager.replaceChild(
                documentFileManager.importNode(document.implementation.createHTMLDocument("").documentElement, true),
                documentFileManager.documentElement,
            );
        }

        if (typeof this.options.onClose === "function") {
            this.options.onClose();
        }
    }

    private setButtons() {
        const current = this.storages.filter((storage: Storage) => {
            return storage.name === this.storageName;
        });
        const isReadOnly = current[0] === undefined ? false : current[0].read_only;
        this.buttonMkDir.disabled = isReadOnly;
        this.buttonUpload.disabled = isReadOnly;
        this.buttonDelete.disabled = this.selectedFiles.length === 0 || isReadOnly;
        this.buttonRename.disabled = this.selectedFiles.length !== 1 || isReadOnly;
        this.buttonCopy.disabled = this.selectedFiles.length === 0 || isReadOnly;
        this.buttonMove.disabled = this.selectedFiles.length === 0 || isReadOnly;
        this.buttonSelectFile.disabled = this.selectedFiles.length === 0;
    }

    private setButtonsDisplayFiles(mode: string) {
        this.buttonList.disabled = mode === BoxFiles.MODE_FILES_LIST;
        this.buttonTiles.disabled = mode === BoxFiles.MODE_FILES_TILES;
    }

    getStorages(): Array<Storage> {
        return this.storages;
    }

    focus() {
        if (this.window) {
            this.window.focus();
        }
    }

    currentStorage(): string {
        return this.storageName;
    }

    currentPath(): string {
        return this.folderPath;
    }

    /* only for tests - fakes implement just the methods the case under test touches */
    _setConnector(connector: Partial<Connector>) {
        this.connector = connector as Connector;
    }
}

export {Dosiero};
