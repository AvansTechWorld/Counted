# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] — 2026-12-06

First release prepared for handover.

### Added

- `docs/ARCHITECTURE.md`, `docs/TECH-STACK-REPORT.md` and `docs/TESTING.md` so
  the reasoning and the release checklist travel with the code.
- Automated tests: unit tests for parsing, CSV and escaping, plus structural
  tests for the shell, manifest and offline cache (`npm test`).
- `Checks` workflow that runs the syntax check and the test suite on every push
  and pull request.
- README, CONTRIBUTING, CHANGELOG, MIT licence, `.editorconfig` and
  `.gitattributes`.
- One-time migration from the storage keys used before the rename, so existing
  counts survive the upgrade.

### Changed

- `index.html` is now a markup shell; styles moved to `assets/app.css` and
  behaviour to `assets/app.js`, with the unit-testable helpers split out into
  `assets/core.js`.
- The offline cache name is `counted-v1` and covers the new file layout.
- Backup and export files are named `counted…` instead of `count-it…`.

### Removed

- The Style sheet and everything behind it: accent colours, row density, text
  size, the vibration toggle and the stored `ui` preferences. The interface now
  follows the device's light or dark theme, so there is no appearance setting to
  get wrong.

## [0.9.0] — 2026-12-06

### Added

- Hardware and gesture back navigation through the History API: back closes a
  sheet, then leaves a folder, then leaves the app, without reloading.
- Style sheet (accent colour, theme, row height, text size, vibration) and a
  remembered sort order.

### Changed

- Redesigned in a ledger style — warm paper, near-black ink, safety orange — with
  a tally-mark logo, and renamed from *Count It* to *Counted*.

## [0.8.0] — 2026-12-05

### Added

- Bulk add, CSV import/export, JSON backup and restore, sample items.
- Hold-to-repeat on the quantity steppers, filters and search.
- Responsive layouts for phones, tablets and desktop, plus PWA install support.

## [0.7.0] — 2026-12-05

### Fixed

- Item parsing no longer eats leading numbers in names such as `9V battery`.
- Dark-mode contrast on the quantity control.
- CSV import no longer blanks a quantity when one of two quantity columns is empty.
- Viewport handling on notched phones.

[1.0.0]: https://github.com/AvansTechWorld/Counted/commits/main
