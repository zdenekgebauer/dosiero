import StorageFolder from "./StorageFolder";

export default class Storage {
    name: string;
    read_only: boolean;
    folders: Array<StorageFolder>;

    /** Bytes; 0 means the server states no limit. */
    maxFileSize: number;

    /** Lower case, without a dot. Empty means the server states no restriction. */
    allowedExtensions: Array<string>;

    constructor(
        name: string,
        read_only: boolean,
        folders: Array<StorageFolder>,
        maxFileSize: number = 0,
        allowedExtensions: Array<string> = [],
    ) {
        this.name = name;
        this.read_only = read_only;
        this.folders = folders;
        this.maxFileSize = maxFileSize;
        this.allowedExtensions = allowedExtensions;
    }

    isEmpty(): boolean {
        return this.folders.length === 0;
    }

    /** Empty when the file is acceptable, otherwise the reason it is not. */
    rejectionReason(file: File): "size" | "type" | "" {
        if (this.maxFileSize > 0 && file.size > this.maxFileSize) {
            return "size";
        }
        if (this.allowedExtensions.length === 0) {
            return "";
        }
        const extension = file.name.includes(".") ? file.name.split(".").pop()!.toLowerCase() : "";
        return this.allowedExtensions.includes(extension) ? "" : "type";
    }
}
