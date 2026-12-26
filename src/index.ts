import type { AstroIntegration } from "astro";
import { DevToolsVite } from "@effect/ui-devtools/node";
import { pageScript } from "./page-script.ts";

/** The options of Effect UI's own Vite plugin. */
export type Options = DevToolsVite.Options;

const moduleId = "virtual:astro-effect-ui-devtools";
const resolvedId = `\0${moduleId}`;

/**
 * Runs Effect UI's devtools during `astro dev`: the inspector on the page and the MCP
 * server for agents. A build gets nothing.
 */
export default function effectUiDevtools(options?: Options): AstroIntegration {
  return {
    name: "astro-effect-ui-devtools",
    hooks: {
      "astro:config:setup": ({ command, injectScript, updateConfig }) => {
        if (command !== "dev") return;
        const devtools = DevToolsVite.plugin(options);

        updateConfig({
          vite: {
            plugins: [
              devtools,
              {
                name: "astro-effect-ui-devtools",
                resolveId: (id) => (id === moduleId ? resolvedId : undefined),
                load: async (id) =>
                  id === resolvedId ? pageScript(await devtools.transformIndexHtml()) : undefined,
              },
            ],
            // Found only once a page is open, it would make Vite reload that page.
            optimizeDeps: { include: ["@effect/ui-devtools"] },
          },
        });

        // Ahead of every island, so the log starts with a component's first message.
        injectScript("before-hydration", `import "${moduleId}";`);
      },
    },
  };
}
