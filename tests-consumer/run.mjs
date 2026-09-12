/**
 * Consumer smoke tests. Jest tests the sources; these test the *package* - questions only the
 * packed tarball can answer: does the `exports` map resolve, are the declarations there, does the
 * module import in Node without a DOM, does a bundler and a bare browser both get a working
 * manager. Run with `npm run test:consumer`.
 *
 * `--sabotage=<exports|types|theme>` breaks the installed package on purpose; the suite is then
 * expected to fail. That is how the suite itself is verified (`--self-test`).
 */
import {execFileSync} from "node:child_process";
import {createServer} from "node:http";
import {
    createReadStream,
    existsSync,
    mkdirSync,
    cpSync,
    readFileSync,
    readdirSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import {extname, join, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {chromium} from "@playwright/test";

const here = fileURLToPath(new URL(".", import.meta.url)),
    projectRoot = resolve(here, ".."),
    workRoot = resolve(projectRoot, "node_modules/.consumer-smoke"),
    consumer = join(workRoot, "app"),
    port = 10005,
    sabotage = (process.argv.find((arg) => arg.startsWith("--sabotage=")) ?? "").split("=")[1] ?? "";

const results = [];

const check = (name, run) => {
    try {
        run();
        results.push({name: name, ok: true, detail: ""});
    } catch (error) {
        const detail = String(error.stderr || error.message || error)
            .split("\n")
            .filter((line) => line.trim() && !line.startsWith("npm notice"))
            .slice(0, 3)
            .join(" / ");
        results.push({name: name, ok: false, detail: detail});
    }
};

const checkAsync = async (name, run) => {
    try {
        await run();
        results.push({name: name, ok: true, detail: ""});
    } catch (error) {
        const detail = String(error.stderr || error.message || error)
            .split("\n")
            .filter((line) => line.trim() && !line.startsWith("npm notice"))
            .slice(0, 3)
            .join(" / ");
        results.push({name: name, ok: false, detail: detail});
    }
};

/* npm publishes its own configuration as npm_config_* variables, so a nested install started from
   `npm run` inherits npm_config_local_prefix - this project - and installs into it instead of into
   the consumer. Being started through `npm run` is the normal case, so the environment has to be
   cleaned rather than the variable worked around. */
const childEnv = Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !name.toLowerCase().startsWith("npm_config_")),
);

// npm and npx are .cmd shims on Windows and need a shell; node itself must not have one, or its
// path with a space gets split
const run = (command, args, cwd) =>
    execFileSync(command, args, {
        cwd: cwd,
        encoding: "utf8",
        env: childEnv,
        shell: process.platform === "win32" && command !== process.execPath,
    });

/* ---------------------------------------------------------------- pack + install */

rmSync(workRoot, {recursive: true, force: true});
mkdirSync(consumer, {recursive: true});

console.log("packing…");
// npm 11 reports an object keyed by package name, older versions an array
const packed = JSON.parse(run("npm", ["pack", "--json", "--pack-destination", workRoot], projectRoot)),
    tarball = join(workRoot, Object.values(packed)[0].filename);

writeFileSync(
    join(consumer, "package.json"),
    JSON.stringify({name: "dosiero-consumer", private: true, type: "module", version: "0.0.0"}, null, 2),
);

console.log("installing…");
// loglevel=error rather than --silent: quiet while it works, and readable when it does not
run("npm", ["install", "--no-audit", "--no-fund", "--loglevel=error", tarball, "typescript", "vite"], consumer);

const installed = join(consumer, "node_modules/@zdenekgebauer/dosiero");

if (sabotage === "exports") {
    const manifest = JSON.parse(readFileSync(join(installed, "package.json"), "utf8"));
    delete manifest.exports;
    writeFileSync(join(installed, "package.json"), JSON.stringify(manifest, null, 2));
}
if (sabotage === "types") {
    rmSync(join(installed, "dist/index.d.ts"), {force: true});
}
if (sabotage === "theme") {
    rmSync(join(installed, "dist/themes/default.min.css"), {force: true});
}

/* ---------------------------------------------------------------- node, no DOM */

const node = (source, extension) => {
    const file = join(consumer, `probe.${extension}`);
    writeFileSync(file, source);
    return run(process.execPath, [file], consumer);
};

check("esm import in Node without a DOM", () => {
    const output = node(
        `import {Dosiero, FileData} from "@zdenekgebauer/dosiero";
         if (typeof Dosiero !== "function" || typeof FileData !== "function") throw new Error("missing export");
         if (typeof globalThis.document !== "undefined") throw new Error("this Node has a DOM");
         console.log("ok");`,
        "mjs",
    );
    if (!output.includes("ok")) throw new Error(output);
});

check("require() in Node without a DOM", () => {
    const output = node(
        `const {Dosiero} = require("@zdenekgebauer/dosiero");
         if (typeof Dosiero !== "function") throw new Error("missing export");
         console.log("ok");`,
        "cjs",
    );
    if (!output.includes("ok")) throw new Error(output);
});

check("a deep import into dist/ is refused", () => {
    let failed = false;
    try {
        node(`import "@zdenekgebauer/dosiero/dist/dosiero.min.mjs";`, "mjs");
    } catch (error) {
        failed = /ERR_PACKAGE_PATH_NOT_EXPORTED/.test(String(error.stderr ?? error));
    }
    if (!failed) throw new Error("deep import resolved, exports map is not closing the package");
});

const themeFile = join(installed, "dist/themes/default.min.css");

check("the theme subpath resolves and carries the licence banner", () => {
    const output = node(
        `console.log(import.meta.resolve("@zdenekgebauer/dosiero/themes/default.min.css"));`,
        "mjs",
    ).trim();
    if (!output.startsWith("file:")) throw new Error(output);
    if (fileURLToPath(output) !== themeFile) throw new Error(`resolved elsewhere: ${output}`);
    if (!readFileSync(themeFile, "utf8").startsWith("/*!")) throw new Error("the preserved banner is gone");
});

check("every shipped language resolves and covers the whole key set", () => {
    const languages = readdirSync(join(installed, "dist/langs"))
        .filter((name) => name.endsWith(".json"))
        .map((name) => name.slice(0, -".json".length));

    if (!languages.includes("en")) throw new Error("en.json is not shipped");

    /* resolved through the exports map, not by path, so this also proves the subpath is public */
    const output = node(
        `import {readFileSync} from "node:fs";
         import {fileURLToPath} from "node:url";

         const load = (name) =>
             JSON.parse(readFileSync(fileURLToPath(
                 import.meta.resolve("@zdenekgebauer/dosiero/langs/" + name + ".json"),
             ), "utf8"));

         const english = load("en"), keys = Object.keys(english);
         if (keys.length === 0) throw new Error("en.json is empty");

         for (const name of ${JSON.stringify(languages)}) {
             const translated = load(name),
                 missing = keys.filter((key) => typeof translated[key] !== "string"),
                 unknown = Object.keys(translated).filter((key) => !keys.includes(key));
             if (missing.length) throw new Error(name + ".json is missing " + missing.join(", "));
             if (unknown.length) throw new Error(name + ".json has unknown " + unknown.join(", "));
         }
         console.log("ok " + ${languages.length} + " languages, " + keys.length + " keys");`,
        "mjs",
    );
    if (!output.includes("ok ")) throw new Error(output);
});

/* ---------------------------------------------------------------- types */

check("the published declarations typecheck against every export", () => {
    cpSync(join(here, "fixtures/types-consumer.ts"), join(consumer, "types-consumer.ts"));
    writeFileSync(
        join(consumer, "tsconfig.json"),
        JSON.stringify(
            {
                compilerOptions: {
                    target: "ES2022",
                    module: "ESNext",
                    moduleResolution: "bundler",
                    lib: ["ES2022", "DOM"],
                    strict: true,
                    noEmit: true,
                },
                files: ["types-consumer.ts"],
            },
            null,
            2,
        ),
    );
    run("npx", ["tsc", "--noEmit", "-p", "tsconfig.json"], consumer);
});

/* ---------------------------------------------------------------- bundler */

const app = join(consumer, "app");

check("a bundler builds the library into an application", () => {
    cpSync(join(here, "fixtures/vite-app"), app, {recursive: true});
    if (existsSync(themeFile)) {
        mkdirSync(join(app, "public/themes"), {recursive: true});
        cpSync(themeFile, join(app, "public/themes/default.min.css"));
    }
    run("npx", ["vite", "build", "app", "--base", "/app/dist/"], consumer);
    if (!existsSync(join(app, "dist/index.html"))) throw new Error("no build output");
});

/* ---------------------------------------------------------------- browsers */

const mime = {
    ".css": "text/css",
    ".html": "text/html",
    ".js": "text/javascript",
    ".mjs": "text/javascript",
    ".map": "application/json",
};

/** Serves the consumer directory, so both the bundled output and node_modules are reachable. */
const server = createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url, "http://localhost").pathname),
        file = join(consumer, path.endsWith("/") ? path + "index.html" : path);

    if (!file.startsWith(consumer) || !existsSync(file)) {
        response.writeHead(404).end("not found");
        return;
    }
    response.writeHead(200, {"content-type": mime[extname(file)] ?? "application/octet-stream"});
    createReadStream(file).pipe(response);
});

await new Promise((done) => server.listen(port, done));

cpSync(join(here, "fixtures/browser"), join(consumer, "bare"), {recursive: true});

const browser = await chromium.launch();

/** Opens a page and reports what went wrong, if anything: page errors, 404s, an unbuilt manager. */
const openManager = async (path) => {
    const page = await browser.newPage(),
        problems = [];

    page.on("pageerror", (error) => problems.push(String(error)));
    page.on("response", (response) => {
        if (response.status() === 404 && !new URL(response.url()).pathname.endsWith("/endpoint")) {
            problems.push(`404 ${new URL(response.url()).pathname}`);
        }
    });

    await page.goto(`http://localhost:${port}${path}`, {waitUntil: "networkidle"});

    const styled = await page.evaluate(() => {
        const manager = document.querySelector("iframe")?.contentDocument;
        if (!manager?.querySelector("header")) return "no manager";
        const style = manager.defaultView.getComputedStyle(manager.querySelector("header")),
            /* the macOS set paints the header with a gradient, so the colour alone says nothing */
            painted = style.backgroundColor !== "rgba(0, 0, 0, 0)" || style.backgroundImage !== "none";
        /* an unpainted header is what a theme url that 404s looks like */
        return painted ? "" : "unstyled";
    });

    await page.close();
    if (styled) problems.push(styled);
    if (problems.length) throw new Error(problems.join("; "));
};

await checkAsync("bare esm in the browser finds its own theme", () => openManager("/bare/index.html"));
await checkAsync("the bundled application renders a styled manager", () => openManager("/app/dist/index.html"));

await browser.close();
server.close();

/* ---------------------------------------------------------------- report */

for (const result of results) {
    console.log(`${result.ok ? "  ok  " : " FAIL "} ${result.name}${result.detail ? " — " + result.detail : ""}`);
}

const failures = results.filter((result) => !result.ok).length;
console.log(`\n${results.length - failures}/${results.length} passed${sabotage ? ` (sabotage: ${sabotage})` : ""}`);
process.exit(failures ? 1 : 0);
