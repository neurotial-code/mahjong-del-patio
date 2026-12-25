// Sonido generado por código, sin grabaciones. La música la compone el juego sobre la escala
// pentatónica china: cítara tipo guzheng, flauta y una campana grave.
const Sound = (() => {
  let ctx, fx, music, timer = 0, next = 0, step = 0, song = null, wantMusic = false;
  const cache = {}, STEP = .34, PENTA = [0, 2, 4, 7, 9];
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  const note = d => 62 + PENTA[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5); // grado 0 = re4
  const any = list => list[Math.floor(Math.random() * list.length)];

  function start() {
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return false;
      ctx = new A();
      fx = ctx.createGain(); fx.gain.value = .5; fx.connect(ctx.destination);
      music = ctx.createGain(); music.gain.value = .2; music.connect(ctx.destination);
      const echo = ctx.createDelay(1), back = ctx.createGain(), wet = ctx.createGain();
      echo.delayTime.value = STEP * 1.5; back.gain.value = .3; wet.gain.value = .3;
      music.connect(echo); echo.connect(back).connect(echo); echo.connect(wet).connect(ctx.destination);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return true;
  }
  // Cuerda pulsada (Karplus-Strong), calculada una vez por nota
  function string(m) {
    if (cache[m]) return cache[m];
    const sr = ctx.sampleRate, n = Math.round(sr / hz(m)), len = Math.floor(sr * 2.2), buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    for (let i = 1; i < n; i++) d[i] = (d[i] + d[i - 1]) / 2;
    for (let i = n; i < len; i++) d[i] = .4982 * (d[i - n] + d[i - n + 1]);
    for (let i = 0; i < len; i++) d[i] *= Math.min(1, (len - i) / (sr * .4));
    return cache[m] = buf;
  }
  // bend: semitonos por debajo desde los que sube la nota, como al apretar la cuerda del guzheng
  function pluckAt(m, t, vol, out, bend = 0) {
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = string(m); g.gain.value = vol;
    if (bend) { s.playbackRate.setValueAtTime(2 ** (-bend / 12), t + .05); s.playbackRate.linearRampToValueAtTime(1, t + .17); }
    s.connect(g).connect(out); s.start(t);
  }
  const pluck = (m, when = 0, vol = 1) => pluckAt(m, ctx.currentTime + when, vol, fx);
  function flute(m, t, dur, vol) {
    const o = ctx.createOscillator(), h = ctx.createOscillator(), hg = ctx.createGain(), g = ctx.createGain(), v = ctx.createOscillator(), vg = ctx.createGain(), f = hz(m);
    o.type = 'sine'; h.type = 'triangle'; hg.gain.value = .28; v.frequency.value = 5.2;
    for (const [x, k] of [[o, 1], [h, 2]]) { x.frequency.setValueAtTime(f * k * .89, t); x.frequency.exponentialRampToValueAtTime(f * k, t + .09); }
    vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * .009, t + dur * .7);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .1); g.gain.setValueAtTime(vol, t + dur * .6); g.gain.linearRampToValueAtTime(0, t + dur);
    v.connect(vg); vg.connect(o.frequency); vg.connect(h.frequency); o.connect(g); h.connect(hg).connect(g); g.connect(music);
    for (const x of [o, h, v]) { x.start(t); x.stop(t + dur + .05); }
  }
  function gong(t, vol, out) {
    [[1, 1], [1.48, .5], [2.03, .45], [2.74, .3], [3.6, .16]].forEach(([k, a]) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), len = 3.4 / Math.sqrt(k);
      o.frequency.setValueAtTime(98 * k * 1.02, t); o.frequency.exponentialRampToValueAtTime(98 * k, t + .5);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * a, t + .02); g.gain.exponentialRampToValueAtTime(.0008, t + len);
      o.connect(g).connect(out); o.start(t); o.stop(t + len);
    });
  }
  function knock(f, vol, dur = .07) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .6, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(fx); o.start(t); o.stop(t + dur);
  }
  function burst() {
    const len = Math.floor(ctx.sampleRate * .22), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 4;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = .8; g.gain.value = .5; s.buffer = b; s.connect(f).connect(g).connect(fx); s.start();
  }

  // Un motivo son 8 tiempos: paseo por la escala que descansa en re o en la
  function motifLine(from, end) {
    let d = from;
    const line = any(['x.xxx...', 'x..xx.x.', 'xxx.x...', 'x.x.xxx.', 'x...x.x.']).split('').map(c => {
      if (c === '.') return null;
      const now = d;
      d = Math.max(1, Math.min(11, d + any([-2, -1, -1, 1, 1, 2])));
      return now;
    });
    const last = line.reduce((p, x, i) => (x === null ? p : i), 0);
    line[last] = end;
    return line;
  }
  const compose = () => { const a = motifLine(any([5, 7, 8]), 5), b = motifLine(any([8, 9, 10]), 8), c = motifLine(any([3, 5, 6]), 3); return [a, a, b, a, c, c, b, a]; };
  const BASS = [-5, -5, -7, -5, -6, -7, -7, -5];
  function beat(t) {
    const i = step % 8, bar = Math.floor(step / 8) % 8;
    if (step % 64 === 0) { song = compose(); gong(t, .32, music); }
    const d = song[bar][i], air = bar >= 4;
    if (i === 0) pluckAt(note(BASS[bar]), t, .75, music);
    if (i === 4) pluckAt(note(BASS[bar] + 3), t, .5, music);
    if (d !== null) {
      pluckAt(note(d), t, air ? .55 : .85, music, Math.random() < .3 ? 2 : 0);
      if (Math.random() < .25) pluckAt(note(d - 5), t + .02, .35, music);
      if (air && (i === 0 || i === 4)) flute(note(d + 5), t, STEP * 3.6, .2);
    }
    if (i === 6 && bar % 4 === 3) for (let k = 0; k < 9; k++) pluckAt(note(bar === 3 ? 2 + k : 11 - k), t + k * .06, .22 + k * .02, music); // barrido de cuerdas
    step++;
  }
  function tick() {
    if (!ctx || !wantMusic || document.hidden || ctx.state !== 'running') return;
    if (next < ctx.currentTime) next = ctx.currentTime + .08;
    while (next < ctx.currentTime + .45) { beat(next); next += STEP; }
  }
  return {
    unlock: start,
    on: true,
    sleep(v) { if (ctx) (v ? ctx.suspend() : ctx.resume()).catch(() => {}); },
    setMusic(v) { wantMusic = v; clearInterval(timer); if (v) timer = setInterval(tick, 120); },
    play(name, n = 0) {
      if (!this.on || !start()) return;
      if (name === 'pick') knock(620, .5);
      if (name === 'no') knock(170, .7, .12);
      if (name === 'match') { const k = 4 + Math.min(n, 7); burst(); [0, 1, 3].forEach((d, i) => pluck(note(k + d), i * .07)); }
      if (name === 'note') pluck(note(4 + n), 0, .9);
      if (name === 'hint') { pluck(note(8), 0, .6); pluck(note(10), .1, .6); }
      if (name === 'mix') for (let i = 0; i < 9; i++) pluck(note(i), i * .045, .5);
      if (name === 'win') { gong(ctx.currentTime, .5, fx); for (let i = 0; i < 11; i++) pluck(note(i), .15 + i * .08, .8); }
    },
  };
})();
