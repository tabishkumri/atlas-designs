// ==========================================================================
// Component: filter-pills (Atlas.extended)
// ==========================================================================
// Filter pills: one pressed button in a row (single select). Counts stay in the button label.
// <div class="atlas-filter-pills" data-atlas-filter-pills role="group" aria-label="Filter by category">
//   <button type="button" class="atlas-filter-pill" aria-pressed="true" data-atlas-value="all">All (8)</button> ...
// </div>
// Selecting a pill sets aria-pressed on every pill, announces the change and emits atlas:change.

function initFilterPills(root = document) {
  return enhance('filter-pills', root, '.atlas-filter-pills', (el) => {
    const pills = () => [...el.querySelectorAll('.atlas-filter-pill')];
    if (!pills().length) return undefined;
    const valueOf = (pill) => hook$1(pill, 'value') ?? pill.textContent.trim();
    const disabled = (pill) => pill.disabled || pill.getAttribute('aria-disabled') === 'true';
    const current = () => pills().find((p) => p.getAttribute('aria-pressed') === 'true');

    function select(pill, source = 'action', silent = false) {
      if (!pill || disabled(pill) || current() === pill) return false;
      pills().forEach((p) => p.setAttribute('aria-pressed', String(p === pill)));
      if (!silent) {
        const name = pill.textContent.trim();
        announce(label$2(el, 'selected', 'Showing {name}', { name }));
        emit(el, 'change', { value: valueOf(pill), label: name, pill, source });
      }
      return true;
    }

    pills().forEach((p) => { if (!p.hasAttribute('aria-pressed')) p.setAttribute('aria-pressed', 'false'); });
    if (!current()) {
      const first = pills().find((p) => !disabled(p));
      if (first) first.setAttribute('aria-pressed', 'true');
    }

    const onClick = (e) => {
      const pill = e.target.closest('.atlas-filter-pill');
      if (!pill || pill.closest('.atlas-filter-pills') !== el) return;
      select(pill, e.detail === 0 ? 'keyboard' : 'pointer');
    };
    el.addEventListener('click', onClick);
    el.atlasFilterPills = {
      select(value) { const pill = pills().find((p) => valueOf(p) === String(value)); return pill ? select(pill, 'api') : false; },
      get value() { const p = current(); return p ? valueOf(p) : null; },
    };
    return () => {
      el.removeEventListener('click', onClick);
      delete el.atlasFilterPills;
    };
  });
}
