import { DONATE, GET_APP } from './links.mjs';
import { LOW } from './reminders.mjs';
import { stateText, timeText } from './text.mjs';

const find = (selector) => document.querySelector(selector);
const power = await navigator.getBattery();

function show() {
  const percent = Math.round(power.level * 100);
  find('.charge').textContent = `${percent}%`;
  find('.level').style.height = `${percent}%`;
  find('.gauge').ariaLabel = `${percent}% charged`;
  find('.state span').textContent = stateText(power);
  find('.time').textContent = timeText(power);
  document.body.classList.toggle('plugged-in', power.charging);
  document.body.classList.toggle('low', !power.charging && percent <= LOW);
}
for (const event of ['levelchange', 'chargingchange', 'chargingtimechange', 'dischargingtimechange']) {
  power.addEventListener(event, show);
}
show();

const reminders = find('#reminders');
reminders.checked = (await chrome.storage.local.get({ reminders: true })).reminders;
reminders.addEventListener('change', () => chrome.storage.local.set({ reminders: reminders.checked }));
// In case Chrome closed the battery watcher, which the worker keeps open.
chrome.runtime.sendMessage('sync');

find('#get-app').href = GET_APP;
if (DONATE) {
  const donate = find('#donate');
  donate.href = DONATE;
  donate.title = `Opens ${new URL(DONATE).hostname}. Donating is optional: the extension stays free.`;
  donate.hidden = false;
}
