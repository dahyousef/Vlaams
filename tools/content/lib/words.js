/* L'usine des genres de mots : kind({ units, file, level, head }) rend le genre dont les unités sont units, que sa
   fusion écrit entières dans src/content/<file>, au niveau level, sous l'en-tête head (un tableau de lignes).
   tools/content/kinds/words.js (unités 13 à 34, lexicon.a1c.js) et words-a2.js (unités 35 à 56, lexicon.a2.js)
   l'appellent ; le reste, Split, Check, Merge, est le même code : ce que l'un corrige, l'autre le reçoit. */
const fs = require('fs'), path = require('path');
const kaikki = require('../kaikki');
const spelling = require(path.join(__dirname, '..', '..', '..', 'test', 'lib', 'spelling'));
const dehetTable = require(path.join(__dirname, '..', '..', '..', 'test', 'lib', 'dehet'));
const { courseWords } = require(path.join(__dirname, '..', '..', '..', 'test', 'lib', 'dutch'));
const { bareOf, proseBare } = require('./bare');
const { literal: lit, pair, icon, eolOf } = require('./table');
const ids = require('./ids');
const { oneLine, sig } = require(path.join(__dirname, '..', '..', '..', 'test', 'lib', 'text'));

function kind(o) {
  const UNITS = o.units, OWN = new Set(UNITS.map(u => u.id));
  const fixed = u => (u.samples || []).concat(u.must || [], u.rules || []);
  const POS = ['noun', 'name', 'verb', 'adj', 'adv', 'pron', 'prep', 'conj', 'num', 'other'];
  const EVIDENCE = /^(wiktionary:\S(.*\S)?|course)$/;
  const LEXICON = path.join('src', 'content', o.file);
  const FLEMISH = path.join('test', 'data', 'flemish.tsv');
  const has = (x, k) => Object.prototype.hasOwnProperty.call(x, k);
  /* Le nom vérifié à la main (test/lib/dehet.js VERIFIED), ou null. */
  const hand = w => (has(dehetTable.VERIFIED, w.toLowerCase()) ? dehetTable.VERIFIED[w.toLowerCase()] : null);

  /* La source d'un slot : son unité, telle que UNITS l'écrit, dont nl est l'id, et fr et en ses noms
     (l'outil de lecture les montre ; l'empreinte ne les lit pas). L'unité n'est pas encore dans le cours
     quand Split coupe ; elle y est après Merge, et l'empreinte ne change pas. */
  const unitOf = id => UNITS.find(u => u.id === id.split(':')[0]);
  const sourceOf = (C, id) => {
    const u = unitOf(id);
    return u ? Object.assign({}, u, { nl: u.id, fr: u.name.fr, en: u.name.en }) : undefined;
  };

  /* Un mot fondu, par son id du cours (lichaam:w12) : son unité de UNITS, le mot tel que le cours le tient et son rang
     dans les mots de l'unité ; null pour un autre id. */
  function mergedOf(C, id) {
    const m = /^([^:]+):w(0|[1-9]\d*)$/.exec(id), cu = m && OWN.has(m[1]) ? C.units.find(u => u.id === m[1]) : null;
    const w = cu ? cu.words[Number(m[2])] : undefined;
    return w ? { u: unitOf(id), w, k: Number(m[2]) } : null;
  }
  /* Ce que le lexique écrit d'un mot : son néerlandais, ses deux sens et son article (null sans article). */
  const lexiconWord = w => ({ nl: w.nl, fr: w.fr, en: w.en, art: w.art || null });
  const sameWord = (a, b) => a.nl === b.nl && a.fr === b.fr && a.en === b.en && (a.art || null) === (b.art || null);

  /* Split : un lot par unité de UNITS que le cours n'a pas encore, une ligne par slot. Après Merge,
     les unités fondues sont dans le cours : un second Split ne coupe plus leurs slots, même nommés.
     Nommé (ctx.ids), il coupe aussi chaque mot fondu dont on lui donne l'id du cours, une correction :
     sa ligne porte current, le mot tel que le cours le tient, dans le lot de son unité. Le kit refuse
     un id qu'il ne coupe pas (docs/agents/plan-runs/design-sitting.md). */
  function split(C, ctx) {
    const have = new Set(C.units.map(u => u.id));
    const slots = UNITS.filter(u => !have.has(u.id)).map(u => ({
      batch: u.id,
      rows: Array.from({ length: u.target }, (x, k) => ({
        id: u.id + ':s' + String(k).padStart(2, '0'), unit: u.id, n: u.n, nlName: u.nlName, name: u.name, target: u.target, slot: k, sample: fixed(u)[k] || null
      }))
    }));
    const named = Array.from(new Set((ctx && ctx.ids) || [])).map(id => ({ id, m: mergedOf(C, id) })).filter(x => x.m);
    const corrections = UNITS.map(u => ({
      batch: u.id,
      rows: named.filter(x => x.m.u === u).sort((a, b) => a.m.k - b.m.k)
        .map(x => ({ id: x.id, unit: u.id, n: u.n, nlName: u.nlName, name: u.name, current: lexiconWord(x.m.w) }))
    })).filter(b => b.rows.length);
    return slots.concat(corrections);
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
        /* Les mots du cours hors des unités de UNITS, par leur néerlandais sans article (le premier garde la place). */
        wordOf: others.filter(s => s.kind === 'word').reduce((m, s) => (m.has(keyOf(s)) ? m : m.set(keyOf(s), s)), new Map()),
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

  /* Les lemmes d'une ligne : sa forme sans article, et le X de chaque glose « plural of X » ou « inflection of X »
     que l'extrait donne à cette forme, pour une nature qui s'accorde à celle de la ligne. Le cours se lit tel qu'il
     est écrit (wordOf), jamais par ses propres lemmes : « enkel », « elk » et « de mens » passent, « de klantendienst » aussi. */
  const FORM_OF = /\b(?:plural|inflection) of ([^\s:,;|()]+)/g;
  const LEMMA_SENSE = g => !/\b(?:plural|inflection) of /.test(g);
  function lemmasOf(row, T) {
    const U = T.NL.util, bare = U.norm(U.bare(row.nl)), set = new Set([bare]), E = T.senses();
    if (!E.error) {
      (E.map.get(U.bare(row.nl)) || []).filter(e => agrees(row.pos, e.pos)).forEach(e => {
        const g = e.glosses.join(' | ');
        let m;
        FORM_OF.lastIndex = 0;
        while ((m = FORM_OF.exec(g))) set.add(U.norm(m[1]));
      });
    }
    return { bare, set };
  }
  /* Les lemmes d'un mot fixé : ceux de chaque nature dont l'extrait a une glose à elle (ni « plural of » ni
     « inflection of »), ou, sans glose à elle ou sans extrait, ceux du mot pris de n'importe quelle nature. */
  function fixedLemmas(w, T) {
    const U = T.NL.util, E = T.senses(), es = E.error ? [] : (E.map.get(U.bare(w)) || []);
    const poses = U.uniq(es.filter(e => e.glosses.some(LEMMA_SENSE)).map(e => e.pos));
    const parts = (poses.length ? poses : ['other']).map(p => lemmasOf({ nl: w, pos: p }, T)), set = new Set();
    parts.forEach(p => p.set.forEach(x => set.add(x)));
    return { bare: parts[0].bare, set };
  }
  /* Le lemme que deux lignes partagent, ou null (null aussi quand elles écrivent la même forme). */
  function shared(a, b) {
    if (a.bare === b.bare) return null;
    const x = Array.from(a.set).find(y => b.set.has(y));
    return x === undefined ? null : x;
  }

  /* Un fichier JSON du lot : son tableau, ou [] s'il manque ou ne se lit pas (le Check du kit le refuse de toute façon). */
  const readList = f => {
    try { const v = JSON.parse(fs.readFileSync(f, 'utf8')); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  };
  /* La ligne n'a-t-elle pas été lue ? Le fichier du lecteur se lit sur le disque : le Check du kit lit draft.json avant
     review.json. Une ligne lue a passé le Check qui comptait quand elle a été écrite : on ne la compare plus aux autres. */
  function unread(ctx, id, file) {
    const reader = file === 'draft.json' ? 'review.json' : file === 'retry.json' ? 'retry-review.json' : null;
    if (!reader || !ctx.batchDir) return true;
    return !readList(path.join(ctx.batchDir, reader)).some(v => v && v.id === id);
  }
  /* Les lignes que Merge prendrait aujourd'hui, par id, de chaque lot du dossier du genre (dans l'ordre des noms),
     sauf l'id donné : le choix de kit.settle, la première entrée d'un id dans chaque fichier faisant foi. */
  function siblings(ctx, id) {
    const out = new Map();
    fs.readdirSync(ctx.kindDir).sort().forEach(b => {
      const dir = path.join(ctx.kindDir, b);
      if (!fs.existsSync(path.join(dir, 'draft.json'))) return;
      const file = f => readList(path.join(dir, f));
      const draft = file('draft.json'), review = file('review.json'), retry = file('retry.json'), second = file('retry-review.json'), rulings = file('rulings.json'), change = file('change.json');
      const first = (list, x) => list.find(r => r && r.id === x);
      draft.forEach(d => {
        const i = d && d.id;
        if (typeof i !== 'string' || i === id) return;
        const rv = first(review, i), rt = first(retry, i), sc = first(second, i), ru = first(rulings, i);
        let row = null;
        if (rv && rv.verdict === 'keep') row = first(draft, i);
        else if (sc && sc.verdict === 'keep') row = rt;
        else if (ru && ru.ruling === 'keep') row = rt || first(draft, i);
        else if (ru && ru.ruling === 'drop') row = null;
        else if (ru && ru.ruling === 'change') row = first(change, i);
        else if (rt) row = rt;
        else if (rv && /^dispute: /.test(rv.verdict)) row = null;
        else row = first(draft, i);
        if (row && typeof row.nl === 'string') out.set(i, row);
      });
    });
    return out;
  }

  function check(row, input, ctx, file) {
    const why = [];
    ['nl', 'fr', 'en'].forEach(f => { if (!oneLine(row[f])) why.push(f + ' is a text on one line with no space at either end'); });
    if (row.art !== null && row.art !== 'de' && row.art !== 'het') why.push('art is de, het or null');
    if (POS.indexOf(row.pos) < 0) why.push('pos is one of ' + POS.join(', '));
    if (typeof row.evidence !== 'string' || !EVIDENCE.test(row.evidence)) why.push('evidence is wiktionary:<lemma> or course');
    if (why.length) return why;
    /* Une correction (input.current, un mot fondu qu'un Split nommé a coupé) garde le néerlandais du mot, son article
       compris : c'est la clé des tables, d'ids.tsv et des fiches de l'apprenant. Les règles des mots nouveaux, le
       témoin, le lemme, « déjà dans le cours » et la prose, ne la lisent pas ; les autres, si. */
    const current = input.current || null;
    if (current) {
      const shown = v => (v === null ? 'null' : '« ' + v + ' »');
      if (row.nl !== current.nl) why.push('nl is « ' + row.nl + ' », and the course writes « ' + current.nl + ' »: a correction keeps the Dutch');
      if (row.art !== current.art) why.push('art is ' + shown(row.art) + ', and the course writes ' + shown(current.art) + ': a correction keeps the Dutch');
      if (why.length) return why;
    }
    const T = tools(ctx), U = T.NL.util, G = T.NL.gloss;
    const bare = U.bare(row.nl), key = U.norm(bare);

    /* L'appli ne coupe les sens que sur « / » : une virgule entre deux sens les enseigne comme un seul. */
    ['fr', 'en'].forEach(f => {
      if (row[f].replace(/\([^)]*\)/g, '').indexOf(',') >= 0) why.push(f + ' holds a comma between two senses: the app splits senses on « / » only, so write « / » (a comma inside parentheses is fine)');
    });

    /* Le français et le néerlandais du cours écrivent l'apostrophe typographique, et aucun guillemet droit. */
    ['nl', 'fr'].forEach(f => { if (/['"]/.test(row[f])) why.push(f + ' writes a straight apostrophe « \' » or quote « " »: write « ’ », and no straight quote'); });

    /* Les formes que l'unité assume (flemish de UNITS) comptent comme connues dans cette unité seulement. */
    const here = (UNITS.find(u => u.id === input.unit) || {}).flemish || {};
    const bad = U.uniq(spelling.tokens(row.nl).filter(t => !T.S.known(t) && !has(here, spelling.stem(t))));
    if (bad.length) why.push(list(bad) + ' is not Dutch that OpenTaal or flemish.tsv knows: pick another word, or say in unsure why the course needs this one');

    /* Un nom porte son article, que test/data/dehet.tsv confirme (both : le cours tranche), ou, à défaut,
       test/lib/dehet.js VERIFIED ; tout autre mot n'en porte pas. Un nom que ni l'un ni l'autre ne connaît
       ferait échouer test/dehet.js après Merge. */
    const m = /^(de|het|een)\s+(\S.*)$/i.exec(row.nl);
    if (row.pos === 'noun') {
      if (row.art === null) why.push('a noun carries its article: art is de or het');
      else if (!m || m[1].toLowerCase() !== row.art) why.push('nl starts with its article « ' + row.art + ' »');
      else if (bare.indexOf(' ') < 0) {
        const g = T.dehet.get(bare.toLowerCase()), v = hand(bare);
        if (g === undefined && v) {
          if (v[0] !== row.art) why.push('« ' + row.art + ' ' + bare + ' »: test/lib/dehet.js VERIFIED says « ' + v[0] + ' » (' + v[1] + ')');
        } else if (g === undefined) why.push('« ' + bare + ' » is not in test/data/dehet.tsv, so test/dehet.js would refuse it after Merge: pick another word, or say in unsure why the course needs this one');
        else if (g !== 'both' && g !== row.art) why.push('« ' + row.art + ' ' + bare + ' »: test/data/dehet.tsv says « ' + g + ' »');
      }
    } else {
      if (row.art !== null) why.push('art is null for a word that is not a noun');
      if (m) why.push('a word that is not a noun carries no article: nl is « ' + m[2] + ' »');
    }

    /* Les autres lignes du dossier ne se comparent qu'à une ligne pas encore lue par son relecteur. */
    const sib = ctx.kindDir && unread(ctx, row.id, file) ? siblings(ctx, row.id) : new Map();
    if (!current) {
      /* Un mot nouveau ne redit pas le néerlandais d'un élément du cours (contrainte du plan), et un
         slot qui a son mot-témoin l'écrit, sauf si le cours a déjà ce mot (le rédacteur le dit dans unsure). */
      const had = T.itemOf(row.nl);
      if (had) why.push('« ' + row.nl + ' » is already an item of the course, ' + had.id + ' « ' + had.nl + ' »: a new word never repeats an existing item\'s Dutch');
      if (input.sample && !T.itemOf(input.sample) && U.norm(U.bare(input.sample)) !== key) why.push('this slot writes the sample « ' + input.sample + ' », not « ' + row.nl + ' »');

      /* Une unité par lemme (D45). Le cours se lit tel qu'il est écrit : la forme d'un de ses mots est refusée, son lemme à lui n'est pas lu. */
      const mine = lemmasOf(row, T);
      mine.set.forEach(x => {
        const c = x === mine.bare ? null : T.wordOf.get(x);
        if (c) why.push('« ' + row.nl + ' » is a form of « ' + x + ' », which ' + c.id + ' « ' + c.nl + ' » already teaches: one unit per lemma');
      });
      sib.forEach((o, id) => {
        const ol = lemmasOf(o, T), x = shared(mine, ol);
        if (x !== null) {
          if (ol.set.has(mine.bare) && !mine.set.has(ol.bare)) why.push('« ' + row.nl + ' » is the lemma of « ' + o.nl + ' », which row ' + id + ' already teaches: one unit per lemma');
          else if (ol.set.has(mine.bare) || mine.set.has(ol.bare)) why.push('« ' + row.nl + ' » is a form of « ' + x + ' », which row ' + id + ' (« ' + o.nl + ' ») already teaches: one unit per lemma');
          else why.push('« ' + row.nl + ' » and « ' + o.nl + ' » (row ' + id + ') share the lemma « ' + x + ' »: one unit per lemma');
        }
        if (ol.bare === mine.bare) why.push('« ' + row.nl + ' » is already written by row ' + id + ': one word, one slot');
      });
      /* Un lieu libre ne prend ni un mot fixé ni son lemme : les mots fixés ne changent jamais, et une ligne libre qui en prendrait un, une fois lue, refuserait pour toujours la ligne fixée. */
      if (!input.sample) {
        UNITS.forEach(u => fixed(u).forEach(w => {
          const f = fixedLemmas(w, T), x = shared(mine, f);
          if (f.bare === mine.bare) why.push('« ' + row.nl + ' » is « ' + w + ' », a fixed word of unit ' + u.id + ': an open place never takes a fixed word, so choose another word');
          else if (x !== null) why.push('« ' + row.nl + ' » shares the lemma « ' + x + ' » with « ' + w + ' », a fixed word of unit ' + u.id + ': an open place never takes the lemma of a fixed word, so choose another word');
        }));
      }
    }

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
    /* Un mot nouveau se compare au cours hors des unités de UNITS (ses mots fondus sont les lignes elles-mêmes) ; une
       correction, à tout le cours sauf elle, les mots des unités de UNITS compris. */
    (current ? T.C.sources.filter(s => s.id !== row.id) : T.others).filter(s => G.sameMeaning(item, s) && !G.sameSense(item, s)).forEach(s => {
      why.push('en shares a sense with ' + s.id + ' « ' + s.nl + ' » (' + s.en + '), which shares no French sense and no Dutch: give one of them another English, or the French they share');
    });
    sib.forEach((o, id) => {
      if (typeof o.fr !== 'string' || typeof o.en !== 'string') return;
      const other = { kind: 'word', nl: o.nl, fr: o.fr, en: o.en, art: o.art };
      if (G.sameMeaning(item, other) && !G.sameSense(item, other)) why.push('en shares a sense with row ' + id + ' « ' + o.nl + ' » (' + o.en + '), which shares no French sense and no Dutch: give one of them another English, or the French they share');
    });

    /* Un lieu libre n'écrit pas un mot que la prose du cours écrit déjà nu en français et en anglais : test/lang.js 6d.4
       lit tout le néerlandais du cours, et le mot y ferait rougir cette prose à Merge. Un mot fixé n'est jamais refusé ici,
       ni une correction, dont le néerlandais est déjà celui du cours. */
    if (!input.sample && !current) {
      /* Le néerlandais que la prose du cours écrit nu (bareOf, lib/bare.js), lu une fois par cours. */
      const P = bareOf(T.C);
      U.uniq(courseWords(row.nl)).filter(w => !P.dutch.has(w) && P.bare.has(w)).forEach(w => why.push(proseBare(P, w)));
    }
    /* Une parenthèse dans fr ôte la transparence que test/lang.js 2b calcule : sans elle le mot se lit comme le néerlandais. */
    if (/\(/.test(row.fr)) {
      const plain = row.fr.replace(/\s*\([^)]*\)/g, '').trim();
      if (U.ratio(bare, U.bareFr(plain)) > 0.62) why.push('fr has a parenthesis, but « ' + plain + ' » without it still reads as the Dutch (more than 0.62 alike): test/lang.js 2b would fail once the word is in the course; write fr with no parenthesis, or choose another word');
    }
    return why;
  }

  /* Le texte du lexique : l'en-tête, puis chaque unité de UNITS qui a des mots pris, dans l'ordre, ses
     mots dans l'ordre des slots. Les chaînes s'écrivent entre apostrophes droites, échappées ; l'icône
     en séquence \u{…}, comme les lexiques écrits à la main. */
  const HEADER = [
    ...o.head,
    'NL.content = NL.content || {};',
    'NL.content.units = NL.content.units || [];',
    '(function () {',
    '  \'use strict\';',
    '  const W = (nl, g, art) => ({ kind: \'word\', nl, ...NL.gloss.pair(g), art });',
    '  const U = o => NL.content.units.push(o);'
  ];
  function fileLines(units) {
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

  /* Merge de corrections : chaque unité de UNITS que le cours a, rebâtie depuis le cours, ses mots tels qu'il les
     tient, chaque ligne corrigée à la place de son mot ; le lexique n'est récrit que s'il change. ids.tsv et
     flemish.tsv ne changent pas : le néerlandais non plus. L'empreinte est celle de l'unité, pas du mot : un mot que
     le cours n'écrit plus ni comme current ni comme la ligne corrigée (Merge relancée) a bougé depuis Split, et la
     fusion est refusée avant d'écrire. */
  function correct(corrections, ctx) {
    const C = ctx.course();
    const units = UNITS.map(u => ({ u, c: C.units.find(x => x.id === u.id) })).filter(x => x.c).map(({ u, c }) => ({ u, rows: c.words.map(lexiconWord) }));
    let changed = 0;
    corrections.forEach(x => {
      const m = mergedOf(C, x.id), at = m ? units.find(y => y.u === m.u) : null, row = lexiconWord(x.row);
      if (!at) throw new Error(x.id + ' is no longer a word of the course: the course moved since Split');
      const was = at.rows[m.k];
      if (!sameWord(was, x.input.current) && !sameWord(was, row)) {
        throw new Error(x.id + ' is « ' + was.nl + ' » ' + pair(was) + ' in the course, neither its current nor its corrected row: the course moved since Split');
      }
      if (!sameWord(was, row)) changed++;
      at.rows[m.k] = row;
    });
    const lex = path.join(ctx.repo, LEXICON), old = fs.readFileSync(lex, 'utf8'), next = fileLines(units).map(l => l + eolOf(old)).join('');
    if (next !== old) fs.writeFileSync(lex, next);
    return ['ok ' + o.file + ' ' + corrections.length + ' words corrected, ' + changed + ' changed'];
  }

  /* Merge : sans ligne prise (toutes écartées), rien ne s'écrit. Sinon des corrections (input.current) ou des mots
     nouveaux, jamais les deux ensemble. Pour des mots nouveaux,
     refuse deux lignes prises qui écrivent le même mot (elle les nomme toutes : chaque lot n'a vu que
     les siennes), une qui redit un élément du cours (le cours a pu bouger depuis Split), et une qu'ids.tsv
     épingle à un autre mot, le tout avant d'écrire ;
     puis récrit le lexique entier, dans l'ordre des slots, et ajoute à ids.tsv une ligne par mot
     nouveau. Le lexique peut déjà tenir ces unités (Merge relancée) : il est récrit à l'identique, et
     ids.tsv n'ajoute rien, ses lignes disant les mêmes mots. */
  function write(taken, ctx) {
    if (!taken.length) return ['ok ' + o.file + ' unchanged: no row taken'];
    const corrections = taken.filter(x => x.input.current), fresh = taken.filter(x => !x.input.current);
    if (corrections.length && fresh.length) throw new Error(corrections[0].id + ' is a correction and ' + fresh[0].id + ' a new word: a Merge takes corrections or new words, never both');
    if (corrections.length) return correct(corrections, ctx);
    const T = tools(ctx), U = T.NL.util;
    const seen = new Map(), by = new Map(), twice = [], lem = taken.map(x => ({ x, l: lemmasOf(x.row, T) })), lemmas = [];
    taken.forEach(x => {
      const k = U.norm(U.bare(x.row.nl)), had = T.itemOf(x.row.nl);
      if (had) throw new Error(x.id + ' « ' + x.row.nl + ' » is already an item of the course, ' + had.id + ': the course moved since Split');
      if (seen.has(k)) twice.push(x.id + ' and ' + seen.get(k) + ' both write « ' + x.row.nl + ' »');
      else seen.set(k, x.id);
      if (!by.has(x.input.unit)) by.set(x.input.unit, []);
      by.get(x.input.unit).push(x);
    });
    /* Une unité par lemme : pour chaque ligne, les mots du cours dont elle est la forme, puis les lignes d'après qui partagent son lemme. */
    lem.forEach(({ x, l }, i) => {
      l.set.forEach(y => {
        const c = y === l.bare ? null : T.wordOf.get(y);
        if (c) lemmas.push(x.id + ' « ' + x.row.nl + ' » is a form of « ' + y + ' », which ' + c.id + ' « ' + c.nl + ' » already teaches');
      });
      lem.slice(i + 1).forEach(p => {
        const y = shared(l, p.l);
        if (y !== null) lemmas.push(x.id + ' « ' + x.row.nl + ' » and ' + p.x.id + ' « ' + p.x.row.nl + ' » share the lemma « ' + y + ' »');
      });
    });
    if (twice.length || lemmas.length) {
      throw new Error([].concat(twice.length ? [twice.join('; ') + ': one word, one slot'] : [], lemmas.length ? [lemmas.join('; ') + ': one unit per lemma'] : []).join('; '));
    }
    T.C.units.filter(u => OWN.has(u.id) && !by.has(u.id)).forEach(u => {
      throw new Error(o.file + ' holds the unit ' + u.id + ', and no taken row writes it: Merge rewrites the file whole');
    });
    const units = UNITS.filter(u => by.has(u.id)).map(u => ({ u, rows: by.get(u.id).sort((a, b) => a.input.slot - b.input.slot).map(x => x.row) }));
    const idsPlan = ids.plan(ctx.repo, [].concat(...units.map(({ u, rows }) => rows.map((r, i) => ({ id: u.id + ':w' + i, nl: r.nl })))));

    /* Les formes que les unités prises assument (flemish de UNITS), que flemish.tsv ne liste pas et qu'une ligne prise emploie. */
    const fl = path.join(ctx.repo, FLEMISH), flText = fs.readFileSync(fl, 'utf8'), listed = spelling.readFlemish(fl), fnew = [];
    units.forEach(({ u, rows }) => Object.keys(u.flemish || {}).forEach(f => {
      if (listed.has(f) || fnew.some(x => x[0] === f)) return;
      if (rows.some(r => spelling.tokens(r.nl).some(t => spelling.stem(t) === f))) fnew.push([f, u.flemish[f]]);
    }));

    const lex = path.join(ctx.repo, LEXICON), old = fs.readFileSync(lex, 'utf8'), eol = eolOf(old);
    fs.writeFileSync(lex, fileLines(units).map(l => l + eol).join(''));
    if (fnew.length) {
      const feol = eolOf(flText), lines = flText.split(/\r?\n/).filter(Boolean);
      const keep = lines.filter(l => l[0] === '#'), entries = lines.filter(l => l[0] !== '#').concat(fnew.map(x => x[0] + '\t' + x[1]));
      entries.sort((a, b) => { const x = a.split('\t')[0], y = b.split('\t')[0]; return x < y ? -1 : x > y ? 1 : 0; });
      fs.writeFileSync(fl, keep.concat(entries).map(l => l + feol).join(''));
    }
    idsPlan.commit();
    const n = units.reduce((s, x) => s + x.rows.length, 0);
    const out = ['ok ' + o.file + ' ' + n + ' words in ' + units.length + ' units', 'ok ids.tsv ' + idsPlan.count + ' added'];
    if (units.some(x => x.u.flemish)) out.push('ok flemish.tsv ' + fnew.length + ' added');
    return out;
  }

  return { stamp: [u => u.n, u => u.name.en, u => u.target], fields: ['nl', 'fr', 'en', 'art', 'pos', 'evidence'], tables: [], sourceOf, split, check,
    forMaintainer: row => (row.evidence === 'course' ? 'evidence course' : ''), merge: () => ({}), write, UNITS, fileLines };
}

module.exports = { kind };
