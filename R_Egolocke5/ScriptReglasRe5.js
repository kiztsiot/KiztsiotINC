(() => {
  /* ── Fondo: franjas horizontales de interferencia (como el póster) ── */
  const glitch = document.getElementById('glitch');
  if (glitch) {
    const tints = ['rgba(255,255,255,.16)', 'rgba(255,255,255,.08)', 'rgba(0,30,40,.22)', 'rgba(0,30,40,.14)', 'rgba(159,252,244,.22)'];
    const add = (css, o, dx) => {
      const e = document.createElement('i');
      e.style.cssText = css +
        `--o:${o.toFixed(2)};--dx:${dx.toFixed(0)}px;` +
        `--d:${(3 + Math.random() * 7).toFixed(1)}s;--dl:-${(Math.random() * 7).toFixed(1)}s`;
      glitch.appendChild(e);
    };
    for (let i = 0; i < 22; i++) {
      const h = 3 + Math.random() * Math.random() * 70;
      const w = 30 + Math.random() * 70;
      add(`top:${(Math.random() * 100).toFixed(1)}%;left:${(Math.random() * (100 - w)).toFixed(1)}%;` +
          `width:${w.toFixed(1)}%;height:${h.toFixed(0)}px;` +
          `background:${tints[Math.floor(Math.random() * tints.length)]};`,
          0.35 + Math.random() * 0.65, (Math.random() - 0.5) * 24);
    }
    for (let i = 0; i < 6; i++) {        // pequeños bloques rojos (Team Rocket)
      const w = 3 + Math.random() * 10;
      add(`top:${(Math.random() * 100).toFixed(1)}%;left:${(Math.random() * (100 - w)).toFixed(1)}%;` +
          `width:${w.toFixed(1)}%;height:${(5 + Math.random() * 14).toFixed(0)}px;background:rgba(229,18,43,.6);`,
          0.3 + Math.random() * 0.4, (Math.random() - 0.5) * 16);
    }
  }

  /* ── Marca en el menú la sección que se está leyendo ── */
  const tiles = [...document.querySelectorAll('.sec-tile')];
  if ('IntersectionObserver' in window && tiles.length) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        tiles.forEach(t => t.classList.toggle('is-active', t.dataset.sec === e.target.id));
      });
    }, { rootMargin: '-35% 0px -55% 0px' });
    document.querySelectorAll('.rule-section').forEach(s => io.observe(s));
  }
})();
