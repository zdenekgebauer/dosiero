/* Uses every exported name, so a missing or wrong declaration fails `tsc --noEmit`. */
import {Dosiero, FileData} from "@zdenekgebauer/dosiero";
import type {ConfigInterface, TranslationInterface} from "@zdenekgebauer/dosiero";

const translations = {buttonClose: "Zavřít"} as TranslationInterface;

const options: ConfigInterface = {
    mode: Dosiero.MODE_IFRAME,
    endpoint: "https://example.org/dosiero/",
    iframe: document.createElement("iframe"),
    theme: "",
    windowWidth: null,
    windowHeight: null,
    os: "auto",
    colorScheme: "auto",
    assetsUrl: "/vendor/dosiero/",
    stylesheets: ["/css/mine.css"],
    styles: ":root{--dsr-icon-color:#0b5fff}",
    translations: translations,
    onSelectFile: (files: FileData[]): void => {
        files.forEach((file) => console.log(file.name, file.url));
    },
    onClose: null,
};

const manager = new Dosiero(options);
manager.open();
manager.destroy();
