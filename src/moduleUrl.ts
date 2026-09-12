/* Where this module was loaded from, captured at load time rather than on demand:
   `document.currentScript` is only set while a classic script runs synchronously, so reading it
   lazily would work in ESM and silently fail in UMD. A file of its own because `import.meta` makes
   the whole module ESM for every tool that touches it, jest included, which stubs this one. */
const fromScript =
    typeof document === "undefined" || !(document.currentScript instanceof HTMLScriptElement)
        ? undefined
        : document.currentScript.src;

/* cjs and umd builds have `import.meta` replaced with `{}`, so this falls through to the script */
const fromModule = (import.meta as {url?: string} | undefined)?.url;

export const moduleUrl = (): string | undefined => fromModule || fromScript;
