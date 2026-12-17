const {
  app,
  BrowserWindow,
  ipcMain,
  Menu,
  nativeImage,
  nativeTheme,
  powerMonitor,
  screen,
  session,
  shell,
  Tray,
} = require('electron');
const path = require('node:path');
const { readBatteries, weakest } = require('./battery');
const links = require('./links');
const startup = require('./startup');
const { drawTrayIcon } = require('./tray-icon');

const WINDOW_WIDTH = 340;
const SCREEN_GAP = 12;
const HIDDEN_ICONS_WIDTH = 234; // The panel behind the ^ arrow on the Windows 11 taskbar.
const REFRESH_EVERY = 6 * 60 * 60 * 1000; // Health changes over weeks, not minutes.

const GRADE_TEXT = { good: 'good', worn: 'worn', wornOut: 'worn out' };

let tray = null;
let taskbarSpot = null; // Where the icon, or the arrow hiding it, sits on the taskbar.
let window = null;
let windowClosedAt = 0;
let reading = { batteries: [], error: null };

// One small window doesn't need the graphics chip, and this saves memory.
app.disableHardwareAcceleration();

if (app.requestSingleInstanceLock()) {
  app.on('second-instance', openWindow);
  app.on('window-all-closed', () => {}); // Keep running in the tray.
  app.whenReady().then(start);
} else {
  app.quit();
}

async function start() {
  // Otherwise Electron goes online to download a spelling dictionary.
  session.defaultSession.setSpellCheckerLanguages([]);

  const menu = Menu.buildFromTemplate([
    { label: 'Show battery health', click: openWindow },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]);

  tray = new Tray(trayImage());
  tray.on('click', toggleWindow);
  if (process.platform === 'linux') {
    tray.setContextMenu(menu); // Many Linux panels can only open a menu.
  } else {
    tray.on('right-click', () => tray.popUpContextMenu(menu));
  }

  ipcMain.handle('reading', refresh);
  ipcMain.handle('startup:get', () => startup.isOn());
  ipcMain.handle('startup:set', (_event, on) => startup.set(on === true));
  ipcMain.handle('startup:settings', () => startup.openSettings());
  ipcMain.handle('donate:site', () => (links.donate ? new URL(links.donate).hostname : null));
  ipcMain.handle('donate:open', () => links.donate && shell.openExternal(links.donate));
  ipcMain.on('fit', (_event, height) => showWindow(height));

  app.on('activate', openWindow); // macOS: opened again while already running.
  nativeTheme.on('updated', updateTray);
  screen.on('display-metrics-changed', updateTray);
  powerMonitor.on('resume', refresh);
  setInterval(refresh, REFRESH_EVERY);

  await refresh();
  if (!startup.isQuietStart()) openWindow();
}

async function refresh() {
  try {
    reading = { batteries: await readBatteries(), error: null };
  } catch (error) {
    reading = { batteries: [], error: (error.stderr || error.stdout || error.message).trim() };
  }
  updateTray();
  return reading;
}

function updateTray() {
  tray.setImage(trayImage());
  tray.setToolTip(trayText());
  const { spot, workArea } = locateTray();
  if (!isInside(workArea, spot)) taskbarSpot = spot;
}

function trayText() {
  if (reading.error) return "Battery health: couldn't read the battery";
  const battery = weakest(reading.batteries);
  if (!battery) return 'Battery health: no battery found';
  if (battery.health === null) return 'Battery health: not reported by this battery';
  return `Battery health: ${battery.health}% (${GRADE_TEXT[battery.grade]})`;
}

function trayImage() {
  const { health = null, grade = 'unknown' } = weakest(reading.batteries) ?? {};

  if (process.platform === 'win32') {
    // Windows shows the image as is, so draw it at this screen's exact icon size.
    const size = Math.round(16 * screen.getPrimaryDisplay().scaleFactor);
    const outline = nativeTheme.shouldUseDarkColorsForSystemIntegratedUI ? [255, 255, 255] : [25, 25, 25];
    return nativeImage.createFromBuffer(drawTrayIcon({ health, grade, outline, size }));
  }

  const isMac = process.platform === 'darwin';
  // macOS recolors black icons to suit the menu bar. Linux panels can be light
  // or dark and don't say which, so use a gray that shows on both.
  const outline = isMac ? [0, 0, 0] : [140, 140, 140];
  const image = nativeImage.createEmpty();
  for (const scaleFactor of [1, 2]) {
    const png = drawTrayIcon({ health, grade, outline, monochrome: isMac, size: 16 * scaleFactor });
    image.addRepresentation({ scaleFactor, dataURL: `data:image/png;base64,${png.toString('base64')}` });
  }
  image.setTemplateImage(isMac);
  return image;
}

function toggleWindow() {
  if (window) {
    window.close();
  } else if (Date.now() - windowClosedAt > 250) {
    // Clicking the icon takes focus from an open window, which closes it. The
    // check above stops that same click from opening it again.
    openWindow();
  }
}

function openWindow() {
  if (window) {
    window.focus();
    return;
  }
  window = new BrowserWindow({
    width: WINDOW_WIDTH,
    height: 480,
    show: false, // Shown by showWindow() once the content has its final height.
    frame: false,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    title: app.getName(),
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#191919' : '#ffffff',
    webPreferences: { preload: path.join(__dirname, 'window', 'preload.js') },
  });
  window.on('blur', () => window?.close());
  // Closing rather than hiding frees the window's memory while it isn't in use.
  window.on('closed', () => {
    window = null;
    windowClosedAt = Date.now();
  });
  window.loadFile(path.join(__dirname, 'window', 'index.html'));
}

function showWindow(contentHeight) {
  if (!window) return;
  window.setBounds(boundsNearTray(Math.ceil(contentHeight)));
  if (!window.isVisible()) window.show();
}

function boundsNearTray(contentHeight) {
  const { spot, workArea } = locateTray();

  let x = spot.x - WINDOW_WIDTH / 2;
  if (process.platform === 'win32' && taskbarSpot && isInside(workArea, spot)) {
    // The icon was clicked in the hidden icons panel. That panel stays open on
    // top of every window, so open beside it. It is centered on its arrow.
    x = taskbarSpot.x - HIDDEN_ICONS_WIDTH / 2 - SCREEN_GAP - WINDOW_WIDTH;
  }
  const left = workArea.x + SCREEN_GAP;
  const right = workArea.x + workArea.width - WINDOW_WIDTH - SCREEN_GAP;

  const height = Math.min(contentHeight, workArea.height - 2 * SCREEN_GAP);
  const atTop = spot.y < workArea.y + workArea.height / 2;
  return {
    x: Math.round(Math.min(Math.max(x, left), right)),
    y: atTop ? workArea.y + SCREEN_GAP : workArea.y + workArea.height - height - SCREEN_GAP,
    width: WINDOW_WIDTH,
    height,
  };
}

function locateTray() {
  const icon = tray.getBounds();
  // Linux doesn't report where the icon is, but the pointer has just clicked it.
  const spot = icon.width
    ? { x: Math.round(icon.x + icon.width / 2), y: Math.round(icon.y + icon.height / 2) }
    : screen.getCursorScreenPoint();
  return { spot, workArea: screen.getDisplayNearestPoint(spot).workArea };
}

function isInside(area, { x, y }) {
  return x >= area.x && x < area.x + area.width && y >= area.y && y < area.y + area.height;
}
