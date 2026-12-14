// Compare the same live rig in fixed poses, under the real workshop lighting.
// A return to zero wear must reproduce the first frame pixel for pixel.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { buildSync } from 'esbuild';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
const bundle = buildSync({
  bundle: true,
  write: false,
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import * as T from 'three';
import {Showroom} from './src/render/showroom.ts';
import {defaults} from './src/sim/game/tournament.ts';
window.review=()=>{
 const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
 const s=new Showroom();
 const w=390,h=266,cols=4;
 const camera=new T.OrthographicCamera(-1.65,1.65,h*1.65/w,-h*1.65/w,.1,18);
 camera.position.set(0,4.35,5.4);
 camera.lookAt(0,.435,0);
 const board=document.createElement('canvas');
 board.width=w*cols;board.height=(h+40)*2;
 const ctx=board.getContext('2d');
 r.setSize(w,h);
 const gl=r.getContext(),bytes=new Uint8Array(w*h*4);
 const stats=[];
 for (const [row,id] of [1,8].entries()){
  s.update('garage',id,0,defaults,.016,true);
  s.scene.background=null;
  s.stage.visible=s.shadows[0].visible=false;
  const f=s.pose.fighters[0],m=s.models[0];
  f.yaw=-.84;
  f.rpm=0;
  // The first render prefilters the environment once. Compare steady-state draws.
  r.render(s.scene,camera);
  let first;
  for(const [i,damage] of [0,68,91,100,0].entries()){
   f.damage=damage;
   m.update(f,0,true);
   r.render(s.scene,camera);
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
   if(!first)first=bytes.slice();
   let diff=0;
   for(let j=0;j<bytes.length;j+=4) if(bytes[j]>first[j]+32||bytes[j+1]>first[j+1]+32)diff++;
   stats.push({id,damage,diff,calls:r.info.render.calls});
   if(i===4) {
     if(bytes.some((b,j)=>b!==first[j])) throw Error('Wear remained after repair');
     continue;
   }
   const x=w*i,y=(h+40)*row;
   const bg=ctx.createLinearGradient(x,y,x+w,y+h);
   bg.addColorStop(0,'#1b3558');bg.addColorStop(1,'#060c1d');
   ctx.fillStyle=bg;ctx.fillRect(x,y,w,h+40);ctx.drawImage(r.domElement,x,y);
   ctx.font='italic 900 16px sans-serif';ctx.fillStyle='#e5efff';
   ctx.fillText(f.gear.name.toUpperCase(),x+19,y+h+7);
   ctx.fillStyle=damage>85?'#ff9176':damage?'#ffcb6b':'#61deff';
   ctx.textAlign='right';ctx.fillText(damage+'% DMG',x+w-19,y+h+7);ctx.textAlign='left';
  }
 }
 return [board.toDataURL('image/jpeg',.96),stats];
}`,
  },
  banner: { js: 'window.nofiles=()=>({});' },
  define: {
    'import.meta.glob': 'window.nofiles',
    'import.meta.env.DEV': 'false',
    'import.meta.env.LOCAL_GEARBUILDER': 'false',
  },
});
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ?? (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const p = await browser.newPage(),
    errors = [];
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await p.addScriptTag({ content: bundle.outputFiles[0].text });
  const [data, stats] = await p.evaluate(() => window.review());
  assert.deepEqual(errors, []);
  console.table(stats);
  mkdirSync('.playwright-artifacts', { recursive: true });
  writeFileSync('.playwright-artifacts/fracture.jpg', Buffer.from(data.split(',')[1], 'base64'));
  for (const row of [stats.slice(0, 5), stats.slice(5)]) {
    assert.ok(row.every((f) => f.calls === row[0].calls && f.calls > 0));
    assert.ok(row[1].diff > 150 && row[2].diff > row[1].diff && row[3].diff > row[2].diff);
  }
} finally {
  await browser.close();
}
