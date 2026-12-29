// ==========================================================================
// Helper: id
// ==========================================================================
// Unique, stable-per-page ids for aria-labelledby, aria-controls and friends.
let n = 0;
const uid = (prefix = 'atlas') => `${prefix}-${++n}`;

