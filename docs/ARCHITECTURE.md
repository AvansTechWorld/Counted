# Architecture

Counted is a small app on purpose: one screen of folders, one screen of items,
and a dialog that does the rest. This document describes how the pieces fit
together so a new maintainer can change something without reading every line.

## Files and responsibilities

| File | Responsibility | May touch the DOM? | May touch storage/network? |
| --- | --- | --- | --- |
| `index.html` | Static shell: header, `#home`, `#inv`, add bar, dialog host, file input | — | — |
| `assets/app.css` | Design tokens, components, responsive layout, motion | — | — |
| `assets/core.js` | `num`, `fmt`, `esc`, `cc`, `parse`, `parseCSV`, `csvQty` | no | no |
| `assets/app.js` | State, render, navigation, sheets, events, install prompt | yes | `localStorage`, service worker registration |
| `sw.js` | Offline shell cache | no | network (cache fill only) |

`core.js` is a plain script that also exports itself for Node
(`module.exports = CountedCore`), which is what makes `tests/core.test.js`
possible. `app.js` destructures the helpers it needs at the top.

## Data model

A single JSON object under the `counted.v1` key:

```json
{
  "folders": [{ "id": "a1b2c3", "name": "Store room", "col": 0 }],
  "items": [
    {
      "id": "x9y8z7",
      "fid": "a1b2c3",
      "name": "Chairs",
      "qty": 40,
      "note": "",
      "ok": true,
      "t": 1733500000000
    }
  ],
  "cur": "a1b2c3",
  "sort": "recent"
}
```

- `fid` is the folder an item belongs to; `cur` is the folder currently open
  (`null` means the folder home screen).
- `t` is the last-touched timestamp, used for the default "Recent" order.
- `sort` is `recent` or `az`, remembered between visits.
- `col` is an index into the folder accent palette, so a folder keeps its colour.

Items written by releases before the rename are read once from
`countit.v3`/`countit.v2`/`countit.v1` and then normalised by `migrate()`
(missing `fid`, `qty` from the old `exp` field, missing `note`/`ok`/`t`). Those
keys are never written again.

## Render cycle

There is no virtual DOM. Every state change calls `render()`, which:

1. toggles `#home` / `#inv` / the add bar / the back button,
2. rewrites the inner HTML of either `#home` (folder cards) or `#inv`
   (stats card, filter chips, item list),
3. focuses the quantity bump if an item id was passed in.

Re-rendering the list on each tap is cheap at the sizes this app targets
(hundreds of items) and removes a whole category of state-sync bugs. Item text
always goes through `esc()` before it reaches `innerHTML`, so a name containing
markup cannot inject anything.

## Navigation and the back button

The app uses the History API without touching the URL, so nothing reloads and
GitHub Pages never 404s on a deep link.

- `seedHistory()` runs at boot: `replaceState({v:'home'})`, then a pushed
  `{v:'folder',…}` entry when the app reopens inside a folder.
- `openFolder()` / `goHome()` push an entry (or `replaceState` when the caller
  is replacing the screen rather than stacking another one).
- `depth` counts the entries the app pushed.
- `popstate` closes an open sheet first, then restores the folder (or home)
  named in the event state, so hardware back, gesture back and the in-app back
  button all behave the same.
- `suppressPop` swallows the single `popstate` caused when the UI itself calls
  `history.back()` to close a sheet.
- Escape closes a sheet; tapping the backdrop calls `closeSheet()`.

## Sheets and undo

`sheet(html)` swaps the dialog content and pushes a history entry;
`closeSheet(silent)` closes it. `silent` is for the case where one screen
replaces another (for example, creating a folder from its sheet), where walking
back would undo two steps.

Destructive actions call `mark()` first, which snapshots items, folders and the
current folder; the toast's Undo button calls `restore()`. Only one level of
undo is kept — it is a safety net for a mis-tap, not a history.

## CSV format

Export writes `name,qty,note`, quoting a field only when it contains a quote,
comma or newline (`cc()`). Import is a small state machine that handles quoted
fields, doubled quotes, CRLF and blank trailing lines, and it accepts a quantity
column headed either `qty` or `quantity` — a blank cell in one does not shadow
the other.

## Offline strategy

`sw.js` caches the full shell on install and answers from the cache first, then
falls back to the network and fills the cache. A navigation that misses falls
back to `index.html`. `V` is the cache name and the only cache-busting
mechanism; `activate` deletes every other cache, so bumping `V` is the whole
release procedure for returning visitors.

Update flow for a user: they open the app, the new worker installs behind the
old one, and the next launch serves the new build. The app does not force a
reload mid-count, which matters when someone is holding a phone in one hand.

## Accessibility and input

- Every interactive element is a real `<button>`; the check box gets a 46px hit
  area via a `::before` overlay instead of padding, so the item name keeps its
  width.
- `:focus-visible` outlines use the accent token; Escape closes dialogs; the
  dialog is `aria-modal` and labelled.
- Hold-to-repeat on `+`/`−` is driven by pointer events, so it works for touch,
  pen and mouse; the keyboard path is the quantity dialog.
- Motion is disabled wholesale under `prefers-reduced-motion: reduce`, and
  `--ac`/`--acd` give the accent a darker, higher-contrast sibling in dark mode.
- Tap feedback uses `navigator.vibrate` where the browser supports it, and is
  silently skipped where it does not.

## Limits worth knowing

- `localStorage` is roughly 5 MB per origin — tens of thousands of items, far
  beyond a paper count — and is synchronous, which is why writes are batched
  into one `save()` per action rather than per keystroke.
- One device, one database. Multi-device use needs the JSON backup or a real
  backend, which is a different product decision (see the tech-stack report).
