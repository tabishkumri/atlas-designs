// ==========================================================================
// Component: avatar-group (Atlas.extended)
// ==========================================================================
// Avatar group enhancer. The stack works without JavaScript; this adds data-max overflow: members past the limit are hidden and
// replaced by a real-text count ("+3 more members"). Call el.atlasAvatarGroup.update() after adding or removing members.
// <ul class="atlas-avatar-group" aria-label=".." data-atlas-avatar-group data-max="4"> <li>avatar</li> ... </ul>

function init$p(root = document) {
  return enhance('avatar-group', root, '.atlas-avatar-group[data-atlas-avatar-group]', (el) => {
    let more = null;
    let last = null;
    const members = () => [...el.children].filter((li) => li !== more && !li.hasAttribute('data-atlas-avatar-group-more') && !li.querySelector('.atlas-avatar-group__more'));
    function update(source = 'api') {
      const max = parseInt(el.getAttribute('data-max') || '', 10);
      const all = members();
      all.forEach((li) => { li.hidden = false; });
      const hiddenCount = Number.isFinite(max) && max > 0 && all.length > max ? all.length - max : 0;
      if (hiddenCount) all.slice(max).forEach((li) => { li.hidden = true; });
      if (!hiddenCount) { more?.remove(); more = null; }
      else {
        if (!more) {
          more = document.createElement('li');
          more.setAttribute('data-atlas-avatar-group-more', '');
          el.append(more);
        }
        more.innerHTML = '';
        const badge = document.createElement('span');
        badge.className = 'atlas-avatar-group__more';
        badge.append(`+${hiddenCount}`);
        const hint = document.createElement('span');
        hint.className = 'atlas-sr-only';
        hint.textContent = ' ' + label$2(el, 'more', hiddenCount === 1 ? 'more member' : 'more members', { n: hiddenCount });
        badge.append(hint);
        more.append(badge);
        el.append(more); // keep the count last
      }
      const total = all.length;
      if (last !== null && total !== last && source === 'api') {
        announce(label$2(el, 'count', `${total} members`, { n: total }));
      }
      if (last !== total) emit(el, 'change', { total, hidden: hiddenCount, source });
      last = total;
    }
    update('init');
    el.atlasAvatarGroup = { update, get total() { return members().length; }, get hidden() { return members().filter((li) => li.hidden).length; } };
    return () => { delete el.atlasAvatarGroup; };
  });
}

