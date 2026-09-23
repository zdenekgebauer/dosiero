import {moduleUrl} from "./moduleUrl";
import {CssSelectors} from "./CssSelectors";
import ConfigInterface from "./ConfigInterface";
import {FileData} from "./FileData";
import BoxStatusbar from "./BoxStatusbar";
import BoxFolders from "./BoxFolders";
import BoxFiles from "./BoxFiles";
import Connector from "./Connector";
import TranslationInterface from "./TranslationInterface";
import {EN, TranslationKey, Translations} from "./Translations";
import {Events} from "./Events";
import Storage from "./Storage";
import DialogMkDir from "./DialogMkDir";
import DialogConfirm from "./DialogConfirm";
import DialogRename from "./DialogRename";
import DialogCopy from "./DialogCopy";
import DialogUpload from "./DialogUpload";

/* a fresh object per call: a shared constant would let one instance's configuration reach another */
function createDefaults(): Partial<ConfigInterface> {
    return {
        assetsUrl: "",
        colorScheme: "auto",
        os: "auto",
        styles: [],
        stylesheets: [],
        theme: "",
        windowHeight: 480,
        windowWidth: 640,
    };
}

class Dosiero {
    static readonly MODE_WINDOW = "window";
    static readonly MODE_IFRAME = "iframe";

    private static readonly COLOR_SCHEMES = ["auto", "light", "dark"];
    private static readonly OPERATING_SYSTEMS = ["auto", "win", "mac", "linux"];

    /** The shipped theme, used unless `theme` names another one. */
    private static readonly THEME_DEFAULT = "themes/default.min.css";

    /* derived from this script's own location, next to which `themes/` sits in the package; it can
       come up empty - a bundled build or a deferred script - which is what `assetsUrl` is for */
    private static assetsBase(): string {
        const base = moduleUrl();
        try {
            return base ? new URL(".", base).href : "";
        } catch {
            return "";
        }
    }

    /** Keyed by the resolved url, so several instances asking for the same language fetch once. */
    private static readonly languages: Map<string, Promise<TranslationInterface>> = new Map();

    /**
     * Await it **before** constructing: `open()` has to stay synchronous, or the popup is no longer
     * attributed to the click. With a bundler, import the json instead - no request.
     *
     * @param language a name from `langs/` such as "cs", or a url to a json file of your own
     */
    public static async loadLanguage(language: string): Promise<TranslationInterface> {
        const url =
            language.includes("/") || language.endsWith(".json")
                ? language
                : (Dosiero.assetsBase() || "") + "langs/" + language + ".json";

        let pending = Dosiero.languages.get(url);
        if (pending === undefined) {
            pending = fetch(url).then((response) => {
                if (!response.ok) {
                    throw new Error("cannot load language from " + url + " (" + response.status + ")");
                }
                return response.json() as Promise<TranslationInterface>;
            });
            Dosiero.languages.set(url, pending);
        }

        try {
            return await pending;
        } catch (error) {
            /* a failed load must not be cached, or a temporary outage would outlive itself */
            Dosiero.languages.delete(url);
            throw error;
        }
    }

    /* one list for both directions, so an added event cannot be forgotten in destroy() */
    private static readonly EVENTS = [
        Events.CONNECTION_ERROR,
        Events.COPY,
        Events.FILE_SELECT,
        Events.FOLDER_SELECT,
        Events.MKDIR,
        Events.MOVE,
        Events.RENAME,
        Events.SERVER_ERROR,
        Events.SET_DISPLAY_FILES,
        Events.STORAGES_ALL_LOADED,
        Events.STORAGE_SINGLE_LOADED,
        Events.UPLOAD_ABORT,
        Events.UPLOAD_RESOLVED,
        Events.UPLOAD_START,
    ];

    /* created in appendHeader/appendFooter: a field initializer runs before the manager's document does */
    private buttonSelectFile!: HTMLButtonElement;
    private buttonUpload!: HTMLButtonElement;
    private buttonMkDir!: HTMLButtonElement;
    private buttonDelete!: HTMLButtonElement;
    private buttonRename!: HTMLButtonElement;
    private buttonCopy!: HTMLButtonElement;
    private buttonMove!: HTMLButtonElement;
    private buttonList!: HTMLButtonElement;
    private buttonTiles!: HTMLButtonElement;

    private options: ConfigInterface;

    private window: Window | null = null;
    private translations: Translations = {...EN};
    private connector: Connector;

    private boxFiles: BoxFiles | null = null;
    private boxFolders: BoxFolders | null = null;
    private boxStatusbar: BoxStatusbar | null = null;

    private storages: Array<Storage> = [];
    private storageName: string = "";
    private folderPath: string = "";

    selectedFiles: Array<FileData> = [];

    document: Document = new Document();

    private isOpen: boolean = false;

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
        if (options.os !== undefined && !Dosiero.OPERATING_SYSTEMS.includes(options.os)) {
            throw new Error('invalid os (expect "auto", "win", "mac" or "linux")');
        }
        if (options.colorScheme !== undefined && !Dosiero.COLOR_SCHEMES.includes(options.colorScheme)) {
            throw new Error('invalid colorScheme (expect "auto", "light" or "dark")');
        }

        this.options = {...createDefaults(), ...options} as ConfigInterface;

        this.translations = {...EN};
        /* driven by the known keys, not by what was supplied: an unknown key is ignored, and a
           language file that covers only part of the set keeps English for the rest */
        const supplied = options.translations;
        if (typeof supplied === "object" && supplied !== null) {
            for (const key of Object.keys(this.translations) as TranslationKey[]) {
                if (typeof supplied[key] === "string") {
                    this.translations[key] = supplied[key];
                }
            }
        }

        /* explicit null is still a missing value here, which the spread cannot express */
        this.options.windowWidth = this.options.windowWidth || 640;
        this.options.windowHeight = this.options.windowHeight || 480;

        this.connector = new Connector(this, this.options.endpoint, this.options.withCredentials === true);
        return this;
    }

    /**
     * Separate from the constructor because window mode calls `window.open()`, which a browser only
     * permits while it is still handling a user gesture. Idempotent, and usable again after
     * destroy() or after the user closed the popup with the window controls.
     */
    public open(): this {
        if (this.isOpen && !this.window?.closed) {
            this.focus();
            return this;
        }
        if (this.isOpen) {
            this.destroy();
        }

        let documentFileManager: Document;

        if (this.options.mode === Dosiero.MODE_IFRAME) {
            documentFileManager = this.options.iframe?.contentDocument as Document;
        } else {
            /* the constructor already replaced null with a default; read once so narrowing holds */
            const width = this.options.windowWidth ?? 640,
                height = this.options.windowHeight ?? 480,
                browserLeft = window.screenX,
                browserTop = window.screenY,
                browserWidth: number = window.innerWidth,
                browserHeight: number = window.innerHeight;
            let winTop: number = browserTop,
                winLeft: number = browserLeft;

            if (browserHeight > height) {
                winTop = (browserHeight - height) / 2 + browserTop;
            }
            if (browserWidth > width) {
                winLeft = (browserWidth - width) / 2 + browserLeft;
            }
            this.window = window.open(
                "",
                Math.random().toString(36),
                "width=" + width + ",height=" + height + ",top=" + winTop + ",left=" + winLeft,
            );
            documentFileManager = this.window?.document as Document;
        }
        documentFileManager.replaceChild(
            documentFileManager.importNode(document.implementation.createHTMLDocument("Dosiero").documentElement, true),
            documentFileManager.documentElement,
        );

        this.document = documentFileManager;
        this.isOpen = true;
        this.applyAppearance(documentFileManager);
        this.createPage(documentFileManager);

        Dosiero.EVENTS.forEach((event) => this.document.addEventListener(event, this));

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
            /* a mutation that changed the folder tree sends back only the storage it touched; without
               this the copy dialog would keep offering folders that have since been renamed away */
            case Events.STORAGE_SINGLE_LOADED:
                if (event.detail instanceof Storage) {
                    const updated = event.detail,
                        index = this.storages.findIndex((storage: Storage) => storage.name === updated.name);
                    if (index > -1) {
                        this.storages[index] = updated;
                    }
                }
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
                    .upload(this.storageName, this.folderPath, event.detail.upload)
                    .then(() => {})
                    .catch(() => {});
                break;
            case Events.UPLOAD_ABORT:
                this.connector.uploadAbort(event.detail.upload.uploadId);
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

    public translate(token: TranslationKey): string {
        return this.translations[token] || token;
    }

    /* the parameter used to be named `document`, which shadowed the global one - the calls below
       looked like they built nodes in the host page while in fact they did the right thing */
    private createPage(currentDocument: Document) {
        this.appendCss(currentDocument);
        this.appendHeader(currentDocument);

        const blockFolders = currentDocument.createElement("div");
        currentDocument.body.appendChild(blockFolders);
        this.boxFolders = new BoxFolders(this, blockFolders);

        const blockFiles = currentDocument.createElement("div");
        currentDocument.body.appendChild(blockFiles);

        this.boxFiles = new BoxFiles(this, blockFiles, this.options.filesAs || BoxFiles.MODE_FILES_LIST);

        this.appendFooter(currentDocument);
    }

    /* `navigator.platform` is deprecated and frozen, so it is only the fallback; anything
       unrecognised becomes `linux`, the least system-specific token set */
    private static detectOs(): string {
        const platform = (
            (navigator as Navigator & {userAgentData?: {platform?: string}}).userAgentData?.platform ||
            navigator.platform ||
            ""
        ).toLowerCase();

        if (platform.indexOf("win") !== -1) {
            return "win";
        }
        if (platform.indexOf("mac") !== -1 || platform.indexOf("iphone") !== -1 || platform.indexOf("ipad") !== -1) {
            return "mac";
        }
        return "linux";
    }

    /** The token sets key off these, so they have to be on the root before any layer is read. */
    private applyAppearance(currentDocument: Document) {
        const os = this.options.os && this.options.os !== "auto" ? this.options.os : Dosiero.detectOs();
        currentDocument.documentElement.setAttribute("data-os", os);

        /* `auto` deliberately writes nothing - the token sets then follow prefers-color-scheme */
        if (this.options.colorScheme === "light" || this.options.colorScheme === "dark") {
            currentDocument.documentElement.setAttribute("data-color-scheme", this.options.colorScheme);
        }
    }

    /* insertion order rather than @layer: cascade layers are from 2022, and an unknown at-rule
       takes the whole block down with it - on the supported baseline that means no styling at all */
    private appendCss(currentDocument: Document) {
        const head = currentDocument.querySelector("head")!,
            appendLink = (href: string) => {
                const css: HTMLLinkElement = currentDocument.createElement("link");
                css.rel = "stylesheet";
                css.type = "text/css";
                css.href = href;
                head.appendChild(css);
            };

        if (this.options.theme) {
            appendLink(this.options.theme);
        } else {
            appendLink((this.options.assetsUrl || Dosiero.assetsBase()) + Dosiero.THEME_DEFAULT);
        }

        /* stylesheets first, styles last: a file is the broad override and an inline snippet the
           targeted tweak on top of it, so the tweak has to be the one that wins */
        (this.options.stylesheets || []).forEach(appendLink);

        const styles = this.options.styles;
        if (typeof styles === "string") {
            this.appendStyle(currentDocument, styles);
        } else if (Array.isArray(styles)) {
            styles.forEach((style) => this.appendStyle(currentDocument, style));
        }
    }

    private appendStyle(currentDocument: Document, css: string) {
        const style = currentDocument.createElement("style");
        style.textContent = css;
        currentDocument.querySelector("head")!.appendChild(style);
    }

    private appendHeader(currentDocument: Document) {
        this.buttonUpload = currentDocument.createElement("button");
        this.buttonMkDir = currentDocument.createElement("button");
        this.buttonDelete = currentDocument.createElement("button");
        this.buttonRename = currentDocument.createElement("button");
        this.buttonCopy = currentDocument.createElement("button");
        this.buttonMove = currentDocument.createElement("button");
        this.buttonList = currentDocument.createElement("button");
        this.buttonTiles = currentDocument.createElement("button");

        const blockHeader = currentDocument.createElement("header");
        blockHeader.classList.add(CssSelectors.HEADER);

        const group1 = currentDocument.createElement("div"),
            inputFile = currentDocument.createElement("input");
        group1.classList.add(CssSelectors.HEADER_BUTTONS);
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

        const buttonReload = currentDocument.createElement("button");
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

        const group2 = currentDocument.createElement("div");
        group2.classList.add(CssSelectors.HEADER_BUTTONS);

        this.buttonDelete.dataset.action = "delete";
        this.appendIcon(this.buttonDelete, "buttonDelete");
        this.buttonDelete.disabled = true;
        this.buttonDelete.addEventListener("click", () => {
            if (this.selectedFiles) {
                const buttonDelete = currentDocument.createElement("button");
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

        this.buttonRename.dataset.action = "rename";
        this.appendIcon(this.buttonRename, "buttonRename");
        this.buttonRename.disabled = true;
        this.buttonRename.addEventListener("click", () => {
            if (this.selectedFiles.length === 1) {
                new DialogRename(this);
            }
        });
        group2.appendChild(this.buttonRename);

        this.buttonCopy.dataset.action = "copy";
        this.appendIcon(this.buttonCopy, "buttonCopy");
        this.buttonCopy.disabled = true;
        this.buttonCopy.addEventListener("click", () => {
            if (this.selectedFiles) {
                new DialogCopy(this, false);
            }
        });
        group2.appendChild(this.buttonCopy);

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

        const group3 = currentDocument.createElement("div");
        group3.classList.add(CssSelectors.HEADER_BUTTONS);

        this.appendIcon(this.buttonList, "buttonFilesList");
        this.buttonList.dataset.action = "list";
        this.buttonList.addEventListener("click", (event) => {
            event.stopPropagation();
            this.document.dispatchEvent(new CustomEvent(Events.SET_DISPLAY_FILES, {detail: BoxFiles.MODE_FILES_LIST}));
        });
        group3.appendChild(this.buttonList);
        this.appendIcon(this.buttonTiles, "buttonFilesTiles");
        this.buttonTiles.dataset.action = "tiles";
        this.buttonTiles.addEventListener("click", (event) => {
            event.stopPropagation();
            this.document.dispatchEvent(new CustomEvent(Events.SET_DISPLAY_FILES, {detail: BoxFiles.MODE_FILES_TILES}));
        });
        group3.appendChild(this.buttonTiles);
        this.setButtonsDisplayFiles(BoxFiles.MODE_FILES_LIST); // same as default mode in BoxFiles
        blockHeader.appendChild(group3);

        const groupSearch = currentDocument.createElement("div"),
            groupSearchInner = currentDocument.createElement("p"),
            labelSearch = currentDocument.createElement("label"),
            iconSearch = currentDocument.createElement("span");
        groupSearch.classList.add(CssSelectors.HEADER_SEARCH);
        labelSearch.setAttribute("for", "fSearch");
        iconSearch.classList.add(CssSelectors.ICON);
        iconSearch.textContent = this.translate("labelSearch");
        const inputSearch = currentDocument.createElement("input");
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

        /* Windows puts the magnifier after the field, macOS before it - the DOM keeps one order
           and the token layer moves it with `order`, so it stays overridable from CSS */
        labelSearch.appendChild(inputSearch);
        labelSearch.appendChild(iconSearch);
        groupSearchInner.appendChild(labelSearch);
        groupSearch.appendChild(groupSearchInner);
        blockHeader.appendChild(groupSearch);

        currentDocument.body.appendChild(blockHeader);
    }

    private appendIcon(button: HTMLButtonElement, buttonText: TranslationKey) {
        const innerIcon = this.document.createElement("span");
        innerIcon.classList.add(CssSelectors.ICON);
        const innerText = this.document.createElement("span");
        innerText.innerText = this.translate(buttonText);
        button.title = this.translate(buttonText);
        button.appendChild(innerText);
        button.appendChild(innerIcon);
    }

    private appendFooter(currentDocument: Document) {
        this.buttonSelectFile = currentDocument.createElement("button");

        const blockFooter = currentDocument.createElement("footer");
        blockFooter.classList.add(CssSelectors.FOOTER);

        const blockStatusbar = currentDocument.createElement("div");
        blockStatusbar.classList.add(CssSelectors.FOOTER_STATUSBAR);
        blockFooter.appendChild(blockStatusbar);
        this.boxStatusbar = new BoxStatusbar(this, blockStatusbar);

        const blockButtons = currentDocument.createElement("div");
        blockButtons.classList.add(CssSelectors.FOOTER_BUTTONS);
        blockFooter.appendChild(blockButtons);
        this.buttonSelectFile.innerText = this.translate("buttonSelectFile");
        this.buttonSelectFile.dataset.action = "select";
        this.buttonSelectFile.disabled = true;
        this.buttonSelectFile.addEventListener("click", this.onSelectFile.bind(this));
        blockButtons.appendChild(this.buttonSelectFile);

        /* only in window mode: an embedded manager has no window to close, so the button would
           leave an empty rectangle on the page. A popup page that embeds the manager in an iframe
           - CKEditor's file browser, for instance - owns its window and puts its own Cancel there. */
        if (this.options.mode === Dosiero.MODE_WINDOW) {
            const buttonClose = currentDocument.createElement("button");
            buttonClose.innerText = this.translate("buttonClose");
            buttonClose.dataset.action = "close";
            buttonClose.addEventListener("click", this.close.bind(this));
            blockButtons.appendChild(buttonClose);
        }

        currentDocument.body.appendChild(blockFooter);
    }

    private onSelectFile() {
        if (typeof this.options.onSelectFile === "function") {
            this.options.onSelectFile(this.selectedFiles);
        }
        if (this.options.mode === Dosiero.MODE_WINDOW) {
            this.close();
        }
    }

    /* closing an iframe instance replaces the <html> element but not the Document, so without this
       a second manager over the same iframe would handle every event twice - the normal case for
       TinyMCE, whose file_picker_callback builds one on every click. Safe to call again. */
    public destroy() {
        /* an upload outlives the manager otherwise: the transfer keeps running and its handlers
           dispatch onto a document nothing listens on any more */
        this.connector.abortAll();
        Dosiero.EVENTS.forEach((event) => this.document.removeEventListener(event, this));
        this.boxFiles?.destroy();
        this.boxFolders?.destroy();
        this.boxStatusbar?.destroy();
        this.boxFiles = null;
        this.boxFolders = null;
        this.boxStatusbar = null;
        this.isOpen = false;
    }

    /* the way out for an embedded manager, which has no Close button of its own: tears the instance
       down, empties the iframe and calls the integrator's onClose. The window mode button uses it too. */
    public close() {
        this.destroy();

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
        const current = this.currentStorageInfo();
        const isReadOnly = current === null ? false : current.read_only;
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

    /** Null until the storages have been loaded, so callers must handle its absence. */
    currentStorageInfo(): Storage | null {
        return this.storages.find((storage: Storage) => storage.name === this.storageName) ?? null;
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
