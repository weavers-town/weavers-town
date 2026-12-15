// Sätteri hast plugin: adds the matching pillar icon to the four pillar headings
// on the one-page model (/model/), and to the four bold pillar labels that open the
// paragraphs of "The Four Pillars" in Chapter 2 (/book/02-hierarchy-of-meaning/).
// Icons are decorative (aria-hidden); the heading text is the label.
// Heading ids are assigned by a later plugin, so headings are matched by text.
import { pillarIconMarkup } from "./pillar-icons.ts";

const byText = {
  regularity: "regularity",
  stability: "stability",
  "interaction capability": "interaction-capability",
  feeding: "feeding",
  "1. regularity": "regularity",
  "2. stability": "stability",
  "3. interaction capability": "interaction-capability",
  "4. feeding": "feeding",
};

const targets = [/\/content\/book\/02-hierarchy-of-meaning\.mdx?$/, /\/content\/model\/canon\.mdx?$/];

// Turn the icon's <path> markup into hast element nodes.
const pathsOf = (slug) =>
  [...pillarIconMarkup[slug].matchAll(/<path ([^>]*)\/>/g)].map((m) => {
    const properties = {};
    for (const a of m[1].matchAll(/([\w-]+)="([^"]*)"/g)) {
      const key = a[1].replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      properties[key] = a[2];
    }
    return { type: "element", tagName: "path", properties, children: [] };
  });

const textOf = (node) =>
  (node.children ?? [])
    .map((c) => (c.type === "text" ? c.value : c.children ? textOf(c) : ""))
    .join("");

export default function pillarIconsPlugin(factoryCtx) {
  const path = factoryCtx?.fileURL ? decodeURIComponent(factoryCtx.fileURL.pathname) : "";
  if (!targets.some((re) => re.test(path))) return null;
  return {
    name: "pillar-icons",
    element: {
      filter: ["h2", "strong"],
      visit(node, ctx) {
        // Bold run-in labels such as "Regularity." in Chapter 2 count only when they are
        // the paragraph's first child (the plugin cannot see parents, so it checks the label text).
        const raw = textOf(node).trim().toLowerCase();
        const key = node.tagName === "strong" ? (raw.endsWith(".") ? raw.slice(0, -1) : null) : raw;
        const slug = key ? byText[key] : undefined;
        if (!slug) return;
        const classes = node.properties?.className;
        const list = Array.isArray(classes) ? classes : classes ? [classes] : [];
        ctx.setProperty(node, "className", [...list, node.tagName === "strong" ? "pillar-label" : "pillar-heading"]);
        ctx.prependChild(node, {
          type: "element",
          tagName: "svg",
          properties: {
            className: ["pillar-icon", node.tagName === "strong" ? "pillar-icon--inline" : "pillar-icon--heading"],
            viewBox: "0 0 48 48",
            fill: "none",
            ariaHidden: "true",
            focusable: "false",
          },
          children: pathsOf(slug),
        });
      },
    },
  };
}
