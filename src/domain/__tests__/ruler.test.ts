import { clampRulerY, DEFAULT_RULER_MODE, moveRuler } from '../ruler';

describe('moveRuler', () => {
  it('w trybie „w górę” +1 przesuwa linijkę o jeden rząd w górę', () => {
    expect(moveRuler(0.5, 0.02, 'up', 1)).toBeCloseTo(0.48);
  });

  it('w trybie „w dół” +1 przesuwa w dół, −1 wraca', () => {
    const y = moveRuler(0.5, 0.02, 'down', 1)!;
    expect(y).toBeCloseTo(0.52);
    expect(moveRuler(y, 0.02, 'down', -1)).toBeCloseTo(0.5);
  });

  it('„stoi”, brak linijki albo brak kroku – bez zmian', () => {
    expect(moveRuler(0.5, 0.02, 'off', 1)).toBe(0.5);
    expect(moveRuler(null, 0.02, 'up', 1)).toBeNull();
    expect(moveRuler(0.5, 0, 'up', 1)).toBe(0.5);
  });

  it('domyślnie linijka stoi przy +1 i −1', () => {
    expect(DEFAULT_RULER_MODE).toBe('off');
    expect(moveRuler(0.5, 0.02, DEFAULT_RULER_MODE, 1)).toBe(0.5);
    expect(moveRuler(0.5, 0.02, DEFAULT_RULER_MODE, -1)).toBe(0.5);
  });

  it('nie wyjeżdża poza dokument', () => {
    expect(moveRuler(0.01, 0.02, 'up', 1)).toBe(0);
    expect(moveRuler(0.97, 0.02, 'down', 1)).toBeCloseTo(0.98);
  });
});

describe('clampRulerY', () => {
  it('dolna krawędź paska zostaje w dokumencie', () => {
    expect(clampRulerY(1, 0.1)).toBeCloseTo(0.9);
    expect(clampRulerY(-0.2, 0.1)).toBe(0);
  });
});
