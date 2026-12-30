/* La vérification de D89 que le bureau peut jouer : les lignes 1, 2, 3, 5 et 6 de la liste du téléphone (ni
   l'interrupteur silencieux, ni l'écran d'accueil), dans le navigateur, sur la page construite ou sur une page en ligne.
     node tools/learner-pass/phone.js [dossier]          LEARNER_PASS_URL=https://… pour une page déjà en ligne
   LEARNER_PASS_ROWS=1,2 ne joue que ces lignes (1, 2, 3, 5, 6 ; toutes par défaut).
   Rien n'est nommé à la main : la table des enregistrements est celle de audio/index.json, lue par la page même, et
   chaque phrase jouée en est tirée à l'exécution. Une page construite sans le drapeau n'a pas le bloc du docteur :
   la passe le dit et s'arrête. */
const { open, verdict, sleep } = require('./common');
const { playSession, playConversation, shot, STUCK } = require('./session');

const CAP_MS = 60000;          // le compte « n sur N » : au plus une minute à attendre
const ALL_ROWS = [1, 2, 3, 5, 6];
const problems = [], says = (m) => console.log('  measured: ' + m);
const problem = (row, m) => problems.push('row ' + row + ': ' + m);

/* Les lignes dites depuis `from` : « rec: <débit> <texte> » ou « tts:<texte> » (l'amorce muette n'est jamais notée). */
const spoken = (p, from) => p.evaluate(f => window.__log.slice(f).filter(l => /^(rec: |tts:)/.test(l)).map(l => {
  const m = /^rec: (\S+) ([^]*)$/.exec(l);
  return m ? { kind: 'rec', rate: m[1], text: m[2] } : { kind: 'tts', rate: null, text: l.slice(4) };
}), from);
const logLength = p => p.evaluate(() => window.__log.length);
const has = (p, text) => p.evaluate(t => NL.recordings.has(t), text);

/* Ce que l'hôte répond aux plages d'octets que la page demande, vu depuis le réseau. */
function watch(page) {
  const seen = { ranges: [] };
  page.on('response', r => {
    const u = r.url(), q = r.request().headers();
    if (!/\/audio\/[^/]+\.pack$/.test(u)) return;
    if (q.range) seen.ranges.push({ status: r.status(), range: q.range, contentRange: r.headers()['content-range'] || null });
  });
  return seen;
}

/* Le docteur, lu par ses attributs ; le texte de la ligne du compte n'est lu que pour ses deux nombres. */
const doctor = p => p.evaluate(() => {
  const el = s => document.querySelector('[data-doc="' + s + '"]');
  const block = el('recordings');
  if (!block) return null;
  const count = el('count'), last = el('last'), storage = el('storage');
  const nums = count ? (count.textContent.match(/\d+/g) || []).map(Number) : [];
  const btn = a => { const b = block.querySelector('[data-act="' + a + '"]'); return b ? { disabled: b.hasAttribute('disabled') } : null; };
  return {
    form: count && count.dataset.form, countText: count ? count.textContent.trim() : '',
    n: nums.length === 2 ? nums[0] : null, total: nums.length === 2 ? nums[1] : null,
    kept: storage ? storage.dataset.kept : null,
    source: last && last.dataset.source, ms: last && last.dataset.ms, text: last && last.dataset.text, lastText: last ? last.textContent.trim() : '',
    nosentence: !!el('nosentence'), notstored: !!el('notstored'),
    buttons: { 'rec-stored': btn('rec-stored'), 'rec-range': btn('rec-range'), 'rec-device': btn('rec-device'), 'rec-late': btn('rec-late') }
  };
});

/* Attend « n sur N » avec n égal à N ; « pas encore connus » : on attend ; le plafond passé, ce que la ligne disait. */
async function waitCount(p) {
  const t0 = Date.now();
  let d = null, unknown = null;
  while (Date.now() - t0 < CAP_MS) {
    d = await doctor(p);
    if (d && d.form === 'unknown' && !unknown) unknown = d.countText;
    if (d && d.form === 'count' && d.n !== null && d.n === d.total) {
      if (unknown) says('the first line read « ' + unknown + ' » for ' + Math.round((Date.now() - t0) / 1000) + ' s, then n of n');
      return { ok: true, d };
    }
    if (d && d.form === 'nostore') return { ok: false, d, why: 'this browser keeps no recordings' };
    await sleep(250);
  }
  return { ok: false, d, why: 'the count did not reach n of n within ' + CAP_MS / 1000 + ' s' };
}
const countProblem = (row, c) => problem(row, c.why + '; the first line read « ' + (c.d ? c.d.countText : '(no block)') + ' » (form ' + (c.d && c.d.form) + ')');

/* Les sons notés depuis `from`, dès qu'il y en a ; [] après `ms` (5 s par défaut). */
async function waitSound(p, from, ms) {
  const t0 = Date.now();
  for (;;) {
    const got = await spoken(p, from);
    if (got.length) return got;
    if (Date.now() - t0 > (ms || 5000)) return [];
    await sleep(40);
  }
}
async function settled(p) {
  const t0 = Date.now();
  for (;;) {
    const d = await doctor(p);
    if (d && d.ms !== 'wait' && d.ms !== 'none') return d;
    if (Date.now() - t0 > 3000) return d;
    await sleep(40);
  }
}

/* ---------------------------------------------------------------- ligne 1 : les quatre boutons du docteur */
async function row1(A, p, seen, ctx) {
  console.log('\nROW 1 the doctor\'s four buttons');
  await p.evaluate(() => NL.ui.go('doctor'));
  await sleep(300);
  const c = await waitCount(p);
  console.log('  count line: « ' + (c.d ? c.d.countText : '') + ' »');
  if (!c.ok) { countProblem(1, c); ctx.counted = false; } else ctx.counted = true;
  let d = await doctor(p);
  const noSentence = d.nosentence;
  const skipRecorded = noSentence || !ctx.counted;
  const bs = d.buttons;
  if (noSentence) {
    says('the table holds no recording of the test sentence: rec-stored and rec-range are disabled and do nothing, rec-device and rec-late speak as usual');
    if (!bs['rec-stored'].disabled || !bs['rec-range'].disabled) problem(1, 'the table holds no recording of the test sentence, yet rec-stored or rec-range is not disabled: ' + JSON.stringify(bs));
  } else {
    if (bs['rec-stored'].disabled && ctx.counted) problem(1, 'rec-stored is disabled although the table holds the test sentence and the count is complete');
    if (bs['rec-range'].disabled) problem(1, 'rec-range is disabled although the table holds the test sentence');
  }
  if (bs['rec-device'].disabled || bs['rec-late'].disabled) problem(1, 'rec-device or rec-late is disabled: ' + JSON.stringify(bs));
  let sentence = null;

  const tap = async (act, want) => {
    const before = await logLength(p);
    await p.click('[data-act="' + act + '"]');
    const got = await waitSound(p, before, 5000);
    const dd = await settled(p);
    const one = got[0];
    if (!one) { problem(1, act + ': no sound within the wait; the last line read « ' + (dd && dd.lastText) + ' »'); return { got, dd }; }
    if (got.length !== 1) problem(1, act + ': ' + got.length + ' sounds, expected one: ' + JSON.stringify(got));
    if (sentence === null) sentence = one.text;
    if (one.text !== sentence) problem(1, act + ': spoke « ' + one.text + ' », not the test sentence « ' + sentence + ' »');
    if (one.kind !== want.kind) problem(1, act + ': expected ' + want.kind + ': and saw ' + one.kind + ': for « ' + one.text + ' »');
    if (want.kind === 'rec' && one.rate !== '1') problem(1, act + ': the recording started at rate ' + one.rate + ', expected 1');
    const okSrc = want.sources.indexOf(dd && dd.source) >= 0;
    if (!okSrc) problem(1, act + ': the last line names source « ' + (dd && dd.source) + ' », expected ' + want.sources.join(' or ') + ' (it read « ' + (dd && dd.lastText) + ' »)');
    if (!dd || !/^\d+$/.test(dd.ms || '')) problem(1, act + ': the last line has no delay (« ' + (dd && dd.lastText) + ' »)');
    if (dd && dd.text !== one.text) problem(1, act + ': the last line names « ' + dd.text + ' », the sound was « ' + one.text + ' »');
    console.log('  ' + act + ': ' + one.kind + ':' + (one.rate ? one.rate + ' ' : '') + JSON.stringify(one.text) + ' | last line: ' + (dd && dd.lastText));
    return { got, dd };
  };

  if (!skipRecorded) {
    await tap('rec-stored', { kind: 'rec', sources: ['stored'] });
    seen.ranges.length = 0;
    const r = await tap('rec-range', { kind: 'rec', sources: ['range', 'whole'] });
    const sr = r.dd && r.dd.source;
    const q = seen.ranges[0];
    says('rec-range played source « ' + sr + ' »' + (q ? ': the host answered the Range request ' + q.range + ' with ' + q.status + (q.status === 206 ? ' and Content-Range ' + q.contentRange : ', no Content-Range (' + (sr === 'whole' ? 'the whole pack was read' : 'check') + ')') : ': no Range request was seen'));
    if (sr === 'range' && !(q && q.status === 206)) problem(1, 'rec-range: source range, but no 206 was seen: ' + JSON.stringify(seen.ranges));
    if (sr === 'whole' && !(q && q.status === 200)) problem(1, 'rec-range: source whole, but no 200 was seen: ' + JSON.stringify(seen.ranges));
    if (r.dd) says('rec-range delay ' + r.dd.ms + ' ms');
  } else if (!noSentence) {
    says('rec-stored and rec-range skipped: the count is not complete (see above)');
  }
  const dv = await tap('rec-device', { kind: 'tts', sources: ['device'] });
  if (dv.dd) says('rec-device delay ' + dv.dd.ms + ' ms (the stub fires the utterance\'s start at once)');
  /* La sentence est connue ; la table dit si elle a un enregistrement, la page doit être d'accord. */
  if (sentence !== null) {
    const inPage = await has(p, sentence), inTable = ctx.table.has(sentence);
    if (inPage !== inTable) problem(1, 'the page says « ' + sentence + ' » has a recording: ' + inPage + ', the table of audio/index.json says ' + inTable);
    if (inTable === noSentence) problem(1, 'the doctor ' + (noSentence ? 'says' : 'does not say') + ' that the table lacks the test sentence, and the table ' + (inTable ? 'holds' : 'lacks') + ' it');
    if (!inTable) says('the test sentence has no recording in this table, so the first two buttons were not played and no problem is raised');
  }
  const before = await logLength(p), t0 = Date.now();
  await p.click('[data-act="rec-late"]');
  await sleep(1100);
  const early = await spoken(p, before);
  if (early.length) problem(1, 'rec-late spoke ' + (Date.now() - t0) + ' ms after the tap, expected about 1500 ms: ' + JSON.stringify(early));
  const got = await waitSound(p, before, 3000);
  const waited = Date.now() - t0;
  const dd = await settled(p);
  if (!got.length) problem(1, 'rec-late: no sound within 4 s of the tap; the last line read « ' + (dd && dd.lastText) + ' »');
  else {
    if (got.length !== 1 || got[0].kind !== 'tts' || got[0].text !== sentence) problem(1, 'rec-late: expected one tts: line for the test sentence, saw ' + JSON.stringify(got));
    if (waited < 1400) problem(1, 'rec-late spoke ' + waited + ' ms after the tap, expected 1500 ms');
    if (!dd || dd.source !== 'device' || !/^\d+$/.test(dd.ms || '')) problem(1, 'rec-late: the last line should name the device\'s voice with a delay: « ' + (dd && dd.lastText) + ' »');
    console.log('  rec-late: tts:' + JSON.stringify(got[0].text) + ' about ' + waited + ' ms after the tap | last line: ' + (dd && dd.lastText));
    if (dd) says('rec-late delay ' + dd.ms + ' ms, counted from its own say, 1.5 s after the tap');
  }
  d = await doctor(p);
  if (d.kept) says('storage kept by the browser: ' + d.kept);
  await shot(p, 'phone-row1');
}

/* ---------------------------------------------------------------- ligne 2 : une séance, une conversation et son clip */
function expectKind(got, row, label, hasText) {
  /* chaque son est « rec: » si la table a le texte, « tts: » sinon */
  got.forEach((s, i) => {
    const want = hasText[s.text] ? 'rec' : 'tts';
    if (s.kind !== want) problem(row, label + ' ' + i + ': « ' + s.text + ' » is ' + (hasText[s.text] ? '' : 'not ') + 'in the table, expected ' + want + ': and saw ' + s.kind + ':');
  });
}
async function hasMap(p, texts) { return p.evaluate(ts => { const o = {}; ts.forEach(t => { o[t] = NL.recordings.has(t); }); return o; }, Array.from(new Set(texts))); }

/* La conversation à jouer : la première dont toutes les répliques (celles de l'autre, les choix, les réponses) ont un
   enregistrement ; sinon celle qui en a le plus (la première à égalité). Les répliques sont lues dans le contenu de la page. */
const pickConversation = p => p.evaluate(() => {
  const all = NL.content.scenarios.map(s => {
    const lines = [], them = [];
    s.steps.forEach(st => {
      if (st.them) { const t = st.them.be || st.them.nl; lines.push(t); them.push(t); }
      if (st.you) st.you.choices.forEach(c => { lines.push(c.nl); if (c.reply) lines.push(c.reply.be || c.reply.nl); });
    });
    return { id: s.id, lines, them, recorded: lines.filter(l => NL.recordings.has(l)).length };
  });
  let c = all.find(x => x.recorded === x.lines.length);
  const whole = !!c;
  if (!c) c = all.reduce((b, x) => (x.recorded > b.recorded ? x : b), all[0]);
  return { whole, id: c.id, recorded: c.recorded, lines: c.lines.length, them: c.them, conversations: all.length, wholly: all.filter(x => x.recorded === x.lines.length).length };
});

async function row2(A, p, ctx) {
  console.log('\nROW 2 a session, a conversation and its Luisteren clip');
  await p.evaluate(() => NL.ui.go('vandaag'));
  await sleep(300);
  const from = await logLength(p);
  const s = await playSession(p, 'phone-session', { wrongEvery: 0 });
  s.log.filter(e => STUCK.test(e.result)).forEach(e => problem(2, 'session card ' + e.step + ' (' + e.ex + '): ' + e.result));
  const got = await spoken(p, from);
  const m = await hasMap(p, got.map(g => g.text));
  expectKind(got, 2, 'session sound', m);
  const rec = got.filter(g => g.kind === 'rec').length;
  console.log('  session: ' + s.log.length + ' cards, ' + got.length + ' sounds, ' + rec + ' by recording, ' + (got.length - rec) + ' by the device\'s voice');
  if (!got.length) problem(2, 'the first session spoke nothing');
  await p.evaluate(() => { NL.screens.sessie.abandon(); NL.ui.go('vandaag'); });

  const c = await pickConversation(p);
  ctx.conversation = c;
  says((c.whole ? 'conversation ' + c.id + ' is the first of the ' + c.conversations + ' whose lines are all recorded (' + c.wholly + ' of ' + c.conversations + ' are)'
    : 'no conversation of ' + c.conversations + ' is wholly recorded in this table: playing ' + c.id + ', which has the most recorded lines (' + c.recorded + ' of ' + c.lines + ')'));
  await p.evaluate(() => NL.ui.go('praten'));
  await sleep(200);
  /* Le point de départ se lit avant le toucher qui lance la première réplique : lu après, il laisserait hors du jugement une réplique déjà partie. */
  await p.evaluate(() => NL.speech.stop());
  const f2 = await logLength(p);
  await p.click('[data-scn="' + c.id + '"]');
  const r = await playConversation(p, c.id, { pass: 0 });
  r.lines.forEach(l => console.log(l));
  r.problems.forEach(x => problem(2, x));
  /* La dernière réplique de l'autre peut démarrer après l'écran de fin : on attend celles qui manquent, 3 s au plus. */
  let cs = await spoken(p, f2);
  const t0 = Date.now();
  while (c.them.some(t => !cs.some(x => x.text === t)) && Date.now() - t0 < 3000) { await sleep(100); cs = await spoken(p, f2); }
  const cm = await hasMap(p, cs.map(x => x.text));
  expectKind(cs, 2, 'conversation ' + c.id + ' sound', cm);
  const heard = new Set(cs.map(x => x.text));
  const missing = c.them.filter(t => !heard.has(t));
  if (missing.length) problem(2, 'conversation ' + c.id + ': the other person\'s line(s) never sounded: ' + JSON.stringify(missing));
  console.log('  conversation ' + c.id + ': ' + cs.length + ' sounds, ' + cs.filter(x => x.kind === 'rec').length + ' by recording, ' + cs.filter(x => x.kind === 'tts').length + ' by the device\'s voice');

  /* Son clip de Luisteren : l'écran tire ses clips au hasard parmi tous ; pour jouer ceux de cette conversation, on lui
     laisse ses seuls clips (la page parle, par son chemin ordinaire, ce qu'elle tire). */
  const clips = await p.evaluate(id => {
    const mine = NL.content.listenClips().filter(x => x.id.indexOf(id + ':') === 0);
    window.__listenClips = NL.content.listenClips;
    NL.content.listenClips = () => mine;
    return mine.map(x => x.be || x.nl);
  }, c.id);
  const same = clips.length === c.them.length && clips.every((t, i) => t === c.them[i]);
  says('the clips of ' + c.id + ' speak ' + clips.length + ' text(s); the conversation\'s lines of the other person are ' + c.them.length + '; letter for letter the same: ' + same);
  if (!same) problem(2, 'the Luisteren clips of ' + c.id + ' do not speak the conversation\'s lines: ' + JSON.stringify({ clips, them: c.them }));
  /* Une réplique de la conversation qui démarre tard s'écrirait parmi les sons des clips : on arrête la parole de la page avant de lire le point de départ. */
  await p.evaluate(() => NL.speech.stop());
  const f3 = await logLength(p);
  await p.evaluate(() => NL.ui.go('luisteren'));
  await sleep(200);
  /* Montrer le clip suivant arrête le son du clip : on attend la ligne de son propre son avant de répondre, 3 s au plus. */
  let at = await logLength(p);
  await p.click('[data-act="begrijpen"]');
  for (let i = 0; i < clips.length; i++) {
    const own = await waitSound(p, at, 3000);
    if (!own.length) problem(2, 'Luisteren clip ' + (i + 1) + ' of ' + clips.length + ' (' + c.id + '): no sound within 3 s of its being shown');
    await p.click('[data-opt="0"]', { timeout: 3000 });
    const shown = !!(await p.waitForSelector('[data-act="next"]', { timeout: 3000 }).catch(() => null));
    if (!shown) { problem(2, 'Luisteren clip ' + (i + 1) + ': no verdict after an option'); break; }
    at = await logLength(p);
    await p.click('[data-act="next"]');
  }
  const ls = await spoken(p, f3);
  const lm = await hasMap(p, ls.map(x => x.text));
  expectKind(ls, 2, 'Luisteren sound', lm);
  const lheard = ls.map(x => x.text).sort().join('\n'), lwant = clips.slice().sort().join('\n');
  if (lheard !== lwant) problem(2, 'Luisteren spoke ' + JSON.stringify(ls.map(x => x.text)) + ', expected the clips of ' + c.id + ' ' + JSON.stringify(clips));
  console.log('  Luisteren: ' + ls.length + ' sounds, ' + ls.filter(x => x.kind === 'rec').length + ' by recording, ' + ls.filter(x => x.kind === 'tts').length + ' by the device\'s voice; first clip « ' + (clips[0] || '') + ' »');
  await p.evaluate(() => { NL.content.listenClips = window.__listenClips; });

  /* Deux phrases d'un texte de Lezen (D92). Un apprenant du premier jour n'en a encore aucun d'ouvert : le premier texte
     est ouvert de force, et ses haut-parleurs parlent par leur chemin ordinaire. */
  await p.evaluate(() => {
    NL.speech.stop();
    window.__textOpen = NL.content.textOpen;
    NL.content.textOpen = () => true;
    NL.ui.go('lezen', NL.content.texts()[0].unit);
  });
  try { await twoSentences(p); }
  finally { await p.evaluate(() => { NL.content.textOpen = window.__textOpen; NL.ui.go('vandaag'); }); }
}
async function twoSentences(p) {
  await sleep(200);
  const lines = await p.$$eval('.speaker[data-say]', els => els.slice(0, 2).map(e => e.dataset.say));
  if (lines.length < 2) problem(2, 'the first text of Lezen shows ' + lines.length + ' speaker(s), 2 wanted');
  for (let i = 0; i < lines.length; i++) {
    const n = await logLength(p);
    await p.click('.speaker[data-say] >> nth=' + i);
    const s = await waitSound(p, n, 3000);
    if (!s.length || s[0].text !== lines[i]) problem(2, 'Lezen sentence ' + (i + 1) + ' « ' + lines[i] + ' »: ' + (s.length ? 'spoke « ' + s[0].text + ' »' : 'no sound within 3 s'));
    else expectKind(s, 2, 'Lezen sentence', await hasMap(p, s.map(x => x.text)));
  }
  console.log('  Lezen: ' + lines.length + ' sentences tapped');
}

/* ---------------------------------------------------------------- ligne 3 : le bouton lent */
async function row3(A, p, ctx) {
  console.log('\nROW 3 the slow button');
  const c = ctx.conversation || await pickConversation(p);
  await p.evaluate(() => NL.ui.go('praten'));
  await sleep(200);
  await p.click('[data-scn="' + c.id + '"]');
  /* Une conversation déjà jouée reste à son écran de fin : « Rejouer » la remet au début. */
  if (await p.$('[data-step="again"]')) await p.click('[data-step="again"]');
  let reached = false;
  for (let k = 0; k < 40 && !reached; k++) {
    await sleep(300);
    if (await p.$('[data-step="next"]')) { await p.click('[data-step="next"]'); continue; }
    if (await p.$('[data-choice]')) {
      /* le premier choix dont le texte a un enregistrement, sinon le premier */
      const i = await p.evaluate(() => { const bs = Array.from(document.querySelectorAll('[data-choice]')); const k = bs.findIndex(b => NL.recordings.has(b.querySelector('b').textContent)); return k < 0 ? 0 : k; });
      await p.click('[data-choice="' + i + '"]');
      continue;
    }
    if (await p.$('[data-say][data-slow]')) { reached = true; break; }
    if (await p.$('[data-act="accept"]')) { await p.click('[data-act="accept"]'); continue; }
    break;
  }
  if (!reached) { problem(3, 'conversation ' + c.id + ': no slow button reached'); return; }
  const text = await p.evaluate(() => document.querySelector('[data-say][data-slow]').dataset.say);
  const recorded = await has(p, text);
  /* Le son d'une réplique d'avant, parti trop tard, ne doit pas s'écrire entre la mesure et le toucher : le bouton lent le juge. */
  await p.evaluate(() => NL.speech.stop());
  const before = await logLength(p);
  await p.click('[data-say][data-slow]');
  const got = await waitSound(p, before, 5000);
  if (got.length !== 1) { problem(3, 'the slow button of « ' + text + ' » made ' + got.length + ' sounds: ' + JSON.stringify(got)); return; }
  const g = got[0];
  if (g.text !== text) problem(3, 'the slow button spoke « ' + g.text + ' », expected « ' + text + ' »');
  if (recorded && !(g.kind === 'rec' && g.rate === '0.62')) problem(3, 'the slow button of the recorded « ' + text + ' »: expected rec: 0.62 and saw ' + g.kind + ':' + (g.rate || ''));
  if (!recorded && g.kind !== 'tts') problem(3, 'the slow button of « ' + text + ' », which the table lacks: expected tts: and saw ' + g.kind + ':');
  if (!recorded) says('no choice offered at the first turn of ' + c.id + ' has a recording in this table: the slow button spoke by the device\'s voice');
  console.log('  slow button: ' + g.kind + ':' + (g.rate ? g.rate + ' ' : '') + JSON.stringify(g.text));
  await p.evaluate(() => { NL.ui.go('vandaag'); });
}

/* ---------------------------------------------------------------- ligne 5 : hors ligne */
async function row5(A, p, ctx) {
  console.log('\nROW 5 offline');
  if (!ctx.counted) { console.log('  skipped: row 1 never saw the count at n of n'); return; }
  await p.evaluate(() => NL.ui.go('doctor'));
  await sleep(300);
  const c = await waitCount(p);
  console.log('  count line: « ' + (c.d ? c.d.countText : '') + ' »');
  if (!c.ok) { countProblem(5, c); return; }
  /* Les haut-parleurs à toucher : sur les écrans de référence et la liste des mots, ceux dont le texte a un enregistrement
     et que cette page n'a pas encore joué (la mémoire de la page répondrait « range » ou « whole » à la place du paquet gardé). */
  const played = new Set((await spoken(p, 0)).map(x => x.text));
  const packOf = ctx.packOf;
  const cand = [];
  for (const r of ['register', 'dehet', 'woorden', 'fouten']) {
    await p.evaluate(r => NL.ui.go(r), r);
    await sleep(350);
    const list = await p.evaluate(() => Array.from(document.querySelectorAll('[data-say]')).filter(e => e.getClientRects().length).map(e => e.dataset.say));
    for (const t of list) if (packOf.has(t) && !played.has(t) && !cand.some(x => x.text === t)) cand.push({ text: t, route: r, pack: packOf.get(t) });
  }
  /* trois textes, de paquets différents autant que possible */
  const chosen = [];
  new Set(cand.map(x => x.pack)).forEach(pk => { if (chosen.length < 3) chosen.push(cand.find(x => x.pack === pk)); });
  cand.forEach(x => { if (chosen.length < 3 && chosen.indexOf(x) < 0) chosen.push(x); });
  if (!chosen.length) says('no speaker on the screens visited has a recording in this table: nothing is tapped offline');
  const errBefore = A.errors.length;
  await A.offline(true);
  try {
    for (const x of chosen) {
      await p.evaluate(r => NL.ui.go(r), x.route);
      await sleep(350);
      const marked = await p.evaluate(t => {
        const e = Array.from(document.querySelectorAll('[data-say]')).find(b => b.dataset.say === t && b.getClientRects().length);
        if (!e) return false;
        e.setAttribute('data-pass-tap', '1'); e.scrollIntoView({ block: 'center' }); return true;
      }, x.text);
      if (!marked) { problem(5, 'the speaker of « ' + x.text + ' » is gone from ' + x.route); continue; }
      const before = await logLength(p);
      await p.click('[data-pass-tap="1"]', { timeout: 3000 });
      const got = await waitSound(p, before, 5000);
      const last = await p.evaluate(() => NL.recordings.last());
      if (got.length !== 1 || got[0].kind !== 'rec' || got[0].text !== x.text) problem(5, 'offline, « ' + x.text + ' » (' + x.route + ', pack ' + x.pack + '): expected rec: and saw ' + JSON.stringify(got));
      else if (!last || last.source !== 'stored') problem(5, 'offline, « ' + x.text + ' » played from source « ' + (last && last.source) + ' », expected stored');
      else console.log('  offline ' + x.route + ' pack ' + x.pack + ': rec:' + got[0].rate + ' ' + JSON.stringify(x.text) + ' (source stored, ' + last.ms + ' ms)');
    }
  } finally { await A.offline(false); }
  const noise = A.errors.splice(errBefore);
  if (noise.length) says(noise.length + ' console message(s) while offline, the first: ' + noise[0].slice(0, 160));
}

/* ---------------------------------------------------------------- ligne 6 : fermer, rouvrir */
async function row6(A, p, ctx) {
  console.log('\nROW 6 close the page, open it again');
  if (!ctx.counted) { console.log('  skipped: row 1 never saw the count at n of n'); return p; }
  const total = ctx.total;
  await p.close();
  const q = await A.fresh();
  A.page = q;
  await q.evaluate(() => NL.ui.go('doctor'));
  await sleep(300);
  const first = await doctor(q);
  console.log('  first reading: « ' + (first ? first.countText : '') + ' »');
  const c = await waitCount(q);
  console.log('  count line: « ' + (c.d ? c.d.countText : '') + ' »');
  if (!c.ok) { countProblem(6, c); return q; }
  if (c.d.total !== total) problem(6, 'the count says ' + c.d.n + ' of ' + c.d.total + ', the table of audio/index.json holds ' + total);
  const fetched = await q.evaluate(() => performance.getEntriesByType('resource').filter(e => /\.pack$/.test(e.name)).length);
  says('the new page fetched ' + fetched + ' pack(s) from the network since it opened; storage kept by the browser: ' + c.d.kept);
  await shot(q, 'phone-row6');
  return q;
}

(async () => {
  const wanted = (process.env.LEARNER_PASS_ROWS || ALL_ROWS.join(',')).split(',').map(Number);
  if (wanted.some(n => ALL_ROWS.indexOf(n) < 0)) { console.error('LEARNER_PASS_ROWS: rows are 1, 2, 3, 5 and 6'); process.exit(2); }
  const A = await open();
  let p = A.page;
  p.setDefaultTimeout(6000);
  const seen = watch(p);
  await p.evaluate(() => NL.ui.go('doctor'));
  await sleep(500);
  const d0 = await doctor(p);
  if (!d0) {
    problems.push('row 1: the doctor has no recordings block (data-doc="recordings"): the page was built without the flag, so no row is played');
    await A.close();
    verdict(problems, '');
    return;
  }
  /* La table, lue par la page même : ses paquets et ses textes. */
  const table = await p.evaluate(() => fetch('audio/index.json', { cache: 'no-store', signal: AbortSignal.timeout(15000) }).then(r => r.json()).then(ix => ix.packs.map(k => ({ pack: k.file.split('.')[0], texts: k.recordings.map(r => r[0]) }))).catch(() => null));
  if (!table) {
    problems.push('row 1: the page cannot read audio/index.json: no row is played');
    await A.close();
    verdict(problems, '');
    return;
  }
  const packOf = new Map(), all = new Set();
  table.forEach(k => k.texts.forEach(t => { packOf.set(t, k.pack); all.add(t); }));
  /* Le N du docteur : la somme des longueurs des paquets, comme NL.packs.count(). */
  const total = table.reduce((n, k) => n + k.texts.length, 0);
  console.log('TABLE ' + total + ' recordings in ' + table.length + ' packs (' + table.map(k => k.pack + ' ' + k.texts.length).join(', ') + ')');
  const ctx = { table: all, packOf, total, counted: true, conversation: null };
  /* Une tranche sans la ligne 1 attend d'abord le compte : un texte dont le paquet n'est pas encore gardé se lit par une plage,
     et la voix de l'appareil le reprend si aucun son n'a démarré au bout de WAIT_MS. */
  if (wanted.indexOf(1) < 0) { const c0 = await waitCount(p); ctx.counted = c0.ok; if (!c0.ok) countProblem(1, c0); }
  const run = { 1: () => row1(A, p, seen, ctx), 2: () => row2(A, p, ctx), 3: () => row3(A, p, ctx), 5: () => row5(A, p, ctx), 6: async () => { p = await row6(A, p, ctx); } };
  for (const n of ALL_ROWS) if (wanted.indexOf(n) >= 0) await run[n]();
  A.errors.forEach(e => problems.push('console ' + e));
  await A.close();
  verdict(problems, 'THE PHONE ROWS PLAY THROUGH');
})().catch(e => { console.error(e); process.exit(1); });
