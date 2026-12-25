/* La sauvegarde du premier jour de la vérification de la sortie (D54) : un enregistrement à
   l'échelon 3 pour chaque élément des unités 1 à 45, à revoir dans 56 jours, rien des unités 46 à 56,
   ni nom, ni ville, ni entreprise. Écrite par NL.state.exportAll() de l'app elle-même, dans le
   dossier temporaire du système : jamais dans un dépôt, jamais commitée.
     node tools/learner-pass/backup.js <dépôt> <sortie.json> */
const fs = require('fs'), path = require('path');

/* Les unités 1 à MET_UNTIL sont rencontrées ; la première séance est celle de l'unité suivante. */
const MET_UNTIL = 45;
const DAY = 86400000;

/* Vrai si `out` se trouverait dans un dépôt : on remonte du dossier existant le plus profond (son
   chemin réel, un lien compris) en cherchant .git, dossier ou fichier de worktree. */
function insideRepo(out) {
  let dir = path.dirname(path.resolve(out));
  while (!fs.existsSync(dir)) {
    const up = path.dirname(dir);
    if (up === dir) break;
    dir = up;
  }
  try { dir = fs.realpathSync(dir); } catch (e) { /* le chemin tel quel */ }
  for (;;) {
    if (fs.existsSync(path.join(dir, '.git'))) return true;
    const up = path.dirname(dir);
    if (up === dir) return false;
    dir = up;
  }
}

/* L'état exporté d'une page qui a rencontré les unités 1 à MET_UNTIL. */
function makeBackup(root) {
  const browser = require(path.join(path.resolve(root), 'test', 'lib', 'browser.js'));
  const B = browser.open({ root: path.resolve(root), seed: browser.SEED, skip: [browser.APP] });
  const NL = B.NL, now = Date.now();
  const unitN = id => NL.content.units.find(u => u.id === id).n;
  NL.content.allItems().filter(it => unitN(it.unit) <= MET_UNTIL).forEach(it => {
    const r = NL.srs.seed(it, 3);
    r.interval = 56 * DAY;
    r.due = now + 56 * DAY;
    NL.state.setRec(r);
  });
  return JSON.parse(JSON.stringify(NL.state.exportAll()));
}

if (require.main === module) {
  const root = process.argv[2], out = process.argv[3];
  if (!root || !out) { console.log('usage: node tools/learner-pass/backup.js <repository> <out.json>'); process.exit(1); }
  if (insideRepo(out)) {
    console.log('  PROBLEM: ' + path.basename(out) + ' would be written inside a repository: a backup is never committed. Choose a folder outside every repository, such as the system temp folder.');
    process.exit(1);
  }
  const data = makeBackup(root);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(data));
  console.log('BACKUP WRITTEN: ' + data.srs.length + ' items of units 1 to ' + MET_UNTIL + ', none of units ' + (MET_UNTIL + 1) + ' to 56, no personal data');
}

module.exports = { insideRepo, makeBackup, MET_UNTIL };
