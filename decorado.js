// Decorado: paisaje de la partida, adornos de la portada y dibujos de los retos.
const heart = '<svg class="cor" viewBox="0 0 60 60" aria-hidden="true"><path d="M30 55Q2 36 5 19 8 6 19 6q8 0 11 9Q33 6 41 6q11 0 14 13 3 17-25 36z" fill="currentColor"/></svg>';
const bloom = (x, y, r, c) => ring(5, a => `<circle cx="${x}" cy="${y - r}" r="${r * .82}" fill="${c}" transform="rotate(${a} ${x} ${y})"/>`) + `<circle cx="${x}" cy="${y}" r="${r * .5}" fill="#ffe28a"/>`;
const lantern = `<svg viewBox="0 0 60 130" aria-hidden="true"><path d="M30 0v62" stroke="#5a2c0c" stroke-width="2.500"/><path d="M19 60h22v7H19zM19 106h22v6H19z" fill="#e0a21a"/><ellipse cx="30" cy="87" rx="28" ry="21" fill="#d42a41"/><path d="M36 66.500q22 4 22 20.500t-22 20.500q12-20 0-41z" fill="#a3182b"/><path d="M30 66v42M20 67q-10 20 0 40M40 67q10 20 0 40" stroke="#ffb648" stroke-width="2" fill="none"/><path d="M8 80q3-7 9-9" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55" fill="none"/><path d="M30 112v17M25 112v12M35 112v12" stroke="#d42a41" stroke-width="3" stroke-linecap="round"/></svg>`;

const SCENE = (() => {
  const cloud = '<path d="M10 46h118q10 0 10-9t-11-9q-1-13-15-13-6 0-10 5Q96 4 78 4 58 4 54 22q-6-6-15-3-8 3-7 11-14-3-21 4-8 8-1 12z" fill="#fff"/><path d="M62 34q0-14 13-14 11 0 11 10 0 8-8 8-6 0-6-6M100 36q0-9 8-9 7 0 7 6" fill="none" stroke="var(--s2)" stroke-width="3" stroke-linecap="round"/>';
  const pagoda = '<g fill="var(--m3)" transform="translate(520 150)"><path d="M58 0h4v24h-4zM60 18q14 20 40 22l-10 8H30l-10-8q26-2 40-22zM38 48h44v20H38zM34 66h52q12 12 30 13l-12 10H16L4 79q18-1 30-13zM30 88h60v24H30zM26 110h68q14 14 34 15l-14 11H6l-14-11q20-1 34-15zM22 134h76v60H22z"/><path d="M50 160q10-14 20 0v30H50z" fill="var(--astro)" opacity=".75"/><path d="M52 54h6v10h-6zM64 54h6v10h-6zM40 95h8v12h-8zM56 95h8v12h-8zM72 95h8v12h-8z" fill="var(--astro)" opacity=".75"/></g>';
  const petals = Array.from({ length: 8 }, (_, i) => `<i class="pt" style="left:${(i * 37 + 4) % 100 - 6}%;animation-duration:${13 + (i * 5) % 9}s;animation-delay:-${i * 3.1}s;scale:${.8 + (i % 3) * .25}"></i>`).join('');
  return `<div class="astro"></div>
  <svg class="nube n1" viewBox="0 0 140 50">${cloud}</svg><svg class="nube n2" viewBox="0 0 140 50">${cloud}</svg>
  <svg class="montes" viewBox="0 0 800 400" preserveAspectRatio="xMidYMax slice">
    <path d="M0 220Q60 110 110 170 150 50 210 150 260 80 320 190 380 100 440 170 500 30 570 160 620 80 680 180 740 110 800 200V400H0z" fill="var(--m1)"/>
    <path d="M150 97q10 16 26 14l-10 14 12 12q-26-8-44 4 4-28 16-44zM503 72q10 20 24 24l-8 12 14 14q-30-14-54-2 6-28 24-48z" fill="#fff" opacity=".35"/>
    <path d="M0 232h800v40H0z" fill="#fff" opacity=".1"/>
    <path d="M0 290Q80 175 160 250 230 165 300 260 380 195 450 270 540 165 620 260 700 195 800 290V400H0z" fill="var(--m2)"/>${pagoda}
    <path d="M0 340Q120 245 240 320 340 265 460 330 580 280 700 325 760 300 800 330V400H0z" fill="var(--m3)"/>
    <path d="M60 330l14-46 14 46zM84 326l12-38 12 38zM300 330l13-42 13 42zM700 335l14-46 14 46zM724 332l11-36 11 36z" fill="var(--m4)"/>
    <path d="M0 378Q200 305 400 368 600 318 800 372V400H0z" fill="var(--m4)"/></svg>
  <svg class="rama" viewBox="0 0 220 170"><path d="M-6 20Q60 26 100 60T206 92M70 38Q90 14 128 16M104 64Q104 104 134 132M150 82Q168 62 194 58" stroke="#4a2415" stroke-width="7" stroke-linecap="round" fill="none"/>${[[34, 26, 11], [72, 34, 10], [128, 16, 11], [100, 64, 12], [134, 132, 11], [112, 104, 9], [152, 84, 11], [194, 58, 10], [206, 94, 10], [170, 66, 7]].map((p, i) => bloom(p[0], p[1], p[2], i % 3 ? '#ff9dbd' : '#ffd0de')).join('')}</svg>${petals}`;
})();

// Buganvilla que cuelga del tejado: hojas y flores repartidas siempre igual
const VINE = (() => {
  const r = rng(41), tone = ['#e83e8c', '#d42a75', '#f56aa8', '#c21f66'], bits = [];
  for (let i = 0; i < 150; i++) {
    const x = r() ** 1.3 * 190, y = r() * 230 * (1 - x / 205) ** 1.15 + r() * 18, a = Math.round(r() * 360);
    bits.push(r() < .36
      ? `<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a})" d="M0 0Q8-8 17 0 8 8 0 0z" fill="${r() < .5 ? '#2f8a4a' : '#1d6335'}"/>`
      : `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a})" fill="${tone[i % 4]}">${ring(3, b => `<path d="M0 0Q-8-7 0-14 8-7 0 0z" transform="rotate(${b})"/>`)}<circle r="1.800" fill="#fff6d6"/></g>`);
  }
  return `<svg class="buga" viewBox="-14 -6 220 270" aria-hidden="true"><path d="M0 0Q20 110 14 215M10 0Q70 50 80 130M20 0Q120 14 165 44" stroke="#5a3a1f" stroke-width="4" fill="none"/>${bits.join('')}</svg>`;
})();
const WINDOW = `<svg class="ventana" viewBox="0 0 170 220" aria-hidden="true"><path d="M44 26h82v150H44z" transform="translate(9 9)" fill="#1c2f5a" opacity=".16"/><path d="M40 20h90v156H40z" fill="#1d57b8"/><path d="M48 28h74v140H48z" fill="var(--luz)"/><path d="M85 28v140M48 98h74" stroke="#1d57b8" stroke-width="6"/><path d="M4 24h34v148H4zM132 24h34v148h-34z" fill="#2a68cf"/><path d="M10 36h22M10 48h22M10 60h22M10 72h22M10 84h22M10 112h22M10 124h22M10 136h22M10 148h22M10 160h22M138 36h22M138 48h22M138 60h22M138 72h22M138 84h22M138 112h22M138 124h22M138 136h22M138 148h22M138 160h22" stroke="#123a82" stroke-width="3"/><path d="M30 176h110v10H30z" fill="#cf6d40"/><path d="M58 24v146M72 24v146M98 24v146M112 24v146" stroke="#24242e" stroke-width="3"/>${[[46, 176], [66, 170], [86, 177], [106, 170], [126, 176]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="13" fill="#2f8a4a"/>` + bloom(p[0], p[1], 5, '#d42a41')).join('')}</svg>`;
const DOOR = `<svg class="puerta" viewBox="0 0 180 300" aria-hidden="true"><path d="M8 300V96Q8 14 90 14t82 82v204z" fill="#e8c23e"/><path d="M22 300V98Q22 28 90 28t68 70v202z" fill="#123a82"/><path d="M28 300V100Q28 34 88 34v266zM92 300V34q60 0 60 66v200z" fill="#2a68cf"/><path d="M40 130h36v66H40zM104 130h36v66h-36zM40 212h36v72H40zM104 212h36v72h-36zM42 114q2-52 34-62v62zM104 114V52q32 10 34 62z" fill="#1d57b8" stroke="#123a82" stroke-width="3"/><circle cx="80" cy="204" r="5" fill="#ffcb3d"/><circle cx="100" cy="204" r="5" fill="#ffcb3d"/></svg>`;
const KISS = `<svg class="beso" viewBox="0 0 120 110" aria-hidden="true"><path d="M60 104Q4 68 8 36 14 10 36 10q18 0 24 19Q66 10 84 10q22 0 28 26 4 32-52 68z" fill="#d42a41"/><path d="M84 10q22 0 28 26 4 32-52 68 38-40 38-68 0-18-14-26z" fill="#a3182b"/><path d="M20 38q2-15 15-17" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".6" fill="none"/><path d="M34 54q14-16 22-9l4 3 4-3q8-7 22 9-14-3-26 1-12-4-26-1z" fill="#ffd3dc"/><path d="M34 54q26 11 52 0-10 24-26 24T34 54z" fill="#ffb3c4"/></svg>`;
