/* Les ids du cours : ceux qu'un fichier de src/content/ écrit.

     const { idsIn } = require('./ids');
     idsIn(file)   les ids qu'un fichier du cours écrit, chaque id: '…' de son texte, lu sans l'exécuter (un Set) ;
                   sert lib/grammar.js et lib/scenarios.js */
const fs = require('fs');

const idsIn = file => new Set(Array.from(fs.readFileSync(file, 'utf8').matchAll(/\bid:\s*'([^']+)'/g), m => m[1]));

module.exports = { idsIn };
