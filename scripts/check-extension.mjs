// Loads the Chrome extension into Chrome with a new, empty profile and checks
// that it works: the popup shows the charge and the Donate link, the battery
// watcher runs only while reminders are on, and a reminder shows up.
// Usage: node scripts/check-extension.mjs [path to Chrome] [screenshot.png]

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { DONATE } from '../chrome/links.mjs';

// An empty path means the usual place.
const chrome = process.argv[2] || defaultChrome();
const screenshot = process.argv[3];
const extension = path.join(import.meta.dirname, '..', 'chrome');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'battery-grade-chrome-'));

// Chrome only loads an extension from outside the store this way: through its
// debugging connection, over a pair of pipes.
const browser = spawn(
  chrome,
  [
    '--headless=new',
    `--user-data-dir=${profile}`,
    '--remote-debugging-pipe',
    '--enable-unsafe-extension-debugging',
    '--no-first-run',
    '--no-default-browser-check',
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] },
);
let chromeErrors = '';
browser.stderr.on('data', (chunk) => (chromeErrors += chunk));
const exited = new Promise((resolve) => browser.on('exit', resolve));

const calls = new Map();
let nextId = 1;
let received = '';
browser.stdio[4].setEncoding('utf8');
browser.stdio[4].on('data', (chunk) => {
  received += chunk;
  for (let end; (end = received.indexOf('\0')) !== -1; ) {
    const message = JSON.parse(received.slice(0, end));
    received = received.slice(end + 1);
    const call = calls.get(message.id);
    if (!call) continue;
    calls.delete(message.id);
    if (message.error) call.reject(new Error(`${call.method}: ${message.error.message}`));
    else call.resolve(message.result);
  }
});

function send(method, params = {}, sessionId = undefined) {
  const id = nextId++;
  browser.stdio[3].write(`${JSON.stringify({ id, method, params, sessionId })}\0`);
  return new Promise((resolve, reject) => calls.set(id, { method, resolve, reject }));
}

async function until(what, check, seconds = 20) {
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await sleep(250)) {
    if (await check()) return;
  }
  throw new Error(`Gave up waiting until ${what}.`);
}

let failed = false;
try {
  const { id } = await send('Extensions.loadUnpacked', { path: extension });
  const { targetId } = await send('Target.createTarget', { url: `chrome-extension://${id}/popup.html` });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send(
      'Runtime.evaluate',
      { expression, awaitPromise: true, returnByValue: true },
      sessionId,
    );
    if (exceptionDetails) throw new Error(`${expression}: ${exceptionDetails.exception?.description}`);
    return result.value;
  };
  const watcherIsOpen = async () =>
    (await evaluate("chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] })")).length > 0;

  await until('the popup shows the charge', async () =>
    /^\d+%$/.test(await evaluate("document.querySelector('.charge')?.textContent ?? ''")),
  );
  const text = await evaluate('document.body.innerText');
  console.log(`The popup says:\n${text.trim()}\n`);
  for (const expected of ['Charge reminders', 'Get the app']) {
    if (!text.includes(expected)) throw new Error(`The popup doesn't say "${expected}".`);
  }
  if (DONATE) {
    const donate = "document.querySelector('#donate')";
    await until('the Donate link shows', async () => !(await evaluate(`${donate}.hidden`)));
    const { href, target } = await evaluate(`(({ href, target }) => ({ href, target }))(${donate})`);
    if (href !== DONATE || target !== '_blank') {
      throw new Error(`The Donate link should open ${DONATE} in a new tab, not ${href} (target "${target}").`);
    }
    console.log(`The Donate link opens ${DONATE} in a new tab.`);
  }

  await until('the battery watcher is open', watcherIsOpen);
  await evaluate("document.querySelector('#reminders').click()");
  await until('turning reminders off closes the watcher', async () => !(await watcherIsOpen()));
  await evaluate("document.querySelector('#reminders').click()");
  await until('turning them on again opens it', watcherIsOpen);
  console.log('The battery watcher runs only while reminders are on.');

  await evaluate("chrome.runtime.sendMessage({ remind: 'unplug' })");
  await until('the reminder shows', async () => 'unplug' in (await evaluate('chrome.notifications.getAll()')));
  console.log('A reminder shows up.');

  if (screenshot) {
    const height = await evaluate('Math.ceil(document.body.getBoundingClientRect().height)');
    await send('Emulation.setDeviceMetricsOverride', { width: 320, height, deviceScaleFactor: 2, mobile: false }, sessionId);
    const { data } = await send('Page.captureScreenshot', { format: 'png' }, sessionId);
    fs.writeFileSync(screenshot, Buffer.from(data, 'base64'));
  }
  console.log('The extension works.');
} catch (error) {
  failed = true;
  console.error(error.message);
  if (chromeErrors.trim()) console.error(`\nChrome said:\n${chromeErrors.trim().slice(-3000)}`);
} finally {
  send('Browser.close').catch(() => {});
  const closed = await Promise.race([exited.then(() => true), sleep(15000).then(() => false)]);
  if (!closed) {
    browser.kill();
    failed = true;
    console.error("Chrome didn't close.");
  }
  // Chrome can hold on to its files for a moment after closing.
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 });
}
process.exit(failed ? 1 : 0);

function defaultChrome() {
  if (process.platform === 'win32') return path.join(process.env.PROGRAMFILES, 'Google/Chrome/Application/chrome.exe');
  if (process.platform === 'darwin') return '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  return 'google-chrome';
}
