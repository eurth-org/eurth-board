# Handoff: Discord history for Community Board

> **10 December 2026:** the history since 2 December 2025 is in D1 (method `welcome`, start-of-day counts), and the Worker now adds new days itself once `DISCORD_BOT_TOKEN` is set. What is left from this handoff: step 6 (the token) and, if wanted, the history before 2 December 2025 with `?backfill=discord`. Rows are only added now (`ON CONFLICT DO NOTHING`); ignore the `DO UPDATE` in step 5.

A task for Claude Code on Orioni's Mac. Paste everything below the line into Claude Code, started in a folder that holds both repos (or let it clone them).

---

Fill in the real history of Eurth's Discord member count on Community Board (https://board.eurth.org), and let the board read Discord every Monday.

## Context

- Repo `eurth-org/eurth-board`: one Cloudflare Worker (`src/worker.js`) that serves the board and saves weekly numbers in the D1 database `eurth-heartbeat` (id `a90cf09a-67c4-44ef-9904-1f21f311efc8`), table `snapshots(day, metric, value, method, source, checked_at, note)`, unique on `(day, metric)`. Read `README.md` and `roadmap.md` first.
- The Discord metric is `discord_members`. Today it has one real row (30 November 2026) and a dashed straight-line estimate before it (`method = 'estimate'`).
- Every welcome message in the Eurth Discord channel **#welcome-doormat** says how many members the server had when someone joined. Those numbers are the real history.
- Eurth's Discord server (guild) id: `274678876242837505`.
- Orioni's own bot (the Discord Digest bot, repo `eurth-org/quill`) has a token. Look for it in that repo's local `.env` or ask Orioni. **Never print the token, never commit it, never paste it into chat or a file in a repo.**

## Steps

1. **Bot access.** With the token, call `GET https://discord.com/api/v10/guilds/274678876242837505/channels` (header `Authorization: Bot <token>`) and find the channel named `welcome-doormat`. Note its id. If the bot is not in the guild or can't see the channel, stop and tell Orioni what permission is missing (View Channel and Read Message History on #welcome-doormat).
2. **Look before you parse.** Read the newest 20 messages of the channel (`GET /channels/<id>/messages?limit=20`). Show Orioni 3 examples of the text (content plus embed title, description, fields and footer) and the number you would take from each. Write the pattern that finds the member count; ignore messages without one.
3. **Read the whole channel locally**, newest to oldest (`?limit=100&before=<oldest id so far>`), respecting `429` and `retry-after`. For each day keep the member count of the **last** welcome that day. Keep the raw results in a local CSV outside the repos (date, count, message id).
4. **Check the result.** The newest count must be close to the board's 30 November number (`SELECT value FROM snapshots WHERE metric='discord_members' AND day='2026-11-30'`). Counts should mostly rise by one per welcome; list any jumps of more than 20 so Orioni can look.
5. **Write to D1** with `npx wrangler d1 execute eurth-heartbeat --remote --file <sql>` from the `eurth-board` repo (Orioni's wrangler login). One row per day before 2026-11-30:
   ```sql
   INSERT INTO snapshots (day, metric, value, method, source, checked_at, note)
   VALUES ('2019-05-02', 'discord_members', 123, 'welcome', 'Welcome messages in #welcome-doormat', '<now, ISO>', 'The member count in the last welcome message of that day')
   ON CONFLICT(day, metric) DO UPDATE SET value = excluded.value, method = excluded.method, source = excluded.source, note = excluded.note
   WHERE snapshots.method IN ('estimate', 'welcome');
   ```
   Then remove nothing: rows with `method = 'estimate'` for days that now have a welcome row are already replaced; leave the others (the page draws estimates dashed).
6. **Weekly reading.** Store the token as a Worker secret so the Monday cron asks Discord with the bot: from the `eurth-board` repo run `npx wrangler secret put DISCORD_BOT_TOKEN` and paste the token at the prompt. Leave `DISCORD_GUILD_ID` as it is.
7. **Check the board.** The page caches its data for 15 minutes. Then open https://board.eurth.org, click the Discord row and confirm a solid line with dots where the history is real. The page already knows `method = 'welcome'` ("from a welcome message in #welcome-doormat").
8. **Write it down** in `eurth-board`: add a line to `roadmap.md` under the latest release (what was done, with the date) and to `docs/feedback-log.md` (point 38: done), and update the Discord line in "Next". Commit with a clear message and push to `main` (the push deploys).

## Notes

- The Worker also has a keyed, resumable `POST /api/collect?backfill=discord&channel=<id>` that does steps 3 and 5 from Cloudflare. The local route above is simpler and needs no key; use either.
- Ask Orioni before deleting anything. Don't change other metrics.
- Report back in short, plain sentences: what you did, did it work, what Orioni does now.
