/* La table de faits de / het, lue une fois pour toutes : test/data/dehet.tsv.
   Utilisée par test/dehet.js et par le genre words du kit de contenu.

     load(root)   la Map mot (en minuscules) -> 'de' | 'het' | 'both' ; le fichier doit exister
     VERIFIED     les noms absents du Wiktionnaire, vérifiés à la main : mot (en minuscules) -> [article, raison].
                  La raison est obligatoire : sans elle, cette liste redevient l'endroit où l'on enterre les erreurs. */
const fs = require('fs'), path = require('path');

function load(root) {
  const table = new Map();
  fs.readFileSync(path.join(root, 'test', 'data', 'dehet.tsv'), 'utf8').split('\n').forEach(l => {
    if (!l || l[0] === '#') return;
    const [w, g] = l.split('\t');
    if (w && g) table.set(w, g.trim());
  });
  return table;
}

/* Noms absents du Wiktionnaire, vérifiés à la main. */
const VERIFIED = {
  'nederlands':     ['het', 'nom de langue — toujours het : het Nederlands, het Frans'],
  'frans':          ['het', 'nom de langue — toujours het'],
  'koffiekoek':     ['de',  'belgicisme absent du Wiktionnaire ; de koffiekoek (Van Dale)'],
  'containerpark':  ['het', 'belgicisme ; composé de het park, qui impose le genre'],
  'match':          ['de',  'belgicisme pour wedstrijd ; de match'],
  'verhuurder':     ['de',  'nom d’agent en -der ; de verhuurder (nl.wiktionary, [m])'],
  'mutualiteit':    ['de',  'nom en -iteit, toujours de ; de mutualiteit (nl.wiktionary, [v])'],
  'interimkantoor': ['het', 'composé de het kantoor, qui impose le genre ; het interimkantoor (nl.wiktionary, [o])'],
  'proefperiode':   ['de',  'composé de de periode, qui impose le genre ; de proefperiode (nl.wiktionary, [v])'],
  'fitness':        ['de',  'anglicisme ; de fitness (nl.wiktionary donne [v] et [m], jamais het)'],
  'webshop':        ['de',  'composé de de shop, qui impose le genre ; de webshop (nl.wiktionary, [m])'],
  'kleren':         ['de',  'pluriel, qui prend de ; le singulier est het kleed'],
  'klantendienst':  ['de',  'composé de de dienst, qui impose le genre ; la klantendienst, le service clientèle'],
  'wegenwerken':    ['de',  'pluriel, qui prend de ; les wegenwerken, les travaux de voirie'],
  'stoemp':         ['de',  'plat belge ; nom de matière sans genre au Wiktionnaire, de comme de puree'],
  'speculoos':      ['de',  'nl.wiktionary donne le masculin puis le neutre ; le cours prend de, et het s’entend aussi']
};

module.exports = { load, VERIFIED };
