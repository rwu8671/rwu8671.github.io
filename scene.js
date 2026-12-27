/* The drawing kit every page shares: shapes, light, characters and motion. */
const K = (() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, TAU = Math.PI * 2;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
  const inOut = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, out = t => 1 - (1 - t) ** 3;
  const back = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2; // overshoots, then settles
  const rnd = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5; return x - Math.floor(x); };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(lerp(v, rgb(b)[i], clamp(t))).toString(16).padStart(2, '0')).join('');
  const fade = (h, a) => `rgba(${rgb(h)},${a})`;
  /* A spring: set .to and it bounces its way there */
  const spring = (v = 0, k = 170, d = 14) => ({ v, to: v, s: 0, step(dt) { if (calm) { this.v = this.to; return this.v; } for (let i = 0; i < 2; i++) { this.s += ((this.to - this.v) * k - this.s * d) * dt / 2; this.v += this.s * dt / 2; } return this.v; }, hit(p) { this.s += p; } });

  let c; // the canvas being drawn on
  const P = {
    disc(x, y, r, col) { if (r <= 0) return; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); },
    ell(x, y, rx, ry, col, rot = 0) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU); c.fill(); },
    box(x, y, w, h, r, col) { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); },
    poly(col, ...p) { c.fillStyle = col; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); },
    shape(col, fn) { c.fillStyle = col; c.beginPath(); fn(c); c.fill(); },
    line(col, w, ...p) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); },
    curve(col, w, fn) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); fn(c); c.stroke(); },
    glow(x, y, r, col, a = .6) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, fade(col, a)); g.addColorStop(.45, fade(col, a * .32)); g.addColorStop(1, fade(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); },
    grad(y0, y1, ...cols) { const g = c.createLinearGradient(0, y0, 0, y1); cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), k)); return g; },
    at(x, y, s, rot, fn) { c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (Array.isArray(s)) c.scale(...s); else if (s !== 1) c.scale(s, s); fn(); c.restore(); },
    alpha(a, fn) { const o = c.globalAlpha; c.globalAlpha = o * clamp(a); fn(); c.globalAlpha = o; },
    clip(path, fn) { c.save(); c.beginPath(); path(c); c.clip(); fn(); c.restore(); },
    text(s, x, y, size, col = '#fff', align = 'center', w = 600) { c.font = `${w} ${size}px Outfit, sans-serif`; c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); },
    /* A label in a rounded pill */
    pill(s, x, y, o = {}) { const z = o.size || 17; c.font = `600 ${z}px Outfit, sans-serif`; const w = c.measureText(s).width + z * 1.5; P.at(x, y, o.s ?? 1, 0, () => { P.box(-w / 2, -z, w, z * 2, z, o.bg || '#fff'); P.text(s, 0, 1, z, o.col || '#21134d'); }); },
    /* Little faces for things that aren't people */
    face(x, y, s, t = 0, o = {}) { const k = o.col || '#21134d', b = (t * .31 + (o.seed || 0)) % 1 > .965 ? .12 : 1; P.at(x, y, s, 0, () => { for (const e of [-1, 1]) { P.ell(e * 7 + (o.look || 0), 0, 2.7, (o.wide ? 4.6 : 3.9) * b, k); if (b === 1) P.disc(e * 7 + (o.look || 0) + .9, -1.5, 1, '#fff'); if (!o.plain) P.ell(e * 12, 6, 3, 2, fade('#ff5d7a', .45)); }
      P.curve(k, 1.9, q => o.sad ? q.arc(0, 11, 3.6, Math.PI * 1.15, Math.PI * 1.85) : o.open ? q.ellipse(0, 6.5, 3, 3.4, 0, 0, TAU) : q.arc(0, 4.5, 4, .25, Math.PI - .25)); }); },
    /* People. Feet at x,y */
    person(x, y, s, o = {}) {
      const t = o.t || 0, w = o.walk ? Math.sin(t * 9 + (o.seed || 0)) * 6 : 0, up = (o.hop || 0) + (o.walk ? Math.abs(Math.cos(t * 9 + (o.seed || 0))) * 2 : Math.sin(t * 2.2 + (o.seed || 0)) * .6), skin = o.skin || '#e8b48c', shirt = o.shirt || '#ff6b57', dark = mix(shirt, '#1c1147', .22), a = o.arm || 0, a2 = o.arm2 ?? a, f = o.flip ? -1 : 1;
      P.at(x, y, [s * f, s], o.lean || 0, () => {
        P.ell(0, 1, 15, 3, 'rgba(10,5,40,.22)');
        P.line(o.legs || '#2b2560', 8, [-6, -16 - up], [-6 + w, -3 - Math.max(0, w) * .6]); P.line(o.legs || '#2b2560', 8, [6, -16 - up], [6 - w, -3 - Math.max(0, -w) * .6]);
        P.at(0, -up, 1, 0, () => {
          P.line(dark, 7, [-11, -37], [-11 - 13 * Math.cos(a - 1.1), -37 - 13 * Math.sin(a - 1.1)]);
          P.box(-14, -45, 28, 33, 13, shirt); P.clip(q => q.roundRect(-14, -45, 28, 33, 13), () => P.box(4, -46, 12, 36, 0, dark));
          if (o.band) P.clip(q => q.roundRect(-14, -45, 28, 33, 13), () => { for (let i = -2; i < 4; i++) P.poly(o.band, [i * 9 - 5, -26], [i * 9, -32], [i * 9 + 5, -26], [i * 9, -20]); });
          P.disc(0, -58, 14, skin); if (o.hair !== 0) P.shape(o.hair || '#2a1a2e', q => { q.arc(0, -59, 14.8, Math.PI * .98, Math.PI * 2.02); q.quadraticCurveTo(6, -62, -1, -65); q.quadraticCurveTo(-9, -63, -15, -57); });
          if (o.puff) { P.disc(-9, -71, 6, o.hair || '#2a1a2e'); P.disc(9, -71, 6, o.hair || '#2a1a2e'); }
          P.face(1.5, -57, .62, t, { seed: o.seed, open: o.open, sad: o.sad });
          P.line(shirt, 7, [11, -37], [11 + 13 * Math.cos(a2 - 1.1 + (o.arm2 == null && !a ? 0 : 0)), -37 - 13 * Math.sin(a2 - 1.1)]);
          if (o.cam) { P.box(5, -41, 19, 13, 3.5, '#241a4a'); P.box(9, -44.5, 8, 5, 2, '#241a4a'); P.disc(15, -34.5, 4.6, '#8fd7ff'); P.disc(16, -36, 1.5, '#fff'); }
        });
      });
    },
    cloud(x, y, s, col) { for (const [a, b, r] of [[-30, 0, 17], [-10, -11, 24], [16, -6, 21], [36, 2, 14]]) P.disc(x + a * s, y + b * s, r * s, col); P.box(x - 47 * s, y - 3 * s, 97 * s, 19 * s, 9 * s, col); },
    tree(x, y, s, col, o = {}) { P.at(x, y, s, o.sway || 0, () => { P.box(-3, -30, 6, 31, 3, o.trunk || '#6b3f3a'); P.disc(0, -44, 21, col); P.disc(-13, -34, 14, col); P.disc(13, -34, 14, col); P.disc(-5, -50, 9, mix(col, '#ffffff', .2)); }); },
    palm(x, y, s, t = 0, a = '#1d7a63', trunk = '#7a4a52') { const w = Math.sin(t * 1.1 + x) * 5; P.at(x, y, s, 0, () => { P.curve(trunk, 7, q => { q.moveTo(0, 0); q.quadraticCurveTo(9, -60, w, -118); }); for (const [dx, dy] of [[-44, 14], [-40, -12], [-20, -32], [14, -34], [38, -16], [46, 12], [22, 26], [-22, 28]]) P.shape(dy > 10 ? mix(a, '#0b1840', .25) : a, q => { q.moveTo(w, -118); q.quadraticCurveTo(w + dx * .55, -118 + dy - 24, w + dx, -118 + dy + Math.sin(t * 1.6 + dx) * 2); q.quadraticCurveTo(w + dx * .5, -118 + dy - 4, w, -118); }); P.disc(w - 3, -113, 4, '#ffb13d'); P.disc(w + 4, -112, 4, '#e8892f'); }); },
    /* A tower with windows that can light up */
    tower(x, y, w, h, col, lit = 0, seed = 1, o = {}) { P.box(x, y - h, w, h + 6, [o.r ?? 6, o.r ?? 6, 0, 0], col); P.clip(q => q.roundRect(x, y - h, w, h, [o.r ?? 6, o.r ?? 6, 0, 0]), () => P.box(x + w * .62, y - h, w * .4, h, 0, mix(col, '#140b3a', .2))); let k = 0; for (let yy = y - h + 13; yy < y - 12; yy += 15) for (let xx = x + 8; xx < x + w - 9; xx += 13) { const on = rnd(seed * 31 + k++) < lit; P.box(xx, yy, 6, 8, 2, on ? '#ffe08a' : mix(col, '#140b3a', .32)); } },
    stars(W, H, t, n = 90, seed = 0, dx = 0) { for (let i = 0; i < n; i++) { const x = ((rnd(i + seed) * W * 1.1 + dx * (1 + rnd(i) * 2)) % (W * 1.1) + W * 1.1) % (W * 1.1) - W * .05; P.disc(x, rnd(i + seed + 300) * H, .7 + rnd(i + 70) * 1.7, `rgba(255,255,255,${.35 + .5 * Math.abs(Math.sin(t * (.5 + rnd(i + 9)) + i))})`); } },
    /* One train car, centered on 0,0 and sitting on the track */
    car(L, lead, t = 0, seed = 0, lit = 1) {
      const pane = lit ? '#ffe59a' : '#a9e3f0';
      P.box(-L / 2 + 10, -3, 16, 6, 3, '#241a4a'); P.box(L / 2 - 26, -3, 16, 6, 3, '#241a4a'); for (const w of [-L / 2 + 13, -L / 2 + 23, L / 2 - 23, L / 2 - 13]) P.disc(w, 1, 3.6, '#6f67a8');
      const body = q => lead ? (q.moveTo(-L / 2 + 6, -38), q.lineTo(L / 2 - 24, -38), q.quadraticCurveTo(L / 2, -34, L / 2 + 3, -12), q.quadraticCurveTo(L / 2 + 3, -3, L / 2 - 6, -3), q.lineTo(-L / 2 + 6, -3), q.quadraticCurveTo(-L / 2, -3, -L / 2, -9), q.lineTo(-L / 2, -32), q.quadraticCurveTo(-L / 2, -38, -L / 2 + 6, -38)) : q.roundRect(-L / 2, -38, L, 35, 7);
      P.shape('#f3f1ff', body); P.clip(body, () => { P.box(-L, -11, L * 2, 9, 0, '#c9c3ea'); P.box(-L, -15, L * 2, 4.5, 0, '#ff5a4a'); if (lead) { P.poly('#ff5a4a', [L / 2 - 30, 0], [L / 2 - 16, -40], [L / 2 + 8, -40], [L / 2 + 8, 0]); P.poly('#241a4a', [L / 2 - 15, -33], [L / 2 - 8, -35], [L / 2 + 1, -20], [L / 2 - 19, -20]); P.disc(L / 2 - 2, -11, 2.8, '#fff3b8'); } });
      const n = Math.floor((L - (lead ? 40 : 12)) / 16); for (let i = 0; i < n; i++) { const x = -L / 2 + 8 + i * 16; P.box(x, -33, 12, 14, 4, pane); if (rnd(seed * 9 + i) > .35 || (lead && i === n - 1)) P.clip(q => q.roundRect(x, -33, 12, 14, 4), () => { const b = Math.sin(t * 2.4 + i + seed) * .5; if (lead && i === n - 1) { P.disc(x + 5.5, -26 + b, 4.4, '#e8b48c'); P.box(x + .5, -31.6 + b, 10, 4, 3, '#2a1a2e'); P.box(x - 1, -21 + b, 13, 6, 3, '#ff5a4a'); P.disc(x + 9, -24 + b, 2.6, '#241a4a'); } else { P.disc(x + 6, -25.5 + b, 4.1, ['#e8b48c', '#8d5a3f', '#f1cba4', '#6b4231'][Math.floor(rnd(seed + i * 3) * 4)]); P.box(x + .5, -20.5 + b, 11, 6, 3, ['#5a6cf0', '#1fa88f', '#ff9f43', '#c353c9'][Math.floor(rnd(seed * 2 + i) * 4)]); } }); }
      if (lead) P.glow(L / 2 + 4, -11, 34, '#fff3b8', .5);
    },
    /* A floating island for the smaller scenes */
    island(x, y, w, h, top, side) { P.shape(side, q => { q.moveTo(x - w / 2, y); q.bezierCurveTo(x - w * .46, y + h * .55, x - w * .2, y + h * .6, x - w * .08, y + h); q.bezierCurveTo(x + w * .02, y + h * 1.12, x + w * .12, y + h * .7, x + w * .22, y + h * .62); q.bezierCurveTo(x + w * .4, y + h * .5, x + w * .48, y + h * .3, x + w / 2, y); }); P.clip(q => q.rect(x, y, w, h * 1.3), () => P.shape(mix(side, '#120a35', .25), q => { q.moveTo(x + w * .1, y); q.bezierCurveTo(x + w * .06, y + h * .5, x + w * .02, y + h * .9, x, y + h * 1.06); q.bezierCurveTo(x + w * .12, y + h * .7, x + w * .4, y + h * .5, x + w / 2, y); })); P.ell(x, y, w / 2, Math.min(26, w * .05), top); P.ell(x - w * .06, y - 3, w * .4, Math.min(17, w * .033), mix(top, '#ffffff', .13)); },
    bits(list, dt, g = 500) { for (let i = list.length - 1; i >= 0; i--) { const b = list[i]; b.life -= dt; if (b.life <= 0) { list.splice(i, 1); continue; } b.vy += g * dt; b.x += b.vx * dt; b.y += b.vy * dt; P.alpha(b.life * 2, () => P.at(b.x, b.y, 1, b.life * b.vx * .05, () => P.box(-b.r, -b.r * .6, b.r * 2, b.r * 1.2, b.r * .5, b.col))); } },
  };
  const burst = (list, x, y, cols, n = 14, p = 220) => { if (calm) n = 0; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = p * (.4 + Math.random() * .8); list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - p * .5, r: 2.5 + Math.random() * 3.5, life: .6 + Math.random() * .6, col: cols[i % cols.length] }); } };

  const K_clamp = x => clamp(x, 0, .04); // a frame can never run backward or jump ahead
  /* Sets up a canvas. Heroes fill the screen with the ground at the bottom;
     smaller scenes use a fixed box with 0,0 in the middle. */
  function stage(cv, draw, o = {}) {
    if (typeof cv === 'string') cv = document.getElementById(cv);
    const S = { cv, t: calm ? 2.4 : 0, x: 0, y: 0, px: 0, py: 0, over: false, down: false, W: 1, H: 1, u: 1 }; let ox = 0, oy = 0, last = 0, seen = false, raf = 0, d = 1;
    function size() { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.8e6 / (w * h))); cv.width = Math.round(w * d); cv.height = Math.round(h * d); if (o.fit) { S.u = Math.min(w / o.fit[0], h / o.fit[1]); ox = w / 2; oy = h / 2; } else S.u = Math.min(h / 600, Math.max(w / 1000, o.near || .8)); S.lift = w < 700 ? 150 / S.u : 0; S.W = w / S.u; S.H = h / S.u; o.size?.(S); if (!raf) paint(0); }
    function paint(dt) { c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(d * S.u, 0, 0, d * S.u, ox * d, oy * d); draw(S, dt, c); }
    function loop(now) { raf = seen && !document.hidden ? requestAnimationFrame(loop) : 0; const dt = K_clamp((now - last) / 1000 || 0); last = now; if (!calm) S.t += dt; S.px += ((S.over ? S.x : (o.fit ? 0 : S.W / 2)) - S.px) * Math.min(1, dt * 5); S.py += ((S.over ? S.y : (o.fit ? 0 : S.H / 2)) - S.py) * Math.min(1, dt * 5); paint(dt); }
    const wake = () => { if (!raf && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } };
    const spot = e => { const r = cv.getBoundingClientRect(); S.x = (e.clientX - r.left - ox) / S.u; S.y = (e.clientY - r.top - oy) / S.u; };
    cv.addEventListener('pointermove', e => { spot(e); S.over = true; o.move?.(S, e); cv.style.cursor = o.hot?.(S) ? 'pointer' : ''; });
    cv.addEventListener('pointerdown', e => { spot(e); S.over = S.down = true; if (o.grab?.(S)) { try { cv.setPointerCapture(e.pointerId); } catch {} } o.press?.(S, e); });
    for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { S.down = false; o.lift?.(S, e); if (e.pointerType !== 'mouse') S.over = false; });
    cv.addEventListener('pointerleave', () => { S.over = false; });
    cv.addEventListener('touchstart', e => { if (!o.grab || e.touches.length > 1) return; spot(e.touches[0]); if (o.grab(S)) e.preventDefault(); }, { passive: false }); // only block scrolling when something is being dragged
    cv.style.touchAction = 'pan-y';
    const ro = new ResizeObserver(size); ro.observe(cv); const io = new IntersectionObserver(e => { seen = e[0].isIntersecting; wake(); }, { rootMargin: '80px' }); io.observe(cv); document.addEventListener('visibilitychange', wake); document.fonts?.ready.then(() => { if (!raf) paint(0); }); size();
    return S;
  }
  return { ...P, P, calm, TAU, clamp, lerp, inOut, out, back, rnd, mix, fade, spring, burst, stage };
})();
