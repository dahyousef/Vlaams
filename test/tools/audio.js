/* L'outil des enregistrements, tools/audio/ : ce qui fait un enregistrement (pins de la voix, forme parlée,
   clauses, rognage, WAV, en-tête MP3, drapeaux de ffmpeg, refus) et la commande de téléchargement ; puis ce qui les
   range (la règle des paquets, l'empreinte et les cachets, index.json, la table, la commande de fabrication,
   ses processus), jouée avec une voix de pacotille.
     node test/tools/audio.js .
   Sans paquet, sans voix, sans ffmpeg, sans .cache/ et sans réseau : la voix et ffmpeg sont des doubles
   injectés par `deps` et `io`, et chaque fichier est écrit dans un dossier temporaire. Personne n'écoute un
   enregistrement (D78) : le suivant est jugé à ses octets, et deux fabrications ne se comparent jamais, car la
   voix n'est pas déterministe.

   Ce que ce contrôle ne voit pas : la vraie voix, le vrai front end et le vrai ffmpeg. Une tâche qui les
   change les joue sur quelques chaînes (node tools/audio/one.js). */
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { spawnSync, spawn } = require('child_process');
const ROOT = path.resolve(process.argv[2] || '.');
const AUDIO = path.join(ROOT, 'tools', 'audio');
const cache = require(path.join(ROOT, 'tools', 'content', 'lib', 'cache'));
const pins = require(path.join(AUDIO, 'lib', 'pins'));
const forms = require(path.join(AUDIO, 'lib', 'forms'));
const v = require(path.join(AUDIO, 'lib', 'voice'));

let fails = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { console.log('  FAIL: ' + m); fails++; } };
const same = (got, want, m) => ok(JSON.stringify(got) === JSON.stringify(want), m + ' : ' + JSON.stringify(got) + ', attendu ' + JSON.stringify(want));
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const rejects = async (f, re, m) => {
  let e = null;
  try { await f(); } catch (x) { e = x; }
  ok(e && re.test(e.message), m + ' : ' + (e ? e.message : 'rien n\'est levé'));
};
const throws = (f, re, m) => {
  let e = null;
  try { f(); } catch (x) { e = x; }
  ok(e && re.test(e.message), m + ' : ' + (e ? e.message : 'rien n\'est levé'));
};
const run = (dir, script, args) => {
  const r = spawnSync(process.execPath, [path.join(dir, 'tools', 'audio', script)].concat(args), { encoding: 'utf8' });
  return { code: r.status, lines: (r.stdout || '').split(/\r?\n/).filter(Boolean) };
};

const SR = 22050, KEEP = 1103;
const tone = (n, a) => Float32Array.from({ length: n }, (x, i) => (i % 2 ? a : -a));
const cat = (...parts) => { const o = new Float32Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; parts.forEach(p => { o.set(p, at); at += p.length; }); return o; };
/* la première trame d'un MP3 mono à 48 kbit/s, 22 050 Hz (MPEG 2, couche III), suivie d'octets quelconques */
const FRAME = Buffer.from([0xFF, 0xF3, 0x60, 0xC0, 1, 2, 3, 4]);

/* Les processus des voies que la suite ouvre : un processus enfant garde celui-ci en vie, si bien qu'une exception avant le close()
   d'un pool laisserait la suite pendue après son CRASH. main() les ferme quoi qu'il arrive. */
const pools = [];
async function main() {
  const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vlaams-audio-'));
  try { await suite(TMP); } finally { pools.forEach(p => p.close()); fs.rmSync(TMP, { recursive: true, force: true }); }
  console.log('\n' + checks + ' contrôles, ' + (fails === 0 ? 'OUTIL AUDIO CONFORME' : fails + ' ÉCHEC(S)'));
}
/* Le corps de la suite, dans le dossier temporaire TMP, que main() retire quoi qu'il arrive. */
async function suite(TMP) {

  /* ==================================================== 1. les pins de la voix */
  const every = Object.keys(pins.PINS), keys = every.slice(0, 3);
  same(keys, ['voice/nl_BE-nathalie-medium.onnx', 'voice/nl_BE-nathalie-medium.onnx.json', 'voice/MODEL_CARD'], 'les trois premiers pins : la voix, sa config, sa fiche');
  same([every.slice(3, 5), every.slice(5).every(k => k.indexOf('ear/') === 0), every.length], [['voice/nl_BE-rdh-medium.onnx', 'voice/nl_BE-rdh-medium.onnx.json'], true, 15], 'puis la voix A et sa config, et les dix fichiers du reconnaisseur');
  same([pins.VOICE_B, pins.VOICE_A, pins.NEEDED], [{ ONNX: every[0], CONFIG: every[1] }, { ONNX: every[3], CONFIG: every[4] }, every.filter(k => k !== 'voice/MODEL_CARD')], 'les deux voix, et ce que la fabrication demande : tout, sauf la fiche');
  same(keys.map(k => [pins.PINS[k].date, pins.PINS[k].bytes, pins.PINS[k].sha256.slice(0, 8)]),
    [['2026-12-26', 63221984, '2f12aea0'], ['2026-12-26', 6251, 'eb3acc45'], ['2026-12-26', 455, 'f3a3d035']], 'chaque pin : sa date, sa taille, son sha256');
  ok(every.every(k => /^[0-9a-f]{64}$/.test(pins.PINS[k].sha256) && pins.PINS[k].url.slice(-path.basename(k).length) === path.basename(k)), 'chaque adresse finit par le nom de sa clé, et chaque pin a son sha256');
  ok(every.slice(0, 5).every((k, i) => pins.PINS[k].url.indexOf('https://huggingface.co/rhasspy/piper-voices/resolve/main/nl/nl_BE/' + (i < 3 ? 'nathalie' : 'rdh') + '/medium/') === 0), 'les adresses des deux voix sont celles de Piper');
  ok(!/require\(/.test(fs.readFileSync(path.join(AUDIO, 'lib', 'pins.js'), 'utf8')), 'pins.js ne requiert rien : des données seulement');
  same([pins.ONNX, pins.CONFIG, pins.CARD], keys, 'les trois noms exportés sont les trois clés');
  ok(Object.keys(cache.PINS).every(k => every.indexOf(k) < 0), 'les pins de l\'outil ne sont pas ceux du kit');

  /* ==================================================== 2. la forme parlée : les 11 chaînes des cinq paquets */
  [['ik ben / ik heb', 'ik ben, ik heb'], ['jij bent / jij hebt', 'jij bent, jij hebt'], ['hij is / hij heeft', 'hij is, hij heeft'],
    ['wij zijn / wij hebben', 'wij zijn, wij hebben'], ['jij werkt / hij werkt', 'jij werkt, hij werkt'], ['wij / jullie / zij werken', 'wij, jullie, zij werken'],
    ['Ik heb gezien / gedaan / gehad.', 'Ik heb gezien, gedaan, gehad.'], ['jij / je bent', 'jij, je bent'], ['gij / ge zijt', 'gij, ge zijt'],
    ['hoi / doei', 'hoi, doei'], ['het recept (arts)', 'het recept']].forEach(p => same(forms.spoken(p[0]), p[1], 'forme parlée de « ' + p[0] + ' »'));
  same(['hallo', 'Kunt u wat trager spreken, alstublieft?', 'en/of', 'a (b) c (d)'].map(forms.spoken), ['hallo', 'Kunt u wat trager spreken, alstublieft?', 'en/of', 'a c'],
    'une chaîne sans « / » entouré d\'espaces ni glose est lue telle quelle ; chaque glose tombe');
  same(forms.formsTsv(['hallo', 'hoi / doei', 'het recept (arts)']), 'text\tspoken\nhoi / doei\thoi, doei\nhet recept (arts)\thet recept\n', 'spoken-forms.tsv : en-tête, une ligne par forme qui diffère, LF');
  same(forms.formsTsv(['hallo']), 'text\tspoken\n', 'aucune forme qui diffère : l\'en-tête seul');
  throws(() => forms.formsTsv(['a\tb']), /^a string holds a tab or a line break: "a\\tb"$/, 'une tabulation dans une chaîne est refusée');

  /* ==================================================== 3. le front end : clauses, phrases, identifiants */
  same(v.splitClauses('Hallo, wereld. Hoe gaat het?'), [{ text: 'Hallo', term: ',', eos: false }, { text: 'wereld', term: '.', eos: true }, { text: 'Hoe gaat het', term: '?', eos: true }], 'clauses : la virgule ne finit pas la phrase, le point et le « ? » si');
  same(v.splitClauses('Wacht... even'), [{ text: 'Wacht', term: '', eos: false }, { text: 'even', term: '', eos: true }], 'des points de suspension finissent une clause sans terminateur');
  same(v.splitClauses('a.b'), [{ text: 'a.b', term: '', eos: true }], 'un point qu\'aucune espace ne suit ne coupe pas');
  same(v.splitClauses(''), [], 'un texte vide n\'a pas de clause');
  const lines = [];
  const fake = answers => ({ lines: async (t, voice) => { lines.push([t, voice]); return answers.shift(); } });
  same(await v.phonemizeClauses(fake([['ha', 'li']]), 'Dag, tot ziens', 'nl'), [{ text: 'Dag', term: ',', eos: false, ph: 'ha' }, { text: 'tot ziens', term: '', eos: true, ph: 'li' }], 'une ligne par clause : appariées');
  lines.length = 0;
  same((await v.phonemizeClauses(fake([['x'], ['ha'], ['li']]), 'Dag, tot ziens', 'nl')).map(c => c.ph), ['ha', 'li'], 'des comptes qui diffèrent : chaque clause est phonémisée seule');
  same(lines.map(l => l[0]), ['Dag, tot ziens', 'Dag,', 'tot ziens'], 'le texte entier d\'abord, puis chaque clause avec son terminateur');
  same(v.mergeClusters(['h', 'a', 'i', 'a'], [['a', 'i']]), ['h', 'ai', 'a'], 'une grappe de voyelles de la config est recollée');
  same(v.mergeClusters(['h', 'a'], []), ['h', 'a'], 'sans grappe, rien ne change');
  same(v.toSentences([{ ph: 'ha', term: ',', eos: false }, { ph: 'li', term: '.', eos: true }, { ph: 'x(en)y', term: '', eos: true }], { vowel_clusters: [['a', 'i']] }),
    [['h', 'a', ',', ' ', 'l', 'i', '.'], ['x', 'y']], 'phrases : une espace après une clause qui ne finit pas la phrase, le drapeau de langue « (en) » ôté, la grappe jamais recollée par-dessus une virgule');
  same(v.toSentences([{ ph: '\u00e7a', term: '', eos: true }], {}), [['c', '\u0327', 'a']], 'un signe composé est décomposé : la carte de la voix n\'a que ses parties');
  lines.length = 0;
  same([await v.sentencesOf(fake([['front']]), 'Dag', [{ ph: 'li', term: '.', eos: true }], {}), lines], [[['l', 'i', '.']], []], 'la voix dit les clauses corrigées, sans redemander le front end');
  same([await v.sentencesOf(fake([['ha']]), 'Dag', undefined, { espeak: { voice: 'nl-x' } }), lines], [[['h', 'a']], [['Dag', 'nl-x']]], 'sans clauses, celles du front end, dans la langue de la config');
  same([v.scalesOf({ inference: { noise_scale: 0.1, length_scale: 1.3, noise_w: 0.2 } }), v.scalesOf({})], [[0.1, 1.3, 0.2], [0.667, 1, 0.8]], 'les valeurs d\'inférence sont celles de la config, et celles de Piper quand elle n\'en a pas');
  const missing = [];
  same(v.toIds(['h', '?', 'a'], { '^': [1], '$': [2], '_': [0], h: [10], a: [11] }, missing), [1, 0, 10, 0, 11, 0, 2], 'identifiants : ^ _ p _ p _ $');
  same(missing, ['?'], 'un phonème que la carte ne connaît pas est sauté, avec son blanc, et noté');

  /* ==================================================== 4. la voix : normalisation, rognage, WAV */
  same(Array.from(v.normalise(Float32Array.from([0.1, -0.2, 0.05]))), [Math.fround(0.5), -1, Math.fround(0.25)], 'normalisé au pic');
  same(Array.from(v.normalise(Float32Array.from([0, 1e-9]))), [0, 0], 'un pic sous 1e-8 donne du silence');
  const clip = cat(new Float32Array(3000), tone(2000, 0.5), new Float32Array(3000));
  const cut = v.trim(clip, SR);
  same([cut.samples.length, cut.lead, cut.trail], [2000 + 2 * KEEP, 3000 / SR, 3000 / SR], 'le rognage garde 1 103 échantillons (0,05 s) hors du premier et du dernier son');
  same([cut.samples[0], cut.samples[KEEP], cut.samples[KEEP + 1999], cut.samples[cut.samples.length - 1]], [0, -0.5, 0.5, 0], 'ce qui est gardé : le silence, tout le son, le silence');
  const short = cat(new Float32Array(500), tone(100, 0.5), new Float32Array(2000));
  same(v.trim(short, SR).samples.length, 500 + 100 + KEEP, 'un silence plus court que 0,05 s reste tel quel : rien n\'est ajouté');
  same(v.trim(cat(new Float32Array(10), Float32Array.from([0.0099, -0.0099])), SR), null, 'tout ce qui est sous 0,01 est du silence : pas de clip');
  same(v.trim(new Float32Array(0), SR), null, 'un clip vide n\'est pas un clip');
  same(v.silence(clip, SR), { lead: 3000 / SR, trail: 3000 / SR }, 'le silence de chaque bout, en secondes');
  const wav = v.wavBytes(Float32Array.from([0, 1, -1, 0.5, 2]), SR);
  same([wav.length, wav.toString('ascii', 0, 4), wav.toString('ascii', 8, 12), wav.readUInt32LE(4), wav.readUInt16LE(22), wav.readUInt32LE(24), wav.readUInt16LE(34), wav.readUInt32LE(40)],
    [54, 'RIFF', 'WAVE', 46, 1, SR, 16, 10], 'WAV : mono, 16 bits, à la fréquence de la voix');
  same([44, 46, 48, 50, 52].map(o => wav.readInt16LE(o)), [0, 32767, -32767, 16383, 32767], 'WAV : x * 32767 tronqué, borné à ±32767');

  /* ==================================================== 5. MP3 : l'en-tête, les drapeaux, le décodage */
  same(v.mp3Header(FRAME), { version: 2, kbps: 48, hz: 22050, channels: 1 }, 'la première trame : MPEG 2, couche III, 48 kbit/s, 22 050 Hz, mono');
  same(v.mp3Header(Buffer.from([0xFF, 0xFB, 0x90, 0x00])), { version: 1, kbps: 128, hz: 44100, channels: 2 }, 'une trame MPEG 1 stéréo se lit aussi');
  same(v.mp3Header(Buffer.concat([Buffer.from('ID3'), FRAME])), null, 'un en-tête ID3 n\'est pas une trame MPEG');
  same([Buffer.from([0xFF, 0xF3, 0xF0, 0xC0]), Buffer.from([0xFF, 0xF5, 0x60, 0xC0]), Buffer.from([0xFF, 0xE9, 0x60, 0xC0]), Buffer.alloc(2)].map(v.mp3Header), [null, null, null, null],
    'un débit libre ou interdit, une couche II, une version réservée, des octets trop courts : pas de trame');
  same(v.ffmpegArgs('a.wav', 'a.mp3'), ['-y', '-loglevel', 'error', '-i', 'a.wav', '-c:a', 'libmp3lame', '-b:a', '48k', '-ac', '1', '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '0', 'a.mp3'],
    'les drapeaux de ffmpeg, exacts : mono, 48 kbit/s, sans métadonnées, sans -ar');
  const seen = [];
  const decoder = pcm => ({ spawn: (cmd, args, opt) => { seen.push([cmd, args, opt.input.length]); return { status: 0, stdout: Buffer.from(pcm.buffer) }; } });
  const info = v.inspect(FRAME, decoder(cat(new Float32Array(2205), tone(4410, 0.5), new Float32Array(1102))));
  same([info.header.kbps, info.seconds, info.lead, info.trail], [48, 7717 / SR, 2205 / SR, 1102 / SR], 'le décodage donne l\'en-tête, la durée et le silence de chaque bout');
  same(seen, [['ffmpeg', ['-v', 'error', '-i', 'pipe:0', '-f', 'f32le', '-ac', '1', 'pipe:1'], FRAME.length]], 'ffmpeg décode l\'entrée standard en flottants mono');
  throws(() => v.inspect(Buffer.from('ID3....'), decoder(new Float32Array(1))), /^the bytes do not start with an MPEG frame$/, 'des octets sans trame ne se décodent pas');
  throws(() => v.inspect(FRAME, { spawn: () => ({ status: 1 }) }), /^ffmpeg could not decode the recording$/, 'un décodage qui échoue est dit');

  /* ==================================================== 6. makeOne, avec une voix et un ffmpeg de pacotille */
  const calls = [];
  const deps = {
    synth: async (s, cl) => { calls.push(cl ? ['synth', s, cl] : ['synth', s]); return { samples: clip, sr: SR }; },
    encode: async w => { calls.push(['encode', w.length]); return FRAME; }
  };
  const one = await v.makeOne('jij / je bent', deps);
  same(calls, [['synth', 'jij, je bent'], ['encode', 44 + 2 * (2000 + 2 * KEEP)]], 'makeOne : la forme parlée à la voix, puis le clip rogné, en WAV, à l\'encodeur');
  same([one.mp3 === FRAME, one.spoken, typeof one.ms, one.edges], [true, 'jij, je bent', 'number', { lead: KEEP / SR, trail: KEEP / SR }], 'makeOne rend le MP3, la forme parlée, le temps et le silence gardé à chaque bout');
  calls.length = 0;
  await v.makeOne('dag', deps, [{ text: 'dag', term: '', eos: true, ph: 'dˈɑx' }]);
  same(calls[0], ['synth', 'dag', [{ text: 'dag', term: '', eos: true, ph: 'dˈɑx' }]], 'makeOne : les clauses corrigées vont à la voix telles quelles');
  await rejects(() => v.makeOne('stil', { synth: async () => ({ samples: new Float32Array(100), sr: SR }), encode: async () => FRAME }), /^no sound in the clip for "stil"$/, 'un clip sans son est une erreur nommée');
  await rejects(() => v.makeOne('x', { synth: deps.synth, encode: async () => Buffer.concat([Buffer.from('ID3'), FRAME]) }), /^the encoder gave no mono 48 kbit\/s MPEG frame for "x"$/, 'un MP3 qui commence par ID3 est refusé');
  await rejects(() => v.makeOne('x', { synth: deps.synth, encode: async () => Buffer.from([0xFF, 0xF3, 0x70, 0xC0]) }), /^the encoder gave no mono 48 kbit\/s MPEG frame for "x"$/, 'un MP3 à un autre débit est refusé');
  await rejects(() => v.makeOne('x', { synth: deps.synth, encode: async () => Buffer.from([0xFF, 0xF3, 0x60, 0x00]) }), /^the encoder gave no mono 48 kbit\/s MPEG frame for "x"$/, 'un MP3 stéréo est refusé');

  /* un phonème que la carte de la voix ne connaît pas : refusé avant le rognage et l'encodeur, jamais sauté sans un mot */
  let encoded = 0;
  const counting = missingList => ({ synth: async () => Object.assign({ samples: clip, sr: SR }, missingList === undefined ? {} : { missing: missingList }), encode: async () => { encoded++; return FRAME; } });
  await rejects(() => v.makeOne('stil', counting(['?', 'ʔ'])), /^the voice has no id for the phonemes "\? ʔ" of "stil": nothing recorded$/, 'un phonème que la voix ne connaît pas : une ligne qui nomme les symboles et la forme parlée');
  same(encoded, 0, "et l'encodeur n'est pas appelé : rien n'est enregistré");
  same([(await v.makeOne('stil', counting([]))).mp3 === FRAME, (await v.makeOne('stil', counting())).mp3 === FRAME, encoded], [true, true, 2], 'une liste vide, ou aucune liste : un enregistrement comme avant');

  /* ==================================================== 7. les refus d'une ligne, avant tout travail */
  const REPO = path.join(TMP, 'repo');
  const VOICE = path.join(REPO, '.cache', 'voice');
  fs.mkdirSync(VOICE, { recursive: true });
  const bodyOnnx = 'un modèle de pacotille\n', bodyCfg = '{"audio":{"sample_rate":22050}}\n';
  const mini = { [pins.ONNX]: { bytes: Buffer.byteLength(bodyOnnx), sha256: sha(bodyOnnx) }, [pins.CONFIG]: { bytes: Buffer.byteLength(bodyCfg), sha256: sha(bodyCfg) } };
  const ffmpegOk = { spawn: () => ({ status: 0, stdout: 'ffmpeg version 9.0.2-full_build-www.gyan.dev Copyright (c) 2000-2026\nbuilt with gcc\n' }) };
  const io = over => Object.assign({ pins: mini, resolve: n => '/x/' + n }, ffmpegOk, over);
  const onnx = path.join(VOICE, 'nl_BE-nathalie-medium.onnx'), cfg = onnx + '.json';
  throws(() => v.need(REPO, io({ resolve: n => { if (n === 'espeak-ng') throw new Error('not found'); return n; } })),
    /^tools\/audio\/node_modules lacks espeak-ng: run npm ci --ignore-scripts in tools\/audio$/, 'sans paquet : une ligne qui dit npm ci --ignore-scripts');
  throws(() => v.need(REPO, io()), /^\.cache\/voice\/nl_BE-nathalie-medium\.onnx is missing: run node tools\/audio\/fetch\.js \.$/, 'sans la voix : une ligne qui dit la commande de téléchargement');
  const opens = which => v.openVoice(REPO, io(), which).then(() => 'ouverte', e => (/^\.cache\/voice\/(\S+) is missing/.exec(e.message) || [])[1]);
  same([await opens(), await opens(pins.VOICE_B), await opens(pins.VOICE_A)], ['nl_BE-nathalie-medium.onnx', 'nl_BE-nathalie-medium.onnx', 'nl_BE-rdh-medium.onnx'], 'openVoice ouvre la voix qu\'on lui donne, celle du cours par défaut');
  fs.writeFileSync(onnx, bodyOnnx);
  throws(() => v.need(REPO, io()), /^\.cache\/voice\/nl_BE-nathalie-medium\.onnx\.json is missing: run node tools\/audio\/fetch\.js \.$/, 'sans la config : de même');
  fs.writeFileSync(cfg, bodyCfg.replace('22050', '22051'));
  throws(() => v.need(REPO, io()), /^\.cache\/voice\/nl_BE-nathalie-medium\.onnx\.json does not match its pin: run node tools\/audio\/fetch\.js \.$/, 'un fichier de la bonne taille mais d\'un autre sha256 est refusé');
  fs.writeFileSync(cfg, bodyCfg);
  throws(() => v.need(REPO, io({ spawn: () => ({ error: new Error('ENOENT'), status: null }) })), /^ffmpeg is not on the PATH: install it \(it is never vendored\) and start a new shell$/, 'sans ffmpeg : une ligne');
  throws(() => v.need(REPO, io({ spawn: () => ({ status: 1, stdout: '' }) })), /^ffmpeg is not on the PATH/, 'un ffmpeg qui échoue est dit de même');
  throws(() => v.need(REPO, io({ resolve: n => { if (n === 'playwright-core') throw new Error('not found'); return n; } }), { packages: ['playwright-core'] }), /^tools\/audio\/node_modules lacks playwright-core: /, 'la fabrication entière demande aussi playwright-core');
  throws(() => v.need(REPO, io(), { keys: [pins.ONNX, 'ear/config.json'] }), /^\.cache\/ear\/config\.json is missing: run node tools\/audio\/fetch\.js \.$/, 'et ses autres fichiers épinglés');
  same(v.need(REPO, io()), { ffmpeg: 'ffmpeg version 9.0.2-full_build-www.gyan.dev Copyright (c) 2000-2026' }, 'tout est là : la première ligne de ffmpeg -version, pour le rapport');
  ok(!/^\s*(const|let)\s.*\brequire\(\s*['"](onnxruntime-web|espeak-ng)/m.test(fs.readFileSync(path.join(AUDIO, 'lib', 'voice.js'), 'utf8')), 'aucun paquet n\'est chargé en tête d\'un module');

  /* ==================================================== 8. le cache épinglé, pour d'autres épingles que celles du kit */
  const SEED = path.join(TMP, 'seed');
  fs.mkdirSync(SEED);
  fs.writeFileSync(path.join(SEED, 'a.txt'), 'bonjour\n');
  fs.writeFileSync(path.join(SEED, 'b.txt'), 'pas pareil\n');
  const PIN = (body) => ({ url: 'https://example.invalid/x', date: '2026-12-26', bytes: Buffer.byteLength(body), sha256: sha(body) });
  const mine = { 'v/a.txt': PIN('bonjour\n'), 'v/b.txt': PIN('autre\n') };
  ok(typeof cache.fetchPinned === 'function', 'cache.js n\'exporte pas fetchPinned');
  same(await cache.fetchPinned(path.join(TMP, 'r2'), mine, ['v'], { from: SEED }), { ok: false, lines: [
    'ok v/a.txt 8 bytes, sha256 ' + sha('bonjour\n').slice(0, 12) + '…',
    'fail v/b.txt: sha256 ' + sha('pas pareil\n').slice(0, 12) + '…, pinned ' + sha('autre\n').slice(0, 12) + '… on 2026-12-26: the source changed, and the pin is to redo in a task'
  ] }, 'fetchPinned : les épingles qu\'on lui donne, un dossier, chaque fichier vérifié');
  same(fs.readdirSync(path.join(TMP, 'r2', '.cache', 'v')), ['a.txt'], 'un fichier qui ne correspond pas à son épingle n\'est pas gardé');
  same(await cache.fetch(path.join(TMP, 'r2'), ['v/a.txt'], { from: SEED, pins: mine }), { ok: true, lines: ['ok v/a.txt (cached)'] }, 'fetch, lui, appelle fetchPinned avec les mêmes résultats');

  /* ==================================================== 9. fetch.js et one.js, comme une machine neuve les lance */
  const COPY = path.join(TMP, 'copy');
  fs.cpSync(AUDIO, path.join(COPY, 'tools', 'audio'), { recursive: true, filter: f => path.basename(f) !== 'node_modules' });
  fs.cpSync(path.join(ROOT, 'tools', 'content', 'lib'), path.join(COPY, 'tools', 'content', 'lib'), { recursive: true });
  const EMPTY = path.join(TMP, 'empty'), WRONG = path.join(TMP, 'wrong');
  fs.mkdirSync(EMPTY);
  fs.mkdirSync(WRONG);
  fs.writeFileSync(path.join(WRONG, 'MODEL_CARD'), 'x'.repeat(455));
  same(run(COPY, 'fetch.js', []), { code: 1, lines: ['usage: node tools/audio/fetch.js <repo> [<name>...] [--from <folder>]'] }, 'fetch.js sans dépôt dit son usage');
  same(run(COPY, 'fetch.js', [REPO, 'zz']), { code: 1, lines: ['fail zz: no such pin'] }, 'fetch.js nomme un fichier qui n\'est pas épinglé');
  same(run(COPY, 'fetch.js', [path.join(TMP, 'r3'), 'voice/MODEL_CARD', '--from', EMPTY]), { code: 1, lines: ['fail voice/MODEL_CARD: no MODEL_CARD in ' + EMPTY] }, 'fetch.js --from un dossier sans le fichier le dit');
  same(run(COPY, 'fetch.js', [path.join(TMP, 'r3'), 'voice/MODEL_CARD', '--from', WRONG]), { code: 1, lines: [
    'fail voice/MODEL_CARD: sha256 ' + sha('x'.repeat(455)).slice(0, 12) + '…, pinned f3a3d03509b0… on 2026-12-26: the source changed, and the pin is to redo in a task'
  ] }, 'fetch.js --from : un fichier qui n\'est pas celui de l\'épingle est refusé, avec les deux empreintes');
  same(fs.existsSync(path.join(TMP, 'r3', '.cache', 'voice', 'MODEL_CARD')), false, 'et il n\'entre pas dans .cache/');
  same(run(COPY, 'one.js', [REPO, path.join(TMP, 'x.mp3')]), { code: 1, lines: ['usage: node tools/audio/one.js <repo> <out.mp3> <text>'] }, 'one.js sans texte dit son usage');
  const refused = run(COPY, 'one.js', [path.join(TMP, 'r4'), path.join(TMP, 'x.mp3'), 'hallo']);
  same(refused, { code: 1, lines: ['refused: tools/audio/node_modules lacks onnxruntime-web: run npm ci --ignore-scripts in tools/audio'] }, 'one.js, sur une machine sans paquet, refuse d\'une ligne');
  ok(!fs.existsSync(path.join(TMP, 'x.mp3')), 'et n\'écrit rien');
  const pkg = JSON.parse(fs.readFileSync(path.join(AUDIO, 'package.json'), 'utf8'));
  same([pkg.private, pkg.dependencies, pkg.scripts], [true, { 'espeak-ng': '1.0.2', 'onnxruntime-web': '1.22.0', 'playwright-core': '1.55.0' }, undefined], 'package.json : privé, trois versions exactes, aucun script');

  /* ==================================================== 10. le paquet d'une chaîne */
  const packs = require(path.join(AUDIO, 'lib', 'packs'));
  const spoken = require(path.join(AUDIO, 'lib', 'spoken'));
  const E = (unit, ...sites) => ({ text: 'x', sites, unit, token: false });
  same([E('tijd', 'ex.recall'), E(null, 'library.words', 'listen.clip'), E(null, 'scenario.them-line'), E(null, 'library.words'), E(null, 'doctor.test'), E('ikengij', 'listen.clip')].map(packs.packOf),
    ['tijd', 'scenarios', 'scenarios', 'rest', 'rest', 'ikengij'], 'le paquet : l\'unité ; sinon scenarios si un site est une conversation ou un clip (l\'un, pas tous) ; sinon rest');
  const course = spoken.strings(ROOT), order = spoken.page(ROOT).content.units.map(u => u.id);
  const split = packs.split(course, order);
  ok(order.indexOf('scenarios') < 0 && order.indexOf('rest') < 0, 'un identifiant d\'unité est « scenarios » ou « rest »');
  same([course.length, split.length, split.map(p => p.name).slice(-2), split.map(p => p.unit).slice(-2), split.slice(0, -2).map(p => p.name).join() === order.join()],
    [3842, 58, ['scenarios', 'rest'], [null, null], true], 'le cours : 3 842 chaînes en 58 paquets, les 56 unités dans l\'ordre du cours, puis scenarios, puis rest');
  same([split.slice(0, -2).reduce((n, p) => n + p.strings.length, 0), split[split.length - 2].strings.length, split[split.length - 1].strings.length], [3502, 183, 157], 'la répartition : 3 502 dans une unité, 183 dans scenarios, 157 dans rest');
  const five = split.filter(p => ['overleven', 'ikengij', 'tijd', 'scenarios', 'rest'].indexOf(p.name) >= 0);
  same([five.map(p => p.strings.length), five.reduce((n, p) => n + p.strings.length, 0), five.reduce((n, p) => n + p.strings.filter(s => s.token).length, 0)], [[53, 51, 67, 183, 157], 511, 18], 'les cinq paquets de 6a : 511 chaînes, dont 18 portent un nom');
  same(forms.formsTsv(course.map(s => s.text)).split('\n').length - 2, 11, 'sur tout le cours, 11 chaînes ont une forme parlée qui diffère');

  /* ==================================================== 11. l'empreinte de la voix et le cachet d'une chaîne */
  same(packs.fingerprint(pins.PINS), '548f604cdb246d5c', 'l\'empreinte de la voix épinglée : 16 caractères de sha256(sha256 du .onnx, « \\n », sha256 de la config)');
  const PINS2 = { [pins.ONNX]: { sha256: 'a'.repeat(64) }, [pins.CONFIG]: { sha256: 'b'.repeat(64) } };
  const fp = packs.fingerprint(PINS2);
  same(fp, sha('a'.repeat(64) + '\n' + 'b'.repeat(64)).slice(0, 16), 'empreinte : la formule');
  same(packs.stamp('hallo', 'hallo', [], fp), sha(JSON.stringify(['hallo', 'hallo', [], fp])).slice(0, 16), 'cachet : sha256(JSON de [texte, forme parlée, corrections, empreinte]), 16 caractères');
  const base = packs.stamp('hoi / doei', 'hoi, doei', [], fp);
  same([packs.stamp('hoi / doei', 'hoi, doei', [], fp) === base, packs.stamp('hoi / dag', 'hoi, doei', [], fp) !== base, packs.stamp('hoi / doei', 'hoi doei', [], fp) !== base,
    packs.stamp('hoi / doei', 'hoi, doei', [['doei', 'dui']], fp) !== base, packs.stamp('hoi / doei', 'hoi, doei', [], packs.fingerprint(Object.assign({}, PINS2, { [pins.CONFIG]: { sha256: 'c'.repeat(64) } }))) !== base],
    [true, true, true, true, true], 'le cachet ne change qu\'avec le texte, la forme parlée, les corrections ou l\'empreinte');

  /* ==================================================== 12. un paquet, sa table, ses enregistrements */
  const two = Buffer.concat([FRAME, FRAME]);
  const bp = packs.build('tijd', [{ text: 'a', mp3: FRAME, stamp: 's1', state: 'unconfirmed', reason: 'no dictionary: a', heard: '' }, { text: 'b b', mp3: two, stamp: 's2', state: 'confirmed', reason: '', heard: 'B b.' }]);
  same([bp.recordings, bp.length, bp.bytes.length, bp.file], [[['a', 0, 8], ['b b', 8, 16]], 24, 24, 'tijd.' + sha(bp.bytes).slice(0, 8) + '.pack'], 'un paquet : les MP3 bout à bout, [texte, début, longueur] qui s\'additionnent, le nom porte 8 caractères du sha256');
  same(bp.rows[1], { text: 'b b', pack: 'tijd', sha256: sha(two), bytes: 16, state: 'confirmed', reason: '', heard: 'B b.', stamp: 's2' }, 'une ligne de la table : son état, sa raison et ce qui a été entendu');
  const tsv = packs.recordsTsv(bp.rows);
  same(tsv, 'text\tpack\tsha256\tbytes\tstate\treason\theard\tstamp\na\ttijd\t' + sha(FRAME) + '\t8\tunconfirmed\tno dictionary: a\t\ts1\nb b\ttijd\t' + sha(two) + '\t16\tconfirmed\t\tB b.\ts2\n', 'records.tsv : huit colonnes, LF');
  same(packs.parseRecords(tsv), bp.rows, 'la table se relit telle qu\'elle a été écrite');
  const hr = [{ text: 'de job', reason: 'misread: job', heard: '', stamp: 's3', date: '2026-12-30' }];
  same([packs.heldTsv(hr), packs.parseHeld(packs.heldTsv(hr)), packs.heldTsv([])], ['text\treason\theard\tstamp\tdate\nde job\tmisread: job\t\ts3\t2026-12-30\n', hr, 'text\treason\theard\tstamp\tdate\n'], 'held.tsv : cinq colonnes, LF, et il se relit');
  throws(() => packs.recordsTsv([Object.assign({}, bp.rows[0], { text: 'a\tb' })]), /^a record holds a tab or a line break: "a\\tb"$/, 'une tabulation dans un texte est refusée');
  const ix = packs.indexJson([{ unit: 'tijd', file: bp.file, length: bp.length, sha256: bp.sha256, recordings: bp.recordings }, { unit: null, file: 'rest.00000000.pack', length: 0, sha256: '0', recordings: [] }]);
  same([JSON.parse(ix), ix.indexOf('\n') === ix.length - 1], [{ version: 1, voice: 'nl_BE-nathalie-medium', packs: [
    { file: bp.file, unit: 'tijd', bytes: 24, sha256: bp.sha256, recordings: [['a', 0, 8], ['b b', 8, 16]] }, { file: 'rest.00000000.pack', unit: null, bytes: 0, sha256: '0', recordings: [] }] }, true],
  'index.json : version, voix, un paquet par entrée (unit null pour scenarios et rest), une seule ligne, LF');

  /* ==================================================== 13. la commande, avec une voix de pacotille */
  const R = require(path.join(AUDIO, 'lib', 'run'));
  const S = (text, unit, ...sites) => ({ text, sites: sites.length ? sites : ['ex.recall'], unit, token: false });
  const COURSE = [S('hallo', 'u1'), S('dag', 'u1'), S('hoi / doei', 'u1'), S('tot ziens', 'u2'), S('goeiedag Tom', 'u2'), S('Mag ik?', null, 'scenario.them-line'), S('Woordenboek', null, 'library.words')];
  let made = [], count = 0, clock = 0, ticks = 0;
  const fakeDeps = over => Object.assign({
    strings: COURSE, unitOrder: ['u1', 'u2', 'u3'], pins: PINS2, need: () => ({ ffmpeg: 'ffmpeg version fake' }), now: () => clock, versions: { 'onnxruntime-web': '1.22.0', 'espeak-ng': '1.0.2' },
    corrections: () => [],
    make: async (text, out) => { made.push(text); clock += ticks; fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.concat([FRAME, Buffer.from(text + '#' + (++count))])); return { state: 'confirmed', reason: '', heard: text }; }
  }, over);
  const at = (r, ...p) => path.join(r, ...p);
  const index = r => JSON.parse(fs.readFileSync(at(r, 'audio', 'index.json'), 'utf8'));
  const rows = r => packs.parseRecords(fs.readFileSync(at(r, 'tools', 'audio', 'records.tsv'), 'utf8'));
  const slice = (r, ix, text) => { const p = ix.packs.find(q => q.recordings.some(x => x[0] === text)), x = p.recordings.find(y => y[0] === text); return fs.readFileSync(at(r, 'audio', p.file)).subarray(x[1], x[1] + x[2]); };
  const report = r => JSON.parse(fs.readFileSync(at(r, 'tools', 'audio', 'report.json'), 'utf8'));
  const wrote = (p, n, o, m) => 'pack ' + p.file.split('.')[0] + ': ' + n + ' strings, ' + o + ' owed, ' + m + ' made, written ' + p.file + ' (' + p.bytes + ' bytes, ' + n + ' recordings)';

  /* a. la première fabrication, tout le cours de pacotille */
  const R1 = at(TMP, 'r1');
  let res = await R.run({ root: R1, workers: 1 }, fakeDeps());
  let ixa = index(R1), pk = ixa.packs;
  same([res.code, made], [0, ['hallo', 'dag', 'hoi / doei', 'tot ziens', 'goeiedag Tom', 'Mag ik?', 'Woordenboek']], 'a. tout est dû : chaque chaîne est faite une fois, dans l\'ordre du lister');
  same(res.lines, [wrote(pk[0], 3, 3, 3), wrote(pk[1], 2, 2, 2), wrote(pk[2], 1, 1, 1), wrote(pk[3], 1, 1, 1),
    'report: 7 recorded, 0 held, 0 owed, ' + pk.reduce((n, p) => n + p.bytes, 0) + ' bytes; partial: none'], 'a. une ligne par paquet, puis le rapport');
  same([pk.map(p => p.file.split('.')[0]), pk.map(p => p.unit), ixa.version, ixa.voice], [['u1', 'u2', 'scenarios', 'rest'], ['u1', 'u2', null, null], 1, 'nl_BE-nathalie-medium'], 'a. index.json : les unités dans l\'ordre, puis scenarios, puis rest');
  ok(pk.every(p => { const b = fs.readFileSync(at(R1, 'audio', p.file)); return sha(b) === p.sha256 && b.length === p.bytes && p.file === p.file.split('.')[0] + '.' + p.sha256.slice(0, 8) + '.pack'
    && p.recordings.every((r, k) => r[1] === (k ? p.recordings[k - 1][1] + p.recordings[k - 1][2] : 0)) && p.recordings.reduce((n, r) => n + r[2], 0) === b.length; }), 'a. chaque paquet : son sha256, sa longueur, son nom et ses décalages');
  const ra = rows(R1);
  ok(ra.length === 7 && ra.every(r => r.state === 'confirmed' && r.reason === '' && r.heard === r.text && r.stamp === packs.stamp(r.text, forms.spoken(r.text), [], fp) && sha(slice(R1, ixa, r.text)) === r.sha256),
  'a. records.tsv : sept lignes, l\'état et ce qui a été entendu, le cachet de la formule, le sha256 de la tranche');
  same([fs.readFileSync(at(R1, 'tools', 'audio', 'spoken-forms.tsv'), 'utf8'), fs.readFileSync(at(R1, 'tools', 'audio', 'held.tsv'), 'utf8'), fs.readdirSync(at(R1, '.cache', 'audio-work'))],
    ['text\tspoken\nhoi / doei\thoi, doei\n', 'text\treason\theard\tstamp\tdate\n', []], 'a. spoken-forms.tsv, held.tsv (l\'en-tête seul) ; le dossier de travail est vide quand les paquets sont écrits');
  same(report(R1), { version: 1, strings: 7, recorded: 7, held: 0, bytes: pk.reduce((n, p) => n + p.bytes, 0), states: { confirmed: 7 }, reasons: {}, owed: 0, partial: [],
    versions: { node: process.version, 'onnxruntime-web': '1.22.0', 'espeak-ng': '1.0.2', ffmpeg: 'ffmpeg version fake', voice: fp } }, 'a. report.json : les comptes, les octets, les versions et l\'empreinte');

  /* b. une seconde fabrication : rien n'est dû, rien ne bouge */
  const snap = r => JSON.stringify([fs.readdirSync(at(r, 'audio')).sort(), fs.readFileSync(at(r, 'audio', 'index.json'), 'utf8'), fs.readFileSync(at(r, 'tools', 'audio', 'records.tsv'), 'utf8')]);
  const before = snap(R1);
  made = [];
  res = await R.run({ root: R1 }, fakeDeps());
  same([made, snap(R1) === before, res.lines.slice(0, 4)], [[], true, ['u1', 'u2', 'scenarios', 'rest'].map((n, k) => 'pack ' + n + ': ' + [3, 2, 1, 1][k] + ' strings, 0 owed, 0 made, up to date')], 'b. rien n\'est dû : aucune fabrication, aucun fichier ne change');

  /* c. le texte change : une chaîne remplacée, une nouvelle, un paquet qui disparaît, un fichier d'un autre âge */
  const keep = Object.fromEntries(ra.map(r => [r.text, r.sha256]));
  fs.writeFileSync(at(R1, 'audio', 'zz.00000000.pack'), 'resté là');
  fs.writeFileSync(at(R1, 'audio', 'yy.11111111.pack.part'), 'à moitié écrit');
  const oldU1 = pk[0].file;
  const COURSE2 = [S('hallo', 'u1'), S('goeiemorgen', 'u1'), S('hoi / doei', 'u1'), S('tot ziens', 'u2'), S('tot straks', 'u2'), S('goeiedag Tom', 'u2'), S('Mag ik?', null, 'scenario.them-line')];
  made = [];
  res = await R.run({ root: R1, workers: 1 }, fakeDeps({ strings: COURSE2 }));
  const rc = rows(R1), ixc = index(R1);
  same(made, ['goeiemorgen', 'tot straks'], 'c. seules les chaînes nouvelles sont faites');
  same([ixc.packs.map(p => p.file.split('.')[0]), ixc.packs[0].recordings.map(r => r[0]), ixc.packs[1].recordings.map(r => r[0])], [['u1', 'u2', 'scenarios'], ['hallo', 'hoi / doei', 'goeiemorgen'], ['tot ziens', 'goeiedag Tom', 'tot straks']],
    'c. une chaîne partie est ôtée, une nouvelle est ajoutée à la fin, le paquet sans chaîne disparaît de l\'index');
  same(['hallo', 'hoi / doei', 'tot ziens', 'goeiedag Tom', 'Mag ik?'].map(t => rc.find(r => r.text === t).sha256), ['hallo', 'hoi / doei', 'tot ziens', 'goeiedag Tom', 'Mag ik?'].map(t => keep[t]), 'c. les octets déjà faits sont gardés tels quels');
  same([rc.map(r => r.text).sort(), fs.readdirSync(at(R1, 'audio')).sort()], [['Mag ik?', 'goeiedag Tom', 'goeiemorgen', 'hallo', 'hoi / doei', 'tot straks', 'tot ziens'], ['index.json'].concat(ixc.packs.map(p => p.file)).sort()],
    'c. la table ne garde que les chaînes du cours ; les paquets que l\'index ne nomme plus (l\'ancien u1, rest, un fichier resté là, un .part) sont ôtés');
  ok(oldU1 !== ixc.packs[0].file && !fs.existsSync(at(R1, 'audio', oldU1)), 'c. l\'ancien fichier de u1 n\'est plus là');

  /* d. un autre cachet (la voix a changé) : tout est refait, chacun à sa place ; un octet changé à la main : cette chaîne seule */
  const PINS3 = { [pins.ONNX]: { sha256: 'a'.repeat(64) }, [pins.CONFIG]: { sha256: 'c'.repeat(64) } };
  made = [];
  await R.run({ root: R1, workers: 1 }, fakeDeps({ strings: COURSE2, pins: PINS3 }));
  const rd = rows(R1), ixd = index(R1);
  same([made.length, ixd.packs.map(p => p.recordings.map(r => r[0])), rd.every(r => r.stamp === packs.stamp(r.text, forms.spoken(r.text), [], packs.fingerprint(PINS3))), rd.every(r => r.sha256 !== keep[r.text])],
    [7, ixc.packs.map(p => p.recordings.map(r => r[0])), true, true], 'd. une autre empreinte : les sept chaînes sont refaites, chacune à sa place, avec le nouveau cachet');
  const u2 = at(R1, 'audio', ixd.packs[1].file), u2b = fs.readFileSync(u2);
  u2b[ixd.packs[1].recordings[1][1] + 9] ^= 0xFF;
  fs.writeFileSync(u2, u2b);
  made = [];
  await R.run({ root: R1, workers: 1 }, fakeDeps({ strings: COURSE2, pins: PINS3 }));
  same(made, ['goeiedag Tom'], 'd. un octet changé à la main dans un paquet : la chaîne dont la tranche ne correspond plus à la table est refaite, et elle seule');

  /* e. --first, puis la suite */
  const R2 = at(TMP, 'r2');
  made = [];
  res = await R.run({ root: R2, workers: 1, first: 1 }, fakeDeps());
  const ixe = index(R2);
  same([made, res.lines[0], res.lines[4], report(R2).partial, report(R2).owed], [['hallo', 'tot ziens', 'Mag ik?', 'Woordenboek'],
    'pack u1: 3 strings, 3 owed, first 1 only, 1 made, written ' + ixe.packs[0].file + ' (' + ixe.packs[0].bytes + ' bytes, 1 recordings)',
    'report: 4 recorded, 0 held, 3 owed, ' + ixe.packs.reduce((n, p) => n + p.bytes, 0) + ' bytes; partial: u1, u2', ['u1', 'u2'], 3], 'e. --first 1 : la première chaîne due de chaque paquet, des paquets partiels, et le rapport le dit');
  const firstSha = rows(R2).find(r => r.text === 'hallo').sha256;
  made = [];
  res = await R.run({ root: R2, workers: 1 }, fakeDeps());
  same([made, index(R2).packs[0].recordings.map(r => r[0]), rows(R2).find(r => r.text === 'hallo').sha256 === firstSha, res.lines[0].replace(/written .*/, ''), report(R2).partial], [['dag', 'hoi / doei', 'goeiedag Tom'],
    ['hallo', 'dag', 'hoi / doei'], true, 'pack u1: 3 strings, 2 owed, 2 made, ', []], 'e. la suite ne fait que le reste, et garde la première chaîne telle quelle');

  /* f. --packs, et un nom inconnu */
  const R3 = at(TMP, 'r3');
  made = [];
  res = await R.run({ root: R3, workers: 3, packs: ['u2'] }, fakeDeps());
  same([made.sort(), index(R3).packs.map(p => p.unit), res.lines.length, report(R3).owed], [['goeiedag Tom', 'tot ziens'], ['u2'], 2, 5], 'f. --packs u2 : un seul paquet, plusieurs voies, une chaîne faite une fois chacune');
  made = [];
  res = await R.run({ root: at(TMP, 'r3b'), packs: ['u2', 'zz'] }, fakeDeps());
  same([res, made, fs.existsSync(at(TMP, 'r3b', 'audio'))], [{ code: 1, lines: ['refused: no pack named zz: a pack is a unit\'s id, scenarios or rest'] }, [], false], 'f. un nom de paquet inconnu : refusé avant tout, rien n\'est fait ni écrit');

  /* g. --minutes : on s'arrête avant la chaîne suivante, et la suite reprend les MP3 faits */
  const R4 = at(TMP, 'r4');
  made = []; clock = 0; ticks = 60000;
  const c0 = count;
  res = await R.run({ root: R4, workers: 1, minutes: 2 }, fakeDeps());
  same([res.code, made, res.lines, fs.readdirSync(at(R4, '.cache', 'audio-work')).filter(f => /mp3$/.test(f)).length, fs.existsSync(at(R4, 'audio', 'u1.00000000.pack')), index(R4).packs],
    [0, ['hallo', 'dag'], ['pack u1: 3 strings, 3 owed, 2 made, not written: 1 still owed', 'report: 0 recorded, 0 held, 7 owed, 0 bytes; partial: none', 'stopped: --minutes 2 is spent; run it again to go on'], 2, false, []],
    'g. --minutes 2 : deux chaînes faites, le paquet n\'est pas écrit, les deux MP3 attendent, l\'arrêt est dit');
  made = []; ticks = 0;
  res = await R.run({ root: R4, workers: 1 }, fakeDeps());
  const pu1 = index(R4).packs[0];
  same([made.slice(0, 1), res.lines[0].replace(/written .*/, ''), slice(R4, index(R4), 'hallo').toString('latin1', 8), fs.readdirSync(at(R4, '.cache', 'audio-work'))],
    [['hoi / doei'], 'pack u1: 3 strings, 3 owed, 1 made, 2 resumed, ', 'hallo#' + (c0 + 1), []], 'g. la reprise : seul le reste est fait, les MP3 déjà faits entrent dans le paquet, le dossier de travail est vidé');

  /* h. un refus de la voix arrête la commande à sa ligne ; ce qui est fait reste */
  const R5 = at(TMP, 'r5');
  const LINE = 'the voice has no id for the phonemes "ʔ" of "goeiedag Tom": nothing recorded';
  made = [];
  res = await R.run({ root: R5, workers: 1 }, fakeDeps({ strings: COURSE.concat([S('tot straks', 'u2')]), make: async (text, out) => { if (text === 'goeiedag Tom') { made.push(text); throw new Error(LINE); } return fakeDeps().make(text, out); } }));
  same([res.code, made, res.lines.slice(-3), index(R5).packs.map(p => p.unit), fs.readdirSync(at(R5, '.cache', 'audio-work')).filter(f => /mp3$/.test(f)).length], [1, ['hallo', 'dag', 'hoi / doei', 'tot ziens', 'goeiedag Tom'],
    ['pack u2: 3 strings, 3 owed, 1 made, not written: 2 still owed', 'report: 3 recorded, 0 held, 5 owed, ' + index(R5).packs[0].bytes + ' bytes; partial: none', 'refused: ' + LINE], ['u1'], 1],
  'h. un refus : la commande s\'arrête à sa ligne, code 1, le paquet fini est écrit, les suivants ne sont pas commencés, le MP3 déjà fait reste dans .cache/audio-work/');
  res = await R.run({ root: at(TMP, 'r6'), workers: 1 }, fakeDeps({ need: () => { throw new Error('ffmpeg is not on the PATH: install it (it is never vendored) and start a new shell'); } }));
  same([res, fs.existsSync(at(TMP, 'r6', 'audio')), fs.existsSync(at(TMP, 'r6', 'tools'))], [{ code: 1, lines: ['refused: ffmpeg is not on the PATH: install it (it is never vendored) and start a new shell'] }, false, false],
    'h. une machine à qui il manque quelque chose : une ligne, et rien n\'est écrit');

  /* i. une chaîne change de paquet et seul le nouveau est refait : la table garde la ligne des deux */
  const R8 = at(TMP, 'r8');
  await R.run({ root: R8, workers: 1 }, fakeDeps());
  const MOVED = COURSE.map(s => s.text === 'tot ziens' ? S('tot ziens', 'u1') : s);
  const movedRows = () => rows(R8).filter(r => r.text === 'tot ziens').map(r => r.pack);
  made = [];
  await R.run({ root: R8, workers: 1, packs: ['u1'] }, fakeDeps({ strings: MOVED }));
  same([made, movedRows()], [['tot ziens'], ['u1', 'u2']], 'i. la chaîne déplacée est faite dans son nouveau paquet, l\'ancien, non choisi, garde la sienne');
  made = [];
  res = await R.run({ root: R8, workers: 1, packs: ['u1'] }, fakeDeps({ strings: MOVED }));
  same([made, movedRows(), res.lines[0]], [[], ['u1', 'u2'], 'pack u1: 4 strings, 0 owed, 0 made, up to date'], 'i. la seconde fois, rien n\'est dû et la table garde les deux lignes');

  /* j. un fichier de travail qui n'est pas un MP3 mono à 48 kbit/s est refait */
  const R9 = at(TMP, 'r9');
  const workFile = at(R9, '.cache', 'audio-work', packs.stamp('hallo', 'hallo', [], fp) + '.mp3');
  fs.mkdirSync(path.dirname(workFile), { recursive: true });
  fs.writeFileSync(workFile, 'pas un MP3');
  fs.writeFileSync(workFile.replace(/mp3$/, 'json'), JSON.stringify({ state: 'confirmed', reason: '', heard: 'hallo', basis: '', sha256: sha('pas un MP3') }));
  made = [];
  res = await R.run({ root: R9, workers: 1, packs: ['u1'] }, fakeDeps());
  same([made, slice(R9, index(R9), 'hallo').subarray(0, FRAME.length).equals(FRAME)], [['hallo', 'dag', 'hoi / doei'], true], 'j. un fichier de travail invalide est refait, jamais mis en paquet');

  /* k. --first avec une autre voix : l'enregistrement périmé qui n'est pas refait quitte le paquet */
  made = [];
  await R.run({ root: R9, workers: 1, packs: ['u1'], first: 1 }, fakeDeps({ pins: PINS3 }));
  same([made, index(R9).packs[0].recordings.map(r => r[0]), rows(R9).map(r => r.text)], [['hallo'], ['hallo'], ['hallo']], 'k. un paquet ne tient jamais un enregistrement que la table dirait périmé');

  /* l. le temps passé alors que rien ne reste : pas d'arrêt, et les paquets suivants sont vus */
  const R10 = at(TMP, 'r10');
  const TWO = [S('hallo', 'u1'), S('tot ziens', 'u2')];
  await R.run({ root: R10, workers: 1, packs: ['u2'] }, fakeDeps({ strings: TWO }));
  made = []; clock = 0; ticks = 60000;
  res = await R.run({ root: R10, workers: 1, minutes: 1 }, fakeDeps({ strings: TWO }));
  ticks = 0;
  same([made, res.lines.length, res.lines[1], report(R10).owed, res.lines.filter(l => /^stopped/.test(l))], [['hallo'], 3, 'pack u2: 1 strings, 0 owed, 0 made, up to date', 0, []],
    'l. la dernière chaîne prend tout le temps : rien n\'est dit « stopped », le paquet suivant est vu');

  /* m. les chaînes tenues : sans enregistrement, dans held.tsv, et plus dues tant que leur cachet ne change pas */
  const R11 = at(TMP, 'r11'), DAY = Date.parse('2026-12-30T10:00:00Z');
  const heldRows = r => packs.parseHeld(fs.readFileSync(at(r, 'tools', 'audio', 'held.tsv'), 'utf8'));
  const judged = over => fakeDeps(Object.assign({ now: () => DAY, make: async (text, out) => {
    if (text === 'dag' || text === 'Mag ik?') { made.push(text); return { state: 'held', reason: text === 'dag' ? 'misread: dag' : 'second voice: mag', heard: 'x' }; }
    const r = await fakeDeps().make(text, out);
    return text === 'hallo' ? { state: 'unconfirmed', reason: 'no dictionary: hallo', heard: '' } : r;
  } }, over));
  made = [];
  const logged = [];
  res = await R.run({ root: R11, workers: 1 }, judged({ log: l => logged.push(l), tables: { 'words.tsv': 'word\nhallo\n' } }));
  same([res.code, index(R11).packs.map(p => p.recordings.map(r => r[0])), heldRows(R11).map(h => [h.text, h.reason, h.heard, h.date]), heldRows(R11)[0].stamp === packs.stamp('dag', 'dag', [], fp)],
    [0, [['hallo', 'hoi / doei'], ['tot ziens', 'goeiedag Tom'], ['Woordenboek']], [['dag', 'misread: dag', 'x', '2026-12-30'], ['Mag ik?', 'second voice: mag', 'x', '2026-12-30']], true], 'm. une chaîne tenue n\'est dans aucun paquet ; un paquet dont tout est tenu n\'existe pas');
  same([res.lines[2], report(R11).states, report(R11).reasons, report(R11).held, report(R11).owed, report(R11).partial], ['pack scenarios: 1 strings, 1 owed, 1 made, every string held', { unconfirmed: 1, confirmed: 4, held: 2 }, { 'no dictionary': 1, misread: 1, 'second voice': 1 }, 2, 0, []],
    'm. le rapport compte les états et les genres de raison ; une chaîne tenue n\'est pas due, et ne rend pas son paquet partiel');
  same([logged, fs.readFileSync(at(R11, 'tools', 'audio', 'words.tsv'), 'utf8'), fs.readdirSync(at(R11, '.cache', 'audio-work'))], [res.lines, 'word\nhallo\n', []], 'm. chaque ligne est dite quand elle est sue ; la table des mots est écrite ; rien ne reste au travail');
  made = [];
  const calm = snap(R11);
  res = await R.run({ root: R11, workers: 1 }, judged());
  same([made, snap(R11) === calm, heldRows(R11).length], [[], true, 2], 'm. la seconde fois, rien n\'est dû');
  made = [];
  await R.run({ root: R11, workers: 1 }, judged({ corrections: t => t === 'dag' ? [[0, 'dˈɑx']] : [], make: fakeDeps().make }));
  same([made, heldRows(R11).map(h => h.text), index(R11).packs[0].recordings.map(r => r[0]), rows(R11).find(r => r.text === 'dag').stamp === packs.stamp('dag', 'dag', [[0, 'dˈɑx']], fp)], [['dag'], ['Mag ik?'], ['hallo', 'hoi / doei', 'dag'], true],
    'm. sa lecture a changé, donc son cachet : elle est refaite, et quitte held.tsv');

  /* n. une chaîne enregistrée puis tenue quitte son paquet ; un « unchecked » de 6a est dû */
  const recs = at(R11, 'tools', 'audio', 'records.tsv');
  fs.writeFileSync(recs, fs.readFileSync(recs, 'utf8').replace(/^(hoi \/ doei\t.*\t)confirmed\t\t[^\t]*\t/m, '$1unchecked\t\t\t'));
  made = [];
  await R.run({ root: R11, workers: 1 }, judged({ corrections: t => t === 'dag' ? [[0, 'dˈɑx']] : [], make: async t => { made.push(t); return { state: 'held', reason: 'both voices: hoi', heard: 'oi' }; } }));
  same([made, index(R11).packs[0].recordings.map(r => r[0]), heldRows(R11).map(h => h.text)], [['hoi / doei'], ['hallo', 'dag'], ['hoi / doei', 'Mag ik?']], 'n. un enregistrement « unchecked » est refait et contrôlé ; tenu, il quitte son paquet');

  /* o. l'arrêt garde aussi ce qui est tenu */
  const R12 = at(TMP, 'r12');
  made = []; clock = 0;
  let steps = 0;
  res = await R.run({ root: R12, workers: 1, minutes: 1, packs: ['u1'] }, judged({ now: () => (steps++ < 3 ? 0 : 60000) }));
  same([made, res.lines[0], fs.readdirSync(at(R12, '.cache', 'audio-work')).map(f => path.extname(f)).sort()], [['hallo', 'dag'], 'pack u1: 3 strings, 3 owed, 2 made, not written: 1 still owed', ['.json', '.json', '.mp3']], 'o. arrêté après deux chaînes, dont une tenue : leurs états attendent');
  made = [];
  res = await R.run({ root: R12, workers: 1, packs: ['u1'] }, judged());
  same([made, heldRows(R12).map(h => h.text), rows(R12).map(r => r.text + ' ' + r.state)], [['hoi / doei'], ['dag'], ['hallo unconfirmed', 'hoi / doei confirmed']], 'o. la suite les reprend');

  /* p. ôter un enregistrement, et le rendre (D92) */
  const all11 = packs.split(COURSE, ['u1', 'u2', 'u3']), bytesOf = t => slice(R11, index(R11), t).toString('hex');
  const kept11 = bytesOf('dag'), before11 = report(R11), dagFix = t => t === 'dag' ? [[0, 'dˈɑx']] : [];
  const stamps11 = R.stamps(COURSE, dagFix, PINS2);
  same(await R.pull(R11, all11, 'hallo', 'on dirait\n« halo »', DAY, stamps11), 'pulled "hallo": the device\'s voice speaks it; ' + index(R11).packs[0].file + ' holds 1 recordings', 'p. une chaîne ôtée : la ligne dit son paquet');
  same([index(R11).packs[0].recordings.map(r => r[0]), bytesOf('dag') === kept11, heldRows(R11)[0], fs.readdirSync(at(R11, 'audio')).length], [['dag'], true, { text: 'hallo', reason: 'pulled: on dirait « halo »', heard: '', stamp: packs.stamp('hallo', 'hallo', [], fp), date: '2026-12-30' }, 4], 'p. les autres octets ne bougent pas, held.tsv porte ses mots, l\'ancien paquet est ôté');
  same([report(R11).held, report(R11).recorded, report(R11).owed, report(R11).reasons.pulled, report(R11).versions], [before11.held + 1, before11.recorded - 1, 0, 1, before11.versions], 'p. le rapport suit');
  made = [];
  await R.run({ root: R11, workers: 1 }, judged({ corrections: t => t === 'dag' ? [[0, 'dˈɑx']] : [] }));
  same(made, [], 'p. une fabrication ne la refait pas d\'elle-même');
  await rejects(() => R.pull(R11, all11, 'hallo', 'x', DAY, stamps11), /^"hallo" has no recording: it is held, pulled: on dirait « halo »$/, 'p. ôter deux fois est refusé');
  await rejects(() => R.pull(R11, all11, 'zz', 'x', DAY, stamps11), /^the course never speaks "zz"$/, 'p. un texte que le cours ne dit pas est refusé');
  same(await R.again(R11, all11, 'hallo', stamps11), 'owed again "hallo": run node tools/audio/make.js . (1 owed)', 'p. --again rend la chaîne à la fabrication');
  same([report(R11).owed, report(R11).partial], [1, ['u1']], 'p. le rapport dit la chaîne due, et son paquet partiel');
  await rejects(() => R.again(R11, all11, 'dag', stamps11), /^"dag" is neither held nor unconfirmed$/, 'p. et refuse une chaîne confirmée');
  made = [];
  await R.run({ root: R11, workers: 1 }, judged({ corrections: t => t === 'dag' ? [[0, 'dˈɑx']] : [] }));
  same([made, heldRows(R11).map(h => h.text)], [['hallo'], ['hoi / doei', 'Mag ik?']], 'p. la fabrication suivante la refait');
  /* une chaîne non confirmée se rend aussi : elle garde son enregistrement jusqu'à ce qu'il soit refait */
  const soft = rows(R11).find(r => r.state === 'unconfirmed').text, softSha = rows(R11).find(r => r.text === soft).sha256;
  await R.again(R11, all11, soft, stamps11);
  same([rows(R11).filter(r => r.text === soft).map(r => [r.state, r.reason, r.sha256 === softSha]), report(R11).owed], [[['unchecked', '', true]], 1], 'p. --again sur une chaîne non confirmée : due, et toujours jouée');
  /* un paquet qui ne répond plus à sa table n'est pas réécrit sans ce qui manque */
  const pack11 = at(R11, 'audio', index(R11).packs[0].file), whole11 = fs.readFileSync(pack11);
  fs.writeFileSync(pack11, Buffer.concat([Buffer.from([0]), whole11.subarray(1)]));
  await rejects(() => R.pull(R11, all11, 'dag', 'x', DAY, stamps11), /does not match records\.tsv: run node tools\/audio\/make\.js \. first$/, 'p. un paquet abîmé : ôter est refusé');
  fs.writeFileSync(pack11, whole11);

  /* q. une chaîne jugée avant l'arrêt l'est de nouveau quand ce qui l'a décidée a changé, sans que son cachet change */
  const R13 = at(TMP, 'r13');
  made = []; steps = 0;
  await R.run({ root: R13, workers: 1, minutes: 1, packs: ['u1'] }, judged({ basis: () => 'avant', now: () => (steps++ < 3 ? 0 : 60000) }));
  const first13 = made; made = [];
  await R.run({ root: R13, workers: 1, packs: ['u1'] }, judged({ basis: t => t === 'dag' ? 'après' : 'avant' }));
  same([first13, made], [['hallo', 'dag'], ['dag', 'hoi / doei']], 'q. la chaîne dont la décision a changé est jugée de nouveau, l\'autre est reprise');

  /* r. --first sur un paquet de 6a : ce qui n'est pas refait garde son enregistrement, et reste dû */
  const R14 = at(TMP, 'r14'), recs14 = at(R14, 'tools', 'audio', 'records.tsv');
  await R.run({ root: R14, workers: 1, packs: ['u1'] }, fakeDeps());
  fs.writeFileSync(recs14, fs.readFileSync(recs14, 'utf8').replace(/\tconfirmed\t/g, '\tunchecked\t'));
  const shas = () => rows(R14).map(r => r.text + ' ' + r.state + ' ' + r.sha256.slice(0, 6)), before14 = shas();
  await R.run({ root: R14, workers: 1, packs: ['u1'], first: 1 }, fakeDeps());
  same([shas().length, shas().slice(1), index(R14).packs[0].recordings.length], [3, before14.slice(1), 3], 'r. les autres enregistrements restent, « unchecked »');
  ok(/ confirmed /.test(shas()[0]) && report(R14).partial.join() === 'u1', 'r. la première est refaite, et le paquet reste partiel');

  /* s. une commande à la fois : une chaîne ôtée pendant une fabrication serait perdue, ou son paquet le serait */
  const R15 = at(TMP, 'r15'), all15 = packs.split(COURSE, ['u1', 'u2', 'u3']), stamps15 = R.stamps(COURSE, () => [], PINS2);
  const lock15 = at(R15, '.cache', 'audio-work', 'lock'), work15 = (r, t, ext) => at(r, '.cache', 'audio-work', stamps15.get(t) + ext);
  await R.run({ root: R15, workers: 1, packs: ['u1'] }, fakeDeps());
  const said = [];
  const inside = async f => { try { said.push(await f()); } catch (e) { said.push(e.message); } };
  res = await R.run({ root: R15, workers: 1 }, fakeDeps({ make: async (text, out) => {
    if (!said.length) { await inside(() => R.pull(R15, all15, 'hallo', 'x', DAY, stamps15)); await inside(() => R.again(R15, all15, 'hallo', stamps15)); said.push((await R.run({ root: R15 }, fakeDeps())).lines[0]); }
    return fakeDeps().make(text, out);
  } }));
  const BUSY = 'another making or pull is running: wait until it ends';
  same([said, res.code, index(R15).packs.every(p => fs.existsSync(at(R15, 'audio', p.file))), rows(R15).length], [[BUSY, BUSY, 'refused: ' + BUSY], 0, true, 7], 's. pendant une fabrication, ôter, rendre et fabriquer sont refusés d\'une ligne');
  /* le verrou n'est pas un numéro dans un fichier : un vieux fichier, au numéro d'un processus vivant, ne bloque rien ; un processus qui tient le
     verrou le garde jusqu'à sa mort, tuée comprise, et le système le lui reprend ; un autre dépôt, ou la copie d'un dépôt, a le sien */
  fs.writeFileSync(lock15, String(process.pid));
  same((await R.run({ root: R15 }, fakeDeps())).code, 0, 's. un fichier « lock » d\'un autre âge, au numéro d\'un processus vivant, ne bloque rien');
  /* Le processus qui tient le verrou finit seul quand son parent n'est plus là : son entrée standard se ferme alors, et un TERM reçu par cette suite ne le laisse pas vivre. */
  const HOLD = "require(process.argv[1]).lock(process.argv[2]).then(() => { console.log('held'); setInterval(() => {}, 1000); process.stdin.on('close', () => process.exit(0)); process.stdin.resume(); })";
  const startHolder = root => spawn(process.execPath, ['-e', HOLD, path.join(AUDIO, 'lib', 'run'), root], { stdio: ['pipe', 'pipe', 'inherit'] });
  const heldBy = h => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('le processus ne prend pas le verrou')), 20000); h.once('exit', () => rej(new Error('le processus est mort'))); h.stdout.once('data', () => { clearTimeout(t); res(); }); });
  const holder = startHolder(R15);
  try {
    await heldBy(holder);
    const other = (await R.run({ root: R15 }, fakeDeps())).lines[0], elsewhere = (await R.run({ root: R15 + '-bis', workers: 1, packs: ['u1'] }, fakeDeps())).code;
    /* un lien (une jonction sous Windows, qui n'exige aucun droit ; un lien symbolique ailleurs) vers le même dépôt partage son verrou :
       le nom vient du chemin réel, pas de l'écriture du chemin */
    const link15 = at(TMP, 'r15-lien');
    fs.symlinkSync(R15, link15, 'junction');
    let viaLink;
    try { viaLink = (await R.run({ root: link15 }, fakeDeps())).lines[0]; } finally { fs.unlinkSync(link15); }
    same([viaLink, fs.existsSync(R15)], ['refused: ' + BUSY, true], 's. un lien vers le dépôt qui tient le verrou est refusé de même');
    const gone = new Promise(res => holder.once('exit', res));
    holder.kill('SIGKILL');
    await gone;
    same([other, elsewhere, (await R.run({ root: R15 }, fakeDeps())).code], ['refused: ' + BUSY, 0, 0], 's. le verrou d\'un autre processus refuse d\'une ligne et pas un autre dépôt ; tué, le processus le lâche avec lui');
  } finally { holder.kill('SIGKILL'); }
  /* un parent qui disparaît (un TERM, une coupure) ferme l'entrée du processus, qui finit seul et lâche le verrou */
  const orphan = startHolder(at(TMP, 'r15-orphelin'));
  try {
    await heldBy(orphan);
    const left = new Promise(res => orphan.once('exit', res)), late = new Promise(res => setTimeout(() => res('toujours là'), 10000));
    orphan.stdin.destroy();
    same(await Promise.race([left.then(() => 'fini'), late]), 'fini', 's. le processus qui tient le verrou finit seul quand son parent n\'est plus là (son entrée se ferme)');
  } finally { orphan.kill('SIGKILL'); }

  /* t. ce qui attend au travail : l'MP3 doit être celui que son état juge, et l'état doit être entier */
  const R16 = at(TMP, 'r16'), stopAfter = n => { let k = 0; return () => (k++ < n + 1 ? 0 : 60000); };
  await R.run({ root: R16, workers: 1, minutes: 1, packs: ['u1'] }, fakeDeps({ now: stopAfter(2) }));
  fs.writeFileSync(work15(R16, 'hallo', '.mp3'), Buffer.concat([FRAME, Buffer.from('un essai que personne n\'a contrôlé')]));
  fs.writeFileSync(work15(R16, 'dag', '.json'), '');
  made = [];
  res = await R.run({ root: R16, workers: 1, packs: ['u1'] }, fakeDeps());
  same([made, res.code, slice(R16, index(R16), 'hallo').indexOf('personne')], [['hallo', 'dag', 'hoi / doei'], 0, -1], 't. un MP3 écrit depuis par-dessus, ou un état vide : la chaîne est refaite, jamais mise en paquet telle quelle');

  /* u. ce qu'un arrêt a laissé au travail d'une chaîne rangée depuis ne revient pas */
  const leave = (r, t) => { const mp3 = slice(r, index(r), t); fs.writeFileSync(work15(r, t, '.mp3'), mp3); fs.writeFileSync(work15(r, t, '.json'), JSON.stringify({ state: 'confirmed', reason: '', heard: t, basis: '', sha256: sha(mp3) })); };
  leave(R16, 'hallo');
  fs.writeFileSync(work15(R16, 'dag', '.mp3.2'), 'x');
  await R.pull(R16, all15, 'hallo', 'faux', DAY, stamps15);
  await R.again(R16, all15, 'hallo', stamps15);
  made = [];
  await R.run({ root: R16, workers: 1, packs: ['u1'] }, fakeDeps());
  same([made, fs.readdirSync(at(R16, '.cache', 'audio-work'))], [['hallo'], []], 'u. une chaîne ôtée puis rendue est refaite, pas reprise ; le dossier de travail est vidé de ce qui n\'est plus dû');
  leave(R16, 'dag');
  await R.run({ root: R16, workers: 1, packs: ['u1'] }, fakeDeps());
  same(fs.readdirSync(at(R16, '.cache', 'audio-work')), [], 'u. une fabrication où rien n\'est dû le vide aussi');

  /* v. une chaîne ôtée le reste, même coupée au milieu, tant que son texte, sa lecture et la voix sont ceux qu'on a entendus */
  for (const cut of ['index.json', 'records.tsv']) {
    const R17 = at(TMP, 'r17-' + cut), rename = fs.renameSync;
    await R.run({ root: R17, workers: 1, packs: ['u1'] }, fakeDeps());
    fs.renameSync = (a, b) => { if (path.basename(b) === cut) throw new Error('coupé'); return rename(a, b); };
    try { await rejects(() => R.pull(R17, all15, 'hallo', 'faux', DAY, stamps15), /^coupé$/, 'v. la coupure à ' + cut); } finally { fs.renameSync = rename; }
    made = [];
    await R.run({ root: R17, workers: 1, packs: ['u1'] }, fakeDeps());
    same([made.indexOf('hallo'), heldRows(R17).map(h => h.text + ' ' + h.reason), index(R17).packs[0].recordings.map(r => r[0])], [-1, ['hallo pulled: faux'], ['dag', 'hoi / doei']], 'v. ôtée et coupée avant ' + cut + ' : la fabrication suivante la garde tenue, avec ses mots, hors de son paquet');
  }
  const R18 = at(TMP, 'r18'), fix18 = t => t === 'hallo' ? [[0, 'hɑlˈoː']] : [];
  await R.run({ root: R18, workers: 1, packs: ['u1'] }, fakeDeps());
  await R.pull(R18, all15, 'hallo', 'faux', DAY, R.stamps(COURSE, fix18, PINS2));
  made = [];
  await R.run({ root: R18, workers: 1, packs: ['u1'] }, fakeDeps({ corrections: fix18 }));
  same([made, heldRows(R18)], [['hallo'], []], 'v. ôtée alors que sa lecture a changé depuis l\'enregistrement : la suivante la refait, corrigée');

  /* w. le refus tient sur une ligne */
  res = await R.run({ root: at(TMP, 'r19'), workers: 1, packs: ['u1'] }, fakeDeps({ make: async () => { throw new Error('la carte s\'arrête\n  at plusieurs lignes'); } }));
  same(res.lines.slice(-1), ['refused: la carte s\'arrête'], 'w. une erreur de plusieurs lignes n\'en donne qu\'une');

  /* ==================================================== 14. les processus : un par voie */
  const openPool = (...args) => { const p = require(path.join(AUDIO, 'lib', 'pool')).openPool(...args); pools.push(p); return p; };
  const FAKE = path.join(TMP, 'fake-worker.js');
  fs.writeFileSync(FAKE, [
    "const fs = require('fs');",
    "process.on('message', m => {",
    "  if (m.text === 'stop') { setImmediate(() => { process.exitCode = 3; process.removeAllListeners('message'); process.disconnect(); }); return; }",
    "  if (m.text === 'mute') return;",
    "  if (m.text === 'boom') { process.send({ error: LINE }); return; }",
    "  fs.writeFileSync(m.out, process.argv[2] + '|' + m.text + (m.voice ? '|' + m.voice + '|' + m.clauses[0].ph : ''));",
    "  process.send({ spoken: m.text, ms: 1, edges: { lead: 0.05, trail: 0.05 } });",
    "});"
  ].join('\n').replace('LINE', JSON.stringify(LINE)) + '\n');
  const within = p => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('rien après 10 s')), 10000); p.then(x => { clearTimeout(t); res(x); }, e => { clearTimeout(t); rej(e); }); });
  const pool = openPool(TMP, 2, FAKE);
  const outs = ['a', 'b', 'c'].map(n => path.join(TMP, 'out-' + n));
  const got = await Promise.all([pool.make('a', outs[0], 0), pool.make('b', outs[1], 1)]);
  await pool.make('c', outs[2], 0, { voice: 'a', clauses: [{ ph: 'se' }] });
  same([got.map(g => g.spoken), outs.map(o => fs.readFileSync(o, 'utf8'))], [['a', 'b'], [TMP + '|a', TMP + '|b', TMP + '|c|a|se']], 'pool : chaque voie écrit le fichier qu\'on lui donne, le dépôt en argument, la voix et les clauses quand on les donne');
  await rejects(() => within(pool.make('boom', outs[0], 1)), new RegExp('^' + LINE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'), 'pool : le refus d\'un processus revient tel quel, sur une ligne');
  await rejects(() => within(pool.make('stop', outs[0], 1)), /^a worker stopped \(exit code 3\)$/, 'pool : un processus qui s\'arrête rejette son travail');
  await rejects(() => pool.make('a', outs[0], 1), /^a worker stopped$/, 'pool : une voie arrêtée refuse la suite');
  same((await pool.make('a', outs[0], 0)).spoken, 'a', 'pool : l\'autre voie continue');
  pool.close();
  const mute = openPool(TMP, 1, FAKE, 50);
  await rejects(() => within(mute.make('mute', outs[0], 0)), /^a worker gave no answer in five minutes$/, 'pool : un processus qui se tait rejette son travail');
  await rejects(() => mute.make('a', outs[0], 0), /^a worker stopped$/, 'pool : et sa voie ne sert plus');
  mute.close();
  /* le vrai worker.js, dans la copie sans paquet : son refus revient par le pool */
  const real = openPool(TMP, 1, path.join(COPY, 'tools', 'audio', 'worker.js'));
  await rejects(() => within(real.make('hallo', path.join(TMP, 'out-real'), 0)), /^tools\/audio\/node_modules lacks onnxruntime-web: run npm ci --ignore-scripts in tools\/audio$/, 'worker.js, sur une machine sans paquet : le refus d\'une ligne revient');
  real.close();

  /* ==================================================== 15. make.js, comme une machine neuve le lance */
  same(['--first 0', '--bogus 1', '--packs', '--workers x', '--minutes 1.5'].map(a => run(COPY, 'make.js', [path.join(TMP, 'r7')].concat(a.split(' ')))), Array(5).fill({ code: 1, lines: ['usage: node tools/audio/make.js [<repo>] [--packs a,b] [--minutes n] [--first n] [--workers n]'] }),
    'make.js : un drapeau inconnu, sans valeur ou d\'une valeur qui n\'est pas un entier positif : l\'usage, code 1');
  same(run(COPY, 'make.js', [path.join(TMP, 'r7'), '--packs', 'overleven', '--first', '5']), { code: 1, lines: ['refused: tools/audio/node_modules lacks onnxruntime-web: run npm ci --ignore-scripts in tools/audio'] }, 'make.js, sur une machine sans paquet, refuse d\'une ligne');
  ok(!fs.existsSync(path.join(TMP, 'r7')), 'et n\'écrit rien');
  same(run(COPY, 'pull.js', [path.join(TMP, 'r7'), 'hallo']), { code: 1, lines: ['usage: node tools/audio/pull.js <repo> <text> <why> | <repo> <text> --again'] }, 'pull.js sans les mots du mainteneur dit son usage');
  same(['--agian', '   '].map(why => run(COPY, 'pull.js', [path.join(TMP, 'r7'), 'hallo', why]).lines[0].slice(0, 6)), ['usage:', 'usage:'], 'pull.js : un drapeau mal tapé ou des blancs ne sont pas des mots : l\'usage, et rien n\'est ôté');
}

/* Le code de sortie est posé, jamais process.exit (#195). */
process.exitCode = 1;   // une attente qui ne finit jamais ne doit pas passer : main() le pose à la fin
main().then(() => { process.exitCode = fails ? 1 : 0; }, e => { console.log('CRASH ' + (e && e.stack || e)); process.exitCode = 1; });
