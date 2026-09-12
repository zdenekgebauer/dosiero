import {CssSelectors} from "../src/CssSelectors";
import {Dosiero} from "../src/Dosiero";
import ConfigInterface from "../src/ConfigInterface";

/** Everything the appearance options do to the manager's own document. */
describe("DosieroAppearance", () => {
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

    const setPlatform = (value: string) => {
        Object.defineProperty(window.navigator, "platform", {value: value, configurable: true});
    };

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

    describe("operating system", () => {
        it.each([
            ["Win32", "win"],
            ["MacIntel", "mac"],
            ["iPhone", "mac"],
            ["Linux x86_64", "linux"],
            ["Nintendo Wii", "linux"],
            ["", "linux"],
        ])("detects %s as %s", (platform, expected) => {
            setPlatform(platform);
            new Dosiero(config()).open();
            expect(managerDocument().documentElement.getAttribute("data-os")).toBe(expected);
        });

        it("prefers userAgentData over the deprecated platform", () => {
            setPlatform("MacIntel");
            Object.defineProperty(window.navigator, "userAgentData", {
                value: {platform: "Windows"},
                configurable: true,
            });

            new Dosiero(config()).open();

            expect(managerDocument().documentElement.getAttribute("data-os")).toBe("win");
            Object.defineProperty(window.navigator, "userAgentData", {value: undefined, configurable: true});
        });

        it("lets the option override detection", () => {
            setPlatform("MacIntel");
            new Dosiero(config({os: "win"})).open();
            expect(managerDocument().documentElement.getAttribute("data-os")).toBe("win");
        });

        it("rejects an unknown value", () => {
            expect(() => new Dosiero(config({os: "android" as ConfigInterface["os"]})).open()).toThrow(
                new Error('invalid os (expect "auto", "win", "mac" or "linux")'),
            );
        });
    });

    describe("colour scheme", () => {
        it.each([["light"], ["dark"]])("writes data-color-scheme for %s", (scheme) => {
            new Dosiero(config({colorScheme: scheme as "light" | "dark"})).open();
            expect(managerDocument().documentElement.getAttribute("data-color-scheme")).toBe(scheme);
        });

        it("writes nothing for auto, so the user agent decides", () => {
            new Dosiero(config({colorScheme: "auto"})).open();
            expect(managerDocument().documentElement.hasAttribute("data-color-scheme")).toBe(false);
        });

        it("writes nothing when the option is absent", () => {
            new Dosiero(config()).open();
            expect(managerDocument().documentElement.hasAttribute("data-color-scheme")).toBe(false);
        });

        it("rejects an unknown value", () => {
            expect(() => new Dosiero(config({colorScheme: "sepia" as ConfigInterface["colorScheme"]})).open()).toThrow(
                new Error('invalid colorScheme (expect "auto", "light" or "dark")'),
            );
        });
    });

    describe("cascade layers", () => {
        const hrefs = (): string[] =>
            Array.from(managerDocument().querySelectorAll("link")).map((link) => link.getAttribute("href") as string);

        it("inserts the shipped theme", () => {
            new Dosiero(config()).open();
            expect(hrefs()).toEqual(["themes/default.min.css"]);
        });

        it("resolves the shipped theme against assetsUrl", () => {
            new Dosiero(config({assetsUrl: "/vendor/dosiero/"})).open();
            expect(hrefs()).toEqual(["/vendor/dosiero/themes/default.min.css"]);
        });

        it("replaces the shipped theme with theme", () => {
            new Dosiero(config({theme: "/my-theme.css"})).open();
            expect(hrefs()).toEqual(["/my-theme.css"]);
        });

        /** Only the nodes that carry CSS, in document order - the head also holds a <title>. */
        const layers = (): string[] =>
            Array.from(managerDocument().querySelectorAll("head link, head style")).map((node) =>
                node.nodeName === "LINK" ? (node.getAttribute("href") as string) : "STYLE",
            );

        it("keeps styles last even with theme, so it still wins", () => {
            new Dosiero(config({theme: "/my-theme.css", styles: ":root{--background:red}"})).open();
            expect(layers()).toEqual(["/my-theme.css", "STYLE"]);
        });

        it("appends styles given as a string", () => {
            new Dosiero(config({styles: ":root{--background:red}"})).open();

            const styles = managerDocument().querySelectorAll("style");
            expect(styles).toHaveLength(1);
            expect(styles[0].textContent).toBe(":root{--background:red}");
        });

        it("appends an array of styles in order", () => {
            new Dosiero(config({styles: ["/* first */", "/* second */"]})).open();

            const styles = managerDocument().querySelectorAll("style");
            expect(Array.from(styles).map((style) => style.textContent)).toEqual(["/* first */", "/* second */"]);
        });

        it("puts stylesheets after the theme and styles after them", () => {
            new Dosiero(config({stylesheets: ["/a.css", "/b.css"], styles: "/* last */"})).open();
            expect(layers()).toEqual(["themes/default.min.css", "/a.css", "/b.css", "STYLE"]);
        });
    });

    /**
     * The README teaches these exact options and names, so a rename that forgets the docs should
     * fail here rather than in someone's integration.
     */
    describe("the README example", () => {
        it("is accepted and lands in the manager's document", () => {
            new Dosiero(
                config({
                    os: "auto",
                    colorScheme: "auto",
                    assetsUrl: "/vendor/dosiero/",
                    stylesheets: ["/css/dosiero-corporate.css"],
                    styles: `
                        :root {
                            --dsr-files-background-selected: #0b5fff;
                            --dsr-icon-color: #0b5fff;
                        }
                        .dsr-file-modified { display: none; }
                    `,
                }),
            ).open();

            const head = managerDocument().querySelector("head") as HTMLHeadElement,
                hrefs = Array.from(head.querySelectorAll("link")).map((link) => link.getAttribute("href"));

            expect(hrefs).toEqual(["/vendor/dosiero/themes/default.min.css", "/css/dosiero-corporate.css"]);
            expect(head.querySelector("style")?.textContent).toContain("--dsr-icon-color");
            expect(managerDocument().documentElement.getAttribute("data-os")).toBeTruthy();
        });

        it("names classes and tokens that the manager really assigns", () => {
            new Dosiero(config()).open();

            /* the two names the example targets - CssSelectors is the source the docs are
               generated from, so this catches a rename that only touched the components */
            expect(CssSelectors.FILE_MODIFIED).toBe("dsr-file-modified");
            expect(managerDocument().querySelector("." + CssSelectors.HEADER)).toBeTruthy();
        });
    });

    describe("per-instance isolation", () => {
        it("does not share the defaults object between instances", () => {
            document.body.innerHTML = "<iframe id='a'></iframe><iframe id='b'></iframe>";
            const first = document.querySelector("#a") as HTMLIFrameElement,
                second = document.querySelector("#b") as HTMLIFrameElement;

            iframe = first;
            new Dosiero(config({os: "mac", colorScheme: "dark"})).open();
            iframe = second;
            new Dosiero(config({os: "win"})).open();

            expect((first.contentDocument as Document).documentElement.getAttribute("data-os")).toBe("mac");
            expect((first.contentDocument as Document).documentElement.getAttribute("data-color-scheme")).toBe("dark");
            expect((second.contentDocument as Document).documentElement.getAttribute("data-os")).toBe("win");
            expect((second.contentDocument as Document).documentElement.hasAttribute("data-color-scheme")).toBe(false);
        });

        it("gives each instance its own styles array", () => {
            document.body.innerHTML = "<iframe id='a'></iframe><iframe id='b'></iframe>";
            iframe = document.querySelector("#a") as HTMLIFrameElement;
            new Dosiero(config({styles: ["/* only mine */"]})).open();
            iframe = document.querySelector("#b") as HTMLIFrameElement;
            new Dosiero(config()).open();

            expect(
                (document.querySelector("#b") as HTMLIFrameElement).contentDocument!.querySelectorAll("style"),
            ).toHaveLength(0);
        });
    });
});
