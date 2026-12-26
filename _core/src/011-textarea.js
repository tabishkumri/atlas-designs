// ==========================================================================
// Component: textarea (Atlas.forms)
// ==========================================================================
// textarea: character counter. Visible count updates per key (aria-hidden); screen readers hear thresholds only.
// data-max is a soft limit: from the first input the script sets aria-invalid when the count passes it and clears it
// when the count comes back. An author's own aria-invalid survives init, and the error message stays theirs to write.

const THRESHOLDS = [0.8, 0.9, 1];

function init$15(root = document) {
  return enhance('textarea', root, '.atlas-textarea', (ta) => {
    const field = ta.closest('.atlas-field');
    const counter = field && field.querySelector('.atlas-field__counter');
    const max = Number(ta.getAttribute('maxlength') || ta.getAttribute('data-max') || 0);
    if (!counter || !max) return;
    const soft = !ta.hasAttribute('maxlength');
    let said = -1;
    let over = null; // the soft limit's own state; the author's aria-invalid is never touched at init
    const render = (silent) => {
      const n = ta.value.length;
      counter.textContent = `${n} / ${max}`;
      counter.setAttribute('aria-hidden', 'true');
      counter.dataset.state = n > max ? 'over' : n === max ? 'limit' : 'ok';
      // data-max is a soft limit: only the script's own over state changes aria-invalid, and the error text stays the author's.
      if (soft) {
        const nowOver = n > max;
        if (nowOver !== over) {
          over = nowOver;
          ta.setAttribute('aria-invalid', nowOver ? 'true' : 'false');
        }
      }
      const level = THRESHOLDS.reduce((acc, t, i) => (n >= max * t ? i : acc), -1);
      if (level > said && silent !== true) announce(label$2(ta, 'remaining', '{n} characters remaining', { n: Math.max(max - n, 0) }));
      said = level;
    };
    const onInput = () => render();
    ta.addEventListener('input', onInput);
    render(true); // initial value is not announced
    return () => ta.removeEventListener('input', onInput);
  });
}

