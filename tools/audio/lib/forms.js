/* La forme parlée d'une chaîne : ce que la voix lit, quand le texte de l'écran n'est pas à lire tel quel.
   Deux règles, et aucune autre (une règle de plus, une autre graphie ou une correction est une question
   de conception, pas un choix d'implémentation) :
     « a / b »   les variantes, séparées par « , » : « jij / je bent » se lit « jij, je bent » ;
     « mot (…) » une glose entre parenthèses, avec l'espace qui la précède, ne se lit pas.
   Le texte reste la clé d'un enregistrement ; la forme parlée n'est que l'entrée de la voix. */

const spoken = text => String(text).replace(/\s+\([^()]*\)/g, '').replace(/ \/ /g, ', ');

/* tools/audio/spoken-forms.tsv : « texte » TAB « forme parlée », une ligne par chaîne dont la forme
   diffère du texte, dans l'ordre reçu, sous un en-tête ; fins de ligne LF. */
function formsTsv(texts) {
  const lines = ['text\tspoken'];
  texts.forEach(t => {
    if (/[\t\r\n]/.test(t)) throw new Error('a string holds a tab or a line break: ' + JSON.stringify(t));
    const s = spoken(t);
    if (s !== t) lines.push(t + '\t' + s);
  });
  return lines.join('\n') + '\n';
}

module.exports = { spoken, formsTsv };
