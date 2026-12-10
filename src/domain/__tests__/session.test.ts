import { nextSessionAction, SESSION_TIMEOUT_MS, sessionDuration } from '../session';

const t0 = Date.UTC(2026, 11, 10, 18, 0, 0);

describe('nextSessionAction', () => {
  it('bez poprzedniej sesji zaczyna nową', () => {
    expect(nextSessionAction(null, t0)).toEqual({ type: 'new' });
  });

  it('kliknięcie w ciągu 10 min przedłuża sesję', () => {
    const last = { id: 's1', started_at: t0, ended_at: t0 + 60_000 };
    expect(nextSessionAction(last, t0 + 60_000 + SESSION_TIMEOUT_MS)).toEqual({
      type: 'extend',
      id: 's1',
    });
  });

  it('przerwa dłuższa niż 10 min zaczyna nową sesję', () => {
    const last = { id: 's1', started_at: t0, ended_at: t0 + 60_000 };
    expect(nextSessionAction(last, t0 + 60_001 + SESSION_TIMEOUT_MS)).toEqual({ type: 'new' });
  });

  it('cofnięty zegar (czas sprzed sesji) nie przedłuża jej', () => {
    const last = { id: 's1', started_at: t0, ended_at: t0 };
    expect(nextSessionAction(last, t0 - 1000)).toEqual({ type: 'new' });
  });
});

describe('sessionDuration', () => {
  it('to różnica końca i początku, nigdy ujemna', () => {
    expect(sessionDuration({ started_at: t0, ended_at: t0 + 5000 })).toBe(5000);
    expect(sessionDuration({ started_at: t0, ended_at: t0 - 5000 })).toBe(0);
  });
});
