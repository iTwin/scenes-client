import { defineConfig } from "eslint/config";
import prettierConfig from "eslint-config-prettier";
import headerPlugin from "eslint-plugin-headers";
import importPlugin from "eslint-plugin-import-x";
import prettierPlugin from "eslint-plugin-prettier";
import tseslint from "typescript-eslint";

const copyrightHeader = [
  `---------------------------------------------------------------------------------------------`,
  ` * Copyright (c) Bentley Systems, Incorporated. All rights reserved.`,
  ` * See LICENSE.md in the project root for license terms and full copyright notice.`,
  ` *--------------------------------------------------------------------------------------------`,
].join("\n");

export default defineConfig(
  {
    files: ["src/**/*.ts", "tests/**/*.ts", "*.d.ts"],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        ecmaVersion: "latest",
        project: "tsconfig.eslint.json",
      },
    },
    settings: {
      "import/resolver": {
        typescript: {
          project: "tsconfig.eslint.json",
        },
      },
    },
    plugins: {
      prettier: prettierPlugin,
      header: headerPlugin,
    },
    extends: [
      tseslint.configs.recommended,
      importPlugin.flatConfigs.recommended,
      importPlugin.flatConfigs.typescript,
      prettierConfig,
    ],
    rules: {
      "prettier/prettier": "error",
      "consistent-return": "warn",
      curly: ["error", "all"],
      eqeqeq: "warn",
      "no-alert": "warn",
      "no-console": "warn",
      "no-empty": ["warn", { allowEmptyCatch: true }],
      "no-eval": "error",
      quotes: ["error", "double"],
      "import-x/order": ["error", { alphabetize: { order: "asc" } }],
      "header/header-format": [
        "error",
        {
          source: "string",
          style: "jsdoc",
          content: copyrightHeader,
          // copyrightHeader contains the full comment body, so disable jsdoc's default wrapping
          blockPrefix: "",
          linePrefix: "",
          blockSuffix: "",
        },
      ],
      "@typescript-eslint/no-non-null-assertion": "warn",
      "@typescript-eslint/return-await": "warn",
      "@typescript-eslint/switch-exhaustiveness-check": "warn",
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", caughtErrors: "none" },
      ],
    },
  },
  {
    ignores: ["lib/**/*"],
  },
);
