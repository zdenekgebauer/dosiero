import eslint from "@eslint/js";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";

export default tseslint.config(
    {ignores: ["dist/**", "coverage/**"]},
    eslint.configs.recommended,
    tseslint.configs.recommended,
    prettier,
    {
        languageOptions: {
            parserOptions: {
                projectService: {
                    allowDefaultProject: ["eslint.config.mjs", "jest.config.js", "postcss.config.js", "scripts/*.mjs"],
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
        files: ["scripts/**/*.mjs"],
        languageOptions: {
            globals: {console: "readonly", process: "readonly"},
        },
    },
    {
        files: ["tests/**/*.ts"],
        rules: {
            "@typescript-eslint/no-explicit-any": "off",
        },
    },
);
