/* Les paquets : quelle chaîne va dans lequel, l'empreinte de la voix, le cachet d'une chaîne, et l'assemblage
   d'un paquet (les enregistrements bout à bout), de audio/index.json et des fichiers de tools/audio/.
   Des fonctions pures : aucun fichier n'est lu ici (la commande, lib/run.js, lit et écrit). */
const crypto = require('crypto');
const pins = require('./pins');

const VOICE = 'nl_BE-nathalie-medium';
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const SCENARIOS = /^(scenario|listen)\./;

/* Le paquet d'une chaîne : l'unité de sa première apparition ; sinon « scenarios » si l'un de ses sites est
   une conversation ou un clip de Luisteren (l'un, pas tous) ; sinon « rest ». */
function packOf(entry) {
  if (entry.unit) return entry.unit;
  return entry.sites.some(s => SCENARIOS.test(s)) ? 'scenarios' : 'rest';
}

/* Les paquets non vides, dans l'ordre : les unités dans l'ordre du cours, puis scenarios, puis rest.
   → [{ name, unit, strings }] ; unit est null pour scenarios et rest. */
function split(strings, unitOrder) {
  const by = new Map();
  strings.forEach(s => { const n = packOf(s); if (!by.has(n)) by.set(n, []); by.get(n).push(s); });
  return unitOrder.map(u => [u, u]).concat([['scenarios', null], ['rest', null]])
    .filter(p => by.has(p[0])).map(p => ({ name: p[0], unit: p[1], strings: by.get(p[0]) }));
}

/* Les 16 premiers caractères hexadécimaux de sha256(sha256 du .onnx, « \n », sha256 de la config) : la config
   porte les valeurs d'inférence, donc son sha256 les couvre. */
const fingerprint = p => sha256(p[pins.ONNX].sha256 + '\n' + p[pins.CONFIG].sha256).slice(0, 16);

/* Le cachet : un enregistrement n'est refait que si lui change (texte, forme parlée, corrections, voix). */
const stamp = (text, spoken, corrections, fp) => sha256(JSON.stringify([text, spoken, corrections, fp])).slice(0, 16);

/* items : [{ text, mp3, stamp, state, reason, heard }] dans l'ordre final → le paquet, ses lignes de table, son nom de fichier. */
function build(name, items) {
  const bytes = Buffer.concat(items.map(i => i.mp3));
  const digest = sha256(bytes);
  let at = 0;
  const recordings = items.map(i => { const r = [i.text, at, i.mp3.length]; at += i.mp3.length; return r; });
  const rows = items.map(i => ({ text: i.text, pack: name, sha256: sha256(i.mp3), bytes: i.mp3.length, state: i.state, reason: i.reason, heard: i.heard, stamp: i.stamp }));
  return { file: name + '.' + digest.slice(0, 8) + '.pack', bytes, length: bytes.length, sha256: digest, recordings, rows };
}

const HEAD = ['text', 'pack', 'sha256', 'bytes', 'state', 'reason', 'heard', 'stamp'];
const HELD = ['text', 'reason', 'heard', 'stamp', 'date'];
const write = (head, rows) => head.join('\t') + '\n' + rows.map(r => {
  const cells = head.map(k => String(r[k]));
  if (cells.some(c => /[\t\r\n]/.test(c))) throw new Error('a record holds a tab or a line break: ' + JSON.stringify(r.text));
  return cells.join('\t') + '\n';
}).join('');
const parse = (head, tsv) => tsv.split('\n').slice(1).filter(Boolean).map(l => { const c = l.split('\t'), r = {}; head.forEach((k, i) => { r[k] = c[i] === undefined ? '' : c[i]; }); return r; });
const recordsTsv = rows => write(HEAD, rows);
const parseRecords = tsv => parse(HEAD, tsv).map(r => Object.assign(r, { bytes: Number(r.bytes) }));
/* Les chaînes tenues (held.tsv) : pas d'enregistrement, la voix de l'appareil les dit. */
const heldTsv = rows => write(HELD, rows);
const parseHeld = tsv => parse(HELD, tsv);

/* packs : [{ unit, file, length, sha256, recordings }] dans l'ordre → audio/index.json (une ligne, LF). */
const indexJson = packs => JSON.stringify({ version: 1, voice: VOICE, packs: packs.map(p => ({ file: p.file, unit: p.unit, bytes: p.length, sha256: p.sha256, recordings: p.recordings })) }) + '\n';

module.exports = { VOICE, HEAD, HELD, heldTsv, parseHeld, packOf, split, fingerprint, stamp, build, recordsTsv, parseRecords, indexJson, sha256 };
