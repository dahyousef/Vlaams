/* Merge : écrit les lignes réglées d'un genre dans ses tables (src/content/<table>.js).
     node tools/content/merge.js <dépôt> <dossier du genre>
   Refuse sans rien écrire un genre jamais coupé, un lot qui ne passe pas Check, une ligne
   non réglée, une ligne dont la source a changé depuis Split et une valeur qu'une table ne
   sait pas écrire.
   Le code de sortie est posé, et le processus finit quand sa boucle se vide : sous Node 24,
   process.exit peut ne jamais rendre la main (nodejs/node#64274, test/tools/fanout.js). */
const path = require('path');
const kit = require('./lib/kit');

const [repo, kindDir] = process.argv.slice(2);
if (!repo || !kindDir) { console.log('usage: node tools/content/merge.js <repo> <kind folder>'); process.exitCode = 1; }
else {
  try {
    const r = kit.merge(repo, path.resolve(kindDir));
    r.lines.forEach(l => console.log(l));
    process.exitCode = r.ok ? 0 : 1;
  } catch (e) { console.log('fail ' + path.basename(kindDir) + ' -: ' + e.message); process.exitCode = 1; }
}
