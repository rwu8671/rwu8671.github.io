/* Draws the train and the California it passes. One function, drawScene, paints
   any moment of the ride: s = 0 is the first stop, s = 5 is the last. */
const STOPS = [
  { name: 'San Francisco', when: 'morning',   top: '#a9c6cf', low: '#f4e6d2', hill: '#7d9a86', near: '#5f7f70' },
  { name: 'Los Angeles',   when: 'midday',    top: '#5fb2dc', low: '#dcf0ee', hill: '#a9a878', near: '#7f9161' },
  { name: 'San Carlos',    when: 'afternoon', top: '#74bcd6', low: '#fbe9bd', hill: '#dfb055', near: '#c8953c' },
  { name: 'Los Angeles',   when: 'sunset',    top: '#d9765f', low: '#fbd58c', hill: '#a65f58', near: '#7c4450' },
  { name: 'Brea',          when: 'dusk',      top: '#4b4684', low: '#f0957e', hill: '#6d4a78', near: '#4a3560' },
  { name: 'San Francisco', when: 'night',     top: '#0f1a38', low: '#3d5f8e', hill: '#22375f', near: '#182849' },
];
const TREES = [1.7, 1.745, 1.78, 1.83, 1.86, 2.2, 2.24]; // where trees stand between the train and the signal
const LEG = 2400;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
const rnd = n => { const x = Math.sin(n * 127.1) * 43758.5; return x - Math.floor(x); };

/* Bars of Wi-Fi, 0 to 4. Trees block it. */
function signalAt(s) {
  const d = Math.min(...TREES.map(t => Math.abs(t - s)));
  return d < .03 ? 0 : d < .06 ? 1 : d < .1 ? 2 : d < .15 ? 3 : 4;
}

function drawScene(c, W, H, s) {
  const i = Math.min(4, Math.floor(s)), f = s - i, A = STOPS[i], B = STOPS[i + 1];
  const pal = k => mix(A[k], B[k], f);
  const top = pal('top'), low = pal('low'), night = clamp(s - 3.7);
  const G = H - 40;                                   // ground line
  const tone = (col, haze) => mix(mix(col, '#101a36', night * .62), low, haze);
  const box = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const poly = (col, ...p) => { c.fillStyle = col; c.beginPath(); p.forEach(([x, y], k) => k ? c.lineTo(x, y) : c.moveTo(x, y)); c.fill(); };
  const disc = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const line = (col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); p.forEach(([x, y], k) => k ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
  const glow = night > .3 ? mix('#33406a', '#ffd98a', clamp(night * 1.3)) : null;

  // sky, stars, sun, moon
  let g = c.createLinearGradient(0, 0, 0, G); g.addColorStop(0, top); g.addColorStop(1, low);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (s > 4) { c.globalAlpha = clamp(s - 4); for (let k = 0; k < 90; k++) disc(rnd(k) * W, rnd(k + 200) * (G - 170), .7 + rnd(k + 9) * 1.2, '#fff'); c.globalAlpha = 1; }
  const sunY = G - 40 - 270 * Math.sin(Math.PI * clamp((s + 1.1) / 5.3));
  if (s < 4.2) { c.globalAlpha = .28; disc(W * .77 - s * 26, sunY, 54, '#fff6d8'); c.globalAlpha = 1; disc(W * .77 - s * 26, sunY, 36, mix('#fff8e2', '#ffe08a', clamp(s / 3))); }
  if (s > 4.2) { const y = G - 170 - 130 * (s - 4.2); disc(W * .74, y, 26, '#f6f1dc'); disc(W * .74 + 10, y - 6, 23, mix(top, low, .25)); }

  // rolling hills: depth is how fast they slide past
  const hills = (depth, base, a1, a2, col) => {
    const off = s * LEG * depth; c.fillStyle = col; c.beginPath(); c.moveTo(0, G);
    for (let x = 0; x <= W + 12; x += 12) { const X = x - W / 2 + off; c.lineTo(x, G - base - a1 * Math.sin(X * .0052 + 1) - a2 * Math.sin(X * .0137)); }
    c.lineTo(W + 12, G); c.fill();
  };
  hills(.12, 96, 34, 12, tone(pal('hill'), .55));

  const at = (stop, depth, reach, fn) => { const x = W / 2 + (stop - s) * LEG * depth; if (x > -reach && x < W + reach) { c.save(); c.translate(x, G); fn(); c.restore(); } };
  const tower = (x, w, h, col, seed) => {
    box(x, -h, w, h, col); box(x + w * .7, -h, w * .3, h, mix(col, '#101a36', .16));
    if (glow) for (let yy = -h + 8, k = 0; yy < -84; yy += 11) for (let xx = x + 5; xx < x + w - 6; xx += 9) if (rnd(seed + k++) > .45) box(xx, yy, 4, 5, glow);
  };

  // San Francisco: bridge and downtown
  for (const n of [0, 5]) at(n, .42, 700, () => {
    const red = tone('#c4472f', .16), deck = -104;
    box(-620, -58, 560, 58, tone('#5d95a8', .3));
    c.strokeStyle = red; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-640, deck - 40); c.quadraticCurveTo(-500, deck + 6, -400, -236); c.quadraticCurveTo(-270, deck - 118 + 92, -140, -236); c.quadraticCurveTo(-90, deck - 20, -20, deck); c.stroke();
    for (let x = -388; x < -146; x += 16) { const t = (x + 400) / 260, y = (1 - t) ** 2 * -236 + 2 * t * (1 - t) * (deck - 26) + t * t * -236; line(red, 1, [x, y], [x, deck]); }
    box(-660, deck, 660, 8, red);
    for (const x of [-400, -140]) { box(x - 11, -244, 7, 244, red); box(x + 4, -244, 7, 244, red); for (const y of [-240, -204, -168, -134]) box(x - 11, y, 22, 7, red); }
    const col = tone('#8ea0b4', .34), col2 = tone('#6f86a0', .28);
    poly(tone('#7d9a86', .3), [-40, 0], [70, -70], [300, -96], [560, -60], [680, 0]);
    [[30, 38, 130], [74, 30, 168], [340, 44, 190], [392, 34, 150], [432, 46, 172], [486, 36, 126]].forEach(([x, w, h], k) => tower(x, w, h, k % 2 ? col : col2, k * 90));
    poly(tone('#dfe5e6', .12), [196, 0], [226, -288], [256, 0]); poly(tone('#b9c5cd', .12), [226, -288], [256, 0], [232, 0]);
    tower(118, 60, 208, tone('#a3b2c0', .25), 700); tower(278, 48, 232, tone('#7b93ab', .2), 800); disc(302, -232, 24, tone('#7b93ab', .2));
  });
  // Los Angeles: observatory hill and downtown
  for (const n of [1, 3]) at(n, .42, 700, () => {
    poly(tone(pal('hill'), .22), [-640, 0], [-520, -96], [-380, -150], [-230, -146], [-90, -70], [40, 0]);
    const w = tone('#f3ead6', .08), d = tone('#5d8077', .1);
    box(-372, -176, 130, 28, w); box(-330, -190, 46, 40, w); disc(-307, -190, 23, d); disc(-362, -176, 11, d); disc(-252, -176, 11, d); box(-376, -160, 138, 16, w);
    const a = tone('#8b9fb6', .3), b = tone('#62799a', .22);
    [[20, 40, 140], [66, 34, 184], [150, 40, 220], [246, 38, 200], [290, 46, 158], [342, 32, 122], [382, 44, 96]].forEach(([x, w2, h], k) => tower(x, w2, h, k % 2 ? b : a, 1000 + k * 90));
    tower(104, 44, 262, b, 1800); box(108, -272, 36, 12, a); box(112, -280, 28, 9, b);
    tower(194, 46, 246, a, 1900); poly(a, [194, -246], [240, -246], [240, -272]); line(b, 2, [240, -272], [240, -300]);
  });
  // The Peninsula: golden hills
  at(2, .42, 900, () => {
    poly(tone('#e2b552', .3), [-760, 0], [-560, -110], [-400, -160], [-210, -104], [-40, -186], [160, -120], [330, -170], [520, -92], [760, 0]);
    poly(tone('#cb973c', .28), [-40, -186], [160, -120], [330, -170], [270, -70], [60, -40]);
    for (let k = 0; k < 26; k++) { const x = -520 + rnd(k + 40) * 1000; disc(x, -78 - rnd(k + 80) * 40, 7 + rnd(k) * 7, tone('#6f7d3e', .22)); }
  });
  // Brea: hills and a pumpjack
  at(4, .42, 800, () => {
    poly(tone('#6d4a78', .18), [-700, 0], [-430, -128], [-250, -84], [-60, -168], [180, -96], [400, -150], [700, 0]);
    const k = tone('#2b2146', .04), n = Math.sin(s * 34) * .22;
    line(k, 6, [118, -90], [150, -168], [182, -90]); c.save(); c.translate(150, -168); c.rotate(n); box(-62, -5, 124, 10, k); poly(k, [50, -16], [74, -12], [74, 20], [58, 26]); box(-74, -12, 20, 26, k); c.restore();
  });

  hills(.55, 46, 14, 8, tone(pal('near'), .12));

  // Close behind the tracks
  for (const n of [0, 5]) at(n, .8, 900, () => {
    ['#e8c9a8', '#a9c3bd', '#d98f7c', '#efe2c0', '#9db4cf', '#dcae72', '#c9a9b8'].forEach((q, k) => {
      const x = 70 + k * 66, h = 112 + rnd(k + 3) * 22, col = tone(q, .06), dk = mix(col, '#18203a', .3);
      box(x, -h, 64, h, col); poly(dk, [x - 2, -h], [x + 32, -h - 28], [x + 66, -h]); poly(col, [x + 8, -h], [x + 32, -h - 19], [x + 56, -h]);
      box(x + 8, -h + 14, 26, h - 14, mix(col, '#ffffff', .22)); for (const y of [-h + 20]) { box(x + 13, y, 7, 16, glow || dk); box(x + 23, y, 7, 16, glow || dk); } box(x + 43, -h + 20, 11, 16, dk);
    });
  });
  const palm = (x, h) => {
    const k = tone('#6b4f3d', .04), l = tone('#3d6b45', .04); c.strokeStyle = k; c.lineWidth = 6; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + 7, -h / 2, x, -h); c.stroke();
    c.strokeStyle = l; c.lineWidth = 6; c.lineCap = 'round'; for (const [dx, dy] of [[-36, 16], [-32, -8], [-15, -24], [10, -26], [30, -12], [38, 12], [14, 22], [-16, 24]]) { c.beginPath(); c.moveTo(x, -h); c.quadraticCurveTo(x + dx * .6, -h + dy - 14, x + dx, -h + dy); c.stroke(); } c.lineCap = 'butt';
  };
  for (const n of [1, 3]) at(n, .8, 900, () => [[-520, 150], [-452, 190], [-200, 168], [-150, 140], [300, 176], [360, 206], [470, 150], [640, 180]].forEach(p => palm(...p)));
  at(2, .8, 900, () => { // station depot
    const w = tone('#d8c3a0', .05), r = tone('#8f4632', .05), k = tone('#4a3a34', .05);
    box(150, -96, 210, 96, w); box(330, -134, 54, 134, w); poly(r, [138, -94], [172, -128], [336, -128], [366, -94]); poly(r, [322, -132], [357, -168], [392, -132]); for (const x of [168, 210, 252, 294]) box(x, -88, 22, 20, k); box(348, -120, 18, 20, k);
    for (const x of [-420, -330, -90, 520]) { box(x - 4, -60, 8, 60, k); disc(x - 18, -84, 26, tone('#64793f', .05)); disc(x + 16, -92, 32, tone('#6f8746', .05)); }
  });
  at(4, .8, 900, () => ['#cfa27e', '#b98a86', '#d9b98c', '#a98aa0', '#c99c80'].forEach((q, k) => {
    const x = -430 + k * 190, col = tone(q, .06), r = mix(col, '#18203a', .45); box(x, -86, 112, 86, col); poly(r, [x - 10, -84], [x + 56, -128], [x + 122, -84]); box(x + 14, -78, 22, 12, glow || r); box(x + 74, -78, 22, 12, glow || r);
  }));

  // track bed, wires
  box(0, G - 8, W, H - G + 8, tone('#6d6a68', .04)); box(0, G + 13, W, H, tone('#4c4a4e', .02));
  const m = (s * LEG) % 230;
  for (let x = -m - 230; x < W + 230; x += 230) { box(x, G - 150, 5, 150, tone('#3c4354', .1)); box(x, G - 143, 58, 4, tone('#3c4354', .1)); }
  line(tone('#3c4354', .1), 1.6, [0, G - 122], [W, G - 122]); line(tone('#3c4354', .1), 1.2, [0, G - 138], [W, G - 138]);
  for (let x = -(s * LEG) % 18 - 18; x < W; x += 18) box(x, G + 4, 11, 4, tone('#3a3436', 0));
  box(0, G + 1, W, 3, tone('#d5d9dd', 0));

  // the train
  const nose = W / 2 + Math.min(W * .4, 390), steel = mix('#dfe5ea', '#7f8cab', night * .75), shade = mix('#aab6c1', '#4c5a80', night * .75), red = mix('#cf3d2a', '#a63030', night * .5), dark = '#1b2440';
  const pane = night > .25 ? mix('#5b6a8c', '#ffdf9c', clamp(night * 1.4)) : '#8fc0d2';
  c.fillStyle = 'rgba(12,16,36,.28)'; c.fillRect(0, G - 3, nose - 4, 6);
  for (let k = 0; k < 5; k++) {
    const L = 232, x = nose - (k + 1) * (L + 5) + 5; if (x + L < -10) break;
    c.save(); c.translate(x, G - 92);
    c.beginPath(); if (k) c.roundRect(0, 0, L, 80, 5); else { c.moveTo(5, 0); c.lineTo(L - 52, 0); c.quadraticCurveTo(L - 16, 4, L - 4, 48); c.quadraticCurveTo(L + 2, 76, L - 12, 80); c.lineTo(0, 80); c.lineTo(0, 5); c.closePath(); }
    c.fillStyle = steel; c.fill(); c.save(); c.clip();
    box(0, 64, L + 5, 16, shade); box(0, 37, L + 5, 5, red); if (!k) { poly(red, [L - 74, 80], [L - 40, 0], [L + 8, 0], [L + 8, 80]); poly(dark, [L - 34, 8], [L - 22, 8], [L - 4, 40], [L - 40, 40]); disc(L - 12, 58, 4, '#fff6cf'); }
    const end = k ? L - 12 : L - 84;
    for (const y of [10, 47]) { box(10, y - 3, end - 10, 23, dark); for (let q = 14, j = 0; q + 26 < end; q += 29, j++) {
      box(q, y, 25, 17, pane); const r = rnd(k * 31 + j * 7 + y), hue = ['#2f3658', '#6b3f3a', '#3e5a55', '#7a5a34'][Math.floor(r * 40) % 4];
      if (k === 0 && y === 10 && j === 3) { disc(q + 10, y + 8, 4.4, '#2b1d18'); box(q + 3, y + 12, 15, 6, '#cf3d2a'); box(q + 13, y + 5, 8, 6, '#111'); disc(q + 21, y + 8, 2.6, '#fff'); } // Rich, filming
      else if (r > .42) { disc(q + 8 + r * 7, y + 9, 3.7, hue); box(q + 3 + r * 7, y + 12.6, 10, 5, hue); }
    } }
    c.restore();
    box(16, 80, 40, 6, dark); box(L - 72, 80, 40, 6, dark); for (const q of [22, 48, L - 66, L - 40]) { disc(q, 86, 7, '#2a3150'); disc(q, 86, 2.6, '#9aa5b5'); }
    if (k === 1) { line(dark, 2.4, [96, 0], [118, -14], [98, -30]); line(dark, 2.4, [84, -30], [116, -30]); }
    c.restore();
  }
  if (night > .2) { g = c.createLinearGradient(nose, 0, nose + 240, 0); g.addColorStop(0, 'rgba(255,240,190,' + .5 * night + ')'); g.addColorStop(1, 'rgba(255,240,190,0)'); poly(g, [nose - 10, G - 36], [nose + 240, G - 70], [nose + 240, G + 10], [nose - 10, G - 28]); }

  // trees between you and the train
  for (const t of TREES) { const x = nose - 300 + (t - s) * LEG * 1.25, h = 150 + rnd(t * 100) * 60; if (x < -90 || x > W + 90) continue;
    const y = H + 4; box(x - 6, y - h, 12, h, '#4a3a2f'); const a = '#4f6a37', b = '#64823f'; for (const [dx, dy, r] of [[-26, 0, 34], [24, 8, 36], [0, -34, 38]]) disc(x + dx, y - h + dy, r, a); for (const [dx, dy, r] of [[-32, -8, 22], [16, -2, 23], [-8, -44, 25]]) disc(x + dx, y - h + dy, r, b); }

  // San Francisco fog
  const fog = clamp(1 - s * 1.5) * .8 + clamp((s - 4.6) * 2) * .22;
  if (fog > .01) for (let k = 0; k < 4; k++) { const y = G - 122 - k * 24, x = W * (.02 + k * .1) - s * 300; g = c.createLinearGradient(0, y - 26, 0, y + 30); g.addColorStop(0, 'rgba(255,252,246,0)'); g.addColorStop(.5, `rgba(255,252,246,${fog * .55})`); g.addColorStop(1, 'rgba(255,252,246,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(x + 100, y, 330, 24, 0, 0, 7); c.fill(); }
}
