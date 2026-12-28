# Island website (`island-browser/site`)

The product website for [Island](https://github.com/island-browser/island), a native desktop
browser built on CEF with a built-in AI agent. It is a static Next.js site (App Router,
`output: "export"`) styled with Tailwind CSS v4 in the colors of the app icon ([DESIGN.md](DESIGN.md)),
deployed to Vercel at <https://island.impelix.space>. The old address,
<https://island-browser.github.io/site>, redirects there.

No analytics, no trackers, no remote fonts or images: text uses the system font stack, like the
browser's Native look, and Geist Mono (for code) is self-hosted from the
[`geist`](https://www.npmjs.com/package/geist) package.

## Pages

| Route         | Content                                                                     |
| ------------- | --------------------------------------------------------------------------- |
| `/`           | Landing page: an intro, a start field to try, a sample research played from plan to report, agent, spaces, privacy and availability |
| `/features/`  | Everything in the current release, and what is coming next |
| `/docs/`      | Install and build, looks, tabs, reader and find, privacy and blocking, history, research, agents, shortcuts, updates |
| `/changelog/` | Rendered from the browser repo's `CHANGELOG.md` at build time               |
| `/download/`  | Per-platform archives from the latest GitHub release, with OS detection     |
| `/privacy/`   | The site, and what the browser sends and keeps                              |

## Guide search

The field at the top of `/docs/` searches the titles, section names and summaries of the published
guide. Queries stay in page memory. Planned articles are excluded, and Enter opens the first result
with the configured base path kept.

## The sample research on the home page

`components/home/agent-flight/` draws one invented request from plan to report. `timeline.ts` turns a
time into the state of the story, `geometry.ts` places it for three stage widths and `cursors.ts` says
where each cursor is; all three are pure and tested. `scene.tsx` is the markup, whose styles alone show
the report without script, and `renderer.ts` with `player.ts` move it. Its colors are in
`palette.module.css`, one set for each theme; `report.tsx` is the report with its drawn cover, sized
in em from its page area. The ending, where the pages become the tabs of an Island window, is its own
module: `turn.tsx`, `turn-motion.ts` and `turn.module.css`. The renderer only asks it for the place
where the agents meet and tells it the time, so another ending can take its place; the intro's growth
starts from the box marked `data-grow="page"`.
`coast.ts` holds the island's contour, drawn on the chart and by the intro's loader. The helper cursors are part of
the illustration: do not describe Island as creating subagents anywhere in the site's text.

## The intro

`components/home/intro/` opens the home page with a shorter cut (`SHORT` in `timeline.ts`) of the
same story, on every full load. `script.ts` runs in the head, so there is no flash: it asks
`decision.ts` whether to show the intro, runs the loader and takes the input. Skip and Esc leave.
Scrolling never leaves: the wheel turned down, a swipe up, ArrowDown, PageDown and Space (unless a
button has the focus) only play the film faster, and nothing plays it backwards. `rate.ts` turns the
scrolled distance into film time through a critically damped spring, 1x to 6x. The page does not
scroll until the intro has gone, and what is left of the momentum is swallowed (until a 150ms pause,
1s at most). It fades the layer away if the page's scripts have not started within 15 seconds, and
takes it away at once if one fails to load. Nothing is stored.

`loader.ts` is the number and the contour's line. It is a paced estimate, bounded by what has arrived
only at the end: it takes the share of scripts and styles that are there and keeps moving toward 90%
with the time waited, faster when files arrive, then runs to 100% in 350ms, about 1.2s in all at the
least. `dive.ts` carries the loader into the film in one move: the drawn contour scales and travels
onto the chart's own, and once it has left, the plan card comes up, solid.

`intro.tsx` waits for those scripts and at most 1.5 s for the fonts, gives up after 20 seconds, and at
the end hands a box on the screen to `grow.ts`, which grows the real page out of it with the Web
Animations API, at the same rate as the film, 3x at most. The page is marked for that with `data-chrome` (side panel, phone header and bar) and
`data-arrive` (headline, text, field).

The intro does not play on a client-side return to the home page, through back or forward, at a
`#section` address, with reduced motion or Save-Data, or in a window under 480px high. `/?intro`
overrides reduced motion, Save-Data and back or forward (it then moves, as it was asked for); the
parameter is taken out of the address at once. Where the intro was shown, the sample lower on the
page does not start by itself, and its "Watch the intro" button loads `/?intro`.

## The start field

`components/home/start-field/` is the start page's field, to try, with Search as its first mode.
`samples.ts` holds three requests for each mode and picks the closest one for other text. The answer
drops down under the field, over what is below, so nothing on the page moves and asking never
scrolls. Research runs a small version there and links to the whole sample research. Nothing typed
leaves the page.

## Develop

Requires Node 22.18 or newer (`.nvmrc`).

```bash
npm ci
npm run dev          # http://localhost:3000
npm run lint
node --test scripts/*.test.mjs  # guide search and the home page timeline
npm run check:tokens # CSS tokens vs. DESIGN.md, and text contrast
npm run build        # static export into out/
```

To check that links respect a base path, build with it and serve `out/` mounted at
`/site`:

```bash
NEXT_PUBLIC_BASE_PATH=/site npm run build
mkdir -p /tmp/pages && rm -rf /tmp/pages/site && cp -r out /tmp/pages/site
python3 -m http.server 4200 --directory /tmp/pages   # open http://localhost:4200/site/
```

### Configuration

| Variable                | Default                                 | Purpose                                   |
| ----------------------- | --------------------------------------- | ----------------------------------------- |
| `NEXT_PUBLIC_BASE_PATH` | empty                                   | Path prefix when not at the root          |
| `NEXT_PUBLIC_SITE_URL`  | `https://island.impelix.space`          | Canonical URLs, sitemap, OpenGraph        |
| `ISLAND_READ_TOKEN`     | unset                                   | Read token for the browser repo           |
| `GITHUB_TOKEN`          | unset                                   | Fallback token for GitHub requests        |
| `ISLAND_DATA_OFFLINE`   | unset                                   | `1` skips the network in `fetch-data`     |
| `ISLAND_LOCAL_CHECKOUT` | `../island`                             | Sibling checkout used as a local fallback |

Repository coordinates (owner, repo names, branch, default site URL) live in one place:
`site.config.ts`.

## Build-time data

`npm run build` runs `scripts/fetch-data.mjs` first (`prebuild`). It refreshes three files under
`data/`, taking the first source that works:

1. GitHub: the release list from `api.github.com/repos/island-browser/island/releases`, then
   `CHANGELOG.md`, `VERSION` and the user guide from `raw.githubusercontent.com` **at the tag of the
   newest published vX.Y.Z release** (or `main` when there is none), sending `ISLAND_READ_TOKEN`
   (or `GITHUB_TOKEN`) when set. The browser's `main` may already carry the next version before
   its packages exist; reading at the tag keeps the site on what can actually be downloaded.
2. A sibling checkout at `../island`, for local development.
3. The snapshot already committed in `data/`, so a blocked or failed network never breaks a build.

The changelog page, the version badge, the JSON-LD `softwareVersion`, and the download page all
read these files. An empty `data/releases.json` (`[]`) renders the download page's "no builds
published yet — build from source" state.

The browser repository is public, so no token is needed; `ISLAND_READ_TOKEN` or `GITHUB_TOKEN` only
raises the API rate limit. Refresh the snapshot locally with `npm run fetch-data` and commit `data/`.

## Design tokens

`app/globals.css` declares the site's colors (light, dark, and a no-JS dark fallback) and Island's
Graphite radii, spacing and motion as CSS variables. `npm run check:tokens` reads the colors from the
`design-tokens-site` block in this repository's [DESIGN.md](DESIGN.md), fails if the CSS differs or
text drops under 4.5:1, and reads the `design-tokens` block from Island's `DESIGN.md` (from
`../island/DESIGN.md` if present, otherwise from GitHub) for the rest. When Island's file cannot be
read, that part is skipped with a warning.
Pull requests run lint, the token check, and the build; Vercel gives each one a preview.

`designBranch` in `site.config.ts` names the browser branch the remote check reads DESIGN.md
from (`main`); the check prints a warning whenever it differs from `branch`.

## Deploy

Vercel builds `main` for <https://island.impelix.space> on every push and gives each pull request a
preview. It needs no environment variables: the site is served from the root and
`defaultSiteUrl` is the production address.

After Island's release workflow (`build-release.yml` in `island-browser/island`) publishes a version
or a nightly, its last job, `notify-site`, waits a minute and calls a Vercel deploy hook. Vercel
then builds `main`. The new release is usually on the site a few minutes after it is published. The
build fetches the release data itself (`scripts/fetch-data.mjs`), so nothing has to be committed
first. It falls back to the committed `data/` snapshot when GitHub limits its requests.

The hook can only start a build of this site. Its address is a secret of the browser repository,
kept in the `site-deploy` environment there, and must not be written in this repository. If the call
fails, the release is not affected.

As a fallback, `.github/workflows/refresh-data.yml` is scheduled every hour. It fetches the data and
commits `data/` to `main` when something changed, and Vercel builds that commit. GitHub skips many
scheduled runs, so on this path alone an update can take several hours, sometimes most of a day. The
workflow also keeps the snapshot current. To start it by hand:

```bash
gh workflow run refresh-data.yml --repo island-browser/site
```

`.github/workflows/check.yml` lints, checks the tokens and builds on pushes to `main` and on pull
requests.

### Old address

`.github/workflows/pages-redirect.yml` publishes the pages written by
`scripts/build-pages-redirect.mjs` to GitHub Pages. Each sends visitors to the same path on
`defaultSiteUrl`. It runs when the script or the workflow changes; start it by hand after changing
`defaultSiteUrl`. Keep **Pages → Source** set to **GitHub Actions**.

## License

MIT — see [LICENSE](LICENSE).
