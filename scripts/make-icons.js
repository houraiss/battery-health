// Draws every icon file from build/icon.svg: the app's own icon, the set that
// Windows picks from for the Microsoft Store version, and the one for its Store
// page. Run it after changing the drawing: npx electron scripts/make-icons.js

const { app, BrowserWindow } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');

const root = path.join(__dirname, '..');
const svg = path.join(root, 'build/icon.svg');

const files = { 'build/icon.png': [1024, 1024], 'store/icon.png': [300, 300] };
for (const scale of [100, 200, 400]) {
  for (const [name, width, height] of [
    ['StoreLogo', 50, 50],
    ['Square44x44Logo', 44, 44],
    ['Square150x150Logo', 150, 150],
    ['Wide310x150Logo', 310, 150],
  ]) {
    files[`build/appx/${name}.scale-${scale}.png`] = [(width * scale) / 100, (height * scale) / 100];
  }
}
// Windows wants its normal, dark and light icons as separate files even when
// they look the same. Otherwise it puts the icon on a plain square.
for (const size of [16, 20, 24, 30, 32, 36, 40, 48, 60, 64, 72, 80, 96, 256]) {
  for (const theme of ['', '_altform-unplated', '_altform-lightunplated']) {
    files[`build/appx/Square44x44Logo.targetsize-${size}${theme}.png`] = [size, size];
  }
}

app.whenReady().then(async () => {
  const page = new BrowserWindow({ show: false }).webContents;
  await page.loadURL('about:blank');
  const drawing = `data:image/svg+xml;base64,${await fs.readFile(svg, 'base64')}`;
  await fs.rm(path.join(root, 'build/appx'), { recursive: true, force: true });
  for (const [file, [width, height]] of Object.entries(files)) {
    const png = await page.executeJavaScript(`(async () => {
      const image = new Image();
      image.src = '${drawing}';
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = ${width};
      canvas.height = ${height};
      const size = Math.min(canvas.width, canvas.height);
      canvas.getContext('2d').drawImage(image, (canvas.width - size) / 2, (canvas.height - size) / 2, size, size);
      return canvas.toDataURL().split(',')[1];
    })()`);
    await fs.mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await fs.writeFile(path.join(root, file), png, 'base64');
  }
  console.log(`Drew ${Object.keys(files).length} icons.`);
  app.quit();
});
