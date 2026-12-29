// ==========================================================================
// Component: dialog (Atlas.overlays)
// ==========================================================================
// Dialog enhancer. Native <dialog> does focus trap (inert page), Esc and top layer.
// This adds: opener tracking + focus restore, atlas:open/close/beforeclose, [data-atlas-close],
// invoker-command fallback, closedby="any" fallback, aria wiring.

let lastInvoker = null;
let tracking = 0;
let stopTracking = null;

const supportsCommand = typeof HTMLButtonElement !== 'undefined' && 'command' in HTMLButtonElement.prototype;
const supportsClosedBy = typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;

function track() {
  if (tracking++) return () => untrack();
  const click = (e) => {
    const t = e.target.closest?.('button, a[href], [role="button"], summary, input');
    if (t && !t.closest('dialog:modal')) lastInvoker = t;
    // Fallback for browsers without Invoker Commands.
    const cmd = e.target.closest?.('button[command][commandfor]');
    if (cmd && !supportsCommand && !cmd.hasAttribute('data-atlas-close')) {
      const target = document.getElementById(cmd.getAttribute('commandfor'));
      if (target instanceof HTMLDialogElement) {
        const c = cmd.getAttribute('command');
        if (c === 'show-modal') openDialog$1(target, cmd);
        else if (c === 'close') closeDialog$1(target, 'action');
        else if (c === 'request-close') requestClose(target, 'action');
      }
    }
  };
  const focusin = (e) => { if (!e.target.closest?.('dialog:modal')) lastInvoker = e.target; };
  document.addEventListener('click', click, true);
  document.addEventListener('focusin', focusin, true);
  stopTracking = () => { document.removeEventListener('click', click, true); document.removeEventListener('focusin', focusin, true); };
  return () => untrack();
}
function untrack() { if (--tracking === 0) stopTracking?.(); }

/** Open a modal dialog and remember which element should get focus back. */
function openDialog$1(dialog, opener = document.activeElement) {
  dialog._atlasOpener = opener;
  if (!dialog.open) dialog.showModal();
}
/** Close without asking. */
function closeDialog$1(dialog, reason = 'programmatic') {
  dialog._atlasReason = reason;
  dialog.close();
}
/** Ask first: fires cancelable atlas:beforeclose, then closes. Returns true when closed. */
function requestClose(dialog, reason = 'programmatic', source = null) {
  const ev = emit(dialog, 'beforeclose', { reason, source }, { cancelable: true });
  if (ev.defaultPrevented) return false;
  closeDialog$1(dialog, reason);
  return true;
}

/** Shared by dialog, alert-dialog and the modal drawer. */
function setupDialog(el, { alert = false, initialFocus } = {}) {
  const d = disposer();
  d.add(track());
  let opener = null;
  let escapePressed = false;
  let downOnBackdrop = false;
  let wasOpen = el.open;

  if (!el.hasAttribute('aria-labelledby') && !el.hasAttribute('aria-label')) {
    const title = el.querySelector('[class$="__title"]');
    if (title) { title.id ||= uid('atlas-dialog-title'); el.setAttribute('aria-labelledby', title.id); }
  }

  const onOpened = () => {
    opener = el._atlasOpener || lastInvoker;
    el._atlasOpener = null;
    el._atlasReason = null;
    const target = initialFocus?.(el) || el.querySelector('[data-atlas-initial-focus]');
    if (target) target.focus();
    emit(el, 'open', { source: opener?.id || null });
  };
  const mo = new MutationObserver(() => {
    if (el.open && !wasOpen) onOpened();
    wasOpen = el.open;
  });
  mo.observe(el, { attributes: true, attributeFilter: ['open'] });
  d.add(() => mo.disconnect());
  if (el.open) onOpened();

  d.listen(el, 'keydown', (e) => { if (e.key === 'Escape') escapePressed = true; }, true);
  d.listen(el, 'cancel', (e) => {
    const reason = escapePressed ? 'escape' : 'outside';
    escapePressed = false;
    if (hook(el, 'escape') === 'block' && reason === 'escape') { e.preventDefault(); return; }
    const ev = emit(el, 'beforeclose', { reason, source: null }, { cancelable: true }); // escape and outside have no button: the key is always there, empty
    if (ev.defaultPrevented) e.preventDefault(); else el._atlasReason = reason;
  });
  d.listen(el, 'close', () => {
    const reason = el._atlasReason || (el.returnValue ? 'action' : 'programmatic');
    el._atlasReason = null;
    emit(el, 'close', { reason, returnValue: el.returnValue, source: opener?.id || null });
    // Safari and others do not always restore focus: do it explicitly.
    if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    opener = null;
  });
  // <form method="dialog"> submits bypass the click path: route them through requestClose so atlas:beforeclose can veto.
  d.listen(el, 'submit', (e) => {
    const form = e.target;
    if (!(form instanceof HTMLFormElement) || form.method !== 'dialog') return;
    e.preventDefault();
    const value = e.submitter?.value || '';
    const ev = emit(el, 'beforeclose', { reason: 'action', returnValue: value, source: e.submitter?.id || null }, { cancelable: true });
    if (ev.defaultPrevented) return;
    el.returnValue = value;
    closeDialog$1(el, 'action');
  });
  d.listen(el, 'click', (e) => {
    const btn = e.target.closest('[data-atlas-close]');
    if (btn && el.contains(btn)) {
      e.preventDefault(); // also cancels a native command="close" so a prevented atlas:beforeclose really keeps it open
      requestClose(el, 'action', btn.id || null);
    }
  });
  // closedby="any" fallback (Chrome 134+ does it natively).
  if (!alert && !supportsClosedBy) {
    d.listen(el, 'pointerdown', (e) => { downOnBackdrop = e.target === el; });
    d.listen(el, 'click', (e) => {
      if (e.target === el && downOnBackdrop && el.getAttribute('closedby') === 'any') {
        const r = el.getBoundingClientRect();
        const outside = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        if (outside) requestClose(el, 'outside');
      }
      downOnBackdrop = false;
    });
  }
  if (alert && el.hasAttribute('closedby')) el.setAttribute('closedby', 'closerequest');
  return d.run;
}

const init$X = enhancer('dialog.atlas-dialog', (el) => setupDialog(el));

