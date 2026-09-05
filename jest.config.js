/** @type {import('jest').Config} */
module.exports = {
    preset: "ts-jest",
    testEnvironment: "jsdom",
    /* the visual suite is Playwright's, and it needs a browser jsdom cannot provide */
    testPathIgnorePatterns: ["/node_modules/", "/tests-visual/"],
    coverageDirectory: "coverage",
    coverageReporters: ["html"],
};
