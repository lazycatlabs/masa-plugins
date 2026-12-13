# Masa plugins

Every plugin in the gallery at [masa.lazycatlabs.com/plugins](https://masa.lazycatlabs.com/plugins), from Masa's
developers and from everyone else, and the checks they pass. A merge to `main` publishes the gallery: GitHub Actions
checks every plugin again and puts `index.json` and the packages on GitHub Pages, where the site reads them. Nothing
needs a deploy.

## Plugins

| Plugin | Id | Version | What it shows |
| --- | --- | --- | --- |
| [Agent Activity](plugins/agent-activity.json) | `com.lazycatlabs.agent-activity` | 1.5.0 | The coding agents at work right now (Claude Code, Codex, Antigravity) with their logos, and how long each has been on its current task in minutes and seconds, on Today or the floating timer; gone about two to three minutes after an agent's last step (it redraws once a minute), and focus doesn't pause as idle until agents have been quiet for five minutes |
| [Prayer Times](plugins/prayer-times.json) | `com.lzyct.prayer-times` | 1.0.0 | Today's prayer times for a city you pick (or only the next one), official times from Kemenag RI, JAKIM or MUIS in Indonesia, Malaysia and Singapore (Masa asks them), else worked out from the sun's position with the method of the city's country (ISNA, Egypt, Umm al-Qura, Karachi, else MWL); a countdown on Today or the floating timer, or "Maghrib +9" for ten minutes after a prayer begins; a reminder before each prayer and a notification when it begins, with a macOS sound or your own adhan file |

## Quotes on break screens (the `break` slot)

A plugin with a widget can give Masa's full-screen break screens (a break starting, a break over, focus paused while
you were away) and its block screen their quote, in place of a random one. Needs Masa 1.0.2 or later.

- List `"break"` in `widget.slots`. It's on by default; people can turn it off on the plugin's page (Break screens).
- Masa runs the script with `input.slot === "break"` (no `input.size`) ahead of time: when the plugin is turned on or
  its settings change, and whenever focus starts, pauses, resumes or ends. The newest answer waits for the next break.
- For that slot, return no view, only a quote; `null` (or nothing) leaves Masa's own quotes for that break:

  ```js
  if (input.slot === "break") return { quote: { text: "…", author: "Ar-Ra'd 13:28", translation: "…", language: "ar" } };
  ```

  | Field | |
  | --- | --- |
  | `text` | Required, up to 1000 characters |
  | `author` | Who said it or where it's from, shown as "— author": up to 80 characters |
  | `translation` | Optional, up to 1000 characters, shown under the text |
  | `language` | Optional BCP 47 code of `text` (`ar`, `id`). With one, the text is shown exactly as written, without quote marks, and right to left for Arabic, Hebrew and the like |

- A view (`ui`) for the break slot, or a `quote` from another slot, is a failure like a broken view.
- With several such plugins on, each break takes one of their quotes at random.
- Data from the internet works as for any view (`internet` and `web`); Masa keeps each address's answer at least 15
  minutes, shared by all of the plugin's slots, so Today and the next break usually show the same item.
- Plugin views also put text that starts in a right-to-left script on the right, and `quotes` in a package may carry
  `translation` and `language` the same way (up to 300 characters each).

[Random Ayah](plugins/random-ayah.json) is the example.

## Submit a plugin

1. Write the package as [the docs](https://masa.lazycatlabs.com/docs) describe and check it with the
   [checker](https://masa.lazycatlabs.com/plugins#check).
2. Open a pull request that adds one file, `plugins/<last part of its id>.json` (`com.yourname.deep-work` →
   `plugins/deep-work.json`): the gallery's details around the `package` Masa installs.

   ```json
   { "category": "Quotes", "color": "#6fe0a0", "addedAt": "2026-12-11", "updatedAt": "2026-12-11", "package": { "schemaVersion": 1, "id": "com.yourname.deep-work", "…": "…" } }
   ```

   `category` is one of Quotes, Blocklists, Days, Templates or Views; `color` is its card's colour. The easiest way
   is [Add file › Create new file](https://github.com/lazycatlabs/masa-plugins/new/main/plugins) on GitHub, which
   forks the repository for you.
3. The **Masa plugin review** check runs Masa's rules and the gallery's security review on it and comments with the result.
   Push fixes until it's green. We review within a week.

To update your plugin, raise `version` and `updatedAt` in the same file: a published version is never changed in place,
since Masa checks each download against its SHA-256.

What the check holds a pull request from outside Masa's team to:

- **One file in `plugins/`**, nothing else: not the ledger, `revoked.json`, the rules or the workflows.
- **Your plugin stays yours.** A plugin belongs to the GitHub account that first published it: only that account (or a
  maintainer) can update or remove it. A file name that's taken is someone else's plugin; pick another id.
- **Your own id.** `com.lazycatlabs.*` is for Masa's developers; use something like `com.yourname.plugin-name`.

The check runs on every push; on your first pull request here it waits until a maintainer presses **Approve and run** (GitHub's rule for new contributors). When it's merged, a comment
on your pull request links to your plugin's page.

No GitHub account? Email the file to help.me@lazycatlabs.com with the same details as the pull request template; we
open the pull request for you, with you as the author in the file. Updates then come the same way.

## Review and approve (maintainers)

- Read the file: the script, the permissions it asks for, credits and license, against
  [/docs/publishing](https://masa.lazycatlabs.com/docs/publishing). Paste it in the checker to see its view.
- **Approve = squash and merge.** The **Publish plugins** workflow checks again, records the new `id@version` and its
  SHA-256 in `plugins/published.json` (a bot commit) and deploys to Pages. The gallery shows it within about 15 minutes
  (Pages and the site each cache the index for a few minutes).
- **Reject:** comment why and close the pull request. Asking for changes is the same: the check reruns on every push.
- **A plugin someone emailed:** open the pull request yourself; you're its owner on GitHub from then on.
- **Take one down:** add its id to `plugins/revoked.json` and delete its file. Masa switches it off at its next check.

The review (`review.yml`, started by `check.yml` through `workflow_run`, since GitHub doesn't allow `pull_request_target`
on public repositories by default) runs main's checker on a pull request's files as data, never the pull request's code, and a pull request from
outside the team may change only its own file in `plugins/`. Never edit an entry in `published.json`.

## What's here

| Path | What it is |
| --- | --- |
| `plugins/` | One file per plugin, `revoked.json`, and the ledger `published.json` |
| `lib/plugin-rules.ts` | What Masa accepts: the same checks as its `PluginPackage.swift`. The site's checker and docs import it |
| `lib/plugin-review.ts` | The gallery's security review, stricter than Masa |
| `scripts/build.mjs` | Checks `plugins/` and writes `dist/index.json` and `dist/packages/<id>-<version>.json`; `--check` writes nothing |
| `scripts/plugin-rules.test.mjs` | The rules against a few packages |

    node scripts/plugin-rules.test.mjs
    node scripts/build.mjs --check
