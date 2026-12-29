// ==========================================================================
// Format: numbers, money and dates
// ==========================================================================
// A small formatting layer over Intl for numbers, money and dates. No dependencies, no network,
// no DOM. Every function is defensive: bad input (null, undefined, '', a string with no number in
// it, an impossible date) comes back as '' instead of throwing.

// A number from a number or from typed text ("1,234.5", " 42 "). NaN when there is none.
function fmtNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
  if (typeof value !== 'string') return NaN;
  const text = value.replace(/[\s,]/g, '');
  if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(text)) return NaN;
  return Number(text);
}

function fmtNumberFormatter(locale, options) {
  try {
    return new Intl.NumberFormat(locale || 'en', options);
  } catch (e) {
    try {
      return new Intl.NumberFormat('en', options);
    } catch (e2) {
      return null;
    }
  }
}

/** A number in the reader's locale, grouped and rounded to the given decimals: 1,234.50. '' when the value is not a number. */
function fmtNumberText(value, options) {
  const o = options || {};
  const n = fmtNumber(value);
  if (!Number.isFinite(n)) return '';
  const digits = Number.isInteger(o.decimals) ? o.decimals : 2;
  const formatter = fmtNumberFormatter(o.locale, { useGrouping: true, minimumFractionDigits: digits, maximumFractionDigits: digits });
  return formatter ? formatter.format(n) : '';
}

/** Money in the currency's decimals with the ISO code when asked: 1,234.50, or 1,234.50 USD with showCode. */
function fmtMoney(value, options) {
  const o = options || {};
  const code = String(o.currency || 'USD').trim().toUpperCase();
  const text = fmtNumberText(value, { locale: o.locale, decimals: o.decimals !== undefined ? o.decimals : 2 });
  if (!text) return '';
  return o.showCode ? `${text} ${code}` : text;
}

// A Date from a Date, a timestamp or a string, plus whether it was a bare civil date (YYYY-MM-DD).
// A bare date is read at midnight UTC and formatted in UTC, so '2026-12-15' stays 15 December in
// every timezone; a Date or a full timestamp keeps its own moment and local date.
function fmtCivil(value) {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : { date: value, utc: false };
  if (typeof value === 'number') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : { date: d, utc: false };
  }
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (!text) return null;
  const civil = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (civil) {
    const d = new Date(Date.UTC(Number(civil[1]), Number(civil[2]) - 1, Number(civil[3])));
    if (Number.isNaN(d.getTime()) || d.getUTCMonth() !== Number(civil[2]) - 1) return null;
    return { date: d, utc: true };
  }
  const d = new Date(text);
  return Number.isNaN(d.getTime()) ? null : { date: d, utc: false };
}

function fmtDateRead(civil, locale, sep, padDay) {
  const parts = { day: padDay ? '2-digit' : 'numeric', month: 'short', year: 'numeric' };
  if (civil.utc) parts.timeZone = 'UTC';
  const read = (tag) => {
    const formatter = new Intl.DateTimeFormat(tag, parts);
    const found = {};
    for (const part of formatter.formatToParts(civil.date)) {
      if (part.type === 'day' || part.type === 'month' || part.type === 'year') found[part.type] = part.value;
    }
    return found.day && found.month && found.year ? `${found.day}${sep}${found.month}${sep}${found.year}` : '';
  };
  try {
    return read(locale || 'en');
  } catch (e) {
    try {
      return read('en');
    } catch (e2) {
      return '';
    }
  }
}

/** A date: 15 Dec 2026, or 15/Dec/2026 with style 'dmy'. '' when the value is not a date. */
function fmtDate(value, options) {
  const o = options || {};
  const civil = fmtCivil(value);
  if (!civil) return '';
  const dmy = o.style === 'dmy';
  return fmtDateRead(civil, o.locale, dmy ? '/' : ' ', dmy);
}

/** The shorthand for the day-first date: date.dmy(value) is 15/Dec/2026. */
fmtDate.dmy = function dmy(value, options) {
  const o = options || {};
  return fmtDate(value, { locale: o.locale, style: 'dmy' });
};

// The public shape. Each name is a function; date.dmy hangs off date.
const format = {
  money: fmtMoney,
  number: fmtNumberText,
  date: fmtDate,
};
