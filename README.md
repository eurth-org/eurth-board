# Community Board

**https://board.eurth.org**: the Eurth community's numbers, every week, on an airport-style board.

- **Passengers:** forum members, active writers, posts, people online and likes.
- **Arrivals:** a split-flap board with one row per Eurth platform (forum, NationStates, Discord, Reddit, the Eurth Deep Dive podcast, Patreon, Bluesky, Mastodon, X, Instagram, Threads, IIWiki). You can sort it and click a row for details.
- **Flight paths:** weekly history per platform or as a total, as numbers or % change, over 4 weeks to a year, with CSV, PNG and SVG downloads. Estimates are dashed.
- **Boarding:** roleplays by RP status ([Types of RP on Eurth](https://eurth.org/t/types-of-rp-on-eurth/18098)) and this week's busiest threads.
- **Passport control:** new members, the latest introductions and every arrival route (search engines, Eurth's platforms and sites, Facebook, email and other sites).
- **Manifest:** who is on board this week, in plain words, to paste on the forum or Discord, with the source of every number.

## How it works

One Cloudflare Worker (`eurth-board`) does three jobs:

1. **Every Monday at 05:44 UTC** it reads the public numbers: eurth.org (`about.json`, the members directory and the RP tags), NationStates, Bluesky, Mastodon and IIWiki (everything in Category:Eurth, as the Eurth topics template counts it, and what joined it in 30 days). It also tries Discord and Reddit. It saves one row per metric per day in D1. With `DISCORD_BOT_TOKEN` set, it then adds Discord's start-of-day member count for every day since the newest `welcome` row, from the bot's counts in #welcome-doormat. A read that fails saves nothing, never a guess.
2. **It serves the page.** It builds this moment's data into `src/index.html`. The forum lists are cached for 15 minutes.
3. **It serves the API:** `/api/board`, `/api/latest`, `/api/history?metric=a,b&weeks=52`, `/api/metrics` and `/api/runs`. `POST /api/collect` with `Authorization: Bearer <COLLECT_KEY>` runs a collection now; `?backfill=iiwiki` saves IIWiki's estimated weekly history once; `?backfill=discord&before=<message id>&pages=8` reads older member counts from #welcome-doormat, a few hundred messages per call (`dry=1` shows samples first). It needs `DISCORD_BOT_TOKEN`. Discord rows are only ever added, never replaced.

Some platforms refuse servers or show numbers only to signed-in visitors: Instagram, Threads, X, Patreon, the podcast, Reddit, and Discord without the bot token. For these, a weekly Claude scheduled task ("Eurth board weekly browser check-in", Mondays at 08:13 Brussels time) reads them in the browser on the Mac mini and writes them into D1. It also reads the forum's "Top referrers by browser pageviews" report. A second task, "Eurth Board Discord welcome counts" (Mondays at 07:52 Brussels time), reads #welcome-doormat in the browser and adds Discord's start-of-day count for each day since the newest `welcome` row, as long as the bot token is not set.

## Data

D1 database `eurth-heartbeat` (`a90cf09a-67c4-44ef-9904-1f21f311efc8`), first used on 30 November 2026. See `schema.sql`.

- `snapshots(day, metric, value, method, source, checked_at, note)`: `method` is `api`, `browser`, `derived`, `sheet`, `report`, `milestone`, `chart`, `welcome` or `estimate`. Patreon's history since March 2019 is `chart`: read month by month from Patreon's Active members chart (paid plus free). Discord's history since 2 December 2025 is `welcome`: one row per day, the member count at the start of that day (Brussels time), as the bot Great A'Tuin posts it on every join ("You are the 321st member") and leave ("We are now 320 Eurthicans") in #welcome-doormat. These rows are added with `ON CONFLICT DO NOTHING`, so the weekly `estimate` rows and the `api` rows stay; the page shows the last row of each week. IIWiki's history is an estimate from the dates pages joined Category:Eurth, set to meet three `milestone` rows announced on the forum (2,600 on 16 January, 2,801 on 16 July, 2,900 on 22 October 2026). NationStates' history is `sheet`, from Orioni's "Europa and Eurth nation count history" sheet in Google Drive: the Europa region from 2003 until the community moved to Eurth in April 2019, then the Eurth region (Monday values once the sheet is daily). Forum members, active writers and sign-ups since 2016 are `report`: the Data Explorer query `docs/forum-history.sql` (saved on the forum as "Community Board: forum by week"), lowered by a fixed amount (members 6, writers 5) so the history meets the forum's own counters. The podcast's weekly history back to September 2024 is derived from its episode release dates. The weekly history before 30 November 2026 is `estimate`: forum members from sampled join dates, the other platforms as a straight line from the day the account started. The page draws estimates as dashed lines and never shows one as today's number.
- `metrics`: the 30 metrics and what they mean.
- `referrals`: the forum's referrals report, per day.
- `runs`: each collection and its errors.

## Secrets (`wrangler secret put`)

- `COLLECT_KEY`: for `POST /api/collect`.
- `DISCORD_GUILD_ID`: set to 274678876242837505.
- `DISCORD_BOT_TOKEN`: set, but empty (12 December 2026): the token of the Discord Digest bot is not known, and an empty value counts as not set. Fill `~/Developer/quill/.env` and send it again with the command in that repo's README. Without it, Discord usually refuses Cloudflare's servers, the browser check-in reads the number instead, and the task "Eurth Board Discord welcome counts" adds the daily history. The bot needs View Channel and Read Message History in #welcome-doormat.

## Develop

```sh
npm install
npm run build          # page/ -> src/index.html (stylesheet, icons, fonts built in)
npm run images         # page/icon.svg -> src/og.png, src/apple-touch-icon.png
npx wrangler dev       # local
```

Every push to `main` deploys through `.github/workflows/deploy.yml`, with the organisation secret `CLOUDFLARE_API_TOKEN`.

The page follows [@eurth/style](https://style.eurth.org): the shared header (About, the Tools menu and the Deluminator; the Worker lists only tools whose launch date has passed; About also opens from the "?" button on the name's line and with the ? key) and footer, tokens and stylesheet, Font Awesome Free and line-md icons, and no requests to other addresses from the visitor's browser (only the members' avatars come from eurth.org).

What's next is in [roadmap.md](roadmap.md); every point from the reviews is in the [feedback log](docs/feedback-log.md).

Made with love by [Orioni](https://eurth.org/u/orioni) for [Eurth](https://eurth.org).
