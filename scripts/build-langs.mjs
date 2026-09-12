/**
 * Copies `src/langs/*.json` into `dist/langs/` and writes `en.json` from the built-in set, so the
 * shipped English can never disagree with the code. With `--check` nothing is written: it only
 * verifies that every language file covers exactly the keys that exist, which is what keeps a
 * translation from silently missing a label added later.
 */
import {mkdirSync, readFileSync, readdirSync, writeFileSync} from "node:fs";
import {basename, join} from "node:path";
import {fileURLToPath} from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url)),
    sourceDir = join(root, "src/langs"),
    targetDir = join(root, "dist/langs"),
    check = process.argv.includes("--check");

/* read from the source rather than importing it: this script also runs before a build exists */
const translationsSource = readFileSync(join(root, "src/Translations.ts"), "utf8"),
    block = translationsSource.slice(
        translationsSource.indexOf("export const EN = {"),
        translationsSource.indexOf("} as const;"),
    ),
    english = Object.fromEntries(
        [...block.matchAll(/^\s{4}(\w+): "((?:[^"\\]|\\.)*)",$/gm)].map((match) => [
            match[1],
            match[2].replace(/\\"/g, '"'),
        ]),
    ),
    expected = Object.keys(english);

if (expected.length === 0) {
    console.error("could not read the built-in set from src/Translations.ts");
    process.exit(1);
}

const problems = [];

for (const file of readdirSync(sourceDir).filter((name) => name.endsWith(".json"))) {
    const language = basename(file, ".json");
    if (language === "en") {
        problems.push("src/langs/en.json is generated from src/Translations.ts, remove it");
        continue;
    }

    const keys = Object.keys(JSON.parse(readFileSync(join(sourceDir, file), "utf8"))),
        missing = expected.filter((key) => !keys.includes(key)),
        unknown = keys.filter((key) => !expected.includes(key));

    if (missing.length) problems.push(`${file}: missing ${missing.join(", ")}`);
    if (unknown.length) problems.push(`${file}: unknown ${unknown.join(", ")}`);
}

if (problems.length) {
    console.error(problems.join("\n"));
    process.exit(1);
}

const languages = readdirSync(sourceDir).filter((name) => name.endsWith(".json"));

if (check) {
    console.log(`check: ${expected.length} keys, ${languages.length + 1} languages complete`);
    process.exit(0);
}

mkdirSync(targetDir, {recursive: true});
writeFileSync(join(targetDir, "en.json"), JSON.stringify(english, null, 4) + "\n");
for (const file of languages) {
    writeFileSync(join(targetDir, file), readFileSync(join(sourceDir, file)));
}

console.log(`written: dist/langs/ (${languages.length + 1} languages, ${expected.length} keys)`);
