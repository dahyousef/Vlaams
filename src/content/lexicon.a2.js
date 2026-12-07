/* Lexique A2, unités 35 à 56. Même forme que lexicon.a1c.js.
   Écrit par la fusion du genre words-a2 (tools/content/kinds/words-a2.js) depuis ses lignes prises : une
   correction passe par ses lignes, jamais par ce fichier (CLAUDE.md). Les unités gardent grammar: [] ici ;
   leurs règles et leurs phrases viendront de leurs genres (plans 5b2 et 5b3). */
NL.content = NL.content || {};
NL.content.units = NL.content.units || [];
(function () {
  'use strict';
  const W = (nl, g, art) => ({ kind: 'word', nl, ...NL.gloss.pair(g), art });
  const U = o => NL.content.units.push(o);
})();
