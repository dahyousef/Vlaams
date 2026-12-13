/* L'orthographe du cours, écrite une fois : test/content.js la vérifie, et un genre du kit
   (tools/content/kinds/) épelle comme elle. Une forme néerlandaise est connue quand OpenTaal la
   connaît (test/data/nl-words.txt.gz), qu'elle est un des noms par défaut ({naam}, {stad},
   {bedrijf}), ou qu'elle est une forme flamande voulue de test/data/flemish.tsv, avec sa raison.
   « collega’s » se lit « collega », et un mot à trait d'union est connu quand chacune de ses
   parties l'est.

     const spelling = require('./lib/spelling');
     spelling.tokens(s)          les formes d'un texte, en minuscules, jetons {…} ôtés
     spelling.stem(t)            la forme sans son « ’s »
     spelling.named(s, NL)       vrai si le texte garde un jeton {…} ou écrit un nom par défaut
                                 (NL.content.DEFAULTS), même suivi de « ’s » ou d'un trait d'union
     spelling.readFlemish(file)  les formes de flemish.tsv : une Map forme → raison
     const S = spelling.open(root, NL)   NL : l'application chargée (NL.content.DEFAULTS)
     S.forms                     les formes d'OpenTaal (un Set)
     S.flemish                   les formes flamandes voulues (une Map forme → raison)
     S.known(t)                  vrai si la forme t est connue
     S.flemishOf(t)              la forme de flemish.tsv que t emploie, ou null
     spelling.numeral(t)         vrai si t est un nombre écrit en un mot, de 1 à 999 000 (S.known le lit)

   flemish.tsv : des lignes de commentaire (« # … »), puis une ligne par forme, triée par unités de
   code, une fois chacune : la forme, une tabulation, la raison. readFlemish refuse le reste. */
const fs = require('fs'), path = require('path'), zlib = require('zlib');

const tokens = s => String(s || '').toLowerCase().replace(/\{[a-z]+\}/g, ' ').split(/[^a-zà-ÿ'’-]+/)
  .map(t => t.replace(/^[-'’]+|[-'’]+$/g, '')).filter(t => t.length > 1);
const stem = t => t.replace(/[’']s$/, '');                                // collega’s, auto’s, da’s

/* Une phrase d'une source, ou écrite pour un mot, vaut pour tout apprenant : elle ne garde aucun
   jeton et ne nomme ni le prénom, ni la commune, ni l'employeur par défaut, en néerlandais, en
   anglais ou en français. */
function named(s, NL) {
  const D = NL.content.DEFAULTS, names = new Set([].concat(...Object.keys(D).map(k => tokens(D[k]))));
  return /\{/.test(s) || String(s).toLowerCase().split(/[^a-zà-ÿ]+/).some(t => names.has(t));
}

/* Un nombre écrit en un seul mot, de 1 à 999 000 : OpenTaal n'en liste qu'une partie (quelques
   centaines), le lecteur lit les autres. Il lit « negentienhonderdvierentachtig », « achthonderdvijfenzestig »,
   « tweehonderdvijftigduizend » ; il refuse la faute : « tweeentwintig » (« ën » après twee et drie),
   « eenhonderd », « tienhonderd », « twintighonderd », « eenduizend », « elfhonderdduizend », et ce
   qui suit « duizend » (« tweeduizendvijfentwintig » s'écrit en deux mots). « miljoen » n'est pas lu :
   OpenTaal le liste. */
const NUM_TENS = 'twintig|dertig|veertig|vijftig|zestig|zeventig|tachtig|negentig';
const NUM_TEEN = 'tien|elf|twaalf|dertien|veertien|vijftien|zestien|zeventien|achttien|negentien';
const NUM_UNIT = 'twee|drie|vier|vijf|zes|zeven|acht|negen';                                // 2 à 9
const NUM_SMALL_NO_EEN = NUM_UNIT + '|' + NUM_TEEN + '|' + NUM_TENS;                          // tout sauf « een »
const NUM_SMALL = 'een|' + NUM_SMALL_NO_EEN;
const NUM_JOIN = '(?:(?:een|vier|vijf|zes|zeven|acht|negen)en|(?:twee|drie)ën)(?:' + NUM_TENS + ')';   // vijfentwintig, tweeëntwintig
const NUM_UNDER100 = '(?:' + NUM_SMALL + '|' + NUM_JOIN + ')';
const NUM_HEAD = '(?:' + NUM_UNIT + '|elf|twaalf|dertien|veertien|vijftien|zestien|zeventien|achttien|negentien|' + NUM_JOIN + ')';   // jamais een, tien, ni un dizaine seule
const NUM_HONDERD_TAIL = 'honderd(?:' + NUM_UNDER100 + ')?';                                  // « honderd », « honderdvijf »
const NUM_HUNDREDS = '(?:' + NUM_HEAD + ')?' + NUM_HONDERD_TAIL;
const NUM_THOUSANDS_HEAD = '(?:(?:' + NUM_UNIT + ')?' + NUM_HONDERD_TAIL + '|' + NUM_SMALL_NO_EEN + '|' + NUM_JOIN + ')';   // pas « een » seul, pas au-delà de 999
const ONE = new RegExp('^(?:' + NUM_UNDER100 + '|' + NUM_HUNDREDS + ')$');
const THOUSANDS = new RegExp('^(?:' + NUM_THOUSANDS_HEAD + ')?duizend$');
const numeral = t => ONE.test(t) || THOUSANDS.test(t);

function readFlemish(file) {
  const out = new Map();
  let last = null;
  fs.readFileSync(file, 'utf8').split(/\r?\n/).forEach((l, i) => {
    if (!l || l[0] === '#') return;
    const cells = l.split('\t'), at = file + ':' + (i + 1) + ': ';
    if (cells.length !== 2 || !cells[0] || !cells[1].trim()) throw new Error(at + 'une ligne est une forme, une tabulation et sa raison');
    if (last !== null && !(last < cells[0])) throw new Error(at + '« ' + cells[0] + ' » est hors de l’ordre, ou deux fois : les formes sont triées, une fois chacune');
    out.set(cells[0], cells[1]);
    last = cells[0];
  });
  return out;
}

function open(root, NL) {
  const words = path.join(root, 'test', 'data', 'nl-words.txt.gz');
  if (!fs.existsSync(words)) throw new Error(words + ' est absent. Régénérer : node test/tools/build-wordlist.js');
  const forms = new Set(zlib.gunzipSync(fs.readFileSync(words)).toString('utf8').split('\n'));
  const flemish = readFlemish(path.join(root, 'test', 'data', 'flemish.tsv'));
  /* Le prénom, la commune et l'employeur par défaut ne sont pas du néerlandais. */
  const names = new Set(Object.keys(NL.content.DEFAULTS).map(k => NL.content.DEFAULTS[k].toLowerCase()));
  const flemishOf = t => (flemish.has(stem(t)) ? stem(t) : null);
  const known = t => forms.has(t) || names.has(t) || numeral(t) || forms.has(stem(t)) || flemish.has(stem(t)) ||
    (t.indexOf('-') >= 0 && t.split('-').every(p => p.length < 2 || forms.has(p)));   // java-ontwikkelaar
  return { forms, flemish, known, flemishOf };
}

module.exports = { tokens, stem, named, numeral, readFlemish, open };
