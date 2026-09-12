/* The built-in English set, and the single definition of which keys exist: the public type, the
   shipped `langs/en.json` and the coverage check for the other languages all derive from it. */
export const EN = {
    buttonClose: "Close",
    buttonCopy: "Copy",
    buttonCreate: "Create",
    buttonDelete: "Delete",
    buttonFilesList: "List",
    buttonFilesTiles: "Tiles",
    buttonMove: "Move",
    buttonNewFolder: "New folder",
    buttonReload: "Reload",
    buttonRename: "Rename",
    buttonSelectFile: "OK",
    buttonUpload: "Upload",
    buttonUploadAbort: "Abort",
    buttonUploadAbortAll: "Abort all",
    headerCopy: "Copy to",
    headerMessage: "Message",
    headerMove: "Move to",
    headerNewFolder: "Create new folder",
    headerRename: "Rename",
    headerUpload: "Uploading",
    labelName: "Name:",
    labelSearch: "Search:",
    labelUploadMaxSize: "Maximum size:",
    labelUploadTypes: "Allowed types:",
    txtFiles: "files",
    txtReallyDelete: "Do you really want to delete?",
    txtUploadAborted: "Canceled",
    txtUploadBadType: "type not allowed",
    txtUploadTooBig: "too large",
} as const;

export type TranslationKey = keyof typeof EN;

export type Translations = Record<TranslationKey, string>;
