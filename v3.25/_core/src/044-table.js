// ==========================================================================
// Component: table (Atlas.data)
// ==========================================================================
// Atlas table: progressive sorting for <table class="atlas-table"> with <button class="atlas-table__sort"> in <th>.
// Works without JS (server-side sort links/buttons). data-atlas-sort="manual" on the table only emits the event and flips aria-sort.

const ready$6 = new WeakSet();

function init$E(root = document) {
  const cleanups = [];
  root.querySelectorAll('.atlas-table').forEach((table) => {
    if (ready$6.has(table) || !table.querySelector('.atlas-table__sort')) return;
    ready$6.add(table);
    table.setAttribute('data-atlas-ready', '');
    const onClick = (event) => {
      const button = event.target.closest('.atlas-table__sort');
      if (!button || !table.contains(button)) return;
      const th = button.closest('th');
      const current = th.getAttribute('aria-sort');
      const direction = current === 'ascending' ? 'descending' : 'ascending';
      table.querySelectorAll('thead th[aria-sort]').forEach((other) => { if (other !== th) other.removeAttribute('aria-sort'); });
      th.setAttribute('aria-sort', direction);
      const index = [...th.parentElement.children].indexOf(th);
      const key = th.getAttribute('data-atlas-key') || String(index);
      if (table.getAttribute('data-atlas-sort') !== 'manual') sortRows(table, index, direction);
      emit(table, 'sort', { key, direction, source: 'table' });
      const name = button.textContent.trim();
      announce(`${label(table, 'sorted', 'Sorted by')} ${name}, ${direction}`);
    };
    table.addEventListener('click', onClick);
    cleanups.push(() => { table.removeEventListener('click', onClick); ready$6.delete(table); table.removeAttribute('data-atlas-ready'); });
  });
  return () => cleanups.forEach((fn) => fn());
}

function sortRows(table, index, direction) {
  const body = table.tBodies[0];
  if (!body) return;
  const compare = makeComparer(table.closest('[lang]')?.lang);
  const sign = direction === 'ascending' ? 1 : -1;
  const rows = [...body.rows];
  rows.sort((a, b) => sign * compare(cellValue(a.cells[index]), cellValue(b.cells[index])));
  body.append(...rows);
}

