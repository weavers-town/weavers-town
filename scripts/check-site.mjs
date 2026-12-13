// Verifies every internal link, image, audio source, and redirect target in dist/ resolves to a built file.
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = "dist";
const files = [];
const walk = (d) => readdirSync(d).forEach((n) => { const p = join(d, n); statSync(p).isDirectory() ? walk(p) : files.push(p); });
walk(root);
const html = files.filter((f) => f.endsWith(".html"));

const resolve = (url) => {
  const clean = decodeURIComponent(url.split("#")[0].split("?")[0]);
  if (!clean) return true;
  const p = join(root, clean);
  if (clean.endsWith("/")) return existsSync(join(p, "index.html"));
  return existsSync(p) && statSync(p).isFile() || existsSync(join(p, "index.html"));
};

const ids = new Map();
const idsFor = (page) => {
  if (!ids.has(page)) {
    const s = existsSync(page) ? readFileSync(page, "utf8") : "";
    ids.set(page, new Set([...s.matchAll(/\sid=["']([^"']+)["']/g)].map((m) => m[1])));
  }
  return ids.get(page);
};
const pageFile = (url) => {
  const clean = decodeURIComponent(url.split("#")[0].split("?")[0]);
  return clean.endsWith("/") ? join(root, clean, "index.html") : join(root, clean);
};

const broken = [];
let anchors = 0;
let checked = 0;
const attr = /(?:href|src)=["'](\/[^"']*)["']|url=(\/[^"';]+)/g;
for (const f of html) {
  const s = readFileSync(f, "utf8");
  for (const m of s.matchAll(attr)) {
    const url = m[1] ?? m[2];
    if (url.startsWith("//")) continue;
    checked++;
    if (!resolve(url)) { broken.push(`${f} -> ${url}`); continue; }
    const hash = url.split("#")[1];
    if (hash) {
      anchors++;
      const target = url.startsWith("#") ? f : pageFile(url);
      if (!idsFor(target).has(decodeURIComponent(hash))) broken.push(`${f} -> ${url} (missing anchor)`);
    }
  }
}
// Every legacy URL must have a built redirect stub.
const legacy = JSON.parse(readFileSync("src/data/legacy-redirects.json", "utf8"));
let stubs = 0;
for (const [from, to] of Object.entries(legacy)) {
  const page = join(root, from, "index.html");
  if (!existsSync(page)) { broken.push(`missing redirect stub ${from}`); continue; }
  if (!readFileSync(page, "utf8").includes(`url=${to}`)) broken.push(`redirect ${from} does not point to ${to}`);
  stubs++;
}
console.log(`${html.length} HTML pages, ${checked} internal references checked (${anchors} with anchors), ${stubs} redirect stubs verified`);
if (broken.length) {
  console.error(`${broken.length} broken:\n` + broken.join("\n"));
  process.exit(1);
}
console.log("All internal links, images, audio files, and redirects resolve.");
