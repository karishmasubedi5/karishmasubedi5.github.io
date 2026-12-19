(() => {
  const canvas = document.getElementById('background');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'motion';
  document.querySelector('.bar').append(button);

  const key = 'background-paused';
  let paused = false;
  function restorePreference() {
    try { paused = localStorage.getItem(key) === 'true'; } catch { /* Storage is optional. */ }
    sync();
  }

  // Spread short, independent market-like traces evenly over the viewport.
  // Each point follows its own slow orbit around its original position.
  let groups = [];
  let width, height, countX, countY;
  const random = (min, max) => min + Math.random() * (max - min);

  function buildGroups(columns, rows) {
    return Array.from({length: rows * columns}, (_, index) => {
      const x = (index % columns + random(.22, .78)) / columns;
      const y = (Math.floor(index / columns) + random(.17, .83)) / rows;
      const size = Math.floor(random(3, 6));
      const slope = random(-.55, .55);
      const points = Array.from({length: size}, (_, i) => {
        const dx = (i - (size - 1) / 2) * random(48, 75);
        return {
          dx, dy: dx * slope + random(-35, 35),
          phase: random(0, 2 * Math.PI), speed: random(.12, .28),
          radius: random(1.7, 3.6)
        };
      });
      return {x, y, points};
    });
  }

  let time = 0;
  function draw() {
    ctx.clearRect(0, 0, width, height);
    const scale = Math.min(1, Math.max(.65, width / 720));
    for (const group of groups) {
      const edge = Math.abs(group.x - .5) * 2;
      ctx.globalAlpha = .38 + .5 * edge;
      ctx.strokeStyle = 'rgba(18, 100, 82, .14)';
      ctx.fillStyle = 'rgba(18, 100, 82, .22)';
      ctx.beginPath();
      for (const p of group.points) {
        const angle = p.phase + time * p.speed;
        p.x = group.x * width + scale * (p.dx + 29 * Math.cos(angle));
        p.y = group.y * height + scale * (p.dy + 24 * Math.sin(angle));
        ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      for (const p of group.points) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * Math.sqrt(scale), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(3200000 / (width * height)));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const columns = Math.max(2, Math.round(width / 330));
    const rows = Math.max(2, Math.round(height / 255));
    if (columns !== countX || rows !== countY) {
      groups = buildGroups(columns, rows);
      countX = columns;
      countY = rows;
    }
    draw();
  }

  let frame, last;
  function animate(now) {
    const delta = now - last;
    if (delta >= 1000 / 24) {
      time += Math.min(delta, 100) / 1000;
      last = now;
      draw();
    }
    frame = requestAnimationFrame(animate);
  }

  function sync() {
    cancelAnimationFrame(frame);
    button.title = paused ? 'Resume background animation' : 'Pause background animation';
    button.setAttribute('aria-label', button.title);
    button.classList.toggle('paused', paused);
    if (paused || reduced.matches || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(animate);
  }

  button.addEventListener('click', () => {
    paused = !paused;
    try { localStorage.setItem(key, String(paused)); } catch { /* Use the current page only. */ }
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  new ResizeObserver(resize).observe(canvas);
  window.addEventListener('pageshow', restorePreference);
  window.addEventListener('storage', event => {
    if (event.key === key) restorePreference();
  });
  restorePreference();
})();
