# Putting the Playroom online and installing it

## 1. Publish it on GitHub Pages (once)

You need a free GitHub account and Git (or GitHub Desktop) on this PC. Neither is installed yet.

> **Privacy:** a GitHub Pages site is **public**: anyone who has the address can open it, even if the repository is private (private repositories can only use Pages on a paid plan, and the site itself is still public). What's on it: the app, its pictures and the built-in voice clips. Family photos and recordings made in the grown-ups' corner are **never** uploaded; they stay on each device. Once the voices cloned from Marta's and Tom's recordings are generated, they would be published too. Decide before step 3 whether that's OK (see the stage 2 notes).

1. On github.com: **New repository**, for example `playroom`. Free accounts: choose **Public** for Pages to work.
2. Upload this folder: in GitHub Desktop, **File → Add local repository →** `C:\Users\thomasgooding\leokadia-playroom` → **Publish repository**. Or with Git:
   ```
   git init -b main
   git add .
   git commit -m "Leokadia's Playroom 2.0"
   git remote add origin https://github.com/<you>/playroom.git
   git push -u origin main
   ```
   (`.gitignore` keeps out the Python environments, models, screenshots and your reference recordings.)
3. On github.com, in the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. **Actions** tab: the "Deploy to GitHub Pages" run builds, runs the layout, touch and offline tests, and publishes. When it's green, the app is at **https://&lt;you&gt;.github.io/playroom/**.

Every later push to `main` publishes a new version. Devices that already have the app show **"A new version of the Playroom is ready → Update now"** in the grown-ups' corner; nothing changes mid-game.

## 2. Android phone or tablet

1. Open the address in **Chrome**.
2. Tap the play button once and wait a minute on Wi-Fi: the app saves everything for offline use.
3. Chrome menu **⋮ → Add to Home screen → Install**.
4. Open it from the new **Playroom** icon: it runs full screen, without the browser bar.
5. Check: press and hold the gear → Grown-ups' corner → **This app** should say **"Ready to play offline"**.

## 3. iPhone or iPad

1. Open the address in **Safari** (it must be Safari).
2. Tap the play button once and wait a minute on Wi-Fi.
3. **Share** button → **Add to Home Screen** → **Add**.
4. Open it from the **Playroom** icon.
5. Check the grown-ups' corner says **"Ready to play offline"**.

## 4. LG StanbyME

The StanbyME's browser can't "install" web apps, so open it as a bookmark:

1. Open the **Web Browser** app and type the address.
2. Bookmark it (browser menu → **Add bookmark**; if your software offers **Pin to Home**, use that too).
3. Tap play once and leave it on Wi-Fi for a minute, so it saves everything for offline use. Then open the grown-ups' corner and check **This app**. If the StanbyME's browser can't keep the app offline, it will say so there, and the app still works whenever the StanbyME is online.
4. See `docs/LOCKING.md` for keeping her inside the Playroom.

## Moving photos and recordings between devices

Grown-ups' corner → **Backup** → **Save a backup file** on the device that has them (on phones this opens the share sheet: send it to yourself, or save it to Files/Drive). On the other device: **Open a backup file**. It adds to what's there and never deletes anything.
