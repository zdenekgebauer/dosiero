/** @type {import('jest').Config} */
module.exports = {
    preset: "ts-jest",
    testEnvironment: "jsdom",
    /* src/moduleUrl.ts is ES module syntax (import.meta) and this run is CommonJS; the stub
       returns what the cjs and umd builds return there anyway */
    moduleNameMapper: {"^[.]/moduleUrl$": "<rootDir>/tests/stubs/moduleUrl.ts"},
    /* the visual suite is Playwright's, and it needs a browser jsdom cannot provide */
    testPathIgnorePatterns: ["/node_modules/", "/tests-visual/"],
    coverageDirectory: "coverage",
    coverageReporters: ["html"],
};
