# Chrome Web Store

The extension was published on 18 December 2026, as
[Battery Grade – Charge Reminders](https://chromewebstore.google.com/detail/battery-grade-%E2%80%93-charge-re/ahoialokhhdikhcaokghmalglledepmm), item ID
`ahoialokhhdikhcaokghmalglledepmm`. To send a new version, see
**Later versions** below.

The Chrome version is a small extension. Chrome doesn't let extensions see how
worn a battery is, so it shows the charge instead, and reminds you to unplug at
80% and to plug in at 20%, which slows the wear down. For the battery's grade,
it points to the desktop app.

## 1. Get the file to upload

The file is called `Battery-Grade-Chrome-1.0.0.zip`, with the extension's
version in the name. GitHub makes it on every push: open the latest run of the
**Build** workflow and download **chrome-web-store-package**. `npm run chrome`
makes the same file in `dist/`.

Its Donate link opens [ko-fi.com/gregard](https://ko-fi.com/gregard). See
**Donations** in the main [README](../../README.md).

## 2. Upload it

In the [developer dashboard](https://chrome.google.com/webstore/devconsole),
click **New item** and drop the ZIP file in.

## 3. Store listing

**Description**

```
Keep your laptop battery healthy, right from Chrome.

Batteries wear out faster when they're kept at 100% or run all the way down. Battery Grade reminds you at the right moments:
• At 80% while charging: you can unplug.
• At 20% on battery: time to plug in.

Click its icon to see:
• Your charge, and whether you're plugged in
• How long until it's full, or about how long the battery will last
• A switch to turn the reminders off and on

Chrome doesn't let extensions see how worn a battery is. To see your battery's grade, meaning how much of its original capacity it still holds, get the free Battery Grade app for Windows, Mac and Linux from the link in the extension.

Free, with no ads and no account. The extension collects nothing and sends nothing anywhere. If it helps you, the Donate link lets you support it.
```

- **Category**: Tools
- **Language**: English
- **Store icon**: `chrome/icons/128.png`
- **Screenshots**, in order: `1-unplug-at-80.png`, `2-charge-at-a-glance.png`,
  `3-plug-in-at-20.png`
- **Small promo tile**: `small-promo-tile.png`
- **Homepage URL**: `https://github.com/houraiss/battery-health`
- **Support URL**: `https://github.com/houraiss/battery-health/issues`

The pictures are in this folder. They show the real popup with sample
batteries; `npm run pictures` draws them again.

## 4. Privacy practices

**Single purpose**

```
Shows the laptop's battery charge, and reminds the user to unplug at 80% and to plug in at 20%, so the battery wears more slowly.
```

**Permission justification**, one for each:

| Permission    | Justification                                                                                                                                                                                                                          |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| notifications | Shows the two reminders: unplug at 80% while charging, and plug in at 20% on battery.                                                                                                                                                  |
| offscreen     | Chrome lets only pages read the battery, through navigator.getBattery. While reminders are on, a hidden offscreen page with the BATTERY_STATUS reason watches the charge, to know when it reaches 80% or 20%. It closes when they're off. |
| storage       | Remembers one setting: whether the reminders are on.                                                                                                                                                                                   |

**Remote code**: choose **No, I am not using remote code**.

**Data usage**: tick none of the kinds of data, then tick all three statements
below them.

**Privacy policy URL**:
`https://github.com/houraiss/battery-health/blob/main/PRIVACY.md`

## 5. Distribution

Leave it free, public and offered in all regions.

## 6. Test instructions

If the dashboard asks for notes for the reviewers:

```
Please try it on a laptop. On a computer without a battery, such as a virtual machine, Chrome reports the charge as 100% and plugged in, so the popup shows "Plugged in, Full" and no reminder appears. That is expected.

A reminder appears when the charge reaches 80% while charging, or drops to 20% on battery. The switch in the popup turns the reminders off and on. No account or sign-in is needed.

The Donate link opens our Ko-fi page in a new tab. Donating is optional and unlocks nothing, and the extension itself handles no payments.
```

## 7. Submit

Click **Submit for review**. Google usually reviews a new extension within a
few days, and emails you the result.

## Later versions

Raise `version` in `chrome/manifest.json` and push. When the build has
finished, download the new **chrome-web-store-package**. In the dashboard, open
the extension, go to **Package**, click **Upload new package**, then
**Submit for review**.

## Checked before sending

Every build loads the extension into Chrome on one of GitHub's Linux computers,
with an empty profile. It checks that the popup shows the charge, that the
battery watcher runs only while reminders are on, and that a reminder shows up.
Run the same check with `node scripts/check-extension.mjs`.
