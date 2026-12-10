# Orbit Hop

A one-tap endless space game. Tap to launch your comet from one spinning planet to the next.
It never ends and gets harder as your score climbs.

## What's inside

| Path | What it is |
|---|---|
| `www/index.html` | The whole game (HTML + JavaScript canvas) |
| `www/monetize.js` | Ads (AdMob) and the "Plus" no-ads subscription (RevenueCat + Google Play Billing). All ids live at the top of this file. |
| `android/` | The Android app project made by Capacitor |
| `.github/workflows/android.yml` | Builds an installable APK on GitHub automatically |

## How it makes money

- **Rewarded ad**: "Watch ad to continue" after losing (once per run).
- **Interstitial ad**: a short ad every 3 game overs.
- **Orbit Hop Plus**: a subscription that removes all ads and makes continues free.

Right now everything uses **Google's official test ad ids**, so nothing real is shown or paid.

## Try it

- In a browser: open `www/index.html`, or run `npm run serve`.
- On Android: push to GitHub, open the **Actions** tab, open the latest "Build Android APK" run and download `orbit-hop-debug-apk`. Unzip it and install `app-debug.apk` on your phone (allow "install unknown apps").
- With Android Studio: `npm install`, `npx cap sync android`, `npx cap open android`, press Run. (Capacitor 9 needs Node 24+.)

## Going live (later)

1. **AdMob** (admob.google.com): create the app and two ad units (Rewarded, Interstitial).
   - Put the *app id* (`ca-app-pub-...~...`) in `android/app/src/main/res/values/strings.xml` (`admob_app_id`).
   - Put the *ad unit ids* (`ca-app-pub-.../...`) in `www/monetize.js` and set `isTesting: false`.
2. **Google Play Console** ($25 one-time): create the app, add a subscription product (e.g. `plus_monthly`).
3. **RevenueCat** (free to start): connect your Play app, create an entitlement called `plus`, put the product in the current offering, and paste the public Google key (`goog_...`) into `revenueCatKey` in `www/monetize.js`.
4. Build a signed release (Android Studio: Build > Generate Signed App Bundle) and upload the `.aab` to Play Console.
5. Add a privacy policy URL and fill in the Data safety form (AdMob collects device ids).

Never click your own real ads; AdMob can ban the account. Use test ads while developing.
