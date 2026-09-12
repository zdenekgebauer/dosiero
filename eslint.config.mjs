import eslint from "@eslint/js";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";

export default tseslint.config(
    // the fixtures are a consumer's code, typechecked by the consumer's own tsconfig in the suite
    {ignores: ["dist/**", "coverage/**", "tests-consumer/fixtures/**"]},
    eslint.configs.recommended,
    tseslint.configs.recommended,
    prettier,
    {
        languageOptions: {
            parserOptions: {
                projectService: {
                    allowDefaultProject: [
                        "eslint.config.mjs",
                        "jest.config.js",
                        "postcss.config.js",
                        "scripts/*.mjs",
                        "tests-consumer/*.mjs",
                    ],
                },
                tsconfigRootDir: import.meta.dirname,
            },
        },
    },
    {
        rules: {
            "@typescript-eslint/no-unused-vars": [
                "error",
                {argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_"},
            ],
        },
    },
    {
        files: ["*.js"],
        languageOptions: {
            sourceType: "commonjs",
            globals: {module: "writable", require: "readonly", __dirname: "readonly"},
        },
        rules: {
            "@typescript-eslint/no-require-imports": "off",
        },
    },
    {
        files: ["scripts/**/*.mjs", "tests-consumer/*.mjs"],
        languageOptions: {
            // document: the callbacks handed to page.evaluate() run in the browser, not in Node
            globals: {console: "readonly", process: "readonly", document: "readonly"},
        },
    },
    {
        files: ["tests/**/*.ts"],
        rules: {
            "@typescript-eslint/no-explicit-any": "off",
        },
    },
);
