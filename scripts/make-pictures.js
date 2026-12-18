// Draws the pictures for the Microsoft Store and Chrome Web Store pages from the
// app's real window and the extension's real popup, filled with sample
// batteries. Run it after changing how either one looks: npm run pictures

const { app, BrowserWindow, nativeTheme } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');

const root = path.join(__dirname, '..');

const battery = (full, design, cycles) => [
  { model: 'CB-5500A', maker: 'Contoso', type: 'Lithium-ion', design, full, unit: 'mWh', cycles },
];
const power = (percent, charging, minutes = 0) => ({
  level: percent / 100,
  charging,
  chargingTime: charging && minutes ? minutes * 60 : Infinity,
  dischargingTime: !charging && minutes ? minutes * 60 : Infinity,
});

const pages = {
  window: { file: 'src/window/index.html', width: 340, zoom: 2 },
  popup: { file: 'chrome/popup.html', width: 320, zoom: 1.625 },
};

const shots = {
  'good-light': { page: 'window', batteries: battery(52300, 55000, 62), power: power(84, false, 372) },
  'good-dark': { page: 'window', batteries: battery(52300, 55000, 62), power: power(84, false, 372), dark: true },
  'worn-light': { page: 'window', batteries: battery(41400, 60000, 412), power: power(71, true) },
  'wornOut-dark': { page: 'window', batteries: battery(21100, 57000, 1024), power: power(46, false, 38), dark: true },
  'charging-light': { page: 'popup', power: power(80, true, 35) },
  'onBattery-dark': { page: 'popup', power: power(57, false, 205), dark: true },
  'low-light': { page: 'popup', power: power(18, false, 25) },
};

const MICROSOFT = [1920, 1080];
const CHROME = [1280, 800];
const LIGHT_TEXT = ['#17321f', '#3b5443'];
const pictures = {
  'store/1-good.png': { size: MICROSOFT, background: ['#e3ece5', '#c3d4c8'], shots: ['good-light'] },
  'store/2-worn.png': { size: MICROSOFT, background: ['#f3ebda', '#dfcfae'], shots: ['worn-light'] },
  'store/3-worn-out.png': { size: MICROSOFT, background: ['#4a3536', '#271c1d'], shots: ['wornOut-dark'] },
  'store/4-light-and-dark.png': { size: MICROSOFT, background: ['#dfe5e9', '#2c3338', 'halves'], shots: ['good-light', 'good-dark'] },
  'store/chrome/1-unplug-at-80.png': {
    size: CHROME,
    background: ['#e3ece5', '#c3d4c8'],
    shots: ['charging-light'],
    text: {
      title: ['Unplug at 80%.', 'Plug in at 20%.'],
      line: "Battery Grade reminds you, so your laptop's battery wears more slowly.",
      colors: LIGHT_TEXT,
    },
  },
  'store/chrome/2-charge-at-a-glance.png': {
    size: CHROME,
    background: ['#2f3a40', '#161b1f'],
    shots: ['onBattery-dark'],
    text: {
      title: ['Your charge', 'at a glance'],
      line: "How much is left, and about how long it will last. Light or dark, like your computer.",
      colors: ['#f2f5f3', '#b7c2bc'],
    },
  },
  'store/chrome/3-plug-in-at-20.png': {
    size: CHROME,
    background: ['#f6e9e4', '#e8cfc6'],
    shots: ['low-light'],
    text: {
      title: ['Plug in before', 'it runs flat'],
      line: "At 20% the battery turns red, and a reminder tells you it's time to charge.",
      colors: ['#3a1d17', '#6b4a42'],
    },
  },
};

app.disableHardwareAcceleration();
app.on('window-all-closed', () => {});
app.whenReady().then(async () => {
  const images = {};
  for (const [name, { page, dark, ...sample }] of Object.entries(shots)) {
    images[name] = await capture(pages[page], sample, dark);
  }

  nativeTheme.themeSource = 'light';
  const canvas = new BrowserWindow({ show: false, webPreferences: { offscreen: true } }).webContents;
  await canvas.loadURL('about:blank');
  for (const [file, picture] of Object.entries(pictures)) {
    const shown = picture.shots.map((name) => ({ url: images[name], dark: shots[name].dark === true }));
    await save(file, await canvas.executeJavaScript(`(${compose})(${JSON.stringify({ ...picture, shown })})`));
  }
  const icon = `data:image/svg+xml;base64,${await fs.readFile(path.join(root, 'build/icon.svg'), 'base64')}`;
  await save('store/chrome/small-promo-tile.png', await canvas.executeJavaScript(`(${promoTile})(${JSON.stringify(icon)})`));
  await save('store/hero.png', await canvas.executeJavaScript(`(${heroArt})()`));
  app.exit();
});

/** Opens the page off screen with the sample data and returns a picture of it. */
async function capture({ file, width, zoom }, sample, dark) {
  nativeTheme.themeSource = dark ? 'dark' : 'light';
  const window = new BrowserWindow({
    width: width * zoom,
    height: 1200,
    show: false,
    frame: false,
    useContentSize: true,
    webPreferences: {
      offscreen: true,
      zoomFactor: zoom,
      preload: path.join(__dirname, 'pictures-preload.js'),
      contextIsolation: false,
      sandbox: false,
      additionalArguments: [`--sample=${encodeURIComponent(JSON.stringify(sample))}`],
    },
  });
  await window.loadFile(path.join(root, file));
  // Set again here: the starting zoom doesn't always take.
  window.webContents.setZoomFactor(zoom);
  // The popup keeps its Donate link hidden until there's a page to open.
  await window.webContents.executeJavaScript(`
    new Promise((done) => setTimeout(done, 500)).then(() => {
      const donate = document.querySelector('#donate');
      if (donate) donate.hidden = false;
      return Math.ceil(document.body.getBoundingClientRect().height);
    })`).then((height) => window.setContentSize(Math.round(width * zoom), Math.round(height * zoom)));
  await new Promise((done) => setTimeout(done, 500));
  const image = await window.webContents.capturePage();
  window.destroy();
  return image.toDataURL();
}

async function save(file, base64) {
  await fs.mkdir(path.dirname(path.join(root, file)), { recursive: true });
  await fs.writeFile(path.join(root, file), base64, 'base64');
  console.log(`Drew ${file}`);
}

// The two functions below run inside the page, which has a canvas to draw on.

/** Puts the pictures on a background: in the middle, or on the right of a title. */
async function compose({ size: [width, height], background, shown, text }) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const c = canvas.getContext('2d');
  if (background[2] === 'halves') {
    c.fillStyle = background[0];
    c.fillRect(0, 0, width / 2, height);
    c.fillStyle = background[1];
    c.fillRect(width / 2, 0, width / 2, height);
  } else {
    const gradient = c.createLinearGradient(0, 0, width * 0.36, height);
    gradient.addColorStop(0, background[0]);
    gradient.addColorStop(1, background[1]);
    c.fillStyle = gradient;
    c.fillRect(0, 0, width, height);
  }

  const font = '"Segoe UI", system-ui, sans-serif';
  if (text) {
    const left = Math.round(width * 0.075);
    const maxWidth = width * 0.5 - left - 24;
    c.fillStyle = text.colors[0];
    c.font = `600 ${Math.round(height * 0.075)}px ${font}`;
    const titleHeight = Math.round(height * 0.09);
    const words = text.line.split(' ');
    const lines = [''];
    c.font = `400 ${Math.round(height * 0.031)}px ${font}`;
    for (const word of words) {
      const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
      if (c.measureText(next).width > maxWidth) lines.push(word);
      else lines[lines.length - 1] = next;
    }
    const lineHeight = Math.round(height * 0.046);
    const blockHeight = text.title.length * titleHeight + 24 + lines.length * lineHeight;
    let y = (height - blockHeight) / 2 + titleHeight * 0.8;
    c.font = `600 ${Math.round(height * 0.075)}px ${font}`;
    for (const line of text.title) {
      c.fillText(line, left, y);
      y += titleHeight;
    }
    y += 24 - titleHeight * 0.8 + lineHeight * 0.75;
    c.fillStyle = text.colors[1];
    c.font = `400 ${Math.round(height * 0.031)}px ${font}`;
    for (const line of lines) {
      c.fillText(line, left, y);
      y += lineHeight;
    }
  }

  const area = text ? { x: width / 2, width: width / 2 } : { x: 0, width };
  const slot = area.width / shown.length;
  for (const [index, { url, dark }] of shown.entries()) {
    const image = new Image();
    image.src = url;
    await image.decode();
    const x = Math.round(area.x + slot * index + (slot - image.width) / 2);
    const y = Math.round((height - image.height) / 2);
    const radius = 16;
    c.save();
    c.shadowColor = 'rgba(0, 0, 0, 0.33)';
    c.shadowBlur = 70;
    c.shadowOffsetY = 24;
    c.beginPath();
    c.roundRect(x, y, image.width, image.height, radius);
    c.fillStyle = '#000000';
    c.fill();
    c.restore();
    c.save();
    c.beginPath();
    c.roundRect(x, y, image.width, image.height, radius);
    c.clip();
    c.drawImage(image, x, y);
    c.restore();
    c.beginPath();
    c.roundRect(x + 0.5, y + 0.5, image.width - 1, image.height - 1, radius);
    c.strokeStyle = dark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(0, 0, 0, 0.13)';
    c.lineWidth = 2;
    c.stroke();
  }
  return canvas.toDataURL().split(',')[1];
}

/** The small tile the Chrome Web Store shows in lists: the icon and the name. */
async function promoTile(iconUrl) {
  const [width, height] = [440, 280];
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const c = canvas.getContext('2d');
  const gradient = c.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, '#13a137');
  gradient.addColorStop(1, '#075a1b');
  c.fillStyle = gradient;
  c.fillRect(0, 0, width, height);

  const icon = new Image();
  icon.src = iconUrl;
  await icon.decode();
  const size = 132;
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.3)';
  c.shadowBlur = 24;
  c.shadowOffsetY = 8;
  c.drawImage(icon, 34, (height - size) / 2, size, size);
  c.restore();

  const font = '"Segoe UI", system-ui, sans-serif';
  c.fillStyle = '#ffffff';
  c.font = `700 34px ${font}`;
  c.fillText('Battery', 188, 118);
  c.fillText('Grade', 188, 156);
  c.fillStyle = 'rgba(255, 255, 255, 0.88)';
  c.font = `600 17px ${font}`;
  c.fillText('Charge reminders that', 190, 192);
  c.fillText('help your battery last', 190, 214);
  return canvas.toDataURL().split(',')[1];
}

/**
 * The wide picture at the top of the Microsoft Store page. Microsoft wants no
 * words and no app screens in it, the main thing in the middle and nothing
 * important in the bottom third, which the Store may cover.
 */
async function heroArt() {
  const [width, height] = [1920, 1080];
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const c = canvas.getContext('2d');
  const gradient = c.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, '#13a137');
  gradient.addColorStop(1, '#075a1b');
  c.fillStyle = gradient;
  c.fillRect(0, 0, width, height);

  // The battery from the app's icon (build/icon.svg), large, in the upper middle.
  const [cx, cy, scale] = [960, 440, 0.765];
  const at = (x, y) => [cx + (x - 512) * scale, cy + (y - 512) * scale];

  const glow = c.createRadialGradient(cx, cy, 0, cx, cy, 600);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.2)');
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  c.fillStyle = glow;
  c.fillRect(0, 0, width, height);
  c.strokeStyle = 'rgba(255, 255, 255, 0.07)';
  c.lineWidth = 3;
  for (const radius of [360, 470, 580]) {
    c.beginPath();
    c.arc(cx, cy, radius, 0, Math.PI * 2);
    c.stroke();
  }

  // The icon's pulse, running across the picture and through the battery.
  const [, base] = at(0, 552);
  const beat = (x) => [[x, base], [x + 32, base - 60], [x + 80, base + 90], [x + 112, base - 40], [x + 140, base]];
  c.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  c.lineWidth = 12;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  for (const point of [[-20, base], ...beat(250), ...beat(1530), [width + 20, base]]) c.lineTo(...point);
  c.stroke();

  // Cap and body as one shape, so that neither casts a shadow on the other.
  const box = (x1, y1, x2, y2, radius) => {
    const [left, top] = at(x1, y1);
    const [right, bottom] = at(x2, y2);
    c.roundRect(left, top, right - left, bottom - top, radius * scale);
  };
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.3)';
  c.shadowBlur = 60;
  c.shadowOffsetY = 20;
  c.fillStyle = '#ffffff';
  c.beginPath();
  box(424, 172, 600, 262, 28);
  box(300, 228, 724, 852, 92);
  c.fill();
  c.restore();

  c.strokeStyle = '#0b7d26';
  c.lineWidth = 46 * scale;
  c.beginPath();
  for (const point of [[368, 552], [440, 552], [484, 436], [560, 656], [604, 552], [656, 552]]) c.lineTo(...at(...point));
  c.stroke();
  return canvas.toDataURL().split(',')[1];
}
