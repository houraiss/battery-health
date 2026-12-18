// Draws the pictures for the Microsoft Store and Chrome Web Store pages: the
// screenshots from the app's real window and the extension's real popup,
// filled with sample batteries, and the Store's other pictures from the app's
// icon. Run it after changing how any of them look: npm run pictures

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

// The Microsoft Store's other pictures: the battery and pulse from the app's
// icon, large, on its green. Each box in Partner Center takes one picture in
// either of the two sizes it lists, and these are drawn at twice the size given
// here, which is the larger one, for sharp 4K screens.
// battery: where its middle goes, and its size (1 is the icon's own size).
// beat: how far the pulse's two beats are from the sides.
// name: the words, where their baseline goes, and their size.
const art = {
  // 16:9 Super hero art, at the top of the Store page. Microsoft wants no words in it.
  'store/hero.png': { size: [1920, 1080], battery: [960, 440, 0.765], beat: 250 },
  // 2:3 Poster art, which Partner Center labels 9:16.
  'store/poster.png': { size: [720, 1080], battery: [360, 300, 0.525], beat: 78, name: ['Battery Grade', 605, 75] },
  // 1:1 Box art.
  'store/box-art.png': { size: [1080, 1080], battery: [540, 290, 0.55], beat: 132, name: ['Battery Grade', 612, 96] },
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
  for (const [file, picture] of Object.entries(art)) {
    const { png, bottom, contrast } = await canvas.executeJavaScript(`(${drawArt})(${JSON.stringify(picture)})`);
    // Microsoft may put its own text over the bottom third of these pictures,
    // and asks for a contrast of at least 4.5 to 1 behind an app's name.
    if (bottom > (picture.size[1] * 2) / 3) throw new Error(`${file}: the battery and the name must stay out of the bottom third.`);
    if (picture.name && contrast < 4.5) throw new Error(`${file}: the name stands out ${contrast.toFixed(2)} to 1, less than 4.5 to 1.`);
    await save(file, png);
    if (picture.name) console.log(`  Its name stands out ${contrast.toFixed(1)} to 1. Microsoft asks for 4.5 to 1.`);
  }
  app.exit();
}).catch((error) => {
  console.error(error);
  app.exit(1);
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

// The functions below run inside the page, which has a canvas to draw on.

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
 * One of the Microsoft Store's own pictures, from the list above. Says how low
 * the battery and the name reach, and how well the name stands out from the
 * lightest spot behind it, worked out the way the WCAG accessibility rules do.
 */
async function drawArt({ size: [width, height], battery: [cx, cy, scale], beat: margin, name }) {
  const ratio = 2;
  const canvas = Object.assign(document.createElement('canvas'), { width: width * ratio, height: height * ratio });
  const c = canvas.getContext('2d');
  c.scale(ratio, ratio);
  // The sizes below were drawn for hero.png's battery, whose scale is 0.765.
  const k = scale / 0.765;

  // Behind a name, the green darkens downwards, so the white name stands out.
  const gradient = name ? c.createLinearGradient(0, 0, 0, height) : c.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, '#13a137');
  gradient.addColorStop(1, name ? '#033d11' : '#075a1b');
  c.fillStyle = gradient;
  c.fillRect(0, 0, width, height);

  // The battery from the app's icon (build/icon.svg).
  const at = (x, y) => [cx + (x - 512) * scale, cy + (y - 512) * scale];

  const glow = c.createRadialGradient(cx, cy, 0, cx, cy, 600 * k);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.2)');
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  c.fillStyle = glow;
  c.fillRect(0, 0, width, height);
  c.strokeStyle = 'rgba(255, 255, 255, 0.07)';
  c.lineWidth = 3 * k;
  for (const radius of [360, 470, 580]) {
    c.beginPath();
    c.arc(cx, cy, radius * k, 0, Math.PI * 2);
    c.stroke();
  }

  // The icon's pulse, running across the picture and through the battery.
  const [, base] = at(0, 552);
  const beat = (x) => [[x, base], [x + 32 * k, base - 60 * k], [x + 80 * k, base + 90 * k], [x + 112 * k, base - 40 * k], [x + 140 * k, base]];
  c.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  c.lineWidth = 12 * k;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  for (const point of [[-20, base], ...beat(margin), ...beat(width - margin - 140 * k), [width + 20, base]]) c.lineTo(...point);
  c.stroke();

  // Cap and body as one shape, so that neither casts a shadow on the other.
  const box = (x1, y1, x2, y2, radius) => {
    const [left, top] = at(x1, y1);
    const [right, bottom] = at(x2, y2);
    c.roundRect(left, top, right - left, bottom - top, radius * scale);
  };
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.3)';
  // Unlike the shapes, shadows don't grow with c.scale.
  c.shadowBlur = 60 * k * ratio;
  c.shadowOffsetY = 20 * k * ratio;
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

  let bottom = at(0, 852)[1];
  let contrast = null;
  if (name) {
    const [words, y, size] = name;
    c.font = `700 ${size}px "Segoe UI", system-ui, sans-serif`;
    c.textAlign = 'center';
    const measured = c.measureText(words);
    const left = cx - measured.actualBoundingBoxLeft;
    const right = cx + measured.actualBoundingBoxRight;
    const top = y - measured.actualBoundingBoxAscent;
    bottom = y + measured.actualBoundingBoxDescent;
    const [x0, y0] = [Math.floor(left * ratio), Math.floor(top * ratio)];
    const { data } = c.getImageData(x0, y0, Math.ceil(right * ratio) - x0, Math.ceil(bottom * ratio) - y0);
    const linear = (value) => ((value /= 255) <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    let lightest = 0;
    for (let i = 0; i < data.length; i += 4) {
      lightest = Math.max(lightest, 0.2126 * linear(data[i]) + 0.7152 * linear(data[i + 1]) + 0.0722 * linear(data[i + 2]));
    }
    contrast = 1.05 / (lightest + 0.05);
    c.fillStyle = '#ffffff';
    c.fillText(words, cx, y);
  }
  return { png: canvas.toDataURL().split(',')[1], bottom, contrast };
}
