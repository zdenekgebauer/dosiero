/** Shapes returned by the server endpoint. See DosieroPhp/src/Response.php. */

export interface ApiFolder {
    name: string;
    path: string;
    folders?: ApiFolder[];
}

/**
 * `max_file_size` and `allowed_extensions` are optional because a connector older than 1.0 does
 * not send them; absent means "the server states no limit", not "nothing is allowed".
 */
export interface ApiStorage {
    name: string;
    read_only: boolean;
    max_file_size?: number;
    allowed_extensions?: string[];
    folders?: ApiFolder[];
}

export interface ApiFile {
    name: string;
    url: string;
    type: string;
    size: number;
    modified: string | null;
    width: number | null;
    height: number | null;
    thumbnail: string | null;
}

export interface ApiResponse {
    msg?: string;
    files?: ApiFile[];
    storage?: ApiStorage;
    storages?: ApiStorage[];
}
