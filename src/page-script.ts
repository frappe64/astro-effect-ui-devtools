import type { DevToolsVite } from "@effect/ui-devtools/node";

type Tag = DevToolsVite.HtmlTag;

const addElement = ({ tag, attrs }: Tag) => `{
  const element = document.createElement(${JSON.stringify(tag)});
  for (const [name, value] of Object.entries(${JSON.stringify(attrs)})) element.setAttribute(name, value);
  document.head.append(element);
}`;
const runScript = ({ attrs }: Tag) => `await import(${JSON.stringify(attrs["src"])});`;

/**
 * Effect UI's plugin adds itself to a page through tags in `index.html`, which Astro
 * doesn't have. This script does what those tags would. Scripts come last, because they
 * read the server's address from a `<meta>` tag.
 */
export const pageScript = (tags: ReadonlyArray<Tag>): string =>
  [
    ...tags.filter(({ tag }) => tag !== "script").map(addElement),
    ...tags.filter(({ tag }) => tag === "script").map(runScript),
  ].join("\n");
