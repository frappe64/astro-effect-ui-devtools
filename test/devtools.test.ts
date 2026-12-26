import { once } from "node:events";
import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Browser, chromium, type Page } from "playwright-core";
import { afterAll, beforeAll, expect, test } from "vitest";
import { connect } from "./agent.ts";
import { freePort, run, type Site, startSite } from "./site.ts";

let browser: Browser;
beforeAll(async () => {
  browser = await chromium.launch({ channel: "chrome" });
});
afterAll(() => browser.close());

const open = async ({ url }: Site): Promise<Page> => {
  const page = await browser.newPage();
  await page.goto(url);
  await page.waitForFunction(() => document.querySelector("astro-island[ssr]") === null);
  return page;
};
const inspector = (page: Page) => page.locator("iframe[title='Effect UI inspector']");

interface Session {
  readonly session: string;
  readonly app: string;
  readonly connected: boolean;
}
interface Entries {
  readonly rows: ReadonlyArray<{ readonly seq: number; readonly label: string }>;
}

test("an agent follows a component and shows the page at an earlier step", async () => {
  await using site = await startSite();
  const page = await open(site);
  await inspector(page).waitFor();
  // An earlier step is painted next to the live page, which is hidden meanwhile.
  const button = page.locator("button:visible");
  await button.click();
  await button.click();

  const agent = await connect(site.devtoolsPort);
  await expect
    .poll(() => agent.call<ReadonlyArray<Session>>("list_sessions"))
    .toEqual([expect.objectContaining({ app: "Counter", connected: true })]);
  const clicks = async () =>
    (await agent.call<Entries>("list_entries")).rows.filter(({ label }) => label === "Clicked");
  await expect.poll(async () => (await clicks()).length).toBe(2);

  const [first] = await clicks();
  await agent.call("show_entry", { seq: first?.seq });
  await expect.poll(() => button.allTextContents()).toEqual(["Clicked 1"]);
  await agent.call("resume");
  await expect.poll(() => button.allTextContents()).toEqual(["Clicked 2"]);
});

test("it works on a site under a base path", async () => {
  await using site = await startSite({ base: "/docs" });
  await inspector(await open(site)).waitFor();
  const agent = await connect(site.devtoolsPort);
  await expect
    .poll(() => agent.call<ReadonlyArray<Session>>("list_sessions"))
    .toEqual([expect.objectContaining({ app: "Counter", connected: true })]);
});

test("a port taken by another project is left alone", async () => {
  const calls: Array<string | undefined> = [];
  const other = createServer((request, response) => {
    calls.push(request.url);
    response.end();
  });
  other.on("upgrade", (request, socket) => {
    calls.push(request.url);
    socket.destroy();
  });
  other.listen(await freePort(), "127.0.0.1");
  await once(other, "listening");
  const address = other.address();
  const devtoolsPort = typeof address === "object" && address !== null ? address.port : 0;
  try {
    await using site = await startSite({ devtoolsPort });
    const page = await open(site);
    await inspector(page).waitFor();
    await page.waitForTimeout(500);
    expect(calls).toEqual([]);
  } finally {
    other.close();
  }
});

/** The files of a build. Their names hold a hash of what is in them. */
const build = async (env: Record<string, string>) => {
  const outDir = mkdtempSync(join(tmpdir(), "astro-effect-ui-devtools-"));
  const [code] = await once(run(["build"], { ...env, OUT_DIR: outDir }), "exit");
  expect(code).toBe(0);
  return {
    files: readdirSync(outDir, { recursive: true, encoding: "utf8" }).toSorted(),
    page: readFileSync(join(outDir, "index.html"), "utf8"),
  };
};

test("a build is the same with and without the package", async () => {
  const without = await build({});
  expect(without.files.some((file) => file.endsWith(".js"))).toBe(true);
  expect(await build({ DEVTOOLS_PORT: "4774" })).toEqual(without);
});
