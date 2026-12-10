import {
  dayKey,
  formatDuration,
  formatHoursShort,
  formatRelative,
  pluralRows,
  rowsInRange,
  startOfWeek,
  streakDays,
  totalSessionTime,
  weekRange,
} from '../stats';

// Testy odpalamy w strefie Europe/Warsaw (patrz jest.config.js) – mamy zmianę czasu.
const local = (y: number, mo: number, d: number, h = 0, mi = 0) => new Date(y, mo - 1, d, h, mi).getTime();

describe('startOfWeek / weekRange', () => {
  it('tydzień zaczyna się w poniedziałek o północy', () => {
    // czwartek 10.12.2026
    expect(startOfWeek(local(2026, 12, 10, 15))).toBe(local(2026, 12, 7));
  });

  it('niedziela należy do tygodnia, który zaczął się w poniedziałek', () => {
    expect(startOfWeek(local(2026, 12, 13, 23, 59))).toBe(local(2026, 12, 7));
  });

  it('poniedziałek o północy to już nowy tydzień', () => {
    expect(startOfWeek(local(2026, 12, 14, 0, 0))).toBe(local(2026, 12, 14));
  });

  it('tydzień ze zmianą czasu na zimowy ma poprawny koniec (168 h + 1 h)', () => {
    // 25.10.2026 – w Polsce cofamy zegarki
    const [from, to] = weekRange(local(2026, 10, 22, 12));
    expect(from).toBe(local(2026, 10, 19));
    expect(to).toBe(local(2026, 10, 26));
  });
});

describe('totalSessionTime', () => {
  it('przycina sesje do granic tygodnia', () => {
    const from = local(2026, 12, 7);
    const to = local(2026, 12, 14);
    const sessions = [
      { started_at: from - 30 * 60000, ended_at: from + 30 * 60000 }, // w połowie w tym tygodniu
      { started_at: local(2026, 12, 9, 20), ended_at: local(2026, 12, 9, 21, 30) },
      { started_at: local(2026, 12, 1, 20), ended_at: local(2026, 12, 1, 21) }, // poprzedni tydzień
    ];
    expect(totalSessionTime(sessions, from, to)).toBe((30 + 90) * 60000);
  });
});

describe('rowsInRange', () => {
  it('sumuje delty i nie zwraca wartości ujemnych', () => {
    const events = [
      { delta: 1, at: 10 },
      { delta: 1, at: 20 },
      { delta: -1, at: 30 },
      { delta: 1, at: 100 },
    ];
    expect(rowsInRange(events, 0, 50)).toBe(1);
    expect(rowsInRange([{ delta: -1, at: 5 }], 0, 50)).toBe(0);
  });
});

describe('streakDays', () => {
  const now = local(2026, 12, 10, 21);

  it('liczy dni z rzędu kończące się dziś', () => {
    const ts = [local(2026, 12, 10, 9), local(2026, 12, 9, 22), local(2026, 12, 8, 1), local(2026, 12, 6, 10)];
    expect(streakDays(ts, now)).toBe(3);
  });

  it('jeśli dziś jeszcze nic, seria trwa do wczoraj', () => {
    const ts = [local(2026, 12, 9, 22), local(2026, 12, 8, 1)];
    expect(streakDays(ts, now)).toBe(2);
  });

  it('przerwa dłuższa niż dzień zeruje serię', () => {
    expect(streakDays([local(2026, 12, 7, 12)], now)).toBe(0);
    expect(streakDays([], now)).toBe(0);
  });

  it('dni liczone lokalnie: 23:30 i 00:30 to dwa różne dni', () => {
    const ts = [local(2026, 12, 9, 23, 30), local(2026, 12, 10, 0, 30)];
    expect(streakDays(ts, now)).toBe(2);
    expect(dayKey(ts[0])).toBe('2026-12-09');
  });
});

describe('formatowanie', () => {
  it('formatDuration', () => {
    expect(formatDuration(0)).toBe('0 min');
    expect(formatDuration(45 * 60000)).toBe('45 min');
    expect(formatDuration((6 * 60 + 22) * 60000)).toBe('6 h 22 min');
    expect(formatDuration(2 * 3600000)).toBe('2 h');
  });

  it('formatHoursShort', () => {
    expect(formatHoursShort(6.4 * 3600000)).toBe('6,4 h');
    expect(formatHoursShort(20 * 60000)).toBe('20 min');
  });

  it('formatRelative', () => {
    const now = local(2026, 12, 10, 18);
    expect(formatRelative(now - 10_000, now)).toBe('przed chwilą');
    expect(formatRelative(now - 10 * 60000, now)).toBe('10 min temu');
    expect(formatRelative(now - 3 * 3600000, now)).toBe('3 h temu');
    expect(formatRelative(local(2026, 12, 9, 22), now)).toBe('wczoraj');
    expect(formatRelative(local(2026, 12, 5, 12), now)).toBe('5 dni temu');
  });

  it('pluralRows', () => {
    expect(pluralRows(1)).toBe('rząd');
    expect(pluralRows(2)).toBe('rzędy');
    expect(pluralRows(5)).toBe('rzędów');
    expect(pluralRows(12)).toBe('rzędów');
    expect(pluralRows(22)).toBe('rzędy');
    expect(pluralRows(112)).toBe('rzędów');
  });
});
