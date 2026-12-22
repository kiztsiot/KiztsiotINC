(() => {
  const $ = id => document.getElementById(id);

  /* ── Fondo: barras de glitch (igual que en el home) ── */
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

  /* ── Datos ──
     GYMS / WIPE_GYM vienen de DataRulelock5.js y TASKS de DataTareasRe5.js */
  // Imágenes en img/ (si falta alguna, se muestra la inicial del nombre)
  const CHARS = [
    { id: 'kizt',     name: 'Kizt',      img: 'img/kizt.png' },
    { id: 'jj',       name: 'JJ',        img: 'img/jj.png' },
    { id: 'syns',     name: 'Syns',      img: 'img/syns.png' },
    { id: 'genquill', name: 'Gen Quill', img: 'img/genquill.png' },
  ];
  const byId = Object.fromEntries(CHARS.map(c => [c.id, c]));
  const gymById = id => GYMS.find(g => g.id === id);
  const WIPE_PAGE = 'Rulelock5Wipe.html';

  // Qué parte de las tareas hay que completar para llenar cada parte de la barra
  // (1/3 → parte 1, 2/3 → parte 2, todas → parte 3). Cámbialo si quieres otros cortes.
  const UNLOCK_AT = [1 / 3, 2 / 3, 1];

  const STORE_KEY = 'ego5_ruletas';
  const store = {
    get() { try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) { return {}; } },
    set(v) { try { localStorage.setItem(STORE_KEY, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } },
  };
  // { last: 'kizt', lastGym: 3, tasks: { kizt: { "3": [0, 2, 5] } } }
  const data = store.get();
  data.tasks = data.tasks || {};
  Object.keys(data.tasks).forEach(k => { if (Array.isArray(data.tasks[k])) data.tasks[k] = {}; }); // formato anterior (sin gimnasios)

  const savedFor = (charId, gymId) => ((data.tasks[charId] || {})[gymId] || []);

  /* ── Utilidades ── */
  const pad = n => String(n).padStart(2, '0');
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  function avatar(ch) {
    const s = el('span', 'avatar', ch.name[0]);
    const img = new Image();
    img.alt = '';
    img.addEventListener('load', () => { s.textContent = ''; s.appendChild(img); });
    img.src = ch.img;                  // si falla, queda la inicial
    return s;
  }

  /* ── Estado ── */
  const main = $('main');
  const fills = [...document.querySelectorAll('.fill')];
  const tiers = [...document.querySelectorAll('.tier')];
  let current = null;                  // personaje elegido
  let gym = null;                      // id del gimnasio elegido
  let taskEls = [], checks = [], thresholds = [1, 1, 1];
  let prevUnlocked = [false, false, false];

  const doneCount = () => checks.filter(c => c.checked).length;

  /* ── Tareas del gimnasio ── */
  function renderTasks() {
    const list = (typeof TASKS !== 'undefined' && TASKS[gym]) || [];
    const ul = $('taskList');
    ul.replaceChildren();
    taskEls = []; checks = [];

    list.forEach((t, i) => {
      const li = el('li', 'task');
      const label = el('label');
      const input = el('input', 'task-check');
      input.type = 'checkbox';
      const box = el('span', 'box');
      box.setAttribute('aria-hidden', 'true');
      const text = el('span', 'task-text');
      text.append(el('b', '', t.title));
      if (t.desc) text.append(el('small', '', t.desc));
      label.append(input, box, el('span', 'task-num', pad(i + 1)), text);
      li.append(label);
      ul.append(li);

      input.addEventListener('change', () => {
        li.classList.toggle('done', input.checked);
        persist();
        renderProgress(true);
      });
      taskEls.push(li); checks.push(input);
    });

    const saved = new Set(savedFor(current, gym));
    checks.forEach((c, i) => { c.checked = saved.has(i); taskEls[i].classList.toggle('done', c.checked); });

    const total = list.length;
    thresholds = UNLOCK_AT.map(f => Math.max(1, Math.ceil(total * f)));
    $('countTotal').textContent = total;
    $('hint').textContent = total
      ? `Marca tareas para llenar la barra. Parte 1: ${thresholds[0]} tareas · Parte 2: ${thresholds[1]} tareas · ` +
        `Parte 3: ${thresholds[2] === total ? 'todas' : thresholds[2]} (${total}).`
      : 'Este gimnasio todavía no tiene tareas.';
  }

  function renderProgress(announce) {
    const done = doneCount();
    $('countDone').textContent = done;

    const unlocked = thresholds.map(t => done >= t && checks.length > 0);
    thresholds.forEach((hi, i) => {
      const lo = i ? thresholds[i - 1] : 0;
      const frac = Math.min(1, Math.max(0, (done - lo) / ((hi - lo) || 1)));
      fills[i].style.width = (frac * 100).toFixed(1) + '%';

      const tier = tiers[i];
      tier.classList.toggle('is-locked', !unlocked[i]);
      tier.classList.toggle('is-unlocked', unlocked[i]);
      tier.setAttribute('aria-disabled', String(!unlocked[i]));
      if (unlocked[i]) {
        tier.setAttribute('href', `${tier.dataset.href}?gym=${gym}`);
        tier.removeAttribute('tabindex');
        tier.querySelector('.tier-state').textContent = '✕ Girar ruleta';
      } else {
        tier.removeAttribute('href');
        const left = hi - done;
        tier.querySelector('.tier-state').textContent = `Bloqueada · faltan ${left} tarea${left === 1 ? '' : 's'}`;
      }
      if (announce && unlocked[i] && !prevUnlocked[i]) {
        tier.classList.remove('just-unlocked');
        void tier.offsetWidth;
        tier.classList.add('just-unlocked');
        $('announce').textContent = `¡Ruleta ${i + 1} desbloqueada!`;
      }
    });
    prevUnlocked = unlocked;
  }

  function persist() {
    if (!current || !gym) return;
    data.tasks[current] = data.tasks[current] || {};
    data.tasks[current][gym] = checks.map((c, i) => (c.checked ? i : -1)).filter(i => i >= 0);
    store.set(data);
  }

  $('resetTasks').addEventListener('click', () => {
    if (!doneCount() || !confirm('¿Reiniciar las tareas de este gimnasio para este personaje?')) return;
    checks.forEach((c, i) => { c.checked = false; taskEls[i].classList.remove('done'); });
    persist();
    renderProgress(false);
  });

  /* ── Pintar todo cuando ya hay personaje y gimnasio ── */
  function refresh() {
    if (!current || !gym) return;
    const ch = byId[current], g = gymById(gym);
    $('who').replaceChildren(avatar(ch), el('span', '', ch.name));
    $('whoGym').textContent = g.label;
    $('tasksTitle').textContent = `// Tareas · ${g.label}`;
    renderTasks();
    prevUnlocked = thresholds.map(t => doneCount() >= t && checks.length > 0);  // no avisar de lo ya desbloqueado
    renderProgress(false);
  }

  /* ── EVENTO: 1) personaje  2) gimnasio ── */
  const ev = $('event'), opts = $('eventOpts');
  let flow = null, lastFocus = null;     // flow = { steps: ['char','gym'], i: 0, forced: true }

  function buildChars() {
    $('eventTitle').textContent = 'Elige tu personaje';
    $('eventText').textContent = flow.forced
      ? 'Para entrar a las ruletas tienes que escoger con quién juegas. Tu progreso de tareas se guarda por personaje y por gimnasio.'
      : 'Elige otro personaje para ver su progreso de tareas.';
    opts.className = 'event-opts';
    opts.replaceChildren();
    CHARS.forEach(ch => {
      const b = el('button', 'opt');
      b.type = 'button';
      b.setAttribute('aria-label', ch.name);
      const av = avatar(ch);
      av.classList.add('lg');
      b.append(av, el('span', 'o-name', ch.name));
      if (data.last === ch.id) b.append(el('span', 'o-last', 'Último'));
      b.addEventListener('click', () => { current = ch.id; data.last = ch.id; store.set(data); nextStep(); });
      opts.appendChild(b);
    });
  }

  function buildGyms() {
    $('eventTitle').textContent = 'Elige el gimnasio';
    $('eventText').textContent = 'Cada gimnasio tiene sus propias tareas y sus propias ruletas.';
    opts.className = 'event-opts opts-g';
    opts.replaceChildren();

    GYMS.forEach((g, idx) => {
      const total = ((typeof TASKS !== 'undefined' && TASKS[g.id]) || []).length;
      const done = Math.min(savedFor(current, g.id).length, total);
      const b = el('button', 'opt opt-g' + (total && done >= total ? ' is-full' : ''));
      b.type = 'button';
      b.append(
        el('span', 'g-num', pad(idx + 1)),
        el('span', 'g-name', g.label),
        el('span', 'g-prog', total ? `${done} / ${total} tareas` : 'Sin tareas'),
      );
      if (data.lastGym === g.id) b.append(el('span', 'g-last', 'Último'));
      b.addEventListener('click', () => { gym = g.id; data.lastGym = g.id; store.set(data); nextStep(); });
      opts.appendChild(b);
    });

    // Wipe: ruleta única, sin tareas → va directo a la ruleta
    const w = el('button', 'opt opt-g is-wipe');
    w.type = 'button';
    w.append(el('span', 'g-num', 'Wipe'), el('span', 'g-name', WIPE_GYM.label), el('span', 'g-prog', 'Sin tareas · ir a la ruleta'));
    w.addEventListener('click', () => { location.href = WIPE_PAGE; });
    opts.appendChild(w);
  }

  function showStep() {
    const step = flow.steps[flow.i];
    $('eventStep').textContent = flow.steps.length > 1 ? `// Evento ${flow.i + 1}/${flow.steps.length}` : '// Evento';
    $('eventClose').hidden = flow.forced;
    $('eventBack').hidden = !(step === 'gym' && flow.i > 0);
    if (step === 'char') buildChars(); else buildGyms();
    const f = opts.querySelector('button');
    if (f) f.focus();
  }

  function nextStep() {
    flow.i++;
    if (flow.i < flow.steps.length) { showStep(); return; }
    closeModal();
    refresh();
    const back = (lastFocus && lastFocus !== document.body && lastFocus.isConnected) ? lastFocus : $('changeChar');
    back.focus();
  }

  function openEvent(steps, forced) {
    flow = { steps, i: 0, forced };
    lastFocus = document.activeElement;
    main.inert = true;
    ev.hidden = false;
    document.body.classList.add('modal-open');
    showStep();
  }

  function closeModal() {
    ev.hidden = true;
    document.body.classList.remove('modal-open');
    main.inert = false;
  }
  function cancelEvent() {              // solo cuando no es obligatorio
    closeModal();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  $('changeChar').addEventListener('click', () => openEvent(['char'], false));
  $('changeGym').addEventListener('click', () => openEvent(['gym'], false));
  $('eventClose').addEventListener('click', cancelEvent);
  $('eventBackBtn').addEventListener('click', () => { flow.i = 0; showStep(); });

  // Al entrar NO se puede cerrar el evento; solo al cambiar personaje o gimnasio después.
  ev.addEventListener('click', e => { if (e.target === ev && !flow.forced) cancelEvent(); });
  document.addEventListener('keydown', e => {
    if (ev.hidden) return;
    if (e.key === 'Escape' && !flow.forced) { cancelEvent(); return; }
    if (e.key === 'Tab') {             // el foco se queda dentro de la ventana
      const f = [...ev.querySelectorAll('button')].filter(b => !b.hidden && b.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // Ruletas bloqueadas: el enlace no hace nada
  tiers.forEach(t => t.addEventListener('click', e => { if (t.classList.contains('is-locked')) e.preventDefault(); }));

  /* ── Inicio: el evento (personaje → gimnasio) sale siempre al entrar ── */
  renderProgress(false);
  openEvent(['char', 'gym'], true);
})();
