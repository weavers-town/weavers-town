import type { APIRoute } from "astro";
import { getCollection } from "astro:content";

// Plain-Markdown full text of the book for AI tools.
export const GET: APIRoute = async () => {
  const chapters = (await getCollection("book")).sort((a, b) => a.data.chapter - b.data.chapter);
  const parts = [
    "# Threads of Meaning",
    "",
    "By Arman Fatahi · Weaver's Town · https://weavers.town/book/",
    "",
    "A four-part map of how things hold together, how they change, and why they fall apart.",
  ];
  for (const c of chapters) {
    const body = (c.body ?? "").trim().replace(/^(#{2,5}) /gm, "#$1 ");
    parts.push("", "## Chapter " + c.data.chapter + ": " + c.data.title, "", "*" + c.data.summary + "*", "", body);
  }
  return new Response(parts.join("\n") + "\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
