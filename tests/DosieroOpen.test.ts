import {Dosiero} from "../src/Dosiero";
import ConfigInterface from "../src/ConfigInterface";

/**
 * Construction and opening are separate so that opening can happen inside a user gesture - a
 * window opened after `await import(...)` would be blocked. The tests below pin the consequences:
 * construction does nothing visible, and opening is safe to repeat.
 */
describe("DosieroOpen", () => {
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

    let requests: number;

    beforeEach(() => {
        document.body.innerHTML = "<iframe></iframe>";
        iframe = document.querySelector("iframe") as HTMLIFrameElement;
        requests = 0;

        jest.spyOn(window, "XMLHttpRequest").mockImplementation(
            () =>
                ({
                    open: () => requests++,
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

    it("builds nothing and asks the server for nothing until opened", () => {
        new Dosiero(config());

        expect(managerDocument().querySelector("header")).toBeFalsy();
        expect(requests).toBe(0);
    });

    it("builds the manager and loads the storages on open", () => {
        new Dosiero(config()).open();

        expect(managerDocument().querySelector("header")).toBeTruthy();
        expect(requests).toBe(1);
    });

    it("still rejects a bad configuration at construction, before anything opens", () => {
        expect(() => new Dosiero(config({os: "android" as ConfigInterface["os"]}))).toThrow();
        expect(managerDocument().querySelector("header")).toBeFalsy();
    });

    it("opening twice does not build a second manager", () => {
        const dosiero = new Dosiero(config());
        dosiero.open();
        dosiero.open();

        expect(managerDocument().querySelectorAll("header")).toHaveLength(1);
        expect(requests).toBe(1);
    });

    it("returns itself, so construction and opening chain", () => {
        const dosiero = new Dosiero(config());
        expect(dosiero.open()).toBe(dosiero);
    });

    it("can be opened again after destroy", () => {
        const dosiero = new Dosiero(config());
        dosiero.open();
        dosiero.destroy();
        dosiero.open();

        expect(managerDocument().querySelector("header")).toBeTruthy();
        expect(requests).toBe(2);
    });

    describe("window mode", () => {
        /** A popup stand-in whose document is a real one, so the manager can be built into it. */
        const popup = (closed: boolean) => ({
            document: document.implementation.createHTMLDocument(""),
            closed: closed,
            focus: jest.fn(),
            close: jest.fn(),
        });

        const windowConfig = (): ConfigInterface =>
            config({mode: Dosiero.MODE_WINDOW, windowWidth: 640, windowHeight: 480});

        it("brings an open window forward instead of opening a second one", () => {
            const opened = popup(false);
            jest.spyOn(window, "open").mockReturnValue(opened as unknown as Window);

            const dosiero = new Dosiero(windowConfig());
            dosiero.open();
            dosiero.open();

            expect(window.open).toHaveBeenCalledTimes(1);
            expect(opened.focus).toHaveBeenCalledTimes(1);
        });

        /* closing the popup with the window controls runs none of our code, so onClose never
           fires - without noticing it, the manager would stay unreachable for good */
        it("opens again when the user closed the window with the window controls", () => {
            const first = popup(false),
                second = popup(false);
            jest.spyOn(window, "open")
                .mockReturnValueOnce(first as unknown as Window)
                .mockReturnValueOnce(second as unknown as Window);

            const dosiero = new Dosiero(windowConfig());
            dosiero.open();
            first.closed = true;
            dosiero.open();

            expect(window.open).toHaveBeenCalledTimes(2);
            expect(second.document.querySelector("header")).toBeTruthy();
        });
    });
});
