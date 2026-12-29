// ==========================================================================
// Component: tag (Atlas.data)
// ==========================================================================
// Atlas tag: removable tags. Click on .atlas-tag__remove removes the tag, announces, and moves focus to a sensible neighbour.

const ready$5 = new WeakSet();

function init$D(root = document) {
  const cleanups = [];
  const targets = new Set();
  root.querySelectorAll('.atlas-tag-group').forEach((group) => targets.add(group));
  if (root.nodeType === 1 && root.matches?.('.atlas-tag-group')) targets.add(root);
  targets.forEach((group) => {
    if (ready$5.has(group)) return;
    ready$5.add(group);
    group.setAttribute('data-atlas-ready', '');
    const onClick = (event) => {
      const button = event.target.closest('.atlas-tag__remove');
      if (!button || !group.contains(button)) return;
      const tag = button.closest('.atlas-tag');
      const item = tag.closest('li') || tag;
      const text = tag.querySelector('.atlas-tag__label')?.textContent.trim() ?? '';
      const siblings = [...group.querySelectorAll('.atlas-tag__remove')];
      const next = siblings[siblings.indexOf(button) + 1] || siblings[siblings.indexOf(button) - 1];
      const detail = { value: tag.getAttribute('data-atlas-value') ?? text, item: tag, source: 'tag' };
      if (emit(tag, 'beforedismiss', detail, { cancelable: true }).defaultPrevented) return;
      emit(tag, 'dismiss', detail); // same element as beforedismiss; bubbles to the group, fires before the node leaves the DOM
      item.remove();
      announce(`${text} ${label(group, 'removed', 'removed')}`);
      // Focus must land somewhere: next remove button, else the group itself (made programmatically focusable).
      if (next) next.focus();
      else { if (!group.hasAttribute('tabindex')) group.setAttribute('tabindex', '-1'); group.focus(); }
    };
    group.addEventListener('click', onClick);
    cleanups.push(() => { group.removeEventListener('click', onClick); ready$5.delete(group); group.removeAttribute('data-atlas-ready'); });
  });
  return () => cleanups.forEach((fn) => fn());
}

