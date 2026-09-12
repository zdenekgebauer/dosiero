import {CssSelectors} from "../src/CssSelectors";
import BoxFiles from "../src/BoxFiles";
import {Events} from "../src/Events";
import {FileData} from "../src/FileData";
import {Dosiero} from "../src/Dosiero";

describe("BoxFiles", () => {
    const dosieroMock: Dosiero = <Dosiero>{
        document: document,
        translate(token: string): string {
            return token;
        },
        currentStorage(): string {
            return "local";
        },
        currentStorageInfo(): null {
            return null;
        },
        currentPath(): string {
            return "";
        },
    };

    it("must render empty box on init", () => {
        const div = document.createElement("div") as HTMLElement;
        new BoxFiles(dosieroMock, div, BoxFiles.MODE_FILES_TILES);
        expect(div.innerHTML).toEqual("");
        expect(div.classList.contains(CssSelectors.FILES_TILES)).toBeTruthy();
    });

    it("must render empty block without valid  files", () => {
        const div = document.createElement("div") as HTMLElement;
        new BoxFiles(dosieroMock, div, "");

        dosieroMock.document.dispatchEvent(new CustomEvent(Events.FILES_LOADED));
        expect(div.textContent).toEqual("");
    });

    it("must  render files", () => {
        const div = document.createElement("div") as HTMLElement;
        new BoxFiles(dosieroMock, div, "");

        const file = new FileData("image.jpg", "https://example.com/image.jpg", FileData.TYPE_FILE);
        file.size = 10;
        file.modified = new Date();

        const file2 = new FileData("photo.jpg", "https://example.com/photo.jpg", FileData.TYPE_FILE);
        file2.thumbnail = "data:image/jpeg;base64,iVBORw0";

        const folder = new FileData("folder", "https://example.com/folder/", FileData.TYPE_DIR);

        dosieroMock.document.dispatchEvent(new CustomEvent(Events.FILES_LOADED, {detail: [file, folder, file2]}));

        let boxFile = div.querySelector('[data-file="' + file.name + '"]') as HTMLElement;
        expect(boxFile).toBeTruthy();

        expect(boxFile.querySelector(".dsr-file-name")!.textContent).toEqual(file.name);
        expect(boxFile.querySelector(".dsr-file-size")!.textContent).toEqual("10 B");
        let boxImage = boxFile.querySelector(".dsr-file-image") as HTMLElement;
        expect(boxImage).toBeTruthy();
        expect(boxImage.classList.contains(CssSelectors.ICON_FILE)).toBeTruthy();
        expect(boxImage.querySelector("img")).toBeTruthy();

        boxFile = div.querySelector('[data-file="' + folder.name + '"]') as HTMLElement;
        expect(boxFile).toBeTruthy();

        expect(boxFile.querySelector(".dsr-file-name")!.textContent).toEqual(folder.name);
        expect(boxFile.querySelector(".dsr-file-size")).toBeFalsy();
        boxImage = boxFile.querySelector(".dsr-file-image") as HTMLElement;
        expect(boxImage).toBeTruthy();
        expect(boxImage.classList.contains(CssSelectors.ICON_FOLDER)).toBeTruthy();
        expect(boxImage.querySelector("img")).toBeTruthy();

        boxFile = div.querySelector('[data-file="' + file2.name + '"]') as HTMLElement;
        boxImage = boxFile.querySelector(".dsr-file-image") as HTMLElement;
        expect(boxImage).toBeTruthy();
        expect(boxImage.classList.contains(CssSelectors.ICON_FILE)).toBeFalsy();
        expect(boxImage.classList.contains(CssSelectors.ICON_FOLDER)).toBeFalsy();
        expect(boxImage.querySelector("img")).toBeTruthy();
    });

    it("must  render filtered files", () => {
        const div = document.createElement("div") as HTMLElement;
        new BoxFiles(dosieroMock, div, "");

        const file = new FileData("image.jpg", "https://example.com/image.jpg", FileData.TYPE_FILE),
            file2 = new FileData("photo.jpg", "https://example.com/photo.jpg", FileData.TYPE_FILE),
            folder = new FileData("folder", "https://example.com/folder/", FileData.TYPE_DIR),
            folder2 = new FileData("subfolder", "https://example.com/subfolder/", FileData.TYPE_DIR);

        dosieroMock.document.dispatchEvent(
            new CustomEvent(Events.FILES_LOADED, {detail: [file, file2, folder, folder2]}),
        );
        dosieroMock.document.dispatchEvent(new CustomEvent(Events.SET_FILTER_FILES, {detail: "image"}));

        expect(div.querySelector('[data-file="' + file.name + '"]')).toBeTruthy();
        expect(div.querySelectorAll("[data-file]").length).toBe(1);

        dosieroMock.document.dispatchEvent(new CustomEvent(Events.SET_FILTER_FILES, {detail: "folder"}));
        expect(div.querySelector('[data-file="' + folder.name + '"]')).toBeTruthy();
        expect(div.querySelector('[data-file="' + folder2.name + '"]')).toBeTruthy();
        expect(div.querySelectorAll("[data-file]").length).toBe(2);
    });

    it("mut trigger event when click on file", () => {
        const div = document.createElement("div") as HTMLElement;
        new BoxFiles(dosieroMock, div, "");

        const file = new FileData("image.jpg", "https://example.com/image.jpg", FileData.TYPE_FILE),
            file2 = new FileData("photo.jpg", "https://example.com/photo.jpg", FileData.TYPE_FILE);

        dosieroMock.document.dispatchEvent(new CustomEvent(Events.FILES_LOADED, {detail: [file, file2]}));

        const handler = jest.fn();
        dosieroMock.document.addEventListener(Events.FILE_SELECT, handler);

        const boxFile = div.querySelector('[data-file="' + file.name + '"]') as HTMLElement;
        boxFile.dispatchEvent(new MouseEvent("click"));

        expect(boxFile.classList.contains(CssSelectors.SELECTED)).toBeTruthy();
        expect(
            div.querySelector('[data-file="' + file2.name + '"]')!.classList.contains(CssSelectors.SELECTED),
        ).toBeFalsy();

        expect(handler).toHaveBeenCalled();
        expect(handler.mock.calls[0][0].detail.files[0]).toBeInstanceOf(FileData);
        expect(handler.mock.calls[0][0].detail.files[0].name).toBe(file.name);
    });

    test("must select files with shift key", () => {
        const div = document.createElement("div") as HTMLElement;
        new BoxFiles(dosieroMock, div, "");

        const file = new FileData("photo1.jpg", "https://example.com/photo.jpg", FileData.TYPE_FILE),
            file2 = new FileData("photo2.jpg", "https://example.com/photo2.jpg", FileData.TYPE_FILE),
            file3 = new FileData("photo3.jpg", "https://example.com/photo3.jpg", FileData.TYPE_FILE),
            file4 = new FileData("photo4.jpg", "https://example.com/photo4.jpg", FileData.TYPE_FILE);

        document.dispatchEvent(new CustomEvent(Events.FILES_LOADED, {detail: [file, file2, file3, file4]}));

        const handler = jest.fn();
        document.addEventListener(Events.FILE_SELECT, handler);

        const boxFile = div.querySelector('[data-file="' + file.name + '"]') as HTMLElement,
            boxFile2 = div.querySelector('[data-file="' + file2.name + '"]') as HTMLElement,
            boxFile3 = div.querySelector('[data-file="' + file3.name + '"]') as HTMLElement,
            boxFile4 = div.querySelector('[data-file="' + file4.name + '"]') as HTMLElement;

        // no file selected, click on file2
        boxFile2.dispatchEvent(new MouseEvent("click", {shiftKey: true}));
        expect(boxFile.classList.contains(CssSelectors.SELECTED)).toBeFalsy();
        expect(boxFile2.classList.contains(CssSelectors.SELECTED)).toBeTruthy();
        expect(boxFile3.classList.contains(CssSelectors.SELECTED)).toBeFalsy();
        expect(boxFile4.classList.contains(CssSelectors.SELECTED)).toBeFalsy();
        expect(handler).toHaveBeenCalled();
        expect(handler.mock.calls[0][0].detail.files[0].name).toBe(file2.name);

        // click on file 3, should select file 2,3
        boxFile3.dispatchEvent(new MouseEvent("click", {shiftKey: true}));
        expect(boxFile.classList.contains(CssSelectors.SELECTED)).toBeFalsy();
        expect(boxFile2.classList.contains(CssSelectors.SELECTED)).toBeTruthy();
        expect(boxFile3.classList.contains(CssSelectors.SELECTED)).toBeTruthy();
        expect(boxFile4.classList.contains(CssSelectors.SELECTED)).toBeFalsy();
        expect(handler.mock.calls[1][0].detail.files[0].name).toBe(file2.name);
        expect(handler.mock.calls[1][0].detail.files[1].name).toBe(file3.name);

        // click on file 1, should select file 1-3
        boxFile.dispatchEvent(new MouseEvent("click", {shiftKey: true}));
        expect(boxFile.classList.contains(CssSelectors.SELECTED)).toBeTruthy();
        expect(boxFile2.classList.contains(CssSelectors.SELECTED)).toBeTruthy();
        expect(boxFile3.classList.contains(CssSelectors.SELECTED)).toBeTruthy();
        expect(boxFile4.classList.contains(CssSelectors.SELECTED)).toBeFalsy();
        expect(handler.mock.calls[2][0].detail.files[0].name).toBe(file.name);
        expect(handler.mock.calls[2][0].detail.files[1].name).toBe(file2.name);
        expect(handler.mock.calls[2][0].detail.files[2].name).toBe(file3.name);
    });

    test("must select files with ctrl key", () => {
        const div = document.createElement("div") as HTMLElement;
        new BoxFiles(dosieroMock, div, "");

        const file = new FileData("photo1.jpg", "https://example.com/photo.jpg", FileData.TYPE_FILE),
            file2 = new FileData("photo2.jpg", "https://example.com/photo2.jpg", FileData.TYPE_FILE),
            file3 = new FileData("photo3.jpg", "https://example.com/photo3.jpg", FileData.TYPE_FILE),
            file4 = new FileData("photo4.jpg", "https://example.com/photo4.jpg", FileData.TYPE_FILE);

        document.dispatchEvent(new CustomEvent(Events.FILES_LOADED, {detail: [file, file2, file3, file4]}));

        const handler = jest.fn();
        document.addEventListener(Events.FILE_SELECT, handler);

        const boxFile = div.querySelector('[data-file="' + file.name + '"]') as HTMLElement,
            boxFile2 = div.querySelector('[data-file="' + file2.name + '"]') as HTMLElement,
            boxFile3 = div.querySelector('[data-file="' + file3.name + '"]') as HTMLElement,
            boxFile4 = div.querySelector('[data-file="' + file4.name + '"]') as HTMLElement;

        // no file selected, click on file2
        boxFile2.dispatchEvent(new MouseEvent("click", {ctrlKey: true}));
        expect(boxFile.classList.contains(CssSelectors.SELECTED)).toBeFalsy();
        expect(boxFile2.classList.contains(CssSelectors.SELECTED)).toBeTruthy();
        expect(boxFile3.classList.contains(CssSelectors.SELECTED)).toBeFalsy();
        expect(boxFile4.classList.contains(CssSelectors.SELECTED)).toBeFalsy();
        expect(handler).toHaveBeenCalled();
        expect(handler.mock.calls[0][0].detail.files[0].name).toBe(file2.name);

        // file2 selected, click on file4
        boxFile4.dispatchEvent(new MouseEvent("click", {ctrlKey: true}));
        expect(boxFile.classList.contains(CssSelectors.SELECTED)).toBeFalsy();
        expect(boxFile2.classList.contains(CssSelectors.SELECTED)).toBeTruthy();
        expect(boxFile3.classList.contains(CssSelectors.SELECTED)).toBeFalsy();
        expect(boxFile4.classList.contains(CssSelectors.SELECTED)).toBeTruthy();
        expect(handler.mock.calls[1][0].detail.files[0].name).toBe(file2.name);
        expect(handler.mock.calls[1][0].detail.files[1].name).toBe(file4.name);

        // file 2,4 selected, click on file2
        boxFile2.dispatchEvent(new MouseEvent("click", {ctrlKey: true}));
        expect(boxFile.classList.contains(CssSelectors.SELECTED)).toBeFalsy();
        expect(boxFile2.classList.contains(CssSelectors.SELECTED)).toBeFalsy();
        expect(boxFile3.classList.contains(CssSelectors.SELECTED)).toBeFalsy();
        expect(boxFile4.classList.contains(CssSelectors.SELECTED)).toBeTruthy();
        expect(handler).toHaveBeenCalled();
        expect(handler.mock.calls[2][0].detail.files[0].name).toBe(file4.name);
    });

    it("must set css class by display mode", () => {
        const div = document.createElement("div") as HTMLElement;
        new BoxFiles(dosieroMock, div, "");

        expect(div.classList.contains(CssSelectors.FILES_TILES)).toBeTruthy();
        expect(div.classList.contains(CssSelectors.FILES_LIST)).toBeFalsy();

        dosieroMock.document.dispatchEvent(
            new CustomEvent(Events.SET_DISPLAY_FILES, {detail: BoxFiles.MODE_FILES_LIST}),
        );
        expect(div.classList.contains(CssSelectors.FILES_TILES)).toBeFalsy();
        expect(div.classList.contains(CssSelectors.FILES_LIST)).toBeTruthy();

        dosieroMock.document.dispatchEvent(new CustomEvent(Events.SET_DISPLAY_FILES, {detail: "invalid"}));
        expect(div.classList.contains(CssSelectors.FILES_TILES)).toBeTruthy();
        expect(div.classList.contains(CssSelectors.FILES_LIST)).toBeFalsy();
    });

    it("must catch drop event", () => {
        const div = document.createElement("div") as HTMLElement;
        new BoxFiles(dosieroMock, div, "");
        const dropFiles = [new File(["dummy"], "dummy.txt", {type: "text/plain"})];

        // DragEvent is not supported
        const dropEvent = new Event("drop", {bubbles: true});
        Object.assign(dropEvent, {
            dataTransfer: {
                files: dropFiles,
            },
        });

        const handler = jest.fn();
        div.addEventListener("drop", handler);
        div.dispatchEvent(dropEvent);

        expect(handler).toHaveBeenCalled();
    });

    test("event dragover is prevented", () => {
        const div = document.createElement("div") as HTMLElement;
        new BoxFiles(dosieroMock, div, "");

        // DragEvent is not supported
        const dragEvent = new Event("dragover", {bubbles: true});
        Object.assign(dragEvent);

        const handler = jest.fn();
        document.addEventListener("dragover", handler);
        div.dispatchEvent(dragEvent);

        expect(handler).toHaveBeenCalledTimes(0);
    });

    it("must trigger event on dblclick event", () => {
        const div = document.createElement("div") as HTMLElement;
        new BoxFiles(dosieroMock, div, BoxFiles.MODE_FILES_TILES);

        const file = new FileData("image.jpg", "https://example.com/image.jpg", FileData.TYPE_FILE);
        file.size = 10;
        file.modified = new Date();

        const file2 = new FileData("photo.jpg", "https://example.com/photo.jpg", FileData.TYPE_FILE);
        file2.thumbnail = "data:image/jpeg;base64,iVBORw0";

        const folder = new FileData("folder", "https://example.com/folder/", FileData.TYPE_DIR);

        dosieroMock.document.dispatchEvent(new CustomEvent(Events.FILES_LOADED, {detail: [file, folder, file2]}));

        const handlerFile = jest.fn();
        dosieroMock.document.addEventListener(Events.FILE_SELECT, handlerFile);
        const handlerFolder = jest.fn();
        dosieroMock.document.addEventListener(Events.FOLDER_SELECT, handlerFolder);

        div.querySelector('[data-file="' + file.name + '"]')!.dispatchEvent(new MouseEvent("dblclick"));
        div.querySelector('[data-file="' + folder.name + '"]')!.dispatchEvent(new MouseEvent("dblclick"));

        expect(handlerFile).toHaveBeenCalled();
        expect(handlerFile.mock.calls[0][0].detail.files[0]).toBeInstanceOf(FileData);
        expect(handlerFile.mock.calls[0][0].detail.confirmed).toBeTruthy();

        expect(handlerFolder).toHaveBeenCalled();
        expect(handlerFolder.mock.calls[0][0].detail.storage).toEqual(dosieroMock.currentStorage());
        expect(handlerFolder.mock.calls[0][0].detail.path).toEqual("folder");
    });

    it("must trigger event with path separated from the current folder on dblclick event", () => {
        const subFolderMock: Dosiero = <Dosiero>{...dosieroMock, currentPath: () => "documents/2026"};
        const div = document.createElement("div") as HTMLElement;
        new BoxFiles(subFolderMock, div, BoxFiles.MODE_FILES_TILES);

        const folder = new FileData("folder", "https://example.com/folder/", FileData.TYPE_DIR);
        subFolderMock.document.dispatchEvent(new CustomEvent(Events.FILES_LOADED, {detail: [folder]}));

        const handlerFolder = jest.fn();
        subFolderMock.document.addEventListener(Events.FOLDER_SELECT, handlerFolder);

        div.querySelector('[data-file="' + folder.name + '"]')!.dispatchEvent(new MouseEvent("dblclick"));

        expect(handlerFolder).toHaveBeenCalled();
        expect(handlerFolder.mock.calls[0][0].detail.path).toEqual("documents/2026/folder");
    });
});
