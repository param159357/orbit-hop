# Orbit Hop launch checklist

Steps marked **(you)** need your own accounts or decisions. Everything else is already done in this repository.

## Done in the code
- [x] Fixed debug signing key (`android/keys/debug.keystore`), so test APKs install over each other and keep your best score.
- [x] Release signing wired to an upload key + `KEYSTORE_PASSWORD` GitHub secret. CI builds a Play-ready **AAB** when both exist.
- [x] Version code goes up automatically on every build (GitHub run number).
- [x] Target SDK 37, min SDK 26 (Android 8+), portrait only.
- [x] Google consent popup (UMP) before ads, for EEA/UK/Switzerland, plus a "Privacy settings" link on the start screen.
- [x] Ads: rewarded "continue" and an ad break every 3 games (none in the first 4 games). Test ids until you switch them.
- [x] Subscription "Orbit Hop Plus" via RevenueCat + Google Play Billing, with "Restore Plus". Hidden until you add your key, so you can launch with ads only first.
- [x] Pause when the app goes to the background.
- [x] App icon, adaptive icon, splash screen.
- [x] Privacy policy page (`docs/privacy.html`), store listing text and graphics (`store/`).

## 1. Upload key (you, 2 minutes, do this once)
1. GitHub repo > **Settings > Secrets and variables > Actions > New repository secret**.
   Name: `KEYSTORE_PASSWORD`. Value: a long password you make up (12+ characters). **Write it down somewhere safe.**
2. GitHub repo > **Actions > "Create upload key (run once)" > Run workflow**.
3. Then **Actions > "Build Android" > Run workflow**. The run now also produces `orbit-hop-release-aab-...` (the file you upload to Play).

Google Play App Signing keeps the real app key. If you ever lose this upload key or password, Play support can reset it.

## 2. Google Play Console (you)
1. Create a developer account at https://play.google.com/console ($25 one-time). Personal accounts created after Nov 2023 must run a **closed test with at least 12 testers for 14 days** before going public. Start this early.
2. Create app "Orbit Hop: Endless Space", Game, Free.
3. App content: privacy policy URL, ads = Yes, target audience 13+, content rating questionnaire, Data safety (answers below).
4. Store listing: copy from `store/listing.md`, upload graphics from `store/`.
5. Testing > Closed testing: upload the AAB, add testers' emails, roll out.

### Data safety answers
- Data collected: **Device or other IDs** (advertising ID), **App activity / App interactions**, **Diagnostics**, approximate location (from IP). Purpose: Advertising or marketing, Analytics. Collected by the AdMob SDK.
- If you enable the subscription: **Purchase history** (RevenueCat), purpose App functionality.
- Data is encrypted in transit: Yes. Users can request deletion: Yes (via contact email).
- Data shared: Yes, with Google (ads).

## 3. Privacy policy URL (you)
Play needs a public link. Options: share the Claude privacy page publicly (Share > anyone with link), or paste `docs/privacy.html` into a free Google Sites page. Put the final URL in `www/index.html` (`PRIVACY_URL`) and in Play Console. Your developer email on the Play listing is the contact address it points to.

## 4. Real ads (you, after the app is in Play)
1. https://admob.google.com: add the app (link it to the Play listing), create a **Rewarded** and an **Interstitial** ad unit.
2. Put the **app id** (`ca-app-pub-xxx~yyy`) in `android/app/src/main/res/values/strings.xml`.
3. Put the two **ad unit ids** (`ca-app-pub-xxx/yyy`) in `www/monetize.js` → `REAL`, and set `LIVE = true`.
4. AdMob > Privacy & messaging: create a **GDPR** message (this is the consent popup the app shows).
5. Add `app-ads.txt` to a website listed as your developer site in Play (AdMob shows the line to paste).
6. Never tap your own live ads. Keep testing with test builds.

## 5. Subscription (you, optional, can come in an update)
1. Play Console > Monetize > Subscriptions: create `plus_monthly` (and maybe `plus_yearly`) with prices.
2. https://revenuecat.com (free to start): new project, add the Play app (needs a Google service account, RevenueCat walks you through it), entitlement **`plus`**, attach the products to the **current offering**.
3. Paste the public Google key (`goog_...`) into `www/monetize.js` → `revenueCatKey`. "Remove ads" and "Restore Plus" then appear in the app.

## 6. Go live
Closed test (14 days, 12+ testers) → apply for production → rollout. Each later update: push code, download the new AAB, upload to Play.
