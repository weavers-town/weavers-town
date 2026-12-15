export type PillarSlug = "regularity" | "stability" | "interaction-capability" | "feeding";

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
      "When something shows up the same way more than once, we call it a regularity: a dynamic configuration of underlying regularities that keeps holding its shape.",
  },
  {
    slug: "stability",
    number: 2,
    title: "Stability",
    summary:
      "How a regularity responds when pushed: it pulls itself back to its routine, stays wherever it was nudged, or drifts further away.",
  },
  {
    slug: "interaction-capability",
    number: 3,
    title: "Interaction capability",
    summary:
      "The ways a regularity can affect or connect with other regularities, whether two-way or one-way. That capability is limited.",
  },
  {
    slug: "feeding",
    number: 4,
    title: "Feeding",
    summary:
      "What a regularity takes in from outside to compensate for instability and keep its routine going.",
  },
];

/** The four pillars are introduced in Chapter 2 of the book, section "The Four Pillars". */
export const pillarHref = (_slug: PillarSlug) => "/book/02-hierarchy-of-meaning/#the-four-pillars";

export const pillarTitle = (slug: PillarSlug) => pillars.find((p) => p.slug === slug)?.title ?? slug;
