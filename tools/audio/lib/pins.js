/* Les fichiers de la voix, épinglés comme ceux du kit (tools/content/lib/cache.js, PINS) : une adresse,
   une date, une taille et un sha256. Des données seulement : ce fichier ne requiert rien, si bien
   qu'une suite le lit sans paquet, sans .cache/ et sans réseau.
   Les adresses sont celles de la branche main : le sha256 est l'épingle, et un fichier qui a changé
   arrête le travail. La date est celle où chaque fichier a été confirmé à son adresse.
   Faire un enregistrement demande les deux premiers fichiers ; la fiche (MODEL_CARD) n'est
   demandée par aucune étape de make.js : elle se copie dans docs/attribution/. */
const BASE = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/nl/nl_BE/nathalie/medium/';
const ONNX = 'voice/nl_BE-nathalie-medium.onnx';
const CONFIG = ONNX + '.json';
const CARD = 'voice/MODEL_CARD';

const PINS = {
  [ONNX]: { url: BASE + 'nl_BE-nathalie-medium.onnx', date: '2026-12-26', bytes: 63221984, sha256: '2f12aea027806c24a0e9fb00080d2ee4cb0954604cc74e2fcdfe40b5d1015a09' },
  [CONFIG]: { url: BASE + 'nl_BE-nathalie-medium.onnx.json', date: '2026-12-26', bytes: 6251, sha256: 'eb3acc456a61317d72c34a5ca97a047e60a6e7b8b31a9b9cb9318d5217374034' },
  [CARD]: { url: BASE + 'MODEL_CARD', date: '2026-12-26', bytes: 455, sha256: 'f3a3d03509b055f587999b26a78813859c926a0a7da67dcc42bf02552ee7b9b4' }
};

module.exports = { PINS, ONNX, CONFIG, CARD };
