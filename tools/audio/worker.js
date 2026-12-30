/* Un processus de fabrication, lancé par lib/pool.js : il ouvre la voix une fois (openVoice), puis fait chaque
   enregistrement demandé et l'écrit dans le fichier qu'on lui donne, sous un nom provisoire puis renommé, si bien
   qu'un fichier de .cache/audio-work/ est toujours entier. Un refus d'une ligne (voix, ffmpeg, phonème) revient tel quel. */
const fs = require('fs');
const v = require('./lib/voice');

const opened = v.openVoice(process.argv[2]);
opened.catch(() => {});   /* l'erreur est rendue au premier travail, pas perdue ici */

process.on('message', async m => {
  try {
    const voice = await opened;
    const r = await v.makeOne(m.text, voice.deps);
    fs.writeFileSync(m.out + '.part', r.mp3);
    fs.renameSync(m.out + '.part', m.out);
    process.send({ spoken: r.spoken, ms: r.ms, edges: r.edges });
  } catch (e) { process.send({ error: e.message }); }
});
