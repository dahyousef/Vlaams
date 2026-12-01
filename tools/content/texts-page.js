/* La page des textes : chaque texte écrit d'un espace de travail, entier, pour la porte où le
   mainteneur les lit tous (D15, D34). Les textes ne sont pas encore dans texts.js : l'outil de
   lecture, qui montre les tables à HEAD, n'en montrerait rien.
     node tools/content/texts-page.js <dépôt> <espace de travail>
   Lit <espace de travail>/drafts/texts, unité par unité dans l'ordre du cours : chaque phrase en
   néerlandais (jetons non remplis), en anglais et en français ; puis les mots hors des unités 1 à n,
   chacun avec son sens. N'écrit rien. Sort avec 1, et ses lignes « fail », quand le genre n'est pas
   lisible (un lot qui ne passe pas Check, une ligne non réglée). Ses lignes sont du Markdown, en
   anglais, comme celles de l'outil de lecture. */
const path = require('path');
const kit = require('./lib/kit');
const { course } = require('./lib/course');

const USAGE = 'usage: node tools/content/texts-page.js <repo> <WS>';
const [repo, ws, more] = process.argv.slice(2);
if (!repo || !ws || more !== undefined) { console.log(USAGE); process.exit(1); }

function page() {
  const r = kit.readKind(repo, path.join(path.resolve(ws), 'drafts', 'texts'));
  const fails = r.lines.filter(l => /^fail /.test(l));
  r.rows.filter(x => x.why).forEach(x => fails.push('fail texts ' + x.input.id + ': unsettled, ' + x.why));
  if (fails.length) return { ok: false, lines: fails };
  const C = course(repo), G = C.NL.gloss, T = require(path.join(path.resolve(repo), 'test', 'lib', 'texts'));
  const K = T.facts(C.NL, path.resolve(repo));
  const pair = o => ['en', 'fr'].map(l => (typeof o === 'string' ? G.of(C.NL.content.byId(o), l) : o[l])).join(' · ');
  const rows = r.rows.slice().sort((a, b) => a.input.unit - b.input.unit);
  const lines = ['# Texts', '', rows.length + ' texts: ' + rows.filter(x => x.row).length + ' taken, ' + rows.filter(x => x.drop).length + ' dropped. Each in full, its Dutch with its tokens unfilled, then its English and its French, then the words outside its units.'];
  rows.forEach(x => {
    const i = x.input, s = (x.row || x.dropped || {}).sentences || [];
    lines.push('', '## Unit ' + i.unit + ': ' + i.name.en + ' · ' + i.name.fr + ' (' + i.id + ')', '');
    const c = T.count(s, i.unit - 1, K);
    lines.push((x.drop ? 'Dropped' : 'Taken') + (x.ruling ? ', ruled ' + x.ruling.ruling + ' on ' + x.ruling.date + (x.ruling.words ? ': ' + x.ruling.words : '') : '') +
      '. ' + c.words + ' words, ' + c.outside.length + ' outside units 1 to ' + i.unit + '.');
    if (x.row && x.row.unsure) lines.push('', 'Unsure: ' + x.row.unsure);
    lines.push('');
    s.forEach((e, k) => { lines.push((k + 1) + '. ' + e.nl, '   - ' + e.en, '   - ' + e.fr); });
    const glossed = [];
    s.forEach(e => K.textWords(e.nl).forEach((w, k) => {
      const ref = e.words[k];
      const key = typeof ref === 'string' ? 'item:' + ref : ref ? 'gloss:' + w.toLowerCase() : '';
      if (c.outside.indexOf(key) < 0 || glossed.some(g => g.key === key)) return;
      glossed.push({ key, line: '- `' + w + '`: ' + (typeof ref === 'string' ? ref + ', unit ' + (K.items.get(ref).ui + 1) + ', ' : 'own gloss, ') + pair(ref) });
    }));
    if (glossed.length) lines.push('', 'Outside its units:', '');
    glossed.forEach(g => lines.push(g.line));
  });
  return { ok: true, lines };
}

try {
  const out = page();
  out.lines.forEach(l => console.log(l));
  process.exit(out.ok ? 0 : 1);
} catch (e) { console.log('fail texts-page -: ' + e.message); process.exit(1); }
