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
            lib: {
                entry: "src/Dosiero.ts",
                name: "dosiero",
                formats: ["es", "cjs", "umd"],
                fileName: (format) => `dosiero.${format === "es" ? "esm" : format}${minify ? ".min" : ""}.js`,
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
