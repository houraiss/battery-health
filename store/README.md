# Microsoft Store

Microsoft checks the app, signs it and offers it in the Store. Windows then
installs it without any security warning. Publishing is free for individuals.

Steps 1 to 3 were done on 17 and 18 December 2026. What's left is step 4,
filling in the submission in Partner Center, and step 5, sending it.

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

Go to [partner.microsoft.com/dashboard](https://partner.microsoft.com/dashboard),
open **Apps and games** and click **Battery Grade**. Under **Product release**,
click **Start submission**. That opens the submission's page, which lists six
sections:

| Section                  | What goes in it                                |
| ------------------------ | ---------------------------------------------- |
| Pricing and availability | Where the app is offered, and its price: free  |
| Properties               | Its category, web links and declarations       |
| Age ratings              | A short questionnaire about what the app shows |
| Packages                 | The app itself: the Store file                 |
| Store listings           | The words and pictures on the app's Store page |
| Submission options       | Notes for the people at Microsoft who test it  |

Open each section, fill it in as described below, then click **Save** at the
bottom of its page. The sections can be done in any order. Partner Center keeps
an unfinished submission as a draft, so it can be finished another day.

### Pricing and availability

- **Markets**: leave all of them.
- **Audience**: leave it on **Public audience**.
- **Discoverability**: leave it on making the app available and discoverable in
  the Store.
- **Schedule**: leave it on releasing the app as soon as possible.
- **Base price**: choose **Free**. A price can be set later, but selling needs
  payout and tax details in Partner Center first.
- **Free trial**, **Sale pricing** and **Organizational licensing**: leave them
  as they are.

### Properties

- **Category**: **Utilities + tools**. Leave **Subcategory** and **Secondary
  category** empty.
- **Privacy policy URL**: the app doesn't collect personal information. If
  Partner Center has already set this to Yes, leave it. Either way, enter this
  address: `https://github.com/houraiss/battery-health/blob/main/PRIVACY.md`
- **Website**: `https://github.com/houraiss/battery-health`
- **Support contact info**: `https://github.com/houraiss/battery-health/issues`
- **Contact details**: only companies have to give a phone number and an
  address. Leave them empty.
- **Product declarations**: tick **This product allows users to make purchases,
  but does not use the Microsoft Store commerce system**. Donations through the
  Donate button go to Ko-fi rather than through the Store, and policy 10.8.2
  asks for that to be noted. Leave the other boxes as they are.
- **System requirements**, and anything else on the page: leave them as they
  are.

### Age ratings

Choose the kind of app that isn't a game, then answer No to every question. The
app has no violence, no chat between users, no location sharing, no gambling and
no web browsing, and it sells nothing: a donation through the Donate button buys
nothing in the app. Microsoft shares the publisher name and email with the
rating body, IARC.

### Packages

Upload the Store file, the one whose name ends in `.appx`. It's about 150 MB.
GitHub makes it on every push. To download it from GitHub, open the project
there, click **Actions**, then the newest run of **Build**. At the bottom of
that page, under **Artifacts**, click **microsoft-store-package**. That
downloads a ZIP file: open it, and drag the `.appx` file out of it, onto the
desktop for example.

Drop the `.appx` file onto the upload area in Partner Center, and wait until
Partner Center has checked it. Then, under **Device family availability**, keep
only **Windows 10/11 Desktop** ticked.

### Store listings

Under **Store listings**, click **English (United States)**. That opens one long
page with everything the app's Store page shows. Only the description and one
screenshot are required. The other pictures are optional, but without them the
Store page looks unfinished next to other apps.

#### The pictures, and where each one goes

All the pictures are in the `store` folder of this project, next to this guide.
To get one from GitHub instead, open that folder there, click the picture, then
click the download button.

| File                   | Where it goes on the Store listing page                                | Size in pixels |
| ---------------------- | ---------------------------------------------------------------------- | -------------- |
| `1-good.png`           | **Screenshots**, under **Desktop**, first                              | 1920 × 1080    |
| `2-worn.png`           | **Screenshots**, under **Desktop**, second                             | 1920 × 1080    |
| `3-worn-out.png`       | **Screenshots**, under **Desktop**, third                              | 1920 × 1080    |
| `4-light-and-dark.png` | **Screenshots**, under **Desktop**, fourth                             | 1920 × 1080    |
| `poster.png`           | **Store logos**, in the box **9:16 Poster art**                        | 1440 × 2160    |
| `box-art.png`          | **Store logos**, in the box **1:1 Box art**                            | 2160 × 2160    |
| `icon.png`             | **Store logos**, in the box **1:1 App tile icon**                      | 300 × 300      |
| `hero.png`             | **Trailers and additional assets**, in the box **16:9 Super hero art** | 3840 × 2160    |

Apart from the screenshots, each box takes one picture, and only in the shape it
lists: a picture in the wrong box gets the message "Invalid size". Where a box
lists two sizes, such as 720 × 1080 and 1440 × 2160, it wants one picture in
either size, not one of each. The larger size is the same picture, sharper on 4K screens, and these
files are all the larger size. Partner Center calls the poster 9:16, though the
size it takes is 2:3.

What the Store does with them:

- The **screenshots** show in a row on the app's page.
- The **1:1 App tile icon** is the app's icon on Store pages. Without it, the
  Store uses the icon inside the app file.
- The **9:16 Poster art** and **1:1 Box art** may show in search results and in
  collections that Microsoft puts together. The Store may lay its own text over
  their bottom third, so the battery and the name are above it.
- The **16:9 Super hero art** is the wide picture at the top of the app's page.
  Microsoft wants no words in it, so it only shows the icon's battery.

Leave the rest empty: trailers, the Xbox pictures, the Holographic picture, and
screenshots for devices other than Desktop. The app is only for Windows
computers.

`npm run pictures` draws all of them again, after a change to the app's window
or icon.

#### The page, box by box

**Product name**: Battery Grade. It's the only name reserved, so it's already
chosen.

**Description**: copy this in.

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

**What's new in this version**: leave it empty. It's for later versions.

**Product features**: one line per box. The Store shows them as a list, so don't
add bullets.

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

**Screenshots**: under **Desktop**, upload the four screenshots in this order.
Each one gets a box for its caption: copy it from this table. To change the
order afterwards, drag them.

| Picture                | Caption                                                             |
| ---------------------- | ------------------------------------------------------------------- |
| `1-good.png`           | Good: this battery still holds 95% of what it held when new.        |
| `2-worn.png`           | Worn: fine for now, but it's aging.                                 |
| `3-worn-out.png`       | Worn out: a full charge lasts about 37% as long as it did when new. |
| `4-light-and-dark.png` | It follows your light or dark theme.                                |

They show the app's real window, with sample batteries.

**Store logos**: `poster.png` into **9:16 Poster art**, `box-art.png` into
**1:1 Box art** and `icon.png` into **1:1 App tile icon**. Leave the option
about using only these uploaded logos as it is.

**Trailers and additional assets**: skip the trailers. Upload `hero.png` into
**16:9 Super hero art**, under **Windows 10 or Windows 11 and Xbox image**.

**Supplemental fields**: leave **Short title**, **Sort title** and **Voice
title** empty. Copy this into **Short description**:

```
See how much of its original capacity your laptop battery still holds, as one clear percentage on the taskbar, with the details a click away.
```

Under **Additional system requirements**, put this in the first box of
**Minimum hardware**, and leave **Recommended hardware** empty:

```
A laptop or tablet with a built-in battery
```

**Keywords**, once called search terms, one per box. People don't see them,
but they help the app come up when people search the Store. Partner Center
takes up to seven:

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

**Additional license terms**: leave it empty. The app is then covered by
Microsoft's Standard Application License Terms.

**Developed by**: leave it empty. The Store page shows "Published by Gregard"
anyway.

Then click **Save**.

### Submission options

**Publishing hold options**: leave it as it is, so the app goes into the Store
as soon as it passes.

**Notes for certification**: copy this in.

```
Thank you for reviewing this app.

Please test it on a laptop or tablet with a built-in battery. On a computer without one, such as a virtual machine, the app shows "No battery found", which is the expected result.

The app opens a small window when it starts. The window closes when you click elsewhere, and the app keeps running as an icon in the notification area next to the clock. If the icon isn't visible, click the ^ arrow. Click the icon, or start the app again from the Start menu, to reopen the window. Right-click the icon and choose Quit to close the app.

"Start with Windows" is off by default. Its "Change in Settings" link opens Settings > Apps > Startup, where the app can be switched on.

The Donate button at the top of the window opens our donation page on Ko-fi in the default browser. Ko-fi and PayPal take any payment on their own secure pages; the app never handles payment details. Donating is voluntary and unlocks nothing in the app, so, as policy 10.8.2 allows, it uses this third-party provider rather than the Microsoft Store purchase API. For the same reason, the product declaration about purchases outside the Microsoft Store commerce system is ticked.

No account, sign-in or internet connection is needed.
```

**Restricted capabilities**: the app needs **runFullTrust**, because it's a
desktop program. Copy this into its box:

```
This is a desktop app built with Electron and packaged as MSIX, so its program needs full trust to run. It uses it to show an icon in the notification area and to run Windows' own powercfg tool, which reports the battery's original and current capacity. It doesn't install drivers or services, change system settings or need administrator rights.
```

**Submission notification audience**: leave it as it is.

## 5. Send it

Back on the submission's page, when every section is complete, click **Submit
for certification**. Microsoft's review takes up to three business days.
Partner Center shows how it's going on the app's page, and Microsoft sends an
email when it's done, or if something has to change.

## Later versions

Raise the version and push. When the build has finished, download the new
**microsoft-store-package** as described under **Packages**. In Partner Center,
start a new submission for the app: it starts with everything from the last
one. Upload the new file under **Packages**, describe the changes under
**What's new in this version** on the Store listing page, and click **Submit
for certification**.

## Checked before sending

Every build installs the Store version on one of GitHub's Windows computers,
starts it, checks its window and uninstalls it again. On 17 December 2026 the
package also passed the Windows App Certification Kit, the same check that the
Store runs. Its one optional warning, about words like "cmd" and "reg" inside
Electron's own files, only matters for Windows in S mode.
