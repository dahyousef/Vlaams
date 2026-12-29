/* Les enregistrements du cours, joués à la place de la voix de l'appareil là où il y en a un.
   NL.audio est celui des bips de l'interface, et « enregistrement » est, dans speech.js, la voix
   de l'apprenant : ceci est NL.recordings, et il n'a rien à voir avec eux.

   Sans NL_CONFIG.recordings === true (index.html le pose, artifact.html jamais), has() est
   toujours faux et rien n'est jamais demandé au réseau : say parle sur l'appareil, comme avant.
   La clé d'un enregistrement est le texte exact que la page remet à say, noms par défaut remplis
   (« Ik heet Tom. ») : un autre nom, un mot de l'apprenant, un texte absent de la table, c'est la
   voix de l'appareil. Aucune normalisation, aucune ligne de plus : la table est celle de
   audio/index.json. */
NL.recordings = (function () {
  'use strict';
  const WAIT_MS = 1200;      // sans « playing » plus tôt, la voix de l'appareil prend le relais
  const MEMORY = 50;         // les derniers enregistrements joués, gardés en mémoire

  const on = () => !!(window.NL_CONFIG && window.NL_CONFIG.recordings === true);

  let table = null, loading = null, el = null, cur = null, last = null, pending = null;
  const mem = [];            // { text, bytes, source }, le plus récent à la fin
  const fns = [];            // les écouteurs de last() : listen(fn)
  const tell = () => { fns.slice().forEach(f => { try { f(); } catch (e) {} }); };

  /* ---------------- la table ---------------- */
  function adopt(ix) {
    if (!ix || ix.version !== 1 || !Array.isArray(ix.packs)) throw new Error('index');
    const t = new Map();
    ix.packs.forEach(p => p.recordings.forEach(r => {
      if (!t.has(r[0])) t.set(r[0], { file: p.file, offset: r[1], length: r[2], size: p.bytes });
    }));
    table = t;
    return true;
  }
  /* L'index n'est lu qu'ici ; tant qu'il n'est pas arrivé, ou s'il échoue, la voix de l'appareil parle. */
  function load() {
    if (!on() || typeof fetch !== 'function') return Promise.resolve(false);
    if (!loading) {
      loading = Promise.resolve()
        .then(() => fetch('audio/index.json', { cache: 'no-store' }))
        .then(r => { if (!r.ok) throw new Error('status'); return r.json(); })
        .then(adopt)
        .catch(fromKept);
    }
    return loading;
  }
  /* Le réseau a échoué : la table gardée par NL.packs, si elle existe ; la prochaine load() demandera de nouveau le réseau. */
  function fromKept() {
    loading = null;
    if (!NL.packs) return false;
    return Promise.resolve(NL.packs.index()).then(ix => (ix ? adopt(ix) : false)).catch(() => false);
  }
  const canPlay = () => typeof Audio === 'function' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function';
  const has = text => on() && !!table && canPlay() && typeof text === 'string' && table.has(text);

  /* ---------------- les octets : mémoire, puis (tâche 6) le paquet gardé, puis une plage du paquet ---------------- */
  /* Un texte n'occupe qu'une place : deux say du même texte avant l'arrivée des octets le remettent à la fin. */
  function remember(text, bytes, source) {
    const i = mem.findIndex(m => m.text === text);
    if (i >= 0) mem.splice(i, 1);
    mem.push({ text, bytes, source });
    if (mem.length > MEMORY) mem.shift();
    return { bytes, source };
  }
  /* Le paquet gardé (NL.packs, Cache Storage). Rend Promise<Uint8Array | null>, et ne rejette jamais : null passe à la plage. */
  function fromStore(text, opts) {
    try {
      if (!NL.packs) return Promise.resolve(null);
      return Promise.resolve(NL.packs.stored(text)).then(b => b || null, () => null);
    } catch (e) { return Promise.resolve(null); }
  }

  function fromRange(text) {
    const e = table.get(text);
    return fetch('audio/' + e.file, { headers: { Range: 'bytes=' + e.offset + '-' + (e.offset + e.length - 1) }, cache: 'no-store' })
      .then(r => {
        if (r.status !== 200 && r.status !== 206) throw new Error('status');
        return r.arrayBuffer().then(buf => {
          const all = new Uint8Array(buf);
          if (r.status === 206) {
            if (all.length !== e.length) throw new Error('length');
            return { bytes: all, source: 'range' };
          }
          if (all.length !== e.size) throw new Error('size');
          return { bytes: all.slice(e.offset, e.offset + e.length), source: 'whole' };
        });
      });
  }
  function bytesFor(text, opts) {
    // la plage du docteur passe la mémoire et le paquet gardé, et ce qu'elle rend remplace l'entrée en mémoire
    if (opts && opts.range) return fromRange(text).then(r => remember(text, r.bytes, r.source));
    const m = mem.find(x => x.text === text);
    if (m) return Promise.resolve(remember(text, m.bytes, m.source));
    return fromStore(text, opts).then(b => (b ? remember(text, b, 'stored') : fromRange(text).then(r => remember(text, r.bytes, r.source))));
  }

  /* ---------------- l'élément, un seul pour la page ---------------- */
  const setRate = (a, r) => {
    a.defaultPlaybackRate = r; a.playbackRate = r;
    a.preservesPitch = true; a.webkitPreservesPitch = true;
  };
  /* Un jeu d'événements pour tous les sons : celui de l'enregistrement en cours seulement compte. */
  function element() {
    if (el) return el;
    el = new Audio();
    el.addEventListener('playing', () => {
      const p = cur;
      if (!p || p.dead) { el.pause(); return; }       // arrivé après coup : plus rien ne doit sonner
      if (el.src !== p.url) return;                   // l'amorce silencieuse, ou une source plus ancienne
      clearTimeout(p.timer);
      setRate(el, p.rate);
      if (!p.started) { p.started = true; pending = null; last = { text: p.text, source: p.source, ms: Date.now() - p.t0 }; tell(); }
    });
    el.addEventListener('ended', () => {
      const p = cur;
      if (!p || p.dead || el.src !== p.url) return;
      release(p);
      p.end();
    });
    el.addEventListener('error', () => {
      const p = cur;
      if (p && !p.dead && el.src === p.url) p.giveUp();
    });
    return el;
  }
  function release(p) {
    p.dead = true;
    clearTimeout(p.timer);
    if (p.url) { try { URL.revokeObjectURL(p.url); } catch (e) {} p.url = null; }
  }
  function kill(p) {
    release(p);
    try { if (el) el.pause(); } catch (e) {}
  }

  /* ---------------- jouer, s'arrêter ---------------- */
  /* say a déjà fait stop() : aucun son plus ancien ne vit. fallback(opts) est la voix de l'appareil, appelée
     au plus une fois, avec le onend de l'appelant, qui ne part donc qu'une fois, de l'un ou l'autre son. */
  function play(text, opts, fallback) {
    opts = opts || {};
    const a = element();
    const p = cur = { text, t0: Date.now(), rate: opts.rate || 1, dead: false, started: false, url: null, source: null, timer: null };
    p.end = () => { if (opts.onend) opts.onend(); };
    p.giveUp = () => {
      if (p.dead) return;
      kill(p);
      const started = note(text, 'device', null, p.t0);
      fallback(Object.assign({}, opts, { onend: p.end }), started);
    };
    p.timer = setTimeout(p.giveUp, WAIT_MS);
    bytesFor(text, opts).then(r => {
      if (p.dead) return;                              // un say plus récent est passé devant
      p.source = r.source;
      try {
        p.url = URL.createObjectURL(new Blob([r.bytes], { type: 'audio/mpeg' }));
        a.src = p.url;
        setRate(a, p.rate);                            // après src : le navigateur remet le débit à zéro
        const pr = a.play();
        if (pr && pr.catch) pr.catch(() => p.giveUp());
      } catch (e) { p.giveUp(); }
    }, () => p.giveUp());
    return true;
  }
  function stop() {
    pending = null;                                     // le « start » d'un énoncé annulé ne compte plus
    if (cur) { kill(cur); cur = null; }
  }
  /* Ce que le docteur lit : le dernier son, d'où il est venu, après combien de ms depuis le say (since, le now de
     l'appel par défaut). ms null : le son n'a pas encore démarré ; la voix de l'appareil rend alors la fonction à
     poser sur le « start » de son énoncé, qui compte le temps une fois, et seulement si ce son est encore le dernier. */
  function note(text, source, ms, since) {
    if (!on()) return null;
    const e = last = { text, source, ms };
    pending = null;
    if (ms !== null) { tell(); return null; }
    pending = e;
    tell();
    const t0 = since === undefined ? Date.now() : since;
    return () => { if (pending === e) { pending = null; e.ms = Date.now() - t0; tell(); } };
  }

  /* ---------------- l'amorce : le premier toucher libère l'élément et la voix ---------------- */
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function silentWav() {
    const b = new Uint8Array(60), v = new DataView(b.buffer);
    const tag = (at, s) => { for (let i = 0; i < 4; i++) b[at + i] = s.charCodeAt(i); };
    tag(0, 'RIFF'); v.setUint32(4, 52, true); tag(8, 'WAVE'); tag(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    tag(36, 'data'); v.setUint32(40, 16, true);                // puis 8 échantillons à zéro
    let s = '';
    for (let i = 0; i < b.length; i += 3) {
      const n = (b[i] << 16) | (b[i + 1] << 8) | b[i + 2];
      s += B64[n >> 18] + B64[(n >> 12) & 63] + B64[(n >> 6) & 63] + B64[n & 63];
    }
    return 'data:audio/wav;base64,' + s;
  }
  function prime() {
    if (!on() || (cur && !cur.dead)) return;
    try {
      if (typeof Audio === 'function') {
        const a = element();
        a.src = silentWav();
        const pr = a.play();
        if (pr && pr.catch) pr.catch(() => {});
      }
    } catch (e) {}
    try {
      if (typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance === 'function') {
        const u = new SpeechSynthesisUtterance(' ');
        u.volume = 0;
        speechSynthesis.speak(u);
      }
    } catch (e) {}
  }
  function primeOnce() {
    document.removeEventListener('click', primeOnce, true);
    document.removeEventListener('keydown', primeOnce, true);
    prime();
  }
  if (on() && typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('click', primeOnce, true);
    document.addEventListener('keydown', primeOnce, true);
  }

  /* fn() est appelée, sans argument, à chaque changement de last() ; rend la fonction qui l'arrête. Aucune scrutation. */
  function listen(fn) { fns.push(fn); return () => { const i = fns.indexOf(fn); if (i >= 0) fns.splice(i, 1); }; }

  return { on, load, has, play, stop, prime, note, listen, last: () => last && { text: last.text, source: last.source, ms: last.ms }, WAIT_MS };
})();
