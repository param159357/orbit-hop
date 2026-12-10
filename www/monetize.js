// Orbit Hop money layer: AdMob ads + "Plus" subscription (RevenueCat over Google Play Billing).
// In a normal browser it fakes everything, so the web preview still works.
// Swap the TEST ids below for your real ones before publishing on Google Play.
window.Monetize = (() => {
  const CFG = {
    // Google's official TEST ad units. Safe to click. Replace with your own from AdMob.
    rewardedId: 'ca-app-pub-3940256099942544/5224354917',
    interstitialId: 'ca-app-pub-3940256099942544/1033173712',
    isTesting: true,
    // RevenueCat public Google API key (starts with "goog_"). Empty = subscription shows "coming soon".
    revenueCatKey: '',
    entitlement: 'plus',
    interstitialEvery: 3,
  };
  const C = window.Capacitor;
  const native = !!(C && C.isNativePlatform && C.isNativePlatform());
  const AdMob = native ? C.Plugins.AdMob : null;
  const Purchases = native ? C.Plugins.Purchases : null;
  let plus = false, ready = false, games = 0, rcReady = false;
  try { plus = JSON.parse(localStorage.getItem('oh_plus')) === true; } catch (e) {}
  const save = v => { plus = v; try { localStorage.setItem('oh_plus', JSON.stringify(v)); } catch (e) {} };

  async function init() {
    if (AdMob) {
      try { await AdMob.initialize({ initializeForTesting: CFG.isTesting }); ready = true; preload(); } catch (e) { console.warn('AdMob init', e); }
    }
    if (Purchases && CFG.revenueCatKey) {
      try {
        await Purchases.configure({ apiKey: CFG.revenueCatKey });
        rcReady = true;
        const { customerInfo } = await Purchases.getCustomerInfo();
        save(!!customerInfo.entitlements.active[CFG.entitlement]);
      } catch (e) { console.warn('Purchases init', e); }
    }
  }
  function preload() {
    if (!ready || plus) return;
    AdMob.prepareRewardVideoAd({ adId: CFG.rewardedId, isTesting: CFG.isTesting }).catch(() => {});
    AdMob.prepareInterstitial({ adId: CFG.interstitialId, isTesting: CFG.isTesting }).catch(() => {});
  }
  // fake ad for the browser preview
  let fake = null;
  const fakeAd = (title, text) => new Promise(res => (fake ? fake(title, text, res) : setTimeout(res, 1500)));

  return {
    init,
    isNative: native,
    hasPlus: () => plus,
    canSubscribe: () => !native || rcReady,
    onFakeAd(fn) { fake = fn; },
    // resolves true if the player earned the reward
    async rewarded() {
      if (plus) return true;
      if (!ready) { await fakeAd('Rewarded ad', 'Test rewarded ad. In the Android app a real AdMob ad shows here.'); return true; }
      try { await AdMob.showRewardVideoAd(); return true; } catch (e) { return false; } finally { preload(); }
    },
    // call once per game over; shows an ad every few games
    async gameOver() {
      games++;
      if (plus || games % CFG.interstitialEvery) return;
      if (!ready) return fakeAd('Ad break', 'Test interstitial. Shows every few games in the Android app.');
      try { await AdMob.showInterstitial(); } catch (e) {} finally { preload(); }
    },
    // resolves true if Plus is now active
    async buyPlus() {
      if (!native) { save(true); return true; } // preview only, nothing charged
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
