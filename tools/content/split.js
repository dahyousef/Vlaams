/* Split : coupe la source d'un genre en lots, une fois.
     node tools/content/split.js <dépôt> <dossier du genre> [<id>…]
   Le genre est le nom du dossier (…/drafts/flemish → tools/content/kinds/flemish.js).
   Des ids nommés ne coupent que leurs lignes. Imprime « <lot> <lignes> » par lot ; sur un
   dossier déjà coupé, n'écrit rien et imprime ses lignes, ou, si des ids nommés ne sont pas
   exactement ceux de ses lots, une ligne fail qui dit la différence. Avec des ids nommés, une
   ligne fail nomme aussi le lot dont l'entrée manque ou ne se lit pas.
   Le code de sortie est posé, et le processus finit quand sa boucle se vide : sous Node 24,
   process.exit peut ne jamais rendre la main (nodejs/node#64274, test/tools/fanout.js). */
const path = require('path');
const kit = require('./lib/kit');

const [repo, kindDir, ...ids] = process.argv.slice(2);
if (!repo || !kindDir) { console.log('usage: node tools/content/split.js <repo> <kind folder> [<id>…]'); process.exitCode = 1; }
else {
  try {
    const r = kit.split(repo, path.resolve(kindDir), ids);
    r.lines.forEach(l => console.log(l));
    process.exitCode = r.ok ? 0 : 1;
  } catch (e) { console.log('fail ' + path.basename(kindDir) + ' -: ' + e.message); process.exitCode = 1; }
}
