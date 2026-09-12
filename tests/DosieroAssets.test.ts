import {Dosiero} from "../src/Dosiero";
import ConfigInterface from "../src/ConfigInterface";
import {setModuleUrl} from "./stubs/moduleUrl";

/**
 * Where the shipped stylesheet is looked for. The derivation itself - reading import.meta.url or
 * document.currentScript - is a browser question and is checked in demo/iframe-esm.html and
 * demo/iframe-umd.html; here the module url is fed in, and what Dosiero does with it is asserted.
 */
describe("DosieroAssets", () => {
    let iframe: HTMLIFrameElement;

    const config = (overrides: Partial<ConfigInterface> = {}): ConfigInterface =>
        ({
            mode: Dosiero.MODE_IFRAME,
            endpoint: "https://localhost/",
            iframe: iframe,
            windowWidth: null,
            windowHeight: null,
            theme: "",
            onSelectFile: null,
            onClose: null,
            ...overrides,
        }) as ConfigInterface;

    const themeHref = (): string =>
        (iframe.contentDocument as Document).querySelector("link")!.getAttribute("href") as string;

    beforeEach(() => {
        document.body.innerHTML = "<iframe></iframe>";
        iframe = document.querySelector("iframe") as HTMLIFrameElement;
        setModuleUrl(undefined);

        const xhrMock: Partial<XMLHttpRequest> = {
            open: jest.fn(),
            send: jest.fn(),
            readyState: 4,
            status: 200,
            response: "{}",
        };
        jest.spyOn(window, "XMLHttpRequest").mockImplementation(() => xhrMock as XMLHttpRequest);
    });

    it("puts the theme next to the file the library was loaded from", () => {
        setModuleUrl("https://cdn.example.org/dosiero/1.0.0/dosiero.min.mjs");
        new Dosiero(config()).open();
        expect(themeHref()).toBe("https://cdn.example.org/dosiero/1.0.0/themes/default.min.css");
    });

    it("falls back to a relative path when the location cannot be derived", () => {
        new Dosiero(config()).open();
        expect(themeHref()).toBe("themes/default.min.css");
    });

    it("does not throw when the derived location is not a usable url", () => {
        setModuleUrl("not a url");
        expect(() => new Dosiero(config()).open()).not.toThrow();
        expect(themeHref()).toBe("themes/default.min.css");
    });

    it("lets assetsUrl override the derivation", () => {
        setModuleUrl("https://cdn.example.org/dosiero/dosiero.min.mjs");
        new Dosiero(config({assetsUrl: "/vendor/dosiero/"})).open();
        expect(themeHref()).toBe("/vendor/dosiero/themes/default.min.css");
    });

    it("lets theme override everything", () => {
        setModuleUrl("https://cdn.example.org/dosiero/dosiero.min.mjs");
        new Dosiero(config({assetsUrl: "/vendor/dosiero/", theme: "/css/mine.css"})).open();
        expect(themeHref()).toBe("/css/mine.css");
    });
});
