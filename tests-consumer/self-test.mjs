/**
 * Verifies the consumer suite itself: a suite that passes over a deliberately broken package would
 * be worse than none. Each sabotage removes one thing the package promises; the suite must fail.
 */
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";

const runner = fileURLToPath(new URL("run.mjs", import.meta.url)),
    sabotages = ["exports", "types", "theme"];

let failed = false;

for (const sabotage of sabotages) {
    const result = spawnSync(process.execPath, [runner, `--sabotage=${sabotage}`], {encoding: "utf8"}),
        noticed = result.status !== 0;

    failed ||= !noticed;
    console.log(`${noticed ? "  ok  " : " FAIL "} broken ${sabotage} is noticed`);
    if (!noticed) console.log(result.stdout);
}

process.exit(failed ? 1 : 0);
