import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const PORT = 4174;
const OUT_DIR = path.resolve(".playwright-artifacts");
fs.mkdirSync(OUT_DIR, { recursive: true });

const server = spawn("python3", ["-m", "http.server", String(PORT)], {
  cwd: process.cwd(),
  stdio: "ignore",
});

async function waitForServer(url, timeoutMs = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error("Server failed to start");
}

async function waitUntilFight(page, timeoutMs = 45000) {
  await page.waitForSelector("#launchPrompt:not([hidden])", { timeout: 15000 });
  await page.keyboard.press("Space");
  const skip = await page.$("#skip");
  if (skip) await skip.dispatchEvent("pointerdown").catch(() => {});
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const st = await page.evaluate(() => window.GC?.App?.state);
    if (st === "fight") return;
    await page.waitForTimeout(500);
  }
  throw new Error("Timed out waiting for match state 'fight'");
}

async function run() {
  await waitForServer(`http://127.0.0.1:${PORT}/`);

  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROMIUM_PATH ?? (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-webgl",
      "--ignore-gpu-blocklist",
    ],
  });

  const errors = [];
  const badResponses = [];

  try {
    const context = await browser.newContext({
      viewport: { width: 960, height: 600 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    page.on("pageerror", (err) => errors.push(`PAGEERROR: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`CONSOLE_ERROR: ${msg.text()}`);
    });
    page.on("response", (res) => {
      if (res.status() >= 400) badResponses.push(`${res.status()} ${res.url()}`);
    });

    console.log("1. Testing root / and 4-machine x 3-arena headless balance sim ...");
    await page.goto(`http://127.0.0.1:${PORT}/legacy.html?seed=1337`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#title.show", { timeout: 25000 });
    await page.screenshot({ path: path.join(OUT_DIR, "m2-title.png"), animations: "disabled" });

    // Run full Milestone 3 matrix: 6 machine pairings x 3 arenas = 18 Pro matches
    const simReport = await page.evaluate(() => {
      const GC = window.GC;
      const dt = GC.CONST.DT;
      const machines = GC.MACHINE_ORDER.slice();
      const arenas = GC.ARENA_ORDER.slice();
      const pairs = [];
      for (let i = 0; i < machines.length; i++) {
        for (let j = i + 1; j < machines.length; j++) {
          pairs.push([machines[i], machines[j]]);
        }
      }

      const wins = Object.fromEntries(machines.map((m) => [m, 0]));
      const reasons = {};
      const byArena = Object.fromEntries(
        arenas.map((a) => [a, { rounds: 0, timeouts: 0, wallHits: 0 }]),
      );
      let totalTime = 0;
      let totalRounds = 0;
      let matchIdx = 0;

      for (const arenaId of arenas) {
        GC.Phys.Arena.setArena(arenaId);
        for (const [mA, mB] of pairs) {
          const flip = matchIdx++ % 2 === 1;
          const aId = flip ? mB : mA;
          const bId = flip ? mA : mB;
          const match = new GC.Match(GC.MACHINES[aId], GC.MACHINES[bId]);
          match.startRound();
          while (!match.over) {
            const b0 = new GC.Tactician(match.f[0], match.f[1], "pro", { auto: true });
            const b1 = new GC.Tactician(match.f[1], match.f[0], "pro", { auto: true });
            let guard = 0;
            while (!match.roundResult && guard++ < 65 * 120) {
              const res = match.check(dt);
              if (res) {
                reasons[res.reason] = (reasons[res.reason] || 0) + 1;
                byArena[arenaId].rounds++;
                if (res.reason === "timeout") byArena[arenaId].timeouts++;
                totalTime += GC.CONST.ROUND_TIME - match.timeLeft;
                totalRounds++;
                break;
              }
              match.world.step(dt, b0.think(dt), b1.think(dt));
              for (const ev of match.world.events) {
                if (ev.type === "wall") byArena[arenaId].wallHits++;
              }
              if (
                !Number.isFinite(match.f[0].b.x) ||
                !Number.isFinite(match.f[0].b.z) ||
                !Number.isFinite(match.f[1].b.x) ||
                !Number.isFinite(match.f[1].b.z)
              ) {
                throw new Error(`NaN physics coordinate detected in ${arenaId} (${aId} vs ${bId})`);
              }
            }
            if (!match.over) match.nextRound();
          }
          const winner = match.f[match.matchWinner].def.id;
          wins[winner] = (wins[winner] || 0) + 1;
        }
      }

      GC.Phys.Arena.setArena("tokyo");
      return {
        matches: pairs.length * arenas.length,
        rounds: totalRounds,
        wins,
        reasons,
        byArena,
        avgRoundSec: Number((totalTime / Math.max(1, totalRounds)).toFixed(1)),
      };
    });
    console.log("Balance matrix (18 Pro matches, 4 machines x 3 arenas):", JSON.stringify(simReport));
    if (simReport.byArena.foundry.timeouts >= simReport.byArena.foundry.rounds) {
      throw new Error("Foundry Gauntlet matches all timed out!");
    }

    console.log("2. Testing Shareable Rival Link (#rival=...) ...");
    const rivalUrl = await page.evaluate(() => {
      const GC = window.GC;
      const build = {
        wheels: "wheels_rally",
        front: "front_stock",
        guards: "guards_stock",
        rear: "rear_stock",
        module: "module_stock",
        chassis: "chassis_stock",
      };
      return GC.Share.buildUrl("ox", build, "TestRival");
    });
    await page.goto(rivalUrl, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#title.show", { timeout: 25000 });
    await page.waitForSelector("#rivalBannerTitle:not([hidden])", { timeout: 5000 });
    const rivalBannerText = await page.textContent("#rivalBannerTitleText");
    console.log("Rival banner:", rivalBannerText);
    await page.click("#acceptRivalTitle");
    await page.waitForSelector("#select.show", { timeout: 10000 });
    await page.waitForSelector("#rivalBannerSelect:not([hidden])", { timeout: 5000 });
    await page.screenshot({ path: path.join(OUT_DIR, "m2-rival.png"), animations: "disabled" });
    await page.click("#clearRivalSelect");

    console.log("3. Testing Mirage Fang & Vortex Rex selection + screenshots ...");
    await page.click('#machineTabs button[data-id="mirage"]');
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(OUT_DIR, "m3-mirage.png"), animations: "disabled" });

    await page.click('#machineTabs button[data-id="vortex"]');
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(OUT_DIR, "m3-vortex.png"), animations: "disabled" });

    console.log("4. Testing Caldera Bowl 1P fight + Interactive Launch ...");
    await page.selectOption("#arenaSelect", "caldera");
    await page.click('#machineTabs button[data-id="mirage"]');
    await page.click("#fightBtn");
    await waitUntilFight(page);
    await page.waitForSelector("#battleDeck:not([hidden])", { timeout: 10000 });
    await page.keyboard.press("Digit2");
    await page.waitForTimeout(2000);
    const calderaArena = await page.evaluate(() => window.GC?.Phys?.Arena?.id);
    console.log("Caldera fight active arena:", calderaArena);
    await page.screenshot({ path: path.join(OUT_DIR, "m3-caldera.png"), animations: "disabled" });

    console.log("5. Testing Foundry Gauntlet (Vortex vs Mirage in 2P) ...");
    await page.evaluate(() => {
      window.GC.App.endBattleUI();
      window.GC.App.startAttract();
      window.GC.App.go("select");
    });
    await page.waitForSelector("#select.show", { timeout: 10000 });
    await page.click('#modeSeg button[data-mode="2p"]');
    await page.waitForSelector("#p2Row:not([hidden])", { timeout: 5000 });
    await page.click('#machineTabs button[data-id="vortex"]');
    await page.click('#p2Tabs button[data-id="mirage"]');
    await page.selectOption("#arenaSelect", "foundry");
    await page.screenshot({ path: path.join(OUT_DIR, "m2-2p-select.png"), animations: "disabled" });

    await page.click("#fightBtn");
    await page.waitForSelector("#launchPrompt:not([hidden])", { timeout: 15000 });
    await page.screenshot({ path: path.join(OUT_DIR, "m2-launch.png"), animations: "disabled" });
    await page.keyboard.press("KeyA");
    await waitUntilFight(page);

    await page.waitForSelector("#battleDeck:not([hidden])", { timeout: 10000 });
    await page.waitForSelector("#battleDeckP2:not([hidden])", { timeout: 10000 });
    await page.keyboard.press("Digit1");
    await page.keyboard.press("KeyJ");
    await page.waitForTimeout(2200);
    await page.screenshot({ path: path.join(OUT_DIR, "m3-foundry.png"), animations: "disabled" });

    const foundryState = await page.evaluate(() => ({
      state: window.GC?.App?.state,
      arena: window.GC?.Phys?.Arena?.id,
      pillars: window.GC?.Phys?.Arena?.pillars?.length,
      p0: window.GC?.App?.match?.f?.[0]?.def?.id,
      p1: window.GC?.App?.match?.f?.[1]?.def?.id,
      distinctMeshes: window.GC?.App?.pv !== window.GC?.App?.ev,
    }));
    console.log("Foundry 2P clash state:", JSON.stringify(foundryState));

    console.log("6. Testing Gear Masters Cup tournament screen & Round 1 launch ...");
    await page.evaluate(() => {
      window.GC.App.endBattleUI();
      window.GC.App.startAttract();
      window.GC.App.go("title");
    });
    await page.waitForSelector("#title.show", { timeout: 10000 });
    await page.click("#cupBtn");
    await page.waitForSelector("#cup.show", { timeout: 10000 });
    const cupBouts = await page.$$eval("#cupLadder .cup-bout", (els) =>
      els.map((el) => el.textContent?.replace(/\s+/g, " ").trim()),
    );
    console.log("Cup ladder bouts:", cupBouts.length, cupBouts);
    await page.screenshot({ path: path.join(OUT_DIR, "m3-cup.png"), animations: "disabled" });
    if (cupBouts.length !== 3) {
      throw new Error(`Expected 3 cup bouts, found ${cupBouts.length}`);
    }

    await page.click("#cupFightBtn");
    await waitUntilFight(page);
    const cupMatchState = await page.evaluate(() => ({
      state: window.GC?.App?.state,
      cupMode: window.GC?.App?.cupMode,
      cupBoutArena: window.GC?.Phys?.Arena?.id,
    }));
    console.log("Cup Bout 1 active:", JSON.stringify(cupMatchState));

    console.log("7. Verifying legacy entry ...");
    await page.goto(`http://127.0.0.1:${PORT}/legacy.html`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#title.show", { timeout: 25000 });

    console.log("Summary -> Errors:", errors.length, "BadHTTP:", badResponses.length);
    if (errors.length) console.log(errors.join("\n"));
    if (badResponses.length) console.log(badResponses.join("\n"));
    if (
      errors.length > 0 ||
      badResponses.length > 0 ||
      !foundryState.distinctMeshes ||
      foundryState.arena !== "foundry" ||
      foundryState.pillars !== 3 ||
      !cupMatchState.cupMode
    ) {
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
    server.kill();
  }
}

run().catch((err) => {
  console.error(err);
  server.kill();
  process.exit(1);
});
