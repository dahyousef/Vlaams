/* Le plus long silence d'une suite, contre la borne de `docs/agents/plan-runs/wait-suite.sh`, mesuré une fois (#177).
   wait-suite.sh prend un long silence du fichier de la suite pour une suite pendue : une suite longue écrit donc au fil
   de son travail, et mesure elle-même ce qu'elle reste sans rien écrire.

     const { meter } = require('./lib/silence');
     const silence = meter(ROOT);   le compte part de cet appel
     silence.wrote()                à chaque écriture de la suite
     silence.writer(before)         la fonction say(s) de la suite : elle compte l'écriture et écrit s et un saut de ligne.
                                    before, si elle est donnée, rend ce qui précède s (lang.js : le saut de ligne d'une
                                    ligne de progression restée ouverte)
     silence.measure()              à la fin : { silent, bound, within }. silent, le plus long silence en secondes,
                                    celui qui court encore compris ; bound, le silence par défaut de wait-suite.sh,
                                    lu dans son SILENCE ; within, silent sous la moitié de bound. La moitié : un
                                    silence qui l'atteint laisse le prochain contenu déclencher l'alarme à tort.

   Chaque suite imprime sa ligne et fait son contrôle dans sa langue : lang.js et pace.js en français, journey.js en anglais. */
const fs = require('fs'), path = require('path');

function meter(root) {
  let last = Date.now(), longest = 0;
  const wrote = () => { const now = Date.now(); longest = Math.max(longest, now - last); last = now; };
  const measure = () => {
    const bound = Number((fs.readFileSync(path.join(root, 'docs/agents/plan-runs/wait-suite.sh'), 'utf8').match(/SILENCE="[^"]*:-([0-9]+)/) || [])[1]);
    wrote();
    const silent = Math.round(longest / 1000);
    return { silent, bound, within: bound > 0 && silent < bound / 2 };
  };
  const writer = before => s => { wrote(); process.stdout.write((before ? before() : '') + s + '\n'); };
  return { wrote, writer, measure };
}

module.exports = { meter };
