// Your public GitHub projects are listed on the page automatically.
const GITHUB_USERNAME = 'rwu8671';

{
  const $ = id => document.getElementById(id), root = document.documentElement;
  const ride = $('ride'), cv = $('scene'), hello = $('hello'), onboard = $('onboard'), ol = document.querySelector('#stops ol');
  const secs = [...document.querySelectorAll('main > section')], links = [...ol.querySelectorAll('a')];
  let s = 0, queued = false, lastBars = -1, lastStop = -1, vw = 0, vh = 0, small = 0, strip = 62, tops = [];

  const unit = (w, h) => Math.min(h / 300, Math.max(w / 1000, .92));

  function measure() {
    vw = root.clientWidth; ride.style.height = ''; vh = ride.offsetHeight;
    small = Math.min(370, Math.max(150, vh * .38)) + strip;
    tops = secs.map(e => e.getBoundingClientRect().top + scrollY - small);
    frame();
  }
  function frame() {
    queued = false;
    const y = scrollY, H = Math.max(small, vh - y), h = H - strip;
    ride.style.height = H + 'px';
    hello.style.opacity = Math.max(0, 1 - y / (vh * .26)); hello.style.visibility = y > vh * .26 ? 'hidden' : '';
    onboard.classList.toggle('on', y > vh * .3);

    // where are we on the line?
    const end = root.scrollHeight - innerHeight; let i = 0;
    while (i < 5 && y >= tops[i + 1] - 2) i++;
    if (y < tops[0]) s = 0;
    else if (i > 4) s = 5;
    else s = i + Math.pow(clamp((y - tops[i]) / (Math.min(tops[i + 1], end) - tops[i])), 1.5);

    const d = Math.min(devicePixelRatio || 1, 2), u = unit(vw, h);
    cv.style.height = h + 'px'; cv.width = Math.round(vw * d); cv.height = Math.round(h * d);
    const c = cv.getContext('2d'); c.setTransform(d * u, 0, 0, d * u, 0, 0); drawScene(c, vw / u, h / u, s);

    ol.style.setProperty('--p', s / 5);
    const stop = i; if (stop !== lastStop) { links.forEach((a, k) => k === stop ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')); lastStop = stop; }
    const bars = signalAt(s);
    if (bars !== lastBars) { lastBars = bars; document.querySelectorAll('#wifi i').forEach((e, k) => e.classList.toggle('up', k < bars)); $('wifi').classList.toggle('low', bars < 3); $('wifitext').textContent = bars === 0 ? 'No signal' : bars < 3 ? 'Weak Wi-Fi' : 'Wi-Fi'; }
  }
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', ask, { passive: true });
  new ResizeObserver(measure).observe(document.querySelector('main')); addEventListener('resize', measure);
  document.fonts?.ready.then(measure); measure();

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  links.forEach((a, k) => a.addEventListener('click', e => { e.preventDefault(); scrollTo({ top: tops[k] + 1, behavior: calm.matches ? 'auto' : 'smooth' }); }));

  // the camera
  let shots = 0;
  $('shoot').addEventListener('click', () => {
    const W = 480, H = 320, p = document.createElement('canvas'); p.width = W * 1.5; p.height = H * 1.5;
    const c = p.getContext('2d'); c.scale(1.5, 1.5); drawScene(c, W, H, s);
    const at = STOPS[Math.round(s)], away = Math.abs(s - Math.round(s)) > .2;
    const f = document.createElement('figure'), t = document.createElement('figcaption');
    t.textContent = (away ? 'Near ' : '') + at.name + ', ' + at.when; f.append(p, t);
    if (!shots) $('film').textContent = '';
    $('film').append(f); shots++; if ($('film').children.length > 12) $('film').firstChild.remove();
    $('shoottext').textContent = shots === 1 ? '1 photo taken' : shots + ' photos taken';
    const fl = $('flash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
  });

  // GitHub
  {
    const me = GITHUB_USERNAME;
    fetch('https://api.github.com/users/' + encodeURIComponent(me) + '/repos?sort=updated&per_page=30').then(r => r.ok ? r.json() : []).then(list => {
      const show = list.filter(r => !r.fork && !r.archived).slice(0, 6); if (!show.length) return;
      for (const r of show) { const li = document.createElement('li'), a = document.createElement('a'), sp = document.createElement('span'); a.href = r.html_url; a.textContent = r.name; sp.textContent = [r.description, r.language].filter(Boolean).join(' (') + (r.description && r.language ? ')' : ''); li.append(a, sp); $('repos').append(li); }
      $('repos').hidden = false;
    }).catch(() => {});
  }
}
