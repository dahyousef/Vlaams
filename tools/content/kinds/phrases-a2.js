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
  range: '35 à 56',
  name: 'phrases-a2'
});
