# astro-effect-ui-devtools

[Effect UI](https://github.com/Effect-TS/effect)'s devtools for [Astro](https://astro.build). While `astro dev` runs, you get:

- **An inspector on the page.** It lists every message, what it changed and what caused it, and can show the page as it was at any step.
- **An MCP server for agents**, with the same answers.
- **Edits that keep a component's state.**

A build gets nothing.

> Not on npm yet. Effect UI is still marked experimental, so an Effect update can break this package.

## Why it exists

Effect UI's Vite plugin adds itself to a page through `index.html`. Astro has no `index.html`, so the plugin starts its server and the page never hears about it. This package passes the plugin's tags on to Astro's pages.

## Install

You also need an adapter that renders Effect UI in Astro, such as [`@opsydyn/astro-effect-ui`](https://www.npmjs.com/package/@opsydyn/astro-effect-ui).

```sh
pnpm add -D astro-effect-ui-devtools @effect/ui-devtools @effect/platform-node
```

```ts
// astro.config.ts
import effectUi from "@opsydyn/astro-effect-ui";
import { defineConfig } from "astro/config";
import effectUiDevtools from "astro-effect-ui-devtools";

export default defineConfig({
  integrations: [effectUi(), effectUiDevtools()],
});
```

Start `astro dev`, open a page with an Effect UI component and click the button in the bottom right corner.

## Agents

Point the agent at `http://127.0.0.1:4774/mcp`. In Claude Code:

```sh
claude mcp add --transport http effect-ui http://127.0.0.1:4774/mcp
```

Every component on an Astro page is its own session. The tools use the newest one unless told otherwise, so start with `list_sessions` and pass `session` to the others.

## Options

They go straight to Effect UI's `DevToolsVite.plugin`, and [its README](https://github.com/Effect-TS/effect/tree/main/packages/ui/devtools) describes all of them. The ones you are most likely to need:

| Option     | Default | What it does                                                                                                                                   |
| ---------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `port`     | `4774`  | The server's port. Give every project its own.                                                                                                 |
| `dispatch` | `false` | Lets agents send messages to a component.                                                                                                      |
| `overlay`  | `true`  | The inspector. Pass `{ position: "TopLeft" }` to move it. With `false` agents see nothing either, unless your app provides `DevTools.layer()`. |
| `hot`      | `true`  | Keeps state while you edit.                                                                                                                    |

## Good to know

- **Port already taken?** The plugin prints a warning and the inspector still works, but agents can't connect. The page doesn't talk to whatever is using that port.
- **Edits apply without a reload if the file exports the component itself.** Wrap it for Astro in another file. With both in one file the page reloads, but the component still keeps its state.
- **Pages without a `client:*` component load none of this.**
- **Typed text is readable in the log.** Mark private fields with `Schema.Redacted`.

## Development

```sh
pnpm install
pnpm check
pnpm test
```

The tests build the package, run it in a small Astro site and open that in Google Chrome. Tested with Astro 7.5.3 and Effect 4.2.2.

## License

MIT
