import {CssSelectors} from "./CssSelectors";
import {FileData} from "./FileData";
import {Events} from "./Events";
import Utils from "./Utils";
import {Dosiero} from "./Dosiero";
import DialogUpload from "./DialogUpload";

export default class BoxFiles {
    private readonly box: HTMLElement;
    private readonly app: Dosiero;
    private files: Array<FileData> = [];
    private lastSelectedIndex: number = -1;
    private filterFileName: string = "";
    /* values of the `filesAs` option, not class names - those live in CssSelectors and rename freely */
    static readonly MODE_FILES_TILES = "tiles";
    static readonly MODE_FILES_LIST = "list";

    /* one list for both directions, so an added event cannot be forgotten in destroy() */
    private static readonly EVENTS = [Events.FILES_LOADED, Events.SET_DISPLAY_FILES, Events.SET_FILTER_FILES];

    constructor(app: Dosiero, box: HTMLElement, displayMode: string) {
        this.app = app;
        this.box = box;
        this.box.classList.add(CssSelectors.FILES);
        this.setMode(displayMode);

        this.box.addEventListener("drop", (event) => {
            event.preventDefault();
            if (event.dataTransfer!.files.length > 0) {
                new DialogUpload(this.app, event.dataTransfer!.files);
            }
        });

        // prevent open file in browser
        this.box.addEventListener("dragover", (event) => {
            event.preventDefault();
        });

        BoxFiles.EVENTS.forEach((event) => this.app.document.addEventListener(event, this));
    }

    /** Releases the listeners this box put on the manager's document. See Dosiero.destroy(). */
    public destroy() {
        BoxFiles.EVENTS.forEach((event) => this.app.document.removeEventListener(event, this));
    }

    public handleEvent(event: CustomEvent) {
        switch (event.type) {
            case Events.SET_DISPLAY_FILES:
                this.setMode(event.detail.toString());
                break;
            case Events.SET_FILTER_FILES:
                this.filterFileName = event.detail.toString();
                this.refreshFiles();
                break;
            case Events.FILES_LOADED:
                this.files = event.detail || [];
                this.refreshFiles();
                break;
        }
    }

    /* paths carry no trailing slash, so the separator belongs between them - and nowhere at the root */
    private static joinPath(path: string, name: string): string {
        return path === "" ? name : path + "/" + name;
    }

    private refreshFiles(): void {
        this.box.innerHTML = "";

        // apply filter
        let filteredItems: Array<FileData> = this.files;
        if (this.filterFileName !== "") {
            filteredItems = this.files.filter((file: FileData) => {
                return file.name.toLowerCase().indexOf(this.filterFileName) !== -1;
            });
        }
        // order by name, folders first
        const filteredFolders = filteredItems.filter((item: FileData) => {
            return item.isDir();
        });
        filteredFolders.sort(function (obj1, obj2) {
            return obj1.name < obj2.name ? -1 : 1;
        });
        const filteredFiles = filteredItems.filter((item: FileData) => {
            return !item.isDir();
        });
        filteredFiles.sort(function (obj1, obj2) {
            return obj1.name < obj2.name ? -1 : 1;
        });
        filteredItems = filteredFolders.concat(filteredFiles);

        filteredItems.forEach((file) => {
            const fileElement = this.app.document.createElement("div");
            fileElement.dataset.file = file.name;
            fileElement.classList.add(CssSelectors.FILE);
            const fileNameElement = this.app.document.createElement("div");
            fileNameElement.textContent = file.name;
            fileNameElement.classList.add(CssSelectors.FILE_NAME);
            fileElement.appendChild(fileNameElement);
            if (file.isRegularFile()) {
                const fileSizeElement = this.app.document.createElement("div");
                fileSizeElement.textContent = Utils.formatSize(file.size);
                fileSizeElement.classList.add(CssSelectors.FILE_SIZE);
                fileElement.appendChild(fileSizeElement);
            }

            const fileImageContainerElement = this.app.document.createElement("div");
            fileImageContainerElement.classList.add(CssSelectors.FILE_IMAGE);
            const fileImageElement = this.app.document.createElement("img");
            if (file.thumbnail) {
                fileImageElement.src = file.thumbnail.toString();
            } else if (file.isDir()) {
                fileImageContainerElement.classList.add(CssSelectors.ICON_FOLDER);
            } else {
                fileImageContainerElement.classList.add(CssSelectors.ICON_FILE);
            }

            fileImageContainerElement.appendChild(fileImageElement);
            fileElement.appendChild(fileImageContainerElement);

            const modifiedElement = this.app.document.createElement("div");
            modifiedElement.innerText = Utils.formatDate(file.modified);
            modifiedElement.classList.add(CssSelectors.FILE_MODIFIED);
            fileElement.appendChild(modifiedElement);

            fileElement.addEventListener("click", (event) => {
                event.stopPropagation();
                if (fileElement.dataset.file) {
                    this.onSelectFile(fileElement.dataset.file, event.ctrlKey, event.shiftKey);
                }
            });
            fileElement.addEventListener("dblclick", (event) => {
                event.stopPropagation();
                const selectedItem = this.files.filter((file: FileData) => {
                    return fileElement.dataset.file === file.name;
                });
                if (selectedItem.length === 1) {
                    if (selectedItem[0].isDir()) {
                        this.app.document.dispatchEvent(
                            new CustomEvent(Events.FOLDER_SELECT, {
                                detail: {
                                    storage: this.app.currentStorage(),
                                    path: BoxFiles.joinPath(this.app.currentPath(), selectedItem[0].name),
                                },
                            }),
                        );
                    } else {
                        this.app.document.dispatchEvent(
                            new CustomEvent(Events.FILE_SELECT, {
                                detail: {
                                    files: [selectedItem[0]],
                                    confirmed: true,
                                },
                            }),
                        );
                    }
                }
            });

            this.box.appendChild(fileElement);
        });
    }

    private setMode(mode: string) {
        if (mode === BoxFiles.MODE_FILES_LIST) {
            this.box.classList.remove(CssSelectors.FILES_TILES);
            this.box.classList.add(CssSelectors.FILES_LIST);
            return;
        }
        this.box.classList.remove(CssSelectors.FILES_LIST);
        this.box.classList.add(CssSelectors.FILES_TILES);
    }

    private onSelectFile(selectedFileName: string, ctrlKey: boolean, shiftKey: boolean) {
        const boxes = this.box.querySelectorAll("[data-file]") as NodeListOf<HTMLElement>;
        let indexStart: number = -1,
            indexEnd: number = -1;
        const currentIndex: number = Array.from(boxes).findIndex((box) => {
            return box.dataset.file === selectedFileName;
        });

        if (shiftKey) {
            if (this.lastSelectedIndex < 0) {
                indexStart = currentIndex;
                indexEnd = currentIndex;
            } else if (this.lastSelectedIndex < currentIndex) {
                indexStart = this.lastSelectedIndex;
                indexEnd = currentIndex;
            } else {
                indexStart = currentIndex;
                indexEnd = this.lastSelectedIndex;
            }
            boxes.forEach((boxFile, index) => {
                if (index >= indexStart && index <= indexEnd) {
                    boxFile.classList.add(CssSelectors.SELECTED);
                } else {
                    boxFile.classList.remove(CssSelectors.SELECTED);
                }
            });
        } else if (ctrlKey) {
            const clickedFile = this.box.querySelector('[data-file="' + selectedFileName + '"]') as HTMLElement;
            if (clickedFile.classList.contains(CssSelectors.SELECTED)) {
                clickedFile.classList.remove(CssSelectors.SELECTED);
            } else {
                clickedFile.classList.add(CssSelectors.SELECTED);
            }
        } else {
            boxes.forEach((boxFile) => {
                if (boxFile.dataset.file === selectedFileName) {
                    boxFile.classList.add(CssSelectors.SELECTED);
                } else {
                    boxFile.classList.remove(CssSelectors.SELECTED);
                }
            });
        }
        this.lastSelectedIndex = currentIndex;

        // filter selected files
        const selectedNames: string[] = [];
        Array.prototype.map.call(boxes, (box) => {
            if (box.classList.contains(CssSelectors.SELECTED)) {
                selectedNames.push(box.dataset.file);
            }
        });

        const selectedFiles = this.files.filter((file: FileData) => {
            return selectedNames.indexOf(file.name) > -1;
        });

        this.app.document.dispatchEvent(new CustomEvent(Events.FILE_SELECT, {detail: {files: selectedFiles}}));
    }
}
