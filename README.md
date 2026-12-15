# Masa plugins

Every plugin in the gallery at [masa.lazycatlabs.com/plugins](https://masa.lazycatlabs.com/plugins), from Masa's
developers and from everyone else, and the checks they pass. A merge to `main` publishes the gallery: GitHub Actions
checks every plugin again and puts `index.json` and the packages on GitHub Pages, where the site reads them. Nothing
needs a deploy.

## Plugins

| Plugin | Category | Id | Version | Needs Masa | What it shows |
| --- | --- | --- | --- | --- | --- |
| [Agent Activity](plugins/agent-activity.json) | Views | `com.lazycatlabs.agent-activity` | 1.5.0 | 1.0.0 | The coding agents at work right now, and how long each has been on its current task in minutes and seconds, on Today or the floating timer; gone about two to three minutes after an agent's last step. Focus doesn't pause as idle until an agent has been quiet for five minutes. |
| [Air Quality](plugins/air-quality.json) | Views | `com.lazycatlabs.air-quality` | 1.0.0 | 1.0.2 | The air index for your city (US AQI or European EAQI) with its level, the main pollutant and what to do, every pollutant and the next twelve hours. From Open-Meteo's forecast of Copernicus CAMS data, read at most once an hour. |
| [Asmaul Husna](plugins/asmaul-husna.json) | Views | `com.lazycatlabs.asmaul-husna` | 1.0.0 | 1.0.2 | One of Allah's names each day: the Arabic, its transliteration and meaning, and the ayah or sahih hadith it comes from, with a translation, and another on each break screen. 97 names, each from the Quran or a sahih hadith. |
| [Daily Du'a](plugins/doa-harian.json) | Quotes | `com.lazycatlabs.doa-harian` | 1.0.0 | 1.0.2 | A short doa for the moment: ease and beneficial knowledge as a focus starts, rest or work done on a break, else at random; on Today, the timer and break screens. Only from the Quran or sahih hadith, each with its source and grade. Arabic alone or with an English, Indonesian or Malay translation. |
| [Daily Vocabulary](plugins/vocabulary.json) | Views | `com.lazycatlabs.vocabulary` | 1.0.0 | 1.0.2 | A word a day in the language you learn: Quranic Arabic (its most frequent words, with an ayah where each appears), English or Japanese, explained in English, Indonesian or Malay. With its pronunciation and an example on larger cards. Also on break screens. |
| [Deadline Countdown](plugins/deadlines.json) | Views | `com.lazycatlabs.deadlines` | 1.0.0 | 1.0.2 | Days left to up to four dates you name, turning warmer as each comes near: the nearest on a small card, the next three on a medium one, all with progress bars on a large one. A notification the day before, if you want one. |
| [Dev Status](plugins/dev-status.json) | Views | `com.lazycatlabs.dev-status` | 1.0.0 | 1.0.1 | The latest GitHub Actions run of up to three public repos (passing, failed or running) and whether GitHub is up; on the floating timer, a red dot when one fails. Branch and time of the last run on a large card. Masa asks GitHub at most every 15 minutes. |
| [Dzikir Pagi & Petang](plugins/dzikir-pagi-petang.json) | Views | `com.lazycatlabs.dzikir-pagi-petang` | 1.0.0 | 1.0.0 | The morning dzikir from Subuh until sunrise and the evening dzikir from Asr until Maghrib, only from sahih hadith, each with its source, grade, count and stated virtue. Times from your city's prayer times or fixed hours; an optional reminder. |
| [Hijri & Sunnah](plugins/hijri-sunnah.json) | Days | `com.lazycatlabs.hijri-sunnah` | 1.0.0 | 1.0.0 | Today's Hijri date (Umm al-Qura, adjustable a day or two for local rukyat) and the day's sunnah: Monday and Thursday, Ayyamul Bidh, Ashura, Arafah, Shawwal, Friday, and the days fasting is forbidden, each with its hadith. A month grid, and an optional evening reminder. |
| [Islamic Days Countdown](plugins/islamic-days.json) | Days | `com.lazycatlabs.islamic-days` | 1.0.0 | 1.0.0 | Days left to Ramadan, its last ten nights, Eid al-Fitr, Arafah, Eid al-Adha and 1 Muharram, from the Umm al-Qura calendar on your Mac, a day or two earlier or later to match the moon sighting where you are. Estimates. |
| [Prayer Times](plugins/prayer-times.json) | Views | `com.lzyct.prayer-times` | 1.2.0 | 1.0.0 | Today's prayer times for your city, or only the next, with a countdown on Today or the floating timer (Maghrib +9 for ten minutes after one begins). Official times from Kemenag RI, JAKIM or MUIS, else worked out on your Mac. Reminders with a macOS sound or your own adhan. |
| [Qibla](plugins/qibla.json) | Views | `com.lazycatlabs.qibla` | 1.0.0 | 1.0.0 | The direction of the Kaaba from a city you pick, in degrees from true north with an arrow and compass point, and how far it is; with a compass dial and how to use it on the large card. Worked out on your Mac. |
| [Random Ayah](plugins/random-ayah.json) | Views | `com.lazycatlabs.random-ayah` | 1.0.0 | 1.0.2 | A random ayah of the Quran on every break, with its surah and number, in Arabic alone or with a translation in English, Indonesian or Malay, whatever Masa's language. Also on Today in three sizes and on the floating timer. From Quran.com. |
| [Random Hadith](plugins/random-hadith.json) | Quotes | `com.lazycatlabs.random-hadith` | 1.0.0 | 1.0.2 | A sahih hadith from Sahih al-Bukhari or Sahih Muslim on every break screen, and on Today or the floating timer (new each hour), with its reference every time: collection, number, book, narrator and grade. Arabic with an English or Indonesian translation, picked apart from Masa's language. |
| [Rates & Gold](plugins/rates-gold.json) | Views | `com.lazycatlabs.rates-gold` | 1.0.0 | 1.0.1 | Exchange rates for up to four currencies against one you pick (USD to IDR, MYR, SGD, SAR…) with their change over a week, and gold's price per gram with a 12-week trend. Central bank reference rates through Frankfurter, checked at most once an hour. Information only, not advice. |
| [Sun & Moon](plugins/sun-moon.json) | Views | `com.lazycatlabs.sun-moon` | 1.0.0 | 1.0.0 | Sunrise, sunset, day length and golden hour for your city, the moon's phase and how much of it is lit, and the next full and new moon. Worked out on your Mac, nothing asked online. |
| [Tilawah & Khatam Target](plugins/tilawah.json) | Views | `com.lazycatlabs.tilawah` | 1.0.0 | 1.0.0 | Today's pages of a plan to finish the Quran (Madinah mushaf) in 30, 60 or more days, or a number of pages a day: the pages, juz, days left and progress over the plan. An optional reminder after a prayer or at a time. |
| [Water & Eye Breaks](plugins/healthy-breaks.json) | Views | `com.lazycatlabs.healthy-breaks` | 1.0.0 | 1.0.2 | Gentle reminders while you focus: a glass of water every so many minutes of focus, and the 20-20-20 rule for your eyes (every 20 minutes, look 6 m away for 20 seconds). Counted from focus time, not the clock. A button counts the glasses you drink. Notifications optional. |
| [World Clock](plugins/world-clock.json) | Views | `com.lazycatlabs.world-clock` | 1.0.0 | 1.0.0 | The time now in up to eight cities you pick, with how far each is from yours, day or night, and yesterday or tomorrow. Worked out on your Mac with summer time, no network; 12- or 24-hour. |

The table follows `plugins/`: add a row when a plugin is added, and change its version when it's updated.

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

## Buttons and values kept between renders

A plugin on a Today card can have buttons, and can keep a few values from one render to the next. Needs Masa 1.0.2 or
later.

- `ui.button(text, action, { symbol })` draws a button. `action` is up to 40 letters, digits, `_` or `-`; `symbol` is
  an optional SF Symbol name. A click runs the script again with `input.action` set to that action. Clicks on one plugin
  run in turn, so two quick clicks count twice.
- Buttons work on Today's cards only. Elsewhere (the floating timer) the same node shows as a chip.
- Return `state` beside `ui` to keep values: up to 20 keys of 1 to 40 letters, digits or `_`, each a boolean, a number
  or text of up to 200 characters. Masa gives it back as `input.state` on every render, writes it only when it changes,
  and deletes it with the plugin. A bad `state` or button fails the render like a broken view.
- A place (a city setting's value) can't go in `state`; it stays on the Mac, in Masa's preferences, and isn't in the vault.

  ```js
  const today = input.now.slice(0, 10);
  const kept = input.state?.day === today ? input.state.drank : 0;
  const drank = kept + (input.action === "drink" ? 1 : 0);
  return { ui: ui.vstack([ui.text(drank + " glasses"), ui.button("I drank a glass", "drink", { symbol: "plus" })]),
           state: { day: today, drank } };
  ```

[Water & Eye Breaks](plugins/healthy-breaks.json) is the example.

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
| `lib/audio-review.ts` | The structural check of a sound a plugin brings (WAV, M4A, MP3) |
| `scripts/build.mjs` | Checks `plugins/` and writes `dist/index.json` and `dist/packages/<id>-<version>.json`; `--check` writes nothing |
| `scripts/plugin-rules.test.mjs` | The rules against a few packages |
| `.github/workflows/` | `check.yml` and `review.yml` on pull requests, `publish.yml` on every merge to `main` |

    node scripts/plugin-rules.test.mjs
    node scripts/build.mjs --check

## License

The code here (`lib/`, `scripts/`, `.github/`) and the scripts of Lazycatlabs' plugins are under the
[MIT License](LICENSE). Each plugin credits what it uses in its settings; the content below keeps its own license:

| Plugin | Content | License |
| --- | --- | --- |
| Asmaul Husna, Daily Vocabulary | Quran text from the [Tanzil Project](https://tanzil.net), copied verbatim (a long ayah may show only its part, marked "…") | CC BY 3.0 |
| Daily Vocabulary | Word lists from the New General Service List and JMdict (EDRDG); Lazycatlabs' lists, meanings and examples built on them | CC BY-SA 4.0 |
| Daily Vocabulary | JLPT N5 list by Jonathan Waller (tanos.co.uk) | CC BY |
| Daily Vocabulary | Word counts from the Quranic Arabic Corpus | GNU GPL (counts only) |
| Random Hadith | Arabic text from [fawazahmed0/hadith-api](https://github.com/fawazahmed0/hadith-api) | Unlicense |
| Asmaul Husna | English ayahs: Pickthall, *The Meaning of the Glorious Koran* (1930), via Project Gutenberg #16955 | Public domain |
| Air Quality, Rates & Gold, Random Ayah, Dev Status | Data read at run time from Open-Meteo (CC BY 4.0), Frankfurter, Quran.com and GitHub | Each service's terms |

Translations of the Quran and hadith in Lazycatlabs' plugins are Lazycatlabs' own unless a plugin names another
translator. A plugin from someone else stays its author's: by submitting it, the author lets the gallery publish it and
Masa's users install and run it, and is responsible for the rights to what it bundles. Reviewers check its credits
(see Review and approve).
