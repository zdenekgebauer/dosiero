import {Dosiero} from "../src/Dosiero";
import ConfigInterface from "../src/ConfigInterface";
import TranslationInterface from "../src/TranslationInterface";
import {EN} from "../src/Translations";
import {setModuleUrl} from "./stubs/moduleUrl";

/**
 * Loading a language is deliberately a step of its own, taken before the instance exists: the
 * configuration is read at construction and `open()` has to stay synchronous, so a fetch cannot sit
 * anywhere in that path.
 */
describe("DosieroLanguage", () => {
    let iframe: HTMLIFrameElement;
    let fetchMock: jest.Mock;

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

    const respondWith = (body: unknown, ok: boolean = true, status: number = 200) => {
        fetchMock.mockResolvedValue({
            ok: ok,
            status: status,
            json: () => Promise.resolve(body),
        });
    };

    beforeEach(() => {
        document.body.innerHTML = "<iframe></iframe>";
        iframe = document.querySelector("iframe") as HTMLIFrameElement;
        setModuleUrl(undefined);

        fetchMock = jest.fn();
        global.fetch = fetchMock as unknown as typeof fetch;
        /* the cache is static, so a url used by one test would otherwise answer the next one */
        (Dosiero as unknown as {languages: Map<string, unknown>}).languages.clear();

        jest.spyOn(window, "XMLHttpRequest").mockImplementation(
            () =>
                ({
                    open: jest.fn(),
                    send: jest.fn(),
                    readyState: 4,
                    status: 200,
                    response: "{}",
                }) as unknown as XMLHttpRequest,
        );
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it("resolves a language name next to the file the library was loaded from", async () => {
        setModuleUrl("https://cdn.example.org/dosiero/1.0.0/dosiero.min.mjs");
        respondWith({labelName: "Název:"});

        await Dosiero.loadLanguage("cs");

        expect(fetchMock).toHaveBeenCalledWith("https://cdn.example.org/dosiero/1.0.0/langs/cs.json");
    });

    it("takes a url of your own as it is", async () => {
        respondWith({labelName: "Název:"});

        await Dosiero.loadLanguage("/i18n/dosiero-corporate.json");

        expect(fetchMock).toHaveBeenCalledWith("/i18n/dosiero-corporate.json");
    });

    it("fetches each language once, however many instances ask", async () => {
        respondWith({labelName: "Název:"});

        await Promise.all([Dosiero.loadLanguage("cs"), Dosiero.loadLanguage("cs")]);
        await Dosiero.loadLanguage("cs");

        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    /* a temporary outage must not be remembered as the answer for the rest of the page's life */
    it("does not cache a failure", async () => {
        respondWith({}, false, 404);
        await expect(Dosiero.loadLanguage("cs")).rejects.toThrow("404");

        respondWith({labelName: "Název:"});
        await expect(Dosiero.loadLanguage("cs")).resolves.toEqual({labelName: "Název:"});
    });

    it("applies a loaded language and keeps English for what it leaves out", async () => {
        respondWith({labelName: "Název:"});

        const translations = await Dosiero.loadLanguage("cs"),
            dosiero = new Dosiero(config({translations: translations})).open();

        expect(dosiero.translate("labelName")).toBe("Název:");
        expect(dosiero.translate("buttonClose")).toBe(EN.buttonClose);
    });

    it("lets an inline override win over the loaded language", async () => {
        respondWith({buttonUpload: "Nahrát"});

        const cs = await Dosiero.loadLanguage("cs"),
            dosiero = new Dosiero(
                config({translations: {...cs, buttonUpload: "Nahrát soubory"} as TranslationInterface}),
            ).open();

        expect(dosiero.translate("buttonUpload")).toBe("Nahrát soubory");
    });

    it("ignores a value that is not a string, whatever the json held", async () => {
        respondWith({labelName: 42, buttonClose: "Zavřít"});

        const translations = await Dosiero.loadLanguage("cs"),
            dosiero = new Dosiero(config({translations: translations})).open();

        expect(dosiero.translate("labelName")).toBe(EN.labelName);
        expect(dosiero.translate("buttonClose")).toBe("Zavřít");
    });
});
