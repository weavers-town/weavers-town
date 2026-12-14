// Sätteri hast plugin: adds the matching pillar icon to the four pillar headings
// in Chapter 2 (/book/02-the-four-pillars/) and on the one-page model (/model/).
// Icons are decorative (aria-hidden); the heading text is the label.
// Heading ids are assigned by a later plugin, so headings are matched by text.
import { pillarIconMarkup } from "./pillar-icons.ts";

const byText = {
  regularity: "regularity",
  stability: "stability",
  "interaction capacity": "interaction-capacity",
  feeding: "feeding",
  "1. regularity": "regularity",
  "2. stability": "stability",
  "3. interaction capacity": "interaction-capacity",
  "4. feeding": "feeding",
};

const targets = [/\/content\/book\/02-the-four-pillars\.mdx?$/, /\/content\/model\/canon\.mdx?$/];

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
      filter: ["h2"],
      visit(node, ctx) {
        const slug = byText[textOf(node).trim().toLowerCase()];
        if (!slug) return;
        const classes = node.properties?.className;
        const list = Array.isArray(classes) ? classes : classes ? [classes] : [];
        ctx.setProperty(node, "className", [...list, "pillar-heading"]);
        ctx.prependChild(node, {
          type: "element",
          tagName: "svg",
          properties: {
            className: ["pillar-icon", "pillar-icon--heading"],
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
