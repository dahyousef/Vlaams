/* Faire un enregistrement : la forme parlée, le front end, la voix, le rognage, le MP3. Chaque étape est une
   fonction à part, portée du prototype de la séance de conception (pm.mjs) ; makeOne les enchaîne, avec la
   voix et ffmpeg injectés (`deps`), si bien que les tests tournent sans paquet, sans voix et sans ffmpeg.

     const v = require('./voice');
     await v.makeOne(text, deps, clauses)  { mp3, spoken, ms, edges }  ; deps = { synth(spoken, clauses) → { samples, sr, missing }, encode(wav) → mp3 }
     await v.openVoice(repo, io, voice)    { ffmpeg, deps }  : les vraies deps, ou une erreur d'une ligne qui dit quoi faire

   `clauses` sont celles que lib/reading.js a corrigées ; sans elles, le front end lit le texte tel quel.

   WebAssembly seulement (onnxruntime-web sur son backend wasm, un fil ; espeak-ng et son wasm) : aucun module
   natif, donc rien que Smart App Control bloque. Aucun paquet n'est chargé en tête d'un module : ils le sont
   dans les fonctions qui s'en servent. Personne n'écoute un enregistrement (D78) : on le juge à ses octets. */
const fs = require('fs'), path = require('path');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const { sha256 } = require(path.join(__dirname, '..', '..', 'content', 'lib', 'cache'));
const forms = require('./forms');
const pins = require('./pins');

/* Le silence est |x| < 0,01 sur les échantillons normalisés au pic ; on garde 0,05 s hors du premier et du
   dernier échantillon sonore (1 103 échantillons à 22 050 Hz). Pas de fondu. */
const THRESHOLD = 0.01, KEEP_S = 0.05;
const FFMPEG_FLAGS = ['-c:a', 'libmp3lame', '-b:a', '48k', '-ac', '1', '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '0'];
const ffmpegArgs = (wav, mp3) => ['-y', '-loglevel', 'error', '-i', wav].concat(FFMPEG_FLAGS, [mp3]);
const PACKAGES = ['onnxruntime-web', 'espeak-ng'];
const HINT = {
  packages: 'run npm ci --ignore-scripts in tools/audio',
  cache: 'run node tools/audio/fetch.js .'
};

/* ---------- le front end : les clauses comme Piper les coupe ---------- */

/* Un signe parmi , . ; : ! ? finit une clause quand une espace ou la fin du texte le suit. « ... » ou « … » finit
   une clause sans terminateur ni fin de phrase. Ce qui reste à la fin est une dernière clause qui finit la phrase. */
function splitClauses(text) {
  const out = [];
  let buf = '', i = 0;
  const n = text.length;
  const push = (term, eos) => { const t = buf.trim(); buf = ''; if (t.length) out.push({ text: t, term, eos }); };
  while (i < n) {
    const ch = text[i];
    if (ch === '…' || (ch === '.' && text[i + 1] === '.')) {
      let j = i;
      while (j < n && (text[j] === '.' || text[j] === '…')) j++;
      push('', false);
      i = j;
      continue;
    }
    if (',.;:!?'.indexOf(ch) !== -1) {
      const nx = text[i + 1];
      if (nx === undefined || /\s/.test(nx)) { push(ch, ch === '.' || ch === '?' || ch === '!'); i++; continue; }
    }
    buf += ch;
    i++;
  }
  push('', true);
  return out;
}

/* Les clauses avec leurs phonèmes. espeak-ng donne une ligne par clause, sans terminateur : on les apparie aux
   clauses de splitClauses ; si les comptes diffèrent, chaque clause est phonémisée seule. */
async function phonemizeClauses(espeak, text, voice) {
  const cl = splitClauses(text);
  const whole = await espeak.lines(text, voice);
  let phs;
  if (whole.length === cl.length) phs = whole;
  else {
    phs = [];
    for (const c of cl) phs.push((await espeak.lines(c.text + c.term, voice)).join(' '));
  }
  return cl.map((c, k) => ({ text: c.text, term: c.term, eos: c.eos, ph: phs[k] }));
}

/* Les phonèmes qui forment une grappe de voyelles de la config sont recollés (Piper le fait à chaque fin de phrase). */
function mergeClusters(phones, clusters) {
  const set = new Set(clusters.map(c => c.join('\u0001')));
  const maxLen = clusters.reduce((m, c) => Math.max(m, c.length), 0);
  if (!set.size) return phones;
  const out = [];
  let i = 0;
  while (i < phones.length) {
    let match = null;
    for (let n = Math.min(maxLen, phones.length - i); n > 1; n--) {
      if (set.has(phones.slice(i, i + n).join('\u0001'))) { match = phones.slice(i, i + n); break; }
    }
    if (match) { out.push(match.join('')); i += match.length; } else { out.push(phones[i]); i++; }
  }
  return out;
}

/* Les clauses en phrases de phonèmes : un seul passage de la voix par phrase. */
function toSentences(clauses, cfg) {
  const clusters = cfg.vowel_clusters || [];
  const all = [];
  let cur = [];
  for (const c of clauses) {
    let s = c.ph.replace(/\([^)]+\)/g, '');
    s += c.term;
    if (!c.eos) s += ' ';
    for (const cp of s.normalize('NFD')) cur.push(cp);
    if (c.eos) { all.push(mergeClusters(cur, clusters)); cur = []; }
  }
  if (cur.length) all.push(mergeClusters(cur, clusters));
  return all;
}

/* ^ _ p _ p _ … $ ; un phonème que la carte ne connaît pas est sauté avec son blanc, et noté dans `missing`. */
function toIds(phonemes, map, missing) {
  const ids = [];
  const put = k => { for (const x of map[k]) ids.push(x); };
  put('^'); put('_');
  for (const p of phonemes) {
    if (map[p] === undefined) { if (missing) missing.push(p); continue; }
    put(p); put('_');
  }
  put('$');
  return ids;
}

/* ---------- la voix, le rognage, le WAV ---------- */

/* Normalisé au pic (zéros sous 1e-8), borné à [-1, 1], comme voice.py de Piper. */
function normalise(a) {
  let peak = 0;
  for (let i = 0; i < a.length; i++) { const v = Math.abs(a[i]); if (v > peak) peak = v; }
  if (peak < 1e-8) a.fill(0);
  else for (let i = 0; i < a.length; i++) a[i] = a[i] / peak;
  for (let i = 0; i < a.length; i++) { if (a[i] > 1) a[i] = 1; else if (a[i] < -1) a[i] = -1; }
  return a;
}

/* Le premier et le dernier échantillon sonores, ou null quand tout est silence. */
function loud(samples) {
  let a = 0, b = samples.length - 1;
  while (a < samples.length && Math.abs(samples[a]) < THRESHOLD) a++;
  if (a >= samples.length) return null;
  while (b > a && Math.abs(samples[b]) < THRESHOLD) b--;
  return { first: a, last: b };
}

/* Le silence de chaque bout, en secondes ; null quand tout est silence. */
function silence(samples, sr) {
  const l = loud(samples);
  return l && { lead: l.first / sr, trail: (samples.length - 1 - l.last) / sr };
}

/* Le clip rogné, ou null quand il n'a aucun son. Un silence plus court que 0,05 s reste tel quel. */
function trim(samples, sr) {
  const l = loud(samples);
  if (!l) return null;
  const keep = Math.round(KEEP_S * sr);
  const from = Math.max(0, l.first - keep), to = Math.min(samples.length, l.last + 1 + keep);
  return { samples: samples.subarray(from, to), lead: l.first / sr, trail: (samples.length - 1 - l.last) / sr };
}

/* 16 bits, comme Piper : clip(x * 32767, -32767, 32767) tronqué. */
function wavBytes(samples, sr) {
  const n = samples.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0, 'ascii'); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8, 'ascii');
  buf.write('fmt ', 12, 'ascii'); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36, 'ascii'); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    let v = samples[i] * 32767;
    if (v > 32767) v = 32767; else if (v < -32767) v = -32767;
    buf.writeInt16LE(Math.trunc(v), 44 + i * 2);
  }
  return buf;
}

/* ---------- le MP3, jugé à ses octets ---------- */

const KBPS = { 1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] };
const HZ = { 1: [44100, 48000, 32000], 2: [22050, 24000, 16000], 2.5: [11025, 12000, 8000] };

/* L'en-tête de la première trame d'un MP3 (couche III) : { version, kbps, hz, channels }, ou null quand les
   octets ne commencent pas par une trame MPEG (un en-tête ID3 d'abord, par exemple). */
function mp3Header(buf) {
  if (buf.length < 4 || buf[0] !== 0xFF || (buf[1] & 0xE0) !== 0xE0) return null;
  const version = [2.5, null, 2, 1][(buf[1] >> 3) & 3];
  const layer3 = ((buf[1] >> 1) & 3) === 1;
  const bitrate = buf[2] >> 4, rate = (buf[2] >> 2) & 3;
  if (version === null || !layer3 || bitrate === 0 || bitrate === 15 || rate === 3) return null;
  return { version, kbps: KBPS[version === 1 ? 1 : 2][bitrate], hz: HZ[version][rate], channels: (buf[3] >> 6) === 3 ? 1 : 2 };
}

/* Ce qu'un enregistrement doit être : une trame MPEG d'abord, mono, 48 kbit/s. */
function isMono48(buf) {
  const h = mp3Header(buf);
  return !!h && h.channels === 1 && h.kbps === 48;
}

/* Les octets d'un MP3 décodés par ffmpeg : l'en-tête, les secondes, le silence de chaque bout. */
function inspect(mp3, io) {
  const header = mp3Header(mp3);
  if (!header) throw new Error('the bytes do not start with an MPEG frame');
  const spawn = (io && io.spawn) || spawnSync;
  const r = spawn('ffmpeg', ['-v', 'error', '-i', 'pipe:0', '-f', 'f32le', '-ac', '1', 'pipe:1'], { input: mp3, maxBuffer: 64 * 1024 * 1024 });
  if (r.error || r.status !== 0) throw new Error('ffmpeg could not decode the recording');
  const samples = new Float32Array(Math.floor(r.stdout.length / 4));
  for (let i = 0; i < samples.length; i++) samples[i] = r.stdout.readFloatLE(i * 4);
  return Object.assign({ header, seconds: samples.length / header.hz }, silence(samples, header.hz));
}

/* ---------- ce que la machine doit avoir ---------- */

const cacheFile = (repo, key) => path.join(path.resolve(repo), '.cache', key);

/* Refuse d'une ligne, avant tout travail : les paquets, la voix dans .cache/ (taille et sha256), ffmpeg.
   Rend { ffmpeg } : la première ligne de `ffmpeg -version`, pour le rapport. `io` injecte pour les tests ; `more` ajoute
   ce que la fabrication entière demande : { packages, keys }. */
function need(repo, io, more) {
  const table = (io && io.pins) || pins.PINS;
  const resolve = (io && io.resolve) || require.resolve;
  const spawn = (io && io.spawn) || spawnSync;
  PACKAGES.concat((more && more.packages) || []).forEach(name => {
    try { resolve(name); }
    catch (e) { throw new Error('tools/audio/node_modules lacks ' + name + ': ' + HINT.packages); }
  });
  const files = (more && more.keys) || [pins.ONNX, pins.CONFIG];
  files.forEach(key => {
    if (!fs.existsSync(cacheFile(repo, key))) throw new Error('.cache/' + key + ' is missing: ' + HINT.cache);
  });
  files.forEach(key => {
    const file = cacheFile(repo, key);
    if (fs.statSync(file).size !== table[key].bytes || sha256(file) !== table[key].sha256) {
      throw new Error('.cache/' + key + ' does not match its pin: ' + HINT.cache);
    }
  });
  const r = spawn('ffmpeg', ['-version'], { encoding: 'utf8' });
  if (r.error || r.status !== 0) throw new Error('ffmpeg is not on the PATH: install it (it is never vendored) and start a new shell');
  return { ffmpeg: String(r.stdout).split(/\r?\n/)[0] };
}

/* ---------- les vrais paquets ---------- */

/* espeak-ng en WebAssembly, par sa seule ligne de commande : une instance par appel, sur un module compilé une fois. */
async function openEspeak() {
  const entry = require.resolve('espeak-ng');
  const ESpeakNg = (await import(pathToFileURL(entry).href)).default;
  const wasm = new WebAssembly.Module(fs.readFileSync(path.join(path.dirname(entry), 'espeak-ng.wasm')));
  /* le texte entier, sans -b : « -b=1 » faisait lire l'UTF-8 comme du 8 bits */
  const lines = async (text, voice) => {
    let file = null;
    const mod = {
      arguments: ['--phonout', 'gen', '-q', '--ipa', '-v', voice || 'nl', text],
      print() {}, printErr() {},
      instantiateWasm: (info, receive) => { const inst = new WebAssembly.Instance(wasm, info); receive(inst, wasm); return inst.exports; }
    };
    const e = await ESpeakNg(mod);
    try { file = e.FS.readFile('gen', { encoding: 'utf8' }); } catch (x) { file = null; }
    if (file === null) throw new Error('espeak gave no output for ' + JSON.stringify(text));
    return file.split('\n').map(x => x.trim()).filter(x => x.length > 0);
  };
  return { lines };
}

async function openOrt() {
  const m = await import('onnxruntime-web');
  const ort = m.default || m;
  ort.env.wasm.numThreads = 1;
  return ort;
}

/* La voix de la config : les valeurs d'inférence sont les siennes, et les valeurs par défaut de Piper n'y servent
   que si la config les omet. */
function scalesOf(cfg) {
  const inf = cfg.inference || {};
  return [inf.noise_scale === undefined ? 0.667 : inf.noise_scale, inf.length_scale === undefined ? 1.0 : inf.length_scale, inf.noise_w === undefined ? 0.8 : inf.noise_w];
}

/* Les phrases que la voix dit : les clauses que lib/reading.js a corrigées, ou, sans elles, celles du front end. */
async function sentencesOf(espeak, spoken, clauses, cfg) {
  return toSentences(clauses || await phonemizeClauses(espeak, spoken, (cfg.espeak && cfg.espeak.voice) || 'nl'), cfg);
}

async function openSynth(repo, voice) {
  const ort = await openOrt();
  const espeak = await openEspeak();
  const cfg = JSON.parse(fs.readFileSync(cacheFile(repo, voice.CONFIG), 'utf8'));
  const sess = await ort.InferenceSession.create(fs.readFileSync(cacheFile(repo, voice.ONNX)), { executionProviders: ['wasm'] });
  if (sess.inputNames.indexOf('sid') !== -1) throw new Error('this voice lists a sid input: not handled');
  const scales = scalesOf(cfg);
  const sentence = async ids => {
    const T = ids.length;
    const out = await sess.run({
      input: new ort.Tensor('int64', BigInt64Array.from(ids.map(x => BigInt(x))), [1, T]),
      input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(T)]), [1]),
      scales: new ort.Tensor('float32', Float32Array.from(scales), [3])
    });
    return normalise(Float32Array.from(out[sess.outputNames[0]].data));
  };
  return async (spoken, clauses) => {
    const sentences = await sentencesOf(espeak, spoken, clauses, cfg);
    const parts = [], missing = [];
    for (const s of sentences) if (s.length) parts.push(await sentence(toIds(s, cfg.phoneme_id_map, missing)));
    const samples = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
    let o = 0;
    for (const p of parts) { samples.set(p, o); o += p.length; }
    return { samples, sr: cfg.audio.sample_rate, missing };
  };
}

/* ffmpeg, avec les drapeaux exacts de ffmpegArgs, sur des fichiers du dossier de travail. */
function ffmpegEncoder(workDir) {
  let n = 0;
  return async wav => {
    fs.mkdirSync(workDir, { recursive: true });
    const base = path.join(workDir, 'one-' + process.pid + '-' + (++n));
    const wavFile = base + '.wav', mp3File = base + '.mp3';
    try {
      fs.writeFileSync(wavFile, wav);
      const r = spawnSync('ffmpeg', ffmpegArgs(wavFile, mp3File), { encoding: 'utf8' });
      if (r.error || r.status !== 0) throw new Error('ffmpeg failed: ' + (r.error ? r.error.message : String(r.stderr).trim().split(/\r?\n/)[0]));
      return fs.readFileSync(mp3File);
    } finally {
      [wavFile, mp3File].forEach(f => fs.rmSync(f, { force: true }));
    }
  };
}

/* Les vraies deps, après les refus d'une ligne de `need` ; `voice` est l'une des deux voix de pins.js, celle du cours par défaut. */
async function openVoice(repo, io, voice) {
  const which = voice || pins.VOICE_B;
  const { ffmpeg } = need(repo, io, { keys: [which.ONNX, which.CONFIG] });
  const synth = await openSynth(repo, which);
  return { ffmpeg, deps: { synth, encode: ffmpegEncoder(cacheFile(repo, 'audio-work')) } };
}

/* ---------- un enregistrement ---------- */

/* Le texte → { mp3, spoken, ms, edges }. `edges` est le silence de chaque bout du clip rogné, tel que l'encodeur le
   reçoit (le décodeur y ajoute le retard de l'encodeur, environ 0,05 s). Un clip sans son, ou un MP3 qui ne serait
   pas mono à 48 kbit/s, est une erreur nommée : jamais un enregistrement vide. Un phonème que la voix ne connaît
   pas (`missing`, rendu par synth) est refusé avant tout rognage : jamais un son manquant sans un mot. */
async function makeOne(text, deps, clauses) {
  const t0 = process.hrtime.bigint();
  const spoken = forms.spoken(text);
  const raw = await deps.synth(spoken, clauses);
  if (raw.missing && raw.missing.length) throw new Error('the voice has no id for the phonemes ' + JSON.stringify(raw.missing.join(' ')) + ' of ' + JSON.stringify(spoken) + ': nothing recorded');
  const cut = trim(raw.samples, raw.sr);
  if (!cut) throw new Error('no sound in the clip for ' + JSON.stringify(text));
  const mp3 = await deps.encode(wavBytes(cut.samples, raw.sr));
  if (!isMono48(mp3)) throw new Error('the encoder gave no mono 48 kbit/s MPEG frame for ' + JSON.stringify(text));
  return { mp3, spoken, ms: Number(process.hrtime.bigint() - t0) / 1e6, edges: silence(cut.samples, raw.sr) };
}

module.exports = {
  THRESHOLD, KEEP_S, FFMPEG_FLAGS, ffmpegArgs,
  splitClauses, phonemizeClauses, mergeClusters, toSentences, sentencesOf, scalesOf, toIds, normalise, loud, silence, trim, wavBytes,
  mp3Header, isMono48, inspect, need, openEspeak, openVoice, makeOne
};
