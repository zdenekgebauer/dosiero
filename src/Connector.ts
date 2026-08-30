import {Events} from "./Events";
import {FileData} from "./FileData";
import Storage from "./Storage";
import StorageFolder from "./StorageFolder";
import {Dosiero} from "./Dosiero";
import Upload from "./Upload";
import {ApiFile, ApiFolder, ApiResponse, ApiStorage} from "./ApiResponse";

export default class Connector {
    private readonly endpoint: string;
    private readonly app: Dosiero;
    private uploads: Map<string, XMLHttpRequest> = new Map();

    constructor(app: Dosiero, endpoint: string) {
        this.app = app;
        this.endpoint = endpoint;
    }

    private createUrl(action: string, storage: string = "", path: string = ""): string {
        const params = new URLSearchParams();
        params.set("action", action);
        if (storage !== "") {
            params.set("storage", storage);
        }
        if (path !== "") {
            params.set("path", path);
        }
        return this.endpoint + "?" + params.toString();
    }

    async loadStorages(): Promise<void> {
        const xhr = new window.XMLHttpRequest(),
            url = this.createUrl("storages");
        return new Promise((resolve, reject) => {
            xhr.onreadystatechange = () => {
                if (xhr.readyState === 4) {
                    const json = Connector.parseJson(xhr);
                    if (json) {
                        this.app.document.dispatchEvent(
                            new CustomEvent(Events.STORAGES_ALL_LOADED, {detail: this.toStorages(json.storages)}),
                        );
                        resolve();
                    } else {
                        this.handleErrorResponse(xhr);
                        reject();
                    }
                }
            };
            xhr.ontimeout = () => {
                this.handleTimeoutResponse();
                reject();
            };
            xhr.open("GET", url, true);
            xhr.send(null);
        });
    }

    async loadFiles(storage: string, path: string = "", forceLoad: boolean = false): Promise<void> {
        const xhr = new window.XMLHttpRequest(),
            url = this.createUrl(forceLoad ? "files-reload" : "files", storage, path);
        return new Promise((resolve, reject) => {
            xhr.onreadystatechange = () => {
                if (xhr.readyState === 4) {
                    const json = Connector.parseJson(xhr);
                    if (json) {
                        this.app.document.dispatchEvent(
                            new CustomEvent(Events.FILES_LOADED, {detail: this.toFiles(json.files)}),
                        );
                        resolve();
                    } else {
                        this.handleErrorResponse(xhr);
                        reject();
                    }
                }
            };
            xhr.ontimeout = () => {
                this.handleTimeoutResponse();
                reject();
            };
            xhr.open("GET", url, true);
            xhr.send(null);
        });
    }

    async mkdir(storage: string, path: string, folder: string): Promise<void> {
        const xhr = new window.XMLHttpRequest(),
            url = this.createUrl("mkdir", storage, path),
            formData = new FormData();
        formData.append("folder", folder);
        return new Promise((resolve, reject) => {
            xhr.onreadystatechange = () => {
                if (xhr.readyState === 4) {
                    const json = Connector.parseJson(xhr);
                    if (json) {
                        this.app.document.dispatchEvent(
                            new CustomEvent(Events.FILES_LOADED, {detail: this.toFiles(json.files)}),
                        );
                        if (json.storage) {
                            this.app.document.dispatchEvent(
                                new CustomEvent(Events.STORAGE_SINGLE_LOADED, {detail: this.toStorage(json.storage)}),
                            );
                        }
                        resolve();
                    } else {
                        this.handleErrorResponse(xhr);
                        reject();
                    }
                }
            };
            xhr.ontimeout = () => {
                this.handleTimeoutResponse();
                reject();
            };
            xhr.open("POST", url, true);
            xhr.send(formData);
        });
    }

    async delete(storage: string, path: string, files: Array<FileData>): Promise<void> {
        const xhr = new window.XMLHttpRequest(),
            url = this.createUrl("delete", storage, path),
            formData = new FormData();
        for (const file of files) {
            formData.append("files[]", file.name);
        }

        return new Promise((resolve, reject) => {
            xhr.onreadystatechange = () => {
                if (xhr.readyState === 4) {
                    const json = Connector.parseJson(xhr);
                    if (json) {
                        this.app.document.dispatchEvent(
                            new CustomEvent(Events.FILES_LOADED, {detail: this.toFiles(json.files)}),
                        );
                        if (json.storage) {
                            this.app.document.dispatchEvent(
                                new CustomEvent(Events.STORAGE_SINGLE_LOADED, {detail: this.toStorage(json.storage)}),
                            );
                        }
                        resolve();
                    } else {
                        this.handleErrorResponse(xhr);
                        reject();
                    }
                }
            };
            xhr.ontimeout = () => {
                this.handleTimeoutResponse();
                reject();
            };
            xhr.open("POST", url, true);
            xhr.send(formData);
        });
    }

    async rename(storage: string, path: string, oldName: string, newName: string): Promise<void> {
        const xhr = new window.XMLHttpRequest(),
            url = this.createUrl("rename", storage, path),
            formData = new FormData();
        formData.append("old", oldName);
        formData.append("new", newName);

        return new Promise((resolve, reject) => {
            xhr.onreadystatechange = () => {
                if (xhr.readyState === 4) {
                    const json = Connector.parseJson(xhr);
                    if (json) {
                        this.app.document.dispatchEvent(
                            new CustomEvent(Events.FILES_LOADED, {detail: this.toFiles(json.files)}),
                        );
                        if (json.storage) {
                            this.app.document.dispatchEvent(
                                new CustomEvent(Events.STORAGE_SINGLE_LOADED, {detail: this.toStorage(json.storage)}),
                            );
                        }
                        resolve();
                    } else {
                        this.handleErrorResponse(xhr);
                        reject();
                    }
                }
            };
            xhr.ontimeout = () => {
                this.handleTimeoutResponse();
                reject();
            };
            xhr.open("POST", url, true);
            xhr.send(formData);
        });
    }

    async copy(
        storage: string,
        path: string,
        files: Array<FileData>,
        targetStorage: string = "",
        targetPath: string = "",
    ): Promise<void> {
        const xhr = new window.XMLHttpRequest(),
            url = this.createUrl("copy", storage, path),
            formData = new FormData();
        for (const file of files) {
            formData.append("files[]", file.name);
        }
        if (targetStorage !== "") {
            formData.append("target_storage", targetStorage);
        }
        if (targetPath !== "") {
            formData.append("target_path", targetPath);
        }

        return new Promise((resolve, reject) => {
            xhr.onreadystatechange = () => {
                if (xhr.readyState === 4) {
                    const json = Connector.parseJson(xhr);
                    if (json) {
                        this.app.document.dispatchEvent(
                            new CustomEvent(Events.FILES_LOADED, {detail: this.toFiles(json.files)}),
                        );
                        if (json.storage) {
                            this.app.document.dispatchEvent(
                                new CustomEvent(Events.STORAGE_SINGLE_LOADED, {detail: this.toStorage(json.storage)}),
                            );
                        }
                        resolve();
                    } else {
                        this.handleErrorResponse(xhr);
                        reject();
                    }
                }
            };
            xhr.ontimeout = () => {
                this.handleTimeoutResponse();
                reject();
            };
            xhr.open("POST", url, true);
            xhr.send(formData);
        });
    }

    async move(
        storage: string,
        path: string,
        files: Array<FileData>,
        targetStorage: string = "",
        targetPath: string = "",
    ): Promise<void> {
        const xhr = new window.XMLHttpRequest(),
            url = this.createUrl("move", storage, path),
            formData = new FormData();
        for (const file of files) {
            formData.append("files[]", file.name);
        }
        if (targetStorage !== "") {
            formData.append("target_storage", targetStorage);
        }
        if (targetPath !== "") {
            formData.append("target_path", targetPath);
        }

        return new Promise((resolve, reject) => {
            xhr.onreadystatechange = () => {
                if (xhr.readyState === 4) {
                    const json = Connector.parseJson(xhr);
                    if (json) {
                        this.app.document.dispatchEvent(
                            new CustomEvent(Events.FILES_LOADED, {detail: this.toFiles(json.files)}),
                        );
                        if (json.storage) {
                            this.app.document.dispatchEvent(
                                new CustomEvent(Events.STORAGE_SINGLE_LOADED, {detail: this.toStorage(json.storage)}),
                            );
                        }
                        resolve();
                    } else {
                        this.handleErrorResponse(xhr);
                        reject();
                    }
                }
            };
            xhr.ontimeout = () => {
                this.handleTimeoutResponse();
                reject();
            };
            xhr.open("POST", url, true);
            xhr.send(formData);
        });
    }

    private toStorages(storages: ApiStorage[] | undefined): Storage[] {
        const result: Storage[] = [];
        (storages ?? []).forEach((json: ApiStorage) => {
            result.push(this.toStorage(json));
        });
        return result;
    }

    private toStorage(json: ApiStorage): Storage {
        return new Storage(json.name, json.read_only, this.toStorageFoldersData(json.folders));
    }

    private toStorageFoldersData(folders: ApiFolder[] | undefined): StorageFolder[] {
        const result: StorageFolder[] = [];
        if (folders !== undefined) {
            folders.forEach((json: ApiFolder) => {
                result.push(new StorageFolder(json.name, json.path, this.toStorageFoldersData(json.folders)));
            });
        }
        return result;
    }

    private toFiles(files: ApiFile[] | undefined): FileData[] {
        const result: FileData[] = [];
        (files ?? []).forEach(function (json: ApiFile) {
            const fileInfo = new FileData(json.name, json.url, json.type);
            fileInfo.size = json.size;
            fileInfo.modified = json.modified ? new Date(json.modified) : null;
            fileInfo.width = json.width;
            fileInfo.height = json.height;
            fileInfo.thumbnail = json.thumbnail;
            result.push(fileInfo);
        });
        return result;
    }

    async upload(storage: string, path: string, upload: Upload): Promise<void> {
        const xhr = new window.XMLHttpRequest(),
            url = this.createUrl("upload", storage, path),
            formData = new FormData();
        this.uploads.set(upload.uploadId, xhr);

        formData.append("file", upload.file);

        return new Promise((resolve, reject) => {
            xhr.upload.onload = () => {
                upload.resolved = true;
                this.app.document.dispatchEvent(
                    new CustomEvent(Events.UPLOAD_END, {
                        detail: {
                            upload: upload,
                        },
                    }),
                );
                resolve();
            };
            xhr.upload.ontimeout = () => {
                upload.resolved = true;
                this.app.document.dispatchEvent(
                    new CustomEvent(Events.UPLOAD_ERROR, {
                        detail: {
                            upload: upload,
                        },
                    }),
                );
                reject();
            };

            xhr.upload.onerror = () => {
                upload.resolved = true;
                this.app.document.dispatchEvent(
                    new CustomEvent(Events.UPLOAD_ERROR, {
                        detail: {
                            upload: upload,
                        },
                    }),
                );
                this.handleErrorResponse(xhr);
                reject();
            };

            xhr.upload.onabort = () => {
                upload.resolved = true;
            };

            xhr.upload.onprogress = (event) => {
                this.app.document.dispatchEvent(
                    new CustomEvent(Events.UPLOAD_PROGRESS, {
                        detail: {
                            upload: upload,
                            loaded: event.loaded,
                            total: event.total,
                        },
                    }),
                );
            };
            xhr.open("POST", url, true);
            xhr.send(formData);
        });
    }

    uploadAbort(uploadId: string) {
        if (this.uploads.has(uploadId)) {
            this.uploads.get(uploadId)!.abort();
        }
    }

    private handleErrorResponse(xhr: XMLHttpRequest) {
        let message: string = "no message";
        try {
            const json = JSON.parse(xhr.response);
            message = json.msg ? json.msg : message;
        } catch {
            message = "invalid response from server";
        }
        if (xhr.status === 400) {
            this.app.document.dispatchEvent(new CustomEvent(Events.CONNECTION_ERROR, {detail: message}));
            return;
        }
        this.app.document.dispatchEvent(new CustomEvent(Events.SERVER_ERROR, {detail: message}));
    }

    private handleTimeoutResponse() {
        this.app.document.dispatchEvent(new CustomEvent(Events.CONNECTION_ERROR, {detail: "timeout"}));
    }

    private static parseJson(xhr: XMLHttpRequest): ApiResponse | null {
        if (xhr.status >= 200 && xhr.status < 300) {
            try {
                return JSON.parse(xhr.response);
            } catch {
                /* not JSON - the caller reports it as a server error */
            }
        }
        return null;
    }
}
