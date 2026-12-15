// Before-and-after writing check for new four-pillar prose on the Threads of Meaning site.
// Flags (1) words banned by the prose rules and (2) assumptive phrasing that presupposes
// a reader question, objection, or reaction (for example "already" in "already brings in time").
// Everything front-of-house is checked.
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

const fullText = [
  "src/content/model",
  "src/content/book",
  "src/content/pages",
  "src/pages",
  "src/components",
  "src/layouts",
  "src/data/pillars.ts",
  // Canon and outline sources outside the repo, when present, so they stay in sync with the site.
  "/workspace/canon-model.md",
  "/workspace/booklet-outline.md",
];

const banned = [
  ["banned word", /\bhonest(y|ly)?\b/i],
  ["banned word", /\bgaps?\b(?!-)/i],
  ["banned phrase", /reality is made of/i],
  ["banned word (use interaction capability)", /\bcommunication\b/i],
  ["banned word (use output)", /\bbyproducts?\b/i],
  ["banned metaphor (the thread is a vertical chain of regularities)", /\b(cloth|clothing|fabric|loom|garment|textile)s?\b/i],
];
const assumptive = [
  /\balready\b/i,
  /\bof course\b/i,
  /\bobviously\b/i,
  /\bnaturally\b/i,
  /\bclearly\b/i,
  /\bactually\b/i,
  /\bin fact\b/i,
  /\bafter all\b/i,
  /\bneedless to say\b/i,
  /\bas you can see\b/i,
  /\bit turns out\b/i,
  /\byou might (wonder|think|ask|be wondering)\b/i,
  /\b(you may|some might|some may) (wonder|think|ask)\b/i,
];
// Words to judge by hand: each one is rewritten or removed, so a review note also fails the check.
const review = [/\bsimply\b/i, /\bmerely\b/i, /\bjust\b/i, /\beven\b/i, /\brather than\b/i, /\bnot\b[^.]*\bbut\b/i];

const files = [];
const walk = (p) => {
  if (!existsSync(p)) return;
  if (statSync(p).isDirectory()) readdirSync(p).forEach((n) => walk(join(p, n)));
  else files.push(p);
};
fullText.forEach(walk);

let hits = 0;
let notes = 0;
const scan = (f, lines, offset = 0) => {
  lines.forEach((line, i) => {
    const at = `${f}:${i + 1 + offset}`;
    for (const [label, re] of banned) if (re.test(line)) { hits++; console.error(`${at}: ${label} ${re} -> ${line.trim().slice(0, 140)}`); }
    for (const re of assumptive) if (re.test(line)) { hits++; console.error(`${at}: assumptive ${re} -> ${line.trim().slice(0, 140)}`); }
    for (const re of review) if (re.test(line)) { notes++; console.warn(`${at}: review ${re} -> ${line.trim().slice(0, 140)}`); }
  });
};

// Book entries and the reference list are imported from the manuscript (scripts/import-manuscript.py).
// The author keeps his own style there, so only the hard rules apply: banned words, the pillar term,
// and cloth or weave imagery ("Weaver" names and the subtitle "How Are They Woven?" are names).
const imported = (f) => f.startsWith("src/content/book/") || f === "src/content/pages/references.md";
const manuscriptRules = [
  ["banned word", /\bhonest(y|ly)?\b/i],
  ["banned word", /\bgaps?\b(?!-)/i],
  ["banned phrase", /reality is made of/i],
  ["banned word (use output)", /\bbyproducts?\b/i],
  ["pillar term is interaction capability", /\binteraction capacit(y|ies)\b/i],
  ["banned metaphor", /\b(cloth|clothing|fabric|loom|garment|textile)s?\b/i],
  ["weave imagery", /\b(weave|weaves|weaving|wove|woven|reweaving)\b(?! \?)/i],
];
const scanManuscript = (f, lines) => {
  lines.forEach((line, i) => {
    if (f === "src/content/pages/references.md") return; // bibliography titles are quoted works
    const text = line.replace(/How Are They Woven\?/g, "");
    for (const [label, re] of manuscriptRules) if (re.test(text)) { hits++; console.error(f + ":" + (i + 1) + ": " + label + " " + re + " -> " + line.trim().slice(0, 140)); }
  });
};
for (const f of files) {
  const lines = readFileSync(f, "utf8").split("\n");
  if (imported(f)) scanManuscript(f, lines);
  else scan(f, lines);
}
const total = files.length;
console.log(`${total} files checked, ${hits} hits, ${notes} review notes`);
process.exit(hits || notes ? 1 : 0);
