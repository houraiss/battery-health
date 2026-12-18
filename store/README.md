# Microsoft Store

Microsoft checks the app, signs it and offers it in the Store. Windows then
installs it without any security warning. Publishing is free for individuals.

## 1. Open a developer account

1. Go to [storedeveloper.microsoft.com](https://storedeveloper.microsoft.com) and
   click **Get started for free**. Other ways in may ask for a fee.
2. Choose **Individual developer** if this is a personal project. Microsoft wants
   a **Company** account for apps sold as part of a business, and an account
   can't be switched later.
3. Sign in with a personal Microsoft account, then confirm who you are with a
   government ID and a selfie taken on your phone.
4. The publisher name you choose is shown under the app in the Store.

## 2. Reserve the name Battery Grade

In Partner Center, open **Apps and games**, click **New product**, then
**MSIX or PWA app**. Type `Battery Grade`, click **Check availability**, then
**Reserve product name**. It was free on 17 December 2026 in the Microsoft
Store, and the Chrome extension has used it since. If someone has taken it in
the meantime, the app's name has to change too, starting with `productName` in
`package.json`. A reservation lasts three months, so submit the app before then.
Battery Grade was reserved on 18 December 2026.

## 3. Copy three values into the app

Open the new app in Partner Center, then **Product management** >
**Product identity**. Three values from that page go into `package.json`, under
`build.appx`:

| On the Product identity page            | In package.json        |
| --------------------------------------- | ---------------------- |
| Package/Identity/Name                   | `identityName`         |
| Package/Identity/Publisher              | `publisher`            |
| Package/Properties/PublisherDisplayName | `publisherDisplayName` |

They have been in `package.json` since 18 December 2026. The Store shows the
publisher as **Gregard**.

The Store doesn't take version numbers that start with 0, so the first Store
version is 1.0.0. Raising the version also puts the new installers on the
GitHub Releases page.

## 4. Fill in the submission

On the app's page in Partner Center, click **Start your submission**. Each
section, in order:

### Pricing and availability

- **Markets**: leave all of them.
- **Visibility**: leave it public.
- **Pricing**: Free. A price can be set later. Selling needs payout and tax
  details in Partner Center first.

### Properties

- **Category**: Utilities + tools. No subcategory.
- **Privacy policy**: the app doesn't collect personal information. If Partner
  Center has already set this to Yes, leave it. Either way, enter this address:
  `https://github.com/houraiss/battery-health/blob/main/PRIVACY.md`
- **Website**: `https://github.com/houraiss/battery-health`
- **Support contact info**: `https://github.com/houraiss/battery-health/issues`
- **Phone number and address**: optional for individuals.
- **Product declarations**: tick **This product allows users to make purchases,
  but does not use the Microsoft Store commerce system**. Donations through the
  Donate button go to Ko-fi rather than through the Store, and policy 10.8.2
  asks for that to be noted. Leave the other boxes as they are.
- **System requirements**: leave them as they are.

### Age ratings

Choose the kind of app that isn't a game, then answer No to every question. The
app has no violence, no chat between users, no location sharing, no gambling and
no web browsing, and it sells nothing: a donation through the Donate button buys
nothing in the app. Microsoft shares the publisher name and email with the
rating body, IARC.

### Packages

Upload the Store file, the one whose name ends in `.appx`. GitHub makes it on
every push: open the latest run of the **Build** workflow and download
**microsoft-store-package**. Under device families, keep only **Windows 10/11
Desktop**.

### Store listing

Open **English (United States)**.

**Description**

```
Is your laptop battery still good, or is it time for a new one? This app shows how much of its original capacity the battery still holds, as one clear percentage.

A small battery icon on the taskbar fills up to match, so you can check at a glance. Click it to see:
• Battery health, marked Good, Worn or Worn out
• What a full charge holds now, next to what it held when new
• The current charge, and about how long it will last
• How many charge cycles the battery has been through, if your laptop counts them
• The battery's type, maker and model

The numbers come from Windows itself, so there is nothing to set up. The app has no ads and no account, collects nothing and never connects to the internet.

It's free. If it helps you, the Donate button opens a page in your browser where you can support it. Donating is optional and unlocks nothing: the app is complete without it.

You need a laptop or tablet with a built-in battery. A few batteries don't report their original capacity. Health can't be worked out for those, and the app says so.
```

**What's new in this version**: leave it empty for the first version.

**Product features**, one per box:

```
Battery health as one clear percentage
Good, Worn or Worn out at a glance, right on the taskbar
What a full charge holds now, next to what it held when new
Charge cycles, battery type, maker and model
Current charge and about how long it will last
Follows your light or dark theme
Can start with Windows, if you switch that on
No ads, no account, no internet connection
```

**Screenshots**: upload the four pictures in this folder, in order, with these
captions:

| Picture                | Caption                                                             |
| ---------------------- | ------------------------------------------------------------------- |
| `1-good.png`           | Good: this battery still holds 95% of what it held when new.        |
| `2-worn.png`           | Worn: fine for now, but it's aging.                                 |
| `3-worn-out.png`       | Worn out: a full charge lasts about 37% as long as it did when new. |
| `4-light-and-dark.png` | It follows your light or dark theme.                                |

They show the app's real window with sample batteries.

**Store logos**: upload `icon.png` as the **1:1 App tile icon**, and `hero.png`
as the **16:9 Super hero art**, the wide picture at the top of the app's page.
Microsoft wants no words in that one, so it only shows the icon's battery.

**Short description**

```
See how much of its original capacity your laptop battery still holds, as one clear percentage on the taskbar, with the details a click away.
```

**Search terms**, one per box (the Store allows seven):

```
battery wear
battery capacity
battery condition
laptop battery
battery report
charge cycles
battery life
```

**Copyright and trademark info**: `© 2026 Gregard`

**Additional system requirements**, under **Minimum hardware**:

```
A laptop or tablet with a built-in battery
```

### Submission options

**Notes for certification**

```
Thank you for reviewing this app.

Please test it on a laptop or tablet with a built-in battery. On a computer without one, such as a virtual machine, the app shows "No battery found", which is the expected result.

The app opens a small window when it starts. The window closes when you click elsewhere, and the app keeps running as an icon in the notification area next to the clock. If the icon isn't visible, click the ^ arrow. Click the icon, or start the app again from the Start menu, to reopen the window. Right-click the icon and choose Quit to close the app.

"Start with Windows" is off by default. Its "Change in Settings" link opens Settings > Apps > Startup, where the app can be switched on.

The Donate button at the top of the window opens our donation page on Ko-fi in the default browser. Ko-fi and PayPal take any payment on their own secure pages; the app never handles payment details. Donating is voluntary and unlocks nothing in the app, so, as policy 10.8.2 allows, it uses this third-party provider rather than the Microsoft Store purchase API. For the same reason, the product declaration about purchases outside the Microsoft Store commerce system is ticked.

No account, sign-in or internet connection is needed.
```

**Restricted capabilities**, for **runFullTrust**:

```
This is a desktop app built with Electron and packaged as MSIX, so its program needs full trust to run. It uses it to show an icon in the notification area and to run Windows' own powercfg tool, which reports the battery's original and current capacity. It doesn't install drivers or services, change system settings or need administrator rights.
```

Then click **Submit to the Store**. Microsoft's review takes up to three
business days.

## Later versions

Raise the version and push. When the build has finished, download the new
**microsoft-store-package**, start a new submission for the app in Partner
Center, upload the file under **Packages**, describe the changes under
**What's new in this version**, and submit.

## Checked before sending

Every build installs the Store version on one of GitHub's Windows computers,
starts it, checks its window and uninstalls it again. On 17 December 2026 the
package also passed the Windows App Certification Kit, the same check that the
Store runs. Its one optional warning, about words like "cmd" and "reg" inside
Electron's own files, only matters for Windows in S mode.
