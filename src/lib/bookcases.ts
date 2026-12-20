/**
 * Bibliotecile lui Fluffy din pagina Biblioteca — desenate de noi.
 * Provocarea anului: 52 de cărți (o carte pe săptămână), în 3 biblioteci una lângă alta:
 * 18 + 17 + 17, adică fiecare bibliotecă e cam 4 luni de citit.
 * Rafturile sunt pline de cărți albe; se colorează doar cele marcate 'c' sau 'k', câte una pentru fiecare carte terminată.
 * Bibliotecile se deblochează pe rând, iar în ianuarie provocarea o ia de la capăt.
 * Pe rafturi stau și premiile lui Fluffy (ceai, plantă, ochelari...), care apar când le deblochezi.
 */

export const YEAR_GOAL = 52;

export type CaseStyle = {
  name: string;
  /** Fundalul din jurul bibliotecii. */
  bg: string;
  /** Culoarea scrisului de pe plăcuța cu Fluffy. */
  ink: string;
  frame: string;
  inner: string;
  /** Acoperișul căsuței / cerul de noapte al lunii. */
  roof: string;
  shape: 'house' | 'moon' | 'steps';
  /** Premiul de pe turnulețul Scăriței (index în lista de premii). */
  topPrize?: number;
  /**
   * Polițele, de sus în jos:
   * 'c' = carte care se colorează, 'k' = carte înclinată care se colorează,
   * 'w' = carte albă (doar decor), 'l' = carte albă înclinată, 's' = teanc de cărți culcate,
   * '|' = perete între compartimente, 'u:N' = premiul N al lui Fluffy (apare când îl deblochezi).
   */
  rows: string[][];
};

export const CASES: CaseStyle[] = [
  {
    // Căsuța: bibliotecă în formă de căsuță, cu acoperiș cărămiziu și horn
    name: 'Căsuța',
    bg: '#FFF3E3',
    ink: '#9A5B3C',
    frame: '#C88A5A',
    inner: '#6F4A37',
    roof: '#D9694F',
    shape: 'house',
    rows: [
      ['u:0', 'c', 'c', 'c', 'w', 's'],
      ['c', 'c', 'k', 'c', 'c', 'w', 'w'],
      ['s', 'c', 'c', 'c', 'u:1'],
      ['c', 'c', 'c', 'w', 'c', 'w', 'c'],
      ['u:2', 'c', 'k', 'w', 'w'],
    ],
  },
  {
    // Luna: bibliotecă rotundă sus, cu o fereastră spre cerul de noapte
    name: 'Luna',
    bg: '#E7F4F1',
    ink: '#2F6F66',
    frame: '#7FBFB0',
    inner: '#2F5F5A',
    roof: '#2C3F6B',
    shape: 'moon',
    rows: [
      ['c', 'c', 'w', 'c', 'u:3'],
      ['s', 'c', 'c', 'c', 'c', 'w'],
      ['c', 'k', 'c', 'w', '|', 'c', 'c'],
      ['u:4', 'c', 'c', 'w', 'c'],
      ['c', 'c', 'w', 's', 'w'],
    ],
  },
  {
    // Scărița: bibliotecă în trepte, cu un turnuleț pe care stă premiul cel mare
    name: 'Scărița',
    bg: '#EEE8F7',
    ink: '#6A55A3',
    frame: '#9C88C9',
    inner: '#4B3F6B',
    roof: '#9C88C9',
    shape: 'steps',
    topPrize: 5,
    rows: [
      ['c', 'c', 'c', 'w', 's'],
      ['c', 'w', 'c', '|', 'c', 'c'],
      ['s', 'c', 'c', 'k', 'w', 'c'],
      ['c', 'w', 'c', 'c', '|', 's'],
      ['c', 'c', 'w', 'l', 'c'],
    ],
  },
];

const isColourable = (s: string) => s === 'c' || s === 'k';

/** Câte cărți se colorează în fiecare bibliotecă (18, 17, 17). */
export const CASE_SIZES = CASES.map((cs) => cs.rows.flat().filter(isColourable).length);
/** De la a câta carte a anului începe fiecare bibliotecă (0, 18, 35). */
export const CASE_STARTS = CASE_SIZES.map((_, i) => CASE_SIZES.slice(0, i).reduce((a, b) => a + b, 0));

/** Biblioteca în lucru: prima care nu e plină (cele de după ea sunt încă blocate). */
export function currentCaseFor(count: number): number {
  const i = CASE_STARTS.findIndex((start, k) => count < start + CASE_SIZES[k]);
  return i === -1 ? CASES.length - 1 : i;
}

/** Cărțile terminate în anul dat, în ordinea în care au fost terminate (primele 52). */
export function yearBooks<T extends { id: number; finished_at: string | null }>(books: T[], year: string): T[] {
  return books
    .filter((b) => b.finished_at?.startsWith(year))
    .sort((a, b) => (a.finished_at! < b.finished_at! ? -1 : a.finished_at! > b.finished_at! ? 1 : a.id - b.id))
    .slice(0, YEAR_GOAL);
}
