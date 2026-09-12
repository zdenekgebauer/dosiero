import {Events} from "./Events";
import {FileData} from "./FileData";
import Storage from "./Storage";
import StorageFolder from "./StorageFolder";
import {Dosiero} from "./Dosiero";
import Upload from "./Upload";
import {ApiFile, ApiFolder, ApiResponse, ApiStorage} from "./ApiResponse";

interface PendingUpload {
    xhr: XMLHttpRequest;
    aborted: boolean;
}

export default class Connector {
    /* A custom header is what makes the browser preflight a cross-origin request, which is what
       stops a form on someone else's page from reaching the endpoint. The value is not a secret -
       it carries the protocol version the client speaks. */
    static readonly PROTOCOL_HEADER = "X-Dosiero-Protocol";
    static readonly PROTOCOL_VERSION = "1";
    /** XMLHttpRequest defaults to no limit, which leaves an unanswered request pending forever. */
    static readonly DEFAULT_TIMEOUT = 30000;

    private readonly endpoint: string;
    private readonly app: Dosiero;
    private readonly withCredentials: boolean;
    private readonly timeout: number;
    private uploads: Map<string, PendingUpload> = new Map();
    /* responses arrive in whatever order the server and the network produce them, so a listing is
       only worth showing while it is still the one that was asked for last */
    private listGeneration: number = 0;

    constructor(
        app: Dosiero,
        endpoint: string,
        withCredentials: boolean = false,
        timeout: number = Connector.DEFAULT_TIMEOUT,
    ) {
        this.app = app;
        this.endpoint = endpoint;
        this.withCredentials = withCredentials;
        this.timeout = timeout;
    }

    /* every request goes through here, so the header cannot be forgotten on one of them - and it is
       the header, not its value, that makes the browser preflight a request from another origin */
    private prepare(xhr: XMLHttpRequest, method: string, url: string): void {
        xhr.open(method, url, true);
        xhr.setRequestHeader(Connector.PROTOCOL_HEADER, Connector.PROTOCOL_VERSION);
        xhr.timeout = this.timeout;
        if (this.withCredentials) {
            xhr.withCredentials = true;
        }
    }

    /* the endpoint may carry parameters of its own - appending "?" unconditionally turned
       /api?tenant=1 into a url where action ended up as part of the tenant value */
    private createUrl(action: string, storage: string = "", path: string = ""): string {
        const url = new URL(this.endpoint);
        url.hash = "";
        url.searchParams.set("action", action);
        if (storage !== "") {
            url.searchParams.set("storage", storage);
        }
        if (path !== "") {
            url.searchParams.set("path", path);
        }
        return url.toString();
    }

    /* the single place a plain request terminates: a copy of this in every method is how the timeout
       handler came to be registered eight times while xhr.timeout was set nowhere */
    private request(method: string, url: string, body: FormData | null = null): Promise<ApiResponse> {
        const xhr = new window.XMLHttpRequest();
        return new Promise<ApiResponse>((resolve, reject) => {
            xhr.onreadystatechange = () => {
                if (xhr.readyState !== 4) {
                    return;
                }
                const json = Connector.parseJson(xhr);
                if (json === null) {
                    this.handleErrorResponse(xhr);
                    reject(new Error("invalid response"));
                    return;
                }
                resolve(json);
            };
            xhr.ontimeout = () => {
                this.handleTimeoutResponse();
                reject(new Error("timeout"));
            };
            this.prepare(xhr, method, url);
            xhr.send(body);
        });
    }

    /* a listing that is no longer the current one is dropped rather than rendered: the folder it
       describes is not the folder the user is looking at, and the next operation would be aimed at
       a name that is not there */
    private dispatchListing(json: ApiResponse, generation: number): void {
        if (generation !== this.listGeneration) {
            return;
        }
        this.app.document.dispatchEvent(new CustomEvent(Events.FILES_LOADED, {detail: this.toFiles(json.files)}));
        if (json.storage) {
            this.app.document.dispatchEvent(
                new CustomEvent(Events.STORAGE_SINGLE_LOADED, {detail: this.toStorage(json.storage)}),
            );
        }
    }

    async loadStorages(): Promise<void> {
        const json = await this.request("GET", this.createUrl("storages"));
        this.app.document.dispatchEvent(
            new CustomEvent(Events.STORAGES_ALL_LOADED, {detail: this.toStorages(json.storages)}),
        );
    }

    async loadFiles(storage: string, path: string = "", forceLoad: boolean = false): Promise<void> {
        const generation = ++this.listGeneration,
            json = await this.request("GET", this.createUrl(forceLoad ? "files-reload" : "files", storage, path));
        this.dispatchListing(json, generation);
    }

    async mkdir(storage: string, path: string, folder: string): Promise<void> {
        const formData = new FormData();
        formData.append("folder", folder);

        const generation = ++this.listGeneration,
            json = await this.request("POST", this.createUrl("mkdir", storage, path), formData);
        this.dispatchListing(json, generation);
    }

    async delete(storage: string, path: string, files: Array<FileData>): Promise<void> {
        const formData = new FormData();
        for (const file of files) {
            formData.append("files[]", file.name);
        }

        const generation = ++this.listGeneration,
            json = await this.request("POST", this.createUrl("delete", storage, path), formData);
        this.dispatchListing(json, generation);
    }

    async rename(storage: string, path: string, oldName: string, newName: string): Promise<void> {
        const formData = new FormData();
        formData.append("old", oldName);
        formData.append("new", newName);

        const generation = ++this.listGeneration,
            json = await this.request("POST", this.createUrl("rename", storage, path), formData);
        this.dispatchListing(json, generation);
    }

    async copy(
        storage: string,
        path: string,
        files: Array<FileData>,
        targetStorage: string = "",
        targetPath: string = "",
    ): Promise<void> {
        const formData = Connector.transferData(files, targetStorage, targetPath),
            generation = ++this.listGeneration,
            json = await this.request("POST", this.createUrl("copy", storage, path), formData);
        this.dispatchListing(json, generation);
    }

    async move(
        storage: string,
        path: string,
        files: Array<FileData>,
        targetStorage: string = "",
        targetPath: string = "",
    ): Promise<void> {
        const formData = Connector.transferData(files, targetStorage, targetPath),
            generation = ++this.listGeneration,
            json = await this.request("POST", this.createUrl("move", storage, path), formData);
        this.dispatchListing(json, generation);
    }

    private static transferData(files: Array<FileData>, targetStorage: string, targetPath: string): FormData {
        const formData = new FormData();
        for (const file of files) {
            formData.append("files[]", file.name);
        }
        if (targetStorage !== "") {
            formData.append("target_storage", targetStorage);
        }
        if (targetPath !== "") {
            formData.append("target_path", targetPath);
        }
        return formData;
    }

    private toStorages(storages: ApiStorage[] | undefined): Storage[] {
        const result: Storage[] = [];
        (storages ?? []).forEach((json: ApiStorage) => {
            result.push(this.toStorage(json));
        });
        return result;
    }

    private toStorage(json: ApiStorage): Storage {
        return new Storage(
            json.name,
            json.read_only,
            this.toStorageFoldersData(json.folders),
            json.max_file_size ?? 0,
            json.allowed_extensions ?? [],
        );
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

    /* upload keeps its own XMLHttpRequest because fetch cannot report the progress of data it is
       sending, and that progress is the whole point of the dialog */
    async upload(storage: string, path: string, upload: Upload): Promise<void> {
        const xhr = new window.XMLHttpRequest(),
            url = this.createUrl("upload", storage, path),
            formData = new FormData();
        this.uploads.set(upload.uploadId, {xhr: xhr, aborted: false});

        formData.append("file", upload.file);

        return new Promise<void>((resolve, reject) => {
            /* the upload object reports how much has been sent and nothing else. Whether the file was
               stored is in the server's answer, so resolving here reported a rejected upload - and
               every refusal, from a wrong type to a full disk - as a success. */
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
            xhr.onreadystatechange = () => {
                if (xhr.readyState !== 4) {
                    return;
                }
                const aborted = this.uploads.get(upload.uploadId)?.aborted === true;
                this.settleUpload(upload);
                if (aborted) {
                    reject(new Error("aborted"));
                    return;
                }
                const json = Connector.parseJson(xhr);
                if (json === null) {
                    this.dispatchUpload(Events.UPLOAD_ERROR, upload);
                    this.handleErrorResponse(xhr);
                    reject(new Error("upload refused"));
                    return;
                }
                this.dispatchUpload(Events.UPLOAD_END, upload);
                resolve();
            };
            xhr.ontimeout = () => {
                this.settleUpload(upload);
                this.dispatchUpload(Events.UPLOAD_ERROR, upload);
                this.handleTimeoutResponse();
                reject(new Error("timeout"));
            };
            this.prepare(xhr, "POST", url);
            xhr.send(formData);
        });
    }

    uploadAbort(uploadId: string): void {
        const pending = this.uploads.get(uploadId);
        if (pending === undefined) {
            return;
        }
        /* abort() drives readyState to 4 and fires readystatechange before the abort event, so
           without the flag a cancelled upload would be reported to the user as a failed one */
        pending.aborted = true;
        pending.xhr.abort();
    }

    /** Aborts whatever is still in flight, so closing the manager does not leave requests running. */
    abortAll(): void {
        this.uploads.forEach((pending: PendingUpload, uploadId: string) => {
            this.uploadAbort(uploadId);
        });
    }

    private settleUpload(upload: Upload): void {
        upload.resolved = true;
        this.uploads.delete(upload.uploadId);
    }

    private dispatchUpload(event: Events, upload: Upload): void {
        this.app.document.dispatchEvent(new CustomEvent(event, {detail: {upload: upload}}));
    }

    private handleErrorResponse(xhr: XMLHttpRequest) {
        /* status 0 is a request that never got an answer - refused connection, DNS, CORS, abort.
           Calling that an invalid response pointed the user at the server instead of the network. */
        if (xhr.status === 0) {
            this.app.document.dispatchEvent(new CustomEvent(Events.CONNECTION_ERROR, {detail: "connection failed"}));
            return;
        }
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

    /* a body can be valid JSON and still carry the wrong shape; the conversions below assume arrays,
       and the TypeError they threw escaped the promise executor and left it pending for good */
    private static parseJson(xhr: XMLHttpRequest): ApiResponse | null {
        if (xhr.status < 200 || xhr.status >= 300) {
            return null;
        }
        let parsed: unknown;
        try {
            parsed = JSON.parse(xhr.response);
        } catch {
            return null;
        }
        /* an array is an object too, and every field below would read undefined on it - the response
           would pass for an empty but valid one */
        if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
            return null;
        }
        const json = parsed as ApiResponse;
        if (json.files !== undefined && !Array.isArray(json.files)) {
            return null;
        }
        if (json.storages !== undefined && !Array.isArray(json.storages)) {
            return null;
        }
        if (json.storage !== undefined && (json.storage === null || typeof json.storage !== "object")) {
            return null;
        }
        return json;
    }
}
