import effectUi from "@opsydyn/astro-effect-ui";
import { defineConfig } from "astro/config";
// The built package, by its own name.
import effectUiDevtools from "astro-effect-ui-devtools";

// Set by the tests.
const { BASE = "/", DEVTOOLS_PORT, OUT_DIR = "./dist" } = process.env;

export default defineConfig({
  base: BASE,
  outDir: OUT_DIR,
  devToolbar: { enabled: false },
  integrations: [
    effectUi(),
    DEVTOOLS_PORT !== undefined && effectUiDevtools({ port: Number(DEVTOOLS_PORT) }),
  ],
});
