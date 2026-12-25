// Partida, pantallas y guardado de Mahjong del Patio.
{
const $ = id => document.getElementById(id), KEY = 'mahjong-del-patio', SLOTS = 18;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const cap = s => s[0].toUpperCase() + s.slice(1);
let S = { level: 1, done: [], wins: 0, debts: [], revs: 0, pts: 0, best: {}, album: {}, today: '', opt: { sfx: true, music: true, dim: true, hard: true, patio: false }, game: null, park: {} };
let els = new Map(), held = new Map(), freshPot = false, after = 1, page = 0;

$('defs').innerHTML = MOTIFS.map((m, i) => `<symbol id="m${i}" viewBox="0 0 60 ${m[2] || 60}" overflow="visible">${m[1]}</symbol>`).join('');

// Móviles antiguos sin <dialog>: lo justo para abrir y cerrar
if (!('showModal' in document.createElement('dialog'))) document.querySelectorAll('dialog').forEach(d => {
  d.classList.add('simple'); d.setAttribute('role', 'dialog');
  Object.defineProperty(d, 'open', { get: () => d.hasAttribute('open') });
  d.showModal = () => d.setAttribute('open', ''); d.close = () => d.removeAttribute('open');
});

/* ---------- Guardado ---------- */
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
function load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }
function adopt(d) {
  if (!d || !(d.level >= 1)) return;
  S = { ...S, ...d, opt: { ...S.opt, ...d.opt } };
  S.level = Math.min(S.level, LEVELS + 1);
  S.debts = (Array.isArray(S.debts) ? S.debts : []).filter(i => FAVORS[i]);
  S.pts = d.pts > 0 ? Math.floor(d.pts) : 0; S.best = {};
  for (const n in d.best || {}) if ([1, 2, 3].includes(d.best[n])) S.best[n] = d.best[n];
  S.album = {}; S.revs = d.revs > 0 ? Math.floor(d.revs) : 0;
  for (const k in d.album || {}) if (MOTIFS[k] && d.album[k] > 0) S.album[k] = Math.min(9999, +d.album[k]);
  if (!Array.isArray(d.done)) S.done = Array.from({ length: S.level - 1 }, (_, i) => i + 1); // de antes de los 500 niveles
  const g = S.game, sane = x => x && x.b >= 0 && x.b < LEVELS && Array.isArray(x.tiles) && x.tiles.some(t => !t.g) && x.tiles.every(t => MOTIFS[t.k]);
  const p = S.park || {}; S.park = {};
  for (const m of ['level', 'hoy']) if (sane(p[m]) && Array.isArray(p[m].tray)) S.park[m] = p[m];
  if (g && !sane(g)) S.game = null;
  else if (g && !Array.isArray(g.tray)) { g.tray = []; g.undo = g.undo.map(u => [u, []]); } // partidas de antes de la bandeja
  if (S.game && d.opt && d.opt.patio === undefined) { // partidas de antes de las fichas chinas
    const to = mixKinds(GROUPS, rng(S.game.seed));
    S.game.tiles.forEach(t => { t.k = to[t.k]; });
    S.game.undo.forEach(u => u[0].forEach(t => { t[3] = to[t[3]]; }));
  }
  [S.game, S.park.level, S.park.hoy].forEach(g => { plain(g); refit(g); });
}
// Partidas de cuando había fichas de letras chinas: cada una pasa a ser otra que no esté ya en la mesa
function plain(g) {
  if (!g) return;
  const inUse = [...PATIO, ...GROUPS.flat()], here = new Set(g.tiles.map(t => t.k)), to = new Map();
  const spare = mixKinds(GROUPS, rng(g.seed)).filter(k => !here.has(k));
  here.forEach(k => { if (!inUse.includes(k)) to.set(k, spare.length ? spare.shift() : GROUPS[0][to.size % 18]); });
  if (!to.size) return;
  g.tiles.forEach(t => { t.k = to.get(t.k) ?? t.k; });
  (g.undo || []).forEach(u => u[0].forEach(t => { t[3] = to.get(t[3]) ?? t[3]; }));
}

// Partidas de cuando los tableros eran más anchos: lo que queda pasa al tablero nuevo del mismo nivel, con las fichas grandes
function refit(g) {
  if (!g || g.W <= 2 * COLS && g.H <= 2 * ROWS_MAX) return;
  g.tray.forEach(id => { g.tiles[id].g = 0; }); g.tray = []; g.undo = [];
  const spots = slots(g.b, false).sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x), rest = g.tiles.filter(t => !t.g).sort((a, b) => a.k - b.k);
  while (rest.length > spots.length) rest.splice(-2).forEach(t => { t.g = 1; }); // por parejas
  rest.forEach((t, i) => Object.assign(t, spots[i])); // de abajo arriba: ninguna queda en el aire
  const max = k => Math.max(...rest.map(t => t[k]));
  g.W = max('x') + 2; reshuffle(rest, Math.random, g.W);
  g.W = max('x') + 2; g.H = max('y') + 2; g.Z = max('z');
}

/* ---------- Partidas ---------- */
const dayKey = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
// t.g: 0 en la mesa, 1 fuera, 2 en la bandeja
const live = () => S.game.tiles.filter(t => !t.g);
const hold = () => S.game.tray.map(id => S.game.tiles[id]);
const kinds = () => hold().map(t => t.k);
const pairsLeft = () => (live().length + S.game.tray.length) / 2;

function begin(mode, b, mir, seed, level) {
  const hard = S.opt.hard, tiles = newTiles(b, mir, seed, level, S.opt.patio ? [PATIO, GROUPS[2]] : GROUPS, hard).map(t => ({ ...t, g: 0 }));
  const max = k => Math.max(...tiles.map(t => t[k]));
  S.game = { mode, b, mir, seed, level, tiles, W: max('x') + 2, H: max('y') + 2, Z: max('z'), tray: [], undo: [], run: 0, pts: 0, jar: 0, used: 0, aids: hard ? { hint: 3, mix: 2, undo: 5 } : null };
  save(); show('game', true);
}
// El nivel y el tablero de hoy se guardan por separado: empezar uno no borra el otro a medias
const setAside = mode => { if (S.game && S.game.mode !== mode) S.park[S.game.mode] = S.game; };
const enter = () => { show('game'); if (isStuck(live(), kinds())) stuck(); };
function resume(mode) { setAside(mode); S.game = S.park[mode]; delete S.park[mode]; save(); enter(); }
function playLevel(n) {
  if (n > LEVELS) return acts.boards();
  if (S.game && S.game.mode === 'level' && S.game.level === n) return enter();
  if (!(S.game && S.game.mode === 'level') && S.park.level && S.park.level.level === n) return resume('level');
  setAside('level'); delete S.park.level;
  begin('level', n - 1, false, n * 7919 + 13, n);
}
function playToday() {
  const k = dayKey();
  if (S.game && S.game.mode === 'hoy' && S.game.seed === k) return enter();
  if (S.park.hoy && S.park.hoy.seed === k) return resume('hoy');
  setAside('hoy'); delete S.park.hoy;
  begin('hoy', (k * 7) % LEVELS, false, k, 10);
}
const title = g => g.mode === 'hoy' ? 'Tablero de hoy' : g.mode === 'level' ? `Nivel ${g.level}` : BOARDS[g.b][0];

/* ---------- Pantallas ---------- */
function show(view, deal) {
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
  $('home').hidden = view !== 'home'; $('game').hidden = view !== 'game';
  if (view === 'home') drawHome(); else drawGame(deal);
  scrollTo(0, 0);
}
function drawHome() {
  if (!S.game && S.park.level) { S.game = S.park.level; delete S.park.level; save(); }
  const shown = S.wins ? (S.wins - 1) % SLOTS + 1 : 0, first = S.wins - shown, patio = Math.floor(first / SLOTS) + 1;
  const hook = `<svg viewBox="0 0 80 100"><ellipse cx="44" cy="66" rx="22" ry="7" fill="none" stroke="#1c2f5a" stroke-opacity=".12" stroke-width="4"/><ellipse cx="40" cy="61" rx="22" ry="7" fill="none" stroke="#6d7a94" stroke-width="3.500"/><circle cx="40" cy="53" r="3.500" fill="#6d7a94"/></svg>`;
  $('pots').innerHTML = Array.from({ length: SLOTS }, (_, i) => `<div${freshPot && i === shown - 1 ? ' class="new"' : ''}>${i < shown ? pot(first + i) : hook}</div>`).join('');
  freshPot = false;
  const h = new Date().getHours();
  $('home').className = h >= 21 || h < 7 ? 'noche' : h >= 19 ? 'tarde' : '';
  $('miau').hidden = true;
  $('debt').hidden = !S.debts.length;
  $('debt').textContent = S.debts.length === 1 ? 'Le debes una cosita a Ylay' : `Le debes ${S.debts.length} cositas a Ylay`;
  $('count').textContent = !S.wins ? 'Gana tableros y llena el patio, miarma' : (patio > 1 ? `Patio ${patio}: ` : 'Tu patio: ') + `${shown} de ${SLOTS} macetas` + (S.pts ? ` · ${num(S.pts)} de arte` : '');
  const g = S.game;
  $('play').innerHTML = g ? `¡Sigue, miarma!<small>${title(g)}, quedan ${pairsLeft()} parejas</small>` : S.level > LEVELS ? 'Elegir nivel<small>¡Te has pasao los 500!</small>' : `¡Arsa, a jugar!<small>Nivel ${S.level} de ${LEVELS}</small>`;
  $('today').innerHTML = `Tablero de hoy<small>${[S.game, S.park.hoy].some(x => x && x.mode === 'hoy' && x.seed === dayKey()) ? 'Lo tienes a medias' : S.today === dayKey() ? 'Ya lo has ganao' : 'Uno nuevo ca día'}</small>`;
  const n = prizes();
  $('things').innerHTML = `Colecciones<small>${n ? n === 1 ? '1 tontería' : n + ' tonterías' : 'Todo a 1 €'}</small>`;
}
function mini(b) {
  const s = slots(b, false), w = Math.max(...s.map(t => t.x)) + 2, h = Math.max(...s.map(t => t.y)) + 2;
  return `<svg viewBox="-1 -5 ${w * 5 + 2} ${h * 6.5 + 8}" aria-hidden="true">${s.map(t => `<rect x="${t.x * 5 + .4}" y="${t.y * 6.5 - t.z * 1.6 + 1.6}" width="9.200" height="12" rx="1.500" fill="#c4663c"/><rect x="${t.x * 5 + .4}" y="${t.y * 6.5 - t.z * 1.6}" width="9.200" height="12" rx="1.500" fill="${['#b7cbea', '#d9e5f6', '#fff', '#ffe9a8', '#ffcb3d'][t.z]}"/>`).join('')}</svg>`;
}

const PAGE = 20;
function drawLevels(p) {
  page = Math.max(0, Math.min(LEVELS / PAGE - 1, p));
  const first = page * PAGE + 1, done = new Set(S.done);
  $('range').textContent = `Niveles ${first} a ${first + PAGE - 1}`;
  $('hops').innerHTML = [0, 100, 200, 300, 400].map(n => `<button data-act="jump" data-p="${n / PAGE}" aria-pressed="${Math.floor((first - 1) / 100) * 100 === n}">${n + 1}</button>`).join('');
  $('lista').innerHTML = Array.from({ length: PAGE }, (_, i) => first + i).map(n => `<button data-act="level" data-n="${n}" class="${n === S.level ? 'ahora' : ''}">${mini(n - 1)}<span>Nivel ${n}<small>${done.has(n) ? S.best[n] ? flowers(S.best[n]) : 'Superao' : n === S.level ? 'Te toca este' : slots(n - 1).length + ' fichas'}</small></span></button>`).join('');
  $('prev').disabled = !page; $('more').disabled = page === LEVELS / PAGE - 1;
  $('boards').scrollTop = 0;
}

/* ---------- Tablero ---------- */
function drawGame(deal) {
  const g = S.game;
  els = new Map(); held = new Map();
  $('tray').querySelectorAll('.t').forEach(e => e.remove());
  $('board').className = S.opt.dim ? 'dim' : '';
  $('board').replaceChildren(...live().sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x).map((t, i) => {
    const e = document.createElement('button');
    e.className = `t p${Math.min(4, t.z)}` + (deal ? ' in' : '');
    if (deal) { e.style.animationDelay = i * 9 + 'ms'; setTimeout(() => e.classList.remove('in'), 460 + i * 9); }
    e.innerHTML = `<i>${motif(t.k)}</i>`;
    e.onclick = () => tap(t);
    els.set(t.id, e);
    return e;
  }));
  $('game').className = 'e' + (g.mode === 'level' ? Math.floor((g.level - 1) / 10) % 5 : g.seed % 5); // el paisaje cambia cada 10 niveles
  $('name').textContent = title(g) + (g.mode === 'level' ? ` de ${LEVELS}` : '');
  layout(); refresh();
  say(g.mode === 'level' && g.level < 3 ? 'Toca una ficha clara y luego su pareja.' : '');
  guide();
}
// Primer nivel, la primera vez: el juego señala las tres primeras parejas
function guide() {
  const g = S.game, left = pairsLeft();
  if (!g || g.mode !== 'level' || g.level !== 1 || S.done.includes(1) || left < 5) return;
  if (left === 5) { if (!g.tray.length) say('¡Mu bien! Ahora sigue tú.'); return; }
  const p = bestMove(live(), kinds(), Math.random);
  if (!p) return;
  els.get(p[0].id).classList.add('hint');
  say(kinds().includes(p[0].k) ? 'Ahora toca su pareja, la que brilla.' : 'Toca la ficha que brilla.');
}
function layout() {
  const g = S.game, box = $('wrap');
  if (!g || $('game').hidden) return;
  const cw = box.clientWidth, ch = box.clientHeight, cols = g.W / 2, rows = g.H / 2, D = .13, wide = Math.min(120, cw / cols);
  // si falta altura, la ficha se achata un poco para poder ser más ancha
  const R = Math.max(1.12, Math.min(1.28, (ch / wide - (g.Z + 1.5) * D) / rows));
  const w = Math.min(wide, ch / (rows * R + (g.Z + 1.5) * D)), h = w * R, d = w * D;
  const ox = (cw - w * cols) / 2, oy = (ch - h * rows - d * (g.Z + 1)) / 2 + d * g.Z, st = $('board').style;
  st.setProperty('--w', w - 3 + 'px'); st.setProperty('--fh', h - d - 2 + 'px'); st.setProperty('--d', d + 'px');
  g.tiles.forEach(t => {
    const e = els.get(t.id);
    if (e) { e.style.left = ox + t.x * w / 2 + 1.5 + 'px'; e.style.top = oy + t.y * h / 2 - t.z * d + 'px'; e.style.zIndex = t.z * 1000 + t.y * 20 + t.x; }
  });
  drawTray();
}
function refresh() {
  const l = live(), ks = kinds();
  l.forEach(t => {
    const e = els.get(t.id), st = stateOf(t, l);
    e.classList.toggle('no', st !== 'libre' || !canTake(t, ks)); e.classList.remove('hint');
    e.setAttribute('aria-label', `${cap(MOTIFS[t.k][0])}, ${st}`);
  });
  const n = pairsLeft();
  $('left').innerHTML = `${n === 1 ? '1 pareja' : n + ' parejas'} · <b>${num(S.game.pts || 0)}</b>`;
  drawAids();
  $('mix').classList.remove('aviso');
}
// En modo difícil cada tablero trae ayudas contadas; en fácil, aids es null y no hay límite
const has = k => !S.game.aids || S.game.aids[k] > 0;
const spend = k => { S.game.used = (S.game.used || 0) + 1; if (S.game.aids) S.game.aids[k]--; };
function drawAids() {
  const g = S.game;
  for (const k of ['undo', 'hint', 'mix']) {
    const b = $(k).querySelector('b'), out = !has(k);
    $(k).disabled = k === 'undo' && !g.undo.length;
    b.classList.toggle('love', out);
    if (out) b.innerHTML = heart; else b.textContent = g.aids ? g.aids[k] : '';
  }
}
const say = t => { $('say').textContent = t; };

function tap(t) {
  if (t.g) return;
  const g = S.game, st = stateOf(t, live()), e = els.get(t.id), no = msg => { shake(e); Sound.play('no'); say(msg); };
  if (st === 'tapada') {
    const over = live().filter(b => b.z > t.z && near(b, t)).map(b => els.get(b.id)); // señala las que la tapan
    over.forEach(o => { o.classList.add('tapa'); setTimeout(() => o.classList.remove('tapa'), 1100); });
    return no(any(NOPE.tapada));
  }
  if (st === 'encajada') return no(any(NOPE.encajada));
  if (!canTake(t, kinds())) { shake($('tray')); return no('No cabe: toca una igual a las de arriba.'); }
  remember();
  const from = e.getBoundingClientRect(), mate = hold().find(x => x.k === t.k);
  let news = '';
  e.remove(); els.delete(t.id);
  if (mate) {
    g.tray = g.tray.filter(id => id !== mate.id);
    t.g = mate.g = 1; g.run++;
    const run = g.run, by = Math.min(5, 1 + Math.floor(run / 3)), gain = 10 * by; // cada tres parejas seguidas valen más
    g.pts = (g.pts || 0) + gain; g.jar = (g.jar || 0) + 1;
    news = stick(t.k);
    const big = news[1] ? '¡Colección!' : OLES[run] && any(OLES[run]), full = g.jar >= JAR;
    if (full) g.jar = 0;
    Sound.play('pick', 3);
    clash(held.get(mate.id), t.k, from, (x, y) => { // en el momento del golpe
      Sound.play('match', run - 1); buzz(big ? [20, 40, 30] : 18); jolt(big ? 7 : 3);
      floater(x, y, '+' + gain, by > 1 ? 'x' + by : '');
      if (big) { ole(big); Sound.play('ole', Math.floor(run / 6)); fireworks(3); } else if (news[0]) Sound.play('sticker');
      if (full && S.game === g) setTimeout(() => surprise(g), big ? 950 : 380);
    });
    held.delete(mate.id);
  } else {
    g.tray.push(t.id); t.g = 2;
    Sound.play('pick', g.tray.length - 1); buzz(7);
  }
  drawTray();
  if (!mate) fly(held.get(t.id), from);
  if (!live().length) return win();
  refresh(); save();
  const n = g.tray.length, pl = pairsLeft();
  say(mate ? news[0] || (pl <= 3 ? pl === 1 ? '¡La última, la última!' : `¡Que lo tienes, miarma! Quedan ${pl}.` : '') : n === CAP ? 'Está hasta arriba: toca una igual.' : n === CAP - 1 ? 'Cuidaíto, que queda un hueco na más.' : `Busca la pareja: ${MOTIFS[t.k][0]}.`);
  guide();
  if (isStuck(live(), kinds())) setTimeout(() => { if (S.game === g && isStuck(live(), kinds())) stuck(); }, 650);
}
const shake = e => { e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); };
const snap = () => [S.game.tiles.map(t => [t.x, t.y, t.z, t.k, t.g, t.s]), S.game.tray.slice(), S.game.pts || 0];
function remember() { S.game.undo.push(snap()); if (S.game.undo.length > 30) S.game.undo.shift(); }

/* ---------- Alegrías: puntos, golpes y regalos ---------- */
const JAR = 6; // parejas que llenan el bote de la bandeja
const num = n => n.toLocaleString('es-ES');
const flowers = n => `<span class="flores" role="img" aria-label="${n} de 3 claveles">${[1, 2, 3].map(i => `<svg viewBox="0 0 60 60" class="${i <= n ? '' : 'no'}"><use href="#m7"/></svg>`).join('')}</span>`;
const buzz = p => { if (S.opt.sfx && navigator.userActivation?.hasBeenActive) try { navigator.vibrate?.(p); } catch {} };
const jolt = d => { if (!calm) $('wrap').animate([{ transform: 'none' }, { transform: `translate(${-d / 2}px,${d}px)` }, { transform: `translate(${d / 2}px,${-d / 2}px)` }, { transform: 'none' }], { duration: 170 }); };
function floater(x, y, text, extra) {
  const p = document.createElement('p'), top = $('game').getBoundingClientRect();
  p.className = 'suma'; p.setAttribute('aria-hidden', 'true'); p.innerHTML = text + (extra ? `<small>${extra}</small>` : '');
  p.style.left = x - top.left + 'px'; p.style.top = y - top.top + 'px';
  $('game').append(p); setTimeout(() => p.remove(), 950);
}
function fireworks(n) {
  for (let i = 0; i < n; i++) setTimeout(() => shards(innerWidth * (.15 + Math.random() * .7), innerHeight * (.25 + Math.random() * .3), 24, ['#ffcb3d', '#fff', '#ef6fa3', '#35c6ee', '#5fdc6a']), i * 150);
}
// Bote lleno: regalito al azar. En modo fácil las ayudas no se acaban, así que siempre son puntos
function surprise(g) {
  if (S.game !== g || $('game').hidden || !live().length) return;
  const r = Math.random(), a = g.aids;
  let what;
  if (a && r < .2) { a.hint++; what = 'una pista'; }
  else if (a && r < .32) { a.undo++; what = 'un deshacer'; }
  else if (a && r < .4) { a.mix++; what = 'un barajar'; }
  else { const p = any([50, 50, 50, 100, 100, 250]); g.pts += p; what = p + ' puntos de arte'; }
  ole('¡Regalito!'); say(`Te llevas ${what}. ¡Ole!`); Sound.play('gift'); buzz([15, 30, 15, 30, 40]);
  const b = $('bote').getBoundingClientRect();
  shards(b.left + b.width / 2, b.top, 34, ['#ffcb3d', '#ffe79a', '#fff', '#d42a41']);
  refresh(); drawTray(); save();
}

/* ---------- Bandeja ---------- */
function plate(k) {
  const e = document.createElement('span');
  e.className = 't'; e.innerHTML = `<i>${motif(k)}</i>`; $('tray').append(e);
  return e;
}
function drawTray() {
  const list = hold(), holes = $('tray').querySelectorAll('.hueco');
  list.forEach((t, i) => {
    if (!held.has(t.id)) held.set(t.id, plate(t.k));
    const s = held.get(t.id).style;
    s.left = holes[i].offsetLeft + 'px'; s.top = holes[i].offsetTop + 'px';
  });
  $('bote').style.setProperty('--n', (S.game.jar || 0) / JAR);
  $('tray').classList.toggle('llena', list.length >= CAP);
  $('tray').setAttribute('aria-label', `Bandeja, ${list.length} de ${CAP}: ${list.map(t => MOTIFS[t.k][0]).join(', ') || 'vacía'}`);
}
function fly(e, from) {
  const r = e.getBoundingClientRect();
  if (!calm) e.animate([{ transform: `translate(${from.left - r.left}px,${from.top - r.top}px) scale(${from.width / r.width})` }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.3,.7,.3,1)' });
}
function stuck() {
  const mix = has('mix'), undo = has('undo') && S.game.undo.length > 0;
  say('Bandeja llena y sin pareja. Ofú.');
  $('mix').classList.toggle('aviso', mix);
  $('stuck').querySelector('[data-act=mix]').hidden = !mix;
  $('stuck').querySelector('[data-act=undo]').hidden = !undo;
  $('stucktext').textContent = 'No hay ninguna ficha libre igual a las cuatro de arriba. ' + (mix ? 'No pasa na: baraja o revive.' : 'No pasa na: revive y sigue donde estabas.');
  if (!document.querySelector('dialog[open]') && !$('game').hidden) $('stuck').showModal();
}
function win() {
  const g = S.game;
  let prize = 0;
  const stars = !g.used ? 3 : g.used <= 3 ? 2 : 1, total = (g.pts || 0) + stars * 50, record = g.mode === 'level' && stars > (S.best[g.level] || 0);
  S.pts += total; if (record) S.best[g.level] = stars;
  S.game = null; S.wins++; freshPot = true;
  if (g.mode === 'level') {
    if (!S.done.includes(g.level)) { S.done.push(g.level); if (S.done.length % PRIZE === 0) prize = prizes(); }
    S.level = Math.max(S.level, g.level + 1);
    // al pasar del último, vuelve al primero que quede pendiente
    if (S.level > LEVELS) { S.level = 1; while (S.done.includes(S.level)) S.level++; }
  }
  after = g.mode === 'level' && g.level < LEVELS ? g.level + 1 : g.mode === 'hoy' && S.park.level ? S.park.level.level : S.level;
  if (g.mode === 'hoy') S.today = dayKey();
  save();
  $('left').textContent = '¡Terminado!'; $('undo').disabled = true;
  const shown = (S.wins - 1) % SLOTS + 1;
  $('wintitle').textContent = g.mode === 'level' ? (S.level > LEVELS ? '¡Te has pasao los 500 niveles!' : `¡Nivel ${g.level} superao!`) : '¡Tablero limpio!';
  $('win').querySelector('[data-act=next]').hidden = after > LEVELS;
  $('prize').innerHTML = pot(S.wins - 1);
  $('wintext').textContent = `Has ganao ${PLANTS[(S.wins - 1) % PLANTS.length][0]}. ` + (shown === SLOTS ? '¡Has llenao el patio! Empiezas uno nuevo.' : `Llevas ${shown} de ${SLOTS} macetas.`);
  const left = PRIZE - S.done.length % PRIZE;
  $('wingap').textContent = g.mode !== 'level' || prizes() >= PRIZES.length ? '' : left === 1 ? '¡Al próximo nivel te cae algo del todo a 1\u00a0€!' : `Te faltan ${left} niveles pa la próxima tontería del todo a 1\u00a0€.`;
  $('winbar').hidden = !$('wingap').textContent; $('winbar').style.setProperty('--n', (S.done.length % PRIZE) / PRIZE);
  $('winnote').firstChild.textContent = stars === 3 ? '¡Sin una sola ayuda! ' + any(CHEERS) : any(CHEERS);
  score = [stars, total];
  setTimeout(() => {
    if ($('game').hidden || S.game) return;
    Sound.play('win');
    if (prize) showPrize(prize - 1, true); else openWin();
    for (let i = 0; i < 8; i++) setTimeout(() => shards(innerWidth * (.15 + i % 5 * .175), innerHeight * (.2 + (i > 4) * .15), 26, ['#ef6fa3', '#d42a41', '#ffcb3d', '#fff']), i * 130);
  }, 700);
}

// Claveles de uno en uno y los puntos subiendo
let score = [1, 0];
function openWin() {
  const [stars, total] = score, box = $('claveles'), tag = $('winpts').firstChild;
  box.innerHTML = flowers(0); tag.textContent = calm ? num(total) : '0';
  $('win').showModal();
  const open = () => $('win').open && !S.game;
  [...box.querySelectorAll('svg')].slice(0, stars).forEach((e, i) => setTimeout(() => { if (!open()) return; e.classList.remove('no'); e.classList.add('sale'); Sound.play('star', i); buzz(15); }, 350 + i * 330));
  if (calm) return;
  for (let i = 1; i <= 16; i++) setTimeout(() => { if (!open()) return; tag.textContent = num(Math.round(total * i / 16)); Sound.play('tick', i); }, 400 + stars * 330 + i * 45);
}

/* ---------- Colecciones ---------- */
const any = list => list[Math.floor(Math.random() * list.length)];
const prizes = () => Math.min(PRIZES.length, Math.floor(S.done.length / PRIZE));
const toy = p => `<svg viewBox="0 0 80 80" aria-hidden="true">${p[2]}</svg>`;
const got = k => (S.album[k] || 0) >= CROMO;
// Apunta una pareja en el álbum. Devuelve [aviso, ¿colección completa?]
function stick(k) {
  S.album[k] = (S.album[k] || 0) + 1;
  if (S.album[k] !== CROMO) return ['', false];
  const set = SETS.find(s => s[1].includes(k)), full = set[1].every(got);
  return full ? [`«${set[0]}» completa. ${set[2]}`, true] : [`Cromo nuevo: ${MOTIFS[k][0]}.`, false];
}
let fresh = false; // true: premio recién ganado, al cerrarlo sigue la pantalla de victoria
function showPrize(i, won) {
  const p = PRIZES[i];
  fresh = won;
  $('premiotit').textContent = won ? `¡Has desbloqueao ${p[0]}!` : cap(p[0].replace(/^(un|una|unos|unas|el) /, ''));
  $('premiodib').innerHTML = toy(p); $('premiotxt').textContent = p[1];
  $('premionum').textContent = `${p[3] ? 'Premio gordo' : 'Tontería'} número ${i + 1} de ${PRIZES.length}. Valorao en 1\u00a0€.`;
  $('premio').className = p[3] ? 'gordo' : ''; $('bolsa').textContent = won ? '¡Pa la saca!' : 'A la saca otra vez';
  $('premio').showModal(); if (!won) Sound.play('pick');
}
function drawThings() {
  const n = prizes(), left = PRIZE - S.done.length % PRIZE;
  $('bazar').innerHTML = PRIZES.map((p, i) => i < n ? `<button data-act="toy" data-i="${i}" class="${p[3] ? 'gordo' : ''}">${toy(p)}<span>${cap(p[0].replace(/^(un|una|unos|unas|el) /, ''))}</span></button>` : `<div class="${p[3] ? 'gordo' : ''}"><b aria-hidden="true">?</b><span>Con ${(i + 1) * PRIZE} niveles</span></div>`).join('');
  $('bazarn').textContent = `${n} de ${PRIZES.length}`;
  $('bazartxt').textContent = n < PRIZES.length ? `Ca ${PRIZE} niveles que te pasas, una tontería. Te ${left === 1 ? 'falta 1' : 'faltan ' + left}.` : 'Lo tienes to. El bazar es tuyo.';
  $('albumes').innerHTML = SETS.map(([name, list, , note]) => {
    const c = list.filter(got).length;
    return `<details><summary>${name}<b>${c === list.length ? '¡Completa!' : c + ' de ' + list.length}</b></summary>${note ? `<p>${note}</p>` : ''}<div class="cromos">${list.map(k => `<div class="${got(k) ? 'si' : ''}" role="img" aria-label="${cap(MOTIFS[k][0])}, ${got(k) ? 'conseguida' : (S.album[k] || 0) + ' de ' + CROMO}"><i>${motif(k)}</i><small>${got(k) ? '✓' : (S.album[k] || 0) + '/' + CROMO}</small></div>`).join('')}</div></details>`;
  }).join('');
}

/* ---------- Favores a Ylay ---------- */
const ASK = { revive: 'Pa revivir…', hint: '¿Otra pista, miarma?', mix: '¿Otra vez a barajar?', undo: '¿Más deshacer?' };
const GIFT = {
  revive: () => { S.game.used = (S.game.used || 0) + 2; deck(); if (S.game.aids) { S.game.aids.hint++; S.game.aids.mix++; } ole('¡Revives, ole!'); say('La bandeja está vacía. ¡Venga, al lío!'); },
  hint: () => { S.game.aids.hint += 2; say('Ea, 2 pistas más pa ti.'); },
  mix: () => { S.game.aids.mix++; say('Ea, puedes barajar otra vez.'); },
  undo: () => { S.game.aids.undo += 3; say('Ea, puedes deshacer 3 veces más.'); },
};
let want = '', favor = 0;
function ask(kind) {
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
  want = kind; $('retotitle').textContent = ASK[kind];
  pickFavor(S.game.asked ? -1 : 0); // el primero de cada tablero siempre es el beso
  S.game.asked = 1;
  $('reto').showModal();
}
function pickFavor(i) {
  if (i < 0) do i = Math.floor(Math.random() * FAVORS.length); while (i === favor);
  favor = i;
  $('retotext').textContent = FAVORS[i][0]; $('hecho').textContent = FAVORS[i][1]; $('retonota').textContent = '';
}
function grant(text, wait) {
  const g = S.game, kind = want;
  $('retonota').textContent = text[0]; $('reto').classList.add('mira');
  setTimeout(() => { $('retonota').textContent = text[1]; Sound.play('hint'); }, wait);
  setTimeout(() => {
    $('reto').classList.remove('mira'); $('reto').close();
    if (S.game !== g || $('game').hidden) return;
    gift(kind);
  }, wait + 1300);
}
function gift(kind) {
  GIFT[kind](); drawAids(); save();
  for (const x of [.3, .5, .7]) shards(innerWidth * x, innerHeight * .4, 16, ['#ff6b81', '#d42a41', '#ffd3dc', '#ffcb3d']);
}

/* ---------- Minijuegos para revivir ---------- */
// Uno sí y uno no toca laberinto; entre medias, los demás por turnos
const minis = MINIS.filter(m => !(calm && m.moves));
const nextMini = () => S.revs % 2 ? 1 + (S.revs - 1) / 2 % (minis.length - 1) : 0;
let which = 0, turn = 0, ctx = null;
const endMini = () => { turn++; ctx = null; $('mini').classList.remove('mira'); if ($('mini').open) $('mini').close(); };
function playMini(i) {
  const g = S.game, my = ++turn, m = minis[which = i];
  let fails = 0;
  const kiss = () => { $('minibeso').hidden = false; };
  document.querySelectorAll('dialog[open]').forEach(d => { if (d !== $('mini')) d.close(); });
  $('minitit').textContent = m.title; $('minitxt').textContent = m.text; $('minisay').textContent = '';
  $('minipad').hidden = !m.pad; $('minibeso').hidden = true; $('minibox').removeAttribute('style');
  const c = ctx = {
    level: g.level, calm, steer: null,
    alive: () => my === turn && S.game === g && $('mini').open,
    wait: ms => new Promise(r => setTimeout(r, ms)),
    tell: t => { if (my === turn) $('minisay').textContent = t; },
    note: n => { if (my === turn) Sound.play('note', n); },
    // Atascarse aquí no puede ser el final: a los dos fallos, o al rato, vale un beso
    lost: t => { if (!c.alive()) return; Sound.play('no'); c.tell(t); if (++fails >= 2) kiss(); },
    won: () => {
      if (!c.alive() || $('mini').classList.contains('mira')) return;
      $('mini').classList.add('mira'); c.tell(any(REVIVED)); Sound.play('hint');
      setTimeout(() => { if (!c.alive()) return; endMini(); S.revs++; gift('revive'); }, 1500);
    },
  };
  if (!$('mini').open) $('mini').showModal();
  $('mini').scrollTop = 0;
  m.start($('minibox'), c);
  setTimeout(() => { if (c.alive()) kiss(); }, 60000);
}
// Devuelve la bandeja a la mesa y baraja
function deck() {
  const g = S.game;
  remember();
  hold().forEach(t => { t.g = 0; }); g.tray = [];
  reshuffle(live(), Math.random, g.W);
  g.run = 0; show('game', true); Sound.play('mix');
}

/* ---------- Ayudas ---------- */
let purr = 0;
function drawDebts() {
  $('debe').innerHTML = S.debts.map((f, i) => `<p>${FAVORS[f][2]}<button class="btn" data-act="pay" data-i="${i}">Pagao</button></p>`).join('') || '<p>To pagao. Aunque un beso de más nunca sobra.</p>';
}
const acts = {
  home: () => show('home'),
  play: () => S.game ? enter() : playLevel(S.level),
  next: () => playLevel(after),
  today: playToday,
  help: () => $('help').showModal(),
  close: e => e.closest('dialog').close(),
  settings: () => { for (const k in S.opt) $('o-' + k).checked = S.opt[k]; $('again').hidden = $('game').hidden || !S.game; $('settings').showModal(); },
  boards: () => { drawLevels(Math.floor((Math.min(S.level, LEVELS) - 1) / PAGE)); $('boards').showModal(); $('boards').scrollTop = 0; },
  level: e => playLevel(+e.dataset.n),
  page: e => drawLevels(page + +e.dataset.d),
  jump: e => drawLevels(+e.dataset.p),
  again: () => { const g = S.game; begin(g.mode, g.b, g.mir, g.seed, g.level); },
  undo: () => {
    const g = S.game;
    if (!g || !g.undo.length) return;
    if (!has('undo')) return ask('undo');
    spend('undo');
    const prev = g.undo.pop();
    g.tiles.forEach((t, i) => { [t.x, t.y, t.z, t.k, t.g, t.s] = prev[0][i]; });
    g.tray = prev[1]; g.pts = prev[2] ?? g.pts;
    g.run = 0; show('game'); Sound.play('pick'); save();
  },
  hint: () => {
    if (!S.game) return;
    if (document.querySelector('.t.hint')) return;
    if (!has('hint')) return ask('hint');
    const ks = kinds(), p = bestMove(live(), ks, Math.random);
    if (!p) return stuck();
    spend('hint'); S.game.run = 0; refresh(); save();
    p.forEach(t => els.get(t.id).classList.add('hint'));
    Sound.play('hint'); say((p[1] ? 'Prueba con estas dos: ' : ks.includes(p[0].k) ? 'Hace pareja con la de arriba: ' : 'Sube esta a la bandeja: ') + MOTIFS[p[0].k][0] + '.');
  },
  mix: () => {
    if (!S.game) return;
    if (!has('mix')) return ask('mix');
    spend('mix'); deck(); say('Ea, to barajao.'); save();
  },
  revive: () => { if (S.game) playMini(nextMini()); },
  othermini: () => playMini((which + 1) % minis.length),
  steer: e => ctx?.steer?.(+e.dataset.d),
  kissmini: () => { endMini(); ask('revive'); },
  leavemini: () => { endMini(); if (S.game && isStuck(live(), kinds())) stuck(); },
  did: () => grant(['Preguntándole a Ylay…', any(VERDICTS)], 1500),
  owe: () => { S.debts.push(favor); grant(['Apuntao en la libreta…', 'Que Ylay no se olvida, ¿eh?'], 900); },
  swap: () => pickFavor(-1),
  nope: () => { $('reto').close(); if (S.game && isStuck(live(), kinds())) stuck(); },
  things: () => { drawThings(); $('colec').showModal(); $('colec').scrollTop = 0; },
  toy: e => showPrize(+e.dataset.i, false),
  bag: () => { $('premio').close(); if (fresh) { fresh = false; if (!$('game').hidden) openWin(); } },
  debts: () => { drawDebts(); $('deudas').showModal(); },
  pay: e => { S.debts.splice(+e.dataset.i, 1); save(); Sound.play('hint'); drawHome(); drawDebts(); },
  cat: () => { const m = $('miau'), old = m.textContent; do m.textContent = any(MEOWS); while (m.textContent === old); m.hidden = false; Sound.play('pick'); clearTimeout(purr); purr = setTimeout(() => { m.hidden = true; }, 3800); },
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (b && !b.disabled) { if (!['undo', 'hint', 'mix', 'steer', 'cat', 'pay'].includes(b.dataset.act)) Sound.play('tap'); acts[b.dataset.act](b); }
});
$('premio').addEventListener('cancel', e => { e.preventDefault(); acts.bag(); });
$('mini').addEventListener('cancel', e => { e.preventDefault(); if (!$('mini').classList.contains('mira')) acts.leavemini(); });
$('mini').addEventListener('keydown', e => { const d = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key); if (d >= 0 && ctx?.steer && !$('mini').classList.contains('mira')) { e.preventDefault(); ctx.steer(d); } });
$('reto').addEventListener('cancel', e => { e.preventDefault(); if (!$('reto').classList.contains('mira')) acts.nope(); });
// iPhone solo deja sonar al levantar el dedo; se reintenta en cada toque por si una llamada lo cortó
for (const ev of ['pointerdown', 'touchend', 'click']) document.addEventListener(ev, () => { if (S.opt.sfx || S.opt.music) Sound.unlock(); }, { passive: true, capture: true });
document.addEventListener('visibilitychange', () => Sound.sleep(document.hidden));
for (const k of ['sfx', 'music', 'dim', 'hard', 'patio']) $('o-' + k).onchange = e => { S.opt[k] = e.target.checked; applyOpt(); save(); };
function applyOpt() { Sound.on = S.opt.sfx; Sound.setMusic(S.opt.music); $('board').className = S.opt.dim ? 'dim' : ''; }

/* ---------- Efectos ---------- */
const cv = $('fx'), cx = cv.getContext('2d');
let bits = [], raf = 0, last = 0;
function clash(a, k, from, hit) {
  const b = plate(k), w = a.offsetWidth;
  b.style.left = a.offsetLeft + w * .45 + 'px'; b.style.top = a.style.top;
  a.style.zIndex = b.style.zIndex = 3;
  fly(b, from);
  if (!calm) a.animate([{ transform: 'none' }, { transform: `translateX(${-w * .2}px)` }], { duration: 240, fill: 'forwards' });
  setTimeout(() => {
    const r = a.getBoundingClientRect(), seen = a.isConnected;
    a.remove(); b.remove();
    if (seen && !calm) bits.push({ x: r.left + r.width * .75, y: r.top + r.height / 2, vx: 0, vy: 0, a: 0, w: 0, s: 0, t: 0, life: .38, c: '#fff3c4', o: 9 });
    if (seen) hit(r.left + r.width * .75, r.top + r.height / 2);
    if (seen) shards(r.left + r.width * .75, r.top + r.height / 2, 30, ['#fff', '#fff', '#c4663c', '#7fb2ea', ...(MOTIFS[k][1].match(/#[0-9a-f]{6}/g) || []).slice(0, 4)]);
  }, calm ? 60 : 250);
}
function shards(x, y, n, colors) {
  if (calm) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, v = 90 + Math.random() * 330;
    bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 130, s: 5 + Math.random() * 10, a, w: (Math.random() - .5) * 14, t: 0, life: .55 + Math.random() * .5, c: colors[i % colors.length], o: i % 3 });
  }
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
}
function frame(now) {
  const dt = Math.min(.04, (now - last) / 1000), q = Math.min(2, devicePixelRatio || 1); last = now;
  if (cv.width !== Math.round(innerWidth * q) || cv.height !== Math.round(innerHeight * q)) { cv.width = Math.round(innerWidth * q); cv.height = Math.round(innerHeight * q); }
  cx.setTransform(q, 0, 0, q, 0, 0); cx.clearRect(0, 0, innerWidth, innerHeight);
  bits = bits.filter(p => (p.t += dt) < p.life);
  for (const p of bits) {
    if (p.o === 9) { const q = p.t / p.life; cx.globalAlpha = 1 - q; cx.strokeStyle = p.c; cx.lineWidth = 12 * (1 - q); cx.beginPath(); cx.arc(p.x, p.y, 14 + 80 * Math.sqrt(q), 0, 7); cx.stroke(); cx.globalAlpha = 1; continue; }
    p.vy += 760 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt;
    cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.globalAlpha = Math.min(1, (p.life - p.t) * 4); cx.fillStyle = p.c; cx.beginPath();
    if (p.o) { cx.moveTo(-p.s / 2, p.s / 2); cx.lineTo(p.s / 2, p.s / 3); cx.lineTo(0, -p.s / 2); } else cx.ellipse(0, 0, p.s / 2, p.s / 3.4, 0, 0, 7);
    cx.fill(); cx.restore();
  }
  raf = bits.length ? requestAnimationFrame(frame) : 0;
  if (!raf) cx.clearRect(0, 0, innerWidth, innerHeight);
}
function ole(text) {
  const p = document.createElement('p');
  p.className = 'ole'; p.textContent = text; $('wrap').append(p); setTimeout(() => p.remove(), 1300);
}

/* ---------- Arranque ---------- */
$('scene').innerHTML = SCENE; $('kiss').innerHTML = KISS; $('cor').innerHTML = heart;
$('pared').insertAdjacentHTML('afterbegin', `${VINE}<div class="farol">${lantern}</div><div class="farol f2">${lantern}</div>${WINDOW}${DOOR}`);
const [K1, K2, K3] = GROUPS;
const demo = (id, list) => { $(id).innerHTML = list.map(([k, x, y, c]) => `<span class="t ${c}" style="left:${x}px;top:${y}px"><i>${motif(k)}</i></span>`).join(''); };
demo('d1', [[K2[1], 14, 20, ''], [K2[1], 74, 20, '']]);
demo('d3', [[K1[11], 6, 32, ''], [K3[0], 37, 32, ''], [K2[4], 68, 32, '']]);
$('d3').insertAdjacentHTML('beforeend', '<span class="hueco" style="position:absolute;left:99px;top:32px"></span>');
$('d2').classList.add('dim');
demo('d2', [[K2[0], 1, 26, ''], [K1[4], 45, 26, 'no'], [K2[3], 89, 26, '']]);
const ro = new ResizeObserver(layout); ro.observe($('wrap'));

function start(d) {
  adopt(load()); adopt(d);
  applyOpt(); show('home');
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => S);
if (hot?.ready) hot.ready(start); else start(hot?.data);
}
