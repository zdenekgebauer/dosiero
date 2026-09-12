import Dialog from "./Dialog";
import {Dosiero} from "./Dosiero";
import {Events} from "./Events";
import Storage from "./Storage";
import StorageFolder from "./StorageFolder";
import {CssSelectors} from "./CssSelectors";

interface CopyTarget {
    storage: string;
    path: string;
}

export default class DialogCopy extends Dialog {
    private targetStorage: string | undefined;
    private targetPath: string | undefined;
    private readonly move: boolean = false;

    constructor(app: Dosiero, move: boolean) {
        super(app);
        this.dialog.classList.add(CssSelectors.DIALOG_COPY);
        this.move = move;

        this.header.innerText = this.app.translate(this.move ? "headerMove" : "headerCopy");

        const button = this.app.document.createElement("button"),
            ulTargets = this.app.document.createElement("ul");

        const availableTargets = this.getAvailableTargets(this.app.getStorages());
        for (const availableTarget of availableTargets) {
            const liTarget = this.app.document.createElement("li");
            liTarget.innerText = availableTarget.storage + ":" + availableTarget.path;
            liTarget.dataset.storage = availableTarget.storage;
            liTarget.dataset.path = availableTarget.path;

            liTarget.addEventListener("click", (event) => {
                event.stopPropagation();
                this.targetStorage = liTarget.dataset.storage!;
                this.targetPath = liTarget.dataset.path!;
                button.disabled = false;
                this.panelBody.querySelectorAll("." + CssSelectors.SELECTED).forEach((element) => {
                    element.classList.remove(CssSelectors.SELECTED);
                });
                liTarget.classList.add(CssSelectors.SELECTED);
            });

            ulTargets.appendChild(liTarget);
        }

        button.type = "submit";
        button.innerText = this.app.translate(this.move ? "buttonMove" : "buttonCopy");
        button.disabled = true;
        button.addEventListener("click", () => {
            this.app.document.dispatchEvent(
                new CustomEvent(this.move ? Events.MOVE : Events.COPY, {
                    detail: {
                        target_storage: this.targetStorage,
                        target_path: this.targetPath,
                    },
                }),
            );
            this.close();
        });

        this.panelBody.appendChild(ulTargets);
        this.panelFooter.insertBefore(button, this.buttonClose);
    }

    /* only the storage being browsed: the server refuses a transfer between two of them
       (K10 in docs/01-nalezy.md), so offering the others would let the user pick a target that
       can only fail - and the failure would arrive as an error dialog after the fact */
    private getAvailableTargets(storages: Array<Storage>): Array<CopyTarget> {
        const current = storages.find(
            (storage: Storage) => storage.name === this.app.currentStorage() && !storage.read_only,
        );
        return current === undefined ? [] : this.getTargetFolders(current.name, current.folders);
    }

    private getTargetFolders(storage: string, folders: Array<StorageFolder>): Array<CopyTarget> {
        let result: Array<CopyTarget> = [];
        for (let i = 0; i < folders.length; i++) {
            result.push({
                storage: storage,
                path: folders[i].path.toString(),
            });
            if (folders[i].folders) {
                const subItems = this.getTargetFolders(storage, folders[i].folders);
                result = result.concat(subItems);
            }
        }
        return result;
    }
}
