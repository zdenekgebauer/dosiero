import Utils from "../src/Utils";

test.each([
    [null, ""],
    [0, "0 B"],
    [2050, "2.00 kB"],
    [999999999, "954 MB"],
])("Utils.formatSize(%i)", (size, expected) => {
    expect(Utils.formatSize(size)).toEqual(expected);
});

describe("Utils.formatDate", () => {
    const date = new Date("2000-12-30T10:20:30");

    it("renders nothing for a missing date", () => {
        expect(Utils.formatDate(null)).toEqual("");
    });

    /*
     * The exact string is deliberately not asserted: formatDate passes `undefined` as the locale,
     * so the output follows whatever the runtime is set to - "30. 12. 2000 10:20:30" on a cs-CZ
     * machine, "12/30/2000 10:20:30 AM" on an en-US one. Pinning one of them made the suite pass
     * only on the developer's laptop and fail on the CI runner.
     *
     * What is formatDate's own doing, and therefore worth asserting, is the composition: the date,
     * one space, the time - in that order, both halves present.
     */
    it("puts the runtime's date and time together, in that order", () => {
        expect(Utils.formatDate(date)).toEqual(date.toLocaleDateString() + " " + date.toLocaleTimeString());
    });

    it("carries both halves, whatever the locale", () => {
        const formatted = Utils.formatDate(date);

        expect(formatted).toContain("2000");
        expect(formatted).toContain("20:30");
        expect(formatted.indexOf(date.toLocaleDateString())).toBe(0);
        expect(formatted.endsWith(date.toLocaleTimeString())).toBe(true);
    });
});
