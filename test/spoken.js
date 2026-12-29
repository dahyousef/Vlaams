const fs = require('fs'), path = require('path');
const browser = require('./lib/browser');
const ROOT = process.argv[2];
const spoken = require(path.resolve(ROOT, 'tools/audio/lib/spoken'));
let fails = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { console.log('  FAIL: ' + m); fails++; } };
const same = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ' : attendu ' + JSON.stringify(b) + ', obtenu ' + JSON.stringify(a));
const ALL = spoken.strings(ROOT);

console.log('LA LISTE');
const IDS = ['ex.recall', 'ex.dictation', 'ex.speak', 'session.match', 'ex.article', 'home.grammar-sheet', 'lezen.sentence', 'library.words', 'library.sheets',
  'library.register.std', 'library.register.be', 'library.loans', 'library.faux', 'library.fauxEn', 'mistakes.list', 'dehet.rule-example',
  'scenario.them-line', 'scenario.your-choice', 'scenario.reply-line', 'listen.clip', 'listen.shadow-model', 'doctor.test'];
same(spoken.SITES.map(s => s.id), IDS, 'les 22 endroits, dans l’ordre');
same(ALL.length, 3842, 'textes distincts');
same(ALL.reduce((n, s) => n + s.text.length, 0), 66413, 'somme des longueurs');
same(ALL.filter(s => s.token).length, 118, 'textes à jeton');
const NL0 = spoken.page(ROOT);
const ROWS = spoken.rows(NL0);
same(ROWS.length, 13591, 'lignes');
same(ALL.filter(s => s.unit).length, 3502, 'textes dans une unité');
same(new Set(ALL.map(s => s.text)).size, ALL.length, 'aucun texte deux fois');
ok(ALL.every(s => s.sites.every(id => IDS.indexOf(id) >= 0)), 'chaque endroit cité est connu');
ok(!ALL.some(s => /\{naam\}|\{stad\}|\{bedrijf\}|«NAAM»|«STAD»|«BEDRIJF»/.test(s.text)), 'aucun jeton dans un texte');
ok(ALL.some(s => s.token && /Tom|Gent|Novatech/.test(s.text)), 'un texte à jeton porte le nom par défaut');
ok(spoken.SITES.every(s => typeof s.list === 'function' && s.where && typeof s.where === 'object'), 'chaque endroit a sa liste et son where');
same(spoken.strings(ROOT).map(s => s.text), ALL.map(s => s.text), 'deux appels, les mêmes textes dans le même ordre');
const order = NL0.content.units.map(u => u.id);
const firstUnit = {};
ROWS.forEach(r => {
  if (!r.unit) return;
  const k = r.text;
  if (firstUnit[k] === undefined || order.indexOf(r.unit) < order.indexOf(firstUnit[k])) firstUnit[k] = r.unit;
});
ok(ALL.every(s => (s.unit || null) === (firstUnit[s.text] || null)), 'chaque unité est la première des unités de ses lignes');
const unitsOf = {};
ROWS.forEach(r => { if (r.unit) (unitsOf[r.text] = unitsOf[r.text] || new Set()).add(r.unit); });
ok(Object.keys(unitsOf).some(k => unitsOf[k].size > 1), 'un texte au moins est dit par deux unités');
console.log('  ' + spoken.SITES.length + ' endroits, ' + ALL.length + ' textes distincts, ' + ALL.filter(s => s.token).length + ' à jeton, ' + ALL.filter(s => s.unit).length + ' dans une unité');

console.log('GARDE 1 : TOUT APPEL EST DÉCLARÉ');
const n = (rx, s) => (s.match(rx) || []).length;
same([n(spoken.CALL, 'say(x)'), n(spoken.CALL, 'NL.speech.say(x)'), n(spoken.CALL, 'function say(text) {'), n(spoken.CALL, 'essay(x) display(x)')], [1, 1, 0, 0], 'say(');
same([n(spoken.BOTH, 'NL.speech.playBoth(t)'), n(spoken.BOTH, 'function playBoth(text) {'), n(spoken.BOTH, 'playBoth,')], [1, 0, 0], 'playBoth(');
same([n(spoken.ATTR, ' data-say="a" data-say="b"'), n(spoken.ATTR, '[data-say]'), n(spoken.ATTR, 'data-slow="1"')], [2, 0, 0], 'data-say=');
const found = spoken.count(ROOT);
same(spoken.unaccounted(ROOT), [], 'le code de src/ et les SITES disent la même chose');
ok(found['src/ui/library.js'] === 8, 'library.js en a 8');
const plus = spoken.unaccounted(ROOT, spoken.SITES, Object.assign({}, found, { 'src/ui/library.js': 9, 'src/ui/nouveau.js': 1 }));
ok(plus.length === 2 && /library\.js : 9 .*1 de plus/.test(plus[0]) && /nouveau\.js : 1 .*0 déclaré.*1 de plus/.test(plus[1]), 'un appel que rien ne déclare échoue');
const less = spoken.SITES.map(s => s.id === 'library.faux' ? Object.assign({}, s, { where: {} }) : s);
ok(spoken.unaccounted(ROOT, less).some(m => /library\.js : 8 .*7 déclaré.*1 de plus/.test(m)), 'un appel dont l’entrée perd son where échoue');
const extra = spoken.SITES.concat([{ id: 'x', where: { 'src/ui/doctor.js': 1, 'src/ui/ancien.js': 2 }, list: () => [] }]);
ok(spoken.unaccounted(ROOT, extra).length === 2 && spoken.unaccounted(ROOT, extra).every(m => /de trop/.test(m)), 'une déclaration que le code ne tient plus échoue');
console.log('  ' + Object.keys(found).length + ' fichiers de src/ comptés, ' + Object.keys(found).reduce((s, k) => s + found[k], 0) + ' appels et data-say, le routeur du toucher compris');

console.log('GARDE 2 : TOUT TEXTE ENTENDU EST DANS LA LISTE');
const T0 = Date.parse('2026-10-05T08:00:00Z');
const B = browser.open({
  root: ROOT, seed: browser.SEED, now: T0, ua: browser.UA.EDG, byId: 'stub', media: true,
  voices: [{ name: 'Microsoft Bart - Dutch (Belgium)', lang: 'nl-BE', localService: true }]
});
const NL = B.NL, S = NL.screens.sessie, DAY = 86400000, PAT = NL.content.patterns || [];
/* Un micro qui enregistre (celui de browser.js refuse), pour qu'un tour de parole se joue comme le joue une personne.
   Le « then » répond dans le tour même, et les minuteurs 'sync' arrêtent l'enregistrement au bout de son temps limite. */
B.ctx.navigator.mediaDevices.getUserMedia = () => ({ then: done => { done({ getTracks: () => [] }); return { catch() {} }; } });
B.ctx.MediaRecorder = function () {
  this.state = 'inactive';
  this.start = () => { this.state = 'recording'; };
  this.stop = () => { this.state = 'inactive'; this.onstop(); };
};
const answer = require('./lib/answer')(B);
const NAMES = ['recall', 'dictation', 'speak', 'article', 'match', 'fouten', 'woorden', 'spiek', 'register', 'dehet', 'lezen', 'grammaire', 'scenario', 'luisteren', 'shadow', 'doctor'];

const unesc = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const buttons = html => (html.match(/data-say="[^"]*"/g) || []).map(a => unesc(a.slice(10, -1)));
const heard = {};
const mark = () => B.spoken.length;
const took = (kind, since) => { heard[kind] = (heard[kind] || []).concat(B.spoken.slice(since).map(s => s.text)); };
const tapAll = kind => {
  buttons(B.app.innerHTML).forEach(v => { const m = mark(); B.tap({ say: v }); took(kind, m); });
};

process.exitCode = 1;   // une attente qui ne finit jamais ne doit pas passer : le code ne tombe à 0 qu'à la fin
NL.state.open().then(() => {
  NL.content.refresh();

  /* 1. Les séances. */
  const KINDS = ['recall', 'dictation', 'speak', 'article', 'match'];
  const shown = {};
  let played = 0;
  for (let day = 0; day < 60; day++) {
    if (day >= 12 && KINDS.every(k => shown[k])) break;
    B.clock.set(T0 + day * DAY);
    if (!S.begin('vandaag')) continue;
    NL.ui.go('sessie');
    let last = mark(), turn = 0;
    while (S.peek() && turn < 60) {
      const c = S.peek(), wasMatch = c.ex === 'match';
      shown[c.ex] = true;
      took(c.ex, last);
      tapAll(c.ex);
      const m = mark();
      if (turn % 7 === 3 && !wasMatch) answer.wrong(); else answer.right();
      took(c.ex, m);
      answer.next(wasMatch);
      last = mark();
      turn++;
      if (B.app.innerHTML.indexOf('done-stage') >= 0) break;
    }
    S.abandon();
    played++;
  }
  ok(KINDS.every(k => shown[k]), 'les séances ont montré les cinq sortes d’exercice : ' + KINDS.filter(k => !shown[k]).join(', '));
  NL.ui.go('fouten'); tapAll('fouten');

  /* 2. Les écrans de la bibliothèque. */
  B.clock.set(T0);
  NL.content.allItems().forEach(it => { NL.srs.seed(it, 6); const r = NL.state.rec(it.id); r.due = T0 + 30 * DAY; NL.state.setRec(r); });
  NL.ui.go('woorden'); tapAll('woorden');
  NL.content.sheets.forEach(sh => { NL.ui.go('spiek', sh.id); tapAll('spiek'); });
  NL.ui.go('register'); tapAll('register');
  NL.ui.go('dehet'); tapAll('dehet');
  NL.content.texts().forEach(t => { NL.ui.go('lezen', t.unit); tapAll('lezen'); });
  [0, Math.floor(PAT.length / 2), PAT.length - 1].forEach(k => {
    if (!PAT[k]) return;
    NL.ui.go('leerpad'); B.tap({ act: 'gram', id: PAT[k].id }); tapAll('grammaire'); NL.ui.closeSheet();
  });

  /* 3. Les conversations, deux fois : le premier choix, puis le dernier. Ce que la scène dit d'elle-même (la réplique
     de l'autre à l'ouverture et après chaque pas, la réponse à un choix) est pris depuis le dernier pas, et chaque
     haut-parleur par tapAll : chaque son une seule fois. */
  [0, 1].forEach(pass => {
    NL.content.scenarios.forEach(s => {
      let last = mark();
      NL.ui.go('scenario', s.id);
      for (let i = 0; i < 60; i++) {
        took('scenario', last);
        tapAll('scenario');
        last = mark();
        const html = B.app.innerHTML;
        let d;
        if (html.indexOf('data-step="next"') >= 0) d = { step: 'next' };
        else if (html.indexOf('data-choice=') >= 0) d = { choice: pass === 0 ? '0' : String((html.match(/data-choice="/g) || []).length - 1) };
        else if (html.indexOf('data-self=') >= 0) d = { self: '1' };
        else if (html.indexOf('data-rec="start"') >= 0) d = { rec: 'start' };
        else if (html.indexOf('data-act="accept"') >= 0) d = { act: 'accept' };
        else break;
        NL.screens.scenario.click({ dataset: d }, d);
      }
      took('scenario', last);
    });
  });

  /* 4. Luisteren. */
  for (let run = 0; run < 8; run++) {
    const mode = run % 2 === 0 ? 'begrijpen' : 'nazeggen';
    NL.ui.go('luisteren'); B.tap({ act: mode });
    for (let t = 0; t < 40 && B.app.innerHTML.indexOf('lesson-head') >= 0; t++) {
      const since = mark();
      B.tap({ act: 'replay' }); B.tap({ act: 'slow' });
      took('luisteren', since);
      tapAll('luisteren');
      if (B.app.innerHTML.indexOf('data-act="giveup"') >= 0) B.tap({ act: 'giveup' });
      B.tap({ act: 'next' });
      took('luisteren', since);
    }
  }
  const clips = NL.content.listenClips();
  heard.shadow = [];
  clips.forEach(c => { heard.shadow = heard.shadow.concat(buttons(NL.ex.micPanel({ phase: 'idle', tries: 0, recState: 'done' }, c.nl))); });
  ok(heard.shadow.length === clips.length, 'le panneau du micro, une fois l’enregistrement fait, offre le modèle pour chaque clip');
  ok(fs.readFileSync(path.join(ROOT, 'src/ui/listen.js'), 'utf8').indexOf('NL.ex.micPanel(sp, c.nl, SHADOW)') >= 0, 'listen.js passe le texte du clip au panneau du micro');

  /* 5. Le docteur. */
  NL.ui.go('doctor');
  const since = mark();
  B.tap({ act: 'play' });
  took('doctor', since);
  same(heard.doctor, [spoken.DOCTOR_TEST], 'le docteur dit la phrase que la liste connaît');

  /* Le verdict. */
  NAMES.forEach(k => ok((heard[k] || []).length > 0, 'l’écran « ' + k + ' » n’a rien dit'));
  const inList = new Set(ALL.map(s => s.text));
  const all = [];
  NAMES.forEach(k => (heard[k] || []).forEach(t => all.push({ name: k, text: t })));
  const out = all.filter(h => !inList.has(h.text));
  ok(out.length === 0, out.length + ' texte(s) entendu(s) hors de la liste : ' + out.slice(0, 5).map(h => h.name + ' : « ' + h.text + ' »').join(' ; '));
  const without = new Set(spoken.strings(ROOT, spoken.SITES.filter(s => s.id !== 'library.faux' && s.id !== 'library.fauxEn')).map(s => s.text));
  const lost = ALL.filter(s => !without.has(s.text));
  ok(lost.length > 0 && lost.some(s => all.some(h => h.text === s.text)), 'la garde échoue quand une entrée manque : un texte perdu a bien été entendu');
  console.log('  ' + NAMES.length + ' sortes d’écran, ' + all.length + ' textes entendus, ' + new Set(all.map(h => h.text)).size + ' distincts, ' + (out.length === 0 ? '' : 'PAS ') + 'tous dans la liste');
  console.log(fails ? fails + ' ÉCHEC(S) sur ' + checks : 'TOUT PASSE : ' + checks + ' vérifications');
  process.exitCode = fails ? 1 : 0;
}).catch(e => { console.log('  FAIL: ' + (e && e.stack || e)); console.log('1 ÉCHEC(S) sur ' + (checks + 1)); process.exitCode = 1; });
