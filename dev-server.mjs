/* Local stand-in for Vercel: serves the static files and routes /api/steam to the same
   handler Vercel runs. No dependencies. `node dev-server.mjs`, then open http://127.0.0.1:8888/ */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import handler from "./api/steam.js";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const PORT = +process.env.PORT || 8888;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json", ".md": "text/plain; charset=utf-8" };

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  if (path === "/api/steam") return handler(req, res);
  const file = normalize(join(ROOT, path === "/" ? "index.html" : path));
  if (!file.startsWith(ROOT) || /[\\/](\.git|api|docs)([\\/]|$)/.test(file.slice(ROOT.length - 1))) { res.statusCode = 404; return res.end("Not found"); }
  try {
    const body = await readFile(file);
    res.setHeader("Content-Type", TYPES[extname(file)] || "application/octet-stream");
    res.end(body);
  } catch { res.statusCode = 404; res.end("Not found"); }
}).listen(PORT, "127.0.0.1", () => console.log(`Tier2 Steam → http://127.0.0.1:${PORT}/`));
