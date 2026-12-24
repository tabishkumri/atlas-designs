// ==========================================================================
// Component: file-upload (Atlas.forms)
// ==========================================================================
// file-upload: real <input type=file> stays the primary control. Drag and drop is additive (2.5.7).
// Validates size/type/count, lists files with remove buttons, announces changes politely.
// Labels: data-atlas-label-type-rejected, -too-large, -too-many-one, -too-many-other, -remove, -removed, -selected-one, -selected-other.

function matchesAccept(file, accept) {
  if (!accept) return true;
  return accept.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean).some((rule) => {
    if (rule.startsWith('.')) return file.name.toLowerCase().endsWith(rule);
    if (rule.endsWith('/*')) return file.type.toLowerCase().startsWith(rule.slice(0, -1));
    return file.type.toLowerCase() === rule;
  });
}

function init$$(root = document) {
  return enhance('file-upload', root, '.atlas-file-upload', (host) => {
    const input = host.querySelector('input[type="file"]');
    if (!input) return;
    const zone = host.querySelector('.atlas-file-upload__zone');
    let list = host.querySelector('.atlas-file-upload__list');
    if (!list) {
      list = document.createElement('ul');
      list.className = 'atlas-file-upload__list';
      list.setAttribute('role', 'list');
      host.appendChild(list);
    }
    const maxSize = Number(hook$1(host, 'max-size') || 0); // bytes
    const maxFiles = Number(hook$1(host, 'max-files') || 0);
    const size = (n) => {
      const unit = n >= 1048576 ? 'megabyte' : n >= 1024 ? 'kilobyte' : 'byte';
      const value = n >= 1048576 ? n / 1048576 : n >= 1024 ? n / 1024 : n;
      return new Intl.NumberFormat(lang(host), { style: 'unit', unit, unitDisplay: unit === 'byte' ? 'long' : 'short', maximumFractionDigits: 1 }).format(value);
    };
    // A row shows the file's type label beside its name: the extension when it has one, else the MIME subtype.
    const typeOf = (file) => {
      const dot = file.name.lastIndexOf('.');
      const ext = dot > 0 ? file.name.slice(dot + 1) : '';
      if (ext && ext.length <= 8 && /^[a-z0-9]+$/i.test(ext)) return ext.toUpperCase();
      const sub = (file.type || '').split('/')[1] || '';
      return sub ? sub.split(/[+.]/)[0].slice(0, 8).toUpperCase() : '';
    };

    let accepted = [];  // File[] currently in the input
    let rejected = [];  // { file, reason }[]
    let internal = false; // true while the enhancer dispatches native events itself

    const setInputFiles = (files) => {
      const dt = new DataTransfer();
      files.forEach((f) => dt.items.add(f));
      input.files = dt.files;
    };
    // Native-looking input and change events for listeners bound outside Atlas; the guard keeps our own change listener out of it.
    const fireNativeQuiet = () => {
      internal = true;
      try { fireNative(input); } finally { internal = false; }
    };
    const isInactive = () => input.disabled || host.getAttribute('aria-disabled') === 'true';
    const reasonFor = (file) => {
      if (!matchesAccept(file, input.accept)) return label$2(host, 'type-rejected', '{name} is not an accepted file type', { name: file.name });
      if (maxSize && file.size > maxSize) return label$2(host, 'too-large', '{name} is larger than {size}', { name: file.name, size: size(maxSize) });
      return '';
    };

    const render = () => {
      list.replaceChildren();
      const row = (file, reason) => {
        const li = document.createElement('li');
        li.className = 'atlas-file-upload__item';
        if (reason) li.dataset.state = 'error';
        const name = document.createElement('span'); name.className = 'atlas-file-upload__name'; name.textContent = file.name;
        li.appendChild(name);
        const type = typeOf(file);
        if (type) { const ty = document.createElement('span'); ty.className = 'atlas-file-upload__type'; ty.textContent = type; li.appendChild(ty); }
        const meta = document.createElement('span'); meta.className = 'atlas-file-upload__meta'; meta.textContent = size(file.size);
        li.appendChild(meta);
        const rm = document.createElement('button');
        rm.type = 'button'; rm.className = 'atlas-file-upload__remove'; rm.innerHTML = SVG.x;
        rm.setAttribute('aria-label', label$2(host, 'remove', 'Remove {name}', { name: file.name }));
        rm.addEventListener('click', () => remove(file, rm));
        li.appendChild(rm);
        if (reason) { const er = document.createElement('p'); er.className = 'atlas-file-upload__error'; er.textContent = reason; li.appendChild(er); }
        return li;
      };
      accepted.forEach((f) => list.appendChild(row(f, '')));
      rejected.forEach(({ file, reason }) => list.appendChild(row(file, reason)));
      if (rejected.length) host.setAttribute('aria-invalid', 'true'); else host.removeAttribute('aria-invalid');
    };

    const remove = (file, button) => {
      const items = [...list.querySelectorAll('.atlas-file-upload__remove')];
      const idx = items.indexOf(button);
      accepted = accepted.filter((f) => f !== file);
      rejected = rejected.filter((r) => r.file !== file);
      setInputFiles(accepted);
      render();
      const after = [...list.querySelectorAll('.atlas-file-upload__remove')];
      (after[Math.min(idx, after.length - 1)] || input).focus();
      announce(label$2(host, 'removed', '{name} removed', { name: file.name }));
      emit(host, 'change', { value: accepted.map((f) => f.name), files: accepted });
      fireNativeQuiet();
    };

    const add = (incoming, fromDrop = false) => {
      if (!incoming.length) return;
      if (host.getAttribute('aria-disabled') === 'true') { setInputFiles(accepted); return; }
      const multiple = input.multiple;
      const next = multiple ? accepted.slice() : [];
      const capMessage = maxFiles
        ? (maxFiles === 1
          ? label$2(host, 'too-many-one', 'Only {n} file is allowed', { n: maxFiles })
          : label$2(host, 'too-many-other', 'Only {n} files are allowed', { n: maxFiles }))
        : '';
      rejected = [];
      for (const file of incoming) {
        const reason = reasonFor(file) || (maxFiles && next.length >= maxFiles ? capMessage : '');
        if (reason) rejected.push({ file, reason }); else next.push(file);
      }
      accepted = multiple ? next : next.slice(0, 1);
      setInputFiles(accepted);
      render();
      announce(rejected.length
        ? [...new Set(rejected.map((r) => r.reason))].join('. ')
        : accepted.length === 1
          ? label$2(host, 'selected-one', '{n} file selected', { n: 1 })
          : label$2(host, 'selected-other', '{n} files selected', { n: accepted.length }));
      emit(host, 'change', { value: accepted.map((f) => f.name), files: accepted });
      if (fromDrop) fireNativeQuiet();
    };

    const onChange = () => { if (!internal) add([...input.files]); };
    input.addEventListener('change', onChange);
    const cleanups = [() => input.removeEventListener('change', onChange)];

    if (zone) {
      const over = (e) => { e.preventDefault(); if (!isInactive()) zone.dataset.state = 'dragover'; };
      const leave = (e) => { if (!zone.contains(e.relatedTarget)) delete zone.dataset.state; };
      const drop = (e) => {
        e.preventDefault();
        delete zone.dataset.state;
        if (isInactive()) return;
        add([...(e.dataTransfer ? e.dataTransfer.files : [])], true);
      };
      zone.addEventListener('dragenter', over);
      zone.addEventListener('dragover', over);
      zone.addEventListener('dragleave', leave);
      zone.addEventListener('drop', drop);
      cleanups.push(() => {
        zone.removeEventListener('dragenter', over); zone.removeEventListener('dragover', over);
        zone.removeEventListener('dragleave', leave); zone.removeEventListener('drop', drop);
      });
    }
    if (input.files && input.files.length) { accepted = [...input.files]; render(); }
    return () => cleanups.forEach((f) => f());
  });
}
