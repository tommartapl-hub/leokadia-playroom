/* fitGrid (ported unchanged): fit a grid of n equal items into its parent box. Tries every column count and
   keeps the biggest cells that fit both width and height. layouts = [{cls, aspect (h/w), max (vmin), weight}].
   Re-fits when the box changes size (rotation, resize). */
export interface FitLayout { cls?: string; aspect: number; max?: number; weight?: number }
type Fitted = HTMLElement & { _fit?: FitLayout[] };
type Host = HTMLElement & { _ro?: ResizeObserver };

export function fitGrid(grid: Fitted, layouts: FitLayout[]) {
  grid._fit = layouts; grid.dataset.fitted = '1';
  const host = grid.parentElement as Host | null;
  if (window.ResizeObserver && host && !host._ro) {
    let last = '';
    host._ro = new ResizeObserver(() => {
      const k = host.clientWidth + 'x' + host.clientHeight;
      if (k !== last) { last = k; [...host.children].forEach(c => { const f = c as Fitted; if (f._fit) fitGrid(f, f._fit); }); }
    });
    host._ro.observe(host);
  }
  const box = grid.parentElement!, bs = getComputedStyle(box), gs = getComputedStyle(grid);
  const W = box.clientWidth - parseFloat(bs.paddingLeft) - parseFloat(bs.paddingRight) - parseFloat(gs.paddingLeft) - parseFloat(gs.paddingRight) - (parseFloat(gs.borderLeftWidth) || 0) * 2;
  const H = box.clientHeight - parseFloat(bs.paddingTop) - parseFloat(bs.paddingBottom) - parseFloat(gs.paddingTop) - parseFloat(gs.paddingBottom) - 4;
  const n = grid.children.length, g = parseFloat(gs.columnGap) || 0, vmin = Math.min(innerWidth, innerHeight) / 100;
  if (!n || W <= 0 || H <= 0) return;
  let best: { cols: number; cw: number; ch: number; cls?: string; score: number } | null = null;
  for (const L of layouts) for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const cw = Math.min((W - (cols - 1) * g) / cols, ((H - (rows - 1) * g) / rows) / L.aspect, (L.max || 1e3) * vmin);
    const fitShape = Math.abs(Math.log(((cols * cw) / (rows * cw * L.aspect)) / (W / H)));
    const score = cw * cw * L.aspect * (1 - 0.06 * (cols * rows - n)) * (L.weight || 1) * (1 - 0.02 * fitShape - 0.015 * Math.abs(rows - cols));
    if (!best || score > best.score) best = { cols, cw, ch: cw * L.aspect, cls: L.cls, score };
  }
  if (!best) return;
  layouts.forEach(L => L.cls && grid.classList.remove(L.cls));
  if (best.cls) grid.classList.add(best.cls);
  grid.style.gridTemplateColumns = `repeat(${best.cols}, ${Math.floor(best.cw)}px)`;
  grid.style.gridAutoRows = `${Math.floor(best.ch)}px`;
  grid.style.setProperty('--cw', Math.floor(best.cw) + 'px');
  grid.style.setProperty('--ch', Math.floor(best.ch) + 'px');
}
export function refitAll() {
  document.querySelectorAll<Fitted>('.stage.on [data-fitted]').forEach(g => g._fit && fitGrid(g, g._fit));
}
addEventListener('resize', () => requestAnimationFrame(refitAll));
