import {defineConfig, devices} from "@playwright/test";

/**
 * Visual regression over the theme matrix. Separate runner from jest on purpose: jsdom does not
 * lay anything out, so it cannot say anything about appearance.
 *
 * The server is started here, which is only possible because the dev endpoint is a Vite plugin -
 * one command, one runtime, no PHP. `dist/` has to be current, so `npm run test:visual` builds
 * first; running `playwright test` directly will happily compare against a stale bundle.
 *
 * Not wired into CI yet. Font antialiasing differs enough between Windows and an Ubuntu runner to
 * fail every snapshot, and fixing that means generating the baselines inside the
 * mcr.microsoft.com/playwright image. Until then these run on one machine - see
 * openspec/changes/add-theming-api/design.md.
 */
export default defineConfig({
    testDir: "tests-visual",
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    reporter: process.env.CI ? "list" : [["html", {open: "never"}]],
    snapshotPathTemplate: "{testDir}/__screenshots__/{projectName}/{arg}{ext}",

    use: {
        baseURL: "http://localhost:10002",
        /* one physical pixel per CSS pixel, whatever the monitor scaling happens to be */
        deviceScaleFactor: 1,
        viewport: {width: 1000, height: 900},
    },

    /* `os: auto` and `colorScheme: auto` follow the user agent, so pinning the scheme per project
       is what makes those cells reproducible - and covers both directions at the same time. */
    projects: [
        {name: "light", use: {...devices["Desktop Chrome"], colorScheme: "light"}},
        {name: "dark", use: {...devices["Desktop Chrome"], colorScheme: "dark"}},
    ],

    /**
     * Its own port and never a shared server. A dev server left running from `npm start` keeps
     * serving the `dist/` it saw at startup - Vite does not watch the build output - so reusing
     * one silently compares the screenshots against a stale bundle and everything passes.
     */
    webServer: {
        command: "npm start -- --port 10002 --strictPort",
        url: "http://localhost:10002/demo/themes.html",
        reuseExistingServer: false,
        env: {DOSIERO_NO_OPEN: "1"},
        timeout: 60_000,
    },
});
