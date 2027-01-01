/* Le genre phrases : les cinq phrases de chacune des unités 13 à 34 (UNITS du genre words), prises
   dans Tatoeba. La tâche « FAN phrases » du plan 4c en écrit les lignes ; l'usine des genres de phrases
   (tools/content/lib/phrases.js) les coupe, les vérifie et les fond, comme pour phrases-a2 : ce module ne
   lui donne que les réglages du genre A1, ses unités, ses fichiers et son en-tête. Sa source n'est pas
   un item du cours mais une unité (sourceOf, comme words) : une ligne est l'unité entière, et son id
   est celui de l'unité. Un Split nommé coupe aussi une unité fondue avec current, ses phrases telles que le cours les tient, et sa
   Merge ne récrit que cette unité et laisse ids.tsv tel qu'il est.
   Split range pour chaque unité sans phrase jusqu'à MAX candidates de l'extrait de Tatoeba
   (tools/content/tatoeba.js), chacune avec ses traductions liées ; le rédacteur en prend cinq, telles
   que Tatoeba les écrit, avec leur anglais et leur français liés, ou, quand Tatoeba n'en lie qu'un
   (D17), l'autre écrit par le rédacteur. Une ligne écrite :
     phrases   5 × { src, nl, en, enSrc, fr, frSrc } : src le numéro de la phrase néerlandaise, nl son
               texte tel quel, enSrc (frSrc) le numéro de la traduction liée, ou null quand Tatoeba
               n'en lie aucune dans cette langue et que en (fr) est écrit pour le cours
     edited    facultatif, la raison sur une ligne, quand un en ou un fr n'est pas le texte lié
   La règle stricte : chaque forme d'une phrase est enseignée à son unité ou avant (les mots-outils de
   test/lib/sequence.js exceptés) ; une phrase n'enseigne donc rien de neuf, et AHEAD_BUDGET
   (test/content.js) ne bouge pas. Une candidate a de 3 à 8 tuiles (moins de 3, et test/content.js
   compte un échelon sans exercice), écrit un mot de l'unité, n'est ni le néerlandais d'un item ni
   celui d'une phrase d'exemple, et ne tombe sous aucune garde de la suite (rules). Le classement :
   traduite dans les deux langues, en anglais seul, en français seul (D17) ; puis les mots de l'unité
   qu'elle écrit, le plus d'abord ; puis sans je, jij, jou, jouw ; puis d'un auteur de langue
   maternelle ; moins de tuiles ; l'id.
   Merge n'écrit aucune table : son write récrit src/content/phrases.a1c.js entier (chaque unité y range
   ses phrases au chargement, et une unité absente lève une erreur qui la nomme), ajoute à
   test/data/ids.tsv une ligne par phrase (<unité>:p<i>) et récrit docs/attribution/tatoeba-phrases.tsv
   entier, une ligne par phrase. L'empreinte (n, name.en) ne couvre rien que Merge écrive : relancée,
   elle récrit les mêmes fichiers. Les lignes imprimées sont en anglais, comme celles du kit. */
const { UNITS } = require('./words');

module.exports = require('../lib/phrases').kind({
  units: UNITS,
  file: 'phrases.a1c.js',
  lexicon: 'lexicon.a1c.js',
  credit: 'tatoeba-phrases.tsv',
  range: '13 à 34',
  name: 'phrases'
});
