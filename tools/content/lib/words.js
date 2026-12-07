/* L'usine des genres de mots : kind({ units, file, level, head }) rend le genre dont les unités sont units, que sa
   fusion écrit entières dans src/content/<file>, au niveau level, sous l'en-tête head (un tableau de lignes).
   tools/content/kinds/words.js (unités 13 à 34, lexicon.a1c.js) et words-a2.js (unités 35 à 56, lexicon.a2.js)
   l'appellent ; le reste, Split, Check, Merge, est le même code : ce que l'un corrige, l'autre le reçoit. */
const fs = require('fs'), path = require('path');
const kaikki = require('../kaikki');
const spelling = require(path.join(__dirname, '..', '..', '..', 'test', 'lib', 'spelling'));
const dehetTable = require(path.join(__dirname, '..', '..', '..', 'test', 'lib', 'dehet'));
const { literal: lit } = require('./table');
const { oneLine, sig } = require(path.join(__dirname, '..', '..', '..', 'test', 'lib', 'text'));

function kind(o) {
  const UNITS = o.units, OWN = new Set(UNITS.map(u => u.id));
  const fixed = u => (u.samples || []).concat(u.must || [], u.rules || []);
  const POS = ['noun', 'name', 'verb', 'adj', 'adv', 'pron', 'prep', 'conj', 'num', 'other'];
  const EVIDENCE = /^(wiktionary:\S(.*\S)?|course)$/;
  const LEXICON = path.join('src', 'content', o.file);
  const IDS = path.join('test', 'data', 'ids.tsv');

  /* La source d'un slot : son unité, telle que UNITS l'écrit, dont nl est l'id, et fr et en ses noms
     (l'outil de lecture les montre ; l'empreinte ne les lit pas). L'unité n'est pas encore dans le cours
     quand Split coupe ; elle y est après Merge, et l'empreinte ne change pas. */
  const unitOf = id => UNITS.find(u => u.id === id.split(':')[0]);
  const sourceOf = (C, id) => {
    const u = unitOf(id);
    return u ? Object.assign({}, u, { nl: u.id, fr: u.name.fr, en: u.name.en }) : undefined;
  };

  /* Split : un lot par unité de UNITS que le cours n'a pas encore, une ligne par slot. Après Merge,
     les unités fondues sont dans le cours : un second Split ne coupe rien pour elles, même nommé. Ce
     genre ignore ctx.ids, et le kit refuse un id qu'il ne coupe pas : une ligne fondue ne se récrit pas
     par un Split nommé (docs/agents/plan-runs/design-sitting.md). */
  function split(C) {
    const have = new Set(C.units.map(u => u.id));
    return UNITS.filter(u => !have.has(u.id)).map(u => ({
      batch: u.id,
      rows: Array.from({ length: u.target }, (x, k) => ({
        id: u.id + ':s' + String(k).padStart(2, '0'), unit: u.id, n: u.n, nlName: u.nlName, name: u.name, target: u.target, slot: k, sample: fixed(u)[k] || null
      }))
    }));
  }

  /* Le cours, son orthographe, la table de / het et l'extrait du Wiktionnaire, lus une fois par
     lecture d'un lot. Les éléments des unités de UNITS ne comptent pas comme « déjà dans le cours » :
     après Merge, ce sont les lignes elles-mêmes. */
  const memo = new WeakMap();
  function tools(ctx) {
    if (!memo.has(ctx)) {
      const C = ctx.course(), NL = C.NL, U = NL.util;
      const dehet = dehetTable.load(ctx.repo);
      const others = C.sources.filter(s => !OWN.has(s.unit));
      const keyOf = s => (s.kind === 'word' ? U.norm(U.bare(s.nl)) : U.norm(s.nl));
      let senses = null;
      memo.set(ctx, {
        C, NL, dehet, others,
        S: spelling.open(ctx.repo, NL),
        /* L'élément du cours, hors des unités de UNITS, dont le néerlandais sans article est celui-là. */
        itemOf: nl => others.find(s => keyOf(s) === U.norm(U.bare(nl))) || null,
        senses: () => {
          if (!senses) {
            try { senses = { map: kaikki.senses(ctx.repo) }; } catch (e) { senses = { error: e.message }; }
          }
          return senses;
        }
      });
    }
    return memo.get(ctx);
  }

  const list = ws => ws.map(w => '« ' + w + ' »').join(', ');
  /* Un nom et un nom propre se valent dans l'extrait (België est un « name », januari un « noun »). */
  const agrees = (want, got) => want === 'other' || want === got || ((want === 'noun' || want === 'name') && (got === 'noun' || got === 'name'));

  function check(row, input, ctx) {
    const why = [];
    ['nl', 'fr', 'en'].forEach(f => { if (!oneLine(row[f])) why.push(f + ' is a text on one line with no space at either end'); });
    if (row.art !== null && row.art !== 'de' && row.art !== 'het') why.push('art is de, het or null');
    if (POS.indexOf(row.pos) < 0) why.push('pos is one of ' + POS.join(', '));
    if (typeof row.evidence !== 'string' || !EVIDENCE.test(row.evidence)) why.push('evidence is wiktionary:<lemma> or course');
    if (why.length) return why;
    const T = tools(ctx), U = T.NL.util, G = T.NL.gloss;
    const bare = U.bare(row.nl), key = U.norm(bare);

    /* Le français et le néerlandais du cours écrivent l'apostrophe typographique, et aucun guillemet droit. */
    ['nl', 'fr'].forEach(f => { if (/['"]/.test(row[f])) why.push(f + ' writes a straight apostrophe « \' » or quote « " »: write « ’ », and no straight quote'); });

    const bad = U.uniq(spelling.tokens(row.nl).filter(t => !T.S.known(t)));
    if (bad.length) why.push(list(bad) + ' is not Dutch that OpenTaal or flemish.tsv knows: pick another word, or say in unsure why the course needs this one');

    /* Un nom porte son article, que test/data/dehet.tsv confirme (both : le cours tranche) ; tout
       autre mot n'en porte pas. Un nom que la table ignore ferait échouer test/dehet.js après Merge. */
    const m = /^(de|het|een)\s+(\S.*)$/i.exec(row.nl);
    if (row.pos === 'noun') {
      if (row.art === null) why.push('a noun carries its article: art is de or het');
      else if (!m || m[1].toLowerCase() !== row.art) why.push('nl starts with its article « ' + row.art + ' »');
      else if (bare.indexOf(' ') < 0) {
        const g = T.dehet.get(bare.toLowerCase());
        if (g === undefined) why.push('« ' + bare + ' » is not in test/data/dehet.tsv, so test/dehet.js would refuse it after Merge: pick another word, or say in unsure why the course needs this one');
        else if (g !== 'both' && g !== row.art) why.push('« ' + row.art + ' ' + bare + ' »: test/data/dehet.tsv says « ' + g + ' »');
      }
    } else {
      if (row.art !== null) why.push('art is null for a word that is not a noun');
      if (m) why.push('a word that is not a noun carries no article: nl is « ' + m[2] + ' »');
    }

    /* Un mot nouveau ne redit pas le néerlandais d'un élément du cours (contrainte du plan), et un
       slot qui a son mot-témoin l'écrit, sauf si le cours a déjà ce mot (le rédacteur le dit dans unsure). */
    const had = T.itemOf(row.nl);
    if (had) why.push('« ' + row.nl + ' » is already an item of the course, ' + had.id + ' « ' + had.nl + ' »: a new word never repeats an existing item\'s Dutch');
    if (input.sample && !T.itemOf(input.sample) && U.norm(U.bare(input.sample)) !== key) why.push('this slot writes the sample « ' + input.sample + ' », not « ' + row.nl + ' »');

    /* La preuve : un lemme de l'extrait, de la même nature, que nl emploie ; ou course. */
    if (row.evidence !== 'course') {
      const lemma = row.evidence.slice('wiktionary:'.length), E = T.senses();
      if (E.error) why.push(E.error);
      else if (!E.map.has(lemma)) why.push('« ' + lemma + ' » is not an entry of the pinned Wiktionary extract (.cache/kaikki/senses.tsv): cite the lemma as the extract spells it, or evidence course');
      else {
        const got = E.map.get(lemma).map(e => e.pos);
        if (!got.some(p => agrees(row.pos, p))) why.push('« ' + lemma + ' » is ' + list(U.uniq(got)) + ' in the extract, not ' + row.pos);
        if (!spelling.tokens(bare).some(t => t.indexOf(lemma.toLowerCase()) === 0)) why.push('nl does not use the lemma « ' + lemma + ' »');
      }
    }

    /* Les gardes de test/content.js sur l'anglais, dites ici plutôt qu'après Merge. */
    const item = { kind: 'word', nl: row.nl, fr: row.fr, en: row.en, art: row.art };
    if ((row.pos === 'verb' || G.wordClass(item, 'fr') === 'verb') && !/^to\s+\S/i.test(row.en)) why.push('a verb\'s en starts with « to »');
    if (row.art && /^(the|an|a)\s/i.test(row.en)) why.push('a noun\'s en takes no article');
    if (sig(row.fr) !== sig(row.en)) why.push('fr and en hold different digits or {…} tokens');
    T.others.filter(s => G.sameMeaning(item, s) && !G.sameSense(item, s)).forEach(s => {
      why.push('en shares a sense with ' + s.id + ' « ' + s.nl + ' » (' + s.en + '), which shares no French sense and no Dutch: give one of them another English, or the French they share');
    });
    return why;
  }

  /* Le texte du lexique : l'en-tête, puis chaque unité de UNITS qui a des mots pris, dans l'ordre, ses
     mots dans l'ordre des slots. Les chaînes s'écrivent entre apostrophes droites, échappées ; l'icône
     en séquence \u{…}, comme les lexiques écrits à la main. */
  const pair = g => '{ fr: ' + lit(g.fr) + ', en: ' + lit(g.en) + ' }';
  const icon = s => '\'' + Array.from(s).map(c => '\\u{' + c.codePointAt(0).toString(16).toUpperCase() + '}').join('') + '\'';
  const HEADER = [
    ...o.head,
    'NL.content = NL.content || {};',
    'NL.content.units = NL.content.units || [];',
    '(function () {',
    '  \'use strict\';',
    '  const W = (nl, g, art) => ({ kind: \'word\', nl, ...NL.gloss.pair(g), art });',
    '  const U = o => NL.content.units.push(o);'
  ];
  function lexicon(units) {
    const lines = HEADER.slice();
    units.forEach(({ u, rows }) => {
      lines.push('', '  U({',
        '    id: ' + lit(u.id) + ', n: ' + u.n + ', name: ' + pair(u.name) + ', nlName: ' + lit(u.nlName) + ', level: ' + lit(o.level) + ', track: ' + lit(u.track) + ', icon: ' + icon(u.icon) + ',',
        '    blurb: ' + pair(u.blurb) + ',',
        '    grammar: [],',
        '    words: [');
      rows.forEach((r, k) => lines.push('      W(' + lit(r.nl) + ', ' + pair(r) + (r.art ? ', ' + lit(r.art) : '') + ')' + (k < rows.length - 1 ? ',' : '')));
      lines.push('    ],', '    phrases: []', '  });');
    });
    lines.push('})();');
    return lines;
  }

  /* Merge : refuse deux lignes prises qui écrivent le même mot (elle les nomme toutes : chaque lot n'a vu que
     les siennes), une qui redit un élément du cours (le cours a pu bouger depuis Split), et une qu'ids.tsv
     épingle à un autre mot, le tout avant d'écrire ;
     puis récrit le lexique entier, dans l'ordre des slots, et ajoute à ids.tsv une ligne par mot
     nouveau. Le lexique peut déjà tenir ces unités (Merge relancée) : il est récrit à l'identique, et
     ids.tsv n'ajoute rien, ses lignes disant les mêmes mots. */
  function write(taken, ctx) {
    const T = tools(ctx), U = T.NL.util;
    const seen = new Map(), by = new Map(), twice = [];
    taken.forEach(x => {
      const k = U.norm(U.bare(x.row.nl)), had = T.itemOf(x.row.nl);
      if (had) throw new Error(x.id + ' « ' + x.row.nl + ' » is already an item of the course, ' + had.id + ': the course moved since Split');
      if (seen.has(k)) twice.push(x.id + ' and ' + seen.get(k) + ' both write « ' + x.row.nl + ' »');
      else seen.set(k, x.id);
      if (!by.has(x.input.unit)) by.set(x.input.unit, []);
      by.get(x.input.unit).push(x);
    });
    if (twice.length) throw new Error(twice.join('; ') + ': one word, one slot');
    T.C.units.filter(u => OWN.has(u.id) && !by.has(u.id)).forEach(u => {
      throw new Error(o.file + ' holds the unit ' + u.id + ', and no taken row writes it: Merge rewrites the file whole');
    });
    const units = UNITS.filter(u => by.has(u.id)).map(u => ({ u, rows: by.get(u.id).sort((a, b) => a.input.slot - b.input.slot).map(x => x.row) }));
    const ids = path.join(ctx.repo, IDS), text = fs.readFileSync(ids, 'utf8'), ieol = /\r\n/.test(text) ? '\r\n' : '\n';
    const pinned = new Map(text.split(/\r?\n/).filter(Boolean).map(l => l.split('\t')));
    const added = [];
    units.forEach(({ u, rows }) => rows.forEach((r, i) => {
      const id = u.id + ':w' + i;
      if (!pinned.has(id)) { added.push(id + '\t' + r.nl); return; }
      if (pinned.get(id) !== r.nl) throw new Error('test/data/ids.tsv pins ' + id + ' to « ' + pinned.get(id) + ' », and Merge writes « ' + r.nl + ' » there');
    }));

    const lex = path.join(ctx.repo, LEXICON), old = fs.readFileSync(lex, 'utf8'), eol = /\r\n/.test(old) ? '\r\n' : '\n';
    fs.writeFileSync(lex, lexicon(units).map(l => l + eol).join(''));
    if (added.length) fs.writeFileSync(ids, text + (text && !/\r?\n$/.test(text) ? ieol : '') + added.map(l => l + ieol).join(''));
    const n = units.reduce((s, x) => s + x.rows.length, 0);
    return ['ok ' + o.file + ' ' + n + ' words in ' + units.length + ' units', 'ok ids.tsv ' + added.length + ' added'];
  }

  return { stamp: [u => u.n, u => u.name.en, u => u.target], fields: ['nl', 'fr', 'en', 'art', 'pos', 'evidence'], tables: [], sourceOf, split, check,
    forMaintainer: row => (row.evidence === 'course' ? 'evidence course' : ''), merge: () => ({}), write, UNITS, lexicon };
}

module.exports = { kind };
