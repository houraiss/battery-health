// Runs in the background. Keeps the battery watcher open while reminders are
// on, and shows the reminders it asks for.

import { REMINDERS } from './reminders.mjs';

let syncing = Promise.resolve();

chrome.runtime.onInstalled.addListener(sync);
chrome.runtime.onStartup.addListener(sync);
chrome.storage.onChanged.addListener((changes) => {
  if ('reminders' in changes) sync();
});
chrome.runtime.onMessage.addListener((message) => {
  if (message === 'sync') sync();
  else if (Object.hasOwn(REMINDERS, message?.remind)) remind(message.remind);
});

/** Opens the watcher while reminders are on and closes it when they're off. */
function sync() {
  syncing = syncing
    .then(async () => {
      const on = await remindersOn();
      const [watcher] = await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] });
      if (on && !watcher) {
        await chrome.offscreen.createDocument({
          url: 'watcher.html',
          reasons: ['BATTERY_STATUS'],
          justification: 'Watches the charge, to remind the user to unplug at 80% and to plug in at 20%.',
        });
      } else if (!on && watcher) {
        await chrome.offscreen.closeDocument();
      }
    })
    .catch((error) => console.error(error));
  return syncing;
}

async function remindersOn() {
  return (await chrome.storage.local.get({ reminders: true })).reminders;
}

async function remind(kind) {
  if (!(await remindersOn())) return;
  for (const other of Object.keys(REMINDERS)) {
    if (other !== kind) chrome.notifications.clear(other);
  }
  chrome.notifications.create(kind, { type: 'basic', iconUrl: 'icons/128.png', ...REMINDERS[kind] });
}
