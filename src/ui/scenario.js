/* Praten: the scenario list, and the player that makes you say your turn out loud. */
(function () {
  'use strict';
  const U = NL.util, esc = U.esc, ICON = NL.ex.ICON;
  let P = null;

  /* ---------------------------------------------------- list */
  NL.screens.praten = {
    render() {
      const m = NL.state.meta();
      const done = m.scenariosDone || [];
      const groups = [
        { t: NL.t.talkLife, s: NL.t.talkLifeSub, track: 'leven' },
        { t: NL.t.talkWork, s: NL.t.talkWorkSub, track: 'werk' }
      ];
      let html = '<div class="wrap">' +
        '<section class="card lead slim"><span class="eyebrow">' + NL.t.talkEyebrow + '</span>' +
        '<h1>' + NL.t.talkTitle + '</h1>' +
        '<p>' + NL.t.talkBody + '</p></section>';

      groups.forEach(g => {
        html += '<h3 class="sec">' + g.t + '<span class="sec-sub">' + esc(g.s) + '</span></h3>';
        (NL.content.scenarios || []).filter(s => s.track === g.track).forEach(s => {
          const isDone = done.indexOf(s.id) >= 0;
          html += '<button class="scn-card' + (isDone ? ' done' : '') + '" data-scn="' + s.id + '">' +
            '<span class="scn-icon">' + s.icon + '</span>' +
            '<span class="scn-body">' +
            '<span class="eyebrow">' + esc(NL.gloss.of(s.place)) + '</span>' +
            '<b>' + NL.gloss.prose(NL.gloss.of(s.title)) + '</b>' +
            '<i>' + NL.gloss.quoted(s.blurb) + '</i></span>' +
            '<span class="scn-go">' + (isDone ? NL.t.talkDone : NL.t.start) + '</span></button>';
        });
      });
      return html + '</div>';
    },
    click(el, d) { if (d.scn) NL.ui.go('scenario', d.scn); }
  };

  /* ---------------------------------------------------- player */
  function open(id) {
    const scn = NL.content.scenario(id);
    if (!scn) return false;
    P = { scn, at: 0, phase: 'them', log: [], choice: null, speech: fresh(), spoken: 0, tried: 0, shown: 0, top: null, body: null };
    advanceThem();
    return true;
  }
  const fresh = () => ({ phase: 'idle', tries: 0, selfRated: null, partial: '' });

  /* Plays one `them` line into the transcript — one at a time, so the audio never
     stacks up — then works out whose turn it is. */
  function advanceThem() {
    if (P.at < P.scn.steps.length && P.scn.steps[P.at].them) {
      const t = P.scn.steps[P.at].them;
      P.log.push(Object.assign({ who: 'them', nl: t.nl, be: t.be }, NL.gloss.meaning(t)));
      P.at++;
      say(t.be || t.nl);
    }
    P.phase = P.at < P.scn.steps.length && P.scn.steps[P.at].them ? 'them'
      : P.at < P.scn.steps.length ? 'choose' : 'done';
    if (P.phase === 'done') finish();
  }

  function say(text, slow) {
    if (NL.state.meta().autoplay === false && !slow) return;
    /* La conversation a pu être abandonnée avant que sa réplique parte (abandon) : rien ne se dit. */
    const mine = P;
    setTimeout(() => { if (P === mine) NL.speech.say(text, { rate: slow ? 0.62 : 1 }); }, 120);
  }

  function finish() {
    const m = NL.state.meta();
    const done = (m.scenariosDone || []).slice();
    if (done.indexOf(P.scn.id) < 0) done.push(P.scn.id);
    NL.state.setMeta({ scenariosDone: done, xp: m.xp + 12 });
    NL.state.creditDay();
    NL.audio.win();
  }

  NL.screens.scenario = {
    render(id) {
      /* Chaque dessin pose un corps neuf, revenu en haut (shell.js) : on lit l'ancien, encore là, pour savoir où l'on lisait.
         Une conversation qu'on ouvre ou qu'on rouvre n'en a pas ; `after` la mène à sa fin. */
      const old = document.querySelector('.lesson-body');
      const mine = P && old && old === P.body;
      const at = mine && old.scrollTop + old.clientHeight < old.scrollHeight - 2 ? old.scrollTop : null;
      if (!P || (id && P.scn.id !== id)) { if (!open(id)) return '<div class="wrap"><p class="empty">' + NL.t.scnMissing + '</p></div>'; }
      P.top = at;
      const s = P.scn;
      const step = P.scn.steps[P.at];

      const transcript = P.log.map(b => {
        if (b.who === 'them') {
          return '<div class="bub them">' +
            '<button class="bub-say" data-say="' + esc(b.be || b.nl) + '" aria-label="' + NL.t.replay + '">' + ICON.speaker(17) + '</button>' +
            '<div><p class="bub-nl"' + NL.gloss.attr('nl') + '>' + esc(b.be || b.nl) + '</p>' +
            (b.be && U.norm(b.be) !== U.norm(b.nl) ? '<p class="bub-std">' + NL.t.scnStd + ' <span' + NL.gloss.attr('nl') + '>' + esc(b.nl) + '</span></p>' : '') +
            '<p class="bub-en"' + NL.gloss.langAttr(b) + '>' + esc(NL.gloss.of(b)) + '</p></div></div>';
        }
        return '<div class="bub you"><div><p class="bub-nl"' + NL.gloss.attr('nl') + '>' + esc(b.nl) + '</p>' +
          '<p class="bub-en"' + NL.gloss.langAttr(b) + '>' + esc(NL.gloss.of(b)) + '</p>' +
          NL.ui.ifText(b.score, 'p', 'bub-score') + '</div></div>';
      }).join('');

      let panel = '';
      if (P.phase === 'them') {
        panel = '<button class="btn btn-blue wide" data-step="next">' + NL.t.next + '</button>';
      } else if (P.phase === 'choose') {
        panel = '<p class="ask">' + NL.gloss.quoted(step.you.ask) + '</p>' +
          NL.ui.ifProse(step.you.hint, 'p', 'ask-hint') +
          '<div class="choices">' + step.you.choices.map((c, i) =>
            '<button class="choice" data-choice="' + i + '"><b' + NL.gloss.attr('nl') + '>' + esc(c.nl) + '</b><i' + NL.gloss.langAttr(c) + '>' + esc(NL.gloss.of(c)) + '</i></button>').join('') +
          '</div>';
      } else if (P.phase === 'speak') {
        const c = step.you.choices[P.choice];
        panel = '<div class="say-now"><p class="say-target"' + NL.gloss.attr('nl') + '>' + esc(c.nl) + '</p>' +
          '<p class="say-en"' + NL.gloss.langAttr(c) + '>' + esc(NL.gloss.of(c)) + '</p>' +
          '<button class="speaker slow inline" data-say="' + esc(c.nl) + '" data-slow="1" aria-label="' + NL.t.slow + '">' + ICON.turtle() + '</button></div>' +
          NL.ex.micPanel(P.speech, c.nl, TURN) +
          NL.ui.ifProse(c.note, 'p', 'say-note');
      } else if (P.phase === 'done') {
        panel = '<div class="scn-done"><h2>' + NL.t.scnOver + '</h2>' +
          '<p>' + NL.gloss.quoted(s.outro) + '</p>' +
          '<div class="tally"><div class="tally-box gold"><div class="t-n">+12</div><div class="t-l">' + NL.t.tallyXp + '</div></div>' +
          '<div class="tally-box blue"><div class="t-n">' + P.spoken + '/' + P.tried + '</div><div class="t-l">' + NL.t.micSaidIt + '</div></div></div>' +
          '<div class="done-actions"><button class="btn btn-primary wide" data-step="again">' + NL.t.replay + '</button>' +
          '<button class="btn btn-ghost wide" data-step="back">' + NL.t.scnBack + '</button></div></div>';
      }

      return '<div class="lesson">' +
        '<div class="lesson-head">' +
        '<button class="iconbtn" data-step="back" aria-label="' + NL.t.back + '">' + NL.ui.I.back + '</button>' +
        '<div class="head-title"><b>' + NL.gloss.prose(NL.gloss.of(s.title)) + '</b><i>' + esc(NL.gloss.of(s.place)) + '</i></div>' +
        '<span class="pill">' + Math.min(P.at + 1, s.steps.length) + '/' + s.steps.length + '</span>' +
        '</div>' +
        '<div class="lesson-body"><div class="stage chat">' + transcript + '</div></div>' +
        '<div class="foot chat-foot"><div class="foot-in col">' + panel + '</div></div>' +
        '</div>';
    },

    /* La dernière réplique reste au-dessus du panneau, quelle que soit sa hauteur : une réplique de plus mène à la fin, comme
       quand on y était déjà. Qui a fait défiler vers le haut pour relire y reste, tant que rien ne s'ajoute. */
    after() {
      const body = document.querySelector('.lesson-body');
      if (!P || !body) return;
      body.scrollTop = P.top === null || P.log.length > P.shown ? body.scrollHeight : P.top;
      P.shown = P.log.length; P.body = body;
    },

    click(el, d) {
      if (d.step === 'back') { P = null; NL.ui.go('praten'); return; }
      if (d.step === 'again') { const id = P.scn.id; P = null; open(id); NL.ui.render(); return; }
      if (d.step === 'next') { advanceThem(); NL.ui.render(); return; }
      if (d.choice !== undefined) {
        if (P.phase !== 'choose') return;
        P.choice = +d.choice; P.phase = 'speak'; P.speech = fresh(); P.tried++;
        NL.ui.render(); return;
      }
      /* Everything below belongs to your speaking turn and must not fire outside it. */
      if (P.phase !== 'speak') return;
      if (d.mic !== undefined) return mic(d.mic);
      if (d.rec !== undefined) return recAction(d.rec);
      if (d.self !== undefined) { P.speech.selfRated = d.self === '1'; commit(d.self === '1', null); return; }
      if (d.act === 'accept') { commit(!!P.speech.ok, NL.ex.wordScore(P.speech.parts)); return; }
    },
    key(e) {
      if (!P) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        const b = document.querySelector('[data-step="next"],[data-act="accept"]');
        if (b) b.click();
      }
      if (e.key === 'm') { const b = document.querySelector('[data-mic]'); if (b) { e.preventDefault(); b.click(); } }
      if (/^[1-3]$/.test(e.key) && P.phase === 'choose') {
        const b = document.querySelector('[data-choice="' + (+e.key - 1) + '"]');
        if (b) b.click();
      }
    },
    /* La conversation en cours est abandonnée (la question d'un appareil retenu, shell.js) : rouverte, elle part du début. */
    abandon() { P = null; }
  };

  function commit(ok, score) {
    const step = P.scn.steps[P.at];
    if (!step || !step.you || P.choice == null) return;
    const c = step.you.choices[P.choice];
    if (ok) P.spoken++;
    P.log.push(Object.assign({ who: 'you', nl: c.nl }, NL.gloss.meaning(c), { score: score }));
    P.at++;
    if (c.reply) {
      P.log.push(Object.assign({ who: 'them', nl: c.reply.nl, be: c.reply.be }, NL.gloss.meaning(c.reply)));
      say(c.reply.be || c.reply.nl);
      P.phase = P.at < P.scn.steps.length ? (P.scn.steps[P.at].them ? 'them' : 'choose') : 'done';
      if (P.phase === 'done') finish();
      NL.ui.render();
      return;
    }
    advanceThem();
    NL.ui.render();
  }

  function recAction(action) {
    const sp = P.speech;
    const target = P.scn.steps[P.at].you.choices[P.choice].nl;
    if (action === 'stop') { NL.speech.stopRecord(); return; }
    if (action === 'play') { NL.speech.playRecording(); return; }
    if (action === 'both') { NL.speech.playBoth(target); return; }
    sp.recState = 'rec'; sp.recErr = null; NL.audio.mic(); NL.ui.render();
    NL.speech.record({
      onstart: () => { sp.recTimer = setTimeout(() => NL.speech.stopRecord(), 7000); },
      onstop: () => { if (!P) return; clearTimeout(P.speech.recTimer); P.speech.recState = 'done'; NL.ui.render(); },
      onerror: k => { if (!P) return; P.speech.recState = 'idle'; P.speech.recErr = k; NL.ui.render(); }
    });
  }

  function mic(action) {
    const sp = P.speech;
    const step = P.scn.steps[P.at];
    const target = step.you.choices[P.choice].nl;
    if (action === 'stop') { if (!NL.speech.finish()) { sp.phase = 'idle'; NL.ui.render(); } return; }
    sp.phase = 'listening'; sp.partial = ''; sp.error = null;
    NL.audio.mic(); NL.ui.render();
    NL.speech.listen({
      onpartial: t => { if (P && P.speech.phase === 'listening') { P.speech.partial = t; NL.ui.render(); } },
      onerror: k => { if (!P) return; P.speech.phase = 'idle'; P.speech.error = k; P.speech.tries++; NL.ui.render(); },
      onend: (text, alts) => {
        if (!P || P.speech.phase !== 'listening') return;
        const r = NL.speech.score(alts && alts.length ? alts : [text], target);
        Object.assign(P.speech, { phase: 'done', tries: P.speech.tries + 1, pct: r.pct, parts: r.parts, heard: r.heard, ok: r.pass });
        if (r.pass) NL.audio.ok(); else NL.audio.no();
        NL.ui.render();
      }
    });
  }

  /* The speak exercise's microphone panel (NL.ex.micPanel), so the microphone always behaves the
     same. A turn differs by what follows the score: a retry until the third try, the exercise's rule
     (NL.ex.retryButton), and a button that always accepts the turn and moves on. */
  const TURN = {
    icon: 32,
    after: sp => '<div class="mic-actions">' + NL.ex.retryButton(sp, () => NL.t.replay) +
      '<button class="btn ' + (sp.ok ? 'btn-good' : 'btn-ghost') + '" data-act="accept">' + (sp.ok ? NL.t.next : NL.t.micAnyway) + '</button>' +
      '</div>'
  };
})();
