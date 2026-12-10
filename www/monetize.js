// Orbit Hop money layer: AdMob ads (with Google consent popup) + "Plus" no-ads subscription
// (RevenueCat on top of Google Play Billing). In a normal browser it fakes ads so the web preview works.
//
// GOING LIVE: fill in REAL below, then set LIVE = true. Also put your AdMob *app* id in
// android/app/src/main/res/values/strings.xml (admob_app_id).
window.Monetize = (() => {
  const LIVE = false;
  const TEST = { // Google's official test ad units: always safe to tap
    rewardedId: 'ca-app-pub-3940256099942544/5224354917',
    interstitialId: 'ca-app-pub-3940256099942544/1033173712',
  };
  const REAL = { // from admob.google.com > Apps > Orbit Hop > Ad units
    rewardedId: '',
    interstitialId: '',
  };
  const CFG = {
    ...(LIVE && REAL.rewardedId ? REAL : TEST),
    isTesting: !(LIVE && REAL.rewardedId),
    revenueCatKey: '',        // RevenueCat public Google key, starts with "goog_". Empty = Plus hidden in the app.
    entitlement: 'plus',      // RevenueCat entitlement id
    interstitialEvery: 3,     // one ad break every N game overs
    firstInterstitialAfter: 4 // no ad breaks in a player's first few games
  };
  const C = window.Capacitor;
  const native = !!(C && C.isNativePlatform && C.isNativePlatform());
  const AdMob = native ? C.Plugins.AdMob : null;
  const Purchases = native ? C.Plugins.Purchases : null;
  let plus = false, ready = false, games = 0, rcReady = false, privacyNeeded = false;
  let rewardedLoaded = false, interstitialLoaded = false;
  try { plus = JSON.parse(localStorage.getItem('oh_plus')) === true; } catch (e) {}
  const save = v => { plus = v; try { localStorage.setItem('oh_plus', JSON.stringify(v)); } catch (e) {} };

  async function consent() {
    // Google UMP: shows the GDPR/UK consent form only where the law needs it.
    try {
      let info = await AdMob.requestConsentInfo();
      if (info.isConsentFormAvailable && info.status === 'REQUIRED') info = await AdMob.showConsentForm();
      privacyNeeded = info.privacyOptionsRequirementStatus === 'REQUIRED';
      return info.canRequestAds !== false;
    } catch (e) { console.warn('consent', e); return true; }
  }
  async function init() {
    if (Purchases && CFG.revenueCatKey) {
      try {
        await Purchases.configure({ apiKey: CFG.revenueCatKey });
        rcReady = true;
        const { customerInfo } = await Purchases.getCustomerInfo();
        save(!!customerInfo.entitlements.active[CFG.entitlement]);
      } catch (e) { console.warn('Purchases init', e); }
    } else if (native) {
      save(false); // no store configured: never trust a leftover local flag
    }
    if (AdMob) {
      const ok = await consent();
      if (!ok) return;
      try {
        await AdMob.initialize({ initializeForTesting: CFG.isTesting, maxAdContentRating: 'ParentalGuidance' });
        ready = true;
        preload();
      } catch (e) { console.warn('AdMob init', e); }
    }
  }
  function preload() {
    if (!ready || plus) return;
    if (!rewardedLoaded) AdMob.prepareRewardVideoAd({ adId: CFG.rewardedId, isTesting: CFG.isTesting }).then(() => { rewardedLoaded = true; }).catch(() => {});
    if (!interstitialLoaded) AdMob.prepareInterstitial({ adId: CFG.interstitialId, isTesting: CFG.isTesting }).then(() => { interstitialLoaded = true; }).catch(() => {});
  }
  let fake = null;
  const fakeAd = (title, text) => new Promise(res => (fake ? fake(title, text, res) : setTimeout(res, 1500)));

  return {
    init,
    isNative: native,
    hasPlus: () => plus,
    canSubscribe: () => !native || rcReady,
    privacyOptionsNeeded: () => privacyNeeded,
    showPrivacyOptions: () => AdMob ? AdMob.showPrivacyOptionsForm().catch(() => {}) : Promise.resolve(),
    onFakeAd(fn) { fake = fn; },
    // resolves true if the player earned the reward
    async rewarded() {
      if (plus) return true;
      if (!native) { await fakeAd('Rewarded ad', 'Sample ad. In the app a real video ad plays here.'); return true; }
      if (!ready || !rewardedLoaded) { preload(); return true; } // no ad available: be generous, let them continue
      rewardedLoaded = false;
      try { const r = await AdMob.showRewardVideoAd(); return !!r; } catch (e) { return true; } finally { preload(); }
    },
    // call once per game over; shows an ad every few games
    async gameOver() {
      games++;
      if (plus || games < CFG.firstInterstitialAfter || games % CFG.interstitialEvery) return;
      if (!native) return fakeAd('Ad break', 'Sample ad break. Shows every few games in the app.');
      if (!ready || !interstitialLoaded) { preload(); return; }
      interstitialLoaded = false;
      try { await AdMob.showInterstitial(); } catch (e) {} finally { preload(); }
    },
    // resolves true if Plus is now active
    async buyPlus() {
      if (!native) { save(true); return true; } // web preview only, nothing charged
      if (!rcReady) return false;
      try {
        const offerings = await Purchases.getOfferings();
        const pkg = offerings.current && offerings.current.availablePackages[0];
        if (!pkg) return false;
        const { customerInfo } = await Purchases.purchasePackage({ aPackage: pkg });
        save(!!customerInfo.entitlements.active[CFG.entitlement]);
      } catch (e) { console.warn('purchase', e); }
      return plus;
    },
    async restore() {
      if (!rcReady) return plus;
      try { const { customerInfo } = await Purchases.restorePurchases(); save(!!customerInfo.entitlements.active[CFG.entitlement]); } catch (e) {}
      return plus;
    },
  };
})();
