import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // This application does not enable React Compiler. Its newer compiler
    // diagnostics flag existing editor initialization and memoization patterns.
    rules: {
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/preserve-manual-memoization": "off",
    },
  },
  {
    files: ["src/components/coming-soon/coming-soon-page.tsx"],
    rules: { "@next/next/no-img-element": "off" },
  },
  globalIgnores([".next/**", "out/**", "build/**", "cpanel-deploy/**", "output/**", "tmp/**", "src/generated/**", "next-env.d.ts"]),
]);
