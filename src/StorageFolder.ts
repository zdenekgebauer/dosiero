export default class StorageFolder {

    name: string;
    path: string;
    folders: StorageFolder[] = [];

    constructor(name: string, path: string, folders: Array<StorageFolder> = []) {
        this.name = name;
        this.path = path;
        this.folders = folders;
    }

    hasChildren(): boolean {
        return this.folders.length > 0;
    }
}
