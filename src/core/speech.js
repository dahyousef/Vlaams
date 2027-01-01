/* Speech in both directions, degrading honestly when the browser cannot help. */
NL.speech = (function () {
  'use strict';
  const { norm, words, diffWords, ratio } = NL.util;

  /* Words a recogniser may drop without changing what you said. Negation
     (niet, geen, nooit) and place words are deliberately absent — losing those
     inverts the sentence. */
  const FUNCTION_WORDS = new Set(['de', 'het', 'een', 'ik', 'je', 'jij', 'ge', 'gij', 'u',
    'hij', 'zij', 'ze', 'wij', 'we', 'er', 'en', 'in', 'op', 'aan', 'te', 'van', 'met',
    'voor', 'bij', 'naar', 'dat', 'dit', 'is', 'om', 'zo', 'ook', 'wel', 'eens', 'hè', 'al']);

  /* ---------------- out: text to speech ---------------- */
  let voices = [], pool = [], chosen = null, localPick = null, quality = 'none';

  /* Windows ships two generations of Dutch voices side by side: the old local
     ones (Bart) and the neural ones rendered server-side (Dena, Arnaud, marked
     "Natural" or "Online"). The neural ones are worth having, but they go silent
     without a connection — so the best local voice is kept as the understudy. */
  const natural = v => /natural|neural|online/i.test(v.name || '');
  const rank = (a, b) => (natural(b) - natural(a)) || ((b.localService ? 0 : 1) - (a.localService ? 0 : 1));

  function scan() {
    if (!('speechSynthesis' in window)) return;
    voices = speechSynthesis.getVoices() || [];
    const be = voices.filter(v => /^nl[-_]BE/i.test(v.lang));
    const nl = voices.filter(v => /^nl/i.test(v.lang));
    pool = (be.length ? be : nl).slice().sort(rank);
    quality = be.length ? 'be' : nl.length ? 'nl' : (voices.length ? 'none' : 'unknown');
    chosen = pool[0] || null;
    localPick = pool.filter(v => v.localService)[0] || null;
  }

  /* Hors ligne, une voix neuronale ne rend rien du tout : on bascule sur la voix
     locale plutôt que de laisser l'exercice muet. */
  function voiceNow() {
    const off = typeof navigator !== 'undefined' && navigator.onLine === false;
    if (off && chosen && !chosen.localService && localPick) return localPick;
    return chosen;
  }
  if ('speechSynthesis' in window) {
    scan();
    speechSynthesis.addEventListener('voiceschanged', scan);
  }

  const canSpeak = () => 'speechSynthesis' in window;
  /* noteKey et titleKey : l'avis sur la voix de l'appareil, deux clés de NL.t. Sur une page qui joue ses enregistrements
     (NL.recordings.on()), cette voix ne lit plus que ce qui n'en a pas : les clés finissent alors par Rec. */
  const voiceInfo = () => {
    const rec = NL.recordings && NL.recordings.on() ? 'Rec' : '';
    return {
      quality,                                // 'be' | 'nl' | 'none' | 'unknown'
      name: voiceNow() ? voiceNow().name : null,
      lang: voiceNow() ? voiceNow().lang : null,
      noteKey: (quality === 'be' ? 'voiceNoteBe'
        : quality === 'nl' ? 'voiceNoteNl'
          : 'voiceNoteNone') + rec,
      titleKey: (quality === 'nl' ? 'voiceNorthTitle' : 'voiceNoneTitle') + rec
    };
  };

  let lastSpoken = 0;
  /* The device's voice: the body say had before the recordings, plus one line: `started` is the listener for the
     utterance's start that NL.recordings hands out when its flag is on (null otherwise: no listener is set). */
  function sayOnDevice(text, opts, started) {
    if (!canSpeak() || !text) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text));
      const v = voiceNow();
      u.lang = quality === 'be' ? 'nl-BE' : 'nl-NL';
      if (v) u.voice = v;
      u.rate = opts.rate || 1;
      u.pitch = 1;
      if (opts.onend) u.onend = opts.onend;
      if (started) u.onstart = started;
      lastSpoken = Date.now();
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  /* A recording (NL.recordings, loaded after this file) wins when there is one for this exact text and
     the caller did not ask for the device (opts.device); the device's voice is its fallback. A page
     loaded without that file, or without the flag, speaks as it always did. */
  function say(text, opts) {
    opts = opts || {};
    if (!text) return;
    const rec = NL.recordings;
    if (rec && !opts.device && rec.has(text)) {
      stop();
      rec.play(text, opts, (o, started) => sayOnDevice(text, o, started));
      return;
    }
    let started = null;
    if (rec) { rec.stop(); started = rec.note(text, 'device', null); }
    sayOnDevice(text, opts, started);
  }
  const stop = () => {
    try { speechSynthesis.cancel(); } catch (e) {}
    if (NL.recordings) NL.recordings.stop();
  };

  /* ---------------- in: speech recognition ---------------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;

  const UA = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
  /* Opera defines webkitSpeechRecognition but ships no service behind it: calls
     fail silently or report a network error, which would otherwise be reported to
     the user as "check your connection". Treat it as having none. */
  const OPERA = /OPR\/|Opera/i.test(UA);

  /* Même mensonge sur iPhone : Apple n'active la reconnaissance que dans Safari
     lui-même. Chrome, Edge et Firefox y sont Safari déguisé — ils exposent
     webkitSpeechRecognition et répondent « service-not-allowed ». Sans ça, l'app
     promettrait un micro qui ne répond jamais. */
  const IOS = /iPad|iPhone|iPod/.test(UA) ||
    (/Macintosh/.test(UA) && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1);
  const IOS_SHELL = IOS && /CriOS|EdgiOS|FxiOS|OPiOS|OPT\//.test(UA);
  /* L'app installée sur l'écran d'accueil d'un iPhone : on ne sait pas si iOS y reconnaît la parole (WebKit 225298).
     Elle essaie donc ; « service-not-allowed » y veut dire « pas de service », et le reste de la visite s'en passe. */
  let serviceMissing = false;
  /* Pourquoi il n'y a pas de service : l'interface n'explique pas iOS comme Opera. */
  const noService = () => OPERA ? 'opera' : IOS_SHELL || serviceMissing ? 'ios' : null;

  function browserName() {
    if (OPERA) return 'Opera';
    if (/CriOS/.test(UA)) return 'Chrome (iPhone)';
    if (/EdgiOS/.test(UA)) return 'Edge (iPhone)';
    if (/FxiOS/.test(UA)) return 'Firefox (iPhone)';
    if (/Edg\//.test(UA)) return 'Edge';
    if (/Firefox\//.test(UA)) return 'Firefox';
    if (/Chrome\//.test(UA)) return 'Chrome';
    if (/Safari\//.test(UA)) return 'Safari';
    return NL.t.browserYours;
  }

  /* La clé du texte « pas de reconnaissance » : Opera et un navigateur sans l'API disent la leur, un iPhone la sienne, et l'app
     installée d'un iPhone n'est ni Chrome ni Edge (NL.util.installedKey). */
  const noRecogniserKey = () => noService() === 'ios' ? NL.util.installedKey('micNoBrowserIOS') : 'micNoBrowser';

  const canListen = () => !!SR && !noService() && navigator.onLine !== false;
  const listenBlocked = () => (!SR || noService()) ? 'browser' : navigator.onLine === false ? 'offline' : null;

  /* Un refus du micro se retient : sans ça, le docteur audio annonce « la
     reconnaissance fonctionne » juste après que le navigateur l'a refusée. Une
     écoute ou un enregistrement réussi l'efface. */
  let refused = false;
  const micRefused = () => refused;

  let active = null, finishActive = null;
  function listen(opts) {
    opts = opts || {};
    if (!SR) { opts.onerror && opts.onerror('browser'); return null; }
    abort();
    let r;
    try { r = new SR(); } catch (e) { opts.onerror && opts.onerror('browser'); return null; }
    r.lang = 'nl-BE';
    r.interimResults = true;
    r.maxAlternatives = 5;
    r.continuous = false;

    /* Safari sur iPhone ne marque jamais un résultat final : ce qu'il a entendu n'arrive
       qu'en provisoire. Le dernier provisoire est gardé, et noté si rien de final ne vient. */
    let finalText = '', alts = [], partial = '', ended = false;
    r.onresult = e => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) {
          finalText += res[0].transcript + ' ';
          for (let k = 0; k < res.length; k++) alts.push(res[k].transcript);
        } else {
          interim += res[0].transcript + ' ';
        }
      }
      if (interim.trim()) { partial = interim.trim(); opts.onpartial && opts.onpartial(partial); }
    };
    r.onerror = e => {
      if (e.error === 'service-not-allowed' && IOS && NL.util.installed()) serviceMissing = true;
      const kind = serviceMissing ? 'browser' : e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'denied'
        : e.error === 'no-speech' ? 'silence'
          : e.error === 'network' ? 'network' : e.error || 'error';
      active = null;
      if (kind === 'denied') refused = true;
      opts.onerror && opts.onerror(kind);
    };
    const end = () => {
      if (ended) return;
      ended = true;
      if (active === r) { active = null; finishActive = null; }
      const text = finalText.trim() || partial;
      if (text) refused = false;
      opts.onend && opts.onend(text, finalText.trim() ? alts : partial ? [partial] : alts);
    };
    r.onend = end;

    try { r.start(); active = r; finishActive = end; } catch (e) { opts.onerror && opts.onerror('error'); return null; }
    return r;
  }
  function abort() { if (active) { try { active.abort(); } catch (e) {} active = null; finishActive = null; } }
  /* Toucher le micro pendant l'écoute : on finit, et ce qui a été entendu est noté. stop() le
     rend, abort() le jetait. Safari sur iPhone n'arrête souvent pas de lui-même : c'est ce
     toucher qui finit l'écoute. S'il ne répond pas à stop(), la fin arrive quand même. Faux
     s'il n'y avait rien à finir. */
  function finish() {
    const r = active, end = finishActive;
    if (!r) return false;
    try { r.stop(); } catch (e) {}
    if (active === r) setTimeout(() => { if (active === r) { abort(); end(); } }, 1500);
    return true;
  }

  /* ---------------- record and compare ----------------
     Opera has no recognition service, so scoring is impossible there. Recording
     yourself and playing it against the model needs no service at all, works
     offline, and is how language labs worked for fifty years. */
  let mediaRec = null, chunks = [], lastUrl = null;
  const canRecord = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  const hasRecording = () => !!lastUrl;

  function record(opts) {
    opts = opts || {};
    if (!canRecord()) { opts.onerror && opts.onerror('browser'); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
      refused = false;
      chunks = [];
      let mr;
      try { mr = new MediaRecorder(stream); }
      catch (e) { try { mr = new MediaRecorder(stream, { mimeType: 'audio/webm' }); } catch (e2) { opts.onerror && opts.onerror('format'); return; } }
      mediaRec = mr;
      mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      mr.onstop = () => {
        stream.getTracks().forEach(tr => tr.stop());
        if (lastUrl) URL.revokeObjectURL(lastUrl);
        try {
          lastUrl = URL.createObjectURL(new Blob(chunks, { type: mr.mimeType || 'audio/webm' }));
        } catch (e) { lastUrl = null; }
        mediaRec = null;
        opts.onstop && opts.onstop(lastUrl);
      };
      mr.start();
      opts.onstart && opts.onstart();
    }).catch(err => {
      /* In an embedded frame the permission may never even be offered. */
      const name = err && err.name;
      if (name === 'NotAllowedError') refused = true;
      opts.onerror && opts.onerror(
        name === 'NotAllowedError' ? (window.self !== window.top ? 'framed' : 'denied')
          : name === 'NotFoundError' ? 'nomic' : 'blocked');
    });
  }
  function stopRecord() { try { if (mediaRec && mediaRec.state !== 'inactive') mediaRec.stop(); } catch (e) {} }
  function playRecording(onend) {
    if (!lastUrl) return null;
    const a = new Audio(lastUrl);
    if (onend) a.onended = onend;
    a.play().catch(() => {});
    return a;
  }
  /* Model first, then your own voice, with a beat between them. */
  function playBoth(text) {
    say(text, { onend: () => setTimeout(() => playRecording(), 350) });
  }
  function clearRecording() {
    if (lastUrl) { URL.revokeObjectURL(lastUrl); lastUrl = null; }
  }

  /* ---------------- scoring ---------------- */
  /* A voice has no spaces, hyphens or apostrophes: the recogniser writes « hoe lang »
     or « hoelang » as it pleases. What it heard is respaced as the target writes it,
     and only when the letters match exactly: heard words that are one target word, or
     one heard word that is target words in a row. A heard word the target already
     holds stays as it is: « werk en » is not « werken » when the target has all three. */
  const letters = list => list.join('').replace(/['-]/g, '');
  function respaced(heard, target) {
    const S = words(heard), T = words(target), out = [];
    const known = w => T.indexOf(w) >= 0;
    function asOne(i) {
      for (let n = S.length - i; n > 1; n--) {
        const run = S.slice(i, i + n), t = T.find(w => letters([w]) === letters(run));
        if (t && !run.every(known)) return { t, n };
      }
      return null;
    }
    function asMany(w) {
      if (known(w)) return [w];
      for (let j = 0; j < T.length; j++) {
        for (let m = 1; j + m <= T.length; m++) {
          if (letters(T.slice(j, j + m)) === letters([w])) return T.slice(j, j + m);
        }
      }
      return [w];
    }
    for (let i = 0; i < S.length; i++) {
      const one = asOne(i);
      if (one) { out.push(one.t); i += one.n - 1; }
      else out.push(...asMany(S[i]));
    }
    return out.join(' ');
  }

  /* Scores the best of the alternatives the recogniser offered, so a single
     misheard word does not sink an otherwise correct sentence. */
  function score(heardList, target) {
    const cands = (Array.isArray(heardList) ? heardList : [heardList]).filter(Boolean);
    if (!cands.length) return { pct: 0, parts: diffWords('', target), heard: '', pass: false };
    let best = null;
    cands.forEach(h => {
      const said = respaced(h, target);
      const parts = diffWords(said, target);
      const hit = parts.filter(p => p.ok).length;
      const extra = Math.max(0, words(said).length - words(target).length);
      const pct = Math.round(Math.max(0, hit / Math.max(1, parts.length) - extra * 0.06) * 100);
      if (!best || pct > best.pct) best = { pct, parts, heard: h };
    });
    /* Passing is not a percentage. Recognisers routinely swallow small
       grammatical words without it meaning you said the sentence wrong, so those
       are forgiven — but a missed content word changes what you said, and a
       percentage bar would happily let "ik ben Frans aan het leren" through. */
    const missed = best.parts.filter(p => !p.ok).map(p => norm(p.word));
    const slack = Math.max(1, Math.floor(words(target).length / 6));
    best.pass = norm(best.heard) === norm(target) || missed.length === 0 ||
      (missed.every(m => FUNCTION_WORDS.has(m)) && missed.length <= slack);
    best.missed = missed;
    return best;
  }

  /* What this browser can do with speech — the audio doctor reports this. */
  function capability() {
    const framed = window.self !== window.top;
    if (refused) return { id: 'refused', framed };
    /* « Noté, accent du nord » suppose une voix des Pays-Bas. Sans aucune voix
       néerlandaise, c'est une autre capacité, et il faut le dire. */
    if (canListen() && quality === 'be') return { id: 'full', framed };
    if (canListen() && quality === 'nl') return { id: 'scored', framed };
    if (canListen()) return { id: 'novoice', framed };
    /* La reconnaissance existe, et seul le réseau manque : elle revient avec lui. */
    if (canRecord() && listenBlocked() === 'offline') return { id: 'offline', framed };
    if (canRecord()) return { id: 'compare', framed };
    return { id: 'self', framed };
  }

  return {
    canSpeak, say, stop, voiceInfo, rescanVoices: scan, voices: () => voices,
    canListen, listenBlocked, noService, noRecogniserKey, listen, abort, finish, score, ratio, micRefused,
    canRecord, hasRecording, record, stopRecord, playRecording, playBoth, clearRecording, capability, browserName
  };
})();
