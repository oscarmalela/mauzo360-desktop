# Publishing Mauzo360 to the Microsoft Store

## 1. Create a Partner Center account (only Oscar can do this)
1. Go to https://partner.microsoft.com/dashboard and sign in with a Microsoft account.
2. Register as a developer: **Individual** is a one-time **$19 USD**; **Company** needs
   a business registration and costs **$99 USD** (one-time), but lets the listing show
   "FLX" / the company name as publisher instead of your personal name.
3. Once approved (individual accounts are usually instant; company accounts need a
   few days for verification), go to **Apps and Games > New product > MSIX or PWA app**
   and reserve the app name "Mauzo360".
4. Open the reserved app's **Product identity** page. It shows three values:
   - Package/Identity **Name** (looks like `12345Oscar.Mauzo360`)
   - **Publisher ID** (looks like `CN=12AB34CD-5678-...`)
   - **Publisher display name**

## 2. Plug those values into this repo
Edit `package.json`'s `build.appx` block:
- `identityName` → the Identity Name from step 4
- `publisher` → the Publisher ID (the whole `CN=...` string) from step 4
- `publisherDisplayName` → usually "FLX" or your registered company name, must match
  Partner Center exactly

## 3. Build the MSIX package
```
npm run dist:win:store
```
This produces `dist/Mauzo360.appx`. You do **not** need your own code-signing
certificate for this — Microsoft signs the package automatically when you submit
it through Partner Center.

## 4. Submit
In Partner Center, open the reserved app, go to **Packages**, upload the `.appx`,
fill in:
- Store listing: description, 3+ screenshots (1366x768 recommended), feature icon
- Age ratings questionnaire
- Privacy policy URL (a page on flxmauzo360.co.tz works)
- Pricing (free)

Submit for certification — usually takes 1-3 days.
