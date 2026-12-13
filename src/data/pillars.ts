export type PillarSlug = "regularity" | "stability" | "interaction-capacity" | "feeding";

export interface Pillar {
  slug: PillarSlug;
  number: number;
  title: string;
  summary: string;
}

export const pillars: Pillar[] = [
  {
    slug: "regularity",
    number: 1,
    title: "Regularity",
    summary:
      "Something that shows up the same way more than once: a dynamic configuration of smaller regularities that keeps its shape and can join larger ones.",
  },
  {
    slug: "stability",
    number: 2,
    title: "Stability",
    summary:
      "How a regularity responds when its environment pushes it: it returns to its routine, stays where it was pushed, or drifts away.",
  },
  {
    slug: "interaction-capacity",
    number: 3,
    title: "Interaction capacity",
    summary:
      "The ways a regularity can affect and connect with others, building larger regularities, nudging them, or breaking them apart.",
  },
  {
    slug: "feeding",
    number: 4,
    title: "Feeding",
    summary:
      "What a regularity takes in from outside to compensate for instability and keep its routine going.",
  },
];

/** Full treatment of each pillar lives in Chapter 2 of the book. */
export const pillarHref = (slug: PillarSlug) => `/book/02-the-four-pillars/#${slug}`;

export const pillarTitle = (slug: PillarSlug) => pillars.find((p) => p.slug === slug)?.title ?? slug;
