/* Le contrôle du son (D84) : ce que le reconnaisseur écrit, comparé au texte, et l'ordre des essais. Des règles
   seulement : la voix et le reconnaisseur sont donnés (`deps`), si bien que les tests les jouent sans son.

     words(text, respellings)         les mots d'un texte, pour la comparaison
     same(text, heard, respellings)   vrai si la transcription rend le texte
     differ(text, heard, respellings) les mots qui diffèrent : ceux du texte, puis « +mot » pour ceux qu'elle ajoute
     await check(p, out, deps)        { state, reason, heard } ; l'MP3 qui part est dans `out`, sauf pour « held »
     basis(p, respellings, rules)     ce qui décide d'une chaîne sans changer son cachet ; rules : RULES par défaut
     deps = { make(file, voice) → Promise, hear(file) → Promise(texte), respellings }        voice : 'b' ou 'a'

   Ne comptent pas : la casse, la ponctuation, la forme de l'apostrophe, un trait d'union, un nombre écrit en chiffres
   (1 vaut een comme één, mais één n'est pas een : ils se disent autrement),
   une graphie de tools/audio/respellings.tsv (elle n'y entre que par une décision du contrôleur de la run, sur ce qui
   est écrit, jamais à l'oreille), et le texte écrit en boucle : le reconnaisseur répète un clip très court. */
const fs = require('fs');
const { sha256 } = require('./packs');
const { PINS, VOICE_A } = require('./pins');

const ONES = ['nul', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf', 'dertien', 'veertien', 'vijftien', 'zestien', 'zeventien', 'achttien', 'negentien'];
const TENS = ['', '', 'twintig', 'dertig', 'veertig', 'vijftig', 'zestig', 'zeventig', 'tachtig', 'negentig'];
/* Un entier de 0 à 999 999 en un mot, sans tréma : la comparaison ôte aussi celui du texte. */
function numeral(n) {
  if (n < 20) return ONES[n];
  if (n < 100) return (n % 10 ? ONES[n % 10] + 'en' : '') + TENS[Math.floor(n / 10)];
  if (n < 1000) return (n < 200 ? '' : ONES[Math.floor(n / 100)]) + 'honderd' + (n % 100 ? numeral(n % 100) : '');
  return (n < 2000 ? '' : numeral(Math.floor(n / 1000))) + 'duizend' + (n % 1000 ? numeral(n % 1000) : '');
}
const NUMBER = /^(?:.*(?:honderd|duizend).*|.*(?:twintig|dertig|veertig|vijftig|zestig|zeventig|tachtig|negentig))$/;

function words(text, respellings) {
  return String(text).normalize('NFC').toLowerCase().replace(/[’‘`´]/g, '\'')
    .replace(/(\d)\.(?=\d{3}(?!\d))/g, '$1').replace(/-/g, '').replace(/[^\p{L}\p{N}' ]+/gu, ' ')
    .split(/\s+/).map(w => w.replace(/^'+|'+$/g, '')).filter(Boolean)
    .map(w => /^0*1$/.test(w) ? '1' : /^\d{1,6}$/.test(w) ? numeral(Number(w)) : NUMBER.test(w) ? w.replace(/ë/g, 'e') : w)
    .map(w => (respellings && respellings.get(w)) || w);
}

/* Deux mots égaux : le chiffre 1 ne dit pas s'il faut lire een ou één. */
const ONE = new Set(['1', 'een', 'één']);
const equal = (a, b) => a === b || (ONE.has(a) && ONE.has(b) && (a === '1' || b === '1'));

function same(text, heard, respellings) {
  const a = words(text, respellings), b = words(heard, respellings), n = a.length;
  if (!n || b.length < n) return false;
  return b.every((w, i) => equal(w, a[i % n]) || (i >= n && i === b.length - 1 && a[i % n].indexOf(w) === 0));
}

/* D'un alignement mot à mot : les mots du texte que la transcription ne rend pas, ceux qu'elle ajoute, et combien de
   changements il demande. */
function compare(text, heard, respellings) {
  const a = words(text, respellings), b = words(heard, respellings), n = a.length, m = b.length;
  const D = Array.from({ length: n + 1 }, (x, i) => Array.from({ length: m + 1 }, (y, j) => i === 0 ? j : j === 0 ? i : 0));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (equal(a[i - 1], b[j - 1]) ? 0 : 1));
  const gone = [], more = [];
  let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && equal(a[i - 1], b[j - 1]) && D[i][j] === D[i - 1][j - 1]) { i--; j--; }
    else if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + 1) { gone.push(a[i - 1]); i--; j--; }
    else if (i > 0 && D[i][j] === D[i - 1][j] + 1) { gone.push(a[i - 1]); i--; }
    else { more.push(b[j - 1]); j--; }
  }
  return { gone: gone.reverse(), more: more.reverse(), distance: D[n][m] };
}
const differ = (text, heard, respellings) => { const c = compare(text, heard, respellings); return c.gone.concat(c.more.map(w => '+' + w)); };

/* Une transcription sur une ligne : la table n'a ni tabulation ni retour. */
const flat = s => String(s).replace(/\s+/g, ' ').trim();

/* L'ordre des essais, pour une chaîne préparée par reading.plan (`p`).
   - un mot mal lu (misread) : la chaîne est tenue, sans son ;
   - un seul mot : la lecture décide seule ;
   - deux mots ou plus : la voix du cours, deux essais ; puis la voix A, deux essais. La voix A rendue et pas celle du
     cours : tenue. Aucune des deux : tenue si le dictionnaire contredit un mot (wrong), sinon « unconfirmed », avec
     l'essai le plus proche du texte.
   Un mot que la correction n'a pas pu atteindre est nommé dans la raison, quel que soit l'état. */
async function check(p, out, deps) {
  const note = p.uncorrected.length ? 'uncorrected: ' + p.uncorrected.join(', ') : '';
  if (p.misread.length) return { state: 'held', reason: 'misread: ' + p.misread.join(', '), heard: '' };
  if (p.single) {
    if (p.wrong.length) return { state: 'held', reason: 'reading: ' + p.wrong.join(', '), heard: '' };
    await deps.make(out, 'b');
    return p.none.length ? { state: 'unconfirmed', reason: 'no dictionary: ' + p.none.join(', '), heard: '' } : { state: 'confirmed', reason: note, heard: '' };
  }
  const right = heard => same(p.spoken, heard, deps.respellings);
  const because = (kind, words) => kind + ': ' + words.join(', ') + (note ? '; ' + note : '');
  const second = out + '.2', other = out + '.a', temp = [second, other];
  try {
    await deps.make(out, 'b');
    const one = flat(await deps.hear(out));
    if (right(one)) return { state: 'confirmed', reason: note, heard: one };
    await deps.make(second, 'b');
    if (fs.readFileSync(second).equals(fs.readFileSync(out))) throw new Error('the second try of ' + JSON.stringify(p.spoken) + ' has the bytes of the first');
    const two = flat(await deps.hear(second));
    if (right(two)) { fs.renameSync(second, out); return { state: 'confirmed', reason: note, heard: two }; }
    for (let k = 0; k < 2; k++) {
      await deps.make(other, 'a');
      if (right(await deps.hear(other))) { fs.unlinkSync(out); return { state: 'held', reason: because('second voice', differ(p.spoken, one, deps.respellings)), heard: one }; }
    }
    if (p.wrong.length) { fs.unlinkSync(out); return { state: 'held', reason: because('both voices', p.wrong), heard: one }; }
    const far = [one, two].map(h => compare(p.spoken, h, deps.respellings).distance);
    if (far[1] < far[0]) fs.renameSync(second, out);
    const best = far[1] < far[0] ? two : one;
    return { state: 'unconfirmed', reason: because('not given back', differ(p.spoken, best, deps.respellings)), heard: best };
  } finally { temp.forEach(f => { if (fs.existsSync(f)) fs.unlinkSync(f); }); }
}

/* Les règles qui jugent : ce fichier, la voix A et le reconnaisseur. Aucun cachet ne les porte : un état laissé au travail
   sous d'autres règles n'est pas repris (lib/run.js), et ce qui est versionné reste. */
const rulesOf = (code, pinned) => sha256(JSON.stringify([code.split('\r').join(''), Object.keys(pinned).filter(k => /^ear\//.test(k) || k === VOICE_A.ONNX || k === VOICE_A.CONFIG).map(k => pinned[k].sha256)]));
const RULES = rulesOf(fs.readFileSync(__filename, 'utf8'), PINS);
const basis = (p, respellings, rules) => sha256(JSON.stringify([p.uncorrected, p.wrong, p.misread, p.none, Array.from(respellings), rules || RULES])).slice(0, 16);

module.exports = { numeral, words, same, differ, compare, check, basis, rulesOf };
