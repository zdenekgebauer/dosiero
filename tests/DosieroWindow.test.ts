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

    it("closes the window after selecting files", () => {
        const popup = {document: document.implementation.createHTMLDocument(""), close: jest.fn()},
            mockSelectCallback = jest.fn(),
            mockCloseCallback = jest.fn();
        window.open = jest.fn().mockImplementation(() => popup);

        new Dosiero({
            mode: Dosiero.MODE_WINDOW,
            endpoint: "https://example.org",
            iframe: null,
            windowWidth: 400,
            windowHeight: 300,
            theme: "",
            onSelectFile: mockSelectCallback,
            onClose: mockCloseCallback,
        }).open();
        popup.document.querySelector('[data-action="select"]')!.dispatchEvent(new MouseEvent("click"));

        expect(mockSelectCallback).toHaveBeenCalledTimes(1);
        expect(popup.close).toHaveBeenCalledTimes(1);
        expect(mockCloseCallback).toHaveBeenCalledTimes(1);
    });
});
