import {Dosiero} from "../src/Dosiero";
import ConfigInterface from "../src/ConfigInterface";
import {Events} from "../src/Events";
import {FileData} from "../src/FileData";

/**
 * B11: closing an iframe instance swaps the <html> element but not the Document, so listeners
 * registered by the constructor outlive it. The symptom is a second instance over the same iframe
 * handling every event twice - which is the normal case for TinyMCE's file_picker_callback.
 */
describe("DosieroDestroy", () => {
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

    const managerDocument = (): Document => iframe.contentDocument as Document;

    beforeEach(() => {
        document.body.innerHTML = "<iframe></iframe>";
        iframe = document.querySelector("iframe") as HTMLIFrameElement;

        const xhrMock: Partial<XMLHttpRequest> = {
            open: jest.fn(),
            send: jest.fn(),
            readyState: 4,
            status: 200,
            response: "{}",
        };
        jest.spyOn(window, "XMLHttpRequest").mockImplementation(() => xhrMock as XMLHttpRequest);
    });

    const loadFiles = (...names: string[]) =>
        managerDocument().dispatchEvent(
            new CustomEvent(Events.FILES_LOADED, {
                detail: names.map((name) => new FileData(name, "https://localhost/" + name, "file")),
            }),
        );

    const renderedFiles = (): number => managerDocument().querySelectorAll(".dsr-file").length;

    it("stops handling events after destroy", () => {
        const dosiero = new Dosiero(config()).open();
        /* the real loadFiles returns a promise and Dosiero chains onto it, so a fake that returns
           nothing throws inside the listener - the assertion would still hold, only the reason for
           it would be wrong */
        const spy = jest.fn(() => Promise.resolve());
        dosiero._setConnector({loadFiles: spy, abortAll: jest.fn()});

        managerDocument().dispatchEvent(new CustomEvent(Events.FOLDER_SELECT, {detail: {storage: "local", path: ""}}));
        expect(spy).toHaveBeenCalledTimes(1);

        dosiero.destroy();
        managerDocument().dispatchEvent(new CustomEvent(Events.FOLDER_SELECT, {detail: {storage: "local", path: ""}}));
        expect(spy).toHaveBeenCalledTimes(1);
    });

    it("does not leave the boxes listening either", () => {
        const dosiero = new Dosiero(config()).open();

        loadFiles("one.txt");
        expect(renderedFiles()).toBe(1);

        dosiero.destroy();
        loadFiles("one.txt", "two.txt", "three.txt");

        /* BoxFiles would have redrawn three rows if it were still listening */
        expect(renderedFiles()).toBe(1);
    });

    it("closing releases the listeners, so a second instance does not double up", () => {
        const first = new Dosiero(config()).open();
        const firstConnector = jest.fn(() => Promise.resolve());
        first._setConnector({loadFiles: firstConnector, abortAll: jest.fn()});

        /* in iframe mode there is no Close button, so the host page calls close() - that is the path
           TinyMCE takes when its file_picker_callback builds a manager on every click */
        first.close();

        const second = new Dosiero(config()).open();
        const secondConnector = jest.fn(() => Promise.resolve());
        second._setConnector({loadFiles: secondConnector, abortAll: jest.fn()});

        managerDocument().dispatchEvent(new CustomEvent(Events.FOLDER_SELECT, {detail: {storage: "local", path: ""}}));

        expect(secondConnector).toHaveBeenCalledTimes(1);
        expect(firstConnector).not.toHaveBeenCalled();
    });

    it("survives being called twice", () => {
        const dosiero = new Dosiero(config()).open();
        dosiero.destroy();
        expect(() => dosiero.destroy()).not.toThrow();
    });
});
