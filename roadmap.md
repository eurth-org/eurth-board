# Roadmap

Community Board (board.eurth.org) shows the Eurth community's numbers every week, on an airport-style board. How it works is in the [README](README.md).

Three parts: what comes next, what each release added (newest first), and what's not planned. Points from Stijn's reviews are in the [feedback log](docs/feedback-log.md).

## Next

- **Delete the old Worker `eurth-heartbeat`:** Community Board replaces it. Waiting for Stijn's OK; nothing is deleted without it.
- **Discord through the bot:** `DISCORD_BOT_TOKEN` is set but empty (12 December), so the Worker still reads the public invite (it worked on 14 December: 320 members, 47 online) and the task "Eurth Board Discord welcome counts" adds the daily rows. With the real token in the secret, the Worker adds them itself and the task can be switched off. `?backfill=discord` can then add the history before 2 December 2025; the bot needs View Channel and Read Message History in #welcome-doormat.
- **Discord history before 2 December 2025:** the weekly estimate is still there. With the bot token, `?backfill=discord` reads it from #welcome-doormat; or the browser can read further back.
- **Referrals per week:** the forum's referrals report covers a period that isn't recorded yet. Once it is known, Arrival routes can say "this week" and show how each route changes.
- **The forum report by itself:** with the Eurth.org connector's Data Explorer tools on (done in Discourse), a weekly scheduled task can run "Community Board: forum by week" and add posts and sign-ups history. This chat could not see the tools yet; a new chat should.
- **Better history than straight lines:** the history before 30 November 2026 is an estimate (forum members from sampled join dates, the rest as a straight line from the day each account started). Where archive.org has snapshots of a profile, real numbers can replace the estimate, week by week.
- **The checks every Eurth repo has:** accessibility (axe) and a smoke test in CI, Lighthouse on main, as in `@eurth/style`'s handbook. Today the deploy only builds the page.
- **Also from the handbook:** `CLAUDE.md`, `LICENSE` and `llms.txt`; security headers that let eurth.org show the board in a frame (`frame-ancestors`, today `'none'`); the footer's thanks as the shared footer has them.
- **The blue bar on the way up:** in the Eurth tools the blue bar slides back in when you scroll up (`@eurth/style` 1.15.0). The board draws its header by hand and does not do this yet; its "?" button is there all the way down.
- **New `@eurth/style` releases by themselves:** the board takes a new release only when it is next built (a push to `main`). The tools have a nightly update for this.
- **The tagline in the name's line:** "The community's numbers, every week" doesn't fit beside the six section links, so the board leaves it out. It could return as the section links move into a menu on narrow screens.

## 5 December 2026: About

- **About** (5 December): a window that says what the board does, where its numbers come from, that nothing about you is kept, where ideas go, and which keys it listens to, as on gov.eurth.org and flag.eurth.org. It opens from the About pill in the blue bar, from a "?" button at the right end of the name's line (so it is there wherever you are on the page) and with the ? key. The ? key can be switched off in the window, for speech input; the choice lasts for the visit.
- **The Tools menu on a phone** (5 December): the list ran off the left of the screen, because the Tools pill sits at the left there. `@eurth/style` 1.15.4 opens it under the blue bar, from edge to edge; the board takes it with its next build.
- **Section links, a little closer** (5 December): on a wide screen the "?" button takes 56px of the name's line, so the six section links sit 4px closer on each side and still fit at 1280px.

## 10 December 2026: Discord, real history

- **Discord, real history** (10 December): 314 days of Discord's member count, 2 December 2025 to 2 December 2026, read in the browser from Great A'Tuin's join and leave messages in #welcome-doormat. Each row is the count at the start of the day (Brussels time). They replace the dashed estimate on the chart without deleting it: rows are only added, and the 52 days that already had a row (51 weekly estimates and the reading of 30 November) kept it. The count went from 293 to 317 in the year; the bot's own numbers jump on 5–7 October (326) and 8 November (319).
- **Discord, every week** (10 December): with `DISCORD_BOT_TOKEN` set, the Monday run adds the start-of-day count for every day since the newest welcome row. Until then the Claude task "Eurth Board Discord welcome counts" (Mondays at 07:52 Brussels time) does the same in the browser on the Mac mini. Both only add rows. `?backfill=discord` now reads leave messages too and never replaces a row.
- **Both browser tasks on the Mac mini** (11 December): "Eurth Board weekly browser check-in" and "Eurth Board Discord welcome counts" now require the Mac mini, so they run where Chrome is.

## 9 December 2026

- **The weekly run on Mondays again:** Cloudflare counts day 1 as Sunday, so the run came a day early (6 December). It now says `MON`.
- **Fresh numbers, 9 December:** forum 1,080 members, 49 writers; NationStates 262; IIWiki 2,940 (20 new in 30 days); Discord 317 (37 online); Bluesky 14; Mastodon 3. From Orioni's browser: Patreon 14, X 66, Instagram 13, Reddit 9, Threads 1, podcast 14 episodes (no new one).

## 30 November 2026: the first week

The board went live at board.eurth.org, with real numbers from the first check-in.

- **Patreon, real history** (16:55): paid plus free members month by month since March 2019, read from Patreon's Active members chart, replace the estimate.
- **Section tabs in colour** (15:45): as on gov.eurth.org, each section has its own colour for its icon and its underline, the current section is bold, and the icon tips up when pointed at (not with reduced motion). The underline sits clear of the blue reading-progress line.
- **Section tabs on phones** (14:35): as on gov.eurth.org, the section links keep their names on narrow screens and scroll sideways under the name, with round arrows at the ends, faded edges, an underline on the current section, and the current section kept in view.
- **IIWiki milestones** (14:05): the 2,600th, 2,801st and 2,900th pages, as announced on the forum, are dots on the IIWiki line, and the estimate between them meets them. The details show the pace: about 4 new pages a week in early 2025, 8 in the first half of 2026, about 6.5 now.
- **Forum, real history** (13:55): forum members, active writers and sign-ups week by week since 2016, from the forum's Data Explorer report, replace the estimate.
- **NationStates, real history** (12:15, 12:30): the NationStates numbers come from Orioni's count sheet and replace the estimate: the Europa region from 2003, where the community lived until it moved to Eurth in April 2019, and the Eurth region since.
- **IIWiki** (11:50): a row for Eurth on IIWiki, read by the Worker every Monday: everything in Category:Eurth (2,937 on 30 November, the number the Eurth topics template shows) and what joined it in the last 30 days. History back to December 2024 is estimated from the dates pages joined the category.
- **Platforms A to Z** (11:50): Flight paths lists the forum and Writers first, then the platforms alphabetically.
- **Community Board** (11:25): the board's name, back to the one Stijn prefers, in the name's line, the page title, the search and sharing tags, the sharing card and the home-screen name.
- **Manifest** (11:06): the weekly summary is now the Manifest, with the clipboard-list icon, and speaks of a manifest. Links to `#report` still arrive there.
- **line-md icons that you see drawing** (11:06): as `@eurth/style` draws them, when they come into view and when pointed at or focused; a still drawing for reduced motion. Ticking a platform draws its tick; copy buttons turn the clipboard into a checked one.
- **A two-colour icon** (11:06): the figure in near-black straight on the yellow square. The same icon as favicon, Apple touch icon and Android icons, with a web manifest.
- **History, estimated** (11:00): weekly numbers back to December 2024, drawn as dashed lines in the sparklines and Flight paths; dots mark checked numbers only, and a change measured against an estimate shows "≈". Instagram starts on its first post (7 March 2026), Threads on 11 May 2026.
- **Every arrival route** (11:00): search engines, Eurth's platforms and sites, Facebook, email, the old Europans links and other sites, with Eurth's own in eurth-blue. Small sites are not named.
- **Neat chart filters** (11:00): joined pills for Platform or Total, numbers or % change, and 4w, 3mo, 6mo or 1y; platforms as checkboxes. The chart opens on a year.
- **The style guide's header** (11:00): the Tools menu, with only the tools whose door has opened (the Worker checks, not the visitor's clock), and the Deluminator. Forums, Map, News and Status live in the footer bar.
- **The icon and the sharing card** (10:27, 10:29): three people on a yellow tile instead of a landing plane; the card shows an anonymous growth chart and the address in an eurth-blue pill.
- **The board** (10:22): one Cloudflare Worker serves the page and the API and reads the public numbers every Monday into D1; a weekly browser check-in adds what servers can't read. Passengers, Arrivals, Flight paths, Boarding, Passport control and the weekly summary, with copy, share and download.

## Not planned

- **Analytics, trackers or cookies:** none. The page's security policy also blocks the scripts the eurth.org zone would inject.
- **Guesses as today's number:** a failed check-in saves nothing. Estimates exist only as history, and always look like estimates.
- **YouTube:** the channel is Stijn's personal account, so it stays off the board.
- **Podcast followers:** Spotify shows them only to the show's owner, so the board counts episodes.
- **A map of where members come from:** too complex for what it would tell.
