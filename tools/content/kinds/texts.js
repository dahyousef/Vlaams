/* Le genre texts : le texte de Lezen d'une unité (D34–D36), écrit dans src/content/texts.js sous l'id
   de l'unité. Une ligne d'entrée est une unité : son nom, son thème, ses bornes, et les éléments du
   cours, ceux des unités 1 à n (taught) et ceux d'après (later), chacun « néerlandais<TAB>id<TAB>
   anglais<TAB>français<TAB>flamand », le dernier champ vide quand le cours n'enseigne pas de forme
   flamande (D34 : le texte la prend). Une ligne écrite porte sentences : le texte, une liste de
   { nl, fr, en, words }, dont words nomme chaque mot de nl (test/lib/texts.js dit comment).

   Une unité nommée qui a déjà son texte se recoupe avec lui : sa ligne porte aussi current, le texte
   tel que la table le tient, et le brouillon le reprend mot pour mot, n'en changeant que words (#161) et les blancs du fr (#213).

   Check tient la ligne aux règles de test/lib/texts.js, les mêmes que test/content.js tient sur la
   table : il n'y en a qu'une copie ; avec current, il refuse une phrase de plus ou de moins, et tout
   nl, fr ou en changé, hors les blancs du fr (l'espace insécable U+00A0 pour l'espace simple, #213). Il refuse aussi un mot nouveau que test/lang.js refuserait une fois
   le texte fondu (tools/content/lib/bare.js) : un mot de QUOTE_OK (6d.3), un mot que la prose du
   cours écrit nu (6d.4).

   Merge écrit sentences telle quelle. Le relecteur lit chaque texte
   entier (D15) : une phrase écrite pour le cours se lit entière. Les raisons sont en anglais : le kit
   les imprime, et les agents du kit les lisent. */
const path = require('path');
const { courseWords } = require('../../../test/lib/dutch');
const { ownKey } = require('../../../test/lib/text');
const { bareOf, bareRefusals } = require('../lib/bare');

/* Deux unités par lot, dans l'ordre du cours : units-1-2 … units-33-34. */
const PER = 2;
const batchOf = (ui, n) => { const lo = PER * Math.floor(ui / PER); return 'units-' + (lo + 1) + '-' + Math.min(lo + PER, n); };
const rules = repo => require(path.join(path.resolve(repo), 'test', 'lib', 'texts'));

/* La source d'une ligne : l'unité, dont nl est l'id et dont fr et en sont le nom. */
function sourceOf(C, id) {
  const u = C.RAW.units.find(x => x.id === id);
  if (!u) return undefined;
  return { id, nl: id, fr: u.name.fr, en: u.name.en, unit: id, copies: [] };
}

/* Split : les unités sans texte, plus les ids nommés (ctx.ids), deux par lot ; une unité nommée qui a
   son texte le porte en current. */
function split(C, ctx) {
  const T = rules(ctx.repo), units = C.RAW.units, have = C.NL.content.byDutch.texts || {};
  const named = new Set((ctx && ctx.ids) || []), batches = {};
  /* s.be et non G.of(s, 'be') : G.of retombe sur l'anglais là où il n'y a pas de forme flamande. */
  const G = C.NL.gloss, line = s => [s.nl, s.id, G.of(s, 'en'), G.of(s, 'fr'), s.be || ''].join('\t');
  const index = new Map(units.map((x, i) => [x.id, i]));
  units.forEach((u, ui) => {
    if (ownKey(have, u.id) && !named.has(u.id)) return;
    const b = batchOf(ui, units.length);
    (batches[b] = batches[b] || []).push(Object.assign({
      id: u.id, unit: ui + 1, name: { fr: u.name.fr, en: u.name.en }, nlName: u.nlName, blurb: u.blurb,
      words: { min: T.floor(ui, units), max: T.LIMITS.max, outside: T.LIMITS.glossed },
      taught: C.sources.filter(s => index.get(s.unit) <= ui).map(line),
      later: C.sources.filter(s => index.get(s.unit) > ui).map(line)
    }, ownKey(have, u.id) ? { current: have[u.id] } : {}));
  });
  return Object.keys(batches).map(b => ({ batch: b, rows: batches[b] }));
}

function check(row, input, ctx) {
  const C = ctx.course(), T = rules(ctx.repo), K = T.facts(C.NL, ctx.repo), ui = input.unit - 1;
  const out = T.reasons(row.sentences, ui, K);
  (Array.isArray(row.sentences) ? row.sentences : []).forEach((s, k) => {
    if (s && typeof s.nl === 'string') bareRefusals(bareOf(C), courseWords(s.nl)).forEach(m => out.push('sentence ' + (k + 1) + ': ' + m));
  });
  if (!Array.isArray(input.current) || !Array.isArray(row.sentences)) return out;
  const was = input.current, now = row.sentences;
  if (was.length !== now.length) return out.concat('the text has ' + was.length + ' sentences, and the redraft ' + now.length + ': a redraft changes only words');
  /* Seuls les blancs du français peuvent changer : l'espace insécable pour l'espace simple (#213). */
  const same = (f, a, b) => f === 'fr' ? typeof a === 'string' && typeof b === 'string' && a.split('\u00a0').join(' ') === b.split('\u00a0').join(' ') : a === b;
  now.forEach((s, k) => ['nl', 'fr', 'en'].forEach(f => {
    if (s && !same(f, s[f], was[k][f])) out.push('sentence ' + (k + 1) + ': ' + f + ' is « ' + s[f] + ' », and the text has « ' + was[k][f] + ' »: a redraft changes only words');
  }));
  return out;
}

/* Une correction (input.current) dont le texte a bougé depuis Split : le cours ne tient plus ni current ni le texte corrigé
   (Merge relancée), il a été corrigé autrement depuis, et la fusion est refusée avant que rien s'écrive. */
const canon = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x)
  ? Object.keys(x).sort().reduce((o, key) => { o[key] = x[key]; return o; }, {}) : x));
function refuseMoved(row, input, ctx) {
  const have = ctx.course().NL.content.byDutch.texts || {}, held = ownKey(have, row.id) ? have[row.id] : null;
  const text = list => canon(list.map(s => ({ nl: s.nl, fr: s.fr, en: s.en, words: s.words })));
  if (held && (text(held) === text(input.current) || text(held) === text(row.sentences))) return;
  throw new Error(row.id + ' holds a text in the course that is neither its current nor its corrected one: the course moved since Split');
}

function merge(row, input, src, ctx) {
  if (input.current) refuseMoved(row, input, ctx);
  return { texts: row.sentences.map(s => ({ nl: s.nl, fr: s.fr, en: s.en, words: s.words.slice() })) };
}

module.exports = {
  stamp: ['meaning'],
  fields: ['sentences'],
  tables: ['texts'],
  split, check, merge, sourceOf,
  readWhole: () => 'a text written for the course',
  PER
};
