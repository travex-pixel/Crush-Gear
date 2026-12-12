import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const PORT = 4175;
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

  try {
    const context = await browser.newContext({
      viewport: { width: 960, height: 600 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    await page.goto(`http://127.0.0.1:${PORT}/?seed=42`, {
      waitUntil: "domcontentloaded",
    });
    await page.waitForSelector("#title.show", { timeout: 25000 });

    // Enter Select so the 3D WebGL viewport renders actively on every frame
    await page.click("#enterBattle");
    await page.waitForSelector("#select.show", { timeout: 10000 });
    await page.waitForTimeout(400);

    const recCheck = await page.evaluate(async () => {
      const GC = window.GC;
      const canvas = GC.App?.stage?.renderer?.domElement;
      const supported = Boolean(GC.ClipRecorder?.supported);
      if (!supported || !canvas) return { supported, ok: false };
      const started = GC.ClipRecorder.start(canvas, 24);
      for (let i = 0; i < 10; i++) {
        await new Promise((r) => requestAnimationFrame(r));
      }
      const result = await GC.ClipRecorder.stop(false);
      return { supported, started, ok: result.ok, size: result.size };
    });

    console.log("ClipRecorder & deterministic ?seed=42 check:", JSON.stringify(recCheck));
    if (!recCheck.supported || !recCheck.started || !recCheck.ok || recCheck.size <= 0) {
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
