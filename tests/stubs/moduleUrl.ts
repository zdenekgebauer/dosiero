/**
 * Stands in for src/moduleUrl.ts under jest, which runs as CommonJS and cannot parse
 * `import.meta`.
 *
 * The real module captures the url once at load time, so a test cannot influence it afterwards.
 * What the tests can and should check is what Dosiero does with the value - joining it, and
 * letting `assetsUrl` and `theme` win over it. Whether the capture itself works is a question
 * about the browser, answered in the browser: `demo/iframe-esm.html` for the module case and
 * `demo/iframe-umd.html` for the classic script.
 */
let url: string | undefined = undefined;

export const moduleUrl = (): string | undefined => url;

/** test-only */
export const setModuleUrl = (value: string | undefined) => {
    url = value;
};
