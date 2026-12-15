// Revoked unlock codes: the code id of each (payload bytes 6-15 as 20 lowercase hex characters, as
// the issuer reports it). A code on this list is refused when it is entered and opens nothing at the
// next visit. Offline: this file ships with the site, nothing is fetched.
//
// Keep it in step with Bazibo's list (MWest2020/bazibo web/js/revoked.js): one code opens both, so a
// code revoked there is revoked here too, in a PR of its own in this repo (docs/design.md).
export const REVOKED = Object.freeze([
  // 'a1b2c3d4e5f60718293a', // 2026-12-01: shared on a forum
]);
