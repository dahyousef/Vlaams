/* Le docteur audio. Il ne décrit pas les problèmes : il les teste.
   Sur Opera, c'est cet écran qui explique pourquoi le micro ne note rien et
   comment récupérer une voix flamande en deux minutes. */
NL.screens.doctor = (function () {
  'use strict';
  const esc = NL.util.esc, t = NL.t;
  const TEST = 'Goeiemorgen, alles goed met u?';
  const LATE_MS = 1500;      // le quatrième bouton : la voix de l'appareil, après ce délai
  let S = { played: false, heard: null, mic: null, micKey: '', rec: 'idle', notStored: false, late: null, taps: 0 };

  /* Le titre et la note de ce que l'appareil sait faire de la parole : deux clés de NL.t,
     lues au dessin comme home.js et shell.js lisent t[v.noteKey], car la langue a pu changer. */
  const CAPABILITIES = {
    full: { labelKey: 'capabilityFull', noteKey: 'capabilityFullNote' },
    scored: { labelKey: 'capabilityScored', noteKey: 'capabilityScoredNote' },
    novoice: { labelKey: 'capabilityNoVoice', noteKey: 'capabilityNoVoiceNote' },
    refused: { labelKey: 'capabilityRefused', noteKey: 'capabilityRefusedNote' },
    compare: { labelKey: 'capabilityCompare', noteKey: 'capabilityCompareNote' },
    offline: { labelKey: 'capabilityOffline', noteKey: 'capabilityOfflineNote' },
    self: { labelKey: 'capabilitySelf', noteKey: 'capabilitySelfNote' }
  };

  function voiceRows() {
    const vs = (NL.speech.voices() || []).filter(v => /^nl/i.test(v.lang));
    if (!vs.length) return '<p class="doc-bad">' + t.docNoVoice + '</p>';
    return '<ul class="doc-list">' + vs.map(v =>
      '<li class="' + (/BE/i.test(v.lang) ? 'good' : '') + '"><b>' + esc(v.name) + '</b><span>' + esc(v.lang) +
      ' · ' + (/BE/i.test(v.lang) ? t.docVoiceBe : t.docVoiceNl) + '</span></li>').join('') + '</ul>';
  }

  /* Ce que l'app a vu casser sur CET appareil. Sur un téléphone il n'y a pas de
     console : sans cette liste, tout ce qu'on peut rapporter est « ça ne marche
     plus ». Rien ne quitte l'appareil — c'est à copier et à envoyer soi-même. */
  function errorBlock() {
    const list = NL.errlog.all();
    if (!list.length) return '<p class="muted small">' + t.errNone + '</p>';
    return '<p class="muted small">' + t.errCount(list.length) + '</p>' +
      '<textarea class="backup-box" id="err-out" readonly spellcheck="false">' + esc(NL.errlog.text()) + '</textarea>' +
      '<div class="row"><button class="btn btn-blue" data-act="errcopy">' + t.errCopy + '</button>' +
      '<button class="btn btn-ghost" data-act="errclear">' + t.errClear + '</button></div>';
  }

  /* ---------------- les enregistrements du cours (tâche 7) ----------------
     Le bloc et ses quatre boutons n'existent qu'avec le drapeau (NL.recordings.on()) : sans lui, l'écran est celui
     d'avant. La phrase test est la dernière de audio/index.json ; une table qui ne la porte pas (ou pas encore) laisse
     les deux boutons d'enregistrement sans effet, et le bloc le dit. */
  /* La source du dernier son, dite par une clé de NL.t lue au dessin (la langue a pu changer). */
  const SOURCES = { stored: 'docRecSrcStored', range: 'docRecSrcRange', whole: 'docRecSrcWhole', device: 'docRecSrcDevice' };
  const recOn = () => !!(NL.recordings && NL.recordings.on() && NL.packs);   // le bloc lit NL.packs : sans lui, pas de bloc
  const hasSentence = () => recOn() && NL.recordings.has(TEST);
  const canStored = () => hasSentence() && NL.packs.canKeep();
  const dis = ok => (ok ? '' : ' disabled');
  /* Un texte qui décrit la voix de l'appareil comme celle du cours a une seconde forme, sa clé suivie de Rec, pour une page
     qui joue ses enregistrements : cette voix n'y est plus que le filet. Un texte sans seconde forme se lit tel quel. */
  const recForm = k => t[recOn() && t[k + 'Rec'] !== undefined ? k + 'Rec' : k];
  /* Ce qui parle de la barre d'adresse a une autre forme dans l'app installée, sa clé suivie de App (NL.util.installedKey). */
  const REFUSALS = ['capabilityRefusedNote', 'docRecDenied'];
  const said = k => REFUSALS.indexOf(k) >= 0 ? t[NL.util.installedKey(k)] : recForm(k);
  let tableAsked = false;
  /* Le docteur se redessine s'il est à l'écran. */
  const again = () => { if (NL.ui.route === 'doctor') NL.ui.render(); };

  function recordingsBlock() {
    if (!recOn()) return '';
    /* La table des enregistrements, une fois pour la page : load() est mémorisée, elle ne redemande rien ; sans Cache Storage
       personne d'autre ne dit au docteur qu'elle est arrivée. */
    if (!tableAsked) { tableAsked = true; NL.recordings.load().then(again); }
    const canKeep = NL.packs.canKeep(), c = NL.packs.count(), kept = NL.packs.persisted(), last = NL.recordings.last();
    const form = !canKeep ? 'nostore' : c.total > 0 ? 'count' : 'unknown';
    const line = (doc, text, attrs) => '<p class="doc-line" data-doc="' + doc + '"' + (attrs || '') + '>' + esc(text) + '</p>';
    let lastLine;
    if (!last) lastLine = line('last', t.docRecLastNone, ' data-source="none" data-ms="none"');
    else {
      const src = t[SOURCES[last.source]] || last.source;
      lastLine = line('last', last.ms === null ? t.docRecLastWait(src) : t.docRecLast(src, last.ms),
        ' data-source="' + esc(last.source) + '" data-ms="' + (last.ms === null ? 'wait' : last.ms) + '" data-text="' + esc(last.text) + '"');
    }
    return '<section class="doc-block" data-doc="recordings">' +
      '<h4>' + t.docRecTitle + '</h4>' +
      line('count', form === 'nostore' ? t.docRecNoStore : form === 'count' ? t.docRecCount(c.stored, c.total) : t.docRecUnknown,
        ' data-form="' + form + '"') +
      (canKeep ? line('storage', kept === true ? t.docRecKept : kept === false ? t.docRecNotKept : t.docRecKeptUnknown,
        ' data-kept="' + (kept === null ? 'unknown' : kept ? 'yes' : 'no') + '"') : '') +
      lastLine +
      (hasSentence() ? '' : line('nosentence', t.docRecNoSentence)) +
      (S.notStored ? line('notstored', t.docRecNotStored) : '') +
      '<div class="row">' +
      '<button class="btn" data-act="rec-stored"' + dis(canStored()) + '>' + t.docRecBtnStored + '</button>' +
      '<button class="btn" data-act="rec-range"' + dis(hasSentence()) + '>' + t.docRecBtnRange + '</button>' +
      '<button class="btn" data-act="rec-device">' + t.docRecBtnDevice + '</button>' +
      '<button class="btn" data-act="rec-late">' + t.docRecBtnLate + '</button>' +
      '</div></section>';
  }

  /* Un son d'essai : opts dit lequel (rien : le chemin ordinaire ; range : le réseau ; device : la voix de l'appareil). */
  function hear(opts) {
    /* Le conseil du « non » parle de tout son de l'appareil (volume, interrupteur, boutons des enregistrements) : tout son joué d'ici
       fait demander « avez-vous entendu ? », et un nouveau son efface l'avis d'avant. C'est ici, à l'unique endroit où ils partent. */
    S.played = true; S.heard = null;
    clearTimeout(S.late); S.late = null; S.notStored = false;
    NL.speech.say(TEST, opts);
    NL.ui.render();
  }
  function hearStored() {
    clearTimeout(S.late); S.late = null;
    const tap = ++S.taps;
    if (!canStored()) return;
    NL.packs.stored(TEST).then(b => {
      /* La lecture d'un paquet prend du temps : un des quatre boutons touché depuis, ou l'écran quitté, elle ne fait rien. */
      if (tap !== S.taps || NL.ui.route !== 'doctor') return;
      if (b) hear({}); else { S.notStored = true; NL.ui.render(); }
    });
  }
  function hearLate() {
    clearTimeout(S.late);
    S.taps++;
    S.late = setTimeout(() => { S.late = null; if (NL.ui.route === 'doctor') hear({ device: true }); }, LATE_MS);
  }
  /* Le docteur apprend ici que le dernier son ou le nombre de paquets a changé, et se redessine s'il est à l'écran. */
  if (recOn()) {
    NL.recordings.listen(again);
    NL.packs.listen(() => {
      if (!S.notStored) { again(); return; }
      NL.packs.stored(TEST).then(b => { if (b) S.notStored = false; again(); });
    });
  }

  function render() {
    const v = NL.speech.voiceInfo();
    const capability = NL.speech.capability();
    const info = CAPABILITIES[capability.id];
    const allVoices = (NL.speech.voices() || []).length;

    return '<div class="lesson"><div class="lesson-head">' +
      '<button class="iconbtn" data-act="back" aria-label="' + t.back + '">' + NL.ui.I.back + '</button>' +
      '<div class="head-title"><b>' + t.docEyebrow + '</b><i>' + t.docTitle + '</i></div>' +
      '</div>' +
      '<div class="lesson-body"><div class="stage doc">' +

      '<section class="doc-capability ' + capability.id + '">' +
      '<span class="eyebrow">' + t.docCapabilityTitle + '</span>' +
      '<h2>' + said(info.labelKey) + '</h2><p>' + said(info.noteKey) + '</p>' +
      (capability.framed ? '<p class="doc-framed">' + t.docFramed + '</p>' : '') +
      '</section>' +

      '<section class="doc-block">' +
      '<h4>' + t.docBrowser + '</h4>' +
      '<p class="doc-line"><b>' + esc(NL.speech.browserName()) + '</b>' +
      (NL.speech.noService() === 'opera' ? ' — ' + t.docNoServiceOpera
        : NL.speech.noService() === 'ios' ? ' — ' + t[NL.util.installedKey('docNoServiceIos')] : '') + '</p>' +
      '</section>' +

      '<section class="doc-block">' +
      '<h4>' + t.docVoices + ' <span class="muted">(' + t.docVoicesTotal(allVoices) + ')</span></h4>' +
      voiceRows() +
      '<div class="row"><button class="btn btn-blue" data-act="play">' + t.docPlayTest + '</button>' +
      '<button class="btn" data-act="recheck">' + t.docRecheck + '</button></div>' +
      (S.heard === null
        ? (!S.played ? '' : '<p class="doc-ask">' + t.docHeard + ' <button class="chip" data-act="heard-yes">' + t.yes + '</button> <button class="chip" data-act="heard-no">' + t.no + '</button></p>')
        : '<p class="doc-verdict ' + (S.heard ? 'good' : 'bad') + '">' +
        said(S.heard ? 'docHeardYes' : 'docHeardNo') + '</p>') +
      '</section>' +

      recordingsBlock() +

      '<section class="doc-block">' +
      '<h4>' + t.docMic + '</h4>' +
      '<div class="row">' +
      '<button class="btn btn-blue" data-act="' + (S.rec === 'rec' ? 'recstop' : 'rec') + '">' +
      (S.rec === 'rec' ? t.recStop : t.docMicTest) + '</button>' +
      (NL.speech.hasRecording() ? '<button class="btn" data-act="playrec">' + t.recYours + '</button>' : '') +
      '</div>' +
      (S.micKey ? '<p class="doc-verdict ' + (S.mic ? 'good' : 'bad') + '">' + esc(said(S.micKey)) + '</p>' : '') +
      '</section>' +

      '<section class="doc-block"><h4>' + t.errTitle + '</h4>' + errorBlock() + '</section>' +

      (v.quality !== 'be'
        ? '<section class="doc-fix">' +
        '<h4>' + t.docFixTitle + '</h4>' +
        (recOn() ? '<p class="small">' + t.docFixRec + '</p>' : '') +
        '<ol>' + t.docFixSteps.map(s => '<li>' + esc(s) + '</li>').join('') + '</ol>' +
        '<p class="muted small">' + t.docFixNote + '</p>' +
        '<button class="btn btn-primary wide" data-act="recheck">' + t.docRecheck + '</button>' +
        '</section>'
        : '<section class="doc-fix good"><h4>' + t.docFixDone + '</h4>' +
        '<p class="muted small">' + t.docFixDoneBody(esc(v.name || '')) + '</p></section>') +

      '</div></div></div>';
  }

  return {
    render,
    click(el, d) {
      if (d.act === 'back') { NL.ui.go('meer'); return; }
      if (d.act === 'play') { S.taps++; hear({}); return; }   // comme les quatre : un son d'essai en attente tombe
      if (d.act === 'rec-stored') { hearStored(); return; }
      if (d.act === 'rec-range') { if (hasSentence()) { S.taps++; hear({ range: true }); } return; }
      if (d.act === 'rec-device') { if (recOn()) { S.taps++; hear({ device: true }); } return; }
      if (d.act === 'rec-late') { if (recOn()) hearLate(); return; }
      if (d.act === 'heard-yes') { S.heard = true; NL.ui.render(); return; }
      if (d.act === 'heard-no') { S.heard = false; NL.ui.render(); return; }
      if (d.act === 'recheck') { NL.speech.rescanVoices(); S.played = false; S.heard = null; NL.ui.render(); NL.ui.toast(t.docRechecked); return; }
      if (d.act === 'playrec') { NL.speech.playRecording(); return; }
      if (d.act === 'errclear') { NL.errlog.clear(); NL.ui.render(); return; }
      if (d.act === 'errcopy') {
        NL.ui.copy(NL.errlog.text(), document.getElementById('err-out'))
          .then(good => NL.ui.toast(good ? t.errCopied : t.errCopyByHand));
        return;
      }
      if (d.act === 'recstop') { NL.speech.stopRecord(); return; }
      if (d.act === 'rec') {
        S.rec = 'rec'; S.micKey = 'docSpeakNow'; S.mic = null; NL.ui.render();
        NL.speech.record({
          onstart: () => { setTimeout(() => { if (S.rec === 'rec') NL.speech.stopRecord(); }, 3000); },
          onstop: url => {
            S.rec = 'idle';
            S.mic = !!url;
            S.micKey = url ? 'docRecOk' : 'docRecNone';
            NL.ui.render();
          },
          onerror: kind => {
            S.rec = 'idle'; S.mic = false;
            S.micKey = kind === 'framed'
              ? 'docRecFramed'
              : kind === 'denied' ? 'docRecDenied'
                : kind === 'nomic' ? 'docRecNoMic'
                  : 'docRecOther';
            NL.ui.render();
          }
        });
      }
    },
    key(e) { if (e.key === 'Escape') NL.ui.go('meer'); }
  };
})();
