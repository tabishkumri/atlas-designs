// ==========================================================================
// Helper: events
// ==========================================================================
// Event contract: every Atlas event is a CustomEvent named "atlas:<name>", bubbles and is composed.
const NS$2 = 'atlas';

function emit(target, name, detail = {}, { cancelable = false } = {}) {
  const event = new CustomEvent(`${NS$2}:${name}`, { detail, bubbles: true, composed: true, cancelable });
  target.dispatchEvent(event);
  return event;
}

function on(target, name, handler, options) {
  const type = `${NS$2}:${name}`;
  target.addEventListener(type, handler, options);
  return () => target.removeEventListener(type, handler, options);
}

