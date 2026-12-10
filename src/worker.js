// Community Board (board.eurth.org): the community's numbers, every week.
// Every Monday the cron reads the public APIs and saves one row per metric per day in D1.
// Numbers that need a signed-in browser (Instagram, Threads, X, Patreon, the podcast, and
// Reddit and Discord when they refuse the Worker) are written into D1 by the weekly browser
// check-in. Each row is a dated snapshot: a failed read saves nothing, never a guess.
//
// GET /                 the board, with this moment's data built into the page
// GET /api/board        everything the page shows, as JSON
// GET /api/latest       newest value of every metric
// GET /api/history?metric=a,b&weeks=52
// GET /api/metrics      what each metric is
// GET /api/runs         the last 20 collection runs and their errors
// POST /api/collect     runs a collection now ("Authorization: Bearer <COLLECT_KEY>")

import PAGE from './index.html';
import ICON from './icon.svg';
import OG from './og.png';
import TOUCH from './apple-touch-icon.png';
import ICON192 from './icon-192.png';
import ICON512 from './icon-512.png';
import FAV32 from './favicon-32.png';
import FAVICO from './favicon.ico';
import TOOLS from './tools.json';

const UA = 'eurth-board/1.0 (+https://board.eurth.org)';
const FORUM = 'https://eurth.org';
const IIWIKI = 'https://iiwiki.com/api.php'; // articles live at /w/<title>

const json = (data, status = 200) =>
  new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'cache-control': status === 200 ? 'public, max-age=300' : 'no-store',
    },
  });

async function getJSON(url, headers = {}) {
  const r = await fetch(url, { headers: { 'user-agent': UA, accept: 'application/json', ...headers } });
  if (!r.ok) throw new Error(`${url} answered ${r.status}`);
  return r.json();
}

// Each reader returns [[metric, value, source], ...]
const readers = {
  async forum() {
    const { about } = await getJSON(`${FORUM}/about.json`);
    const s = about.stats;
    const src = 'eurth.org/about.json';
    return [
      ['forum_members', s.users_count, src],
      ['forum_posts_7d', s.posts_7_days, src],
      ['forum_posts_30d', s.posts_30_days, src],
      ['forum_active_users_7d', s.active_users_7_days, src],
      ['forum_active_users_30d', s.active_users_30_days, src],
      ['forum_likes_7d', s.likes_7_days, src],
      ['forum_likes_30d', s.likes_30_days, src],
      ['forum_signups_7d', s.users_7_days, src],
      ['forum_signups_30d', s.users_30_days, src],
    ];
  },
  async writers() {
    // Members with at least one post this quarter: the directory is sorted by post count,
    // so count pages until the first member with none.
    let n = 0;
    for (let page = 0; page < 20; page++) {
      const d = await getJSON(`${FORUM}/directory_items.json?period=quarterly&order=post_count&page=${page}`);
      const items = d.directory_items || [];
      const posted = items.filter((i) => i.post_count > 0).length;
      n += posted;
      if (posted < items.length || items.length === 0) break;
    }
    return [['forum_active_90d', n, 'eurth.org members directory, this quarter']];
  },
  async roleplays() {
    const d = await getJSON(`${FORUM}/tags.json`);
    const all = [...(d.tags || []), ...((d.extras?.tag_groups || []).flatMap((g) => g.tags))];
    const count = (name) => all.find((t) => (t.name || t.text || t.id) === name)?.count ?? 0;
    const src = 'eurth.org/tags.json';
    return [
      ['rp_open', count('open-rp'), src],
      ['rp_semi_open', count('semi-open-rp'), src],
      ['rp_semi_closed', count('semi-closed-rp'), src],
      ['rp_closed', count('closed-rp'), src],
      ['rp_invite_only', count('invite-only-rp'), src],
    ];
  },
  async nationstates() {
    const r = await fetch('https://www.nationstates.net/cgi-bin/api.cgi?region=eurth&q=numnations', { headers: { 'user-agent': UA } });
    if (!r.ok) throw new Error(`NationStates answered ${r.status}`);
    const m = (await r.text()).match(/<NUMNATIONS>(\d+)<\/NUMNATIONS>/);
    if (!m) throw new Error('NationStates: no NUMNATIONS in the answer');
    return [['ns_nations', +m[1], 'NationStates API, NUMNATIONS']];
  },
  async discord(env) {
    // With the Eurth bot's token (secret DISCORD_BOT_TOKEN, var DISCORD_GUILD_ID) the count
    // comes from the server itself. Without it, the public invite answers, but Discord
    // sometimes rate-limits Cloudflare's shared addresses: wait as asked and try again.
    const bot = env.DISCORD_BOT_TOKEN && env.DISCORD_GUILD_ID;
    const url = bot
      ? `https://discord.com/api/v10/guilds/${env.DISCORD_GUILD_ID}?with_counts=true`
      : 'https://discord.com/api/v10/invites/brhxSws?with_counts=true';
    const headers = { 'user-agent': UA, ...(bot ? { authorization: `Bot ${env.DISCORD_BOT_TOKEN}` } : {}) };
    for (let attempt = 0; attempt < 3; attempt++) {
      const r = await fetch(url, { headers });
      if (r.status === 429) {
        const wait = Math.min(10, Number(r.headers.get('retry-after')) || 3);
        await new Promise((ok) => setTimeout(ok, wait * 1000));
        continue;
      }
      if (!r.ok) throw new Error(`Discord answered ${r.status}`);
      const d = await r.json();
      const src = bot ? 'Discord API, Eurth bot' : 'Discord invite API';
      return [
        ['discord_members', d.approximate_member_count, src],
        ['discord_online', d.approximate_presence_count, src],
      ];
    }
    throw new Error('Discord: still rate-limited after 3 tries');
  },
  async bluesky() {
    const d = await getJSON('https://public.api.bsky.app/xrpc/app.bsky.actor.getProfile?actor=eurth.bsky.social');
    return [
      ['bluesky_followers', d.followersCount, 'Bluesky public API'],
      ['bluesky_posts', d.postsCount, 'Bluesky public API'],
    ];
  },
  async mastodon() {
    const d = await getJSON('https://mastodon.social/api/v1/accounts/lookup?acct=eurth');
    return [
      ['mastodon_followers', d.followers_count, 'Mastodon API'],
      ['mastodon_posts', d.statuses_count, 'Mastodon API'],
    ];
  },
  async iiwiki() {
    // Eurth on IIWiki: everything in Category:Eurth, and how many joined it in the
    // last 30 days. IIWiki sits behind a Cloudflare check that can refuse servers; when it
    // does, the browser check-in reads the numbers instead.
    const d = await getJSON(`${IIWIKI}?action=query&prop=categoryinfo&titles=Category:Eurth&format=json&formatversion=2`);
    // size counts everything in the category (pages, files and subcategories), as
    // {{PAGESINCATEGORY:Eurth}} on Template:Eurth_topics does.
    const pages = d.query?.pages?.[0]?.categoryinfo?.size;
    const since = new Date(Date.now() - 30 * 864e5).toISOString();
    const added = await iiwikiMembers(since);
    return [
      ['iiwiki_articles', pages, 'IIWiki API, Category:Eurth'],
      ['iiwiki_new_30d', added.length, 'IIWiki API, pages added to Category:Eurth in 30 days'],
    ];
  },
  async reddit() {
    // Reddit often refuses cloud servers. When it does, the browser check-in fills this in.
    const d = await getJSON('https://www.reddit.com/r/Eurth/about.json');
    return [['reddit_members', d.data.subscribers, 'Reddit about.json']];
  },
};

// The articles in Category:Eurth with the time each joined it, newest first, back to `since`
// (an ISO time) or all of them.
async function iiwikiMembers(since) {
  const out = [];
  let cont = '';
  for (let i = 0; i < 40; i++) {
    const d = await getJSON(`${IIWIKI}?action=query&list=categorymembers&cmtitle=Category:Eurth&cmprop=title|timestamp&cmsort=timestamp&cmdir=desc&cmlimit=500&format=json&formatversion=2${since ? `&cmend=${since}` : ''}${cont}`);
    out.push(...(d.query?.categorymembers || []));
    if (!d.continue?.cmcontinue) break;
    cont = `&cmcontinue=${encodeURIComponent(d.continue.cmcontinue)}`;
  }
  return out;
}

// One-off: weekly history of Eurth's IIWiki articles, from the time each page joined the
// category. Pages that left it can't be seen, so this is saved as an estimate.
async function backfillIiwiki(env) {
  const all = await iiwikiMembers(null);
  const times = all.map((m) => m.timestamp.slice(0, 10)).sort();
  const today = new Date().toISOString().slice(0, 10);
  const monday = new Date(); monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const rows = [];
  for (let w = 1; w <= 104; w++) {
    const day = new Date(monday.getTime() - w * 7 * 864e5).toISOString().slice(0, 10);
    const n = times.filter((t) => t <= day).length;
    rows.push([day, n]);
  }
  const sql = `INSERT OR IGNORE INTO snapshots (day, metric, value, method, source, checked_at, note) VALUES (?1, 'iiwiki_articles', ?2, 'estimate', 'IIWiki API, dates pages joined Category:Eurth', ?3, 'Estimate: pages that left the category are not counted')`;
  await env.DB.batch(rows.map(([day, n]) => env.DB.prepare(sql).bind(day, n, today)));
  return { pages: all.length, weeks: rows.length, oldest: rows[rows.length - 1] };
}

// ---------- Discord's member count, from #welcome-doormat ----------
// The Eurth bot Great A'Tuin posts the server's member count on every join ("You are the 321st
// member") and every leave ("We are now 320 Eurthicans"). A discord_members row with method
// 'welcome' is the count at the START of that day in Brussels: the last count posted before
// midnight. Rows are only ever added (ON CONFLICT DO NOTHING): a row that is there stays.
const WELCOME_CHANNEL = '688391304530362417'; // #welcome-doormat
const DISCORD_EPOCH = 1420070400000n;
const brussels = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Brussels', year: 'numeric', month: '2-digit', day: '2-digit' });
const brusselsDay = (t) => brussels.format(new Date(t));
const nextDay = (d) => new Date(Date.parse(`${d}T12:00:00Z`) + 864e5).toISOString().slice(0, 10);
const snowflake = (ms) => ((BigInt(ms) - DISCORD_EPOCH) << 22n).toString();
const WELCOME_SQL = `INSERT INTO snapshots (day, metric, value, method, source, checked_at, note) VALUES (?1, 'discord_members', ?2, 'welcome', 'Welcome and leave messages in #welcome-doormat (Great A''Tuin)', ?3, 'Members at the start of the day (Brussels time): the last count the bot posted before midnight')
  ON CONFLICT(day, metric) DO NOTHING`;

// The member count in one message from the bot, or null.
function welcomeCount(m) {
  if (!m.author?.bot) return null;
  const text = [m.content, ...(m.embeds || []).flatMap((e) => [e.title, e.description])].filter(Boolean).join(' ');
  const hit = text.match(/We are now (\d[\d,.]*) Eurthicans/i) || text.match(/You are the (\d[\d,.]*)(?:st|nd|rd|th) member/i);
  const n = hit ? parseInt(hit[1].replace(/[,.]/g, ''), 10) : NaN;
  return Number.isFinite(n) && n > 0 && n < 1e6 ? n : null;
}

async function discordPage(env, channel, query) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const r = await fetch(`https://discord.com/api/v10/channels/${channel}/messages?limit=100&${query}`, {
      headers: { authorization: `Bot ${env.DISCORD_BOT_TOKEN}`, 'user-agent': UA },
    });
    if (r.status === 429) { await new Promise((ok) => setTimeout(ok, Math.min(10, Number(r.headers.get('retry-after')) || 2) * 1000)); continue; }
    if (!r.ok) throw new Error(`Discord #welcome-doormat answered ${r.status}`);
    return r.json();
  }
  throw new Error('Discord #welcome-doormat: still rate-limited after 5 tries');
}

// Every Monday: the start-of-day count for each day since the newest 'welcome' row, up to today.
// Needs the Eurth bot's token (DISCORD_BOT_TOKEN) with Read Message History in #welcome-doormat.
// Without it, the weekly Claude task "Eurth board Discord welcome counts" fills the same rows.
async function discordWelcomeDays(env) {
  if (!env.DISCORD_BOT_TOKEN) return { skipped: 'DISCORD_BOT_TOKEN is not set' };
  const last = await env.DB.prepare(`SELECT day, value FROM snapshots WHERE metric = 'discord_members' AND method = 'welcome' ORDER BY day DESC LIMIT 1`).first();
  if (!last) return { skipped: 'no welcome row to start from' };
  const today = brusselsDay(Date.now());
  if (last.day >= today) return { saved: 0 };
  // Read every message from a little before the start of that day (UTC is at most 2 hours behind Brussels).
  let after = snowflake(Date.parse(`${last.day}T00:00:00Z`) - 3 * 3600e3);
  const events = [];
  for (let page = 0; page < 40; page++) {
    const ms = await discordPage(env, WELCOME_CHANNEL, `after=${after}`);
    if (!ms.length) break;
    for (const m of ms) {
      const n = welcomeCount(m);
      if (n != null) events.push([m.timestamp, n]);
      if (BigInt(m.id) > BigInt(after)) after = m.id;
    }
    if (ms.length < 100) break;
  }
  events.sort((a, b) => (a[0] < b[0] ? -1 : 1));
  let count = last.value;
  let i = 0;
  const rows = [];
  for (let d = nextDay(last.day); d <= today; d = nextDay(d)) {
    for (; i < events.length && brusselsDay(events[i][0]) < d; i++) if (brusselsDay(events[i][0]) >= last.day) count = events[i][1];
    rows.push([d, count]);
  }
  const at = new Date().toISOString();
  if (rows.length) await env.DB.batch(rows.map(([d, n]) => env.DB.prepare(WELCOME_SQL).bind(d, n, at)));
  return { saved: rows.length, from: rows[0]?.[0] || null, to: rows[rows.length - 1]?.[0] || null, messages: events.length };
}

// One-off, for history older than the first 'welcome' row: reads `pages` x 100 messages older than
// `before` and returns the next `before`, so the Worker stays inside the free plan's limits.
// Each day that had a count gives the next day's start-of-day count. Adds rows only, never
// replaces one. `dry=1` only returns sample texts and the count found in each.
async function backfillDiscord(env, url) {
  if (!env.DISCORD_BOT_TOKEN) return { error: 'DISCORD_BOT_TOKEN is not set' };
  const channel = url.searchParams.get('channel') || WELCOME_CHANNEL;
  if (!/^\d{5,25}$/.test(channel)) return { error: 'Give ?channel=<channel id>' };
  const pages = Math.min(40, Math.max(1, parseInt(url.searchParams.get('pages') || '8', 10)));
  const dry = url.searchParams.get('dry') === '1';
  let before = url.searchParams.get('before') || '';
  const seen = [];
  let done = false;
  for (let i = 0; i < pages; i++) {
    const ms = await discordPage(env, channel, before ? `before=${before}` : '');
    if (!ms.length) { done = true; break; }
    for (const m of ms) seen.push({ t: m.timestamp, n: welcomeCount(m), text: m.content || m.embeds?.[0]?.description || '' });
    before = ms[ms.length - 1].id;
  }
  if (dry) return { before, done, sample: seen.slice(0, 10).map((m) => ({ t: m.t, count: m.n, text: m.text.slice(0, 200) })) };
  const lastOfDay = new Map(); // Brussels day -> [time, count] of its last count
  for (const m of seen) {
    if (m.n == null) continue;
    const d = brusselsDay(m.t);
    if (!lastOfDay.has(d) || lastOfDay.get(d)[0] < m.t) lastOfDay.set(d, [m.t, m.n]);
  }
  const at = new Date().toISOString();
  const rows = [...lastOfDay].map(([d, [, n]]) => [nextDay(d), n]).filter(([d]) => d <= brusselsDay(Date.now()));
  if (rows.length) await env.DB.batch(rows.map(([d, n]) => env.DB.prepare(WELCOME_SQL).bind(d, n, at)));
  const days = rows.map(([d]) => d).sort();
  return { before, done, messages: seen.length, counts: seen.filter((m) => m.n != null).length, days: rows.length, from: days[0] || null, to: days[days.length - 1] || null };
}

async function collect(env, trigger) {
  const now = new Date();
  const day = now.toISOString().slice(0, 10);
  const at = now.toISOString();
  const errors = [];
  const rows = [];
  const results = await Promise.allSettled(Object.entries(readers).map(async ([name, fn]) => [name, await fn(env)]));
  for (const r of results) {
    if (r.status === 'rejected') { errors.push(String(r.reason?.message || r.reason)); continue; }
    for (const [metric, value, source] of r.value[1]) {
      if (typeof value === 'number' && Number.isFinite(value)) rows.push([metric, value, source]);
      else errors.push(`${metric}: no number`);
    }
  }
  const sql = `INSERT INTO snapshots (day, metric, value, method, source, checked_at) VALUES (?1, ?2, ?3, 'api', ?4, ?5)
    ON CONFLICT(day, metric) DO UPDATE SET value = excluded.value, method = excluded.method, source = excluded.source, checked_at = excluded.checked_at`;
  if (rows.length) await env.DB.batch(rows.map(([m, v, s]) => env.DB.prepare(sql).bind(day, m, v, s, at)));
  // After the readings, so a reading of today stays as it is.
  try { await discordWelcomeDays(env); } catch (e) { errors.push(String(e.message || e)); }
  await env.DB.prepare('INSERT INTO runs (started_at, trigger, saved, errors) VALUES (?1, ?2, ?3, ?4)')
    .bind(at, trigger, rows.length, errors.length ? JSON.stringify(errors) : null).run();
  return { day, saved: rows.length, errors };
}

// ---------- what the page shows ----------

const FORUM_TTL = 900; // seconds the forum lists and the page are cached
const RP_TAGS = [['open', 'open-rp'], ['semiopen', 'semi-open-rp'], ['semiclosed', 'semi-closed-rp'], ['closed', 'closed-rp'], ['inviteonly', 'invite-only-rp']];

async function forumLists() {
  const site = await getJSON(`${FORUM}/site.json`);
  const cats = Object.fromEntries((site.categories || []).map((c) => [c.id, c.name]));
  const roleplays = [];
  await Promise.all(RP_TAGS.map(async ([status, tag]) => {
    try {
      const d = await getJSON(`${FORUM}/tag/${tag}.json`);
      for (const t of d.topic_list?.topics || []) {
        roleplays.push([status, t.title, t.slug, t.id, cats[t.category_id] || '', t.posts_count, (t.posters || []).length, (t.last_posted_at || t.created_at || '').slice(0, 10)]);
      }
    } catch { /* a tag nobody has used yet answers 404 */ }
  }));
  roleplays.sort((a, b) => (a[7] < b[7] ? 1 : -1));
  const rpTag = Object.fromEntries(roleplays.map((r) => [r[3], r[0]]));
  const top = await getJSON(`${FORUM}/top.json?period=weekly`);
  const hot = (top.topic_list?.topics || []).slice(0, 6).map((t) => [t.title, t.slug, t.id, cats[t.category_id] || '', t.posts_count, rpTag[t.id] || null]);
  const hi = await getJSON(`${FORUM}/c/hello-my-name-is/5.json`);
  const users = Object.fromEntries((hi.users || []).map((u) => [u.id, u]));
  const avatar = (u) => {
    if (!u?.avatar_template) return null;
    const src = u.avatar_template.replace('{size}', '96');
    return src.startsWith('http') ? src : src.startsWith('//') ? `https:${src}` : `${FORUM}${src}`;
  };
  const hello = (hi.topic_list?.topics || []).filter((t) => !t.pinned && !t.pinned_globally && !/^About the /.test(t.title) && t.id > 100)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1)).slice(0, 6)
    .map((t) => {
      const op = users[(t.posters || []).find((p) => /original poster/i.test(p.description || ''))?.user_id ?? t.posters?.[0]?.user_id];
      return [t.title, t.slug, t.id, t.created_at.slice(0, 10), t.posts_count, op?.username || null, avatar(op)];
    });
  return { roleplays, hot, hello };
}

async function buildBoard(env) {
  const latestQ = env.DB.prepare(
    `SELECT s.metric, s.day, s.value, s.method, s.source FROM snapshots s
     WHERE s.method != 'estimate' AND s.day = (SELECT MAX(day) FROM snapshots t WHERE t.metric = s.metric AND t.method != 'estimate')`).all();
  const histQ = env.DB.prepare(`SELECT metric, day, value, method FROM snapshots WHERE day >= date('now', '-2 years') ORDER BY metric, day`).all();
  const runQ = env.DB.prepare(`SELECT started_at, trigger, saved, errors FROM runs WHERE trigger = 'cron' ORDER BY id DESC LIMIT 1`).first();
  const refDayQ = env.DB.prepare('SELECT MAX(day) AS day FROM referrals').first();
  const [latest, hist, run, refDay] = await Promise.all([latestQ, histQ, runQ, refDayQ]);
  const refs = refDay?.day ? (await env.DB.prepare('SELECT referrer, route, visits, source FROM referrals WHERE day = ?1 ORDER BY visits DESC').bind(refDay.day).all()).results : [];
  const history = {};
  for (const r of hist.results) (history[r.metric] ||= []).push([r.day, r.value, r.method]);
  let forum = { roleplays: [], hot: [], hello: [], error: null };
  try { forum = { ...(await forumLists()), error: null }; } catch (e) { forum.error = String(e.message || e); }
  return {
    generated: new Date().toISOString(),
    latest: Object.fromEntries(latest.results.map((r) => [r.metric, { value: r.value, day: r.day, method: r.method, source: r.source }])),
    history,
    run: run || null,
    referrals: { day: refDay?.day || null, source: refs[0]?.source || null, rows: refs.map((r) => [r.referrer, r.route, r.visits]) },
    ...forum,
    // The Tools menu: only tools whose door has opened, checked here and not in the visitor's browser.
    tools: TOOLS.tools
      .filter((t) => (t.kind === 'tool' || t.kind === 'hub') && Date.parse(t.launch) <= Date.now())
      .map(({ name, url, pitch, kind }) => ({ name, url, pitch, kind })),
  };
}

async function cached(key, ctx, make) {
  const cache = caches.default;
  const req = new Request(`https://board.eurth.org/__cache/${key}`);
  const hit = await cache.match(req);
  if (hit) return hit.json();
  const value = await make();
  ctx.waitUntil(cache.put(req, new Response(JSON.stringify(value), { headers: { 'cache-control': `max-age=${FORUM_TTL}` } })));
  return value;
}

const page = (data, head) =>
  new Response(head ? null : PAGE.replace('/*__BOARD_DATA__*/null', () => JSON.stringify(data).replace(/</g, '\\u003c')), {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=300',
      'content-security-policy': "default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data: https:; font-src data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'",
      'referrer-policy': 'strict-origin-when-cross-origin',
      'x-content-type-options': 'nosniff',
    },
  });

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(collect(env, 'cron'));
  },

  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'authorization' } });
    }
    if (url.pathname === '/api/collect' && request.method === 'POST') {
      const key = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
      if (!env.COLLECT_KEY || key !== env.COLLECT_KEY) return json({ error: 'Not allowed' }, 401);
      if (url.searchParams.get('backfill') === 'iiwiki') return json(await backfillIiwiki(env));
      if (url.searchParams.get('backfill') === 'discord') return json(await backfillDiscord(env, url));
      return json(await collect(env, 'manual'));
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') return json({ error: 'Use GET' }, 405);
    if (url.pathname === '/' || url.pathname === '/index.html') return page(await cached('board', ctx, () => buildBoard(env)), request.method === 'HEAD');
    if (url.pathname === '/api/board') return json(await cached('board', ctx, () => buildBoard(env)));
    const file = (body, type) => new Response(body, { headers: { 'content-type': type, 'cache-control': 'public, max-age=86400' } });
    if (url.pathname === '/icon.svg') return file(ICON, 'image/svg+xml');
    if (url.pathname === '/favicon.ico') return file(FAVICO, 'image/x-icon');
    if (url.pathname === '/favicon-32.png') return file(FAV32, 'image/png');
    if (url.pathname === '/og.png') return file(OG, 'image/png');
    if (url.pathname === '/apple-touch-icon.png') return file(TOUCH, 'image/png');
    if (url.pathname === '/icon-192.png') return file(ICON192, 'image/png');
    if (url.pathname === '/icon-512.png') return file(ICON512, 'image/png');
    if (url.pathname === '/manifest.webmanifest') return file(JSON.stringify({
      name: 'Community Board by Eurth', short_name: 'Community Board', description: "The Eurth community's numbers, every week.",
      start_url: '/', scope: '/', display: 'standalone', background_color: '#ffd100', theme_color: '#ffd100',
      icons: [
        { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
      ],
    }), 'application/manifest+json');
    if (url.pathname === '/sitemap.xml') return file(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://board.eurth.org/</loc><changefreq>weekly</changefreq></url></urlset>\n`, 'application/xml');
    if (url.pathname === '/robots.txt') return file('User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: https://board.eurth.org/sitemap.xml\n', 'text/plain');
    if (url.pathname === '/api/latest') {
      const { results } = await env.DB.prepare(
        `SELECT s.metric, s.day, s.value, s.method, s.source, s.checked_at, m.label, m.platform, m.unit, m.kind, m.url
         FROM snapshots s JOIN metrics m USING (metric)
         WHERE s.day = (SELECT MAX(day) FROM snapshots t WHERE t.metric = s.metric) ORDER BY m.platform, s.metric`).all();
      return json({ checked: results.reduce((a, r) => (r.day > a ? r.day : a), ''), metrics: results });
    }
    if (url.pathname === '/api/history') {
      const weeks = Math.min(520, Math.max(1, parseInt(url.searchParams.get('weeks') || '52', 10) || 52));
      const since = new Date(Date.now() - weeks * 7 * 864e5).toISOString().slice(0, 10);
      const want = (url.searchParams.get('metric') || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 40);
      const q = want.length
        ? env.DB.prepare(`SELECT metric, day, value, method FROM snapshots WHERE day >= ?1 AND metric IN (${want.map((_, i) => `?${i + 2}`).join(',')}) ORDER BY metric, day`).bind(since, ...want)
        : env.DB.prepare('SELECT metric, day, value, method FROM snapshots WHERE day >= ?1 ORDER BY metric, day').bind(since);
      const { results } = await q.all();
      const series = {};
      for (const r of results) (series[r.metric] ||= []).push({ day: r.day, value: r.value, method: r.method });
      return json({ since, series });
    }
    if (url.pathname === '/api/metrics') {
      const { results } = await env.DB.prepare('SELECT * FROM metrics ORDER BY platform, metric').all();
      return json({ metrics: results });
    }
    if (url.pathname === '/api/runs') {
      const { results } = await env.DB.prepare('SELECT * FROM runs ORDER BY id DESC LIMIT 20').all();
      return json({ runs: results.map((r) => ({ ...r, errors: r.errors ? JSON.parse(r.errors) : [] })) });
    }
    return json({ error: 'Not found', try: ['/', '/api/board', '/api/latest', '/api/history', '/api/metrics', '/api/runs'] }, 404);
  },
};
