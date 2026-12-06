# Counted

An offline stock-take app for phones, tablets and desktop. Count stock folder by
folder, check items off as you go, and export or back up the result — with no
account, no server and no signal required.

**[Open the app →](https://avanstechworld.github.io/Counted/)**

<table>
  <tr>
    <td><img src="docs/screenshots/home-phone.png" width="260" alt="Folder home screen on a phone"></td>
    <td><img src="docs/screenshots/count-phone.png" width="260" alt="Counting a folder, with checked items and the add bar"></td>
    <td><img src="docs/screenshots/dark-desktop.png" width="520" alt="The same folder on a desktop in dark mode"></td>
  </tr>
</table>

## What it does

- **Folders as stock areas.** Store room, kitchen, office, workshop — each with
  its own count, kept separate.
- **Fast counting.** Type `Chairs 12` and tap Add; the app reads the name and
  the quantity. Hold `+` or `−` to run up a long count.
- **Check items off** and watch a progress bar fill, so someone can see what is
  left at a glance.
- **Filters and search** for *to check*, *checked*, *out of stock* and free-text
  matches on names and notes.
- **CSV in and out**, plus a full JSON backup and restore.
- **Works offline** once opened, and installs to the home screen as a PWA.
- **Undo** on every destructive action, including a full erase.
- Follows the device's light or dark theme; no settings to get wrong.

## Run it locally

There is nothing to install and nothing to build.

```bash
npm run serve      # or: python3 -m http.server 8080
```

Then open <http://localhost:8080>. A server is required rather than opening the
file directly, because service workers and the web app manifest need `http://`.

Run the checks with:

```bash
npm run check      # syntax check for every script
npm test           # unit + structural tests (Node 20+, no dependencies)
```

## Project layout

```
index.html              markup shell: header, screens, dialog and file input
assets/app.css          the whole visual system (tokens, layout, breakpoints)
assets/core.js          pure helpers: parsing, formatting, CSV, escaping
assets/app.js           state, rendering, navigation, sheets and events
manifest.json           PWA metadata and icons
sw.js                   offline cache for the app shell
icons/                  app icons (192, 512, maskable)
tests/                  Node test runner suites, no dependencies
docs/                   architecture, testing and tech-stack decisions
.github/workflows/      Checks (tests) and Deploy (GitHub Pages)
```

`core.js` is deliberately DOM-free so the parsing rules can be unit tested in
Node; `app.js` never talks to the network and never touches storage outside the
`save()` helper.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the data model and control
flow, and [docs/TECH-STACK-REPORT.md](docs/TECH-STACK-REPORT.md) for why the
stack and this layout were chosen.

## Your data

Everything lives in this browser's `localStorage` under the key `counted.v1`.
Nothing is uploaded, and there is no analytics, no cookie and no third-party
script. Because of that:

- Clearing site data, or "Erase everything", removes the count for good —
  **take a backup** from Menu → Backup all before handing a device over.
- Data does not sync between devices. Move it with the JSON backup.

## Deploying

The site is static, so publishing is a branch push. `main` is deployed to GitHub
Pages by `.github/workflows/static.yml`; there is no build step and no secrets.
Any static host works the same way — Netlify, Cloudflare Pages or an S3 bucket.

When you change any file that is cached, bump `V` in `sw.js` (for example
`counted-v1` → `counted-v2`). Without that, returning visitors keep the old copy
until their cache expires. `npm test` fails if the cached shell references a
file that no longer exists.

## Documentation

| Document | What is in it |
| --- | --- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Data model, screens, back-button behaviour, offline strategy |
| [docs/TECH-STACK-REPORT.md](docs/TECH-STACK-REPORT.md) | Why this stack, this layout and these trade-offs |
| [docs/TESTING.md](docs/TESTING.md) | What is automated, and the manual pass before a release |
| [CHANGELOG.md](CHANGELOG.md) | Release history |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Conventions and the rule for shipping a change |

## License

MIT — see [LICENSE](LICENSE).
