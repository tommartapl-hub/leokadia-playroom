/* How each capital letter is written: its pen strokes in the order and direction a teacher shows them.
   A letter is 100 wide and stands between 10 (top) and 110 (bottom); Polish accents go a little above or below. */
const S: Record<string, string[]> = {
  A: ['M50 10 L14 110', 'M50 10 L86 110', 'M28 74 L72 74'],
  B: ['M22 10 L22 110', 'M22 10 L50 10 C82 10 82 57 50 57 L24 57', 'M24 57 L52 57 C90 57 90 110 52 110 L22 110'],
  C: ['M84 30 C70 2 16 2 16 60 C16 118 70 118 84 90'],
  D: ['M22 10 L22 110', 'M22 10 L42 10 C98 10 98 110 42 110 L22 110'],
  E: ['M24 10 L24 110', 'M24 10 L78 10', 'M24 58 L68 58', 'M24 110 L78 110'],
  F: ['M24 10 L24 110', 'M24 10 L78 10', 'M24 58 L66 58'],
  G: ['M84 30 C70 2 16 2 16 60 C16 118 86 124 86 66 L56 66'],
  H: ['M20 10 L20 110', 'M80 10 L80 110', 'M20 58 L80 58'],
  I: ['M50 10 L50 110'],
  J: ['M66 10 L66 80 C66 118 24 118 22 84'],
  K: ['M22 10 L22 110', 'M80 10 L24 64', 'M38 51 L82 110'],
  L: ['M26 10 L26 110 L80 110'],
  M: ['M14 110 L14 10 L50 72 L86 10 L86 110'],
  N: ['M20 110 L20 10 L80 110 L80 10'],
  O: ['M50 10 C2 10 2 110 50 110 C98 110 98 10 50 10'],
  P: ['M24 10 L24 110', 'M24 10 L52 10 C90 10 90 64 52 64 L24 64'],
  Q: ['M50 10 C2 10 2 110 50 110 C98 110 98 10 50 10', 'M58 82 L90 116'],
  R: ['M24 10 L24 110', 'M24 10 L52 10 C90 10 90 62 52 62 L24 62', 'M50 62 L82 110'],
  S: ['M80 28 C70 4 22 4 22 34 C22 64 80 54 80 84 C80 118 26 116 18 90'],
  T: ['M12 10 L88 10', 'M50 10 L50 110'],
  U: ['M20 10 L20 72 C20 122 80 122 80 72 L80 10'],
  V: ['M14 10 L50 110 L86 10'],
  W: ['M6 10 L28 110 L50 36 L72 110 L94 10'],
  X: ['M18 10 L82 110', 'M82 10 L18 110'],
  Y: ['M16 10 L50 60', 'M84 10 L50 60 L50 110'],
  Z: ['M18 10 L82 10 L18 110 L82 110'],
};
const ACUTE = 'M62 -20 L48 -5', TAIL = 'M85 111 C66 119 68 138 90 131';
export const STROKES: Record<string, string[]> = {
  ...S, Ą: [...S.A, TAIL], Ć: [...S.C, ACUTE], Ę: [...S.E, TAIL.replace('M85 111 C66 119 68 138 90 131', 'M75 111 C56 119 58 138 80 131')], Ł: [...S.L, 'M8 74 L48 48'],
  Ń: [...S.N, ACUTE], Ó: [...S.O, ACUTE], Ś: [...S.S, ACUTE], Ź: [...S.Z, ACUTE], Ż: [...S.Z, 'M50 -14 L50 -11'],
};

export interface Tracer { stop: () => void; done: () => number; auto: () => void }
/** Lets her draw a letter with a finger. The path fills as she follows it, waits when she stops, and never goes back.
    She can lift her finger and carry on. If she waits a while, a little light shows the way. */
export function tracer(svg: SVGSVGElement, up: string, on: { step: (n: number) => void; done: () => void; rejected: (e: PointerEvent) => boolean }): Tracer {
  const list = STROKES[up], NS = 'http://www.w3.org/2000/svg', REACH = 19;
  const add = (cls: string, d: string) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('class', cls); svg.appendChild(p); return p; };
  svg.innerHTML = '';
  const thin = (d: string) => up !== 'I' && [ACUTE, TAIL, 'M75 111 C56 119 58 138 80 131', 'M8 74 L48 48'].includes(d) ? ' thin' : '';
  list.forEach(d => add('ab-under' + thin(d), d)); list.forEach(d => add('ab-track' + thin(d), d));
  const guides = list.map(d => add('ab-guide', d));
  const ink = list.map(d => add('ab-ink' + thin(d), d));
  const dot = document.createElementNS(NS, 'g'); dot.setAttribute('class', 'ab-dot'); dot.innerHTML = '<circle r="10"/><path d="M-3.500 -5 L4.500 0 L-3.500 5 Z"/>'; svg.appendChild(dot);
  const pts = ink.map(p => { const len = p.getTotalLength(), n = Math.max(2, Math.ceil(len / 2)); return Array.from({ length: n + 1 }, (_, i) => { const q = p.getPointAtLength(len * i / n); return [q.x, q.y] as [number, number]; }); });
  ink.forEach((p, i) => { p.setAttribute('pathLength', '100'); p.style.strokeDasharray = '0 200'; guides[i].style.opacity = '0'; p.style.opacity = '0'; });
  let s = 0, at = 0, finger = -1, last: [number, number] | null = null, over = false, idle = performance.now(), raf = 0;
  const show = () => {
    if (s < pts.length) { const f = at / (pts[s].length - 1); ink[s].style.strokeDasharray = `${at ? Math.max(0.6, f * 100) : 0} 200`; ink[s].style.opacity = at ? '1' : '0'; guides[s].style.opacity = '1'; }
  };
  const place = (i: number, scale = 1) => {
    if (s >= pts.length) return; const p = pts[s], q = p[Math.min(p.length - 1, i)], r = p[Math.min(p.length - 1, i + 3)], b = p[Math.max(0, i - 3)];
    dot.setAttribute('transform', `translate(${q[0]} ${q[1]}) rotate(${Math.atan2(r[1] - b[1], r[0] - b[0]) * 57.3}) scale(${scale})`);
  };
  const point = (e: PointerEvent): [number, number] => { const m = svg.getScreenCTM()!.inverse(); return [e.clientX * m.a + e.clientY * m.c + m.e, e.clientX * m.b + e.clientY * m.d + m.f]; };
  const reach = (x: number, y: number) => {
    const p = pts[s]; let best = -1;
    // Only a little way ahead counts, so she can't skip a corner; the nearest point within reach wins.
    let near = REACH; for (let i = at; i <= Math.min(p.length - 1, at + 9); i++) { const d = Math.hypot(p[i][0] - x, p[i][1] - y); if (d <= near) { near = d; best = i; } }
    if (best > at) at = best;
    if (at >= p.length - 7 && Math.hypot(p[p.length - 1][0] - x, p[p.length - 1][1] - y) < REACH) {
      at = p.length - 1; show(); s++; at = 0; on.step(s);
      if (s >= pts.length) { over = true; dot.style.display = 'none'; on.done(); return true; }
      show(); place(0); return true;
    }
    return false;
  };
  const go = (to: [number, number]) => {
    const from = last || to, n = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 4));
    for (let i = 1; i <= n && !over; i++) if (reach(from[0] + (to[0] - from[0]) * i / n, from[1] + (to[1] - from[1]) * i / n)) { last = null; break; }
    last = to; if (!over) { show(); place(at); } idle = performance.now();
  };
  const down = (e: PointerEvent) => { if (over || finger !== -1 || on.rejected(e)) return; finger = e.pointerId; last = null; go(point(e)); };
  const move = (e: PointerEvent) => { if (e.pointerId === finger && !over) go(point(e)); };
  const lift = (e: PointerEvent) => { if (e.pointerId === finger) { finger = -1; last = null; idle = performance.now(); } };
  svg.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
  const tick = (now: number) => {
    if (over) return; raf = requestAnimationFrame(tick);
    const wait = now - idle - 1800; if (finger !== -1 || wait < 0) return;
    const left = pts[s].length - 1 - at, t = (wait % (900 + left * 26)) / (left * 26);       // runs along what is left, then rests
    place(at + Math.round(left * Math.min(1, t)), 1 + Math.sin(now / 160) * 0.08);
  };
  show(); place(0); raf = requestAnimationFrame(tick);
  return {
    done: () => s,
    auto: () => { while (!over) { const p = pts[s]; at = p.length - 1; reach(p[at][0], p[at][1]); } },
    stop: () => { over = true; cancelAnimationFrame(raf); svg.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', lift); removeEventListener('pointercancel', lift); },
  };
}
