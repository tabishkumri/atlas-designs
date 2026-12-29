// ==========================================================================
// Component: load-more (pattern enhancer)
// ==========================================================================
// Live progressive-load demo for .atlas-load-more[data-atlas-load-more]: moves the next batch from its
// <template data-atlas-load-more-next> into the list, sets the loading state while it waits, keeps the status
// line announcing progress, focuses the first newly added item, and ends with the exhausted message.
function initLoadMore(root = document) {
  return enhance('load-more', root, '.atlas-load-more[data-atlas-load-more]', (el) => {
    const list = el.querySelector('[data-atlas-load-more-list]');
    const status = el.querySelector('.atlas-load-more__status');
    const btn = el.querySelector('[data-atlas-load-more-button]');
    const tpl = el.querySelector('template[data-atlas-load-more-next]');
    if (!list || !status || !btn || !tpl) return;
    const noun = el.getAttribute('data-noun') || 'items';
    const pageSize = Math.max(1, parseInt(el.getAttribute('data-page-size') || '3', 10) || 3);
    let timer = null;
    let busy = false;
    const remaining = () => tpl.content.querySelectorAll('li').length;
    const total = () => list.querySelectorAll('li').length + remaining();
    function settle() {
      el.removeAttribute('data-state');
      btn.removeAttribute('aria-busy');
      btn.removeAttribute('aria-disabled');
      btn.textContent = 'Load ' + pageSize + ' more';
      busy = false;
      if (!remaining()) {
        el.setAttribute('data-state', 'exhausted');
        btn.hidden = true;
        status.textContent = 'All ' + list.querySelectorAll('li').length + ' ' + noun + ' shown.';
      } else {
        status.textContent = 'Showing ' + list.querySelectorAll('li').length + ' of ' + total() + ' ' + noun;
      }
    }
    function load() {
      if (busy) return;
      if (!remaining()) { settle(); return; }
      busy = true;
      el.setAttribute('data-state', 'loading');
      btn.setAttribute('aria-busy', 'true');
      btn.setAttribute('aria-disabled', 'true');
      btn.textContent = 'Loading';
      status.textContent = 'Loading the next ' + pageSize + ' ' + noun + '…';
      timer = setTimeout(() => {
        timer = null;
        const firstNew = tpl.content.querySelector('li');
        for (let i = 0; i < pageSize && tpl.content.querySelector('li'); i += 1) list.append(tpl.content.querySelector('li'));
        settle();
        const items = list.querySelectorAll('li');
        items.forEach((li) => li.removeAttribute('tabindex'));
        if (firstNew) { firstNew.setAttribute('tabindex', '-1'); firstNew.focus(); }
      }, 300);
    }
    btn.addEventListener('click', load);
    return () => { clearTimeout(timer); btn.removeEventListener('click', load); };
  });
}
