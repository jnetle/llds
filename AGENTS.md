# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

## Commands

```bash
npm run dev          # Start dev server (Turbopack by default)
npm run build        # Production build (Turbopack by default)
npm start            # Start production server
npm run lint         # ESLint (--max-warnings=0) + scripts/check-css.mjs
npm run check:css    # CSS guard alone (forbidden patterns in app/globals.css)
npm run typecheck    # tsc --noEmit (no script runs this implicitly — CI does, but run it before opening a PR)
npm test             # Vitest unit tests (lib/__tests__/)
npm run smoke        # Smoke-test a running production server: `npm run build && npm start`, then this in another shell
npm run format       # Format the repo with Prettier
npm run format:check # Verify formatting without writing
```

## CI and Dependabot

`.github/workflows/ci.yml` runs on every PR and push to `main`. Its single job, `verify`, runs lint, format check,
typecheck, `npm test`, `next build`, and then `scripts/smoke.mjs` against `next start`. The smoke test fetches
every page in `/sitemap.xml` (expects 200 and an `<h1>`), every `og:image` those pages declare (expects a PNG), and
a missing route (expects 404). The sitemap is the route list, so publishing a project adds it to the smoke test with
no extra work. Branch protection on `main` requires `verify` and requires PR branches to be up to date. If you
rename the job, update the protection rule too, or the branch silently loses its gate.

`lib/__tests__/inquiry.test.ts` acts mostly as a dependency tripwire. The inquiry pipeline is the only code that runs
zod and `@react-pdf/renderer` at request time, and a bump that breaks either would otherwise first show up on a real
lead's submission.

**Dependabot PRs merge themselves when they are low risk.** `dependabot-auto-merge.yml` classifies each PR and enables
squash auto-merge for patch bumps, minor bumps of dev dependencies and Actions, and minor bumps of runtime
dependencies other than `next`/`react`/`@react-pdf/renderer`. Majors, 0.x minors, and framework minors get a
`needs-review` label instead. Dependabot rebases only conflicting PRs, not ones that are merely behind, so
`dependabot-update-branches.yml` runs every 20 minutes and updates one behind PR at a time. It also dispatches CI
itself, because a push made with `GITHUB_TOKEN` does not trigger `pull_request` workflows. The same run deletes the
head branches of merged Dependabot PRs. The repo's auto-delete setting never fires for them, because
`github-actions[bot]` performs the merge, and Dependabot's own cleanup is best-effort and leaves a stray branch every
week or two. For an on-demand run, or
a report on what was skipped, ask Claude Code to use the `dependabot-merger` agent (`.claude/agents/`). It applies
the same risk rules, which are written in both places, so change both together.

## Pre-commit hook

Husky + lint-staged is wired up. On every `git commit`, `.husky/pre-commit` runs `npx lint-staged`, which on staged files only:

1. `eslint --fix --max-warnings=0` on `*.{ts,tsx,js,mjs}` — auto-strips unused imports, fails commit on any remaining warning
2. `prettier --write` on the same files plus `*.{json,md,css}`

Fixed files are re-staged automatically. Husky installs via the `prepare` script on `npm install` — no manual setup for new contributors.

**Bypassing**: `git commit --no-verify` skips the hook. Reserve for true WIP; the assumption is shared code passes lint.

**Don't run full-repo lint in the hook.** Lint-staged is scoped on purpose — keep it fast so people don't reach for `--no-verify`. CI (`.github/workflows/ci.yml`) is the right place for full-repo `lint` / `format:check` / `typecheck`.

## Linting

ESLint flat config in `eslint.config.mjs` extends `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript`, plus `eslint-plugin-unused-imports`:

- `unused-imports/no-unused-imports`: **error** (auto-fixable). The Next.js preset's `@typescript-eslint/no-unused-vars` is disabled in favor of this — it catches the same things but separates imports from locals so imports can be auto-stripped.
- `unused-imports/no-unused-vars`: **warning**. Prefix unused names with `_` to silence (e.g. `_unusedArg`).
- `npm run lint` uses `--max-warnings=0`, so any warning fails CI/lint. Don't commit code with lingering warnings — fix or `_`-prefix.

## Formatting

Prettier is the source of truth for formatting. Config lives in `.prettierrc.json`; ignore list in `.prettierignore`. The pre-commit hook runs Prettier on staged files automatically; use `npm run format` for ad-hoc full-repo runs and `npm run format:check` in CI. Active rules:

- `semi: true` — terminate statements with semicolons
- `tabWidth: 2`
- `singleQuote: true` — single quotes in JS/TS (JSX attrs still use double per Prettier defaults)
- `printWidth: 140`
- `trailingComma: "none"`
- `arrowParens: "avoid"` — `x => x` instead of `(x) => x` for single-arg arrows
- `bracketSameLine: true` — keep `>` of multi-line JSX tags on the last prop line
- `bracketSpacing: true` — `{ foo }` not `{foo}`

## Deployment

This project deploys to Vercel. Prefer Vercel-compatible patterns: avoid long-running Node processes, use edge-safe APIs where possible, and keep environment variables in Vercel project settings (not committed `.env` files).

## Images

Raster photos are stored in **Cloudflare R2**, separate from the Git repository. The main
reason is asset management, not delivery speed or egress savings: photographs are large
binary files that Git cannot diff efficiently, so every replacement committed to `public/`
would remain in repository history. R2 lets photography be replaced without permanently
growing every future clone of the codebase. Visitors still receive optimized images through
`next/image` on Vercel; R2 is the source-image store. This is a pragmatic choice rather than
a hard architectural requirement—keeping the compressed images in `public/` would also be
reasonable at the site's current size if simpler deployment were valued over separating
content from code.

Today the **About** page loads its profile photos from R2 via the temporary Cloudflare-managed
`pub-….r2.dev` development URL. Before launch, connect the bucket to a production custom
domain and set it as `NEXT_PUBLIC_IMG_BASE`; the `r2.dev` endpoint is rate-limited and is not
a production CDN endpoint. **Project** imagery is still on the Unsplash placeholder pool in
`lib/projects.ts` and will migrate under the slug convention below as real assets are
uploaded. **SVGs** (logo, UI icons) stay in `public/` as versioned code assets—they are not
hosted on R2.

**Bucket layout (single bucket, feature-first).** Keys are lowercase kebab-case,
use descriptive slugs (never camera/Unsplash IDs), and have stable filenames so URLs
are deterministic from data:

```
<NEXT_PUBLIC_IMG_BASE>/
  projects/<asset-key>/<descriptive-slug>.jpg        # every file named in the record's `gallery`, in any order
                                                     # asset keys = PROJECT_META assetKey values in lib/projects.ts
  about/profile-1.jpg … profile-3.jpg                # profile shots
  about/hero.jpg                                       # if/when added
  press/awards/<award-slug>.jpg                        # one per award
  press/gallery/1.jpg … N.jpg                          # the strip, in order (5 today)
  press/magazine/cover.jpg                             # the issue cover
  press/magazine/page-1.jpg … page-4.jpg               # the spread, in reading order
  press/magazine/hh-masthead.png                       # the publication's own lockup
  press/magazine/portrait.jpg                          # the designer in the featured room
  services/<section-slug>/hero.jpg                     # one per Services section
  shared/…                                             # genuine cross-page one-offs
```

**Rules:**

- Folder = feature/route; leaf = role (`hero`, `profile-N`) or, for project photography, a descriptive slug. Numbered variants are plain 1-based.
- Compress before upload with `node scripts/compress-images.mjs <in> <out>`: target ≤ 200 KB per image, max 2400 px wide, output `.jpg`. Two documented exceptions follow; everything else holds the budget.
- **Magazine spread pages are the first deliberate exception to the 200 KB target.** `press/magazine/page-{1,2}.jpg` are documents, not photographs — page 2 is two columns of 9pt body copy, and the reader's lightbox is meant to be read, not just looked at. They run 1500–1800 px and ~270/370 KB. The photo pages and the cover hold the normal budget.
- **A few frames per shoot are too dense to hit 200 KB at any usable quality — that is the second exception, and it is
  resolved in favour of quality.** Stone veining, grout, and foliage defeat JPEG: the script steps quality down to its
  floor and still writes an over-budget file, now with visible blocking. That file is the _source_ every `next/image`
  derivative is built from, so the artifacts reach visitors even though these bytes never do — the optimizer fetches
  the source once and serves resized WebP. Pass `--min-quality=N` to hold a quality floor instead, and let the size
  run over. Seven frames in `projects/heathwood-house/` are compressed this way (`--min-quality=64`, 298–503 KB); the
  other 24 hold the normal budget. Shrinking the width instead was measured and rejected — reaching 200 KB needed
  1800 px, which is a visible resolution drop against the rest of the shoot, and the densest frame stayed at the
  quality floor even there.
- **A whole shoot can fall under that exception, and `projects/aiken-homestead/` does.** That bathroom is marble field tile,
  a hexagon mosaic, a checkerboard stone floor, and a fine metallic wallpaper — high-frequency detail in nearly every
  frame — so 22 of its 32 plates run 202–494 KB at `--min-quality=64`, and the shoot is compressed in one pass at that
  floor rather than frame by frame. The difference was measured before it was accepted: at the 1200 px derivative a
  masonry column actually receives, q40 and q64 sources are indistinguishable once re-encoded to WebP; at the 2400 px
  candidate the q40 source visibly smears the wallpaper's petal edges and the floor's veining. The budget is a proxy
  for what visitors download, and `next/image` already governs that — so where the two conflict, the source keeps its
  fidelity.
- **A dense shoot is not automatically a raised-floor shoot — measure before reaching for `--min-quality`.**
  `projects/heatherstone-kitchen/` looks like the Aiken case and is not: an arabesque mosaic backsplash, quartz
  veining and a lot of hardwood put 20 of its 31 plates over budget at the default floor (183–336 KB), but q64 was
  tried against q40 and bought nothing. At 100% on the three densest frames the two sources are indistinguishable,
  and the 1200 px WebP derivative comes out _no smaller_ from the q64 source (196/147/193 KB vs 191/143/185 KB) —
  the raised floor only made each bucket object ~50% heavier. The capture is what separates it from Aiken: these are
  iPhone frames, already smooth enough that the compressor's floor never bites the way a full-frame file's stone
  veining does. So the shoot holds the default floor and simply runs over budget, which is the ordinary exception
  two bullets up, not this one.
- A third party's masthead is displayed with `mix-blend-mode: multiply` over Bone White rather than an alpha-knockout PNG (see the `press/magazine/hh-masthead.png` usage in `app/press/page.tsx`). The artwork is black on white, so multiply removes the box for free — and leaves the publication's mark in its own color, which recoloring to `ink` would not.
- Rename on upload to meaningful slugs — don't carry `photo-160058…` IDs over.
- **Project photos are switched on per project, not globally.** Upload the shoot to `projects/<asset-key>/` and author it as the record's `gallery` — one `{ file, alt, aspect? }` entry per photograph, in display order. That array _is_ the switch: present and non-empty means the project has real photography, so there is no `assetsReady` flag to forget. Only the folder is derived (`assetKey`); the leaf is authored, so no URL is ever pasted into the data. **Order lives in the array, never in the file names** — renaming objects on R2 to reorder would leave every renamed URL serving a stale optimized derivative for `minimumCacheTTL` (31 days). **`cover` and `hero` are two different pickings, and neither implies the other.** `cover` is the tile on /projects, the home hero and the strip — it has to read at thumbnail size, against other projects, and say which project this is. `hero` is what the detail page opens on, at full bleed or half a viewport, with nothing competing and the title beside it, so it can be the quieter or wider frame that would vanish in a tile. Each names one file in the same folder, normally one already in `gallery`, which costs no second object and inherits that plate's alt text. **`hero` has no fallback — it is required alongside `gallery`**, so `tsc` fails a shot record that does not say what its page opens on (see `ShotRecord`). It used to default to the first plate, which read as a choice while being an accident: four of the eight published records had re-picked `cover` away from plate one, and their pages went on opening on plate one because nothing said otherwise. A fallback cannot be reviewed. Naming the same file in both fields is fine and costs no second object — it just has to be stated. `cover` does still default to the first plate. The field is `hero`, not `banner`, because `heroTemplate` is the sibling that chooses its _layout_ and `banner` is one of that field's values. Route slugs can differ; storage paths stay stable via `assetKey`. **Until a record has a `gallery` the site does not publish it at all** — `PROJECTS` in `lib/projects.ts` is `ALL_PROJECTS` filtered by `hasRealAssets`, so an unshot record is absent from the index, the home hero and strip, prev/next, the sitemap and `generateStaticParams`, and `getProject` does not resolve its slug, which 404s the detail route. Authoring the `gallery` is therefore what publishes a project; read `ALL_PROJECTS` only for data guards and tooling that must see unpublished work. The placeholder pool still backs those hidden records so they render while being authored — when every record has a `gallery`, delete `PLACEHOLDER_ASSETS`, the `hasRealAssets` filter and `ALL_PROJECTS`, and drop `images.unsplash.com` from `next.config.ts`.
- Replace-in-place keeps the source URL stable, but Vercel's `next/image` optimizer may retain its cached derivative for `minimumCacheTTL` (31 days). Purging R2 or Cloudflare does not purge Vercel's image cache. After replacing an image, invalidate all of its optimized variants with `vercel cache invalidate --srcimg <exact-source-url>`; use `vercel cache dangerously-delete --srcimg <exact-source-url>` when the very next request must block until it receives the new image. Appending a version query such as `?v=2` is an alternative when changing the requested URL is preferable.
- **Every image on the site now renders through `next/image`**, project imagery included — so all of it gets a `srcset`, lazy loading, and WebP. Pre-compression on upload still matters (it is what the optimizer fetches), but it is no longer the only defence. Any new image host needs its hostname in `next.config.ts` `images.remotePatterns`.
- `next/image` with `fill` emits an absolutely-positioned `<img>`, so **its wrapper must be positioned**. `body` is itself `position: relative`, so a missing `position` on the wrapper does not fail quietly — the photo escapes and covers the whole page.
- An `<img>` is a replaced element and **renders no pseudo-elements**. Two of the three `__media` classes in `globals.css` therefore stay on a wrapper `<div>` rather than moving onto the image: `.grid-cell__media` because its `::after` is the entire hover scrim, and `.strip-tile__media` because it owns the tile's box. Only `.project-tile__media` sits on the `<img>`, because all it carries is a `transform`, which replaced elements do honour. Hover states do not show up in a screenshot diff — check them by hovering.
- **`priority` is deprecated in Next 16** in favour of `preload`, and the docs prefer `loading="eager"` + `fetchPriority="high"` over either when more than one image could be the LCP. New call sites use the latter; `priority` survives in `app/about/page.tsx`, `components/CoverPanel.tsx`, and `components/press/MagazineReader.tsx` and should be migrated when those files are next touched.
- SVGs stay in `public/` (not on R2).
- **TODO — Press photos are temporarily in the repo, not the bucket.** `public/images/press/{awards,gallery,magazine}/` holds eight images saved off the studio's Stellar Awards Instagram post — seven stills (1024–1280 px, 174–199 KB each) plus `awards/stellar-2026-card.jpg`, the post's overlaid title card, used as the hero lead-story thumbnail. `app/press/page.tsx` reads all of them through a local `pressImg()` helper instead of `img`. The seven stills are Instagram-resolution re-compressions standing in until the photographer's originals arrive; the title card is finished artwork and won't be superseded. `magazine/` holds seven more — the Winter 2024 Aiken Hound & Home feature, rasterised from the issue PDF plus the two high-res originals the studio has — and unlike the stills these are **final**; they are only in the repo to keep one migration rather than two. **When the originals land:** compress them, upload everything under the `press/…` keys above, delete `public/images/press/`, and change `pressImg` back to `img(\`press/${key}\`)` — the helper's keys are already exactly the bucket keys, so nothing else moves.
- The brand mark is the exception to "rasters live on R2": `public/logo-long-{navy,bone}.png` are versioned code assets, cropped to identical tight bounds so `components/LogoLong.tsx` can stack them and crossfade between the two — a raster mark can't be recolored via `currentColor` the way the rest of the header is.

## Architecture

Next.js 16.2 App Router project with TypeScript, Tailwind CSS v4, and React 19.2.

**Styling splits three ways:**

- **Tailwind** — the responsive layer, and only that: breakpoints, section padding, gutters, grid tiers. Breakpoints belong in CSS. This layer used to be read in JS via `useCompact`, which meant SSR and first paint always emitted the _desktop_ tier and reflowed on hydrate; it also forced `'use client'` onto `<Section>` and `<Grid>`. Two breakpoints are defined in `app/globals.css` (`sm` 601px, `lg` 1025px) — Tailwind's `md`/`xl`/`2xl` defaults survive but the design has no such tiers, so don't reach for them.
- **Inline `style` + `lib/tokens.ts`** — static and per-instance values (colors, type, one-off spacing, image URLs, animation delays). This is most of the codebase and it is fine where it is.
- **`app/globals.css`** — global typography (`.serif`, `.micro`), element resets, `:root` tokens, and bespoke keyframe choreography that utilities express badly (the cover panel stagger, the header/logo crossfade).

The inline-style style originates from PR #2, which ported a single-file React + Babel-standalone HTML mock. That mock had no build step, so it could have neither Tailwind's compiler nor CSS Modules — everything _had_ to be inline. That constraint has never applied to this repo, but the result works: **don't bulk-convert what isn't broken.** Reach for Tailwind when something needs a breakpoint, not to restyle what already renders correctly.

CSS Modules are available and unused. They're the right tool if a component ever needs scoped pseudo-elements or state selectors beyond what utilities cover; nothing needs them today.

- `app/` — App Router: all routes, layouts, and pages live here
- `app/layout.tsx` — root layout; loads Cormorant Garamond (serif) and Inter (sans) via `next/font/google` and exposes them as the `--font-cormorant` / `--font-inter` CSS vars. These are **not** the logo's fonts — see "Logo typography" below before changing them
- `app/page.tsx` — home route (`/`)
- `components/ui/` — design system primitives (`Section`, `Grid`, `Container`, `Heading`, `Eyebrow`)
- `components/` — feature components (`Header`, `Footer`, `HeroGrid`, `GridCell`, `ProjectsGrid`, `ProjectDetail`, `StatementSection`, `ProjectStrip`, `Wordmark`, `HomeShell`); route-scoped ones sit in a subfolder (`components/press/`, `components/project/`, `components/testimonials/`)
- **The project gallery has swappable templates, chosen by data.** `galleryTemplate` on the record in `lib/projects.ts` picks one of `components/project/Gallery*.tsx`, and `ProjectDetail` only dispatches — it holds the selected index and the `Built by` line, which every template shares. `plates` (the default) crops each photograph to a full-bleed band and suits a shoot cut to a handful of frames; `masonry` is an Unsplash-style column grid that publishes every frame uncropped and suits a full shoot. **They differ in interaction, not just layout:** a plate is a button that promotes itself into the hero, while masonry tiles are inert figures — the hero sits thousands of pixels above the lower columns there, so the same click would land with nothing visibly happening. A template that cannot make an affordance pay off should not render one. **Adding a template is a new file plus a branch, never an edit to an existing one** — a layout that has shipped is the one thing a live project's page is depending on.
- **TEMPORARY — `?files=1` stamps every photograph on a project page with its file name.** `components/project/FileBadge.tsx`, on the masonry tiles and on the hero of both detail templates, so a shoot can be reviewed by name ("drop 6664", "move this up") against the live page; each name is selectable and has a copy button. Off without the query parameter, so it can ride through a deploy unseen. It reads `window.location` rather than `useSearchParams` because every detail page is statically prerendered and a static page calling `useSearchParams` from a Client Component fails the build unless each call site is wrapped in Suspense — reading it in the component leaves the route's rendering strategy untouched. To remove the aid: delete that file and its three call sites.
- **The detail page's gallery renders the shoot minus the hero frame.** `hero` normally names a plate — that is what lets it inherit the plate's alt text and cost no second object on R2 — so rendering the array as authored showed the reader the same photograph twice, once as the banner and again a scroll later as the first tile. `ProjectDetail` filters it out by `src`; the record still holds the whole shoot and `lib/schema.ts` still publishes every frame. **This shifts masonry run parity by one.** Each record's notes tune the `feature` positions so every run holds an even number of plates and its two columns end level, and the dropped tile is always in the first run — so a run documented as even now renders odd, and a run of uniform 3/4 plates that is one short ends ~1.33 column widths ragged. Re-tune by moving a `feature`, not by re-adding the duplicate. A `hero` naming a frame the `gallery` does not publish avoids both problems — which is the shape `PLACEHOLDER_ASSETS` now uses: it names `hero` as its own role alongside `cover` and `gallery`, pointing at a pool photograph that is not in its own entry, so a placeholder record keeps all three tiles instead of rendering two numbered "view 2, view 3". **The banner's alt text is load-bearing after the de-dupe**: the plate that described that frame is no longer on the page, so `hero` inherits the plate's authored `alt` and a derived one there is a regression, not a floor. `deriveAlt` has a `'hero'` role for the same reason — a banner must never be numbered into a gallery sequence it is not part of. Both are asserted in `lib/__tests__/projects.test.ts`.
- `masonry` is the only consumer of a plate's `aspect` anywhere, because it is the only layout that does not crop: it has to reserve each tile's true box before the file loads, or the column reflows mid-load. Set it only on the frames that differ from the 3/4 default, and read the value off `scripts/compress-images.mjs`, which prints each output's dimensions for exactly this reason.
- **A photograph can credit one object in it, the way a magazine credits what the model is wearing.** A plate's optional `credit` (`{ piece, note }` in `lib/projects.ts`) names a slug in `lib/pieces.ts` and the sentence the caption prints; `components/pieces/PhotoCredit.tsx` renders it as a `<figcaption>` beneath the frame, with the maker's name as a link to `/pieces/<slug>`, where a visitor can request the piece. **Nothing renders unless a plate names a credit**, so the feature is inert on every project until one is authored. Three rules, all from the layouts rather than from taste:
  - **Never credit the frame `hero` names.** `ProjectDetail` drops that frame from the rendered gallery, so the caption would be authored and invisible. `scripts/check-content.mjs` fails the build on it.
  - **In a `masonry` project, prefer a `feature` frame.** `packColumns` models a tile as exactly `1 / aspect` column-widths tall and deliberately excludes anything measured in pixels; a caption is pixel-height _and_ wrap-dependent, so it cannot join the model. A feature sits between packed runs, where a caption costs the packing nothing. Beneath an ordinary tile the credit still renders and leaves that column roughly one caption taller than its neighbour.
  - **In `plates`, the caption is a sibling of the band's `<button>`, never a child** — a link inside a button is invalid HTML and two overlapping click targets. That is also why the button now carries `display: block; width: 100%`: it stopped being a direct grid item when the `<figure>` came between them, and an inline-block button shrink-wraps a child that sets only a height.
  - A piece carries **no image fields and no R2 objects of its own** — `framesCreditingPiece` in `lib/projects.ts` borrows the project frames that credit it, which is both cheaper and the better photograph. The import runs one way, `projects` → `pieces`, which is what keeps that reverse index out of a cycle. **Do not add a `price` field**: trade pricing is confidential and many brands enforce MAP, so `lib/schema.ts` emits `Product` with a `brand` and deliberately no `offers`.
- **The detail page's hero is swappable the same way, on its own axis.** `heroTemplate` picks one of `components/project/Hero*.tsx`; the two axes are independent, so any hero pairs with any gallery. A hero template owns the photograph **and** the title block, because `split` is exactly the arrangement where those stop being stacked siblings — extracting only the image would leave the copy stranded below it. `banner` (the default) is the original: one frame cropped to the full viewport width, title beneath. `split` puts the frame on the left at its own `aspect` and the title block beside it, the way the About hero reads. **Pick from the shape of `gallery[0]`**, which is what the hero opens on: `banner` crops to a wide band, so a portrait frame loses its top and bottom to it. Both templates take the identical `ProjectHeroProps` (`components/project/heroProps.ts`) so the branch in `ProjectDetail` stays dumb, and the meta line is composed upstream so the two cannot word it differently. The same rule as the galleries applies — **a new template is a new file plus a branch, never an edit to one that has shipped.**
- `split` is built like the About hero, and the mechanism is `min-h` plus grid's default `stretch`: the row is at least 88vh and grows with the taller column, and both items stretch to it, so the photograph fills its half outright — left edge to column edge, top to bottom — with `objectFit: cover` taking up the difference. It has no height or `aspect-ratio` of its own to keep in step. **Do not add `items-center`**: that shrinks each item to its content and strands the frame in the middle of its half, which is what an aspect-sized box did before. What makes the template kind to a portrait is the shape of the box, not an absence of cropping — half a viewport at full height is itself roughly a portrait, so a 3/4 frame loses a little top and bottom here against the two-thirds it loses to a full-width band. The copy's gutter is symmetric from 601px up and holds the measure itself (`max(8vw, half the slack over 620px)`) rather than capping it with a `max-width`, so the gap to the photograph and the gap to the page edge are one value and cannot drift.
- **Scroll-scrubbed sections** (`components/press/MagazineReader.tsx` and the home page's `components/ProjectStrip.tsx`) follow one pattern: a tall track with a `position: sticky; top: 0; height: 100svh` stage, and `hooks/useTrackProgress.ts` reporting 0→1 across the pinned range. That hook reads the track's rect **every frame rather than caching it at mount** — the strip sits below the cover panel, which unmounts and slides the whole track ~100svh up the page, and cached geometry put the pinned range where the reader had already scrolled past, so the strip never moved at all. A `ResizeObserver` is not a substitute: `html` is viewport-height here, so observing the document element never fires. That hook takes a **callback**, not state, on purpose — `useScrollY` re-renders its whole consuming subtree once per scroll frame, so anything driving more than a couple of properties should write to DOM nodes through refs and keep React state for discrete values only (the reader re-renders ~5 times per pass, when the page index changes). Reduced-motion and no-JS fallbacks belong in CSS, not a `usePrefersReducedMotion()` / `useCompact()` branch: both initialise `false`, so a JS branch renders the animated layout first and swaps after hydrate. See the `@media (prefers-reduced-motion: reduce), (scripting: none)` blocks under `.mag-*` and `.strip-*` in `globals.css` — the strip's turns the pinned pass back into an ordinary horizontal scroller, which reaches the last tile by other means.
- `hooks/` — React hooks, one per file. File name matches the hook name (e.g. `useScrollY.ts` exports `useScrollY`). Import as `@/hooks/useFoo`. Do not bundle multiple hooks into a single file.
- `lib/tokens.ts` — single source of truth for color, spacing, typography, motion tokens
- `public/` — static assets served at `/`
- Path alias `@/` maps to the repo root

ESLint uses the flat config format (`eslint.config.mjs`) with `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript`. The legacy `.eslintrc` format is not used.

## Inquiry form → ClickUp + confirmation email

`/inquire` and `/pieces/<slug>` are the only routes with a server round-trip, and `app/inquire/actions.ts` and `app/pieces/actions.ts` are the only `'use server'` files in the repo. An inquiry submission becomes **one ClickUp task with a PDF attached**, and then **one confirmation email to the visitor**.

The piece request form is the same shape with **both the PDF and the confirmation email removed** — it becomes one ClickUp task and nothing else, in its own list (`CLICKUP_PIECES_LIST_ID`, falling back to `CLICKUP_LIST_ID` so an unset value misfiles a lead rather than losing one). It reuses `lib/clickup.ts` unchanged. Dropping the email also drops the only reason it had to rate-limit, so **nothing throttles it**: the visitor's acknowledgement is the success panel, which reads their address back to them because nothing else will tell them they mistyped it. `app/pieces/actions.ts` documents the trade and names the commit to recover the email from. Everything below describes the inquiry. Needs `CLICKUP_API_TOKEN` (a `pk_…` personal token, sent bare in `Authorization` — no `Bearer`) and `CLICKUP_LIST_ID`; the email additionally needs `RESEND_API_KEY` and `INQUIRY_FROM_EMAIL`.

The order in `submitInquiry` is load-bearing: **render the PDF first**, then create the task, then attach. Rendering is local and can fail; doing it before anything is written means the description is chosen once, with certainty, and there is no state where both the PDF and the answers are missing.

- PDF renders → task gets `toSummaryMarkdown` (contact, type, budget, timeline) and the PDF carries all 34 answers
- PDF fails → task gets `toFullMarkdown` instead, so nothing is lost
- PDF renders but the upload fails → the description is rewritten to `toFullMarkdown` via `updateTaskDescription`

Only a failed _task creation_ fails the submission; the visitor then gets a retry prompt rather than a false success. There are no ClickUp custom fields in play, so this works against any list without setup. Statuses and notifications live in ClickUp (watch the list, or an Automation on task-created) — no code owns them.

**The PDF** (`lib/pdf/inquiryDocument.tsx`) is `@react-pdf/renderer`, chosen because it handles wrapping and pagination across ~34 variable-length answers. Three things there are easy to break:

- **Fonts are registered from a local path, never a URL.** react-pdf resolves `src` at render time and a network fetch there is a documented serverless cold-start failure that silently falls back to Helvetica. The TTFs are committed under `lib/pdf/fonts/` (SIL OFL, licenses alongside) and `next.config.ts` lists them plus `logo-long-navy.png` in `outputFileTracingIncludes` — nothing imports those files, so Vercel's tracer cannot find them on its own. **This fails only on Vercel, never locally.** If a deployed PDF looks wrong, check tracing first.
- **`fontFamily` does not inherit from a `View` to its `Text` children.** Setting it on a wrapper silently falls back. Put it on the `Text`.
- The brand hexes are written literally in that file. `lib/tokens.ts` resolves everything through CSS custom properties, and a PDF has no CSSOM.

**The confirmation email** goes out last, in `sendConfirmation` at the bottom of `app/inquire/actions.ts`. The ordering is the same kind of rule as the PDF's: the mail tells the visitor their inquiry arrived, so it must not be sent before the task exists — and once the task exists the lead is safe, so **a send failure is logged and nothing more**, exactly like the attachment upload. Missing config is a _skip_, not an error, unlike the ClickUp guard above it: unset is the correct state in dev and on Preview.

- It is scheduled with **`after()` from `next/server`**, not awaited inline, so the visitor's success panel is never held open for a Resend round-trip that can run to the full 10s timeout. Use `after` rather than a bare un-awaited promise — the serverless function can be frozen the moment the response is sent, which would drop the send silently.
- **The send is throttled; the ClickUp write is not.** `to:` is an address the submitter chose, so an unthrottled form lets anyone make the verified studio domain mail a stranger, and burn the 100/day ceiling so real confirmations stop. `mayEmail` in `app/inquire/actions.ts` caps sends per IP (3/hour) and per recipient (2/hour) via `lib/rateLimit.ts` — two dimensions because they stop different attacks. Deliberately nothing throttles the task creation: **losing a real lead is the worst outcome this form has**, so a throttled resubmission still reaches the studio and only skips the second email.
- `lib/rateLimit.ts` is a rolling window in module memory, so each serverless instance counts separately and the real ceiling is the limit times the warm-instance count. That hole is accepted on purpose — it stops naive scripts without a Redis dependency or a per-request network hop, on a form that sees a handful of submissions a week. Swap it for `@upstash/ratelimit` if the threat ever becomes distributed; `allow()` has the same shape.
- **`sendConfirmation` wraps its whole body in try/catch, and that is load-bearing.** `sendEmail` guards only its own `fetch`; rendering the bodies is local work that can throw on its own — `absoluteUrl()` raises `TypeError: Invalid URL` if `NEXT_PUBLIC_SITE_URL` is set without a scheme. Without the catch, that throw would escape a submission whose ClickUp task already exists, and the visitor's retry would file the lead twice.

- `lib/email.ts` is a plain `fetch` to Resend's `POST /emails`, modelled on `lib/clickup.ts` — **no SDK, no new dependency**. Note the contrast in auth: Resend wants `Bearer`, ClickUp wants the token bare.
- `lib/inquiryEmail.ts` builds the subject, HTML, and plain-text bodies. It is the **third** renderer in the repo with no CSSOM (after the PDF and `lib/og.tsx`), so the same two rules apply: brand hexes written literally, and inline `style` attributes only — no `<style>` block, no classes, no Tailwind. It also does not load Cormorant; a webfont in email silently falls back, so it uses a web-safe serif stack.
- **It escapes what the PDF and markdown do not.** `toFullMarkdown` leaves answers unescaped because ClickUp renders them in a trusted context; the email interpolates the visitor's own name into HTML someone else's client will parse, so `lib/inquiryEmail.ts` has its own `esc()`. Don't reuse the markdown builders for a mail body.
- Both `html` and `text` are always sent. The plain-text alternative is deliverability, not politeness, and matters most while the sending domain has no reputation.
- Resend will not deliver to arbitrary recipients until the studio domain is DNS-verified (SPF + DKIM). The `onboarding@resend.dev` sandbox sender only reaches your own account address, so it cannot stand in for a real test.
- **All the wording lives in one `COPY` object** at the top of `lib/inquiryEmail.ts`, and both the HTML and text builders render from it — so the two versions cannot drift. Two conventions: `<em>` is the only tag allowed in `headline` (stripped for the text part), and `{link}` in `body` becomes an anchor in HTML and a bare URL on its own line in text.
- `esc()` is applied at the HTML call sites, never inside the shared helpers. `greeting()` in particular must return raw text: escaping it there renders `D'Angelo` as `D&#39;Angelo` in the plain-text part, which no client will decode.
- **`/dev/email-preview` renders the template in the browser with hot reload** — `?format=text` for the plain-text part, `?name=…` to try a greeting. It 404s whenever `NODE_ENV` is `production`, which covers Vercel Preview as well as Production. Use it instead of submitting the form: a real submission writes a live ClickUp task and makes you answer 34 questions to see one copy change. Check a name with an apostrophe: it must stay raw in the text part. Piece requests send no email, so there is nothing here to preview for them.

Adding or changing a question means four files, and TypeScript enforces three of them:

- `lib/inquirySchema.ts` — the field, its validation, and any option list
- `lib/inquiryQuestions.ts` — the question copy (`QUESTIONS`) and its band (`INQUIRY_BANDS`). `QUESTIONS` is a `Record<AnswerKey, string>`, so a schema field with no question text fails `tsc`
- `lib/inquiryPayload.ts` — `normalizeAnswers` returns the same `Record`, so a new field fails `tsc` here too. Arrays get joined; conditionally-revealed fields get stripped when their gate is closed. `toAnswerBands` is the shape both the markdown and the PDF render from, so they cannot disagree about what was asked
- `app/inquire/page.tsx` — the `defaultValues` entry (react-hook-form needs one per key) and the JSX. `<Field>` labels read from `QUESTIONS`, so the form and the ClickUp task always ask in the same words; band titles on `<FormBand>` are still literals and must match `INQUIRY_BANDS`

`npm run typecheck` is what catches all of this — no script runs `tsc` implicitly, so run it before opening a PR.

## SEO

The machinery is built; the content is not. Real project names, descriptions, and
photography are still outstanding, and everything below is wired so that importing them
is a data edit rather than a code change.

**`lib/site.ts` is the identity singleton.** Studio name, tagline, founder, service area,
and social URLs live there and nowhere else. `components/Footer.tsx` reads its social row
from it, and `lib/schema.ts` emits the same values as structured data — markup that
contradicts the page it sits on is worse than no markup. Display copy that deliberately
differs (the footer's shortened service-area line) says so in a comment.

**The site origin is `NEXT_PUBLIC_SITE_URL`**, falling back to Vercel's deployment URL and
then to localhost. It feeds `metadataBase`, every canonical, the sitemap, and the absolute
OG image URLs. An unset value does not fail the build — it emits canonicals pointing at
localhost, so verify on a deployed preview, never in dev.

**Two independent pre-launch gates, both keyed on `SITE_LIVE`:**

- `app/layout.tsx` sets `robots: { index: false }` at the root, and metadata merges down — so no child route may set its own `robots` key without clobbering the guard for that route. `app/not-found.tsx` is the one deliberate exception.
- `app/robots.ts` repeats the check. It is a Route Handler, so the layout's metadata never reaches it; a `robots.txt` saying `Allow: /` while every page says `noindex` is a contradiction crawlers resolve unpredictably.

Unset is the safe state in both. At launch: set `SITE_LIVE=true` on Vercel **Production
only** (Preview keeps it unset; Vercel sends its own `X-Robots-Tag: noindex` there).

**Titles use a template.** The root sets `title.template = '%s — Laurel Leaf Design
Studio'`, so child routes set the bare page name (`title: 'Projects'`) and must **not**
repeat the suffix or it doubles. `openGraph.title` has no template and keeps the full
string. A page that must opt out uses `title: { absolute: '…' }`.

**Structured data** is built in `lib/schema.ts` and rendered by `components/seo/JsonLd.tsx`,
which escapes `<` per the Next docs. The studio node is emitted once at the root with a
stable `@id`; per-page nodes reference it rather than restating it. There is deliberately
**no `Review` or `AggregateRating`** — every quote in `lib/testimonials.ts` is invented
placeholder copy, and marking invented testimonials up as structured data is both false
and a documented manual-action trigger. Add them when there are real client words. For the
same reason there is **no `award`**: the 2026 Stellar Awards on `/press` are builders'
awards, presented to Southern State Builders. The studio designed the home and the page
says so, but `award` names the recipient — a fact the code cannot re-derive, so don't
re-add it from the visible copy.

**OG images** are generated by `ImageResponse` from a shared card in `lib/og.tsx`. Two
constraints there mirror the inquiry PDF, for the same reason — neither renderer has a
CSSOM: brand hexes are written literally (`lib/tokens.ts` resolves through CSS vars), and
fonts are read from disk at module scope, never fetched. The TTFs are the same ones the
PDF uses, and both OG routes are listed in `next.config.ts` `outputFileTracingIncludes`.
**Nothing imports those files, so getting the tracing wrong fails only on Vercel** — the
route 500s in production and renders perfectly in dev.

**One `<h1>` per page.** `/press` sets one display phrase across two block-level spans
inside a single `h1`; `/projects` carries an `sr-only` one because the design has no room
for a visible heading above the grid.

## Design system

The codebase has a small, opinionated design system. Prefer it over new CSS or ad-hoc inline styles. Spacing changes should be one-line edits — to a token in `lib/tokens.ts` or a prop on a primitive. If you're reaching for new CSS rules to fix spacing, something is wrong.

**Tokens — `lib/tokens.ts`:**

- `brand` — the nine colors of the 2026 Laurel Leaf brand book, verbatim: `saddleLeather #8A5A32`, `navyInk #0F1A2B`, `heritageGreen #1F3A32`, `charlestonSage #7C8E76`, `modernTan #E6DCC7`, `boneWhite #F4F1EA`, `warmStone #A89F96`, `titaniumWhite #FFF`, `midnightBlack #000`. **Go through `color` below unless you need a deliberate brand accent** — the semantic tokens are what a future palette change re-points. Never introduce a hex that isn't in this list.
- `color` — semantic roles, each resolving through a CSS var to a `brand` value: `{ bg, ink, inkSoft, error, hairline, divider, navy, headerFill }`. `bg` is Bone White, `ink` is Heritage Green, `navy` is Navy Ink, `headerFill` is Warm Stone. `error` (`#8B3A2E`) is the one deliberate exception — the brand book has no error color.
- `text` — `{ display, section, card, body, bodySm }`. Spread into a style: `style={{ ...text.body }}`.
- `motion` — `{ ease, durFast, durMed, durSlow, durXSlow }`. Compose into transitions: `` transition: `opacity ${motion.durMed} ${motion.ease}` ``.
- `sectionPadY` — `{ none, xxs, xs, sm, md, lg, xl, '2xl' }`, each `{ d, m }`. Desktop values are 0/60/80/120/140/160/180/200; mobile values follow ~40% ratio (0/24/32/48/56/64/72/80). Consumed by `<Section>` — rarely used directly.
- `gutter` — `{ d: '8vw', m: '24px' }`. Consumed by `<Section>` and `<Grid>`.
- `space` — px scale (4, 8, 14, 22, 32, 48, 60, 80, 100, 140, 180). Use for one-off spacing.

**Primitives — `components/ui/`:**

- `<Section>` — page section wrapper. Owns vertical padding (preset `padY` or `padTop`/`padBottom`), horizontal gutter, optional `topBorder`, and the desktop/mobile split — all as Tailwind classes, so it is a server component. `as` accepts `'section' | 'div' | 'article' | 'header' | 'footer' | 'form'`. Forwards `ref` and inherits `HTMLAttributes` (so `onSubmit`, `aria-*`, `id`, etc. flow through). Its `PAD_TOP`/`PAD_BOTTOM` maps must be **complete literal class strings** — Tailwind scans source text, so an interpolated `` `pt-[${n}px]` `` is never emitted and silently renders as no padding. `scripts/check-css.mjs` asserts those maps stay in step with `sectionPadY`.
- `<Grid>` — responsive grid. `cols` accepts a string (auto-collapses to `'1fr'` at ≤1024px, like the `useCols` pattern) or `{ d, t?, m }` for explicit per-tier control where `t` falls back to `m`. `gap`/`rowGap`/`columnGap` take the same form. Replaces inline `gridTemplateColumns: cols(...)` patterns.
- `<Container>` — max-width content wrapper with optional `align: 'left' | 'center'`. Used inside `<Section>` for capped editorial widths (e.g. `maxWidth={1100}` or `1400`).
- `<Heading>` — `level: 'display' | 'section' | 'card'` drives the typography token. `as` overrides the rendered tag (defaults: display→h1, section→h2, card→h3). `italic` and `serif` (default `true`) handle common variants. Style overrides win over level defaults.
- `<Eyebrow>` — wraps the `.micro` / `.micro-sm` + opacity pattern (used 40+ times across the site). `size: 'sm' | 'md'`, `opacity` defaults to 0.55.

**When to use raw elements instead of primitives:**

- **Bespoke poster typography** (e.g. Press hero h1 at `clamp(96px, 16vw, 280px)`, Services hero at 132px). Forcing through `<Heading>` with style overrides for every property defeats the point. Use raw `<h1 className="serif" style={{ ..., margin: 0 }}>`.
- **Bespoke gutters** (`ProjectsGrid` uses 32px desktop / 20px mobile to maximize tile width; `ProjectDetail`'s top-bar and footer-nav use 36px to align with the global header). `<Section>`'s `8vw` desktop gutter would crop content too tightly. Use a raw `<section>` / `<div>` and apply tokens for color/motion.
- **Full-bleed heroes** (Services hero at `100vh` with absolute-positioned content). `<Section>` is for padded content blocks, not edge-to-edge layout.

## Logo typography — the artwork does not set the site's fonts

The master logo lives outside the repo (`Laurel Leaf Final Logo LONG.ai`). Its type was never converted to outlines, so the families are readable straight from the file's PDF font descriptors:

| Logo element            | Font in the artwork                                     |
| ----------------------- | ------------------------------------------------------- |
| `LAUREL LEAF` wordmark  | **STIX Two Text** Regular (400), hand-kerned per letter |
| `DESIGN STUDIO` tagline | **Gotham Medium** (500), `0.14em` tracking              |

**The site deliberately does not use either.** It runs Cormorant Garamond + Inter, and that mismatch is a decision, not an oversight — both logo fonts were trialled on the site and rolled back. Do not "fix" it by swapping the site to match the artwork.

Notes if the question ever comes back up:

- **STIX Two Text is free** (SIL OFL, on Google Fonts, `STIX_Two_Text` in `next/font/google`) — but it has **no weight below 400**. Everything serif here is 300, so a swap forces `.serif`, `.form-band-numeral`, and the `display`/`section`/`card` weights in `lib/tokens.ts` up to 400.
- **Gotham is commercial** (Hoefler&Co). Measured against the subset embedded in the `.ai`, the closest free substitute is **Montserrat** — ~4% RMS deviation on cap-relative letterwidths and the same exact 0.700 cap-height ratio; Archivo is next at ~5.8%. Note Montserrat Medium is lighter than Gotham Medium (stem 14.3% of cap vs 17.6%), so match the weight up, not across.
- `public/logo-full.svg` is fully outlined paths — **no runtime font dependency**, so none of the above affects rendering the mark itself.
- `components/Wordmark.tsx` sets the header wordmark in Cormorant at weight 400. It is not trying to reproduce the artwork's letterfit; the artwork is hand-kerned glyph by glyph, the component uses uniform `0.22em` tracking.

## CSS pitfalls (regression-guarded)

- **Never** apply `overflow: hidden` (or `overflow-x` / `overflow-y: hidden`) to `html`, `body`, or `:root`. It creates a scroll container and silently disables `position: sticky` on every descendant. The Services page quick-links nav (`app/services/page.tsx`) is the canary — if it stops sticking, suspect this rule first. `npm run lint` enforces this via `scripts/check-css.mjs`.
- To suppress horizontal overflow at the root, use `overflow-x: clip` instead. Per spec, `clip` hides overflowing content without becoming a scroll container, so sticky positioning of descendants still works. `body { overflow-x: clip }` is the current setup in `globals.css` and is intentional.
- If a specific component (not the root) is overflowing, prefer fixing the source: `width: 100%`, `min-width: 0`, `flex-basis: min(<px>, <vw>)`, or scoped `overflow: hidden` on a container that is not an ancestor of any sticky element.
- **Never write a selector that matches inline-style text** (`nav[style*='position: sticky']`, `div[style*='height: 100vh']`). React emits `height:100vh` **unspaced** during SSR, but the CSSOM re-serialises to `height: 100vh` **spaced** the moment React updates that element — so such a rule is inert on load and switches on mid-session when unrelated state changes. The services quick-links nav did exactly this: it wrapped on mobile until the sticky state flipped, then snapped to a scroll strip. Put a class on the element. `npm run lint` enforces this via `scripts/check-css.mjs`.
- Responsiveness lives in CSS. `<Section>` and `<Grid>` handle it themselves (Tailwind classes and the `.grid-tiers` custom properties respectively) and are server components. `useCompact()` / `useCols()` from `hooks/useCompact.ts` remain for genuinely behavioural cases — swapping rendered markup, not styling it — but note they initialise to `false`, so anything using them renders the desktop branch on first paint. Don't reach for them for layout. Token presets live in `lib/tokens.ts` (`sectionPadY`, `gutter`, `text`, `motion`, `color`).
- A handful of mobile-only CSS rules remain in `app/globals.css` (≤600px): header padding, the `header > div > nav { display: none }` rule that's load-bearing for the compact Header layout, and a few accessibility/typography defaults.

## Next.js 16 Breaking Changes to Know

**Async Request APIs** — `cookies()`, `headers()`, `draftMode()`, route `params`, and page `searchParams` are all async. Always `await` them:

```ts
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
}
```

Run `npx next typegen` to generate `PageProps`, `LayoutProps`, and `RouteContext` helpers for type-safe async props.

**Linting** — `next lint` is removed. Use `eslint` directly (`npm run lint`). `next build` no longer runs linting automatically.

**Proxy (formerly Middleware)** — request interception files must be named `proxy.ts` / `proxy.js` and export a function named `proxy`. The `edge` runtime is not supported in proxy; use `middleware.ts` if you need `edge`.

**Caching APIs**

- `revalidateTag(tag)` now requires a second `cacheLife` profile argument: `revalidateTag('posts', 'max')`
- `unstable_cacheLife` / `unstable_cacheTag` are now stable: import as `cacheLife` / `cacheTag`
- `updateTag` is new: use it in Server Actions for immediate cache invalidation (read-your-writes semantics)
- PPR is now `cacheComponents: true` in `next.config.ts` (not `experimental.ppr`)

**Parallel Routes** — all `@slot` directories require an explicit `default.js`/`default.tsx` file or builds will fail.

**Image component**

- `next/legacy/image` is deprecated; use `next/image`
- `images.domains` is deprecated; use `images.remotePatterns`
- Local images with query strings require `images.localPatterns.search` config

**Removed** — `serverRuntimeConfig`, `publicRuntimeConfig`, AMP support, `devIndicators.appIsrStatus/buildActivity/buildActivityPosition`, `experimental.dynamicIO` (replaced by `cacheComponents`).

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
