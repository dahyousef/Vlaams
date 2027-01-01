/* Le genre examples (décision 5a) : une ou deux phrases de Tatoeba pour chaque mot du cours qui
   n'a pas de phrase d'exemple, des unités 35 à 56 (ou nommé par son id), les unités 1 à 34
   gardant leurs phrases. Une phrase qui n'a qu'une traduction, anglaise ou française, est
   gardée : le rédacteur écrit l'autre (D17), et chaque traduction écrite est lue en entier
   (D15). Split range les candidates de chacun (tools/content/tatoeba.js) et coupe les mots qui
   en ont en lots d'unités entières ; le rédacteur en prend une ou deux, telles que Tatoeba les
   écrit (5b), chacune avec une traduction anglaise et une française que Tatoeba lui lie ; Check
   refait à HEAD les règles du classement ; Merge écrit les phrases dans src/content/sourced.js,
   sous le néerlandais du mot, et récrit docs/attribution/tatoeba.tsv.

   Une ligne écrite : { id, stamp, sentences: [phrase…] }, de 0 à 2 phrases, et skip, la raison
   sur une ligne, quand il n'y en a aucune. Une phrase : { src, nl, gap, en, enSrc, fr, frSrc },
   enSrc ou frSrc valant null pour la traduction que le rédacteur écrit quand Tatoeba n'en lie
   pas (jamais les deux), et edited, la raison sur une ligne, quand en ou fr, liée, n'est pas le
   texte de Tatoeba. Un côté que le cours écrit ou change prend l'apostrophe « ’ », jamais
   l'apostrophe droite ; un côté laissé tel que Tatoeba l'écrit garde la sienne (D109).

   L'empreinte : le sens, l'article et le nombre de phrases écrites à la main
   (src/content/examples.js). Les phrases sourcées n'y sont pas : Merge les écrit, et une
   seconde Merge ne doit pas trouver ses propres lignes périmées.

   Une phrase fondue se corrige par une ligne rebâtie depuis le cours (D105) : nommé par son id,
   un mot qui a ses phrases sourcées est coupé avec current, sa liste telle que le cours la tient,
   et ses candidates tiennent toujours les phrases de Tatoeba de current. Merge remplace la liste,
   et skip la laisse. L'empreinte ne couvrant pas ces phrases, Merge refuse un mot dont le cours
   ne tient plus ni current ni la liste corrigée : il a bougé depuis Split.

   Le genre examples-gen (tools/content/kinds/examples-gen.js) reprend d'ici RULES, cut (écrit dans
   lib/batches.js, que le genre phrases lit aussi), MAX, stamp, sentenceOf et refuseMoved ; le genre flemish, OWN. Le néerlandais que la prose du cours écrit nu, et ce que
   Check en refuse, sont dans lib/bare.js. Ce que Check imprime est en anglais, comme le reste du kit. */
const fs = require('fs'), path = require('path');
const tatoeba = require('../tatoeba');
const table = require('../lib/table');
const { eolOf } = table;
const { bareOf, bareRefusals, hoeLangRefusal, straightRefusal } = require('../lib/bare');
const { cut } = require('../lib/batches');
const sequence = require('../../../test/lib/sequence');
const { UNITS } = require('./words-a2');
const spelling = require('../../../test/lib/spelling');
const { courseWords } = require('../../../test/lib/dutch');
const { tokens } = spelling;
const { oneLine, sig, hoeLang } = require('../../../test/lib/text');

const MAX = 40;
const FIELDS = ['src', 'nl', 'gap', 'en', 'enSrc', 'fr', 'frSrc'];
const CREDITS = 'word	nld	nld_owner	eng	eng_owner	fra	fra_owner	adapted';

const hand = s => (s.drills || []).filter(d => !('src' in d)).length;

/* Ce que le cours donne aux règles, une fois par chargement : l'ordre des unités, la première
   unité de chaque forme, l'orthographe, et l'extrait de Tatoeba quand on le demande. */
const memo = new WeakMap();
function seen(C, repo) {
  if (!memo.has(C)) memo.set(C, { order: C.RAW.units.map(u => u.id), first: sequence.firstUnits(C.RAW), S: spelling.open(repo, C.NL), T: null });
  return memo.get(C);
}
const extractOf = (C, repo) => {
  const v = seen(C, repo);
  return v.T || (v.T = tatoeba.load(repo));
};

/* Les règles d'une phrase pour un mot, à l'unité du mot : ce que test/content.js tient des
   phrases sourcées, et ce que le classement de Tatoeba demande. « at » nomme la phrase. */
function RULES(d, at, src, C, repo) {
  const U = C.NL.util, v = seen(C, repo), out = [];
  const ui = v.order.indexOf(src.unit), own = sequence.forms(src, C.NL);
  const ts = U.tiles(d.nl), gap = tokens(d.gap);
  if (hoeLang(d.nl)) out.push(hoeLangRefusal(at));
  /* L'article devant le nom du mot : test/dehet.js 2 ne lit que lui, et sûr seulement quand le nom est un seul mot. */
  const noun = U.bare(src.nl).toLowerCase();
  if (src.art && noun.indexOf(' ') < 0) {
    const toks = tokens(d.nl);
    toks.forEach((t, k) => {
      if ((t === 'de' || t === 'het') && toks[k + 1] === noun && t !== src.art.toLowerCase()) {
        out.push(at + ': « ' + t + ' ' + noun + ' » contradicts the article « ' + src.art.toLowerCase() + ' » of the word (test/dehet.js)');
      }
    });
  }
  const B = bareOf(C);
  bareRefusals(B, courseWords(d.nl)).forEach(m => out.push(at + ': ' + m));
  if (ts.length < 4 || ts.length > 8) out.push(at + ' has ' + ts.length + ' tiles: 4 to 8');
  const cloze = C.NL.ex.get('cloze').build(Object.assign({}, src, { drills: [d] }));
  const lone = U.tiles(d.gap).length === 1 && U.tiles(U.bare(src.nl)).map(t => t.toLowerCase()).indexOf(d.gap.toLowerCase()) >= 0;
  if (cloze.gap !== d.gap || cloze.shown === d.nl || !(lone || (gap.length === 1 && own.has(gap[0])))) {
    out.push(at + ': gap « ' + d.gap + ' » is not the word, one tile as nl writes it, that the cloze can hide');
  }
  const ahead = sequence.ahead(d.nl, ui, v.first);
  if (ahead.length) out.push(at + ' borrows from a later unit: ' + ahead.join(', '));
  /* #12, récit 39 : rien que le cours n'enseigne jamais, pas même une forme fléchie d'un mot vu. */
  const never = sequence.unmet(d.nl, ui, v.first, new Set([...own, ...gap])).filter(t => ahead.indexOf(t) < 0);
  if (never.length) out.push(at + ' uses forms the course never teaches: ' + never.join(', '));
  const unknown = tokens(d.nl).filter(t => !v.S.known(t));
  if (unknown.length) out.push(at + ': ' + unknown.map(t => '« ' + t + ' »').join(', ') + ' not a form OpenTaal knows');
  if ([d.nl, d.en, d.fr].some(s => spelling.named(s, C.NL))) out.push(at + ' names no one by default and holds no {…} token');
  if (sig(d.en) !== sig(d.fr)) out.push(at + ': en and fr do not hold the same digits');
  if (/\((formal|informal)/.test(d.en)) out.push(at + ': en carries a register tag, which is for an item\'s meaning, not for a sentence (test/content.js)');
  return out;
}

/* Les unités que Split coupe sans id nommé : les 22 de words-a2 (35 à 56). Un id nommé se coupe, de son unité qu'elle soit. */
const OWN = new Set(UNITS.map(u => u.id));

/* Une phrase telle que src/content/sourced.js l'écrit, ses champs dans cet ordre : ce que Merge écrit, et ce que current
   tient du cours. */
const sentenceOf = d => ({ nl: d.nl, fr: d.fr, en: d.en, gap: d.gap, src: d.src });

/* La candidate d'une phrase de l'extrait, comme tatoeba.rank l'écrit : une phrase de Tatoeba que current tient et que le
   classement ne garde pas (il en garde 8) reste ainsi parmi les candidates. */
function candidateOf(T, id, s, U) {
  const x = T.nld.get(id);
  if (!x) throw new Error(s.id + ' « ' + s.nl + ' » holds the sentence ' + id + ', which .cache/tatoeba/extract.tsv does not have');
  const tr = (k, ids) => ids.map(i => ({ id: i, text: T[k].get(i).text, owner: T[k].get(i).owner }));
  return { id: x.id, nl: x.text, owner: x.owner, en: tr('eng', x.eng), fr: tr('fra', x.fra), tiles: U.tiles(x.text).length };
}

/* Split : chaque mot sans phrase qui a au moins une candidate, avec ses candidates. Nommé, un mot qui a ses phrases
   sourcées est coupé aussi, une correction : sa ligne porte current, sa liste telle que le cours la tient, et ses
   candidates tiennent toujours les phrases de Tatoeba de current. Un mot dont les phrases sont écrites à la main
   (src/content/examples.js) ne se coupe pas, et le kit refuse son id. */
function split(C, ctx) {
  const T = extractOf(C, ctx.repo), v = seen(C, ctx.repo), groups = [];
  const named = new Set(ctx.ids || []);
  C.sources.forEach(s => {
    if (s.kind !== 'word') return;
    const held = s.drills && s.drills.length;
    if (held ? !named.has(s.id) || hand(s) : !(named.has(s.id) || OWN.has(s.unit))) return;
    const ranked = tatoeba.rank(T, s, { NL: C.NL, first: v.first, ui: v.order.indexOf(s.unit), known: v.S.known });
    const current = held ? s.drills.map(sentenceOf) : null;
    const candidates = current ? ranked.concat(current.filter(d => Number.isInteger(d.src) && !ranked.some(c => c.id === d.src)).map(d => candidateOf(T, d.src, s, C.NL.util))) : ranked;
    if (!candidates.length) return;
    if (!groups.length || groups[groups.length - 1].unit !== s.unit) groups.push({ unit: s.unit, rows: [] });
    groups[groups.length - 1].rows.push(Object.assign({ id: s.id, nl: s.nl, unit: s.unit, art: s.art || null, meaning: C.NL.gloss.meaning(s) }, current ? { current } : {}, { candidates }));
  });
  return cut(groups, MAX);
}

/* Check : les phrases prises parmi les candidates de la ligne, telles que l'extrait épinglé les
   écrit, leurs traductions liées, et les règles. */
function check(row, input, ctx) {
  const out = [], list = row.sentences;
  if (!Array.isArray(list) || list.length > 2 || list.some(d => !table.isObj(d))) return ['sentences is a list of 0 to 2 sentences'];
  if (!list.length && !oneLine(row.skip)) out.push('a row with no sentence says why in skip, on one line with no space at either end');
  if (list.length && 'skip' in row) out.push('skip is for a row with no sentence');
  if (!list.length) return out;
  const C = ctx.course(), src = C.byId(input.id);
  let T;
  try { T = extractOf(C, ctx.repo); } catch (e) { return out.concat([e.message]); }
  list.forEach((d, j) => {
    const at = 'sentence ' + (j + 1);
    const keys = Object.keys(d).filter(k => k !== 'edited');
    if (keys.slice().sort().join() !== FIELDS.slice().sort().join()) {
      out.push(at + ' has the fields ' + FIELDS.join(', ') + ' (and edited when a translation is not Tatoeba\'s), not ' + Object.keys(d).join(', '));
      return;
    }
    if (![d.nl, d.gap, d.en, d.fr].every(oneLine)) { out.push(at + ': nl, gap, en and fr are each a string on one line with no space at either end'); return; }
    const s = T.nld.get(d.src);
    if (!(input.candidates || []).some(c => c.id === d.src) || !s) { out.push(at + ': src ' + d.src + ' is not one of the row\'s candidates'); return; }
    if (d.nl !== s.text) out.push(at + ': nl is not Tatoeba\'s sentence ' + d.src + ', « ' + s.text + ' »: a sentence is taken as Tatoeba writes it');
    const changed = [], sides = [['en', 'eng'], ['fr', 'fra']];
    const written = sides.filter(([l]) => d[l + 'Src'] === null);
    if (written.length === 2) { out.push(at + ': enSrc and frSrc are both null: a sentence keeps at least one translation Tatoeba links'); return; }
    written.forEach(([l]) => { const m = straightRefusal(at, l, d[l]); if (m) out.push(m); });
    sides.forEach(([l, k]) => {
      const id = d[l + 'Src'], t = T[k].get(id);
      if (id === null) {
        if (s[k].length) out.push(at + ': ' + l + 'Src is null, but Tatoeba links ' + s[k].join(', ') + ' to ' + d.src + ': take one');
        return;
      }
      if (s[k].indexOf(id) < 0 || !t) { out.push(at + ': ' + l + 'Src ' + id + ' is not a translation Tatoeba links to ' + d.src); return; }
      if (d[l] === t.text) return;
      changed.push(l + ' « ' + d[l] + ' » is not Tatoeba\'s ' + id + ', « ' + t.text + ' »');
      /* D109 : un côté que le cours change écrit « ’ », comme un côté qu'il écrit ; un côté laissé tel que Tatoeba l'écrit garde le sien. */
      const m = straightRefusal(at, l, d[l]);
      if (m) out.push(m);
    });
    if (changed.length && !oneLine(d.edited)) changed.forEach(c => out.push(at + ': ' + c + ': take it as written, or say why in edited, on one line with no space at either end'));
    if (!changed.length && 'edited' in d) out.push(at + ': edited is for a translation that is not Tatoeba\'s, and ' + (written.length ? 'the linked one is' : 'both are'));
    RULES(d, at, src, C, ctx.repo).forEach(r => out.push(r));
  });
  if (list.length === 2 && (list[0].src === list[1].src || C.NL.util.norm(list[0].nl) === C.NL.util.norm(list[1].nl))) out.push('the two sentences are one sentence');
  return out;
}

/* Le crédit : docs/attribution/tatoeba.tsv récrit en entier, ses commentaires et ses fins de
   ligne gardés. Une ligne par phrase de Tatoeba que src/content/sourced.js tient : celles de
   cette Merge, prises dans leur ligne d'entrée, et celles d'avant, gardées telles qu'elles
   étaient. Triées par mot, puis par numéro. */
function credit(taken, ctx) {
  /* Rien n'est pris avec une phrase (des skip, des lignes écartées) : le crédit reste tel qu'il est, sans être lu ; le récrire
     pourrait ôter la ligne d'un autre, que sourced.js ne tient pas. */
  if (!taken.some(t => (t.row.sentences || []).length)) return ['ok tatoeba.tsv unchanged: no sentence taken'];
  const file = path.join(ctx.repo, 'docs', 'attribution', 'tatoeba.tsv');
  const was = fs.readFileSync(file, 'utf8'), eol = eolOf(was);
  const all = was.split(/\r?\n/), head = all.filter(l => l[0] === '#');
  const old = all.filter(l => l && l[0] !== '#' && l !== CREDITS).map(l => l.split('\t'));
  const sourced = table.load(path.join(ctx.repo, 'src', 'content', 'sourced.js')).entries;
  const held = new Set();
  Object.keys(sourced).forEach(nl => sourced[nl].forEach(d => { if (Number.isInteger(d.src)) held.add(nl + '\t' + d.src); }));
  const rows = new Map();
  old.forEach(c => { if (held.has(c[0] + '\t' + c[1])) rows.set(c[0] + '\t' + c[1], c); });
  const owner = o => o || '-';
  taken.forEach(t => (t.row.sentences || []).forEach(d => {
    const c = t.input.candidates.find(x => x.id === d.src);
    const en = c.en.find(x => x.id === d.enSrc), fr = c.fr.find(x => x.id === d.frSrc);
    const adapted = [!en || d.en !== en.text ? 'en' : '', !fr || d.fr !== fr.text ? 'fr' : ''].filter(Boolean).join(' ') || '-';
    /* Une traduction écrite pour le cours (D17) n'a ni numéro ni auteur : « - » dans ses deux colonnes. */
    const side = (id, x) => (x ? [id, owner(x.owner)] : ['-', '-']);
    rows.set(t.src.nl + '\t' + d.src, [t.src.nl, d.src, owner(c.owner)].concat(side(d.enSrc, en), side(d.frSrc, fr), [adapted]));
  }));
  const sorted = [...rows.values()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : Number(a[1]) - Number(b[1])));
  fs.writeFileSync(file, head.concat([CREDITS], sorted.map(c => c.join('\t'))).join(eol) + eol);
  return ['ok tatoeba.tsv ' + sorted.length + ' rows'];
}

/* Une correction (input.current) dont le mot a bougé depuis Split : l'empreinte ne couvre pas les phrases sourcées
   (une seconde Merge ne doit pas trouver ses propres lignes périmées), si bien qu'un mot dont le cours (src, sa source
   à Merge) ne tient plus ni current ni la liste corrigée a été corrigé autrement depuis, et la fusion est refusée.
   kit.merge lit chaque ligne avant d'écrire une table : rien ne s'écrit. */
function refuseMoved(input, src, corrected) {
  const held = (src.drills || []).map(sentenceOf), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  if (same(held, input.current) || same(held, corrected)) return;
  throw new Error(input.id + ' « ' + src.nl + ' » has ' + (held.length ? held.map(d => '« ' + d.nl + ' »').join(', ') : 'no sentence') +
    ' in the course, neither its current nor its corrected sentences: the course moved since Split');
}

/* Merge d'une ligne : ses phrases sous le néerlandais du mot, à la place de celles qu'il avait ; une ligne sans phrase
   (skip) laisse l'entrée telle qu'elle est. */
function merge(row, input, src) {
  const list = row.sentences.map(sentenceOf);
  if (input.current) refuseMoved(input, src, list.length ? list : input.current);
  return { sourced: list.length ? list : undefined };
}

module.exports = {
  stamp: ['meaning', 'art', hand],
  fields: ['sentences'],
  optional: ['skip'],
  tables: ['sourced'],
  split,
  check,
  merge,
  write: credit,
  readWhole: row => {
    const list = row.sentences || [];
    return list.some(d => d.enSrc === null || d.frSrc === null) ? 'written translation' : list.some(d => 'edited' in d) ? 'edited translation' : '';
  },
  MAX, CREDITS, RULES, OWN, cut, sentenceOf, refuseMoved
};
