/* Le contrôle de la lecture (D84) : ce que le front end lit pour chaque mot, comparé à la prononciation du dictionnaire,
   avant tout son. Il donne à chaque mot un verdict, corrige l'accent et cinq sons (rien d'autre : un son de plus est
   une question de conception), et prépare chaque chaîne pour la voix.

     await loadDictionary(file, words)   Map : mot en minuscules → [{ word, ipa, tags }] ; les entrées « nl » de nl.jsonl
     judge(word, line, entries)          { word, line, verdict, reads, entry, differs, change }
     await plan(strings, { lines, entries, left })   { words: [une ligne par mot], of: Map(texte → { spoken, clauses,
                                         corrections, words, single, uncorrected, wrong, misread, none }) }
     wordsTsv(rows)                      tools/audio/words.tsv
     correctionsTsv(of), parseCorrections(tsv)   tools/audio/corrections.tsv, et ce qu'elle dit : Map(texte → corrections)

   Les verdicts : agrees, stress, rewritten, rewritten+stress (les trois derniers sont corrigés), left (laissé comme il
   est lu, par la liste left-as-read.tsv), differs (une différence qu'aucune règle ne corrige), misread (trois sons ou plus,
   ou un son d'emprunt), none (pas de prononciation dans le dictionnaire).
   Aucune transcription du dictionnaire ne sort d'ici : words.tsv ne porte que la ligne du front end, la ligne corrigée,
   le nom de l'entrée et le nombre de sons qui diffèrent. */
const fs = require('fs'), readline = require('readline');
const forms = require('./forms');
const { phonemizeClauses, splitClauses } = require('./voice');

const VOWELS = new Set('aeiouyøœɛɪɔɑəʏʊɵʌɐɒɜæɤäöõ');
const TIES = /[̯͡]/g;
const MODIFIER = /^[̀-͢͠-ͯːˑʲʰˤ]$/;
const isVowel = u => !!u && VOWELS.has(Array.from(u)[0]);
const VOICELESS = { d: 't', z: 's', v: 'f', b: 'p', 'ɣ': 'x' };
const VELAR = new Set(['k', 'x', 'ɣ', 'ɡ']);
const LOAN = new Set(['ʒ', 'ɡ']);

/* ---------- une ligne de phonèmes ---------- */

/* Les sons d'une ligne, chacun avec la marque d'accent qui le précède : [{ u, mark }]. */
function sounds(line) {
  const out = [];
  let mark = '';
  for (const c of line.normalize('NFC').replace(TIES, '')) {
    if (c === 'ˈ' || c === 'ˌ') { mark = c; continue; }
    if (MODIFIER.test(c) && out.length) { out[out.length - 1].u += c; continue; }
    out.push({ u: c, mark });
    mark = '';
  }
  return out;
}
const write = list => list.map(s => s.mark + s.u).join('');

/* Deux symboles que la voix n'a presque jamais entendus, récrits partout où le front end les écrit. */
const settle = ph => ph.replace(/ɾ(?=[ˈˌ]?r)/g, '').replace(/ɲ/g, 'nj');

/* Deux façons d'écrire un même son ne sont pas une différence : les deux côtés sont mis sous une forme commune.
   → { segs: [{ u, at, glide }], stress } ; `at` est la place du son dans la ligne d'origine, `glide` un j devant une
   voyelle, que la forme commune écrit i après une autre, `stress` la place, dans segs, du son qui porte l'accent
   principal, ou -1. */
function common(list) {
  const wide = [];
  let stress = -1;
  const primary = list.findIndex(s => s.mark === 'ˈ');
  list.forEach((s, at) => {
    if (at === primary) stress = wide.length;
    const next = list[at + 1];
    if (s.u === 'ɾ' && next && next.u === 'r') return;
    const pair = { 'ʃ': ['s', 'j'], 'tʲ': ['t', 'j'], 'ɲ': ['n', 'j'] }[s.u] || [s.u];
    pair.forEach(u => wide.push({ u, at }));
  });
  const segs = [];
  let moved = -1;
  const last = () => segs.length ? segs[segs.length - 1].u : '';
  wide.forEach((s, i) => {
    if (i === stress) moved = segs.length;
    let u = s.u;
    const prev = last(), next = i + 1 < wide.length ? wide[i + 1].u : '';
    if (u === 'ɦ') u = 'h';
    if (u === 'ʏ') u = 'ɵ';
    if (u === 'ʌ' && (next === 'ʊ' || next === 'u')) u = 'ɑ';
    if ((u === 'ɪ' || u === 'j') && isVowel(prev)) u = 'i';
    if (u === 'ʊ' && isVowel(prev)) u = 'u';
    if (u === 'w' && isVowel(prev) && !isVowel(next)) u = 'u';
    if (next === 'r') {
      if (u === 'ɪː') u = 'eː';
      if (u === 'ɔː') u = 'oː';
      if (u === 'ɪ' && i + 2 === wide.length) u = 'eː';
    }
    if (u === 'iː' || u === 'yː' || u === 'uː') u = u[0];
    if (u === 'n' && VELAR.has(next)) u = 'ŋ';
    const consonant = x => x !== '' && !isVowel(x);
    if (VOICELESS[u] && (next === '' || consonant(next) || consonant(prev))) u = VOICELESS[u];
    if (u === 'i' && prev === 'i' && isVowel(next)) return;
    if (!isVowel(u) && u === prev) return;
    segs.push({ u, at: s.at, glide: s.u === 'j' && isVowel(next) });
  });
  return { segs, stress: moved };
}
/* La voyelle qui porte l'accent : la première à partir de la marque ; un j devant une voyelle n'en est pas une. */
const nucleus = c => {
  if (c.stress < 0) return -1;
  for (let i = c.stress; i < c.segs.length; i++) if (isVowel(c.segs[i].u) && !c.segs[i].glide) return i;
  return c.stress;
};

/* L'alignement son par son (Levenshtein) : les différences seules, { a, b, i } ; i est la place dans `a`. */
function align(a, b) {
  const n = a.length, m = b.length;
  const D = Array.from({ length: n + 1 }, (x, i) => Array.from({ length: m + 1 }, (y, j) => i === 0 ? j : j === 0 ? i : 0));
  const cost = (i, j) => a[i - 1] === b[j - 1] ? 0 : 1;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + cost(i, j));
  const ops = [];
  let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + cost(i, j)) { if (cost(i, j)) ops.push({ a: a[i - 1], b: b[j - 1], i: i - 1 }); i--; j--; }
    else if (i > 0 && D[i][j] === D[i - 1][j] + 1) { ops.push({ a: a[i - 1], b: '', i: i - 1 }); i--; }
    else { ops.push({ a: '', b: b[j - 1], i }); j--; }
  }
  return ops.reverse();
}

/* Les cinq sons que la séance de conception a jugés mal lus : le son du dictionnaire les remplace, un pour un. */
function ruled(o) {
  if (!o.a || !o.b) return false;
  return (o.b === 'ə' && isVowel(o.a)) || (o.a === 'ɔ' && o.b === 'oː') || (o.a === 'ɵ' && o.b === 'y') ||
    (o.a === 'ɪ' && o.b === 'i') || (o.a === 'w' && o.b === 'ʋ');
}

/* ---------- un mot ---------- */

/* « a(b)c » : avec et sans ce que les parenthèses rendent facultatif. */
function readings(ipa) {
  const m = /\(([^()]*)\)/.exec(ipa);
  if (!m) return [ipa];
  return readings(ipa.replace(m[0], m[1])).concat(readings(ipa.replace(m[0], ''))).slice(0, 16);
}
const clean = s => s.replace(/[/[\].\-\s!?,]/g, '');

/* Le verdict d'un mot. De toutes les prononciations de ses entrées compte celle qui laisse le moins de différences sans
   règle, puis le moins de différences, puis celle dont l'accent s'accorde, puis une prononciation belge. */
function judge(word, line, entries) {
  const row = { word, line, verdict: 'none', reads: settle(line), entry: '', differs: 0, change: null };
  if (!entries || !entries.length) return row;
  const list = sounds(line), mine = common(list), at = nucleus(mine);
  let best = null;
  entries.forEach(e => readings(e.ipa).forEach(ipa => {
    const theirs = common(sounds(clean(ipa)));
    const ops = align(mine.segs.map(s => s.u), theirs.segs.map(s => s.u)).filter(o => !(o.a === 'w' && o.b === 'u'));
    const open = ops.filter(o => !ruled(o)), lined = ops.every(o => o.a && o.b), to = nucleus(theirs);
    const key = [open.length, ops.length, lined && at >= 0 && to >= 0 && to !== at ? 1 : 0, e.tags.indexOf('Belgium') >= 0 ? 0 : 1];
    const k = best ? key.findIndex((x, i) => x !== best.key[i]) : 0;
    if (!best || (k >= 0 && key[k] < best.key[k])) best = { key, ops, open, to, entry: e.word };
  }));
  row.entry = best.entry;
  row.differs = best.open.length;
  if (best.open.length) {
    row.verdict = best.open.length >= 3 || best.open.some(o => LOAN.has(o.b)) ? 'misread' : 'differs';
    return row;
  }
  const subs = best.ops.map(o => [mine.segs[o.i].at, o.b]);
  const move = best.key[2] ? [list.findIndex(s => s.mark === 'ˈ'), mine.segs[best.to].at] : null;
  if (!subs.length && !move) { row.verdict = 'agrees'; return row; }
  row.verdict = [subs.length ? 'rewritten' : '', move ? 'stress' : ''].filter(Boolean).join('+');
  row.change = { list, subs, move };
  row.reads = settle(apply(line, row.change));
  return row;
}

/* La correction d'un mot, appliquée au mot tel qu'une proposition le lit : il lui faut autant de sons, et les mêmes aux
   places changées ; sinon null. La marque déplacée est celle que le mot porte là ; un mot sans marque n'en reçoit pas. */
function apply(token, change) {
  const t = sounds(token), was = change.list;
  const places = change.subs.map(s => s[0]).concat(change.move || []);
  if (write(t) !== token || t.length !== was.length || places.some(p => t[p].u !== was[p].u)) return null;
  change.subs.forEach(s => { t[s[0]].u = s[1]; });
  if (change.move) {
    const mark = t[change.move[0]].mark;
    if (mark) { t[change.move[0]].mark = ''; t[change.move[1]].mark = mark; }
  }
  return write(t);
}

/* ---------- les chaînes ---------- */

const wordsOf = text => text.split(/\s+/).map(w => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')).filter(Boolean);
const unique = list => Array.from(new Set(list));

/* Les lignes du front end pour beaucoup de textes. Un appel d'espeak-ng coûte un tiers de seconde, quel que soit le
   texte : ils passent par cent, séparés d'une ligne vide, qui finit une clause. Un lot dont le nombre de lignes n'est
   pas celui de ses clauses est coupé en deux, jusqu'au texte seul, qui garde les lignes qu'il a. */
async function readAll(texts, lines) {
  const out = new Map();
  const batch = async list => {
    const got = await lines(list.join('\n\n'), 'nl'), sizes = list.map(t => splitClauses(t).length);
    if (list.length === 1) { out.set(list[0], got); return; }
    if (got.length === sizes.reduce((a, b) => a + b, 0)) {
      let k = 0;
      list.forEach((t, i) => { out.set(t, got.slice(k, k + sizes[i])); k += sizes[i]; });
      return;
    }
    const half = list.length >> 1;
    await batch(list.slice(0, half));
    await batch(list.slice(half));
  };
  const todo = unique(texts);
  for (let i = 0; i < todo.length; i += 100) await batch(todo.slice(i, i + 100));
  return out;
}

async function plan(strings, deps) {
  const texts = await readAll(strings.map(s => forms.spoken(s.text)), deps.lines);
  const front = { lines: async (t, voice) => texts.has(t) ? texts.get(t) : deps.lines(t, voice) };
  const read = [];
  const written = new Map();   // mot en minuscules → comment le cours l'écrit (en minuscules s'il l'écrit ainsi une fois)
  for (const s of strings) {
    const spoken = forms.spoken(s.text), clauses = await phonemizeClauses(front, spoken, 'nl');
    read.push({ text: s.text, spoken, clauses });
    clauses.forEach(c => wordsOf(c.text).forEach(w => { const k = w.toLowerCase(); if (!written.has(k) || w === k) written.set(k, w); }));
  }
  const entries = await deps.entries(new Set(written.keys())), alone = await readAll(Array.from(written.values()), deps.lines);
  const rows = new Map();
  for (const [k, w] of written) {
    const all = entries.get(k) || [], exact = all.filter(e => e.word === w);
    const line = alone.get(w).join(' ').replace(/\([^)]+\)/g, '').trim();
    const row = judge(w, line, exact.length ? exact : all);
    if (deps.left && deps.left.has(k)) Object.assign(row, { verdict: 'left', reads: settle(line), change: null });
    rows.set(k, row);
  }
  const of = new Map();
  read.forEach(r => {
    const uncorrected = [], corrections = [], words = [];
    const clauses = r.clauses.map((c, n) => {
      const mine = wordsOf(c.text), tokens = c.ph.replace(/\([^)]+\)/g, '').trim().split(/\s+/).filter(Boolean);
      words.push(...mine);
      const same = tokens.length === mine.length;
      const out = tokens.map((t, i) => {
        const row = same ? rows.get(mine[i].toLowerCase()) : null;
        if (!row || !row.change) return t;
        const got = apply(t, row.change);
        if (got === null) uncorrected.push(mine[i]);
        return got === null ? t : got;
      });
      if (!same) mine.forEach(w => { if (rows.get(w.toLowerCase()).change) uncorrected.push(w); });
      const ph = settle(out.join(' '));
      if (ph === tokens.join(' ')) return c;
      corrections.push([n, ph]);
      return Object.assign({}, c, { ph });
    });
    const having = v => unique(words.filter(w => rows.get(w.toLowerCase()).verdict === v));
    of.set(r.text, { spoken: r.spoken, clauses, corrections, words, single: words.length < 2, uncorrected: unique(uncorrected), wrong: having('differs'), misread: having('misread'), none: having('none') });
  });
  return { words: Array.from(rows.values()), of };
}

/* ---------- les fichiers ---------- */

async function loadDictionary(file, words) {
  const out = new Map();
  const rl = readline.createInterface({ input: fs.createReadStream(file, { encoding: 'utf8' }), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line) continue;
    const o = JSON.parse(line);
    if (o.lang_code !== 'nl' || typeof o.word !== 'string') continue;
    const k = o.word.toLowerCase();
    if (!words.has(k)) continue;
    (o.sounds || []).filter(s => s.ipa).forEach(s => { if (!out.has(k)) out.set(k, []); out.get(k).push({ word: o.word, ipa: s.ipa, tags: s.tags || [] }); });
  }
  return out;
}

const HEAD = ['word', 'line', 'verdict', 'reads', 'entry', 'differs'];
const wordsTsv = rows => HEAD.join('\t') + '\n' + rows.slice().sort((a, b) => a.word < b.word ? -1 : a.word > b.word ? 1 : 0)
  .map(r => HEAD.map(k => String(r[k])).join('\t') + '\n').join('');

/* tools/audio/corrections.tsv : une ligne par proposition que la voix lit autrement que le front end, « texte, son numéro,
   ses phonèmes ». Une suite y retrouve le cachet d'un enregistrement sans espeak-ng. */
const correctionsTsv = of => 'text\tclause\tphonemes\n' + [].concat(...Array.from(of, ([text, p]) => p.corrections.map(c => [text, c[0], c[1]].join('\t') + '\n'))).join('');
function parseCorrections(tsv) {
  const out = new Map();
  tsv.split('\n').slice(1).filter(Boolean).forEach(l => { const c = l.split('\t'); if (!out.has(c[0])) out.set(c[0], []); out.get(c[0]).push([Number(c[1]), c[2]]); });
  return out;
}

module.exports = { correctionsTsv, parseCorrections, sounds, common, align, judge, apply, settle, readings, wordsOf, plan, loadDictionary, wordsTsv };
