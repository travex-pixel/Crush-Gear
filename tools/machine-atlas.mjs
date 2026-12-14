// Offline art step. Render the built-in rigs once, with the same materials as
// the garage. No WebGL contexts, geometry builds or frame loops in the picker.
import { buildSync } from 'esbuild';
import { chromium } from 'playwright';
import { writeFileSync, existsSync } from 'node:fs';
const js = buildSync({
  bundle: true,
  write: false,
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import * as T from 'three';
import {Showroom} from './src/render/showroom.ts';
import {gears} from './src/sim/data/gears.ts';
import {defaults} from './src/sim/game/tournament.ts';
window.capture=()=>{
  const renderer=new T.WebGLRenderer({alpha:true, antialias:true, preserveDrawingBuffer:true});
  const s=new Showroom(),camera=new T.OrthographicCamera(-2,2,1.5,-1.5,.1,16);
  const board=document.createElement('canvas');
  const width=256, height=168, cols=5;
  board.width=width*cols;board.height=height*Math.ceil(gears.length/cols);
  const c=board.getContext('2d');
  c.imageSmoothingQuality='high';
  // Stock variants share a front. Vary the viewing angle, keeping the
  // orthographic lens, so the rear struts and side decorations read clearly.
  const takes={
    yuuya:[-1.35,2.35], griffon:[-.64,3.45], tiger:[-1.13,3.25],
    shoukou:[-1.06,3.35], breakburn:[-.7,3.35], kaiser:[-1.2,3.8],
  };
  const w=512,h=384;
  renderer.setSize(w,h);
  const pixels=new Uint8Array(w*h*4);
  const gl=renderer.getContext();
  for(let i=0;i<gears.length;i++){
    s.update('home',i,8,defaults,.016,true);
    s.stage.visible=false;
    s.shadows[0].visible=false;
    const sky=s.scene.background;
    s.scene.background=null;
    const model=s.models[0], f=s.pose.fighters[0];
    f.x=f.z=0;
    const [yaw,elevation]=takes[gears[i].id]??[-.91,3.9];
    camera.position.set(0,elevation,5.4);
    camera.lookAt(0,.43,0);
    f.yaw=yaw;
    model.update(f,0,true);
    renderer.render(s.scene,camera);
    s.scene.background=sky;
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    let l=w,r=0,t=h,b=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(pixels[4*((h-y-1)*w+x)+3]<8)continue;
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
    }
    if(l<1||r>=w-1||t<1||b>=h-1||r<=l||b<=t) throw Error('Unusable bounds: '+gears[i].id);
    const sw=r-l+3,sh=b-t+3,k=Math.min((width-10)/sw,(height-8)/sh);
    c.drawImage(renderer.domElement,l-1,t-1,sw,sh,(i%cols)*width+(width-sw*k)/2,Math.floor(i/cols)*height+(height-sh*k)/2,sw*k,sh*k);
  }
  return board.toDataURL('image/webp',.94)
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
  const page = await browser.newPage();
  await page.addScriptTag({ content: js.outputFiles[0].text });
  const image = await page.evaluate(() => window.capture());
  writeFileSync(
    process.argv[2] ?? 'src/assets/machines.webp',
    Buffer.from(image.split(',')[1], 'base64'),
  );
} finally {
  await browser.close();
}
