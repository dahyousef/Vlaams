/* Les tables du contenu indexées par le néerlandais : src/content/<nom>.js, lues et récrites
   entières par Merge. Un fichier de table tient son en-tête (un commentaire : ce que la table
   tient, et quel genre l'écrit), puis ces lignes, et rien d'autre :

     NL.content.byDutch = NL.content.byDutch || {};
     NL.content.byDutch['be'] = {
       'goeiedag': 'goeiendag',
       'hallo': 'hey, salut',
     };

   Une entrée par ligne. La clé est le néerlandais tel qu'il est écrit, jetons non remplis ;
   les clés sont triées par unités de code. L'en-tête, tout ce qui précède la première ligne,
   est gardé tel quel, et les fins de ligne du fichier aussi (CRLF ou LF). Une valeur s'écrit
   en littéral : une chaîne entre apostrophes, un nombre, un booléen, null, une liste, un objet
   (ses clés dans leur ordre) ou une expression régulière. Récrire une table sans rien changer
   redonne les mêmes octets.

     const table = require('./table');
     table.load(file)              { head, eol, name, entries }
     table.serialize(t)            le texte du fichier
     table.update(file, changes)   { set, removed } : une valeur pose sa clé, null l'ôte
     table.prepare(file, changes)  { text, same, set, removed } : update, sans rien écrire
     table.literal(v)              le littéral d'une valeur
     table.pair(g)                 le littéral { fr: …, en: … } d'un sens, ses autres clés laissées
     table.icon(s)                 le littéral d'une icône, chaque caractère en séquence \u{…}
     table.isObj(v)                vrai pour un objet qui n'est ni null ni une liste
     table.eolOf(text)             la fin de ligne d'un texte : CRLF s'il en a une, LF sinon
     table.canon(v)                le JSON d'une valeur, les clés de ses objets rangées : deux valeurs égales s'écrivent pareil
     table.keysOf(v, keys)         vrai pour un tel objet qui a les clés keys, dans un ordre quelconque, et nulle autre

   pair et icon servent les genres qui récrivent un fichier entier : pair, les usines lib/grammar.js,
   lib/scenarios.js et lib/words.js, et kinds/phrases.js ; icon, lib/scenarios.js et lib/words.js. isObj et keysOf servent les Check qui lisent la forme d'une
   ligne (kinds/examples.js, examples-gen.js, open.js et phrases.js, lib/explain.js, lib/grammar.js et
   lib/scenarios.js), et lib/kit.js, qui lit les entrées d'un fichier du lot et le sens d'un champ
   d'empreinte. Écrits une fois, ils écrivent un sens ou une icône, et lisent un fichier ou une ligne, de la
   même façon partout.

   Le nom d'une table est celui de son fichier : src/content/open.phrases.js tient
   NL.content.byDutch['open.phrases']. Le fichier est lu en l'exécutant à part, avec node:vm :
   c'est un fichier du dépôt, écrit par ce module ou relu en revue. */
const fs = require('fs'), path = require('path'), vm = require('vm');

const MARKER = 'NL.content.byDutch = NL.content.byDutch || {};';
const ESC = { '\\': '\\\\', '\'': '\\\'', '\n': '\\n', '\r': '\\r', '\t': '\\t' };
/* Ce qui s'échappe dans une chaîne : la barre oblique inverse, l'apostrophe, les caractères de
   contrôle, et U+2028 et U+2029, qui finissent une ligne dans un littéral JavaScript. */
const UNSAFE = new RegExp('[\\\\\'\\u0000-\\u001f' + String.fromCharCode(0x2028, 0x2029) + ']', 'g');
const quote = s => '\'' + s.replace(UNSAFE, c => ESC[c] || '\\u' + ('000' + c.charCodeAt(0).toString(16)).slice(-4)) + '\'';
const key = k => /^[A-Za-z_$][\w$]*$/.test(k) ? k : quote(k);
const kindOf = v => Object.prototype.toString.call(v);

function literal(v) {
  if (v === null) return 'null';
  if (typeof v === 'string') return quote(v);
  if (typeof v === 'boolean') return String(v);
  if (typeof v === 'number' && isFinite(v)) return String(v);
  if (kindOf(v) === '[object RegExp]') return String(v);
  if (Array.isArray(v)) return '[' + v.map(literal).join(', ') + ']';
  if (kindOf(v) === '[object Object]') {
    const ks = Object.keys(v);
    ks.forEach(k => { if (v[k] === undefined) throw new Error('a table value holds undefined at « ' + k + ' »: write null, or leave the key out'); });
    return ks.length ? '{ ' + ks.map(k => key(k) + ': ' + literal(v[k])).join(', ') + ' }' : '{}';
  }
  throw new Error('a table value holds ' + (typeof v === 'object' ? kindOf(v) : typeof v) + ': a table holds strings, numbers, booleans, null, lists, objects and regular expressions');
}

/* Le littéral d'un sens : { fr, en }, ses deux langues seules, dans cet ordre. */
const pair = g => '{ fr: ' + literal(g.fr) + ', en: ' + literal(g.en) + ' }';
/* Le littéral d'une icône : chaque caractère en séquence \u{…}, entre apostrophes droites, comme les fichiers
   du cours écrits à la main. */
const icon = s => '\'' + Array.from(s).map(c => '\\u{' + c.codePointAt(0).toString(16).toUpperCase() + '}').join('') + '\'';
/* La forme d'une valeur lue en JSON : un objet, ni null ni une liste ; un objet qui a les clés want, ni plus ni moins. */
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
/* La fin de ligne d'un texte : CRLF quand il en a une, LF sinon ; un fichier récrit garde la sienne. */
const eolOf = text => (/\r\n/.test(text) ? '\r\n' : '\n');
const keysOf = (v, want) => isObj(v) && Object.keys(v).sort().join() === want.slice().sort().join();

function load(file) {
  const text = fs.readFileSync(file, 'utf8');
  const at = text.indexOf(MARKER);
  if (at < 0) throw new Error(file + ': no « ' + MARKER + ' » line');
  const name = path.basename(file, '.js');
  const sandbox = { NL: { content: {} } };
  vm.runInNewContext(text, sandbox, { filename: file });
  const all = sandbox.NL.content.byDutch;
  if (Object.keys(all).join('|') !== name) throw new Error(file + ': sets ' + Object.keys(all).map(n => 'byDutch[\'' + n + '\']').join(', ') + ', and a table file sets byDutch[\'' + name + '\'] alone');
  return { head: text.slice(0, at), eol: eolOf(text), name, entries: all[name] };
}

function serialize(t) {
  const lines = [MARKER, 'NL.content.byDutch[' + quote(t.name) + '] = {']
    .concat(Object.keys(t.entries).sort().map(k => '  ' + quote(k) + ': ' + literal(t.entries[k]) + ','), ['};']);
  return t.head + lines.map(l => l + t.eol).join('');
}

/* La table récrite, sans l'écrire : son texte, s'il est déjà celui du fichier (same), et ce
   qui a changé. Merge prépare toutes ses tables avant d'en écrire une : une valeur qu'une table
   ne sait pas écrire lève ici, avant toute écriture. */
function prepare(file, changes) {
  const t = load(file);
  let set = 0, removed = 0;
  Object.keys(changes).forEach(k => {
    if (changes[k] === null) {
      if (Object.prototype.hasOwnProperty.call(t.entries, k)) { delete t.entries[k]; removed++; }
    } else { t.entries[k] = changes[k]; set++; }
  });
  const text = serialize(t);
  return { text, same: text === fs.readFileSync(file, 'utf8'), set, removed };
}

function update(file, changes) {
  const p = prepare(file, changes);
  if (!p.same) fs.writeFileSync(file, p.text);
  return { set: p.set, removed: p.removed };
}

const canon = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x)
  ? Object.keys(x).sort().reduce((o, key) => { o[key] = x[key]; return o; }, {}) : x));

module.exports = { MARKER, literal, pair, icon, isObj, eolOf, keysOf, canon, load, serialize, prepare, update };
