import Utils from "../src/Utils";

test.each([
    [null, ""],
    [0, "0 B"],
    [2050, "2.00 kB"],
    [999999999, "954 MB"],
])("Utils.formatSize(%i)", (size, expected) => {
    expect(Utils.formatSize(size)).toEqual(expected);
});

test.each([
    [null, ""],
    [new Date("2000-12-30T10:20:30"), "30. 12. 2000 10:20:30"],
])("Utils.formatDate(%s)", (date, expected) => {
    expect(Utils.formatDate(date)).toEqual(expected);
});
