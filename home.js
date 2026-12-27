/* The map: four small worlds and one train */
{
  const { P, TAU, clamp, lerp, inOut, rnd, mix, fade, spring, calm } = K, map = document.getElementById('map'), stops = [...document.querySelectorAll('.stop')];
  let W, H, pts = [], path = [], len = 0, at = [], R = 80, hover = -1, dive = null;
  const pop = PLACES.map(() => spring(calm ? 1 : 0, 90, 9)), big = PLACES.map(() => spring(1, 200, 12));

  function layout(S) {
    W = S.W; H = S.H; const tall = W < 760; R = tall ? Math.min(74, W * .135) : Math.min(88, W * .078);
    pts = (tall ? [[.26, .43], [.73, .53], [.27, .69], [.73, .81]] : [[.15, .7], [.41, .56], [.65, .7], [.86, .37]]).map(([x, y]) => [x * W, y * H]);
    stops.forEach((a, i) => { a.style.left = pts[i][0] * S.u + 'px'; a.style.top = (pts[i][1] + R * 1.16) * S.u + 'px'; });
    const k = pts.map(([x, y]) => [x, y + R * .5]), q = [[-260, k[0][1] - 60], [-120, k[0][1] - 30], ...k, [W + 160, k[3][1] - (tall ? 60 : 120)], [W + 320, k[3][1] - 160]]; path = []; len = 0; at = []; // a smooth curve through every world
    for (let i = 1; i < q.length - 2; i++) { if (i >= 2 && i <= 5) at.push(len); for (let j = 0; j < 60; j++) { const t = j / 60, f = n => .5 * (2 * q[i][n] + (q[i + 1][n] - q[i - 1][n]) * t + (2 * q[i - 1][n] - 5 * q[i][n] + 4 * q[i + 1][n] - q[i + 2][n]) * t * t + (3 * q[i][n] - q[i - 1][n] - 3 * q[i + 1][n] + q[i + 2][n]) * t ** 3), p = [f(0), f(1)], l = path.at(-1); if (l) len += Math.hypot(p[0] - l[0], p[1] - l[1]); path.push([...p, len]); } }
  }
  const where = s => { s = clamp(s, 0, len - 1); let a = 0, b = path.length - 1; while (b - a > 1) { const m = a + b >> 1; path[m][2] < s ? a = m : b = m; } const p = path[a], q = path[b], k = (s - p[2]) / (q[2] - p[2] || 1); return [lerp(p[0], q[0], k), lerp(p[1], q[1], k), Math.atan2(q[1] - p[1], q[0] - p[0])]; };

  /* The train visits each world in turn, or goes wherever you point */
  const T = { s: 0, from: 0, to: 0, k: 1, dur: 1, next: 0, wait: .4 };
  function ride(i, quick) { T.from = T.s; T.to = i > 3 ? len - 1 : at[i] + 62; T.k = 0; T.dur = quick ? .9 : clamp(Math.abs(T.to - T.from) / 190, 1.2, 3.4); T.next = i > 3 ? 0 : i + 1; }
  function moveTrain(dt) { if (T.k < 1) { T.k = calm ? 1 : Math.min(1, T.k + dt / T.dur); T.s = lerp(T.from, T.to, inOut(T.k)); if (T.k === 1) { T.wait = 1.7; if (T.to > len - 3) { T.s = 0; T.wait = .3; } } } else if (hover < 0 && !dive && !calm) { T.wait -= dt; if (T.wait <= 0) ride(T.next); } }

  /* Things standing on a world: angle, then draw with the ground at 0,0 */
  const on = (x, y, r, a, s, fn) => P.at(x, y, 1, a, () => P.at(0, -r, s, 0, fn));
  const WORLDS = [
    (r, t) => { // San Francisco
      const sway = Math.sin(t * .5) * .1; P.clip(c => c.arc(0, 0, r, 0, TAU), () => { P.box(-r, -r, r * 2, r * 2, 0, '#3f7fd0'); P.ell(r * .35, -r * .5, r * .75, r * .62, '#f08a6a', sway); P.ell(r * .5, -r * .2, r * .5, r * .5, '#d9617a', sway); for (let i = 0; i < 5; i++) P.box(-r * .8 + i * 9 + Math.sin(t + i) * 5, r * (.0 + i * .16), 34, 4, 2, 'rgba(255,255,255,.35)'); });
      return () => { const a = sway; [[.12, '#ffd166', 30], [.36, '#7be0d0', 26], [.6, '#ff9eb5', 28], [.84, '#fff0d0', 24]].forEach(([b, k, h]) => on(0, 0, r - 3, a + b, r / 80, () => { P.box(-9, -h, 18, h + 4, 2, k); P.poly('#7a2f5f', [-11, -h + 1], [0, -h - 11], [11, -h + 1]); P.box(-5, -h + 7, 4, 7, 1.5, '#7a2f5f'); P.box(2, -h + 7, 4, 7, 1.5, '#7a2f5f'); }));
        on(0, 0, r - 4, a - .02, r / 80, () => P.poly('#f4f0ff', [-7, 3], [0, -58], [7, 3])); 
        for (const b of [-.42, -.98]) on(0, 0, r - 5, a + b, r / 80, () => { P.box(-7, -46, 5, 50, 2, '#ff5a4a'); P.box(2, -46, 5, 50, 2, '#ff5a4a'); P.box(-7, -40, 14, 4, 0, '#ff5a4a'); P.box(-7, -26, 14, 4, 0, '#ff5a4a'); });
        P.at(0, 0, 1, a, () => { P.curve('#ff5a4a', r * .05, c => c.arc(0, 0, r + r * .12, -Math.PI / 2 - 1.3, -Math.PI / 2 - .14)); P.curve('#ff8f7c', r * .025, c => { const e = k => [Math.sin(k), -Math.cos(k)], m = r * 1.55, p = e(-.98), q = e(-.42), n = e(-.7); c.moveTo(p[0] * m, p[1] * m); c.quadraticCurveTo(n[0] * r * .92, n[1] * r * .92 - r * .12, q[0] * m, q[1] * m); }); });
        P.alpha(.8, () => { P.cloud(-r * 1.02 + Math.sin(t * .6) * 8, -r * .12, r / 118, '#fff'); P.cloud(r * .8 + Math.sin(t * .5 + 2) * 8, r * .1, r / 130, '#e9e0ff'); }); }; },
    (r, t) => { // Kigali
      const sway = Math.sin(t * .45 + 1) * .1; P.clip(c => c.arc(0, 0, r, 0, TAU), () => { P.box(-r, -r, r * 2, r * 2, 0, '#1fa36b'); [[-.5, -.5, .6, '#35c47e'], [.45, -.45, .62, '#28b374'], [-.1, .05, .7, '#17875f'], [.6, .4, .6, '#0f6e58'], [-.65, .5, .55, '#127a5c']].forEach(([x, y, q, k]) => { P.disc(x * r, y * r + r * .2, q * r, k); for (let i = 1; i < 4; i++) P.curve('rgba(255,255,255,.16)', 2, c => c.arc(x * r, y * r + r * .2, q * r * (1 - i * .2), Math.PI * 1.1, Math.PI * 1.9)); }); });
      return () => { on(0, 0, r - 5, sway, r / 80, () => dome(t)); for (const [b, s] of [[-.95, .62], [-.72, .5], [.8, .6], [1.05, .45]]) on(0, 0, r - 4, sway + b, r / 80 * s, () => P.tree(0, 2, 1, '#6fdc7a')); for (const b of [-.5, .55]) on(0, 0, r - 4, sway + b, r / 80, () => { P.box(-9, -12, 18, 15, 2, '#ffe2b8'); P.poly('#d9573f', [-12, -11], [0, -21], [12, -11]); }); P.glow(r * .95, -r * 1.1, r * .55, '#ffd45c', .7); P.disc(r * .95, -r * 1.1, r * .17, '#ffe07a'); }; },
    (r, t) => { // Los Angeles
      const sway = Math.sin(t * .4 + 2) * .1; P.clip(c => c.arc(0, 0, r, 0, TAU), () => { P.box(-r, -r, r * 2, r * 2, 0, '#ff9a4d'); P.ell(-r * .4, r * .1, r * .9, r * .5, '#ff7a55', -.3); P.ell(r * .3, r * .6, r * .9, r * .5, '#e0506a', .2); P.curve('#7a2a6d', r * .13, c => { c.moveTo(-r, r * .1); c.bezierCurveTo(-r * .3, -r * .5, r * .3, r * .5, r, -r * .1); }); for (let i = 0; i < 5; i++) { const k = (t * .12 + i / 5) % 1; P.disc(lerp(-r, r, k), r * .1 - Math.sin(k * Math.PI * 2) * r * .13 + (k - .5) * -r * .2, 2.6, i % 2 ? '#ffe59a' : '#ff5a4a'); } });
      return () => { [[-.06, 60, '#a45cc9'], [.14, 76, '#7d49b8'], [.33, 50, '#c26bcf']].forEach(([b, h, k], i) => on(0, 0, r - 5, sway + b, r / 80, () => P.tower(-10, 3, 20, h, k, .6, i + 4, { r: i === 1 ? 10 : 4 }))); for (const [b, s] of [[-.5, .5], [-.72, .42], [.66, .48], [.9, .4]]) on(0, 0, r - 4, sway + b, r / 80 * s, () => P.palm(0, 2, 1, t)); on(0, 0, r - 4, sway - 1.08, r / 80, () => { P.box(-16, -12, 32, 15, 2, '#fff0dc'); P.shape('#35b8a6', c => c.arc(0, -11, 11, Math.PI, 0)); }); }; },
    (r, t) => { // San Carlos
      const sway = Math.sin(t * .5 + 3) * .1; P.clip(c => c.arc(0, 0, r, 0, TAU), () => { P.box(-r, -r, r * 2, r * 2, 0, '#f2b63c'); P.disc(-r * .5, -r * .15, r * .62, '#ffd05e'); P.disc(r * .55, 0, r * .66, '#e39a2f'); P.disc(0, r * .7, r * .7, '#c97a2c'); for (let i = 0; i < 9; i++) P.disc((rnd(i + 3) - .5) * r * 1.7, (rnd(i + 30) - .4) * r * 1.3, r * .06 + rnd(i) * 4, '#5f8f3f'); });
      return () => { on(0, 0, r - 4, sway - .1, r / 80, () => { P.box(-23, -18, 46, 21, 2, '#ffe7c2'); P.poly('#b8452f', [-28, -17], [-18, -31], [18, -31], [28, -17]); for (const x of [-15, -4, 7]) P.box(x, -13, 7, 9, 2, '#7a3b2c'); }); on(0, 0, r - 4, sway + .5, r / 80, () => { P.line('#5b4a8f', 4, [-8, 3], [0, -46]); P.line('#5b4a8f', 4, [8, 3], [0, -46]); P.line('#5b4a8f', 3, [-5, -14], [5, -14]); P.disc(0, -47, 4, '#fff'); for (let i = 0; i < 3; i++) { const k = (t * .6 + i / 3) % 1; P.alpha(1 - k, () => { P.curve('#fff', 3, c => c.arc(0, -47, 8 + k * 20, -.6, .6)); P.curve('#fff', 3, c => c.arc(0, -47, 8 + k * 20, Math.PI - .6, Math.PI + .6)); }); } }); for (const [b, s] of [[-.75, .6], [-.95, .48], [.95, .55]]) on(0, 0, r - 4, sway + b, r / 80 * s, () => P.tree(0, 2, 1, '#6d9a42')); }; },
  ];
  function dome(t) { P.box(-27, -6, 54, 10, 3, '#fff3d6'); P.clip(c => c.ellipse(0, -5, 23, 33, 0, Math.PI, TAU), () => { P.box(-25, -40, 50, 40, 0, '#1d4f9e'); for (let i = 0; i < 6; i++) { const y = -8 - i * 6.4; P.box(-25, y, 50, 3, 0, ['#ffd23c', '#4fd18b', '#5ec8ff'][(i + Math.floor(t * 1.5)) % 3]); } }); }

  function draw(S, dt, c) {
    const t = S.t, tall = W < 760;
    let cam = [W / 2, H / 2, 1]; if (dive) { dive.k = Math.min(1, dive.k + dt / 1.05); const z = 1 + dive.k ** 3 * 9, m = inOut(Math.min(1, dive.k * 1.25)), p = pts[dive.i]; cam = [p[0] - (lerp(p[0], W / 2, m) - W / 2) / z, p[1] - (lerp(p[1], H / 2, m) - H / 2) / z, z]; } // the chosen world glides to the middle as it grows
    const mx = (S.px - W / 2) / W, my = (S.py - H / 2) / H;
    c.fillStyle = P.grad(0, H, '#120a35', '#2c1166', '#571b78'); c.fillRect(0, 0, W, H);
    P.glow(W * .78 - mx * 14, H * .22 - my * 14, W * .5, '#b0389a', .42); P.glow(W * .2 - mx * 20, H * .85 - my * 20, W * .45, '#2f63d8', .4); P.glow(W * .55, H * .55, W * .3, '#ff6b57', .12);
    P.at(-mx * 18, -my * 18, 1, 0, () => P.stars(W, H, t, tall ? 80 : 130)); P.at(-mx * 40, -my * 40, 1, 0, () => P.stars(W, H, t, 26, 500));
    const sh = (t % 9) / .9; if (sh < 1 && t > 3) { const x = W * (.95 - sh * .5), y = H * (.06 + sh * .22); P.alpha(1 - sh, () => { P.line('rgba(255,255,255,.7)', 3, [x, y], [x + 70, y - 32]); P.disc(x, y, 3.6, '#fff'); }); }
    P.at(W / 2, H / 2, cam[2], 0, () => P.at(-cam[0], -cam[1], 1, 0, () => {
      // a planet each, then the track in front
      pts.forEach(([x, y], i) => {
        big[i].to = hover === i ? 1.13 : 1; const s = Math.max(0, pop[i].step(dt)) * big[i].step(dt), r = R * s, bob = calm ? 0 : Math.sin(t * .9 + i * 1.7) * 5; if (r < 2) return;
        P.at(x - mx * 26, y + bob - my * 26, 1, 0, () => { const col = ['#ff8fb0', '#5fe3a0', '#ffb066', '#ffd05e'][i]; P.glow(0, 0, r * (hover === i ? 2.5 : 2.05), col, hover === i ? .6 : .42); P.disc(0, 0, r * 1.13, fade(col, .22)); const front = WORLDS[i](r, t); P.clip(q => q.arc(0, 0, r, 0, TAU), () => { P.shape('rgba(24,8,64,.38)', q => { q.arc(0, 0, r * 1.02, -.75, 2.35); q.arc(-r * .34, -r * .34, r * 1.06, 1.95, -.35, true); }); }); front(); });
      });
      const shown = pop[0].v; P.alpha(shown, () => { const tr = (o, w, col) => P.curve(col, w, q => { for (let i = 0; i < path.length; i += 3) { const p = path[i], n = path[Math.min(i + 3, path.length - 1)], a = Math.atan2(n[1] - p[1], n[0] - p[0]) + Math.PI / 2, X = p[0] + Math.cos(a) * o, Y = p[1] + Math.sin(a) * o; i ? q.lineTo(X, Y) : q.moveTo(X, Y); } }); tr(5, 11, 'rgba(150,120,255,.2)'); for (let s = 0; s < len; s += 15) { const p = where(s); P.at(p[0], p[1], 1, p[2], () => P.box(-2.5, 1, 5, 9, 2, '#8d78d8')); } tr(3, 2.4, '#e6dcff'); tr(8, 2.4, '#b9a8f2'); });
      moveTrain(dt); const L = tall ? 74 : 88, z = tall ? .78 : .9; for (let k = 3; k >= 0; k--) { const s = T.s - k * (L + 5) * z; if (s < 1) continue; const p = where(s); P.at(p[0], p[1], z, p[2], () => P.car(L, k === 0, t, k + 1)); }
    }));
  }
  const hit = S => pts.findIndex(([x, y]) => Math.hypot(S.x - x, S.y - y) < R * 1.35);
  const point = i => { if (dive || i === hover) return; hover = i; if (i >= 0) ride(i, true); };
  function go(i, href) { if (dive) return; if (calm) { Site.fly(href, PLACES[i].sky); return; } hover = i; ride(i, true); dive = { i, k: 0 }; map.classList.add('go'); const p = pts[i], r = map.getBoundingClientRect(); setTimeout(() => Site.fly(href, PLACES[i].sky, r.width / 2, r.top + r.height / 2), 620); }
  K.stage('space', draw, { near: .7, size: layout, move: (S, e) => { if (e.pointerType === 'mouse') point(hit(S)); }, hot: S => hit(S) >= 0, press: S => { S.start = [S.x, S.y]; }, lift: (S, e) => { const i = hit(S); if (e.type === 'pointerup' && i >= 0 && S.start && Math.hypot(S.x - S.start[0], S.y - S.start[1]) < 14) go(i, stops[i].href); } });
  stops.forEach((a, i) => { a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') point(i); }); a.addEventListener('focus', () => point(i)); a.addEventListener('blur', () => { hover = -1; }); a.addEventListener('pointerleave', () => { hover = -1; }); a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go(i, a.href); }); });
  document.getElementById('space').addEventListener('pointerleave', () => { hover = -1; });
  pop.forEach((p, i) => setTimeout(() => { p.to = 1; }, 150 + i * 170));
  addEventListener('pageshow', e => { if (e.persisted) { dive = null; hover = -1; map.classList.remove('go'); } });
}
