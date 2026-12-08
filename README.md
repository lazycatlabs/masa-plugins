# Masa plugins

The plugins Masa's developers made for the gallery at [masa.lazycatlabs.com/plugins](https://masa.lazycatlabs.com/plugins),
apart from the plugins built into Masa. Plugins from other developers are approved and kept in the site's own `plugins/`
folder. The site reads this repository as its `official/` folder (a git submodule) and lists both.

## Plugins

| Plugin | Id | Version | What it shows |
| --- | --- | --- | --- |
| [Agent Activity](agent-activity.json) | `com.lazycatlabs.agent-activity` | 1.4.0 | The coding agents at work right now (Claude Code, Codex, Antigravity) with their logos, and how long each has been on its current task, on Today or the floating timer; hidden when none is, and while one is, focus doesn't pause as idle |

## Add or update a plugin

1. Write the package as [the docs](https://masa.lazycatlabs.com/docs) describe, in one file named after the last part of
   its id (`com.lazycatlabs.deep-work` → `deep-work.json`): the gallery's details (`category`, `color`, `addedAt`,
   `updatedAt`) around the `package` Masa installs. Add it to the list above.
2. For an update, raise `version` and `updatedAt`: a published version is never changed in place, since Masa checks each
   download against its SHA-256.
3. Check it with the checker on the gallery page, then open a pull request.

## Publish

In the site's repository, move the submodule to the merged commit, check, commit and deploy. The build checks every
plugin and records each new version in the site's `plugins/published.json`; commit that too.

    git -C official pull origin main
    bun run check
    git add official plugins/published.json && git commit -m "chore(plugins): publish <name> <version>"

To take one down, add its id to the site's `plugins/revoked.json` and delete its file here.
