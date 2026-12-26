import { type ChildProcess, spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";

const astro = fileURLToPath(new URL("../node_modules/astro/bin/astro.mjs", import.meta.url));
const fixture = fileURLToPath(new URL("fixture", import.meta.url));

/** Runs an Astro command on the fixture. */
export const run = (args: ReadonlyArray<string>, env: Record<string, string>): ChildProcess => {
  // Effect UI's plugin switches itself off when it sees this variable.
  const { VITEST: _, ...inherited } = process.env;
  return spawn(process.execPath, [astro, ...args, "--root", fixture], {
    env: { ...inherited, ...env },
    stdio: "ignore",
  });
};

export const freePort = async (): Promise<number> => {
  const server = createServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  server.close();
  await once(server, "close");
  if (address === null || typeof address === "string") throw new Error("No port to listen on.");
  return address.port;
};

export interface Site extends AsyncDisposable {
  readonly url: string;
  readonly devtoolsPort: number;
}

/** `astro dev` on the fixture, stopped when it goes out of scope. */
export const startSite = async ({
  base = "/",
  devtoolsPort,
}: { readonly base?: string; readonly devtoolsPort?: number } = {}): Promise<Site> => {
  const port = await freePort();
  const devtools = devtoolsPort ?? (await freePort());
  const server = run(["dev", "--port", `${port}`], { BASE: base, DEVTOOLS_PORT: `${devtools}` });
  const url = `http://localhost:${port}${base}`;
  const isUp = () =>
    fetch(url).then(
      ({ ok }) => ok,
      () => false,
    );
  // oxlint-disable-next-line no-await-in-loop -- Waits for the server, one try after another.
  while (!(await isUp())) {
    if (server.exitCode !== null) throw new Error("Astro stopped before the site was up.");
    // oxlint-disable-next-line no-await-in-loop -- As above.
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return {
    url,
    devtoolsPort: devtools,
    [Symbol.asyncDispose]: async () => {
      server.kill();
      if (server.exitCode === null && server.signalCode === null) await once(server, "exit");
    },
  };
};
