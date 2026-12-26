# Island website (`island-browser/site`)

The product website for [Island](https://github.com/island-browser/island), a calm native desktop
browser built on CEF with a built-in AI agent. It is a static Next.js site (App Router,
`output: "export"`) styled with Tailwind CSS v4 and the Native look tokens from Island's
`DESIGN.md`, deployed to Vercel at <https://island.impelix.space>. The old address,
<https://island-browser.github.io/site>, redirects there.

No analytics, no trackers, no remote fonts or images: text uses the system font stack, like the
browser's Native look, and Geist Mono (for code) is self-hosted from the
[`geist`](https://www.npmjs.com/package/geist) package.

## Pages

| Route         | Content                                                                     |
| ------------- | --------------------------------------------------------------------------- |
| `/`           | Landing page: research question and sample plan, agent, spaces, privacy and availability |
| `/features/`  | Everything in the current release, and what is coming next |
| `/docs/`      | Install and build, looks, tabs, reader and find, privacy and blocking, history, research, agents, shortcuts, updates |
| `/changelog/` | Rendered from the browser repo's `CHANGELOG.md` at build time               |
| `/download/`  | Per-platform archives from the latest GitHub release, with OS detection     |
| `/privacy/`   | The site, and what the browser sends and keeps                              |

## Guide search

The field at the top of `/docs/` searches the titles, section names and summaries of the published
guide. Queries stay in page memory. Planned articles are excluded, and Enter opens the first result
with the configured base path kept.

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

`app/globals.css` declares the Native look colors (light, dark, and a no-JS dark fallback) and the
Graphite radii, spacing and motion as CSS variables. `npm run check:tokens` reads the fenced
`design-tokens-native` block (colors) and `design-tokens` block (the rest) from Island's
`DESIGN.md` (from `../island/DESIGN.md` if present, otherwise from the browser repo on GitHub with
`ISLAND_READ_TOKEN`) and fails with a per-token diff if anything drifted. In CI the check runs
only when the `ISLAND_READ_TOKEN` secret is set; without it the workflow skips it with a warning.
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
requests. The token check needs the `ISLAND_READ_TOKEN` secret and is skipped without it.

### Old address

`.github/workflows/pages-redirect.yml` publishes the pages written by
`scripts/build-pages-redirect.mjs` to GitHub Pages. Each sends visitors to the same path on
`defaultSiteUrl`. It runs when the script or the workflow changes; start it by hand after changing
`defaultSiteUrl`. Keep **Pages → Source** set to **GitHub Actions**.

## License

MIT — see [LICENSE](LICENSE).
