/* Ôter un enregistrement que le mainteneur entend mal (D92), ou le rendre à la fabrication.
     node tools/audio/pull.js <dépôt> <texte> <ses mots>     la chaîne va dans held.tsv, son paquet est refait sans elle
     node tools/audio/pull.js <dépôt> <texte> --again        la chaîne sort de held.tsv : la prochaine fabrication la refait
   Ni voix, ni paquet, ni ffmpeg : seulement les octets versionnés. Les constantes de test/recordings.js bougent avec. */
const path = require('path');
const { pull, again } = require('./lib/run');
const { split } = require('./lib/packs');
const spoken = require('./lib/spoken');

const [repo, text, why] = process.argv.slice(2);
if (!repo || !text || !why || process.argv.length > 5) { console.log('usage: node tools/audio/pull.js <repo> <text> <why> | <repo> <text> --again'); process.exitCode = 1; }
else {
  const root = path.resolve(repo);
  try {
    const all = split(spoken.strings(root), spoken.page(root).content.units.map(u => u.id));
    console.log(why === '--again' ? again(root, all, text) : pull(root, all, text, why, Date.now()));
  } catch (e) { console.log('refused: ' + e.message); process.exitCode = 1; }
}
