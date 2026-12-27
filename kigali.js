{
  const { P, TAU, clamp, lerp, rnd, mix, fade, spring, burst, calm } = K, $ = i => document.getElementById(i);
  const SKIN = ['#6b4231', '#8d5a3f', '#5a3527', '#7a4a34'], CLOTH = ['#ffb52e', '#ef4f6b', '#3f8df0', '#22b58a', '#ff7a3d', '#8a5cf0'], ZIG = ['#fff2c9', '#ffd04a', '#dff7ff', '#fff'];

  /* 1. Hills that grow things when you tap them */
  {
    const things = [], bits = [], bump = [0, 1, 2, 3, 4].map(() => spring(0, 190, 8)), dark = spring(0, 30, 11); let n = 0;
    const HILL = [[250, 46, .0062, 1.2, '#2fb98a'], [196, 40, .0075, 3.4, '#22a877'], [146, 38, .0088, .4, '#17936a'], [96, 32, .0098, 2.2, '#0f7a5c'], [44, 24, .0115, 5, '#0b5f4d']];
    const top = (i, x, S) => { const [h, a, f, p] = HILL[i], q = (x - (S.px - S.W / 2) * (.01 + i * .012)); return S.H - S.lift * .75 - h - a * Math.sin(q * f + p) - a * .35 * Math.sin(q * f * 2.3 + p * 2) - bump[i].v * 16; };
    const KIND = ['house', 'tree', 'house', 'person', 'tree', 'crane', 'person', 'house'];
    const add = (i, x) => { while (i < 4 && top(i + 1, x, S0) < top(i, x, S0) + 26) i++; /* step forward if a nearer hill would hide it */ things.push({ i, x, kind: KIND[n++ % KIND.length], s: spring(calm ? 1 : 0, 200, 9), seed: n }); things.at(-1).s.to = 1; if (things.length > 70) things.shift(); bump[i].hit(9); };
    const bird = (t, seed) => { // grey crowned crane
      const w = Math.sin(t * 2 + seed) * 2; P.line('#3a3a4a', 2, [-3, 0], [-2, -17]); P.line('#3a3a4a', 2, [4, 0], [3, -17]); P.ell(0, -24, 14, 9, '#dfe3ee', -.25); P.ell(-7, -23, 10, 6, '#8a4b3a', -.3); P.curve('#dfe3ee', 5, q => { q.moveTo(9, -28); q.quadraticCurveTo(17, -38, 12 + w, -48); }); P.disc(13 + w, -50, 5, '#2b2b3b'); P.disc(12 + w, -48.5, 2.6, '#fff'); for (let i = -2; i < 3; i++) P.line('#ffce3a', 1.8, [12 + w, -54], [10 + w + i * 5, -65 + Math.abs(i) * 2]); P.poly('#5a5a6a', [17 + w, -51], [25 + w, -48], [17 + w, -48]); };
    const S0 = K.stage('hills', (S, dt, c) => {
      const { W, H, t } = S, d = clamp(dark.step(dt)), mx = (S.px - W / 2) / W; bump.forEach(b => b.step(dt));
      c.fillStyle = P.grad(0, H * .85, mix('#1f8fb0', '#0a1440', d), mix('#5fd0b4', '#1d2f72', d), mix('#ffe39a', '#5a3f8c', d)); c.fillRect(0, 0, W, H); if (d > .05) P.alpha(d, () => P.stars(W, H * .6, t, 110));
      const sx = W * .74 - mx * 12, sy = lerp(H - 420 - S.lift, H - 200, d); P.alpha(1 - d, () => { P.glow(sx, sy, 270, '#fff0a8', .9); P.disc(sx, sy, 56, '#fff6c8'); }); P.alpha(d, () => { P.glow(W * .74, H - S.lift - 440, 160, '#dfe8ff', .5); P.disc(W * .74, H - S.lift - 440, 34, '#f4f1ff'); P.disc(W * .74 - 11, H - S.lift - 448, 7, '#d5d3ee'); P.disc(W * .74 + 9, H - S.lift - 432, 5, '#d5d3ee'); });
      for (const [x, y, s, v] of [[.1, 470, 1.1, 7], [.5, 520, .8, 5], [.8, 540, 1, 9]]) { const X = ((x * W + t * v) % (W + 160)) - 80; P.alpha(W < 760 ? 1 : (X - W * .42) / 90, () => P.cloud(X, H - S.lift - y, s, mix('#ffffff', '#5a6ab8', d))); }
      HILL.forEach(([, , , , col], i) => {
        const k = mix(col, '#0a1f4a', d * .55); P.shape(k, q => { q.moveTo(-10, H + 10); for (let x = -10; x <= W + 12; x += 12) q.lineTo(x, top(i, x, S)); q.lineTo(W + 12, H + 10); });
        for (let j = 1; j < 4; j++) P.curve(fade(j % 2 ? '#ffffff' : '#062f35', .1), 5, q => { for (let x = -10; x <= W + 24; x += 24) q.lineTo(x, top(i, x, S) + j * 17 + Math.sin(x * .02 + j) * 3); });
        if (i === 1) { const x = W * (W < 760 ? .62 : .64), y = top(1, x, S) + 14; P.alpha(d, () => P.glow(x, y - 40, 190, '#5ec8ff', .5)); P.box(x - 84, y - 18, 168, 26, 6, mix('#fff0cf', '#7a6ab0', d * .6)); P.clip(q => q.ellipse(x, y - 16, 62, 86, 0, Math.PI, TAU), () => { P.box(x - 70, y - 110, 140, 100, 0, '#174a92'); for (let j = 0; j < 9; j++) { const yy = y - 26 - j * 10, on = ['#ffd23c', '#37d08a', '#58c4ff'][(j + Math.floor(t * 2.2)) % 3]; P.curve(d > .4 ? on : mix(on, '#174a92', .35), 5, q => { q.moveTo(x - 66, yy + 6); q.quadraticCurveTo(x, yy - 7, x + 66, yy + 2); }); } }); P.box(x - 24, y - 14, 48, 20, [10, 10, 0, 0], d > .4 ? '#ffe08a' : '#12386f'); }
        for (const o of things) if (o.i === i) { const s = Math.max(0, o.s.step(dt)) * (.55 + i * .13), y = top(i, o.x, S) + 6; if (s < .02) continue; P.at(o.x, y, s, 0, () => {
          if (o.kind === 'house') { const w = ['#fff0d2', '#ffd9a0', '#ffe9ec'][o.seed % 3]; if (d > .3) P.glow(0, -14, 60, '#ffcf5a', d * .5); P.box(-21, -27, 42, 32, 3, mix(w, '#3a3f86', d * .5)); P.poly(mix('#d8563c', '#5a2a5a', d * .5), [-27, -25], [0, -46], [27, -25]); P.box(-15, -19, 10, 10, 2, d > .3 ? '#ffd95e' : '#8a4b3a'); P.box(3, -19, 11, 24, [4, 4, 0, 0], '#8a4b3a'); }
          else if (o.kind === 'tree') P.tree(0, 2, 1.05, mix(['#6fdc7a', '#a8e05f', '#3fc98a'][o.seed % 3], '#123a6a', d * .5), { sway: calm ? 0 : Math.sin(t * 1.4 + o.seed) * .04 });
          else if (o.kind === 'crane') bird(t, o.seed);
          else P.person(0, 0, .95, { t, seed: o.seed, skin: SKIN[o.seed % 4], shirt: CLOTH[o.seed % 6], band: ZIG[o.seed % 4], hair: '#1d1420', puff: o.seed % 2 === 0, arm: .4 + Math.sin(t * 6 + o.seed) * .5, flip: o.seed % 3 === 0 }); }); }
      });
      P.bits(bits, dt);
      const fx = W * (W < 760 ? .82 : .9), fy = top(4, fx, S) + 8; P.person(fx, fy, 1.15, { t, skin: '#e8b48c', shirt: '#ff5a4a', cam: true, flip: true });
    }, { hot: S => under(S) >= 0, press: S => { const i = under(S); if (i < 0) return; add(i, S.x); burst(bits, S.x, top(i, S.x, S), ['#ffd04a', '#8ff0b0', '#fff', '#ff8f6b'], 14, 200); } });
    function under(S) { for (let i = 4; i >= 0; i--) if (S.y > top(i, S.x, S) - 6) return i; return -1; }
    [[1, .2], [2, .42], [2, .86], [2, .3], [3, .66], [4, .55], [1, .93]].forEach(([i, x], k) => setTimeout(() => add(i, x * S0.W), calm ? 0 : 700 + k * 200));
    $('grow').onclick = () => { const i = Math.floor(rnd(n * 3.3 + 1) * 5), x = S0.W * (.06 + rnd(n * 1.7) * .88); add(i, x); burst(bits, x, top(i, x, S0), ['#ffd04a', '#8ff0b0', '#fff'], 14, 200); };
    $('night').onclick = e => { const on = dark.to === 0; dark.to = on ? 1 : 0; e.target.setAttribute('aria-pressed', on); e.target.textContent = on ? 'Bring back the sun' : 'Turn on the night'; };
  }

  /* 2. The beat. Three drums, eight steps, and a crowd that grows with the rhythm */
  {
    const NAMES = ['Low', 'Mid', 'High'], COL = ['#ff7a3d', '#ffd04a', '#58d8ff'], grid = [[1, 0, 0, 0, 1, 0, 0, 0], [0, 0, 1, 0, 0, 0, 1, 1], [0, 1, 0, 1, 0, 1, 0, 0]].map(r => r.map(Boolean)), drum = COL.map(() => spring(0, 330, 11)), bits = []; let on = false, step = -1, ac = null, beat = spring(0, 300, 12), timer = 0, side = 1;
    const box = $('beat'); box.innerHTML = [2, 1, 0].map(r => `<div style="--c:${COL[r]}"><span>${NAMES[r]}</span>${grid[r].map((v, i) => `<button type="button" data-r="${r}" data-i="${i}" aria-pressed="${v}" aria-label="${NAMES[r]} drum, beat ${i + 1}"></button>`).join('')}</div>`).join('');
    const wake = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch {} };
    function hit(r) { drum[r].hit(17); burst(bits, [-190, 0, 190][r] * .72, 20, [COL[r], '#fff'], 5, 150); if (!ac) return; const T = ac.currentTime + .005, f = [72, 128, 235][r], o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f * 1.9, T); o.frequency.exponentialRampToValueAtTime(f, T + .07); g.gain.setValueAtTime(.0001, T); g.gain.exponentialRampToValueAtTime([.9, .6, .4][r], T + .006); g.gain.exponentialRampToValueAtTime(.0001, T + [.5, .32, .17][r]); o.connect(g).connect(ac.destination); o.start(T); o.stop(T + .6);
      const b = ac.createBuffer(1, 1800, ac.sampleRate), z = b.getChannelData(0); for (let i = 0; i < z.length; i++) z[i] = (Math.random() * 2 - 1) * (1 - i / z.length) ** 3; const n = ac.createBufferSource(), h = ac.createGain(); n.buffer = b; h.gain.value = .16; n.connect(h).connect(ac.destination); n.start(T); }
    function tick() { step = (step + 1) % 8; let any = false; grid.forEach((r, i) => { if (r[step]) { hit(i); any = true; } }); if (any) { beat.hit(9); side = -side; } box.querySelectorAll('button').forEach(b => b.classList.toggle('now', +b.dataset.i === step)); }
    function play(v) { on = v; clearInterval(timer); $('play').textContent = v ? 'Stop' : 'Play'; if (v) { wake(); step = -1; tick(); timer = setInterval(tick, 215); } else box.querySelectorAll('.now').forEach(b => b.classList.remove('now')); }
    box.onclick = e => { const b = e.target.closest('button'); if (!b) return; const r = +b.dataset.r, i = +b.dataset.i; grid[r][i] = !grid[r][i]; b.setAttribute('aria-pressed', grid[r][i]); wake(); if (grid[r][i]) hit(r); };
    $('play').onclick = () => play(!on); $('wipebeat').onclick = () => { grid.forEach(r => r.fill(false)); box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', false)); };
    document.addEventListener('visibilitychange', () => { if (document.hidden && on) play(false); }); addEventListener('pagehide', () => on && play(false));
    const crowd = Array.from({ length: 11 }, () => spring(0, 150, 9));
    K.stage('drums', (S, dt, c) => {
      const t = S.t, n = grid.flat().filter(Boolean).length, b = Math.max(0, beat.step(dt)); P.glow(0, -20, 330, '#ffb43d', .3 + b * .25); P.island(0, 96, 640, 130, '#3fc98a', '#0b5f4d');
      crowd.forEach((s, i) => { s.to = i < 2 + n * .8 ? 1 : 0; const v = Math.max(0, s.step(dt)); if (v < .03) return; const x = (i - 5) * 52 + (i % 2 ? 6 : -6), y = 76 - (i % 2) * 24, mv = on ? 1 : 0; if (i === 5 || i === 4 && false) { P.person(x, y, v * 1.05, { t, skin: '#e8b48c', shirt: '#ff5a4a', hop: b * 13 * mv, arm: mv * (1.3 + side * .5), arm2: mv * (1.3 - side * .5), lean: mv * side * .06, open: on }); return; } P.person(x, y, v * 1.05, { t, seed: i * 1.7, skin: SKIN[i % 4], shirt: CLOTH[i % 6], band: ZIG[i % 4], hair: '#1d1420', puff: i % 3 === 0, hop: b * (10 + i % 3 * 5) * mv, arm: mv * (1.5 + (i % 2 ? side : -side) * .7), arm2: mv * (1.5 - (i % 2 ? side : -side) * .7), lean: mv * side * (i % 2 ? .08 : -.08), open: on && b > .15 }); });
      [-190, 0, 190].forEach((x, i) => { x *= .8; const s = drum[i].step(dt), h = [104, 90, 74][i], w = [116, 98, 82][i]; P.at(x, 156, [1 + s * .1, 1 - s * .13], 0, () => { P.ell(0, 2, w * .5, 9, 'rgba(4,25,30,.35)'); const body = q => { q.moveTo(-w / 2, -h); q.quadraticCurveTo(-w * .54, -h * .4, -w * .27, 0); q.lineTo(w * .27, 0); q.quadraticCurveTo(w * .54, -h * .4, w / 2, -h); }; P.shape('#a4532f', body); P.clip(body, () => { P.box(w * .12, -h, w, h, 0, '#823c26'); for (let k = -4; k < 5; k++) P.line('#f6e2bd', 3.4, [k * w * .17, -h], [k * w * .17 + w * .085, 0], [k * w * .17 + w * .17, -h]); P.box(-w, -h * .63, w * 2, h * .36, 0, COL[i]); }); P.ell(0, -h, w / 2, w * .13, '#f6e2bd'); P.ell(0, -h, w * .4, w * .095, '#fff6df'); P.face(0, -h * .47, 1.25, t, { seed: i, open: s > .25, col: '#4a1f18' }); if (s > .06) P.curve(fade(COL[i], clamp(s)), 5, q => q.ellipse(0, -h - 5, w * (.5 + s * .5), w * (.13 + s * .15), 0, 0, TAU)); }); });
      P.bits(bits, dt);
    }, { fit: [650, 440], press: S => { const i = S.y > 20 ? (S.x < -76 ? 0 : S.x < 76 ? 1 : 2) : -1; if (i >= 0) { wake(); hit(i); beat.hit(8); } }, hot: S => S.y > 20 });
  }

  /* 3. A long table */
  {
    const seats = Array.from({ length: 10 }, () => spring(0, 170, 9)), lights = spring(0, 40, 9), bits = []; let n = 0;
    function invite() { if (n >= 10) { n = 0; seats.forEach(s => { s.to = 0; }); lights.to = 0; } else { seats[n].to = 1; const x = seat(n)[0]; burst(bits, x, 0, ['#ffd04a', '#fff', '#ff8f6b'], 12, 170); n++; if (n === 10) { lights.to = 1; for (let i = -2; i < 3; i++) burst(bits, i * 110, -120, ['#ffd04a', '#fff', '#ff6b7f', '#58d8ff'], 14, 260); } } $('tablesay').textContent = n === 10 ? 'Family.' : `${10 - n} ${n === 9 ? 'seat is' : 'seats are'} open.`; $('invite').textContent = n === 10 ? 'Start again' : 'Invite someone'; }
    const seat = i => [(i % 5 - 2) * 104, i < 5 ? 34 : 128]; $('invite').onclick = invite;
    K.stage('table', (S, dt, c) => {
      const t = S.t, l = clamp(lights.step(dt)); P.glow(0, -30, 340, '#ff9a5a', .35 + l * .3); P.disc(0, -70, 92, '#ffcf6b'); P.disc(0, -70, 70, '#ffe08a'); P.shape('#17805f', q => { q.moveTo(-300, 100); q.quadraticCurveTo(-150, -60, 0, 0); q.quadraticCurveTo(170, -70, 300, 100); }); P.island(0, 118, 650, 120, '#3fc98a', '#0b5f4d');
      P.line('#5a3527', 7, [-285, 116], [-285, -128]); P.line('#5a3527', 7, [285, 116], [285, -128]); for (const k of [0, 1]) P.curve('rgba(255,255,255,.6)', 2.4, q => { q.moveTo(-285, -124 + k * 26); q.quadraticCurveTo(0, -30 + k * 44, 285, -124 + k * 26); }); for (const k of [0, 1]) for (let i = 1; i < 14; i++) { const u = i / 14, x = lerp(-285, 285, u), y = (1 - u) ** 2 * (-124 + k * 26) + 2 * u * (1 - u) * (-30 + k * 44) + u * u * (-124 + k * 26) + 7, col = ['#ffd04a', '#ff6b7f', '#58d8ff', '#8ff0b0'][(i + k) % 4]; if (l > .1) P.glow(x, y, 30, col, l * (.6 + .3 * Math.sin(t * 3 + i))); P.disc(x, y, 6, l > .4 ? col : '#4f7f78'); }
      const guest = i => { const v = Math.max(0, seats[i].step(dt)); if (v < .03) return; const [x, y] = seat(i), me = i === 2; P.person(x, y, v * 1.22, { t, seed: i * 1.3, skin: me ? '#e8b48c' : SKIN[i % 4], shirt: me ? '#ff5a4a' : CLOTH[(i * 5 + 1) % 6], band: me ? null : ZIG[i % 4], hair: me ? '#2a1a2e' : '#1d1420', puff: !me && i % 3 === 1, arm: l > .5 ? 1.7 + Math.sin(t * 5 + i) * .4 : .3 + Math.sin(t * 2 + i) * .3, hop: l > .5 ? Math.abs(Math.sin(t * 4 + i)) * 7 : 0, open: l > .5 || Math.sin(t * 1.3 + i * 2) > .75 }); };
      for (let i = 0; i < 5; i++) guest(i); P.box(-280, 40, 560, 44, 14, '#c26a3a'); P.box(-280, 40, 560, 26, 13, '#ffe9c4'); for (let i = 0; i < 28; i++) P.poly(i % 2 ? '#c5372c' : '#17120f', [-276 + i * 20, 66], [-266 + i * 20, 58], [-256 + i * 20, 66]); [-240, 240].forEach(x => P.box(x - 6, 80, 12, 40, 4, '#8a4326'));
      for (let i = 0; i < 7; i++) { const x = -234 + i * 78; P.ell(x, 50, 24, 7, '#fff'); P.shape(['#ff9f43', '#6bbf59', '#d9573f', '#ffd04a'][i % 4], q => q.ellipse(x, 48, 17, 12, 0, Math.PI, TAU)); for (let k = 0; k < 2; k++) { const u = (t * .4 + k / 2 + i * .13) % 1; P.alpha((1 - u) * .5, () => P.disc(x + Math.sin(u * 6 + i) * 5, 34 - u * 34, 3 + u * 5, '#fff')); } }
      for (let i = 5; i < 10; i++) guest(i); if (l > .5) P.pill('Family', 0, -168, { size: 30, s: .9 + l * .1 + Math.sin(t * 3) * .02, bg: '#ffd04a', col: '#2d2205' }); P.bits(bits, dt);
    }, { fit: [680, 480], press: invite, hot: () => true });
  }
}
