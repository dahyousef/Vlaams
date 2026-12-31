/* Un processus de fabrication, lancé par lib/pool.js : il ouvre la voix du cours une fois (openVoice), la voix A la
   première fois qu'on la lui demande, puis fait chaque enregistrement demandé et l'écrit dans le fichier qu'on lui
   donne, sous un nom provisoire puis renommé, si bien qu'un fichier de .cache/audio-work/ est toujours entier. Un
   refus d'une ligne (voix, ffmpeg, phonème) revient tel quel. */
const fs = require('fs');
const v = require('./lib/voice');
const pins = require('./lib/pins');

const repo = process.argv[2], opened = {};
const open = which => {
  if (!opened[which]) opened[which] = v.openVoice(repo, null, which === 'a' ? pins.VOICE_A : pins.VOICE_B);
  return opened[which];
};
open('b').catch(() => {});   /* l'erreur est rendue au premier travail, pas perdue ici */

process.on('message', async m => {
  try {
    const voice = await open(m.voice || 'b');
    const r = await v.makeOne(m.text, voice.deps, m.clauses);
    fs.writeFileSync(m.out + '.part', r.mp3);
    fs.renameSync(m.out + '.part', m.out);
    process.send({ spoken: r.spoken, ms: r.ms, edges: r.edges });
  } catch (e) { process.send({ error: e.message }); }
});
