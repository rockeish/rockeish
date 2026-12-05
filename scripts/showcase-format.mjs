/** Pure formatting helpers shared by the showcase generator and its visuals. */

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const HTML_ENTITIES = Object.freeze({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' });
export const esc = (s) => String(s).replace(/[&<>"']/g, (character) => HTML_ENTITIES[character]);

/** Escape a value destined for a markdown table cell. */
export const mdCell = (s) => String(s)
  .replace(/\\/g, '\\\\')
  .replace(/\|/g, '\\|')
  .replace(/`/g, '');

export function parseIsoDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value ?? ''));
  if (!match) throw new Error(`Invalid ISO date: ${value}`);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new Error(`Invalid ISO date: ${value}`);
  }
  return { year, month, day };
}

export function fmtDate(value) {
  const { year, month, day } = parseIsoDate(value);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

/** Short form without the year, for tight tiles. */
export function fmtShort(value) {
  const { month, day } = parseIsoDate(value);
  return `${MONTHS[month - 1]} ${day}`;
}

/** 15484 -> 15.5K, 2104743 -> 2.1M, 812 -> 812. Never joins digits into a run like "2105K". */
export function fmtBig(n) {
  if (typeof n !== 'number' || !Number.isFinite(n)) return 'Unknown';
  const abs = Math.abs(n);
  if (abs < 1000) return String(Math.round(n));
  if (abs < 1e6) {
    const k = n / 1000;
    if (Math.abs(k) >= 100) {
      const rounded = Math.round(k);
      return Math.abs(rounded) >= 1000 ? '1M' : `${rounded}K`;
    }
    return `${k.toFixed(1).replace(/\.0$/, '')}K`;
  }
  return `${(n / 1e6).toFixed(1).replace(/\.0$/, '')}M`;
}

export const num = (n) => n.toLocaleString('en-US');
