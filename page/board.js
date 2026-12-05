{
const ICONS=__ICONS__;
const D=JSON.parse(document.getElementById("board-data").textContent||"null")||{};
const HOME="https://board.eurth.org";
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let lineSeq=0;
const ic=n=>n.startsWith("ln:")?`<span class="ic eu-line" aria-hidden="true">${(ICONS[n]||"").replaceAll("Q0Q","_"+(++lineSeq))}</span>`:`<span class="ic" aria-hidden="true">${ICONS[n]||""}</span>`;
const fmt=n=>n==null?"–":Math.round(n).toLocaleString("en-GB");
const calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
const $=s=>document.querySelector(s);
const fill=()=>document.querySelectorAll("[data-i]").forEach(el=>{const n=el.dataset.i;el.removeAttribute("data-i");el.insertAdjacentHTML("afterbegin",ic(n))});
const setText=(sel,t)=>{const el=$(sel);if(el)el.textContent=t};
const replayLines=root=>{if(calm||!root)return;root.querySelectorAll("svg.eu-line-moving").forEach(s=>{try{s.setCurrentTime(0)}catch(e){}})};

/* ---------- dates and weeks ---------- */
const DAY=864e5;
const toD=s=>new Date(s+"T00:00:00Z");
const iso=d=>d.toISOString().slice(0,10);
const monday=d=>{const x=new Date(d);x.setUTCDate(x.getUTCDate()-(x.getUTCDay()+6)%7);return x};
const day=d=>d.toLocaleDateString("en-GB",{day:"numeric",month:"short",timeZone:"UTC"});
const dayY=d=>d.toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
const short=s=>{const d=toD(s);return d.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:s.slice(0,4)===LAST.slice(0,4)?undefined:"numeric",timeZone:"UTC"})};
const isoWeek=d=>{const t=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()));const n=(t.getUTCDay()+6)%7;t.setUTCDate(t.getUTCDate()-n+3);const f=new Date(Date.UTC(t.getUTCFullYear(),0,4));return 1+Math.round(((t-f)/DAY-3+((f.getUTCDay()+6)%7))/7)};
const L=D.latest||{};
const val=m=>L[m]?.value??null;
const LAST=Object.values(L).map(v=>v.day).sort().pop()||iso(new Date());
const END=monday(toD(LAST));
const N=53;const W=[];for(let i=N-1;i>=0;i--)W.push(new Date(END.getTime()-i*7*DAY));
const FIRST=Object.entries(D.history||{}).filter(([m])=>m!=="podcast_episodes").flatMap(([,r])=>r.map(x=>x[0])).sort()[0]||LAST;
function weekly(metric){const v=Array(N).fill(null),m=Array(N).fill(null);for(const [d,x,meth] of (D.history?.[metric]||[])){const i=Math.round((monday(toD(d))-W[0])/(7*DAY));if(i>=0&&i<N){v[i]=x;m[i]=meth}}return{v,m}}
const methodName={api:"read by the Worker",browser:"read in the browser",derived:"from episode dates",estimate:"estimate, not a checked number",sheet:"from Orioni's NationStates count sheet",report:"from the forum's Data Explorer report",milestone:"a milestone announced on the forum",welcome:"from a welcome message in #welcome-doormat",chart:"read from Patreon's Active members chart"};
const EST="estimate";
function before(metric,days){const rows=D.history?.[metric]||[];const lim=iso(new Date(toD(LAST).getTime()-days*DAY));let r=null;for(const x of rows)if(x[0]<=lim)r=x;return r}

/* ---------- platforms ---------- */
const P=[
 {id:"forum",metric:"forum_members",code:"EU 001",name:"Forum members",short:"Forum",icon:"fab:discourse",unit:"registered members",kind:"audience",how:"API",url:"https://eurth.org",handle:"eurth.org",color:"#2698d4",note:"History since 2016 comes from the forum's own Data Explorer report (docs/forum-history.sql), lowered by 6 so it meets today's count: the report also counts 6 accounts the forum leaves out."},
 {id:"active",metric:"forum_active_90d",code:"EU 002",name:"Active writers",short:"Writers",icon:"fa:penNib",unit:"posted in the last 90 days",kind:"activity",how:"API",url:"https://eurth.org/u?order=post_count&period=quarterly",handle:"Members directory, this quarter",color:"#12a89d",note:"History since 2016 comes from the forum's own Data Explorer report: members who posted in the 13 weeks before each Monday, lowered by 5 so it meets the members directory today."},
 {id:"ns",metric:"ns_nations",code:"NS 010",name:"NationStates",short:"NationStates",icon:"fa:flag",unit:"nations in the Eurth region",kind:"audience",how:"API",url:"https://www.nationstates.net/region=eurth",handle:"region=eurth",color:"#f1592a",note:"History comes from Orioni's count sheet, \"Europa and Eurth nation count history\": the Europa region from 2003, where the community lived until it moved to Eurth in April 2019, and the Eurth region since."},
 {id:"discord",metric:"discord_members",code:"DC 020",name:"Discord",short:"Discord",icon:"ln:discord",unit:"server members",kind:"audience",how:"API",url:"https://discord.gg/brhxSws",handle:"Eurth.org server",color:"#7b5cd6",extra:()=>val("discord_online")!=null?`${fmt(val("discord_online"))} online when checked`:null},
 {id:"reddit",metric:"reddit_members",code:"RD 030",name:"Reddit",short:"Reddit",icon:"ln:reddit",unit:"members of r/Eurth",kind:"audience",how:"Browser",url:"https://www.reddit.com/r/Eurth",handle:"r/Eurth",color:"#ff6a3d",note:"Reddit refuses requests from Cloudflare, so the weekly browser check-in reads this number."},
 {id:"podcast",metric:"podcast_episodes",code:"PC 040",name:"Eurth Deep Dive",short:"Podcast",icon:"ln:spotify",unit:"podcast episodes",kind:"output",how:"Browser",url:"https://open.spotify.com/show/3y9lDacl6Lj63SUYj321Sb",handle:"Spotify",color:"#bf1e2e",note:"Spotify shows follower numbers only to the show's owner, so the board counts episodes."},
 {id:"patreon",metric:"patreon_members",code:"PT 050",name:"Patreon",short:"Patreon",icon:"fab:patreon",unit:"members",kind:"audience",how:"Browser",url:"https://www.patreon.com/cw/eurth",handle:"patreon.com/cw/eurth",color:"#f96854",note:"Paid and free members together. History since March 2019 is read from Patreon's own Active members chart, month by month: 3 paid members at the start, free members since October 2023, and 5 paid plus 9 free now."},
 {id:"bluesky",metric:"bluesky_followers",code:"BS 060",name:"Bluesky",short:"Bluesky",icon:"fab:bluesky",unit:"followers",kind:"audience",how:"API",url:"https://bsky.app/profile/eurth.bsky.social",handle:"@eurth.bsky.social",color:"#0a7bc2",extra:()=>val("bluesky_posts")!=null?`${fmt(val("bluesky_posts"))} posts`:null},
 {id:"mastodon",metric:"mastodon_followers",code:"MA 070",name:"Mastodon",short:"Mastodon",icon:"ln:mastodon",unit:"followers",kind:"audience",how:"API",url:"https://mastodon.social/@eurth",handle:"@eurth@mastodon.social",color:"#9eb83b",extra:()=>val("mastodon_posts")!=null?`${fmt(val("mastodon_posts"))} posts`:null},
 {id:"x",metric:"x_followers",code:"X 080",name:"X",short:"X",icon:"ln:twitterX",unit:"followers",kind:"audience",how:"Browser",url:"https://x.com/EurthNews",handle:"@EurthNews",color:"#808281",note:"X shows numbers only to signed-in visitors, so the weekly browser check-in reads them."},
 {id:"instagram",metric:"instagram_followers",code:"IG 090",name:"Instagram",short:"Instagram",icon:"ln:instagram",unit:"followers",kind:"audience",how:"Browser",url:"https://www.instagram.com/eurth_rp/",handle:"@eurth_rp",color:"#c13584",note:"Instagram shows numbers only to signed-in visitors, so the weekly browser check-in reads them."},
 {id:"threads",metric:"threads_followers",code:"TH 100",name:"Threads",short:"Threads",icon:"fab:threads",unit:"followers",kind:"audience",how:"Browser",url:"https://www.threads.com/@eurth_rp",handle:"@eurth_rp",color:"#555",note:"Threads shows numbers only to signed-in visitors, so the weekly browser check-in reads them."}
,
 {id:"iiwiki",metric:"iiwiki_articles",code:"WK 110",name:"IIWiki",short:"IIWiki",icon:"fa:bookAtlas",unit:"Eurth pages",kind:"output",how:"API",url:"https://iiwiki.com/w/Template:Eurth_topics",handle:"Category:Eurth",color:"#8a6d3b",extra:()=>val("iiwiki_new_30d")!=null?`${fmt(val("iiwiki_new_30d"))} added in the last 30 days`:null,note:"Counts everything in Category:Eurth (articles, maps and other files, subcategories), as the Eurth topics template on IIWiki does. The dots are milestones announced on the forum: 2,600 on 16 January, 2,801 on 16 July and 2,900 on 22 October 2026. The dashed line between them comes from the dates pages joined the category, set to meet those milestones. Pace: about 4 new pages a week in early 2025, 6 in late 2025, a burst of about 13 a week around the new year, 8 a week from January to July 2026, 7 from July to October, and about 6.5 since."}
];
for(const p of P){const l=L[p.metric];p.value=l?.value??null;p.day=l?.day||null;p.method=l?.method||null;p.src=l?.source||"Waiting for the first check-in";const w=weekly(p.metric);p.hist=w.v;p.meth=w.m;p.points=w.v.filter(x=>x!=null).length}
const byId=Object.fromEntries(P.map(p=>[p.id,p]));
const status=p=>p.value==null?["Awaiting check-in","wait"]:p.day<iso(END)?["Delayed","wait"]:["On time","ok"];
function change(p){
 if(p.value==null)return "Awaiting check-in";
 if(p.id==="iiwiki"&&val("iiwiki_new_30d")!=null)return `<b class="${val("iiwiki_new_30d")>0?"":"flat"}">${val("iiwiki_new_30d")>0?"▲ +":"■ "}${fmt(val("iiwiki_new_30d"))}</b> new in 30 days`;
 const b=before(p.metric,28);
 if(b){const d=p.value-b[1],e=b[2]===EST;return `<b class="${d>0?"":"flat"}"${e?' title="Compared with an estimate"':""}>${d>0?"▲":d<0?"▼":"■"} ${e?"≈":""}${d>0?"+":d<0?"−":""}${fmt(Math.abs(d))}</b> since ${short(b[0])}`}
 if(p.id==="forum"&&val("forum_signups_30d")!=null)return `<b>▲ +${fmt(val("forum_signups_30d"))}</b> joined`;
 if(p.id==="active"&&val("forum_members"))return `${(p.value/val("forum_members")*100).toFixed(1)}% of all members`;
 if(p.extra&&p.extra())return esc(p.extra());
 return `First check-in ${short(p.day)}`;
}

/* ---------- tooltip and sparklines ---------- */
const tip=$("#tip");
function showTip(html,x,y){tip.innerHTML=html;tip.hidden=false;const r=tip.getBoundingClientRect();let a=x+14,b=y+14;if(a+r.width>innerWidth-8)a=x-r.width-14;if(b+r.height>innerHeight-8)b=y-r.height-14;tip.style.left=Math.max(8,a)+"px";tip.style.top=Math.max(8,b)+"px"}
const hideTip=()=>{tip.hidden=true};
function spark(el,vals,meths,{stroke="currentColor",label="",unit=""}={}){
 const k=vals.length;
 const draw=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w)return;const nn=vals.filter(v=>v!=null);
  if(!nn.length){el.innerHTML="";el._pts=null;return}
  const lo=Math.min(...nn),hi=Math.max(...nn),r=hi-lo||1;
  const pts=vals.map((v,i)=>v==null?null:[i/(k-1)*(w-6)+3,nn.length<2?h/2:h-3-(v-lo)/r*(h-8)]);
  let d="",dd="",la=-9,lb=-9;pts.forEach((p,i)=>{const q=pts[i-1];if(!p||!q)return;const mv=`M${q[0].toFixed(1)},${q[1].toFixed(1)}`,ln=`L${p[0].toFixed(1)},${p[1].toFixed(1)}`;if(meths[i]===EST||meths[i-1]===EST){dd+=(lb===i-1?"":mv)+ln;lb=i}else{d+=(la===i-1?"":mv)+ln;la=i}});
  const dots=pts.map((p,i)=>p&&meths[i]!==EST&&(i===k-1||!pts[i-1]||!pts[i+1]||meths[i-1]===EST)?`<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="${stroke}"/>`:"").join("");
  el.innerHTML=`<svg aria-hidden="true">${nn.length<2?`<line x1="3" x2="${w-3}" y1="${h/2}" y2="${h/2}" stroke="${stroke}" stroke-opacity=".25" stroke-dasharray="2 4"/>`:""}<path d="${d}" fill="none" stroke="${stroke}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><path d="${dd}" fill="none" stroke="${stroke}" stroke-width="2" stroke-dasharray="3 4" stroke-linecap="round" stroke-opacity=".8"/>${dots}<circle class="hv" r="4" fill="none" stroke="${stroke}" stroke-width="2" opacity="0"/></svg>`;el._pts=pts};
 new ResizeObserver(draw).observe(el);
 el.addEventListener("pointermove",e=>{if(!el._pts)return;const b=el.getBoundingClientRect();let i=Math.max(0,Math.min(k-1,Math.round((e.clientX-b.left-3)/(b.width-6)*(k-1))));
  if(vals[i]==null){let best=null;vals.forEach((v,j)=>{if(v!=null&&(best==null||Math.abs(j-i)<Math.abs(best-i)))best=j});if(best==null)return;i=best}
  const c=el.querySelector(".hv");c.setAttribute("cx",el._pts[i][0]);c.setAttribute("cy",el._pts[i][1]);c.setAttribute("opacity",1);
  const n=vals.filter(v=>v!=null).length;
  showTip(`<b>${esc(label)}</b><div>Week of ${day(W[N-k+i])}: <strong>${fmt(vals[i])}</strong>${unit?" "+esc(unit):""}</div><div style="opacity:.75">${methodName[meths[i]]||"checked"}${n<2?`. The line grows every Monday.`:""}</div>`,e.clientX,e.clientY)});
 el.addEventListener("pointerleave",()=>{hideTip();const c=el.querySelector(".hv");if(c)c.setAttribute("opacity",0)});
}

/* ---------- section nav ---------- */
// each section's colour, for its icon and underline: light theme, then dark theme (lightness differs, so colour is never the only cue)
const SECS=[["passengers","Passengers","fa:users","#9a7400","#ffd100"],["arrivals","Arrivals","fa:planeArrival","#1d7fb3","#80c8e5"],["paths","Flight paths","fa:chartLine","#0e7f77","#4fd1c5"],["boarding","Boarding","fa:ticket","#c9610a","#fbb15d"],["passport","Passport control","fa:passport","#6a4c9c","#c3a9ec"],["manifest","Manifest","fa:clipboardList","#a3162a","#f28b82"]];
$("#secnav").innerHTML=SECS.map(([id,n,i,sw,swd])=>`<a href="#${id}" data-s="${id}" style="--sw:${sw};--swd:${swd}">${ic(i)}<span class="lbl" data-label="${n}">${n}</span></a>`).join("");

/* ---------- passengers ---------- */
const members=val("forum_members"),posts7=val("forum_posts_7d"),posts30=val("forum_posts_30d");
const avg7=posts30!=null?posts30/30*7:null;const pp=avg7?Math.round((posts7/avg7-1)*100):null;
const kw=m=>{const w=weekly(m);return[w.v.slice(-13),w.m.slice(-13)]};
const K=[
 {k:"Total passengers",i:"fa:users",v:members,d:val("forum_signups_30d")!=null?`▲ ${fmt(val("forum_signups_30d"))} joined in 30 days`:"forum members",m:"forum_members",u:"members"},
 {k:"Active writers",i:"fa:penNib",v:val("forum_active_90d"),d:members?`${(val("forum_active_90d")/members*100).toFixed(1)}% posted in 90 days`:"posted in 90 days",m:"forum_active_90d",u:"writers"},
 {k:"Posts this week",i:"fa:comments",v:posts7,d:pp==null?"":`${pp>=0?"▲":"▼"} ${Math.abs(pp)}% on the 30-day average`,m:"forum_posts_7d",u:"posts"},
 {k:"Online this week",i:"fa:signal",v:val("forum_active_users_7d"),d:val("forum_active_users_30d")!=null?`${fmt(val("forum_active_users_30d"))} in the last 30 days`:"",m:"forum_active_users_7d",u:"people"},
 {k:"Likes this week",i:"fa:heart",v:val("forum_likes_7d"),d:val("forum_likes_30d")!=null?`${fmt(val("forum_likes_30d"))} in the last 30 days`:"",m:"forum_likes_7d",u:"likes"}
];
$("#kpis").innerHTML=K.map((x,j)=>`<div class="kpi"><span class="k">${ic(x.i)}${x.k}</span><span class="v">${fmt(x.v)}</span><span class="d">${esc(x.d)}</span><div class="spark" data-k="${j}"></div></div>`).join("");
document.querySelectorAll(".spark").forEach(el=>{const x=K[+el.dataset.k];const [v,m]=kw(x.m);spark(el,v,m,{stroke:"#222",label:x.k,unit:x.u})});
if(members!=null){const next=Math.ceil((members+1)/100)*100;const pct=Math.round((members-(next-100))/100*100);setText("#ms-text",`Next destination: ${fmt(next)} passengers, ${fmt(next-members)} to go`);$("#ms-bar").style.width=pct+"%";$("#ms-bar").parentNode.setAttribute("aria-label",`${pct}% of the way from ${fmt(next-100)} to ${fmt(next)}`)}
setText("#checked",dayY(toD(LAST)));

/* ---------- arrivals board ---------- */
const flaps=n=>{const t=n==null?"     ":fmt(n).padStart(5," ");return[...t].map(c=>c===","?`<span class="f cm">,</span>`:c===" "?`<span class="f sp"></span>`:`<span class="f" data-d="${c}">${c}</span>`).join("")};
setText("#bweek",`Week ${isoWeek(END)}, Monday ${dayY(END)}`);
const SO={key:null,dir:1};const sv={ok:0,wait:1};
const sortKey={code:p=>p.code,name:p=>p.name.toLowerCase(),value:p=>p.value??-1,how:p=>p.how,status:p=>sv[status(p)[1]]};
let spin=0;
function renderRows(){const Ls=[...P];if(SO.key){const f=sortKey[SO.key];Ls.sort((a,b)=>{const x=f(a),y=f(b);return(x>y?1:x<y?-1:0)*SO.dir})}
 document.querySelectorAll("#thead .sort").forEach(b=>{const on=b.dataset.sort===SO.key;b.setAttribute("aria-pressed",on);b.closest("span").setAttribute("aria-sort",on?(SO.dir>0?"ascending":"descending"):"none");b.querySelector(".ic")?.remove();b.insertAdjacentHTML("beforeend",ic(on?(SO.dir>0?"fa:sortUp":"fa:sortDown"):"fa:sort"))});
 $("#rows").innerHTML=Ls.map(p=>{const [st,sc]=status(p);return `<button class="brow" role="row" data-p="${p.id}" aria-label="${esc(p.name)}: ${p.value==null?"no number yet":fmt(p.value)+" "+esc(p.unit)}. ${st}. Open details."><span class="code">${p.code}</span><span class="dest">${ic(p.icon)}<b>${esc(p.name)}</b><span>${esc(p.unit)}</span></span><span class="flaps">${flaps(p.value)}</span><span class="chg">${change(p)}</span><span class="bspark" data-p="${p.id}"></span><span class="how">${ic(p.how==="API"?"fa:robot":"fa:windowMaximize")}${p.how}</span><span class="st ${sc}">${st}</span><span class="go">${ic("fa:chevronRight")}</span></button>`}).join("");
 document.querySelectorAll("#rows .bspark").forEach(el=>{const p=byId[el.dataset.p];spark(el,p.hist.slice(-13),p.meth.slice(-13),{stroke:"#80c8e5",label:p.name,unit:p.unit})});
 if(!calm&&!spin++)document.querySelectorAll(".f[data-d]").forEach((el,i)=>{let k=0;const end=6+(i%6)*2;const t=setInterval(()=>{el.textContent=k++<end?String(Math.floor(Math.random()*10)):el.dataset.d;if(k>end)clearInterval(t)},50)});
}
renderRows();
$("#thead").addEventListener("click",e=>{const b=e.target.closest(".sort");if(!b)return;const k=b.dataset.sort;if(SO.key===k)SO.dir=-SO.dir;else{SO.key=k;SO.dir=k==="value"?-1:1}renderRows()});

/* ---------- flight paths chart ---------- */
const charted=P.filter(p=>p.points>0);
const S={mode:"each",scale:"num",period:52,on:new Set(["forum","ns","discord","patreon","reddit"].filter(id=>byId[id].points))};
const chipsEl=$("#chips");
const chipRank=p=>p.id==="forum"?0:p.id==="active"?1:2; // the forum first, then the platforms A to Z
function renderChips(){if(!chipsEl.children.length)chipsEl.innerHTML=[...P].sort((a,b)=>chipRank(a)-chipRank(b)||a.short.localeCompare(b.short,"en",{sensitivity:"base"})).map(p=>`<button type="button" class="chip" role="checkbox" style="--c:${p.color}" data-p="${p.id}"><span class="box">${ic("ln:confirm")}</span>${ic(p.icon)}<span>${esc(p.short)}</span></button>`).join("");
 chipsEl.querySelectorAll(".chip").forEach(b=>{const p=byId[b.dataset.p];const dis=!p.points||(S.mode==="sum"&&p.kind!=="audience");const on=S.on.has(p.id)&&!dis;if(b.getAttribute("aria-checked")!==String(on)){b.setAttribute("aria-checked",String(on));if(on)replayLines(b.querySelector(".box"))}b.disabled=dis;b.title=dis?(p.points?"Not people, so not in the total":"No number yet"):""})}
function setSeg(id,v){document.querySelectorAll(`#${id} button`).forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.v==String(v))))}
const chartEl=$("#chart");let hoverI=null,geom=null;
function series(k=S.period+1){const from=N-k;return charted.filter(p=>S.on.has(p.id)&&(S.mode==="each"||p.kind==="audience")).map(p=>{let v=p.hist.slice(from),m=p.meth.slice(from);if(S.mode==="sum"){const f=v.findIndex(x=>x!=null);if(f>0){v=v.map((x,i)=>i<f?0:x);m=m.map((x,i)=>i<f?EST:x)}}if(S.mode==="each"&&S.scale==="pct"){const b=v.find(x=>x!=null&&x>0);v=v.map(x=>b&&x!=null?(x/b-1)*100:null)}return{p,v,m,from}})}
function nice(lo,hi,n=5){if(lo===hi){hi=lo+1;lo=Math.max(0,lo-1)}const span=hi-lo,st0=span/n,mag=10**Math.floor(Math.log10(st0)),st=[1,2,2.5,5,10].map(m=>m*mag).find(s=>s>=st0);const a=Math.floor(lo/st)*st,b=Math.ceil(hi/st)*st;const t=[];for(let x=a;x<=b+st/2;x+=st)t.push(+x.toFixed(6));return t}
function drawChart(target=chartEl,opts={}){
 const k=opts.k||S.period+1;const ss=opts.ss||series(k);const w=target.clientWidth||800,h=target.clientHeight||400,narrow=w<560;
 const Lm=narrow?44:58,R=narrow?64:120,T=14,B=30;const fromI=N-k;const xs=i=>Lm+(i/(k-1))*(w-Lm-R);
 const sum=!opts.single&&S.mode==="sum";
 let lo=Infinity,hi=-Infinity,stack=null;
 if(sum){stack=[];for(let i=0;i<k;i++){if(ss.length&&ss.every(s=>s.v[i]!=null)){let acc=0;stack.push(ss.map(s=>{const a=acc;acc+=s.v[i];return[a,acc]}))}else stack.push(null)}lo=0;hi=Math.max(1,...stack.filter(Boolean).map(r=>r[r.length-1][1]))}
 else ss.forEach(s=>s.v.forEach(v=>{if(v!=null){lo=Math.min(lo,v);hi=Math.max(hi,v)}}));
 if(!isFinite(lo)||(sum&&!stack.some(Boolean))){target.innerHTML=`<svg><text x="${w/2}" y="${h/2}" text-anchor="middle">${ss.length?"No numbers for this period yet.":"Pick a platform to see its flight path."}</text></svg>`;if(target===chartEl)geom=null;return}
 const pct=!opts.single&&S.mode==="each"&&S.scale==="pct";
 if(!stack&&!pct){const pad=(hi-lo)*.08||Math.max(1,hi*.05);lo=Math.max(0,lo-pad);hi=hi+pad}
 const ticks=nice(lo,hi,narrow?4:5);lo=ticks[0];hi=ticks[ticks.length-1];
 const ys=v=>T+(h-T-B)*(1-(v-lo)/(hi-lo||1));
 const tf=v=>pct?(v>0?"+":"")+(Math.abs(v)<10&&v%1?v.toFixed(1):Math.round(v))+"%":fmt(v);
 let g=ticks.map(t=>`<line x1="${Lm}" x2="${w-R}" y1="${ys(t)}" y2="${ys(t)}" stroke="var(--line)"/><text x="${Lm-8}" y="${ys(t)+4}" text-anchor="end">${tf(t)}</text>`).join("");
 if(pct)g+=`<line x1="${Lm}" x2="${w-R}" y1="${ys(0)}" y2="${ys(0)}" stroke="var(--line-strong)"/>`;
 const step=Math.max(1,Math.ceil(k/(narrow?4:8)));
 for(let i=0;i<k;i+=step)g+=`<text x="${xs(i)}" y="${h-8}" text-anchor="middle">${day(W[fromI+i])}</text>`;
 let marks="",labs=[];const est=Array.from({length:k},(_,i)=>ss.some(s=>s.m[i]===EST));
 if(stack){ss.forEach((s,j)=>{let i=0;while(i<k){if(!stack[i]){i++;continue}let e=i;while(e+1<k&&stack[e+1])e++;
   if(e===i){const x=xs(i);marks+=`<rect x="${x-7}" y="${ys(stack[i][j][1])}" width="14" height="${Math.max(0,ys(stack[i][j][0])-ys(stack[i][j][1]))}" fill="${s.p.color}" fill-opacity=".9"/>`}
   else{let a=i;while(a<e){const f=est[a]||est[a+1];let b=a+1;while(b<e&&(est[b]||est[b+1])===f)b++;const top=[],bot=[];for(let q=a;q<=b;q++){top.push(`${xs(q)},${ys(stack[q][j][1])}`);bot.unshift(`${xs(q)},${ys(stack[q][j][0])}`)}marks+=`<polygon points="${top.join(" ")} ${bot.join(" ")}" fill="${s.p.color}" fill-opacity="${f?.4:.85}" stroke="var(--surface)" stroke-width="1"/>`;a=b}}
   i=e+1}
  const lastI=stack.map((r,i)=>r?i:-1).filter(i=>i>=0).pop();if(lastI!=null){const r=stack[lastI][j];if(r[1]-r[0]>0)labs.push({y:ys((r[0]+r[1])/2),t:s.p.short,c:s.p.color})}});
  const lastI=stack.map((r,i)=>r?i:-1).filter(i=>i>=0).pop();const top=stack[lastI][stack[lastI].length-1][1];marks+=`<circle cx="${xs(lastI)}" cy="${ys(top)}" r="5" fill="var(--ink)"/>`}
 else ss.forEach(s=>{let d="",dd="",la=-9,lb=-9;for(let i=1;i<k;i++){if(s.v[i]==null||s.v[i-1]==null)continue;const mv=`M${xs(i-1).toFixed(1)},${ys(s.v[i-1]).toFixed(1)}`,ln=`L${xs(i).toFixed(1)},${ys(s.v[i]).toFixed(1)}`;if(s.m[i]===EST||s.m[i-1]===EST){dd+=(lb===i-1?"":mv)+ln;lb=i}else{d+=(la===i-1?"":mv)+ln;la=i}}
  const sw=opts.single?3:2.5;marks+=`<path d="${d}" fill="none" stroke="${s.p.color}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/><path d="${dd}" fill="none" stroke="${s.p.color}" stroke-width="${sw}" stroke-dasharray="6 5" stroke-linejoin="round"/>`;
  const cnt=s.v.filter((v,i)=>v!=null&&s.m[i]!==EST).length;s.v.forEach((v,i)=>{if(v!=null&&s.m[i]!==EST&&(cnt<=14||i===k-1||s.v[i-1]==null||s.m[i-1]===EST))marks+=`<circle cx="${xs(i)}" cy="${ys(v)}" r="${i===k-1?5:3.5}" fill="${s.p.color}" stroke="var(--surface)" stroke-width="1.5"/>`});
  const li=s.v.map((v,i)=>v!=null?i:-1).filter(i=>i>=0).pop();if(li!=null)labs.push({y:ys(s.v[li]),t:s.p.short+" "+tf(s.v[li]),c:s.p.color})});
 labs.sort((a,b)=>a.y-b.y);for(let i=1;i<labs.length;i++)if(labs[i].y-labs[i-1].y<16)labs[i].y=labs[i-1].y+16;
 const lab=labs.map(l=>`<text class="lab" x="${w-R+10}" y="${l.y+4}" style="fill:${l.c}">${esc(narrow?l.t.split(" ")[0].slice(0,9):l.t)}</text>`).join("");
 target.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${g}${marks}${lab}<line class="cross" x1="0" x2="0" y1="${T}" y2="${h-B}" stroke="var(--ink)" stroke-dasharray="3 3" opacity="0"/></svg>`;
 if(target===chartEl)geom={xs,k,fromI,ss,stack,tf};
}
function chartTip(i,cx,cy){if(!geom)return;const {xs,k,fromI,ss,stack,tf}=geom;i=Math.max(0,Math.min(k-1,i));hoverI=i;const c=chartEl.querySelector(".cross");c.setAttribute("x1",xs(i));c.setAttribute("x2",xs(i));c.setAttribute("opacity",.6);
 const rows=ss.map(s=>({s,v:s.v[i],m:s.m[i]})).filter(r=>r.v!=null).sort((a,b)=>b.v-a.v);
 const tot=stack&&stack[i]?stack[i][stack[i].length-1][1]:null;
 const html=`<b>Week of ${day(W[fromI+i])}</b>${rows.length?rows.map(r=>`<div class="r" style="--c:${r.s.p.color}"><i></i><span>${esc(r.s.p.short)}</span><span>${r.m===EST?"≈ ":""}${tf(r.v)}</span></div>`).join(""):`<div>No numbers this week.</div>`}${tot!=null?`<div class="r tot"><i style="background:none"></i><span>Total</span><span>${rows.some(r=>r.m===EST)?"≈ ":""}${fmt(tot)}</span></div>`:""}${rows.some(r=>r.m===EST)?`<div style="opacity:.75">≈ estimate, not a checked number</div>`:""}`;
 if(cx==null){const b=chartEl.getBoundingClientRect();cx=b.left+xs(i);cy=b.top+40}
 showTip(html,cx,cy)}
chartEl.addEventListener("pointermove",e=>{if(!geom)return;const b=chartEl.getBoundingClientRect();const i=Math.round((e.clientX-b.left-geom.xs(0))/(geom.xs(1)-geom.xs(0)||1));chartTip(i,e.clientX,e.clientY)});
chartEl.addEventListener("pointerleave",()=>{hideTip();const c=chartEl.querySelector(".cross");if(c)c.setAttribute("opacity",0)});
chartEl.addEventListener("keydown",e=>{if(!geom)return;if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();chartTip((hoverI??geom.k-1)+(e.key==="ArrowRight"?1:-1))}if(e.key==="Escape")hideTip()});
chartEl.addEventListener("blur",hideTip);
const perName=()=>({4:"4 weeks",13:"3 months",26:"6 months",52:"a year"})[S.period];
function summary(){const ss=series();const k=S.period+1;if(!ss.length)return"";
 const pairs=ss.map(s=>{const idx=s.p.hist.slice(N-k).map((v,i)=>v!=null?i:-1).filter(i=>i>=0);return{s,a:idx.length>1?s.p.hist[N-k+idx[0]]:null,b:idx.length?s.p.hist[N-k+idx[idx.length-1]]:null}});
 if(pairs.every(x=>x.a==null))return `Weekly history started on ${dayY(toD(FIRST))}. The lines grow every Monday.`;
 if(S.mode==="sum"){const a=pairs.reduce((t,x)=>t+(x.a??x.b??0),0),b=pairs.reduce((t,x)=>t+(x.b??0),0);return `${fmt(b)} followers and members across ${ss.length} platform${ss.length>1?"s":""}, ${b>=a?"up":"down"} ${fmt(Math.abs(b-a))} in ${perName()}.`}
 const best=pairs.filter(x=>x.a!=null).map(x=>({...x,d:x.b-x.a,r:x.a?(x.b/x.a-1):null})).sort((x,y)=>(y.r??9)-(x.r??9))[0];
 return `Fastest climber over ${perName()}: ${best.s.p.short}, ${best.d>=0?"+":""}${fmt(best.d)}${best.r!=null?` (${(best.r*100).toFixed(1)}%)`:""}.`}
function render(){setSeg("mode",S.mode);setSeg("scale",S.scale);setSeg("period",S.period);const tot=S.mode==="sum";document.querySelectorAll("#scale button").forEach(b=>b.disabled=tot);$("#scale").title=tot?"The total always shows numbers":"";renderChips();
 $("#ctitle").textContent=tot?"Total reach across platforms":S.scale==="pct"?"Growth since the start of the period":"Followers and members per platform";
 const sm=summary();const anyEst=series().some(s=>s.m.some(x=>x===EST));
 $("#csub").textContent=(tot?"Stacked: one person can follow on several platforms, so this is reach, not people. ":"")+sm+(anyEst?(tot?" Paler parts are estimates.":" Dashed parts are estimates."):"");
 drawChart();chartEl.setAttribute("aria-label",$("#ctitle").textContent+". "+sm)}
new ResizeObserver(()=>render()).observe(chartEl);
$("#mode").onclick=e=>{const b=e.target.closest("button");if(b){S.mode=b.dataset.v;render()}};
$("#scale").onclick=e=>{const b=e.target.closest("button");if(b){S.scale=b.dataset.v;render()}};
$("#period").onclick=e=>{const b=e.target.closest("button");if(b){S.period=+b.dataset.v;render()}};
$(".chips").onclick=e=>{const b=e.target.closest("button");if(!b||b.disabled)return;if(b.dataset.all)charted.forEach(p=>S.on.add(p.id));else if(b.dataset.none)S.on.clear();else{const id=b.dataset.p;S.on.has(id)?S.on.delete(id):S.on.add(id)}render()};

/* ---------- platform details ---------- */
const dlg=$("#detail");
function openDetail(id){const p=byId[id];const [st]=status(p);const ex=p.extra&&p.extra();
 dlg.innerHTML=`<div class="dtop">${ic(p.icon)}<div><h3 id="d-name">${esc(p.name)}</h3><p>${esc(p.handle||"")}</p></div><button class="eu-btn eu-btn--icon x" data-close aria-label="Close">${ic("ln:close")}</button></div>
 <div class="dbig"><b>${fmt(p.value)}</b><span>${esc(p.unit)}</span></div>
 ${p.points?`<div class="dchart" id="dchart"></div>`:""}
 <dl class="facts"><dt>Flight</dt><dd>${p.code}</dd><dt>Status</dt><dd>${st}</dd><dt>Checked</dt><dd>${p.day?dayY(toD(p.day)):"Not yet"}</dd><dt>How</dt><dd>${p.how==="API"?"Read by the Worker through a public API, every Monday":"Read from the page in the browser, every Monday"}</dd><dt>Source</dt><dd>${esc(p.src)}</dd>${ex?`<dt>Also</dt><dd>${esc(ex)}</dd>`:""}${p.note?`<dt>Note</dt><dd>${esc(p.note)}</dd>`:""}</dl>
 <div class="actions">${p.url?`<a class="eu-btn eu-btn--primary" href="${esc(p.url)}" target="_blank" rel="noopener">${ic("ln:externalLink")}Open ${esc(p.short)}</a>`:""}${p.points?`<button class="eu-btn" data-show="${p.id}">${ic("fa:chartLine")}Show in flight paths</button>`:""}</div>`;
 dlg.showModal();
 if(p.points){const el=$("#dchart");const k=53;const ss=[{p,v:p.hist.slice(-k),m:p.meth.slice(-k),from:N-k}];requestAnimationFrame(()=>{drawChart(el,{single:true,ss,k});el.onpointermove=e=>{const b=el.getBoundingClientRect();const Lm=b.width<560?44:58,R=b.width<560?64:120;const i=Math.max(0,Math.min(k-1,Math.round((e.clientX-b.left-Lm)/((b.width-Lm-R)/(k-1)))));const v=ss[0].v[i];showTip(`<b>Week of ${day(W[N-k+i])}</b><div>${v==null?"No number this week":fmt(v)+" "+esc(p.unit)}</div>${v!=null?`<div style="opacity:.75">${methodName[ss[0].m[i]]||"checked"}</div>`:""}`,e.clientX,e.clientY)};el.onpointerleave=hideTip})}}
dlg.addEventListener("click",e=>{if(e.target===dlg||e.target.closest("[data-close]")){dlg.close();hideTip()}const s=e.target.closest("[data-show]");if(s){S.on.add(s.dataset.show);S.mode="each";dlg.close();render();$("#paths").scrollIntoView({behavior:calm?"auto":"smooth"})}});
$("#rows").onclick=e=>{const b=e.target.closest(".brow");if(b)openDetail(b.dataset.p)};

/* ---------- boarding (from eurth.org) ---------- */
const RPC=[["open","Open","rp_open"],["semiopen","Semi-open","rp_semi_open"],["semiclosed","Semi-closed","rp_semi_closed"],["closed","Closed","rp_closed"],["inviteonly","Invite-only","rp_invite_only"]].map(([c,n,m])=>[c,n,val(m)??(D.roleplays||[]).filter(r=>r[0]===c).length]);
const rpT=RPC.reduce((a,r)=>a+r[2],0);
const T=(slug,id)=>`https://eurth.org/t/${encodeURIComponent(slug)}/${+id}`;
const RP=D.roleplays||[];
const tagName={open:"Open",semiopen:"Semi-open",semiclosed:"Semi-closed",closed:"Closed",inviteonly:"Invite-only"};
const RF={on:new Set(["open","semiopen"]),all:false};
function renderRP(){
 $("#rpbar").innerHTML=RPC.filter(r=>r[2]>0).map(([c,n,v])=>`<button class="s-${c}" data-f="${c}" aria-pressed="${RF.on.has(c)}" style="width:${v/rpT*100}%" title="${n}: ${v}. Click to show only these.">${v/rpT>.1?`${n} ${v}`:v}</button>`).join("");
 $("#rpkey").innerHTML=RPC.map(([c,n,v])=>`<button class="rpf" data-f="${c}" aria-pressed="${RF.on.has(c)}"><span class="tag ${c}">${n}</span>${v}</button>`).join("")+`<button class="rpf" data-f="*" aria-pressed="${RF.on.size===RPC.length}">All ${rpT}</button><a class="rpguide" href="https://eurth.org/t/types-of-rp-on-eurth/18098" target="_blank" rel="noopener">${ic("fa:circleInfo")}Types of RP on Eurth</a>`;
 const Ls=RP.filter(r=>RF.on.has(r[0]));const show=RF.all?Ls:Ls.slice(0,8);
 const names=RPC.filter(r=>RF.on.has(r[0])).map(r=>r[1].toLowerCase());
 $("#rpnote").textContent=Ls.length?`${Ls.length} ${names.length===RPC.length?"tagged":names.join(" and ")} roleplay${Ls.length>1?"s":""}, most recent post first.`:RF.on.size?"No roleplay carries this tag yet.":"Pick a status above to see its roleplays.";
 $("#rplist").innerHTML=show.map(([st,t,sl,id,cat,posts,wr,last])=>`<li><a href="${T(sl,id)}" target="_blank" rel="noopener">${esc(t)}</a><span class="meta"><span class="tag ${st}">${tagName[st]}</span>${esc(cat)}, ${posts} post${posts>1?"s":""}, ${wr>=5?"5 or more":wr} writer${wr>1?"s":""}</span><span class="side"><b>${short(last)}</b>last post</span></li>`).join("");
 $("#rpmore").hidden=Ls.length<=8;$("#rpmore").textContent=RF.all?"Show fewer":`Show all ${Ls.length}`;
}
$("#boarding").addEventListener("click",e=>{const b=e.target.closest("[data-f]");if(b){const f=b.dataset.f;if(f==="*"){RF.on.size===RPC.length?RF.on.clear():RPC.forEach(r=>RF.on.add(r[0]))}else if(e.shiftKey||e.metaKey||b.classList.contains("rpf")){RF.on.has(f)?RF.on.delete(f):RF.on.add(f)}else{RF.on=new Set([f])}RF.all=false;renderRP()}if(e.target.closest("#rpmore")){RF.all=!RF.all;renderRP()}});
renderRP();
$("#rpbar").setAttribute("aria-label",RPC.map(r=>`${r[1]} ${r[2]}`).join(", ")+` roleplays. Click one to show only those.`);
$("#hot").innerHTML=(D.hot||[]).map(([t,sl,id,cat,n,tg])=>`<li><a href="${T(sl,id)}" target="_blank" rel="noopener">${esc(t)}</a><span class="meta">${tg?`<span class="tag ${tg}">${tagName[tg]}</span>`:""}${esc(cat)}</span><span class="side"><b>${n}</b>${tg?"posts in all":"posts"}</span></li>`).join("")||`<li><span class="meta">The forum lists could not be read just now.</span></li>`;

/* ---------- passport control ---------- */
const monthKey=LAST.slice(0,7);const HELLO=D.hello||[];
const introsMonth=HELLO.filter(h=>h[3].slice(0,7)===monthKey).length;
setText("#st-30",fmt(val("forum_signups_30d")));setText("#st-7",fmt(val("forum_signups_7d")));setText("#st-in",introsMonth);
setText("#st-in-k",`Introduction${introsMonth===1?"":"s"} in ${toD(LAST).toLocaleDateString("en-GB",{month:"long",timeZone:"UTC"})}`);
setText("#st-7-k",val("forum_signups_7d")===1?"New member in the last 7 days":"New members in the last 7 days");
$("#hello").innerHTML=HELLO.map(([t,sl,id,d,r,user,av])=>`<li class="withav"><span class="av" aria-hidden="true" data-l="${esc((user||t).trim().charAt(0).toUpperCase())}">${av&&/^https:\/\//.test(av)?`<img src="${esc(av)}" alt="" width="44" height="44" loading="lazy" decoding="async">`:""}</span><a href="${T(sl,id)}" target="_blank" rel="noopener">${esc(t)}</a><span class="meta">${user?`@${esc(user)}, `:""}${r-1} welcome repl${r-1===1?"y":"ies"}</span><span class="side"><b>${short(d)}</b>arrived</span></li>`).join("");
document.querySelectorAll("#hello .av img").forEach(img=>img.addEventListener("error",()=>img.remove(),{once:true}));
const SOC=[["Email","ln:email",/android\.gm$|^mail\.|webmail|outlook\.(live|office)/,0],["Search engines","ln:search",/(^|\.)(google|bing|duckduckgo|brave|qwant|yandex|ecosia|yahoo|startpage|baidu|kagi|naver)\.|googlequicksearchbox/,0],["NationStates","fa:flag",/nationstates/,1],["Reddit","ln:reddit",/reddit/,1],["Discord","ln:discord",/discord/,1],["Facebook","fab:facebook",/facebook|(^|\.)fb\.(com|me)/,0],["Patreon","fab:patreon",/patreon/,1],["Bluesky","fab:bluesky",/bsky/,1],["Mastodon","ln:mastodon",/mastodon|mstdn/,1],["X","ln:twitterX",/^(x\.com|t\.co|twitter\.com|mobile\.twitter\.com)$/,1],["Instagram","ln:instagram",/instagram/,1],["Threads","fab:threads",/threads\.(net|com)/,1],["Spotify","ln:spotify",/spotify/,1],["Eurth's own sites","fa:earthEurope",/(^|\.)eurth\.org$/,1],["Old Europans links","ln:link",/europans/,1]];
const REF=D.referrals||{rows:[]};
const routeOf=h=>SOC.findIndex(g=>g[2].test(h));
const routes=SOC.map(([n,i,,own],gi)=>{const rs=REF.rows.filter(r=>routeOf(r[0])===gi);return{n,i,own,v:rs.reduce((a,r)=>a+r[2],0),t:rs.map(r=>`${r[0]} ${r[2]}`).join(", ")}});
const otherV=REF.rows.filter(r=>routeOf(r[0])<0).reduce((a,r)=>a+r[2],0);
if(otherV)routes.push({n:"Other sites",i:"fa:ellipsis",own:0,v:otherV,t:"Smaller sites, a few visits each"});
const got=routes.filter(r=>r.v>0).sort((a,b)=>b.v-a.v);
const none=routes.filter(r=>r.own&&!r.v&&!/sites|links/.test(r.n)).map(r=>r.n);
const rmax=Math.max(1,...got.map(r=>r.v));const rtot=got.reduce((a,r)=>a+r.v,0);const rown=got.filter(r=>r.own).reduce((a,r)=>a+r.v,0);
setText("#routes-lead",REF.day?`${fmt(rtot)} visits to the forum by where they came from; ${fmt(rown)} came through Eurth's own platforms and sites. From the forum's referrals report of ${dayY(toD(REF.day))}.`:"Waiting for the first referrals report.");
$("#routes").innerHTML=(got.length?`<p class="routekey"><span><i></i>Eurth's own platforms and sites</span><span><i class="o"></i>Search, email and other sites</span></p>`:"")+got.map(r=>`<div class="route${r.own?" own":""}" title="${esc(r.t)}"><span>${ic(r.i)}${esc(r.n)}</span><div style="width:${Math.max(1.5,r.v/rmax*100)}%"></div><b>${fmt(r.v)}</b></div>`).join("")+(none.length&&REF.day?`<p class="routenote">${ic("fa:circleInfo")}<span>No visits came from ${none.slice(0,-1).join(", ")}${none.length>1?" or ":""}${none[none.length-1]}. Apps such as Discord often hide where a visit came from, so those visits count as direct visits.</span></p>`:"");

/* ---------- report ---------- */
const plat=(id,word)=>{const p=byId[id];return p.value==null?null:`${fmt(p.value)} ${word}`};
const elsewhere=[plat("ns","nations in the Eurth region on NationStates"),plat("discord","members on Discord"),plat("x","followers on X"),plat("patreon","members on Patreon"),plat("reddit","on Reddit"),plat("bluesky","on Bluesky"),plat("instagram","on Instagram"),plat("mastodon","on Mastodon"),plat("threads","on Threads"),plat("iiwiki","Eurth pages on IIWiki")].filter(Boolean);
const hot0=(D.hot||[])[0];
const R={title:`Eurth manifest, week ${isoWeek(END)} (${dayY(END)})`,lines:[
 members!=null&&`The Eurth forum has ${fmt(members)} members: ${fmt(val("forum_signups_30d"))} joined in the last 30 days, ${fmt(val("forum_signups_7d"))} this week.`,
 val("forum_active_90d")!=null&&`${fmt(val("forum_active_90d"))} members posted in the last 90 days. The forum had ${fmt(posts7)} posts this week${pp!=null?`, ${Math.abs(pp)}% ${pp>=0?"above":"below"} its 30-day average`:""}.`,
 hot0&&`Busiest thread: “${hot0[0]}” in ${hot0[3]}, with ${hot0[4]} posts.`,
 `Roleplays open to join: ${RPC[0][2]} open and ${RPC[1][2]} semi-open.`,
 elsewhere.length&&`Elsewhere: ${elsewhere.slice(0,-1).join(", ")}${elsewhere.length>1?", and ":""}${elsewhere[elsewhere.length-1]}. The Eurth Deep Dive podcast has ${fmt(val("podcast_episodes"))} episodes.`,
 members!=null&&`Next milestone: ${fmt(Math.ceil((members+1)/100)*100)} forum members, ${fmt(Math.ceil((members+1)/100)*100-members)} to go.`].filter(Boolean)};
$("#reportcard").innerHTML=`<h3>${esc(R.title)}</h3>`+R.lines.map(l=>`<p>${esc(l)}</p>`).join("");
$("#src").innerHTML=P.map(p=>`<tr><td>${ic(p.icon)} ${esc(p.short)}</td><td>${fmt(p.value)}</td><td>${esc(p.src)}${p.day?`, ${short(p.day)}`:""}</td></tr>`).join("")+(REF.day?`<tr><td>${ic("fa:route")} Routes</td><td>${fmt(REF.rows.reduce((a,r)=>a+r[2],0))}</td><td>${esc(REF.source||"Forum referrals report")}, ${short(REF.day)}</td></tr>`:"");
setText("#src-when",`Last check-in: ${dayY(toD(LAST))}. The Worker reads the public numbers every Monday at 06:44 Brussels time; the browser check-in follows at 08:13.`);

/* ---------- copy, share, download ---------- */
const toastEl=$("#toast");let tt;
function toast(m){toastEl.textContent=m;toastEl.hidden=false;clearTimeout(tt);tt=setTimeout(()=>toastEl.hidden=true,2600)}
async function copy(text,said,btn){try{await navigator.clipboard.writeText(text)}catch(e){toast("That didn't copy. Your browser may not allow it here.");return}toast(said);if(btn){const i=btn.querySelector(".ic");if(i){const old=i.outerHTML;const tmp=document.createElement("span");tmp.innerHTML=ic(i.querySelector("svg.eu-line-moving")&&/clipboard/i.test(btn.innerHTML)?"ln:clipboardToClipboardCheckTransition":"ln:confirm");const nw=tmp.firstChild;i.replaceWith(nw);setTimeout(()=>{if(nw.isConnected){tmp.innerHTML=old;nw.replaceWith(tmp.firstChild)}},2000)}}}
let dl=null;(async()=>{try{dl=await window.claude?.use?.("downloads")}catch(e){dl=null}})();
async function save(filename,data){
 if(dl){try{await dl.save({filename,data});toast("Saved "+filename+".")}catch(e){if(e&&e.code!=="declined")toast("That file couldn't be saved here.")}return}
 try{const u=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type:filename.endsWith(".csv")?"text/csv":"image/svg+xml"}));const a=document.createElement("a");a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast("Saved "+filename+".")}catch(e){toast("That file couldn't be saved here.")}}
const mdBoard=()=>`**Eurth community numbers, ${dayY(toD(LAST))}**\n\n| Platform | Number | Status |\n|---|---:|---|\n`+P.map(p=>`| ${p.name} | ${fmt(p.value)} | ${status(p)[0]} |`).join("\n")+`\n\n[See the board](${HOME})`;
const csv=()=>{const k=S.period+1,ss=series(k);let o="week,"+ss.map(s=>`"${s.p.name}"`).join(",")+"\n";for(let i=0;i<k;i++)o+=iso(W[N-k+i])+","+ss.map(s=>s.v[i]==null?"":(+s.v[i].toFixed(2))).join(",")+"\n";return o};
function svgOut(){const el=document.createElement("div");el.style.cssText="position:fixed;left:-9999px;width:1200px;height:630px";document.body.append(el);drawChart(el);const cs=getComputedStyle(document.body);let s=el.innerHTML.replace(/var\(--([a-z-]+)\)/g,(m,n)=>cs.getPropertyValue("--"+n).trim()||"#888");el.remove();const bg=cs.getPropertyValue("--surface").trim()||"#fff";
 s=s.replace(/<svg([^>]*)>/,`<svg$1 viewBox="0 0 1200 630"><rect width="1200" height="630" fill="${bg}"/><style>text{font:15px system-ui,Arial,sans-serif;fill:${cs.getPropertyValue("--ink-muted").trim()}}.lab{font-weight:700}</style>`);return s}
const shareText=()=>`Eurth this week: ${fmt(members)} forum members, ${fmt(posts7)} posts and ${RPC[0][2]} open roleplays. Join our worldbuilding and roleplay community at eurth.org`;
function openShare(){const d=$("#sharedlg");const u=encodeURIComponent(HOME),t=encodeURIComponent(shareText());
 d.innerHTML=`<div class="dtop">${ic("fa:shareNodes")}<div><h3 id="s-title">Share the board</h3><p>Post this week's numbers, or copy the link.</p></div><button class="eu-btn eu-btn--icon x" data-close aria-label="Close">${ic("ln:close")}</button></div>
 <div class="sharelinks"><a class="eu-btn" target="_blank" rel="noopener" href="https://bsky.app/intent/compose?text=${t}%20${u}">${ic("fab:bluesky")}Bluesky</a><a class="eu-btn" target="_blank" rel="noopener" href="https://mastodon.social/share?text=${t}%20${u}">${ic("ln:mastodon")}Mastodon</a><a class="eu-btn" target="_blank" rel="noopener" href="https://x.com/intent/post?text=${t}&url=${u}">${ic("ln:twitterX")}X</a><a class="eu-btn" target="_blank" rel="noopener" href="https://www.reddit.com/r/Eurth/submit?title=${encodeURIComponent(R.title)}&url=${u}">${ic("ln:reddit")}Reddit</a><button class="eu-btn" data-act="discord">${ic("ln:discord")}Copy for Discord</button><button class="eu-btn" data-act="link">${ic("ln:link")}Copy link</button></div>`;
 d.showModal()}
$("#sharedlg").addEventListener("click",e=>{if(e.target===e.currentTarget||e.target.closest("[data-close]"))e.currentTarget.close()});
document.addEventListener("click",async e=>{const b=e.target.closest("[data-act]");if(!b)return;const a=b.dataset.act;
 if(a==="link")copy(HOME+(b.closest("#chartActions")?"#paths":""),"Link copied.",b);
 else if(a==="share")openShare();
 else if(a==="mdtable")copy(mdBoard(),"Markdown copied: paste it into the forum or a wiki.",b);
 else if(a==="mdreport")copy(`## ${R.title}\n\n`+R.lines.map(l=>"- "+l).join("\n")+`\n\n[See all the numbers](${HOME})`,"Copied for the forum.",b);
 else if(a==="discord")copy(`**${R.title}** :clipboard:\n`+R.lines.map(l=>"> "+l).join("\n")+`\n<${HOME}>`,"Copied for Discord.",b);
 else if(a==="text")copy(R.title+"\n\n"+R.lines.join("\n")+"\n\n"+HOME,"Text copied.",b);
 else if(a==="csv")save(`eurth-board-${S.period}w.csv`,csv());
 else if(a==="svg")save("eurth-board-flight-paths.svg",svgOut());
 else if(a==="png"){const s=svgOut();const img=new Image();img.onload=()=>{const c=document.createElement("canvas");c.width=2400;c.height=1260;c.getContext("2d").drawImage(img,0,0,2400,1260);c.toBlob(bl=>bl?save("eurth-board-flight-paths.png",bl):toast("That picture couldn't be made here."),"image/png")};img.onerror=()=>toast("That picture couldn't be made here.");img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(s)}});

/* ---------- header: Tools menu and Deluminator (as @eurth/style) ---------- */
const withRef=u=>{try{const x=new URL(u);if(x.protocol!=="https:")return u;x.searchParams.set("ref","board.eurth.org");return x.toString()}catch(e){return u}};
const TL=D.tools||[];const hub=TL.find(t=>t.kind==="hub");
if(TL.length)$("#toolslist").innerHTML=TL.filter(t=>t.kind==="tool").concat(hub?[{...hub,name:"All tools"}]:[]).map(t=>`<li><a href="${esc(withRef(t.url))}">${esc(t.name)}<span>${esc(t.pitch||"")}</span></a></li>`).join("");
const menu=$("#toolsmenu");
document.addEventListener("click",e=>{if(menu.open&&!menu.contains(e.target))menu.open=false});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&menu.open){menu.open=false;menu.querySelector("summary").focus()}});
/* About (as @eurth/style): its pill in the blue bar, the "?" button on the name's line and the ? key open it,
   unless you are typing, another window is open or single-key shortcuts are off (WCAG 2.1.4). For this visit only. */
const about=$("#about"),keysBtn=$("#singlekeys");let singleKeys=true;
document.addEventListener("click",e=>{if(e.target.closest("[data-about]")&&!about.open)about.showModal()});
about.addEventListener("click",e=>{if(e.target===e.currentTarget||e.target.closest("[data-close]"))about.close()});
keysBtn.addEventListener("click",()=>{singleKeys=!singleKeys;keysBtn.setAttribute("aria-pressed",String(singleKeys));keysBtn.textContent="Single-key shortcuts: "+(singleKeys?"on":"off")});
document.addEventListener("keydown",e=>{if(e.key!=="?"||!singleKeys||e.ctrlKey||e.metaKey||e.altKey)return;if(e.target.closest?.("input, textarea, select, [contenteditable]")||document.querySelector("dialog[open]"))return;e.preventDefault();about.showModal()});
const DLM=__DELUM__;const root=document.documentElement,sysDark=matchMedia("(prefers-color-scheme: dark)");
const themeName={auto:"Auto: light or dark, as your device is set",light:"Light, for this visit",dark:"Dark, for this visit"};
let theme="auto";const delum=$("#delum");
const isDark=()=>theme==="auto"?sysDark.matches:theme==="dark";
const nextTheme=()=>{const dev=sysDark.matches?"dark":"light";return theme==="auto"?(dev==="dark"?"light":"dark"):theme===dev?"auto":dev};
function drawDelum(){const icon=theme==="auto"?"auto":isDark()?"moon":"sun";delum.innerHTML=calm?ic(icon==="auto"?"fa:circleHalfStroke":icon==="moon"?"fa:moon":"fa:sun"):DLM[icon];const l=`${themeName[theme]}. Click for ${nextTheme()}.`;delum.setAttribute("aria-label","Theme: "+l);delum.title=l}
const paintTheme=d=>{root.dataset.theme=d?"dark":"light"};
delum.addEventListener("click",e=>{theme=nextTheme();if(theme==="auto")toast(themeName.auto+".");const goal=isDark(),now=root.dataset.theme?root.dataset.theme==="dark":sysDark.matches;drawDelum();if(goal===now){paintTheme(goal);return}
 if(!document.startViewTransition||calm){paintTheme(goal);render();return}
 const r=delum.getBoundingClientRect(),x=e.clientX||r.left+r.width/2,y=e.clientY||r.top+r.height/2;
 root.style.setProperty("--vt-x",x+"px");root.style.setProperty("--vt-y",y+"px");root.style.setProperty("--vt-r",Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))+"px");
 root.classList.add(goal?"eu-vt-shrink":"eu-vt-grow");const t=document.startViewTransition(()=>paintTheme(goal));t.finished.finally(()=>root.classList.remove("eu-vt-grow","eu-vt-shrink"))});
delum.addEventListener("pointerenter",drawDelum);
sysDark.addEventListener("change",()=>{if(theme==="auto"){root.removeAttribute("data-theme");drawDelum()}});
drawDelum();

/* ---------- pinned header, progress, current section ---------- */
const hdr=$(".eu-header"),topbar=$(".eu-topbar"),mast=$(".eu-masthead");
function measure(){const th=topbar.offsetHeight;document.documentElement.style.setProperty("--eu-topbar-height",th+"px");document.documentElement.style.setProperty("--eu-sticky-top",mast.offsetHeight+"px");hdr.style.top=(-th)+"px"}
new ResizeObserver(measure).observe(hdr);
addEventListener("scroll",()=>{const m=document.documentElement.scrollHeight-innerHeight;$("#prog").style.setProperty("--eu-progress",m>0?Math.min(1,scrollY/m):0);hideTip()},{passive:true});
const links=[...document.querySelectorAll("#secnav a")];
const io=new IntersectionObserver(es=>{es.forEach(en=>{if(en.isIntersecting){links.forEach(a=>a.setAttribute("aria-current",String(a.dataset.s===en.target.id)));const a=links.find(a=>a.dataset.s===en.target.id);if(a){const n=$("#secnav");if(a.offsetLeft<n.scrollLeft+40||a.offsetLeft+a.offsetWidth>n.scrollLeft+n.clientWidth-40)n.scrollTo({left:a.offsetLeft-(n.clientWidth-a.offsetWidth)/2,behavior:calm?"auto":"smooth"})}}})},{rootMargin:"-30% 0px -60% 0px"});
document.querySelectorAll("main .sec").forEach(s=>io.observe(s));
/* the section links scroll sideways when they don't fit, with arrows at the ends (as on gov.eurth.org) */
{const sw=$("#secwrap"),sn=$("#secnav"),bl=sw.querySelector(".left"),br=sw.querySelector(".right");
 const edges=()=>{const l=sn.scrollLeft>2,r=sn.scrollLeft+sn.clientWidth<sn.scrollWidth-2;sw.classList.toggle("more-left",l);sw.classList.toggle("more-right",r);bl.hidden=!l;br.hidden=!r};
 sn.addEventListener("scroll",edges,{passive:true});new ResizeObserver(edges).observe(sn);edges();
 [bl,br].forEach(b=>b.addEventListener("click",()=>sn.scrollBy({left:(b===bl?-1:1)*Math.max(120,sn.clientWidth*.6),behavior:calm?"auto":"smooth"})))}
links.forEach(a=>a.addEventListener("click",e=>{e.preventDefault();document.getElementById(a.dataset.s).scrollIntoView({behavior:calm?"auto":"smooth"});try{history.replaceState(null,"","#"+a.dataset.s)}catch(_){}}));
fill();
const lineEntered=e=>{const h=e.target?.closest?.("a, button, summary, label");if(!h||(e.relatedTarget instanceof Node&&h.contains(e.relatedTarget)))return;replayLines(h)};
document.addEventListener("pointerover",lineEntered,{passive:true});document.addEventListener("focusin",lineEntered);
const lineWaiting=new WeakSet(),lineSeen=new WeakSet();
const lineWatch=new IntersectionObserver(es=>{for(const {target,isIntersecting} of es){if(!isIntersecting)lineWaiting.add(target);else if(lineWaiting.has(target)){lineWaiting.delete(target);replayLines(target)}}});
const watchLines=root=>root.querySelectorAll?.(".eu-line").forEach(el=>{if(!lineSeen.has(el)){lineSeen.add(el);lineWatch.observe(el)}});
watchLines(document);new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1){if(n.classList.contains("eu-line"))watchLines(n.parentNode);else watchLines(n)}}))).observe(document.body,{childList:true,subtree:true});
render();
const h0=location.hash.slice(1),h=h0==="report"?"manifest":h0;if(SECS.some(s=>s[0]===h))setTimeout(()=>document.getElementById(h).scrollIntoView(),50);
}
