import {Dosiero} from "../src/Dosiero";
import ConfigInterface from "../src/ConfigInterface";

describe("DosieroWindow", () => {
    /* open() asks the server for the storages, and an unmocked jsdom XMLHttpRequest really does
       connect to the endpoint - the request then outlives the test environment and keeps the jest
       worker from exiting */
    beforeEach(() => {
        const xhrMock: Partial<XMLHttpRequest> = {
            open: jest.fn(),
            send: jest.fn(),
            readyState: 4,
            status: 200,
            response: "{}",
        };
        jest.spyOn(window, "XMLHttpRequest").mockImplementation(() => xhrMock as XMLHttpRequest);
    });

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

        new Dosiero(configDosiero).open();
        expect(window.open).toHaveBeenCalledWith("", expect.anything(), expect.anything());
    });
});
