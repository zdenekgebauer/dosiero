import {defineConfig} from "vite";
import {demoEndpoint} from "./demo/endpoint.mts";

/**
 * Two passes over the same entry, selected by `--mode`: `development` writes the
 * readable bundles, `production` the `.min.` ones. Neither clears dist/, so the
 * theme build (vite.config.themes.ts) can add to it.
 */
export default defineConfig(({mode}) => {
    const minify = mode === "production";

    return {
        plugins: [demoEndpoint()],
        build: {
            /* pinned on purpose - Vite's default moves with every major release */
            target: ["firefox76", "safari13.1", "chrome83", "edge83"],
            minify: minify ? "terser" : false,
            terserOptions: {format: {comments: false}},
            sourcemap: true,
            emptyOutDir: false,
            rollupOptions: {
                onwarn(warning, defaultHandler) {
                    /* Expected and handled: the cjs and umd outputs get `import.meta` replaced
                       with `{}`, so Dosiero.assetsBase() falls through to document.currentScript.
                       Silencing it keeps a real warning from being lost among four copies. */
                    if (warning.code === "EMPTY_IMPORT_META") {
                        return;
                    }
                    defaultHandler(warning);
                },
            },
            lib: {
                /* src/index.ts is the public surface; everything else in src/ is internal */
                entry: "src/index.ts",
                name: "dosiero",
                formats: ["es", "cjs", "umd"],
                /* explicit .mjs/.cjs rather than .js: without them Node decides the module kind
                   from package.json `type`, and this package cannot set it - jest.config.js and
                   postcss.config.js are CommonJS and `type: module` would break both */
                fileName: (format) => {
                    const suffix = minify ? ".min" : "";
                    if (format === "es") {
                        return `dosiero${suffix}.mjs`;
                    }
                    if (format === "cjs") {
                        return `dosiero${suffix}.cjs`;
                    }
                    return `dosiero.umd${suffix}.js`;
                },
            },
        },
        server: {
            host: "localhost",
            port: 10001,
            /* the visual tests start this server themselves and drive their own browser */
            open: process.env.DOSIERO_NO_OPEN ? false : "/demo/iframe-esm.html",
        },
    };
});
