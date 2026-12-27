/* Things every page shares: the stops, flying between them, the camera and your GitHub projects. */
const GITHUB_USERNAME = 'rwu8671';
const PLACES = [
  { id: 'san-francisco', name: 'San Francisco', sky: '#8a2f7a' },
  { id: 'kigali', name: 'Kigali', sky: '#0c6a57' },
  { id: 'los-angeles', name: 'Los Angeles', sky: '#c2415f' },
  { id: 'san-carlos', name: 'San Carlos', sky: '#14708a' },
];
const Site = (() => {
  const here = document.body.dataset.place, calm = K.calm;
  const wipe = document.createElement('div'); wipe.id = 'wipe'; document.body.append(wipe);

  /* Fill the screen with the next place's color, then go there */
  let going = false;
  function fly(href, color, x = innerWidth / 2, y = innerHeight / 2) {
    if (going) return; going = true;
    try { sessionStorage.setItem('fly', color); } catch {}
    if (calm) { location.href = href; return; }
    wipe.style.background = color; wipe.style.setProperty('--x', x + 'px'); wipe.style.setProperty('--y', y + 'px'); wipe.className = 'close'; setTimeout(() => { location.href = href; }, 560);
  }
  try { const col = sessionStorage.getItem('fly'); if (col && !calm) { sessionStorage.removeItem('fly'); wipe.style.background = col; wipe.className = 'open'; } } catch {}
  addEventListener('pageshow', e => { if (e.persisted) { going = false; wipe.className = ''; } });
  document.addEventListener('click', e => { const a = e.target.closest('a[data-fly]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); const p = PLACES.find(q => a.getAttribute('href') === q.id + '.html'); fly(a.href, p ? p.sky : '#21105a', e.clientX || undefined, e.clientY || undefined); });

  /* The line at the bottom of each place */
  if (here) {
    const i = PLACES.findIndex(p => p.id === here), nav = document.createElement('nav'); nav.id = 'rail'; nav.setAttribute('aria-label', 'Places');
    nav.innerHTML = PLACES.map(p => `<a data-fly href="${p.id}.html"${p.id === here ? ' aria-current="page"' : ''}>${p.name}</a>`).join('');
    document.body.append(nav);
    const next = PLACES[i + 1], n = document.getElementById('nextstop');
    if (n) n.innerHTML = next ? `<a data-fly href="${next.id}.html"><span>Next stop</span>${next.name}</a>` : '<a data-fly href="index.html"><span>End of the line</span>Back to the map</a>';
  }

  /* The camera: photos stay in this browser */
  const load = () => { try { return JSON.parse(localStorage.getItem('trip-photos')) || []; } catch { return []; } };
  const btn = document.getElementById('shoot');
  btn?.addEventListener('click', () => {
    const mid = innerHeight / 2, cv = [...document.querySelectorAll('canvas')].sort((a, b) => dist(a) - dist(b))[0]; function dist(el) { const r = el.getBoundingClientRect(); return Math.abs((r.top + r.bottom) / 2 - mid); }
    const w = 480, h = 320, p = document.createElement('canvas'); p.width = w; p.height = h; const g = p.getContext('2d'); g.fillStyle = getComputedStyle(document.body).getPropertyValue('--deep') || '#21105a'; g.fillRect(0, 0, w, h);
    const s = Math.max(w / cv.width, h / cv.height), W = cv.width * s, H = cv.height * s; g.drawImage(cv, (w - W) / 2, H > h * 1.4 ? h - H : (h - H) / 2, W, H);
    const url = p.toDataURL('image/jpeg', .72), all = load(); all.push({ place: PLACES.find(q => q.id === here)?.name || 'On the way', url }); while (all.length > 8) all.shift();
    try { localStorage.setItem('trip-photos', JSON.stringify(all)); } catch {}
    const f = document.createElement('figure'); f.className = 'snap'; f.innerHTML = '<img alt=""><figcaption></figcaption>'; f.firstChild.src = url; f.lastChild.textContent = 'Saved to your trip photos'; document.body.append(f); setTimeout(() => f.remove(), calm ? 1800 : 2300);
    photos();
  });
  function photos() { const box = document.getElementById('photos'); if (!box) return; const all = load(); if (!all.length) return; box.textContent = ''; for (const q of all) { const f = document.createElement('figure'), i = document.createElement('img'), t = document.createElement('figcaption'); i.src = q.url; i.alt = 'Your photo of ' + q.place; t.textContent = q.place; f.append(i, t); box.append(f); } }
  photos();

  /* Public GitHub projects, listed on the home page */
  const list = document.getElementById('repos');
  if (list) fetch('https://api.github.com/users/' + GITHUB_USERNAME + '/repos?sort=updated&per_page=30').then(r => r.ok ? r.json() : []).then(all => {
    for (const r of all.filter(r => !r.fork && !r.archived).slice(0, 6)) { const li = document.createElement('li'), a = document.createElement('a'), s = document.createElement('span'); a.href = r.html_url; a.textContent = r.name; s.textContent = r.description || r.language || ''; li.append(a, s); list.append(li); }
    list.hidden = !list.children.length;
  }).catch(() => {});
  return { fly };
})();
