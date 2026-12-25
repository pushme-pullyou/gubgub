# GubGub: rules for AI agents

GubGub is a site for one GitHub account, a user or an organization: who they are, what they have, and what they have been working on, with every file a click away. Each account has its own, at `name.github.io`. **[SPEC.md](SPEC.md) is the authority.** Read it before changing anything, and use the words in its Lexicon.

## Hard rules

- **Edit `src/`, never a built page.** `app/index.html` is built from `src/` by `assemble.ps1`, and every test run rebuilds it. Commit it with the `src/` change that produced it.
- **The top folder's `index.html` is a TooToo install** that shows this repo's files. Only its config block is ours; TooToo's `update` command moves it to a new release.
- **Never change a folder in `releases/`.** People's copies come from there. A mistake is fixed in the next release.
- **Don't edit `src/shared/`.** Those files are copied unchanged from TooToo. Fix them in `pushme-pullyou/tootoo`, then copy them over ([src/shared/README.md](src/shared/README.md)). `run-tests.ps1` lists any that differ.
- **GubGub is not a TooToo install,** although `src/settings.js` sets `window.TOOTOO_CONFIG` for the shared files. Its own settings are in the `GUBGUB-CONFIG` block. Never run TooToo's `update` command on it.
- **Vanilla only.** HTML, CSS and ES2020+ JavaScript as classic `<script src>` files: no `import` / `export`, frameworks, Node, npm or Python. It must work from `file://` and from GitHub Pages.
- **Functional style.** `const` (`let` only when reassigned) and arrow functions. No `var`, classes or `this`. Each file defines one namespace object.
- **Beginner-readable.** Plain names, short functions, and a one-line comment for any rule that isn't obvious.
- **Size budget:** about 300 lines per file, and about 1,900 lines of GubGub's own JavaScript and CSS. `run-tests.ps1` prints the counts. If a change would break the budget, stop and say so.
- **Show what GitHub sends as text.** Names, descriptions and commit messages go through `Shell.escape`.
- **Mind the limits.** Without a token, GitHub allows 60 requests an hour and 10 searches a minute. Nothing beyond the first screen loads until it is chosen, except to find out which buttons to show (SPEC.md §5).
- **No backup copies.** Git and `releases/` keep the old versions, so don't make dated copies before an edit, whatever your general instructions say. (Theo, 2026-12-24)

## Adding a type (releases, discussions …)

Write one file like [src/account/orgs.js](src/account/orgs.js) with the parts listed in SPEC.md §7, add it to `collections` or `activity` in [src/account/view.js](src/account/view.js), and load it in `src/index.html` and `tests/index.html`. Keep the order big to small.

## Making a release

Only when Theo asks.

1. `run-tests.ps1` prints `FAIL 0` twice.
2. Update the release number in README.md ("Make it yours") and put `**rN**` in its changelog.
3. `assemble.ps1 -Release rN` writes `releases/rN/index.html` and `releases/latest.json`.
4. `run-tests.ps1 -Release rN` prints `FAIL 0`.
5. Theo commits and pushes. Every copy then offers rN by itself.

## Every change ends the same way

1. `run-tests.ps1` prints `FAIL 0` twice: once for `src/`, once for the built page.
2. SPEC.md still says what the app does.
3. No commits or pushes: Theo does those.

## Where things are

- `src/`: the app. `src/index.html` is the development page and runs straight from `file://`.
- `app/`: the latest build of GubGub. This is the one to open.
- `releases/`: one folder for each release, and `latest.json`, which every copy's update check reads.
- `tests/`: [index.html](tests/index.html) is the suite; `?build=app` runs it inside the built page.
- `april/`: the April 2026 version, kept until statistics return. Don't change it. `prompt-discover.md` describes its Discover page, for DabDab.
- `demos/`: GubGubs for other organizations, each a release with its own settings, labeled as a demo and with `noindex`.
- [0-gubgub-agenda.md](0-gubgub-agenda.md): priorities. [0-gubgub-journal.md](0-gubgub-journal.md): notes.
