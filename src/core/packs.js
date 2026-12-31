/* Les paquets d'enregistrements, gardés sur l'appareil pour jouer hors ligne (D82).
   Ils vivent dans Cache Storage, sous le seul nom « vlaams-audio » : aucune clé de stockage, aucun champ d'un
   enregistrement, pas d'IndexedDB. sw.js ne répond à rien sous audio/, et ne touche pas à ce cache.

   Sans NL_CONFIG.recordings === true, ou sans Cache Storage, start() ne fait rien : rien n'est demandé ni gardé, et les
   enregistrements se jouent par plage tant qu'on est en ligne (recordings.js). Un paquet n'est gardé qu'entier, de la
   longueur et du SHA-256 que audio/index.json donne ; un paquet qui échoue n'est pas gardé et arrête la file jusqu'au
   prochain chargement ou au prochain événement « online ». */
NL.packs = (function () {
  'use strict';
  const NAME = 'vlaams-audio';
  const INDEX = 'audio/index.json';

  let idx = null;                    // l'index connu : celui du réseau, sinon celui qui est gardé
  let have = new Set();              // les fichiers que l'index nomme et que le cache tient
  let running = null, bound = false, asked = false, persistedNow = null;
  const fns = [];

  const on = () => !!(NL.recordings && NL.recordings.on());
  const store = () => (window.caches && typeof window.caches.open === 'function' ? window.caches : null);
  /* La condition que pose start(), et celle que lit le docteur : le drapeau et Cache Storage. */
  const canKeep = () => !!(on() && store());
  const online = () => !(typeof navigator !== 'undefined' && navigator.onLine === false);
  const tell = () => { fns.slice().forEach(f => { try { f(); } catch (e) {} }); };
  const open = () => store().open(NAME);
  const valid = ix => !!ix && ix.version === 1 && Array.isArray(ix.packs) &&
    ix.packs.every(p => p && typeof p.file === 'string' && typeof p.bytes === 'number' && Array.isArray(p.recordings));

  /* L'index gardé, ou null. */
  const readKept = c => c.match(INDEX).then(r => (r ? r.json() : null)).then(ix => (valid(ix) ? ix : null), () => null);
  function index() {
    if (idx) return Promise.resolve(idx);
    if (!store()) return Promise.resolve(null);
    return open().then(readKept).catch(() => null);
  }

  /* Adopter un index, jeter les paquets qu'il ne nomme plus, compter ceux que le cache tient. */
  function adopt(c, ix) {
    idx = ix;
    const named = new Set(ix.packs.map(p => p.file));
    return c.keys().then(ks => {
      have = new Set();
      return Promise.all(ks.map(k => {
        const m = /(?:^|\/)audio\/([^\/?#]+\.pack)(?:[?#]|$)/.exec(k.url);
        if (!m) return null;
        if (named.has(m[1])) { have.add(m[1]); return null; }
        return c.delete('audio/' + m[1]);
      }));
    }).then(tell);
  }

  /* Les paquets à chercher : d'abord ceux des unités d'une séance commencée maintenant, demandées à compose() comme
     l'écran d'accueil le fait ; puis ceux sans unité ; puis les autres unités, dans l'ordre du cours. */
  function order(ix) {
    const wanted = {};
    try {
      const c = NL.srs.compose('vandaag');
      c.due.concat(c.fresh).forEach(it => { wanted[it.unit] = true; });
    } catch (e) {}
    const n = id => { const u = NL.content.unit(id); return u ? u.n : 1e9; };
    const byUnit = (a, b) => n(a.unit) - n(b.unit);
    const first = [], none = [], rest = [];
    ix.packs.forEach(p => (p.unit === null ? none : wanted[p.unit] ? first : rest).push(p));
    return first.sort(byUnit).concat(none, rest.sort(byUnit));
  }

  /* Le SHA-256 en hexadécimal, ou null là où crypto.subtle n'existe pas (la longueur seule est alors vérifiée). */
  function sha(buf) {
    const s = window.crypto && window.crypto.subtle;
    if (!s || typeof s.digest !== 'function') return Promise.resolve(null);
    return s.digest('SHA-256', buf).then(h => Array.prototype.map.call(new Uint8Array(h), b => (b < 16 ? '0' : '') + b.toString(16)).join(''));
  }
  function fetchPack(c, p) {
    return fetch('audio/' + p.file, { cache: 'no-store' })
      .then(r => { if (r.status !== 200) throw new Error('status'); return r.arrayBuffer(); })
      .then(buf => {
        if (buf.byteLength !== p.bytes) throw new Error('length');
        return sha(buf).then(h => {
          if (h !== null && h !== String(p.sha256).toLowerCase()) throw new Error('sha256');
          return c.put('audio/' + p.file, new Response(buf, { headers: { 'content-type': 'application/octet-stream' } }));
        });
      });
  }
  /* Les entrées audio/ de tout autre cache sortent : un ancien worker les y a mises. */
  function clean() {
    return window.caches.keys().then(names => Promise.all(names.filter(k => k !== NAME).map(k =>
      window.caches.open(k).then(c => c.keys().then(ks => Promise.all(ks.filter(x => /(?:^|\/)audio\//.test(x.url)).map(x => c.delete(x.url)))))
    ))).catch(() => {});
  }

  /* L'index du réseau, gardé ; puis les paquets manquants, un à un. Un échec arrête la file (la promesse échoue). */
  function refresh(c) {
    return fetch(INDEX, { cache: 'no-store' })
      .then(r => { if (!r.ok) throw new Error('status'); return r.json(); })
      .then(ix => {
        if (!valid(ix)) throw new Error('index');
        return c.put(INDEX, new Response(JSON.stringify(ix), { headers: { 'content-type': 'application/json' } })).then(() => adopt(c, ix));
      })
      .then(() => { NL.recordings.load(); })
      .then(() => {
        const todo = order(idx).filter(p => !have.has(p.file));
        const next = () => {
          const p = todo.shift();
          if (!p) return null;
          return fetchPack(c, p).then(() => { have.add(p.file); return clean(); }).then(tell).then(next);
        };
        return next();
      });
  }
  function run() {
    if (running) return running;
    running = Promise.resolve().then(() => {
      if (!on() || !store()) return null;
      return open().then(c => readKept(c).then(ix => (ix ? adopt(c, ix) : null)).then(() => (online() ? refresh(c) : null)));
    }).then(() => { running = null; }, () => { running = null; });
    return running;
  }

  /* Une seule demande par chargement, et seulement si le navigateur ne garde pas déjà le stockage. */
  function persist() {
    const s = typeof navigator !== 'undefined' && navigator.storage;
    if (!s || typeof s.persisted !== 'function') return Promise.resolve();
    return Promise.resolve().then(() => s.persisted()).then(v => {
      persistedNow = !!v;
      if (!v && !asked && typeof s.persist === 'function') { asked = true; return s.persist().then(g => { persistedNow = !!g; }); }
      return null;
    }).catch(() => {}).then(tell);
  }

  function start() {
    try {
      if (!canKeep()) return Promise.resolve();
      if (!bound) { bound = true; window.addEventListener('online', run); }
      return Promise.all([persist(), run()]).then(() => {});
    } catch (e) { return Promise.resolve(); }
  }

  /* Les octets d'un enregistrement gardé, ou null : jamais un rejet, le lecteur passe alors à la plage. */
  function stored(text) {
    try {
      if (!on() || !store()) return Promise.resolve(null);
      return index().then(ix => {
        if (!ix) return null;
        let hit = null;
        ix.packs.some(p => p.recordings.some(r => { if (r[0] === text) { hit = { p, r }; return true; } return false; }));
        if (!hit) return null;
        return open().then(c => c.match('audio/' + hit.p.file)).then(res => (res ? res.arrayBuffer() : null)).then(buf => {
          if (!buf || buf.byteLength !== hit.p.bytes) return null;
          return new Uint8Array(buf.slice(hit.r[1], hit.r[1] + hit.r[2]));
        });
      }).catch(() => null);
    } catch (e) { return Promise.resolve(null); }
  }

  function count() {
    let kept = 0, total = 0;
    if (idx) idx.packs.forEach(p => { total += p.recordings.length; if (have.has(p.file)) kept += p.recordings.length; });
    return { stored: kept, total };
  }
  function listen(fn) {
    fns.push(fn);
    return () => { const i = fns.indexOf(fn); if (i >= 0) fns.splice(i, 1); };
  }

  return { start, stored, index, count, persisted: () => persistedNow, listen, canKeep, NAME };
})();
