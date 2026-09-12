import BoxFolders from "../src/BoxFolders";
import {Events} from "../src/Events";
import Storage from "../src/Storage";
import StorageFolder from "../src/StorageFolder";
import {CssSelectors} from "../src/CssSelectors";
import {Dosiero} from "../src/Dosiero";

describe("BoxFolders", () => {
    const dosieroMock: Dosiero = <Dosiero>{
        document: document,
    };

    it("must render empty box on init", () => {
        const div = document.createElement("div") as HTMLElement;

        new BoxFolders(dosieroMock, div);
        expect(div.textContent).toEqual("");
    });

    it("must render empty block without valid storages", () => {
        const div = document.createElement("div") as HTMLElement;
        new BoxFolders(dosieroMock, div);

        dosieroMock.document.dispatchEvent(new CustomEvent(Events.STORAGES_ALL_LOADED));
        expect(div.textContent).toEqual("");
        document.dispatchEvent(new CustomEvent(Events.STORAGES_ALL_LOADED, {detail: "invalid"}));
        expect(div.textContent).toEqual("");
    });

    test("render empty storages", () => {
        const div = document.createElement("div") as HTMLElement;
        new BoxFolders(dosieroMock, div);
        const storage = new Storage("local", false, []);

        document.dispatchEvent(new CustomEvent(Events.STORAGES_ALL_LOADED, {detail: [storage]}));

        const ulStorage = div.querySelector('ul[data-storage="' + storage.name + '"]') as HTMLElement;
        expect(ulStorage).toBeTruthy();
        expect(ulStorage.querySelector("." + CssSelectors.TREE_ITEM_NAME)!.textContent).toEqual(storage.name);
    });

    test("render tree of storages", () => {
        const div = document.createElement("div") as HTMLElement;
        new BoxFolders(dosieroMock, div);

        const subFolder = new StorageFolder("subfolder", "/folder/subfolder"),
            folder = new StorageFolder("folder", "/folder", [subFolder]),
            storage1 = new Storage("local", false, [folder]),
            folder2 = new StorageFolder("folder2", "/folder"),
            storage2 = new Storage("local2", false, [folder2]);

        dosieroMock.document.dispatchEvent(new CustomEvent(Events.STORAGES_ALL_LOADED, {detail: [storage1, storage2]}));

        const ulStorage1 = div.querySelector('ul[data-storage="' + storage1.name + '"]') as HTMLElement;
        expect(ulStorage1).toBeTruthy();
        const liFolder = ulStorage1
            .querySelector("ul")!
            .querySelector('li[data-path="' + folder.path + '"]') as HTMLLIElement;
        expect(liFolder.querySelector("." + CssSelectors.TREE_ITEM_BULLET)).toBeTruthy();
        expect(liFolder.querySelector("." + CssSelectors.TREE_ITEM_NAME)!.textContent).toEqual(folder.name);

        const liSubFolder = liFolder
            .querySelector("ul")!
            .querySelector('li[data-path="' + subFolder.path + '"]') as HTMLLIElement;
        expect(liSubFolder.querySelector("." + CssSelectors.TREE_ITEM_BULLET)).toBeTruthy();
        expect(liSubFolder.querySelector("." + CssSelectors.TREE_ITEM_NAME)!.textContent).toEqual(subFolder.name);
        expect(liSubFolder.querySelectorAll("ul").length).toEqual(0);

        let ulStorage2 = div.querySelector('ul[data-storage="' + storage2.name + '"]') as HTMLElement;
        expect(ulStorage2).toBeTruthy();
        const liFolder2 = ulStorage2
            .querySelector("ul")!
            .querySelector('li[data-path="' + folder2.path + '"]') as HTMLLIElement;
        expect(liFolder2.querySelector("." + CssSelectors.TREE_ITEM_BULLET)).toBeTruthy();

        // refresh only one storage
        const folder3 = new StorageFolder("folder3", "/folder3"),
            storage2Updated = new Storage("local2", false, [folder3]);

        dosieroMock.document.dispatchEvent(new CustomEvent(Events.STORAGE_SINGLE_LOADED, {detail: storage2Updated}));
        expect(div.querySelector('ul[data-storage="' + storage1.name + '"]')).toBeTruthy();
        ulStorage2 = div.querySelector('ul[data-storage="' + storage2.name + '"]') as HTMLElement;
        expect(ulStorage2).toBeTruthy();
        expect(ulStorage2.querySelector("ul")!.querySelector('li[data-path="' + folder3.path + '"]')).toBeTruthy();
        expect(ulStorage2.querySelector("ul")!.querySelector('li[data-path="' + folder2.path + '"]')).toBeFalsy();
    });

    it("must trigger event when click on folder item", () => {
        const div = document.createElement("div") as HTMLElement;
        new BoxFolders(dosieroMock, div);
        // storage with tree
        const subFolder = new StorageFolder("subfolder", "/folder/subfolder"),
            folder = new StorageFolder("folder", "/folder", [subFolder]),
            storage = new Storage("local", false, [folder]);

        dosieroMock.document.dispatchEvent(new CustomEvent(Events.STORAGES_ALL_LOADED, {detail: [storage]}));

        const liSubFolder = div.querySelector('li[data-path="' + subFolder.path + '"]') as HTMLLIElement;
        liSubFolder.classList.add(CssSelectors.ACTIVE);

        const handler = jest.fn();
        dosieroMock.document.addEventListener(Events.FOLDER_SELECT, handler);

        const ulStorage = div.querySelector('ul[data-storage="' + storage.name + '"]') as HTMLElement;
        const spanItem = ulStorage.querySelector("ul")!.querySelector("." + CssSelectors.TREE_ITEM) as HTMLSpanElement;
        spanItem.dispatchEvent(new MouseEvent("click"));

        expect(handler).toHaveBeenCalled();
        expect(handler.mock.calls[0][0].detail.storage).toBe(storage.name);
        expect(handler.mock.calls[0][0].detail.path).toBe(folder.path);
        expect(
            div.querySelector('li[data-path="' + folder.path + '"]')!.classList.contains(CssSelectors.ACTIVE),
        ).toBeTruthy();
        expect(liSubFolder.classList.contains(CssSelectors.ACTIVE)).toBeFalsy();
    });

    it("must collapse subfolders when click on folder bullet", () => {
        const div = document.createElement("div") as HTMLElement;
        new BoxFolders(dosieroMock, div);
        // storage with tree
        const subFolder = new StorageFolder("subfolder", "/folder/subfolder"),
            folder = new StorageFolder("folder", "/folder", [subFolder]),
            storage = new Storage("local", false, [folder]);

        dosieroMock.document.dispatchEvent(new CustomEvent(Events.STORAGES_ALL_LOADED, {detail: [storage]}));

        const ulStorage = div.querySelector('ul[data-storage="' + storage.name + '"]') as HTMLElement,
            liFolder = ulStorage
                .querySelector("ul")!
                .querySelector('li[data-path="' + folder.path + '"]') as HTMLLIElement,
            liSubFolder = liFolder
                .querySelector("ul")!
                .querySelector('li[data-path="' + subFolder.path + '"]') as HTMLLIElement;

        expect(liFolder.classList.contains(CssSelectors.COLLAPSED)).toBeTruthy();
        expect(liSubFolder.classList.contains(CssSelectors.COLLAPSED)).toBeTruthy();

        const spanBullet = ulStorage.querySelector("ul")!.querySelector('[data-action="collapse"]') as HTMLSpanElement;
        spanBullet.dispatchEvent(new MouseEvent("click"));

        expect(liFolder.classList.contains(CssSelectors.COLLAPSED)).toBeFalsy();
        expect(liSubFolder.classList.contains(CssSelectors.COLLAPSED)).toBeTruthy();

        spanBullet.dispatchEvent(new MouseEvent("click"));
        expect(liFolder.classList.contains(CssSelectors.COLLAPSED)).toBeTruthy();
        expect(liSubFolder.classList.contains(CssSelectors.COLLAPSED)).toBeTruthy();
    });

    /* a storage name is not held to the rules a new folder is validated against - it comes from the
       server configuration and may carry anything. Built into a selector by concatenation, a quote
       in it makes querySelector throw and the tree never refreshes. */
    describe("names that would break a selector", () => {
        it.each(['Team "A"', "it's mine", "a[0]", "back\\slash", "semi;colon"])(
            "renders and selects a storage named %s",
            (name: string) => {
                const div = document.createElement("div") as HTMLElement;
                new BoxFolders(dosieroMock, div);

                const folder = new StorageFolder("folder", "/folder"),
                    storage = new Storage(name, false, [folder]);

                expect(() => {
                    dosieroMock.document.dispatchEvent(
                        new CustomEvent(Events.STORAGES_ALL_LOADED, {detail: [storage]}),
                    );
                }).not.toThrow();

                const ulStorage = div.querySelector("ul") as HTMLElement;
                expect(ulStorage.dataset.storage).toBe(name);

                expect(() => {
                    dosieroMock.document.dispatchEvent(
                        new CustomEvent(Events.FOLDER_SELECT, {detail: {storage: name, path: "/folder"}}),
                    );
                }).not.toThrow();

                const selected = div.querySelector("." + CssSelectors.ACTIVE) as HTMLElement;
                expect(selected).not.toBeNull();
                expect(selected.dataset.path).toBe("/folder");
            },
        );

        /* the tree is replaced in place on every storage update, and finding the node to replace goes
           through the same lookup */
        it("refreshes the tree of a storage whose name would break a selector", () => {
            const div = document.createElement("div") as HTMLElement;
            new BoxFolders(dosieroMock, div);
            const name = 'Team "A"';

            dosieroMock.document.dispatchEvent(
                new CustomEvent(Events.STORAGES_ALL_LOADED, {detail: [new Storage(name, false, [])]}),
            );
            dosieroMock.document.dispatchEvent(
                new CustomEvent(Events.STORAGE_SINGLE_LOADED, {
                    detail: new Storage(name, false, [new StorageFolder("added", "/added")]),
                }),
            );

            expect(div.querySelectorAll("ul[data-storage]").length).toBe(1);
            expect(div.textContent).toContain("added");
        });
    });
});
