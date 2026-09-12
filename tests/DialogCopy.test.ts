import {Dosiero} from "../src/Dosiero";
import {Events} from "../src/Events";
import DialogCopy from "../src/DialogCopy";
import Storage from "../src/Storage";
import StorageFolder from "../src/StorageFolder";
import {CssSelectors} from "../src/CssSelectors";
import ConfigInterface from "../src/ConfigInterface";

describe("DialogCopy", () => {
    const dosieroMock = <Dosiero>{
        document: document,
        translate(token: string): string {
            return token;
        },
        currentStorage(): string {
            return "local";
        },
        getStorages(): Array<Storage> {
            return [
                new Storage("local", false, [
                    new StorageFolder("folder", "folder", [new StorageFolder("subfolder", "folder/subfolder", [])]),
                ]),
                new Storage("other", false, [new StorageFolder("elsewhere", "elsewhere", [])]),
            ];
        },
    };

    /* every dialog appends into the same jsdom document, so without this a later test would see
       the list built by an earlier one */
    beforeEach(() => {
        document.body.innerHTML = "<iframe></iframe>";
        const xhrMock: Partial<XMLHttpRequest> = {
            open: jest.fn(),
            send: jest.fn(),
            setRequestHeader: jest.fn(),
            readyState: 4,
            status: 200,
            response: "{}",
        };
        jest.spyOn(window, "XMLHttpRequest").mockImplementation(() => xhrMock as XMLHttpRequest);
    });

    /* the server refuses a transfer between storages, so a target in another one could only fail */
    it("offers only the storage being browsed", () => {
        new DialogCopy(dosieroMock, false);

        const targets = [...dosieroMock.document.querySelectorAll(".dsr-dialog-body li")].map(
            (li) => (li as HTMLLIElement).dataset.storage + ":" + (li as HTMLLIElement).dataset.path,
        );

        expect(targets).toEqual(["local:folder", "local:folder/subfolder"]);
    });

    /* a mutation that changed the tree sends back only the storage it touched; if Dosiero did not
       take that copy over, the dialog would keep offering a folder that has since been renamed */
    it("offers the folders the manager knows about now, not the ones it opened with", () => {
        const dosiero = new Dosiero({
            mode: Dosiero.MODE_IFRAME,
            endpoint: "https://localhost/",
            iframe: document.querySelector("iframe") as HTMLIFrameElement,
            windowWidth: null,
            windowHeight: null,
            theme: "",
            onSelectFile: null,
            onClose: null,
        } as ConfigInterface).open();
        const managerDocument = dosiero.document;

        managerDocument.dispatchEvent(
            new CustomEvent(Events.STORAGES_ALL_LOADED, {
                detail: [new Storage("local", false, [new StorageFolder("old", "old", [])])],
            }),
        );
        managerDocument.dispatchEvent(new CustomEvent(Events.FOLDER_SELECT, {detail: {storage: "local", path: ""}}));
        managerDocument.dispatchEvent(
            new CustomEvent(Events.STORAGE_SINGLE_LOADED, {
                detail: new Storage("local", false, [new StorageFolder("renamed", "renamed", [])]),
            }),
        );

        new DialogCopy(dosiero, false);
        const targets = [...managerDocument.querySelectorAll(".dsr-dialog-body li")].map(
            (li) => (li as HTMLLIElement).dataset.path,
        );

        expect(targets).toEqual(["renamed"]);
        dosiero.destroy();
    });

    it("offers nothing when the current storage is read only", () => {
        const readOnlyMock = <Dosiero>{
            ...dosieroMock,
            currentStorage: () => "archive",
            getStorages: () => [new Storage("archive", true, [new StorageFolder("a", "a", [])])],
        };
        new DialogCopy(readOnlyMock, false);

        expect(readOnlyMock.document.querySelectorAll(".dsr-dialog-body li")).toHaveLength(0);
    });

    test("create instance", () => {
        new DialogCopy(dosieroMock, false);

        const liTarget = dosieroMock.document.querySelector(
            '.dsr-dialog-body li[data-storage="local"][data-path="folder"]',
        ) as HTMLInputElement;
        expect(liTarget).toBeTruthy();

        const button = dosieroMock.document.querySelector(
            '.dsr-dialog-footer button[type="submit"]',
        ) as HTMLButtonElement;
        expect(button).toBeTruthy();
        expect(button.innerText).toEqual("buttonCopy");
        expect(button.disabled).toBeTruthy();
    });

    it("must trigger event on submit", () => {
        new DialogCopy(dosieroMock, false);

        const liTarget = dosieroMock.document.querySelector(
                '.dsr-dialog-body li[data-storage="local"][data-path="folder"]',
            ) as HTMLLIElement,
            liTargetSubFolder = dosieroMock.document.querySelector(
                '.dsr-dialog-body li[data-storage="local"][data-path="folder/subfolder"]',
            ) as HTMLLIElement,
            button = dosieroMock.document.querySelector(
                '.dsr-dialog-footer button[type="submit"]',
            ) as HTMLButtonElement;

        expect(button.disabled).toBeTruthy();
        liTarget.dispatchEvent(new Event("click"));
        expect(liTarget.classList.contains(CssSelectors.SELECTED)).toBeTruthy();
        liTargetSubFolder.dispatchEvent(new Event("click"));
        expect(liTargetSubFolder.classList.contains(CssSelectors.SELECTED)).toBeTruthy();
        expect(liTarget.classList.contains(CssSelectors.SELECTED)).toBeFalsy();
        expect(button.disabled).toBeFalsy();

        const handler = jest.fn();
        dosieroMock.document.addEventListener(Events.COPY, handler);

        button.dispatchEvent(new MouseEvent("click"));

        expect(handler).toHaveBeenCalled();
        expect(handler.mock.calls[0][0].detail.target_storage).toBe("local");
        expect(handler.mock.calls[0][0].detail.target_path).toBe("folder/subfolder");
    });
});
