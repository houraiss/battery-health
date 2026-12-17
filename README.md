# Battery Health

A small app that sits next to the clock and shows how much of its original
capacity your laptop battery still holds. Made for Windows, macOS and Linux.

| System  | Status                                                                                                    |
| ------- | --------------------------------------------------------------------------------------------------------- |
| Windows | Used on a Dell XPS 15 with Windows 11                                                                     |
| macOS   | Starts on Intel and Apple silicon Macs. Battery reading only tried on sample data from a real MacBook Pro |
| Linux   | Starts on Ubuntu and Fedora with a simulated battery. Not yet tried on a real laptop                      |

## Run it

```
npm install
npm start      # run from source
npm test       # run the tests
npm run dist   # build an installer into dist/
npm run icons  # redraw every icon from build/icon.svg
```

`npm run dist` builds for the system it runs on: a setup program on Windows, a
disk image on macOS, a .deb and an AppImage on Linux. On Windows it also makes
the package for the Microsoft Store. [store/README.md](store/README.md) explains
how to send it to the Store, with the texts and pictures for its Store page.

## Ready-made installers

Download them from the
[Releases page](https://github.com/houraiss/battery-health/releases/latest).

| File        | For                              |
| ----------- | -------------------------------- |
| `.exe`      | Windows                          |
| `.dmg`      | Any Mac, Intel or Apple silicon  |
| `.deb`      | Ubuntu, Debian, Mint and similar |
| `.AppImage` | Other Linux systems              |

The installers aren't signed yet, so Windows and macOS warn about them. On a Mac,
try to open the app once, then go to System Settings > Privacy & Security and
choose **Open Anyway**.

GitHub builds all three versions on every push, plus the Microsoft Store package,
installs each one and checks that it starts. To put out a new release, raise the
version and push:

```
npm version 0.2.0
git push
```

## Using it

On Windows 11 the icon starts out hidden behind the **^** arrow on the taskbar.
Drag it next to the clock to keep it in view.

Some Linux desktops, such as plain GNOME, don't show tray icons. Open the app
again from the applications menu to see its window.

## How health is worked out

    health = what a full charge holds today / what it held when new

| Health       | Shown as |
| ------------ | -------- |
| 80% or more  | Good     |
| 50% to 79%   | Worn     |
| Below 50%    | Worn out |

80% is the usual point where makers call a battery worn. The 50% line is this
app's own choice. Both are set in `src/battery/index.js`.

On a Mac the number can differ by a few points from the one in System Settings,
because Apple adjusts its figure.

## Where the numbers come from

| System  | Source                                     | File                     |
| ------- | ------------------------------------------ | ------------------------ |
| Windows | `powercfg /batteryreport`                  | `src/battery/windows.js` |
| macOS   | `ioreg`, the AppleSmartBattery entry       | `src/battery/macos.js`   |
| Linux   | `/sys/class/power_supply`                  | `src/battery/linux.js`   |

Everything is read on the computer itself. The app never goes online. See
[PRIVACY.md](PRIVACY.md).

Many laptops don't count charge cycles and report 0 instead. The app shows that
as "Not reported".
