import {defineConfig} from "vite";

/** Themes ship as plain stylesheets, so they are built apart from the library bundle. */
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
                    macos: "src/styles/macos.css",
                },
                output: {
                    assetFileNames: `themes/[name]${minify ? ".min" : ""}.css`,
                },
            },
        },
    };
});
