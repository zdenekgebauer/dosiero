import {CssSelectors} from "../src/CssSelectors";
import {Dosiero} from "../src/Dosiero";
import ConfigInterface from "../src/ConfigInterface";
import TranslationInterface from "../src/TranslationInterface";
import {TranslationKey} from "../src/Translations";
import {Events} from "../src/Events";
import BoxFiles from "../src/BoxFiles";
import {FileData} from "../src/FileData";
import Upload from "../src/Upload";
import Storage from "../src/Storage";

describe("DosieroIframe", () => {
    let iframeTest: HTMLIFrameElement,
        iframeDocument: Document,
        configDosiero: ConfigInterface,
        xhrMock: Partial<XMLHttpRequest>;

    const oldXMLHttpRequest = window.XMLHttpRequest;

    /* every open() asks the server for the storages, so the mock belongs to the whole suite: an
       unmocked jsdom XMLHttpRequest really connects to the endpoint, which leaves requests in
       flight past the end of the test and keeps the jest worker from exiting */
    beforeEach(() => {
        xhrMock = {
            open: jest.fn(),
            send: jest.fn(),
            onreadystatechange: jest.fn(),
            setRequestHeader: jest.fn(),
            abort: jest.fn(),
            readyState: 4,
            status: 200,
            response: "{}",
        };
        jest.spyOn(window, "XMLHttpRequest").mockImplementation(() => xhrMock as XMLHttpRequest);
    });

    afterEach(() => {
        window.XMLHttpRequest = oldXMLHttpRequest;
    });

    /* a fresh iframe per test, not one for the whole file due CI */
    beforeEach(() => {
        document.body.innerHTML = "<iframe></iframe>";

        iframeTest = document.querySelector("iframe") as HTMLIFrameElement;
        iframeDocument = iframeTest.contentDocument as Document;
        configDosiero = {
            mode: Dosiero.MODE_IFRAME,
            endpoint: "https://localhost/",
            iframe: iframeTest,
            windowWidth: null,
            windowHeight: null,
            theme: "",
            onSelectFile: null,
            onClose: null,
        };
    });

    it("should create instance in iframe", () => {
        new Dosiero(configDosiero).open();

        expect(xhrMock.open).toHaveBeenCalledWith("GET", configDosiero.endpoint + "?action=storages", true);
        expect(iframeDocument.querySelector("link")!.href).toContain("themes/default.min.css");

        const boxHeader = iframeDocument.querySelector("header") as HTMLElement;
        expect(boxHeader).toBeTruthy();
        expect(boxHeader.classList.contains(CssSelectors.HEADER)).toBeTruthy();

        const inputFile = boxHeader.querySelector('input[type="file"]') as HTMLInputElement;
        expect(inputFile).toBeTruthy();
        expect(inputFile.multiple).toBeTruthy();

        const buttonUpload = boxHeader.querySelector('button[data-action="upload"]') as HTMLButtonElement;
        expect(buttonUpload).toBeTruthy();
        expect(buttonUpload.disabled).toBeTruthy();

        const buttonMkdir = boxHeader.querySelector('button[data-action="mkdir"]') as HTMLButtonElement;
        expect(buttonMkdir).toBeTruthy();
        expect(buttonMkdir.disabled).toBeTruthy();

        const buttonDelete = boxHeader.querySelector('button[data-action="delete"]') as HTMLButtonElement;
        expect(buttonDelete).toBeTruthy();
        expect(buttonDelete.disabled).toBeTruthy();

        const buttonRename = boxHeader.querySelector('button[data-action="rename"]') as HTMLButtonElement;
        expect(buttonRename).toBeTruthy();
        expect(buttonRename.disabled).toBeTruthy();

        const buttonCopy = boxHeader.querySelector('button[data-action="copy"]') as HTMLButtonElement;
        expect(buttonCopy).toBeTruthy();
        expect(buttonCopy.disabled).toBeTruthy();

        const buttonMove = boxHeader.querySelector('button[data-action="move"]') as HTMLButtonElement;
        expect(buttonMove).toBeTruthy();
        expect(buttonMove.disabled).toBeTruthy();

        const boxFolders = iframeDocument.querySelector(".dsr-folders") as HTMLDivElement;
        expect(boxFolders).toBeTruthy();

        const boxFiles = iframeDocument.querySelector(".dsr-files") as HTMLDivElement;
        expect(boxFiles).toBeTruthy();

        const boxFooter = iframeDocument.querySelector("footer") as HTMLElement;
        expect(boxFooter).toBeTruthy();
        expect(boxFooter.classList.contains(CssSelectors.FOOTER)).toBeTruthy();

        const boxStatusbar = boxFooter.querySelector(".dsr-footer-statusbar") as HTMLDivElement;
        expect(boxStatusbar).toBeTruthy();

        const buttonOk = boxFooter.querySelector('button[data-action="select"]') as HTMLButtonElement;
        expect(buttonOk).toBeTruthy();
        expect(buttonOk.disabled).toBeTruthy();

        /* an embedded manager has no window to close, so the button would only leave an empty
           rectangle behind - the page that embeds it decides how the user backs out */
        expect(boxFooter.querySelector('button[data-action="close"]')).toBeNull();
    });

    it("closes when the host page asks it to", () => {
        const mockCloseCallback = jest.fn();

        const clonedConfig = {...configDosiero};
        clonedConfig.onClose = mockCloseCallback;

        const dosiero = new Dosiero(clonedConfig).open();
        dosiero.close();

        expect(mockCloseCallback.mock.calls.length).toBe(1);
        expect(iframeDocument.body.textContent).toEqual("");
        expect(iframeDocument.title).toEqual("");
    });

    it("must pass selected files and stay open", () => {
        const mockSelectCallback = jest.fn(),
            mockCloseCallback = jest.fn();

        const clonedConfig = {...configDosiero};
        clonedConfig.onSelectFile = mockSelectCallback;
        clonedConfig.onClose = mockCloseCallback;

        new Dosiero(clonedConfig).open();
        iframeDocument.querySelector('[data-action="select"]')!.dispatchEvent(new MouseEvent("click"));

        expect(mockSelectCallback.mock.calls.length).toBe(1);
        expect(mockSelectCallback.mock.calls[0][0]).toEqual([]);
        expect(mockCloseCallback).not.toHaveBeenCalled();
        expect(iframeDocument.querySelector('[data-action="select"]')).toBeTruthy();
    });

    it("must pass confirmed file and stay open", () => {
        const mockSelectCallback = jest.fn();

        const clonedConfig = {...configDosiero};
        clonedConfig.onSelectFile = mockSelectCallback;

        const dosiero = new Dosiero(clonedConfig).open(),
            file = new FileData("dummy.pdf", "http://dummy.pdf", FileData.TYPE_FILE);
        dosiero.document.dispatchEvent(new CustomEvent(Events.FILE_SELECT, {detail: {files: [file], confirmed: true}}));

        expect(mockSelectCallback).toHaveBeenCalledWith([file]);
        expect(iframeDocument.querySelector('[data-action="select"]')).toBeTruthy();
    });

    it("must trigger event about file mode", () => {
        new Dosiero(configDosiero).open();

        const buttonList = iframeDocument.querySelector('button[data-action="list"]') as HTMLButtonElement,
            buttonTiles = iframeDocument.querySelector('button[data-action="tiles"]') as HTMLButtonElement;
        const spyMode = jest.fn();
        iframeDocument.addEventListener(Events.SET_DISPLAY_FILES, spyMode);

        buttonList.dispatchEvent(new MouseEvent("click"));
        buttonTiles.dispatchEvent(new MouseEvent("click"));
        expect(spyMode).toHaveBeenCalled();
        expect(spyMode.mock.calls[0][0].detail).toEqual(BoxFiles.MODE_FILES_LIST);
        expect(spyMode.mock.calls[1][0].detail).toEqual(BoxFiles.MODE_FILES_TILES);
    });

    it("must trigger event about filter files", () => {
        new Dosiero(configDosiero).open();

        const inputFilter = iframeDocument.querySelector('[type="search"]') as HTMLInputElement,
            spyFilter = jest.fn();
        iframeDocument.addEventListener(Events.SET_FILTER_FILES, spyFilter);

        inputFilter.value = "name";
        inputFilter.dispatchEvent(new Event("keyup"));
        inputFilter.value = "name2";
        inputFilter.dispatchEvent(new Event("search"));
        expect(spyFilter).toHaveBeenCalledTimes(2);
        expect(spyFilter.mock.calls[0][0].detail).toEqual("name");
        expect(spyFilter.mock.calls[1][0].detail).toEqual("name2");
    });

    it("must open dialog new folder", () => {
        const dosiero = new Dosiero(configDosiero).open(),
            button = iframeDocument.querySelector('button[data-action="mkdir"]') as HTMLButtonElement;

        expect(dosiero.document.querySelector(".dsr-dialog")).toBeFalsy();
        button.dispatchEvent(new MouseEvent("click"));
        expect(dosiero.document.querySelector(".dsr-dialog")).toBeTruthy();
    });

    it("must show dialog about server error", () => {
        const dosiero = new Dosiero(configDosiero).open();

        dosiero.document.dispatchEvent(new CustomEvent(Events.SERVER_ERROR, {detail: "error message"}));

        const dialog = dosiero.document.querySelector(".dsr-dialog") as HTMLDivElement;
        expect(dialog).toBeTruthy();
        expect(dialog.classList.contains(CssSelectors.DIALOG_CONFIRM)).toBeTruthy();
        expect(dialog.innerHTML).toContain("error message");
    });

    it("must show dialog about connection error", () => {
        const dosiero = new Dosiero(configDosiero).open();

        dosiero.document.dispatchEvent(new CustomEvent(Events.CONNECTION_ERROR, {detail: "connection message"}));

        const dialog = dosiero.document.querySelector(".dsr-dialog") as HTMLDivElement;
        expect(dialog).toBeTruthy();
        expect(dialog.classList.contains(CssSelectors.DIALOG_CONFIRM)).toBeTruthy();
        expect(dialog.innerHTML).toContain("connection message");
    });

    it("must show confirm dialog on delete ", () => {
        const dosiero = new Dosiero(configDosiero).open(),
            button = iframeDocument.querySelector('button[data-action="delete"]') as HTMLButtonElement;
        dosiero.selectedFiles = [new FileData("dummy.txt", "https://dummy.txt", FileData.TYPE_FILE)];

        button.dispatchEvent(new MouseEvent("click"));
        const dialog = dosiero.document.querySelector(".dsr-dialog") as HTMLDivElement;
        expect(dialog).toBeTruthy();
        expect(dialog.classList.contains(CssSelectors.DIALOG_CONFIRM)).toBeTruthy();

        const spyDelete = jest.fn(() => Promise.resolve());
        const mockConnector = {
            delete: spyDelete,
            mkdir: jest.fn(() => Promise.resolve()),
            rename: jest.fn(() => Promise.resolve()),
            copy: jest.fn(() => Promise.resolve()),
            move: jest.fn(() => Promise.resolve()),
            upload: jest.fn(() => Promise.resolve()),
            uploadAbort: jest.fn(() => Promise.resolve()),
            loadFiles: jest.fn(() => Promise.resolve()),
            abortAll: jest.fn(),
        };

        dosiero._setConnector(mockConnector);
        dialog.querySelector('button[type="submit"]')!.dispatchEvent(new Event("click"));
        expect(spyDelete).toHaveBeenCalled();
    });

    it("must show rename dialog", () => {
        const dosiero = new Dosiero(configDosiero).open(),
            button = iframeDocument.querySelector('button[data-action="rename"]') as HTMLButtonElement;
        dosiero.selectedFiles = [new FileData("dummy.txt", "https://dummy.txt", FileData.TYPE_FILE)];

        button.dispatchEvent(new MouseEvent("click"));
        const dialog = dosiero.document.querySelector(".dsr-dialog") as HTMLDivElement;
        expect(dialog).toBeTruthy();
        expect(dialog.classList.contains(CssSelectors.DIALOG_RENAME)).toBeTruthy();
        expect(dialog.querySelector("input")!.value).toEqual("dummy.txt");
    });

    it("must show copy dialog", () => {
        const dosiero = new Dosiero(configDosiero).open(),
            button = iframeDocument.querySelector('button[data-action="copy"]') as HTMLButtonElement;
        dosiero.selectedFiles = [new FileData("dummy.txt", "https://dummy.txt", FileData.TYPE_FILE)];

        button.dispatchEvent(new MouseEvent("click"));
        const dialog = dosiero.document.querySelector(".dsr-dialog") as HTMLDivElement;
        expect(dialog).toBeTruthy();
        expect(dialog.classList.contains(CssSelectors.DIALOG_COPY)).toBeTruthy();
        expect(dialog.querySelector("header")!.innerText).toEqual("Copy to");
    });

    it("must show move dialog", () => {
        const dosiero = new Dosiero(configDosiero).open(),
            button = iframeDocument.querySelector('button[data-action="move"]') as HTMLButtonElement;
        dosiero.selectedFiles = [new FileData("dummy.txt", "https://dummy.txt", FileData.TYPE_FILE)];

        button.dispatchEvent(new MouseEvent("click"));
        const dialog = dosiero.document.querySelector(".dsr-dialog") as HTMLDivElement;
        expect(dialog).toBeTruthy();
        expect(dialog.classList.contains(CssSelectors.DIALOG_COPY)).toBeTruthy();
        expect(dialog.querySelector("header")!.innerText).toEqual("Move to");
    });

    it("upload button click must trigger event on input file", () => {
        new Dosiero(configDosiero).open();
        const inputFile = iframeDocument.querySelector('input[type="file"]') as HTMLInputElement,
            button = iframeDocument.querySelector('button[data-action="upload"]') as HTMLButtonElement,
            spyInput = jest.fn();
        inputFile.addEventListener("click", spyInput);

        button.dispatchEvent(new Event("click"));
        expect(spyInput).toHaveBeenCalled();
    });

    it("upload button click must trigger event on input file", () => {
        new Dosiero(configDosiero).open();
        const inputFile = iframeDocument.querySelector('input[type="file"]') as HTMLInputElement,
            button = iframeDocument.querySelector('button[data-action="upload"]') as HTMLButtonElement,
            spyInput = jest.fn();
        inputFile.addEventListener("click", spyInput);

        button.dispatchEvent(new Event("click"));
        expect(spyInput).toHaveBeenCalled();
    });

    test("requests triggered by events", () => {
        const dosiero = new Dosiero(configDosiero).open();
        const buttonReload = iframeDocument.querySelector('button[data-action="reload"]') as HTMLButtonElement;
        const spyLoadFiles = jest.fn(() => Promise.resolve());
        const spyMkdir = jest.fn(() => Promise.resolve());
        const spyRename = jest.fn(() => Promise.resolve());
        const spyCopy = jest.fn(() => Promise.resolve());
        const spyMove = jest.fn(() => Promise.resolve());
        const spyUploadStart = jest.fn(() => Promise.resolve());
        const spyUploadAbort = jest.fn(() => Promise.resolve());
        const mockConnector = {
            loadFiles: spyLoadFiles,
            mkdir: spyMkdir,
            rename: spyRename,
            copy: spyCopy,
            move: spyMove,
            upload: spyUploadStart,
            uploadAbort: spyUploadAbort,
            abortAll: jest.fn(),
        };

        dosiero._setConnector(mockConnector);
        dosiero.document.dispatchEvent(new CustomEvent(Events.MKDIR, {detail: "new-folder"}));
        expect(spyMkdir).toHaveBeenCalledWith("", "", "new-folder");
        dosiero.document.dispatchEvent(new CustomEvent(Events.RENAME, {detail: {old: "old-name", new: "new-name"}}));
        expect(spyRename).toHaveBeenCalledWith("", "", "old-name", "new-name");
        dosiero.document.dispatchEvent(
            new CustomEvent(Events.COPY, {
                detail: {
                    target_storage: "storage2",
                    target_path: "/some/path",
                },
            }),
        );
        expect(spyCopy).toHaveBeenCalledWith("", "", [], "storage2", "/some/path");
        dosiero.document.dispatchEvent(
            new CustomEvent(Events.MOVE, {
                detail: {
                    target_storage: "storage2",
                    target_path: "/some/path",
                },
            }),
        );
        expect(spyMove).toHaveBeenCalledWith("", "", [], "storage2", "/some/path");

        const upload = new Upload(new File(["dummy"], "dummy.txt", {type: "text/plain"}));
        dosiero.document.dispatchEvent(new CustomEvent(Events.UPLOAD_START, {detail: {upload: upload}}));
        expect(spyUploadStart).toHaveBeenCalledWith("", "", upload);
        dosiero.document.dispatchEvent(new CustomEvent(Events.UPLOAD_ABORT, {detail: {upload: upload}}));
        /* the id, not the object: uploadAbort looks the request up in a map keyed by it, so passing
           the Upload matched nothing and the transfer ran on after the dialog said it was cancelled */
        expect(spyUploadAbort).toHaveBeenCalledWith(upload.uploadId);
        dosiero.document.dispatchEvent(new CustomEvent(Events.UPLOAD_RESOLVED));
        expect(spyLoadFiles).toHaveBeenCalledWith("", "", true);
        buttonReload.dispatchEvent(new MouseEvent("click"));
        expect(spyLoadFiles).toHaveBeenCalledTimes(2);
    });

    test("handle select files", () => {
        const dosiero = new Dosiero(configDosiero).open();
        const buttonDelete = iframeDocument.querySelector('button[data-action="delete"]') as HTMLButtonElement;
        const buttonRename = iframeDocument.querySelector('button[data-action="rename"]') as HTMLButtonElement;
        const buttonCopy = iframeDocument.querySelector('button[data-action="copy"]') as HTMLButtonElement;
        const buttonMove = iframeDocument.querySelector('button[data-action="move"]') as HTMLButtonElement;
        const buttonSelect = iframeDocument.querySelector('button[data-action="select"]') as HTMLButtonElement;

        expect(buttonDelete.disabled).toBeTruthy();
        expect(buttonRename.disabled).toBeTruthy();
        expect(buttonCopy.disabled).toBeTruthy();
        expect(buttonMove.disabled).toBeTruthy();
        expect(buttonSelect.disabled).toBeTruthy();

        dosiero.document.dispatchEvent(
            new CustomEvent(Events.FILE_SELECT, {
                detail: {files: [new FileData("dummy.txt", "http://dummy.txt", FileData.TYPE_FILE)]},
            }),
        );
        expect(buttonDelete.disabled).toBeFalsy();
        expect(buttonRename.disabled).toBeFalsy();
        expect(buttonCopy.disabled).toBeFalsy();
        expect(buttonMove.disabled).toBeFalsy();
        expect(buttonSelect.disabled).toBeFalsy();

        dosiero.document.dispatchEvent(
            new CustomEvent(Events.STORAGES_ALL_LOADED, {detail: [new Storage("local", false, [])]}),
        );
        dosiero.document.dispatchEvent(
            new CustomEvent(Events.FILE_SELECT, {
                detail: {
                    files: [
                        new FileData("dummy.txt", "http://dummy.txt", FileData.TYPE_FILE),
                        new FileData("dummy2.txt", "http://dummy2.txt", FileData.TYPE_FILE),
                    ],
                },
            }),
        );
        expect(buttonRename.disabled).toBeTruthy();
    });

    test("handle select files in read only storage", () => {
        const dosiero = new Dosiero(configDosiero).open();
        const buttonDelete = iframeDocument.querySelector('button[data-action="delete"]') as HTMLButtonElement;
        const buttonRename = iframeDocument.querySelector('button[data-action="rename"]') as HTMLButtonElement;
        const buttonCopy = iframeDocument.querySelector('button[data-action="copy"]') as HTMLButtonElement;
        const buttonMove = iframeDocument.querySelector('button[data-action="move"]') as HTMLButtonElement;
        const buttonSelect = iframeDocument.querySelector('button[data-action="select"]') as HTMLButtonElement;

        const mockConnector = {
            loadFiles: jest.fn(() => Promise.resolve()),
            abortAll: jest.fn(),
        };
        dosiero._setConnector(mockConnector);
        dosiero.document.dispatchEvent(
            new CustomEvent(Events.STORAGES_ALL_LOADED, {detail: [new Storage("readonly", true, [])]}),
        );
        dosiero.document.dispatchEvent(
            new CustomEvent(Events.FILE_SELECT, {
                detail: {files: [new FileData("dummy.txt", "http://dummy.txt", FileData.TYPE_FILE)]},
            }),
        );
        expect(buttonDelete.disabled).toBeTruthy();
        expect(buttonRename.disabled).toBeTruthy();
        expect(buttonCopy.disabled).toBeTruthy();
        expect(buttonMove.disabled).toBeTruthy();
        expect(buttonSelect.disabled).toBeFalsy();
    });

    /* the casts are the point: TypeScript now rejects an unknown key outright, but a consumer in
       plain JavaScript can still pass one, and it must be ignored rather than added */
    test("custom translations", () => {
        configDosiero.translations = {
            labelName: "Název:",
            invalidTranslation: "Custom",
        } as TranslationInterface;
        const dosiero = new Dosiero(configDosiero).open();

        expect(dosiero.translate("labelName")).toEqual("Název:");
        expect(dosiero.translate("invalidTranslation" as TranslationKey)).toEqual("invalidTranslation");
    });
});
