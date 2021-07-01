import TranslationInterface from "./TranslationInterface";

export default interface ConfigInterface {
    mode: string;
    endpoint: string;
    iframe: HTMLIFrameElement | null;
    theme: string;
    windowWidth: number | null;
    windowHeight: number | null;
    translations?: TranslationInterface;
    filesAs?: string;
    onSelectFile: Function | null;
    onClose: Function | null;
}
