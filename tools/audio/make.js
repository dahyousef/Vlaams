/* Faire les enregistrements dus, et les ranger en paquets (D85).
     node tools/audio/make.js [<dépôt>] [--packs a,b] [--minutes n] [--first n] [--workers n]
   Sans --packs, tous les paquets ; --minutes arrête avant la chaîne suivante quand le temps est passé ; --first n ne
   fait que les n premières chaînes dues de chaque paquet ; --workers (4 par défaut) est le nombre de processus.
   Une machine sans paquet, sans la voix dans .cache/ ou sans ffmpeg est refusée d'une ligne qui dit quoi faire ; un
   refus de la voix arrête la commande à cette ligne, code de sortie 1, ce qui est fait reste dans .cache/audio-work/.
   Le code de sortie est posé, jamais process.exit (#195). */
const fs = require('fs'), path = require('path');
const v = require('./lib/voice');
const { run, WORKERS } = require('./lib/run');
const { openPool } = require('./lib/pool');
const { PINS } = require('./lib/pins');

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

async function main(args) {
  const o = parse(args);
  if (!o) { console.log(USAGE); return 1; }
  let found;
  try { found = v.need(o.root); } catch (e) { console.log('refused: ' + e.message); return 1; }
  const spoken = require('./lib/spoken');
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
  let pool = null;
  const res = await run(o, {
    strings: spoken.strings(o.root), unitOrder: spoken.page(o.root).content.units.map(u => u.id), pins: PINS,
    need: () => found, now: Date.now,
    make: (text, out, lane) => (pool = pool || openPool(o.root, o.workers || WORKERS)).make(text, out, lane),
    versions: { 'onnxruntime-web': pkg.dependencies['onnxruntime-web'], 'espeak-ng': pkg.dependencies['espeak-ng'] }
  });
  if (pool) pool.close();
  res.lines.forEach(l => console.log(l));
  return res.code;
}

main(process.argv.slice(2)).then(code => { process.exitCode = code; }, e => { console.log('fail - : ' + (e && e.stack || e)); process.exitCode = 1; });
