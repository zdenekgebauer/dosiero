import {defineConfig} from "vite";

/**
 * Themes ship as plain stylesheets, so they are built apart from the library bundle.
 *
 * One output per theme, each composed from the numbered partials by its own manifest in
 * src/styles/. `default` covers every operating system at once - the sets are selected at runtime
 * by data-os, so there is no longer one build per platform. Further themes that differ in layout
 * rather than palette are added here as further entries.
 */
export default defineConfig(({mode}) => {
    const minify = mode === "production";

    return {
        build: {
            cssTarget: ["firefox76", "safari13.1", "chrome83", "edge83"],
            cssMinify: minify,
            emptyOutDir: false,
            rollupOptions: {
                input: {
                    default: "src/styles/default.css",
                },
                output: {
                    assetFileNames: `themes/[name]${minify ? ".min" : ""}.css`,
                },
            },
        },
    };
});
