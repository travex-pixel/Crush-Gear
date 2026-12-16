// This module has no simulation dependency. Timing never feeds into combat.
export const tiers = ['High','Lean','Low','Eco'] as const;
export const scales = [1, 1, 0.875, 0.75] as const;

export class Quality {
  private slow = 0;
  private fast = 0;
  tier = 0;
  constructor(tier: number) {
    if (Number.isInteger(tier) && tier >= 0 && tier < tiers.length) this.tier = tier;
  }
  get scale() { return scales[this.tier]; }
  sample(ms: number) {
    // Judge sustained pressure. A single shader compilation or app switch
    // shouldn't make a phone permanently lose resolution.
    if (!ms || ms > 1500) return false;
    this.slow = Math.max(0, this.slow + (ms > 28 ? 1 : -2));
    this.fast = Math.max(0, this.fast + (ms < 19 ? 1 : -5));
    const next = this.slow >= 30 ? Math.min(3, this.tier + 1)
      : this.fast >= 360 ? Math.max(0, this.tier - 1) : this.tier;
    if (next === this.tier) return false;
    this.slow = this.fast = 0;
    this.tier = next;
    return true;
  }
}

export class FightSample {
  // Store only the first minute of foreground combat, spanning rematches.
  private readonly frames = new Float32Array(18000);
  count = 0;
  duration = 0;
  worst = 0;
  peak = 0;
  spikes = 0;
  changes = 0;
  private lastScale = 0;
  add(ms: number, calls: number, scale: number) {
    if (this.duration >= 60000 || this.count === this.frames.length || !(ms > 0)) return;
    this.frames[this.count++] = ms;
    this.duration += ms;
    if (ms > 50) this.spikes++;
    this.worst = Math.max(ms, this.worst);
    this.peak = Math.max(calls, this.peak);
    if (this.lastScale && this.lastScale !== scale) this.changes++;
    this.lastScale = scale;
  }
  get avg() { return this.duration ? 1000 * this.count / this.duration : 0; }
  get low() {
    const sorted = this.frames.slice(0, this.count).sort();
    const n = Math.ceil(this.count / 100);
    let total = 0;
    for (let i = 1; i <= n; i++) total += sorted[this.count-i];
    return total ? 1000 * n / total : 0;
  }
}

export function installReport(renderer: string, quality: Quality) {
  const sample = new FightSample();
  const panel = document.createElement('aside');
  panel.id = 'perf';
  panel.innerHTML = '<output></output><button type="button">Copy report</button>';
  panel.style.cssText = 'position:fixed;bottom:env(safe-area-inset-bottom,0px);left:var(--left);right:var(--right);z-index:1500;display:flex;height:42px;background:#06162df5;align-items:center;justify-content:space-between;padding-left:8px;gap:3px;font:500 11px/1.3 var(--mono);color:white';
  document.body.append(panel);
  document.documentElement.style.setProperty('--bottom','calc(env(safe-area-inset-bottom,0px) + 42px)');
  const output = panel.querySelector('output')!;
  const copy = panel.querySelector('button')!;
  copy.style.cssText = 'height:42px;min-width:92px;padding:0 6px;color:#90ffdf;font:bold 13px var(--ui)';
  const history: string[] = [];
  // Browser privacy controls may withhold both the model and the GPU name.
  let device = navigator.platform || 'unspecified';
  const hints = (navigator as Navigator & {userAgentData?: {
    getHighEntropyValues(keys: string[]): Promise<{model?:string;platform?:string}>
  }}).userAgentData;
  void hints?.getHighEntropyValues(['model','platform']).then(info => {
    device = [info.platform,info.model].filter(Boolean).join(' ') || device;
  }).catch(() => {});
  let seconds = 0, frames = 0, lastTier = -1, peak = 0, copying = false;
  const describe = () => tiers[quality.tier] + ' ' + quality.scale + '×';
  function report() {
    const memory = (performance as Performance & {memory?:{usedJSHeapSize:number}}).memory;
    return [
      'Crush Gear Turbo v3.2 · ' + new Date().toISOString(),
      'Device ' + device, navigator.userAgent, 'GPU ' + renderer,
      'Screen ' + screen.width+'×'+screen.height+' · viewport '+innerWidth+'×'+innerHeight+' · DPR '+devicePixelRatio+' · cap '+Math.min(devicePixelRatio,1.75),
      'Combat ' + (sample.duration/1000).toFixed(1) + ' s / 60 s · ' + sample.count + ' frames · ' + sample.avg.toFixed(1) + ' fps · 1% low ' + sample.low.toFixed(1) + ' fps',
      'Longest ' + Math.round(sample.worst)+' ms · >50 ms '+sample.spikes+' · peak draw calls '+sample.peak,
      'Resolution changes '+sample.changes+' · '+history.join(' → '),
      'JS heap ' + (memory ? Math.round(memory.usedJSHeapSize / 1048576) + ' MiB' : 'unavailable'),
    ].join('\n');
  }
  copy.onclick = async () => {
    if (copying) return;
    copying = true;
    const data = report();
    try {
      await navigator.clipboard.writeText(data);
      copy.textContent = 'Copied!';
      setTimeout(() => { copy.textContent = 'Copy report'; }, 1500);
    } catch {
      window.prompt('Copy this report', data);
    } finally { copying = false; }
  };
  return (ms: number, calls: number, fighting: boolean) => {
    if (ms > 0) {
      if (fighting) sample.add(ms, calls, quality.scale);
      seconds += ms;
      frames++;
      peak = Math.max(peak, ms);
    }
    if (seconds < 500 && lastTier === quality.tier) return;
    if (quality.tier !== lastTier && sample.duration < 60000 && history.length < 40)
      history.push(Math.floor(sample.duration / 1000)+'s '+describe());
    lastTier = quality.tier;
    output.innerText = (seconds ? Math.round(1000*frames/seconds) : '–') + ' fps · spike ' + Math.round(peak) + ' ms · '+calls+' draws\n'+describe()+' · fight '+Math.min(60, Math.floor(sample.duration / 1000))+'/60s';
    seconds = frames = peak = 0;
  };
}
