/**
 * Regenerates the CSS reference in README.md from the sources.
 *
 * The token and class names are public API, so the documented list must not be able to drift
 * from what is actually shipped - it is derived from src/styles/ and src/CssSelectors.ts rather
 * than maintained by hand. Run with `npm run docs:css`; `npm run docs:css -- --check` fails
 * instead of writing, which is what a release check would use.
 *
 * Internal --dsr-sys-* tokens are deliberately left out: they carry the per-system values that
 * the public tokens read, and documenting them would turn them into a contract too.
 */
import fs from "node:fs";
import path from "node:path";

const STYLES = "src/styles";
const README = "README.md";
const THEME = "dist/themes/default.min.css";

const OS_SETS = [
    ["win", /:root\[data-os="win"\]$/],
    ["mac", /:root\[data-os="mac"\]$/],
    ["neutral", /^:root,\s*:root\[data-os="linux"\]$/],
];

function readStyles() {
    return fs
        .readdirSync(STYLES)
        .filter((f) => f.endsWith(".css"))
        .sort()
        .map((f) => fs.readFileSync(path.join(STYLES, f), "utf8"))
        .join("\n")
        .replace(/\/\*[\s\S]*?\*\//g, "");
}

/** [selector, body] for every top-level rule, media queries flattened away. */
function rules(css) {
    const found = [];
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        found.push([m[1].trim().replace(/\s+/g, " "), m[2]]);
    }
    return found;
}

/**
 * Declarations of one token in one block, in order. Two of them means the dual declaration
 * pattern: a hex fallback followed by a CSS Color 4 keyword.
 */
function declarations(body, name) {
    const values = [];
    for (const m of body.matchAll(new RegExp("(?:^|;)\\s*" + name + "\\s*:\\s*([^;]+)", "g"))) {
        values.push(m[1].trim());
    }
    return values;
}

function collect() {
    const css = readStyles();
    const all = rules(css);

    /* The public mapping lives in bare :root blocks. A later one may be a responsive override
       (the narrow-viewport button width), which is not the token's definition - so a mapping
       onto an internal token always wins over a literal. */
    const publicTokens = new Map();
    for (const [selector, body] of all) {
        if (selector !== ":root") continue;
        for (const m of body.matchAll(/(--dsr-(?!sys-)[a-z0-9-]+)\s*:\s*([^;]+)/g)) {
            const value = m[2].trim();
            const known = publicTokens.get(m[1]);
            if (known?.startsWith("var(--dsr-sys-") && !value.startsWith("var(--dsr-sys-")) continue;
            publicTokens.set(m[1], value);
        }
    }

    const sets = {};
    for (const [name, pattern] of OS_SETS) {
        sets[name] = all.filter(([selector]) => pattern.test(selector)).map(([, body]) => body);
    }

    const rows = [];
    for (const [token, mapping] of [...publicTokens].sort()) {
        const internal = mapping.match(/var\((--dsr-sys-[a-z0-9-]+)\)/)?.[1];
        const row = {token: token, win: "", mac: "", neutral: "", system: false};
        for (const [name] of OS_SETS) {
            if (!internal) {
                row[name] = mapping;
                continue;
            }
            let values = [];
            for (const body of sets[name]) {
                const found = declarations(body, internal);
                if (found.length) values = found;
            }
            if (!values.length && name !== "neutral") {
                for (const body of sets.neutral) {
                    const found = declarations(body, internal);
                    if (found.length) values = found;
                }
            }
            if (values.length > 1) row.system = true;
            row[name] = values.length ? values[values.length - 1] : "";
        }
        rows.push(row);
    }
    return rows;
}

function classes() {
    const source = fs.readFileSync("src/CssSelectors.ts", "utf8");
    return [...source.matchAll(/^\s{4}[A-Z][A-Z0-9_]*:\s*"([a-z0-9-]+)"/gm)].map((m) => m[1]).sort();
}

function table(rows) {
    const lines = [
        "| Token | Windows | macOS | Linux / neutral |",
        "| --- | --- | --- | --- |",
        ...rows.map((r) => `| \`${r.token}\` | ${cell(r.win)} | ${cell(r.mac)} | ${cell(r.neutral)} |`),
    ];
    return lines.join("\n");
}

/** svg-load() is a build-time function, so show the drawing it inlines instead. */
const cell = (value) => {
    if (!value) return "—";
    const icon = value.match(/svg-load\("\.\.\/icons\/([a-z-]+\.svg)"\)/);
    return icon ? `inlined \`${icon[1]}\`` : "`" + value + "`";
};

function render() {
    const rows = collect();
    const names = classes();
    const systemDerived = rows.filter((r) => r.system).map((r) => "`" + r.token + "`");

    return [
        "",
        `### Tokens (${rows.length})`,
        "",
        "Light values. Dark ones follow `color-scheme` where the value is a system colour keyword,",
        "and are listed in `src/styles/00_variables.css` where it is not.",
        "",
        table(rows),
        "",
        `Derived from a CSS system colour, so they follow the user agent and high-contrast mode: ${systemDerived.join(", ")}.`,
        "",
        `### Classes (${names.length})`,
        "",
        names.map((c) => "`" + c + "`").join(" · "),
        "",
    ].join("\n");
}

function verify(rows) {
    if (!fs.existsSync(THEME)) {
        return `skipped - ${THEME} not built`;
    }
    const built = new Set(
        [...fs.readFileSync(THEME, "utf8").matchAll(/(--dsr-(?!sys-)[a-z0-9-]+)\s*:/g)].map((m) => m[1]),
    );
    const documented = new Set(rows.map((r) => r.token));
    const missing = [...built].filter((t) => !documented.has(t));
    const extra = [...documented].filter((t) => !built.has(t));
    if (missing.length || extra.length) {
        throw new Error(
            `token list does not match ${THEME}\n  only in theme: ${missing.join(", ") || "-"}\n  only in docs:  ${extra.join(", ") || "-"}`,
        );
    }
    return `${documented.size} public tokens, matches ${THEME}`;
}

const rows = collect();
console.log("check:", verify(rows));

const readme = fs.readFileSync(README, "utf8");
const start = "<!-- css-reference:start -->";
const end = "<!-- css-reference:end -->";
if (!readme.includes(start) || !readme.includes(end)) {
    throw new Error(`${README} is missing the ${start} / ${end} markers`);
}
const updated = readme.replace(new RegExp(start + "[\\s\\S]*?" + end), start + "\n" + render() + end);

if (process.argv.includes("--check")) {
    if (updated !== readme) {
        throw new Error(`${README} is out of date - run \`npm run docs:css\``);
    }
    console.log("check:", `${README} is up to date`);
} else if (updated !== readme) {
    fs.writeFileSync(README, updated);
    console.log("written:", README);
} else {
    console.log("unchanged:", README);
}
