/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Converts minutes from midnight (0 - 1440) to "HH:MM" 24h format
 */
export function minutesToTimeStr(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  const hh = h.toString().padStart(2, '0');
  const mm = m.toString().padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Converts "HH:MM" string to minutes from midnight
 */
export function timeStrToMinutes(timeStr: string): number {
  const parts = timeStr.split(':');
  if (parts.length !== 2) return 0;
  const h = parseInt(parts[0], 10) || 0;
  const m = parseInt(parts[1], 10) || 0;
  return h * 60 + m;
}

/**
 * Formats elapsed seconds into HH:MM:SS or MM:SS
 */
export function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  
  const hh = hours > 0 ? `${hours.toString().padStart(2, '0')}:` : '';
  const mm = minutes.toString().padStart(2, '0');
  const ss = seconds.toString().padStart(2, '0');
  
  return `${hh}${mm}:${ss}`;
}

/**
 * Checks if two intervals overlap. Overlaps exist if block1 overlaps block2.
 * Equal boundaries (e.g. block 1 ends at 10:15 and block 2 starts at 10:15) do NOT overlap.
 */
export function hasOverlap(s1: number, e1: number, s2: number, e2: number): boolean {
  return s1 < e2 && s2 < e1;
}

/**
 * Get current date string in dynamic local format "YYYY-MM-DD"
 */
export function getLocalDateString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = (d.getMonth() + 1).toString().padStart(2, '0');
  const day = d.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns current minutes from midnight
 */
export function getCurrentMinutesFromMidnight(): number {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

/**
 * Converts an epoch (ms) to minutes-from-midnight, rounded to the NEAREST
 * 15-minute interval. Seconds are taken into account so 15:06 → 15:00 and
 * 17:33 → 17:30. Used to snap real start/end times onto the calendar grid.
 */
export function epochToSnappedMinutes(epoch: number): number {
  const d = new Date(epoch);
  const rawMinutes = d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
  const snapped = Math.round(rawMinutes / 15) * 15;
  return Math.max(0, Math.min(1440, snapped));
}

/**
 * Returns the whole-day difference between two "YYYY-MM-DD" strings.
 * Positive when `a` is later than `b`. Used for habit streak continuity
 * (e.g. +1 means yesterday, +2 means a gap → streak breaks).
 */
export function daysBetween(a: string, b: string): number {
  if (!a || !b) return Infinity;
  const da = new Date(a + 'T00:00:00');
  const db = new Date(b + 'T00:00:00');
  return Math.round((da.getTime() - db.getTime()) / 86400000);
}

/**
 * Snaps a raw minutes-from-midnight value to the nearest 15-min boundary.
 */
export function snapTo15Min(minutes: number): number {
  const snapped = Math.round(minutes / 15) * 15;
  return Math.max(0, Math.min(1440, snapped));
}

/**
 * Generates options for a 15-minute selection slider or dropdown (0 to 1440, in steps of 15)
 */
export function get15MinIntervals(): { value: number; label: string }[] {
  const intervals: { value: number; label: string }[] = [];
  for (let m = 0; m <= 1440; m += 15) {
    if (m === 1440) {
      intervals.push({ value: m, label: "24:00" });
    } else {
      intervals.push({ value: m, label: minutesToTimeStr(m) });
    }
  }
  return intervals;
}
