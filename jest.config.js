/** @type {import('jest').Config} */
module.exports = {
    preset: "ts-jest",
    testEnvironment: "jsdom",
    coverageDirectory: "coverage",
    coverageReporters: ["html"],
};
