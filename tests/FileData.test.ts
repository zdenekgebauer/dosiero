import {FileData} from "../src/FileData";

describe('FileData', () => {

    test('type regular file', () => {

        const file = new FileData('file.pdf', 'https://example/file.pdf', FileData.TYPE_FILE);

        expect(file.isRegularFile()).toBeTruthy();
        expect(file.isDir()).toBeFalsy();
    });

    test('type folder', () => {

        const file = new FileData('folder', 'https://example/folder/', FileData.TYPE_DIR);

        expect(file.isRegularFile()).toBeFalsy();
        expect(file.isDir()).toBeTruthy();
    });

});
