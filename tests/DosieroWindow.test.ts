import {Dosiero} from "../src/Dosiero";
import ConfigInterface from "../src/ConfigInterface";

describe("DosieroWindow", () => {
    it("should create instance in new window", () => {
        window.open = jest
            .fn()
            .mockImplementation((_url?: string, _target?: string, _features?: string, _replace?: boolean) => {
                return {document: document.implementation.createHTMLDocument("")};
            });

        const configDosiero: ConfigInterface = {
            mode: Dosiero.MODE_WINDOW,
            endpoint: "https://example.org",
            iframe: null,
            windowWidth: 400,
            windowHeight: 300,
            theme: "",
            onSelectFile: null,
            onClose: null,
        };

        new Dosiero(configDosiero);
        expect(window.open).toHaveBeenCalledWith("", expect.anything(), expect.anything());
    });
});
