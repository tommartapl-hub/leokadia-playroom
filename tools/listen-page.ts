// Makes listen/index.html: a page for this computer only, where Tom or Marta hear each real recording and choose. Nothing goes into the app from here.
//   node tools/listen-page.ts <all.json from the sound search> [seconds it may spend copying the recordings into listen/]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { ITEMS } from '../src/content/encyk/index.ts';

interface Rec { title: string; page: string; url: string; seconds: number; bytes: number; licence: string; author: string; about: string }
const got = JSON.parse(readFileSync(process.argv[2], 'utf8')) as Record<string, Rec[]>, EACH = 5;
/** Some collections are mixed: only recordings that name the thing itself count. */
const MUST: Record<string, RegExp> = { 'pl-wolf': /wol[fv]|loup|lobo|wilk/i, 'pl-fiddle': /fiddle|violin|skrzyp/i, 'oc-whale': /humpback|megaptera/i, 'ke-drum': /djembe|ngoma|conga|afric|bongo/i, 'ie-deer': /elaphus|red deer/i, 'jp-deer': /nippon|sika/i };
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const score = (r: Rec) => Math.abs(Math.log(Math.max(2, r.seconds) / 14)) + (r.about ? 0 : 0.4);
let things = 0, count = 0;
const name = (r: Rec) => { let h = 0; for (const c of r.title) h = (h * 31 + c.charCodeAt(0)) >>> 0; return 'audio/' + h.toString(36) + r.url.slice(r.url.lastIndexOf('.')).toLowerCase(); };
const here = (r: Rec) => new URL('../listen/' + name(r), import.meta.url), chosen: Rec[] = [];
const rows = ITEMS.filter(i => got[i.id]?.length).map(i => {
  const list = got[i.id].filter(r => (!MUST[i.id] || MUST[i.id].test(r.title + r.about)) && !/\.ogv$|\.webm$/i.test(r.url) && r.bytes < 7e6 && !(i.id === 'pl-wolf' && /dog|hund|pies/i.test(r.title))).sort((a, b) => score(a) - score(b)).slice(0, EACH); if (!list.length) return '';
  things++; count += list.length; chosen.push(...list);
  return `<section id="${i.id}"><h2>${esc(i.en)} <small>${esc(i.pl)}</small></h2>${list.map(r => `<div class="r" data-id="${i.id}" data-file="${esc(r.title)}"><audio controls preload="none" src="@@${name(r)}|${esc(r.url)}@@"></audio><p><b>${esc(r.title.replace(/^File:|\.\w+$/g, ''))}</b><br>${esc(r.about || 'No description')}<br><i>${Math.round(r.seconds)} seconds · ${esc(r.licence)} · ${esc(r.author || 'unknown')}</i></p><button data-v="yes">Use this</button><button data-v="no">No</button></div>`).join('')}</section>`;
});

// One gentle copy at a time: Wikimedia turns away anyone who asks for many at once.
mkdirSync(new URL('../listen/audio/', import.meta.url), { recursive: true }); const end = Date.now() + Number(process.argv[3] || 0) * 1000; let late = 0;
for (const r of chosen) { if (existsSync(here(r))) continue; if (Date.now() > end) { late++; continue; } const a = await fetch(r.url, { headers: { 'User-Agent': 'PictureEncyclopediaBuilder/1.0 (offline educational app)' } }).catch(() => null); if (a?.ok) writeFileSync(here(r), Buffer.from(await a.arrayBuffer())); else { late++; const rest = Number(a?.headers.get('retry-after')) || 0; if (a?.status === 429) { console.log(`told to rest ${rest || 600} seconds`); break; } } await new Promise(s => setTimeout(s, 5000)); }
late = chosen.filter(r => !existsSync(here(r))).length;
const body = rows.join('').replace(/@@(.*?)\|(.*?)@@/g, (_, mine, far) => existsSync(new URL('../listen/' + mine, import.meta.url)) ? mine : far);
writeFileSync(new URL('../listen/index.html', import.meta.url), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Playroom sounds to check</title><style>
body{font:18px/1.45 system-ui,sans-serif;background:#fffaf0;color:#3b2a2a;margin:0 auto;max-width:980px;padding:24px 24px 120px}h1{margin:0 0 4px}h2{margin:34px 0 8px;font-size:26px}h2 small{color:#6d4fa0;font-weight:600}
.r{display:flex;gap:14px;align-items:center;background:#fff;border:3px solid #e6d6bb;border-radius:16px;padding:12px 14px;margin:10px 0}.r p{flex:1;margin:0;min-width:0;overflow-wrap:anywhere;font-size:15px}.r i{color:#6b5a55}audio{width:270px;flex:none}
button{font:700 17px system-ui;min-height:48px;padding:8px 16px;border-radius:12px;border:3px solid #3b2a2a;background:#fff;cursor:pointer}.r.yes{border-color:#4f9a3c;background:#eef8e8}.r.yes [data-v=yes]{background:#8fd07a}.r.no{opacity:.5}.r.no [data-v=no]{background:#f0b3a8}
footer{position:fixed;left:0;right:0;bottom:0;background:#3b2a2a;color:#fff;padding:12px 24px;display:flex;gap:16px;align-items:center;justify-content:center}@media(max-width:760px){.r{flex-wrap:wrap}audio{width:100%}}</style>
<h1>Playroom sounds to check</h1><p>${count} real recordings for ${things} things. Play each one, then press <b>Use this</b> on the best one. Press <b>No</b> on anything wrong, scary or with people talking. Your choices are remembered on this computer.${late ? ' Some recordings still play from Wikimedia, so stay online. If one will not start, wait a minute and try again.' : ''}</p><p><b>These have not been listened to yet.</b> They were found by their descriptions only.</p>${body}
<footer><span id="n"></span><button id="copy">Copy my choices</button></footer><script>
const K='playroom-sounds',S=JSON.parse(localStorage.getItem(K)||'{}'),R=[...document.querySelectorAll('.r')],key=r=>r.dataset.id+' | '+r.dataset.file;
function show(){R.forEach(r=>{r.classList.toggle('yes',S[key(r)]==='yes');r.classList.toggle('no',S[key(r)]==='no')});const y=new Set(R.filter(r=>S[key(r)]==='yes').map(r=>r.dataset.id));document.getElementById('n').textContent=y.size+' of ${things} chosen'}
R.forEach(r=>r.querySelectorAll('button').forEach(b=>b.onclick=()=>{const k=key(r);if(S[k]===b.dataset.v)delete S[k];else S[k]=b.dataset.v;localStorage.setItem(K,JSON.stringify(S));show()}));
document.addEventListener('play',e=>document.querySelectorAll('audio').forEach(a=>a!==e.target&&a.pause()),true);
document.getElementById('copy').onclick=async e=>{const t='My sound choices:\\n'+R.filter(r=>S[key(r)]).map(r=>S[key(r)]+' | '+key(r)).join('\\n'),b=e.target;try{await navigator.clipboard.writeText(t)}catch{const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();document.execCommand('copy');a.remove()}b.textContent='Copied! Paste it to Claude';setTimeout(()=>b.textContent='Copy my choices',4000)};show();</script></html>`);
console.log(`listen/index.html: ${count} recordings for ${things} things, ${late} still to copy`);