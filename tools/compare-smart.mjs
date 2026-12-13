// Build a self-contained review sheet from matched workshop camera renders.
// Use the in-repo castings only. No GearBuilder pack required.
import { readFileSync, writeFileSync } from 'node:fs';
import { gears } from '../src/sim/data/gears.ts';
import { choreography } from '../src/sim/combat/choreography.ts';
const photo = (release) =>
  'data:image/jpeg;base64,' + readFileSync('review/' + release + '/roster.jpg').toString('base64');
const parts = gears.map((g, i) => {
  const tags = [g.weapon, g.rear].filter(Boolean).join(' + ').replaceAll('_', ' ');
  const moves = g.moves.map((m) => choreography.find((c) => c.gear === g.id && c.move === m));
  const poses = ['rivals', 'smart']
    .map(
      (r, j) => `<figure><figcaption>${j ? 'SMART PILOT' : 'BEFORE'}</figcaption>
    <div class="${r}" style="background-position:${(i % 5) * 25}% ${Math.floor(i / 5) * 50}%" role="img" aria-label="${g.name} ${r}"></div></figure>`,
    )
    .join('');
  return `<article id="g${i}" ${i === 1 ? '' : 'hidden'}><p>${String(i + 1).padStart(2, '0')} / 15 &nbsp; · &nbsp; ${g.code} &nbsp; · &nbsp; ${g.fighter}</p>
    <h1>${g.name}</h1><section>${poses}</section><h2>${tags}</h2>
    ${moves
      .map(
        (
          m,
        ) => `<details open><summary>${m.move}</summary><small>${m.mechanism} · ${m.path} · ${m.hits} hit${m.hits > 1 ? 's' : ''}</small>
    <div class="bar">${['WINDUP', 'CALLOUT', 'APEX', 'STRIKE', 'HITSTOP', 'RECOVERY'].map((p, i) => `<i style="flex:${m[p]};background:var(--p${i})"></i>`).join('')}</div>
    <span>Wind-up ${m.WINDUP}s · Callout ${m.CALLOUT}s · Apex ${m.APEX}s · Strike ≤${m.STRIKE}s · Hit-stop ${m.HITSTOP}s · Recovery ${m.RECOVERY}s</span>
    <div class="tip">Defence &nbsp; / &nbsp; ${m.counterplay}</div></details>`,
      )
      .join('')}</article>`;
});
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Smart Pilot · Machine comparison</title>
<style>:root{color-scheme:dark;--p0:#436192;--p1:#8ad5ff;--p2:#7766fe;--p3:#ffb43c;--p4:#fff;--p5:#294166}body{font:16px/1.45 system-ui;margin:0 auto;padding:14px;max-width:860px;background:#060e1f;color:#f3faff}nav,section{display:flex;gap:8px}select,button{border:1px solid #466080;background:#102039;color:white;font:inherit;padding:.7em}button{width:56px}select{flex:1;min-width:0}p,footer,small{color:#99d6fc;letter-spacing:.075em;font-size:.8rem;text-transform:uppercase}h1,h2,summary,figcaption{font-weight:900;font-style:italic;text-transform:uppercase}h1{font-size:clamp(24px,5vw,46px);margin:.1em 0}h2,summary{font-size:1.1em}summary{cursor:pointer}h2{color:#ffbb36}figure{margin:0;flex:1}figcaption{background:#1e3454;padding:6px 12px}figure+figure figcaption{background:#2eb9e7;color:#061531}figure div{aspect-ratio:348/299;background-size:500% 300%}.rivals{background-image:url(${photo('rivals')})}.smart{background-image:url(${photo('smart')})}.bar{margin:10px 0;display:flex;gap:2px;height:6px}details{border-top:1px solid #32415d;padding:12px 0}span{font-size:.86em;color:#c3cfe4}.tip{padding-top:.5em;color:#85e2ff}footer{border-top:1px solid #32415d;color:#92a4c0;padding-top:14px;font-size:.72em}button:hover{background:#075999}</style>
<nav><button aria-label="Previous">◀</button><select aria-label="Gear">${gears.map((g, i) => `<option ${i === 1 ? 'selected' : ''}>${g.name}</option>`).join('')}</select><button aria-label="Next">▶</button></nav>
<main>${parts.join('')}</main>
<footer>Workshop comparison · Same lens and scale · Built-in models during development. Fine trim changed after capture. Attack timings are game settings. Phase lengths can change on contact, interruption or miss.</footer>
<script>const list=document.querySelector('select'),show=()=>{document.querySelectorAll('article').forEach((a,i)=>a.hidden=i!==list.selectedIndex)},next=n=>{list.selectedIndex=(list.selectedIndex+n+list.length)%list.length;show()};list.onchange=show;document.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>next(i?1:-1));document.onkeydown=e=>{if(e.target===list)return;if(e.key==='ArrowRight')next(1);if(e.key==='ArrowLeft')next(-1)}</script></html>`;
writeFileSync(process.argv[2] ?? 'dist/Smart-Pilot-Comparison.html', html);
