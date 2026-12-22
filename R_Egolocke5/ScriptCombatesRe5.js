(async () => {
  const $ = id => document.getElementById(id);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Fondo: cristales rotos que salen del foco de luz (arriba a la derecha) ── */
  const shards = $('shards');
  if (shards) {
    const W = window.innerWidth, H = window.innerHeight;
    const L = { x: 0.84, y: 0.20 };                  // posición del foco (fracción de la pantalla)
    const rnd = Math.random;
    for (let i = 0; i < 70; i++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.pow(rnd(), 1.4) * 1.0;         // más fragmentos cerca de la luz
      const x = L.x + Math.cos(a) * r * 0.95;
      const y = L.y + Math.sin(a) * r * 1.15;
      if (x < -0.04 || x > 1.04 || y < -0.04 || y > 1.04) continue;

      const size = 16 + Math.pow(rnd(), 2.3) * 190;  // casi todos pequeños, algunos grandes
      const w = size * (0.5 + rnd()), h = size * (0.5 + rnd());
      const pts = rnd() < 0.7
        ? [[0, rnd() * 100], [100, rnd() * 100], [rnd() * 100, rnd() < 0.5 ? 0 : 100]]
        : [[rnd() * 40, 0], [100, rnd() * 60], [60 + rnd() * 40, 100], [0, 40 + rnd() * 60]];
      const poly = pts.map(p => `${p[0].toFixed(0)}% ${p[1].toFixed(0)}%`).join(',');

      // el borde que mira al foco brilla en rojo; el resto es cristal oscuro
      const ang = Math.atan2((x - L.x) * W, -(y - L.y) * H) * 180 / Math.PI;
      const e = document.createElement('i');
      e.style.cssText =
        `left:${(x * 100).toFixed(1)}%;top:${(y * 100).toFixed(1)}%;` +
        `width:${w.toFixed(0)}px;height:${h.toFixed(0)}px;clip-path:polygon(${poly});` +
        `background:linear-gradient(${ang.toFixed(0)}deg,rgba(255,125,105,${(0.35 + rnd() * 0.4).toFixed(2)}) 0%,rgba(42,10,15,.93) 28%,rgba(6,3,5,.97) 100%);` +
        `opacity:${(0.55 + rnd() * 0.45).toFixed(2)};` +
        `--dx:${((rnd() - 0.5) * 22).toFixed(0)}px;--dy:${((rnd() - 0.5) * 22).toFixed(0)}px;` +
        `--d:${(18 + rnd() * 24).toFixed(0)}s;--dl:-${(rnd() * 20).toFixed(0)}s`;
      shards.appendChild(e);
    }
  }

  /* ── Conexión (Firebase o modo local, ver SyncRe5.js) ── */
  const be = await Ego5Sync.ready;

  /* ── Datos ── */
  // Imágenes en img/ (si falta alguna, se muestra la inicial del nombre)
  const CHARS = [
    { id: 'kizt',     name: 'Kizt',      img: 'img/kizt.png' },
    { id: 'jj',       name: 'JJ',        img: 'img/jj.png' },
    { id: 'syns',     name: 'Syns',      img: 'img/syns.png' },
    { id: 'genquill', name: 'Gen Quill', img: 'img/genquill.png' },
  ];
  const byId = Object.fromEntries(CHARS.map(c => [c.id, c]));

  const MOVES = {
    rock:     { icon: '✊',  name: 'Piedra', beats: 'scissors' },
    paper:    { icon: '✋',  name: 'Papel',  beats: 'rock' },
    scissors: { icon: '✌️', name: 'Tijera', beats: 'paper' },
  };

  const SLOT_KEYS = ['c1a', 'c1b', 'c2a', 'c2b'];
  const STALE_MS = 10 * 60 * 1000;      // una partida sin actividad 10 min se puede reemplazar
  const mPath = t => `combates/matches/${t}`;
  const dPath = t => `combates/draws/${t}`;

  // Los torneos se leen del HTML (data-date + texto de la fecha)
  const TOURNAMENTS = [...document.querySelectorAll('.tournament')].map(elm => ({
    n: elm.dataset.t,
    el: elm,
    iso: elm.dataset.date,
    label: elm.querySelector('.t-date').textContent.replace('Fecha', '').trim(),
  }));
  const tById = n => TOURNAMENTS.find(x => x.n === String(n));

  /* ── Utilidades ── */
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const randInt = n => (window.crypto && crypto.getRandomValues)
    ? crypto.getRandomValues(new Uint32Array(1))[0] % n
    : Math.floor(Math.random() * n);
  const randHex = bytes => Array.from({ length: bytes }, () => randInt(256).toString(16).padStart(2, '0')).join('');

  function avatar(ch) {
    const s = el('span', 'avatar', ch.name[0]);
    const img = new Image();
    img.alt = '';
    img.addEventListener('load', () => { s.textContent = ''; s.appendChild(img); });
    img.src = ch.img;                  // si falla, queda la inicial
    return s;
  }

  // SHA-256 (para que nadie vea la jugada del rival antes de tiempo: "commit-reveal")
  const sha = (() => {
    const K = [
      0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2,
    ];
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));
    const cache = new Map();
    return function sha256(msg) {
      if (cache.has(msg)) return cache.get(msg);
      const data = new TextEncoder().encode(msg);
      const len = data.length;
      const total = (((len + 9 + 63) >> 6) << 6);
      const buf = new Uint8Array(total);
      buf.set(data); buf[len] = 0x80;
      const dv = new DataView(buf.buffer);
      dv.setUint32(total - 8, Math.floor((len * 8) / 4294967296));
      dv.setUint32(total - 4, (len * 8) >>> 0);
      const H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
      const w = new Uint32Array(64);
      for (let off = 0; off < total; off += 64) {
        for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
        for (let i = 16; i < 64; i++) {
          const s0 = rotr(w[i-15], 7) ^ rotr(w[i-15], 18) ^ (w[i-15] >>> 3);
          const s1 = rotr(w[i-2], 17) ^ rotr(w[i-2], 19) ^ (w[i-2] >>> 10);
          w[i] = (w[i-16] + s0 + w[i-7] + s1) >>> 0;
        }
        let [a, b, c, d, e, f, g, h] = H;
        for (let i = 0; i < 64; i++) {
          const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
          const ch = (e & f) ^ (~e & g);
          const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
          const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
          const maj = (a & b) ^ (a & c) ^ (b & c);
          const t2 = (S0 + maj) >>> 0;
          h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
        }
        H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
        H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
      }
      const out = H.map(x => x.toString(16).padStart(8, '0')).join('');
      cache.set(msg, out);
      return out;
    };
  })();
  window.__sha256 = sha;               // solo para pruebas

  // Identidad de este jugador: una por pestaña (sessionStorage), así recargar no te saca de la partida
  const session = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* memoria */ } },
  };
  let uid = session.get('ego5_uid');
  if (!uid) { uid = randHex(8); session.set('ego5_uid', uid); }

  // Jugadas elegidas (en secreto hasta que ambos eligen), también sobreviven a recargar
  const pendingKey = (matchId, round) => `ego5_pend_${matchId}_${round}`;
  const savePending = (matchId, round, v) => session.set(pendingKey(matchId, round), JSON.stringify(v));
  const loadPending = (matchId, round) => { try { return JSON.parse(session.get(pendingKey(matchId, round))); } catch (e) { return null; } };

  /* ── Estado compartido ── */
  let matches = {};                    // combates/matches  { "1": {...}, "2": ... }
  let draws = {};                      // combates/draws    { "1": {...}, ... }
  let drawsLoaded = false;
  const shownDraw = {};                // para avisar solo cuando un combate cambia
  const resultShown = new Set();
  const drawing = new Set();
  const revealing = new Set();
  let panelState = 'idle';
  let tracked = null;                  // la partida en la que estoy ahora: { t, id }
  let notice = '';

  const isLive = m => !!m && (m.status === 'waiting' || m.status === 'playing') && (Date.now() - (m.updatedAt || 0) <= STALE_MS);
  const myIdx = m => (m && m.p1 && m.p1.uid === uid) ? 1 : (m && m.p2 && m.p2.uid === uid) ? 2 : 0;
  const myActiveT = () => (TOURNAMENTS.find(t => isLive(matches[t.n]) && myIdx(matches[t.n])) || {}).n || null;

  /* ── Reglas del juego (todo se calcula igual en todos los navegadores) ── */
  // Resultado de las rondas jugadas. Una jugada solo cuenta si coincide con su "commit" (sha256).
  function derive(m) {
    const rounds = [];
    const w = [0, 0, 0];
    for (let n = 1; ; n++) {
      const R = (m.rounds || {})[n];
      if (!R || !R.c1 || !R.c2 || !R.r1 || !R.r2) return { rounds, w1: w[1], w2: w[2], done: false, next: n };
      const ok = i => {
        const r = R['r' + i];
        return !!(r && MOVES[r.m] && sha(`${m.id}|${n}|${i}|${r.m}|${r.s}`) === R['c' + i]);
      };
      const ok1 = ok(1), ok2 = ok(2);
      let res = 0;
      if (ok1 && ok2) { if (R.r1.m !== R.r2.m) res = MOVES[R.r1.m].beats === R.r2.m ? 1 : 2; }
      else if (ok1) res = 1;
      else if (ok2) res = 2;
      rounds.push({ n, m1: ok1 ? R.r1.m : null, m2: ok2 ? R.r2.m : null, res });
      if (res) w[res]++;
      if (res && w[res] >= 2) return { rounds, w1: w[1], w2: w[2], done: true, winner: res, next: null };
    }
  }

  // Reparto: el ganador abre el Combate 1, el perdedor juega el Combate 2 y los otros 2 se reparten con la semilla
  function seeded(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function makeSlots(seed, winnerChar, loserChar) {
    const others = CHARS.map(c => c.id).filter(id => id !== winnerChar && id !== loserChar);
    const rnd = seeded(seed || 1);
    for (let i = others.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [others[i], others[j]] = [others[j], others[i]]; }
    return { c1a: winnerChar, c1b: others[0], c2a: loserChar, c2b: others[1] };
  }

  /* ── Cuenta atrás de cada torneo ── */
  const today = new Date(); today.setHours(0, 0, 0, 0);
  TOURNAMENTS.forEach(t => {
    const days = Math.round((new Date(t.iso + 'T00:00:00') - today) / 864e5);
    t.el.querySelector('.t-count').textContent =
      days > 0 ? `Faltan ${days} día${days === 1 ? '' : 's'}` : days === 0 ? '¡Es hoy!' : 'Finalizado';
  });

  /* ── Pintar los combates 1 y 2 (en vivo, para todos) ── */
  function renderDraws() {
    TOURNAMENTS.forEach(t => {
      const d = draws[t.n] || null;
      t.el.classList.toggle('is-drawn', !!d);
      SLOT_KEYS.forEach(k => {
        const cell = t.el.querySelector(`[data-slot="${k}"]`);
        cell.replaceChildren();
        if (d && d.slots && byId[d.slots[k]]) {
          const ch = byId[d.slots[k]];
          cell.append(avatar(ch), el('span', '', ch.name));
        } else {
          cell.textContent = '—';
        }
      });
      const id = d ? d.matchId : null;
      if (drawsLoaded && id && shownDraw[t.n] !== id && !reduceMotion) {
        t.el.querySelectorAll('.combat').forEach((c, i) => { if (i < 2) { c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); } });
      }
      shownDraw[t.n] = id;
    });
  }

  /* ── Lista "en vivo" ── */
  function tState(t) {
    const m = matches[t], d = draws[t];
    if (isLive(m)) return { kind: m.status === 'waiting' ? 'waiting' : 'playing', m, d };
    return { kind: d ? 'done' : 'free', m, d };
  }

  function renderLive() {
    const ul = $('liveList');
    ul.replaceChildren();
    TOURNAMENTS.forEach(t => {
      const s = tState(t.n);
      const row = el('li', 'live-row' + (myIdx(s.m) && isLive(s.m) ? ' mine' : ''));
      row.append(el('span', 'lv-t'));
      row.firstChild.append(el('b', '', 'T' + t.n), t.label);

      let label, detail = '';
      if (s.kind === 'waiting') {
        label = 'Esperando rival';
        detail = `${byId[s.m.p1.char].name} espera a alguien para jugar`;
      } else if (s.kind === 'playing') {
        const st = derive(s.m);
        label = 'En juego';
        detail = `${byId[s.m.p1.char].name} vs ${byId[s.m.p2.char].name} · ${st.w1}–${st.w2}`;
      } else if (s.kind === 'done') {
        label = 'Sorteado';
        const d = s.d;
        detail = `${byId[d.winner].name} ganó ${d.score} a ${byId[d.loser].name}`;
      } else {
        label = 'Libre';
        detail = 'Nadie ha sorteado este torneo todavía';
      }
      row.append(el('span', 'lv-state ' + s.kind, label), el('span', 'lv-detail', detail));
      ul.appendChild(row);
    });
  }

  /* ── Panel del sorteo ── */
  const panel = $('drawPanel');
  const setState = s => { panelState = s; panel.dataset.state = s; };
  function setNotice(text) { notice = text; $('notice').textContent = text; }

  function chipChar(node, label, ch) {
    node.replaceChildren(el('b', '', label), avatar(ch), el('span', '', ch.name));
  }

  function renderWait(t, m) {
    $('waitTournament').textContent = `${t} · ${tById(t).label}`;
    chipChar($('waitChar'), 'Tú', byId[m.p1.char]);
  }

  const resText = (r, idx) => r.res === 0 ? 'Empate' : r.res === idx ? 'Ganas' : 'Pierdes';
  const iconOf = (r, i) => (r['m' + i] ? MOVES[r['m' + i]].icon : '⚠️');

  function setHands(you, rival, shake) {
    const hy = $('handYou'), hr = $('handRival');
    hy.textContent = you; hr.textContent = rival;
    hy.classList.toggle('shake', !!shake); hr.classList.toggle('shake', !!shake);
  }

  function renderPlay(t, m, st) {
    const idx = myIdx(m), oidx = 3 - idx;
    const me = byId[m['p' + idx].char], opp = byId[m['p' + oidx].char];
    $('playTournament').textContent = `${t} · ${tById(t).label}`;
    chipChar($('playChar'), 'Tú', me);
    chipChar($('playRival'), 'Rival', opp);
    $('rivalLabel').textContent = opp.name.toUpperCase();
    $('handRivalLabel').textContent = opp.name;
    $('scoreYou').textContent = idx === 1 ? st.w1 : st.w2;
    $('scoreRival').textContent = idx === 1 ? st.w2 : st.w1;

    const log = $('roundLog');
    log.replaceChildren();
    st.rounds.forEach(r => log.appendChild(el('li', '',
      `Ronda ${r.n}: ${iconOf(r, idx)} vs ${iconOf(r, oidx)} — ${resText(r, idx)}`)));

    const R = (m.rounds || {})[st.next] || {};
    const myC = R['c' + idx], opC = R['c' + oidx];
    const btns = [...document.querySelectorAll('.hand-btn')];
    let you = '❔', rival = '❔', msg;
    if (myC) {
      const pend = loadPending(m.id, st.next);
      you = pend && MOVES[pend.m] ? MOVES[pend.m].icon : '🔒';
      rival = opC ? '🔒' : '❔';
      msg = opC ? 'Revelando jugadas…' : 'Jugada enviada. Esperando a tu rival…';
      btns.forEach(b => { b.disabled = true; });
    } else {
      const last = st.rounds[st.rounds.length - 1];
      if (last) {
        you = iconOf(last, idx); rival = iconOf(last, oidx);
        msg = (last.res === 0 ? 'Empate, se repite la ronda.' : last.res === idx ? '¡Ganaste la ronda!' : `${opp.name} gana la ronda.`) + ' Elige tu jugada.';
      } else {
        msg = 'Elige: piedra, papel o tijera.';
      }
      if (opC) msg += ' Tu rival ya eligió.';
      btns.forEach(b => { b.disabled = false; });
    }
    setHands(you, rival, false);
    $('roundMsg').textContent = msg;
  }

  // Elegir jugada: se publica solo su "commit" (hash); la jugada real se revela cuando ambos eligieron
  function chooseMove(move) {
    const t = myActiveT();
    if (!t) return;
    const m = matches[t];
    if (m.status !== 'playing') return;
    const st = derive(m);
    if (st.done) return;
    const idx = myIdx(m);
    const R = (m.rounds || {})[st.next] || {};
    if (R['c' + idx]) return;
    const salt = randHex(8);
    savePending(m.id, st.next, { m: move, s: salt });
    be.update(mPath(t), {
      [`rounds/${st.next}/c${idx}`]: sha(`${m.id}|${st.next}|${idx}|${move}|${salt}`),
      updatedAt: Date.now(),
    });
    setHands(MOVES[move].icon, '❔', true);
    $('roundMsg').textContent = 'Jugada enviada…';
    document.querySelectorAll('.hand-btn').forEach(b => { b.disabled = true; });
  }

  function autoReveal(t, m, st) {
    const idx = myIdx(m), oidx = 3 - idx;
    const R = (m.rounds || {})[st.next];
    if (!R || !R['c' + idx] || !R['c' + oidx] || R['r' + idx]) return;
    const key = `${m.id}_${st.next}_${idx}`;
    if (revealing.has(key)) return;
    const pend = loadPending(m.id, st.next);
    if (!pend) return;
    revealing.add(key);
    be.update(mPath(t), { [`rounds/${st.next}/r${idx}`]: { m: pend.m, s: pend.s }, updatedAt: Date.now() });
    // si por mala conexión no se guardó, se reintenta
    setTimeout(() => { revealing.delete(key); reconcile(); }, 2500);
  }

  // La partida terminó: se guarda el reparto para que todos lo vean (cada jugador escribe lo mismo; solo cuenta una vez)
  function ensureDraw(t, m, st) {
    if (drawing.has(m.id)) return;
    drawing.add(m.id);
    const winnerChar = m['p' + st.winner].char, loserChar = m['p' + (3 - st.winner)].char;
    const draw = {
      matchId: m.id, winner: winnerChar, loser: loserChar,
      score: `${Math.max(st.w1, st.w2)}-${Math.min(st.w1, st.w2)}`,
      slots: makeSlots(m.seed, winnerChar, loserChar), at: Date.now(),
    };
    be.transaction(dPath(t), cur => (cur && cur.matchId === m.id) ? undefined : draw)
      .then(() => be.transaction(mPath(t), cur =>
        (cur && cur.id === m.id && cur.status !== 'done') ? { ...cur, status: 'done', updatedAt: Date.now() } : undefined));
  }

  function showResult(t, m, st) {
    const idx = myIdx(m);
    const iWon = st.winner === idx;
    const winnerChar = m['p' + st.winner].char, loserChar = m['p' + (3 - st.winner)].char;
    const slots = makeSlots(m.seed, winnerChar, loserChar);
    const myCh = byId[m['p' + idx].char];

    const banner = $('resultBanner');
    banner.className = 'result-banner ' + (iWon ? 'win' : 'lose');
    banner.textContent = iWon
      ? `¡Ganaste el sorteo! ${myCh.name} abre el Combate 1.`
      : `Perdiste el sorteo. ${myCh.name} juega el Combate 2.`;

    const list = $('resultList');
    list.replaceChildren();
    [['Combate 1', 'c1'], ['Combate 2', 'c2']].forEach(([label, p]) => {
      const a = byId[slots[p + 'a']], b = byId[slots[p + 'b']];
      const li = el('li');
      const who = x => { const s = el('span', 'who'); s.append(avatar(x), el('span', '', x.name)); return s; };
      li.append(el('span', 'lbl', label), who(a), el('span', 'vs', 'VS'), who(b));
      list.appendChild(li);
    });
    $('seeTournament').setAttribute('href', '#torneo-' + t);
    $('seeTournament').textContent = `Ver el Torneo ${t}`;
    setState('result');
  }

  /* ── Coordinador: se ejecuta cada vez que cambia algo en la base de datos ── */
  function reconcile() {
    renderLive();
    renderDraws();

    const t = myActiveT();
    if (t) {
      const m = matches[t];
      tracked = { t, id: m.id };
      if (m.status === 'waiting') {
        setState('wait');
        renderWait(t, m);
      } else {
        const st = derive(m);
        if (st.done) {
          if (!resultShown.has(m.id)) { resultShown.add(m.id); showResult(t, m, st); }
          ensureDraw(t, m, st);
        } else {
          setState('play');
          renderPlay(t, m, st);
          autoReveal(t, m, st);
        }
      }
      return;
    }

    // ya no estoy en ninguna partida activa
    if (panelState === 'wait' || panelState === 'play') {
      const m = tracked && matches[tracked.t];
      if (m && m.id === tracked.id && m.status === 'done' && !resultShown.has(m.id)) {
        resultShown.add(m.id);
        showResult(tracked.t, m, derive(m));
      } else if (!m || m.id !== tracked.id || m.status !== 'done') {
        setState('idle');
        setNotice('La partida se canceló o terminó por inactividad.');
      }
    }
  }

  /* ── Crear / unirse a una partida ── */
  async function joinMatch(t, charId) {
    let outcome = null;
    await be.transaction(mPath(t), cur => {
      const now = Date.now();
      if (!isLive(cur)) {
        outcome = 'created';
        return { id: randHex(6), status: 'waiting', seed: randInt(2147483647) + 1, createdAt: now, updatedAt: now, p1: { uid, char: charId } };
      }
      if (cur.status === 'waiting') {
        if (cur.p1.uid === uid) { outcome = 'created'; return { ...cur, p1: { uid, char: charId }, updatedAt: now }; }
        if (cur.p1.char === charId) { outcome = 'taken'; return undefined; }
        outcome = 'joined';
        return { ...cur, status: 'playing', p2: { uid, char: charId }, updatedAt: now };
      }
      outcome = (cur.p1.uid === uid || (cur.p2 && cur.p2.uid === uid)) ? 'rejoined' : 'busy';
      return undefined;
    });
    return outcome;
  }

  function leaveMatch() {
    const t = myActiveT();
    if (!t) return Promise.resolve();
    return be.transaction(mPath(t), cur =>
      (cur && (cur.status === 'waiting' || cur.status === 'playing') && myIdx(cur))
        ? { ...cur, status: 'cancelled', updatedAt: Date.now() } : undefined);
  }

  $('cancelWait').addEventListener('click', () => { leaveMatch(); });
  $('cancelPlay').addEventListener('click', () => {
    if (confirm('¿Abandonar la partida? Se cancelará para los dos.')) leaveMatch();
  });
  document.querySelectorAll('.hand-btn').forEach(b => b.addEventListener('click', () => chooseMove(b.dataset.move)));

  /* ── EVENTO: 1) torneo  2) personaje ── */
  const ev = $('event'), evOpts = $('eventOpts');
  let sel = { t: null }, lastFocus = null;

  function openEvent() {
    sel = { t: null };
    lastFocus = document.activeElement;
    setNotice('');
    ev.hidden = false;
    document.body.classList.add('modal-open');
    stepTournament();
  }
  function closeEvent() {
    ev.hidden = true;
    document.body.classList.remove('modal-open');
    if (lastFocus && lastFocus.isConnected && lastFocus.focus) lastFocus.focus();
  }
  const focusFirst = () => { const f = evOpts.querySelector('button:not(:disabled)'); if (f) f.focus(); };

  function stepTournament(message) {
    $('eventStep').textContent = '// Evento 1/2';
    $('eventTitle').textContent = '¿Para qué torneo es?';
    $('eventText').textContent = message || '';
    $('eventText').classList.toggle('err', !!message);
    $('eventBack').hidden = true;
    evOpts.className = 'event-opts opts-t';
    evOpts.replaceChildren();
    TOURNAMENTS.forEach(t => {
      const s = tState(t.n);
      const b = el('button', 'opt opt-t');
      b.type = 'button';
      b.append(el('span', 'o-num', 'T' + t.n), el('span', 'o-name', 'Torneo ' + t.n), el('span', 'o-date', t.label));
      const text = { free: 'Libre', waiting: 'Hay alguien esperando rival', playing: 'En juego ahora', done: 'Ya sorteado · jugar de nuevo lo reemplaza' }[s.kind];
      b.append(el('span', 'o-state ' + s.kind, text));
      if (s.kind === 'playing') b.disabled = true;
      b.addEventListener('click', () => { sel.t = t.n; stepCharacter(); });
      evOpts.appendChild(b);
    });
    focusFirst();
  }

  function stepCharacter(message) {
    const s = tState(sel.t);
    const taken = s.kind === 'waiting' ? s.m.p1.char : null;
    $('eventStep').textContent = '// Evento 2/2';
    $('eventTitle').textContent = 'Elige tu personaje';
    $('eventText').textContent = message ||
      (taken ? `Te vas a unir a la partida de ${byId[taken].name}. Elige un personaje distinto.`
             : 'Tú esperarás a que otra persona se una. La partida empieza sola cuando llegue.');
    $('eventText').classList.toggle('err', !!message);
    $('eventBack').hidden = false;
    evOpts.className = 'event-opts opts-c';
    evOpts.replaceChildren();
    CHARS.forEach(ch => {
      const b = el('button', 'opt opt-c');
      b.type = 'button';
      b.setAttribute('aria-label', ch.name);
      const av = avatar(ch);
      av.classList.add('lg');
      b.append(av, el('span', 'o-name', ch.name));
      if (taken === ch.id) { b.disabled = true; b.append(el('span', 'o-taken', 'Ocupado')); }
      b.addEventListener('click', () => pickCharacter(ch.id));
      evOpts.appendChild(b);
    });
    focusFirst();
  }

  async function pickCharacter(charId) {
    const result = await joinMatch(sel.t, charId);
    if (result === 'taken') { stepCharacter('Ese personaje ya lo eligió tu rival. Elige otro.'); return; }
    if (result === 'busy')  { stepTournament('Ya hay una partida en juego en ese torneo.'); return; }
    closeEvent();
    reconcile();
  }

  $('startEvent').addEventListener('click', openEvent);
  $('redo').addEventListener('click', () => { setState('idle'); openEvent(); });
  $('eventClose').addEventListener('click', closeEvent);
  $('eventBackBtn').addEventListener('click', () => stepTournament());
  ev.addEventListener('click', e => { if (e.target === ev) closeEvent(); });
  document.addEventListener('keydown', e => {
    if (ev.hidden) return;
    if (e.key === 'Escape') { closeEvent(); return; }
    if (e.key === 'Tab') {             // el foco se queda dentro de la ventana
      const f = [...ev.querySelectorAll('button:not(:disabled)')].filter(b => !b.hidden && b.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ── Conexión visible ── */
  const conn = $('conn'), note = $('connNote');
  if (be.mode === 'local') {
    conn.dataset.ok = 'local';
    conn.textContent = '● Modo local';
    note.textContent = be.fellBack
      ? 'No se pudo conectar con Firebase. Solo se sincroniza entre pestañas de este navegador.'
      : 'Sin Firebase configurado: solo se sincroniza entre pestañas de este navegador (mira LEEME_TIEMPO_REAL.txt).';
  }
  be.onConnection(ok => {
    if (be.mode !== 'firebase') return;
    conn.dataset.ok = ok ? '1' : '0';
    conn.textContent = ok ? '● En línea' : '● Sin conexión';
  });

  /* ── Escuchar la base de datos en tiempo real ── */
  be.on('combates/matches', v => { matches = v || {}; reconcile(); });
  be.on('combates/draws', v => { draws = v || {}; reconcile(); drawsLoaded = true; });

  // Las partidas "viejas" dejan de contar con el tiempo aunque nadie escriba nada
  setInterval(reconcile, 30000);
})();
