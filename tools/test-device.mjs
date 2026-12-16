import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
const out = '.playwright-artifacts/device';
mkdirSync(out,{recursive:true});
const server=spawn('python3',['-m','http.server','5338','--bind','127.0.0.1'],{stdio:'ignore'});
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({hasTouch:true,viewport:{width:390,height:844},permissions:['clipboard-read','clipboard-write']});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  await page.addInitScript(()=>{
    window.pulses=[];
    Object.defineProperty(navigator,'vibrate',{value:n=>{pulses.push(n);return true;}});
  });
  await page.goto('http://127.0.0.1:5338/play/?perf&qa');
  await page.waitForFunction(()=>window.turbo);
  await page.evaluate(()=>turbo.renderer.setAnimationLoop(null));
  await page.tap('#quickBattle');
  await page.evaluate(()=>{
    const {session:s,actions:a}=turbo;
    a.allCommands=true;
    a.vibrate();
    a.start('singles',true,true);
    while(s.remaining>0.25)s.advance(1/60);
    s.perfect();
    while(s.screen==='launch')s.advance(1/60);
    for(let i=0;i<95;i++)s.advance(1/60);
    turbo.frame(performance.now());
  });
  assert.ok(await page.evaluate(()=>pulses.includes(18)));
  for (const [width,height] of [[390,844],[844,390]]) {
    await page.setViewportSize({width,height});
    await page.evaluate(async()=>{
      for(let i=0;i<14;i++) {
        await new Promise(requestAnimationFrame);
        turbo.frame(performance.now());
      }
    });
    await page.screenshot({path:out+'/'+width+'.jpg',quality:91});
    const buttons = await page.locator('[data-command]:visible').evaluateAll(list=>{
      const limit=document.querySelector('#perf').getBoundingClientRect().top;
      return list.map(node=>{const r=node.getBoundingClientRect();return r.width>=60 && r.height>=60 && r.bottom<=limit && r.right<=innerWidth && r.left>=0;});
    });
    assert.deepEqual(buttons,[true,true,true,true]);
    assert.ok(await page.evaluate(()=>turbo.renderer.getPixelRatio() >= 0.75*Math.min(devicePixelRatio,1.75)));
  }
  await page.tap('#perf button');
  const report=await page.evaluate(()=>navigator.clipboard.readText());
  console.log(report);
  for(const label of ['GPU','1% low','Longest','Resolution changes','JS heap']) assert.ok(report.includes(label));
  assert.match(report, /[1-9]\d* frames/);
  // Exercise the same handlers as a tab switch with a suspended audio context.
  const resumed=await page.evaluate(async()=>{
    const audio=turbo.audio.ctx;
    Object.defineProperty(document,'hidden',{value:true, configurable:true});
    document.dispatchEvent(new Event('visibilitychange'));
    const paused=turbo.session.paused;
    await audio.suspend();
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
    turbo.actions.pause();
    await new Promise(requestAnimationFrame);
    return [paused, turbo.session.paused, audio.state];
  });
  assert.deepEqual(resumed,[true,false,'running']);
  assert.deepEqual(errors,[]);
  console.log('Rotation, targets, clipboard, simulated haptic dispatch, pause and audio recovery passed.');
} finally { server.kill(); await browser?.close(); }
