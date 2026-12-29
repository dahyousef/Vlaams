/* L'outil des enregistrements, tools/audio/ : ce qui fait un enregistrement (pins de la voix, forme parlée,
   clauses, rognage, WAV, en-tête MP3, drapeaux de ffmpeg, refus) et la commande de téléchargement.
     node test/tools/audio.js .
   Sans paquet, sans voix, sans ffmpeg, sans .cache/ et sans réseau : la voix et ffmpeg sont des doubles
   injectés par `deps` et `io`, et chaque fichier est écrit dans un dossier temporaire. Personne n'écoute un
   enregistrement (D78) : le suivant est jugé à ses octets, et deux fabrications ne se comparent jamais, car la
   voix n'est pas déterministe.

   Ce que ce contrôle ne voit pas : la vraie voix, le vrai front end et le vrai ffmpeg. Une tâche qui les
   change les joue sur quelques chaînes (node tools/audio/one.js). */
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { spawnSync } = require('child_process');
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

async function main() {
  const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vlaams-audio-'));

  /* ==================================================== 1. les pins de la voix */
  const keys = Object.keys(pins.PINS);
  same(keys, ['voice/nl_BE-nathalie-medium.onnx', 'voice/nl_BE-nathalie-medium.onnx.json', 'voice/MODEL_CARD'], 'trois pins : la voix, sa config, sa fiche');
  same(keys.map(k => [pins.PINS[k].date, pins.PINS[k].bytes, pins.PINS[k].sha256.slice(0, 8)]),
    [['2026-12-26', 63221984, '2f12aea0'], ['2026-12-26', 6251, 'eb3acc45'], ['2026-12-26', 455, 'f3a3d035']], 'chaque pin : sa date, sa taille, son sha256');
  ok(keys.every(k => /^[0-9a-f]{64}$/.test(pins.PINS[k].sha256) && pins.PINS[k].url.indexOf('https://huggingface.co/rhasspy/piper-voices/resolve/main/nl/nl_BE/nathalie/medium/') === 0
    && pins.PINS[k].url.slice(-path.basename(k).length) === path.basename(k)), 'chaque adresse est celle de la voix, au nom de sa clé');
  ok(!/require\(/.test(fs.readFileSync(path.join(AUDIO, 'lib', 'pins.js'), 'utf8')), 'pins.js ne requiert rien : des données seulement');
  same([pins.ONNX, pins.CONFIG, pins.CARD], keys, 'les trois noms exportés sont les trois clés');
  ok(Object.keys(cache.PINS).every(k => keys.indexOf(k) < 0), 'les pins de la voix ne sont pas ceux du kit');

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
    synth: async s => { calls.push(['synth', s]); return { samples: clip, sr: SR }; },
    encode: async w => { calls.push(['encode', w.length]); return FRAME; }
  };
  const one = await v.makeOne('jij / je bent', deps);
  same(calls, [['synth', 'jij, je bent'], ['encode', 44 + 2 * (2000 + 2 * KEEP)]], 'makeOne : la forme parlée à la voix, puis le clip rogné, en WAV, à l\'encodeur');
  same([one.mp3 === FRAME, one.spoken, typeof one.ms, one.edges], [true, 'jij, je bent', 'number', { lead: KEEP / SR, trail: KEEP / SR }], 'makeOne rend le MP3, la forme parlée, le temps et le silence gardé à chaque bout');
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
  fs.writeFileSync(onnx, bodyOnnx);
  throws(() => v.need(REPO, io()), /^\.cache\/voice\/nl_BE-nathalie-medium\.onnx\.json is missing: run node tools\/audio\/fetch\.js \.$/, 'sans la config : de même');
  fs.writeFileSync(cfg, bodyCfg.replace('22050', '22051'));
  throws(() => v.need(REPO, io()), /^\.cache\/voice\/nl_BE-nathalie-medium\.onnx\.json does not match its pin: run node tools\/audio\/fetch\.js \.$/, 'un fichier de la bonne taille mais d\'un autre sha256 est refusé');
  fs.writeFileSync(cfg, bodyCfg);
  throws(() => v.need(REPO, io({ spawn: () => ({ error: new Error('ENOENT'), status: null }) })), /^ffmpeg is not on the PATH: install it \(it is never vendored\) and start a new shell$/, 'sans ffmpeg : une ligne');
  throws(() => v.need(REPO, io({ spawn: () => ({ status: 1, stdout: '' }) })), /^ffmpeg is not on the PATH/, 'un ffmpeg qui échoue est dit de même');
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
  same([pkg.private, pkg.dependencies, pkg.scripts], [true, { 'espeak-ng': '1.0.2', 'onnxruntime-web': '1.22.0' }, undefined], 'package.json : privé, deux versions exactes, aucun script');

  fs.rmSync(TMP, { recursive: true, force: true });
  console.log('\n' + checks + ' contrôles, ' + (fails === 0 ? 'OUTIL AUDIO CONFORME' : fails + ' ÉCHEC(S)'));
}

/* Le code de sortie est posé, jamais process.exit (#195). */
main().then(() => { process.exitCode = fails ? 1 : 0; }, e => { console.log('CRASH ' + (e && e.stack || e)); process.exitCode = 1; });
