/* Le genre phrases-a2 : les cinq phrases de chacune des unités 35 à 56 (UNITS du genre words-a2), prises dans
   Tatoeba, frère du genre phrases par la même usine (tools/content/lib/phrases.js, voir l'en-tête de
   tools/content/kinds/phrases.js). Merge récrit src/content/phrases.a2.js entier, les lignes <unité>:p<i> de
   test/data/ids.tsv et docs/attribution/tatoeba-phrases.a2.tsv entier ; les fichiers du genre phrases, A1, ne
   bougent pas. Les lignes imprimées sont en anglais, comme celles du kit. */
const { UNITS } = require('./words-a2');

module.exports = require('../lib/phrases').kind({
  units: UNITS,
  file: 'phrases.a2.js',
  lexicon: 'lexicon.a2.js',
  credit: 'tatoeba-phrases.a2.tsv',
  head: [
    '/* Phrases des unités 35 à 56, prises dans Tatoeba (docs/attribution/tatoeba-phrases.a2.tsv les crédite).',
    '   Même forme que les phrases de lexicon.a1.js, plus src, le numéro de la phrase de Tatoeba.',
    '   Écrit par la fusion du genre phrases-a2 (tools/content/kinds/phrases-a2.js) depuis ses lignes prises :',
    '   une correction passe par ses lignes, jamais par ce fichier (CLAUDE.md). Les unités de',
    '   lexicon.a2.js gardent phrases: [] dans leur fichier ; U range les phrases de chaque unité dans sa',
    '   liste au chargement, et lève une erreur, avec l’id de l’unité, quand l’unité manque. */'
  ]
});
