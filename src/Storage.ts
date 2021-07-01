import StorageFolder from "./StorageFolder";

export default class Storage {
    name: string;
    read_only: boolean;
    folders: Array<StorageFolder>;

    constructor(name: string, read_only: boolean, folders: Array<StorageFolder>) {
        this.name = name;
        this.read_only = read_only;
        this.folders = folders;
    }

    isEmpty(): boolean {
        return this.folders.length === 0;
    }
}
