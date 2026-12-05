/* Flattens the curriculum into addressable items and answers questions about
   progress. An item's id is its unit and its position in it (`overleven:w3`):
   words and phrases are only ever appended, and `test/content.js` pins every id
   to its Dutch. */
NL.content = NL.content || {};
/* The tasks of the grammar rules are the open kind's table src/content/open.js, keyed by
   rule id; the app reads them as NL.content.openTasks, the same object. */
NL.content.openTasks = (NL.content.byDutch || {}).open || {};
/* The texts of Lezen are the texts kind's table src/content/texts.js, keyed by unit id; the app
   reads them as NL.content.unitTexts, the same object, and NL.content.texts() fills them. */
NL.content.unitTexts = (NL.content.byDutch || {}).texts || {};
(function () {
  'use strict';
  let flat = null, index = null, RAW = null, textList = null;

  /* The course ships neutral so it can live in a public repository, and becomes
     yours through three settings. Content carries {naam}, {stad} and {bedrijf};
     they are substituted once, here, so no screen has to think about it. */
  const DEFAULTS = { naam: 'Tom', stad: 'Gent', bedrijf: 'Novatech' };
  function fill(s) {
    if (typeof s !== 'string' || s.indexOf('{') < 0) return s;
    const m = NL.state.meta();
    return s
      .replace(/\{naam\}/g, m.learnerName || DEFAULTS.naam)
      .replace(/\{stad\}/g, m.town || DEFAULTS.stad)
      .replace(/\{bedrijf\}/g, m.company || DEFAULTS.bedrijf);
  }
  /* A regular expression (an open task's rx) is kept as it is: it holds no token, and copied
     key by key it would come out an empty object. It is told by its kind, as the table writer
     tells it (tools/content/lib/table.js), so one built outside the page, by a test, is kept too. */
  function deepFill(v) {
    if (typeof v === 'string') return fill(v);
    if (Object.prototype.toString.call(v) === '[object RegExp]') return v;
    if (Array.isArray(v)) return v.map(deepFill);
    if (v && typeof v === 'object') {
      const o = {};
      Object.keys(v).forEach(k => { o[k] = deepFill(v[k]); });
      return o;
    }
    return v;
  }
  const TOKENED = ['units', 'patterns', 'scenarios', 'sheets', 'hetRules'];
  /* The tables keyed by the Dutch. src/content/<table>.js sets NL.content.byDutch[<table>]:
     one entry per word or phrase, keyed by its Dutch as written, tokens unfilled, and
     build() puts the value, filled, on the item's <field>. Only an item's first listing is
     looked up, so a table never holds an alias's Dutch; patterns and the learner's own words
     get nothing. NL.content.tableReport says, per table, how many keys were put on an item
     and which keys are no item's Dutch, or null when no file set the table: test/content.js
     fails on either. A new table's file also goes in SRC in build.sh, after the lexicons. */
  const TABLES = [
    { table: 'be', field: 'be' },
    { table: 'open.phrases', field: 'open' },
    { table: 'notes', field: 'note' },
    { table: 'decoys', field: 'decoys' },
    { table: 'also', field: 'also' },
  ]; // A new table: its line goes just above this one.

  function build() {
    if (!RAW) {
      RAW = {};
      TOKENED.forEach(k => { RAW[k] = JSON.parse(JSON.stringify(NL.content[k] || [])); });
    }
    TOKENED.forEach(k => { NL.content[k] = deepFill(RAW[k]); });

    flat = [];
    /* A pattern can be referenced by several units; it belongs to the first one
       that teaches it, and must appear exactly once or it gets drilled twice. */
    const claimed = new Set();
    /* So can a word or a phrase: listed in two units, it is still one item. The first
       listing in course order is the item, and carries the ids of the later ones in
       `aliases`; a later listing is not built. Listings match on their kind and their Dutch
       as written, tokens unfilled, so a learner's {bedrijf} can neither make a match nor
       break one. test/content.js holds the listings of an item to the same meaning. */
    const firsts = new Map();
    const tables = TABLES.map(t => (NL.content.byDutch || {})[t.table] || null);
    const hits = TABLES.map(() => new Set());
    const listing = (u, ui, kind, x, i) => {
      const id = u.id + ':' + kind[0] + i;
      const nl = RAW.units[ui][kind + 's'][i].nl;
      const key = kind + '|' + NL.util.norm(nl);
      const first = firsts.get(key);
      if (first) { first.aliases = (first.aliases || []).concat(id); return; }
      const item = Object.assign({}, x, { id, unit: u.id, level: u.level, track: u.track, kind });
      TABLES.forEach((t, n) => {
        if (!tables[n] || !Object.prototype.hasOwnProperty.call(tables[n], nl)) return;
        item[t.field] = deepFill(tables[n][nl]);
        hits[n].add(nl);
      });
      firsts.set(key, item);
      flat.push(item);
    };
    NL.content.units.forEach((u, ui) => {
      (u.words || []).forEach((w, i) => listing(u, ui, 'word', w, i));
      (u.phrases || []).forEach((p, i) => listing(u, ui, 'phrase', p, i));
      (u.grammar || []).forEach(gid => {
        if (claimed.has(gid)) return;
        const g = (NL.content.patterns || []).find(x => x.id === gid);
        if (!g) return;
        claimed.add(gid);
        flat.push(Object.assign({}, g, { unit: u.id, level: u.level, track: u.track, kind: 'pattern',
          open: (NL.content.openTasks || {})[g.id] || null }));
      });
    });
    NL.content.tableReport = {};
    TABLES.forEach((t, n) => {
      NL.content.tableReport[t.table] = tables[n] ? { attached: hits[n].size, missing: Object.keys(tables[n]).filter(k => !hits[n].has(k)) } : null;
    });
    NL.state.customs().forEach(c => flat.push(Object.assign({}, c, { kind: c.kind || 'word', unit: 'eigen', level: 'eigen', track: 'eigen' })));
    /* Palier par défaut, et détection des mots transparents : « de tram »,
       « de garage », « direct » sont offerts à un francophone. */
    flat.forEach(it => {
      it.tier = it.tier || 'produce';
      it.cognate = NL.gloss.cognate(it);
    });
    index = new Map(flat.map(it => [it.id, it]));
    /* An alias's id finds its item: an answer logged under it, before it was an alias,
       counts for the item. */
    flat.forEach(it => (it.aliases || []).forEach(id => index.set(id, it)));
  }

  const allItems = () => { if (!flat) build(); return flat; };
  const refresh = () => { flat = null; index = null; textList = null; };
  const byId = id => { if (!index) build(); return index.get(id) || null; };
  const unit = id => NL.content.units.find(u => u.id === id) || null;
  const itemsOf = uid => allItems().filter(it => it.unit === uid);

  /* Deux comptes, et pas de troisième. Rencontré : l'élément a été vu au moins
     une fois. Produit : il a passé l'échelon de l'écrit — en tenant compte du
     palier, puisqu'un mot du palier « reconnaître » plafonne à l'échelon 2. */
  const MET = it => NL.srs.stageOf(it) >= 0;
  const PRODUCED = it => NL.srs.stageOf(it) >= Math.min(NL.srs.PRODUCE, NL.srs.maxRung(it));

  /* Une unité ouvre la suivante quand les trois quarts de ses éléments ont été
     RENCONTRÉS. Le seuil portait sur un échelon qui demande au moins deux jours
     de bonnes réponses : une unité entièrement rencontrée n'ouvrait pas la
     suivante, et il ne restait alors rien de neuf à servir. */
  const GATE = 0.75;
  const gateSize = n => Math.ceil(n * GATE);

  const unitComplete = uid => {
    const items = itemsOf(uid);
    return items.filter(MET).length >= gateSize(items.length);
  };

  /* La frontière : on remonte depuis la première unité tant qu'elle est faite ;
     la première inachevée est la dernière ouverte. L'intervalle ouvert est donc
     contigu PAR CONSTRUCTION — « unité 10 fermée, 11 ouverte » devient
     impossible à produire, et pas seulement corrigé. */
  function frontier() {
    const us = NL.content.units;
    let i = 0;
    while (i < us.length - 1 && unitComplete(us[i].id)) i++;
    /* Une unité ouverte le reste : la frontière ne recule jamais, et le
       maximum atteint reste contigu. */
    const reached = Math.min(NL.state.meta().reached || 0, us.length - 1);
    if (i > reached) { NL.state.setMeta({ reached: i }); return i; }
    return reached;
  }

  function unitOpen(uid) {
    if (uid === 'eigen') return true;
    const i = NL.content.units.findIndex(u => u.id === uid);
    return i >= 0 && i <= frontier();
  }

  /* Des comptes, jamais de pourcentage : un compte bouge tous les jours, et ne
     peut pas être exact et muet à la fois. Voir docs/adr/0002.
       toOpen = combien d'éléments restent à rencontrer avant l'unité suivante */
  function unitProgress(uid) {
    const items = itemsOf(uid);
    const met = items.filter(MET).length;
    return {
      met, produce: items.filter(PRODUCED).length, total: items.length,
      toOpen: Math.max(0, gateSize(items.length) - met)
    };
  }

  function courseProgress() {
    const items = allItems().filter(it => it.unit !== 'eigen');
    return {
      met: items.filter(MET).length, produce: items.filter(PRODUCED).length, total: items.length,
      current: NL.content.units[frontier()] || null
    };
  }

  /* An item's be variants as the course writes them: a word lists its forms with
     commas, the first being the one « Comment le dit-on ici ? » offers; a phrase
     is one form, commas and all. */
  const beVariants = item => !item || !item.be ? []
    : item.kind === 'word' ? String(item.be).split(',').map(f => f.trim()).filter(Boolean) : [item.be];

  /* The words of a text's sentence, as its `words` names them, one by one: a token ({naam}), or a
     run of letters and digits joined by ’ or - (da’s, IT-bedrijf), with a leading ’ (’s morgens).
     What lies between two words is not a word. test/lib/texts.js and the texts kind read the same. */
  const WORD = /\{[a-z]+\}|’?[\p{L}\p{N}]+(?:[’-][\p{L}\p{N}]+)*/gu;
  const textWords = s => String(s).match(WORD) || [];
  /* A sentence cut into what lies between words (a string) and its words ({ nl, ref }), each filled
     on its own, so a learner's two-word name stays one word with one gloss. Its own copy of WORD:
     exec() moves a regex's lastIndex, and WORD is shared with textWords. Without refs (a phrase that
     Lezen shows under a tapped word), no word names anything. */
  function textParts(s, refs) {
    if (refs === undefined) refs = [];
    const out = [], re = new RegExp(WORD.source, 'gu');
    let at = 0, i = 0, m;
    while ((m = re.exec(s))) {
      if (m.index > at) out.push(s.slice(at, m.index));
      out.push({ nl: fill(m[0]), ref: deepFill(refs[i++]) });
      at = m.index + m[0].length;
    }
    if (at < s.length) out.push(s.slice(at));
    return out;
  }
  /* The texts in course order, one per unit that has one: its unit, and its sentences filled. */
  function texts() {
    if (textList) return textList;
    const tb = NL.content.unitTexts || {};
    textList = NL.content.units.filter(u => Object.prototype.hasOwnProperty.call(tb, u.id)).map(u => ({
      unit: u.id, n: u.n,
      sentences: tb[u.id].map(s => ({ nl: fill(s.nl), fr: fill(s.fr), en: fill(s.en), parts: textParts(s.nl, s.words) }))
    }));
    return textList;
  }
  /* The text of unit n opens once the frontier has passed unit n: its gate met, unit n+1 open. The
     last unit has no unit after it: its text opens once its own gate is met (D36). No new state.
     f: frontier(), when the caller has already read it for the same render. */
  function textOpen(uid, f) {
    const us = NL.content.units, i = us.findIndex(u => u.id === uid);
    if (i < 0) return false;
    return i < us.length - 1 ? (f === undefined ? frontier() : f) > i : unitComplete(uid);
  }

  /* How many texts are open: the one count the Meer tile and the list both say. */
  function textsOpen(f) {
    if (f === undefined) f = frontier();
    return texts().filter(x => textOpen(x.unit, f)).length;
  }

  const scenario = id => (NL.content.scenarios || []).find(s => s.id === id) || null;

  /* Listening material is generated from what the scenarios already say, so
     comprehension practice always uses sentences a real person would utter. */
  function listenClips() {
    const out = [];
    (NL.content.scenarios || []).forEach(s => {
      s.steps.forEach((st, i) => {
        if (!st.them) return;
        out.push(Object.assign({ id: s.id + ':l' + i, nl: st.them.nl, be: st.them.be || st.them.nl }, NL.gloss.meaning(st.them),
          { from: NL.gloss.of(s.title), icon: s.icon, track: s.track }));
      });
    });
    return out;
  }

  Object.assign(NL.content, { allItems, refresh, byId, unit, itemsOf, unitOpen, unitComplete, frontier, unitProgress, courseProgress, met: MET, produced: PRODUCED, scenario, listenClips, fill, DEFAULTS, TABLES, beVariants, textWords, textParts, texts, textOpen, textsOpen });
})();
