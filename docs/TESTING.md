# Testing

## Automated

```bash
npm run check   # node --check on core.js, app.js and sw.js
npm test        # node --test — 17 tests, no dependencies, Node 20+
```

`tests/core.test.js` covers the pure helpers: quantity parsing, CSV parsing,
CSV quoting and HTML escaping. These are the rules most likely to surprise
someone — `9V battery` must stay a name, `Chairs 12` must become a count, and a
note containing a comma must survive an export/import round trip.

`tests/site.test.js` covers the deploy contract:

- every file the app needs is present;
- every `href`/`src` in `index.html` resolves, and there are no inline styles or
  scripts;
- the manifest is installable (name, icons at 192 and 512, a maskable icon);
- every path in the service worker's cache list exists on disk;
- the removed appearance settings leave no code or CSS behind;
- nothing loads from a third-party origin.

CI runs both on every push and pull request (`.github/workflows/ci.yml`).

## Manual pass before a release

Run `npm run serve`, open <http://localhost:8080>, and clear site data first so
you are testing a cold start.

| Area | Steps |
| --- | --- |
| First run | Empty state shows "Make your first folder"; create one, the app opens it |
| Quick add | `Chairs 12` → Chairs, 12 · `9V battery` → name kept, 1 |
| Counting | `+`/`−` change by one; hold `+` to run; tapping the number opens the quantity dialog with +1/+5/+10/+50 |
| Checking | Tick an item: row highlights, progress bar and "x of y checked" update |
| Filters | All / To check / Checked / Out of stock, and search by name and note |
| Sort | Toggle Sort: Recent ↔ A–Z, reload, the choice is remembered |
| Edit | Rename, change quantity, add a note, move the item to another folder |
| Bulk add | One line per item; an existing name adds to its quantity |
| CSV | Export a folder, open in a spreadsheet, edit, re-import; quoted commas and notes survive |
| Backup | Backup all → erase everything → restore the file; folders, items, ticks and notes return |
| Undo | Delete an item, tap Undo; the item is back |
| Back button | Android hardware back / iOS edge swipe: folder → home, sheet closes and stays in the folder |
| Offline | Load once, go offline, reload: the app opens and counts |
| Install | Add to home screen from the browser menu; the installed app opens standalone |
| Themes | Toggle the OS dark mode; the app follows with contrast intact |
| Reduced motion | Enable the OS reduced-motion setting; view changes stop animating |
| Widths | 320, 390, 768 and 1440 px: nothing clipped, no horizontal scroll, tap targets ≥ 44 px |
| Storage | Reload after counting: numbers and layout state are exactly as left |

## Known gaps

- No end-to-end browser automation in CI. The trade-off is documented in
  [TECH-STACK-REPORT.md](TECH-STACK-REPORT.md#decision-7--testing); the manual
  table above is the substitute.
- Real-device install and iOS edge-swipe behaviour must be checked on a physical
  phone; a desktop browser only approximates it.
- Very large counts (thousands of items) are not benchmarked. The re-render is
  linear in the visible folder, so this is the first thing to measure if a
  client reports sluggishness.
- Screen-reader passes are done by hand when the dialog markup changes; there is
  no automated accessibility gate.
