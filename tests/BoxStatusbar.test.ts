import BoxStatusbar from "../src/BoxStatusbar";
import {FileData} from "../src/FileData";
import {Events} from "../src/Events";
import Utils from "../src/Utils";
import {Dosiero} from "../src/Dosiero";

describe("BoxStatusbar", () => {
    const dosieroMock = <Dosiero>{
        document: document,
        translate(token: string): string {
            return token;
        },
    };

    it("should create instance", () => {
        const div = document.createElement("div");

        new BoxStatusbar(dosieroMock, div);

        expect(div.querySelector(".dsr-statusbar-name")).toBeTruthy();
        expect(div.querySelector(".dsr-statusbar-size")).toBeTruthy();
        expect(div.querySelector(".dsr-statusbar-date")).toBeTruthy();
    });

    it("should display selected file(s)", () => {
        const div = document.createElement("div");

        new BoxStatusbar(dosieroMock, div);

        const boxName = div.querySelector(".dsr-statusbar-name") as HTMLElement;
        const boxSize = div.querySelector(".dsr-statusbar-size") as HTMLElement;
        const boxDate = div.querySelector(".dsr-statusbar-date") as HTMLElement;

        const file = new FileData("image.jpg", "https://example.com/image.jpg", "file");
        file.size = 123456;
        file.modified = new Date();

        const file2 = new FileData("file.pdf", "https://example.com/file.pdf", "file");
        file2.size = 123456;
        file2.modified = new Date();

        document.dispatchEvent(new CustomEvent(Events.FILE_SELECT, {detail: {files: [file]}}));

        expect(div.hidden).toBeFalsy();
        expect(boxName.innerText).toEqual(file.name);
        expect(boxSize.innerText).toEqual("121 kB");
        expect(boxDate.innerText).toEqual(Utils.formatDate(file.modified));

        document.dispatchEvent(new CustomEvent(Events.FILE_SELECT, {detail: {files: [file, file2]}}));

        expect(div.hidden).toBeFalsy();
        expect(boxName.innerText).toEqual("2 txtFiles");
        expect(boxSize.innerText).toEqual("241 kB");
        expect(boxDate.innerText).toEqual("");

        document.dispatchEvent(new CustomEvent(Events.FILE_SELECT));

        expect(div.hidden).toBeTruthy();
        expect(boxName.innerText).toEqual("");
        expect(boxSize.innerText).toEqual("");
        expect(boxDate.innerText).toEqual("");
    });
});
