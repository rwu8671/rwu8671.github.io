{
  const { P, TAU, clamp, lerp, inOut, rnd, mix, fade, spring, burst, calm } = K, $ = i => document.getElementById(i);

  /* 1. The city behind the fog. Each puff is pushed by your pointer and drifts back. */
  {
    let puffs = [], bits = [], clear = false, car = 0; const home = S => { puffs = []; const n = Math.round(clamp(S.W / 15, 38, 72)); for (let i = 0; i < n; i++) { const x = rnd(i + 5) * S.W * 1.1 - S.W * .05, y = S.H - 66 - S.lift - rnd(i + 40) * (S.W > 760 && x < S.W * .5 ? 130 : 215); puffs.push({ hx: x, hy: y, x, y, vx: 0, vy: 0, r: 36 + rnd(i + 90) * 42, seed: rnd(i) * 9, face: i % 6 === 2, z: rnd(i + 7) }); } puffs.sort((a, b) => a.z - b.z); };
    const S = K.stage('city', (S, dt, c) => {
      const { W, H, t } = S, G = H - 58 - S.lift, mx = (S.px - W / 2) / W, open = 1 - puffs.reduce((n, p) => n + clamp(1 - Math.hypot(p.x - p.hx, p.y - p.hy) / 90), 0) / puffs.length;
      c.fillStyle = P.grad(0, H, '#3a1a78', '#a3357f', '#ff7a66', '#ffc27a'); c.fillRect(0, 0, W, H); P.alpha(.8, () => P.stars(W, H * .4, t, 50));
      const sx = W * .72 - mx * 10, sy = G - 215; P.light(.5, -.85, '#ffe6b0', '#2a0f5c'); P.glow(sx, sy, 330, '#ffe08a', .8); P.halo(sx, sy, 62, '#fff0b8', 4, .22); P.disc(sx, sy, 62, '#fff6cf'); P.keep('far' + Math.round(W), 0, G - 260, W + 40, 270, () => { [[.08, 420, 150], [.34, 520, 190], [.62, 380, 120], [.9, 560, 210]].forEach(([k, w, h], i) => P.peak(k * W, G, w, h, '#c9568a', i + 2)); P.mist(0, G - 170, W + 40, G, '#ff9f80', .7); });
      P.shape('#9c3f86', q => { q.moveTo(0, G); for (let x = 0; x <= W + 20; x += 20) q.lineTo(x, G - 92 - 30 * Math.sin((x - mx * 14) * .008 + 1) - 12 * Math.sin(x * .021)); q.lineTo(W + 20, G); });
      P.box(0, G - 66, W, 100, 0, '#4a45b8'); for (let i = 0; i < 26; i++) { const y = G - 58 + rnd(i) * 60; P.box(((rnd(i + 9) * W + t * (6 + rnd(i) * 12)) % (W + 80)) - 60, y, 20 + rnd(i + 4) * 46, 4, 2, i % 3 ? 'rgba(255,255,255,.2)' : 'rgba(255,206,130,.55)'); }
      // bridge
      P.at(W * (W < 760 ? .16 : .24) - mx * 22, G - 36, .94, 0, () => { const r = '#ff5545', d = '#c93350'; P.box(-330, -52, 560, 9, 2, d); for (const x of [-120, 90]) { P.form(r, q => { q.rect(x - 12, -216, 10, 234); q.rect(x + 5, -216, 10, 234); for (const y of [-210, -172, -134, -96]) q.rect(x - 12, y, 27, 10); }, { rim: 1.8, hl: 0, sh: 0 }); P.box(x - 12, -216, 4, 234, 0, d); P.box(x + 5, -216, 4, 234, 0, d); P.disc(x + 1.5, -222, 4, '#ffe08a'); P.glow(x + 1.5, -222, 30, '#ffd27a', .7); }
        P.curve(r, 5, q => { q.moveTo(-330, -58); q.quadraticCurveTo(-200, -66, -119, -210); q.quadraticCurveTo(-15, 30, 91, -210); q.quadraticCurveTo(150, -76, 230, -54); }); for (let x = -104; x < 80; x += 14) { const k = (x + 119) / 210, y = (1 - k) ** 2 * -210 + 2 * k * (1 - k) * 30 + k * k * -210; P.line(d, 1.6, [x, y], [x, -52]); } for (let i = 0; i < 3; i++) { const x = -330 + ((t * 40 + i * 190) % 560); P.box(x, -60, 14, 8, 3, ['#ffe08a', '#8fe3ff', '#fff'][i]); } });
      // downtown and hills
      const cx = W * (W < 760 ? .68 : .7) - mx * 34; P.form('#7a2f86', q => { q.moveTo(cx - 330, G + 6); q.bezierCurveTo(cx - 180, G - 80, cx - 80, G - 128, cx + 60, G - 116); q.bezierCurveTo(cx + 220, G - 104, cx + 300, G - 60, cx + 600, G + 6); }, { rim: 2.4, hl: 6, sh: 0 }); P.keep('grove', cx - 260, G - 170, 640, 190, () => { for (let i = 0; i < 15; i++) P.tree(cx - 215 + i * 40, G - 34 - Math.sin(i / 14 * Math.PI) * 50, .75 + rnd(i) * .5, ['#2f8f9a', '#c9486f', '#3f7f9f'][i % 3]); });
      const lit = .15 + open * .75; [[-120, 34, 92, '#8b4bb8'], [-78, 40, 138, '#6d3aa6'], [60, 42, 158, '#8b4bb8'], [108, 36, 118, '#6d3aa6'], [150, 44, 146, '#9a57c4'], [200, 36, 100, '#7a42ae']].forEach(([x, w, h, k], i) => P.tower(cx + x, G - 62, w, h, k, lit, i + 3)); P.form('#efe4ff', q => { q.moveTo(cx - 32, G - 60); q.lineTo(cx + 2, G - 330); q.lineTo(cx + 34, G - 60); q.closePath(); }, { rim: 1.6, hl: 0, sh: 18, shc: '#a583d8' }); for (let i = 3; i < 15; i++) P.line('rgba(110,70,170,.28)', 1.4, [cx + 2 - i * 2.1, G - 330 + i * 18], [cx + 2 + i * 2, G - 330 + i * 18]); P.tower(cx + 40, G - 62, 34, 206, '#a765cf', lit, 40, { r: 17 });
      // houses in front
      const hx = cx - 150 - mx * 20, cols = ['#ffd166', '#6fe0cf', '#ff8fa8', '#fff0d6', '#8fb4ff', '#ffb27a', '#d9a3ff', '#7fe0a0']; P.shape('#4b1d63', q => { q.moveTo(hx - 180, H); q.quadraticCurveTo(hx + 60, G - 70, hx + 280, G - 46); q.lineTo(W + 60, G - 30); q.lineTo(W + 60, H); });
      for (let i = 0; i < 9; i++) { const x = hx - 20 + i * 47, y = G - 14 - Math.min(i, 5) * 6, h = 62 + rnd(i + 2) * 16, k = cols[i % 8], b = calm ? 0 : Math.sin(t * 1.4 + i) * .8; P.at(x, y, [1, 1 + b * .008], 0, () => { P.form(k, q => q.roundRect(0, -h, 45, h + 60, 3), { rim: 1.4, hl: 0, sh: 8 }); P.form('#8a2f6f', q => { q.moveTo(-4, -h + 1); q.lineTo(22, -h - 23); q.lineTo(49, -h + 1); q.closePath(); }, { rim: 1.6, hl: 0, sh: 6 }); P.disc(22, -h - 8, 3, lit > .5 ? '#ffdf8a' : '#5a1f5a'); P.form(mix(k, '#ffffff', .3), q => q.roundRect(4, -h + 11, 23, h, 4), { rim: 1, hl: 0, sh: 4 }); P.box(1, -h + 37, 43, 3, 0, mix(k, '#ffffff', .5)); if (i % 2) { P.box(29, -h + 32, 13, 4, 1, '#8a3f5a'); for (let j = 0; j < 4; j++) P.disc(31 + j * 3.2, -h + 31, 2.3, ['#ff5a7a', '#5fd08a'][j % 2]); } for (const wx of [9, 17]) P.box(wx, -h + 17, 5.5, 13, 2, rnd(i + wx) < lit ? '#ffb02e' : '#7a3a70'); P.box(31, -h + 17, 8, 13, 2, rnd(i * 3) < lit ? '#ffb02e' : '#7a3a70'); P.box(31, -21, 9, 24, [4, 4, 0, 0], '#6a2a6a'); }); }
      P.box(0, G + 20, W, 400, 0, '#24104f'); P.box(0, G + 26, W, 3, 0, '#c9b4f2'); car = (t * 34) % (W + 300) - 150; P.at(car, G + 24, 1.15, 0, () => { P.box(-46, -44, 92, 36, 7, '#ff5a4a'); P.box(-52, -51, 104, 9, 4.5, '#ffe9c4'); P.box(-46, -20, 92, 6, 0, '#ffd166'); for (let i = 0; i < 4; i++) { P.box(-40 + i * 21, -40, 16, 17, 4, '#ffe9a6'); P.disc(-32 + i * 21, -30, 5, ['#8d5a3f', '#f1cba4', '#e8b48c', '#6b4231'][i]); } P.disc(-28, -4, 6, '#1c0d3f'); P.disc(28, -4, 6, '#1c0d3f'); });
      // fog
      for (const p of puffs) {
        const dx = p.x - S.x, dy = p.y - S.y, q = Math.hypot(dx, dy) || 1, reach = p.r + 95; if (S.over && q < reach) { const f = (1 - q / reach) * 2600; p.vx += dx / q * f * dt; p.vy += dy / q * f * .55 * dt; }
        const tx = clear ? p.hx + (p.hx < W / 2 ? -1 : 1) * W : p.hx + Math.sin(t * .3 + p.seed) * 16, ty = clear ? p.hy - 40 : p.hy + Math.sin(t * .5 + p.seed) * 6, k = clear ? 1.1 : .5; if (calm) { p.x = tx; p.y = ty; } else { p.vx += (tx - p.x) * k * dt; p.vy += (ty - p.y) * k * dt; p.vx *= 1 - 1.5 * dt; p.vy *= 1 - 1.5 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
        const col = mix('#dcc3f7', '#fbf4ff', p.z), sq = clamp(Math.hypot(p.vx, p.vy) / 700, 0, .25); for (const [o, k] of [[p.r * .16, mix(col, '#7a4fc4', .42)], [p.r * .05, mix(col, '#b48ae8', .3)], [-p.r * .02, '#fff6ea'], [p.r * .035, col]]) { const e = o < 0 ? p.r * .035 : -o * .4; P.ell(p.x + e, p.y + o, p.r * (1.25 + sq), p.r * (.74 - sq * .6), k); P.disc(p.x - p.r * .38 + e, p.y - p.r * .36 + o, p.r * .6, k); P.disc(p.x + p.r * .42 + e, p.y - p.r * .3 + o, p.r * .5, k); }
      }
      P.front(S, H - S.lift - 26, '#24104f', '#7a2f86', '#c2446f', '#ffb27a'); P.bits(bits, dt);
    }, { size: S => { if (!puffs.length || Math.abs(S.W - puffs.w) > 60) { home(S); puffs.w = S.W; } }, press: S => burst(bits, S.x, S.y, ['#fff', '#e6d6ff'], 8, 120) });
    $('fog').onclick = () => { clear = !clear; $('fog').textContent = clear ? 'Bring the fog back' : 'Clear the fog'; };
  }

  /* 2. Three ways to cross the bay */
  {
    const run = [spring(0), spring(0), spring(0)].map((_, i) => ({ k: i === 1 ? .32 : 1, hop: spring(0, 260, 9) })), bits = [];
    K.stage('rides', (S, dt, c) => {
      const t = S.t; P.glow(0, -20, 330, '#ff7a9c', .28); P.disc(170, -170, 38, '#ffe08a'); P.glow(170, -170, 110, '#ffe08a', .5); P.cloud(-220 + Math.sin(t * .4) * 14, -178, 1, 'rgba(255,255,255,.9)'); P.cloud(40 + Math.sin(t * .35 + 2) * 16, -206, .7, 'rgba(255,255,255,.6)');
      P.island(0, 120, 640, 130, '#58c48b', '#7a3c86'); P.ell(-190, 122, 110, 11, '#4fa8f0'); P.shape('#d9668f', q => { q.moveTo(-300, 116); q.quadraticCurveTo(-190, 30, -60, 60); q.quadraticCurveTo(80, 90, 300, 114); }); P.shape('#f08a86', q => { q.moveTo(-60, 117); q.quadraticCurveTo(80, 20, 300, 114); }); for (const [x, h, k] of [[-120, 60, '#8b4bb8'], [-88, 82, '#a765cf'], [-56, 52, '#7a42ae']]) P.tower(x, 72, 27, h, k, .7, x + 200); for (const [x, y, s] of [[60, 70, .7], [150, 82, .8], [220, 98, .7], [250, 104, .55]]) P.tree(x, y, s, '#6fd08c');
      const lanes = [[52, '#ff5a4a'], [92, '#fff'], [134, '#5f8dff']]; lanes.forEach(([y], i) => { P.line('rgba(255,255,255,.4)', 4, [-288 + i * 5, y + 3], [288 - i * 5, y + 3]); for (const x of [-250, 250]) { P.disc(x, y + 3, 8, '#fff'); P.disc(x, y + 3, 4, lanes[i][1] === '#fff' ? '#ff5a4a' : lanes[i][1]); } });
      run.forEach((r, i) => { r.k = calm ? 1 : Math.min(1, r.k + dt / [3.4, 2.4, 3.9][i]); const x = lerp(-245, 245, inOut(r.k)), y = lanes[i][0], h = r.hop.step(dt); if (r.k < 1) r.hop.to = 0; const sq = [1 + h * .05, 1 - h * .06 + (r.k < 1 && !calm ? Math.sin(t * 22) * .008 : 0)];
        P.at(x, y, sq, 0, () => { if (i === 1) { P.at(-84, 0, .92, 0, () => P.car(84, false, t, 6)); P.at(0, 0, .92, 0, () => P.car(88, true, t, 7)); } else { const bus = i === 2, k = bus ? '#5f8dff' : '#ff5a4a'; P.box(-46, -46, 92, 42, bus ? 9 : 12, '#f7f4ff'); P.clip(q => q.roundRect(-46, -46, 92, 42, bus ? 9 : 12), () => { P.box(-46, -20, 92, 18, 0, k); if (!bus) P.box(-46, -46, 92, 7, 0, k); }); for (let j = 0; j < 4; j++) { P.box(-40 + j * 21, -38, 17, 16, 4, '#ffe59a'); if (j !== 1) { const b = Math.sin(t * 2.6 + j) * .6; P.disc(-31.5 + j * 21, -28 + b, 4.6, ['#6b4231', '', '#f1cba4', '#e8b48c'][j]); } } if (bus) for (const w of [-27, 27]) { P.disc(w, -3, 8.5, '#24104f'); P.disc(w, -3, 3.6, '#b9a8f2'); } else for (const w of [-28, -14, 14, 28]) P.disc(w, -1, 4.4, '#24104f'); if (!bus) P.line('#24104f', 2.4, [0, -46], [10, -58], [-2, -66]); P.glow(46, -14, 26, '#fff3b8', .6); }
          if (r.k > .02 && r.k < 1) P.pill(['Muni', 'Caltrain', 'SamTrans'][i], i === 1 ? -36 : 0, -70, { size: 14 }); }); });
      P.bits(bits, dt);
    }, { fit: [660, 500], press: S => { const i = S.y < 72 ? 0 : S.y < 114 ? 1 : 2; go(i); }, hot: () => true });
    function go(i) { run[i].k = 0; run[i].hop.hit(12); burst(bits, -245, [40, 80, 120][i], ['#fff', '#ffd166', '#ff8fa8'], 12, 160); }
    document.querySelectorAll('[data-ride]').forEach(b => b.onclick = () => go(+b.dataset.ride));
  }

  /* 3. The brain */
  {
    const LOBES = [ // name, what it does, color, where its blob sits
      ['Frontal lobe', 'Frontal lobe: planning, decisions and personality.', '#ff7f9f', [[-92, -30, 74, 66], [-60, -66, 66, 52], [-112, 4, 52, 44]], [-104, -34]],
      ['Parietal lobe', 'Parietal lobe: touch, and knowing where your body is in space.', '#ffb45e', [[34, -76, 74, 54], [66, -50, 58, 50]], [48, -72]],
      ['Occipital lobe', 'Occipital lobe: sight. It’s all the way at the back of your head.', '#7fa6ff', [[120, -14, 48, 54]], [124, -14]],
      ['Temporal lobe', 'Temporal lobe: hearing, language and memories.', '#b884ff', [[-14, 24, 88, 40], [44, 16, 62, 38]], [6, 26]],
      ['Cerebellum', 'Cerebellum: balance and smooth movement.', '#4fd8c0', [[98, 62, 48, 32]], [100, 62]] ];
    const sp = LOBES.map(() => spring(1, 210, 9)); let sel = -1; const bits = [];
    const row = $('lobes'); row.innerHTML = LOBES.map((l, i) => `<button class="btn" type="button" data-i="${i}" aria-pressed="false">${l[0]}</button>`).join('');
    function pick(i) { sel = i; sp[i].hit(5); $('brainsay').textContent = LOBES[i][1]; row.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-pressed', j === i)); burst(bits, LOBES[i][4][0], LOBES[i][4][1], [LOBES[i][2], '#fff', '#ffe08a'], 16, 230); }
    row.onclick = e => { const b = e.target.closest('button'); if (b) pick(+b.dataset.i); };
    const hit = S => { let r = -1; LOBES.forEach((l, i) => l[3].forEach(([x, y, a, b]) => { if (((S.x - x) / a) ** 2 + ((S.y + 14 - y) / b) ** 2 < 1) r = i; })); return r; };
    K.stage('brain', (S, dt, c) => {
      const t = S.t, bob = calm ? 0 : Math.sin(t * 1.3) * 6; P.glow(0, 0, 320, '#ff7fb8', .4); P.stars(700, 520, t, 0);
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + t * .06, r = 205 + rnd(i) * 45, x = Math.cos(a) * r, y = Math.sin(a) * r * .84, a2 = a + TAU / 16, r2 = 205 + rnd((i + 1) % 16) * 45, k = (t * .5 + rnd(i)) % 1; P.line('rgba(255,255,255,.2)', 2.4, [x, y], [Math.cos(a2) * r2, Math.sin(a2) * r2 * .84]); P.disc(lerp(x, Math.cos(a2) * r2, k), lerp(y, Math.sin(a2) * r2 * .84, k), 3.4, '#ffe08a'); P.disc(x, y, 7 + rnd(i) * 5, ['#ffb45e', '#7fa6ff', '#4fd8c0', '#b884ff'][i % 4]); }
      P.at(0, bob - 14, 1, Math.sin(t * .8) * .02, () => {
        P.shape('#c94f86', q => { q.moveTo(20, 50); q.quadraticCurveTo(44, 110, 26, 140); q.lineTo(58, 140); q.quadraticCurveTo(74, 100, 66, 50); });
        for (const j of [4, 1, 2, 0, 3]) { const [, , col, blobs, m] = LOBES[j], s = sp[j].step(dt), on = sel === j; P.at(m[0], m[1], s + (on ? .07 + Math.sin(t * 5) * .015 : 0), 0, () => P.at(-m[0], -m[1], 1, 0, () => { if (on) P.glow(m[0], m[1], 130, col, .8); const k = sel >= 0 && !on ? mix(col, '#5c2274', .38) : col, path = q => blobs.forEach(([x, y, a, b]) => { q.moveTo(x + a, y); q.ellipse(x, y, a, b, 0, 0, TAU); }); P.shape(k, path); P.clip(path, () => { P.ell(m[0] + 22, m[1] + 46, 130, 34, mix(k, '#4a1560', .16)); const w = mix(k, '#4a1560', .24); for (let i = 0; i < 6; i++) { const yy = m[1] - 54 + i * 21, x0 = m[0] - 90; P.curve(w, 5, q => { q.moveTo(x0, yy); for (let x = 0; x < 190; x += 32) q.quadraticCurveTo(x0 + x + 16, yy + (((x / 32 + i) % 2) ? 17 : -17), x0 + x + 32, yy); }); } }); })); }
        P.face(-92, -8, 1.9, t, { col: '#3a0f45', open: sel >= 0 && t % 4 < .6 }); });
      if (sel >= 0) { const m = LOBES[sel][4]; P.pill(LOBES[sel][0], clamp(m[0], -150, 150), m[1] - 92 + bob, { size: 19 }); } P.bits(bits, dt);
    }, { fit: [560, 460], press: S => { const i = hit(S); if (i >= 0) pick(i); }, hot: S => hit(S) >= 0 });
  }

  /* 4. A self-driving car on a steep street */
  {
    const hop = spring(0, 240, 9), bits = []; let say = 0;
    K.stage('hill', (S, dt, c) => {
      const t = S.t, sl = -.3; P.glow(0, 0, 330, '#7a6cff', .35); for (let i = 0; i < 34; i++) P.disc((rnd(i) - .5) * 640, (rnd(i + 50) - .75) * 380, 1 + rnd(i) * 1.6, `rgba(255,255,255,${.4 + .5 * Math.abs(Math.sin(t + i))})`); P.disc(-190, -165, 32, '#fff3cf'); P.glow(-190, -165, 100, '#fff3cf', .4); P.disc(-178, -173, 28, mix('#5c2274', '#3a1a78', .4));
      P.island(0, 136, 600, 110, '#6d3aa6', '#4b1d63'); P.shape('#8b4bb8', q => { q.moveTo(-290, 140); q.lineTo(-262, 128); q.lineTo(262, -34); q.quadraticCurveTo(292, -34, 292, 0); q.lineTo(292, 138); });
      const at = x => 128 - (x + 262) * 162 / 524; for (let i = 0; i < 8; i++) { const x = -218 + i * 58, k = ['#ffd166', '#6fe0cf', '#ff8fa8', '#fff0d6', '#8fb4ff', '#ffb27a', '#d9a3ff', '#7fe0a0'][i], y = at(x + 50), h = 78 + rnd(i) * 22; P.box(x, y - h, 53, h + 34, 3, mix(k, '#5c2274', .22)); P.poly('#3a1a55', [x - 4, y - h + 1], [x + 26, y - h - 24], [x + 57, y - h + 1]); for (const [a, b] of [[8, 14], [22, 14], [38, 14], [8, 42], [22, 42]]) P.box(x + a, y - h + b, 8, 15, 2.5, rnd(i * 7 + a + b) > .35 ? '#ffdf7d' : '#5c2a70'); }
      P.poly('#2e1456', [-290, 138], [-262, 128], [270, -36], [292, -30], [292, 4], [-230, 166], [-290, 152]); for (let i = 0; i < 13; i++) { const x = -250 + ((i * 44 - t * 0) % 560), y = at(x) + 17; P.line('#ffd166', 4, [x, y], [x + 20, y - 6.2]); }
      const k = calm ? .55 : (t * .085) % 1, x = lerp(-240, 246, k), h = Math.abs(hop.step(dt)); P.alpha(Math.min(1, k * 12, (1 - k) * 12), () => P.at(x, at(x) + 14 - h * 16, 1.1, sl, () => { P.glow(66, -14, 90, '#fff3b8', .5); P.poly('rgba(255,243,184,.25)', [42, -18], [150, -44], [150, 10]); P.box(-46, -30, 92, 24, 11, '#fff'); P.shape('#fff', q => { q.moveTo(-30, -28); q.quadraticCurveTo(-24, -52, -8, -52); q.lineTo(14, -52); q.quadraticCurveTo(28, -50, 34, -28); }); P.shape('#8fe3ff', q => { q.moveTo(-23, -30); q.quadraticCurveTo(-18, -46, -8, -46); q.lineTo(12, -46); q.quadraticCurveTo(23, -45, 27, -30); }); P.box(-7, -64, 17, 13, 6, '#6fe0cf'); P.box(-46, -14, 92, 8, 4, '#d8cff5'); P.face(4, -38, .8, t, { plain: true }); for (const w of [-27, 27]) P.at(w, -4, 1, t * 7, () => { P.disc(0, 0, 10, '#1c0d3f'); P.disc(0, 0, 4.4, '#b9a8f2'); P.disc(6, 0, 1.6, '#b9a8f2'); }); for (let i = 0; i < 2; i++) { const q = (t * .9 + i / 2) % 1; P.alpha(1 - q, () => P.curve('#6fe0cf', 3, z => z.arc(2, -58, 14 + q * 30, 0, TAU))); } if (say > 0) P.at(0, -92, 1, -sl, () => P.pill('Beep beep!', 0, 0, { size: 17 })); })); say -= dt; P.bits(bits, dt);
    }, { fit: [620, 480], press: () => { hop.hit(14); say = 1.4; }, hot: () => true });
  }
}
