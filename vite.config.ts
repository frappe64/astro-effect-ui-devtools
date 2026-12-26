import { defineConfig, type ViteUserConfig } from "vite-plus";

const generated = ["dist/**", "**/.astro/**"];

const config: ViteUserConfig = defineConfig({
  pack: {
    entry: ["src/index.ts"],
    format: "esm",
    platform: "node",
    fixedExtension: false,
    dts: { generator: "oxc" },
    publint: true,
  },
  test: {
    include: ["test/**/*.test.ts"],
    // Every test starts a dev server and a browser.
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
  lint: {
    plugins: ["typescript", "unicorn", "import", "node", "vitest"],
    categories: { correctness: "error", suspicious: "error", perf: "warn" },
    ignorePatterns: generated,
    options: { typeAware: true, typeCheck: true },
  },
  fmt: { ignorePatterns: [...generated, "pnpm-lock.yaml"] },
});

export default config;
