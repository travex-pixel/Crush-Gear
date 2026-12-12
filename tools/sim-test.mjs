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

async function run() {
  await waitForServer(`http://127.0.0.1:${PORT}/`);

  const browser = await chromium.launch({
    headless: true,
    executablePath: "/opt/ms-playwright/chromium-1255/chrome-linux64/chrome",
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

    console.log("1. Testing root / and headless balance sim ...");
    await page.goto(`http://127.0.0.1:${PORT}/?seed=1337`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#title.show", { timeout: 25000 });
    await page.screenshot({ path: path.join(OUT_DIR, "m2-title.png"), animations: "disabled" });

    // Run 12-match headless balance verification using game simulation engine
    const simReport = await page.evaluate(() => {
      const GC = window.GC;
      const dt = GC.CONST.DT;
      const reasons = {};
      const wins = { meteor: 0, ox: 0 };
      let totalTime = 0;

      for (let i = 0; i < 12; i++) {
        const aId = i % 2 === 0 ? "meteor" : "ox";
        const bId = aId === "meteor" ? "ox" : "meteor";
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
              totalTime += GC.CONST.ROUND_TIME - match.timeLeft;
              break;
            }
            match.world.step(dt, b0.think(dt), b1.think(dt));
          }
          if (!Number.isFinite(match.f[0].b.x) || !Number.isFinite(match.f[1].b.x)) {
            throw new Error("NaN physics coordinate detected!");
          }
          if (!match.over) match.nextRound();
        }
        const winner = match.f[match.matchWinner].def.id;
        wins[winner] = (wins[winner] || 0) + 1;
      }
      return { wins, reasons, avgRoundSec: Number((totalTime / Object.values(reasons).reduce((a, b) => a + b, 0)).toFixed(1)) };
    });
    console.log("Balance batch (12 Pro matches):", JSON.stringify(simReport));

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

    console.log("3. Testing 2P Local mirror match & Interactive Launch ...");
    await page.click('#modeSeg button[data-mode="2p"]');
    await page.waitForSelector("#p2Row:not([hidden])", { timeout: 5000 });
    await page.click('#p2Tabs button[data-id="meteor"]');
    await page.screenshot({ path: path.join(OUT_DIR, "m2-2p-select.png"), animations: "disabled" });

    await page.click("#fightBtn");
    await page.waitForSelector("#launchPrompt:not([hidden])", { timeout: 15000 });
    await page.screenshot({ path: path.join(OUT_DIR, "m2-launch.png"), animations: "disabled" });

    await page.keyboard.press("KeyA");
    await page.keyboard.press("Space");

    const deadline = Date.now() + 45000;
    while (Date.now() < deadline) {
      const st = await page.evaluate(() => window.GC?.App?.state);
      if (st === "fight") break;
      await page.waitForTimeout(1000);
    }

    await page.waitForSelector("#battleDeck:not([hidden])", { timeout: 10000 });
    await page.waitForSelector("#battleDeckP2:not([hidden])", { timeout: 10000 });
    await page.keyboard.press("Digit1");
    await page.keyboard.press("KeyJ");
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(OUT_DIR, "m2-2p-fight.png"), animations: "disabled" });

    const twoPState = await page.evaluate(() => ({
      state: window.GC?.App?.state,
      sameMachineMirror:
        window.GC?.App?.match?.f?.[0]?.def?.id ===
        window.GC?.App?.match?.f?.[1]?.def?.id,
      distinctMeshes: window.GC?.App?.pv !== window.GC?.App?.ev,
    }));
    console.log("2P mirror state:", JSON.stringify(twoPState));

    console.log("4. Verifying /play/ route ...");
    await page.goto(`http://127.0.0.1:${PORT}/play/`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#title.show", { timeout: 25000 });

    console.log("Summary -> Errors:", errors.length, "BadHTTP:", badResponses.length);
    if (errors.length) console.log(errors.join("\n"));
    if (badResponses.length) console.log(badResponses.join("\n"));
    if (errors.length > 0 || badResponses.length > 0 || !twoPState.distinctMeshes) {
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
