/* Les ids du cours : ceux qu'un fichier de src/content/ écrit, et ceux que test/data/ids.tsv épingle.

     const { idsIn, plan, append } = require('./ids');
     idsIn(file)         les ids qu'un fichier du cours écrit, chaque id: '…' de son texte, lu sans l'exécuter (un Set) ;
                         sert lib/grammar.js et lib/scenarios.js
     plan(repo, rows)    rows = [{ id, nl }] : lève l'erreur d'un id épinglé à un autre néerlandais, n'écrit rien, et rend
                         { count, commit() } ; commit() ajoute les lignes qui manquent. Qui écrit d'autres fichiers appelle plan
                         d'abord et commit en dernier, pour qu'un échec entre les deux ne laisse pas ids.tsv seul écrit.
     append(repo, rows)  plan puis commit : ajoute à test/data/ids.tsv ce qu'il n'a pas, dans l'ordre, avec ses fins de ligne, et rend
                         combien. Un id déjà épinglé au même néerlandais n'ajoute rien. */
const fs = require('fs'), path = require('path');
const { eolOf } = require('./table');

const IDS = path.join('test', 'data', 'ids.tsv');

const idsIn = file => new Set(Array.from(fs.readFileSync(file, 'utf8').matchAll(/\bid:\s*'([^']+)'/g), m => m[1]));

function plan(repo, rows) {
  const file = path.join(repo, IDS), text = fs.readFileSync(file, 'utf8'), eol = eolOf(text);
  const pinned = new Map(text.split(/\r?\n/).filter(Boolean).map(l => l.split('\t')));
  const added = [];
  rows.forEach(({ id, nl }) => {
    if (!pinned.has(id)) { added.push(id + '\t' + nl); return; }
    if (pinned.get(id) !== nl) throw new Error('test/data/ids.tsv pins ' + id + ' to « ' + pinned.get(id) + ' », and Merge writes « ' + nl + ' » there');
  });
  const commit = () => {
    if (added.length) fs.writeFileSync(file, text + (text && !/\r?\n$/.test(text) ? eol : '') + added.map(l => l + eol).join(''));
  };
  return { count: added.length, commit };
}

function append(repo, rows) {
  const p = plan(repo, rows);
  p.commit();
  return p.count;
}

module.exports = { idsIn, plan, append };
