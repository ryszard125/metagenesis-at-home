/* Trójwymiarowa sieć na pierwszym ekranie i poświata kart. Bez zewnętrznych bibliotek.
   Gdy skrypt się nie wczyta, zamiast sieci 3D widać obraz img/network.svg. */
(() => {
  const net = document.querySelector('.net');
  const canvas = document.createElement('canvas');
  const c = canvas.getContext && canvas.getContext('2d');
  if (!net || !c) return;
  canvas.setAttribute('aria-hidden', 'true');
  net.prepend(canvas);
  net.classList.add('live');

  const MINT = '161,229,208', AMBER = '224,172,107', WHITE = '233,255,247';
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const labels = [...net.querySelectorAll('span')];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // Powłoka: punkty równo rozłożone na kuli, jaśniejsze w skupiskach
  const shell = Array.from({ length: 1100 }, (_, i) => {
    const y = 1 - 2 * (i + .5) / 1100, r = Math.sqrt(1 - y * y), a = i * 2.39996;
    const x = r * Math.cos(a), z = r * Math.sin(a);
    const patch = Math.sin(x * 4 + 1) * Math.sin(y * 5) + Math.sin(z * 4 + x * 3);
    return { p: [x, y, z], v: patch > .35 ? 1 : .34, c: rnd() < .035 ? AMBER : MINT };
  });

  // Środek i cztery węzły, w tej samej kolejności co podpisy w HTML
  const hubs = [[0, 0, 0, .40, 90], [-.60, -.42, .22, .25, 46], [.48, -.58, .12, .25, 46], [.66, .22, .30, .25, 46], [-.44, .36, .36, .25, 46]]
    .map(([x, y, z, len, n]) => ({
      p: [x, y, z], len,
      rays: Array.from({ length: n }, () => {
        const u = 2 * rnd() - 1, a = rnd() * 6.283, s = Math.sqrt(1 - u * u), l = len * (.35 + .65 * rnd());
        return { p: [x + s * Math.cos(a) * l, y + u * l, z + s * Math.sin(a) * l], r: .7 + rnd() * 1.5, c: rnd() < .08 ? AMBER : MINT };
      })
    }));
  const links = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [2, 3], [3, 4], [4, 1]].map(([a, b], i) => {
    const A = hubs[a].p, B = hubs[b].p, k = a ? 1.45 : 1;
    const mid = A.map((v, j) => (v + B[j]) / 2 * k + (a ? 0 : [.12, -.1, .16][j]));
    return { A, B, mid, off: i * .37, back: i % 2, c: i % 3 === 1 ? AMBER : WHITE };
  });
  const curve = (l, t) => l.A.map((v, j) => (1 - t) ** 2 * v + 2 * t * (1 - t) * l.mid[j] + t * t * l.B[j]);

  let size = 0, dpr = 1, mx = 0, my = 0, tx = 0, ty = 0;
  const turn = (p, yaw, pitch) => {
    const x = p[0] * Math.cos(yaw) + p[2] * Math.sin(yaw), z = p[2] * Math.cos(yaw) - p[0] * Math.sin(yaw);
    const y = p[1] * Math.cos(pitch) - z * Math.sin(pitch), w = z * Math.cos(pitch) + p[1] * Math.sin(pitch);
    const f = 3.2 / (3.2 - w), R = size * .385;
    return [size / 2 + x * R * f, size / 2 + y * R * f, w];
  };
  const dot = (x, y, r, col, a) => { c.fillStyle = `rgba(${col},${a})`; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); };
  const glow = (x, y, r, col, a) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  };

  function draw(t) {
    mx += (tx - mx) * .05; my += (ty - my) * .05;
    const k = size / 800, yaw = .3 * Math.sin(t * .22) + mx * .45, pitch = .1 * Math.sin(t * .17) + my * .3;
    const at = p => turn(p, yaw, pitch);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, size, size);
    c.globalCompositeOperation = 'lighter';
    glow(size / 2, size / 2, size * .46, MINT, .13);
    for (const s of shell) {
      const [x, y, z] = turn(s.p, t * .07 + mx * .7, pitch + .35), d = (z + 1) / 2;
      dot(x, y, (.6 + d * 1.25) * Math.max(k, .62), s.c, s.v * (.1 + d * d * .75));
    }
    for (const l of links) {
      c.beginPath();
      for (let i = 0; i <= 26; i++) { const [x, y] = at(curve(l, i / 26)); i ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.strokeStyle = `rgba(${MINT},.5)`; c.lineWidth = 1.3; c.stroke();
      const h = (t * .16 + l.off) % 1.25;
      for (let i = 0; i < 12; i++) {
        const q = h - i * .013; if (q < 0 || q > 1) continue;
        const [x, y] = at(curve(l, l.back ? 1 - q : q));
        if (!i) glow(x, y, 20 * k + 4, l.c, .6);
        dot(x, y, (3.4 - i * .22) * Math.max(k, .6), l.c, 1 - i / 12);
      }
    }
    hubs.forEach((h, i) => {
      const [x, y] = at(h.p);
      c.lineWidth = 1;
      for (const r of h.rays) {
        const [a, b, z] = at(r.p), o = Math.min(1, .45 + (z + .6) * .45);
        c.strokeStyle = `rgba(${r.c},${o * .3})`; c.beginPath(); c.moveTo(x, y); c.lineTo(a, b); c.stroke();
        dot(a, b, r.r * Math.max(k, .6) * 1.25, r.c, o);
      }
      const breathe = 1 + .1 * Math.sin(t * 1.3 + i * 1.7);
      glow(x, y, (i ? 52 : 110) * k * breathe, MINT, .6);
      dot(x, y, (i ? 9 : 17) * Math.max(k, .6), WHITE, 1);
      labels[i].style.left = x + 'px'; labels[i].style.top = y + 'px';
    });
    c.globalCompositeOperation = 'source-over';
  }

  let frame = 0, seen = true, start = performance.now();
  const loop = now => { draw((now - start) / 1000 + 3); frame = requestAnimationFrame(loop); };
  const run = () => {
    cancelAnimationFrame(frame); frame = 0;
    if (!size) return;
    if (still.matches) { tx = ty = mx = my = 0; draw(3); } else if (seen) frame = requestAnimationFrame(loop);
  };
  const sized = new ResizeObserver(() => {
    size = net.clientWidth; dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = canvas.height = Math.round(size * dpr);
    draw((performance.now() - start) / 1000 + 3); run();
  });
  sized.observe(net);
  const visible = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; run(); });
  visible.observe(net);
  still.addEventListener('change', run);

  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  addEventListener('pointermove', e => {
    if (!fine.matches) return;
    tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1;
    const card = e.target.closest && e.target.closest('.card');
    if (card) {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--x', e.clientX - r.left + 'px');
      card.style.setProperty('--y', e.clientY - r.top + 'px');
    }
  }, { passive: true });
})();
