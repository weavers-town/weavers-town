# weavers-town

Astro website for [weavers.town](https://weavers.town): the Threads of Meaning book, published as a six-chapter web book, with its four-pillar model (Regularity, Stability, Interaction capacity, Feeding), a one-page model reference, About, and References. English only.

## Site map

| Path | Source |
|------|--------|
| `/` | `src/pages/index.astro` |
| `/book/`, `/book/<chapter>/` | `src/content/book/` (six chapters, `BookLayout`) |
| `/model/` | `src/content/model/canon.md` (one-page reference) |
| `/about/`, `/references/` | `src/content/pages/` |
| `/book/<old Edition 1 path>/`, `/archive/...`, `/explorations/...`, `/applications/...`, `/vi/...`, `/fa/...`, `/en/`, `/branding/` | Redirect stubs to `/book/` (`src/data/legacy-redirects.json`) |
| `/model/<pillar>/` | Redirect stubs to Chapter 2 sections |

Static files (`CNAME`, `images/tom-logo.png`, `llms.txt`, `robots.txt`) live in `public/`. Components: `src/components/` (Header, Footer, PillarCard, ChapterList).

## Commands

Requires Node 22.23.4 or newer.

```bash
npm install
npm run dev          # local dev server
npm run build        # static build to dist/
npm run check:site   # verify internal links, images, redirects in dist/
npm run check:prose  # banned-word check on new prose
npm test             # build + both checks
```

## Branches

| Branch | Role |
|--------|------|
| `edition-2` | Default branch and the live site. Pushes deploy to GitHub Pages at weavers.town. |
| `edition-1` | Archive of the Hugo site for Edition 1 (EN, VI, FA). Workflows removed, so it never deploys. |

## Deploy

GitHub Pages via Actions (`.github/workflows/deploy-pages.yml`): on push to `edition-2` or manual dispatch, run `npm ci && npm run build` and upload `dist/`. The custom domain comes from `public/CNAME` (`weavers.town`).

Guidance for AI agents and contributors lives in [AGENTS.md](AGENTS.md).
