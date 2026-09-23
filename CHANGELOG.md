# Changelog

Notable changes per release. Versioning follows [semver](https://semver.org/); what counts as a
breaking change for CSS token and class names is stated in [README](README.md#how-these-names-may-change).

## [1.0.1] — 2026-09-23

### Fixed

- **Selecting a file no longer empties an embedded manager.** In `mode: "iframe"` the select button
  and a double click on a file called `close()`, so the host page was left with a blank
  iframe after every `onSelectFile` — for example after opening the selected file in a new tab. The
  manager now stays open; closing it remains the host page's call through `close()`. `mode: "window"`
  still closes its popup after a selection. As a consequence, `onClose` no longer fires after a
  selection in `mode: "iframe"` — a host page that hid its own dialog there should do so in
  `onSelectFile`.

## [1.0.0] — 2026-09-13

Appearance becomes a public interface: the manager imitates the host operating system by default
and can be restyled with your own CSS without forking the shipped stylesheet. The package gains a
declared surface — a single entry point, published types and a constructor that does nothing but
validate.

### Breaking

- **Every request carries the header `X-Dosiero-Protocol`**, and a connector from 1.0 on refuses one
  without it. It is what makes a browser preflight a request from another origin, which is what stops
  a page on someone else's site from reaching the endpoint through a plain form. The value is the
  protocol version, not a secret. Nothing has to be configured; an older connector that ignores
  unknown headers keeps working, one that validates them does not.
- **No Close button in `mode: "iframe"`.** An embedded manager has no window to close, so the
  button only ever left an empty rectangle on the host page. The page that embeds it decides how the
  user backs out and calls the new public `close()` to do it — which empties the iframe, releases the
  listeners and invokes `onClose`. A popup page that embeds the manager in an iframe, such as
  CKEditor's file browser, owns its window and puts its own Cancel there.
- **`withCredentials` is a new option** for an endpoint on another origin. Off by default, because a
  browser attaches neither cookies nor basic auth to a cross-origin request without it — and the
  connector then has to name that origin in return.
- **Constructing no longer opens the manager.** `new Dosiero(options)` validates the configuration
  and returns; `open()` builds the document, renders the UI and loads the storages. Every existing
  page needs `new Dosiero({…}).open()`. The reason is `mode: "window"`: `window.open()` from a
  constructor reached after `await import(…)` is blocked as not being a reaction to a user gesture,
  which made lazy loading impossible. `open()` is idempotent — on an instance that is already open
  it only brings its window forward — and after `destroy()`, or after the user closed the popup
  with the window controls, the same instance opens again.
- **`dist/` is no longer importable.** An `exports` map publishes one entry point plus
  `@zdenekgebauer/dosiero/themes/*.css`; deep imports such as `@zdenekgebauer/dosiero/dist/…` now
  fail with `ERR_PACKAGE_PATH_NOT_EXPORTED`.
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

- `close()` is public. It was the private handler behind the Close button; an embedded manager no
  longer has that button, so the host page needs a way to say the same thing.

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
- **TypeScript declarations are published.** `Dosiero`, `FileData`, `ConfigInterface` and
  `TranslationInterface` are exported from one entry point and typed from the sources, so a
  consumer no longer needs a hand-written `.d.ts`.
- The shipped theme resolves itself from the location the library was loaded from — `import.meta.url`
  in ESM, `document.currentScript.src` in UMD — so `node_modules`, a CDN and a hand-copied `dist/`
  all work without configuration. `assetsUrl` remains for bundled builds, where that base no longer
  points next to `themes/`.
- `LICENSE` and `THIRD-PARTY.md` ship with the package, and the built CSS carries a preserved
  banner naming the MIT notice for the vendored icons.
- **Language files.** `cs`, `de`, `en`, `eo`, `pl` and `sk` ship as JSON under
  `@zdenekgebauer/dosiero/langs/`. Import one with a bundler, or fetch it through the new static
  `Dosiero.loadLanguage(name)`, which resolves it next to the package's own files and caches each
  url. Await it **before** constructing — `open()` stays synchronous so a popup is still attributed
  to the click that asked for it. Anything a language leaves out keeps English.
- **`TranslationInterface` names its keys.** It was `[key: string]: string`, so a typo silently did
  nothing; it is now `Partial<>` over the real set and a wrong key fails to compile. Unknown keys are
  still ignored at runtime, for consumers in plain JavaScript.
- **Upload limits are shown and enforced before sending.** The connector reports, per storage, the
  maximum file size and the accepted extensions; the upload dialog states both and marks a file that
  cannot pass as rejected instead of transferring it. A connector that reports neither is treated as
  stating no limit, so an older server keeps working. The server checks every upload regardless —
  this only saves the transfer.
- `destroy()` releases every listener the instance put on its document. `onClose()` calls it, so
  integrators rarely need to; it is public and idempotent for the cases where they do.

### Fixed

- **An upload reported success as soon as the body was on the wire.** The promise resolved and
  `UPLOAD_END` fired from `xhr.upload.onload`, which says the data was sent and nothing about it
  having been stored — so every refusal the server answered with, from a wrong type to a full disk,
  reached the user as a completed upload, and the file list reloaded before the file existed. The
  outcome now comes from the response: transfer progress stays on `xhr.upload`, the result does not.
- **Cancelling an upload did nothing.** The buttons sent the whole `Upload` object where
  `uploadAbort()` looks up a map keyed by the upload id, so nothing matched and the transfer ran on
  while the dialog said it had been cancelled. The payload of every upload event is now the same
  `{upload: …}` envelope. A cancelled upload also settles its promise and releases the map entry,
  and closing the manager aborts whatever is still running instead of leaving it to finish into a
  document nobody listens on.
- **A slow answer for the previous folder could overwrite the folder being shown.** Listings carried
  no identity, so of two requests the one that answered last won regardless of which was asked for
  last — leaving folder A on screen while the manager stood in folder B, with the next operation
  aimed at a name that is not in B. A listing that is no longer the current one is now dropped.
- **`xhr.timeout` was never set**, so the `ontimeout` handler registered by all eight methods was
  unreachable and an unanswered request hung with no feedback. The limit defaults to 30 seconds and
  the constructor takes another. A request that never got an answer at all (`status === 0`) is
  reported as a failed connection instead of "invalid response from server", which used to point at
  the server rather than the network.
- **An endpoint with a query string of its own was broken.** The action was appended with a bare
  `?`, so `/api?tenant=1` became `/api?tenant=1?action=files` and `action` was never a parameter.
  Urls are built through `URL` and `searchParams`; a fragment is dropped, since it is not sent.
- **A response of the right syntax but the wrong shape left the request pending forever.** The
  conversions assume arrays, and the `TypeError` they threw escaped the promise executor, so
  `{"files":{}}` never settled. The shape is validated before conversion.
- **Storage names were pasted straight into CSS selectors**, so a storage named `Team "A"` broke the
  folder tree — names come from the server configuration and are held to none of the rules new items
  are validated against. The dataset is compared as a value instead.

- **The Copy and Move dialog no longer offers a folder tree from when the manager opened.** Any
  mutation that changed the tree sends back the storage it touched, and the folder pane redrew
  itself from it — but the manager kept its original copy, which is what the dialog reads. Renaming
  a folder and then copying into it therefore failed with `not found path`.
- **The Copy and Move dialog offers only the storage being browsed.** Transfers between two storages
  are refused by the server, so offering the others meant the user picked a target that could only
  fail, and found out from an error dialog afterwards.
- The date column in the file list no longer wraps and overlap rows in locales with longer date
  formats (en-US in Firefox, for example).
- Every second row of the file list stays unmarked when selected. In list mode the zebra stripe is
  `.dsr-files-list .dsr-file:nth-child(even)`, which outweighs `.dsr-file.dsr-selected`, so the
  selection colour never reached an even row — invisible in the Windows and Linux palettes, where
  the stripe is transparent, and the wrong colour in the macOS one. It showed up most with Ctrl and
  Shift multi-selection, where half the selected rows looked unselected. The stripe now steps aside
  for a selected or hovered row instead of the selection outweighing it, so
  `.dsr-file.dsr-selected` stays overridable at its own specificity.
- Double-clicking a folder in the file list opens it again outside the storage root. The path was
  concatenated without a separator, so inside `documents` a folder `photos` was requested as
  `documentsphotos` and the server answered `not found path`. It worked in the root, where the
  current path is empty — which is why nothing caught it, the test's own expectation repeated the
  broken concatenation.
- The header no longer overflows in narrow embeds: the button groups give way instead.
- Toolbar labels no longer run across the neighbouring button in languages whose words are longer
  than the English ones the button width was chosen for. The label font is slightly smaller (75 %
  of the base instead of 87 %, the largest size at which no shipped translation has to break
  mid-word), long words may break anywhere, and anything that still does not fit is clipped by the
  button rather than painted outside it.
- All appearance options are evaluated per instance, so two managers on one page cannot affect
  each other's look.
- Reopening the manager over the same iframe no longer doubles up. Closing it swaps the `<html>`
  element but not the `Document`, so the listeners survived and a second instance handled every
  event twice — two redraws and two requests per action. This is the normal case for TinyMCE,
  whose `file_picker_callback` constructs a manager on every click.
- The upload dialog no longer leaks four listeners per upload: it is created anew each time, and
  closing it only removed its DOM node.
- Every element is now created with the manager's own `document`. Nodes built with the host page's
  `document` worked because the DOM adopts on insertion, but it obscured which instance owned what
  — and in popup mode it meant handing nodes across browsing contexts.

### Development

- `demo/endpoint.php` and `demo/start_server.bat` are gone. A Vite plugin (`demo/endpoint.mts`)
  serves the whole `action` protocol over an in-memory tree, so `npm start` alone is enough — and
  unlike the PHP stub it implements `rename`, `copy`, `move` and `files-reload`.
- `demo/themes.html` shows the `os` × `colorScheme` matrix plus an instance restyled through
  `styles`.
- `npm run test:consumer` exercises the packed tarball the way a consumer would — Node without a
  DOM, the published types, a Vite build and two browser pages — and `npm run test:consumer:self`
  runs it over a deliberately broken package to prove the suite would notice. It strips the
  inherited `npm_config_*` environment before installing: started through `npm run`, the nested
  install would otherwise take `npm_config_local_prefix` — this project — as its target instead of
  the consumer directory.
