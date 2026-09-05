import {expect, test, type Locator, type Page} from "@playwright/test";

/** Same order as demo/themes.html builds the cells in. */
const OPERATING_SYSTEMS = ["auto", "win", "mac", "linux"];
const COLOR_SCHEMES = ["auto", "light", "dark"];

const CELLS: {label: string; name: string}[] = [];
for (const os of OPERATING_SYSTEMS) {
    for (const colorScheme of COLOR_SCHEMES) {
        CELLS.push({label: `os: ${os} · colorScheme: ${colorScheme}`, name: `${os}-${colorScheme}`});
    }
}
CELLS.push({label: "styles override (os: auto · colorScheme: auto)", name: "styles-override"});

/**
 * Each cell is a Dosiero instance in its own iframe and loads its storages over XHR, so the
 * screenshot has to wait for the tree - otherwise the first run captures an empty manager and
 * that becomes the baseline.
 */
async function ready(page: Page): Promise<void> {
    await page.goto("/demo/themes.html");
    for (let i = 0; i < CELLS.length; i++) {
        const frame = page.locator("figure").nth(i).frameLocator("iframe");
        await expect(frame.locator(".dsr-folders li").first()).toBeVisible();
        await expect(frame.locator(".dsr-file").first()).toBeVisible();
    }
    /* the caption fonts settle a frame later than the iframes */
    await page.waitForTimeout(200);
}

/**
 * A tight budget on purpose. A ratio-based tolerance scales with the image, and at 0.002 of a
 * cell that is ~430 pixels - enough to hide a recoloured icon, which is exactly the kind of
 * regression these snapshots exist to catch. These run on one machine for now, so rendering is
 * deterministic and the allowance only has to cover antialiasing jitter.
 */
const shot = (target: Locator | Page, name: string) =>
    expect(target).toHaveScreenshot(name, {animations: "disabled", maxDiffPixels: 20});

test.describe("theme matrix", () => {
    test.beforeEach(async ({page}) => {
        await ready(page);
    });

    for (const [index, cell] of CELLS.entries()) {
        test(cell.label, async ({page}) => {
            await shot(page.locator("figure").nth(index), `${cell.name}.png`);
        });
    }

    /**
     * The matrix in one image. Its job is not the individual cells - those have their own
     * snapshots - but the evidence that thirteen instances in one document do not leak into each
     * other: any cell picking up a neighbour's tokens shows up here as a difference.
     */
    test("whole matrix, instances stay isolated", async ({page}) => {
        await shot(page, "matrix.png");
    });
});
