// ==========================================================================
// Component: notification-row (Atlas.extended)
// ==========================================================================
// notification-row: one row is the markup's business; this only keeps the list's unread count true. The count
// lives in the list, not in the rows, so a screen reader hears "2 unread" once and then the rows themselves.
//   <div class="atlas-notification-list" data-atlas-notification-list>
//     <p class="atlas-notification-list__count" role="status">2 unread</p>
//     <ul class="atlas-notification-list__items" aria-label="Notifications"> …rows… </ul>
//   </div>
// A row is unread while it carries data-unread="true"; the app flips that attribute and the count follows.

function initNotificationList(root = document) {
  return enhance('notification-row', root, '.atlas-notification-list[data-atlas-notification-list]', (el) => {
    const items = el.querySelector('.atlas-notification-list__items');
    if (!items) return undefined;
    const countEl = el.querySelector('.atlas-notification-list__count');
    const rows = () => [...items.querySelectorAll('.atlas-notification-row')];
    let last = null;
    function sync(source = 'init') {
      const unread = rows().filter((row) => row.getAttribute('data-unread') === 'true').length;
      const text = unread === 0
        ? label$2(el, 'all-read', 'All read')
        : unread === 1 ? label$2(el, 'unread-one', '1 unread') : label$2(el, 'unread-many', '{n} unread', { n: unread });
      if (countEl) countEl.textContent = text;
      // The rows are the accessible list; a count in the list's own name would be read twice.
      if (source !== 'init' && last !== null && unread !== last) emit(el, 'change', { unread, total: rows().length });
      last = unread;
    }
    sync('init');
    const mo = new MutationObserver((records) => {
      const attributeOnly = records.every((r) => r.type === 'attributes');
      sync(attributeOnly ? 'attribute' : 'structure');
    });
    mo.observe(items, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-unread'] });
    return () => mo.disconnect();
  });
}
