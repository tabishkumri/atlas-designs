// ==========================================================================
// Telemetry: opt-in adoption events (off by default)
// ==========================================================================
// Atlas sends nothing by default. No network call, no queue and no timer exists until a product calls
// Atlas.telemetry.enable(endpoint) with its own endpoint. Events are aggregate only: one of the six
// documented names plus flat scalar props, with no personal data and no per-user identifiers.

const TELEMETRY_EVENTS = ['component.render', 'contract.violation', 'token.override', 'a11y.finding', 'pattern.use', 'flow.ship'];
const TELEMETRY_QUEUE_MAX = 100;
const TELEMETRY_BATCH = 20;

let telemetryEndpoint = '';
let telemetryActive = false;
let telemetryQueue = [];
let telemetrySent = 0;
let telemetryTimer = null;

/** Whether telemetry is enabled. False until enable(endpoint) is called. */
function telemetryEnabled() {
  return telemetryActive;
}

/** How many events wait in the queue (0 while telemetry is off). */
function telemetryPending() {
  return telemetryQueue.length;
}

/** How many events were handed to the endpoint since the page loaded. */
function telemetrySentCount() {
  return telemetrySent;
}

/** Turn telemetry on for one http(s) endpoint. Explicit only: no endpoint, no telemetry. */
function telemetryEnable(endpoint, options) {
  if (typeof endpoint !== 'string' || !endpoint.trim()) return false;
  let url;
  try {
    url = new URL(endpoint.trim(), typeof location !== 'undefined' && location.href ? location.href : 'http://localhost/');
  } catch (e) {
    return false;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
  telemetryEndpoint = url.href;
  telemetryActive = true;
  const ms = options && Number(options.intervalMs) > 0 ? Math.min(Number(options.intervalMs), 600000) : 15000;
  if (telemetryTimer) clearInterval(telemetryTimer);
  if (typeof setInterval === 'function') telemetryTimer = setInterval(() => { telemetryFlush(); }, ms);
  return true;
}

/** Turn telemetry off and clear the queue. */
function telemetryDisable() {
  telemetryActive = false;
  telemetryEndpoint = '';
  telemetryQueue = [];
  if (telemetryTimer) { clearInterval(telemetryTimer); telemetryTimer = null; }
}

/** Queue one documented event with flat scalar props. A no-op (returns false) while telemetry is off. */
function telemetryTrack(event, props) {
  if (!telemetryActive) return false;
  if (TELEMETRY_EVENTS.indexOf(event) === -1) return false;
  const clean = {};
  if (props && typeof props === 'object') {
    for (const key of Object.keys(props).slice(0, 12)) {
      if (!/^[a-zA-Z][a-zA-Z0-9_.-]{0,40}$/.test(key)) continue;
      const value = props[key];
      if (typeof value === 'string') clean[key] = value.slice(0, 120);
      else if (typeof value === 'number' && Number.isFinite(value)) clean[key] = value;
      else if (typeof value === 'boolean') clean[key] = value;
    }
  }
  telemetryQueue.push({ event: event, props: clean, at: Date.now() });
  if (telemetryQueue.length > TELEMETRY_QUEUE_MAX) telemetryQueue.shift();
  if (telemetryQueue.length >= TELEMETRY_BATCH) telemetryFlush();
  return true;
}

/** Send the queued events to the enabled endpoint. Returns false when off or when nothing is queued. */
function telemetryFlush() {
  if (!telemetryActive || !telemetryQueue.length) return false;
  const batch = telemetryQueue.slice();
  const body = JSON.stringify({ atlas: version, events: batch });
  const endpoint = telemetryEndpoint;
  try {
    if (typeof fetch === 'function') {
      fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: body, keepalive: true }).catch(() => {});
    } else if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      navigator.sendBeacon(endpoint, new Blob([body], { type: 'application/json' }));
    } else {
      return false;
    }
  } catch (e) {
    return false;
  }
  telemetryQueue = telemetryQueue.slice(batch.length);
  telemetrySent += batch.length;
  return true;
}

// The public shape. Off by default; only enable(endpoint) starts the queue and the timer.
const telemetry = {
  events: TELEMETRY_EVENTS.slice(),
  enable: telemetryEnable,
  disable: telemetryDisable,
  track: telemetryTrack,
  flush: telemetryFlush,
  enabled: telemetryEnabled,
  pending: telemetryPending,
  sent: telemetrySentCount,
};
