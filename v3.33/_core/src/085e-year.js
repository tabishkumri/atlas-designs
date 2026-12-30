// ==========================================================================
// Shared helper: the current year (no specification of its own)
// ==========================================================================
// A copyright line reads the calendar at render time rather than the year the build ran in, so a footer
// shipped once does not go stale on 1 January.
//   <p class="atlas-footer__legal">© <span data-atlas-year>2026</span> Atlas. All rights reserved.</p>
// The server may print a year as a fallback; this replaces it with the reader's own year on every init, so
// a page rendered from cache still shows the right one. It exports nothing: it is a fill, not an API.

function initYear(root = document) {
  if (!root || !root.querySelectorAll) return undefined;
  const year = String(new Date().getFullYear());
  root.querySelectorAll('[data-atlas-year]').forEach((el) => {
    if (el.textContent.trim() !== year) el.textContent = year;
  });
  return undefined;
}
