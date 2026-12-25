// Reglas y tableros de Mahjong del Patio. Sin DOM: se puede probar con node.
// Coordenadas en medias fichas: una ficha ocupa 2x2. "ox,oy|fila/fila" describe una capa.
// Todos los tableros caben en 5 columnas por 5 filas: así las fichas salen grandes en el móvil.
const COLS = 5, ROWS_MAX = 5;
const BOARDS = [
  ['La maceta', ['0,0|####/####/.##./.##.', '2,1|##/##']],
  ['La fuente', ['0,0|.##./####/####/####/.##.', '2,2|##/##/##', '3,3|#/#']],
  ['El balcón', ['0,0|#####/#####/#####/#####', '2,2|###/###']],
];

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffled(list, r) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Los tres primeros niveles: tableros de BOARDS. Del 4 al 500: formas simétricas generadas, siempre las mismas para cada número.
const LEVELS = 500, grown = new Map();
function growBoard(b) {
  if (grown.has(b)) return grown.get(b);
  const r = rng(b * 104729 + 86), any = a => a[Math.floor(r() * a.length)], n = b + 1;
  const target = Math.round((n < 25 ? 22 + n * .5 : 34 + 24 * n / LEVELS) + (n < 10 ? 0 : n % 10 === 0 ? 8 : (n % 5) * 2 - 4));
  const ROWS = [[1, 1, 1], [1, 1, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1], [1, 0, 1], [1, 1, 0]], mid = COLS - 1; // [borde, intermedia, centro]
  let best = null;
  for (let go = 0; go < 120; go++) {
    const rows = any([4, 5, 5, 5]), vs = r() < .65, plan = [];
    for (let j = 0; j < rows; j++) plan.push(vs && j >= rows / 2 ? plan[rows - 1 - j] : any(ROWS));
    let layer = [];
    plan.forEach((p, j) => p.forEach((on, i) => { if (on) { layer.push({ x: i * 2, y: j * 2, z: 0 }); if (i < 2) layer.push({ x: 2 * mid - i * 2, y: j * 2, z: 0 }); } }));
    // una sola pieza: todas las fichas de abajo se tocan por un lado
    const seen = new Set([layer[0]]);
    for (const t of seen) layer.forEach(o => { if (Math.abs(o.x - t.x) + Math.abs(o.y - t.y) === 2) seen.add(o); });
    if (seen.size < layer.length || layer.length < 11 || layer.length > target - 6) continue;
    let out = layer.slice(), z = 1;
    for (let k = 0; k < 9 && z < 5 && out.length < target; k++) {
      const under = new Set();
      layer.forEach(t => [0, 1].forEach(i => [0, 1].forEach(j => under.add((t.x + i) + ',' + (t.y + j)))));
      const fits = (x, y) => [0, 1].every(i => [0, 1].every(j => under.has((x + i) + ',' + (y + j))));
      const [ox, oy] = any([[0, 0], [0, 1], [1, 0], [1, 1], [1, 1]]), groups = new Map();
      for (let y = oy; y <= rows * 2 - 2; y += 2) for (let x = ox; x <= mid; x += 2) {
        if (!fits(x, y) || !fits(2 * mid - x, y)) continue;
        const key = x + ',' + (vs ? Math.min(y, rows * 2 - 2 - y) : y);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push({ x, y, z }); if (x !== mid) groups.get(key).push({ x: 2 * mid - x, y, z });
      }
      const next = [];
      for (const g of shuffled([...groups.values()], r)) if (r() < .82 && out.length + next.length + g.length <= target + 2) next.push(...g);
      if (!next.length) continue;
      out = out.concat(next); layer = next; z++;
    }
    if (out.length % 2) {
      const i = out.findIndex(t => t.x === mid && !out.some(o => o.z > t.z && near(o, t)));
      if (i < 0) continue;
      out.splice(i, 1);
    }
    if (freeOf(out).length < 2 * START) continue; // tiene que caber el arranque de START jugadas
    if (!best || Math.abs(out.length - target) < Math.abs(best.length - target)) best = out;
    if (Math.abs(best.length - target) <= 2) break;
  }
  const mx = Math.min(...best.map(t => t.x)), my = Math.min(...best.map(t => t.y));
  best = best.map(t => ({ x: t.x - mx, y: t.y - my, z: t.z }));
  grown.set(b, best);
  return best;
}

// Devuelve los huecos {x,y,z} de un tablero; mirror lo voltea en horizontal.
function slots(board, mirror) {
  if (board >= BOARDS.length) return growBoard(board).map(s => ({ ...s }));
  const out = [];
  BOARDS[board][1].forEach((layer, z) => layer.split(';').forEach(part => {
    const [pos, rows] = part.split('|'), [ox, oy] = pos.split(',').map(Number);
    rows.split('/').forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') out.push({ x: ox + i * 2, y: oy + j * 2, z }); }));
  }));
  const w = Math.max(...out.map(s => s.x)) + 2;
  return mirror ? out.map(s => ({ ...s, x: w - 2 - s.x })) : out;
}

const near = (a, b) => Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2;
// 'libre', 'tapada' (algo encima) o 'encajada' (vecinas a los dos lados)
function stateOf(t, live) {
  let l = false, r = false;
  for (const b of live) {
    if (b === t) continue;
    if (b.z > t.z && near(b, t)) return 'tapada';
    if (b.z === t.z && Math.abs(b.y - t.y) < 2) { if (b.x === t.x - 2) l = true; else if (b.x === t.x + 2) r = true; }
  }
  return l && r ? 'encajada' : 'libre';
}
const freeOf = live => live.filter(t => stateOf(t, live) === 'libre');

function pairsOf(live) {
  const f = freeOf(live), out = [];
  for (let i = 0; i < f.length; i++) for (let j = i + 1; j < f.length; j++) if (f[i].k === f[j].k) out.push([f[i], f[j]]);
  return out;
}

// Jugadas a la vista: parejas que se pueden hacer ahora mismo sin destapar nada
const START = 3;
function playsOf(live) {
  const n = {};
  freeOf(live).forEach(t => { n[t.k] = (n[t.k] || 0) + 1; });
  return Object.values(n).reduce((s, c) => s + Math.floor(c / 2), 0);
}
// Las fichas con las que se abre la partida: START parejas que ya están libres al empezar
const opening = (tiles, r) => shuffled(freeOf(tiles), r).slice(0, 2 * Math.min(START, Math.floor(freeOf(tiles).length / 2), tiles.length / 2));

// Reparte dibujos jugando la partida al revés: así siempre existe solución.
// kinds: un dibujo por pareja. Devuelve true si lo consigue.
function deal(tiles, kinds, r, tries = 400) {
  for (let n = 0; n < tries; n++) {
    let live = tiles.slice(), ok = true;
    const order = [], first = n < tries * .7 ? opening(tiles, r) : [];
    for (let i = 0; i < first.length; i += 2) order.push([first[i], first[i + 1]]);
    live = live.filter(t => !first.includes(t));
    while (live.length) {
      const f = freeOf(live);
      if (f.length < 2) { ok = false; break; }
      const top = Math.max(...f.map(t => t.z));
      const a = r() < .5 ? f.filter(t => t.z === top)[0] : f[Math.floor(r() * f.length)];
      const rest = f.filter(t => t !== a), b = rest[Math.floor(r() * rest.length)];
      order.push([a, b]);
      live = live.filter(t => t !== a && t !== b);
    }
    if (!ok) continue;
    const ks = shuffled(kinds, r);
    order.forEach(([a, b], i) => { a.k = b.k = ks[i]; a.s = 2 * i; b.s = 2 * i + 1; });
    return true;
  }
  return false;
}

// Reparto difícil: simula a quien juega con la bandeja llena y pone la segunda ficha de cada pareja
// donde aún no se veía al coger la primera. depth: huecos que hay que llegar a usar. Siempre hay solución.
function dealHard(tiles, kinds, r, depth, bury) {
  const ks = shuffled(kinds, r), seen = new Map(), open = [];
  let live = tiles.slice(), left = kinds.length;
  const any = a => a[Math.floor(r() * a.length)], first = opening(tiles, r);
  freeOf(tiles).forEach(t => seen.set(t, 0));
  first.forEach((t, i) => { if (i % 2 === 0) left--; t.k = ks[left]; t.s = i; });
  live = live.filter(t => !first.includes(t));
  for (let s = first.length; live.length; s++) {
    const f = freeOf(live);
    f.forEach(t => { if (!seen.has(t)) seen.set(t, s); });
    let t;
    if (open.length && (open.length >= depth || !left || r() > .85)) {
      const g = open.splice(r() < .7 ? 0 : Math.floor(r() * open.length), 1)[0], hidden = f.filter(x => seen.get(x) > g.s);
      t = hidden.length && r() < bury ? any(hidden) : any(f);
      t.k = g.k;
    } else {
      t = any(f); t.k = ks[--left]; open.push({ k: t.k, s });
    }
    t.s = s; live = live.filter(x => x !== t);
  }
}

// Primeros niveles: cada dibujo sale dos veces y es imposible atascarse. Luego, hasta cuatro.
// groups: listas de dibujos (clásicas, chinas…). Se alternan para que haya de todas en cada tablero.
function mixKinds(groups, r) {
  const g = groups.map(l => shuffled(l, r)), out = [];
  while (g.some(l => l.length)) g.forEach(l => { if (l.length) out.push(l.pop()); });
  return out;
}
function newTiles(board, mirror, seed, level, groups, hard) {
  const r = rng(seed), tiles = slots(board, mirror), pairs = tiles.length / 2;
  const mix = hard ? 0 : Math.min(1, Math.max(0, (level - 4) / 16));
  const distinct = Math.min(groups.flat().length, Math.max(4, Math.round(pairs * (1 - .42 * mix))));
  const pool = mixKinds(groups, r).slice(0, distinct);
  const kinds = Array.from({ length: pairs }, (_, i) => pool[i % distinct]);
  tiles.forEach((t, i) => { t.id = i; });
  if (hard) dealHard(tiles, kinds, r, level < 2 ? 2 : level < 8 ? 3 : 4, Math.min(1, .5 + level * .06));
  else if (!deal(tiles, kinds, r)) throw new Error('sin solución: ' + board);
  return tiles;
}

// Baraja lo que queda. Si la forma no tiene arreglo (fichas apiladas), las extiende en llano.
function reshuffle(live, r, width) {
  const kinds = [];
  const byKind = {};
  live.forEach(t => { byKind[t.k] = (byKind[t.k] || 0) + 1; });
  for (const k in byKind) for (let i = 0; i < byKind[k] / 2; i++) kinds.push(+k);
  if (deal(live, kinds, r, 60)) return false;
  const cols = Math.min(4, width / 2), ox = Math.floor((width - cols * 2) / 2);
  live.forEach((t, i) => { t.x = ox + (i % cols) * 2; t.y = Math.floor(i / cols) * 2; t.z = 0; });
  deal(live, kinds, r);
  return true;
}

// Bandeja: caben CAP fichas; dos iguales se van. Llena, solo admite una pareja de las que tiene.
const CAP = 4;
const canTake = (t, hold) => hold.includes(t.k) || hold.length < CAP;
const isStuck = (board, hold) => board.length > 0 && !freeOf(board).some(t => canTake(t, hold));

// Pista: lista de fichas que conviene tocar ahora (una o dos). Busca un camino que gane.
function bestMove(board, hold, r, tries = 60) {
  const options = (cur, h) => {
    const f = freeOf(cur), m = f.filter(t => h.includes(t.k));
    if (m.length) return m.map(t => [t]);
    if (h.length >= CAP) return [];
    const p = pairsOf(cur);
    return p.length ? p : f.map(t => [t]);
  };
  // Si la solución con la que se repartió sigue valiendo, se sigue esa
  if (board.length && board.every(t => t.s >= 0)) {
    const o = board.slice().sort((a, b) => a.s - b.s);
    let h = hold.slice(), ok = true;
    for (const t of o) { if (!canTake(t, h)) { ok = false; break; } h = h.includes(t.k) ? h.filter(k => k !== t.k) : [...h, t.k]; }
    if (ok) return o[1] && o[0].k === o[1].k && !hold.includes(o[0].k) ? [o[0], o[1]] : [o[0]];
  }
  const first = options(board, hold);
  if (first.length < 2) return first[0] || null;
  for (let n = 0; n < tries; n++) {
    let cur = board, h = hold.slice(), start = null;
    while (cur.length) {
      const o = start ? options(cur, h) : first;
      if (!o.length) break;
      const mv = o[Math.floor(r() * o.length)];
      start = start || mv;
      mv.forEach(t => { h = h.includes(t.k) ? h.filter(k => k !== t.k) : [...h, t.k]; });
      cur = cur.filter(t => !mv.includes(t));
    }
    if (!cur.length) return start;
  }
  return first[0];
}
// Laberinto de n x n sin vueltas: de una casilla a otra solo hay un camino. open: salidas de cada casilla
// (1 arriba, 2 derecha, 4 abajo, 8 izquierda). Se sale de la 0 y la meta es la más lejana.
function maze(n, r) {
  const open = Array(n * n).fill(0), step = [-n, 1, n, -1], seen = new Set([0]), stack = [0];
  const inside = (c, d) => d === 0 ? c >= n : d === 1 ? c % n < n - 1 : d === 2 ? c < n * (n - 1) : c % n > 0;
  while (stack.length) {
    const c = stack[stack.length - 1], ways = [0, 1, 2, 3].filter(d => inside(c, d) && !seen.has(c + step[d]));
    if (!ways.length) { stack.pop(); continue; }
    const d = ways[Math.floor(r() * ways.length)], o = c + step[d];
    open[c] |= 1 << d; open[o] |= 1 << (d + 2) % 4; seen.add(o); stack.push(o);
  }
  const m = { n, open, end: 0 };
  let far = 0;
  for (let c = 1; c < n * n; c++) { const l = mazeWay(m, 0, c).length; if (l > far) { far = l; m.end = c; } }
  return m;
}
// Casillas que hay que pisar para ir de a hasta b, sin contar a
function mazeWay(m, a, b) {
  const step = [-m.n, 1, m.n, -1], from = new Map([[a, -1]]), out = [];
  for (const c of from.keys()) { if (c === b) break; for (let d = 0; d < 4; d++) if (m.open[c] & (1 << d) && !from.has(c + step[d])) from.set(c + step[d], c); }
  for (let c = b; c !== a && c !== undefined; c = from.get(c)) out.unshift(c);
  return out;
}
if (typeof module !== 'undefined') module.exports = { COLS, ROWS_MAX, BOARDS, LEVELS, CAP, rng, slots, near, stateOf, freeOf, pairsOf, playsOf, START, canTake, isStuck, newTiles, reshuffle, bestMove, maze, mazeWay };
