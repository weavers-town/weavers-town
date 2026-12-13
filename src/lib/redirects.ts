import legacy from "../data/legacy-redirects.json";

const table = legacy as Record<string, string>;

/**
 * Static paths for redirect stubs under one URL prefix (for example "/vi").
 * The prefix root (for example "/vi/") becomes `path: undefined` for [...path] routes.
 * Pass includeRoot: false where a real page owns the root (for example /book/).
 */
export function redirectPaths(prefix: string, { includeRoot = true } = {}) {
  return Object.entries(table)
    .filter(([from]) => from.startsWith(prefix + "/"))
    .map(([from, to]) => ({ rest: from.slice(prefix.length + 1).replace(/\/$/, ""), to }))
    .filter(({ rest }) => includeRoot || rest !== "")
    .map(({ rest, to }) => ({ params: { path: rest || undefined }, props: { to } }));
}

/** Single-segment version for [param] routes such as /model/[pillar]/. */
export function redirectSegments(prefix: string, param: string) {
  return redirectPaths(prefix, { includeRoot: false })
    .filter(({ params }) => params.path && !params.path.includes("/"))
    .map(({ params, props }) => ({ params: { [param]: params.path as string }, props }));
}

export const redirectSources = new Set(Object.keys(table));
