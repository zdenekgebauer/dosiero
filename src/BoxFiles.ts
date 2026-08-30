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
    static readonly MODE_FILES_TILES = "tiles";
    static readonly MODE_FILES_LIST = "list";

    constructor(app: Dosiero, box: HTMLElement, displayMode: string) {
        this.app = app;
        this.box = box;
        this.box.classList.add("files");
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

        this.app.document.addEventListener(Events.FILES_LOADED, this);
        this.app.document.addEventListener(Events.SET_DISPLAY_FILES, this);
        this.app.document.addEventListener(Events.SET_FILTER_FILES, this);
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
            fileElement.classList.add("file");
            const fileNameElement = this.app.document.createElement("div");
            fileNameElement.textContent = file.name;
            fileNameElement.classList.add("file__name");
            fileElement.appendChild(fileNameElement);
            if (file.isRegularFile()) {
                const fileSizeElement = this.app.document.createElement("div");
                fileSizeElement.textContent = Utils.formatSize(file.size);
                fileSizeElement.classList.add("file__size");
                fileElement.appendChild(fileSizeElement);
            }

            const fileImageContainerElement = this.app.document.createElement("div");
            fileImageContainerElement.classList.add("file__image");
            const fileImageElement = this.app.document.createElement("img");
            if (file.thumbnail) {
                fileImageElement.src = file.thumbnail.toString();
            } else if (file.isDir()) {
                fileImageContainerElement.classList.add("ico-folder");
            } else {
                fileImageContainerElement.classList.add("ico-file");
            }

            fileImageContainerElement.appendChild(fileImageElement);
            fileElement.appendChild(fileImageContainerElement);

            const modifiedElement = this.app.document.createElement("div");
            modifiedElement.innerText = Utils.formatDate(file.modified);
            modifiedElement.classList.add("file__modified");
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
                                    path: this.app.currentPath() + selectedItem[0].name,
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
            this.box.classList.remove(BoxFiles.MODE_FILES_TILES);
            this.box.classList.add(BoxFiles.MODE_FILES_LIST);
            return;
        }
        this.box.classList.remove(BoxFiles.MODE_FILES_LIST);
        this.box.classList.add(BoxFiles.MODE_FILES_TILES);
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
                    boxFile.classList.add("selected");
                } else {
                    boxFile.classList.remove("selected");
                }
            });
        } else if (ctrlKey) {
            const clickedFile = this.box.querySelector('[data-file="' + selectedFileName + '"]') as HTMLElement;
            if (clickedFile.classList.contains("selected")) {
                clickedFile.classList.remove("selected");
            } else {
                clickedFile.classList.add("selected");
            }
        } else {
            boxes.forEach((boxFile) => {
                if (boxFile.dataset.file === selectedFileName) {
                    boxFile.classList.add("selected");
                } else {
                    boxFile.classList.remove("selected");
                }
            });
        }
        this.lastSelectedIndex = currentIndex;

        // filter selected files
        const selectedNames: string[] = [];
        Array.prototype.map.call(boxes, (box) => {
            if (box.classList.contains("selected")) {
                selectedNames.push(box.dataset.file);
            }
        });

        const selectedFiles = this.files.filter((file: FileData) => {
            return selectedNames.indexOf(file.name) > -1;
        });

        this.app.document.dispatchEvent(new CustomEvent(Events.FILE_SELECT, {detail: {files: selectedFiles}}));
    }
}
