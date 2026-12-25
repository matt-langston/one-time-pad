/* A small web server for the browser tests. Each test gets its own, so one can be stopped, or given a new
   version of the app, without disturbing the others. */
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = new URL("../../", import.meta.url);
const TYPES = {
  ".css": "text/css",
  ".html": "text/html",
  ".js": "text/javascript",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json",
};
export const FOLDER = "/one-time-pad/"; // the app is not at the top of its site on GitHub either

export async function startServer() {
  const replaced = new Map();
  const requests = []; // everything this server was ever told

  async function contentOf(name) {
    return replaced.get(name) ?? readFile(fileURLToPath(new URL(name, ROOT)));
  }
  const server = createServer(async (request, response) => {
    let body = "";
    for await (const part of request) body += part;
    requests.push({ method: request.method, url: request.url, headers: request.headers, body });
    const { pathname } = new URL(request.url, "http://localhost");
    const name = pathname.slice(FOLDER.length) || "index.html";
    try {
      const content = await contentOf(name);
      // GitHub Pages lets browsers keep a file for ten minutes, so an update has to work in spite of that.
      response.writeHead(200, { "content-type": TYPES[extname(name)], "cache-control": "max-age=600" });
      response.end(content);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

  return {
    url: `http://localhost:${server.address().port}${FOLDER}`,
    requests,
    read: async (name) => String(await contentOf(name)),
    replace: (name, content) => replaced.set(name, content),
    stop: () =>
      new Promise((resolve) => {
        server.close(resolve);
        server.closeAllConnections();
      }),
  };
}
