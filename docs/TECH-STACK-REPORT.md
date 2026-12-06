# Technical decisions

Why Counted is built the way it is, what was rejected, and what would have to
change for those decisions to stop being right. Written for a client handover:
the point is that the maintenance cost is visible before anyone signs.

## The constraint that shaped everything

The person counting is standing in a stock room, holding a phone, often with no
signal, and needs the answer in seconds. That gives three hard requirements:

1. **It must work offline**, including on a cold start.
2. **It must open fast** on a mid-range phone — under a second, ideally.
3. **It must cost nothing to run**, because a stock take is seasonal and nobody
   wants a server bill for eleven months of the year.

Everything below follows from those three, plus one commercial requirement: the
client must be able to take the code to another developer without a rebuild
project.

## Decision 1 — static site, no server

**Chosen:** plain files served over HTTPS, deployed by GitHub Pages.

**Rejected:** a hosted app with a database and login (Node/Next.js, Rails,
Django). That would add accounts, password resets, a database to back up, a
server to patch and a monthly bill, to deliver a screen that needs to work
without a network anyway. Offline support would then mean writing a sync engine
on top — the hardest part of the product — for a workflow that is inherently
per-device: one person counts one room.

**Cost accepted:** no sync between devices. The JSON backup is the transfer
mechanism. If the client later wants "count on two phones and merge", that is a
new decision (see *When to revisit*), not a tweak.

## Decision 2 — vanilla JavaScript, no framework

**Chosen:** ~140 lines of DOM code, `document.querySelector`, template strings
and one delegated click listener.

**Rejected:** React/Vue/Svelte. The whole UI is two lists, five dialogs and a
filter row. A framework would add a build step, a dependency tree, a supply-chain
surface and a 40 KB runtime download, and would still need the same care around
offline caching. At this size, the framework is more code to read than the app.

**Evidence in the code:** there is no state library because `render()` rebuilds
the visible screen from `db`, and `db` is one object. There is no router because
there are two screens and the History API covers them in 15 lines.

**Cost accepted:** re-rendering the list on every tap is O(items in the folder).
Measured fine at a few hundred items; at several thousand, the list should be
virtualised or diffed. That is a contained change inside `rInv()`.

## Decision 3 — `localStorage`, not IndexedDB or a cloud database

**Chosen:** one JSON object under `counted.v1`, read once at boot, written on
each action.

**Rejected:** IndexedDB (async, schema migrations, more code for a payload
measured in kilobytes), a cloud database (see decision 1), and file-system
access (not available to a web app in a way that survives a reload).

`localStorage` is synchronous, which is normally a criticism — here it makes
`save()` a one-liner and the app cannot half-write a count. The 5 MB ceiling is
far above the realistic dataset: 10,000 items is roughly 1 MB.

**Cost accepted:** no multi-tab coordination beyond last-write-wins, and data is
tied to the browser profile. Documented in the README under *Your data*.

## Decision 4 — no build step, no dependencies

**Chosen:** files ship as they are written. `package.json` exists only to give
`npm test` and `npm run serve` a home; it has no dependencies and no lockfile.

**Why it matters commercially:** the client can open the deployed files, edit a
string and push. There is no toolchain to install, no version to pin, and no
"works on my machine". Security review is a page of code, and a compromised npm
package cannot reach production because there are none.

**Cost accepted:** no bundling, no minification, no type checking. Source maps
are unnecessary because the source *is* the artefact. A future 3,000-line app
would outgrow this; the current one is about 300 lines of logic.

## Decision 5 — this folder structure

```
index.html      one job: markup and the order scripts load in
assets/         everything else the browser downloads, by kind
tests/          runs in Node, mirrors the shipped files
docs/           the reasoning a new maintainer needs
.github/        two workflows: check, deploy
icons/          binary assets, separate from code
```

Rules behind it:

- **Root holds entry points only.** `index.html` is what a host serves;
  `manifest.json` and `sw.js` have to sit at the root because their *scope* is
  the root. Everything else is under a folder that says what it is.
- **`assets/core.js` split from `assets/app.js`.** This is the one structural
  decision that pays for itself immediately: the parsing rules (the part most
  likely to be wrong for a client's product names) became unit-testable without
  a DOM, a browser or a dependency. Before the split, `parse()`, `parseCSV()` and
  `esc()` were untestable in practice.
- **`docs/` rather than a wiki.** Documentation travels with the commit that
  changes behaviour and cannot drift into a stale space.
- **`tests/` mirrors the artefacts, not the internals.** `site.test.js` asserts
  that every referenced file exists, that the manifest is installable and that
  the service worker's cache list is real. That is the class of bug that actually
  breaks a static deploy: a rename that misses a reference.

**Rejected:** a `src/` + `dist/` split. It implies a compile step and a build
directory to keep out of git, and buys nothing when the source is already what
the browser runs.

## Decision 6 — theme, without a theme setting

The interface ships one palette: warm paper, near-black ink, safety orange. It
follows `prefers-color-scheme` for dark mode, and includes a reduced-motion mode
driven by `prefers-reduced-motion`. There is no accent picker, no density switch
and no settings screen; those were built, shipped, and then removed.

The reasoning: a stock-take app is used by a team, occasionally, on shared
devices. Every appearance option is another state combination to test, another
way for a screenshot in a training note to be wrong, and another thing for a
half-trained user to change by accident. The device already knows whether it is
light or dark; the app does not need to be asked. Colours that must not regress
live in CSS custom properties, so a client who wants their brand accent changes
one token (`--ac` / `--acd`) instead of a stored per-user preference.

## Decision 7 — testing

- **Unit tests** (`tests/core.test.js`) cover item parsing, CSV parsing and
  escaping with the cases that have caused real bugs: `9V battery` is a name,
  `Chairs 12` is a count, a quoted comma survives a CSV round trip.
- **Structural tests** (`tests/site.test.js`) cover the deploy contract: files
  exist, the manifest is installable, the cache list is real, the shell has no
  inline styles or scripts, and no dead customisation code ships.
- **A manual pass** (`docs/TESTING.md`) covers what a Node test cannot see:
  layout at three widths, the phone back gesture, and a real install.

The honest limit: there is no end-to-end browser test in CI, because that means
a browser download in the pipeline and a dependency tree in a project whose main
selling point is having neither. The trade is a documented manual pass per
release. If this app grows screens or gains a backend, add Playwright — the
decision flips at that point.

## Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| User clears site data and loses a count | Undo on erase, JSON backup + restore, README warning before handover |
| Service worker serves a stale build | Cache version constant, bumped per release, asserted by tests |
| A rename misses a reference | `site.test.js` checks every `href`/`src` and every cached path exists |
| `localStorage` unavailable (private mode, locked profiles) | Reads and writes are wrapped; the app runs in memory for that session |
| Long item lists slow to tap | Re-render cost is linear and measured in single-digit ms at a few hundred items; virtualising `rInv()` is the escape hatch |
| Single vendor for hosting | Static output: moving hosts is a copy, not a port |

## When to revisit

| Trigger | What changes |
| --- | --- |
| Two people must count the same stock and merge | Backend, identity and conflict resolution — the largest change in this list |
| Counts must be shared with head office on a schedule | API + a server-side report; the app keeps local-first writes |
| Stock per item exceeds ~2,000 | Virtualise the list in `rInv()` |
| More screens (suppliers, purchase orders) | Split `app.js` per screen; consider a router; add Playwright |
| Client wants their brand colours | Change `--ac` and `--acd` in `assets/app.css`; nothing else moves |

## Summary

The stack is the smallest thing that satisfies the three hard requirements, and
each part is replaceable in isolation: the storage layer is one function, the
rendering layer is one function per screen, the parsing rules are already
isolated and tested, and the deployment is a branch push. That is what makes
this handover safe: a new developer can read every line in an afternoon and
change any one layer without touching the rest.
