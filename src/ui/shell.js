/* Shell : routage, chrome, panneaux, et l'unique écouteur d'événements délégué.
   Les écrans sont de simples objets avec render(), et éventuellement click(), key(), input(). */
NL.ui = (function () {
  'use strict';
  const U = NL.util, esc = U.esc, t = NL.t;
  let root = null;
  let route = 'vandaag', arg = null, sheet = null, lastSheet = null, toastMsg = null, toastT = null;

  const I = {
    flame: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5c2.2 3.4 1.2 5.1.2 6.3-.9 1.1-2 2-2 3.6a3.1 3.1 0 0 0 1.5 2.7c-.4-1.6.3-2.9 1.4-3.7.2 1.8 1.3 2.3 2.4 3.4a4.6 4.6 0 0 1 1.4 3.3A5.3 5.3 0 0 1 12 21.5a6 6 0 0 1-6-6c0-4.6 4.2-5.9 6-13Z"/></svg>',
    bolt: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 2 4 13.2h5.7L8.9 22 20 10.4h-6.2L13.5 2Z"/></svg>',
    due: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="8.6"/><path d="M12 7.4V12l3 2" stroke-linecap="round"/></svg>',
    x: '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    back: '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5 8 12l6.5 7"/></svg>',
    gear: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2 5.5 5.5"/></svg>'
  };

  const NAV_ICON = {
    vandaag: '<path d="M4 6.5h16M4 12h16M4 17.5h10"/>',
    leerpad: '<path d="M6 20V8.5a3.5 3.5 0 0 1 7 0v7a3.5 3.5 0 0 0 7 0V4"/>',
    praten: '<path d="M20 14.5a2.5 2.5 0 0 1-2.5 2.5H9l-5 3.5V6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5Z"/>',
    luisteren: '<path d="M4 13.5a8 8 0 0 1 16 0M4 13.5v3a2.5 2.5 0 0 0 5 0v-3M20 13.5v3a2.5 2.5 0 0 1-5 0v-3"/>',
    meer: '<circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/>'
  };
  const UNDER_MEER = ['woorden', 'spiek', 'register', 'klanken', 'doctor', 'dehet', 'fouten', 'lezen', 'bronnen'];
  const FULLSCREEN = { sessie: 1, scenario: 1, doctor: 1, compte: 1 };
  /* Les écrans où un changement de langue attend, et son avis avec lui. */
  const LANG_WAITS = { sessie: 1, scenario: 1 };

  /* Un avis de langue levé pendant la question d'un appareil retenu ne s'y montre pas : elle se pose seule (#218). Il attend
     le premier écran qui reste après elle, et s'y dit une fois (ADR 0009) : ce tour fini, le go() suivant l'efface. */
  let noteWaits = false;

  function go(to, a) {
    if (route === 'sessie' && to !== 'sessie' && NL.screens.sessie.active()) { sheet = 'quit-session'; return render(); }
    NL.speech.stop(); NL.speech.abort();
    if (!noteWaits) NL.lang.seen();
    route = to; arg = a == null ? null : a; sheet = null;
    try { location.hash = '#' + to + (a ? '/' + a : ''); } catch (e) {}
    render();
    arrive();
  }

  /* Un écran qui s'ouvre, par un toucher comme par Précédent. C'est la fenêtre qui défile, pas
     .screen : sans cela, un écran s'ouvre à la hauteur où le précédent défilait. Après elle,
     l'écran qui s'ouvre ailleurs qu'en haut le fait lui-même : une fois, en y entrant, jamais à
     chaque dessin. */
  function arrive() {
    const b = document.querySelector('.screen');
    if (b) b.scrollTop = 0;
    window.scrollTo(0, 0);
    const S = NL.screens[route];
    if (S && S.entered) S.entered();
  }

  function fromHash() {
    const h = (location.hash || '').replace(/^#/, '');
    if (!h) return null;
    const [r, a] = h.split('/');
    return NL.screens[r] ? { r, a: a || null } : null;
  }

  /* The topbar carries identity and one way out. The scoreboard lives on
     Aujourd'hui and Plus, where you go when you want to look at it. */
  function topbar() {
    return '<header class="topbar"><div class="bar-in">' +
      '<div class="brand"><span class="mark">' +
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M5 18.5c3.5-1.5 4.5-5 4.5-8.5S8 4.5 8 4.5"/><path d="M19 18.5c-3.5-1.5-4.5-5-4.5-8.5S16 4.5 16 4.5"/><path d="M4.5 11.5h15"/></svg></span>' +
      '<span class="brand-txt"><b' + NL.gloss.attr('nl') + '>Vlaams</b><i>' + esc(NL.content.fill(t.brandSub)) + '</i></span></div>' +
      '<button class="iconbtn gear" data-sheet="instellingen" aria-label="' + t.setTitle + '">' + I.gear + syncDot() + '</button>' +
      '</div></header>';
  }

  /* Un point discret sur l'engrenage quand la progression n'est pas à l'abri. */
  function syncDot() {
    if (!NL.sync.enabled) return '';
    const st = NL.sync.status();
    if (!st.user) return '<i class="sdot warn"></i>';
    if (st.state === 'error') return '<i class="sdot bad"></i>';
    return '';
  }

  function nav() {
    return '<nav class="nav"><div class="nav-in">' + t.nav.map(n => {
      const on = route === n.id || (n.id === 'meer' && UNDER_MEER.indexOf(route) >= 0);
      return '<button class="nav-btn' + (on ? ' on' : '') + '" data-go="' + n.id + '">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + NAV_ICON[n.id] + '</svg>' +
        '<span class="nav-fr">' + n.label + '</span><span class="nav-nl"' + NL.gloss.attr('nl') + '>' + n.nl + '</span></button>';
    }).join('') + '</div></nav>';
  }

  /* L'appareil garde ce qu'un autre compte n'a jamais reçu (#218) : rien d'autre ne se montre que la
     question de l'écran compte, quoi qu'ait posé la route — Précédent, un rechargement, un bouton, une
     session qui arrive. Une séance, une conversation ou une série en cours est abandonnée, même quittée
     plus tôt : ses réponses sont déjà comptées, et le compte suivant ne la reprend pas, ni n'en reçoit l'XP.
     Un avis de langue déjà lu s'en va, comme à tout changement d'écran. */
  function hold() {
    if (NL.screens.sessie.active()) NL.screens.sessie.abandon();
    NL.screens.scenario.abandon(); NL.screens.luisteren.abandon();
    if (route !== 'compte') { NL.speech.stop(); NL.speech.abort(); }
    if (!noteWaits) NL.lang.seen();
    route = 'compte'; arg = null; sheet = null;
  }

  function render() {
    applyTheme();
    const asking = !!NL.sync.status().held;
    if (asking) hold();
    const S = NL.screens[route] || NL.screens.vandaag;
    /* Un écran peut prendre tout l'écran seulement par moments : « Écouter » le fait pendant une
       série et son bilan, et garde ses barres au menu (#114). Il tient alors comme une séance. */
    const heldNow = !!(S.full && S.full());
    /* Un changement de langue n'entre jamais en pleine séance, en pleine conversation ni en pleine
       série, et son avis attend avec lui (ADR 0009). La question d'un appareil retenu se pose dans la
       langue choisie, et seule : son avis attend l'écran d'après (noteWaits). */
    const waits = !!LANG_WAITS[route] || heldNow;
    if (!waits) NL.lang.applyAndTell();
    const full = !!FULLSCREEN[route] || heldNow;
    const note = waits ? '' : NL.lang.notice();
    /* Après « Continuer et effacer », l'écran compte n'est qu'un passage : la synchronisation finie, réussie ou non, l'app va
       seule à l'accueil (account.js). L'avis l'y attend ; quitter l'écran avant la fin le dit aussi. Si personne n'est plus
       connecté, l'écran compte reste, et c'est lui qui le dit. */
    const unseen = asking || (noteWaits && route === 'compte' && !!NL.sync.user);
    if (unseen && note) noteWaits = true;
    /* Dit ici ; mais un dessin que le même tour remplace (« Arrêter ici » en fait deux) n'a pas été vu. */
    else if (note && noteWaits) setTimeout(() => { noteWaits = false; }, 0);
    const noticeHtml = note && !unseen ? '<div class="notice"><p>' + esc(note) + '</p></div>' : '';
    const html = full
      ? '<div class="screen full">' + noticeHtml + S.render(arg) + '</div>'
      : topbar() + '<main class="screen">' + noticeHtml + S.render(arg) + '</main>' + nav();
    /* La feuille redessinée telle quelle garde l'endroit où on l'avait fait défiler : un
       interrupteur, le thème, le rythme ou la langue la renvoyaient en haut (#103). Une autre
       feuille part du haut. */
    const oldCard = sheet && sheet === lastSheet ? root.querySelector('.sheet-card') : null;
    const at = oldCard ? oldCard.scrollTop : 0;
    root.innerHTML = html + (sheet ? sheetHtml() : '') + ifText(toastMsg, 'div', 'toast');
    lastSheet = sheet;
    const newCard = at ? root.querySelector('.sheet-card') : null;
    if (newCard) newCard.scrollTop = at;
    if (S.after) S.after(arg);
  }

  /* ---------------- panneaux ---------------- */
  function card(title, body, actions) {
    return '<div class="sheet" data-backdrop="1"><div class="sheet-card" role="dialog" aria-modal="true">' +
      '<h3>' + title + '</h3>' + (body || '') + '<div class="sheet-actions">' + actions + '</div></div></div>';
  }

  /* « Unité 5 · Chez le boulanger », ou « Unités 4–5 » : le même libellé sur la
     carte de l'accueil et sur l'écran de la séance. */
  function unitLabel(span) {
    if (span.from !== span.to) return t.unitsRange(span.from, span.to);
    const u = NL.content.units.find(x => x.n === span.from);
    return t.unitOne(span.from) + (u ? ' · ' + NL.gloss.of(u.name) : '');
  }

  /* Le texte `x` (lu par NL.gloss) dans une balise, s'il y en a un, montré par `show` ; sinon rien.
     `lang`, s'il est donné, déclare la langue du texte (NL.gloss.attr). */
  const inTag = (show, x, tag, cls, lang) => {
    const s = NL.gloss.of(x);
    return s ? '<' + tag + (cls ? ' class="' + cls + '"' : '') + (lang ? NL.gloss.attr(lang) : '') + '>' + show(s) + '</' + tag + '>' : '';
  };
  /* Un texte de l'app ou de la personne : échappé. Ce que le micro entend est du néerlandais : 'nl'. */
  const ifText = (x, tag, cls, lang) => inTag(esc, x, tag, cls, lang);
  /* Une prose du cours : échappée, et ce qu'elle cite déclaré nl-BE (NL.gloss.quoted). */
  const ifProse = (x, tag, cls) => inTag(NL.gloss.quoted, x, tag, cls);

  function sheetHtml() {
    const m = NL.state.meta();
    if (sheet === 'quit-session') {
      return card(t.quitTitle, '<p>' + t.quitBody + '</p>',
        '<button class="btn btn-bad wide" data-quit-yes="1">' + t.quitYes + '</button>' +
        '<button class="btn btn-ghost wide" data-close="1">' + t.quitNo + '</button>');
    }
    if (sheet === 'instellingen') {
      const v = NL.speech.voiceInfo();
      const mic = NL.speech.listenBlocked() || (NL.speech.micRefused() ? 'refused' : null);
      return card(t.setTitle,
        '<div class="set-block"><h4>' + t.setTheme + '</h4><div class="seg">' +
        [['system', t.setSystem], ['light', t.setLight], ['dark', t.setDark]].map(([k, label]) =>
          '<button class="seg-btn' + (m.theme === k ? ' on' : '') + '" data-theme="' + k + '">' + label + '</button>').join('') +
        '</div></div>' +

        '<div class="set-block"><h4>' + t.setLang + '</h4>' +
        '<button class="btn wide" data-display-lang="' + NL.gloss.other(NL.lang.current()) + '">' + t.langOther + '</button></div>' +

        '<div class="set-block"><h4>' + t.setPace + '</h4><div class="seg">' +
        ['calme', 'normal', 'intensif'].map(k =>
          '<button class="seg-btn' + ((m.pace || 'normal') === k ? ' on' : '') + '" data-pace="' + k + '">' +
          t['pace' + k.charAt(0).toUpperCase() + k.slice(1)] + '</button>').join('') + '</div>' +
        '<p class="set-note muted">' + t.paceNote(NL.srs.pace()) + '</p>' +
        '<p class="set-note muted">' + t.paceWhy + '</p></div>' +

        '<div class="set-block"><h4>' + t.setPractice + '</h4>' +
        toggle('showFlemish', t.setFlemish, m.showFlemish !== false) +
        toggle('autoplay', t.setAutoplay, m.autoplay !== false) +
        toggle('sfx', t.setSfx, m.sfx !== false) + '</div>' +

        '<div class="set-block"><h4>' + t.setMine + '</h4>' +
        '<p class="set-note muted">' + t.setMineNote + '</p>' +
        [['learnerName', t.setName, NL.content.DEFAULTS.naam],
         ['town', t.setTown, NL.content.DEFAULTS.stad],
         ['company', t.setCompany, NL.content.DEFAULTS.bedrijf]].map(([k, label, ph]) =>
          '<label class="mine"><span>' + label + '</span>' +
          '<input class="textin" data-mine="' + k + '" value="' + esc(m[k] || '') + '" placeholder="' + esc(ph) + '" spellcheck="false"></label>').join('') +
        '</div>' +

        (NL.sync.enabled ? accountBlock() : '') +

        '<div class="set-block"><h4>' + t.setVoice + '</h4>' +
        (NL.recordings.on() ? '<p class="set-note">' + t.setVoiceRec + '</p>' : '') +
        '<p class="set-note ' + (v.quality === 'be' ? 'good' : 'warn') + '">' + esc(t[v.noteKey]) +
        (v.name ? ' <span class="muted">(' + esc(v.name) + ')</span>' : '') + '</p>' +
        '<p class="set-note ' + (mic ? 'warn' : 'good') + '">' + esc(micLine(mic)) + '</p>' +
        '<button class="btn btn-blue wide" data-go="doctor">' + t.setDoctor + '</button>' +
        '<button class="btn btn-ghost wide" data-go="bronnen">' + t.setCredits + '</button></div>' +

        '<div class="set-block"><h4>' + t.setExport + '</h4>' +
        '<p class="set-note muted">' + t.setStorage + ' ' + NL.state.storage + '. ' + t.setBackupNote + '</p>' +
        '<div class="row"><button class="btn" data-export="1">' + t.setExport + '</button>' +
        '<button class="btn" data-import="1">' + t.setImport + '</button></div>' +
        '<div class="row"><button class="btn btn-ghost" data-act="copy-show">' + t.copyText + '</button>' +
        '<button class="btn btn-ghost" data-act="paste-show">' + t.pasteBackup + '</button></div>' +
        '<input type="file" id="import-file" accept="application/json" hidden></div>',

        '<button class="btn btn-ghost wide" data-close="1">' + t.close + '</button>' +
        '<button class="btn btn-ghost wide danger" data-reset="1">' + t.setReset + '</button>');
    }
    if (sheet === 'reset-confirm') {
      return card(t.setResetTitle, '<p>' + t.setResetBody + '</p>',
        '<button class="btn btn-bad wide" data-reset-yes="1">' + t.setResetYes + '</button>' +
        '<button class="btn btn-ghost wide" data-close="1">' + t.cancel + '</button>');
    }
    if (sheet && sheet.ask) return importSheet(sheet.ask);
    if (sheet && sheet.custom) return sheet.custom;
    return '';
  }

  function accountBlock() {
    const st = NL.sync.status();
    if (!st.user) {
      return '<div class="set-block"><h4>' + t.accEyebrow + '</h4>' +
        '<p class="set-note warn">' + t.syncLocalOnly + '</p>' +
        '<button class="btn btn-blue wide" data-go="compte">' + t.accSignInCta + '</button></div>';
    }
    const line = st.state === 'syncing' ? t.syncBusy
      : st.state === 'offline' ? t.syncOffline(st.pending)
      : st.state === 'error' ? t.syncError('')
      : st.pending ? t.syncPending(st.pending)
      : t.syncOk(st.lastSync ? t.syncAgo(Date.now() - st.lastSync) : t.syncNever);
    /* La sauvegarde quotidienne tourne ailleurs (dépôt privé). Si elle s'arrête,
       rien ne le dirait : d'où cette ligne, qui vieillit toute seule. */
    const lb = NL.state.meta().lastBackup;
    const old = lb && Date.now() - lb > 3 * U.DAY;
    const backup = '<p class="set-note ' + (!lb || old ? 'warn' : 'good') + '">' +
      (!lb ? t.backupNone : old ? t.backupStale(t.syncAgo(Date.now() - lb)) : t.backupLast(t.syncAgo(Date.now() - lb))) + '</p>';
    return '<div class="set-block"><h4>' + t.accEyebrow + '</h4>' +
      '<p class="set-note muted">' + esc(st.user.email || '') + '</p>' +
      '<p class="set-note ' + (st.state === 'error' ? 'warn' : 'good') + '">' + esc(line) + '</p>' +
      backup +
      '<button class="btn btn-blue wide" data-go="compte">' + t.accManage + '</button></div>';
  }

  const micLine = kind => kind === 'browser' ? t[NL.speech.noRecogniserKey()]
    : kind === 'offline' ? t.micOffline
      /* Même règle que le docteur audio : après un refus, ne pas dire « active ». */
      : kind === 'refused' ? t[U.installedKey('micRefusedLine')]
        : t.micActiveLine;

  const toggle = (k, label, on) =>
    '<label class="tog"><span>' + label + '</span>' +
    '<button class="switch' + (on ? ' on' : '') + '" data-toggle="' + k + '" role="switch" aria-checked="' + !!on + '"><span></span></button></label>';

  function openSheet(s) { sheet = s; render(); }
  function closeSheet() { sheet = null; render(); }

  /* Le toast se pose et s'en va sans redessiner la page : un rendu remettait en haut la feuille
     qu'on faisait défiler, à son arrivée puis à son départ. render() le garde tant qu'il dure. */
  function toast(msg) {
    toastMsg = msg; placeToast();
    clearTimeout(toastT);
    toastT = setTimeout(() => { toastMsg = null; placeToast(); }, 2400);
  }
  function placeToast() {
    const was = root.querySelector('.toast');
    if (was) was.remove();
    root.insertAdjacentHTML('beforeend', ifText(toastMsg, 'div', 'toast'));
  }

  function applyTheme() {
    const th = NL.state.meta().theme;
    const r = document.documentElement;
    if (th === 'system') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', th);
  }

  /* ---------------- sauvegarde ---------------- */
  /* Three routes out, because this page runs in three different places.
     Inside the claude.ai viewer a plain <a download> is inert, so the host's
     save capability is tried first; on a hosted or local copy that capability
     does not exist and the anchor works. Copy-paste always works. */
  const backupName = () => 'vlaams-' + U.dayKey() + '.json';
  const backupText = () => JSON.stringify(NL.state.exportAll(), null, 1);

  function anchorDownload(text) {
    const blob = new Blob([text], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = backupName();
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  function doExport() {
    const text = backupText();
    const host = window.claude && typeof window.claude.use === 'function' ? window.claude.use('downloads') : null;
    if (!host) { try { anchorDownload(text); toast(t.exported); } catch (e) { openCopy(text); } return; }
    Promise.resolve(host).then(dl => {
      if (!dl) { try { anchorDownload(text); toast(t.exported); } catch (e) { openCopy(text); } return; }
      dl.save({ filename: backupName(), data: text })
        .then(() => toast(t.exported))
        .catch(err => { if (!err || err.code !== 'declined') openCopy(text); });
    }).catch(() => openCopy(text));
  }

  function openCopy(text) {
    openSheet({ custom: card(t.setExport,
      '<p>' + t.copyHow(t.setImport) + '</p>' +
      '<textarea class="backup-box" id="backup-out" readonly spellcheck="false">' + esc(text) + '</textarea>',
      '<button class="btn btn-blue wide" data-act="copy-backup">' + t.copy + '</button>' +
      '<button class="btn btn-ghost wide" data-close="1">' + t.close + '</button>') });
  }

  /* Copie `text` : par le presse-papiers s'il existe, sinon par l'ancienne commande du
     navigateur, qui copie ce qui est sélectionné — `box`, sélectionné d'abord, d'où l'on peut
     aussi copier à la main. Sans presse-papiers ni `box` à sélectionner, il n'y a rien à copier
     que la sélection de quelqu'un d'autre : la promesse rend false et la commande ne part pas.
     Rend la promesse d'un booléen : copié ou non. La sauvegarde et le journal d'erreurs
     (doctor.js) copient par ici. */
  const copy = (text, box) => {
    if (box) box.select();
    return navigator.clipboard
      ? navigator.clipboard.writeText(text).then(() => true).catch(() => false)
      : Promise.resolve(!!(box && document.execCommand && document.execCommand('copy')));
  };

  function openPaste() {
    openSheet({ custom: card(t.setImport,
      '<p>' + t.pasteHow + '</p>' +
      '<textarea class="backup-box" id="backup-in" spellcheck="false" placeholder="{ &quot;app&quot;: &quot;vlaams-onderweg&quot; … }"></textarea>',
      '<button class="btn btn-good wide" data-act="paste-backup">' + t.setImport + '</button>' +
      '<button class="btn btn-ghost wide" data-close="1">' + t.cancel + '</button>') });
  }

  function restore(raw) {
    let data = null;
    try { data = JSON.parse(raw); } catch (e) { /* reported below */ }
    if (NL.state.isBackup(data)) askImport(data); else toast(t.importFailed);
  }

  /* Importer remplace tout, ici et dans le compte (ADR 0006) : rien ne change avant « Oui, remplacer » (#217). La
     question vit dans la feuille : fermée, d'où que ce soit, elle emporte la sauvegarde.
       data     la sauvegarde
       sending  les mots à soi que l'import ferait perdre partent d'abord ; le bouton attend leur envoi, SEND_WAIT au plus
       account, lost   ce que la feuille a dit en dernier : le compte touché, et si des mots seront perdus */
  const SEND_WAIT = 3000;
  function askImport(data) {
    const ask = { data, account: null, lost: false, sending: wordsToLose(data) && navigator.onLine !== false };
    openSheet({ ask });
    if (!ask.sending) return;
    /* Un envoi déjà en route a pu partir sans eux, et un appareil pas encore rattaché n'envoie rien : on synchronise alors
       comme le fait l'écran compte. */
    const sent = NL.sync.flush()
      .then(() => (wordsToLose(data) ? NL.sync.pull().then(() => NL.sync.flush()) : null)).catch(() => {});
    const tell = () => { ask.sending = false; if (sheet && sheet.ask === ask) render(); };
    sent.then(tell);
    setTimeout(() => { if (ask.sending) tell(); }, SEND_WAIT);
  }

  /* Un mot à soi que ni le compte ni la sauvegarde n'a. Sans compte, rien n'attend d'envoi : la première phrase dit que les
     mots d'ici sont remplacés. */
  function wordsToLose(data) {
    if (!NL.sync.account()) return false;
    const kept = new Set((data.custom || []).map(r => r && r.id));
    return NL.sync.unsentWords().some(id => !kept.has(id));
  }

  /* Le jour de la sauvegarde, dans la langue d'affichage ; '' quand elle n'en a pas. Le premier du mois se dit « 1er ». */
  function backupDay(at) {
    const d = new Date(typeof at === 'number' ? at : NaN);
    if (!at || isNaN(d.getTime())) return '';
    const l = NL.lang.current();
    const day = d.toLocaleDateString(NL.gloss.tag(l), { day: 'numeric', month: 'long', year: 'numeric' });
    return l === 'fr' ? day.replace(/^1 /, '1er ') : day;
  }

  /* Redessinée à chaque rendu : une connexion, un envoi fini ou la langue changent ce qu'elle dit. */
  function importSheet(ask) {
    ask.account = NL.sync.account();
    ask.lost = !ask.sending && wordsToLose(ask.data);
    const says = [t.importAskBody(backupDay(ask.data.at))];
    if (ask.account) says.push(t.importAskAccount);
    if (ask.lost) says.push(t.importAskUnsent);
    if (NL.state.isOldBackup(ask.data)) says.push(t.importAskOld);
    return card(t.importAskTitle, says.map(s => '<p>' + s + '</p>').join(''),
      '<button class="btn btn-bad wide" data-act="import-yes"' + (ask.sending ? ' disabled' : '') + '>' + t.importAskYes + '</button>' +
      '<button class="btn btn-ghost wide" data-close="1">' + t.cancel + '</button>');
  }

  function confirmImport() {
    const ask = sheet && sheet.ask;
    if (!ask || ask.sending || NL.sync.moved()) return;
    /* Ce que la feuille a dit n'est plus vrai : un compte est arrivé, parti ou a changé, ou un mot serait perdu sans qu'elle
       l'ait dit. Elle se repose. */
    if (NL.sync.account() !== ask.account || (!ask.lost && wordsToLose(ask.data))) { askImport(ask.data); return; }
    const old = NL.state.isOldBackup(ask.data);
    sheet = null;
    NL.state.importAll(ask.data);
    NL.content.refresh(); NL.srs.fold();
    /* La session expirée aussi : la remise à zéro attend déjà dans la boîte, et la connexion suivante viderait le compte sans
       rien y mettre. */
    if (ask.account) { NL.sync.queueAll(); NL.sync.flush(); }
    render(); toast(old ? t.importedOld : t.imported);
  }

  function doImport() {
    const inp = document.getElementById('import-file');
    if (!inp) return openPaste();
    inp.onchange = () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => restore(r.result);
      r.readAsText(f);
    };
    try { inp.click(); } catch (e) { openPaste(); }
  }

  /* ---------------- événements ---------------- */
  function bind(el) {
    root = el;

    root.addEventListener('click', e => {
      let hit = e.target.closest('[data-say],[data-go],[data-sheet],[data-close],[data-backdrop],[data-theme],' +
        '[data-toggle],[data-reset],[data-reset-yes],[data-quit-yes],[data-export],[data-import],[data-pace],[data-act],[data-display-lang]');
      /* Avec le thème Sombre ou Clair, <html> porte data-theme : closest()
         remontait jusqu'à lui, chaque clic devenait « choisir le thème », et plus
         aucune réponse ne passait. On ne garde que ce qui est dans l'app. */
      if (hit && !root.contains(hit)) hit = null;
      const S = NL.screens[route];

      if (hit) {
        const d = hit.dataset;
        if (d.say !== undefined) { NL.speech.say(d.say, { rate: d.slow ? 0.62 : 1 }); return; }
        if (d.backdrop !== undefined && hit === e.target) { closeSheet(); return; }
        if (d.close !== undefined) { closeSheet(); return; }
        if (d.go) { go(d.go); return; }
        if (d.sheet) { openSheet(d.sheet); return; }
        if (d.theme) { NL.state.setMeta({ theme: d.theme }); render(); return; }
        if (d.pace) { NL.state.setMeta({ pace: d.pace }); render(); return; }
        if (d.displayLang) { NL.lang.set(d.displayLang); render(); return; }
        if (d.toggle) { const m = NL.state.meta(); NL.state.setMeta({ [d.toggle]: m[d.toggle] === false }); render(); return; }
        if (d.export !== undefined) { doExport(); return; }
        if (d.import !== undefined) { doImport(); return; }
        if (d.act === 'copy-show') { openCopy(backupText()); return; }
        if (d.act === 'paste-show') { openPaste(); return; }
        if (d.act === 'copy-backup') {
          const box = document.getElementById('backup-out');
          if (box) copy(box.value, box).then(good => toast(good ? t.backupCopied : t.backupCopyByHand));
          return;
        }
        if (d.act === 'paste-backup') {
          const box = document.getElementById('backup-in');
          if (box) restore(box.value.trim());
          return;
        }
        if (d.act === 'import-yes') { confirmImport(); return; }
        if (d.reset !== undefined) { sheet = 'reset-confirm'; render(); return; }
        if (d.resetYes !== undefined) {
          /* La progression seulement : réglages, score et mots personnels
             restent. Connecté, le serveur est effacé avant d'être relu — sinon
             la synchro suivante rendrait tout ce qu'on vient d'effacer. */
          NL.state.resetProgress();
          NL.content.refresh(); sheet = null; route = 'vandaag'; render(); toast(t.wiped);
          if (NL.sync.user) NL.sync.flush();
          return;
        }
        if (d.quitYes !== undefined) { NL.screens.sessie.abandon(); sheet = null; go('vandaag'); return; }
      }

      if (S && S.click) {
        const target = e.target.closest('[data-act],[data-opt],[data-pick],[data-unpick],[data-match],[data-ins],' +
          '[data-mic],[data-self],[data-check],[data-next],[data-skip],[data-start],[data-unit],[data-scn],' +
          '[data-clip],[data-sheetid],[data-choice],[data-step],[data-del],[data-add],[data-rec],[data-quiet]');
        if (target) S.click(target, target.dataset, e);
      }
    });

    root.addEventListener('change', e => {
      if (e.target.matches('[data-goal]')) { NL.state.setMeta({ dailyGoal: +e.target.value }); return; }
      const S = NL.screens[route];
      if (S && S.change) S.change(e.target, e);
    });

    root.addEventListener('input', e => {
      if (e.target && e.target.dataset && e.target.dataset.mine) {
        NL.state.setMeta({ [e.target.dataset.mine]: e.target.value.trim() });
        NL.content.refresh();          // the whole course re-reads its placeholders
        return;
      }
      const S = NL.screens[route];
      if (S && S.input) S.input(e.target, e);
    });

    document.addEventListener('keydown', e => {
      if (sheet) { if (e.key === 'Escape') closeSheet(); return; }
      const S = NL.screens[route];
      if (S && S.key) S.key(e);
    });

    window.addEventListener('hashchange', () => {
      const h = fromHash();
      if (h && h.r !== route) { route = h.r; arg = h.a; render(); arrive(); }
    });
  }

  /* Appelé par la synchro quand une connexion aboutit — au retour du lien
     magique par exemple. */
  function onAuth() { if (route === 'compte') go('vandaag'); else render(); }

  return {
    bind, render, go, toast, openSheet, closeSheet, I, card, unitLabel, ifText, ifProse, copy, onAuth,
    get route() { return route; },
    boot() { const h = fromHash(); if (h) { route = h.r; arg = h.a; } render(); }
  };
})();
NL.screens = NL.screens || {};
