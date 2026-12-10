/** Po tylu ms bez kliknięcia sesja się kończy, a kolejne +1 zaczyna nową. */
export const SESSION_TIMEOUT_MS = 10 * 60 * 1000;

export type SessionLike = {
  id: string;
  started_at: number;
  /** Czas ostatniej aktywności w sesji (ostatnie kliknięcie). */
  ended_at: number;
};

export type SessionAction = { type: 'extend'; id: string } | { type: 'new' };

/**
 * Decyduje, czy kliknięcie przedłuża ostatnią sesję projektu, czy zaczyna nową.
 * Wyjście z apki i powrót w ciągu 10 min wznawia tę samą sesję;
 * dłuższa przerwa (w apce lub poza nią) zamyka ją na czasie ostatniego kliknięcia.
 */
export function nextSessionAction(
  last: SessionLike | null,
  now: number,
  timeoutMs = SESSION_TIMEOUT_MS,
): SessionAction {
  if (last && now - last.ended_at <= timeoutMs && now >= last.started_at) {
    return { type: 'extend', id: last.id };
  }
  return { type: 'new' };
}

export function sessionDuration(s: { started_at: number; ended_at: number }): number {
  return Math.max(0, s.ended_at - s.started_at);
}
