/**
 * Every class name the manager assigns, in one place.
 *
 * These names are public API from 1.0.0 on: integrators write CSS against them, so renaming one
 * is a breaking change. Keep them here rather than as literals in components - the list is also
 * what the documented class reference is generated from.
 *
 * Conventions (docs/07-vzhled-a-temata.md): `dsr-` prefix, kebab-case, nesting expressed with a
 * single hyphen rather than BEM `__`, a variant named after its component (`dsr-dialog-mkdir`),
 * and state as a separate prefixed class (`dsr-selected`).
 */
export const CssSelectors = {
    /* regions */
    HEADER: "dsr-header",
    HEADER_BUTTONS: "dsr-header-buttons",
    HEADER_SEARCH: "dsr-header-search",
    FOLDERS: "dsr-folders",
    FILES: "dsr-files",
    FOOTER: "dsr-footer",
    FOOTER_BUTTONS: "dsr-footer-buttons",
    FOOTER_STATUSBAR: "dsr-footer-statusbar",

    /* icons */
    ICON: "dsr-icon",
    ICON_FILE: "dsr-icon-file",
    ICON_FOLDER: "dsr-icon-folder",

    /* file list */
    FILE: "dsr-file",
    FILE_IMAGE: "dsr-file-image",
    FILE_MODIFIED: "dsr-file-modified",
    FILE_NAME: "dsr-file-name",
    FILE_SIZE: "dsr-file-size",
    FILES_LIST: "dsr-files-list",
    FILES_TILES: "dsr-files-tiles",

    /* folder tree */
    TREE_ITEM: "dsr-tree-item",
    TREE_ITEM_BULLET: "dsr-tree-item-bullet",
    TREE_ITEM_NAME: "dsr-tree-item-name",

    /* statusbar */
    STATUSBAR_DATE: "dsr-statusbar-date",
    STATUSBAR_ITEM: "dsr-statusbar-item",
    STATUSBAR_NAME: "dsr-statusbar-name",
    STATUSBAR_SIZE: "dsr-statusbar-size",

    /* dialogs */
    DIALOG: "dsr-dialog",
    DIALOG_BODY: "dsr-dialog-body",
    DIALOG_CONFIRM: "dsr-dialog-confirm",
    DIALOG_COPY: "dsr-dialog-copy",
    DIALOG_FOOTER: "dsr-dialog-footer",
    DIALOG_HEADER: "dsr-dialog-header",
    DIALOG_MKDIR: "dsr-dialog-mkdir",
    DIALOG_OVERLAY: "dsr-dialog-overlay",
    DIALOG_RENAME: "dsr-dialog-rename",
    DIALOG_UPLOAD: "dsr-dialog-upload",

    /* upload table */
    UPLOAD_NAME: "dsr-upload-name",
    UPLOAD_PROGRESS: "dsr-upload-progress",
    UPLOAD_PROGRESS_BAR: "dsr-upload-progress-bar",
    UPLOAD_PROGRESS_VALUE: "dsr-upload-progress-value",
    UPLOAD_RESULT: "dsr-upload-result",
    UPLOAD_SIZE: "dsr-upload-size",

    /* state, applied alongside the component class */
    ACTIVE: "dsr-active",
    COLLAPSED: "dsr-collapsed",
    HAS_CHILDREN: "dsr-has-children",
    SELECTED: "dsr-selected",
} as const;

export type CssSelectors = (typeof CssSelectors)[keyof typeof CssSelectors];
