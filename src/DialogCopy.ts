import Dialog from "./Dialog";
import {Dosiero} from "./Dosiero";
import {Events} from "./Events";
import Storage from "./Storage";
import StorageFolder from "./StorageFolder";
import {CssSelectors} from "./CssSelectors";

export default class DialogCopy extends Dialog {

    #targetStorage: string | undefined;
    #targetPath: string | undefined;
    readonly #move: boolean = false;

    constructor(app: Dosiero, move: boolean) {
        super(app);
        this.dialog.classList.add('copy');
        this.#move = move;

        this.header.innerText = this.app.translate(this.#move ? 'headerMove' : 'headerCopy');

        const button = document.createElement('button'),
            ulTargets = document.createElement('ul');

        let availableTargets = this.getAvailableTargets(this.app.getStorages());
        for (let availableTarget of availableTargets) {
            const liTarget = document.createElement('li');
            // @ts-ignore
            liTarget.innerText = availableTarget.storage + ':' + availableTarget.path;
            // @ts-ignore
            liTarget.dataset.storage = availableTarget.storage;
            // @ts-ignore
            liTarget.dataset.path = availableTarget.path;

            const dialog = this;
            liTarget.addEventListener('click', event => {
                event.stopPropagation();
                dialog.#targetStorage = liTarget.dataset.storage!;
                dialog.#targetPath = liTarget.dataset.path!;
                button.disabled = false;
                this.panelBody.querySelectorAll('.' + CssSelectors.DIALOG_ITEM_SELECTED).forEach((element) => {
                    element.classList.remove(CssSelectors.DIALOG_ITEM_SELECTED);
                });
                liTarget.classList.add(CssSelectors.DIALOG_ITEM_SELECTED);
            });

            ulTargets.appendChild(liTarget);
        }

        button.type = 'submit';
        button.innerText = this.app.translate(this.#move ? 'buttonMove' : 'buttonCopy');
        button.disabled = true;
        button.addEventListener('click', () => {
            this.app.document.dispatchEvent(new CustomEvent((this.#move ? Events.MOVE : Events.COPY), {
                detail: {
                    target_storage: this.#targetStorage,
                    target_path: this.#targetPath,
                }
            }))
            this.close();
        });

        this.panelBody.appendChild(ulTargets);
        this.panelFooter.insertBefore(button, this.buttonClose);
    }

    private getAvailableTargets(storages: Array<Storage>): Array<Object> {
        let result: Array<object> = [];
        for (let storage of storages) {
            if (!storage.read_only) {
             result = result.concat(this.getTargetFolders(storage.name, storage.folders));
            }
        }
        return result;
    }

    private getTargetFolders(storage: string, folders: Array<StorageFolder>): Array<Object> {
        let result: Array<Object> = [];
        for (let i = 0; i < folders.length; i++) {
            let item = Object.create({
                storage: storage,
                path: folders[i].path.toString(),
            });
            result.push(item);
            if (folders[i].folders) {
                let subItems = this.getTargetFolders(storage, folders[i].folders);
                result = result.concat(subItems);
            }
        }
        return result;
    }
}
