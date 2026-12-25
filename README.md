# GubGub

Who is doing what, when and where on GitHub!

GubGub is a site for one GitHub user or organization. It shows who they are, everything they have, and what they have been working on. Open any of their repositories and read its files without leaving the page.

**[Open GubGub](https://pushme-pullyou.github.io/gubgub/app/)** to see the one for pushme-pullyou.

## What it shows

What they have is on the left, under headings with counts, one open at a time. What they have been doing is on the right.

* **Welcome** ~ the README of the owner's home repository, `name.github.io`, or else the one on their GitHub profile
* **Organizations or people** ~ a person's organizations, or an organization's people. Click one to read their README beside the list, with a button to their own page
* **Repos** ~ narrowed by language or topic, with a filter, and the owner's featured repos first. Click a repo to read its README beside the list, and use ↑ ↓ to go through them
* **Projects** ~ a list of their GitHub projects. A link to their packages can be turned on in the settings
* **Gists** ~ a person's public gists. Click one to read its files beside the list
* **Commits** ~ their latest 100, across every repo
* **Issues and pull requests** ~ the ones a person opened anywhere, or all those in an organization's repos
* **Files** ~ any repo as a file tree, with each file shown the way [TooToo](https://github.com/pushme-pullyou/tootoo) shows it

To look at someone else, choose **?** and type a name.

## Make it yours

GubGub is one file. To install it, download the latest release, [GubGub r7](https://pushme-pullyou.github.io/gubgub/releases/r7/index.html) (right-click, **Save link as**), and put it in your `name.github.io` repository as `index.html`. If that repository already has an `index.html`, keep a copy of it first.

It works out whose page it is from the address, so every setting is optional. They are near the top of the file: featured repos, hidden repos, hidden folders, organizations that GitHub doesn't show, colors, fonts and more.

**Updates:** when a newer release is out, GubGub tells you, at most once a day. You see this if you open the file from your disk, or have a token saved; your visitors don't. One button gives you the new file with your settings already in it.

To see yours before installing anything, open this address with your GitHub name in place of `ladybug-tools`: [`https://pushme-pullyou.github.io/gubgub/app/?for=ladybug-tools`](https://pushme-pullyou.github.io/gubgub/app/?for=ladybug-tools)

## Links

* `#blog/README.md` ~ a file in the owner's home repository
* [`?show=orgs`](https://pushme-pullyou.github.io/gubgub/app/?owner=theo-armour&show=orgs) ~ organizations; `?show=people` ~ an organization's people; `?show=projects` ~ projects; `?show=gists` ~ gists; `?show=commits` ~ commits; `?show=issues` ~ issues and pull requests
* [`?owner=theo-armour`](https://pushme-pullyou.github.io/gubgub/app/?owner=theo-armour) ~ another account, as a guest
* [`?for=ladybug-tools`](https://pushme-pullyou.github.io/gubgub/app/?for=ladybug-tools) ~ GubGub as if that account owned it. Add `&owner=nasa` to look at a guest from there
* [`?owner=pushme-pullyou&repo=tootoo`](https://pushme-pullyou.github.io/gubgub/app/?owner=pushme-pullyou&repo=tootoo) ~ a repo; add `#` and a file's path to open that file

Links to the April 2026 version, such as `#pushme-pullyou/tootoo`, no longer work here.

GitHub allows 60 requests an hour and 10 searches a minute without a token. GubGub uses three requests and two searches for an account, and remembers the answers for a while. If you run out, or want to see your private repos, add a token with ⚙️. It is saved only in your browser. Point at ⚙️ to see how many requests you have left this hour.

The [April 2026 version](https://pushme-pullyou.github.io/gubgub/april/) still has statistics, until they return here.

## Working on it

Edit `src/`, then run `run-tests.ps1`: it builds `app/index.html`, the latest GubGub, and runs the tests. The `index.html` in the top folder is a [TooToo](https://github.com/pushme-pullyou/tootoo) that shows [this repository's files](https://pushme-pullyou.github.io/gubgub/). [AGENTS.md](AGENTS.md) has the rules.

## See also

* [SPEC.md](SPEC.md) ~ how it works, and what comes later
* [SEE-ALSO.md](SEE-ALSO.md) ~ GubGub's frenemies: similar apps, and what to borrow from them
* [TooToo](https://github.com/pushme-pullyou/tootoo) ~ GubGub's sibling, which browses one repo at a time
* [Dolittle](https://github.com/pushme-pullyou/dolittle) ~ the core of the pushme-pullyou Menagerie
* [Agenda](0-gubgub-agenda.md) and [journal](0-gubgub-journal.md)

## Changelog

### 2026-12-24

**r7**

* What an account has is now an accordion: a heading with a count for each list, one open at a time, in place
* Gists: a person's public gists, with their files shown beside the list
* Issues and pull requests: the ones a person opened anywhere, or all those in an organization's repos
* Much more room for the lists and READMEs: a guest's profile is one line, languages and topics are behind **Narrow**, and the time a list was fetched is in the tooltip of ↻

**r6**

* A click on an organization or a person shows their README beside the list, as a click on a repo does. **Open all repos** there leads to their own page

**r5**

* The token box now says who else can read a saved token on a Pages site too: any other page on the same `name.github.io`. It said so only for files opened from disk

### 2026-12-16

**r4**

* A GubGub that replaced a TooToo no longer offers TooToo's release, such as "GubGub r9", as its own

**r3**

* With a token that can't see projects, GubGub explains why it can't list them, and leaves the Projects button out until it knows there are some

**r2**

* A link with only a repo, such as `?repo=pages`, opens that repo of the owner's, as it does in TooToo. r1 showed the front page
* Organizations, People and Projects get a button only when there is something in them, and Packages only when the settings ask for it
* A guest with only one repo opens straight on its files

**r1**, the first release you can install. Compared with the April version:

* A setting for folders to leave out of the file lists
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
