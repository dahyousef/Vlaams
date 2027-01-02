/* Les outils de la passe d'apprenant, sans navigateur : une page qui fait semblant, et assez de
   NL pour qu'une carte se joue. Une passe qui s'arrête en route doit le dire : elle plafonnait
   ses cartes en silence, et sweep.js ses touchers.
     node test/tools/learner-pass.js . */
const fs = require('fs'), os = require('os'), path = require('path');
const ROOT = path.resolve(process.argv[2] || '.');

let fails = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { console.log('  FAIL: ' + m); fails++; } };

/* common.js charge Playwright et ouvre un navigateur : session.js n'en veut que ces deux noms. */
const common = path.join(ROOT, 'tools', 'learner-pass', 'common.js');
require.cache[common] = { id: common, filename: common, loaded: true, exports: { sleep: () => Promise.resolve(), SHOTS: os.tmpdir(), open: () => Promise.reject(new Error('pas de navigateur')), verdict: () => {} } };
const { playSession, playConversation, passesOf, STUCK } = require(path.join(ROOT, 'tools', 'learner-pass', 'session.js'));
const rules = require(path.join(ROOT, 'tools', 'learner-pass', 'rules.js'));

/* Une séance de `cards` cartes à un seul bouton ; sans limite, elle ne finit jamais. */
function fakeSession(cards) {
  let played = 0;
  const route = () => (played < cards ? 'sessie' : 'vandaag');
  global.NL = {
    ui: { get route() { return route(); } },
    util: {},
    ex: { get: () => ({ answer: () => 'hallo' }) },
    screens: { sessie: { peek: () => ({ ex: 'pick', task: { opts: [{ ok: true }], item: { id: 'w' + played } } }) } }
  };
  global.document = { querySelector: () => ({ innerText: 'fin' }) };
  const button = { click: () => Promise.resolve() };
  return {
    click: () => Promise.resolve(),
    fill: () => Promise.resolve(),
    screenshot: () => Promise.resolve(),
    evaluate: (f, a) => Promise.resolve(f(a)),
    $: () => Promise.resolve(button),
    waitForSelector: () => Promise.resolve({ getAttribute: () => Promise.resolve('btn-good'), click: () => { played++; return Promise.resolve(); } })
  };
}

/* Une conversation à l'écran : `spec` donne, dans l'ordre, 'them' ou le nombre de choix d'un tour « vous ».
   Avec `stuck`, toucher un choix ne fait rien : la conversation ne finit jamais. */
function fakeConversation(spec, stuck) {
  const picks = [];
  let at = 0, phase = '';
  const settle = () => { phase = at >= spec.length ? 'done' : spec[at] === 'them' ? 'them' : 'choose'; };
  settle();
  global.window = {};
  global.document = {
    querySelectorAll: () => new Array(spec[at]),
    querySelector: () => ({ dataset: { say: 'hallo' } })
  };
  const el = { click: () => Promise.resolve() };
  const when = { '[data-step="again"]': 'done', '[data-step="next"]': 'them', '[data-choice]': 'choose', '[data-act="accept"]': 'scored', '[data-mic="start"]': 'speak' };
  return {
    picks,
    screenshot: () => Promise.resolve(),
    evaluate: (f, a) => Promise.resolve(f(a)),
    $: sel => Promise.resolve(when[sel] === phase ? el : null),
    click: sel => {
      if (sel === '[data-step="next"]' || sel === '[data-act="accept"]') { at++; settle(); }
      else if (/^\[data-choice="\d+"\]$/.test(sel)) { picks.push(+sel.match(/\d+/)[0]); if (!stuck) phase = 'speak'; }
      else if (sel === '[data-mic="stop"]') phase = 'scored';
      return Promise.resolve();
    },
    waitForSelector: () => Promise.resolve({ getAttribute: () => Promise.resolve('mic-panel good') })
  };
}

(async () => {
  console.log('UNE PASSE QUI S\'ARRÊTE EN ROUTE');
  const never = await playSession(fakeSession(Infinity), 'cap', {});
  const said = never.log.filter(e => STUCK.test(e.result));
  ok(said.length === 1, 'a session that never ends: the pass stopped after ' + never.log.length + ' cards and reported ' + said.length + ' problem(s)');
  const ended = await playSession(fakeSession(3), 'fin', {});
  ok(ended.log.length === 3 && !ended.log.some(e => STUCK.test(e.result)), 'a session of 3 cards: ' + ended.log.length + ' cards logged, or a problem reported on an ending session');
  const exact = await playSession(fakeSession(120), 'exact', {});
  ok(!exact.log.some(e => STUCK.test(e.result)), 'a session that ends on its 120th card was reported as not ending');
  console.log('  jamais finie : ' + never.log.length + ' lignes, dont ' + said.length + ' qui le dit ; finie : ' + ended.log.length + ' cartes');

  console.log('\nUNE CONVERSATION, PUIS CHACUNE');
  const three = fakeConversation(['them', 3, 'them', 2, 'them', 3, 2]);
  const r1 = await playConversation(three, 's-test', {});
  ok(r1.finished && r1.problems.length === 0, 'a conversation that ends: finished=' + r1.finished + ', problems ' + JSON.stringify(r1.problems));
  ok(JSON.stringify(r1.picks) === '[0,0,0,0]', 'at pass 0, choice 0 at every you step: expected [0,0,0,0], tapped ' + JSON.stringify(r1.picks));
  ok(r1.turns === 4, 'four spoken turns, played ' + r1.turns);
  const r2 = await playConversation(fakeConversation(['them', 3, 'them', 2, 'them', 3, 2]), 's-test', { pass: 1 });
  const r3 = await playConversation(fakeConversation(['them', 3, 'them', 2, 'them', 3, 2]), 's-test', { pass: 2 });
  ok(JSON.stringify([r2.picks, r3.picks]) === '[[1,1,1,1],[2,0,2,0]]', 'pass 1: choice 1 everywhere; pass 2: choice 2 on the 3-choice steps, 0 on the 2-choice ones: expected [[1,1,1,1],[2,0,2,0]], tapped ' + JSON.stringify([r2.picks, r3.picks]));
  ok([0, 1, 2].every(k => [r1, r2, r3].some(r => r.picks[0] === k)), 'the three passes together tap all three choices of the 3-choice step');
  ok(r3.lines.indexOf('  you step 0: choice 2 of 3') >= 0, 'pass 2 prints "you step 0: choice 2 of 3"');
  const stuck = await playConversation(fakeConversation(['them', 2, 'them'], true), 's-bloquee', {});
  ok(!stuck.finished && stuck.problems.some(x => /^conversation s-bloquee did not reach its end$/.test(x)), 'a conversation that never ends must be reported, got ' + JSON.stringify(stuck.problems));
  ok(stuck.lines.indexOf('  NOT FINISHED') >= 0, 'a conversation that never ends prints NOT FINISHED');
  console.log('  touches : ' + JSON.stringify([r1.picks, r2.picks, r3.picks]) + ' ; bloquée : ' + stuck.problems.length + ' problème(s)');

  const corners = fs.readFileSync(path.join(ROOT, 'tools', 'learner-pass', 'corners.js'), 'utf8');
  ok(/NL\.content\.scenarios\.map/.test(corners) && /'\\nCONVERSATION ' \+ ids\[c\]/.test(corners) && !/s-bakker/.test(corners),
    'corners.js must play every scenario of NL.content.scenarios, print one CONVERSATION <id> line each, and name none');
  ok(typeof passesOf === 'function' && passesOf([3, 2, 3]) === 3 && passesOf([2]) === 2 && passesOf([]) === 0,
    'passesOf gives the largest choice count of a you step, and 0 for a conversation with none');
  ok(/pass: q/.test(corners) && /passesOf/.test(corners) && /has no step of yours/.test(corners),
    'corners.js must play one pass per choice position (passesOf), and report a conversation with no step of yours');

  ok(/\^\(rec: \|tts:\)/.test(corners) && (corners.match(/const n0 = await spokenCount\(\);\s*await sleep\(350\);\s*const \w+ = await lastSpoken\(n0\);/g) || []).length === 2 && /Date\.now\(\) - t0 > 3000/.test(corners) && !/lastTts|indexOf\('tts:'\)/.test(corners),
    'corners.js must read the last sound as a « rec: » or a « tts: » line, waiting for the one that follows the previous sound: a text with a recording gives no tts: line');
  const phone = fs.readFileSync(path.join(ROOT, 'tools', 'learner-pass', 'phone.js'), 'utf8');
  ok(/fetch\('audio\/index\.json'/.test(phone) && /NL\.recordings\.has\(/.test(phone) && /data-doc="recordings"|data-doc="' \+ s \+ '"/.test(phone) && /LEARNER_PASS_ROWS/.test(phone),
    'phone.js must take its table from the page it plays (audio/index.json, NL.recordings.has), find the doctor\'s block by its data-doc attribute, and offer LEARNER_PASS_ROWS');
  ok(!/['"]s-[a-z]+['"]|Goeiemorgen|\b(511|183|157|25)\b/.test(phone),
    'phone.js must name no conversation and no sentence, and pin no count of recordings: it chooses them from the table at run time');
  ok(/not known yet|form === 'count'/.test(phone) && /CAP_MS/.test(phone) && /form === 'nostore'/.test(phone),
    'phone.js must wait for the first line to read « n of N » (the unknown form keeps waiting up to a cap), and report a browser that keeps no recordings');
  ok(/if \(wanted\.indexOf\(1\) < 0\) \{ const c0 = await waitCount\(p\);/.test(phone),
    'phone.js: a slice of rows that leaves out row 1 must first wait for the doctor\'s count, as the full run does through row 1');
  const loops = phone.split('\n').map((l, i, a) => (/\bfor \(;;\)|\bwhile \(/.test(l) ? a.slice(i, i + 6).join('\n') : null)).filter(Boolean);
  ok(/fetch\('audio\/index\.json', \{ cache: 'no-store', signal: AbortSignal\.timeout\(\d+\) \}\)/.test(phone) && loops.length > 0 && loops.every(b => /Date\.now\(\) - t0/.test(b)),
    'phone.js: no wait is without a limit: its own fetch of audio/index.json has a signal that times out, and every loop that polls compares the clock');
  ok(/rows are 1, 2, 3, 5 and 6/.test(phone) && /process\.exit\(2\)/.test(phone) && /wanted\.indexOf\(n\) >= 0/.test(phone) && /const problem = \(row, m\) => problems\.push\('row ' \+ row \+ ': ' \+ m\)/.test(phone)
    && /verdict\(problems, 'THE PHONE ROWS PLAY THROUGH'\)/.test(phone) && /the doctor has no recordings block \(data-doc="recordings"\)/.test(phone) && /console\.error\(e\); process\.exit\(1\)/.test(phone),
    'phone.js: LEARNER_PASS_ROWS filters the rows and refuses another value with exit 2, a fault is a « row <n>: » problem, a page without the block and a crash exit 1, and the last line is THE PHONE ROWS PLAY THROUGH');
  ok(/table\.reduce\(\(n, k\) => n \+ k\.texts\.length, 0\)/.test(phone) && /const total = ctx\.total;/.test(phone) && /c\.d\.total !== total/.test(phone),
    'phone.js: row 6 compares the doctor\'s N with the sum of the packs\' lengths, as NL.packs.count() adds them');
  ok(/let at = await logLength\(p\);\s*await p\.click\('\[data-act="begrijpen"\]'\);\s*for \(let i = 0; i < clips\.length; i\+\+\) \{\s*const own = await waitSound\(p, at, 3000\);/.test(phone) && /no sound within 3 s of its being shown/.test(phone)
    && /at = await logLength\(p\);\s*await p\.click\('\[data-act="next"\]'\);/.test(phone),
    'phone.js: Luisteren waits, 3 s at most, for the line of each clip\'s own sound before it answers and before it shows the next clip');
  ok(/'Luisteren clip ' \+ \(i \+ 1\) \+ ': no verdict after an option'/.test(phone),
    'phone.js: the two problems of Luisteren\'s loop number a clip the same way, from 1');
  ok(/while \(c\.them\.some\(t => !cs\.some\(x => x\.text === t\)\) && Date\.now\(\) - t0 < 3000\)/.test(phone),
    'phone.js: after a conversation it waits, 3 s at most, for the lines of the other person that have not sounded yet');
  ok(/NL\.speech\.stop\(\)\);\s*const before = await logLength\(p\);\s*await p\.click\('\[data-say\]\[data-slow\]'\);/.test(phone),
    'phone.js: the slow button\'s sound is judged from a log that no earlier sound can still write to (NL.speech.stop() first)');
  ok(/NL\.speech\.stop\(\)\);\s*const f2 = await logLength\(p\);\s*await p\.click\('\[data-scn="' \+ c\.id \+ '"\]'\);/.test(phone),
    'phone.js: row 2 reads the log\'s length before the tap that starts the conversation, the page\'s speech stopped first, so that no line of the conversation sounds before its baseline');
  ok(/NL\.speech\.stop\(\)\);\s*const f3 = await logLength\(p\);\s*await p\.evaluate\(\(\) => NL\.ui\.go\('luisteren'\)\);/.test(phone),
    'phone.js: Luisteren reads the log\'s length before its clips, the page\'s speech stopped first, so that no late line of the conversation is counted among the clips\' sounds');

  console.log('\nLES FICHES DE RÈGLE');
  const good = { title: 'Titre', rule: 'La règle', explain: 'Pourquoi', rows: 3, sw: 390, cardOver: 0, wide: [] };
  ok(rules.judgeSheet('g-x', good, { rows: 3 }).length === 0, 'a sheet with title, rule, explanation, 3 rows and no overflow has no fault');
  ok(rules.judgeSheet('g-x', null, { rows: 3 }).join() === 'g-x: no sheet opened', 'a tap that opens no sheet is a fault');
  const lack = rules.judgeSheet('g-x', Object.assign({}, good, { title: '', rule: '', explain: '', rows: 1 }), { rows: 3 });
  ok(lack.length === 4, 'no title, rule or explanation and 1 row of 3 should be 4 faults, got ' + JSON.stringify(lack));
  ok(rules.judgeSheet('g-x', Object.assign({}, good, { sw: 420 }), { rows: 3 }).length === 1, 'a page wider than 390 px is a fault');
  ok(rules.judgeSheet('g-x', Object.assign({}, good, { cardOver: 30 }), { rows: 3 }).length === 1, 'a sheet that scrolls sideways is a fault');
  ok(rules.judgeSheet('g-x', Object.assign({}, good, { wide: ['B.nl long'] }), { rows: 3 }).length === 1, 'an element sticking out of the sheet is a fault');
  const src = fs.readFileSync(path.join(ROOT, 'tools', 'learner-pass', 'rules.js'), 'utf8');
  ok(/querySelectorAll\('\[data-act="gram"\]'\)/.test(src) && /NL\.content\.units\.forEach/.test(src) && !/unitOpen/.test(src) && !/g-v2|g-present|g-dehet/.test(src),
    'rules.js reads the chips from the page and the expected count from every unit of the content, open or not, and names no rule');

  const sweep = fs.readFileSync(path.join(ROOT, 'tools', 'learner-pass', 'sweep.js'), 'utf8');
  ok(/const n = await p\.evaluate\([^\n]*\.length, \[CAND, SKIP\]\);/.test(sweep) && /for \(let i = 0; i < n; i\+\+\)/.test(sweep) && !/Math\.(min|max)\(/.test(sweep),
    'sweep.js must walk every tappable thing: the count is the whole list, the loop runs to it, and no Math.min caps it');
  ok(/const SKIP = '[^'\n]*, html';/.test(sweep),
    'sweep.js must skip <html>: with a Dark or Light theme it carries data-theme, and the data-sweep mark set on it stayed there');
  ok(/'compte', 'lezen', 'bronnen'\]/.test(sweep) && /name: 'lezen-text'/.test(sweep),
    'sweep.js must visit the Lezen list, an open text and the sources');
  ok(/NL\.ui\.go\('lezen', NL\.content\.texts\(\)\[0\]\.unit\)/.test(phone) && /shows ' \+ lines\.length \+ ' speaker\(s\), 2 wanted'/.test(phone) && /NL\.content\.textOpen = window\.__textOpen/.test(phone),
    'phone.js: row 2 taps two sentences of a text of Lezen, and puts the lock back');

  /* Les corrections de la passe elle-même : chacune a son motif dans la source, sans elles la passe se trompe d'elle-même. */
  const rel = fs.readFileSync(path.join(ROOT, 'tools', 'learner-pass', 'release.js'), 'utf8');
  ok(/p\.evaluate\(text => \{[^]*?backup-in'\)\.value = text;[^]*?paste-backup"\]'\)\.click\(\);[^]*?\}, raw\)/.test(rel) && !/p\.fill\(/.test(rel),
    'release.js must paste in one evaluate (set #backup-in and click paste-backup together), with no p.fill: the 700 ms render empties a field between two calls');
  ok(/paste-backup"\]'\)\.click\(\);[^]*?const yes = document\.querySelector\('\[data-act="import-yes"\]'\);\s*if \(yes\) yes\.click\(\);\s*return !!yes;\s*\}, raw\)/.test(rel)
      && /if \(!asked\) problems\.push\(/.test(rel) && /querySelector\('#backup-in, \[data-act="import-yes"\]'\)/.test(rel),
    'release.js must answer « Yes, replace » in the same evaluate, report a backup taken without the question, and wait for both sheets to go (#217)');
  ok(/data-act="recstop"/.test(sweep)
      && /new MutationObserver\(\(\) => \{ clearTimeout\(quiet\); quiet = setTimeout\(\(\) => done\(true\), 1200\); \}\)/.test(sweep)
      && /quiet = setTimeout\(\(\) => done\(true\), 1200\);\s*cap = setTimeout\(\(\) => done\(false\), 5000\);/.test(sweep)
      && /if \(!calm\) problems\.push\(c\.name \+ ': the screen keeps re-rendering by itself'\);/.test(sweep),
    'sweep.js must wait for the mic test to end (recstop gone) and for the screen to stop re-rendering: 1.2 s of calm, rearmed by the MutationObserver at each change, 5 s at most, and a problem when the screen never calms');
  ok(/getBoundingClientRect[^]*elementFromPoint/.test(sweep) && !/const hit = await p\.evaluate/.test(sweep) && /the screen re-rendered by itself, after the tap was placed/.test(sweep),
    'sweep.js must mark and hit-test in one evaluate, and check the mark still exists before the tap');

  console.log('\nLA PASSE JOUE UNE ADRESSE');
  /* common.js pour de vrai, devant un Playwright qui fait semblant : ce que la passe demande à la
     page, et rien d'autre. Le crochet de Module._load est défait dès que le fichier est chargé. */
  const Module = require('module');
  const scene = { went: [], clicks: [], route: 'vandaag', sync: false, pages: 0, offline: [], init: '', handlers: [], waited: 0, drawn: true, inits: [], stored: null };
  const fakePage = {
    on(ev, f) { scene.handlers.push([ev, f]); },
    goto: async u => { scene.went.push(u); },
    evaluate: async (f, a) => f(a),
    waitForFunction: async f => {
      scene.waited++;
      const was = global.document;
      global.document = { querySelector: sel => (scene.drawn && sel === '#app > *' ? {} : null) };
      try { if (!f()) throw new Error('Timeout 10000ms exceeded'); } finally { global.document = was; }
    },
    click: async sel => { scene.clicks.push(sel); if (sel === '[data-act="skip"]') scene.route = 'vandaag'; }
  };
  const fakePW = { chromium: { launch: async () => ({ newContext: async () => ({
    addInitScript: async script => { scene.init = script; scene.inits.push(script); },
    newPage: async () => { scene.pages++; return fakePage; },
    setOffline: async on => { scene.offline.push(on); }
  }), close: async () => {} }) } };
  const stubbed = require.cache[common];
  delete require.cache[common];
  const realLoad = Module._load;
  Module._load = function (req) { return req === 'playwright-core' ? fakePW : realLoad.apply(this, arguments); };
  let real;
  try { real = require(common); } finally { Module._load = realLoad; require.cache[common] = stubbed; }
  const playOpen = async (env, sc) => {
    Object.assign(scene, { went: [], clicks: [], route: 'vandaag', sync: false, pages: 0, offline: [], handlers: [], waited: 0, drawn: true, inits: [], stored: null }, sc);
    global.window = { NL: null };
    global.localStorage = { getItem: k => (k === 'vlaams/noaccount' ? scene.stored : null) };
    global.NL = global.window.NL = { ui: { get route() { return scene.route; } }, sync: { get enabled() { return scene.sync; } } };
    if (env === undefined) delete process.env.LEARNER_PASS_URL; else process.env.LEARNER_PASS_URL = env;
    const A = await real.open();
    await A.close();
    return A;
  };
  const ADDR = 'http://preview.example.invalid/';
  try {
    let A = await playOpen(ADDR, {});
    ok(scene.went.length === 1 && scene.went[0] === ADDR, 'with LEARNER_PASS_URL set, the pass goes to that address and serves no folder: went to ' + JSON.stringify(scene.went));
    A = await playOpen(ADDR, { sync: true, route: 'compte' });
    ok(scene.clicks.length === 1 && scene.clicks[0] === '[data-act="skip"]' && scene.route === 'vandaag' && A.errors.length === 0,
      'a page with sync on opens on the account screen: the pass taps « Continuer sans compte » once and reaches the home: ' + JSON.stringify(scene.clicks) + ' ' + scene.route + ' ' + JSON.stringify(A.errors));
    await playOpen(ADDR, { sync: false, route: 'vandaag' });
    ok(scene.clicks.length === 0, 'a page with sync off is not tapped: ' + JSON.stringify(scene.clicks));
    A = await playOpen(ADDR, { sync: true, route: 'vandaag' });
    ok(scene.clicks.length === 0 && A.errors.indexOf('error: the account screen did not open within 10 s') >= 0,
      'a page with sync on that never opens the account screen is reported: ' + JSON.stringify(A.errors));
    /* Une préversion de Vercel porte sa barre de retours : elle est écartée de la page, sans route de Playwright (qui couperait le cache) ; une page locale n'a rien à écarter. */
    await playOpen(ADDR, {});
    const hider = scene.inits.filter(x => /vercel-live-feedback/.test(x));
    ok(hider.length === 1 && /display: none/.test(hider[0]) && /pointer-events: none/.test(hider[0]) && /\.remove\(\)/.test(hider[0]) && /MutationObserver/.test(hider[0]),
      'a page online has the vercel-live-feedback element hidden, removed and kept removed: ' + scene.inits.length + ' init script(s)');
    ok(!/context\.route|\.route\(/.test(fs.readFileSync(common, 'utf8')), 'common.js sets no Playwright route: it would switch the browser cache off');
    await playOpen(undefined, {});
    ok(scene.inits.filter(x => /vercel-live-feedback/.test(x)).length === 0, 'the folder served here hides nothing');
    A = await playOpen(ADDR, { sync: true, route: 'vandaag', stored: '1' });
    ok(scene.clicks.length === 0 && scene.waited === 1 && A.errors.length === 0, 'a « without an account » already chosen is not waited for, nor tapped, nor reported: ' + scene.waited + ' wait(s), ' + JSON.stringify(A.errors));
    await playOpen(undefined, {});
    ok(scene.went.length === 1 && /^http:\/\/127\.0\.0\.1:\d+\/$/.test(scene.went[0]), 'without the variable the folder is served on 127.0.0.1: went to ' + JSON.stringify(scene.went));
    const refused = [];
    for (const bad of ['https://someone:secret-word@preview.example.invalid/', 'https://preview.example.invalid/?token=abc123', 'https://preview.example.invalid/#access=abc123', 'ftp://preview.example.invalid/']) {
      let msg = null;
      try { await playOpen(bad, {}); } catch (e) { msg = e.message; }
      refused.push(msg);
    }
    const WANT = 'LEARNER_PASS_URL must be a plain http(s) address: no login or token belongs in it';
    ok(refused.every(m => m === WANT), 'an address that carries a login or a token is refused, and the message never repeats it: ' + JSON.stringify(refused));

    console.log('\nLE DÉCOR : PLAGES, HORS LIGNE, « tts: » ET « rec: »');
    /* Le serveur de la passe : une plage d'octets reçoit 206, comme un hôte qui les sert ; les paquets sont des octets, l'index du JSON. */
    A = await playOpen(undefined, {});
    ok(scene.pages === 1 && typeof A.offline === 'function' && typeof A.fresh === 'function', 'open() gives the offline switch and a way to open another page of the same context');
    await A.offline(true); await A.offline(false);
    await A.offline(1);
    ok(JSON.stringify(scene.offline) === '[true,false,true]', 'offline(on) switches the context offline and back, and takes any truthy value for on: ' + JSON.stringify(scene.offline));
    await A.fresh();
    ok(scene.pages === 2 && scene.went.length === 2 && scene.waited === 2, 'fresh() opens a second page in the same context, takes it to the address and waits for NL: ' + scene.pages + ' page(s), ' + scene.went.length + ' address(es), ' + scene.waited + ' wait(s)');
    const lastOn = ev => { const h = scene.handlers.filter(x => x[0] === ev); return h.length > 1 ? h.pop()[1] : () => {}; };
    lastOn('console')({ type: () => 'error', text: () => 'boom' }); lastOn('pageerror')({ message: 'bam' });
    ok(A.errors.join('|') === 'error: boom|pageerror: bam', 'the console errors of the page fresh() opens go to errors: ' + JSON.stringify(A.errors));
    A = await playOpen(ADDR, { sync: true, route: 'compte' });
    scene.clicks = []; scene.route = 'compte';
    await A.fresh();
    ok(scene.clicks.length === 1 && scene.clicks[0] === '[data-act="skip"]', 'fresh() on a page with sync taps « Continuer sans compte » as open() does: ' + JSON.stringify(scene.clicks));
    /* La route de la page est posée dès que son module est lu, avant que le stockage soit ouvert et la racine liée : l'attente d'open() et de fresh() tient jusqu'au premier écran, l'élément #app a un enfant. */
    let heldOpen = null, heldFresh = null;
    try { await playOpen(ADDR, { drawn: false }); } catch (e) { heldOpen = e.message; }
    A = await playOpen(ADDR, {});
    scene.drawn = false;
    try { await A.fresh(); } catch (e) { heldFresh = e.message; }
    scene.drawn = true;
    ok(/Timeout/.test(String(heldOpen)) && /Timeout/.test(String(heldFresh)), 'open() and fresh() wait for the first screen, the element #app having a child, and not only for NL.ui.route: ' + JSON.stringify([heldOpen, heldFresh]));
    const http = require('http');
    delete process.env.LEARNER_PASS_URL;
    Object.assign(scene, { went: [] });
    const S = await real.open();
    const base = scene.went[0];
    const get = (rel, headers) => new Promise((res, rej) => http.get(base + rel, { headers: headers || {} }, r => {
      const c = []; r.on('data', d => c.push(d)); r.on('end', () => res({ status: r.statusCode, headers: r.headers, body: Buffer.concat(c) }));
    }).on('error', rej));
    try {
      const pack = JSON.parse(fs.readFileSync(path.join(ROOT, 'audio', 'index.json'), 'utf8')).packs[0].file;
      const bytes = fs.readFileSync(path.join(ROOT, 'audio', pack)), size = bytes.length;
      const whole = await get('audio/' + pack);
      ok(whole.status === 200 && whole.headers['content-type'] === 'application/octet-stream' && whole.headers['accept-ranges'] === 'bytes' && whole.headers['content-length'] === String(size) && whole.body.equals(bytes),
        'a pack without Range: 200, application/octet-stream, Accept-Ranges bytes, the whole file: ' + whole.status + ' ' + whole.headers['content-type']);
      const mid = await get('audio/' + pack, { Range: 'bytes=10-19' });
      ok(mid.status === 206 && mid.headers['content-range'] === 'bytes 10-19/' + size && mid.headers['content-length'] === '10' && mid.body.equals(bytes.subarray(10, 20)),
        'a pack with bytes=10-19: 206, Content-Range bytes 10-19/' + size + ', Content-Length 10, those ten bytes: ' + mid.status + ' ' + mid.headers['content-range'] + ' ' + mid.headers['content-length']);
      const open = await get('audio/' + pack, { Range: 'bytes=' + (size - 5) + '-' });
      ok(open.status === 206 && open.headers['content-range'] === 'bytes ' + (size - 5) + '-' + (size - 1) + '/' + size && open.body.equals(bytes.subarray(size - 5)), 'bytes=n- runs to the end of the file: ' + open.status + ' ' + open.headers['content-range']);
      const tail = await get('audio/' + pack, { Range: 'bytes=-7' });
      ok(tail.status === 206 && tail.headers['content-range'] === 'bytes ' + (size - 7) + '-' + (size - 1) + '/' + size && tail.body.equals(bytes.subarray(size - 7)), 'bytes=-7 is the last seven bytes: ' + tail.status + ' ' + tail.headers['content-range']);
      const past = await get('audio/' + pack, { Range: 'bytes=' + (size + 10) + '-' });
      ok(past.status === 416 && past.headers['content-range'] === 'bytes */' + size, 'a range past the end: 416 with Content-Range bytes */' + size + ': ' + past.status);
      const ix = await get('audio/index.json');
      ok(ix.status === 200 && ix.headers['content-type'] === 'application/json', 'audio/index.json is served as application/json: ' + ix.headers['content-type']);
    } finally { await S.close(); }

    /* Le décor de la page : on exécute le script d'initialisation devant une fausse fenêtre. Un énoncé noté part, puis sa fin ;
       l'énoncé muet de l'amorce ne s'écrit pas ; « rec: » vient de NL.recordings.listen, avec le débit de l'élément. */
    const order = [], doc = { readyState: 'loading', addEventListener: (ev, f) => { doc.fired = f; } };
    class Media { constructor() { this.playbackRate = 1; } play() { return 'played'; } }
    const win = { speechSynthesis: { speak() {} }, HTMLMediaElement: Media };
    new Function('window', 'document', 'HTMLMediaElement', scene.init)(win, doc, Media);
    win.speechSynthesis.speak({ text: 'hallo', onstart: () => order.push('start'), onend: () => order.push('end') });
    win.speechSynthesis.speak({ text: ' ', onstart: () => order.push('silent start'), onend: () => order.push('silent end') });
    win.speechSynthesis.speak({ text: 'zonder', onend: () => order.push('end without start') });
    await new Promise(r => setTimeout(r, 90));
    ok(win.__log.join('|') === 'tts:hallo|tts:zonder', 'the speech stub notes each spoken text and not the priming utterance: ' + JSON.stringify(win.__log));
    ok(order.indexOf('start') >= 0 && order.indexOf('start') < order.indexOf('end'), 'the stub fires the utterance\'s start before its end: ' + JSON.stringify(order));
    ok(order.indexOf('silent start') < 0 && order.indexOf('silent end') >= 0 && order.indexOf('end without start') >= 0, 'the silent utterance has no start, and an utterance with no onstart still ends: ' + JSON.stringify(order));
    ok(win.__primes === 1, 'the silent utterance is counted in __primes: ' + win.__primes);
    let last = { text: 'dag', source: 'stored', ms: 12 }, listener = null, registered = 0;
    win.NL = { recordings: { listen: f => { registered++; listener = f; return () => {}; }, last: () => last } };
    doc.fired(); doc.fired();
    ok(typeof listener === 'function' && win.__recHooked === true && registered === 1, 'at DOMContentLoaded the script listens to NL.recordings, once: ' + registered + ' listener(s)');
    const first = new Media(); first.play();
    const media = new Media(); media.playbackRate = 0.62; media.play();
    listener();
    last = { text: 'goeiedag', source: 'device', ms: null }; listener();
    last = { text: 'hallo', source: 'range', ms: 40 }; listener();
    ok(win.__log.slice(2).join('|') === 'rec: 0.62 dag|rec: 0.62 hallo', 'a recording is logged as « rec: <rate> <text> » with the element\'s rate when it starts, and the device\'s voice is not: ' + JSON.stringify(win.__log.slice(2)));
  } finally {
    delete process.env.LEARNER_PASS_URL; delete global.window; delete global.NL;
  }

  console.log('\nLA SAUVEGARDE ET LA VÉRIFICATION DE LA SORTIE');
  const cp = require('child_process'), browser = require(path.join(ROOT, 'test', 'lib', 'browser.js'));
  const backup = require(path.join(ROOT, 'tools', 'learner-pass', 'backup.js'));
  const release = require(path.join(ROOT, 'tools', 'learner-pass', 'release.js'));
  const MET = backup.MET_UNTIL;
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'lp-test-'));
  const mk = (...p) => { const d = path.join(T, ...p); fs.mkdirSync(d, { recursive: true }); return d; };
  try {
    fs.mkdirSync(path.join(mk('clone'), '.git'));
    fs.writeFileSync(path.join(mk('wt'), '.git'), 'gitdir: elsewhere\n');
    mk('plain');
    ok(backup.insideRepo(path.join(T, 'clone', 'out.json')) === true, 'a path in a clone (a .git folder) is inside a repository');
    ok(backup.insideRepo(path.join(T, 'clone', 'not', 'yet', 'out.json')) === true, 'a path in a folder that does not exist yet, below a clone, is inside a repository');
    ok(backup.insideRepo(path.join(T, 'wt', 'out.json')) === true, 'a path in a worktree (a .git file) is inside a repository');
    ok(backup.insideRepo(path.join(T, 'plain', 'out.json')) === false, 'a path outside every repository is not inside one');
    /* Un lien vers un dossier SOUS la racine d'un dépôt : vu d'un lien à la racine, le .git de la racine se verrait à travers le lien. */
    fs.mkdirSync(path.join(mk('clone2'), '.git')); mk('clone2', 'sub');
    let linked = true;
    try { fs.symlinkSync(path.join(T, 'clone2', 'sub'), path.join(T, 'link'), 'junction'); } catch (e) { linked = false; console.log('  (links cannot be made here: the link check is skipped)'); }
    if (linked) ok(backup.insideRepo(path.join(T, 'link', 'out.json')) === true, 'a path reached through a link to a folder inside a repository is refused');

    const into = path.join(T, 'clone', 'tmp-backup.json');
    const bad = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools', 'learner-pass', 'backup.js'), ROOT, into], { encoding: 'utf8' });
    ok(bad.status === 1 && !fs.existsSync(into) && /PROBLEM: tmp-backup\.json would be written inside a repository/.test(bad.stdout),
      'an output inside a repository is refused, exit 1, nothing written: ' + bad.status + ' ' + fs.existsSync(into) + ' ' + JSON.stringify(bad.stdout));

    const out = path.join(T, 'plain', 'not-yet', 'backup.json');
    const good = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools', 'learner-pass', 'backup.js'), ROOT, out], { encoding: 'utf8' });
    const said = new RegExp('^BACKUP WRITTEN: (\\d+) items of units 1 to ' + MET + ', none of units ' + (MET + 1) + ' to 56, no personal data$', 'm').exec(good.stdout);
    ok(good.status === 0 && !!said, 'a backup outside every repository is written, its folder made when missing: ' + good.status + ' ' + JSON.stringify(good.stdout + good.stderr));
    ok(backup.MET_UNTIL === 45, 'the backup meets units 1 to 45');
    const data = JSON.parse(fs.readFileSync(out, 'utf8'));
    const B = browser.open({ root: ROOT, seed: browser.SEED, skip: [browser.APP] });
    const unitN = id => B.NL.content.units.find(u => u.id === id).n;
    const wanted = B.NL.content.allItems().filter(it => unitN(it.unit) <= MET).map(it => it.id);
    const have = data.srs.map(r => r.id);
    ok(have.length === wanted.length && wanted.every(id => have.indexOf(id) >= 0) && new Set(have).size === have.length,
      'every item of units 1 to ' + MET + ' has a record, and nothing else has: ' + have.length + ' records for ' + wanted.length + ' items');
    ok(said && +said[1] === wanted.length, 'the line printed counts the items: ' + (said && said[1]) + ' for ' + wanted.length);
    const DAY = 86400000;
    ok(data.srs.every(r => r.stage === 3 && r.due - data.at >= 28 * DAY && r.interval === 56 * DAY), 'every record is at rung 3, none due within 28 days, interval 56 days');
    ok(!data.meta.learnerName && !data.meta.town && !data.meta.company && data.custom.length === 0 && data.log.length === 0, 'no learner name, town or company, no custom word, no log');
    const P = browser.open({ root: ROOT, seed: browser.SEED, skip: [browser.APP] });
    ok(P.NL.state.importAll(JSON.parse(fs.readFileSync(out, 'utf8'))), 'a fresh page takes the backup');
    P.NL.content.refresh(); P.NL.srs.fold();
    const day = P.NL.srs.compose();
    const freshUnits = Array.from(new Set(day.fresh.map(it => P.NL.content.units.find(u => u.id === it.unit).n)));
    ok(day.due.length === 0 && day.fresh.length > 0 && freshUnits.join() === String(MET + 1), 'a fresh page that imports it has 0 due and only unit ' + (MET + 1) + ' new: ' + day.due.length + ' due, ' + day.fresh.length + ' new from unit(s) ' + freshUnits.join());
    console.log('  ' + have.length + ' items ; première séance : unité(s) ' + freshUnits.join() + ', ' + day.due.length + ' à revoir ; ' + B.NL.content.texts().filter(t => t.n <= MET).length + ' textes ouverts');

    const t = (unit, n) => ({ unit, n });
    const eleven = [35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45].map(n => t('u' + n, n));
    ok(release.pickTexts(eleven).map(x => x.n).join() === '35,40,45', 'three texts of eleven: the first, the middle and the last: ' + release.pickTexts(eleven).map(x => x.n).join());
    ok(release.pickTexts(eleven.slice(0, 2)).length === 2 && release.pickTexts([]).length === 0 && release.pickTexts(eleven.slice(0, 5)).map(x => x.n).join() === '35,37,39',
      'with fewer texts it picks what there is, once each');
    ok(release.judgeHome({ due: 0, fresh: 15, units: [MET + 1] }).length === 0, 'a first day with nothing due and unit ' + (MET + 1) + ' new is clean');
    ok(release.judgeHome({ due: 4, fresh: 15, units: [MET + 1] }).length === 1, 'a first day with something due is a fault');
    ok(release.judgeHome({ due: 0, fresh: 0, units: [] }).length === 1, 'a first day with nothing new is a fault');
    ok(release.judgeHome({ due: 0, fresh: 15, units: [1] }).join() === 'new items come from unit(s) 1, not unit ' + (MET + 1) + ' only' && release.judgeHome({ due: 0, fresh: 15, units: [MET, MET + 1] }).length === 1,
      'new items from any unit but ' + (MET + 1) + ' are a fault: ' + release.judgeHome({ due: 0, fresh: 15, units: [1] }).join());
    const problems = [];
    await release.guarded(problems, 'the session', async () => { const e = new Error('page.click: Timeout 30000ms exceeded.\n  - waiting for locator'); e.name = 'TimeoutError'; throw e; });
    ok(problems.length === 1 && problems[0] === 'the session: page.click: Timeout 30000ms exceeded.', 'a step that throws becomes one problem: ' + JSON.stringify(problems));
  } finally {
    try { fs.rmdirSync(path.join(T, 'link')); } catch (e) { /* no link */ }
    fs.rmSync(T, { recursive: true, force: true });
  }

  console.log('\n' + checks + ' checks, ' + (fails ? fails + ' FAILED' : 'LEARNER PASS TOOLS OK'));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL: ' + e.stack); process.exit(1); });
