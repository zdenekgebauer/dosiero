import TranslationInterface from "./TranslationInterface";
import {FileData} from "./FileData";

export default interface ConfigInterface {
    mode: string;
    endpoint: string;
    iframe: HTMLIFrameElement | null;
    theme: string;
    windowWidth: number | null;
    windowHeight: number | null;
    translations?: TranslationInterface;
    filesAs?: string;
    onSelectFile: ((files: Array<FileData>) => void) | null;
    onClose: (() => void) | null;
}
