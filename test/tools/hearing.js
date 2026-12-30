/* Le contrôle du son, tools/audio/lib/heard.js (D84), et la page du reconnaisseur, lib/ear.js : ce que la machine
   entend, comparé au texte, et ce qu'une chaîne devient : confirmed, unconfirmed ou held.
     node test/tools/hearing.js .
   Sans paquet, sans voix, sans carte graphique, sans .cache/ et sans réseau : la voix et le reconnaisseur sont des
   doubles, et les transcriptions sont de vraies lignes de Whisper. Ce que ce contrôle ne voit pas : le vrai
   reconnaisseur, qu'une fabrication joue sur quelques chaînes (node tools/audio/make.js . --packs rest --first 5). */
const fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.resolve(process.argv[2] || '.');
const TOOL = path.join(ROOT, 'tools', 'audio');
const H = require(path.join(TOOL, 'lib', 'heard'));

let fails = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { console.log('  FAIL: ' + m); fails++; } };
const same = (got, want, m) => ok(JSON.stringify(got) === JSON.stringify(want), m + ' : ' + JSON.stringify(got) + ', attendu ' + JSON.stringify(want));
const list = name => fs.readFileSync(path.join(TOOL, name), 'utf8').split(/\r?\n/).filter(Boolean).map(l => l.split('\t'));

async function suite(TMP) {
  /* ==================================================== 1. les deux listes décidées à la main */
  const spellings = list('respellings.tsv'), left = list('left-as-read.tsv');
  same([spellings[0], left], [['heard', 'written', 'source'], [['word', 'source']]], 'respellings.tsv et left-as-read.tsv : leurs en-têtes, et la seconde est vide');
  ok(spellings.slice(1).every(r => r.length === 3 && r.every(Boolean) && H.words(r[0]).join() === r[0] && H.words(r[1]).join() === r[1]), 'chaque graphie : ce qui est entendu, ce qui est écrit, sa source, en minuscules');
  const G = new Map(spellings.slice(1).map(r => [r[0], r[1]]));

  /* ==================================================== 2. la comparaison */
  same([0, 5, 11, 21, 80, 100, 112, 200, 999, 1000, 1500, 2027, 21000].map(H.numeral), ['nul', 'vijf', 'elf', 'eenentwintig', 'tachtig', 'honderd', 'honderdtwaalf', 'tweehonderd', 'negenhonderdnegenennegentig', 'duizend', 'duizendvijfhonderd', 'tweeduizendzevenentwintig', 'eenentwintigduizend'], 'un nombre en un mot');
  const yes = (t, h, m) => ok(H.same(t, h, G), m + ' : « ' + t + ' » et « ' + h + ' »');
  const no = (t, h, m) => ok(!H.same(t, h, G), m + ' : « ' + t + ' » et « ' + h + ' » passent pour égaux');
  yes('Goeiedag, Tom, ik heb een verrassing voor je.', ' Goeiedag Tom. Ik heb een verrassing voor je', 'la casse et la ponctuation');
  yes('Da’s goed.', 'Da\'s goed!', 'la forme de l\'apostrophe');
  yes('Het kost eenentwintig euro.', 'Het kost 21 euro.', 'un nombre en chiffres');
  yes('tweeëntwintig euro', '22 euro', 'le tréma d\'un nombre écrit');
  yes('duizend euro', '1.000 euro', 'le point des milliers');
  yes('Ik zit vast op één ding', 'Ik zit vast op 1 ding.', 'één et 1');
  yes('Het is een ding', 'Het is 1 ding.', 'een et 1');
  no('Vandaag is het een drukke dag.', 'Vandaag is het één drukke dag.', 'le nombre entendu où l\'article est écrit');
  no('Ik zit vast op één ding', 'Ik zit vast op een ding', 'l\'article entendu où le nombre est écrit');
  yes('Goeienavond, met Tom.', 'Goedenavond, met Tom.', 'une graphie de la liste');
  yes('dokter Peeters', 'Dokter Peters', 'un nom de la liste');
  yes('de e-mail', 'De email.', 'un trait d\'union');
  yes('de groenten', 'de groenten, de groenten, de groenten', 'le texte en boucle');
  yes('de groenten', 'de groenten, de groenten, de gro', 'le dernier tour coupé dans un mot');
  no('de groenten', 'de groenten, de gronden', 'un autre mot au second tour');
  no('de oom', 'de om', 'un autre mot');
  no('de oom', 'de', 'un texte incomplet');
  no('de groenten', 'de groenten, de gro, de groenten', 'un tour coupé ailleurs qu\'à la fin');
  no('...', 'de oom', 'un texte sans mot');
  no('de oom', '', 'rien d\'entendu');
  no('Het pakje is klaar', 'Het pakje is klaar nu', 'un mot de plus');
  no('hè', 'he', 'un accent hors des nombres');
  same([H.differ('Het pakje is klaar', 'Het bakje is klaar'), H.differ('de oom', 'oom'), H.differ('ik ga', 'nu ik ga nu'), H.compare('de oom', 'de grote om').distance], [['pakje'], ['de'], ['+nu', '+nu'], 2], 'les mots qui diffèrent, ceux en trop compris, et la distance');

  /* ==================================================== 3. ce qu'une chaîne devient */
  let n = 0, log = [];
  const P = (spoken, over) => Object.assign({ spoken, single: spoken.split(' ').length < 2, uncorrected: [], wrong: [], misread: [], none: [] }, over);
  /* hears : ce que le reconnaisseur entend, essai après essai */
  const play = async (p, hears, over) => {
    const out = path.join(TMP, 'x' + (++n) + '.mp3');
    log = [];
    const r = await H.check(p, out, Object.assign({ respellings: G, make: async (f, voice) => { log.push(voice); fs.writeFileSync(f, voice + log.length); }, hear: async () => hears.shift() }, over));
    const left2 = fs.readdirSync(TMP).filter(f => f.indexOf('x' + n + '.mp3') === 0);
    return [r.state, r.reason, r.heard, log.join(''), left2.length ? fs.readFileSync(path.join(TMP, left2[0]), 'utf8') : '', left2.length];
  };
  same(await play(P('de job', { misread: ['job'] }), []), ['held', 'misread: job', '', '', '', 0], 'un mot mal lu : tenue, sans son');
  same(await play(P('tanken', { wrong: ['tanken'] }), []), ['held', 'reading: tanken', '', '', '', 0], 'un mot seul que le dictionnaire contredit : tenu');
  same(await play(P('Sofie', { none: ['Sofie'] }), []), ['unconfirmed', 'no dictionary: Sofie', '', 'b', 'b1', 1], 'un mot seul sans prononciation : non confirmé, et personne ne l\'écoute');
  same(await play(P('dag'), []), ['confirmed', '', '', 'b', 'b1', 1], 'un mot seul que le dictionnaire confirme');
  same(await play(P('de oom'), ['De\n oom.']), ['confirmed', '', 'De oom.', 'b', 'b1', 1], 'rendu au premier essai');
  same((await play(P('de oom', { uncorrected: ['oom'] }), ['de oom']))[1], 'uncorrected: oom', 'un mot resté sans correction est nommé');
  same((await play(P('de oom', { uncorrected: ['oom'] }), ['de om', 'de oom']))[1], 'uncorrected: oom', 'de même au second essai');
  same((await play(P('de oom', { uncorrected: ['oom'] }), ['de om', 'de om', 'x', 'x']))[1], 'not given back: oom; uncorrected: oom', 'de même quand rien n\'est rendu');
  same((await play(P('ik ga'), ['ik ga nu', 'ik ga nu', 'x', 'x']))[1], 'not given back: +nu', 'un mot ajouté est nommé');
  same((await play(P('dag', { uncorrected: ['dag'] }), []))[1], 'uncorrected: dag', 'de même pour un mot seul');
  same(await play(P('de oom'), ['de om', 'de oom']), ['confirmed', '', 'de oom', 'bb', 'b2', 1], 'rendu au second essai : c\'est lui qui part');
  same(await play(P('de oom'), ['de om', 'de om', 'de oom']), ['held', 'second voice: oom', 'de om', 'bba', '', 0], 'la voix A est rendue et pas celle du cours : tenue');
  same(await play(P('de oom'), ['de om', 'de om', 'doe', 'de oom']), ['held', 'second voice: oom', 'de om', 'bbaa', '', 0], 'de même au second essai de la voix A');
  same(await play(P('de oom'), ['de om', 'de om', 'doe', 'doe']), ['unconfirmed', 'not given back: oom', 'de om', 'bbaa', 'b1', 1], 'aucune voix rendue : non confirmé, le premier essai à égalité');
  same(await play(P('de lieve oom'), ['die liefde om', 'de lieve om', 'x', 'x']), ['unconfirmed', 'not given back: oom', 'de lieve om', 'bbaa', 'b2', 1], 'l\'essai le plus proche du texte part');
  same(await play(P('ik ga tanken', { wrong: ['tanken'] }), ['ik ga danken', 'ik ga danken', 'x', 'x']), ['held', 'both voices: tanken', 'ik ga danken', 'bbaa', '', 0], 'aucune voix rendue et un mot que le dictionnaire contredit : tenue');
  same(await play(P('ik ga tanken', { wrong: ['tanken'] }), ['ik ga tanken']), ['confirmed', '', 'ik ga tanken', 'b', 'b1', 1], 'dans une phrase, le reconnaisseur décide');
  let said = '';
  try { await play(P('de oom'), ['de om'], { make: async f => { fs.writeFileSync(f, 'pareil'); } }); } catch (e) { said = e.message; }
  same(said, 'the second try of "de oom" has the bytes of the first', 'un second essai qui rend les mêmes octets n\'en est pas un');

  /* ==================================================== 4. la page du reconnaisseur : ce qui se lit sans carte graphique */
  const pins = require(path.join(TOOL, 'lib', 'pins')), ear = fs.readFileSync(path.join(TOOL, 'lib', 'ear.js'), 'utf8');
  const asked = Object.keys(pins.PINS).filter(k => /^ear\//.test(k));
  same(asked.length, 10, 'dix fichiers épinglés pour le reconnaisseur');
  ok(asked.every(k => /@\d+\.\d+\.\d+[^/]*\/|\/resolve\/[0-9a-f]{40}\//.test(pins.PINS[k].url)), 'chaque adresse nomme une version exacte ou un commit');
  ok(/'127\.0\.0\.1'/.test(ear) && !/https?:\/\/(?!127\.0\.0\.1)/.test(ear), 'la page ne demande rien hors du poste');
  ok(!/^\s*(const|let)\s.*\brequire\(\s*'playwright-core/m.test(ear.split('async function openEar')[0]), 'playwright-core n\'est chargé que dans openEar');

  /* ce que la page fait de la bibliothèque, joué ici avec des doubles */
  const { openEar, prepare } = require(path.join(TOOL, 'lib', 'ear'));
  const asks = [], real = { window: global.window, fetch: global.fetch, OfflineAudioContext: global.OfflineAudioContext };
  const lib = { env: { allowRemoteModels: true, backends: { onnx: { wasm: {} } } }, pipeline: async (...a) => { asks.push(a); return async (pcm, o) => { asks.push([pcm, o]); return { text: 'de oom' }; }; } };
  global.window = {};
  global.fetch = async url => ({ arrayBuffer: async () => url });
  global.OfflineAudioContext = function (...a) { this.decodeAudioData = async b => ({ getChannelData: () => a.concat(b) }); };
  try {
    await prepare(lib);
    same([await global.window.hear(), lib.env.allowRemoteModels, lib.env.allowLocalModels, lib.env.localModelPath, lib.env.backends.onnx.wasm.wasmPaths], ['de oom', false, true, '/ear/', '/ear/'], 'la page : le modèle local, jamais celui du réseau');
    same(asks, [['automatic-speech-recognition', 'model', { device: 'webgpu', dtype: { encoder_model: 'fp16', decoder_model_merged: 'fp16' } }], [[1, 16000, 16000, '/clip'], { language: 'dutch', task: 'transcribe' }]], 'la page : le modèle, la carte graphique, 16 000 Hz, le néerlandais');
  } finally { Object.keys(real).forEach(k => { if (real[k] === undefined) delete global[k]; else global[k] = real[k]; }); }

  /* le serveur et la file, avec un faux Edge qui lit /clip comme la page le fait */
  const edge = over => {
    const log = { closed: 0, busy: 0, most: 0, url: null };
    let step = 0;
    const page = Object.assign({ goto: async u => { log.url = u; }, evaluate: async () => {
      if (step++ < 2) return true;
      log.most = Math.max(log.most, ++log.busy);
      await new Promise(r => setTimeout(r, 20));
      const t = await (await fetch(log.url + 'clip')).text();
      log.busy--;
      return t;
    } }, over);
    return { log, chromium: { launch: async () => ({ newPage: async () => page, close: async () => { log.closed++; } }) } };
  };
  const down = async url => { try { await fetch(url); return false; } catch (e) { return true; } };
  ['un', 'deux', 'trois'].forEach(t => fs.writeFileSync(path.join(TMP, t), t));
  const good = edge(), open = await openEar(TMP, good.chromium);
  /* le serveur de l'écoute garde le processus en vie : fermé quoi qu'il arrive, sinon une exception laisse la suite pendue */
  try {
    same(await Promise.all(['un', 'deux', 'trois'].map(t => open.hear(path.join(TMP, t)))), ['un', 'deux', 'trois'], 'chaque écoute reçoit son propre fichier');
    same([good.log.most, good.log.closed], [1, 0], 'une écoute à la fois');
  } finally { await open.close(); }
  same([good.log.closed, await down(good.log.url)], [1, true], 'fermé : ni navigateur ni serveur');
  const why = async (over, wait) => { const x = edge(over); try { const o = await openEar(TMP, x.chromium, wait); try { await o.hear(path.join(TMP, 'un')); } finally { await o.close(); } return 'rien'; } catch (e) { return [e.message, x.log.closed, await down(x.log.url)]; } };
  same(await why({ evaluate: async () => false }), ['Edge finds no graphics card that runs the recogniser (WebGPU, shader-f16)', 1, true], 'sans carte graphique : une ligne, et tout est refermé');
  let turn = 0;
  same((await why({ evaluate: async () => turn++ < 2 ? true : undefined }))[0], 'the recogniser gave undefined, not a text', 'ce qui n\'est pas un texte n\'est pas un verdict');
  turn = 0;
  same((await why({ evaluate: () => turn++ < 2 ? Promise.resolve(true) : new Promise(() => {}) }, 30))[0], 'the recogniser gave no answer in a minute', 'une carte qui se tait arrête la fabrication');
  turn = 0;
  const limit = p => Promise.race([p, new Promise(r => setTimeout(() => r(['rien après 5 s']), 5000).unref())]);
  const never = () => new Promise(() => {}), late = 'Edge did not start the recogniser in five minutes';
  same([await limit(why({ evaluate: never }, 30)), await limit(why({ evaluate: () => turn++ < 1 ? Promise.resolve(true) : never() }, 30))], [[late, 1, true], [late, 1, true]], 'un Edge qui ne démarre pas arrête la fabrication, à la carte comme au modèle, et tout est refermé');

  /* ce qui décide d'une chaîne au travail */
  const { basis, rulesOf } = require(path.join(TOOL, 'lib', 'heard'));
  const verdict = { uncorrected: [], wrong: [], misread: [], none: [] }, PIN = { [pins.VOICE_A.ONNX]: { sha256: 'a' }, 'ear/config.json': { sha256: 'b' }, [pins.ONNX]: { sha256: 'c' } };
  const base = [basis(verdict, new Map(), rulesOf('x\n', PIN)), basis(verdict, new Map(), rulesOf('x\r\n', PIN)), basis(verdict, new Map(), rulesOf('x\n', Object.assign({}, PIN, { [pins.ONNX]: { sha256: 'd' } })))];
  same(new Set(base).size, 1, 'les fins de ligne et la voix du cours, que le cachet porte déjà, n\'y comptent pas');
  const others = [basis(verdict, new Map(), rulesOf('y\n', PIN)), basis(verdict, new Map(), rulesOf('x\n', Object.assign({}, PIN, { [pins.VOICE_A.ONNX]: { sha256: 'd' } }))),
    basis(verdict, new Map(), rulesOf('x\n', Object.assign({}, PIN, { 'ear/config.json': { sha256: 'd' } }))), basis(verdict, new Map([['a', 'b']]), rulesOf('x\n', PIN)), basis(Object.assign({}, verdict, { wrong: ['w'] }), new Map(), rulesOf('x\n', PIN))];
  same(new Set(others.concat(base)).size, 6, 'd\'autres règles, une autre voix A, un autre reconnaisseur, une graphie, un mot contredit : la chaîne est jugée de nouveau');
  ok(basis(verdict, new Map()) === basis(verdict, new Map(), rulesOf(fs.readFileSync(path.join(TOOL, 'lib', 'heard.js'), 'utf8'), pins.PINS)), 'par défaut, les règles sont celles de heard.js et des épingles');
  ok(/ear = ear \|\| openEar\(o\.root\); return \(await ear\)\.hear\(file\);/.test(fs.readFileSync(path.join(TOOL, 'make.js'), 'utf8')), 'make.js : le reconnaisseur s\'ouvre à la première écoute, qui reçoit son échec');
}

async function main() {
  const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vlaams-hearing-'));
  try { await suite(TMP); } finally { fs.rmSync(TMP, { recursive: true, force: true }); }
  console.log('\n' + checks + ' contrôles, ' + (fails === 0 ? 'ÉCOUTE CONFORME' : fails + ' ÉCHEC(S)'));
}
process.exitCode = 1;   // une attente qui ne finit jamais ne doit pas passer : main() le pose à la fin
main().then(() => { process.exitCode = fails ? 1 : 0; }, e => { console.log('CRASH ' + (e && e.stack || e)); process.exitCode = 1; });
