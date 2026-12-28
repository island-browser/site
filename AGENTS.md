<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# island-browser/site

Product website for the Island browser: Next.js App Router, static export (`out/`), Tailwind v4.

- Repository coordinates and the default site URL live only in `site.config.ts`.
- `npm run build` runs `scripts/fetch-data.mjs` first (releases from `island-browser/island`, then
  CHANGELOG.md, VERSION and the user guide at the newest release tag; falling back to `../island`,
  then to the committed `data/` snapshot).
- The site has its own look, taken from the app icon; `DESIGN.md` describes it. Colors in
  `app/globals.css` must match its `design-tokens-site` block (radii, spacing and motion Island's
  `design-tokens` block); run `npm run check:tokens` after touching them.
- Design rules: no gradients of any kind, accent only for actions/active state/links, hairline
  borders, the system font stack plus Geist Mono (self-hosted via the `geist` package) for code, no
  remote fonts, motion only fade/translate and always reduced-motion safe. The one exception is the
  home page's sample research (`components/home/agent-flight/`) and the intro made of it
  (`components/home/intro/`), where a camera zoom, an Island window drawn around the chart and a drawn cover on the report are
  allowed, and the stage keeps its own light and dark palettes. The intro grows into the page by
  animating the page itself (`components/home/intro/grow.ts`); it leaves no style, class or
  attribute behind, and nothing may be laid out twice for it.
- The home page's start field (`components/home/start-field/`) answers only from its samples. What a
  visitor types is never sent, stored or put in the address, and no answer pretends to be real.
- Describe only what is in `data/VERSION`. Anything later sits in the "Coming next"
  section of `/features/`, and leaves it once released. Never hand-edit `data/` to claim an unreleased version.
- Every internal link goes through `next/link` so `NEXT_PUBLIC_BASE_PATH` is respected.
- The site is laid out like the browser: `components/site-sidebar.tsx` is a side panel (below
  1024px, `components/mobile-nav.tsx` is a bottom bar with a sheet instead) and the page sits on a
  card. There is no top header, and never a second side column: the user guide's contents go into
  that panel, a page's own contents go on the page.
