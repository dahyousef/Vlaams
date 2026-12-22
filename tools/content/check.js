/* Check : vérifie chaque fichier d'un lot, sans rien écrire.
     node tools/content/check.js <dossier du lot>
   Le dépôt est celui qui contient ce script ; le genre est le nom du dossier parent du lot.
   Imprime « ok <fichier> … » ou « fail <fichier> <id>: <pourquoi> » par fichier, et sort
   avec 1 s'il y a un « fail ».
   Le code de sortie est posé, et le processus finit quand sa boucle se vide : sous Node 24,
   process.exit peut ne jamais rendre la main (nodejs/node#64274, test/tools/fanout.js). */
const path = require('path');
const kit = require('./lib/kit');

const batchDir = process.argv[2];
if (!batchDir) { console.log('usage: node tools/content/check.js <batch folder>'); process.exitCode = 1; }
else {
  try {
    const r = kit.check(path.resolve(__dirname, '..', '..'), path.resolve(batchDir));
    r.lines.forEach(l => console.log(l));
    process.exitCode = r.ok ? 0 : 1;
  } catch (e) { console.log('fail ' + path.basename(batchDir) + ' -: ' + e.message); process.exitCode = 1; }
}
