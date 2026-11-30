# One-off: turn the claude.ai mockup (src.html) into the board's page template (page/board.src.html).
import re, sys
src = open(sys.argv[1]).read()
out = sys.argv[2]

def rep(a, b, cnt=1):
    global src
    assert src.count(a) == cnt, (src.count(a), a[:90])
    src = src.replace(a, b)

# head: drop the mockup's title, meta and Google Fonts
src = src[src.index('<style>'):]
# script: data block plus the page script
i = src.index('<script>')
src = src[:i] + '<script id="board-data" type="application/json">/*__BOARD_DATA__*/null</script>\n<script>\n/*__BOARD_JS__*/\n</script>\n'

rep('<span style="font:var(--type-pill)">Arrivals</span>\n', '')
rep('<a class="eu-brand" href="#passengers" title="Community board: back to the top"><span class="eu-yurt" aria-hidden="true">__YURT__</span><span class="eu-brand-name">Community board</span>',
    '<a class="eu-brand" href="#passengers" title="Eurth Board: back to the top"><span class="eu-yurt eu-mark" aria-hidden="true">__ICON__</span><span class="eu-brand-name">Board</span>')
rep("people online and newcomers. Checked on 30 November 2026.</dd>", "people online and newcomers. Checked on <span id=\"checked\"></span>.</dd>")
src = re.sub(r'<div class="milestone">.*?</div></div>', '<div class="milestone"><span data-i="fa:flagCheckered"></span><span id="ms-text"></span><div class="bar" role="img"><i id="ms-bar" style="width:0"></i></div></div>', src, count=1, flags=re.S)
rep('<small>Week 49, Monday 30 November 2026</small>', '<small id="bweek"></small>')
src = re.sub(r'<span>Lines before today are sa[^<]*</span>', '<span>Each number is a dated snapshot. History starts on 30 November 2026.</span>', src, count=1)
rep('Dots are checked numbers. Lines between them are sample history for now. % change compares each platform with the start of the period.',
    'Each dot is a weekly number. % change compares each platform with the start of the period. All together adds up the platforms, so one person can count more than once.')
src = re.sub(r'<div class="legendnote">.*?</div>', '<div class="legendnote"><span><svg width="12" height="12"><circle cx="6" cy="6" r="4.5" fill="currentColor"/></svg>Weekly number</span><span>Use the arrow keys on the chart to step through weeks.</span></div>', src, count=1, flags=re.S)
rep('<div class="stat"><div class="v">9</div><div class="k">New accounts in the last 30 days</div></div>', '<div class="stat"><div class="v" id="st-30"></div><div class="k">New members in the last 30 days</div></div>')
rep('<div class="stat"><div class="v">1</div><div class="k">New account in the last 7 days</div></div>', '<div class="stat"><div class="v" id="st-7"></div><div class="k" id="st-7-k">New members in the last 7 days</div></div>')
rep('<div class="stat"><div class="v">5</div><div class="k">Introductions in November</div></div>', '<div class="stat"><div class="v" id="st-in"></div><div class="k" id="st-in-k">Introductions this month</div></div>')
src = re.sub(r"<p>379 visits by the site they came from\.[^<]*</p>", '<p id="routes-lead"></p>', src, count=1)
rep("<p>Checked on 30 November 2026.</p><div class=\"scroll\"><table class=\"srctable\">", "<p id=\"src-when\"></p><div class=\"scroll\"><table class=\"srctable\">")
src = re.sub(r'<p><span data-i="fa:flask"></span><span>A mockup\..*?</span></p>', '<p><span data-i="fa:clock"></span><span>The numbers are saved every Monday by a small Cloudflare Worker, and history starts on 30 November 2026. Forum lists refresh every 15 minutes.</span></p>', src, count=1, flags=re.S)
rep('<div class="list"><h3><span data-i="fa:route"></span>Arrival routes</h3>', '<div class="list"><h3><span data-i="fa:route"></span>Arrival routes</h3>')
# avatars in "Freshly stamped"
rep('.list .side{', '.list li.withav{grid-template-columns:44px minmax(0,1fr) auto;column-gap:14px}\n.list li.withav a,.list li.withav .meta{grid-column:2}\n.list li.withav .side{grid-column:3}\n.av{grid-row:1/span 2;align-self:center;width:44px;height:44px;border-radius:10%;overflow:hidden;display:grid;place-items:center;background:var(--accent-fill);color:#fff;font:700 18px/1 var(--font-sans)}\n.av::before{content:attr(data-l)}\n.av img{grid-area:1/1;width:100%;height:100%;object-fit:cover}\n.av:has(img)::before{content:none}\n.list .side{')
# the board's own mark in the masthead
src = src.replace('.eu-masthead .eu-bar{flex-wrap:nowrap;gap:12px}', '.eu-masthead .eu-bar{flex-wrap:nowrap;gap:12px}\n.eu-mark svg{width:100%;height:100%;display:block}')
src = src.replace('.samplebadge{display:inline-flex;gap:6px;align-items:center;padding:2px 10px;border-radius:999px;border:1.5px dashed var(--caution-text);color:var(--caution-text);font:700 13px/20px var(--font-sans)}\n', '')

HEAD = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Eurth Board: the community's numbers, every week</title>
<meta name="description" content="How Eurth is doing this week: forum members, active writers, open roleplays, newcomers and every Eurth platform from NationStates to Discord, on one airport-style board.">
<link rel="canonical" href="https://board.eurth.org/">
<meta name="theme-color" content="#ffd100">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Eurth">
<meta property="og:url" content="https://board.eurth.org/">
<meta property="og:title" content="Eurth Board: the community's numbers, every week">
<meta property="og:description" content="Members, writers, open roleplays and newcomers across the forum, NationStates, Discord and every Eurth platform. Updated every Monday.">
<meta property="og:image" content="https://board.eurth.org/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Eurth Board: a yellow airport sign with a split-flap arrivals board of Eurth's platforms, all on time.">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Eurth Board: the community's numbers, every week">
<meta name="twitter:description" content="Members, writers, open roleplays and newcomers across every Eurth platform. Updated every Monday.">
<meta name="twitter:image" content="https://board.eurth.org/og.png">
<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"WebPage","@id":"https://board.eurth.org/#page","url":"https://board.eurth.org/","name":"Eurth Board","description":"The Eurth community's numbers, every week: forum members, active writers, open roleplays, newcomers and every Eurth platform.","inLanguage":"en","isPartOf":{"@type":"WebSite","name":"Eurth","url":"https://eurth.org/"},"publisher":{"@id":"https://eurth.org/#org"}},{"@type":"Dataset","name":"Eurth community numbers","description":"Weekly snapshots of Eurth's forum, roleplay and social platform numbers since 30 November 2026.","url":"https://board.eurth.org/","temporalCoverage":"2026-11-30/..","isAccessibleForFree":true,"distribution":[{"@type":"DataDownload","encodingFormat":"application/json","contentUrl":"https://board.eurth.org/api/board"}],"creator":{"@id":"https://eurth.org/#org"}},{"@type":"Organization","@id":"https://eurth.org/#org","name":"Eurth","url":"https://eurth.org/","sameAs":["https://www.reddit.com/r/Eurth","https://www.nationstates.net/region=eurth","https://bsky.app/profile/eurth.bsky.social","https://mastodon.social/@eurth","https://x.com/EurthNews","https://www.instagram.com/eurth_rp/","https://www.threads.com/@eurth_rp","https://www.patreon.com/cw/eurth"]}]}</script>
<style>
@font-face{font-family:"Barlow Condensed";font-weight:600;font-display:swap;src:url(data:font/woff2;base64,__FONT600__) format("woff2")}
@font-face{font-family:"Barlow Condensed";font-weight:700;font-display:swap;src:url(data:font/woff2;base64,__FONT700__) format("woff2")}
</style>
'''
src = HEAD + src.replace('</head>', '') .replace('<style>\n/*__EURTH_CSS__*/', '<style>\n/*__EURTH_CSS__*/', 1)
src = src.replace('<header class="eu-header" id="top">', '</head>\n<body>\n<a class="eu-skip vh" href="#main">Skip to the numbers</a>\n<header class="eu-header" id="top">', 1)
src += '</body>\n</html>\n'
open(out, 'w').write(src)
print('ok', len(src))
