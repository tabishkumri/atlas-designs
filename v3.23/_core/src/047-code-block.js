// ==========================================================================
// Component: code-block (Atlas.data)
// ==========================================================================
// Atlas code-block: copy button. Button name stays static ("Copy code"); the result is announced and shown in the status slot.

const ready$3 = new WeakSet();

function init$B(root = document) {
  const cleanups = [];
  const targets = new Set(root.querySelectorAll('.atlas-code-block'));
  if (root.nodeType === 1 && root.matches?.('.atlas-code-block')) targets.add(root);
  targets.forEach((block) => {
    if (ready$3.has(block)) return;
    ready$3.add(block);
    block.setAttribute('data-atlas-ready', '');
    const onClick = async (event) => {
      const button = event.target.closest('.atlas-code-block__copy');
      if (!button || !block.contains(button)) return;
      const code = block.querySelector('.atlas-code-block__pre code, .atlas-code-block__pre');
      const text = code ? code.textContent : '';
      const status = block.querySelector('.atlas-code-block__status');
      let ok = true;
      try { await navigator.clipboard.writeText(text); } catch { ok = fallbackCopy(text); }
      const message = ok ? label(block, 'copied', 'Copied') : label(block, 'copy-failed', 'Copy failed');
      if (status) { status.textContent = message; clearTimeout(block._atlasCopyTimer); block._atlasCopyTimer = setTimeout(() => { status.textContent = ''; }, 2000); }
      announce(message);
      if (ok) emit(block, 'copy', { length: text.length, source: 'code-block' }); // the copied text itself is not exposed
    };
    block.addEventListener('click', onClick);
    cleanups.push(() => { block.removeEventListener('click', onClick); ready$3.delete(block); block.removeAttribute('data-atlas-ready'); });
  });
  return () => cleanups.forEach((fn) => fn());
}

function fallbackCopy(text) {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.className = 'atlas-sr-only';
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  area.remove();
  return ok;
}

