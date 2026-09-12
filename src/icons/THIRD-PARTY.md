# Third-party icons

The thirteen SVG files in this directory are a vendored subset of **Fluent UI System Icons**
by Microsoft, copied unchanged from the npm package `@fluentui/svg-icons` **1.1.339**.

Copying beats depending on the package: the set changes about once a year, the build must not
need the registry to be reachable, and `postcss-inline-svg` inlines these files into the shipped
stylesheet anyway. There is no build-time or runtime dependency on `@fluentui/svg-icons`.

- Upstream: https://github.com/microsoft/fluentui-system-icons
- License: MIT

Every file is the **24 px regular** drawing. Fluent draws 16, 20 and 24 px separately rather than
scaling one master, and 24 is the middle one — it holds up both scaled down to the tree icons and
up to the header buttons. Regular over filled: the outline weight matches the rest of the chrome
and reads correctly once the icon is a mask tinted by a single token.

The files carry no `fill` attribute. They are used as `mask-image`, so the colour comes from
`--dsr-icon-color` and never from the file. Re-adding a `fill` would silently break theme
overrides, which is the whole point of tinting them through a token.

| File in this directory | Upstream file                         |
| ---------------------- | ------------------------------------- |
| `arrow.svg`            | `chevron_right_24_regular.svg`        |
| `copy.svg`             | `copy_24_regular.svg`                 |
| `delete.svg`           | `delete_24_regular.svg`               |
| `file.svg`             | `document_24_regular.svg`             |
| `folder.svg`           | `folder_24_regular.svg`               |
| `list.svg`             | `text_bullet_list_ltr_24_regular.svg` |
| `move.svg`             | `folder_arrow_right_24_regular.svg`   |
| `new-folder.svg`       | `folder_add_24_regular.svg`           |
| `reload.svg`           | `arrow_sync_24_regular.svg`           |
| `rename.svg`           | `rename_24_regular.svg`               |
| `search.svg`           | `search_24_regular.svg`               |
| `tiles.svg`            | `grid_24_regular.svg`                 |
| `upload.svg`           | `arrow_upload_24_regular.svg`         |

## MIT License

Copyright (c) 2020 Microsoft Corporation

Permission is hereby granted, free of charge, to any person obtaining a copy of this software
and associated documentation files (the "Software"), to deal in the Software without restriction,
including without limitation the rights to use, copy, modify, merge, publish, distribute,
sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or
substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING
BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
