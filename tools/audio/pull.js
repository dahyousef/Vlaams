/* Ôter un enregistrement que le mainteneur entend mal (D92), ou le rendre à la fabrication.
     node tools/audio/pull.js <dépôt> <texte> <ses mots>     la chaîne va dans held.tsv, son paquet est refait sans elle
     node tools/audio/pull.js <dépôt> <texte> --again        une chaîne tenue ou non confirmée : la prochaine fabrication la refait
   Ni voix, ni paquet, ni ffmpeg : seulement les octets versionnés. Les constantes de test/recordings.js bougent avec. */
const fs = require('fs'), path = require('path');
const { pull, again, stamps } = require('./lib/run');
const { parseCorrections } = require('./lib/reading');
const { PINS } = require('./lib/pins');
const { split } = require('./lib/packs');
const spoken = require('./lib/spoken');

const [repo, text, why] = process.argv.slice(2);
/* un drapeau mal tapé ou des blancs ne sont pas les mots du mainteneur */
if (!repo || !text || !why || !why.trim() || (/^--/.test(why) && why !== '--again') || process.argv.length > 5) { console.log('usage: node tools/audio/pull.js <repo> <text> <why> | <repo> <text> --again'); process.exitCode = 1; }
else (async () => {
  const root = path.resolve(repo);
  try {
    const strings = spoken.strings(root), all = split(strings, spoken.page(root).content.units.map(u => u.id));
    const fixed = parseCorrections(fs.readFileSync(path.join(root, 'tools', 'audio', 'corrections.tsv'), 'utf8').split('\r').join(''));
    const stampOf = stamps(strings, t => fixed.get(t) || [], PINS);
    console.log(await (why === '--again' ? again(root, all, text, stampOf) : pull(root, all, text, why, Date.now(), stampOf)));
  } catch (e) { console.log('refused: ' + e.message); process.exitCode = 1; }
})();
