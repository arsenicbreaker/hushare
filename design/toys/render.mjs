// Builds the scenes in a browser. node render.mjs [scene ...]  -> out/<scene>.glb and .json, then run gloss.py.
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("@playwright/test");
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await b.newPage(); p.on("console", (m) => m.type() === "error" && console.log(m.text().slice(0, 300))); p.on("pageerror", (e) => console.log(String(e)));
await p.route("http://r3.test/**", (r) => { const u = new URL(r.request().url()).pathname, f = u === "/" ? "index.html" : u.startsWith("/three/") ? "node_modules" + u : "." + u; fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith("html") ? "text/html" : "text/javascript" }) : r.fulfill({ status: 404 }); });
await p.goto("http://r3.test/"); await p.waitForFunction("window.ready", null, { timeout: 60000 }); fs.mkdirSync("out", { recursive: true });
for (const n of process.argv.slice(2).length ? process.argv.slice(2) : await p.evaluate("Object.keys(scenes)")) { const d = await p.evaluate((n) => scenes[n](), n); fs.writeFileSync(`out/${n}.glb`, Buffer.from(d.glb, "base64")); fs.writeFileSync(`out/${n}.json`, JSON.stringify(d.view)); console.log(n); }
await b.close();
