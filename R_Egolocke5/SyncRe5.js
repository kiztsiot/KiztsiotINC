/* =============================================
   EGOLOCKE 5 — SINCRONIZACIÓN EN TIEMPO REAL

   Para jugar en línea (varias personas / dispositivos) pega aquí la URL de tu
   Firebase Realtime Database. Mira LEEME_TIEMPO_REAL.txt para los pasos.

   Si lo dejas vacío, la página funciona en MODO LOCAL: solo se sincroniza entre
   pestañas del mismo navegador (sirve para probar con dos pestañas).
   ============================================= */

const FIREBASE_DATABASE_URL = '';   // ej: 'https://mi-proyecto-default-rtdb.firebaseio.com'

(() => {
  const ROOT = 'ego5';
  const FIREBASE_VERSION = '10.12.2';

  /* ── Modo local (localStorage + evento "storage" entre pestañas) ── */
  function localBackend() {
    const KEY = 'ego5_local_db';
    const listeners = new Set();
    const parts = p => p.split('/').filter(Boolean);
    const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
    const write = db => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* sin almacenamiento */ } };
    const getAt = (db, path) => parts(path).reduce((o, k) => (o && typeof o === 'object') ? o[k] : undefined, db);
    const setAt = (db, path, val) => {
      const ps = parts(path);
      let o = db;
      for (let i = 0; i < ps.length - 1; i++) {
        if (typeof o[ps[i]] !== 'object' || o[ps[i]] === null) o[ps[i]] = {};
        o = o[ps[i]];
      }
      if (val === null || val === undefined) delete o[ps[ps.length - 1]];
      else o[ps[ps.length - 1]] = val;
    };
    const full = p => ROOT + '/' + p;
    // las escrituras se hacen de una en una entre pestañas, para que no se pisen
    const locked = fn => (navigator.locks && navigator.locks.request)
      ? navigator.locks.request('ego5_local_db', fn)
      : Promise.resolve().then(fn);
    const notify = () => {
      const db = read();
      listeners.forEach(l => {
        const v = getAt(db, l.path);
        const s = JSON.stringify(v === undefined ? null : v);
        if (s !== l.last) { l.last = s; l.cb(v === undefined ? null : JSON.parse(s)); }
      });
    };
    window.addEventListener('storage', e => { if (e.key === KEY) notify(); });

    return {
      mode: 'local',
      async get(p) { const v = getAt(read(), full(p)); return v === undefined ? null : v; },
      async set(p, v) { await locked(() => { const db = read(); setAt(db, full(p), v); write(db); }); notify(); },
      async update(p, obj) {
        await locked(() => {
          const db = read();
          Object.keys(obj).forEach(k => setAt(db, full(p) + '/' + k, obj[k]));
          write(db);
        });
        notify();
      },
      async remove(p) { await locked(() => { const db = read(); setAt(db, full(p), null); write(db); }); notify(); },
      async transaction(p, fn) {
        const r = await locked(() => {
          const db = read();
          const cur = getAt(db, full(p));
          const res = fn(cur === undefined ? null : JSON.parse(JSON.stringify(cur)));
          if (res === undefined) return { committed: false, value: cur === undefined ? null : cur };
          setAt(db, full(p), res); write(db);
          return { committed: true, value: res };
        });
        if (r.committed) notify();
        return r;
      },
      on(p, cb) {
        const l = { path: full(p), cb, last: undefined };
        listeners.add(l);
        Promise.resolve().then(() => {
          if (!listeners.has(l)) return;
          const v = getAt(read(), l.path);
          l.last = JSON.stringify(v === undefined ? null : v);
          cb(v === undefined ? null : JSON.parse(l.last));
        });
        return () => listeners.delete(l);
      },
      onConnection(cb) { cb(true); return () => {}; },
    };
  }

  /* ── Firebase Realtime Database ── */
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = () => reject(new Error('No se pudo cargar ' + src));
      document.head.appendChild(s);
    });
  }

  async function firebaseBackend(url) {
    const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/`;
    await loadScript(base + 'firebase-app-compat.js');
    await loadScript(base + 'firebase-database-compat.js');
    const app = firebase.initializeApp({ databaseURL: url });
    const db = firebase.database(app);
    const ref = p => db.ref(ROOT + '/' + p);
    return {
      mode: 'firebase',
      get: p => ref(p).once('value').then(s => s.val()),
      set: (p, v) => ref(p).set(v),
      update: (p, o) => ref(p).update(o),
      remove: p => ref(p).remove(),
      transaction: (p, fn) => ref(p)
        .transaction(cur => fn(cur === undefined ? null : cur))
        .then(r => ({ committed: r.committed, value: r.snapshot.val() })),
      on(p, cb) {
        const r = ref(p);
        const h = r.on('value', s => cb(s.val()));
        return () => r.off('value', h);
      },
      onConnection(cb) {
        const r = db.ref('.info/connected');
        const h = r.on('value', s => cb(!!s.val()));
        return () => r.off('value', h);
      },
    };
  }

  const withTimeout = (promise, ms) => Promise.race([
    promise,
    new Promise((_, rej) => setTimeout(() => rej(new Error('Tiempo de espera agotado')), ms)),
  ]);

  window.Ego5Sync = {
    ready: (async () => {
      if (FIREBASE_DATABASE_URL) {
        try {
          const be = await withTimeout(firebaseBackend(FIREBASE_DATABASE_URL), 10000);
          return be;
        } catch (err) {
          console.warn('[Egolocke 5] No se pudo conectar con Firebase, uso el modo local.', err);
          const be = localBackend();
          be.fellBack = true;
          return be;
        }
      }
      return localBackend();
    })(),
  };
})();
