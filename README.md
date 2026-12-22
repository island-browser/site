# Island website (`island-browser/site`)

The product website for [Island](https://github.com/island-browser/island), a calm native desktop
browser built on CEF with a built-in AI agent. It is a static Next.js site (App Router,
`output: "export"`) styled with Tailwind CSS v4 and the Native look tokens from Island's
`DESIGN.md`, deployed to Vercel at <https://island.impelix.space>. GitHub Pages still serves a copy
at <https://island-browser.github.io/site> until the old address redirects.

No analytics, no trackers, no remote fonts or images: text uses the system font stack, like the
browser's Native look, and Geist Mono (for code) is self-hosted from the
[`geist`](https://www.npmjs.com/package/geist) package.

## Pages

| Route         | Content                                                                     |
| ------------- | --------------------------------------------------------------------------- |
| `/`           | Landing page: searchable workspace preview, Native mockup, features, research, agents, looks, keyboard, availability, coming next |
| `/docs/`      | Install and build, looks, tabs, reader and find, privacy and blocking, history, research, agents, shortcuts, updates |
| `/changelog/` | Rendered from the browser repo's `CHANGELOG.md` at build time               |
| `/download/`  | Per-platform archives from the latest GitHub release, with OS detection     |
| `/privacy/`   | The site, and what the browser sends and keeps                              |

## Guide workspace

The home page preview searches the titles, section names and summaries from the
published guide. Queries and open tabs stay in page memory. Planned articles
are excluded and each result links to its full page.

For a quick check, enter **research** and press Enter. Collapse and reopen
**Agent** in the sidebar (on mobile, open **Tabs** first). Close the new article,
choose **New tab**, search for **shortcuts**, and follow **Read full guide**.
The link should preserve the configured base path.

## Develop

Requires Node 22.18 or newer (`.nvmrc`).

```bash
npm ci
npm run dev          # http://localhost:3000
npm run lint
node --test scripts/guide-search.test.mjs
npm run check:tokens # CSS tokens vs. Island's DESIGN.md
npm run build        # static export into out/
```

To check the export under the GitHub Pages base path, build with it and serve `out/` mounted at
`/site`:

```bash
NEXT_PUBLIC_BASE_PATH=/site npm run build
mkdir -p /tmp/pages && rm -rf /tmp/pages/site && cp -r out /tmp/pages/site
python3 -m http.server 4200 --directory /tmp/pages   # open http://localhost:4200/site/
```

### Configuration

| Variable                | Default                                 | Purpose                                   |
| ----------------------- | --------------------------------------- | ----------------------------------------- |
| `NEXT_PUBLIC_BASE_PATH` | empty                                   | Path prefix; `/site` on Pages             |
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

**The browser repository is private for now**, so unauthenticated fetches return 404 and the build
uses the committed snapshot. To build from live data in CI, add a fine-grained personal access
token with read-only *Contents* access to `island-browser/island` as the repository secret
`ISLAND_READ_TOKEN`. Refresh the snapshot locally with `npm run fetch-data` and commit `data/`.

## Design tokens

`app/globals.css` declares the Native look colors (light, dark, and a no-JS dark fallback) and the
Graphite radii, spacing and motion as CSS variables. `npm run check:tokens` reads the fenced
`design-tokens-native` block (colors) and `design-tokens` block (the rest) from Island's
`DESIGN.md` (from `../island/DESIGN.md` if present, otherwise from the browser repo on GitHub with
`ISLAND_READ_TOKEN`) and fails with a per-token diff if anything drifted. In CI the check runs
only when the `ISLAND_READ_TOKEN` secret is set; without it the workflow skips it with a warning.
Pull requests run lint, the token check, and the build, but never deploy.

`designBranch` in `site.config.ts` names the browser branch the remote check reads DESIGN.md
from (`main`); the check prints a warning whenever it differs from `branch`.

## Deploy

Vercel builds `main` for <https://island.impelix.space> on every push and gives each pull request a
preview. It needs no environment variables: the site is served from the root and
`defaultSiteUrl` is the production address.

`.github/workflows/refresh-data.yml` runs every hour (minute 23) and on the `island-release`
dispatch. It fetches the release data and commits `data/` to `main` when something changed, and
Vercel builds that commit, so a new release reaches the site within about an hour. The build also
fetches the data itself and falls back to the committed snapshot when GitHub limits its requests.

### GitHub Pages copy

`.github/workflows/deploy.yml` lints, checks the tokens, builds with
`NEXT_PUBLIC_BASE_PATH=/site`, and deploys `out/` with GitHub Pages. It runs on every push to
`main`, daily at 06:17 UTC, on `workflow_dispatch`, and on a `repository_dispatch` event of type
`island-release`. An hourly scheduled run (minute 41) compares the newest release tag of the
browser repo with the live site's `/release.txt` and builds only when they differ, so a new
release reaches the site within an hour. On scheduled and dispatched runs a design-token drift is
reported (the step shows as failed) but does not block the deploy; pushes and pull requests still
fail on it.

For an update right after a release, the browser repo can send the dispatch itself (this needs a
token with access to this repository):

```bash
gh api repos/island-browser/site/dispatches -f event_type=island-release
```

One-time setup: in the repository settings, set **Pages → Source** to **GitHub Actions**, and add
the `ISLAND_READ_TOKEN` secret while the browser repo is private.

## License

MIT — see [LICENSE](LICENSE).
