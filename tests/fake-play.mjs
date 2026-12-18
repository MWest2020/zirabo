// A stand-in for the Android app in tests: Capacitor's bridge (an Android app) and a fake
// cordova-plugin-purchase store (window.CdvPurchase) that answers like Google Play. Self-contained, so
// Playwright can run it in the page (page.addInitScript(installFakeApp, options)).
//
// options: { play: false } no store at all (a profile without Google Play);
//          { product: false } the store answers but has no product (offline);
//          { owned: true } the account owns the product; { order: 'ok' | 'cancel' | 'fail' | 'pending' };
//          { price: '€ 1,00' }; { arriveMs: 300 } how long after the order the purchase arrives;
//          { token: '…' } the purchase token the store-claim sends;
//          { restore: 'cancel' } the restore's sign-in is cancelled;
//          { platform: 'ios' } the iOS app (the App Store): like StoreKit without a receipt server, a
//          start never reports an earlier purchase (only an order or a restore does).
export function installFakeApp(options = {}, win = globalThis.window) {
  const o = { play: true, product: true, owned: false, order: 'ok', price: '€ 1,00', ...options };
  // what the account owns survives a reload (sessionStorage), as it would at Google Play
  let saved = null;
  try {
    saved = JSON.parse(win.sessionStorage?.getItem('__fakePlay') || 'null');
  } catch {
    saved = null;
  }
  const shared = (win.__fakePlay = saved || { owned: o.owned, orders: 0, restores: 0 });
  if ('owned' in options) shared.owned = options.owned;
  const save = () => {
    try {
      win.sessionStorage?.setItem('__fakePlay', JSON.stringify(shared));
    } catch {
      /* no storage: one page only */
    }
  };
  save();
  win.Capacitor = {
    isNativePlatform: () => true,
    getPlatform: () => o.platform ?? 'android',
    Plugins: {},
  };
  // cordova's deviceready is sticky: a listener added after it fired is called at once
  const doc = win.document;
  if (doc && !doc.__fakeDeviceReady) {
    doc.__fakeDeviceReady = true;
    const add = doc.addEventListener.bind(doc);
    doc.addEventListener = (type, fn, opts) => (type === 'deviceready' ? setTimeout(() => fn(new Event('deviceready')), 0) : add(type, fn, opts));
  }
  if (!o.play) return;
  const handlers = { approved: [], finished: [], receiptUpdated: [] };
  const fire = (name, x) => handlers[name].forEach((fn) => fn(x));
  let ready = false;
  const product = {
    id: 'full_unlock',
    pricing: { price: o.price },
    getOffer: () => ({ id: 'full_unlock' }),
  };
  const store = {
    verbosity: 0,
    register(list) {
      shared.registered = list;
    },
    when() {
      const chain = {
        approved: (fn) => (handlers.approved.push(fn), chain),
        finished: (fn) => (handlers.finished.push(fn), chain),
        receiptUpdated: (fn) => (handlers.receiptUpdated.push(fn), chain),
      };
      return chain;
    },
    async initialize(platforms) {
      shared.initialized = platforms;
      ready = true;
      // StoreKit hands over an earlier purchase only through a restore (or a new order)
      if (o.platform === 'ios') shared.known = false;
      return [];
    },
    async update() {},
    owned: ({ id }) => ready && id === 'full_unlock' && shared.owned === true && shared.known !== false,
    get: (id) => (ready && o.product && id === 'full_unlock' ? product : undefined),
    async order() {
      shared.orders += 1;
      save();
      if (o.order === 'cancel') return { code: 6777006 };
      if (o.order === 'fail') return { code: 6777001 };
      if (o.order === 'pending') return undefined;
      // like Google Play: the order answers first, the purchase arrives a moment later
      setTimeout(() => {
        shared.owned = true;
        shared.known = true;
        save();
        fire('approved', { finish: () => fire('finished', {}) });
      }, o.arriveMs ?? 300);
      return undefined;
    },
    // the purchase on this device, as the plugin's local receipts give it (a Google Play
    // transaction's purchaseId is its purchaseToken): the store-claim's proof
    localReceipts: [],
    findInLocalReceipts: (p) => (ready && shared.owned === true && p?.id === 'full_unlock'
      ? { purchaseId: o.token ?? 'fake-purchase-token', products: [{ id: 'full_unlock' }] } : undefined),
    async restorePurchases() {
      shared.restores += 1;
      if (o.restore === 'cancel') return { code: 6777006 }; // the sign-in the App Store asks for, cancelled
      if (shared.owned) shared.known = true;
      save();
      return undefined;
    },
  };
  win.CdvPurchase = {
    store,
    LogLevel: { WARNING: 2 },
    Platform: { GOOGLE_PLAY: 'android-playstore', APPLE_APPSTORE: 'ios-appstore' },
    ProductType: { NON_CONSUMABLE: 'non consumable' },
    ErrorCode: { PAYMENT_CANCELLED: 6777006 },
  };
}
