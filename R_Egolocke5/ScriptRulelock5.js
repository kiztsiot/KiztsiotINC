(() => {
  const $ = id => document.getElementById(id);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Fondo: barras de glitch ── */
  const glitch = $('glitch');
  if (glitch) {
    const colors = ['#000', '#000', '#14000a', '#1a0010', '#ff4fa0', '#e0207a', '#ff7ab8'];
    for (let i = 0; i < 54; i++) {
      const bar = document.createElement('i');
      const w = 2 + Math.random() * Math.random() * 46;
      const top = Math.random() * 85;
      const h = Math.min(8 + Math.random() * Math.random() * 92, 100 - top);
      bar.style.cssText =
        `left:${(Math.random() * 100).toFixed(1)}%;top:${top.toFixed(1)}%;` +
        `width:${w.toFixed(0)}px;height:${h.toFixed(1)}%;` +
        `background:${colors[Math.floor(Math.random() * colors.length)]};` +
        `--o:${(0.25 + Math.random() * 0.65).toFixed(2)};` +
        `--d:${(2 + Math.random() * 6).toFixed(1)}s;--dl:-${(Math.random() * 6).toFixed(1)}s`;
      glitch.appendChild(bar);
    }
  }

  /* ── Qué ruleta es: nivel (data-nivel de la página) y gimnasio (?gym=) ──
        nivel 1, 2 o 3 → una ruleta por gimnasio; nivel 0 → ruleta Wipe (única) */
  const isWipe = document.body.dataset.nivel === '0';
  const nivel = ['1', '2', '3'].includes(document.body.dataset.nivel) ? document.body.dataset.nivel : '1';

  let gym, options, palette, levelLabel;
  if (isWipe) {
    gym = WIPE_GYM;
    options = WIPE.options;
    palette = WIPE.palette;
    levelLabel = 'Wipe';
  } else {
    const level = LEVELS[nivel];
    const gParam = parseInt(new URLSearchParams(location.search).get('gym'), 10);
    gym = GYMS.find(g => g.id === gParam) || GYMS[0];
    options = level.gyms[gym.id];
    palette = PALETTES[gym.id];
    levelLabel = `${nivel} · ${level.name}`;
  }
  $('chipLevel').textContent = levelLabel;
  $('chipGym').textContent = gym.label;
  $('currentGym').textContent = gym.short;
  $('rSub').textContent = isWipe
    ? 'Egolocke 5 // Ruleta Wipe'
    : `Egolocke 5 // Ruleta ${levelLabel} // ${gym.label}`;
  document.title = isWipe ? 'Egolocke 5 – Ruleta Wipe' : `Egolocke 5 – Ruleta ${nivel} · ${gym.label}`;

  /* ── Personaje elegido en la página de ruletas ── */
  const CHARS = {
    kizt: 'Kizt', jj: 'JJ', syns: 'Syns', genquill: 'Gen Quill',
  };
  try {
    const last = (JSON.parse(localStorage.getItem('ego5_ruletas')) || {}).last;
    if (last && CHARS[last]) {
      const chip = $('chipChar');
      const av = document.createElement('span');
      av.className = 'avatar';
      av.textContent = CHARS[last][0];
      const img = new Image();
      img.alt = '';
      img.addEventListener('load', () => { av.textContent = ''; av.appendChild(img); });
      img.src = `img/${last}.png`;
      chip.append(av, CHARS[last]);
      chip.hidden = false;
    }
  } catch (e) { /* sin almacenamiento */ }

  /* ── Rueda (canvas) ── */
  const SIZE = 360;
  const canvas = $('wheel');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = SIZE * dpr;
  canvas.height = SIZE * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  const CX = SIZE / 2, CY = SIZE / 2, R = CX - 2;

  let currentAngle = 0, rotating = false, animId = null;
  const segments = options.slice();
  const segColors = palette;

  function drawWheel(angleRad) {
    ctx.clearRect(0, 0, SIZE, SIZE);
    const n = segments.length;
    const slice = (2 * Math.PI) / n;

    for (let i = 0; i < n; i++) {
      const startA = angleRad + i * slice;
      const endA = startA + slice;
      const pair = segColors[i % segColors.length];

      const grad = ctx.createRadialGradient(CX, CY, 20, CX, CY, R);
      grad.addColorStop(0, pair[1]);
      grad.addColorStop(1, pair[0]);
      ctx.beginPath();
      ctx.moveTo(CX, CY);
      ctx.arc(CX, CY, R, startA, endA);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.save();
      ctx.translate(CX, CY);
      ctx.rotate(startA + slice / 2);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 4;
      const maxW = R - 48;
      const words = segments[i].split(' ');
      let fontSize = 12;
      ctx.font = `700 ${fontSize}px 'Chakra Petch', sans-serif`;
      while (ctx.measureText(segments[i]).width > maxW && fontSize > 7) {
        fontSize--;
        ctx.font = `700 ${fontSize}px 'Chakra Petch', sans-serif`;
      }
      if (ctx.measureText(segments[i]).width > maxW) {
        const mid = Math.ceil(words.length / 2);
        ctx.fillText(words.slice(0, mid).join(' '), R - 28, -7);
        ctx.fillText(words.slice(mid).join(' '), R - 28, 7);
      } else {
        ctx.fillText(segments[i], R - 28, 0);
      }
      ctx.restore();
    }

    const inner = ctx.createRadialGradient(CX, CY, R * 0.08, CX, CY, R * 0.18);
    inner.addColorStop(0, 'rgba(0,0,0,0.6)');
    inner.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.beginPath();
    ctx.arc(CX, CY, R * 0.20, 0, 2 * Math.PI);
    ctx.fillStyle = inner;
    ctx.fill();
  }

  /* ── Giro ── */
  function pickIndex(finalAngle, count) {
    const slice = (2 * Math.PI) / count;
    const norm = ((finalAngle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    let atTop = (3 * Math.PI / 2 - norm) % (2 * Math.PI);
    if (atTop < 0) atTop += 2 * Math.PI;
    return Math.floor(atTop / slice) % count;
  }

  function spin() {
    if (rotating) return;
    rotating = true;
    $('spinBtn').disabled = true;

    const count = segments.length;
    const spv = parseInt($('speed').value, 10);
    const spins = Math.floor(Math.random() * 6) + 6;
    const totalR = spins * 2 * Math.PI + Math.random() * 2 * Math.PI;
    const durationMs = reduceMotion ? 600 : 2200 + (7 - spv) * 450;

    const startAngle = currentAngle;
    const endAngle = startAngle + totalR;
    const startTime = performance.now();
    const easeOut = t => 1 - Math.pow(1 - t, 4);

    function frame(now) {
      const t = Math.min((now - startTime) / durationMs, 1);
      drawWheel(startAngle + totalR * easeOut(t));
      if (t < 1) {
        animId = requestAnimationFrame(frame);
      } else {
        currentAngle = endAngle;
        drawWheel(currentAngle);
        const idx = pickIndex(currentAngle, count);
        const el = $('currentResult');
        el.textContent = `✨ ${segments[idx]}`;
        el.classList.remove('celebrating');
        void el.offsetWidth;
        el.classList.add('celebrating');
        renderList(idx);
        rotating = false;
        $('spinBtn').disabled = false;
      }
    }
    animId = requestAnimationFrame(frame);
  }

  /* ── Lista de opciones ── */
  function renderList(highlight) {
    const list = $('optionsList');
    list.replaceChildren();
    segments.forEach((o, i) => {
      const p = document.createElement('p');
      p.textContent = `${i + 1}. ${o}`;
      if (i === highlight) p.classList.add('highlight');
      list.appendChild(p);
    });
  }

  /* ── Botones ── */
  $('spinBtn').addEventListener('click', spin);
  $('previewBtn').addEventListener('click', () => {
    const lw = $('listWrap');
    lw.hidden = !lw.hidden;
    $('previewBtn').setAttribute('aria-expanded', String(!lw.hidden));
    renderList(-1);
  });
  $('resetBtn').addEventListener('click', () => {
    if (animId) cancelAnimationFrame(animId);
    rotating = false;
    $('spinBtn').disabled = false;
    currentAngle = 0;
    drawWheel(0);
    $('currentResult').textContent = 'Listo para girar';
    $('currentResult').classList.remove('celebrating');
  });
  $('speed').addEventListener('input', function () { $('speedLabel').textContent = this.value; });

  /* ── Inicio ── */
  drawWheel(0);
  renderList(-1);
})();
