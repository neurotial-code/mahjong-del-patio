// Minijuegos para revivir. Cada uno: { title, text, pad, start(box, ctx) }.
// ctx: level, won(), lost(texto), tell(texto), alive() (falso si se ha cerrado), wait(ms), calm, note(n)
const MINIS = (() => {
  const SEA = GROUPS[2], use = (k, x, y, w) => `<svg x="${x}" y="${y}" width="${w}" height="${w}" viewBox="0 0 60 ${MOTIFS[k][2] || 60}"><use href="#m${k}"/></svg>`;
  const pick = a => a[Math.floor(Math.random() * a.length)];

  /* Laberinto: se arrastra al caballito o se usan las flechas, que lo llevan hasta el siguiente cruce */
  function laberinto(box, ctx) {
    const n = ctx.level < 30 ? 7 : ctx.level < 200 ? 8 : 9, m = maze(n, Math.random), U = 20, at = c => [(c % n) * U, Math.floor(c / n) * U];
    let walls = '';
    for (let c = 0; c < n * n; c++) {
      const [x, y] = at(c);
      if (x < (n - 1) * U && !(m.open[c] & 2)) walls += `M${x + U} ${y}v${U}`;
      if (y < (n - 1) * U && !(m.open[c] & 4)) walls += `M${x} ${y + U}h${U}`;
    }
    const [ex, ey] = at(m.end), S = n * U;
    box.innerHTML = `<svg class="lab" viewBox="-3 -3 ${S + 6} ${S + 6}" role="img" aria-label="Laberinto de ${n} por ${n}"><rect x="-1.500" y="-1.500" width="${S + 3}" height="${S + 3}" rx="5" fill="#d8f1fb"/><rect x="${ex + 1.5}" y="${ey + 1.5}" width="${U - 3}" height="${U - 3}" rx="4" fill="#ffd3dc"/><polyline fill="none" stroke="#f7b34c" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray=".1 7"/><path d="${walls}" stroke="#123a82" stroke-width="3" stroke-linecap="round" fill="none"/><rect x="-1.500" y="-1.500" width="${S + 3}" height="${S + 3}" rx="5" fill="none" stroke="#123a82" stroke-width="3"/><g class="meta">${use(30, ex + 3, ey + 3, U - 6)}</g><g class="nadador">${use(SEA[0], 1.5, 1.5, U - 3)}</g></svg>`;
    const svg = box.firstChild, me = svg.querySelector('.nadador'), line = svg.querySelector('polyline');
    let pos = 0, dest = 0, queue = [], walked = [0], busy = false, over = false;
    const draw = () => {
      const [x, y] = at(pos); me.style.transform = `translate(${x}px,${y}px)`;
      line.setAttribute('points', walked.map(c => at(c).map(v => v + U / 2).join()).join(' '));
    };
    async function swim() {
      if (busy) return;
      busy = true;
      while (queue.length && ctx.alive()) {
        pos = queue.shift();
        const i = walked.indexOf(pos);
        if (i >= 0) walked.length = i + 1; else walked.push(pos); // al volver atrás, el rastro se recoge
        draw();
        await ctx.wait(ctx.calm ? 20 : 60);
        if (pos === m.end) { over = true; queue = []; if (ctx.alive()) ctx.won(); }
      }
      busy = false;
    }
    const go = way => { if (over || !way.length) return; queue.push(...way); dest = way[way.length - 1]; swim(); };
    // Hasta tres casillas seguidas, o todo lo que se quiera en línea recta. Las paredes no se saltan.
    function toward(c) {
      if (c === dest) return;
      const way = mazeWay(m, dest, c), dx = Math.abs(c % n - dest % n), dy = Math.abs(Math.floor(c / n) - Math.floor(dest / n));
      if (way.length <= 3 || way.length === dx + dy && !(dx && dy)) go(way);
    }
    let held = false;
    const cellAt = e => {
      const r = svg.getBoundingClientRect(), k = (S + 6) / r.width, x = Math.floor(((e.clientX - r.left) * k - 3) / U), y = Math.floor(((e.clientY - r.top) * k - 3) / U);
      return x < 0 || y < 0 || x >= n || y >= n ? -1 : y * n + x;
    };
    const touch = e => { const c = cellAt(e); if (c >= 0) toward(c); };
    svg.addEventListener('pointerdown', e => { held = true; try { svg.setPointerCapture(e.pointerId); } catch {} touch(e); e.preventDefault(); });
    svg.addEventListener('pointermove', e => { if (held) (e.getCoalescedEvents?.() || []).concat(e).forEach(touch); });
    for (const ev of ['pointerup', 'pointercancel']) svg.addEventListener(ev, () => { held = false; });
    ctx.steer = d => { // 0 arriba, 1 derecha, 2 abajo, 3 izquierda
      if (!(m.open[dest] & (1 << d))) return ctx.tell('Por ahí hay pared, miarma.');
      const way = [], step = [-n, 1, n, -1];
      let c = dest, dir = d;
      while (true) {
        c += step[dir]; way.push(c);
        const outs = [0, 1, 2, 3].filter(k => m.open[c] & (1 << k) && k !== (dir + 2) % 4);
        if (c === m.end || outs.length !== 1) break;
        dir = outs[0];
      }
      ctx.tell(''); go(way);
    };
    draw();
  }

  /* El trile: la petazeta va debajo de un cubilete */
  function trile(box, ctx) {
    const CUP = '<svg viewBox="0 0 80 90" aria-hidden="true"><path d="M20 6h40q5 0 6 5l11 68q1 8-7 8H10q-8 0-7-8L14 11q1-5 6-5z" fill="#c4663c"/><path d="M54 6h6q5 0 6 5l11 68q1 8-7 8H58z" fill="#a14e29"/><path d="M12 24h56M6 66h68" stroke="#ffcb3d" stroke-width="5"/><path d="M28 34l-5 24" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round"/></svg>';
    box.innerHTML = `<div class="trile">${[0, 1, 2].map(i => `<button class="vaso" aria-label="Cubilete" disabled><span class="premio">${i === 1 ? `<svg viewBox="0 0 80 80">${PRIZES[3][2]}</svg>` : ''}</span><span class="cubo">${CUP}</span></button>`).join('')}</div>`;
    const cups = [...box.querySelectorAll('.vaso')], place = [0, 1, 2], prize = cups[1];
    const lay = () => cups.forEach((c, i) => { c.style.left = place[i] * 100 / 3 + '%'; });
    const lock = v => cups.forEach(c => { c.disabled = v; });
    async function round() {
      lock(true); ctx.tell('Mira bien dónde está…');
      cups.forEach(c => c.classList.remove('alto'));
      await ctx.wait(350); if (!ctx.alive()) return;
      prize.classList.add('alto'); await ctx.wait(1300); if (!ctx.alive()) return;
      prize.classList.remove('alto'); await ctx.wait(450);
      ctx.tell('Al liquindoi, que se mueve…');
      const ms = Math.max(330, 560 - ctx.level * .6), turns = 4 + Math.min(4, Math.floor(ctx.level / 60));
      box.style.setProperty('--ms', ms + 'ms');
      for (let i = 0; i < turns; i++) {
        if (!ctx.alive()) return;
        const a = Math.floor(Math.random() * 3), b = (a + 1 + Math.floor(Math.random() * 2)) % 3;
        cups[a].classList.add('delante'); cups[b].classList.add('detras');
        [place[a], place[b]] = [place[b], place[a]]; lay();
        await ctx.wait(ms + 90); cups.forEach(c => c.classList.remove('delante', 'detras'));
      }
      if (!ctx.alive()) return;
      ctx.tell('¿Dónde está la petazeta?');
      cups.forEach((c, i) => c.setAttribute('aria-label', 'Cubilete ' + ['de la izquierda', 'del centro', 'de la derecha'][place[i]]));
      lock(false);
    }
    cups.forEach(c => {
      c.onclick = async () => {
        lock(true); c.classList.add('alto');
        if (c === prize) return ctx.won();
        ctx.lost('¡Te la han colao! Otra vez, venga.');
        await ctx.wait(600); prize.classList.add('alto');
        await ctx.wait(1500); if (ctx.alive()) round();
      };
    });
    lay(); round();
  }

  /* El compás: repetir la serie de dibujos */
  function compas(box, ctx) {
    const keys = [[20, 'guitarra'], [19, 'abanico'], [7, 'clavel'], [0, 'limón']], goal = ctx.level < 100 ? 4 : 5;
    box.innerHTML = `<div class="compas">${keys.map(k => `<button aria-label="${k[1]}" disabled>${motif(k[0])}</button>`).join('')}</div>`;
    const bs = [...box.querySelectorAll('button')], serie = [], lock = v => bs.forEach(b => { b.disabled = v; });
    let i = 0;
    const flash = async (k, ms) => { bs[k].classList.add('luz'); ctx.note(k * 2); await ctx.wait(ms); bs[k].classList.remove('luz'); };
    async function show(more) {
      lock(true); i = 0;
      while (more && serie.length < more) { let k; do k = Math.floor(Math.random() * 4); while (k === serie[serie.length - 1]); serie.push(k); }
      ctx.tell('Mira y escucha…');
      await ctx.wait(750);
      for (const k of serie) { if (!ctx.alive()) return; await flash(k, 520); await ctx.wait(190); }
      if (!ctx.alive()) return;
      ctx.tell(`Te toca: repite los ${serie.length}.`); lock(false);
    }
    bs.forEach((b, k) => {
      b.onclick = async () => {
        if (k !== serie[i]) { lock(true); ctx.lost('Uy, casi. Míralo otra vez.'); await ctx.wait(1300); if (ctx.alive()) show(); return; }
        i++; const end = i === serie.length;
        if (end) lock(true);
        await flash(k, 230);
        if (!end || !ctx.alive()) return;
        if (serie.length >= goal) return ctx.won();
        ctx.tell('¡Eso es! Ahora uno más.'); await ctx.wait(700); if (ctx.alive()) show(serie.length + 1);
      };
    });
    show(2);
  }

  /* Parejas a ciegas con los caballitos */
  function memoria(box, ctx) {
    const deck = shuffled([...SEA, ...SEA], Math.random);
    box.innerHTML = `<div class="memoria">${deck.map((k, i) => `<button aria-label="Carta ${i + 1}, boca abajo"><i>${motif(k)}</i></button>`).join('')}</div>`;
    const bs = [...box.querySelectorAll('button')];
    let up = [], left = SEA.length, busy = false;
    bs.forEach((b, i) => {
      b.onclick = async () => {
        if (busy || b.classList.contains('vista')) return;
        b.classList.add('vista'); b.setAttribute('aria-label', MOTIFS[deck[i]][0]); up.push(i);
        if (up.length < 2) return ctx.note(1);
        const [p, q] = up; up = [];
        if (deck[p] === deck[q]) {
          ctx.note(5); bs[p].classList.add('hecha'); b.classList.add('hecha');
          ctx.tell(--left ? left === 1 ? '¡Queda una na más!' : `¡Ole! Quedan ${left} parejas.` : '');
          if (!left) ctx.won();
          return;
        }
        ctx.note(0); busy = true; ctx.tell('Esos no son iguales.');
        await ctx.wait(950); busy = false;
        for (const j of [p, q]) { bs[j].classList.remove('vista'); bs[j].setAttribute('aria-label', `Carta ${j + 1}, boca abajo`); }
      };
    });
    ctx.tell('Seis parejas de caballitos.');
  }

  return [
    { id: 'laberinto', title: 'El laberinto', text: 'Lleva al caballito hasta el corazón. Arrástralo con el deo o usa las flechas.', pad: true, start: laberinto },
    { id: 'trile', title: 'El trile', text: 'No le quites el ojo a la petazeta.', start: trile, moves: true },
    { id: 'compas', title: 'El compás', text: 'Repite los dibujos en el mismo orden.', start: compas },
    { id: 'memoria', title: 'Parejas a ciegas', text: 'Dale la vuelta a las cartas y junta los caballitos iguales.', start: memoria },
  ];
})();
const REVIVED = ['¡Ole tú! Otra vida pa ti.', '¡Eso es arte! Revives.', '¡Bastinazo! Vuelves a la mesa.', '¡No ni na! Has revivío.'];
