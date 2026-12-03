// Sunset Coast Grand Prix — local playtest + screenshot driver (Node stdlib + ws).
// Usage: node test-play.mjs [shots|play]
//  shots: capture the 4 staged ?shot= scenes to screenshots/ as JPEGs.
//  play:  load the title screen, start the race, drive with real keys,
//         force lap crossings, finish 3 laps, restart, and report state
//         plus console errors / failed requests.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const WebSocket = require('/home/hatch/workspace/makefun/node_modules/ws');

const CHROME = '/home/hatch/workspace/.cache/puppeteer/chrome/linux-158.0.8127.88/chrome-linux64/chrome';
const ENTRY = '/home/hatch/workspace/makefun/entries/best-racing-game-20261202-2000';
const BASE = 'http://localhost:8080';
const mode = process.argv[2] || 'shots';
const SHOTS = JSON.parse(readFileSync(`${ENTRY}/shots.json`, 'utf8'));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForServer() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`${BASE}/index.html`);
      if (res.ok) return true;
    } catch { /* not up yet */ }
    await sleep(250);
  }
  return false;
}

async function launchChrome(port) {
  const proc = spawn(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-dev-shm-usage',
    '--disable-gpu', `--remote-debugging-port=${port}`,
    '--window-size=1280,800', 'about:blank',
  ], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://localhost:${port}/json/version`);
      if (res.ok) return { proc, version: await res.json() };
    } catch { /* not up yet */ }
    await sleep(250);
  }
  throw new Error('chrome did not start');
}

async function newTarget(port, url) {
  const res = await fetch(`http://localhost:${port}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' });
  return res.json();
}

function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl, { perMessageDeflate: false, maxPayload: 256 * 1024 * 1024 });
    ws.on('open', () => resolve(ws));
    ws.on('error', reject);
  });
}

let id = 0;
const pending = new Map();
function send(ws, method, params = {}) {
  const mid = ++id;
  return new Promise((resolve, reject) => {
    pending.set(mid, { resolve, reject });
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
}

async function evalJs(ws, expression) {
  const r = await send(ws, 'Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error('eval failed: ' + JSON.stringify(r.exceptionDetails).slice(0, 400));
  return r.result.value;
}

const errors = [];
async function attach(ws) {
  ws.on('message', (data) => {
    const msg = JSON.parse(data.toString());
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      errors.push('exception: ' + JSON.stringify(msg.params.exceptionDetails).slice(0, 500));
    } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      errors.push('console.error: ' + JSON.stringify(msg.params.args).slice(0, 300));
    } else if (msg.method === 'Network.loadingFailed') {
      errors.push('network failed: ' + JSON.stringify(msg.params).slice(0, 300));
    }
  });
  await send(ws, 'Runtime.enable');
  await send(ws, 'Page.enable');
  await send(ws, 'Network.enable');
  await send(ws, 'Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
}

async function click(ws, x, y) {
  await send(ws, 'Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send(ws, 'Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await sleep(150);
}

async function keyDown(ws, k, code, keyCode) {
  await send(ws, 'Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: keyCode });
}

async function keyUp(ws, k, code, keyCode) {
  await send(ws, 'Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: keyCode });
}

async function tapKey(ws, k, code, keyCode, holdMs = 200) {
  await keyDown(ws, k, code, keyCode);
  await sleep(holdMs);
  await keyUp(ws, k, code, keyCode);
  await sleep(120);
}

async function main() {
  const server = spawn('node', ['serve.ts'], { cwd: ENTRY, stdio: 'ignore' });
  if (!(await waitForServer())) throw new Error('serve.ts did not come up');
  const port = 9334;
  const { proc } = await launchChrome(port);
  const results = {};
  try {
    if (mode === 'shots') {
      for (const s of SHOTS) {
        const target = await newTarget(port, `${BASE}/${s.query}`);
        const ws = await connect(target.webSocketDebuggerUrl);
        await attach(ws);
        for (let i = 0; i < 60; i++) {
          await sleep(200);
          try {
            if ((await evalJs(ws, 'document.title')) === 'shot-ready') break;
          } catch { /* still loading */ }
        }
        await sleep(300);
        const shot = await send(ws, 'Page.captureScreenshot', { format: 'jpeg', quality: 82 });
        writeFileSync(`${ENTRY}/screenshots/${s.name}`, Buffer.from(shot.data, 'base64'));
        console.log(JSON.stringify({ shot: s.name }));
        ws.close();
      }
    } else if (mode === 'play') {
      const target = await newTarget(port, `${BASE}/?seed=7`);
      const ws = await connect(target.webSocketDebuggerUrl);
      await attach(ws);
      await sleep(1200);
      results.title = await evalJs(ws, 'document.title');
      results.mode0 = await evalJs(ws, 'window.__race.mode');
      // Click START RACE (button ~640,552).
      await click(ws, 640, 552);
      await sleep(400);
      results.modeAfterStart = await evalJs(ws, 'window.__race.mode');
      // Wait out the 3-2-1-GO countdown (~3.4 s).
      await sleep(3600);
      results.modeAfterCountdown = await evalJs(ws, 'window.__race.mode');
      // Drive: hold Up for 3 s, steering gently.
      await keyDown(ws, 'ArrowUp', 'ArrowUp', 38);
      await sleep(1500);
      await keyDown(ws, 'ArrowLeft', 'ArrowLeft', 37);
      await sleep(700);
      await keyUp(ws, 'ArrowLeft', 'ArrowLeft', 37);
      await sleep(800);
      results.speedWhileDriving = await evalJs(ws, 'window.__race.speed');
      results.kmhWhileDriving = await evalJs(ws, 'window.__race.kmh');
      results.progressWhileDriving = await evalJs(ws, 'Math.round(window.__race.cars[0].progress)');
      await keyUp(ws, 'ArrowUp', 'ArrowUp', 38);
      // Brake: speed should fall.
      const speedBeforeBrake = await evalJs(ws, 'window.__race.speed');
      await keyDown(ws, 'ArrowDown', 'ArrowDown', 40);
      await sleep(900);
      await keyUp(ws, 'ArrowDown', 'ArrowDown', 40);
      results.speedBeforeBrake = speedBeforeBrake;
      results.speedAfterBrake = await evalJs(ws, 'window.__race.speed');
      // Lap crossing: teleport just before the line (one lap on), lap 1,
      // crossings 1, then drive across it — lap must advance to 2.
      const total = await evalJs(ws, 'window.__race.totalLength');
      const line = await evalJs(ws, 'window.__race.lineDist');
      await evalJs(ws, 'window.__race.cars[0].lap = 1; window.__race.cars[0].crossings = 1; window.__race.cars[0].lapStart = window.__race.raceTime - 30;');
      await evalJs(ws, `window.__race.placeAt(${line} - 40 + ${total}, 0)`);
      await keyDown(ws, 'ArrowUp', 'ArrowUp', 38);
      await sleep(1500);
      await keyUp(ws, 'ArrowUp', 'ArrowUp', 38);
      results.lapAfterCrossing = await evalJs(ws, 'window.__race.lap');
      results.lastLap = await evalJs(ws, 'window.__race.cars[0].lastLap');
      results.positionNow = await evalJs(ws, 'window.__race.position');
      // Finish: lap 3, crossings 1, teleport before the line (two laps on), drive across.
      await evalJs(ws, 'window.__race.cars[0].lap = 3; window.__race.cars[0].crossings = 1;');
      await evalJs(ws, `window.__race.placeAt(${line} - 40 + 2 * ${total}, 0)`);
      await keyDown(ws, 'ArrowUp', 'ArrowUp', 38);
      await sleep(1500);
      await keyUp(ws, 'ArrowUp', 'ArrowUp', 38);
      await sleep(400);
      results.modeAfterFinish = await evalJs(ws, 'window.__race.mode');
      results.finishTime = await evalJs(ws, 'window.__race.cars[0].finishTime');
      // Restart with R.
      await tapKey(ws, 'r', 'KeyR', 82);
      await sleep(400);
      results.modeAfterRestart = await evalJs(ws, 'window.__race.mode');
      results.lapAfterRestart = await evalJs(ws, 'window.__race.lap');
      // Mute toggle.
      await tapKey(ws, 'm', 'KeyM', 77);
      results.muted = await evalJs(ws, 'window.__race.muted');
      ws.close();
    }
    results.errors = errors;
    console.log(JSON.stringify(results, null, 2));
  } finally {
    proc.kill();
    server.kill();
  }
  if (errors.length > 0) process.exitCode = 1;
}

await main();
