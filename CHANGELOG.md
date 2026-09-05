# Changelog

Notable changes per release. Versioning follows [semver](https://semver.org/); what counts as a
breaking change for CSS token and class names is stated in [README](README.md#how-these-names-may-change).

## [Unreleased] — 1.0.0

Appearance becomes a public interface: the manager imitates the host operating system by default
and can be restyled with your own CSS without forking the shipped stylesheet.

### Breaking

- **CSS class names renamed.** All classes now carry a `dsr-` prefix and follow kebab-case without
  BEM `__`: `file__name` → `dsr-file-name`, `ico-folder` → `dsr-icon-folder`, `item`/`name`/`bullet`
  in the folder tree → `dsr-tree-item`/`dsr-tree-item-name`/`dsr-tree-item-bullet`, and states are
  separate prefixed classes (`dsr-selected`, `dsr-active`, `dsr-collapsed`, `dsr-has-children`).
  The full list is in the README.
- **CSS custom properties renamed.** `--background` → `--dsr-background` and so on for all 58
  public tokens. Tokens named `--dsr-sys-*` are internal and not part of the contract.
- **The two themes became one.** `themes/default.min.css` and `themes/macos.min.css` are replaced
  by a single `themes/default.min.css` carrying the token sets for every system; the set is chosen
  at runtime from `data-os`. Choosing a stylesheet per operating system is no longer necessary or
  possible.
- **Icons replaced.** The two hand-drawn sets in `src/icons/{win,mac}` are replaced by a single
  vendored subset of [Fluent UI System Icons](https://github.com/microsoft/fluentui-system-icons)
  (MIT). They are inserted as `mask-image` and tinted by `--dsr-icon-color`, so an override of the
  colour tokens now reaches the icons too — previously the colour was baked into the image.
- **The mode buttons lost their classes.** `.list` and `.tiles` on the header buttons are gone;
  style them through `[data-action="list"]` / `[data-action="tiles"]`, which they already carried.
- **The search icon moved** after the input in the DOM. macOS still shows it before the field,
  through `order` in the token layer rather than a different element order.

### Added

- `os` — `auto` (default), `win`, `mac`, `linux`. Overrides the detected system. The detected or
  forced value is written to the manager's root element as `data-os`.
- `colorScheme` — `auto` (default), `light`, `dark`. Needed inside an iframe, where
  `prefers-color-scheme` reports the operating system rather than the host page. Written as
  `data-color-scheme`.
- `styles` — CSS text, one string or an array, inserted after everything the library ships.
- `stylesheets` — stylesheet urls, inserted after the theme and before `styles`.
- `assetsUrl` — base the shipped theme is resolved against, for deployments where `dist/` does not
  sit next to the page.
- A neutral token set for Linux and anything unrecognised.
- Colour tokens fall back to CSS Color 4 system keywords where measurement showed the browser's
  palette matches the real system — form fields, text, disabled text — and `forced-colors` support
  so the manager stays usable in high contrast.
- `--dsr-icon-color-folder`, so folder icons can keep the yellow (Windows) or blue (macOS) of the
  system file manager, and `--dsr-selection-border-radius`.
- Every icon is a token (`--dsr-icon-folder`, …), so one drawing can be swapped without forking.
- `npm run docs:css` regenerates the token and class reference in the README from the sources;
  `-- --check` fails when it is stale.

### Fixed

- The date column in the file list no longer wraps and overlap rows in locales with longer date
  formats (en-US in Firefox, for example).
- The header no longer overflows in narrow embeds: the button groups give way instead.
- All appearance options are evaluated per instance, so two managers on one page cannot affect
  each other's look.

### Development

- `demo/endpoint.php` and `demo/start_server.bat` are gone. A Vite plugin (`demo/endpoint.mts`)
  serves the whole `action` protocol over an in-memory tree, so `npm start` alone is enough — and
  unlike the PHP stub it implements `rename`, `copy`, `move` and `files-reload`.
- `demo/themes.html` shows the `os` × `colorScheme` matrix plus an instance restyled through
  `styles`.
