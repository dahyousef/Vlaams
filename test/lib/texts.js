/* Les règles d'un texte de Lezen (D34, D35), écrites une fois : test/content.js les tient sur chaque
   texte de src/content/texts.js, et le genre texts du kit (tools/content/kinds/texts.js) sur chaque
   ligne écrite, avant Merge. Les raisons sont en anglais : le kit les imprime, et ses agents les lisent.

     const texts = require('./lib/texts');
     texts.LIMITS                 { max, shortUnits, minShort, min, minByLevel, glossed } : 150 mots au plus ; 40 au
                                  moins dans les unités 1 à 6, 80 ensuite, 100 dans les unités d'A2 (D50) ;
                                  cinq mots hors des unités 1 à n
     texts.floor(ui, units)       le plancher de mots de l'unité ui : la seule règle que lisent problems et le
                                  Split du genre texts
     texts.facts(NL, root)        ce que les règles lisent du cours, une fois : à passer à problems
     texts.problems(sentences, ui, K)
                                  les raisons d'un texte, une par faute ; [] pour un texte juste. Son français a l'espace
                                  insécable U+00A0, et non l'espace simple, devant ? ! : ; » et après « (#213).
                                  sentences : la valeur de la table, une liste de { nl, fr, en, words } ;
                                  ui : l'index de son unité dans le cours ; K : facts(…)
     texts.count(sentences, ui, K)
                                  { words, outside } : ses mots, et ceux qui comptent dans les cinq
     texts.refs(sentences, ui, K) les raisons du meilleur élément (#161), une par mot ; [] si chaque mot nomme le
                                  meilleur élément, et un mot dont il est une forme ; et, dans une phrase qui est, mot pour
                                  mot, une phrase du cours, chaque mot qui nomme une phrase nomme celle-là (#213). À part de problems, qui
                                  tient les phrases ; refs tient ce que chaque mot nomme
     texts.reasons(sentences, ui, K)
                                  problems puis refs : toutes les raisons d'un texte, celles que test/content.js
                                  et le Check du genre texts donnent l'un comme l'autre
     texts.sample(uid)            une phrase juste de quatre mots pour les essais, l'unité uid étant la
                                  première du cours : « Hallo, ik ben {naam}. »

   Un mot de nl est ce que NL.content.textWords y lit. words lui donne, dans le même ordre :
     - l'id d'un élément du cours, celui de sa première inscription (un mot fléchi nomme son mot :
       « werkt » nomme « werken ») ; une phrase ne couvre que les mots qu'elle écrit ;
     - sa propre glose { fr, en }, pour un mot qu'aucune unité n'enseigne, ou pour un mot de SENSES pris dans un
       autre sens que celui de son élément (« dat » : cela) ;
     - null, pour un jeton ({naam}, {stad}, {bedrijf}), un nombre, ou un nom propre qui n'ouvre pas la phrase.
   Un nom par défaut (Tom, Gent, Novatech) est refusé quoi que words lui donne : le texte écrit son jeton.
   Un mot qu'un élément d'un seul mot enseigne, article compris (« de buurvrouw »), ne prend pas de glose propre,
   hors les mots de SENSES.
   Un élément d'une unité après n, et une glose propre, comptent dans les cinq (une fois par élément, une
   fois par forme) ; la glose d'un mot de SENSES enseigné à l'unité n ou avant ne compte pas. Les noms, les
   nombres et les jetons ne comptent pas. */
const spelling = require('./spelling');
const { oneLine, sig } = require('./text');
const { tokenFreeWords } = require('./dutch');
const sequence = require('./sequence');

const LIMITS = { max: 150, shortUnits: 6, minShort: 40, min: 80, minByLevel: { A2: 100 }, glossed: 5 };

/* Le plancher de mots d'une unité (D50) : 40 dans les six premières, puis celui de son niveau (100 en A2, soit
   dès l'unité 35), 80 sinon. Une seule règle : problems() et le Split du genre texts l'appellent. */
const floor = (ui, units) => ui < LIMITS.shortUnits ? LIMITS.minShort : LIMITS.minByLevel[units[ui].level] || LIMITS.min;
const TOKENS = ['{naam}', '{stad}', '{bedrijf}'];
const pair = v => !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).sort().join() === 'en,fr' &&
  oneLine(v.fr) && oneLine(v.en);

/* Les mots qui ont plusieurs sens (« dat » : que, cela) ou n'ont pas le leur dans une tournure (« goesting in »,
   « met vakantie », « wat een weer », « al vijf jaar », « over drie weken », « aan het loket ») : leur phrase dit lequel (refs), ou leur propre glose (weigh). */
const SENSES = new Set(['dat', 'weer', 'op', 'werk', 'half', 'een', 'in', 'met', 'wat', 'al', 'over', 'aan']);

/* Les formes d'un mot du cours que isForm() ne devine pas, par le néerlandais de son élément. */
const OTHER_FORMS = new Map([
  ['zijn', ['is', 'ben', 'bent', 'was', 'waren', 'geweest']],
  ['jij', ['ge', 'gij']],
  ['aankomen', ['kwam']],
  ['dank u wel', ['merci']],
  ['goedkeuren', ['keurt']],
  ['een', ['één']]
]);

/* Ce que les règles lisent du cours : chaque élément (son unité, son genre, les mots qu'il écrit),
   les mots d'un seul mot par forme, la première unité de chaque forme, l'orthographe, les noms par défaut. */
const memo = new WeakMap();
function facts(NL, root) {
  if (memo.has(NL)) return memo.get(NL);
  const units = NL.content.units, index = new Map(units.map((u, ui) => [u.id, ui]));
  const items = new Map(), wordItem = new Map(), firstUnit = new Map();
  /* Les éléments comme build() les forme (src/content/index.js) : la première inscription d'un genre et
     d'un néerlandais est l'élément, une autre n'en est qu'une copie. */
  const firsts = new Set();
  units.forEach((u, ui) => ['word', 'phrase'].forEach(kind => (u[kind + 's'] || []).forEach((x, i) => {
    const key = kind + '|' + NL.util.norm(x.nl), ws = tokenFreeWords(x.nl);
    if (firsts.has(key)) return;
    firsts.add(key);
    const id = u.id + ':' + kind[0] + i;
    /* Les mots qu'un élément écrit, lus des deux façons : « collega’s » et « IT-bedrijf » restent entiers,
       dans ses mots comme dans la première unité de chaque forme. */
    const all = [...new Set(ws.concat(NL.content.textWords(x.nl).map(w => w.toLowerCase())))];
    items.set(id, { ui, kind, words: all, nl: x.nl });
    /* Un mot porte aussi son néerlandais sans article et ses formes : ce que lit isForm(). */
    if (kind === 'word') Object.assign(items.get(id), { bare: NL.util.bare(x.nl).toLowerCase(), forms: sequence.forms(Object.assign({}, x, { kind }), NL) });
    /* Un mot d'un seul mot, ou un nom avec son article (« de buurvrouw ») : le mot qu'il enseigne. */
    const one = ws.length === 1 ? ws[0] : ws.length === 2 && (ws[0] === 'de' || ws[0] === 'het') ? ws[1] : null;
    if (kind === 'word' && one && !wordItem.has(one)) wordItem.set(one, id);
    all.forEach(w => { if (!firstUnit.has(w)) firstUnit.set(w, ui); });
  })));
  const D = NL.content.DEFAULTS;
  const K = {
    units, items, wordItem, firstUnit, textWords: NL.content.textWords,
    S: spelling.open(root, NL), names: new Set(Object.keys(D).map(k => D[k].toLowerCase()))
  };
  memo.set(NL, K);
  return K;
}

/* Ce qu'un mot compte : '' (rien), 'item:<id>' ou 'gloss:<forme>' (dans les cinq), ou une raison. */
function weigh(w, ref, first, ui, K) {
  const low = w.toLowerCase();
  if (/^\p{Lu}/u.test(w) && K.names.has(low)) return { why: '« ' + w + ' » is a default name: write the token ({naam}, {stad}, {bedrijf}) instead' };
  if (ref === null) {
    if (TOKENS.indexOf(w) >= 0 || /^\p{N}+$/u.test(w)) return { count: '' };
    if (/^\{/.test(w)) return { why: '« ' + w + ' » is no token of the course: ' + TOKENS.join(', ') };
    if (first) return { why: '« ' + w + ' » opens its sentence, so it is no name: name its item, or gloss it' };
    if (!/^\p{Lu}/u.test(w)) return { why: '« ' + w + ' » is null, which is for a token, a number or a name: name its item, or gloss it' };
    if (K.firstUnit.has(low) && K.firstUnit.get(low) <= ui) return { why: '« ' + w + ' » is taught by unit ' + (K.firstUnit.get(low) + 1) + ': name its item' };
    return { count: '' };
  }
  if (TOKENS.indexOf(w) >= 0 || /^\p{N}+$/u.test(w)) return { why: '« ' + w + ' » is a token or a number: its word is null' };
  if (typeof ref === 'string') {
    const it = K.items.get(ref);
    if (!it) return { why: '« ' + w + ' » names ' + ref + ', which is no item of the course (a copy names its first listing)' };
    if (it.kind === 'phrase' && it.words.indexOf(low) < 0) return { why: '« ' + w + ' » names the phrase ' + ref + ' « ' + it.nl + ' », which does not write it' };
    return { count: it.ui > ui ? 'item:' + ref : '' };
  }
  if (!pair(ref)) return { why: '« ' + w + ' »: a word is an item id, a gloss { "fr": …, "en": … } (each one line), or null' };
  if (K.wordItem.has(low) && SENSES.has(low)) return { count: K.items.get(K.wordItem.get(low)).ui <= ui ? '' : 'gloss:' + low };
  if (K.wordItem.has(low)) return { why: '« ' + w + ' » is taught by ' + K.wordItem.get(low) + ' (unit ' + (K.items.get(K.wordItem.get(low)).ui + 1) + '): name that item, not a gloss of its own' };
  return { count: 'gloss:' + low };
}

function count(sentences, ui, K) {
  let words = 0;
  const outside = new Set();
  (Array.isArray(sentences) ? sentences : []).forEach(s => {
    if (!s || typeof s.nl !== 'string' || !Array.isArray(s.words)) return;
    const ws = K.textWords(s.nl);
    words += ws.length;
    ws.forEach((w, i) => { const r = weigh(w, s.words[i] === undefined ? null : s.words[i], i === 0, ui, K); if (r.count) outside.add(r.count); });
  });
  return { words, outside: [...outside] };
}

/* La première marque du français qui a une espace simple là où il faut U+00A0 : « before « ? » », « after « « », ou ''. */
function blankMark(fr) {
  const t = fr.replace(/([0-9]) ?: ?([0-9])/g, '$1:$2'), m = / ([?!;:»])/.exec(t);
  if (m) return 'before « ' + m[1] + ' »';
  return t.indexOf('« ') >= 0 ? 'after « « »' : '';
}

function problems(sentences, ui, K) {
  const out = [], french = [];
  if (!Array.isArray(sentences) || !sentences.length) return ['a text is a list of sentences, at least one'];
  sentences.forEach((s, k) => {
    const at = 'sentence ' + (k + 1);
    if (!s || typeof s !== 'object' || Array.isArray(s)) { out.push(at + ' is an object'); return; }
    const keys = Object.keys(s).sort().join();
    if (keys !== 'en,fr,nl,words') { out.push(at + ' holds nl, fr, en and words, and nothing else: it holds ' + Object.keys(s).join(', ')); return; }
    ['nl', 'fr', 'en'].forEach(l => { if (!oneLine(s[l])) out.push(at + ': ' + l + ' is one line with no space at either end'); });
    /* Le français suit la typographie de l'app (#213) : l'espace insécable (U+00A0) devant « ? », « ! », « : », « ; » et « » »,
       et après « « » ; « : » entre deux chiffres (10 : 30) fait exception. Une raison par phrase, qui dit la marque ; à part
       des autres, pour que chaque phrase soit lue, et non la première seule. */
    if (oneLine(s.fr) && blankMark(s.fr)) french.push(at + ': fr has a plain space ' + blankMark(s.fr) + ': write a no-break space (U+00A0)');
    if (out.length) return;
    ['nl', 'fr', 'en'].forEach(l => { if (/'/.test(s[l])) out.push(at + ': ' + l + ' writes a straight apostrophe « \' »: write « ’ »'); });
    ['nl', 'fr', 'en'].forEach(l => { if (/["<>]/.test(s[l])) out.push(at + ': ' + l + ' writes « ' + s[l].match(/["<>]/)[0] + ' »: no straight quote and no angle bracket'); });
    if (sig(s.fr) !== sig(s.nl) || sig(s.en) !== sig(s.nl)) out.push(at + ': nl, fr and en hold the same numbers and tokens: nl [' + sig(s.nl) + '], fr [' + sig(s.fr) + '], en [' + sig(s.en) + ']');
    const ws = K.textWords(s.nl);
    if (!Array.isArray(s.words) || s.words.length !== ws.length) { out.push(at + ': words gives one entry per word of nl, ' + ws.length + ' (' + ws.join(' ') + '), and gives ' + (Array.isArray(s.words) ? s.words.length : 'no list')); return; }
    ws.forEach((w, i) => {
      const r = weigh(w, s.words[i], i === 0, ui, K);
      if (r.why) out.push(at + ': ' + r.why);
      else if (r.count !== '' || s.words[i] !== null) spelling.tokens(w).filter(t => !K.S.known(t)).forEach(t => out.push(at + ': « ' + t + ' » is not a known Dutch form'));
    });
  });
  if (out.length || french.length) return out.concat(french);
  const c = count(sentences, ui, K), min = floor(ui, K.units);
  if (c.words > LIMITS.max) out.push('the text has ' + c.words + ' words: at most ' + LIMITS.max);
  if (c.words < min) out.push('the text has ' + c.words + ' words: at least ' + min + ' in unit ' + (ui + 1));
  if (c.outside.length > LIMITS.glossed) out.push(c.outside.length + ' words are outside units 1 to ' + (ui + 1) + ' (' + c.outside.map(x => x.replace(/^\w+:/, '')).join(', ') + '): at most ' + LIMITS.glossed);
  return out;
}

/* Le meilleur élément (#161). Un mot qu'enseigne un élément d'un seul mot de l'unité ui ou d'avant nomme cet
   élément, pas une phrase qui l'écrit : le sens d'une phrase entière n'est pas celui du mot. « de » ou « het »
   nommé par une phrase devant un nom déjà vu qui prend cet article nomme ce nom ; nommant un mot, il nomme un
   nom, et pas devant ce nom s'il prend l'autre article. Les mots de SENSES gardent leur phrase, sauf quand la phrase du
   texte est elle-même une phrase du cours (phraseOf). Tout autre mot qui nomme un élément d'un mot en est une forme
   (isForm), « een » excepté. */

/* low est une forme du mot it : une de celles que sequence.forms devine, la même première lettre (le « ge » d'un
   participe mis de côté : « gewerkt »), un morceau du mot (« nodigen » de « uitnodigen »), ou une d'OTHER_FORMS. Large
   exprès : un autre mot de même première lettre passe (TESTING.md). */
function isForm(low, it) {
  const participle = /^ge(.+[dtn])$/.exec(low);
  return it.forms.has(low) || low[0] === it.bare[0] || (!!participle && participle[1][0] === it.bare[0]) ||
    it.bare.indexOf(low) >= 0 || (OTHER_FORMS.get(it.nl.toLowerCase()) || []).indexOf(low) >= 0;
}

/* Les phrases du cours par leurs mots, ponctuation ôtée : la phrase que le texte écrit mot pour mot, sa première
   inscription (#213). */
const PHRASES = new WeakMap();
function phraseOf(nl, K) {
  let map = PHRASES.get(K);
  if (!map) {
    map = new Map();
    K.items.forEach((it, id) => {
      const key = K.textWords(it.nl).map(w => w.toLowerCase()).join(' ');
      if (it.kind === 'phrase' && !map.has(key)) map.set(key, id);
    });
    PHRASES.set(K, map);
  }
  return map.get(K.textWords(nl).map(w => w.toLowerCase()).join(' '));
}

function refs(sentences, ui, K) {
  const out = [];
  const taught = x => K.wordItem.has(x) && K.items.get(K.wordItem.get(x)).ui <= ui ? K.wordItem.get(x) : null;
  (Array.isArray(sentences) ? sentences : []).forEach((s, k) => {
    if (!s || typeof s.nl !== 'string' || !Array.isArray(s.words)) return;
    const ws = K.textWords(s.nl), exact = phraseOf(s.nl, K);
    ws.forEach((w, i) => {
      const r = s.words[i], it = typeof r === 'string' ? K.items.get(r) : null;
      if (!it) return;
      const low = w.toLowerCase(), at = 'sentence ' + (k + 1) + ': « ' + w + ' » ';
      const said = id => id + ' « ' + K.items.get(id).nl + ' » (unit ' + (K.items.get(id).ui + 1) + ')';
      /* Une phrase qui est une phrase du cours : ses mots qui nomment une phrase nomment celle-là (#213). */
      if (it.kind === 'phrase' && exact && r !== exact) {
        out.push(at + 'names ' + said(r) + ', and the sentence is the phrase ' + said(exact) + ': name that phrase');
        return;
      }
      if (low === 'de' || low === 'het') {
        if (it.kind === 'word') {
          /* « de ramen » nomme bien « het raam » : un pluriel prend « de ». Seul le nom tel que l'élément
             l'écrit, derrière l'autre article, est refusé (« de raam »), et tout élément qui n'est pas un nom. */
          const noun = /^(de|het) (.+)$/.exec(it.nl.toLowerCase());
          if (!noun || (noun[1] !== low && (ws[i + 1] || '').toLowerCase() === noun[2]))
            out.push(at + 'names ' + said(r) + ', which is no noun with « ' + low + ' »: name a phrase that writes it');
          return;
        }
        const nx = (ws[i + 1] || '').toLowerCase(), noun = taught(nx);
        if (noun && !SENSES.has(nx) && K.items.get(noun).nl.toLowerCase().indexOf(low + ' ') === 0)
          out.push(at + 'is the article of « ' + ws[i + 1] + ' », taught by ' + said(noun) + ': name that item, not the phrase ' + r);
        return;
      }
      if (it.kind === 'word') {
        if (low !== 'een' && !isForm(low, it)) out.push(at + 'names ' + said(r) + ', which it is no form of: name its item, or gloss it');
        return;
      }
      if (SENSES.has(low)) return;
      const own = taught(low);
      if (own) out.push(at + 'is taught by ' + said(own) + ': name that item, not the phrase ' + r);
    });
  });
  return out;
}

/* « Hallo » est le mot uid:w0 ; « ik » et « ben » s'écrivent dans la phrase uid:p0. */
const sample = uid => ({ nl: 'Hallo, ik ben {naam}.', fr: 'Bonjour, je suis {naam}.', en: 'Hello, I am {naam}.', words: [uid + ':w0', uid + ':p0', uid + ':p0', null] });

/* Toutes les raisons d'un texte : ses phrases, puis ce que chaque mot nomme. */
const reasons = (sentences, ui, K) => problems(sentences, ui, K).concat(refs(sentences, ui, K));

module.exports = { LIMITS, TOKENS, floor, facts, problems, refs, reasons, count, sample };
