/**
 * Czyste funkcje statystyk. Znaczniki czasu są w ms (UTC); granice dni i
 * tygodni liczymy w lokalnej strefie urządzenia, dopiero przy liczeniu/wyświetlaniu.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/** Początek lokalnego dnia (00:00) dla danego momentu. */
export function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Początek tygodnia (poniedziałek 00:00, czas lokalny). */
export function startOfWeek(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  const dow = (d.getDay() + 6) % 7; // pon = 0 … ndz = 6
  d.setDate(d.getDate() - dow);
  return d.getTime();
}

/** [od, do) bieżącego tygodnia; koniec liczony kalendarzowo (odporny na zmianę czasu). */
export function weekRange(now: number): [number, number] {
  const from = startOfWeek(now);
  const end = new Date(from);
  end.setDate(end.getDate() + 7);
  return [from, end.getTime()];
}

/** Lokalny klucz dnia RRRR-MM-DD. */
export function dayKey(ts: number): string {
  const d = new Date(ts);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Suma czasu sesji przyciętych do przedziału [from, to). */
export function totalSessionTime(
  sessions: { started_at: number; ended_at: number }[],
  from: number,
  to: number,
): number {
  let sum = 0;
  for (const s of sessions) {
    const a = Math.max(s.started_at, from);
    const b = Math.min(s.ended_at, to);
    if (b > a) sum += b - a;
  }
  return sum;
}

/** Suma zmian rzędów (delta) w przedziale [from, to). */
export function rowsInRange(events: { delta: number; at: number }[], from: number, to: number): number {
  let sum = 0;
  for (const e of events) if (e.at >= from && e.at < to) sum += e.delta;
  return Math.max(0, sum);
}

/**
 * Seria dni z rzędu, w których przybył choć jeden rząd.
 * Jeśli dziś jeszcze nic nie było, seria liczy się do wczoraj (nie zeruje się rano).
 */
export function streakDays(activityTimestamps: number[], now: number): number {
  if (activityTimestamps.length === 0) return 0;
  const days = new Set(activityTimestamps.map(dayKey));
  const cursor = new Date(startOfDay(now));
  if (!days.has(dayKey(cursor.getTime()))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(dayKey(cursor.getTime()))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/** „6 h 22 min”, „45 min”, „0 min”. */
export function formatDuration(ms: number): string {
  const totalMin = Math.floor(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}

/** Godziny z jednym miejscem po przecinku: „6,4 h”. */
export function formatHoursShort(ms: number): string {
  const h = ms / 3600000;
  if (h < 1) return `${Math.floor(ms / 60000)} min`;
  return `${(Math.round(h * 10) / 10).toString().replace('.', ',')} h`;
}

/** „przed chwilą”, „10 min temu”, „3 h temu”, „wczoraj”, „5 dni temu”. */
export function formatRelative(ts: number, now: number): string {
  const diff = Math.max(0, now - ts);
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'przed chwilą';
  if (min < 60) return `${min} min temu`;
  const h = Math.floor(min / 60);
  if (startOfDay(ts) === startOfDay(now)) return `${h} h temu`;
  const days = Math.round((startOfDay(now) - startOfDay(ts)) / DAY_MS);
  if (days <= 1) return 'wczoraj';
  return `${days} dni temu`;
}

/** Polska odmiana: 1 rząd, 2 rzędy, 5 rzędów, 22 rzędy, 12 rzędów. */
export function pluralRows(n: number): string {
  const abs = Math.abs(n);
  if (abs === 1) return 'rząd';
  const last = abs % 10;
  const lastTwo = abs % 100;
  if (last >= 2 && last <= 4 && !(lastTwo >= 12 && lastTwo <= 14)) return 'rzędy';
  return 'rzędów';
}
