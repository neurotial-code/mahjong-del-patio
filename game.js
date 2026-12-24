// Partida, pantallas y guardado de Mahjong del Patio.
{
const $ = id => document.getElementById(id), KEY = 'mahjong-del-patio', SLOTS = 18;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const cap = s => s[0].toUpperCase() + s.slice(1);
let S = { level: 1, done: [], wins: 0, debts: [], today: '', opt: { sfx: true, music: true, dim: true, hard: true, patio: false }, game: null, park: {} };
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
}

/* ---------- Partidas ---------- */
const dayKey = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
// t.g: 0 en la mesa, 1 fuera, 2 en la bandeja
const live = () => S.game.tiles.filter(t => !t.g);
const hold = () => S.game.tray.map(id => S.game.tiles[id]);
const kinds = () => hold().map(t => t.k);
const pairsLeft = () => (live().length + S.game.tray.length) / 2;

function begin(mode, b, mir, seed, level) {
  const hard = S.opt.hard, tiles = newTiles(b, mir, seed, level, S.opt.patio ? [PATIO] : GROUPS, hard).map(t => ({ ...t, g: 0 }));
  const max = k => Math.max(...tiles.map(t => t[k]));
  S.game = { mode, b, mir, seed, level, tiles, W: max('x') + 2, H: max('y') + 2, Z: max('z'), tray: [], undo: [], run: 0, aids: hard ? { hint: 3, mix: 2, undo: 5 } : null };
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
  $('debt').textContent = S.debts.length === 1 ? 'Le debes una cosa a Ylay' : `Le debes ${S.debts.length} cosas a Ylay`;
  $('count').textContent = !S.wins ? 'Gana tableros y llena el patio de macetas' : (patio > 1 ? `Patio ${patio}: ` : 'Tu patio: ') + `${shown} de ${SLOTS} macetas`;
  const g = S.game;
  $('play').innerHTML = g ? `Seguir jugando<small>${title(g)}, quedan ${pairsLeft()} parejas</small>` : S.level > LEVELS ? 'Elegir nivel<small>¡Has superado los 500!</small>' : `Jugar<small>Nivel ${S.level} de ${LEVELS}</small>`;
  $('today').innerHTML = `Tablero de hoy<small>${[S.game, S.park.hoy].some(x => x && x.mode === 'hoy' && x.seed === dayKey()) ? 'Lo tienes a medias' : S.today === dayKey() ? 'Ya lo has ganado' : 'Nuevo cada día'}</small>`;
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
  $('lista').innerHTML = Array.from({ length: PAGE }, (_, i) => first + i).map(n => `<button data-act="level" data-n="${n}" class="${n === S.level ? 'ahora' : ''}">${mini(n - 1)}<span>Nivel ${n}<small>${done.has(n) ? 'Superado' : n === S.level ? 'Te toca este' : slots(n - 1).length + ' fichas'}</small></span></button>`).join('');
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
    e.className = 't' + (deal ? ' in' : '');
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
  if (left === 5) { if (!g.tray.length) say('¡Muy bien! Ahora sigue tú.'); return; }
  const p = bestMove(live(), kinds(), Math.random);
  if (!p) return;
  els.get(p[0].id).classList.add('hint');
  say(kinds().includes(p[0].k) ? 'Ahora toca su pareja, la que brilla.' : 'Toca la ficha que brilla.');
}
function layout() {
  const g = S.game, box = $('wrap');
  if (!g || $('game').hidden) return;
  const cw = box.clientWidth, ch = box.clientHeight, cols = g.W / 2, rows = g.H / 2, D = .13, wide = Math.min(96, cw / cols);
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
  $('left').textContent = n === 1 ? 'Queda 1 pareja' : `Quedan ${n} parejas`;
  drawAids();
  $('mix').classList.remove('aviso');
}
// En modo difícil cada tablero trae ayudas contadas; en fácil, aids es null y no hay límite
const has = k => !S.game.aids || S.game.aids[k] > 0;
const spend = k => { if (S.game.aids) S.game.aids[k]--; };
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
  if (st === 'tapada') return no('Esa ficha tiene otra encima.');
  if (st === 'encajada') return no('Esa ficha tiene vecinas a los dos lados.');
  if (!canTake(t, kinds())) { shake($('tray')); return no('Llena: toca una igual a las de arriba.'); }
  remember();
  const from = e.getBoundingClientRect(), mate = hold().find(x => x.k === t.k);
  e.remove(); els.delete(t.id);
  if (mate) {
    g.tray = g.tray.filter(id => id !== mate.id);
    t.g = mate.g = 1; g.run++;
    Sound.play('match', g.run - 1);
    clash(held.get(mate.id), t.k, from);
    held.delete(mate.id);
    if (S.opt.sfx && navigator.userActivation?.hasBeenActive) try { navigator.vibrate?.(18); } catch {}
    const cheer = { 4: '¡Olé!', 8: '¡Qué arte!', 13: '¡Vaya racha!', 20: '¡Imparable!' }[g.run];
    if (cheer) ole(cheer);
  } else {
    g.tray.push(t.id); t.g = 2;
    Sound.play('pick');
  }
  drawTray();
  if (!mate) fly(held.get(t.id), from);
  if (!live().length) return win();
  refresh(); save();
  const n = g.tray.length;
  say(mate ? '' : n === CAP ? 'Llena: toca una igual a las de arriba.' : n === CAP - 1 ? 'Queda un solo hueco en la bandeja.' : `Busca la pareja: ${MOTIFS[t.k][0]}.`);
  guide();
  if (isStuck(live(), kinds())) setTimeout(() => { if (S.game === g && isStuck(live(), kinds())) stuck(); }, 650);
}
const shake = e => { e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); };
const snap = () => [S.game.tiles.map(t => [t.x, t.y, t.z, t.k, t.g, t.s]), S.game.tray.slice()];
function remember() { S.game.undo.push(snap()); if (S.game.undo.length > 30) S.game.undo.shift(); }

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
  $('tray').classList.toggle('llena', list.length >= CAP);
  $('tray').setAttribute('aria-label', `Bandeja, ${list.length} de ${CAP}: ${list.map(t => MOTIFS[t.k][0]).join(', ') || 'vacía'}`);
}
function fly(e, from) {
  const r = e.getBoundingClientRect();
  if (!calm) e.animate([{ transform: `translate(${from.left - r.left}px,${from.top - r.top}px) scale(${from.width / r.width})` }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.3,.7,.3,1)' });
}
function stuck() {
  const mix = has('mix'), undo = has('undo') && S.game.undo.length > 0;
  say('Bandeja llena y sin pareja.');
  $('mix').classList.toggle('aviso', mix);
  $('stuck').querySelector('[data-act=mix]').hidden = !mix;
  $('stuck').querySelector('[data-act=undo]').hidden = !undo;
  $('stucktext').textContent = 'No hay ninguna ficha libre igual a las cuatro de arriba. ' + (mix ? 'Puedes barajar o revivir.' : 'Pero puedes revivir y seguir donde estabas.');
  if (!document.querySelector('dialog[open]') && !$('game').hidden) $('stuck').showModal();
}
function win() {
  const g = S.game;
  S.game = null; S.wins++; freshPot = true;
  if (g.mode === 'level') {
    if (!S.done.includes(g.level)) S.done.push(g.level);
    S.level = Math.max(S.level, g.level + 1);
    // al pasar del último, vuelve al primero que quede pendiente
    if (S.level > LEVELS) { S.level = 1; while (S.done.includes(S.level)) S.level++; }
  }
  after = g.mode === 'level' && g.level < LEVELS ? g.level + 1 : g.mode === 'hoy' && S.park.level ? S.park.level.level : S.level;
  if (g.mode === 'hoy') S.today = dayKey();
  save();
  $('left').textContent = '¡Terminado!'; $('undo').disabled = true;
  const shown = (S.wins - 1) % SLOTS + 1;
  $('wintitle').textContent = g.mode === 'level' ? (S.level > LEVELS ? '¡Has superado los 500 niveles!' : `¡Nivel ${g.level} superado!`) : '¡Tablero limpio!';
  $('win').querySelector('[data-act=next]').hidden = after > LEVELS;
  $('prize').innerHTML = pot(S.wins - 1);
  $('wintext').textContent = `Has ganado ${PLANTS[(S.wins - 1) % PLANTS.length][0]}. ` + (shown === SLOTS ? '¡Has llenado el patio! Empiezas uno nuevo.' : `Llevas ${shown} de ${SLOTS} macetas.`);
  $('winnote').firstChild.textContent = any(CHEERS);
  setTimeout(() => {
    if ($('game').hidden || S.game) return;
    Sound.play('win');
    $('win').showModal();
    for (let i = 0; i < 5; i++) setTimeout(() => shards(innerWidth * (.15 + i * .175), innerHeight * .2, 26, ['#ef6fa3', '#d42a41', '#ffcb3d', '#fff']), i * 130);
  }, 700);
}

/* ---------- Favores a Ylay ---------- */
const any = list => list[Math.floor(Math.random() * list.length)];
const ASK = { revive: 'Para revivir…', hint: '¿Otra pista?', mix: '¿Barajar otra vez?', undo: '¿Más deshacer?' };
const GIFT = {
  revive: () => { deck(); if (S.game.aids) { S.game.aids.hint++; S.game.aids.mix++; } ole('¡Revives!'); say('La bandeja está vacía. ¡A por ello!'); },
  hint: () => { S.game.aids.hint += 2; say('Tienes 2 pistas más.'); },
  mix: () => { S.game.aids.mix++; say('Puedes barajar una vez más.'); },
  undo: () => { S.game.aids.undo += 3; say('Puedes deshacer 3 veces más.'); },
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
    GIFT[kind](); drawAids(); save();
    for (const x of [.3, .5, .7]) shards(innerWidth * x, innerHeight * .4, 16, ['#ff6b81', '#d42a41', '#ffd3dc', '#ffcb3d']);
  }, wait + 1300);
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
  $('debe').innerHTML = S.debts.map((f, i) => `<p>${FAVORS[f][2]}<button class="btn" data-act="pay" data-i="${i}">Pagado</button></p>`).join('') || '<p>Todo pagado. Aunque un beso de más nunca sobra.</p>';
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
    g.tray = prev[1];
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
    spend('mix'); deck(); say('Fichas barajadas.'); save();
  },
  revive: () => { if (S.game) ask('revive'); },
  did: () => grant(['Comprobando con Ylay…', any(VERDICTS)], 1500),
  owe: () => { S.debts.push(favor); grant(['Apuntado en la libreta…', 'Ylay no se olvida, ¿eh?'], 900); },
  swap: () => pickFavor(-1),
  nope: () => { $('reto').close(); if (S.game && isStuck(live(), kinds())) stuck(); },
  debts: () => { drawDebts(); $('deudas').showModal(); },
  pay: e => { S.debts.splice(+e.dataset.i, 1); save(); Sound.play('hint'); drawHome(); drawDebts(); },
  cat: () => { const m = $('miau'), old = m.textContent; do m.textContent = any(MEOWS); while (m.textContent === old); m.hidden = false; Sound.play('pick'); clearTimeout(purr); purr = setTimeout(() => { m.hidden = true; }, 3800); },
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (b && !b.disabled) acts[b.dataset.act](b);
});
$('reto').addEventListener('cancel', e => { e.preventDefault(); if (!$('reto').classList.contains('mira')) acts.nope(); });
// iPhone solo deja sonar al levantar el dedo; se reintenta en cada toque por si una llamada lo cortó
for (const ev of ['pointerdown', 'touchend', 'click']) document.addEventListener(ev, () => { if (S.opt.sfx || S.opt.music) Sound.unlock(); }, { passive: true, capture: true });
document.addEventListener('visibilitychange', () => Sound.sleep(document.hidden));
for (const k of ['sfx', 'music', 'dim', 'hard', 'patio']) $('o-' + k).onchange = e => { S.opt[k] = e.target.checked; applyOpt(); save(); };
function applyOpt() { Sound.on = S.opt.sfx; Sound.setMusic(S.opt.music); $('board').className = S.opt.dim ? 'dim' : ''; }

/* ---------- Efectos ---------- */
const cv = $('fx'), cx = cv.getContext('2d');
let bits = [], raf = 0, last = 0;
function clash(a, k, from) {
  const b = plate(k), w = a.offsetWidth;
  b.style.left = a.offsetLeft + w * .45 + 'px'; b.style.top = a.style.top;
  a.style.zIndex = b.style.zIndex = 3;
  fly(b, from);
  if (!calm) a.animate([{ transform: 'none' }, { transform: `translateX(${-w * .2}px)` }], { duration: 240, fill: 'forwards' });
  setTimeout(() => {
    const r = a.getBoundingClientRect(), seen = a.isConnected;
    a.remove(); b.remove();
    if (seen && !calm) bits.push({ x: r.left + r.width * .75, y: r.top + r.height / 2, vx: 0, vy: 0, a: 0, w: 0, s: 0, t: 0, life: .38, c: '#fff3c4', o: 9 });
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
const [K1, K2] = GROUPS;
const demo = (id, list) => { $(id).innerHTML = list.map(([k, x, y, c]) => `<span class="t ${c}" style="left:${x}px;top:${y}px"><i>${motif(k)}</i></span>`).join(''); };
demo('d1', [[K1[31], 14, 20, ''], [K1[31], 74, 20, '']]);
demo('d3', [[K1[20], 6, 32, ''], [K2[3], 37, 32, ''], [K1[2], 68, 32, '']]);
$('d3').insertAdjacentHTML('beforeend', '<span class="hueco" style="position:absolute;left:99px;top:32px"></span>');
$('d2').classList.add('dim');
demo('d2', [[K2[0], 1, 26, ''], [K1[13], 45, 26, 'no'], [K2[1], 89, 26, '']]);
const ro = new ResizeObserver(layout); ro.observe($('wrap'));

function start(d) {
  adopt(load()); adopt(d);
  applyOpt(); show('home');
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => S);
if (hot?.ready) hot.ready(start); else start(hot?.data);
}
