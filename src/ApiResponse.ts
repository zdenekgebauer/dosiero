/** Shapes returned by the server endpoint. See DosieroPhp/src/Response.php. */

export interface ApiFolder {
    name: string;
    path: string;
    folders?: ApiFolder[];
}

export interface ApiStorage {
    name: string;
    read_only: boolean;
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
