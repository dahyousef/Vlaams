/* Les faux paquets de test/player.js et de test/store.js : des octets qui ne sont pas du MP3, chaque tranche commencée
   par 0xFF 0xFB comme une trame, et l'index.json qui les nomme, comme tools/audio les écrit. */
const fs = require('fs'), path = require('path'), crypto = require('crypto');

/* Les tranches d'un paquet, bout à bout : fill(i) rend les octets du texte i. Rend { all, recordings, bytes } :
   tout le paquet, ses [texte, début, longueur], et les octets de chaque texte. */
function pack(texts, fill) {
  const parts = [], recordings = [], bytes = {};
  let at = 0;
  texts.forEach((t, i) => {
    const b = fill(i);
    b[0] = 0xFF; b[1] = 0xFB;
    bytes[t] = b; parts.push(b); recordings.push([t, at, b.length]); at += b.length;
  });
  return { all: Buffer.concat(parts), recordings, bytes };
}
/* Le nom du fichier et le sha256 que l'index dit, comme l'outil : les 8 premiers caractères du sha256 dans le nom. */
function sealed(name, all) {
  const sha256 = crypto.createHash('sha256').update(all).digest('hex');
  return { file: name + '.' + sha256.slice(0, 8) + '.pack', sha256 };
}
const writeIndex = (dir, packs) => fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify({ version: 1, voice: 'fixture', packs }));

module.exports = { pack, sealed, writeIndex };
