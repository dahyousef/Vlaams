/* Les fichiers épinglés de tools/audio/lib/pins.js (PINS), dans .cache/voice/ et .cache/ear/.
     node tools/audio/fetch.js <dépôt> [<nom>…] [--from <dossier>]
   Sans nom, tous les fichiers (la voix, la seconde voix, le reconnaisseur) ; un nom est une clé (« voice/MODEL_CARD ») ou son
   préfixe. --from copie les fichiers d'un dossier où ils sont déjà, au lieu de les télécharger ; chacun
   est vérifié de la même façon.
   Le code de sortie est posé, et process.exit n'est jamais appelé (#195), comme dans le kit : le
   processus finit quand sa boucle se vide. */
const path = require('path');
const cache = require(path.join(__dirname, '..', 'content', 'lib', 'cache'));
const { PINS } = require('./lib/pins');

const args = process.argv.slice(2);
const at = args.indexOf('--from');
const from = at >= 0 ? args[at + 1] : null;
const rest = at >= 0 ? args.slice(0, at).concat(args.slice(at + 2)) : args;
if (!rest.length || (at >= 0 && !from)) { console.log('usage: node tools/audio/fetch.js <repo> [<name>...] [--from <folder>]'); process.exitCode = 1; }
else {
  cache.fetchPinned(rest[0], PINS, rest.slice(1), { from }).then(r => {
    r.lines.forEach(l => console.log(l));
    process.exitCode = r.ok ? 0 : 1;
  }, e => { console.log('fail - : ' + e.message); process.exitCode = 1; });
}
