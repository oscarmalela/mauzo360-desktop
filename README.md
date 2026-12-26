# Mauzo360 Desktop

Desktop app for Mauzo360 (Windows and Mac). It opens https://www.flxmauzo360.co.tz in its own window with an icon, so every update on the server reaches the app straight away. It needs internet.

## Download
Go to **Releases** (right side of this page) and download:
- **Windows:** `Mauzo360-Setup-*.exe`
- **Mac with Apple chip (M1/M2/M3/M4):** `Mauzo360-*-arm64.dmg`
- **Mac with Intel chip:** `Mauzo360-*-x64.dmg`

## The app is not signed (no paid certificate)
- **Windows:** SmartScreen shows "Windows protected your PC". Click **More info**, then **Run anyway**.
- **Mac:** open the .dmg and drag Mauzo360 to Applications. The first time, right-click the app, choose **Open**, then **Open** again.
  If Mac says the app is "damaged", run once in Terminal: `xattr -cr /Applications/Mauzo360.app`

## Build
`npm install` then `npm run dist:win` (on Windows) or `npm run dist:mac` (on a Mac). GitHub Actions builds both on every push to `main` and publishes them to Releases.
