# Battery Grade

A small app that sits next to the clock and grades your laptop battery: how much
of its original capacity it still holds. Made for Windows, macOS and Linux. A
[Chrome extension](https://chromewebstore.google.com/detail/battery-grade-%E2%80%93-charge-re/ahoialokhhdikhcaokghmalglledepmm) goes with it, which reminds you when to unplug and
when to charge.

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
npm run dist      # build an installer into dist/
npm run chrome    # pack the Chrome extension into dist/
npm run icons     # redraw every icon from build/icon.svg
npm run pictures  # redraw the pictures for the store pages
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

GitHub builds all three versions on every push, plus the Microsoft Store package
and the Chrome extension, installs each one and checks that it starts. To put out
a new release, write what's new under a heading for the new version in
[CHANGELOG.md](CHANGELOG.md) and commit it, then raise the version and push:

```
npm version 0.3.0
git push
```

The release page shows that part of CHANGELOG.md under the download table.

## The Chrome extension

The extension is in `chrome/`. Chrome doesn't let extensions see how worn a
battery is, only its charge, so the extension does what it can with that: it
shows the charge and reminds you to unplug at 80% and to plug in at 20%, which
slows the wear down. It points to this app for the battery's grade. Get it from
the [Chrome Web Store](https://chromewebstore.google.com/detail/battery-grade-%E2%80%93-charge-re/ahoialokhhdikhcaokghmalglledepmm).

To try a changed copy, open `chrome://extensions`, switch on **Developer mode**,
click **Load unpacked** and choose the `chrome` folder.
`node scripts/check-extension.mjs` loads it into Chrome with an empty profile
and checks that it works. [store/chrome/README.md](store/chrome/README.md)
explains how to send it to the Chrome Web Store.

## Donations

The app's window and the extension's popup both have a Donate button that opens
the Ko-fi page [ko-fi.com/gregard](https://ko-fi.com/gregard) in the browser. It
uses the page's permanent address, which keeps working if the page is renamed.
The address is in `src/links.js` for the app and in `chrome/links.mjs` for the
extension, and a test checks that both are the same. With an empty address, the
button stays hidden.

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
