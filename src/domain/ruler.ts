/**
 * Linijka jest częścią dokumentu wzoru. Pozycja (`y`) to górna krawędź paska,
 * a krok (`step`) to wysokość jednego rzędu – oba jako ułamek wysokości całego
 * dokumentu (0..1), więc nie zależą od przybliżenia ani rozmiaru ekranu.
 */
export type RulerMode = 'up' | 'down' | 'off';

/** Domyślnie linijka stoi – przesuwa się ją palcem na swój rząd. */
export const DEFAULT_RULER_MODE: RulerMode = 'off';

/** Domyślna wysokość rzędu w pikselach CSS dokumentu, gdy nie została ustawiona. */
export const DEFAULT_ROW_PX = 28;

export function clampRulerY(y: number, step: number): number {
  return Math.max(0, Math.min(1 - Math.max(0, step), y));
}

/**
 * Nowa pozycja linijki po zmianie o `rows` rzędów (+1, −1, cofnięcie).
 * `up` – wykresy czytane od dołu, `down` – wzory pisane, `off` – linijka stoi.
 */
export function moveRuler(y: number | null, step: number, mode: RulerMode, rows: number): number | null {
  if (y == null || mode === 'off' || !(step > 0)) return y;
  const dir = mode === 'up' ? -1 : 1;
  return clampRulerY(y + dir * rows * step, step);
}
