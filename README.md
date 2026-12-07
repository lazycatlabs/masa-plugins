# Masa plugins

The plugins in Masa's gallery at [masa.lazycatlabs.com/plugins](https://masa.lazycatlabs.com/plugins): every plugin that
isn't built into Masa. The site reads this repository as its `plugins/` folder (a git submodule) and lists exactly what's
here.

| File | What it is |
| --- | --- |
| `<name>.json` | One plugin, named after the last part of its id (`com.yourname.deep-work` → `deep-work.json`): the gallery's details (`category`, `color`, `addedAt`, `updatedAt`) around the `package` Masa installs |
| `published.json` | Every published `id@version` and its SHA-256, written by the site's build. Never edit an entry |
| `revoked.json` | Ids taken down from the gallery; Masa switches them off at its next check |

## Add or update a plugin

1. Write the package as the docs at [masa.lazycatlabs.com/docs](https://masa.lazycatlabs.com/docs) describe, and check it
   with the checker on the gallery page.
2. Open a pull request adding `<name>.json`. For an update, raise `version` and `updatedAt`: a published version is never
   changed in place, since Masa checks each download against its SHA-256.
3. A reviewer checks it against [the publishing rules](https://masa.lazycatlabs.com/docs/publishing). Merging is the
   approval.

## Publish

In the site's repository, move the submodule to the merged commit, build (which checks every plugin and records new
versions in `published.json` here: commit that too) and deploy:

    git -C plugins pull origin main
    bun run check
    git -C plugins commit -am "chore: record published versions" && git -C plugins push   # when published.json changed
    git commit -am "chore(plugins): publish <name> <version>"

## Take one down

Add its id to `revoked.json` and delete its file.
