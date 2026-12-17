// A hidden page that worker.js keeps open while reminders are on, because only
// pages can read the battery. It asks the worker for each reminder that's due.

import { createWatch } from './reminders.mjs';

const power = await navigator.getBattery();
const watch = createWatch();

function check() {
  const remind = watch(power);
  if (remind) chrome.runtime.sendMessage({ remind });
}

power.addEventListener('levelchange', check);
power.addEventListener('chargingchange', check);
check();
