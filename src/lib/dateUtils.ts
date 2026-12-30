export function toLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + deltaDays);
  return toLocalDateKey(dt);
}

export function daysBetween(fromKey: string, toKey: string): number {
  const [fy, fm, fd] = fromKey.split('-').map(Number);
  const [ty, tm, td] = toKey.split('-').map(Number);
  const a = new Date(fy, (fm || 1) - 1, fd || 1).getTime();
  const b = new Date(ty, (tm || 1) - 1, td || 1).getTime();
  return Math.round((b - a) / 86400000);
}

export function formatHudDate(dateKey: string = toLocalDateKey()): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const weekday = dt.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
  const month = dt.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
  return `${weekday} // ${month} ${String(d).padStart(2, '0')}, ${y}`;
}

export function formatShortDate(dateKey: string): string {
  const [, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(2026, (m || 1) - 1, d || 1);
  const month = dt.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
  return `${month} ${String(d).padStart(2, '0')}`;
}

export function formatTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function isTimeInRange(nowMinutes: number, startHHMM: string, endHHMM: string): boolean {
  const [sh, sm] = startHHMM.split(':').map(Number);
  const [eh, em] = endHHMM.split(':').map(Number);
  const start = (sh || 0) * 60 + (sm || 0);
  const end = (eh || 0) * 60 + (em || 0);
  if (start <= end) {
    return nowMinutes >= start && nowMinutes < end;
  }
  // Wraps past midnight (e.g., 22:00 -> 07:00)
  return nowMinutes >= start || nowMinutes < end;
}

export function isSunday(date: Date = new Date()): boolean {
  return date.getDay() === 0;
}
