/* Les enregistrements versionnés (audio/, tools/audio/*.tsv, report.json) et le crédit de la voix (D95).

   Ce que cette suite voit, sans outil de son, sans paquet, sans .cache/ et sans réseau (D90) : que chaque chaîne du
   lister est enregistrée, tenue ou due, et que rien d'autre n'est enregistré ; que chaque paquet, chaque tranche et
   chaque ligne de la table sont ceux que index.json et records.tsv disent, à l'octet près ; que chaque
   enregistrement commence par une trame MPEG (jamais ID3), en mono à 48 kbit/s ; que les cachets sont ceux du texte,
   de la forme parlée et de la voix d'aujourd'hui ; et que la fiche de la voix et le crédit de ATTRIBUTION.md sont là.
   Elle ne suppose jamais qu'un paquet est entier : une fabrication limitée par --first la passe comme le cours entier.
   Elle lit les clés de report.json, jamais le fichier entier (versions.node change d'une machine à l'autre).
   Ce qu'elle ne voit pas : comment un enregistrement sonne (personne n'écoute, D78), ni sa durée décodée, que
   l'étape de fabrication contrôle avec ffmpeg. Deux fabrications ne se comparent jamais : la voix n'est pas
   déterministe.
   Tâche 8 : elle lit aussi les pages et dist/ tels que sh build.sh les a laissés (le drapeau dans index.html seul, audio/
   copié dans dist/), le texte de vercel.json et de .gitignore, et elle lance build.sh sur une copie qu'elle fait sous
   os.tmpdir() : un build qui échoue laisse les pages d'avant, et celui avec clés a le drapeau aussi. Elle ne construit rien
   dans le dossier du dépôt, et n'a toujours besoin d'aucun réseau.
     node test/recordings.js . */
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(process.argv[2] || '.');
const AUDIO = path.join(ROOT, 'tools', 'audio', 'lib');
const pins = require(path.join(AUDIO, 'pins'));
const forms = require(path.join(AUDIO, 'forms'));
const packs = require(path.join(AUDIO, 'packs'));
const spoken = require(path.join(AUDIO, 'spoken'));
const reading = require(path.join(AUDIO, 'reading'));
const { mp3Header } = require(path.join(AUDIO, 'voice'));

/* Les chiffres que la fabrication fixe : le seul endroit où le nombre d'enregistrements versionnés est écrit. Les
   autres suites lisent audio/index.json. Tous viennent de report.json ; STATES et REASONS sont ses `states` et `reasons`,
   WORDS le compte de chaque verdict de words.tsv, FIXED les chaînes de corrections.tsv. Une fabrication, ou une chaîne
   ôtée (tools/audio/pull.js), les fait bouger, et eux seuls. OWED est 0 : tout le cours est enregistré ou tenu. */
const RECORDED = 3658, HELD = 184, OWED = 0, FORMS = 11, FIXED = 517;
const STATES = { confirmed: 3422, unconfirmed: 236, held: 184 };
const REASONS = { 'no dictionary': 109, 'not given back': 127, uncorrected: 1, 'second voice': 100, reading: 47, 'both voices': 22, misread: 15 };
const WORDS = { misread: 6, none: 291, agrees: 1505, differs: 59, stress: 100, rewritten: 32, 'rewritten+stress': 5 };
const BYTES = 27683191;
const COURSE = 3842, PACKS = 58;
/* les bornes du plan 6b : au-delà, c'est une question de conception, pas un chiffre à changer ici */
const MOST_BYTES = 40000000;
const CARD = 'docs/attribution/piper-nl_BE-nathalie-medium.MODEL_CARD';
const CREDIT = 'Voice: Piper nl_BE-nathalie-medium; base model trained on Hi-Fi TTS (NVIDIA, CC BY 4.0, https://www.openslr.org/109/), reader Cori Samuel (LibriVox)';

let fails = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { console.log('  FAIL: ' + m); fails++; } };
const same = (got, want, m) => ok(JSON.stringify(got) === JSON.stringify(want), m + ' : ' + JSON.stringify(got) + ', attendu ' + JSON.stringify(want));
const none = (list, m) => ok(list.length === 0, m + ' : ' + list.length + ' en défaut, par exemple ' + JSON.stringify(list.slice(0, 3)));
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const read = rel => { const f = path.join(ROOT, rel); return fs.existsSync(f) ? fs.readFileSync(f) : null; };

function files(indexBytes) {
  console.log('LES FICHIERS');
  const course = spoken.strings(ROOT), order = spoken.page(ROOT).content.units.map(u => u.id);
  const byText = new Map(course.map(s => [s.text, s]));
  const split = packs.split(course, order), fp = packs.fingerprint(pins.PINS);
  const indexText = indexBytes.toString('utf8');
  const ix = JSON.parse(indexText);
  same([ix.version, ix.voice, course.length], [1, packs.VOICE, COURSE], 'index.json : version, voix, et le cours compte ses chaînes');
  ok(!/\r/.test(indexText) && indexText.indexOf('\n') === indexText.length - 1, 'index.json tient sur une ligne, LF');
  same([ix.packs.map(p => p.file.replace(/\.[0-9a-f]{8}\.pack$/, '')), ix.packs.length], [split.map(p => p.name), PACKS], 'les paquets, dans l\'ordre : les unités, scenarios, rest');
  const fixed = reading.parseCorrections((read('tools/audio/corrections.tsv') || Buffer.alloc(0)).toString('utf8'));
  const stampOf = t => packs.stamp(t, forms.spoken(t), fixed.get(t) || [], fp);

  const sliceFaults = [], packFaults = [], rowFaults = [], order2 = [], recorded = new Map();
  const rows = packs.parseRecords((read('tools/audio/records.tsv') || Buffer.alloc(0)).toString('utf8'));
  const rowOf = new Map(rows.map(r => [r.text, r]));
  ix.packs.forEach(p => {
    const m = /^(.*)\.([0-9a-f]{8})\.pack$/.exec(p.file), name = m ? m[1] : p.file, whole = split.find(s => s.name === name);
    const bytes = read('audio/' + p.file);
    if (!m || m[2] !== p.sha256.slice(0, 8)) packFaults.push(p.file + ' : le nom ne porte pas les 8 premiers caractères du sha256');
    if (!whole || p.unit !== whole.unit) packFaults.push(p.file + ' : unit ' + JSON.stringify(p.unit));
    if (!bytes) { packFaults.push(p.file + ' : le fichier manque'); return; }
    if (bytes.length !== p.bytes || sha(bytes) !== p.sha256) packFaults.push(p.file + ' : longueur ou sha256 différent de index.json');
    let at = 0;
    p.recordings.forEach(r => {
      const text = r[0], mp3 = bytes.subarray(r[1], r[1] + r[2]), row = rowOf.get(text), s = byText.get(text), h = mp3Header(mp3);
      if (r[1] !== at || r[2] <= 0) sliceFaults.push(JSON.stringify(text) + ' : tranche hors de la suite des octets');
      at = r[1] + r[2];
      if (recorded.has(text)) sliceFaults.push(JSON.stringify(text) + ' : enregistré deux fois');
      recorded.set(text, name);
      order2.push(name + '\t' + text);
      if (!s) { sliceFaults.push(JSON.stringify(text) + ' : n\'est pas une chaîne du lister'); return; }
      if (packs.packOf(s) !== name) sliceFaults.push(JSON.stringify(text) + ' : dans le paquet ' + name + ', son paquet est ' + packs.packOf(s));
      if (!h || h.channels !== 1 || h.kbps !== 48 || mp3[0] !== 0xFF || mp3.toString('latin1', 0, 3) === 'ID3') sliceFaults.push(JSON.stringify(text) + ' : ni trame MPEG, ni mono, ni 48 kbit/s');
      if (!row) { rowFaults.push(JSON.stringify(text) + ' : pas de ligne dans records.tsv'); return; }
      if (row.pack !== name || row.sha256 !== sha(mp3) || row.bytes !== r[2]) rowFaults.push(JSON.stringify(text) + ' : la ligne ne dit pas la tranche');
      if (row.state !== 'confirmed' && !(row.state === 'unconfirmed' && /^(no dictionary|not given back): ./.test(row.reason))) rowFaults.push(JSON.stringify(text) + ' : état ' + row.state + ', raison « ' + row.reason + ' »');
      if (row.stamp !== stampOf(text)) rowFaults.push(JSON.stringify(text) + ' : cachet périmé');
    });
    if (at !== p.bytes) packFaults.push(p.file + ' : les tranches n\'arrivent pas au bout du paquet');
  });
  none(packFaults, 'chaque paquet : son nom, son unité, sa longueur et son sha256');
  none(sliceFaults, 'chaque tranche : à la suite, une chaîne du lister dans son paquet, une trame MPEG mono à 48 kbit/s, jamais ID3');
  none(rowFaults, 'chaque enregistrement : sa ligne de records.tsv (sha256, octets, un état et, s\'il n\'est pas confirmé, sa raison) et un cachet d\'aujourd\'hui');
  same(rows.map(r => r.pack + '\t' + r.text), order2, 'records.tsv : une ligne par enregistrement, dans l\'ordre des paquets');
  same(fs.readdirSync(path.join(ROOT, 'audio')).sort(), ['index.json'].concat(ix.packs.map(p => p.file)).sort(), 'audio/ : index.json et les paquets qu\'il nomme, rien d\'autre');

  const heldFile = (read('tools/audio/held.tsv') || Buffer.alloc(0)).toString('utf8'), held = packs.parseHeld(heldFile);
  same(heldFile, packs.heldTsv(held), 'held.tsv : ses cinq colonnes, telles que l\'outil les écrit');
  const heldTexts = held.map(h => h.text);
  none(held.filter(h => !byText.has(h.text) || recorded.has(h.text) || !/^(misread|reading|second voice|both voices|pulled): ./.test(h.reason) || !/^\d{4}-\d\d-\d\d$/.test(h.date) || h.stamp !== stampOf(h.text)),
    'chaque chaîne tenue : une chaîne du lister sans enregistrement, une raison, une date, un cachet d\'aujourd\'hui');
  const owed = course.filter(s => !recorded.has(s.text) && heldTexts.indexOf(s.text) < 0);
  const due = new Set(owed.map(s => s.text)), partial = split.filter(p => p.strings.some(s => due.has(s.text))).map(p => p.name);
  same([recorded.size, rows.length, heldTexts.length, owed.length], [RECORDED, RECORDED, HELD, OWED], 'enregistrées, lignes de la table, tenues, dues');
  same(recorded.size + heldTexts.length + owed.length, COURSE, 'chaque chaîne du lister est enregistrée, tenue ou due');
  const total = ix.packs.reduce((n, p) => n + p.bytes, 0);
  ok(BYTES > 0 && total === BYTES, 'la taille des paquets : ' + total + ' octets, attendu BYTES = ' + BYTES);

  ok(total <= MOST_BYTES, 'les paquets pèsent plus que la borne du plan 6b (D82) : ' + total);

  /* La lecture : un mot par ligne, tous du cours ; une correction nomme son entrée ; ce que words.tsv dit d'un mot seul se
     retrouve dans l'état de sa chaîne. */
  const words = (read('tools/audio/words.tsv') || Buffer.alloc(0)).toString('utf8').split('\n').filter(Boolean).map(l => l.split('\t'));
  same(words[0], ['word', 'line', 'verdict', 'reads', 'entry', 'differs'], 'words.tsv : son en-tête');
  const verdict = new Map(words.slice(1).map(w => [w[0].toLowerCase(), w]));
  const inCourse = new Set([].concat(...course.map(s => reading.wordsOf(forms.spoken(s.text)).map(w => w.toLowerCase()))));
  same(Array.from(verdict.keys()).sort(), Array.from(inCourse).sort(), 'words.tsv : chaque mot du cours, et rien d\'autre');
  same(words.slice(1).reduce((o, w) => { o[w[2]] = (o[w[2]] || 0) + 1; return o; }, {}), WORDS, 'words.tsv : les verdicts');
  none(words.slice(1).filter(w => /rewritten|stress/.test(w[2]) && (!w[4] || w[1] === w[3])), 'chaque mot corrigé : une entrée du dictionnaire et une autre ligne');
  const states = new Map(rows.map(r => [r.text, r.state]).concat(heldTexts.map(t => [t, 'held'])));
  const alone = course.map(s => ({ text: s.text, words: reading.wordsOf(forms.spoken(s.text)).map(w => w.toLowerCase()) }));
  const want = v => ({ none: 'unconfirmed', differs: 'held', misread: 'held' })[v] || 'confirmed';
  none(alone.filter(s => s.words.length < 2 && states.get(s.text) !== want(verdict.get(s.words[0])[2]) && !held.some(h => h.text === s.text && /^pulled/.test(h.reason))), 'un mot seul : son état est celui de sa lecture');
  none(alone.filter(s => s.words.some(w => verdict.get(w)[2] === 'misread') && states.get(s.text) !== 'held'), 'un mot mal lu : chaque chaîne qui le porte est tenue');
  same([fixed.size, Array.from(fixed.keys()).filter(t => !byText.has(t))], [FIXED, []], 'corrections.tsv : des chaînes du lister');

  const formsFile = (read('tools/audio/spoken-forms.tsv') || Buffer.alloc(0)).toString('utf8');
  same(formsFile, forms.formsTsv(course.map(s => s.text)), 'spoken-forms.tsv : celui du lister, à l\'octet près');
  same(formsFile.split('\n').length - 2, FORMS, 'et il compte ses ' + FORMS + ' formes parlées');

  const r = JSON.parse((read('tools/audio/report.json') || Buffer.from('{}')).toString('utf8'));
  same([r.version, r.strings, r.recorded, r.held, r.owed, r.bytes], [1, COURSE, RECORDED, HELD, OWED, BYTES], 'report.json : version, chaînes, enregistrées, tenues, dues, octets');
  same([r.states, r.reasons, r.partial, r.versions && r.versions.voice], [STATES, REASONS, partial, fp], 'report.json : états, raisons, paquets partiels, empreinte de la voix');
}

function credit() {
  console.log('LE CRÉDIT DE LA VOIX');
  const card = read(CARD), pin = pins.PINS[pins.CARD];
  ok(!!card, 'la fiche de la voix manque : ' + CARD);
  if (card) same([card.length, sha(card), card.indexOf(13)], [pin.bytes, pin.sha256, -1], 'la fiche : longueur et sha256 de l\'épingle voice/MODEL_CARD, sans CR');
  const attr = (read('ATTRIBUTION.md') || Buffer.alloc(0)).toString('utf8').split(/\r?\n/);
  ok(attr.indexOf('> ' + CREDIT) >= 0, 'ATTRIBUTION.md ne porte pas, sur une ligne, le crédit : ' + CREDIT);
  ok(attr.some(l => l.indexOf(CARD) >= 0), 'ATTRIBUTION.md ne nomme pas la fiche ' + CARD);
  const gattr = (read('.gitattributes') || Buffer.alloc(0)).toString('utf8').split(/\r?\n/);
  ['audio/*.pack binary', 'audio/index.json text eol=lf', 'tools/audio/*.tsv text eol=lf', 'docs/attribution/*.MODEL_CARD text eol=lf']
    .forEach(l => ok(gattr.indexOf(l) >= 0, '.gitattributes manque la ligne « ' + l + ' »'));
}

/* Tâche 8 : ce que le build fait de audio/ et du drapeau. Les pages et dist/ sont lus tels que sh build.sh les a laissés
   (la suite le lance à la ligne 13 de test/run-all.sh) : cette suite ne construit rien dans le dossier du dépôt. */
const BUILD_FIRST = ' : lancer sh build.sh d\'abord (la suite le fait, ligne 13 de test/run-all.sh)';
const countOf = (s, t) => s.split(t).length - 1;
const list = (base, d) => fs.existsSync(path.join(base, d)) ? fs.readdirSync(path.join(base, d)).sort() : null;
/* Les deux pages provisoires de build.sh : .gitignore les nomme (un build tué les laisse, et git status ne doit pas les montrer). */
const TEMP_PAGES = ['index.html.new', 'artifact.html.new'];

function pages() {
  console.log('LE DRAPEAU DANS LES PAGES');
  const index = (read('index.html') || Buffer.alloc(0)).toString('utf8'), art = (read('artifact.html') || Buffer.alloc(0)).toString('utf8');
  ok(index.length > 0 && art.length > 0, 'index.html ou artifact.html manque' + BUILD_FIRST);
  ok(countOf(index, 'recordings:true') === 1 && /window\.NL_CONFIG=\{[^}]*,recordings:true\};<\/script>/.test(index), 'index.html ne porte pas, une fois, recordings:true dans son NL_CONFIG' + BUILD_FIRST);
  ok(countOf(art, 'recordings:true') === 0 && art.indexOf('window.NL_CONFIG=') < 0, 'artifact.html pose NL_CONFIG ou porte recordings:true : il doit garder la voix de l\'appareil');
  /* dist/ est ce que Vercel sert : sa page est celle du dossier, et audio/ y est, fichier pour fichier (jamais un nombre). */
  const dist = read('dist/index.html');
  ok(!!dist && !!read('index.html') && dist.equals(read('index.html')), 'dist/index.html n\'est pas index.html' + BUILD_FIRST);
  const want = list(ROOT, 'audio'), got = list(ROOT, 'dist/audio');
  same(got, want, 'dist/audio/ n\'a pas les fichiers de audio/' + BUILD_FIRST);
  const differ = (want || []).filter(f => { const a = read('audio/' + f), b = read('dist/audio/' + f); return !a || !b || !a.equals(b); });
  none(differ, 'dist/audio/ : un fichier diffère de audio/' + BUILD_FIRST);
  /* Le reste de dist/ : la page, le manifeste et sw.js sont ceux du dossier, icons/ y est, et artifact.html n'y est pas. */
  none(['index.html', 'manifest.webmanifest', 'sw.js'].filter(f => !read(f) || !read('dist/' + f) || !read(f).equals(read('dist/' + f))), 'dist/ : la page, le manifeste ou sw.js manque ou diffère du dossier' + BUILD_FIRST);
  same(list(ROOT, 'dist/icons'), list(ROOT, 'icons'), 'dist/icons/ n\'a pas les fichiers de icons/' + BUILD_FIRST);
  ok(!fs.existsSync(path.join(ROOT, 'dist', 'artifact.html')), 'dist/ contient artifact.html : Vercel ne sert que index.html' + BUILD_FIRST);
  const ignored = (read('.gitignore') || Buffer.alloc(0)).toString('utf8').split(/\r?\n/);
  none(TEMP_PAGES.filter(n => ignored.indexOf('/' + n) < 0), '.gitignore ne nomme pas, ligne entière, les pages provisoires du build (/index.html.new, /artifact.html.new)');
}

/* vercel.json : le texte du fichier seulement. Ce que Vercel répond vraiment se lit sur l'aperçu (la porte, tâche 11). Une
   « source » est un chemin à la syntaxe de Vercel, pas un glob : « audio/*.pack » n'en est pas une. */
function vercel() {
  console.log('VERCEL.JSON');
  const cfg = JSON.parse((read('vercel.json') || Buffer.from('{}')).toString('utf8'));
  const rules = cfg.headers || [], by = s => rules.filter(r => r.source === s);
  const ix = JSON.parse((read('audio/index.json') || Buffer.from('{"packs":[{"file":"x.pack"}]}')).toString('utf8'));
  const pack = '/audio/' + ix.packs[0].file, json = '/audio/index.json';
  const KEYS = r => JSON.stringify(r.headers.map(h => [h.key, h.value]));
  same(by('/audio/index.json').map(KEYS), [JSON.stringify([['Cache-Control', 'no-store']])], 'la règle de audio/index.json : Cache-Control: no-store, seul');
  same(by('/audio/(.*)\\.pack').map(KEYS), [JSON.stringify([['Cache-Control', 'public, max-age=31536000, immutable'], ['Content-Type', 'application/octet-stream']])], 'la règle des paquets : Cache-Control immutable et Content-Type application/octet-stream');
  const hits = path => rules.filter(r => new RegExp('^' + r.source + '$').test(path));
  same(hits(pack).map(r => r.source), ['/audio/(.*)\\.pack', '/(.*)'], 'les règles qui touchent un paquet (' + pack + ')');
  same(hits(json).map(r => r.source), ['/audio/index.json', '/(.*)'], 'les règles qui touchent index.json');
  const other = hits(pack).concat(hits(json)).filter(r => !/^\/audio\//.test(r.source));
  ok(other.every(r => r.headers.every(h => !/^(cache-control|content-type)$/i.test(h.key))), 'une règle de plus grande portée pose Cache-Control ou Content-Type sur audio/ : ' + JSON.stringify(other.map(r => r.source)));
}

/* Le build, sur une copie que la suite fait sous os.tmpdir() : casser un build ne se fait jamais dans le dépôt, et les
   suites qui suivent lisent le même arbre. La copie n'est pas un dépôt : elle ne contient que ce que build.sh lit. */
function build() {
  console.log('LE BUILD, SUR UNE COPIE');
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'vlaams-build-'));
  try {
    ['build.sh', 'styles.css', 'sw.js', 'manifest.webmanifest'].forEach(f => fs.copyFileSync(path.join(ROOT, f), path.join(T, f)));
    ['src', 'icons', 'vendor', 'audio'].forEach(d => fs.cpSync(path.join(ROOT, d), path.join(T, d), { recursive: true }));
    /* Des sources en CRLF, comme dans une copie de travail (core.autocrlf=true) : les pages n'ont aucun retour chariot. */
    ['styles.css', 'src/core/util.js', 'vendor/supabase.js'].forEach(f => { const p = path.join(T, f); fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/\r?\n/g, '\r\n')); });
    const bare = Object.assign({}, process.env); delete bare.SUPABASE_URL; delete bare.SUPABASE_ANON_KEY;
    const run = env => spawnSync('sh', ['build.sh'], { cwd: T, env: env || bare, encoding: 'utf8' });
    const last = r => (r.stdout || '').trim().split('\n').pop();
    const mine = f => fs.readFileSync(path.join(T, f));
    const top = () => fs.readdirSync(T).sort();

    const r1 = run();
    ok(r1.status === 0 && /^built \(local only\) index\.html \(\d+ bytes\), artifact\.html \(\d+ bytes\)$/.test(last(r1)), 'un build sans clés : ' + r1.status + ', ' + last(r1) + ' ' + String(r1.stderr).slice(0, 200));
    const idx = mine('index.html'), art = mine('artifact.html'), dist = mine('dist/index.html'), names = top();
    ok(idx.toString().indexOf(',recordings:true};') > 0 && art.toString().indexOf('window.NL_CONFIG=') < 0 && dist.equals(idx), 'le build sans clés : le drapeau dans index.html seul, et dist/ a la page');
    same(list(T, 'dist/audio'), list(T, 'audio'), 'dist/audio/ après le build de la copie');
    ok(idx.indexOf(13) < 0 && art.indexOf(13) < 0, 'une page construite de sources en CRLF a un retour chariot');

    /* Une page que ce processus tient ouverte, comme une suite qui la lit : le déplacement passe, la page est celle d'avant. */
    const fd = fs.openSync(path.join(T, 'index.html'), 'r');
    let r2;
    try { r2 = run(); } finally { fs.closeSync(fd); }
    ok(r2.status === 0 && mine('index.html').equals(idx) && mine('artifact.html').equals(art), 'un second build, la page tenue ouverte : ' + r2.status + ' ' + String(r2.stderr).slice(0, 200));
    same(top(), names, 'un build qui réussit ne laisse aucun nom provisoire');

    /* Le build qui échoue en route : une source manque. Les deux pages sont celles d'avant, octet pour octet, le code de
       sortie n'est pas 0 et rien ne reste à côté. */
    const home = path.join(T, 'src', 'ui', 'home.js'), aside = path.join(T, 'home.js.aside');
    fs.renameSync(home, aside);
    let r3;
    try { r3 = run(); } finally { fs.renameSync(aside, home); }
    ok(r3.status !== 0, 'un build qui ne lit pas une source sort avec ' + r3.status + ' : le code de sortie doit dire l\'échec');
    ok(mine('index.html').equals(idx) && mine('artifact.html').equals(art), 'un build qui échoue a changé index.html ou artifact.html : ' + mine('index.html').length + ' et ' + mine('artifact.html').length + ' octets au lieu de ' + idx.length + ' et ' + art.length);
    ok(mine('dist/index.html').equals(idx), 'un build qui échoue a touché dist/');
    same(top(), names, 'un build qui échoue laisse des noms provisoires à côté des pages');
    ok(/home\.js/.test(r3.stderr || ''), 'le build qui échoue ne dit pas quelle source manque : ' + String(r3.stderr).slice(0, 200));

    /* Le build qui échoue à la seconde page seulement (artifact.html.new est un dossier : l'écriture échoue), une source ayant
       changé pour que la page neuve diffère de l'ancienne : index.html n'est pas déplacé, car les deux pages sont écrites
       entières avant que l'une le soit. */
    const appJs = path.join(T, 'src', 'app.js'), appText = fs.readFileSync(appJs);
    fs.appendFileSync(appJs, '\n// une source changée\n');
    fs.mkdirSync(path.join(T, 'artifact.html.new'));
    let r5;
    try { r5 = run(); } finally { fs.rmSync(path.join(T, 'artifact.html.new'), { recursive: true, force: true }); fs.writeFileSync(appJs, appText); }
    ok(r5.status !== 0, 'un build dont la seconde page ne s\'écrit pas sort avec ' + r5.status);
    ok(mine('index.html').equals(idx) && mine('artifact.html').equals(art) && mine('dist/index.html').equals(idx), 'un build dont la seconde page ne s\'écrit pas a déplacé index.html ou touché dist/');

    /* Le build dont le second déplacement échoue (un mv de la copie refuse artifact.html.new et fait le reste pour de bon) :
       index.html est la page neuve, artifact.html et dist/ celles d'avant, car dist/ se copie après les deux déplacements. */
    const shim = path.join(T, 'shim'), real = spawnSync('sh', ['-c', 'command -v mv'], { encoding: 'utf8' }).stdout.trim();
    fs.mkdirSync(shim);
    fs.writeFileSync(path.join(shim, 'mv'), '#!/bin/sh\nfor a in "$@"; do if [ "$a" = artifact.html.new ]; then exit 1; fi; done\nexec ' + real + ' "$@"\n', { mode: 0o755 });
    fs.appendFileSync(appJs, '\n// une source changée\n');
    let r6;
    try { r6 = run(Object.assign({}, bare, { PATH: shim + path.delimiter + process.env.PATH })); } finally { fs.writeFileSync(appJs, appText); }
    ok(r6.status !== 0, 'un build dont le second déplacement échoue sort avec ' + r6.status);
    ok(!mine('index.html').equals(idx) && mine('artifact.html').equals(art) && mine('dist/index.html').equals(idx), 'un build dont le second déplacement échoue : index.html n\'est pas la page neuve, ou artifact.html ou dist/ n\'est pas celui d\'avant');
    same(top().filter(n => n !== 'shim'), names, 'un build dont le second déplacement échoue laisse des noms provisoires');

    /* Avec les clés (deux valeurs inventées, jamais écrites ailleurs que dans cette copie) : la page de Vercel a le drapeau aussi. */
    const keys = Object.assign({}, bare, { SUPABASE_URL: 'https://example.invalid', SUPABASE_ANON_KEY: 'cle-de-test' });
    const r4 = run(keys), withKeys = mine('index.html').toString();
    ok(r4.status === 0 && /^built \(sync on\) /.test(last(r4)), 'un build avec clés : ' + r4.status + ', ' + last(r4));
    ok(/window\.NL_CONFIG=\{supabaseUrl:"https:\/\/example\.invalid",supabaseAnonKey:"cle-de-test",recordings:true\};<\/script>/.test(withKeys) && mine('artifact.html').toString().indexOf('recordings:true') < 0, 'le build avec clés : NL_CONFIG sans le drapeau, ou artifact.html qui l\'a');
    ok(withKeys.indexOf('\r') < 0, 'le build avec clés : un retour chariot dans index.html');

    /* Le build avec clés dont vendor/supabase.js manque : seule la page index.html le lit, et seulement avec les clés (le
       build de Vercel). Les trois pages sont celles du build d'avant, octet pour octet, et le code de sortie n'est pas 0. */
    const keyed = [mine('index.html'), mine('artifact.html'), mine('dist/index.html')];
    const vendor = path.join(T, 'vendor', 'supabase.js'), away = path.join(T, 'supabase.js.aside');
    fs.renameSync(vendor, away);
    let r7;
    try { r7 = run(keys); } finally { fs.renameSync(away, vendor); }
    ok(r7.status !== 0, 'un build avec clés sans vendor/supabase.js sort avec ' + r7.status);
    ok([mine('index.html'), mine('artifact.html'), mine('dist/index.html')].every((b, i) => b.equals(keyed[i])), 'un build avec clés sans vendor/supabase.js a changé index.html, artifact.html ou dist/index.html : index.html fait ' + mine('index.html').length + ' octets au lieu de ' + keyed[0].length);
  } finally {
    fs.rmSync(T, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 });
  }
}

function main() {
  const index = read('audio/index.json');
  ok(!!index, 'audio/index.json manque : les enregistrements ne sont pas versionnés');
  if (index) files(index);
  credit();
  pages();
  vercel();
  build();
  console.log('\n' + checks + ' contrôles, ' + (fails === 0 ? 'ENREGISTREMENTS CONFORMES' : fails + ' ÉCHEC(S)'));
}

/* Le code de sortie est posé, jamais process.exit (#195). */
try { main(); process.exitCode = fails ? 1 : 0; } catch (e) { console.log('CRASH ' + (e && e.stack || e)); process.exitCode = 1; }
