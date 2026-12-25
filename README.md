# Vizier landing

The website at [www.vizier.rs](https://www.vizier.rs): landing page, blog and
documentation.

Built with [Astro](https://astro.build) and [Starlight](https://starlight.astro.build).
Every page uses the colour tokens and typefaces of the
[`design`](https://github.com/vizier-lab/vizier/tree/master/design) library (vizier's `design/`), in light and dark; the docs are the
contents of `vizier/docs/` rendered by Starlight.

The site is a submodule of [vizier](https://github.com/vizier-lab/vizier). It is
developed inside a vizier checkout because both the docs and the design system
come from there:

```text
vizier/
  design/            the design system
  docs/              documentation source
  landing/           this repository
```

## Local development

From a vizier checkout:

```sh
just install            # installs design, webui and landing dependencies
cd landing && npm run dev
```

Or manually:

```sh
git clone --recurse-submodules https://github.com/vizier-lab/vizier.git
cd vizier
(cd design && npm install)
cd landing
VIZIER_SOURCE=.. node scripts/link-design.mjs
VIZIER_SOURCE=.. npm install
VIZIER_SOURCE=.. npm run dev
```

`npm run dev` and `npm run build` sync `docs/src` from the vizier checkout
first. The generated docs collection (`src/content/docs/docs/`) and the
`design/` symlink are not committed.

If you have `landing` and `vizier` as sibling checkouts instead, point at the
source explicitly:

```sh
VIZIER_SOURCE=../vizier npm install
VIZIER_SOURCE=../vizier npm run dev
```

The scripts look for a vizier checkout in this order:

1. `$VIZIER_SOURCE`
2. the parent directory (when `landing/` is inside `vizier/`)
3. `../vizier`

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Sync docs, then start Astro on `localhost:4321` |
| `npm run build` | Sync docs, then build `dist/` |
| `npm run check` | `astro check` |
| `npm test` | Unit tests for the docs sync (node:test) |
| `npm run check-links` | Check internal links in `dist/` |
| `npm run sync` | Sync docs without starting the site |
| `npm run link` | Recreate the `design/` symlink |
| `npm run og` | Regenerate `public/og.png` (needs a Playwright browser) |

## Documentation

Docs are authored in `vizier/docs/src/`, not here. The sync script:

- copies every markdown page into the Starlight collection;
- adds the page title and an edit link to the vizier source;
- strips the source H1 (Starlight renders the page title itself);
- rewrites relative `.md` links to `/docs/.../` routes;
- builds the sidebar from `docs/src/SUMMARY.md`.

Links that point outside the docs tree (the memory format examples contain
illustrative links such as `gryffindor.md`) and links inside code fences are
left alone.

After changing docs in the vizier checkout, run `npm run sync` (or restart
`npm run dev`) to see them.

## Deployment

The landing repository owns the GitHub Pages site.

- Push to `master` → build and deploy.
- `repository_dispatch` of type `vizier-release` → build and deploy with the
  version and docs ref in the payload.
- `repository_dispatch` of type `design-updated` → kept for old senders; same
  as any other deploy.
- `workflow_dispatch` → manual deploy with optional `version` and `ref`.
- A push to `vizier` master that touches `docs/` or `design/` dispatches
  `vizier-release` with `ref: master`.

Every deploy also builds the design system's Storybook and publishes it at
`/design`. The catalogue source is vizier's `design/` at the same ref as the
docs (`design/` became a folder of vizier on 2026-11-25; an older ref still has
it as a submodule, which the workflow checks out). That build happens before the Pages artifact is uploaded, so a Storybook that fails
to build fails the deploy instead of shipping a broken catalogue.

`vizier` sends the dispatch from its release workflow. It needs a
`LANDING_DISPATCH_TOKEN` repository secret: a fine-grained PAT scoped to
`vizier-lab/landing` with **Contents: Read and write** (classic `repo` scope also
works).

The deploy workflow checks out vizier at `.vizier-source`, installs the design
dependencies, links them in, and builds with:

| Variable | Source | Purpose |
|---|---|---|
| `SITE_URL` | `configure-pages` output | Canonical URL and OG image origin |
| `BASE_PATH` | `configure-pages` output | `/` on the custom domain, `/landing` on a project Pages URL |
| `VIZIER_VERSION` | dispatch payload, manual input, or latest release | Not shown at present |
| `VIZIER_SOURCE` | workflow | Docs and design source |

The same build works at `https://vizier-lab.github.io/landing/` and at
`https://www.vizier.rs` because Astro's base path is taken from Pages.

### First-time Pages setup

1. Settings → Pages → Source: **GitHub Actions**.
2. Add the custom domain `www.vizier.rs` (and verify it if GitHub asks).
3. Remove the custom domain from the old `vizier-landing` repository, or GitHub
   will not let this repository claim it.

`book.vizier.rs` stays on the vizier repository and redirects to
`www.vizier.rs/docs/`.

## Content

- Blog posts: `src/content/blog/*.md`; frontmatter is validated in
  `src/content.config.ts`.
- Pages: `src/pages/`.
- Landing scenes: `src/scenes/`. `engine.js` projects and paints; `home.js`,
  `app.js` and `server.js` each hold a camera path and a `draw(T, I, now)`, where
  `T` is the section being read plus how far through it, `I` is seconds since the
  page opened, and `now` drives what is alive. Add `?at=2.5` to a page to hold the
  scene at one moment. With reduced motion a page shows one still per section (`hold`).
- Interface on the screens: `src/components/scene/`, real HTML. `data-at="1.2-1.9"`
  is on between those two moments. Update it when the WebUI changes its look.
- Design tokens: imported from `design/` as `@vizier/design/tokens.css`.
- Theme: `data-theme` on `<html>`, remembered under Starlight's own key so the docs
  and the site agree.
- `public/og.png` is generated from `scripts/make-og.mjs`.

The site has no analytics, comments, or runtime API calls. Everything is static.

## License

MIT. See [LICENSE](./LICENSE).
