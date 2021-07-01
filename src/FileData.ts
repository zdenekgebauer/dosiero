export class FileData {

    static readonly TYPE_FILE = 'file';
    static readonly TYPE_DIR = 'dir';

    name: string;
    url: string;
    type: string;
    size: number | null = null;
    width: number | null = null;
    height: number | null = null;
    thumbnail: string | null = null;
    modified: Date | null = null;

    constructor(name: string, url: string, type: string) {
        this.name = name;
        this.url = url;
        this.type = type;
    }

    isRegularFile() {
        return this.type === FileData.TYPE_FILE;
    }

    isDir() {
        return this.type === FileData.TYPE_DIR;
    }


}
