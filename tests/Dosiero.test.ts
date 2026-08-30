import {Dosiero} from "../src/Dosiero";
import ConfigInterface from "../src/ConfigInterface";

test("handle incorrect options", () => {
    const config: ConfigInterface = {
        mode: "invalid",
        endpoint: "invalid",
        iframe: null,
        windowWidth: null,
        windowHeight: null,
        theme: "",
        onSelectFile: null,
        onClose: null,
    };

    expect(() => {
        new Dosiero(config);
    }).toThrow(new Error('missing or invalid mode (expect "window" or "iframe")'));

    config.mode = Dosiero.MODE_IFRAME;

    expect(() => {
        new Dosiero(config);
    }).toThrow(new Error("missing or invalid iframe element"));

    config.iframe = document.createElement("iframe");
    expect(() => {
        new Dosiero(config);
    }).toThrow(new Error("missing or invalid endpoint"));
});
