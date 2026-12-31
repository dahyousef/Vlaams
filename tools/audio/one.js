/* Un enregistrement, fait à la main, et ce que ses octets en disent.
     node tools/audio/one.js <dépôt> <sortie.mp3> <texte>
   Il faut les paquets (npm ci --ignore-scripts dans tools/audio), la voix dans .cache/ (fetch.js) et ffmpeg ;
   ce qui manque est refusé d'une ligne, et rien n'est écrit. Le code de sortie est posé, et process.exit
   n'est jamais appelé (#195). */
const fs = require('fs'), path = require('path');
const v = require('./lib/voice');

async function main(repo, out, text) {
  let made;
  try {
    const voice = await v.openVoice(repo);
    made = await v.makeOne(text, voice.deps);
  } catch (e) {
    console.log('refused: ' + e.message);
    process.exitCode = 1;
    return;
  }
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, made.mp3);
  const got = v.inspect(made.mp3);
  const h = got.header, s = x => x.toFixed(3);
  console.log('ok ' + out + ' ' + made.mp3.length + ' bytes, spoken ' + JSON.stringify(made.spoken));
  console.log('   MPEG ' + h.version + ' layer 3, ' + (h.channels === 1 ? 'mono' : 'stereo') + ', ' + h.kbps + ' kbit/s, ' + h.hz + ' Hz, ' + got.seconds.toFixed(2) + ' s decoded');
  console.log('   silence kept ' + s(made.edges.lead) + ' s before, ' + s(made.edges.trail) + ' s after; decoded, with the encoder delay, ' + s(got.lead) + ' s before, ' + s(got.trail) + ' s after');
}

const args = process.argv.slice(2);
if (args.length !== 3) { console.log('usage: node tools/audio/one.js <repo> <out.mp3> <text>'); process.exitCode = 1; }
else main(args[0], args[1], args[2]).catch(e => { console.log('fail - : ' + (e && e.stack || e)); process.exitCode = 1; });
