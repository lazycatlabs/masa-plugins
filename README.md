# Masa plugins

Every plugin in the gallery at [masa.lazycatlabs.com/plugins](https://masa.lazycatlabs.com/plugins), from Masa's
developers and from everyone else, and the checks they pass. A merge to `main` publishes the gallery: GitHub Actions
checks every plugin again and puts `index.json` and the packages on GitHub Pages, where the site reads them. Nothing
needs a deploy.

## Plugins

| Plugin | Id | Version | What it shows |
| --- | --- | --- | --- |
| [Agent Activity](plugins/agent-activity.json) | `com.lazycatlabs.agent-activity` | 1.4.0 | The coding agents at work right now (Claude Code, Codex, Antigravity) with their logos, and how long each has been on its current task, on Today or the floating timer; hidden when none is, and while one is, focus doesn't pause as idle |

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
3. The **Check plugins** check runs Masa's rules and the gallery's security review on it and comments with the result.
   Push fixes until it's green. We review within a week.

To update your plugin, raise `version` and `updatedAt` in the same file: a published version is never changed in place,
since Masa checks each download against its SHA-256.

## Review and approve (maintainers)

- Read the file: the script, the permissions it asks for, credits and license, against
  [/docs/publishing](https://masa.lazycatlabs.com/docs/publishing). Paste it in the checker to see its view.
- **Approve = squash and merge.** The **Publish plugins** workflow checks again, records the new `id@version` and its
  SHA-256 in `plugins/published.json` (a bot commit) and deploys to Pages. The gallery shows it within about 15 minutes
  (Pages and the site each cache the index for a few minutes).
- **Reject:** comment why and close the pull request.
- **Take one down:** add its id to `plugins/revoked.json` and delete its file. Masa switches it off at its next check.

The check runs main's checker on a pull request's files as data, never the pull request's code, and a pull request from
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
