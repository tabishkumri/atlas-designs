// ==========================================================================
// Shared: helpers for Atlas.data
// ==========================================================================
// Shared helpers for the data group. Not part of the public API.
const isRtl = (el) => getComputedStyle(el).direction === 'rtl';

// Value used for sorting a cell: data-atlas-sort-value wins, then text. Numbers and ISO dates compare naturally.
function cellValue(cell) {
  if (!cell) return '';
  const raw = cell.getAttribute('data-atlas-sort-value') ?? cell.textContent.trim();
  return raw;
}

function makeComparer(lang) {
  const collator = new Intl.Collator(lang || undefined, { numeric: true, sensitivity: 'base' });
  return (a, b) => {
    const na = Number(a), nb = Number(b);
    if (a !== '' && b !== '' && Number.isFinite(na) && Number.isFinite(nb)) return na - nb;
    return collator.compare(a, b);
  };
}

// Message lookup: labels come from data-atlas-label-<key> on the root (or an ancestor), English default here.
// Core has no shared message helper yet; swap this for Atlas.messages when it lands.
function label(el, key, fallback) {
  const attr = `data-atlas-label-${key}`;
  const host = el.closest(`[${attr}]`);
  return host ? host.getAttribute(attr) : fallback;
}

