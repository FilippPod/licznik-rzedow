export type RepeatInfo = {
  /** Który to rząd w bieżącym powtórzeniu (1..len). */
  rowInRepeat: number;
  /** Numer powtórzenia, licząc od 1. */
  repeatNumber: number;
};

export function repeatInfo(row: number, len?: number | null): RepeatInfo | null {
  if (!len || len < 1 || row < 1) return null;
  return {
    rowInRepeat: ((row - 1) % len) + 1, // 112, len 4 → 4
    repeatNumber: Math.ceil(row / len), // 112, len 4 → 28
  };
}

/** Postęp do celu w przedziale 0..1 (null, gdy brak celu). */
export function goalProgress(row: number, goal?: number | null): number | null {
  if (!goal || goal < 1) return null;
  return Math.max(0, Math.min(1, row / goal));
}
