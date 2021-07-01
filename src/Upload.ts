export default class Upload {

    readonly file: File;
    uploadId: string;
    resolved: boolean = false;

    constructor(file: File) {
        this.file = file;
        this.uploadId = Math.random().toString(36).substring(2, 15);
    }
}
