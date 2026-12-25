import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["private/", "coverage/", "playwright-report/", "test-results/"] },
  js.configs.recommended,
  { rules: { eqeqeq: "error", "no-var": "error", "prefer-const": "error" } },
  {
    files: ["js/**", "version.js"],
    languageOptions: { sourceType: "script", globals: globals.browser },
  },
  { files: ["sw.js"], languageOptions: { sourceType: "script", globals: globals.serviceworker } },
  {
    files: ["cli.mjs", "*.config.js", "test/**", "e2e/**", "tools/**"],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
];
