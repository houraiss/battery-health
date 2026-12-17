// Starts a finished copy of the app and checks what its window says. The
// automatic builds use this to prove that each installer gives a working app.
// Usage: node scripts/check-app.mjs <app program> <expected text> [screenshot.png]

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import links from '../src/links.js';

const [program, expected, screenshot] = process.argv.slice(2);
const port = 9333;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'battery-health-check-'));
const start = (...args) => spawn(program, [`--user-data-dir=${profile}`, ...args], { stdio: 'inherit' });

const app = start('--hidden', `--remote-debugging-port=${port}`);
const exited = new Promise((resolve) => app.once('exit', () => resolve('exited')));
process.once('exit', () => {
  try {
    fs.rmSync(profile, { recursive: true, maxRetries: 10 });
  } catch {} // Still in use, so it stays in the temporary folder.
});

try {
  const browser = await until('the app to start', () => devtools('version'));
  start(); // Opening the app a second time shows its window.
  const page = await until('the window to open', async () =>
    (await devtools('list')).find((target) => target.url.endsWith('/window/index.html')),
  );

  const tab = await connect(page.webSocketDebuggerUrl);
  const text = await until('the window to fill in', async () => {
    const expression = 'document.querySelector("main")?.innerText && document.body.innerText';
    const { result } = await tab('Runtime.evaluate', { expression });
    return result.value;
  });
  console.log(`The window says:\n\n${text}\n`);
  if (screenshot) {
    const { data } = await tab('Page.captureScreenshot');
    fs.writeFileSync(screenshot, data, 'base64');
  }
  if (!text.includes(expected)) throw new Error(`Expected the window to say "${expected}"`);
  if (links.donate) {
    const site = new URL(links.donate).hostname;
    await until(`a Donate button that opens ${site}`, async () => {
      const expression = "document.querySelector('#donate:not([hidden])')?.title";
      const { result } = await tab('Runtime.evaluate', { expression });
      return result.value?.includes(site);
    });
    console.log(`The Donate button opens ${site}.`);
  }

  (await connect(browser.webSocketDebuggerUrl))('Browser.close');
  if ((await Promise.race([exited, sleep(15_000)])) !== 'exited') throw new Error("The app didn't quit");
  console.log('The app started, showed the right window and quit.');
  process.exit(0);
} catch (error) {
  console.error(error);
  app.kill();
  process.exit(1);
}

async function until(goal, attempt) {
  for (const deadline = Date.now() + 60_000; Date.now() < deadline; await sleep(250)) {
    const value = await attempt().catch(() => null);
    if (value) return value;
  }
  throw new Error(`Timed out waiting for ${goal}`);
}

async function devtools(what) {
  return (await fetch(`http://127.0.0.1:${port}/json/${what}`)).json();
}

async function connect(url) {
  const socket = new WebSocket(url);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  let lastId = 0;
  return (method, params = {}) =>
    new Promise((resolve) => {
      const id = ++lastId;
      socket.addEventListener('message', ({ data }) => {
        const message = JSON.parse(data);
        if (message.id === id) resolve(message.result);
      });
      socket.send(JSON.stringify({ id, method, params }));
    });
}
