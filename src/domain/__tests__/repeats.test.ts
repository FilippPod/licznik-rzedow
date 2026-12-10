import { goalProgress, repeatInfo } from '../repeats';

describe('repeatInfo', () => {
  it('przykład z planu: rząd 112, powtórzenie 4 → rząd 4, powt. 28', () => {
    expect(repeatInfo(112, 4)).toEqual({ rowInRepeat: 4, repeatNumber: 28 });
  });

  it('pierwszy rząd nowego powtórzenia', () => {
    expect(repeatInfo(113, 4)).toEqual({ rowInRepeat: 1, repeatNumber: 29 });
  });

  it('powtórzenie długości 1', () => {
    expect(repeatInfo(7, 1)).toEqual({ rowInRepeat: 1, repeatNumber: 7 });
  });

  it('brak powtórzenia albo rząd 0 → null', () => {
    expect(repeatInfo(10, null)).toBeNull();
    expect(repeatInfo(10, 0)).toBeNull();
    expect(repeatInfo(0, 4)).toBeNull();
  });
});

describe('goalProgress', () => {
  it('liczy ułamek i przycina do 0..1', () => {
    expect(goalProgress(65, 130)).toBe(0.5);
    expect(goalProgress(150, 130)).toBe(1);
    expect(goalProgress(10, null)).toBeNull();
  });
});
