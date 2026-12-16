// Render the public kits through the actual workshop lights and shaders.
// Every cell shares an orthographic camera, without the carousel's framing.
import { buildSync } from 'esbuild';
import { chromium } from 'playwright';
import { writeFileSync, existsSync } from 'node:fs';
const js = buildSync({
  bundle: true,
  write: false,
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import * as T from 'three'
import {Showroom} from './src/render/showroom.ts'
import {gears} from './src/sim/data/gears.ts'
import {defaults} from './src/sim/game/tournament.ts'
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true})
const s=new Showroom()
const board=document.createElement('canvas'),ctx=board.getContext('2d')
const camera=new T.OrthographicCamera()
window.sheet=(roster,w,h,cols,pitch,yaw,span)=>{
  const H=h+42;
  board.width=w*cols; board.height=H*Math.ceil(roster.length/cols)
  r.setSize(w,h)
  camera.left=-span/2;camera.right=span/2;camera.top=h/w*span/2;camera.bottom=-camera.top;
  camera.position.set(0,.435+Math.sin(pitch)*6,Math.cos(pitch)*6);
  camera.lookAt(0,.435,0);camera.updateProjectionMatrix()
  const stats=[]
  for(const [i,index] of roster.entries()){
    s.update('home',index,8,defaults,.016,true)
    s.azimuth=.99+yaw
    s.update('home',index,8,defaults,.016,true)
    s.scene.background=null;s.stage.visible=false;
    s.shadows[0].visible=false
    r.render(s.scene,camera)
    const x=i%cols*w,y=Math.floor(i/cols)*H
    const bg=ctx.createLinearGradient(x,y,x+w,y+H)
    bg.addColorStop(0,'#1d3658');bg.addColorStop(.72,'#0a182f');bg.addColorStop(1,'#060f20')
    ctx.fillStyle=bg;ctx.fillRect(x,y,w,H)
    ctx.drawImage(r.domElement,x,y);
    ctx.fillStyle='#75dafd';ctx.font='bold 15px monospace'
    ctx.fillText(String(index+1).padStart(2,'0'),x+18,y+h+16)
    ctx.fillStyle='#fff';ctx.font='italic bold 18px sans-serif'
    ctx.fillText(gears[index].name.toUpperCase(),x+51,y+h+17)
    const pixels=new Uint8Array(w*h*4)
    const gl=r.getContext()
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    let area=0
    for(let n=3;n<pixels.length;n+=4)if(pixels[n]>127)area++
    stats.push([gears[index].id,+(area*(span/w)**2).toFixed(3)])
  }
  return [board.toDataURL('image/jpeg',.96),stats]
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
  const p = await browser.newPage();
  p.on('pageerror', (e) => console.log(e.message));
  await p.addScriptTag({ content: js.outputFiles[0].text });
  for (const [suffix, args] of Object.entries({
    roster: [Array.from({ length: 15 }, (_, i) => i), 348, 257, 5, 0.57, -0.86, 3.5],
    trio: [[0, 1, 8], 438, 334, 3, 0.68, -0.84, 3.4],
    top: [[0, 1, 8], 438, 360, 3, 1.5707, -1.571, 3.4],
    gaiki: [[8], 820, 568, 1, 0.4, -0.75, 3.6],
    rear: [[8], 660, 470, 1, 0.51, -2.38, 3.6],
  })) {
    const [img, stats] = await p.evaluate((input) => window.sheet(...input), args);
    writeFileSync(
      (process.argv[2] ?? '/tmp/cg') + '-' + suffix + '.jpg',
      Buffer.from(img.split(',')[1], 'base64'),
    );
    console.log(suffix, JSON.stringify(stats));
  }
} finally {
  await browser.close();
}
