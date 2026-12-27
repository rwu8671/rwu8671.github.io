/* Things every page shares: the stops, and flying between them. */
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

  return { fly };
})();
