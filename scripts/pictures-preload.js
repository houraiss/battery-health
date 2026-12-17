// Stands in for the app and for Chrome while scripts/make-pictures.js draws the
// store pictures, so the window and the popup show sample batteries.

const { assess } = require('../src/battery');

const prefix = '--sample=';
const sample = JSON.parse(decodeURIComponent(process.argv.find((arg) => arg.startsWith(prefix)).slice(prefix.length)));
const power = Object.assign(new EventTarget(), sample.power);
navigator.getBattery = async () => power;

window.app = {
  platform: 'win32',
  isFromStore: true,
  read: async () => ({ error: null, batteries: (sample.batteries ?? []).map((b) => ({ ...b, ...assess(b) })) }),
  startsAtLogin: async () => false,
  setStartsAtLogin: async (on) => on,
  openStartupSettings: () => {},
  donationSite: async () => 'ko-fi.com',
  openDonationPage: () => {},
  fit: () => {},
};

window.chrome = {
  runtime: { sendMessage: async () => {} },
  storage: { local: { get: async (defaults) => defaults, set: async () => {} } },
};
