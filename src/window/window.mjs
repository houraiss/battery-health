import { capacityText, chargeText, GRADES, summaryText } from './text.mjs';

const { app } = window; // Provided by preload.js.
const main = document.querySelector('main');

const [{ batteries, error }, power] = await Promise.all([app.read(), navigator.getBattery?.()]);

if (error) {
  main.append(message("Couldn't read the battery", 'The system returned an error:', error));
} else if (batteries.length === 0) {
  main.append(message('No battery found', "This computer doesn't seem to have a battery."));
} else {
  main.append(...batteries.map(batterySection));
}

if (power && batteries.length > 0) {
  const charge = main.querySelector('[data-row="charge"]');
  const update = () => (charge.textContent = chargeText(power));
  for (const event of ['levelchange', 'chargingchange', 'dischargingtimechange']) {
    power.addEventListener(event, update);
  }
  update();
}

const startup = document.querySelector('#startup');
document.querySelector('#startup-label').textContent =
  app.platform === 'win32' ? 'Start with Windows' : 'Open at login';
if (app.isFromStore) {
  const button = document.createElement('button');
  button.textContent = 'Change in Settings';
  button.addEventListener('click', app.openStartupSettings);
  startup.replaceWith(button);
} else {
  startup.checked = await app.startsAtLogin();
  startup.addEventListener('change', async () => {
    startup.checked = await app.setStartsAtLogin(startup.checked);
  });
}

const donationSite = await app.donationSite();
if (donationSite) {
  const donate = document.querySelector('#donate');
  donate.title = `Opens ${donationSite} in your browser. Donating is optional: the app stays free.`;
  donate.addEventListener('click', app.openDonationPage);
  donate.hidden = false;
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') window.close();
});

// The first call also makes the window visible.
new ResizeObserver(() => app.fit(document.body.getBoundingClientRect().height)).observe(document.body);

function batterySection(battery, index) {
  const section = document.querySelector('#battery').content.cloneNode(true).firstElementChild;
  const { health, grade } = battery;
  const find = (selector) => section.querySelector(selector);

  section.dataset.grade = grade;
  if (batteries.length > 1) find('h1').textContent = `Battery ${index + 1} health`;
  find('.health').textContent = health === null ? '–' : `${health}%`;
  find('.grade span').textContent = GRADES[grade].label;
  find('.grade use').setAttribute('href', `#icon-${grade}`);
  find('.level').style.height = `${health ?? 0}%`;
  find('.gauge').ariaLabel =
    health === null ? 'Health unknown' : `Holds ${health}% of its original capacity`;
  find('.summary').textContent = summaryText(battery);

  const rows = [
    ['Holds now', capacityText(battery.full, battery.unit)],
    ['When new', capacityText(battery.design, battery.unit)],
    // Filled in from the live power status, which covers the whole laptop.
    ['Charge', index === 0 && power ? '' : null, 'charge'],
    ['Charge cycles', battery.cycles === null ? 'Not reported' : battery.cycles.toLocaleString('en')],
    ['Type', battery.type],
    ['Made by', battery.maker],
    ['Model', battery.model],
  ];
  for (const [label, value, id] of rows) {
    if (value === null) continue;
    const row = document.createElement('div');
    const term = document.createElement('dt');
    const description = document.createElement('dd');
    term.textContent = label;
    description.textContent = value;
    if (id) description.dataset.row = id;
    row.append(term, description);
    find('dl').append(row);
  }
  return section;
}

function message(title, text, detail = '') {
  const section = document.querySelector('#message').content.cloneNode(true).firstElementChild;
  section.querySelector('h1').textContent = title;
  section.querySelector('.summary').textContent = text;
  section.querySelector('.detail').textContent = detail;
  return section;
}
