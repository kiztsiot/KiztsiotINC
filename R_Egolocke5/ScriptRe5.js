(() => {
  /* ── 1. Imágenes que aún no existen: mostrar el reemplazo ── */
  document.querySelectorAll('img[data-fallback]').forEach(img => {
    const showFallback = () => img.parentElement.classList.add('no-img');
    if (img.complete && img.naturalWidth === 0) showFallback();
    img.addEventListener('error', showFallback);
  });

  /* ── 2. Menú: flechas del teclado para moverse entre las tarjetas ── */
  const cards = [...document.querySelectorAll('.lp-card')];
  let idx = -1;                       // aún no hay tarjeta enfocada
  cards.forEach((c, i) => c.addEventListener('focus', () => { idx = i; }));
  document.addEventListener('keydown', e => {
    if (!cards.length) return;
    const a = document.activeElement;
    if (a !== document.body && !a.classList.contains('lp-card')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      cards[(idx + 1) % cards.length].focus({ preventScroll: true });
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      cards[(idx - 1 + cards.length) % cards.length].focus({ preventScroll: true });
    }
  });

  /* ── 3. Carrusel de noticias ── */
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const slides = [...document.querySelectorAll('.news-slide')];
  const dots = document.getElementById('newsDots');
  if (slides.length && dots) {
    let cur = 0, timer;

    slides.forEach((_, i) => {
      const d = document.createElement('button');
      d.type = 'button';
      d.className = 'news-dot' + (i === 0 ? ' active' : '');
      d.setAttribute('aria-label', 'Noticia ' + (i + 1));
      d.addEventListener('click', () => { go(i); restart(); });
      dots.appendChild(d);
    });

    function go(n) {
      slides[cur].classList.remove('active');
      dots.children[cur].classList.remove('active');
      cur = (n + slides.length) % slides.length;
      slides[cur].classList.add('active');
      dots.children[cur].classList.add('active');
    }
    function restart() {
      clearInterval(timer);
      if (!reduceMotion) timer = setInterval(() => go(cur + 1), 7000);
    }

    document.getElementById('newsPrev').addEventListener('click', () => { go(cur - 1); restart(); });
    document.getElementById('newsNext').addEventListener('click', () => { go(cur + 1); restart(); });

    const carousel = document.querySelector('.news-carousel');
    carousel.addEventListener('mouseenter', () => clearInterval(timer));
    carousel.addEventListener('mouseleave', restart);
    restart();
  }
})();
