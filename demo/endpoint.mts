import {Buffer} from "node:buffer";
import type {IncomingMessage, ServerResponse} from "node:http";
import type {Plugin} from "vite";
import type {ApiFile, ApiFolder, ApiResponse, ApiStorage} from "../src/ApiResponse.ts";

/**
 * Reference endpoint for the dev scene: the full `action` protocol over a tree held in
 * memory, so `npm start` alone is enough to exercise browsing and every write action.
 * Response shapes follow DosieroPhp/src/Response.php.
 */

const ENDPOINT_PATH = "/demo/endpoint";

// deliberately smaller than the library default, so the dialog has something to show and reject
const MAX_FILE_SIZE = 512 * 1024;
const ALLOWED_EXTENSIONS = ["gif", "jpg", "jpeg", "png", "webp", "pdf", "txt", "md"];

interface DemoNode {
    children: DemoNode[] | null;
    height: number | null;
    modified: string;
    name: string;
    /** always a number, as FileInterface::getSize(): int - folders report 0 */
    size: number;
    thumbnail: string | null;
    type: "dir" | "file";
    width: number | null;
}

interface DemoStorage {
    name: string;
    read_only: boolean;
    tree: DemoNode[];
}

/** Written by the mutating actions when they changed the folder tree of the current storage. */
interface Outcome {
    files: DemoNode[];
    storage: DemoStorage | null;
}

export function demoEndpoint(): Plugin {
    const storages = createStorages();

    return {
        name: "dosiero-demo-endpoint",
        configureServer(server) {
            server.middlewares.use(ENDPOINT_PATH, (req, res) => {
                handleRequest(storages, req, res).catch((error: unknown) => {
                    sendJson(res, 500, {msg: describe(error)});
                });
            });
        },
    };
}

async function handleRequest(storages: DemoStorage[], req: IncomingMessage, res: ServerResponse): Promise<void> {
    const url = new URL(req.url ?? "/", "http://localhost"),
        action = url.searchParams.get("action") ?? "",
        storageName = url.searchParams.get("storage") ?? "",
        path = url.searchParams.get("path") ?? "";

    let form = new FormData();
    if (req.method === "POST") {
        form = await readForm(req);
    }

    try {
        sendJson(res, 200, respond(storages, action, storageName, path, form));
    } catch (error) {
        sendJson(res, 400, {msg: describe(error)});
    }
}

function respond(
    storages: DemoStorage[],
    action: string,
    storageName: string,
    path: string,
    form: FormData,
): ApiResponse {
    if (action === "storages") {
        return {msg: "", storages: storages.map(toApiStorage)};
    }

    const storage = findStorage(storages, storageName);
    if (action === "files" || action === "files-reload") {
        return {msg: "", files: toApiFiles(findChildren(storage, path), storage.name, path)};
    }

    if (storage.read_only) {
        throw new Error(`storage "${storage.name}" is read only`);
    }

    const outcome = mutate(storages, storage, action, path, form),
        response: ApiResponse = {msg: "", files: toApiFiles(outcome.files, storage.name, path)};
    if (outcome.storage) {
        response.storage = toApiStorage(outcome.storage);
    }
    return response;
}

function mutate(storages: DemoStorage[], storage: DemoStorage, action: string, path: string, form: FormData): Outcome {
    const children = findChildren(storage, path);

    switch (action) {
        case "copy":
        case "move": {
            const moving = action === "move",
                target = findStorage(storages, field(form, "target_storage") || storage.name),
                targetPath = field(form, "target_path"),
                targetChildren = findChildren(target, targetPath);
            if (target.read_only) {
                throw new Error(`storage "${target.name}" is read only`);
            }
            let treeChanged = false;
            for (const node of pick(children, names(form))) {
                if (targetChildren.some((item) => item.name === node.name)) {
                    throw new Error(`"${node.name}" already exists in the target folder`);
                }
                targetChildren.push(moving ? node : clone(node));
                treeChanged = treeChanged || node.type === "dir";
                if (moving) {
                    children.splice(children.indexOf(node), 1);
                }
            }
            /* the protocol carries a single storage, so report only a change to the current one */
            const currentChanged = treeChanged && (moving || target === storage);
            return {files: children, storage: currentChanged ? storage : null};
        }

        case "delete": {
            let treeChanged = false;
            for (const node of pick(children, names(form))) {
                children.splice(children.indexOf(node), 1);
                treeChanged = treeChanged || node.type === "dir";
            }
            return {files: children, storage: treeChanged ? storage : null};
        }

        case "mkdir": {
            const name = field(form, "folder");
            if (name === "") {
                throw new Error("missing folder name");
            }
            if (children.some((item) => item.name === name)) {
                throw new Error(`"${name}" already exists`);
            }
            children.push(createFolder(name));
            return {files: children, storage: storage};
        }

        case "rename": {
            const [node] = pick(children, [field(form, "old")]),
                name = field(form, "new");
            if (name === "") {
                throw new Error("missing new name");
            }
            if (children.some((item) => item.name === name)) {
                throw new Error(`"${name}" already exists`);
            }
            node.name = name;
            node.modified = new Date().toISOString();
            return {files: children, storage: node.type === "dir" ? storage : null};
        }

        case "upload": {
            const file = form.get("file");
            if (!(file instanceof File)) {
                throw new Error("missing uploaded file");
            }
            const existing = children.find((item) => item.name === file.name);
            if (existing) {
                children.splice(children.indexOf(existing), 1);
            }
            children.push(createFile(file.name, file.size));
            return {files: children, storage: null};
        }
    }

    throw new Error(`unknown action "${action}"`);
}

function findStorage(storages: DemoStorage[], name: string): DemoStorage {
    const storage = storages.find((item) => item.name === name);
    if (!storage) {
        throw new Error(`unknown storage "${name}"`);
    }
    return storage;
}

function findChildren(storage: DemoStorage, path: string): DemoNode[] {
    let children = storage.tree;
    if (path === "") {
        return children;
    }
    for (const segment of path.split("/")) {
        const node = children.find((item) => item.type === "dir" && item.name === segment);
        if (!node?.children) {
            throw new Error(`unknown folder "${path}" in storage "${storage.name}"`);
        }
        children = node.children;
    }
    return children;
}

function pick(children: DemoNode[], wanted: string[]): DemoNode[] {
    return wanted.map((name) => {
        const node = children.find((item) => item.name === name);
        if (!node) {
            throw new Error(`"${name}" not found`);
        }
        return node;
    });
}

function names(form: FormData): string[] {
    return form.getAll("files[]").map((value) => value.toString());
}

function field(form: FormData, name: string): string {
    const value = form.get(name);
    return typeof value === "string" ? value : "";
}

function clone(node: DemoNode): DemoNode {
    return {...node, children: node.children ? node.children.map(clone) : null};
}

function toApiStorage(storage: DemoStorage): ApiStorage {
    return {
        name: storage.name,
        read_only: storage.read_only,
        max_file_size: MAX_FILE_SIZE,
        allowed_extensions: ALLOWED_EXTENSIONS,
        folders: toApiFolders(storage.tree, ""),
    };
}

function toApiFolders(nodes: DemoNode[], prefix: string): ApiFolder[] {
    return nodes
        .filter((node) => node.type === "dir")
        .map((node) => {
            const path = prefix === "" ? node.name : `${prefix}/${node.name}`;
            return {name: node.name, path: path, folders: toApiFolders(node.children ?? [], path)};
        });
}

function toApiFiles(nodes: DemoNode[], storage: string, path: string): ApiFile[] {
    const prefix = path === "" ? "" : `${path}/`;
    return nodes.map((node) => ({
        name: node.name,
        type: node.type,
        size: node.size,
        modified: node.modified,
        url: `https://example.org/${storage}/${prefix}${node.name}${node.type === "dir" ? "/" : ""}`,
        width: node.width,
        height: node.height,
        thumbnail: node.thumbnail,
    }));
}

async function readForm(req: IncomingMessage): Promise<FormData> {
    const chunks: Buffer[] = [];
    for await (const chunk of req) {
        chunks.push(chunk as Buffer);
    }
    const body = Buffer.concat(chunks),
        contentType = req.headers["content-type"] ?? "application/octet-stream";
    return await new Response(body, {headers: {"content-type": contentType}}).formData();
}

function sendJson(res: ServerResponse, status: number, payload: ApiResponse): void {
    const body = JSON.stringify(payload);
    res.statusCode = status;
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(body);
}

function describe(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

function createFolder(name: string): DemoNode {
    return {
        children: [],
        height: null,
        modified: new Date().toISOString(),
        name: name,
        size: 0,
        thumbnail: null,
        type: "dir",
        width: null,
    };
}

function createFile(name: string, size: number): DemoNode {
    return {
        children: null,
        height: null,
        modified: new Date().toISOString(),
        name: name,
        size: size,
        thumbnail: null,
        type: "file",
        width: null,
    };
}

function createStorages(): DemoStorage[] {
    return [
        {name: "local", read_only: false, tree: createTree()},
        {name: "ftp", read_only: false, tree: createTree()},
        {name: "archive", read_only: true, tree: createTree()},
    ];
}

function createTree(): DemoNode[] {
    const dir = (name: string, children: DemoNode[] = []): DemoNode => ({
            children: children,
            height: null,
            modified: "2020-03-26T18:43:12+00:00",
            name: name,
            size: 0,
            thumbnail: null,
            type: "dir",
            width: null,
        }),
        file = (name: string, size: number, modified: string): DemoNode => ({
            children: null,
            height: null,
            modified: modified,
            name: name,
            size: size,
            thumbnail: null,
            type: "file",
            width: null,
        }),
        image = (name: string, size: number): DemoNode => ({
            children: null,
            height: 333,
            modified: "2020-12-24T18:43:52+00:00",
            name: name,
            size: size,
            thumbnail: THUMBNAIL,
            type: "file",
            width: 222,
        });

    return [
        dir("documents", [
            dir("contracts"),
            dir("invoices", [dir("2025"), dir("2026")]),
            file("readme.txt", 1024, "2021-06-01T09:12:00+00:00"),
        ]),
        dir("obrázky a jiné dlouhé jméno složky", [image("photo.jpg", 2345678)]),
        file("archive.zip", 456456456, "2020-03-26T18:43:12+00:00"),
        file("document.pdf", 987654, "2022-11-02T14:05:31+00:00"),
        image("image.jpg", 12345678),
    ];
}

/** 100×?? JPEG kept from demo/endpoint.php so the tile view has something to show. */
const THUMBNAIL =
    "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD//gA+Q1JFQVRPUjogZ2QtanBlZyB2MS4wICh1c2luZyBJSkcgSlBFRyB2OTApLCBkZWZhdWx0IHF1YWxpdHkK/9sAQwAIBgYHBgUIBwcHCQkICgwUDQwLCwwZEhMPFB0aHx4dGhwcICQuJyAiLCMcHCg3KSwwMTQ0NB8nOT04MjwuMzQy/9sAQwEJCQkMCwwYDQ0YMiEcITIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIy/8AAEQgAEgBkAwEiAAIRAQMRAf/EAB8AAAEFAQEBAQEBAAAAAAAAAAABAgMEBQYHCAkKC//EALUQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+v/EAB8BAAMBAQEBAQEBAQEAAAAAAAABAgMEBQYHCAkKC//EALURAAIBAgQEAwQHBQQEAAECdwABAgMRBAUhMQYSQVEHYXETIjKBCBRCkaGxwQkjM1LwFWJy0QoWJDThJfEXGBkaJicoKSo1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoKDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uLj5OXm5+jp6vLz9PX29/j5+v/aAAwDAQACEQMRAD8A8Aqa3t3nkCqpNdF/wjLWkhW7G3acZyBk+2cZrsfCXhyO+u44bazaeTIwWG0Dn1P+FZQqe0fLAuslQjzVH8jL8E+HptR1ywljtsJDcJ5jK4G0Dkkg+1RePfIufE95eWl1kzuXG7jAGMV6nrMaeHLBfDugBJNQnbddXIKgW8ZOSCfUjjHpmuK1DwfZapqlyI28qKSUmLkqUGeByOmK9Hl9zkj6nhuuo1Oeo99DzZEkin8yRSSOc1b00yNdGZ7xILWM5YbwHPykjA788fj6V1OueErbRZLe3/tiFrm5UbINp+Xtk+gPPNYOsaEumWInnJMudp8sYB964KkVsexRrtpW2Nacw6/LBDbu28gDkYyelX9X8MTaJaBZLcqS24OepGOK5/RNRk03ZLbhSVIcPjJH51s698QNS12WP7SF2Ku3j26ZrzJUKilaGyPWWIi9ZdTnLh8/Ljj0xU8MEUVqHZvncnj2qC7d28udVJVuR7Y61A97u3RGRT0PHrjpn8a9HDxVtTysZKV/dH3ATaSuPQ1izkbzirspeVgqjrwAKp3CgNz1rWT1sTTi+W7IKKKKCz6R8RwRcnykyWbPyjn5jWzparZ+DNUmtQIJVgYq8Q2sPoRRRTy1e7935nLmrftl6P8AI8AgmkOpmcyP5xfJk3HcTnrmu0vLicCRhNIG8knO45ztooruj8MjwsUl7WH9djgdCnmudVnmnleWUREh3Ys2dyjOTWhfSSMlqjOxXLnBPHU0UV5r3PpnsijBxqMwHAy3FV70YmOOKKKjqbfZOi0qNH8JX7MisysMEjJHBrjZev40UVGH+OfqXifgh6E1r/rG/wB2qtz/AKw0UV0dWYfZRBRRRTJP/9k=";
