# GubGub

Who is doing what, when and where on GitHub!

GubGub is a site for one GitHub user or organization. It shows who they are, everything they have, and what they have been working on. Open any of their repositories and read its files without leaving the page.

**[Open GubGub](https://pushme-pullyou.github.io/gubgub/)** to see the one for pushme-pullyou.

## What it shows

* **Welcome** ~ the README of the owner's home repository, `name.github.io`, or else the one on their GitHub profile
* **Organizations or people** ~ a person's organizations, or an organization's people. Each leads to its own page
* **Repos** ~ narrowed by language or topic, with a filter, and the owner's featured repos first. Click a repo to read its README beside the list, and use ↑ ↓ to go through them
* **Projects and packages** ~ a list of their GitHub projects, and a link to their packages
* **Commits** ~ their latest 100, across every repo
* **Files** ~ any repo as a file tree, with each file shown the way [TooToo](https://github.com/pushme-pullyou/tootoo) shows it

To look at someone else, choose **?** and type a name.

## Make it yours

GubGub is one file. It isn't ready to install yet: numbered releases come next. When they do, you will copy it to `index.html` in your `name.github.io` repository. It works out whose page it is from the address, so every setting is optional. They are near the top of the file: featured repos, hidden repos, organizations that GitHub doesn't show, colors, fonts and more.

To see yours before installing anything, open this address with your GitHub name in place of `ladybug-tools`: [`https://pushme-pullyou.github.io/gubgub/?for=ladybug-tools`](https://pushme-pullyou.github.io/gubgub/?for=ladybug-tools)

## Links

* `#blog/README.md` ~ a file in the owner's home repository
* [`?show=orgs`](https://pushme-pullyou.github.io/gubgub/?owner=theo-armour&show=orgs) ~ organizations; `?show=people` ~ an organization's people; `?show=projects` ~ projects; `?show=commits` ~ commits
* [`?owner=theo-armour`](https://pushme-pullyou.github.io/gubgub/?owner=theo-armour) ~ another account, as a guest
* [`?for=ladybug-tools`](https://pushme-pullyou.github.io/gubgub/?for=ladybug-tools) ~ GubGub as if that account owned it. Add `&owner=nasa` to look at a guest from there
* [`?owner=pushme-pullyou&repo=tootoo`](https://pushme-pullyou.github.io/gubgub/?owner=pushme-pullyou&repo=tootoo) ~ a repo; add `#` and a file's path to open that file

Links to the April 2026 version, such as `#pushme-pullyou/tootoo`, no longer work here.

GitHub allows 60 requests an hour and 10 searches a minute without a token. GubGub uses one request and two searches for an account, and remembers the answers for a while. If you run out, or want to see your private repos, add a token with ⚙️. It is saved only in your browser. Point at ⚙️ to see how many requests you have left this hour.

The [April 2026 version](https://pushme-pullyou.github.io/gubgub/april/) still has gists and statistics, until they return here.

## Working on it

Edit `src/`, then run `run-tests.ps1`: it builds `index.html` and runs the tests. [AGENTS.md](AGENTS.md) has the rules.

## See also

* [SPEC.md](SPEC.md) ~ how it works, and what comes later
* [SEE-ALSO.md](SEE-ALSO.md) ~ GubGub's frenemies: similar apps, and what to borrow from them
* [TooToo](https://github.com/pushme-pullyou/tootoo) ~ GubGub's sibling, which browses one repo at a time
* [Dolittle](https://github.com/pushme-pullyou/dolittle) ~ the core of the pushme-pullyou Menagerie
* [Agenda](0-gubgub-agenda.md) and [journal](0-gubgub-journal.md)

## Changelog

### 2026-12-16

* A setting for organizations that GitHub doesn't show
* The ⚙️ button's tooltip shows how many GitHub requests are left
* Projects, a link to packages, and the GitHub profile's README as the Welcome when the home repo has none
* Buttons that narrow the repos by language and topic
* Try GubGub as your own with `?for=` and your GitHub name
* The header is for the owner, with their description, and the profile for a guest. The repo page names the open repo above its files
* An organization now lists its people
* GubGub is now a site for one account: a settings block, a Welcome from the home repo's README, and featured and hidden repos. The name box moved into About
* Links to the April version, such as `#owner/repo`, stopped working: a bare `#path` is now a file in the home repo
* Rewrote this README
* Started SEE-ALSO.md with 12 similar apps
* Wrote SPEC.md
* Rebuilt GubGub on TooToo's code: an account page (organizations, repos, commits) and a repo page
* Moved the April version to `april/`. Discover is gone from the new version: it will be DabDab's
