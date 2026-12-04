/* Syntax-check before pushing: a broken edit takes the whole app down.
   Compiles the <script> in index.html (without running it) and imports the proxy. */
import { readFile } from "node:fs/promises";
import { Script } from "node:vm";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const m = html.match(/<script>([\s\S]*)<\/script>/);
if (!m) { console.error("index.html: no <script> block found"); process.exit(1); }
try { new Script(m[1], { filename: "index.html <script>" }); }
catch (e) { console.error(e.stack.split("\n").slice(0, 5).join("\n")); process.exit(1); }

const build = (html.match(/const BUILD = "([^"]+)"/) || [])[1];
const api = await import("../api/steam.js");
if (typeof api.default !== "function") { console.error("api/steam.js: no default export handler"); process.exit(1); }
console.log(`ok · index.html compiles · api/steam.js loads · build ${build || "(no BUILD stamp)"}`);
