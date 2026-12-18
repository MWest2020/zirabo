// The in-app purchase in the apps: Google Play in the Android app (docs/how-to/android.md), Apple's
// In-App Purchase in the iOS app (docs/how-to/ios.md). It wraps the open-source cordova-plugin-purchase
// (MIT), which talks to Google Play Billing and to StoreKit; the same adapter as Bazibo's
// (MWest2020/bazibo web/js/billing-native.js), for Cortibo's own product, with the same id in both
// stores. There is no receipt server: the store's purchase record on the device is the truth. Nothing here makes a
// network request of its own; the plugin's JS is injected by the app, so on the website this file
// finds no plugin (and is never started: platform.js only starts it in store mode, which is the app).

/** The non-consumable in-app product: Play Console (Monetise › Products › In-app products) and App Store Connect (In-App Purchases). */
export const PRODUCT_ID = 'full_unlock';

/** How long a start may take before it counts as "no store" (the plugin waits 8 s for itself). */
export const START_TIMEOUT_MS = 15000;

function pluginReady(win, timeoutMs = 8000) {
  return new Promise((resolve) => {
    if (win.CdvPurchase?.store) return resolve(true);
    const timer = setTimeout(() => resolve(!!win.CdvPurchase?.store), timeoutMs);
    win.document?.addEventListener(
      'deviceready',
      () => {
        clearTimeout(timer);
        resolve(!!win.CdvPurchase?.store);
      },
      { once: true },
    );
  });
}

/**
 * The store's own proof of the purchase, for the issuer's store-claim (devices.js claimBody), from the
 * plugin's local receipts: on Google Play the purchase token (a Google Play transaction's purchaseId
 * is its purchaseToken), on the App Store the original transaction id (the issuer has no Apple claim
 * for Cortibo yet: devices.js APPLE is empty, so it is never sent). Null when the store has no such purchase here.
 */
export function purchaseProof(store, C, platform, productId = PRODUCT_ID) {
  const product = store?.get?.(productId, platform);
  let tx = null;
  try {
    tx = product ? store.findInLocalReceipts?.(product) : null;
  } catch {
    tx = null;
  }
  if (!tx) {
    // older receipts: look through them for this product
    for (const receipt of store?.localReceipts ?? []) {
      if (receipt?.platform && receipt.platform !== platform) continue;
      tx = (receipt?.transactions ?? []).find((t) => (t?.products ?? []).some((p) => p?.id === productId)) ?? null;
      if (tx) break;
    }
  }
  if (!tx) return null;
  const s = (v) => (typeof v === 'string' && v ? v : null);
  if (platform === C?.Platform?.GOOGLE_PLAY) {
    const token = s(tx.purchaseId) ?? s(tx.nativePurchase?.purchaseToken) ?? s(tx.parentReceipt?.purchaseToken);
    return token ? { store: 'play', token } : null;
  }
  if (platform === C?.Platform?.APPLE_APPSTORE) {
    const id = s(tx.originalTransactionId) ?? s(tx.transactionId);
    return id ? { store: 'apple', transaction: id } : null;
  }
  return null;
}

/**
 * The adapter: { start(), buy(), restore(), price(), proof(), onOwnedChange(fn) }.
 *   proof resolves purchaseProof's answer once the store has started, or null.
 *   start/restore resolve { ok, owned?, reason? }; buy resolves { ok, owned?, pending?, reason? }.
 *   reason: 'no-plugin' | 'error' | 'no-product' | 'timeout' (no store to buy from here: a profile
 *   without Google Play, offline), 'cancelled', 'failed' (the store refused this order).
 */
/** After Google Play took an order, how long to wait for the purchase to arrive before calling it pending. */
export const ORDER_WAIT_MS = 8000;

export function createNativeBilling(win = globalThis.window, { timeoutMs = START_TIMEOUT_MS, pluginWaitMs = 8000, orderWaitMs = ORDER_WAIT_MS } = {}) {
  const listeners = [];
  let C = null;
  let store = null;
  let platform = null;
  let ready = false;
  let starting = null;
  let initialized = false;

  const owned = () => !!store?.owned({ id: PRODUCT_ID, platform });
  const product = () => store?.get(PRODUCT_ID, platform);
  // only after initialize() finished, so a half-loaded store never relocks a paid device
  const emit = () => {
    if (!ready) return;
    const o = owned();
    for (const fn of listeners) fn(o);
  };
  // a start that never answers must not leave the player on "Even geduld" forever
  const settle = (p) => {
    let timer;
    const late = new Promise((done) => (timer = setTimeout(() => done({ ok: false, reason: 'timeout' }), timeoutMs)));
    return Promise.race([p, late]).finally(() => clearTimeout(timer));
  };

  function start() {
    if (starting) return starting;
    starting = (async () => {
      if (!(await pluginReady(win, pluginWaitMs))) {
        starting = null;
        return { ok: false, reason: 'no-plugin' };
      }
      let errors = [];
      if (!initialized) {
        C = win.CdvPurchase;
        store = C.store;
        store.verbosity = C.LogLevel.WARNING;
        const ios = win.Capacitor?.getPlatform?.() === 'ios';
        platform = ios ? C.Platform.APPLE_APPSTORE : C.Platform.GOOGLE_PLAY;
        store.register([{ id: PRODUCT_ID, type: C.ProductType.NON_CONSUMABLE, platform }]);
        store
          .when()
          // No receipt server: deliver on the device, then finish (on Google Play this acknowledges
          // the purchase, which must happen within three days or Google refunds it; on the App Store
          // it finishes the StoreKit transaction).
          .approved((t) => t.finish())
          .finished(emit)
          .receiptUpdated(emit);
        // the plugin sets up once only; a later try asks the store again with update()
        initialized = true;
        try {
          // the App Store without the app receipt: StoreKit's own transactions say what is owned
          // (as Bazibo's iOS app does), so the plugin never asks the player to sign in at start
          errors = await store.initialize([ios ? { platform, options: { needAppReceipt: false } } : platform]);
        } catch {
          errors = [{ code: 'threw' }];
        }
      } else {
        try {
          await store.update?.();
        } catch {
          /* still no store: answered below */
        }
      }
      // no product and nothing owned: no store to buy from here; ask again on the next buy or restore
      if (!product() && !owned()) {
        starting = null;
        return { ok: false, reason: errors?.length ? 'error' : 'no-product' };
      }
      ready = true;
      // also when this start answers after a caller gave up waiting (settle): the listeners hear it
      emit();
      return { ok: true, owned: owned() };
    })();
    return starting;
  }

  // the order's answer comes before the purchase itself (approved, then finished): wait for it a moment
  async function arrived() {
    for (let waited = 0; waited < orderWaitMs && !owned(); waited += 250) await new Promise((r) => setTimeout(r, 250));
    return owned();
  }

  return {
    start: () => settle(start()),
    async buy() {
      const s = await settle(start());
      if (!s.ok) return s;
      // what Google Play says now, not what it said at the start (a refund since then)
      if (owned()) return { ok: true, owned: true };
      const offer = product()?.getOffer();
      if (!offer) return { ok: false, reason: 'no-product' };
      const err = await store.order(offer);
      if (err) return { ok: false, reason: err.code === C.ErrorCode.PAYMENT_CANCELLED ? 'cancelled' : 'failed' };
      const o = await arrived();
      // a payment that is still on its way (a slow payment method): open once Google Play says so
      // (onOwnedChange; the shell shows it in the open dialog)
      return { ok: true, owned: o, pending: !o };
    },
    async restore() {
      const s = await settle(start());
      if (!s.ok) return s;
      const err = await store.restorePurchases();
      // the App Store asks to sign in first: cancelling that is not a failure
      if (err) return { ok: false, reason: err.code === C.ErrorCode.PAYMENT_CANCELLED && platform === C.Platform.APPLE_APPSTORE ? 'cancelled' : 'failed' };
      // StoreKit hands the restored purchase over a moment after it answered: a restore that finds
      // nothing relocks (platform.js), so the App Store gets the same short wait as an order
      return { ok: true, owned: platform === C.Platform.APPLE_APPSTORE ? await arrived() : owned() };
    },
    price() {
      return product()?.pricing?.price || '';
    },
    async proof() {
      const s = await settle(start());
      if (!s.ok || !owned()) return null;
      return purchaseProof(store, C, platform);
    },
    onOwnedChange(fn) {
      listeners.push(fn);
    },
  };
}
