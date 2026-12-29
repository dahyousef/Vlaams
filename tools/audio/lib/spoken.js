/* La liste des textes que le cours peut prononcer, et de quoi la garder vraie.

   Un enregistrement se retrouve par le texte exact que la page remet à NL.speech.say :
   cette liste dit, endroit par endroit, quels textes l'application peut dire.

     SITES                 les 22 endroits : { id, where, list(NL) }, where = { 'src/…js': n appels }
     strings(root, sites?) les textes distincts : [{ text, sites, unit, token }]
     rows(NL, sites?)      les lignes brutes : [{ site, text, unit }]
     page(root, meta?)     la page chargée dans le faux navigateur, avec ses réglages si on en donne
     count(root)           les say(, playBoth( et data-say= de chaque fichier de src/
     declared(sites?)      ce que les SITES (et le routeur du toucher) déclarent, fichier par fichier
     unaccounted(root, sites?, found?)  les écarts entre les deux, un message par fichier
     ROUTER, DOCTOR_TEST, CALL, BOTH, ATTR

   Seuls l'outil et les suites lisent ce fichier ; il n'écrit rien et n'a besoin que de fs et path. */
const fs = require('fs'), path = require('path');

const DOCTOR_TEST = 'Goeiemorgen, alles goed met u?';
const ROUTER = { 'src/ui/shell.js': 1 };
const CALL = /(?<!function )\bsay\(/g;
const BOTH = /(?<!function )\bplayBoth\(/g;
const ATTR = /\bdata-say=/g;

const SENTINELS = { learnerName: '«NAAM»', town: '«STAD»', company: '«BEDRIJF»' };
const SENTINEL_RX = /«NAAM»|«STAD»|«BEDRIJF»/;

const bare = (NL, s) => NL.util.bare(s);
const plain = NL => NL.content.allItems().filter(i => i.kind === 'word' || i.kind === 'phrase');
const patterns = NL => NL.content.allItems().filter(i => i.kind === 'pattern');
const dictation = NL => plain(NL).map(i => ({ text: i.kind === 'word' ? bare(NL, i.nl) : i.nl, unit: i.unit }));
const flat = (NL, key, field) => (NL.content[key] || []).map(r => ({ text: r[field], unit: null }));

const SITES = [
  { id: 'ex.recall', where: { 'src/ex/index.js': 2, 'src/ui/session.js': 1 }, list: NL => plain(NL).map(i => ({ text: bare(NL, i.nl), unit: i.unit })) },
  { id: 'ex.dictation', where: {}, list: dictation },
  { id: 'ex.speak', where: { 'src/ex/index.js': 1, 'src/core/speech.js': 1, 'src/ui/session.js': 1 }, list: NL => dictation(NL).concat(patterns(NL).map(i => ({ text: i.nl, unit: i.unit }))) },
  { id: 'session.match', where: { 'src/ui/session.js': 1 }, list: NL => plain(NL).map(i => ({ text: bare(NL, i.nl), unit: i.unit })) },
  { id: 'ex.article', where: { 'src/ex/index.js': 1 }, list: NL => plain(NL).filter(i => i.kind === 'word' && i.art).map(i => ({ text: i.art + ' ' + bare(NL, i.nl), unit: i.unit })) },
  { id: 'home.grammar-sheet', where: { 'src/ui/home.js': 1 }, list: NL => [].concat(...patterns(NL).map(i => (i.drills || []).slice(0, 3).map(d => ({ text: d.nl, unit: i.unit })))) },
  { id: 'lezen.sentence', where: { 'src/ui/lezen.js': 1 }, list: NL => [].concat(...NL.content.texts().map(t => t.sentences.map(s => ({ text: s.nl, unit: t.unit })))) },
  { id: 'library.words', where: { 'src/ui/library.js': 1 }, list: NL => NL.content.allItems().map(i => ({ text: bare(NL, i.nl), unit: null })) },
  { id: 'library.sheets', where: { 'src/ui/library.js': 1 }, list: NL => [].concat(...NL.content.sheets.map(sh => [].concat(...sh.groups.map(g => g.rows.map(r => ({ text: r.nl, unit: null })))))) },
  { id: 'library.register.std', where: { 'src/ui/library.js': 1 }, list: NL => flat(NL, 'register', 'std') },
  { id: 'library.register.be', where: { 'src/ui/library.js': 1 }, list: NL => flat(NL, 'register', 'be') },
  { id: 'library.loans', where: { 'src/ui/library.js': 1 }, list: NL => flat(NL, 'loans', 'nl') },
  { id: 'library.faux', where: { 'src/ui/library.js': 1 }, list: NL => flat(NL, 'faux', 'nl') },
  { id: 'library.fauxEn', where: { 'src/ui/library.js': 1 }, list: NL => flat(NL, 'fauxEn', 'nl') },
  { id: 'mistakes.list', where: { 'src/ui/mistakes.js': 1 }, list: NL => NL.content.allItems().map(i => ({ text: bare(NL, i.nl), unit: null })) },
  { id: 'dehet.rule-example', where: { 'src/ui/library.js': 1 }, list: NL => flat(NL, 'hetRules', 'ex').concat(flat(NL, 'deRules', 'ex')) },
  { id: 'scenario.them-line', where: { 'src/ui/scenario.js': 3 }, list: NL => [].concat(...NL.content.scenarios.map(s => s.steps.filter(st => st.them).map(st => ({ text: st.them.be || st.them.nl, unit: null })))) },
  { id: 'scenario.your-choice', where: { 'src/ui/scenario.js': 2 }, list: NL => [].concat(...NL.content.scenarios.map(s => [].concat(...s.steps.filter(st => st.you).map(st => st.you.choices.map(ch => ({ text: ch.nl, unit: null })))))) },
  { id: 'scenario.reply-line', where: { 'src/ui/scenario.js': 1 }, list: NL => [].concat(...NL.content.scenarios.map(s => [].concat(...s.steps.filter(st => st.you).map(st => st.you.choices.filter(ch => ch.reply).map(ch => ({ text: ch.reply.be || ch.reply.nl, unit: null })))))) },
  { id: 'listen.clip', where: { 'src/ui/listen.js': 1 }, list: NL => NL.content.listenClips().map(c => ({ text: c.be || c.nl, unit: null })) },
  { id: 'listen.shadow-model', where: {}, list: NL => NL.content.listenClips().map(c => ({ text: c.nl, unit: null })) },
  { id: 'doctor.test', where: { 'src/ui/doctor.js': 1 }, list: () => [{ text: DOCTOR_TEST, unit: null }] }
];

/* La page, chargée comme les suites la chargent ; avec des réglages, elle est rafraîchie. */
function page(root, meta) {
  const browser = require(path.resolve(root, 'test/lib/browser'));
  const NL = browser.open({ root: path.resolve(root), now: Date.parse('2026-10-05T08:00:00Z'), byId: 'stub' }).NL;
  if (meta) { NL.state.setMeta(meta); NL.content.refresh(); }
  return NL;
}

/* Les lignes d'une page : un texte vide ou qui n'en est pas un est laissé de côté. */
function rows(NL, sites) {
  const known = {};
  NL.content.units.forEach(u => { known[u.id] = true; });
  const out = [];
  (sites || SITES).forEach(site => {
    site.list(NL).forEach(r => {
      if (typeof r.text !== 'string' || !r.text) return;
      if (r.unit !== null && r.unit !== undefined && !known[r.unit]) throw new Error('unité inconnue : ' + r.unit + ' (' + site.id + ')');
      out.push({ site: site.id, text: r.text, unit: r.unit === undefined ? null : r.unit });
    });
  });
  return out;
}

/* Les textes distincts, dans l'ordre des SITES puis de chaque liste. La page est chargée deux fois,
   sans réglage (elle met Tom, Gent et Novatech) puis avec trois jetons : un texte qui en porte un
   est « à jeton » (appel C36 : la page ne le joue que tant que les noms sont ceux par défaut). */
function strings(root, sites) {
  const NLa = page(root);
  const a = rows(NLa, sites);
  const b = rows(page(root, SENTINELS), sites);
  if (a.length !== b.length) throw new Error('les deux chargements ne donnent pas le même nombre de lignes : ' + a.length + ' et ' + b.length);
  const order = {};
  NLa.content.units.forEach((u, i) => { order[u.id] = i; });
  const byText = new Map();
  a.forEach((r, i) => {
    let s = byText.get(r.text);
    if (!s) { s = { text: r.text, sites: [], unit: null, token: false }; byText.set(r.text, s); }
    if (s.sites.indexOf(r.site) < 0) s.sites.push(r.site);
    if (r.unit !== null && (s.unit === null || order[r.unit] < order[s.unit])) s.unit = r.unit;
    if (SENTINEL_RX.test(b[i].text)) s.token = true;
  });
  return Array.from(byText.values());
}

/* Les appels de chaque fichier de src/, parcourus en profondeur, dans l'ordre. */
function count(root) {
  const out = {};
  const walk = rel => {
    fs.readdirSync(path.resolve(root, rel), { withFileTypes: true }).sort((x, y) => (x.name < y.name ? -1 : x.name > y.name ? 1 : 0)).forEach(e => {
      const r = rel + '/' + e.name;
      if (e.isDirectory()) { walk(r); return; }
      if (!/\.js$/.test(e.name)) return;
      const src = fs.readFileSync(path.resolve(root, r), 'utf8');
      const n = [CALL, BOTH, ATTR].reduce((sum, rx) => sum + (src.match(rx) || []).length, 0);
      if (n > 0) out[r] = n;
    });
  };
  walk('src');
  return out;
}

function declared(sites) {
  const out = Object.assign({}, ROUTER);
  (sites || SITES).forEach(s => Object.keys(s.where).forEach(f => { out[f] = (out[f] || 0) + s.where[f]; }));
  return out;
}

function unaccounted(root, sites, found) {
  const a = found || count(root), b = declared(sites);
  const files = Object.keys(Object.assign({}, a, b)).sort();
  const out = [];
  files.forEach(f => {
    const x = a[f] || 0, y = b[f] || 0;
    if (x > y) out.push(f + ' : ' + x + ' appel(s) ou data-say, ' + y + ' déclaré(s) : ' + (x - y) + ' de plus que les SITES de tools/audio/lib/spoken.js');
    else if (x < y) out.push(f + ' : ' + x + ' appel(s) ou data-say, ' + y + ' déclaré(s) : les SITES en déclarent ' + (y - x) + ' de trop');
  });
  return out;
}

module.exports = { SITES, strings, rows, page, count, declared, unaccounted, ROUTER, DOCTOR_TEST, CALL, BOTH, ATTR };
