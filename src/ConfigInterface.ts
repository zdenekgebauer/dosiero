import TranslationInterface from "./TranslationInterface";
import {FileData} from "./FileData";

export default interface ConfigInterface {
    mode: string;
    endpoint: string;
    iframe: HTMLIFrameElement | null;

    /** Base the shipped theme is resolved against, e.g. `/vendor/dosiero/`. Ignored when `theme` is set. */
    assetsUrl?: string;

    /** Replaces the shipped `themes/default.min.css` outright; `stylesheets` and `styles` still follow it. */
    theme: string;

    /** Token set to use; `auto` reads the host system and falls back to the neutral `linux` set. */
    os?: "auto" | "win" | "mac" | "linux";

    /** Needed inside an iframe: `prefers-color-scheme` there follows the system, not the host page. */
    colorScheme?: "auto" | "light" | "dark";

    /** CSS inserted after every supplied layer, so it wins without `!important`. */
    styles?: string | string[];

    /** Stylesheet urls inserted after every supplied layer, in the given order. */
    stylesheets?: string[];

    /**
     * Sends cookies and basic auth to an endpoint on another origin. Off by default, because a
     * browser attaches neither to a cross-origin request without it - and the endpoint has to name
     * that origin in return, a wildcard is refused for credentialed requests.
     */
    withCredentials?: boolean;

    windowWidth: number | null;
    windowHeight: number | null;
    translations?: TranslationInterface;
    filesAs?: string;
    onSelectFile: ((files: Array<FileData>) => void) | null;
    onClose: (() => void) | null;
}
