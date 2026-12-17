// Starting with the computer. Windows and macOS have a system setting for this;
// Linux uses a small file in the user's autostart folder.

const { app, shell } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');

const HIDDEN = '--hidden';

// When run from source, the program is Electron itself and needs the app's folder.
const loginItem = {
  path: process.execPath,
  args: app.isPackaged ? [HIDDEN] : [`"${app.getAppPath()}"`, HIDDEN],
};

async function isOn() {
  if (process.platform === 'linux') {
    return fs.access(autostartFile()).then(() => true, () => false);
  }
  const settings = app.getLoginItemSettings(loginItem);
  // On Windows this also notices when the user turned it off in Task Manager.
  return process.platform === 'win32' ? settings.executableWillLaunchAtLogin : settings.openAtLogin;
}

async function set(on) {
  if (process.platform !== 'linux') {
    app.setLoginItemSettings({ ...loginItem, openAtLogin: on });
  } else if (on) {
    const program = process.env.APPIMAGE || process.execPath;
    const command = [program, ...(app.isPackaged ? [] : [app.getAppPath()])].map((part) => `"${part}"`);
    await fs.mkdir(path.dirname(autostartFile()), { recursive: true });
    await fs.writeFile(
      autostartFile(),
      ['[Desktop Entry]', 'Type=Application', `Name=${app.getName()}`, `Exec=${command.join(' ')} ${HIDDEN}`, ''].join('\n'),
    );
  } else {
    await fs.rm(autostartFile(), { force: true });
  }
  return isOn();
}

/** Electron can't switch on the Microsoft Store version's start-up entry, so this opens Windows' list of them. */
function openSettings() {
  return shell.openExternal('ms-settings:startupapps');
}

function autostartFile() {
  return path.join(app.getPath('appData'), 'autostart', 'battery-health.desktop');
}

/** Whether to start quietly in the tray instead of opening the window. */
function isQuietStart() {
  // macOS doesn't say whether an app was opened at login, so it always starts quietly.
  return process.platform === 'darwin' || process.argv.includes(HIDDEN);
}

module.exports = { isOn, set, openSettings, isQuietStart };
