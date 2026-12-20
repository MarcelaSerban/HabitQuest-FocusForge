/**
 * Semnul de carte de printat (față + verso), după modelul „Book of / Reading List”:
 * în față raftul cu cărțile terminate colorate, în spate jurnalul de citit.
 * Întoarce o pagină HTML completă, folosită și la previzualizare (iframe), și la printare.
 */

export type BookmarkTheme = 'roz' | 'turcoaz' | 'verde' | 'galben' | 'mov';

export const BOOKMARK_THEMES: Record<BookmarkTheme, { label: string; bg: string; inner: string; frame: string; ink: string }> = {
  roz: { label: 'Roz', bg: '#F9DCE6', inner: '#FDEFF4', frame: '#C98AA0', ink: '#B5577A' },
  turcoaz: { label: 'Turcoaz', bg: '#BFE6E6', inner: '#E4F5F4', frame: '#4E9C9C', ink: '#2F7B7B' },
  verde: { label: 'Verde', bg: '#CFE6A8', inner: '#EAF4D9', frame: '#7FAE4B', ink: '#557A2B' },
  galben: { label: 'Galben', bg: '#F8EDA8', inner: '#FCF6D6', frame: '#C9AE4A', ink: '#8A7420' },
  mov: { label: 'Mov', bg: '#DCD0EE', inner: '#F0EAF8', frame: '#8C73B8', ink: '#6B52A0' },
};

export type BookmarkData = {
  theme: BookmarkTheme;
  startDate: string; // YYYY-MM-DD
  finished: { title: string; color: string; finished_at: string }[];
  /** Jurnalul de pe verso: un rând pe fiecare sesiune de citit (carte, zi, pagini citite atunci). */
  log: { title: string; log_date: string; pages: number }[];
  current: { title: string; done: boolean };
};

const esc = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const short = (d: string) => (d.length >= 10 ? `${d.slice(8, 10)}.${d.slice(5, 7)}` : d);

const SHELVES = 5;
const SLOTS = 6;
// Decorațiunile de pe raft (ca în model): [raft, poziție, emoji]
const DECOR: [number, number, string][] = [
  [0, 5, '🪴'],
  [1, 0, '⏰'],
  [2, 4, '🐈'],
  [3, 1, '🌵'],
  [4, 5, '☕'],
];
const HEIGHTS = [88, 100, 92, 78, 96, 84, 90];
const ROWS = 20;

export function buildBookmarkHtml(d: BookmarkData, opts: { preview?: boolean } = {}): string {
  const t = BOOKMARK_THEMES[d.theme];
  const bookSlots = SHELVES * SLOTS - DECOR.length;
  // Dacă ai terminat mai multe cărți decât încap, raftul le arată pe cele mai noi.
  const onShelf = d.finished.slice(-bookSlots);

  let k = 0;
  let shelves = '';
  for (let s = 0; s < SHELVES; s++) {
    let row = '';
    for (let i = 0; i < SLOTS; i++) {
      const decor = DECOR.find(([ds, di]) => ds === s && di === i);
      if (decor) {
        row += `<div class="decor">${decor[2]}</div>`;
        continue;
      }
      const b = onShelf[k];
      const h = HEIGHTS[(k + s) % HEIGHTS.length];
      row += b
        ? `<div class="book" style="height:${h}%;background:${esc(b.color)}" title="${esc(b.title)}"></div>`
        : `<div class="book empty" style="height:${h}%"></div>`;
      k++;
    }
    shelves += `<div class="shelf">${row}</div>`;
  }

  let rows = '';
  // Dacă jurnalul are mai multe rânduri decât încap, le arătăm pe cele mai noi.
  const log = d.log.slice(-ROWS);
  for (let i = 0; i < ROWS; i++) {
    const r = log[i];
    rows += `<tr><td class="ti">${r ? esc(r.title) : ''}</td><td class="da">${r ? short(r.log_date) : ''}</td><td class="pg">${r ? r.pages : ''}</td></tr>`;
  }

  const script = "'Segoe Script','Brush Script MT','Lucida Handwriting',cursive";

  return `<!doctype html><html><head><meta charset="utf-8"><title>Semn de carte</title><style>
  @page{size:A4 portrait;margin:12mm}
  *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  html,body{margin:0;background:#fff;font-family:Georgia,serif;color:#3D2B26}
  body{display:flex;justify-content:center;gap:8mm;padding:${opts.preview ? '4mm' : '0'};${opts.preview ? 'zoom:.68;' : ''}}
  .bm{width:54mm;height:175mm;border-radius:4mm;background:${t.bg};position:relative;overflow:hidden;
      box-shadow:${opts.preview ? '0 1mm 3mm rgba(0,0,0,.15)' : 'none'};border:.3mm solid rgba(0,0,0,.12)}
  .script{font-family:${script};color:${t.ink};text-align:center}
  /* față */
  .front h1{font-size:5.6mm;white-space:nowrap;margin:7mm 0 8mm;font-weight:normal}
  .cloud{position:relative;margin:0 auto;width:34mm;height:9mm;background:#fff;border-radius:5mm;
         display:flex;align-items:center;justify-content:center;font-size:3.6mm;color:${t.ink};font-weight:bold}
  .cloud:before,.cloud:after{content:'';position:absolute;background:#fff;border-radius:50%;z-index:0}
  .cloud:before{width:11mm;height:11mm;left:5mm;top:-4.5mm}
  .cloud:after{width:14mm;height:14mm;right:5mm;top:-6.5mm}
  .cloud span{position:relative;z-index:1;max-width:30mm;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  .flower{position:absolute;right:3.5mm;top:13mm;font-size:6mm}
  .case{margin:4mm 3.5mm 0;height:118mm;border:1.6mm solid ${t.frame};border-radius:1mm;background:${t.inner};
        display:flex;flex-direction:column}
  .shelf{flex:1;display:flex;align-items:flex-end;gap:.7mm;padding:1.4mm 1.4mm 0;border-bottom:1.2mm solid ${t.frame}}
  .shelf:last-child{border-bottom:none}
  .book{flex:1;border-radius:.4mm .4mm 0 0;border:.25mm solid rgba(0,0,0,.18)}
  .book.empty{background:#fff}
  .decor{flex:1.1;font-size:5.2mm;text-align:center;line-height:1}
  .now{position:absolute;left:3mm;right:3mm;bottom:5mm;text-align:center;font-size:2.7mm;line-height:1.35}
  .now b{display:block;font-size:3.1mm;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  /* verso */
  .back h1{font-size:5mm;white-space:nowrap;margin:24mm 0 4mm;font-weight:normal}
  .field{display:flex;align-items:center;gap:1.5mm;margin:0 3.5mm 1.6mm;font:bold 2.3mm Arial,sans-serif;letter-spacing:.2mm}
  .field div{flex:1;height:4.6mm;background:#fff;border:.25mm solid ${t.frame};border-radius:.6mm;
             font:3mm Georgia,serif;letter-spacing:0;padding:.5mm 1.2mm;white-space:nowrap;overflow:hidden}
  table{margin:3mm 3.5mm 0;width:calc(100% - 7mm);border-collapse:collapse;table-layout:fixed;background:#fff}
  th,td{border:.25mm solid ${t.frame};height:5.4mm;padding:0 .8mm;font-size:2.5mm;white-space:nowrap;overflow:hidden}
  th{font:bold 2.1mm Arial,sans-serif;letter-spacing:.15mm;background:${t.inner}}
  tr:nth-child(even) td{background:${t.inner}}
  .ti{width:46%;text-overflow:ellipsis}.da{width:20%;text-align:center}.pg{text-align:center}
</style></head><body>
  <div class="bm front">
    <h1 class="script">Biblioteca lui</h1>
    <div class="cloud"><span>Fluffy</span></div>
    <div class="flower">💐</div>
    <div class="case">${shelves}</div>
    <div class="now">${d.current.done ? 'Tocmai a terminat' : 'Citește acum'}<b>${esc(d.current.title)}</b></div>
  </div>
  <div class="bm back">
    <h1 class="script">Jurnal de citit</h1>
    <div class="field">NUME<div>Fluffy</div></div>
    <div class="field">ÎNCEPUT<div>${esc(d.startDate)}</div></div>
    <table><tr><th class="ti">TITLU</th><th class="da">DATA</th><th class="pg">PAGINI</th></tr>${rows}</table>
  </div>
</body></html>`;
}
