# GubGub: Specification

**Status:** revised 2026-12-24. Stages 1–9 are built · **Created:** 2026-12-16 · **Owner:** Theo

GubGub is a site for one GitHub account, a user or an organization. It shows who they are, everything they have, and what they have been working on, with every file a click away.

This spec describes a rebuild. The April 2026 `index.html` is a list of features and lessons, not the code to start from.

---

## Lexicon

Settled with Theo, 2026-12-16. Use these words in the spec, the README, the code and in talking about GubGub.

```text
┌─ HEADER ───────────────────────────────────────────────────────┐
│ (icon) Theo Armour  description                 🌓 A− A+ ⚙️ ? │
├─ PROFILE ──────────────────────────────────────────────────────┤
│ (picture) Ladybug Tools · 125 public repos · 504 followers     │
├─ LEFT PANEL ────────────┬─ RIGHT PANEL ────────────────────────┤
│ ▸ People             13 │ [Welcome] [Commits]                  │
│ ▾ Repos              36 │ a README, or a list                  │
│   a list                │                                      │
├─ FOOTER ────────────────┴──────────────────────────────────────┤
```

The **header** is the owner's alone. The **profile** introduces a guest, so the front page has none. The repo page has a header and a footer too, with the file tree and the open file between them.

| Who | Means | Example |
| --- | --- | --- |
| **Account** | Any GitHub user or organization | `nasa` |
| **Owner** | The account this GubGub belongs to | `theo-armour` |
| **Guest** | Any other account on show in it | `ladybug-tools` |

| Places inside GubGub | Means |
| --- | --- |
| **Front page** | The owner's account page, where GubGub opens |
| **Account page** | One account: the two panels, with a profile above them for a guest |
| **Repo page** | One repo: the file tree and the open file |

| Places outside GubGub | Means | Example |
| --- | --- | --- |
| **GitHub page** | The account or repo on GitHub | `github.com/ladybug-tools` |
| **Website** | The address an account gives in its GitHub profile | `ladybug.tools` |
| **Pages address** | The account's free GitHub site, where its GubGub is installed | `ladybug-tools.github.io` |

* **Home repo:** the repo behind the Pages address, named `name.github.io`. Its README is the **Welcome**
* **Profile README:** the one GitHub shows on an account's GitHub page. It is the Welcome when the home repo has none
* **Collections** are the lists in the left panel, and **Activity** is what the right panel offers. These are the names in the code
* **Don't say "home page".** It could mean the front page, the website or the Pages address
* **One exception:** in an address, `?owner=nasa` means the account on show, which may be a guest. TooToo uses the same word, so it stays

## 1. Purpose

Each user and each organization has its own GubGub, at `name.github.io`. It answers three questions about its owner:

1. **Who is this?** Name, picture, welcome, counts.
2. **What do they have?** A user's GubGub lists their organizations and repos. An organization's GubGub lists its people and repos. More types follow.
3. **What have they been working on?** Recent commits across all their repos, newest first.

Any repo opens as a file tree, and any file opens the way it does in TooToo.

**One job each:**

| App | Looks after | Lives at |
| --- | --- | --- |
| TooToo | One repo | The repo's own `index.html` |
| GubGub | One user or organization | The `index.html` of `name.github.io` |
| DabDab | Many users and organizations | Its own site |

Who it serves:

* **Theo**, with a personal GubGub for `theo-armour` and one for each of about 50 organizations
* **Any owner** of many repos who wants one place to show them
* **Their visitors**, who come to see one person's or group's work

Looking at guests is secondary: a box in About, as in TooToo.

## 2. Constraints

The same as TooToo's:

* Vanilla HTML, CSS and JavaScript (ES2020+). No frameworks, package managers, Node or Python
* GitHub Pages or `file://`. No backend
* One self-contained `index.html`, put together from small files in `src/`
* Functional style: `const`, arrow functions, no `var`, classes or `this`
* Beginner-readable: about 300 lines per file at most
* Pinned CDN versions

## 3. Decisions

Settled 2026-12-16.

| # | Decision | Why |
| --- | --- | --- |
| 1 | **Rebuild on TooToo's current code**, not the April version | TooToo already handles trees, Markdown, PDFs, tokens and errors, and has tests |
| 2 | **Two pages: Account and Repo.** Account is new. Repo is TooToo's tree and file viewer | Only half of the app has to be written |
| 3 | **Big to small.** The account page runs from the person or organization to their organizations, repos and gists, then commits and issues. Revised 2026-12-16; it was "Activity first" | Theo's preference: the page reads from the whole to the parts. Recent commits still show on the first screen, beside the repos |
| 4 | **Commits come from GitHub's commit search**, not its events feed (§5) | One request, with messages, for people and organizations |
| 5 | **The first screen makes three requests, and only one counts** against the 60 an hour GitHub allows without a token. Finding out which buttons to show then takes two more, so a new account costs three (§5) | The other two on the first screen are searches, which have their own limit |
| 6 | **Same addresses as TooToo:** `?owner=` and `?repo=`, then `#path` (§4) | TooToo's router already reads them, and any TooToo link works in GubGub |
| 7 | **One GubGub per account, each with its own settings** (§4). Revised 2026-12-16; it was "One hosted page, no installs" | The owner's needs come first. Exploring many accounts is DabDab's job |
| 8 | **Works without a token.** A token raises the limits and shows private repos it can read | Same as TooToo |
| 9 | **Copy first, share later.** GubGub copies TooToo's files for now; the shared ones move to Dolittle once GubGub works (§7) | TooToo isn't disturbed, and what to share is known instead of guessed |
| 10 | **A bare `#path` opens that file in the owner's home repo.** Revised 2026-12-16; it was "Old `#owner/repo` links keep working" | Sites at Pages addresses already have links such as `#blog/README.md`, and that looks the same as an old `#owner/repo` link. Both can't work |
| 11 | **Two places on the account page: Activity and Collections.** Activity is things that happened, Collections is things that exist (§4) | GitHub has too many types for a button each |
| 12 | **Each type is one entry in a table,** and loads only when it is chosen (§7) | Adding a type doesn't change the page or the first screen |
| 13 | **It works with no settings.** The owner comes from the `name.github.io` address | The same file can be copied into 50 organizations without editing it |
| 14 | **GubGubs lead to each other.** A user's organizations and an organization's people are links | Each GubGub stays about one account, and the whole still connects |
| 15 | **GubGub has numbered releases,** and each copy pulls its own update, as TooToo's do | People install it now |
| 16 | **The GubGub repo's own `index.html` is a TooToo.** GubGub's latest build is in `app/`, and its releases are in `releases/` | It is a repo like any other, and this is how its files are seen |
| 17 | **Anyone can try it from a link:** `?for=name`, which wins over the file (§4) | People want to see what it looks like when they own it, before installing anything |
| 18 | **The left panel is an accordion, with one section open at a time** (§4). Issues and pull requests will go in Activity, on the right. Theo, 2026-12-24 | It has room for more types than a row of buttons, and shows how many there are of each |

## 4. What the reader sees

### Settings

A block near the top of `index.html`, between `GUBGUB-CONFIG-START` and `GUBGUB-CONFIG-END`. An update carries it over unchanged. Every setting is optional.

| Setting | What it does | When empty |
| --- | --- | --- |
| `owner` | Whose GubGub this is | From the `name.github.io` address. Anywhere else, such as `file://` or a site with its own domain name, it has to be set. Until then the page shows `pushme-pullyou`, and About says how to set it |
| `repo` | The home repo, whose README is the welcome | `name.github.io` |
| `featured` | Repos shown first, in this order | None |
| `hiddenRepos` | Repos left out of the list | None |
| `hiddenFolders` | Folders left out of the file list, by name, at any depth. A link to a file inside one still opens it | None. Names that start with a dot are always left out |
| `organizations` | The owner's organizations that GitHub doesn't show (§5), to add to their list. Everyone who opens the page sees the names | None |
| `show` | Which types appear, and in what order: `'orgs'`, `'people'`, `'repos'`, `'projects'`, `'gists'`, `'packages'`, `'welcome'`, `'commits'`, `'issues'` | All, big to small, except `'packages'`, which shows only when it is named here. Each panel is separate: one with no type named here keeps all of its own, so `[ 'repos' ]` still shows Welcome and Commits |
| `appName`, `subtitle`, `description`, colors, fonts, icon, dark mode, links, `storagePrefix` | The same as in TooToo. `description` shows after the owner's name, in About and in search results; `subtitle` replaces it after the name | The full name, and the description on GitHub |
| `checkForUpdates` | `false` turns off the check for a newer release (§5) | `true` |
| `noindex` | `true` asks search engines not to list the site | `false` |

`featured`, `hiddenRepos` and `hiddenFolders` apply only to the owner's own repos. `featured` reorders the repos loaded so far, 100 at a time.

`hiddenRepos` and `hiddenFolders` only tidy the page. A public repo, with all its folders, is still public on GitHub.

### Addresses

| Address | Shows |
| --- | --- |
| `index.html` | The front page: the owner's account |
| `index.html#blog/README.md` | That file in the owner's home repo |
| `?owner=theo-armour&repo=pages` | Repo page, opened on its README |
| `?repo=pages` | The same, for one of the owner's own repos |
| `?owner=theo-armour&repo=pages#docs/notes.md` | Repo page, opened on that file |
| `?owner=pushme-pullyou` | A guest's account page. If they have only one repo, its repo page (below) |
| `?for=ladybug-tools` | **Trying GubGub without installing it:** the page as it would look if that account owned it |

**Trying it** (Theo, 2026-12-16). The name in the address wins over the `owner` in the file, because the reader wants to see their own GubGub. The file's other settings, such as its title, colors and featured repos, stay behind, so it looks like a new install. Every link carries `?for=` along. `?for=` is whose GubGub it is, and `?owner=` is which guest to look at; `?for=nasa&owner=ladybug-tools` is both. `#owner=ladybug-tools` also works and turns into `?for=`, but we don't show it to people: it is one character away from `?owner=`, which means something else. Since people type these by hand, `#for=`, `#?owner=`, an `@` and a second `?` are understood too. About says whose GubGub is being tried, and how to stop. Only the name can come from the address, never titles or links.

**The header is for the owner only, and the profile for the guest only,** for the time being (Theo, 2026-12-16).

| | Icon or picture leads to | Name leads to |
| --- | --- | --- |
| **Header** (owner) | Their GitHub page | The front page |
| **Profile** (guest) | Their GitHub page | Their website. Without one, their Pages address if they have a home repo, else nothing |

The header shows the owner's full name and their description, which is cut short if there is no room. The ones on GitHub arrive with the front page and are then kept for a day, so a reader who goes straight to a guest or a repo may see the account name and no description.

The repo page says which repo is open in a line above the file tree: the account (to its account page), the repo (to its README), and an icon (to the repo on GitHub).

Moving between accounts and repos is an ordinary link that loads the page again. Back, bookmarks and "open in new tab" all work with no extra code.

### Front page

**Show something wonderful first; let the reader ask for more.** (Theo, 2026-12-16)

It is the owner's account page, with one more choice beside Commits: **Welcome**, the home repo's README. When the home repo has none, it is the profile README: `name/name` for a person, `.github/profile/README.md` for an organization. The page starts there, or on Commits when there is neither. So a home repo that has a good README today, such as `theo-armour.github.io`, keeps it as the first thing people read, and gains the lists beside it.

Links in the README to files in the home repo open those files on the repo page. On a phone the welcome comes before the lists. The README must be in the top folder, and called `README.md`, `readme.md` or `README.rst`.

### Going from one GubGub to another

* Choosing an organization or a person shows their Welcome first, and **Open all repos** there leads to their account page, in the GubGub you are in. That always works, whether or not they have a GubGub of their own
* Their page has a link to their own site, where their own GubGub would be
* When a guest is on show, the header always has a way back to the front page

### Looking at a guest

In About, as in TooToo: "Show me …".

* Takes the name of a person or organization, `owner/repo`, or a GitHub address
* Drops down a list of the last 10 accounts opened in this browser
* A ✕ at the right of the box deletes the current entry, so the whole list shows again. The same goes for any later box with a dropdown list

### Account page

**Order: big to small,** on the page, in the left panel's headings and the right panel's buttons, and from top to bottom on a phone.

```text
Theo Armour · 36 repos · 148 followers

Collections                  Activity
▸ Organizations      35      [Welcome] [Commits] [Issues]
▾ Repos              36        Former architect, perpetual
  pages        today           software developer, budding
  collection   yesterday       ancestor and lifelong learner…
  sandbox      5 days ago
▸ Projects            2
```

An organization's page has **People**, GitHub's own word, where a person's has **Orgs**.

* **Profile,** for a guest: picture, name, description, location, and counts of repos and followers. An organization is labelled as one. It is one line, to leave the height to the panels: a long description is cut short, and its tooltip has all of it (Theo, 2026-12-24). On a phone it may take more lines. Summary numbers ("Stats" in the April version) belong here
* **Collections:** things that exist. **Repos,** which it starts on: every repo, with description, language, stars and last push. Before it, one type that depends on the owner:
  * **Organizations,** for a person: the memberships they have made public, and those named in the settings. A click on one shows its Welcome in the panel beside the list, as a click on a repo shows its README (below). (Theo, 2026-12-24)
  * **People,** for an organization: its members, as far as GitHub shows them (§5), 100 at a time. A click on one shows their Welcome too
* In the repo list:
  * Featured repos come first
  * Sorted by last push; can also sort by name or stars
  * A filter box
  * **Language and topic buttons** that narrow the list, behind a **Narrow** button that says what is chosen (Theo, 2026-12-24), the most common first, with counts. One language and one topic can be combined, and a second click undoes a choice. The first 8 of each show, with the rest behind "+9 more". So are topics that only one repo has, since they don't group anything. They count only the repos loaded so far, and say so. They cost no request: both come with the repo list
  * Forks, archived and private repos are marked
  * **A click on a repo's name shows its README in the panel beside the list,** so many repos can be looked through quickly. ↑ and ↓ go to the next one. **Open all files** there leads to the repo page; a Ctrl-click on the name does too, in a new tab. (Theo, 2026-12-16)
* **Projects:** the account's GitHub projects, the last updated first, at most the newest 100. Each opens on GitHub
* **Gists,** for a person: their public ones, the last updated first, 100 at a time. Each is named by its description, or else its first file. A click shows its first file in the panel beside the list, with a button for each file when there are more. (Theo, 2026-12-24)
* **Packages ↗** is only a link to GitHub, which won't list them without a token. GubGub can't tell whether there are any, so its heading shows only when the `show` setting names it
* **No headings for what isn't there** (Theo, 2026-12-16). Organizations, People, Projects and Gists get a heading only when there is something in them. When GitHub doesn't answer, the heading shows, except Projects when the token can't see projects and the 60 requests without one are used up (§5)
* **The two panels** scroll separately. The bar between them can be dragged, and its place is remembered. On a phone there is no bar: one panel is above the other
* **Activity:** things that happened, newest first. The first version has one type, **Commits:** the latest 100, grouped by day and then by repo. Each shows its message and time. The repo name opens the repo page; the message opens the commit on GitHub. The same message several times in a row is one line, such as "Update notes × 10"
* **Issues and pull requests,** in one list behind **Issues + PRs**, by the day of their last change and then by repo, 100 at a time. A person's are the ones they opened, in anyone's repos; an organization's are all those in its repos. **Narrow** picks issues or pull requests, and open, draft, merged or closed. Each opens on GitHub. (Theo, 2026-12-24)
* **A guest with only one repo opens on that repo's files** (Theo, 2026-12-16), since a list of one is no use. The line above the files leads to the account page, with `&show=repos`; any address with `show=` stays there. Back skips the account page. The owner's front page never does this, and an account whose only repo is empty doesn't either
* **When there is nothing to show,** the page says so plainly: no public repos, no recent commits, or no such account

**Which types earn a place:** the ones that help answer the three questions in §1. Anything else, such as packages, sponsors or stars, can be a plain link to GitHub.

**The left panel is an accordion** (Theo, 2026-12-24). Each type has a heading with its count, and one is open at a time, starting on Repos. The headings stay in view while the open list scrolls. Opening one happens in place, so what is on show at the right stays, and a list keeps its filter for the next time. The counts cost no request: they come from the lists, their saved copies or the profile. A heading is a link, so a Ctrl-click opens it in a new tab. Back leaves the page: it doesn't step through the sections.

**The right panel has a row of buttons,** which appears once there is a second type. The title of what is on show shares their line when there is room.


Each choice has its own address, such as `?owner=theo-armour&show=orgs`. Choosing on one side leaves the other as it was: `?show=orgs+commits`. Types that need a token are marked 🔑.

### Repo page

TooToo's tree and file viewer, with one addition: a line above the file tree names the account and the repo, and leads back to the account page.

## 5. Where the data comes from

Checked against the live API on 2026-12-16.

### The first screen

| Request | Gives | Limit it counts against |
| --- | --- | --- |
| `/users/{name}` | Profile. Works for organizations too, and says which it is | 60 an hour |
| `/search/repositories?q=user:{name}+fork:true&sort=updated&per_page=100` | Repos, 100 at a time. Works for organizations too | Search: 10 a minute |
| `/search/commits?q=…&sort=committer-date&per_page=100` | The latest 100 commits | Search: 10 a minute |

**Why search for the repos?** `/users/{name}/repos` gives the same list but counts against the 60, and it leaves out private repos even when a token can read them. Search includes them. It stops at 1,000 repos for one account.

A person's organizations (`/users/{name}/orgs`) and an organization's people (`/orgs/{name}/members`) count against the 60 too, and so do projects (`/users/{name}/projectsV2`, for organizations as well). Both are asked for once the profile and repos are in, to know which buttons to show, and the answer is kept for a day. So a new account costs three of the 60. A person's gists (`/users/{name}/gists`) cost one more, only when that section is opened: the profile already says how many there are. A token without the `project` permission gets "not found" for public projects too, so they are then asked for again without it. The welcome and the READMEs of public repos come from `raw.githubusercontent.com`, which doesn't count. A private repo's README goes through the API, with the token.

**GitHub shows only public memberships** to anyone without a token, and a membership is private until its owner changes it. Checked 2026-12-16:

* `theo-armour` shows 35 organizations. Others, such as `heritage-happenings` and `Julia-Morgan-Building`, show nobody at all
* `pushme-pullyou` shows one person, `ladybug-tools` 13 and `nasa` 60

Three ways to fill the gaps: make the membership public on the organization's People page on GitHub, which fixes both lists at once; name the organization in the settings, which fixes only the person's list; or use a token that can read them, which fixes them only for whoever has the token.

Opening a repo costs one more when its link names the branch, as the links in Collections do, and two when it doesn't. Without a token, files come from `raw.githubusercontent.com`, which doesn't count against the 60.

| Without a token, in an hour | |
| --- | --- |
| New accounts | About 20, and at most 5 a minute |
| New accounts, opening one repo in each | About 15 |
| Accounts already seen that day | Only the 5 a minute applies |

The issues come from one more search, `/search/issues`, only when they are chosen. It needs `advanced_search=true` to find issues and pull requests together when there is a token.

### The commit search

* **A person:** `author:{name}`. This finds their commits in **other people's** repos too, which a repo list can't show
* **An organization:** `org:{name}+committer-date:>{date}`. The date is required: `org:` alone returns an error (422). It covers the last 30 days
* `author:` finds nothing for an organization, so the page learns which kind of account it is (from the profile or the repo list, whichever answers first) before it asks for commits

**What it misses, which the page should say in one line:**

* Commits on branches other than the default one
* Commits made with an email address not linked to the GitHub account
* Private repos, unless a token can read them

### Why not the events feed

`/users/{name}/events/public` looks like the obvious choice, but:

* Its latest 100 events covered **two days** for `theo-armour`, and six hours for `nasa`
* Pushes no longer include commit messages

### Saving requests

* **The profile is kept for a day** in this browser. Names and pictures rarely change
* **The lists are kept too, and shown at once** with a ↻ button, whose tooltip has the time they were fetched. After 10 minutes they are fetched again behind the saved copy
* Saved copies are cleared when the token is saved or removed, since they may name private repos. The newest 20 accounts are kept
* Show each part as it arrives. If one request fails, the others still show
* **To consider later (Theo, 2026-12-16): don't ask for the profile until someone wants it.** The repo list already gives the picture, the login and whether it is an organization, so the header would lack only the full name, description, location and follower count. Accounts would then cost nothing against the 60. The header is already drawn this way when the profile can't be fetched, so it is a small change
* **The ⚙️ button's tooltip shows how many requests are left this hour,** and so does the token box. GitHub sends the number with every answer, so it costs nothing.
* When a limit is reached, say which one, when it resets, and offer the token box

### Keeping the token safe

*Draft, 2026-12-24, for Theo to look over.*

* **Where it is:** in this browser's storage, unencrypted, until the reader removes it. GubGub sends it only to `api.github.com`
* **Who else can read it:** any script on the same site. All the Pages sites of one account are one site to the browser, so a page at `theo-armour.github.io/pages/` can read a token saved in the GubGub at `theo-armour.github.io`. From `file://`, other local pages can read it too
* **So use a read-only token:** a fine-grained one, for only the repos it needs, with an end date
* **Markdown** goes through DOMPurify, which removes scripts. A README can still embed a web page from elsewhere, which can't read the token
* **HTML files** run their scripts in a sandbox that can't read the token. The exception is a file GubGub can load from the same Pages site, such as one in the owner's home repo: that runs as the real page, and can read it. So only people the owner trusts should be able to change those repos
* **The token box says so:** it names who else can read the token, on `file://` and on Pages, and asks for a read-only one

### Updates

A copy that is a numbered release reads `releases/latest.json`, at most once a day, and only for someone who probably looks after it: the page was opened from disk, or a token is saved. It costs nothing against GitHub's limits. When there is a newer release, a notice offers the new file with the page's own settings block already in it. A trial (`?for=`) never checks, and `checkForUpdates: false` turns it off.

The latest build, `app/index.html`, is stamped `dev` and never checks.

## 6. Features

| Area | First version | Later |
| --- | --- | --- |
| **Collections** | Organizations or people, and repos with sort, filter, languages and topics. Projects. Gists. A link to packages, if the owner wants it | |
| **Activity** | Welcome. Latest 100 commits by day and repo. Issues and pull requests | Releases and discussions (needs a token). Older commits, a contributions calendar (needs a token) |
| **Repo** | Everything TooToo's viewer does | Branch switcher, repo stats |
| **Owner's settings** | The settings block (§4) | Groups of repos |
| **Guests** | Name box and recent accounts, in About | |
| **Not in GubGub** | Reading folders on disk: that is TooToo's job. Discover (suggested, popular and random accounts) and comparing several accounts: those will be DabDab's (2026-12-16) | |

The April version also has stats. They are for **Later,** and the old page stays available in `april/` until they return. Gists returned 2026-12-24.

## 7. Architecture

```text
src/
  index.html          the page: loads the files below in order
  styles.css          GubGub's own styles, on top of TooToo's
  shell.js            header, footer, dark mode, token box
  limits.js           how many GitHub requests are left, in the ⚙️ button's tooltip
  repo.js             the repo page
  releases.js         GubGub's names for TooToo's update code
  settings.js         GubGub's settings block, and the ones it passes on to TooToo's files
  account/
    saved.js          copies of GitHub's answers, kept in this browser
    api.js            the account requests and their errors
    list.js           one list: filter, sort, saved copy, refresh
    narrow.js         the buttons that narrow a list
    orgs.js           a Collections type: organizations
    people.js         a Collections type: an organization's people
    welcome.js        an Activity type: the home repo's README
    repos.js          a Collections type: repos
    projects.js       a Collections type: GitHub projects
    gists.js          a Collections type: gists, and how one is shown
    packages.js       a link to the packages on GitHub
    commits.js        an Activity type: commits
    issues.js         an Activity type: issues and pull requests
    readme.js         draws a repo's README, for the welcome and the preview
    preview.js        a click on a repo, an organization or a person shows the README
    columns.js        the bar between the two panels
    name-box.js       the name box and the recent accounts
    view.js           the account page
  shared/             TooToo's files, copied unchanged
tests/                a test page with canned API answers, so it runs offline
app/                  index.html: the latest build of GubGub, and the public demo
releases/             rN/index.html for each release, and latest.json
index.html            a TooToo, showing this repo
demos/                GubGubs for other organizations, each a release with its own settings
phylas-integrity.html sends old links on to the demo of that name in demos/
404.html              what GitHub Pages shows for a missing page
assemble.ps1          src/ → app/index.html, or a release
run-tests.ps1         headless Chrome, PASS / FAIL
```

**New code budget:** about 1,900 lines of JavaScript and CSS, not counting `shared/` (raised from 1,600 by Theo, 2026-12-24, to make room for gists and issues). It is 1,767 on 2026-12-24.

### Types

Each type of thing is one object, the way each file type is in TooToo's loaders:

| Part | What it is |
| --- | --- |
| `name`, `label` | `'repos'`, `'Repos'` |
| `load( list, page )` | Asks GitHub; gives `{ items, total, none }`, where `none` is what to say when there are no items. `maybeMore: true` when GitHub doesn't give a total and there may be another page |
| `sorts` | Optional: the choices in the sort box, each with a compare function. Activity is always newest first |
| `narrows` | Optional: rows of buttons that narrow the list, each `{ label, of( item ), tuckSingles }`. `of` gives the item's values; `tuckSingles` puts a value that only one item has behind "+n more" |
| `adds( owner, found )` | Optional: items to add to the ones GitHub gave, such as the owner's own organizations |
| `text( item )` | What the filter box searches |
| `draw( items )` | The HTML for the items |
| `note` | Optional: a line under the list, such as what it leaves out |
| `show( element, owner, accountType )` | Instead of the parts above, for a type that is a page and not a list. Only Welcome so far; gives `false` when there is nothing to show |
| `link( owner, accountType )` | Instead of the parts above, for a heading that only leads to GitHub. Only Packages so far |
| `only` | Optional: `'User'` or `'Organization'`, when the type fits only one kind of account |
| `oftenEmpty` | Optional: `true` when many accounts have none. Its heading then waits until `load` finds something, which costs a request |
| `inProfile` | Optional: the name of the count in the profile, such as `'gists'`. The heading then shows it, and an `oftenEmpty` type needs no request to know whether to show |
| `onRequest` | Optional: `true` for a type that shows only when the `show` setting names it |

`view.js` holds the types and knows nothing about any one of them. `list.js` does what every list needs: the filter, sort, saved copy, refresh and "Load more".

### What comes from TooToo

| TooToo file | In GubGub |
| --- | --- |
| `core/config.js`, `state.js`, `router.js`, `update.js` | Unchanged. `releases.js` gives `update.js` GubGub's name and markers |
| `sources/github.js` | Unchanged |
| `loaders/*` | Unchanged |
| `ui/tree.js`, `ui/content.js`, `styles.css` | Unchanged |
| `views/browser.js` | GubGub's own short version, `repo.js`: no local folders |
| `ui/shell.js` | GubGub's own: TooToo's is tied to its release number and "Get TooToo". It must keep the four parts the other files use: `Shell.escape`, `githubMark`, `load`, `save` |
| `sources/local.js`, `ui/get.js` | Not used |

### How the code is shared

The family plan says shared code moves into Dolittle when GubGub begins. It happens in two steps (decision 9):

1. **During the build,** GubGub copies the files into `src/shared/`, unchanged, with a note of which TooToo release they came from. A fix is made in TooToo first and copied over
2. **Once GubGub works,** the files that really did stay the same move to Dolittle, and both apps take them from there

## 8. Build stages

Each stage ends with the tests passing and something Theo can open and try.

1. **Repo page.** Set up `src/`, the copied files, the assembler and the tests. *Done when* `?owner=theo-armour&repo=pages` opens the repo, its README, a PDF and an image
2. **Account page.** The header, the repo list, the table of types and the saved copies. *Done when* a person and an organization both work, and a misspelled name gives a clear message
3. **Recent work.** The commit search. *Done when* `theo-armour` shows commits in more than one organization, and `pushme-pullyou` shows its last 30 days
4. **Finish.** Start page, old `#owner/repo` links, dark mode, phone width, limit messages. *Done when* it works from `file://` and from Pages, with and without a token
5. **Swap.** The old `index.html` moves to `april/index.html` and the new one takes its place. `AGENTS.md`, which describes the April version, and the README are updated

Stages 1–5 were built 2026-12-16. The revision:

6. **Settings and front page.** Built 2026-12-16. The settings block, the owner from the address, Welcome, featured and hidden repos, and the name box in About. The old-link code goes. *Done when* one file, unedited, is right for both `theo-armour` and `pushme-pullyou`, and `#blog/README.md` opens that file
7. **People, and the rest of an account's GitHub page** (Theo, 2026-12-16). Without a token, GitHub gives everything here except packages. In this order:
   1. **People.** Built 2026-12-16
   2. **Languages and topics** (§4). Built 2026-12-16
   3. **Projects, Packages and the profile README** (§4). Built 2026-12-16
   4. The `organizations` setting (§4). Built 2026-12-16

   *Done when* you can go from Theo to `ladybug-tools` to one of its people and home again, and see all the Python repos of `nasa` loaded so far with one click
8. **Releases.** `releases/r1/`, `latest.json`, the update notice, and a TooToo as this repo's `index.html`. Built 2026-12-16. *Done when* a copy can be updated and keeps its settings
9. **First homes.** `theo-armour.github.io` and `pushme-pullyou.github.io`, which were TooToos. Live 2026-12-16; old addresses checked 2026-12-24. *Done when* both are live and their old addresses still work

The other organizations follow one at a time. Some already have a site of their own at their Pages address, and some are shared with other people, so each is looked at before anything is replaced.

## 9. Settled questions

Theo, 2026-12-16:

1. **Sharing code:** copy first, move to Dolittle once GubGub works (decision 9)
2. **Account page:** opened on recent work at first; since later that day it runs from big to small (decision 3)
3. **Old links:** were to keep working; given up in the revision (decision 10)
4. **Later list** (§6): stays as it is. Nothing was named as missed
5. **One GubGub per account** (decision 7): a user's lists their organizations, an organization's lists its people. No GubGub looks after two accounts
