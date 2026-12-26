# Mauzo360 Desktop

Desktop app for Mauzo360 (Windows and Mac). It opens https://www.flxmauzo360.co.tz in its own window with an icon, so every update on the server reaches the app straight away. It needs internet.

## Download
Go to **Releases** (right side of this page) and download:
- **Windows:** `Mauzo360-Setup.exe`
- **Mac with Apple chip (M1/M2/M3/M4):** `Mauzo360-arm64.dmg`
- **Mac with Intel chip:** `Mauzo360-x64.dmg`

## Signing
- **Windows:** not signed (no certificate yet). SmartScreen shows "Windows protected your PC" on first install only.
  Click **More info**, then **Run anyway**. Background auto-updates after that work fine unsigned.
- **Mac:** signed with a Developer ID Application certificate and notarized by Apple, so Gatekeeper lets the
  app verify and install its own background updates. Set these as **repository secrets**
  (Settings → Secrets and variables → Actions → New repository secret) for the build to sign/notarize:
  - `MAC_CERT_P12_BASE64` — the Developer ID Application certificate, exported from Keychain Access as a
    `.p12` file, then base64-encoded (`base64 -i Certificate.p12 | pbcopy` on a Mac).
  - `MAC_CERT_PASSWORD` — the password set when exporting that `.p12`.
  - `APPLE_ID` — the Apple ID (email) on the Apple Developer account.
  - `APPLE_APP_SPECIFIC_PASSWORD` — an app-specific password generated at https://appleid.apple.com
    (Sign-In and Security → App-Specific Passwords) — not the main Apple ID password.
  - `APPLE_TEAM_ID` — the 10-character Team ID shown on the Membership page at developer.apple.com.
  Without these secrets set, the Mac build still succeeds but comes out unsigned (same as before), and
  Mac users must manually re-download new versions since Gatekeeper blocks an unsigned auto-update.

## Build
`npm install` then `npm run dist:win` (on Windows) or `npm run dist:mac` (on a Mac). GitHub Actions builds both on every push to `main` and publishes them to Releases.
