/* Full user journey with a Dutch voice installed.
   Walks every screen and every flow the way a person would, and reports
   anything that throws, renders empty, or contradicts itself. */
const browser = require('./lib/browser');
const { text } = require('./lib/langs');
const { budgetAnew } = require('./lib/seed');
const { meter } = require('./lib/silence');
const ROOT = process.argv[2];
const VOICE = process.argv[3] || 'nl-BE';
const BROWSER = process.argv[4] || 'OPR';

let fails = 0, checks = 0;
/* wait-suite.sh takes a long silence in the suite's file for a hung suite (#177). The journey measures its own longest
   silence, and fails at half that bound: everything it writes goes through say(). */
const silence = meter(ROOT);
const say = silence.writer();
const ok = (c, m) => { checks++; if (!c) { say('   ✗ ' + m); fails++; } };
const head = s => say('\n' + s);

const voices = VOICE === 'none' ? [{ name: 'Microsoft Hazel', lang: 'en-GB' }]
  : VOICE === 'nl-NL' ? [{ name: 'Microsoft Frank', lang: 'nl-NL' }, { name: 'Microsoft Hazel', lang: 'en-GB' }]
    : [{ name: 'Microsoft Bart - Dutch (Belgium)', lang: 'nl-BE', localService: true },
       { name: 'Microsoft Dena Online (Natural) - Dutch (Belgium)', lang: 'nl-BE', localService: false },
       { name: 'Microsoft Frank', lang: 'nl-NL', localService: true }, { name: 'Microsoft Hazel', lang: 'en-GB' }];

/* Opera définit l'API de reconnaissance sans service derrière : pas de stub. */
const B = browser.open({
  root: ROOT, seed: browser.SEED, ua: browser.UA[BROWSER], voices, media: true, byId: 'stub',
  recogniser: BROWSER === 'APP' ? 'no-service' : BROWSER !== 'OPR', installed: BROWSER === 'APP' ? 'navigator' : null,
  location: { origin: 'https://claude.ai', href: 'https://claude.ai/x' },
  onTimerError: e => { say('   ✗ timer threw: ' + e.message); fails++; }
});
const NL = B.NL, U = NL.util, ctx = B.ctx, app = B.app, listeners = B.listeners, spoken = B.spoken;

/* Drives a screen's click handler the way the shell would. */
function tap(screen, data) {
  const S = NL.screens[screen];
  if (!S || !S.click) return;
  try { S.click({ dataset: data }, data); }
  catch (e) { say('   ✗ click ' + screen + ' ' + JSON.stringify(data) + ' threw: ' + e.message); fails++; }
}
function view(screen, arg) {
  try {
    const html = NL.screens[screen].render(arg);
    ok(typeof html === 'string' && html.length > 200, screen + ' rendered almost nothing');
    ok(html.indexOf('undefined') < 0, screen + ' printed the word "undefined"');
    ok(html.indexOf('[object Object]') < 0, screen + ' printed [object Object]');
    ok(html.indexOf('NaN') < 0, screen + ' printed NaN');
    ok(!/\d\s?%/.test(text(html)), screen + ' shows a percentage');
    return html;
  } catch (e) { say('   ✗ ' + screen + ' render threw: ' + e.message); fails++; return ''; }
}

(async () => {
  await NL.state.open();
  NL.content.refresh();
  /* app.js has already bound the shell on load — binding again would double every click. */

  say('USER JOURNEY — voice ' + VOICE + ', browser ' + NL.speech.browserName());

  /* ---------------------------------------------------------- 1. voice */
  head('1. Voice and microphone');
  const v = NL.speech.voiceInfo();
  say('   quality=' + v.quality + '  name=' + (v.name || '—') + '  capability=' + NL.speech.capability().id);
  if (VOICE === 'nl-BE') {
    ok(v.quality === 'be', 'a Flemish voice is installed but the app did not select it');
    ok(v.name && /Belgium/.test(v.name), 'wrong voice chosen: ' + v.name);
    /* Windows a les deux générations : la neuronale doit gagner, et la locale
       reprendre la main hors ligne, sinon l’exercice devient muet. */
    ok(/Natural/.test(v.name), 'neural Flemish voice not preferred: ' + v.name);
    ctx.navigator.onLine = false;
    ok(/Bart/.test(NL.speech.voiceInfo().name), 'offline should fall back to a local voice: ' + NL.speech.voiceInfo().name);
    ctx.navigator.onLine = true;
  }
  NL.speech.say('Goeiedag');
  ok(spoken.length > 0, 'nothing was spoken');
  ok(spoken[0].lang === (VOICE === 'nl-BE' ? 'nl-BE' : 'nl-NL'), 'wrong utterance language: ' + spoken[0].lang);
  /* L'app installée sur un iPhone essaie : l'API est là, et rien ne dit d'avance si iOS y répond. Le premier essai dit
     « pas de service » ; à partir de là, tout le parcours est celui d'un navigateur sans reconnaissance. */
  if (BROWSER === 'APP') {
    ok(NL.util.installed() === true, 'the home-screen app does not know it is installed');
    ok(NL.speech.listenBlocked() === null && NL.speech.noService() === null, 'the installed app gave up on recognition before trying it');
    const told = [];
    NL.speech.listen({ onerror: k => told.push(k) });
    ok(told.join() === 'browser', 'no recognition service was reported as « ' + told.join() + ' »');
    ok(NL.speech.micRefused() === false, 'no recognition service was taken for a refused microphone');
  } else ok(NL.util.installed() === false, 'a browser tab takes itself for the installed app');
  const noRecogniser = BROWSER === 'OPR' || BROWSER === 'IOS' || BROWSER === 'APP';
  ok(NL.speech.listenBlocked() === (noRecogniser ? 'browser' : null), 'wrong recogniser verdict');
  ok(NL.speech.noService() === (BROWSER === 'OPR' ? 'opera' : noRecogniser ? 'ios' : null), 'wrong reason for the missing recogniser');
  /* « Noté, accent du nord » ne se dit que s'il y a une voix du nord. */
  const wantCapability = noRecogniser ? 'compare' : VOICE === 'nl-BE' ? 'full' : VOICE === 'nl-NL' ? 'scored' : 'novoice';
  ok(NL.speech.capability().id === wantCapability, 'wrong speech capability: ' + NL.speech.capability().id + ', expected ' + wantCapability);

  /* home must not nag about the voice once a Flemish one exists */
  const home0 = view('vandaag');
  if (VOICE === 'nl-BE') ok(home0.indexOf('notice') < 0, 'still warning about the voice after a Flemish one is installed');
  else ok(home0.indexOf('notice') >= 0, 'not warning about a missing/northern voice');

  /* ---------------------------------------------------------- 2. every screen */
  head('2. Every screen renders');
  ['vandaag', 'leerpad', 'praten', 'luisteren', 'meer', 'woorden', 'spiek',
   'register', 'klanken', 'dehet', 'doctor', 'fouten'].forEach(s => view(s));
  NL.content.sheets.forEach(sh => view('spiek', sh.id));
  say('   ' + (12 + NL.content.sheets.length) + ' screens drawn');

  /* ---------------------------------------------------------- 3. no placement */
  head('3. No placement test');
  ok(!NL.screens.placement, 'the placement screen still exists');
  ok(view('vandaag').indexOf('placement') < 0 && view('meer').indexOf('placement') < 0, 'a screen still leads to the placement test');
  say('   nothing asks the learner to prove what they know before starting');

  /* ---------------------------------------------------------- 4. every exercise */
  head('4. Every exercise type, driven to a correct answer');
  const S = NL.screens.sessie;
  const seen = {};
  /* A right answer is already on screen: the chosen label, the tiles, the typed or
     heard text. The panel does not print it again in bold. « article » answers with
     its word, « corrige », « open » and « match » give nothing to compare, and
     neither does a spoken answer rated by hand. */
  const GIVES = ['pick', 'recall', 'bank', 'order', 'cloze', 'dictation', 'type', 'intrus', 'vlaams'];
  let unrepeated = 0;
  for (let round = 0; round < 14; round++) {
    /* Push items up the ladder so later rungs actually appear. */
    const rung = round % (NL.srs.MAX_STAGE + 1);
    NL.content.allItems().forEach(it => {
      const r = NL.state.rec(it.id);
      if (r) { r.stage = Math.min(NL.srs.MAX_STAGE, rung); r.due = 0; NL.state.setRec(r); }
      else NL.srs.seed(it, rung);
    });
    NL.state.allRecs().forEach(r => { r.due = 0; NL.state.setRec(r); });
    /* Each round is a day of its own: the day's budget starts again. With everything due, a
       session has forty places, and three of them spent the 120 of one day before the rungs
       that speak were reached. */
    budgetAnew(NL);
    /* A line a round: on the maintainer's desktop the fourteen rounds once ran past wait-suite.sh's bound with
       nothing written, and it took the journey for hung. */
    const roundLine = '   ' + ('round ' + round).padEnd(12) + 'every item due, on rung ' + rung;
    if (!S.begin('vandaag')) { say(roundLine + ', no session'); continue; }
    let turns = 0, shown = 0;
    while (turns++ < 40) {
      const c = S.peek();
      if (!c) break;
      seen[c.ex] = (seen[c.ex] || 0) + 1;
      shown++;
      let html = '';
      try { html = S.render(); } catch (e) { say('   ✗ ' + c.ex + ' render threw: ' + e.message); fails++; break; }
      if (html.indexOf('done-stage') >= 0) break;
      ok(html.indexOf('undefined') < 0, c.ex + ' printed "undefined"');

      const ex = NL.ex.get(c.ex), task = c.task;
      if (c.ex === 'match') {
        for (let k = 0; k < task.pairs.length; k++) {
          tap('sessie', { match: 'l' + k, k: String(k), side: 'l' });
          tap('sessie', { match: 'r' + k, k: String(k), side: 'r' });
        }
        continue;
      }
      if (task.opts) {
        const i = task.opts.findIndex(o => o.ok);
        tap('sessie', { opt: String(i < 0 ? 0 : i) });
      }
      if (task.bank) {
        const want = U.tiles(ex.answer(task)), used = new Set();
        want.forEach(w => {
          const i = task.bank.findIndex((b, k) => !used.has(k) && U.norm(b) === U.norm(w));
          if (i >= 0) { used.add(i); tap('sessie', { pick: String(i) }); }
        });
      }
      if (c.ex === 'corrige') tap('sessie', { opt: String(task.faulty) });
      if (c.ex === 'open') S.input({ classList: { contains: n => n === 'textin' }, value: task.task.model });
      if (c.ex === 'type' || (c.ex === 'dictation' && !task.bank)) {
        S.input({ classList: { contains: n => n === 'textin' }, value: ex.answer(task) });
      }
      if (c.ex === 'speak') {
        if (NL.speech.listenBlocked()) { tap('sessie', { rec: 'start' }); tap('sessie', { self: '1' }); }
        else { ctx.__saidNext = ex.answer(task); tap('sessie', { mic: 'start' }); }
      }
      tap('sessie', { check: '1' });
      const after = S.render();
      if (c.ex !== 'match') ok(after.indexOf('foot ok') >= 0 || after.indexOf('foot no') >= 0, c.ex + ' gave no verdict');
      if (c.ex !== 'match') ok(after.indexOf('foot no') < 0, c.ex + ' rejected a correct answer');
      if (GIVES.indexOf(c.ex) >= 0 || (c.ex === 'speak' && !NL.speech.listenBlocked())) {
        /* L'option de « recall » a pu laisser tomber une précision (#129) : le pied la rend, et ne
           redit le sens que dans ce cas-là. */
        const dropped = c.ex === 'recall' && task.opts.filter(o => o.ok)[0].label !== ex.answer(task);
        if (dropped) ok(after.indexOf('>' + U.esc(ex.answer(task)) + '</b></p>') >= 0, 'recall does not give back the precision its option dropped: ' + ex.answer(task));
        else ok(!/<p><b[^>]*>/.test(after), c.ex + ' prints the right answer just given again, in bold');
        unrepeated++;
      }
      ok(!/\d\s?%/.test(text(after)), c.ex + ' shows a percentage after the answer');
      tap('sessie', { next: '1' });
    }
    S.abandon();
    say(roundLine + ', ' + shown + ' exercises');
  }
  Object.keys(seen).sort().forEach(k => say('   ' + k.padEnd(12) + seen[k]));
  ['pick', 'article', 'bank', 'cloze', 'dictation', 'type', 'speak', 'order'].forEach(k =>
    ok(seen[k] > 0, 'exercise type never appeared: ' + k));
  ok(unrepeated > 0, 'no right answer was checked against the panel');

  /* ---------------------------------------------------------- 5. scenario */
  head('5. A scenario, all the way through');
  NL.content.scenarios.forEach(scn => {
    NL.ui.go('scenario', scn.id);
    let g = 0, said = 0;
    while (g++ < 60) {
      const html = NL.screens.scenario.render(scn.id);
      if (html.indexOf('scn-done') >= 0) break;
      ok(html.indexOf('undefined') < 0, scn.id + ' printed "undefined"');
      if (html.indexOf('data-step="next"') >= 0) { tap('scenario', { step: 'next' }); continue; }
      if (html.indexOf('data-choice=') >= 0) { tap('scenario', { choice: '0' }); continue; }
      tap('scenario', { self: '1' }); said++;
    }
    ok(NL.screens.scenario.render(scn.id).indexOf('scn-done') >= 0, scn.id + ' never reached the end');
    say('   ' + scn.id.padEnd(12) + g + ' steps, ' + said + ' spoken turns');
  });
  ok((NL.state.meta().scenariosDone || []).length === NL.content.scenarios.length, 'not every scenario was recorded as done');

  /* ---------------------------------------------------------- 6. listening */
  head('6. Listening, both modes');
  ['begrijpen', 'nazeggen'].forEach(mode => {
    tap('luisteren', { act: 'menu' });
    tap('luisteren', { act: mode });
    let g = 0;
    while (g++ < 40) {
      const html = NL.screens.luisteren.render();
      if (html.indexOf('done-stage') >= 0) break;
      ok(html.indexOf('undefined') < 0, 'listening ' + mode + ' printed "undefined"');
      if (mode === 'begrijpen' && html.indexOf('data-act="next"') < 0) tap('luisteren', { opt: '0' });
      tap('luisteren', { act: 'next' });
    }
    ok(NL.screens.luisteren.render().indexOf('done-stage') >= 0, 'listening ' + mode + ' never finished');
    say('   ' + mode.padEnd(12) + g + ' clips');
  });

  /* ---------------------------------------------------------- 7. own words */
  head('7. Word list: search, add, delete');
  tap('woorden', { act: 'addform' });
  const before = NL.state.customs().length;
  Object.assign(B.fields, { 'add-nl': 'de vergaderzaal', 'add-gloss': 'la salle de réunion', 'add-be': '' });
  tap('woorden', { act: 'addsave' });
  ok(NL.state.customs().length === before + 1, 'adding a word did nothing');
  const mine = NL.state.customs()[0];
  ok(NL.content.byId(mine.id), 'the added word never reached the scheduler');
  ok(view('woorden').indexOf('vergaderzaal') >= 0, 'the added word is not in the list');
  NL.screens.woorden.input({ id: 'wsearch', value: 'vergader' });
  ok(view('woorden').indexOf('vergaderzaal') >= 0, 'search cannot find the word just added');
  NL.screens.woorden.input({ id: 'wsearch', value: '' });
  tap('woorden', { del: mine.id });
  ok(NL.state.customs().length === before, 'deleting a word did nothing');
  say('   add, find, delete all work');

  /* ---------------------------------------------------------- 8. settings */
  head('8. Settings');
  const fire = data => {
    const el = { dataset: data, closest: () => ({ dataset: data }) };
    (listeners.click || []).forEach(f => { try { f({ target: { closest: () => el } }); } catch (e) { say('   ✗ settings ' + JSON.stringify(data) + ' threw: ' + e.message); fails++; } });
  };
  NL.ui.openSheet('instellingen');
  ['system', 'light', 'dark'].forEach(th => { fire({ theme: th }); ok(NL.state.meta().theme === th, 'theme ' + th + ' did not stick'); });
  const wasFlemish = NL.state.meta().showFlemish !== false;
  fire({ toggle: 'showFlemish' });
  ok((NL.state.meta().showFlemish !== false) !== wasFlemish, 'the Flemish toggle did nothing');
  fire({ toggle: 'showFlemish' });
  fire({ export: '1' });
  say('   theme, toggles and export all respond');

  /* Thème Sombre ou Clair : <html data-theme> est un ancêtre de chaque bouton.
     closest('[data-theme]') le trouvait, et chaque clic de réponse devenait un
     changement de thème. On clique « Passer » avec ce thème actif. */
  NL.ui.closeSheet();
  fire({ theme: 'dark' });
  const htmlEl = { dataset: { theme: 'dark' } };
  const skipEl = { dataset: { skip: '1' } };
  app.contains = el => el !== htmlEl;
  NL.state.setMeta({ exDay: null, exToday: 0 });
  S.begin('vandaag'); NL.ui.go('sessie');
  const beforeSkip = NL.screens.sessie.render();
  (listeners.click || []).forEach(f => f({ target: { closest: sel => sel.indexOf('[data-skip]') >= 0 ? skipEl : sel.indexOf('[data-theme]') >= 0 ? htmlEl : null } }));
  const afterSkip = NL.screens.sessie.render();
  ok(beforeSkip.indexOf('data-next=') < 0 && afterSkip.indexOf('data-next=') >= 0, 'with the dark theme on, tapping an answer button does nothing (the click is read as a theme change)');
  S.abandon(); NL.ui.go('vandaag');
  fire({ theme: 'system' });
  say('   dark theme: answer buttons still respond');

  /* ---------------------------------------------------------- 9. backup */
  head('9. Backup round trip');
  const dump = JSON.stringify(NL.state.exportAll());
  const n = NL.srs.counts().seen, xp = NL.state.meta().xp;
  NL.state.clearAll();
  ok(NL.srs.counts().seen === 0, 'wipe left data behind');
  ok(NL.state.importAll(JSON.parse(dump)), 'import refused its own export');
  ok(NL.srs.counts().seen === n, 'restore lost items: ' + NL.srs.counts().seen + ' of ' + n);
  ok(NL.state.meta().xp === xp, 'restore lost XP');
  ok(NL.state.importAll({ app: 'something-else' }) === false, 'import accepted a foreign file');
  ok(NL.state.importAll(null) === false, 'import accepted null');
  say('   ' + n + ' items and ' + xp + ' XP survived a wipe');

  /* ---------------------------------------------------------- 10. doctor */
  head('10. Audio doctor');
  const d0 = view('doctor');
  if (VOICE === 'nl-BE') ok(d0.indexOf(NL.t.docFixDone) >= 0, 'doctor does not confirm the installed Flemish voice');
  else ok(d0.indexOf('docFix') >= 0 || d0.indexOf(NL.util.esc(NL.t.docFixSteps[0])) >= 0, 'doctor does not offer the install steps');
  tap('doctor', { act: 'play' });
  tap('doctor', { act: 'heard-yes' });
  tap('doctor', { act: 'recheck' });
  tap('doctor', { act: 'rec' });
  await new Promise(r => setImmediate(r));
  const d1 = view('doctor');
  ok(d1.indexOf(BROWSER === 'APP' ? NL.t.capabilityRefusedNoteApp : NL.t.capabilityRefusedNote) >= 0, 'doctor did not explain the blocked microphone');
  /* Après un refus, le niveau affiché ne peut plus prétendre que tout marche. */
  ok(NL.speech.capability().id === 'refused', 'speech capability still claims a working microphone after a refusal: ' + NL.speech.capability().id);
  ok(d1.indexOf(NL.t.capabilityRefused) >= 0, 'doctor headline ignores the refused microphone');
  say('   browser=' + NL.speech.browserName() + ', capability=' + NL.speech.capability().id + ', mic refusal explained');

  /* ---------------------------------------------------------- 11. keyboard */
  head('11. Keyboard');
  S.begin('vandaag');
  ['1', '2', 'Enter', 'r', 'm', 'Backspace', 'Escape'].forEach(k => {
    try { S.key({ key: k, preventDefault() {} }); }
    catch (e) { say('   ✗ key "' + k + '" threw: ' + e.message); fails++; }
  });
  S.abandon();
  say('   no key throws');

  /* ---------------------------------------------------------- 12. streak */
  head('12. Streak across days');
  NL.state.clearAll();
  const day = d => U.dayKey(U.daysBack(d));
  NL.state.setMeta({ lastDay: day(1), streak: 3, best: 3 });
  NL.state.creditDay(5);
  ok(NL.state.meta().streak === 4, 'a consecutive day did not extend the streak (got ' + NL.state.meta().streak + ')');
  NL.state.setMeta({ lastDay: day(3), streak: 9, best: 9 });
  NL.state.creditDay(5);
  ok(NL.state.meta().streak === 1, 'a three-day gap did not reset the streak (got ' + NL.state.meta().streak + ')');
  ok(NL.state.meta().best >= 9, 'best streak was lost');
  const t0 = NL.state.meta().doneToday;
  NL.state.creditDay(3);
  ok(NL.state.meta().doneToday === t0 + 3, 'the daily counter is not counting new items');
  say('   consecutive extends, gap resets, best kept, counter counts items');

  /* ---------------------------------------------------------- 13. promise vs delivery */
  head('13. What the home screen promises is what the session gives');
  NL.state.clearAll(); NL.content.refresh();
  const plan = NL.srs.plan();
  S.begin('vandaag');
  const warmup = S.peek() && S.peek().ex === 'match' ? 1 : 0;
  const real = S.peek() ? NL.screens.sessie.render().match(/class="pill">\d+\/(\d+)</) : null;
  const delivered = real ? +real[1] : 0;
  say('   promised ' + plan.tasks + ' exercises (' + plan.due + ' to review, ' + plan.fresh + ' new), session holds ' + (delivered - warmup) + (warmup ? ' after its warm-up' : ''));
  ok(delivered - warmup === plan.tasks, 'home promises ' + plan.tasks + ' exercises but the session holds ' + (delivered - warmup));
  S.abandon();

  /* ---------------------------------------------------------- 14. mic refused mid-scenario */
  head('14. Microphone refused in the middle of a scenario');
  if (noRecogniser) {
    say('   skipped: no speech recognition here, speaking already goes through record-and-compare');
  } else {
    const scn = NL.content.scenarios[0];
    NL.ui.go('scenario', scn.id);
    let g = 0, html = '';
    while (g++ < 20) {
      html = NL.screens.scenario.render(scn.id);
      if (html.indexOf('data-mic="start"') >= 0) break;
      if (html.indexOf('data-step="next"') >= 0) { tap('scenario', { step: 'next' }); continue; }
      if (html.indexOf('data-choice=') >= 0) { tap('scenario', { choice: '0' }); continue; }
    }
    ok(html.indexOf('data-mic="start"') >= 0, 'never reached a speaking turn');
    ok(html.indexOf('data-self=') < 0, 'self-rating offered before the microphone was tried');
    ctx.__denyNext = true;
    tap('scenario', { mic: 'start' });
    const refused = NL.screens.scenario.render(scn.id);
    ok(refused.indexOf(NL.t.micDenied) >= 0, 'the refusal was not explained');
    ok(refused.indexOf('data-self="1"') >= 0, 'the refusal promises self-rating but offers no button — a dead end');
    tap('scenario', { self: '1' });
    const moved = NL.screens.scenario.render(scn.id);
    ok(moved.indexOf(NL.t.micDenied) < 0, 'rating yourself did not move the scenario on');
    say('   refusal explained, self-rating offered, scenario continues');
  }

  /* ---------------------------------------------------------- 15. the recogniser refuses three times */
  head('15. The recogniser refuses three times');
  if (noRecogniser) {
    say('   skipped: no speech recognition here, a spoken exercise is already self-rated');
  } else {
    NL.state.clearAll(); NL.content.refresh();
    /* Everything met and not due, except one word on the rung that asks for it aloud. */
    NL.content.allItems().forEach(it => NL.srs.seed(it, 2));
    const word = NL.content.allItems().find(it => it.kind === 'word' && !it.cognate);
    NL.srs.seed(word, 3);
    const due = NL.state.rec(word.id); due.due = 0; NL.state.setRec(due);
    /* And three plain reviews: alone in its session, its second exercise would
       not have three exercises between it and the first, and would wait for the
       next day (NL.srs.lace). */
    NL.content.allItems().filter(it => it !== word && it.kind === 'word' && !it.cognate).slice(0, 3)
      .forEach(it => { const r = NL.state.rec(it.id); r.due = 0; NL.state.setRec(r); });
    ok(S.begin('vandaag') && S.peek().ex === 'speak', 'a never-said item on rung 3 is not asked aloud');
    for (let k = 0; k < 3; k++) {
      ok(S.render().indexOf('data-self=') < 0, 'self-rating offered after ' + k + ' refusal(s), before the third');
      ctx.__saidNext = 'iets heel anders';
      tap('sessie', { mic: 'start' });
    }
    ok(S.render().indexOf('data-self="1"') >= 0, 'after three refusals there is still no way to say « ' + NL.t.micSaidIt + ' »');
    tap('sessie', { self: '1' });
    tap('sessie', { check: '1' });
    ok(S.render().indexOf('foot ok') >= 0, 'rating yourself right after three refusals is counted as wrong');
    const now = NL.state.rec(word.id);
    ok(now.said === true && now.stage === 3, 'the item should be said and still on rung 3: it is said ' + now.said + ', on rung ' + now.stage);
    /* Dit, il lui reste à être écrit : c'est son second exercice dans la séance. */
    tap('sessie', { next: '1' });
    for (let k = 0; k < 6 && S.peek() && S.peek().items[0].id !== word.id; k++) { tap('sessie', { skip: '1' }); tap('sessie', { next: '1' }); }
    ok(S.peek() && S.peek().items[0].id === word.id && S.peek().ex !== 'speak', 'once said, the item is not asked in writing before the session ends');
    S.abandon();
    say('   three refusals, then « ' + NL.t.micSaidIt + ' » is offered and counts');
  }

  /* ---------------------------------------------------------- 16. a result never marked final */
  /* Safari sur iPhone entend, montre ce qu'il entend, et ne marque jamais le résultat final ; souvent
     il n'arrête pas non plus de lui-même. Ce qu'il a entendu doit être noté, qu'il finisse seul ou
     qu'on touche le micro pour finir. */
  head('16. A recogniser that never marks its result final, as Safari on iPhone');
  if (noRecogniser) {
    say('   skipped: no speech recognition here');
  } else {
    /* Ce que l'écran a noté : un score sur une chaîne vide s'affiche aussi, à zéro. */
    const realScore = NL.speech.score, graded = [];
    NL.speech.score = (heard, target) => { graded.push(heard); return realScore(heard, target); };
    const scored = (where, view, start, stop, said) => {
      graded.length = 0; ctx.__interimNext = said; start();
      ok(view().indexOf('score-row') >= 0 && graded.length > 0 && graded.every(g => g.indexOf(said) >= 0),
        where + ': it ended on a result never marked final, and scored ' + JSON.stringify(graded) + ' instead of what it heard');
      graded.length = 0; ctx.__partialNext = said; start();
      ok(view().indexOf('data-mic="stop"') >= 0 || view().indexOf('data-act="micstop"') >= 0, where + ': the fixture is wrong, it is not listening');
      stop();
      ok(view().indexOf('score-row') >= 0 && graded.length > 0 && graded.every(g => g.indexOf(said) >= 0),
        where + ': tapping the microphone while it listened threw away what it heard (scored ' + JSON.stringify(graded) + ')');
    };
    NL.state.clearAll(); NL.content.refresh();
    NL.content.allItems().forEach(it => NL.srs.seed(it, 2));
    const word = NL.content.allItems().find(it => it.kind === 'word' && !it.cognate);
    NL.srs.seed(word, 3);
    const due = NL.state.rec(word.id); due.due = 0; NL.state.setRec(due);
    NL.content.allItems().filter(it => it !== word && it.kind === 'word' && !it.cognate).slice(0, 3)
      .forEach(it => { const r = NL.state.rec(it.id); r.due = 0; NL.state.setRec(r); });
    ok(S.begin('vandaag') && S.peek().ex === 'speak', 'a never-said item on rung 3 is not asked aloud');
    NL.ui.go('sessie');
    const target = NL.ex.get('speak').answer(S.peek().task);
    scored('session', () => S.render(), () => B.tap({ mic: 'start' }), () => B.tap({ mic: 'stop' }), target);
    ok(S.render().indexOf('mic-panel good') >= 0, 'session: « ' + target + ' », said right and never marked final, is not counted right');
    /* Et s'il ne répond pas à stop(), l'écoute finit quand même, sur ce qu'il a entendu. */
    graded.length = 0; ctx.__partialNext = target; B.tap({ mic: 'start' }); ctx.__stopIgnored = true; B.tap({ mic: 'stop' });
    ok(S.render().indexOf('mic-panel good') >= 0 && graded.length === 1, 'session: a recogniser that ignores stop() leaves the learner listening forever');
    S.abandon();
    NL.ui.go('luisteren'); tap('luisteren', { act: 'nazeggen' });
    scored('repeat after me', () => NL.screens.luisteren.render(), () => B.tap({ act: 'mic' }), () => B.tap({ act: 'micstop' }), 'iets');
    const scn = NL.content.scenarios[0];
    NL.ui.go('scenario', scn.id);
    for (let g = 0; NL.screens.scenario.render(scn.id).indexOf('data-mic="start"') < 0 && g < 20; g++) {
      const html = NL.screens.scenario.render(scn.id);
      if (html.indexOf('data-step="next"') >= 0) tap('scenario', { step: 'next' }); else tap('scenario', { choice: '0' });
    }
    scored('conversation', () => NL.screens.scenario.render(scn.id), () => B.tap({ mic: 'start' }), () => B.tap({ mic: 'stop' }), 'iets');
    NL.speech.score = realScore;
    NL.ui.go('vandaag');
    say('   a result never marked final is scored, whether it ends by itself or is stopped');
  }

  /* ---------------------------------------------------------- 17. repeat after me, as heard */
  /* Répéter montre et fait entendre la réplique flamande : la redire telle quelle est juste.
     Elle était notée contre la forme standard, et « Da’s vier euro tachtig. » faisait 3 mots sur 5. */
  head('17. Repeat after me: saying the line as shown and heard is right');
  if (noRecogniser) {
    say('   skipped: no speech recognition here');
  } else {
    const U = NL.util, realClips = NL.content.listenClips;
    const flemish = realClips().filter(c => c.be && U.norm(c.be) !== U.norm(c.nl)).slice(0, 8);
    ok(flemish.length > 0, 'the fixture is wrong: no listening line has a Flemish form');
    NL.content.listenClips = () => flemish;
    NL.ui.go('luisteren'); tap('luisteren', { act: 'nazeggen' });
    const lost = [];
    for (let k = 0; k < flemish.length; k++) {
      const shown = (NL.screens.luisteren.render().match(/class="rev-nl"[^>]*>([^<]*)</) || [])[1];
      ctx.__saidNext = shown; B.tap({ act: 'mic' });
      if (NL.screens.luisteren.render().indexOf('mic-panel good') < 0) lost.push(shown);
      tap('luisteren', { act: 'next' });
    }
    ctx.__saidNext = '';
    NL.content.listenClips = realClips;
    ok(lost.length === 0, lost.length + ' Flemish line(s), said exactly as shown, marked wrong: ' + JSON.stringify(lost));
    NL.ui.go('vandaag');
    say('   ' + flemish.length + ' Flemish lines, each said as shown, each counted right');
  }

  /* ---------------------------------------------------------- 18. a learner whose records are from before */
  /* Un mot qui n'avait pas de phrase en reçoit une (Merge examples-gen, #191) : l'enregistrement de l'élève, écrit avant, ne
     bouge pas, et le mot peut maintenant être servi en texte à trous. */
  head('18. A learner whose records are from before: a new sentence changes no record');
  {
    const id = 'lichaam:w12', day9 = 9 * 24 * 3600 * 1000;
    const word = NL.content.byId(id);
    const old = NL.srs.seed(word, 3);
    old.interval = day9; old.due = Date.now() + day9; NL.state.setRec(old);
    const kept = JSON.stringify(NL.state.rec(id));
    /* Un rechargement : une seconde page sur le même stockage fait ce que app.js fait au démarrage, puis on relit la fiche.
       content.refresh() seul ne touche jamais une fiche : il ne prouverait rien. */
    const R = browser.open({ root: ROOT, seed: browser.SEED, ua: browser.UA[BROWSER], voices, media: true, byId: 'stub', store: B.store,
      recogniser: BROWSER === 'APP' ? 'no-service' : BROWSER !== 'OPR', installed: BROWSER === 'APP' ? 'navigator' : null });
    await R.NL.state.open();
    R.NL.state.migrate(); R.NL.lang.apply(); R.NL.content.refresh();
    if (!R.NL.sync.owned()) R.NL.srs.fold();
    R.NL.state.touchDay();
    ok(R.NL.state.rec(id) && JSON.stringify(R.NL.state.rec(id)) === kept, id + ': the record changed when the page was opened again');
    const rec = R.NL.state.rec(id);
    ok(rec.stage === 3 && rec.due > Date.now() + 8 * 24 * 3600 * 1000, id + ': the rung or the due date moved (rung ' + rec.stage + ')');
    ok(NL.srs.supports(NL.content.byId(id), 'cloze'), id + ' « ' + word.nl + ' » cannot be served as a cloze: it still has no sentence');
    say('   ' + id + ' keeps its rung and its due date, and now has a sentence for the cloze');
  }

  const { silent, bound, within } = silence.measure();
  say('\n   silence     ' + silent + ' s at most with nothing written; wait-suite.sh allows ' + bound);
  ok(within, 'the journey went ' + silent + ' s with nothing written: half or more of the ' + bound + ' s after which wait-suite.sh takes a suite for hung');
  say('\n' + checks + ' checks, ' + (fails === 0 ? 'NO PROBLEMS' : fails + ' PROBLEM(S)'));
  process.exit(fails ? 1 : 0);
})().catch(e => { say('BOOT FAIL: ' + e.stack); process.exit(1); });
