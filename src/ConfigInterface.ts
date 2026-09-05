import TranslationInterface from "./TranslationInterface";
import {FileData} from "./FileData";

export default interface ConfigInterface {
    mode: string;
    endpoint: string;
    iframe: HTMLIFrameElement | null;

    /**
     * Base the shipped theme is resolved against, e.g. `/vendor/dosiero/`. Defaults to empty,
     * which resolves it relative to the host page. Ignored when `theme` is set.
     */
    assetsUrl?: string;

    /**
     * Url of the stylesheet to use instead of the shipped `themes/default.min.css`. Themes differ
     * in layout as well as palette, so this replaces the whole thing; `styles` and `stylesheets`
     * still come after it and can adjust whichever one is in use.
     */
    theme: string;

    /**
     * Which token set to use. `auto` (the default) reads the host system and falls back to
     * `linux`, the neutral set, when it cannot tell.
     */
    os?: "auto" | "win" | "mac" | "linux";

    /**
     * Overrides the colour scheme of the user agent. Needed inside an iframe, where
     * `prefers-color-scheme` follows the operating system rather than the host page, so an
     * application with its own dark-mode switch would otherwise disagree with the manager.
     */
    colorScheme?: "auto" | "light" | "dark";

    /** CSS inserted after every supplied layer, so it wins without `!important`. */
    styles?: string | string[];

    /** Stylesheet urls inserted after every supplied layer, in the given order. */
    stylesheets?: string[];

    windowWidth: number | null;
    windowHeight: number | null;
    translations?: TranslationInterface;
    filesAs?: string;
    onSelectFile: ((files: Array<FileData>) => void) | null;
    onClose: (() => void) | null;
}
