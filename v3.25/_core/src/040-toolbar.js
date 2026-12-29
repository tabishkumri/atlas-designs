// ==========================================================================
// Component: toolbar (Atlas.overlays)
// ==========================================================================
// Toolbar (APG): one tab stop, arrow keys move between controls. Left/Right flip in RTL; vertical uses Up/Down.

const TEXTUAL = 'input:not([type="button"]):not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="reset"]), textarea, select';

const init$H = enhancer('.atlas-toolbar[role="toolbar"]', (root) => {
  const d = disposer();
  const items = () => [...root.querySelectorAll(`${FOCUSABLE}, [tabindex="-1"]`)].filter((el) => el.closest('.atlas-toolbar') === root && !hasHook(el, 'roving-off') && !el.disabled && isVisible(el));
  const vertical = () => root.getAttribute('aria-orientation') === 'vertical';
  let active = items().find((i) => i.getAttribute('tabindex') === '0') || items()[0];
  roving(items(), active);

  d.listen(root, 'focusin', (e) => { const t = items().find((i) => i === e.target || i.contains(e.target)); if (t) { active = t; roving(items(), t); } });
  d.listen(root, 'keydown', (e) => {
    const list = items(); const i = list.indexOf(e.target);
    if (i < 0) return;
    if (e.target.matches(TEXTUAL)) return; // arrow keys belong to text editing
    const { next, prev } = inlineKeys(root);
    const nextKey = vertical() ? 'ArrowDown' : next; const prevKey = vertical() ? 'ArrowUp' : prev;
    let t = null;
    if (e.key === nextKey) t = list[(i + 1) % list.length];
    else if (e.key === prevKey) t = list[(i - 1 + list.length) % list.length];
    else if (e.key === 'Home') t = list[0];
    else if (e.key === 'End') t = list[list.length - 1];
    if (!t) return;
    e.preventDefault(); roving(list, t); t.focus();
  });
  return d.run;
});

