import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { DONATE } from '../chrome/links.mjs';
import { createWatch } from '../chrome/reminders.mjs';
import { durationText, stateText, timeText } from '../chrome/text.mjs';

const folder = new URL('../chrome/', import.meta.url);
const manifest = JSON.parse(fs.readFileSync(new URL('manifest.json', folder), 'utf8'));

/** Feeds a series of [percent, charging] readings to a new watch and lists the reminders. */
function remindersFor(readings) {
  const watch = createWatch();
  return readings.map(([percent, charging]) => watch({ level: percent / 100, charging })).filter(Boolean);
}

test('every file the extension names is there', () => {
  const named = [
    ...Object.values(manifest.icons),
    ...Object.values(manifest.action.default_icon),
    manifest.action.default_popup,
    manifest.background.service_worker,
    'watcher.html', // Opened by worker.js.
  ];
  for (const name of named) assert.ok(fs.existsSync(new URL(name, folder)), `${name} is missing`);
});

test('the Chrome Web Store accepts the name and description', () => {
  assert.ok(manifest.name.length <= 75);
  assert.ok(manifest.description.length <= 132);
});

test('the app and the extension lead to the same donation page', () => {
  const app = createRequire(import.meta.url)('../src/links.js');
  assert.equal(DONATE, app.donate);
  if (DONATE) assert.equal(new URL(DONATE).protocol, 'https:');
});

test('reminds to unplug once, when the charge reaches 80%', () => {
  assert.deepEqual(remindersFor([[78, true], [79, true], [80, true], [81, true]]), ['unplug']);
  // Some laptops stop charging at 80% and then waver around it.
  assert.deepEqual(remindersFor([[79, true], [80, true], [79, true], [80, true]]), ['unplug']);
  // Chrome can skip a percent.
  assert.deepEqual(remindersFor([[79, true], [81, true]]), ['unplug']);
});

test('reminds to plug in once, when the charge drops to 20%', () => {
  assert.deepEqual(remindersFor([[22, false], [21, false], [20, false], [19, false]]), ['plugIn']);
});

test('no reminder for a charge that is already past the line', () => {
  // How Chrome reports a computer without a battery.
  assert.deepEqual(remindersFor([[100, true], [100, true]]), []);
  assert.deepEqual(remindersFor([[85, true], [86, true]]), []);
  assert.deepEqual(remindersFor([[15, false], [14, false]]), []);
});

test('plugging in or out starts the count again', () => {
  const day = [[79, true], [80, true], [80, false], [79, true], [80, true], [21, false], [20, false]];
  assert.deepEqual(remindersFor(day), ['unplug', 'unplug', 'plugIn']);
});

test('the popup says whether the laptop is charging and how long is left', () => {
  const says = (level, charging, chargingTime, dischargingTime) => {
    const power = { level, charging, chargingTime, dischargingTime };
    return [stateText(power), timeText(power)];
  };
  assert.deepEqual(says(1, true, 0, Infinity), ['Plugged in', 'Full']);
  assert.deepEqual(says(0.64, true, 52 * 60, Infinity), ['Charging', 'Full in about 52 min']);
  // Plugged in but not charging, as when a laptop holds the charge at 80%.
  assert.deepEqual(says(0.8, true, Infinity, Infinity), ['Plugged in', '']);
  assert.deepEqual(says(0.57, false, Infinity, 205 * 60), ['On battery', 'About 3 h 25 min left']);
  assert.deepEqual(says(0.57, false, Infinity, Infinity), ['On battery', '']);
  assert.deepEqual(says(0.18, false, Infinity, 25 * 60), ['Low', 'About 25 min left']);
  assert.deepEqual(says(0.18, false, Infinity, Infinity), ['Low', 'Plug in soon']);
  assert.equal(durationText(59 * 60 + 40), '1 h');
});
