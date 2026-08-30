import Connector from "../src/Connector";
import {Events} from "../src/Events";
import {Dosiero} from "../src/Dosiero";

describe("Connector", () => {
    const oldXMLHttpRequest = window.XMLHttpRequest;

    afterEach(() => {
        window.XMLHttpRequest = oldXMLHttpRequest;
    });

    const createXHRMock = (response: string, status: number = 200) => {
        const xhrMock: Partial<XMLHttpRequest> = {
            open: jest.fn(),
            send: jest.fn(),
            onreadystatechange: jest.fn(),
            setRequestHeader: jest.fn(),
            readyState: 4,
            status: status,
            response: response,
        };
        jest.spyOn(window, "XMLHttpRequest").mockImplementation(() => xhrMock as XMLHttpRequest);
        return xhrMock;
    };

    const createDosieroMock = () => {
        const dosieroMock: Dosiero = <Dosiero>{
            document: document,
        };
        return dosieroMock;
    };

    it("should trigger event about server error", () => {
        const xhrMock = createXHRMock("Internal Server Error", 500),
            dosieroMock = createDosieroMock(),
            spyError = jest.fn();

        dosieroMock.document.addEventListener(Events.SERVER_ERROR, spyError);

        const connector = new Connector(dosieroMock, "https://localhost/");
        connector.loadStorages().catch(() => {});
        (xhrMock.onreadystatechange as EventListener)(new Event(""));
        expect(spyError).toHaveBeenCalled();
    });

    it("should trigger event about connection timeout", () => {
        const xhrMock = createXHRMock(""),
            dosieroMock = createDosieroMock(),
            spyError = jest.fn();

        dosieroMock.document.addEventListener(Events.CONNECTION_ERROR, spyError);

        const connector = new Connector(dosieroMock, "https://localhost/");
        connector.loadStorages().catch(() => {});
        (xhrMock.ontimeout as EventListener)(new Event(""));

        expect.assertions(1);
        expect(spyError).toHaveBeenCalled();
    });

    it("should trigger event invalid request", () => {
        const xhrMock = createXHRMock(JSON.stringify({msg: "invalid request"}), 400),
            dosieroMock = createDosieroMock(),
            spyError = jest.fn();

        dosieroMock.document.addEventListener(Events.CONNECTION_ERROR, spyError);

        const connector = new Connector(dosieroMock, "https://localhost/");
        connector.loadStorages().catch(() => {});
        (xhrMock.onreadystatechange as EventListener)(new Event(""));

        expect.assertions(2);
        expect(spyError).toHaveBeenCalled();
        expect(spyError.mock.calls[0][0].detail).toEqual("invalid request");
    });

    it("should trigger event about invalid json", () => {
        const xhrMock = createXHRMock("invalid json}", 200),
            dosieroMock = createDosieroMock(),
            spyError = jest.fn();

        dosieroMock.document.addEventListener(Events.SERVER_ERROR, spyError);

        const connector = new Connector(dosieroMock, "https://localhost/");
        connector.loadStorages().catch(() => {});
        (xhrMock.onreadystatechange as EventListener)(new Event(""));

        expect(spyError).toHaveBeenCalled();
        expect(spyError.mock.calls[0][0].detail).toEqual("invalid response from server");
    });

    it("should trigger event after load storages", () => {
        const expectStorages = [
            {
                name: "Local",
                read_only: false,
                folders: [
                    {
                        name: "a",
                        path: "a",
                        folders: [
                            {
                                name: "aa",
                                path: "a/aa",
                                folders: [],
                            },
                        ],
                    },
                ],
            },
            {
                name: "Other",
                read_only: true,
                folders: [],
            },
        ];
        const xhrMock = createXHRMock(JSON.stringify({storages: expectStorages})),
            dosieroMock = createDosieroMock(),
            spyLoad = jest.fn();

        dosieroMock.document.addEventListener(Events.STORAGES_ALL_LOADED, spyLoad);

        const connector = new Connector(dosieroMock, "https://localhost/");
        connector.loadStorages();
        (xhrMock.onreadystatechange as EventListener)(new Event(""));

        expect(xhrMock.open).toHaveBeenCalledWith("GET", "https://localhost/?action=storages", true);
        expect(spyLoad).toHaveBeenCalled();
        expect(spyLoad.mock.calls[0][0].detail).toEqual(expectStorages);
    });
});
