/* Faire et contrôler les enregistrements dus, et les ranger en paquets (D84, D85).
     node tools/audio/make.js [<dépôt>] [--packs a,b] [--minutes n] [--first n] [--workers n]
   Sans --packs, tous les paquets ; --minutes arrête avant la chaîne suivante quand le temps est passé ; --first n ne
   fait que les n premières chaînes dues de chaque paquet ; --workers (6 par défaut) est le nombre de processus de la voix.
   La lecture de chaque mot est contrôlée d'abord (lib/reading.js), puis chaque chaîne est faite et écoutée par le
   reconnaisseur (lib/heard.js, lib/ear.js). Chaque ligne est écrite quand elle est sue. Une machine à qui il manque
   un paquet, un fichier de .cache/ ou ffmpeg est refusée d'une ligne qui dit quoi faire ; un refus arrête la commande à
   cette ligne, code de sortie 1, et ce qui est fait reste dans .cache/audio-work/.
   Le code de sortie est posé, jamais process.exit (#195). */
const fs = require('fs'), path = require('path');
const v = require('./lib/voice');
const reading = require('./lib/reading');
const { check } = require('./lib/heard');
const { openEar } = require('./lib/ear');
const { run, WORKERS } = require('./lib/run');
const { openPool } = require('./lib/pool');
const { PINS, NEEDED } = require('./lib/pins');
const { sha256 } = require('./lib/packs');
const cache = require('../content/lib/cache');

const USAGE = 'usage: node tools/audio/make.js [<repo>] [--packs a,b] [--minutes n] [--first n] [--workers n]';
const FLAGS = { '--packs': 'packs', '--minutes': 'minutes', '--first': 'first', '--workers': 'workers' };

function parse(args) {
  const o = { root: '.' };
  let i = 0;
  if (args.length && args[0].slice(0, 2) !== '--') o.root = args[i++];
  for (; i < args.length; i += 2) {
    const k = FLAGS[args[i]], val = args[i + 1];
    if (!k || val === undefined) return null;
    if (k === 'packs') o.packs = val.split(',').filter(Boolean);
    else if (/^[1-9][0-9]*$/.test(val)) o[k] = Number(val);
    else return null;
  }
  return o.packs && !o.packs.length ? null : o;
}

/* Les lignes d'une liste décidée à la main (respellings.tsv, left-as-read.tsv), sans l'en-tête. */
const ruled = name => fs.readFileSync(path.join(__dirname, name), 'utf8').split(/\r?\n/).slice(1).filter(Boolean).map(l => l.split('\t'));

async function main(args) {
  const o = parse(args);
  if (!o) { console.log(USAGE); return 1; }
  let found, dictionary;
  try {
    found = v.need(o.root, null, { packages: ['playwright-core'], keys: NEEDED });
    dictionary = cache.get(o.root, 'kaikki/nl.jsonl');
  } catch (e) { console.log('refused: ' + e.message); return 1; }
  const spoken = require('./lib/spoken');
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8')).dependencies;
  const strings = spoken.strings(o.root), espeak = await v.openEspeak();
  const plan = await reading.plan(strings, { lines: espeak.lines, entries: words => reading.loadDictionary(dictionary, words), left: new Set(ruled('left-as-read.tsv').map(r => r[0].toLowerCase())) });
  const verdicts = plan.words.reduce((n, w) => { n[w.verdict] = (n[w.verdict] || 0) + 1; return n; }, {});
  console.log('reading: ' + plan.words.length + ' words, ' + Object.keys(verdicts).sort().map(k => verdicts[k] + ' ' + k).join(', '));
  const respellings = new Map(ruled('respellings.tsv').map(r => [r[0], r[1]]));

  let pool = null, ear = null;
  const make = (text, out, lane) => {
    const p = plan.of.get(text);
    pool = pool || openPool(o.root, o.workers || WORKERS);
    /* le reconnaisseur s'ouvre à la première écoute : des mots seuls n'en ont pas besoin */
    const hear = async file => { ear = ear || openEar(o.root); return (await ear).hear(file); };
    return check(p, out, { respellings, hear, make: (file, voice) => pool.make(text, file, lane, { clauses: p.clauses, voice }) });
  };
  /* ce qui décide d'une chaîne sans changer son cachet : ce que la lecture en dit, et les graphies permises */
  const basis = text => { const p = plan.of.get(text); return sha256(JSON.stringify([p.uncorrected, p.wrong, p.misread, p.none, Array.from(respellings)])).slice(0, 16); };
  try {
    const res = await run(o, {
      strings, unitOrder: spoken.page(o.root).content.units.map(u => u.id), pins: PINS,
      corrections: text => plan.of.get(text).corrections, basis, tables: { 'words.tsv': reading.wordsTsv(plan.words), 'corrections.tsv': reading.correctionsTsv(plan.of) },
      need: () => found, now: Date.now, make, log: l => console.log(l),
      versions: { 'onnxruntime-web': pkg['onnxruntime-web'], 'espeak-ng': pkg['espeak-ng'], ear: PINS['ear/encoder_model_fp16.onnx'].sha256.slice(0, 16) }
    });
    return res.code;
  } finally {
    if (pool) pool.close();
    if (ear) await ear.then(e => e.close(), () => {});
  }
}

main(process.argv.slice(2)).then(code => { process.exitCode = code; }, e => { console.log('fail - : ' + (e && e.stack || e)); process.exitCode = 1; });
