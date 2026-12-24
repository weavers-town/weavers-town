import type { APIRoute } from "astro";
import { getCollection } from "astro:content";

// Plain-Markdown full text of the book for AI tools.
export const GET: APIRoute = async () => {
  const chapters = (await getCollection("book")).sort((a, b) => a.data.chapter - b.data.chapter);
  const parts = [
    "# Threads of Meaning",
    "",
    "By Arman Fatahi · Weavers' Town · https://weavers.town/book/",
    "",
    "A practical framework for understanding how meaning emerges from repeated patterns and stable structures.",
  ];
  for (const c of chapters) {
    const body = (c.body ?? "").replace(/<!--[\s\S]*?-->/g, "").trim().replace(/^(#{2,5}) /gm, "#$1 ");
    parts.push("", "## " + c.data.label + ": " + c.data.title, "", "*" + c.data.summary + "*", "", body);
  }
  return new Response(parts.join("\n") + "\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
