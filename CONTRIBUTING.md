# Contributing

## Setup

There is nothing to install. Node 20+ is only needed for the checks.

```bash
npm test
npm run serve     # http://localhost:8080
```

## Ground rules

1. **No dependencies and no build step.** If a change needs a bundler or a
   package, it is probably the wrong change for this app — raise it first.
2. **Bump the cache version.** Any change to a cached file (`index.html`,
   `assets/*`, `manifest.json`) needs `V` in `sw.js` incremented, or returning
   visitors keep the old build.
3. **Keep helpers pure.** Anything that does not touch the DOM belongs in
   `assets/core.js` with a test in `tests/core.test.js`.
4. **Escape anything from a user.** Item names, notes and folder names go
   through `esc()` before they reach `innerHTML`.
5. **No new origins.** The app must work with no network at runtime; do not pull
   in a font, a script or an image from another domain.

## Before you push

```bash
npm run check && npm test
```

CI runs the same two commands on every pull request.

For anything that changes what a user sees or does, also walk the manual pass in
[docs/TESTING.md](docs/TESTING.md) — at minimum the first-run, quick-add,
counting, back-button and width rows.

## Code style

- Two-space indent, semicolons, single quotes in JavaScript.
- Files are hand-formatted: no formatter is enforced, so keep diffs small and
  follow the surrounding line.
- The CSS is intentionally compact, one rule per line, grouped by component with
  `/* ---------- section ---------- */` headers.
- Commit messages describe the user-visible effect first, then the detail. One
  logical change per commit.

## Data compatibility

`counted.v1` is the live storage key. Never change its shape without a migration
in `migrate()` in `assets/app.js`; a user's count is not recoverable if it is
dropped. The keys read from releases before the rename (`countit.v3` and older)
are read once and must keep being read.

If you need a schema change that cannot be migrated in place, bump the key to
`counted.v2`, read the old key once, and keep the old key documented in
`LEGACY`.
