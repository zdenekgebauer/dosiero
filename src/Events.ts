export const Events = {
    // ajax
    STORAGES_ALL_LOADED: "storages_loaded", // loaded all storages and tree
    STORAGE_SINGLE_LOADED: "storage_loaded", // loaded single storage
    FILES_LOADED: "files_loaded",
    UPLOAD_START: "upload_start",
    UPLOAD_PROGRESS: "upload_progress",
    UPLOAD_END: "upload_end",
    UPLOAD_ABORT: "upload_abort",
    UPLOAD_ERROR: "upload_error",
    UPLOAD_RESOLVED: "upload_resolved",

    MKDIR: "mkdir",
    RENAME: "rename",
    COPY: "copy",
    MOVE: "move",

    SET_DISPLAY_FILES: "display_files",
    SET_FILTER_FILES: "filter_files",

    FILE_SELECT: "file_select",
    FOLDER_SELECT: "folder_select",

    CONNECTION_ERROR: "connection_error",
    SERVER_ERROR: "server_error",
} as const;

export type Events = (typeof Events)[keyof typeof Events];
