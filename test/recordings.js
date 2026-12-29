/* Les enregistrements versionnés (audio/, tools/audio/*.tsv, report.json) et le crédit de la voix (D95).

   Ce que cette suite voit, sans outil de son, sans paquet, sans .cache/ et sans réseau (D90) : que chaque chaîne du
   lister est enregistrée, tenue ou due, et que rien d'autre n'est enregistré ; que chaque paquet, chaque tranche et
   chaque ligne de la table sont ceux que index.json et records.tsv disent, à l'octet près ; que chaque
   enregistrement commence par une trame MPEG (jamais ID3), en mono à 48 kbit/s ; que les cachets sont ceux du texte,
   de la forme parlée et de la voix d'aujourd'hui ; et que la fiche de la voix et le crédit de ATTRIBUTION.md sont là.
   Elle ne suppose jamais qu'un paquet est entier : une fabrication limitée par --first la passe comme les 511.
   Elle lit les clés de report.json, jamais le fichier entier (versions.node change d'une machine à l'autre).
   Ce qu'elle ne voit pas : comment un enregistrement sonne (personne n'écoute, D78), ni sa durée décodée, que
   l'étape de fabrication contrôle avec ffmpeg. Deux fabrications ne se comparent jamais : la voix n'est pas
   déterministe.
     node test/recordings.js . */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.resolve(process.argv[2] || '.');
const AUDIO = path.join(ROOT, 'tools', 'audio', 'lib');
const pins = require(path.join(AUDIO, 'pins'));
const forms = require(path.join(AUDIO, 'forms'));
const packs = require(path.join(AUDIO, 'packs'));
const spoken = require(path.join(AUDIO, 'spoken'));
const { mp3Header } = require(path.join(AUDIO, 'voice'));

/* Les chiffres que la fabrication fixe : le seul endroit où le nombre d'enregistrements versionnés est écrit. Les
   autres tâches lisent audio/index.json. BYTES est le `bytes` de report.json, que l'étape de fabrication écrit ici ;
   OWED = 3 842 − RECORDED − HELD ; la fabrication de 6b ramène OWED à 0. */
const RECORDED = 511, UNCHECKED = 511, HELD = 0, OWED = 3331, FORMS = 11;
const BYTES = 5228708;
const COURSE = 3842;
const PACKS = ['overleven', 'ikengij', 'tijd', 'scenarios', 'rest'];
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
  same(ix.packs.map(p => p.file.replace(/\.[0-9a-f]{8}\.pack$/, '')), PACKS, 'les paquets, dans l\'ordre : les unités, scenarios, rest');

  const sliceFaults = [], packFaults = [], rowFaults = [], order2 = [], recorded = new Map(), partial = [];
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
      if (row.state !== 'unchecked' || row.reason !== '' || row.heard !== '') rowFaults.push(JSON.stringify(text) + ' : état ' + row.state);
      if (row.stamp !== packs.stamp(text, forms.spoken(text), [], fp)) rowFaults.push(JSON.stringify(text) + ' : cachet périmé');
    });
    if (at !== p.bytes) packFaults.push(p.file + ' : les tranches n\'arrivent pas au bout du paquet');
    if (whole && p.recordings.length < whole.strings.length) partial.push(name);
  });
  none(packFaults, 'chaque paquet : son nom, son unité, sa longueur et son sha256');
  none(sliceFaults, 'chaque tranche : à la suite, une chaîne du lister dans son paquet, une trame MPEG mono à 48 kbit/s, jamais ID3');
  none(rowFaults, 'chaque enregistrement : sa ligne de records.tsv (sha256, octets, unchecked) et un cachet d\'aujourd\'hui');
  same(rows.map(r => r.pack + '\t' + r.text), order2, 'records.tsv : une ligne par enregistrement, dans l\'ordre des paquets');
  same(fs.readdirSync(path.join(ROOT, 'audio')).sort(), ['index.json'].concat(ix.packs.map(p => p.file)).sort(), 'audio/ : index.json et les paquets qu\'il nomme, rien d\'autre');

  const held = (read('tools/audio/held.tsv') || Buffer.alloc(0)).toString('utf8').split('\n').filter(Boolean);
  same(held[0], 'text\treason\tdate', 'held.tsv : son en-tête');
  const heldTexts = held.slice(1).map(l => l.split('\t')[0]);
  const owed = course.filter(s => !recorded.has(s.text) && heldTexts.indexOf(s.text) < 0);
  same([recorded.size, rows.length, heldTexts.length, owed.length], [RECORDED, RECORDED, HELD, OWED], 'enregistrées, lignes de la table, tenues, dues');
  same(recorded.size + heldTexts.length + owed.length, COURSE, 'chaque chaîne du lister est enregistrée, tenue ou due');
  same(rows.filter(r => r.state === 'unchecked').length, UNCHECKED, 'toutes les lignes sont unchecked');
  const total = ix.packs.reduce((n, p) => n + p.bytes, 0);
  ok(BYTES > 0 && total === BYTES, 'la taille des paquets : ' + total + ' octets, attendu BYTES = ' + BYTES);

  const formsFile = (read('tools/audio/spoken-forms.tsv') || Buffer.alloc(0)).toString('utf8');
  same(formsFile, forms.formsTsv(course.map(s => s.text)), 'spoken-forms.tsv : celui du lister, à l\'octet près');
  same(formsFile.split('\n').length - 2, FORMS, 'et il compte ses ' + FORMS + ' formes parlées');

  const r = JSON.parse((read('tools/audio/report.json') || Buffer.from('{}')).toString('utf8'));
  same([r.version, r.strings, r.recorded, r.held, r.owed, r.bytes], [1, COURSE, RECORDED, HELD, OWED, BYTES], 'report.json : version, chaînes, enregistrées, tenues, dues, octets');
  same([r.states, r.reasons, r.partial, r.versions && r.versions.voice], [{ unchecked: UNCHECKED }, {}, partial, fp], 'report.json : états, raisons, paquets partiels, empreinte de la voix');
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

function main() {
  const index = read('audio/index.json');
  ok(!!index, 'audio/index.json manque : les enregistrements ne sont pas versionnés');
  if (index) files(index);
  credit();
  console.log('\n' + checks + ' contrôles, ' + (fails === 0 ? 'ENREGISTREMENTS CONFORMES' : fails + ' ÉCHEC(S)'));
}

/* Le code de sortie est posé, jamais process.exit (#195). */
try { main(); process.exitCode = fails ? 1 : 0; } catch (e) { console.log('CRASH ' + (e && e.stack || e)); process.exitCode = 1; }
