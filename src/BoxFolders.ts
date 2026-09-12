import {Events} from "./Events";
import Storage from "./Storage";
import StorageFolder from "./StorageFolder";
import {CssSelectors} from "./CssSelectors";
import {Dosiero} from "./Dosiero";

export default class BoxFolders {
    private readonly box: HTMLElement;
    private readonly app: Dosiero;

    /* one list for both directions, so an added event cannot be forgotten in destroy() */
    private static readonly EVENTS = [Events.STORAGES_ALL_LOADED, Events.STORAGE_SINGLE_LOADED, Events.FOLDER_SELECT];

    constructor(app: Dosiero, box: HTMLElement) {
        this.app = app;
        this.box = box;
        this.box.classList.add(CssSelectors.FOLDERS);
        BoxFolders.EVENTS.forEach((event) => this.app.document.addEventListener(event, this));
    }

    /** Releases the listeners this box put on the manager's document. See Dosiero.destroy(). */
    public destroy() {
        BoxFolders.EVENTS.forEach((event) => this.app.document.removeEventListener(event, this));
    }

    public handleEvent(event: CustomEvent) {
        switch (event.type) {
            case Events.STORAGES_ALL_LOADED:
                if (Array.isArray(event.detail)) {
                    this.refreshAllStorages(event.detail);
                }
                break;
            case Events.STORAGE_SINGLE_LOADED:
                if (event.detail instanceof Storage) {
                    this.refreshTree(event.detail);
                }
                break;
            case Events.FOLDER_SELECT:
                this.markSelectedFolders(event.detail.storage, event.detail.path);
                break;
        }
    }

    private refreshAllStorages(storages: Storage[]) {
        this.box.innerHTML = "";
        for (const storage of storages) {
            this.refreshTree(storage);
        }

        if (storages[0]) {
            this.app.document.dispatchEvent(
                new CustomEvent(Events.FOLDER_SELECT, {
                    detail: {
                        storage: storages[0].name,
                        path: "",
                    },
                }),
            );
        }
    }

    /* a storage name reaches this untouched - a quote or a bracket in it breaks a selector built by
       concatenation, and the name is not held to the rules new items are validated against */
    private storageRoot(storage: string): HTMLUListElement | null {
        const roots = this.box.querySelectorAll<HTMLUListElement>("[data-storage]");
        for (let i = 0; i < roots.length; i++) {
            if (roots[i].dataset.storage === storage) {
                return roots[i];
            }
        }
        return null;
    }

    private refreshTree(storage: Storage) {
        const ulRoot = this.storageRoot(storage.name),
            liRoot = this.app.document.createElement("li");
        liRoot.dataset.path = "";
        liRoot.appendChild(
            this.renderFolderElement(storage.name, new StorageFolder(storage.name, "", storage.folders)),
        );
        if (!storage.isEmpty()) {
            liRoot.appendChild(this.renderSubTree(storage.name, storage.folders, 1));
        }
        const ulRootNew = this.app.document.createElement("ul");
        ulRootNew.dataset.storage = storage.name;
        ulRootNew.appendChild(liRoot);
        if (ulRoot !== null) {
            this.box.replaceChild(ulRootNew, ulRoot);
        } else {
            this.box.appendChild(ulRootNew);
        }
    }

    private renderSubTree(storage: string, tree: StorageFolder[], level: number) {
        const ul = this.app.document.createElement("ul");
        for (let i = 0; i < tree.length; i++) {
            const li = this.app.document.createElement("li");
            li.dataset.path = tree[i].path;
            li.classList.add(CssSelectors.COLLAPSED);
            li.appendChild(this.renderFolderElement(storage, tree[i]));
            if (tree[i].hasChildren()) {
                li.appendChild(this.renderSubTree(storage, tree[i].folders, ++level));
            }
            ul.appendChild(li);
        }
        return ul;
    }

    private renderFolderElement(storage: string, treeItem: StorageFolder): HTMLSpanElement {
        const folderElement = this.app.document.createElement("span"),
            bulletElement = this.app.document.createElement("span"),
            nameElement = this.app.document.createElement("span");

        folderElement.classList.add(CssSelectors.TREE_ITEM);
        bulletElement.classList.add(CssSelectors.TREE_ITEM_BULLET);
        nameElement.textContent = treeItem.name;
        nameElement.classList.add(CssSelectors.TREE_ITEM_NAME);
        folderElement.addEventListener("click", (event) => {
            event.stopPropagation();
            this.markSelectedFolders(storage, treeItem.path);
            this.app.document.dispatchEvent(
                new CustomEvent(Events.FOLDER_SELECT, {
                    detail: {
                        storage: storage,
                        path: treeItem.path,
                    },
                }),
            );
        });
        if (treeItem.hasChildren()) {
            bulletElement.dataset.action = "collapse";
            bulletElement.classList.add(CssSelectors.HAS_CHILDREN);
            bulletElement.addEventListener("click", (event) => {
                event.stopPropagation();
                const parentLi = bulletElement.closest("li") as HTMLLIElement,
                    isCollapsed = parentLi.classList.contains(CssSelectors.COLLAPSED);
                if (isCollapsed) {
                    parentLi.classList.remove(CssSelectors.COLLAPSED);
                } else {
                    parentLi.classList.add(CssSelectors.COLLAPSED);
                }
            });
        }
        folderElement.appendChild(bulletElement);
        folderElement.appendChild(nameElement);
        return folderElement;
    }

    private markSelectedFolders(storage: string, path: string) {
        this.box.querySelectorAll<HTMLLIElement>("." + CssSelectors.ACTIVE).forEach((element) => {
            element.classList.remove(CssSelectors.ACTIVE);
        });
        const root = this.storageRoot(storage);
        if (root === null) {
            return;
        }
        const candidates = root.querySelectorAll<HTMLLIElement>("[data-path]");
        for (let i = 0; i < candidates.length; i++) {
            if (candidates[i].dataset.path === path) {
                candidates[i].classList.add(CssSelectors.ACTIVE);
                return;
            }
        }
    }
}
