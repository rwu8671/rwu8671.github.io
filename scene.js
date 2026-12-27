/* The drawing kit every page shares: shapes, light, characters and motion. */
const K = (() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, TAU = Math.PI * 2;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
  const inOut = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, out = t => 1 - (1 - t) ** 3;
  const back = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2; // overshoots, then settles
  const rnd = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5; return x - Math.floor(x); };
  const rgb = h => (h.length === 4 && (h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]), [1, 3, 5]).map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(lerp(v, rgb(b)[i], clamp(t))).toString(16).padStart(2, '0')).join('');
  const fade = (h, a) => `rgba(${rgb(h)},${a})`;
  /* A spring: set .to and it bounces its way there */
  const spring = (v = 0, k = 170, d = 14) => ({ v, to: v, s: 0, step(dt) { if (calm) { this.v = this.to; return this.v; } for (let i = 0; i < 2; i++) { this.s += ((this.to - this.v) * k - this.s * d) * dt / 2; this.v += this.s * dt / 2; } return this.v; }, hit(p) { this.s += p; } });

  let c, tick = 0, quality = 1; // the canvas being drawn on
  /* Where the light comes from, the color it leaves on edges, and the color shadows lean toward */
  const L = { x: .62, y: -.78, rim: '#ffe7bd', sh: '#180c4c' };
  const toLight = () => { const m = c.getTransform(), D = m.a * m.d - m.b * m.c || 1, x = (m.d * L.x - m.c * L.y) / D, y = (m.a * L.y - m.b * L.x) / D, n = Math.hypot(x, y) || 1; return [x / n, y / n]; };
  const P = {
    light(x, y, rim, sh) { const n = Math.hypot(x, y); L.x = x / n; L.y = y / n; if (rim) L.rim = rim; if (sh) L.sh = sh; },
    disc(x, y, r, col) { if (r <= 0) return; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); },
    ell(x, y, rx, ry, col, rot = 0) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU); c.fill(); },
    box(x, y, w, h, r, col) { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); },
    poly(col, ...p) { c.fillStyle = col; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); },
    shape(col, fn) { c.fillStyle = col; c.beginPath(); fn(c); c.fill(); },
    line(col, w, ...p) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); },
    curve(col, w, fn) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); fn(c); c.stroke(); },
    glow(x, y, r, col, a = .6) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, fade(col, a)); g.addColorStop(.45, fade(col, a * .32)); g.addColorStop(1, fade(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); },
    /* Light in steps, the way it falls off in a flat drawing */
    halo(x, y, r, col, n = 3, a = .16) { for (let i = n; i > 0; i--) P.disc(x, y, r * (1 + i * .42), fade(col, a * (1 - (i - 1) / (n + 1)))); },
    grad(y0, y1, ...cols) { const g = c.createLinearGradient(0, y0, 0, y1); cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), k)); return g; },
    mist(x, y0, w, y1, col, a = 1) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, fade(col, 0)); g.addColorStop(1, fade(col, a)); c.fillStyle = g; c.fillRect(x, y0, w, y1 - y0); },
    at(x, y, s, rot, fn) { c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (Array.isArray(s)) c.scale(...s); else if (s !== 1) c.scale(s, s); fn(); c.restore(); },
    alpha(a, fn) { const o = c.globalAlpha; c.globalAlpha = o * clamp(a); fn(); c.globalAlpha = o; },
    clip(path, fn) { c.save(); c.beginPath(); path(c); c.clip(); fn(); c.restore(); },
    text(s, x, y, size, col = '#fff', align = 'center', w = 600) { c.font = `${w} ${size}px Outfit, sans-serif`; c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); },
    pill(s, x, y, o = {}) { const z = o.size || 17; c.font = `600 ${z}px Outfit, sans-serif`; const w = c.measureText(s).width + z * 1.5; P.at(x, y, o.s ?? 1, 0, () => { P.box(-w / 2, -z, w, z * 2, z, o.bg || '#fff'); P.text(s, 0, 1, z, o.col || '#21134d'); }); },
    /* The heart of the style: any outline gets a lit rim, a light tone, its own color and a hard-edged shadow */
    form(col, fn, o = {}) {
      const p = new Path2D(); fn(p); const [x, y] = toLight(), r = o.rim ?? 1.6, h = o.hl ?? 4, s = o.sh ?? 6, sc = o.shc || mix(col, L.sh, o.sd ?? .36);
      c.save(); c.clip(p); c.fillStyle = r ? (o.rimc || mix(col, L.rim, .72)) : col; c.fill(p); c.translate(-x * r, -y * r); if (h) { c.fillStyle = o.hlc || mix(col, L.rim, .26); c.fill(p); c.translate(-x * h, -y * h); } c.fillStyle = col; c.fill(p); c.restore();
      if (s) { const q = new Path2D(); q.rect(-6000, -6000, 12000, 12000); q.addPath(p); c.save(); c.clip(p); c.translate(x * s, y * s); c.fillStyle = sc; c.fill(q, 'evenodd'); c.restore(); }
      if (o.in) { c.save(); c.clip(p); o.in(); c.restore(); }
    },
    ball(x, y, r, col, o = {}) { P.form(col, q => q.arc(x, y, r, 0, TAU), { rim: r * .07, hl: r * .16, sh: r * .3, ...o }); },
    /* Lumpy leaves: back lobes in shadow, middle lobes, then small lit lobes on the bright side */
    canopy(x, y, rx, ry, col, seed = 1, o = {}) {
      const [lx, ly] = toLight(), n = o.n || 9, m = Math.min(rx, ry), lobes = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(seed + i) * .35; lobes.push([Math.cos(a) * rx * .74, Math.sin(a) * ry * .68, m * (.36 + rnd(seed * 3 + i) * .2)]); }
      const all = new Path2D(); all.ellipse(x, y, rx * .8, ry * .76, 0, 0, TAU); for (const [a, b, r] of lobes) { all.moveTo(x + a + r, y + b); all.arc(x + a, y + b, r, 0, TAU); }
      const dk = o.dark || mix(col, L.sh, .46), lt = o.light || mix(col, L.rim, .3), hi = o.hi || mix(col, L.rim, .62);
      c.save(); c.clip(all); c.fillStyle = dk; c.fill(all); c.save(); c.translate(lx * m * .2, ly * m * .2); c.fillStyle = col; c.fill(all); c.restore();
      const up = lobes.filter(([a, b]) => a * lx + b * ly > -m * .1); for (const [a, b, r] of up) { const X = x + a * .8 + lx * m * .16, Y = y + b * .8 + ly * m * .16; P.disc(X, Y, r * .78, lt); P.disc(X - lx * r * .24, Y - ly * r * .24, r * .72, col); }
      for (const [a, b, r] of up) P.curve(hi, Math.max(1, m * .035), q => { const g = Math.atan2(ly, lx); q.arc(x + a, y + b, r - m * .03, g - .75, g + .6); });
      for (let i = 0; i < (o.marks ?? 12); i++) { const a = rnd(seed * 7 + i) * TAU, d = Math.sqrt(rnd(seed * 5 + i)) * .72, X = x + Math.cos(a) * rx * d, Y = y + Math.sin(a) * ry * d, lit = Math.cos(a) * lx + Math.sin(a) * ly > 0, g = rnd(i + seed) * 1.2 - .6; P.at(X, Y, 1, g, () => P.ell(0, 0, m * .055, m * .022, lit ? hi : mix(dk, '#0a0530', .2))); }
      c.restore();
    },
    /* A heaped cloud with a flat base */
    heap(x, y, w, h, col, seed = 1, o = {}) {
      const [lx, ly] = toLight(), n = o.n || 8, all = new Path2D(), L2 = []; for (let i = 0; i < n; i++) { const k = (i + .5) / n, r = h * (.26 + .3 * Math.sin(k * Math.PI) + rnd(seed + i) * .12), X = x + (k - .5) * w * .86, Y = y - h * .16 - Math.sin(k * Math.PI) * h * (.32 + rnd(seed * 2 + i) * .3); L2.push([X, Y, r]); all.moveTo(X + r, Y); all.arc(X, Y, r, 0, TAU); } all.roundRect(x - w / 2, y - h * .42, w, h * .42, h * .21);
      const dk = o.dark || mix(col, L.sh, .22), hi = o.hi || mix(col, '#ffffff', .75), md = o.mid || mix(col, L.sh, .1); c.save(); c.clip(all); c.fillStyle = dk; c.fill(all); c.save(); c.translate(lx * h * .1, ly * h * .13); c.fillStyle = md; c.fill(all); c.restore(); for (const [X, Y, r] of L2) { P.disc(X + lx * r * .1, Y + ly * r * .16, r * .88, hi); P.disc(X - lx * r * .1, Y - ly * r * .1, r * .84, col); } c.restore();
    },
    /* Eyes do the acting: a ringed iris, a glint, a brow. No smiles pasted on */
    eye(x, y, s, t = 0, o = {}) { const b = (t * .23 + (o.seed || 0) * .37) % 1 > .972 || o.shut; P.at(x, y, s, 0, () => { if (b) { P.curve(o.lid || '#1c1040', 1.7, q => q.arc(0, -1, 3.4, .3, Math.PI - .3)); return; } P.ell(0, 0, 3.6, 4.7, o.dark || '#1c1040'); P.ell(.3, 1.1, 2.3, 2.8, o.iris || '#7a4fd0'); P.ell(.2, .5, 1.7, 2.3, o.dark || '#1c1040'); P.disc(1.2, -1.7, 1.25, '#fff'); P.disc(-1.1, 1.8, .6, 'rgba(255,255,255,.7)'); }); },
    /* For machines and odd creatures */
    face(x, y, s, t = 0, o = {}) { const k = o.col || '#1c1040', look = (o.look || 0) + (calm ? 0 : Math.sin(t * .5 + (o.seed || 0) * 2) * 1.2); P.at(x, y, s, 0, () => { for (const e of [-1, 1]) { P.eye(e * 7 + look, 0, o.wide || o.open ? 1.15 : .98, t, { seed: o.seed, dark: k, lid: k, iris: o.iris || mix(k, '#8f6cf0', .5) }); if (o.sad) P.line(k, 1.6, [e * 10 + look, -7], [e * 4.6 + look, -9.4]); } if (o.open) P.ell(look, 9.5, 2, 2.5, k); }); },
    /* People, feet at 0,0 */
    person(x, y, s, o = {}) {
      const t = o.t || 0, sd = o.seed || 0, w = o.walk ? Math.sin(t * 7 + sd) * 7 : 0, up = (o.hop || 0) + (o.walk ? Math.abs(Math.cos(t * 7 + sd)) * 2.4 : Math.sin(t * 2 + sd) * .7), skin = o.skin || '#e8a878', shirt = o.shirt || '#ff6b57', a = o.arm || 0, a2 = o.arm2 ?? a, f = o.flip ? -1 : 1, hair = o.hair || '#2a1a3e', legs = o.legs || '#33296b', sk2 = mix(skin, '#a02a5a', .34);
      const arm = (sx, g, col, hold) => { const ex = sx + Math.sign(sx) * 13 * Math.cos(g - 1.1), ey = -36 - 13 * Math.sin(g - 1.1), mx = sx + Math.sign(sx) * 8, my = (ey - 36) / 2 + 1; P.curve(col, 7.6, q => { q.moveTo(sx, -37); q.quadraticCurveTo(mx, my, ex, ey); }); P.disc(ex + (ex - mx) * .25, ey + (ey - my) * .2, 3.9, sk2); P.disc(ex + (ex - mx) * .25 + .6, ey + (ey - my) * .2 - .8, 3.1, skin); };
      P.at(x, y, [s * f, s], o.lean || 0, () => {
        if (!o.noshade) P.ell(0, 1, 17, 3.2, 'rgba(12,4,48,.3)');
        for (const e of [-1, 1]) { const k = e < 0 ? w : -w, lift = Math.max(0, -k * e * .0) + Math.max(0, k) * .5; P.line(e < 0 ? mix(legs, L.sh, .35) : legs, 8.4, [e * 5.6, -17 - up], [e * 5.6 + k, -5 - lift]); P.form(o.shoe || '#ff8f5a', q => q.roundRect(e * 5.6 + k - 5, -6 - lift, 12.5, 6.5, [4, 5, 2, 2]), { rim: .8, hl: 0, sh: 1.8 }); }
        P.at(0, -up, 1, 0, () => {
          arm(-10, a, mix(shirt, L.sh, .34)); P.box(-4, -49, 8, 9, 3, sk2);
          P.form(shirt, q => { q.moveTo(-8, -45); q.quadraticCurveTo(-15, -43, -14.5, -34); q.lineTo(-13, -14); q.quadraticCurveTo(0, -10, 13, -14); q.lineTo(14.5, -34); q.quadraticCurveTo(15, -43, 8, -45); q.closePath(); }, { rim: 1.1, hl: 1.8, sh: 5, in: () => { if (o.band) for (let i = -2; i < 4; i++) P.poly(o.band, [i * 8 - 5, -25], [i * 8, -31], [i * 8 + 5, -25], [i * 8, -19]); if (o.coat) { P.poly(o.coat, [-4, -46], [0, -30], [4, -46]); P.line(mix(shirt, L.sh, .3), 1, [0, -30], [0, -12]); } P.curve(mix(shirt, L.sh, .3), 1, q => { q.moveTo(-9, -20); q.quadraticCurveTo(-4, -18, -2, -21); }); } });
          // head: chin, ear, hair behind, hair in front
          if (o.long) P.form(hair, q => q.roundRect(-16, -70, 32, 34, [16, 16, 9, 9]), { rim: 1, hl: 0, sh: 4 }); if (o.puff) for (const e of [-1, 1]) P.canopy(e * 12, -71, 8, 8, hair, 3 + e, { n: 6, marks: 0 });
          P.disc(-12.8, -57, 3.6, sk2); P.form(skin, q => { q.moveTo(-13, -62); q.bezierCurveTo(-13.6, -47, -8, -43.6, 1, -43.6); q.bezierCurveTo(10, -43.6, 13.6, -49, 13, -62); q.bezierCurveTo(12, -75, -12, -75, -13, -62); q.closePath(); }, { rim: 1, hl: 1.4, sh: 3.4, shc: sk2 }); P.disc(-12.6, -57, 1.7, mix(skin, '#ff5a4a', .4));
          const lk = (o.look || 0) + (calm ? 0 : Math.sin(t * .45 + sd * 1.7) * .9); if (!o.back) { P.eye(-2.6 + lk, -56, .7, t, { seed: sd, iris: '#8a5a4a', shut: o.shut }); P.eye(7.6 + lk, -56, .7, t, { seed: sd, iris: '#8a5a4a', shut: o.shut }); const br = o.sad ? -2 : -.9; P.line(hair, 1.7, [-5.2 + lk, -62.2 + br * .6], [-.6 + lk, -62.8 - br * .5]); P.line(hair, 1.7, [5.4 + lk, -62.8 - br * .5], [10 + lk, -62.2 + br * .6]); P.curve(sk2, 1.5, q => { q.moveTo(3.4 + lk, -55); q.quadraticCurveTo(5.4 + lk, -52.4, 2.8 + lk, -52); }); if (o.open) P.ell(3 + lk, -47.8, 2, 2.2, '#6a1a3a'); else P.curve(mix(sk2, '#5a1030', .5), 1.4, q => { q.moveTo(.4 + lk, -48.6); q.quadraticCurveTo(3 + lk, o.sad ? -50 : -46.9, 5.6 + lk, -49); }); }
          if (o.bald !== 1) P.form(hair, o.back ? q => { q.moveTo(-15, -58); q.bezierCurveTo(-17, -78, 16, -79, 15, -58); q.quadraticCurveTo(10, -46, 0, -46); q.quadraticCurveTo(-10, -46, -15, -58); q.closePath(); } : q => { q.moveTo(-14.6, -56); q.bezierCurveTo(-19, -70, -12, -78, -3, -76.5); q.bezierCurveTo(4, -81, 17, -75, 14.6, -61); q.quadraticCurveTo(12, -64, 10.4, -67); q.quadraticCurveTo(4, -63.4, 1, -68); q.quadraticCurveTo(-3, -62.4, -9.4, -64); q.quadraticCurveTo(-10, -58, -11.4, -56); q.closePath(); }, { rim: 1, hl: 1.7, sh: 3, rimc: mix(hair, L.rim, .55) });
          if (o.beanie) { P.form(o.beanie, q => q.arc(0, -64, 15, Math.PI, 0), { rim: 1, hl: 1.6, sh: 4 }); P.box(-16, -66.5, 32, 6.5, 3, mix(o.beanie, '#ffffff', .25)); } if (o.goggles) { P.line('#2a1a5a', 3, [-14, -57], [14, -57]); for (const e of [-3, 8]) { P.disc(e + lk, -56.5, 5.8, '#ffcf5a'); P.disc(e + lk, -56.5, 4.2, '#57e0e8'); P.ell(e + lk + 1.2, -58, 1.6, 1, '#fff', -.5); } }
          arm(10, a2, shirt);
          if (o.cam) { P.line('#2a1a5a', 1.8, [-8, -45], [8, -33]); P.form('#3a2f86', q => q.roundRect(4, -41, 20, 13.5, 3.4), { rim: 1, hl: 0, sh: 3 }); P.box(9, -44.6, 8, 5, 2, '#2a1f66'); P.disc(14.5, -34, 5, '#1c1040'); P.disc(14.5, -34, 3.5, '#57d8f0'); P.disc(15.7, -35.4, 1.2, '#fff'); }
        });
      });
    },
    cloud(x, y, s, col) { const m = /rgba\((\d+),(\d+),(\d+),([\d.]+)\)/.exec(col), k = m ? '#' + [1, 2, 3].map(i => (+m[i]).toString(16).padStart(2, '0')).join('') : col, n = 3 + Math.round(s * 10) % 5, go = () => P.at(x, y, s, 0, () => P.keep('cloud' + k + n, -64, -44, 128, 74, () => P.heap(0, 15, 100, 44, k, n, { n: 5, dark: mix(k, '#8f7be0', .3), mid: mix(k, '#b9a8f2', .18), hi: '#ffffff' }))); m ? P.alpha(+m[4], go) : go(); },
    /* A tapering, twisting trunk through points [x, y, half-width] */
    trunk(col, pts, o = {}) { P.form(col, q => { q.moveTo(pts[0][0] - pts[0][2], pts[0][1]); for (let i = 1; i < pts.length; i++) { const [a, b, w] = pts[i], [e, f, v] = pts[i - 1]; q.bezierCurveTo(e - v, (f + b) / 2, a - w, (f + b) / 2, a - w, b); } const z = pts.at(-1); q.lineTo(z[0] + z[2], z[1]); for (let i = pts.length - 2; i >= 0; i--) { const [a, b, w] = pts[i], [e, f, v] = pts[i + 1]; q.bezierCurveTo(e + v, (f + b) / 2, a + w, (f + b) / 2, a + w, b); } q.closePath(); }, { rim: 1.4, hl: 2, sh: pts[0][2] * .8, ...o }); },
    tree(X, y, s, col, o = {}) { const v = o.kind ?? Math.floor(rnd(X * .37 + 5) * 3), x = Math.floor(rnd(X * .7) * 4); P.at(X, y, s, o.sway || 0, () => P.keep('tree' + v + x + col, -36, -78, 72, 84, () => { const k = o.trunk || '#5a2f6a';
      if (v === 0) { P.trunk(k, [[0, 2, 4.4], [-3, -14, 2.8], [2, -30, 2]]); P.trunk(k, [[-2, -14, 1.8], [-10, -26, 1.3]], { hl: 0 }); P.canopy(-12, -32, 13, 9, mix(col, L.sh, .14), x + 2, { n: 6, marks: 4 }); P.canopy(6, -42, 19, 15, col, x + 1, { n: 8, marks: 9 }); P.canopy(-3, -55, 12, 9, mix(col, L.rim, .1), x + 7, { n: 6, marks: 5 }); }
      else if (v === 1) { P.trunk(k, [[0, 2, 4], [4, -18, 2.6], [-1, -40, 1.8]]); P.canopy(11, -25, 13, 6.6, mix(col, L.sh, .1), x + 3, { n: 7, marks: 4 }); P.canopy(-7, -38, 17, 8, col, x + 4, { n: 8, marks: 6 }); P.canopy(3, -52, 14, 8.4, mix(col, L.rim, .12), x + 5, { n: 7, marks: 5 }); }
      else { P.trunk(k, [[0, 2, 4], [0, -26, 2]]); P.canopy(0, -36, 13, 21, col, x + 6, { n: 9, marks: 12 }); P.canopy(1, -56, 7.6, 10, mix(col, L.rim, .1), x + 8, { n: 6, marks: 3 }); } })); },
    palm(x, y, s, t = 0, a = '#1d8a78', trunk = '#8a4a6a') { const w = Math.sin(t * 1.1 + x) * 5; P.at(x, y, s, 0, () => P.slow('palm' + Math.round(x / 60) + s, 3, -64, -172, 130, 180, () => { P.trunk(trunk, [[0, 2, 5.4], [5, -40, 3.8], [6, -82, 3.2], [w, -118, 2.8]]); for (let i = 1; i < 9; i++) P.curve(mix(trunk, L.sh, .35), 1.2, q => { const k = i / 9, X = lerp(3, 5, k); q.moveTo(X - 3, -k * 108); q.lineTo(X + 3, -k * 108 - 2); });
      [[-26, 32], [28, 30], [-46, 14], [-42, -12], [-20, -32], [14, -34], [40, -16], [48, 12]].forEach(([dx, dy], i) => { const e = Math.sin(t * 1.6 + dx) * 2.4; P.form(i < 2 ? mix(a, L.sh, .45) : i % 2 ? a : mix(a, L.rim, .1), q => { q.moveTo(w, -118); q.quadraticCurveTo(w + dx * .5, -122 + dy - 26, w + dx, -118 + dy + e); for (let j = 1; j < 5; j++) { const k = 1 - j / 5; q.lineTo(w + dx * k, -118 + dy * k - 8 * Math.sin(k * Math.PI) + e * k + (j % 2 ? 7 : 0)); } q.closePath(); }, { rim: 1, hl: 0, sh: 3 }); }); P.ball(w - 3, -112, 4, '#ff9f3d'); P.ball(w + 4, -111, 3.6, '#e8703f'); })); },
    /* Tapered blades with bright tips, for the very front of a scene */
    blades(x, y, n, h, col, seed = 1, t = 0, tip = '#ff6fae', spread = 90) { for (let i = 0; i < n; i++) { const k = n < 2 ? .5 : i / (n - 1), g = (k - .5) * 1.5 + (rnd(seed + i) - .5) * .3, H = h * (.6 + rnd(seed * 3 + i) * .5), bx = x + (k - .5) * spread * .5, ex = bx + Math.sin(g) * H * .8 + Math.sin(t * 1.1 + i * .8 + seed) * 5, ey = y - Math.cos(g) * H, mx = bx + Math.sin(g) * H * .2, my = y - H * .62; P.shape(mix(col, L.rim, i % 3 ? 0 : .12), q => { q.moveTo(bx - 5, y); q.quadraticCurveTo(mx - 3, my, ex, ey); q.quadraticCurveTo(mx + 5, my + 4, bx + 6, y); }); if (tip && i % 2 === 0) for (let j = 0; j < 4; j++) { const u = .55 + j * .14, X = (1 - u) ** 2 * bx + 2 * u * (1 - u) * mx + u * u * ex, Y = (1 - u) ** 2 * y + 2 * u * (1 - u) * my + u * u * ey; P.at(X + (j % 2 ? 4 : -4), Y, h / 170, g + .6, () => P.form(tip, q => { q.moveTo(0, -7); q.lineTo(5, 0); q.lineTo(0, 7); q.lineTo(-5, 0); q.closePath(); }, { rim: 1, hl: 0, sh: 2.4 })); } } },
    leaf(x, y, len, ang, col, o = {}) { P.at(x, y, len / 100, ang, () => { P.form(col, q => { q.moveTo(0, 0); q.bezierCurveTo(20, -34, 70, -36, 100, 0); q.bezierCurveTo(70, 26, 24, 24, 0, 0); }, { rim: 1.8, hl: 0, sh: 9, ...o }); P.curve(mix(col, L.rim, .35), 2, q => { q.moveTo(4, -1); q.quadraticCurveTo(50, -10, 88, -1); }); for (let i = 0; i < 4; i++) P.line(mix(col, L.rim, .22), 1.4, [24 + i * 15, -4], [34 + i * 15, -15 + i]); }); },
    fern(x, y, s, ang, col, t = 0) { P.at(x, y, s, ang + Math.sin(t * .9 + x) * .03, () => { P.curve(mix(col, L.rim, .2), 3, q => { q.moveTo(0, 0); q.quadraticCurveTo(10, -70, 60, -120); }); for (let i = 1; i < 11; i++) { const k = i / 11, X = 20 * k * (1 - k) + 60 * k * k, Y = -140 * k * (1 - k) - 120 * k * k, r = 30 * (1 - k * .75); for (const e of [-1, 1]) P.at(X, Y, 1, e * 1.05 + .35 + k * .3, () => P.shape(e < 0 ? mix(col, L.rim, .16) : col, q => q.ellipse(0, -r * .55, r * .2, r * .62, 0, 0, TAU))); } }); },
    /* A peak with a lit face, a dark face and scattered ledges */
    peak(x, y, w, h, col, seed = 1, o = {}) { const n = 5, l = [], r = [], [lx] = toLight(), dk = mix(col, L.sh, o.sd ?? .26), lt = mix(col, L.rim, .3), tx = x + (rnd(seed) - .5) * w * .2; for (let i = 1; i < n; i++) { const k = i / n; l.push([lerp(tx, x - w / 2, k) + (rnd(seed + i) - .5) * w * .07, y - h * (1 - k ** 1.15)]); r.push([lerp(tx, x + w / 2, k) + (rnd(seed + i + 9) - .5) * w * .07, y - h * (1 - k ** 1.1)]); }
      P.poly(col, [tx - w * .02, y - h], [tx + w * .03, y - h * .985], ...r, [x + w / 2, y], [x - w / 2, y], ...l.slice().reverse()); const mid = []; for (let i = 1; i <= n; i++) mid.push([tx + (rnd(seed * 4 + i) - .5) * w * .17 + (i % 2 ? .03 : -.03) * w, y - h * (1 - i / n)]); const side = lx > 0 ? l : r, end = lx > 0 ? x - w / 2 : x + w / 2; P.poly(dk, [tx, y - h], ...mid, [end, y], ...side.slice().reverse()); P.line(lt, o.edge ?? 2.4, [tx, y - h], ...(lx > 0 ? r : l).slice(0, 3)); for (let i = 0; i < 7; i++) { const k = .25 + rnd(seed * 6 + i) * .65, X = tx + (rnd(seed * 8 + i) - .5) * w * k * .7, Y = y - h * (1 - k), q = w * (.02 + rnd(i + seed) * .03); P.box(X, Y, q, Math.max(2, h * .012), 2, i % 2 ? lt : mix(dk, L.sh, .25)); } },
    /* Draw something detailed once and reuse the picture */
    keep(id, x, y, w, h, fn) { const m = c.getTransform(), z = Math.min(4, Math.ceil(Math.hypot(m.a, m.b) * 2) / 2), bag = c.canvas._keep ||= new Map(), k = id + '|' + z.toFixed(2); let p = bag.get(k); if (!p) { if (bag.size > 160) bag.clear(); p = document.createElement('canvas'); p.width = Math.ceil(w * z); p.height = Math.ceil(h * z); const o = c; c = p.getContext('2d'); c.setTransform(z, 0, 0, z, -x * z, -y * z); fn(); c = o; bag.set(k, p); } c.drawImage(p, x, y, w, h); },
    /* The same, but redrawn every n frames, for things that only sway */
    slow(id, n, x, y, w, h, fn) { if (calm) { fn(); return; } const m = c.getTransform(), z = Math.min(3, Math.ceil(Math.hypot(m.a, m.b) * 4) / 4), bag = c.canvas._slow ||= new Map(); let p = bag.get(id), fresh = !p || p.z !== z; if (fresh) { p = document.createElement('canvas'); p.width = Math.ceil(w * z); p.height = Math.ceil(h * z); p.z = z; p.k = bag.size; bag.set(id, p); } if (fresh || (tick + p.k) % n === 0) { const o = c; c = p.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, p.width, p.height); c.setTransform(z, 0, 0, z, -x * z, -y * z); fn(); c = o; } c.drawImage(p, x, y, p.width / z, p.height / z); },
    /* The dark edge nearest to you: ground, blades, ferns and big leaves, cropped by the frame */
    front(S, y, col, a, b, tip) { const { W, H, t } = S, mx = (S.px - W / 2) / W, dx = -mx * 70, k = W < 760 ? .62 : 1; P.at(dx, 0, 1, 0, () => { const g = mix(a, col, .45);
      const w = 400 * k, h = 330 * k; P.slow('frontL', 4, -90, y - h + 40, w + 90, h, () => { P.blades(W * .02, y + 34, 10, 210 * k, g, 3, t, tip, 190 * k); P.fern(W * .11, y + 30, 1.05 * k, .1, a, t); P.fern(-6, y + 26, 1.4 * k, .3, b, t); }); P.slow('frontR', 4, W - w, y - h + 40, w + 100, h, () => { P.blades(W * .97, y + 30, 11, 230 * k, g, 6, t, tip, 210 * k); P.fern(W * .9, y + 34, 1.15 * k, -.9, a, t); }); P.keep('leaves' + a + k, W * .8 - 160, y - 160, 330, 230, () => { P.leaf(W * .8, y + 40, 130 * k, -2, a); P.leaf(W * .8, y + 40, 118 * k, -1.2, b); P.leaf(W * .8, y + 40, 90 * k, -.5, a); }); });
      P.shape(col, q => { q.moveTo(-90, H + 40); q.lineTo(-90, y); for (let x = -90; x <= W + 100; x += 22) q.lineTo(x, y + 12 - 24 * Math.cos((x - W / 2) / W * 5.2) * -1 * .55 + Math.sin(x * .021) * 5); q.lineTo(W + 100, H + 40); }); },
    star4(x, y, r, col = '#fff') { P.shape(col, q => { q.moveTo(x, y - r); q.quadraticCurveTo(x, y, x + r, y); q.quadraticCurveTo(x, y, x, y + r); q.quadraticCurveTo(x, y, x - r, y); q.quadraticCurveTo(x, y, x, y - r); }); },
    /* A tower with windows that can light up */
    tower(x, y, w, h, col, lit = 0, seed = 1, o = {}) { P.box(x, y - h, w, h + 6, [o.r ?? 6, o.r ?? 6, 0, 0], col); P.clip(q => q.roundRect(x, y - h, w, h, [o.r ?? 6, o.r ?? 6, 0, 0]), () => P.box(x + w * .62, y - h, w * .4, h, 0, mix(col, '#140b3a', .2))); let k = 0; for (let yy = y - h + 13; yy < y - 12; yy += 15) for (let xx = x + 8; xx < x + w - 9; xx += 13) { const on = rnd(seed * 31 + k++) < lit; P.box(xx, yy, 6, 8, 2, on ? '#ffe08a' : mix(col, '#140b3a', .32)); } },
    stars(W, H, t, n = 90, seed = 0, dx = 0, skip) { for (let i = 0; i < n; i++) { const x = ((rnd(i + seed) * W * 1.1 + dx * (1 + rnd(i) * 2)) % (W * 1.1) + W * 1.1) % (W * 1.1) - W * .05; if (skip?.(x, rnd(i + seed + 300) * H)) continue; P.disc(x, rnd(i + seed + 300) * H, .7 + rnd(i + 70) * 1.7, `rgba(255,255,255,${.35 + .5 * Math.abs(Math.sin(t * (.5 + rnd(i + 9)) + i))})`); } },
    /* One train car, centered on 0,0 and sitting on the track */
    car(L, lead, t = 0, seed = 0, lit = 1) {
      const pane = lit ? '#ffe59a' : '#a9e3f0';
      P.box(-L / 2 + 10, -3, 16, 6, 3, '#241a4a'); P.box(L / 2 - 26, -3, 16, 6, 3, '#241a4a'); for (const w of [-L / 2 + 13, -L / 2 + 23, L / 2 - 23, L / 2 - 13]) P.disc(w, 1, 3.6, '#6f67a8');
      const body = q => lead ? (q.moveTo(-L / 2 + 6, -38), q.lineTo(L / 2 - 24, -38), q.quadraticCurveTo(L / 2, -34, L / 2 + 3, -12), q.quadraticCurveTo(L / 2 + 3, -3, L / 2 - 6, -3), q.lineTo(-L / 2 + 6, -3), q.quadraticCurveTo(-L / 2, -3, -L / 2, -9), q.lineTo(-L / 2, -32), q.quadraticCurveTo(-L / 2, -38, -L / 2 + 6, -38)) : q.roundRect(-L / 2, -38, L, 35, 7);
      P.form('#efeaff', body, { rim: 1.4, hl: 1.5, sh: 0 }); P.clip(body, () => { P.box(-L, -11, L * 2, 9, 0, '#a99ae0'); P.box(-L, -15, L * 2, 4.5, 0, '#ff5a4a'); P.box(-L, -11.4, L * 2, 1.6, 0, '#c22f55'); if (lead) { P.poly('#ff5a4a', [L / 2 - 30, 0], [L / 2 - 16, -40], [L / 2 + 8, -40], [L / 2 + 8, 0]); P.poly('#241a4a', [L / 2 - 15, -33], [L / 2 - 8, -35], [L / 2 + 1, -20], [L / 2 - 19, -20]); P.disc(L / 2 - 2, -11, 2.8, '#fff3b8'); } });
      const n = Math.floor((L - (lead ? 40 : 12)) / 16); for (let i = 0; i < n; i++) { const x = -L / 2 + 8 + i * 16; P.box(x, -33, 12, 14, 4, pane); if (rnd(seed * 9 + i) > .35 || (lead && i === n - 1)) P.clip(q => q.roundRect(x, -33, 12, 14, 4), () => { const b = Math.sin(t * 2.4 + i + seed) * .5; if (lead && i === n - 1) { P.disc(x + 5.5, -26 + b, 4.4, '#e8b48c'); P.box(x + .5, -31.6 + b, 10, 4, 3, '#2a1a2e'); P.box(x - 1, -21 + b, 13, 6, 3, '#ff5a4a'); P.disc(x + 9, -24 + b, 2.6, '#241a4a'); } else { P.disc(x + 6, -25.5 + b, 4.1, ['#e8b48c', '#8d5a3f', '#f1cba4', '#6b4231'][Math.floor(rnd(seed + i * 3) * 4)]); P.box(x + .5, -20.5 + b, 11, 6, 3, ['#5a6cf0', '#1fa88f', '#ff9f43', '#c353c9'][Math.floor(rnd(seed * 2 + i) * 4)]); } }); }
      if (lead) P.glow(L / 2 + 4, -11, 34, '#fff3b8', .5);
    },
    /* A floating slab for the smaller scenes: grassy lip, layered rock, hanging roots */
    island(x, y, w, h, top, side) { const R = Math.min(26, w * .05), rk = mix(side, '#2a1466', .18); P.form(rk, q => { q.moveTo(x - w / 2, y); q.bezierCurveTo(x - w * .48, y + h * .5, x - w * .3, y + h * .42, x - w * .24, y + h * .68); q.bezierCurveTo(x - w * .18, y + h * .86, x - w * .1, y + h * .7, x - w * .04, y + h); q.bezierCurveTo(x + w * .02, y + h * 1.16, x + w * .08, y + h * .74, x + w * .16, y + h * .74); q.bezierCurveTo(x + w * .26, y + h * .76, x + w * .26, y + h * .44, x + w * .36, y + h * .42); q.bezierCurveTo(x + w * .46, y + h * .38, x + w * .49, y + h * .2, x + w / 2, y); q.closePath(); }, { rim: 2, hl: 0, sh: h * .24, in: () => { for (let i = 0; i < 11; i++) { const X = x + (rnd(i + w) - .5) * w * .8, Y = y + R + rnd(i * 3 + w) * h * .6; P.box(X, Y, w * (.03 + rnd(i) * .05), 5, 2.5, i % 3 ? mix(rk, L.sh, .3) : mix(rk, L.rim, .2)); } } });
      const s = mix(top, L.sh, .34); P.ell(x, y + 5, w / 2, R, s); for (let i = 0; i < 17; i++) { const k = (i + .5) / 17 * Math.PI; P.disc(x + Math.cos(k) * w * .487, y + 5 + Math.sin(k) * R * .92, w * .021 + rnd(i) * 4, s); } P.ell(x, y, w / 2, R, top); P.ell(x + L.x * w * .04, y - 3, w * .42, R * .68, mix(top, L.rim, .2)); for (let i = 0; i < 8; i++) P.ell(x + (rnd(i + 4) - .5) * w * .72, y + (rnd(i + 14) - .5) * R, 5 + rnd(i) * 9, 1.8, i % 2 ? mix(top, L.sh, .2) : mix(top, L.rim, .42)); },
    bits(list, dt, g = 500) { for (let i = list.length - 1; i >= 0; i--) { const b = list[i]; b.life -= dt; if (b.life <= 0) { list.splice(i, 1); continue; } b.vy += g * dt; b.x += b.vx * dt; b.y += b.vy * dt; P.alpha(b.life * 2, () => P.at(b.x, b.y, 1, b.life * b.vx * .05, () => P.box(-b.r, -b.r * .6, b.r * 2, b.r * 1.2, b.r * .5, b.col))); } },
  };
  const burst = (list, x, y, cols, n = 14, p = 220) => { if (calm) n = 0; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = p * (.4 + Math.random() * .8); list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - p * .5, r: 2.5 + Math.random() * 3.5, life: .6 + Math.random() * .6, col: cols[i % cols.length] }); } };

  /* If a device can't keep up, draw slightly softer instead of slower */
  let slowFor = 0; const sizes = new Set(), pace = ms => { slowFor = ms > 27 && ms < 250 ? slowFor + 1 : Math.max(0, slowFor - 2); if (slowFor > 45 && quality > .5) { quality *= .8; slowFor = -60; sizes.forEach(f => f()); } };
  const K_clamp = x => clamp(x, 0, .04); // a frame can never run backward or jump ahead
  /* Sets up a canvas. Heroes fill the screen with the ground at the bottom;
     smaller scenes use a fixed box with 0,0 in the middle. */
  function stage(cv, draw, o = {}) {
    if (typeof cv === 'string') cv = document.getElementById(cv);
    const S = { cv, t: calm ? 2.4 : 0, x: 0, y: 0, px: 0, py: 0, over: false, down: false, W: 1, H: 1, u: 1 }; let ox = 0, oy = 0, last = 0, seen = false, raf = 0, d = 1;
    function size() { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.4e6 / (w * h))) * quality; cv.width = Math.round(w * d); cv.height = Math.round(h * d); if (o.fit) { S.u = Math.min(w / o.fit[0], h / o.fit[1]); ox = w / 2; oy = h / 2; } else S.u = Math.min(h / 600, Math.max(w / 1000, o.near || .8)); S.lift = w < 700 ? 150 / S.u : 0; S.W = w / S.u; S.H = h / S.u; o.size?.(S); if (!raf) paint(0); }
    function paint(dt) { tick++; c = cv.getContext('2d'); P.light(.62, -.78, '#ffe7bd', '#180c4c'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(d * S.u, 0, 0, d * S.u, ox * d, oy * d); draw(S, dt, c); }
    function loop(now) { raf = seen && !document.hidden ? requestAnimationFrame(loop) : 0; pace(now - last); const dt = K_clamp((now - last) / 1000 || 0); last = now; if (!calm) S.t += dt; S.px += ((S.over ? S.x : (o.fit ? 0 : S.W / 2)) - S.px) * Math.min(1, dt * 5); S.py += ((S.over ? S.y : (o.fit ? 0 : S.H / 2)) - S.py) * Math.min(1, dt * 5); paint(dt); }
    const wake = () => { if (!raf && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } };
    const spot = e => { const r = cv.getBoundingClientRect(); S.x = (e.clientX - r.left - ox) / S.u; S.y = (e.clientY - r.top - oy) / S.u; };
    cv.addEventListener('pointermove', e => { spot(e); S.over = true; o.move?.(S, e); cv.style.cursor = o.hot?.(S) ? 'pointer' : ''; });
    cv.addEventListener('pointerdown', e => { spot(e); S.over = S.down = true; if (o.grab?.(S)) { try { cv.setPointerCapture(e.pointerId); } catch {} } o.press?.(S, e); });
    for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { S.down = false; o.lift?.(S, e); if (e.pointerType !== 'mouse') S.over = false; });
    cv.addEventListener('pointerleave', () => { S.over = false; });
    cv.addEventListener('touchstart', e => { if (!o.grab || e.touches.length > 1) return; spot(e.touches[0]); if (o.grab(S)) e.preventDefault(); }, { passive: false }); // only block scrolling when something is being dragged
    cv.style.touchAction = 'pan-y';
    sizes.add(size); const ro = new ResizeObserver(size); ro.observe(cv); const io = new IntersectionObserver(e => { seen = e[0].isIntersecting; wake(); }, { rootMargin: '80px' }); io.observe(cv); document.addEventListener('visibilitychange', wake); document.fonts?.ready.then(() => { if (!raf) paint(0); }); size();
    return S;
  }

  /* A tall scene made of planes. Each plane is drawn once, kept, and slid by scroll and pointer.
     Design space is 1000 tall with x = 0 in the middle, so wide screens simply see more. */
  function world(cv, o) {
    cv = document.getElementById(cv); const S = { cv, t: calm ? 3 : 0, x: 0, y: 0, mx: 0, my: 0, over: false, sc: 0 }; let near = false, raf = 0, last = 0, d = 1, u = 1, w = 0, h = 0, cache = [], oy = 0, q0 = 0; const PAD = 70;
    const size = () => { const a = cv.clientWidth, b = cv.clientHeight; if (!a || !b || (a === w && Math.abs(b - h) < 2 && q0 === quality)) return; q0 = quality; w = a; h = b; S.small = w < 760; const zz = S.small ? .6 : 1; u = h / 1000 * zz; oy = h - 1000 * u; d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.4e6 / (w * h))) * quality; cv.width = Math.round(w * d); cv.height = Math.round(h * d); cache = []; S.half = w / u / 2; S.fx = w < 760 ? o.phone || 0 : w < 1100 ? (o.phone || 0) * .45 : 0; if (near && !raf) paint(0); };
    const set = (g, py) => { c = g; g.setTransform(d * u, 0, 0, d * u, (w / 2 - S.fx * u) * d, (py + oy) * d); };
    function paint(dt) {
      tick++; const r = cv.getBoundingClientRect(); S.sc = clamp((r.top + r.height / 2 - innerHeight / 2) / innerHeight, -1, 1); const g = cv.getContext('2d'); S.dt = dt; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = o.top || '#120a35'; g.fillRect(0, 0, cv.width, oy * d + 2);
      o.planes.forEach(([k, fn, live], i) => { const dx = -S.mx * k * 26, dy = S.sc * k * 60;
        if (live) { set(g, 0); g.save(); g.translate(dx, dy); fn(S, g); g.restore(); return; }
        let m = cache[i]; if (!m) { m = cache[i] = document.createElement('canvas'); m.width = Math.ceil((w + PAD * 2 * u) * d); m.height = Math.ceil((1000 + PAD * 2) * u * d); const q = m.getContext('2d'); c = q; q.setTransform(d * u, 0, 0, d * u, (w / 2 - S.fx * u + PAD * u) * d, PAD * u * d); fn(S, q); }
        g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(m, (dx - PAD) * u * d, (dy - PAD) * u * d + oy * d); });
    }
    const loop = now => { raf = near && !document.hidden ? requestAnimationFrame(loop) : 0; const r = cv.getBoundingClientRect(); const gap = now - last, dt = clamp(gap / 1000 || 0, 0, .04); last = now; if (r.bottom < 0 || r.top > innerHeight) return; pace(gap); if (!calm) S.t += dt; S.mx += ((S.over ? S.x / (S.half || 1) : 0) - S.mx) * Math.min(1, dt * 3); paint(dt); };
    const wake = () => { if (near && !raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } };
    const spot = e => { const r = cv.getBoundingClientRect(); S.x = (e.clientX - r.left - w / 2) / u + S.fx; S.y = (e.clientY - r.top - oy) / u; };
    (cv.parentElement || cv).addEventListener('pointermove', e => { spot(e); S.over = e.pointerType === 'mouse'; cv.style.cursor = o.hot?.(S) ? 'pointer' : ''; }); (cv.parentElement || cv).addEventListener('pointerleave', () => { S.over = false; }); cv.addEventListener('click', e => { spot(e); o.press?.(S); });
    sizes.add(size); new ResizeObserver(size).observe(cv); new IntersectionObserver(e => { near = e[0].isIntersecting; if (!near) { cache = []; } else { size(); wake(); } }, { rootMargin: '45% 0px' }).observe(cv); document.addEventListener('visibilitychange', wake); document.fonts?.ready.then(() => { cache = []; }); size(); return S;
  }
  return { ...P, P, calm, TAU, clamp, lerp, inOut, out, back, rnd, mix, fade, spring, burst, stage, world, L };
})();
