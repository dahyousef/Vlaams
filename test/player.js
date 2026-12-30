/* Le lecteur d'enregistrements dans say (NL.recordings, src/core/recordings.js, tâche 5) et le bloc du docteur (tâches 7
   et 8) : la page jouée avec des doubles, sans réseau, sans son et sans outil de son (D90). Le dossier que fetch sert
   est écrit par test/lib/fakepacks.js dans un dossier temporaire, avec des octets qui ne sont pas du MP3 : la suite ne
   lit ni .cache, ni tools/audio/node_modules, et ne compte aucun enregistrement versionné. Deux blocs lisent le vrai
   audio/ : le premier texte de index.json, choisi à l'exécution, arrive par une plage, et la page sans NL_CONFIG dit
   un texte qu'il enregistre sur la voix de l'appareil.

   Ce qu'elle voit : l'enregistrement quand il y en a un, la voix de l'appareil quand il n'y en a pas ou quand il échoue,
   les trois débits, onend une fois, stop(), un say plus récent devant un plus ancien, l'amorce du premier toucher, la
   page sans drapeau ou sans NL_CONFIG (comme artifact.html), qui ne demande rien au réseau, et le docteur : son bloc,
   ses quatre boutons, et le bouton d'avant qui défait un son d'essai en attente. Ce qu'elle ne voit pas : un vrai
   Safari, ni comment un enregistrement sonne (personne n'écoute, D78).
     node test/player.js . */
const fs = require('fs'), os = require('os'), path = require('path');
const browser = require('./lib/browser');
const fakepacks = require('./lib/fakepacks');
const { text: words } = require('./lib/langs');
const { dutchWords } = require('./lib/dutch');
const { PROSE } = require('./lib/prose');
const tree = require('./lib/tree');
const ROOT = path.resolve(process.argv[2] || '.');

let fails = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { console.log('  FAIL: ' + m); fails++; } };
const flush = () => new Promise(r => setImmediate(r));

/* Trois paquets de faux octets : un texte par plage, le premier octet à 0xFF comme une trame. Le troisième a 52
 textes (« woord 1 » à « woord 52 »), de quoi remplir la mémoire du lecteur (50) et la dépasser. */
const TEXTS = ['hallo', 'Ik heet Tom.', 'goeiedag', 'Goeiemorgen, alles goed met u?'];
const MANY = Array.from({ length: 52 }, (_, i) => 'woord ' + (i + 1));
/* Un dossier de paquets écrit dans un dossier temporaire (test/lib/fakepacks.js) : fill(i, k) donne les octets du texte
   i du paquet k, seal(nom, octets) le nom du fichier et le sha256 que dit l'index. */
function writeFolder(prefix, list, fill, seal) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  const bytes = {}, packs = [];
  list.forEach(([name, unit, texts], k) => {
    const p = fakepacks.pack(texts, i => fill(i, k)), { file, sha256 } = seal(name, p.all);
    Object.assign(bytes, p.bytes);
    fs.writeFileSync(path.join(dir, file), p.all);
    packs.push({ file, unit, bytes: p.all.length, sha256, recordings: p.recordings });
  });
  fakepacks.writeIndex(dir, packs);
  return { dir, bytes };
}
const FIX = writeFolder('vlaams-player-',
  [['a.00000000.pack', 'u1', TEXTS.slice(0, 3)], ['b.00000000.pack', null, TEXTS.slice(3)], ['c.00000000.pack', null, MANY]],
  (i, k) => Buffer.alloc(30 + 7 * i + 3 * k, 0x40 + i + 8 * k),
  file => ({ file, sha256: '0'.repeat(64) }));

const VOICES = [{ name: 'Nathalie', lang: 'nl-BE', localService: true }];
function page(extra) {
  const B = browser.open(Object.assign({
    root: ROOT, seed: browser.SEED, timers: 'held', now: 1e12, voices: VOICES, skip: [browser.APP],
    recordings: { folder: FIX.dir }, config: { recordings: true }
  }, extra));
  B.cancels = 0;
  if (B.ctx.speechSynthesis) {
    const cancel = B.ctx.speechSynthesis.cancel;
    B.ctx.speechSynthesis.cancel = () => { B.cancels++; cancel(); };
  }
  B.say = (t, o) => B.NL.speech.say(t, o);
  B.heard = () => B.spoken.map(s => s.text);
  return B;
}
const same = (a, b) => Buffer.compare(Buffer.from(a), b) === 0;
/* Une page chargée, sa table arrivée. */
async function ready(extra) { const B = page(extra); await B.NL.recordings.load(); return B; }
/* Dit un texte et laisse arriver ses octets : l'élément a reçu play(), pas encore « playing ». */
async function started(B, text, opts) { B.say(text, opts); await flush(); return B.recordings.elements[0]; }

const blocks = [];
const block = (name, fn) => blocks.push({ name, fn });

block('sans drapeau : rien au réseau, la voix de l\'appareil comme avant', async () => {
  for (const config of [undefined, {}, { recordings: 'true' }]) {
    const B = page({ config });
    ok(B.NL.recordings.on() === false && B.NL.recordings.has('hallo') === false, 'config ' + JSON.stringify(config) + ' : le lecteur est allumé');
    ok(await B.NL.recordings.load() === false, 'load() sans drapeau n\'est pas faux');
    B.say('hallo'); B.say('Ik heet Tom.', { rate: 0.62 });
    await flush();
    ok(JSON.stringify(B.heard()) === '["hallo","Ik heet Tom."]' && B.spoken[1].rate === 0.62, 'sans drapeau, say ne parle pas sur l\'appareil : ' + JSON.stringify(B.heard()));
    B.tap({}); B.listeners.keydown && B.listeners.keydown.forEach(f => f({}));
    ok(B.heard().length === 2, 'sans drapeau, un toucher amorce une voix : ' + JSON.stringify(B.heard()));
    ok(B.recordings.fetches.length === 0 && B.recordings.elements.length === 0, 'sans drapeau, quelque chose est demandé ou construit : ' + JSON.stringify(B.recordings.fetches));
    ok(B.NL.recordings.last() === null && B.spoken.every(s => s.started === false), 'sans drapeau, ni last() ni départ écouté');
  }
  /* La page entière, comme index.html : app.js ne lit la table que si le drapeau y est. */
  for (const flag of [false, true]) {
    const B = page({ skip: [], config: flag ? { recordings: true } : {} });
    await flush(); await flush();
    const urls = B.recordings.fetches.map(f => f.url + '|' + f.cache);
    ok(JSON.stringify(urls) === (flag ? '["audio/index.json|no-store"]' : '[]'), 'la page démarrée, drapeau ' + flag + ' : ' + JSON.stringify(urls));
    if (flag) ok(B.NL.recordings.has('hallo'), 'la table n\'est pas arrivée par app.js');
  }
});

block('un enregistrement quand il y en a un : une plage, ses octets, sa source, son délai', async () => {
  const B = await ready();
  ok(B.NL.recordings.has('hallo') && !B.NL.recordings.has('') && !B.NL.recordings.has('niet in de tabel'), 'has() ne suit pas la table');
  let ends = 0;
  B.say('hallo', { onend: () => ends++ });
  const el = B.recordings.elements[0];
  ok(B.waiting() === 1, 'l\'attente de ' + B.NL.recordings.WAIT_MS + ' ms n\'est pas posée au say');
  await flush();
  const f = B.recordings.fetches;
  const e = JSON.parse(fs.readFileSync(path.join(FIX.dir, 'index.json'), 'utf8')).packs[0].recordings[0];
  ok(f.length === 2 && f[1].url === 'audio/a.00000000.pack' && f[1].range === 'bytes=' + e[1] + '-' + (e[1] + e[2] - 1) && f[1].cache === 'no-store', 'la plage demandée : ' + JSON.stringify(f[1]));
  ok(el.plays.length === 1 && same(el.plays[0].bytes, FIX.bytes.hallo) && /^blob:/.test(el.plays[0].src), 'les octets joués ne sont pas ceux de la plage');
  ok(el.plays[0].type === 'audio/mpeg', 'le type du Blob joué : ' + el.plays[0].type);
  ok(B.heard().length === 0, 'la voix de l\'appareil parle sous l\'enregistrement');
  B.clock.advance(300);
  el.start();
  ok(B.waiting() === 0, '« playing » n\'a pas levé l\'attente');
  const last = B.NL.recordings.last();
  ok(last && last.text === 'hallo' && last.source === 'range' && last.ms === 300, 'last() : ' + JSON.stringify(last));
  el.finish(); el.finish();
  ok(ends === 1 && B.recordings.urls.size === 0, 'à la fin : onend ' + ends + ' fois, ' + B.recordings.urls.size + ' URL vivante(s)');
  /* La mémoire : le même texte ne se redemande pas, et garde sa première source. */
  B.recordings.fail.pack = '404';
  B.say('hallo'); await flush(); B.recordings.elements[0].start();
  ok(B.recordings.fetches.length === 2 && B.NL.recordings.last().source === 'range', 'le texte déjà joué est redemandé au réseau : ' + B.recordings.fetches.length);
  /* Un 200 : l'enregistrement est découpé du paquet entier. */
  B.recordings.fail.pack = 'whole';
  B.say('goeiedag'); await flush();
  const p = B.recordings.elements[0].plays;
  ok(p.length === 3 && same(p[2].bytes, FIX.bytes.goeiedag), 'un 200 : l\'enregistrement n\'est pas découpé du paquet');
  B.recordings.elements[0].start();
  ok(B.NL.recordings.last().source === 'whole', 'la source d\'un 200 : ' + B.NL.recordings.last().source);
  B.say('goeiedag'); await flush(); B.recordings.elements[0].start();
  ok(B.NL.recordings.last().source === 'whole' && B.recordings.fetches.length === 3, 'la mémoire ne garde pas la première source : ' + B.NL.recordings.last().source);
});

block('la voix de l\'appareil : nom autre, mot de l\'apprenant, texte absent, device, vide, table pas arrivée', async () => {
  const B = await ready();
  const NL = B.NL;
  ok(NL.recordings.has(NL.content.fill('Ik heet {naam}.')), 'le texte aux noms par défaut n\'a pas d\'enregistrement');
  NL.state.setMeta({ learnerName: 'Anna' }); NL.content.refresh();
  const anna = NL.content.fill('Ik heet {naam}.');
  ok(anna === 'Ik heet Anna.' && NL.content.allItems().some(i => i.nl === anna), 'le nom tapé ne change pas la clé : ' + anna);
  B.say(anna); await flush();
  ok(B.heard()[0] === anna && B.recordings.elements.length === 0 && B.recordings.fetches.length === 1, 'un autre nom : ' + JSON.stringify(B.heard()) + ', ' + B.recordings.fetches.length + ' requête(s)');
  NL.state.addCustom({ nl: 'zebrapad', fr: 'passage piéton', en: 'zebra crossing' }); NL.content.refresh();
  ok(NL.content.allItems().some(i => i.unit === 'eigen' && i.nl === 'zebrapad'), 'le mot de l\'apprenant n\'est pas dans le cours');
  B.say('zebrapad'); await flush();
  ok(B.heard()[1] === 'zebrapad' && B.recordings.elements.length === 0, 'un mot de l\'apprenant : ' + JSON.stringify(B.heard()));
  B.say('hallo', { device: true }); await flush();
  const dev = B.NL.recordings.last();
  ok(B.heard()[2] === 'hallo' && B.recordings.fetches.length === 1 && dev && dev.text === 'hallo' && dev.source === 'device', 'opts.device : ' + JSON.stringify(B.heard()) + ', ' + JSON.stringify(dev));
  /* Un say vide ne change rien, comme avant : ni la voix de l'appareil, ni l'enregistrement qui joue. */
  const el = await started(B, 'goeiedag'); el.start();
  const before = [B.cancels, B.heard().length, el.pauses];
  B.say(''); B.say(undefined); await flush();
  ok(B.cancels === before[0] && B.heard().length === before[1] && el.pauses === before[2] && !el.paused && B.recordings.fetches.length === 2, 'say vide : quelque chose a bougé');
  /* Avant l'index : la voix de l'appareil, puis l'enregistrement. */
  const C = page();
  C.recordings.fail.index = 'hold';
  const loaded = C.NL.recordings.load();
  C.say('hallo'); await flush();
  ok(C.heard().length === 1 && C.recordings.elements.length === 0, 'avant l\'index, la voix de l\'appareil ne parle pas : ' + JSON.stringify(C.heard()));
  C.recordings.release(); await loaded; await flush();
  ok(C.NL.recordings.has('hallo'), 'l\'index arrivé, has() reste faux');
  const D = page(); D.recordings.fail.index = '404';
  ok(await D.NL.recordings.load() === false && !D.NL.recordings.has('hallo'), 'un index en 404 donne une table');
  D.recordings.fail.index = null;
  ok(await D.NL.recordings.load() === true && D.NL.recordings.has('hallo'), 'après un échec, load() ne réessaie pas');
});

block('last().ms de la voix de l\'appareil : null jusqu\'au départ de l\'énoncé, puis le temps écoulé depuis le say', async () => {
  const W = page().NL.recordings.WAIT_MS;
  {
    const B = await ready(); const last = () => B.NL.recordings.last();
    B.say('zebrapad');
    ok(last().source === 'device' && last().text === 'zebrapad' && last().ms === 0, 'un énoncé qui part dans le say : ' + JSON.stringify(last()));
    const r1 = last(); r1.ms = -1;
    ok(last().ms !== -1, 'last() rend une copie');
    B.recordings.holdStart = true;
    B.say('zebrapad');
    ok(last().source === 'device' && last().ms === null, 'avant le départ de l\'énoncé, ms n\'est pas null : ' + JSON.stringify(last()));
    B.clock.advance(400); B.recordings.releaseStart();
    ok(last().ms === 400, 'après le départ, ms n\'est pas le temps écoulé depuis le say : ' + JSON.stringify(last()));
    B.clock.advance(900); B.recordings.releaseStart();
    ok(last().ms === 400, 'un deuxième départ a changé ms : ' + JSON.stringify(last()));
  }
  {
    const N = await ready({ voices: undefined }); N.say('zebrapad');
    ok(N.NL.recordings.last().source === 'device' && N.NL.recordings.last().ms === null, 'sans voix, ms n\'est pas null : ' + JSON.stringify(N.NL.recordings.last()));
  }
  {
    const B = await ready(); const last = () => B.NL.recordings.last();
    await started(B, 'hallo');                      // les octets sont là, pas de « playing »
    B.recordings.holdStart = true;
    B.clock.advance(W); B.tick();
    ok(last().source === 'device' && last().text === 'hallo' && last().ms === null, 'le repli, avant le départ de l\'énoncé : ' + JSON.stringify(last()));
    B.clock.advance(150); B.recordings.releaseStart();
    ok(last().ms >= W && last().ms === W + 150, 'le repli compte depuis le say qui demandait l\'enregistrement : ' + JSON.stringify(last()));
  }
  {
    const B = await ready(); const last = () => B.NL.recordings.last();
    B.recordings.holdStart = true;
    B.say('zebrapad'); B.say('tot ziens');
    B.clock.advance(300); B.recordings.releaseStart();
    ok(last().text === 'tot ziens' && last().ms === null, 'le départ d\'un énoncé remplacé a changé last() : ' + JSON.stringify(last()));
    B.clock.advance(100); B.recordings.releaseStart();
    ok(last().text === 'tot ziens' && last().ms === 400, 'le départ du dernier énoncé : ' + JSON.stringify(last()));
    B.say('zebrapad'); B.NL.speech.stop();
    B.clock.advance(50); B.recordings.releaseStart();
    ok(last().text === 'zebrapad' && last().ms === null, 'le départ d\'un énoncé arrêté a changé last() : ' + JSON.stringify(last()));
    B.say('tot ziens'); B.say('hallo'); await flush();
    B.recordings.elements[0].start(); B.recordings.releaseStart();
    ok(last().text === 'hallo' && last().source === 'range', 'le départ d\'un énoncé passé après un enregistrement a changé last() : ' + JSON.stringify(last()));
  }
});

block('la mémoire : 50 textes, un par place, le plus récent à la fin', async () => {
  const B = await ready(); const asked = () => B.recordings.fetches.filter(f => /c\.00000000\.pack$/.test(f.url)).length;
  const play = async t => { B.say(t); await flush(); };
  for (let i = 1; i <= 50; i++) await play('woord ' + i);
  ok(asked() === 50, 'cinquante textes, ' + asked() + ' requête(s)');
  await play('woord 1');
  ok(asked() === 50, 'un texte en mémoire est redemandé au réseau');
  await play('woord 51');
  ok(asked() === 51, 'le cinquante et unième texte n\'est pas demandé');
  await play('woord 1');
  ok(asked() === 51, 'un texte rejoué n\'a pas été remis à la fin de la mémoire');
  await play('woord 2');
  ok(asked() === 52, 'le plus ancien texte reste en mémoire au-delà de 50 : ' + asked());
  /* Deux say du même texte avant l'arrivée des octets : une seule place. */
  const C = await ready(); const askedC = () => C.recordings.fetches.filter(f => /c\.00000000\.pack$/.test(f.url)).length;
  C.say('woord 1'); await flush();
  C.recordings.fail.pack = 'hold';
  C.say('woord 2'); C.say('woord 2'); await flush(); C.recordings.release(); await flush();
  C.recordings.fail.pack = null;
  ok(askedC() === 3, 'deux say du même texte : ' + askedC() + ' requête(s)');
  for (let i = 3; i <= 50; i++) { C.say('woord ' + i); await flush(); }
  C.say('woord 1'); await flush();
  ok(askedC() === 51, 'le texte joué le premier est sorti de la mémoire : ' + askedC() + ' requête(s)');
});

block('une page sans Audio : la voix de l\'appareil, rien de plus au réseau', async () => {
  const B = await ready();
  delete B.ctx.Audio;
  ok(B.NL.recordings.has('hallo') === false, 'has() sans Audio');
  B.say('hallo'); await flush();
  ok(B.heard()[0] === 'hallo' && B.recordings.elements.length === 0 && B.recordings.fetches.length === 1, 'sans Audio : ' + JSON.stringify(B.heard()) + ', ' + B.recordings.fetches.length + ' requête(s)');
});

block('le repli : fetch en échec, play() refusé, erreur, attente écoulée, « playing » en retard', async () => {
  for (const fail of ['reject', '404', 'short', 'size']) {
    const B = await ready(); let ends = 0;
    B.recordings.fail.pack = fail;
    B.say('hallo', { onend: () => ends++ }); await flush();
    ok(B.heard()[0] === 'hallo' && ends === 1 && B.waiting() === 0, 'fetch ' + fail + ' : ' + JSON.stringify(B.heard()) + ', onend ' + ends + ', attente ' + B.waiting());
    ok(B.recordings.elements[0].plays.length === 0 && B.recordings.urls.size === 0, 'fetch ' + fail + ' : un son joué quand même');
    ok(B.NL.recordings.last().source === 'device', 'fetch ' + fail + ' : last() ne dit pas device');
  }
  {
    const B = await ready(); let ends = 0;
    B.NL.recordings.prime(); B.recordings.elements[0].refuse = true;      // l'élément existe après le premier toucher
    B.say('hallo', { onend: () => ends++ }); await flush();
    ok(B.heard().filter(t => t === 'hallo').length === 1 && ends === 1, 'play() refusé : ' + JSON.stringify(B.heard()) + ', onend ' + ends);
  }
  {
    const B = await ready(); let ends = 0;
    const el = await started(B, 'hallo', { onend: () => ends++ });
    el.fail(); el.fail();
    ok(B.heard().length === 1 && ends === 1, 'événement error : ' + JSON.stringify(B.heard()) + ', onend ' + ends);
  }
  {
    const B = await ready(); let ends = 0;
    const el = await started(B, 'hallo', { onend: () => ends++ });
    B.tick();
    ok(B.heard().length === 1 && ends === 1 && el.paused && B.recordings.urls.size === 0, 'attente écoulée : ' + JSON.stringify(B.heard()) + ', onend ' + ends);
    const pauses = el.pauses;
    el.start(); el.finish();
    ok(el.paused && el.pauses === pauses + 1 && B.heard().length === 1 && ends === 1 && B.NL.recordings.last().source === 'device', '« playing » en retard : pas arrêté, ou la voix de l\'appareil dite deux fois');
  }
  {
    const B = await ready();
    B.recordings.fail.pack = 'hold';
    B.say('hallo'); await flush(); B.tick();
    B.recordings.release(); await flush();
    ok(B.heard().length === 1 && B.recordings.elements[0].plays.length === 0, 'des octets arrivés après la voix de l\'appareil sont joués');
  }
});

block('un seul son à la fois, le plus récent gagne, stop()', async () => {
  const B = await ready(); let ends = [];
  /* Deux touchers rapides sur le même haut-parleur, les octets en retard. */
  B.recordings.fail.pack = 'hold';
  B.say('hallo', { onend: () => ends.push('un') }); B.say('hallo', { onend: () => ends.push('deux') });
  await flush(); B.recordings.release(); await flush();
  const el = B.recordings.elements[0];
  ok(el.plays.length === 1 && B.recordings.urls.size === 1, 'deux touchers : ' + el.plays.length + ' son(s), ' + B.recordings.urls.size + ' URL');
  el.start(); el.finish();
  ok(JSON.stringify(ends) === '["deux"]', 'onend des deux touchers : ' + JSON.stringify(ends));
  /* Un say plus récent devant un plus ancien dont les octets arrivent tard. */
  B.recordings.fail.pack = 'hold';
  B.say('goeiedag'); B.say('Goeiemorgen, alles goed met u?');
  await flush(); B.recordings.release(); await flush();
  const p = el.plays;
  ok(p.length === 2 && same(p[1].bytes, FIX.bytes['Goeiemorgen, alles goed met u?']), 'un say ancien est joué sur le récent');
  el.start();
  /* Le bouton lent pendant que l'enregistrement joue : le même texte, plus lent, et pas deux sons. */
  B.recordings.fail.pack = null;
  B.say('hallo', { rate: 1, onend: () => ends.push('rapide') }); await flush(); el.start();
  B.say('hallo', { rate: 0.62, onend: () => ends.push('lent') }); await flush(); el.start();
  ok(el.plays.length === 4 && el.plays[3].rate === 0.62 && B.recordings.urls.size === 1, 'le bouton lent : ' + el.plays.length + ' son(s), ' + B.recordings.urls.size + ' URL, débit ' + (el.plays[3] && el.plays[3].rate));
  el.finish();
  ok(ends.indexOf('rapide') < 0 && ends.filter(x => x === 'lent').length === 1, 'onend du bouton lent : ' + JSON.stringify(ends));
  /* La voix de l'appareil coupe l'enregistrement, et un enregistrement coupe la voix de l'appareil. */
  await started(B, 'goeiedag'); el.start();
  const cancels = B.cancels;
  B.say('zebrapad'); await flush();
  ok(el.paused && B.recordings.urls.size === 0 && B.heard().slice(-1)[0] === 'zebrapad', 'la voix de l\'appareil ne coupe pas l\'enregistrement');
  B.say('hallo'); await flush();
  ok(B.cancels > cancels + 1, 'un enregistrement ne coupe pas la voix de l\'appareil');
  /* stop() : les deux, et rien ne joue plus ensuite, même des octets en route. */
  let stopped = 0;
  const n0 = el.plays.length;
  el.start(); B.NL.speech.stop();
  ok(el.paused && B.recordings.urls.size === 0, 'stop() n\'arrête pas l\'enregistrement');
  el.finish();
  B.recordings.fail.pack = 'hold';
  B.say('Ik heet Tom.', { onend: () => stopped++ }); await flush(); B.NL.speech.stop(); B.recordings.release(); await flush();
  ok(el.plays.length === n0 && stopped === 0, 'stop() pendant la route : ' + el.plays.length + ' son(s), onend ' + stopped);
});

block('les trois débits, posés après src et remis à « playing »', async () => {
  const B = await ready();
  for (const [opts, want] of [[undefined, 1], [{ rate: 0.62 }, 0.62], [{ rate: 0.6 }, 0.6], [{}, 1]]) {
    const el = await started(B, 'hallo', opts);
    const pl = el.plays[el.plays.length - 1];
    ok(pl.rate === want && el.defaultPlaybackRate === want && el.preservesPitch === true && el.webkitPreservesPitch === true, 'débit ' + want + ' : ' + JSON.stringify([pl.rate, el.defaultPlaybackRate, el.preservesPitch]));
    el.playbackRate = 1;                    // le navigateur remet le débit à son défaut au chargement
    el.start();
    ok(el.playbackRate === want, 'débit ' + want + ' non remis à « playing » : ' + el.playbackRate);
  }
});

block('l\'amorce : le premier toucher seulement, un silence en WAV et une voix muette', async () => {
  const B = await ready();
  ok(B.listeners.click.length === 1 && B.listeners.keydown.length === 1, 'l\'amorce n\'écoute pas click et keydown');
  B.tap({});
  const el = B.recordings.elements[0];
  const b64 = el.plays[0].src.replace(/^data:audio\/wav;base64,/, '');
  const wav = Buffer.from(b64, 'base64');
  ok(el.plays[0].src !== b64 && wav.length === 60 && wav.toString('latin1', 0, 4) === 'RIFF' && wav.toString('latin1', 8, 12) === 'WAVE' && wav.readUInt32LE(4) === 52 && wav.readUInt32LE(40) === 16 && wav.subarray(44).every(x => x === 0), 'le WAV silencieux : ' + wav.length + ' octets');
  ok(B.spoken.length === 1 && B.spoken[0].text === ' ', 'la voix muette n\'est pas dite une fois : ' + JSON.stringify(B.heard()));
  ok(B.spoken[0].volume === 0, 'la voix muette n\'est pas muette : volume ' + B.spoken[0].volume);
  ok(B.listeners.click.length === 0 && B.listeners.keydown.length === 0, 'l\'amorce ne se retire pas');
  B.tap({}); B.tap({});
  ok(el.plays.length === 1 && B.spoken.length === 1, 'l\'amorce se répète au deuxième toucher');
  el.start();
  ok(el.paused, 'le silence amorcé n\'est pas arrêté');
  const K = await ready();
  K.listeners.keydown.slice().forEach(f => f({ key: 'a' }));
  ok(K.recordings.elements[0].plays.length === 1 && K.listeners.click.length === 0, 'une touche n\'amorce pas, ou laisse l\'écouteur du clic');
  /* L'amorce ne vole pas son « playing » au premier say. */
  const P = await ready(); P.tap({});
  let pends = 0;
  P.say('hallo', { onend: () => pends++ });
  P.recordings.elements[0].start();                  // le « playing » du silence, avant l'arrivée des octets
  ok(P.waiting() === 1, 'le silence amorcé a levé l\'attente du say');
  P.recordings.elements[0].finish();                 // sa fin, puis son erreur : le say attend toujours ses octets
  P.recordings.elements[0].fail();
  ok(P.waiting() === 1 && pends === 0 && P.heard().indexOf('hallo') < 0, 'la fin ou l\'erreur du silence amorcé a fini le say : onend ' + pends + ', ' + JSON.stringify(P.heard()));
  await flush();
  ok(P.recordings.elements[0].plays.length === 2, 'say après l\'amorce ne joue pas');
  P.recordings.elements[0].start();
  ok(P.waiting() === 0, 'le say qui suit l\'amorce n\'a pas son « playing »');
  /* Le premier toucher pendant qu'un enregistrement joue le laisse jouer : ni son source remplacée, ni voix muette. */
  const Q = await ready();
  const q = await started(Q, 'hallo'); q.start();
  const src = q.src;
  Q.tap({});
  ok(q.src === src && /^blob:/.test(q.src) && !q.paused && q.plays.length === 1 && Q.spoken.length === 0, 'l\'amorce a coupé l\'enregistrement qui joue : ' + q.src.slice(0, 20));
});

block('un appareil sans voix : l\'enregistrement passe devant le retour de canSpeak', async () => {
  const B = await ready({ voices: undefined });
  ok(!B.NL.speech.canSpeak(), 'la page de ce bloc a une voix d\'appareil');
  const el = await started(B, 'hallo');
  ok(el && el.plays.length === 1, 'sans voix d\'appareil, l\'enregistrement ne joue pas');
  B.say('zebrapad'); await flush();
  ok(el.paused && B.recordings.urls.size === 0, 'sans voix d\'appareil, un texte sans enregistrement ne coupe pas le précédent');
});

block('le vrai audio/ : le premier texte de index.json arrive par une plage, octet pour octet', async () => {
  const dir = path.join(ROOT, 'audio'), ix = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
  const pack = ix.packs[0], r = pack.recordings[0];
  const B = page({ recordings: { folder: dir } });
  await B.NL.recordings.load();
  ok(ix.packs.every(p => p.recordings.every(x => B.NL.recordings.has(x[0]))), 'un texte de index.json n\'est pas dans la table');
  const el = await started(B, r[0]);
  const want = fs.readFileSync(path.join(dir, pack.file)).subarray(r[1], r[1] + r[2]);
  ok(el.plays.length === 1 && same(el.plays[0].bytes, want) && el.plays[0].bytes[0] === 0xFF, 'les octets du premier enregistrement : ' + JSON.stringify(r));
});

block('un say remplacé dont les octets échouent ensuite : rien de lui ne sonne, le plus récent joue', async () => {
  const B = await ready();
  const el = await started(B, 'goeiedag'); el.start(); el.finish();          // goeiedag en mémoire
  let ends = 0;
  B.recordings.fail.pack = 'reject';
  B.say('hallo', { onend: () => ends++ }); B.say('goeiedag'); await flush();
  ok(B.heard().length === 0 && !el.paused && ends === 0, 'un say remplacé, sa requête en échec : ' + JSON.stringify(B.heard()) + ', en pause ' + el.paused + ', onend ' + ends);
});

block('un index d\'une autre version : pas de table ; une amorce refusée : rien de plus', async () => {
  const dir = path.join(FIX.dir, 'v2'); fs.mkdirSync(dir, { recursive: true });
  const ix = JSON.parse(fs.readFileSync(path.join(FIX.dir, 'index.json'), 'utf8')); ix.version = 2;
  fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify(ix));
  const V = page({ recordings: { folder: dir } });
  ok(await V.NL.recordings.load() === false && !V.NL.recordings.has('hallo'), 'un index de version 2 donne une table');
  const K = await ready(); const k = await started(K, 'hallo'); k.start(); k.finish();
  k.refuse = true; K.tap({}); await flush();                                  // l'amorce du premier toucher est refusée
  ok(k.plays.length === 2 && k.plays[1].src.indexOf('data:audio/wav') === 0, 'l\'amorce refusée : ' + k.plays.length + ' son(s)');
});

/* ------------------------------------------------------------------------------------------------------------------
   Le docteur (tâche 7) : le bloc des enregistrements et ses quatre boutons, sur la page entière (app.js lit la table et
   lance NL.packs). La phrase test est la dernière du paquet « rest » dans le vrai audio/ de la course, mais pas dans
   celui du rejeu (cinq textes par paquet) : ces blocs écrivent leurs propres dossiers, l'un qui la porte, l'autre non. */
const SENTENCE = TEXTS[3];
const docDirs = [];
function docFolder(withSentence) {
  const f = writeFolder('vlaams-doctor-',
    [['d1', 'overleven', TEXTS.slice(0, 3)], ['d2', null, [withSentence ? SENTENCE : 'tot ziens']]],
    (i, k) => Buffer.alloc(30 + 7 * i + 11 * k, 0x50 + i + 8 * k),
    fakepacks.sealed);
  docDirs.push(f.dir);
  return f;
}
const settle = async n => { for (let i = 0; i < (n || 40); i++) await flush(); };
/* La page entière, comme index.html (le drapeau, les doubles de Cache Storage), puis ce qu'app.js lance a le temps de finir. */
async function docPage(f, extra) {
  const B = page(Object.assign({ skip: [], recordings: { folder: f.dir, store: true } }, extra));
  B.heard = () => B.spoken.map(s => s.text).filter(t => t !== ' ');
  await settle();
  return B;
}
const docLine = (B, doc) => {
  const m = new RegExp('<p class="doc-line" data-doc="' + doc + '"([^>]*)>([^<]*)</p>').exec(B.app.innerHTML);
  return m && { text: m[2], attrs: m[1] };
};
const docText = (B, doc) => { const l = docLine(B, doc); return l ? l.text : null; };
const docButton = (B, act) => { const m = new RegExp('<button class="btn" data-act="' + act + '"( disabled)?>').exec(B.app.innerHTML); return m && { disabled: !!m[1] }; };
const blobs = el => el.plays.filter(p => /^blob:/.test(p.src));
const toFr = B => { B.NL.state.setMeta({ displayLang: 'fr' }); B.NL.lang.apply(); };
const ACTS = ['rec-stored', 'rec-range', 'rec-device', 'rec-late'];

block('le docteur sans drapeau : l\'écran d\'avant, ni bloc ni bouton, et rien de demandé', async () => {
  const f = docFolder(true), B = await docPage(f, { config: {} });
  B.NL.ui.go('doctor');
  const html = B.app.innerHTML, t = B.NL.t;
  ok(html.indexOf('data-doc=') < 0 && !ACTS.some(a => html.indexOf(a) >= 0) && html.indexOf(t.docRecTitle) < 0, 'le docteur sans drapeau montre le bloc ou un bouton');
  ok(html.indexOf('</section><section class="doc-block"><h4>' + t.docMic + '</h4>') >= 0 && html.indexOf('data-act="play"') >= 0, 'l\'écran d\'avant a changé : la section des voix ne touche plus celle du micro');
  const w = B.waiting();
  ACTS.forEach(a => B.tap({ act: a }));
  await settle();
  ok(B.spoken.length === 0 && B.recordings.fetches.length === 0 && B.recordings.elements.length === 0 && B.waiting() === w, 'sans drapeau, un bouton du bloc a fait quelque chose : ' + JSON.stringify(B.heard()));
  B.tap({ act: 'play' });
  ok(JSON.stringify(B.heard()) === '["' + SENTENCE + '"]', 'sans drapeau, « Jouer la phrase test » ne dit pas la phrase : ' + JSON.stringify(B.heard()));
  ok(B.NL.packs.canKeep() === false, 'canKeep() sans drapeau');
});

block('le drapeau posé, sans NL.packs : le docteur s\'affiche sans le bloc des enregistrements', async () => {
  const f = docFolder(true), B = await docPage(f);
  B.NL.packs = undefined;
  let err = null;
  try { B.NL.ui.go('doctor'); } catch (e) { err = e; }
  const html = B.app.innerHTML;
  ok(err === null && html.indexOf('<h4>' + B.NL.t.docVoices) >= 0 && html.indexOf('data-doc="recordings"') < 0 && !ACTS.some(a => html.indexOf('data-act="' + a + '"') >= 0),
    'sans NL.packs, le docteur : ' + (err ? String(err.message) : 'le bloc ou un bouton est là'));
});

block('canKeep() : la condition de start(), sur une page sans Cache Storage, avec, et sans drapeau', async () => {
  const f = docFolder(true);
  const none = await docPage(f, { recordings: { folder: f.dir } });
  ok(none.ctx.caches === undefined && none.NL.packs.canKeep() === false, 'sans Cache Storage, canKeep() n\'est pas faux');
  const kept = await docPage(f);
  ok(kept.NL.packs.canKeep() === true, 'avec Cache Storage et le drapeau, canKeep() n\'est pas vrai');
  const off = await docPage(f, { config: {} });
  ok(off.ctx.caches !== undefined && off.NL.packs.canKeep() === false, 'sans drapeau, canKeep() n\'est pas faux');
});

block('la première ligne du bloc : n sur N, pas encore connu, ou un navigateur qui ne garde rien', async () => {
  const f = docFolder(true);
  /* Le réseau retient l'index : la page peut garder des paquets, aucune table n'est connue. */
  const H = await docPage(f, { recordings: { folder: f.dir, store: true, fail: { index: 'hold' } } });
  H.NL.ui.go('doctor');
  ok(docText(H, 'count') === 'Recordings on this device: not known yet' && /data-form="unknown"/.test(docLine(H, 'count').attrs), 'avant la table : ' + docText(H, 'count'));
  H.recordings.release(); await settle();
  ok(docText(H, 'count') === 'Recordings on this device: 4 of 4' && /data-form="count"/.test(docLine(H, 'count').attrs), 'la table arrivée : ' + docText(H, 'count') + ' (sans appui : la page se redessine seule)');
  toFr(H); H.NL.ui.go('doctor');
  ok(docText(H, 'count') === 'Enregistrements sur cet appareil : 4 sur 4', 'en français : ' + docText(H, 'count'));
  const U = await docPage(f, { recordings: { folder: f.dir, store: true, fail: { index: 'hold' } } });
  toFr(U); U.NL.ui.go('doctor');
  ok(docText(U, 'count') === 'Enregistrements sur cet appareil : pas encore connus', 'avant la table, en français : ' + docText(U, 'count'));
  /* Un paquet qui échoue : le total est connu, le compte reste vrai. */
  const P = await docPage(f, { recordings: { folder: f.dir, store: true, fail: { pack: '404' } } });
  P.NL.ui.go('doctor');
  ok(docText(P, 'count') === 'Recordings on this device: 0 of 4', 'un paquet qui échoue : ' + docText(P, 'count'));
  P.recordings.fail.pack = null; P.recordings.online(false); P.recordings.online(true); await settle();
  ok(docText(P, 'count') === 'Recordings on this device: 4 of 4', 'après « online » : ' + docText(P, 'count'));
  /* Sans Cache Storage : une phrase, jamais « 0 sur 0 ». */
  const N = await docPage(f, { recordings: { folder: f.dir } });
  N.NL.ui.go('doctor');
  const c = docLine(N, 'count');
  ok(c.text === 'This browser keeps no recordings: they play while you are online.' && /data-form="nostore"/.test(c.attrs) && !/ of /.test(c.text), 'sans Cache Storage : ' + c.text);
  ok(docLine(N, 'storage') === null, 'sans Cache Storage, la ligne du stockage est là');
  toFr(N); N.NL.ui.go('doctor');
  ok(docText(N, 'count') === 'Ce navigateur ne garde pas les enregistrements : ils se jouent tant que tu es en ligne.', 'sans Cache Storage, en français : ' + docText(N, 'count'));
});

block('la ligne du stockage : oui, non, pas connu, dans les deux langues', async () => {
  const f = docFolder(true);
  const cases = [[{}, 'yes', 'Storage kept by the browser: yes', 'Stockage gardé par le navigateur : oui'],
    [{ persist: false }, 'no', 'Storage kept by the browser: no', 'Stockage gardé par le navigateur : non'],
    [{ storage: false }, 'unknown', 'Storage kept by the browser: not known', 'Stockage gardé par le navigateur : pas connu']];
  for (const [store, kept, en, fr] of cases) {
    const B = await docPage(f, { recordings: { folder: f.dir, store } });
    B.NL.ui.go('doctor');
    const l = docLine(B, 'storage');
    ok(l && l.text === en && l.attrs.indexOf('data-kept="' + kept + '"') >= 0, JSON.stringify(store) + ' : ' + (l && l.text));
    ok(B.NL.packs.persisted() === (kept === 'yes' ? true : kept === 'no' ? false : null), JSON.stringify(store) + ' : persisted() ' + B.NL.packs.persisted());
    toFr(B); B.NL.ui.go('doctor');
    ok(docText(B, 'storage') === fr, JSON.stringify(store) + ' en français : ' + docText(B, 'storage'));
  }
});

block('la dernière ligne : aucun son, une source et son délai, ou pas encore démarré, dans les deux langues', async () => {
  const f = docFolder(true), B = await docPage(f);
  B.NL.ui.go('doctor');
  ok(docText(B, 'last') === 'Last sound: none yet' && /data-source="none" data-ms="none"/.test(docLine(B, 'last').attrs), 'sans son : ' + docText(B, 'last'));
  toFr(B); B.NL.ui.go('doctor');
  ok(docText(B, 'last') === 'Dernier son : aucun pour l’instant', 'sans son, en français : ' + docText(B, 'last'));
  const FORMS = [['stored', 'kept on this device', 'gardé sur cet appareil'], ['range', 'a range from the network', 'une plage du réseau'],
    ['whole', 'the whole pack from the network', 'tout le paquet du réseau'], ['device', 'the device’s voice', 'la voix de l’appareil']];
  for (const [lang, to] of [['en', b => { b.NL.state.setMeta({ displayLang: 'en' }); b.NL.lang.apply(); }], ['fr', toFr]]) {
    to(B);
    FORMS.forEach(([src, en, fr]) => {
      const label = lang === 'en' ? en : fr;
      B.NL.recordings.note(SENTENCE, src, 312);
      B.NL.ui.go('doctor');
      const want = lang === 'en' ? 'Last sound: ' + label + ', started after 312 ms' : 'Dernier son : ' + label + ', démarré après 312 ms';
      const l = docLine(B, 'last');
      ok(l.text === want && l.attrs.indexOf('data-source="' + src + '"') >= 0 && l.attrs.indexOf('data-ms="312"') >= 0 && l.attrs.indexOf('data-text="' + SENTENCE + '"') >= 0, lang + ' ' + src + ' : ' + l.text + ' ' + l.attrs);
      B.NL.recordings.note(SENTENCE, src, null);
      B.NL.ui.go('doctor');
      const wait = lang === 'en' ? 'Last sound: ' + label + ', has not started' : 'Dernier son : ' + label + ', pas encore démarré';
      ok(docText(B, 'last') === wait && /data-ms="wait"/.test(docLine(B, 'last').attrs), lang + ' ' + src + ', sans départ : ' + docText(B, 'last'));
    });
  }
});

block('les quatre boutons : la source de chacun, le compte, le délai, et l\'ordre qui change ce que le premier lit', async () => {
  const f = docFolder(true), B = await docPage(f);
  B.NL.ui.go('doctor');
  ok(ACTS.every(a => docButton(B, a) && !docButton(B, a).disabled), 'un des quatre boutons manque ou est éteint');
  const html = B.app.innerHTML, at = a => html.indexOf('data-act="' + a + '"');
  ok(html.indexOf('<h4>' + B.NL.t.docRecTitle + '</h4>') >= 0, 'le titre du bloc manque');
  ok(ACTS.every((a, i) => i === 0 || at(ACTS[i - 1]) < at(a)) && html.indexOf('</section><section class="doc-block" data-doc="recordings">') >= 0 && html.indexOf('<h4>' + B.NL.t.docVoices + ' <span class="muted">') >= 0 && html.indexOf('<h4>' + B.NL.t.docVoices + ' <span class="muted">') < at(ACTS[0]) && at('rec-late') < html.indexOf('<h4>' + B.NL.t.docMic + '</h4>'), 'l\'ordre des boutons, ou la place du bloc entre les voix et le micro');
  const labels = ws => ws.every((w, i) => B.app.innerHTML.indexOf('data-act="' + ACTS[i] + '">' + w + '</button>') >= 0);
  ok(labels(['Kept recording', 'Recording by range', 'Device voice', 'Device voice, 1.5 s later']), 'les textes des boutons, en anglais');
  toFr(B); B.NL.ui.go('doctor');
  ok(labels(['Enregistrement gardé', 'Enregistrement par plage', 'Voix de l’appareil', 'Voix de l’appareil, 1,5 s après']), 'les textes des boutons, en français');
  B.NL.state.setMeta({ displayLang: 'en' }); B.NL.lang.apply(); B.NL.ui.go('doctor');
  B.tap({});                                                   // l'amorce du premier toucher, avant les sons à lire
  const el = B.recordings.elements[0];
  const ranged = () => B.recordings.fetches.filter(x => x.range && /d2\./.test(x.url)).length;
  /* 1. Gardé. */
  B.tap({ act: 'rec-stored' }); await settle();
  ok(blobs(el).length === 1 && same(blobs(el)[0].bytes, f.bytes[SENTENCE]) && ranged() === 0, 'gardé : les octets joués ne viennent pas du paquet gardé : ' + blobs(el).length + ', ' + ranged() + ' plage(s)');
  B.clock.advance(250); el.start();
  let l = docLine(B, 'last');
  ok(l.text === 'Last sound: kept on this device, started after 250 ms' && /data-source="stored"/.test(l.attrs) && /data-ms="250"/.test(l.attrs), 'gardé : ' + l.text);
  el.finish();
  /* 2. Par plage : le réseau, la mémoire et le paquet gardé laissés de côté. */
  B.tap({ act: 'rec-range' }); await settle();
  ok(ranged() === 1 && blobs(el).length === 2 && same(blobs(el)[1].bytes, f.bytes[SENTENCE]), 'par plage : ' + ranged() + ' plage(s) demandée(s), ' + blobs(el).length + ' son(s)');
  B.clock.advance(120); el.start();
  l = docLine(B, 'last');
  ok(l.text === 'Last sound: a range from the network, started after 120 ms' && /data-source="range"/.test(l.attrs) && /data-ms="120"/.test(l.attrs), 'par plage : ' + l.text);
  el.finish();
  /* Le premier bouton après le deuxième : la mémoire passe avant le paquet gardé et tient les octets de la plage, avec leur source. */
  B.tap({ act: 'rec-stored' }); await settle();
  ok(ranged() === 1 && blobs(el).length === 3, 'gardé après plage : ' + ranged() + ' plage(s), ' + blobs(el).length + ' son(s)');
  el.start();
  ok(docLine(B, 'last').attrs.indexOf('data-source="range"') >= 0, 'gardé après plage : la mémoire ne garde pas la source de la plage : ' + docLine(B, 'last').attrs);
  el.finish();
  /* 3. La voix de l'appareil : pas un octet demandé, et la ligne le dit dans le même tour. */
  const asked = B.recordings.fetches.length, before = B.heard().length;
  B.tap({ act: 'rec-device' });
  l = docLine(B, 'last');
  ok(B.heard().length === before + 1 && B.heard()[before] === SENTENCE && B.recordings.fetches.length === asked, 'voix de l\'appareil : ' + JSON.stringify(B.heard()));
  ok(l.text === 'Last sound: the device’s voice, started after 0 ms' && /data-source="device"/.test(l.attrs), 'voix de l\'appareil : ' + l.text);
  /* 4. La voix de l'appareil 1,5 s après le toucher, dont le départ tarde. */
  B.recordings.holdStart = true;
  const spoken = B.heard().length;
  B.tap({ act: 'rec-late' });
  const doctorSrc = fs.readFileSync(path.join(ROOT, 'src/ui/doctor.js'), 'utf8');
  ok(/const LATE_MS = 1500;/.test(doctorSrc) && /\}, LATE_MS\);/.test(doctorSrc) && B.heard().length === spoken, 'quatrième bouton : le délai n’est pas de 1500 ms, ou un énoncé part avant lui : ' + (B.heard().length - spoken));
  B.clock.advance(1500); B.tick();
  ok(B.heard().length === spoken + 1 && B.heard()[spoken] === SENTENCE && B.NL.recordings.last().ms === null, 'quatrième bouton : rien n\'a été dit après le délai, ou le départ est déjà compté');
  l = docLine(B, 'last');
  ok(l.text === 'Last sound: the device’s voice, has not started' && /data-ms="wait"/.test(l.attrs), 'avant le départ : ' + l.text);
  B.clock.advance(400); B.recordings.releaseStart();
  ok(docText(B, 'last') === 'Last sound: the device’s voice, started after 400 ms', 'après le départ, sans appui : ' + docText(B, 'last'));
  /* Un autre bouton avant la fin du délai l'annule ; quitter l'écran aussi. */
  for (const act of ['rec-device', 'rec-stored', 'rec-range', 'play']) {
    B.tap({ act: 'rec-late' }); B.tap({ act }); await settle();
    if (act !== 'rec-device') el.start();                        // l'enregistrement part : sa propre attente tombe
    const n = B.heard().length; B.tick();
    ok(B.heard().length === n, 'le bouton ' + act + ' ne défait pas le quatrième en attente');
  }
  /* Un deuxième toucher le recommence : la phrase n'est dite qu'une fois. */
  const twice = B.heard().length;
  B.tap({ act: 'rec-late' }); B.tap({ act: 'rec-late' }); B.tick();
  ok(B.heard().length === twice + 1, 'deux touchers du quatrième bouton : ' + (B.heard().length - twice) + ' énoncé(s)');
  B.tap({ act: 'rec-late' }); B.NL.ui.go('vandaag');
  const m = B.heard().length; B.tick();
  ok(B.heard().length === m, 'le quatrième bouton parle sur un autre écran');
});

block('un son des quatre boutons fait demander « avez-vous entendu ? », comme « Jouer la phrase test »', async () => {
  for (const act of ACTS) {
    const B = await docPage(docFolder(true));
    B.NL.ui.go('doctor');
    ok(B.app.innerHTML.indexOf('heard-yes') < 0, act + ' : le docteur demande « avez-vous entendu ? » avant tout son');
    B.tap({}); B.tap({ act }); if (act === 'rec-late') B.clock.advance(1500); await settle(); B.tick();
    ok(B.app.innerHTML.indexOf('heard-yes') >= 0 && B.app.innerHTML.indexOf('heard-no') >= 0, act + ' : un son joué depuis le docteur ne fait pas demander « avez-vous entendu ? »');
    B.tap({ act: 'heard-no' });
    ok(B.app.innerHTML.indexOf('doc-verdict bad') >= 0, act + ' : « non » ne donne pas son avis');
    B.tap({ act: 'rec-device' });
    ok(B.app.innerHTML.indexOf('doc-verdict') < 0 && B.app.innerHTML.indexOf('heard-yes') >= 0, act + ' : un nouveau son ne redemande pas, avis effacé');
  }
});

block('la rangée des quatre boutons passe à la ligne : la règle de styles.css, et la rangée qu\'elle atteint', async () => {
  /* La page factice ne mesure aucune largeur : on tient la règle et ce à quoi elle s'accroche, pas un nombre de pixels. */
  const css = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
  const rule = /\.doc-block\[data-doc=["']?recordings["']?\]\s+\.row\s*\{([^}]*)\}/.exec(css);
  ok(!!rule && /flex-wrap\s*:\s*wrap/.test(rule[1]), 'styles.css : la rangée des quatre boutons du docteur ne passe pas à la ligne (.doc-block[data-doc="recordings"] .row{flex-wrap:wrap})');
  const f = docFolder(true), B = await docPage(f);
  B.NL.ui.go('doctor');
  const sec = /<section class="doc-block" data-doc="recordings">[\s\S]*?<\/section>/.exec(B.app.innerHTML);
  const row = sec && /<div class="row">((?:<button class="btn" data-act="[a-z-]+"[^>]*>[^<]*<\/button>)+)<\/div>/.exec(sec[0]);
  const acts = row ? (row[1].match(/data-act="[a-z-]+"/g) || []).map(s => s.slice(10, -1)) : [];
  ok(JSON.stringify(acts) === JSON.stringify(ACTS), 'les quatre boutons ne sont pas les enfants d\'une seule .row de la section data-doc="recordings" : ' + JSON.stringify(acts));
});

block('un bouton gardé qui dit « pas encore gardé » tant que le paquet de la phrase manque', async () => {
  const f = docFolder(true), B = await docPage(f, { recordings: { folder: f.dir, store: true, fail: { pack: '404' } } });
  B.NL.ui.go('doctor');
  B.tap({}); B.tap({ act: 'rec-stored' }); await settle();
  ok(docText(B, 'notstored') === 'Not stored yet.' && blobs(B.recordings.elements[0]).length === 0 && B.heard().length === 0, 'paquet absent : ' + docText(B, 'notstored') + ', ' + blobs(B.recordings.elements[0]).length + ' son(s)');
  B.recordings.fail.pack = null; B.recordings.online(false); B.recordings.online(true); await settle();
  ok(docLine(B, 'notstored') === null, 'le paquet gardé, « pas encore gardé » reste à l\'écran');
  B.tap({ act: 'rec-stored' }); await settle();
  ok(blobs(B.recordings.elements[0]).length === 1, 'le paquet gardé, le bouton ne joue pas');
  toFr(B);
  const G = await docPage(f, { recordings: { folder: f.dir, store: true, fail: { pack: '404' } } });
  toFr(G); G.NL.ui.go('doctor'); G.tap({ act: 'rec-stored' }); await settle();
  ok(docText(G, 'notstored') === 'Pas encore gardé.', 'en français : ' + docText(G, 'notstored'));
});

block('« pas encore gardé » : un autre bouton qui parle l\'efface, partir et revenir le laisse, un paquet gardé ailleurs l\'efface', async () => {
  const f = docFolder(true), B = await docPage(f, { recordings: { folder: f.dir, store: true, fail: { pack: '404' } } });
  B.NL.ui.go('doctor');
  B.tap({}); B.tap({ act: 'rec-stored' }); await settle();
  ok(docLine(B, 'notstored') !== null, 'la ligne manque');
  for (const act of ['rec-device', 'rec-range', 'rec-late']) {
    B.tap({ act }); if (act === 'rec-late') { B.NL.ui.go('doctor'); ok(docLine(B, 'notstored') !== null, 'rec-late a défait « pas encore gardé » au toucher'); B.tick(); } await settle();
    ok(docLine(B, 'notstored') === null, 'le bouton ' + act + ' laisse « pas encore gardé » à l\'écran');
    B.tap({ act: 'rec-stored' }); await settle();
  }
  B.tap({ act: 'rec-late' }); B.tap({ act: 'rec-stored' }); await settle();      // rien de gardé : ce bouton ne parle pas, mais défait l'attente
  const spoken = B.heard().length; B.tick();
  ok(B.heard().length === spoken, 'le bouton gardé, sans rien de gardé, ne défait pas le quatrième en attente');
  B.NL.ui.go('vandaag'); B.NL.ui.go('doctor');
  ok(docLine(B, 'notstored') !== null, 'partir et revenir sans paquet gardé efface la ligne');
  B.NL.ui.go('vandaag');
  B.recordings.fail.pack = null; B.recordings.online(false); B.recordings.online(true); await settle();
  B.NL.ui.go('doctor');
  ok(docLine(B, 'notstored') === null && docText(B, 'count') === 'Recordings on this device: 4 of 4', 'un paquet gardé ailleurs : « pas encore gardé » reste : ' + docText(B, 'count'));
});

block('une table sans la phrase (le rejeu) : les deux boutons d\'enregistrement attendent, les deux de l\'appareil parlent', async () => {
  const f = docFolder(false), B = await docPage(f);
  ok(B.NL.packs.count().total === 4 && !B.NL.recordings.has(SENTENCE) && B.NL.recordings.has('hallo'), 'la table de ce bloc');
  B.NL.ui.go('doctor');
  ok(docText(B, 'nosentence') === 'No recording of the test sentence is known on this page: the first two buttons wait.', 'la ligne : ' + docText(B, 'nosentence'));
  ok(docButton(B, 'rec-stored').disabled && docButton(B, 'rec-range').disabled && !docButton(B, 'rec-device').disabled && !docButton(B, 'rec-late').disabled, 'les boutons éteints : ' + JSON.stringify(ACTS.map(a => docButton(B, a))));
  ok(docText(B, 'count') === 'Recordings on this device: 4 of 4', 'le compte reste vrai : ' + docText(B, 'count'));
  const asked = B.recordings.fetches.length;
  B.tap({}); B.tap({ act: 'rec-stored' }); B.tap({ act: 'rec-range' }); await settle();
  ok(B.heard().length === 0 && blobs(B.recordings.elements[0]).length === 0 && B.recordings.fetches.length === asked && docLine(B, 'notstored') === null, 'sans la phrase, un bouton d\'enregistrement a fait quelque chose : ' + JSON.stringify(B.heard()));
  B.tap({ act: 'rec-device' });
  ok(JSON.stringify(B.heard()) === '["' + SENTENCE + '"]' && docLine(B, 'last').attrs.indexOf('data-source="device"') >= 0, 'la voix de l\'appareil : ' + JSON.stringify(B.heard()));
  B.tap({ act: 'rec-late' }); B.tick();
  ok(B.heard().length === 2 && B.heard()[1] === SENTENCE, 'le quatrième bouton : ' + JSON.stringify(B.heard()));
  toFr(B); B.NL.ui.go('doctor');
  ok(docText(B, 'nosentence') === 'Aucun enregistrement de la phrase test n’est connu sur cette page : les deux premiers boutons attendent.', 'en français : ' + docText(B, 'nosentence'));
  /* Avant la table : même chose, la table n'est pas arrivée. */
  const H = await docPage(f, { recordings: { folder: f.dir, store: true, fail: { index: 'hold' } } });
  H.NL.ui.go('doctor');
  ok(docLine(H, 'nosentence') !== null && docButton(H, 'rec-range').disabled, 'avant la table, le bouton par plage est allumé');
  /* La phrase là, la ligne s'en va. */
  const S = await docPage(docFolder(true));
  S.NL.ui.go('doctor');
  ok(docLine(S, 'nosentence') === null && !docButton(S, 'rec-stored').disabled, 'la phrase est connue et la ligne reste');
});

block('le paquet gardé lu en retard : l\'écran quitté ou un bouton plus récent, il ne joue rien', async () => {
  const f = docFolder(true);
  /* Toucher « gardé » puis faire autre chose avant que la lecture du paquet revienne (aucun settle() entre les deux). */
  const after = async (then, extra) => {
    const B = await docPage(f, extra);
    B.NL.ui.go('doctor'); B.tap({}); B.tap({ act: 'rec-stored' });
    then(B);
    await settle();
    return B;
  };
  const plays = B => blobs(B.recordings.elements[0]).length;
  const L = await after(B => B.NL.ui.go('vandaag'));
  ok(plays(L) === 0 && L.heard().length === 0, 'le docteur quitté, le paquet gardé joue encore : ' + plays(L) + ' son(s)');
  const D = await after(B => B.tap({ act: 'rec-device' }));
  ok(plays(D) === 0 && D.heard().length === 1, 'gardé puis voix de l\'appareil : ' + plays(D) + ' son(s) gardé(s), ' + D.heard().length + ' énoncé(s)');
  const T = await after(B => B.tap({ act: 'rec-late' }));
  T.tick();
  ok(plays(T) === 0 && T.heard().length === 1, 'gardé puis 1,5 s après : ' + plays(T) + ' son(s) gardé(s), ' + T.heard().length + ' énoncé(s)');
  const R = await after(B => B.tap({ act: 'rec-range' }));
  ok(plays(R) === 1 && R.recordings.fetches.filter(x => x.range && /d2\./.test(x.url)).length === 1, 'gardé puis par plage : ' + plays(R) + ' son(s)');
  /* Deux fois le même bouton : la première lecture ne demande plus rien, le lecteur n'est appelé qu'une fois. */
  let asked = 0;
  const S = await after(B => {
    const say = B.NL.speech.say;
    B.NL.speech.say = (t, o) => { asked++; return say(t, o); };
    B.tap({ act: 'rec-stored' });
  });
  ok(plays(S) === 1 && asked === 1, 'deux touchers du bouton gardé : ' + plays(S) + ' son(s), ' + asked + ' appel(s) au lecteur');
  /* Le bouton d'avant, « Jouer la phrase test », plus récent : la lecture du paquet gardé ne joue rien après lui. */
  let calls = 0;
  await after(B => {
    const say = B.NL.speech.say;
    B.NL.speech.say = (t, o) => { calls++; return say(t, o); };
    B.tap({ act: 'play' });
  });
  ok(calls === 1, 'gardé puis « Jouer la phrase test » : ' + calls + ' appel(s) au lecteur');
  /* Rien de gardé, mais un bouton plus récent a déjà parlé : pas de « pas encore gardé » après lui. */
  const N = await after(B => B.tap({ act: 'rec-device' }), { recordings: { folder: f.dir, store: true, fail: { pack: '404' } } });
  ok(docLine(N, 'notstored') === null, 'une lecture dépassée écrit « pas encore gardé »');
});

block('sans Cache Storage : le bouton gardé est éteint, la plage joue', async () => {
  const f = docFolder(true), B = await docPage(f, { recordings: { folder: f.dir } });
  B.NL.ui.go('doctor');
  ok(docButton(B, 'rec-stored').disabled && !docButton(B, 'rec-range').disabled, 'les boutons sans Cache Storage');
  B.tap({}); B.tap({ act: 'rec-stored' }); await settle();
  ok(blobs(B.recordings.elements[0]).length === 0 && docLine(B, 'notstored') === null, 'le bouton gardé a joué ou parlé sans Cache Storage');
  B.tap({ act: 'rec-range' }); await settle();
  B.recordings.elements[0].start();
  ok(blobs(B.recordings.elements[0]).length === 1 && docLine(B, 'last').attrs.indexOf('data-source="range"') >= 0, 'la plage sans Cache Storage : ' + docText(B, 'last'));
});

block('sans Cache Storage, la table arrive quand le docteur est déjà à l\'écran : il se redessine, sans une deuxième demande', async () => {
  const f = docFolder(true), B = await docPage(f, { recordings: { folder: f.dir, fail: { index: 'hold' } } });
  B.NL.ui.go('doctor');
  ok(docLine(B, 'nosentence') !== null && docButton(B, 'rec-range').disabled, 'avant la table : ' + JSON.stringify(docButton(B, 'rec-range')));
  B.recordings.release(); await settle();
  ok(docLine(B, 'nosentence') === null && !docButton(B, 'rec-range').disabled && docButton(B, 'rec-stored').disabled, 'la table arrivée, le docteur garde « aucune phrase » : ' + JSON.stringify(docButton(B, 'rec-range')));
  ok(B.recordings.fetches.filter(x => /index\.json/.test(x.url)).length === 1, 'l\'index a été demandé plus d\'une fois');
});

block('le docteur se redessine seul, et seulement quand il est à l\'écran', async () => {
  const f = docFolder(true), B = await docPage(f, { recordings: { folder: f.dir, store: true, fail: { pack: '404' } } });
  let drawn = 0;
  const render = B.NL.ui.render;
  B.NL.ui.render = () => { drawn++; return render(); };
  B.NL.ui.go('vandaag');
  const base = drawn;
  B.say('zebrapad');                                          // le son change : une autre page que le docteur
  B.recordings.fail.pack = null; B.recordings.online(false); B.recordings.online(true); await settle();   // des paquets arrivent
  ok(drawn === base, 'hors du docteur, ses écouteurs ont redessiné ' + (drawn - base) + ' fois');
  B.NL.ui.go('doctor');
  const shown = drawn;
  B.say('zebrapad');
  ok(drawn > shown && docLine(B, 'last').attrs.indexOf('data-source="device"') >= 0, 'le dernier son change, le docteur ne se redessine pas');
  B.recordings.fail.pack = null; B.recordings.online(false); B.recordings.online(true); await settle();
  ok(docText(B, 'count') === 'Recordings on this device: 4 of 4', 'des paquets arrivent, le docteur ne se redessine pas : ' + docText(B, 'count'));
  B.NL.ui.render = render;
});

block('NL.recordings.listen : appelé à chaque changement de last(), arrêté par la fonction rendue, sans effet sans drapeau', async () => {
  const B = await ready();
  let calls = 0, args = 0;
  const wait = B.waiting();
  const stop = B.NL.recordings.listen((...a) => { calls++; args += a.length; });
  ok(B.waiting() === wait, 'listen() arme un minuteur');
  const bad = B.NL.recordings.listen(() => { throw new Error('écouteur qui échoue'); });
  B.recordings.holdStart = true;
  B.say('zebrapad');
  ok(calls === 1 && B.NL.recordings.last().ms === null, 'le son demandé : ' + calls + ' appel(s)');
  B.recordings.releaseStart();
  ok(calls === 2 && B.NL.recordings.last().ms === 0, 'le départ de la voix de l\'appareil : ' + calls + ' appel(s)');
  B.recordings.releaseStart();
  ok(calls === 2, 'un départ de trop a appelé l\'écouteur');
  B.say('hallo'); await flush();
  ok(calls === 2, 'un enregistrement demandé n\'est pas encore un son : ' + calls);
  B.recordings.elements[0].start();
  ok(calls === 3 && B.NL.recordings.last().source === 'range', 'le « playing » : ' + calls + ' appel(s)');
  B.NL.recordings.note('x', 'device', 5);
  ok(calls === 4 && args === 0 && B.waiting() === wait, 'note() avec un délai : ' + calls + ', ' + args + ' argument(s), ' + (B.waiting() - wait) + ' minuteur(s)');
  stop(); stop(); bad();
  B.say('zebrapad');
  ok(calls === 4, 'l\'écouteur arrêté est encore appelé');
  const O = page({ config: {} });
  let off = 0; O.NL.recordings.listen(() => { off++; });
  O.say('zebrapad'); O.say('hallo');
  ok(off === 0 && O.NL.recordings.last() === null, 'sans drapeau, listen() est appelé');
});

block('opts.range : le réseau, ni la mémoire ni le paquet gardé, et ce qu\'il rend remplace la mémoire', async () => {
  const B = await ready();
  B.recordings.fail.pack = 'whole';
  B.say('hallo'); await flush(); B.recordings.elements[0].start();
  ok(B.NL.recordings.last().source === 'whole', 'la première source : ' + B.NL.recordings.last().source);
  B.recordings.fail.pack = null;
  const asked = B.recordings.fetches.length;
  B.say('hallo', { range: true }); await flush();
  const f = B.recordings.fetches;
  ok(f.length === asked + 1 && /^bytes=\d+-\d+$/.test(f[f.length - 1].range) && f[f.length - 1].cache === 'no-store', 'opts.range ne demande pas le réseau : ' + (f.length - asked) + ' requête(s)');
  const el = B.recordings.elements[0];
  ok(blobs(el).length === 2 && same(blobs(el)[1].bytes, FIX.bytes.hallo), 'les octets de la plage');
  el.start();
  ok(B.NL.recordings.last().source === 'range', 'la source de opts.range : ' + B.NL.recordings.last().source);
  B.say('hallo'); await flush(); el.start();
  ok(B.recordings.fetches.length === asked + 1 && B.NL.recordings.last().source === 'range', 'la mémoire n\'a pas pris la plage : ' + B.recordings.fetches.length + ', ' + B.NL.recordings.last().source);
  /* Un hôte qui répond 200 à la plage : tout le paquet, et la source le dit. */
  B.recordings.fail.pack = 'whole';
  B.say('hallo', { range: true }); await flush(); el.start();
  ok(B.NL.recordings.last().source === 'whole', 'opts.range, l\'hôte répond 200 : ' + B.NL.recordings.last().source);
  /* Un texte que la table ne porte pas : la voix de l'appareil, même avec opts.range. */
  B.say('zebrapad', { range: true }); await flush();
  ok(B.heard().slice(-1)[0] === 'zebrapad', 'opts.range sur un texte sans enregistrement ne dit rien');
});

/* ------------------------------------------------------------------------------------------------------------------
   Tâche 8 : artifact.html n'a pas de NL_CONFIG. La page entière, sans aucun NL_CONFIG, par un haut-parleur de l'écran
   (data-say) et non par say() appelé à la main, sur un texte que le vrai audio/ enregistre : la voix de l'appareil, rien
   au réseau. Les blocs plus haut posent le drapeau absent ou faux et appellent say() ; ils ne passent pas par l'écran. */
block('la page entière sans NL_CONFIG, comme artifact.html : un haut-parleur de l\'écran parle sur la voix de l\'appareil', async () => {
  const dir = path.join(ROOT, 'audio'), ix = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
  const text = ix.packs[0].recordings[0][0];
  const B = page({ skip: [], config: undefined, recordings: { folder: dir } });
  await flush(); await flush();
  ok(B.ctx.NL_CONFIG === undefined && B.NL.recordings.on() === false, 'la page a un NL_CONFIG ou le lecteur est allumé');
  B.tap({ say: text });
  B.tap({ say: text, slow: '1' });
  await flush();
  ok(JSON.stringify(B.heard()) === JSON.stringify([text, text]) && B.spoken[1].rate === 0.62, 'un haut-parleur de l\'écran ne parle pas sur la voix de l\'appareil : ' + JSON.stringify(B.heard()));
  ok(B.recordings.fetches.length === 0 && B.recordings.elements.length === 0, 'sans NL_CONFIG, quelque chose est demandé ou construit : ' + JSON.stringify(B.recordings.fetches));
  ok(B.NL.recordings.last() === null && B.spoken.every(s => s.started === false), 'sans NL_CONFIG, last() ou un départ écouté');
});

/* ------------------------------------------------------------------------------------------------------------------
   Ce que la page dit de sa voix (D87) : une voix de synthèse, nommée et créditée comme ATTRIBUTION.md l'écrit, là où les
   réglages décrivent la voix et sur l'écran des sources ; rien de tel sur une page sans enregistrements. */
const toLang = (B, l) => { B.NL.state.setMeta({ displayLang: l }); B.NL.lang.apply(); };
const sheetWords = B => { B.NL.ui.go('vandaag'); B.NL.ui.openSheet('instellingen'); const w = words(B.app.innerHTML.slice(B.app.innerHTML.indexOf('sheet-card'))); B.NL.ui.closeSheet(); return w; };
const SYNTHETIC = { fr: /voix de synthèse/i, en: /synthetic voice/i };
block('la voix du cours est créditée et dite de synthèse, dans les réglages et sur l\'écran des sources', async () => {
  const doc = fs.readFileSync(path.join(ROOT, 'ATTRIBUTION.md'), 'utf8');
  const credit = (/^> (Voice: .*?)\r?$/m.exec(doc) || [])[1];
  ok(!!credit && /nl_BE-nathalie-medium/.test(credit), 'ATTRIBUTION.md : la ligne du crédit de la voix ne se lit pas');
  const B = await docPage(docFolder(true)), OFF = await docPage(docFolder(true), { config: {} });
  ['fr', 'en'].forEach(l => {
    toLang(B, l); toLang(OFF, l);
    B.NL.ui.go('bronnen');
    const page = B.app.innerHTML;
    ok(page.indexOf('data-source="voice"') >= 0 && words(page).indexOf(credit) >= 0, l + ' : l\'écran des sources ne porte pas le crédit « ' + credit + ' »');
    ok(/<p class="credit-line" lang="en[^"]*">/.test(page), l + ' : la ligne du crédit n\'est pas déclarée en anglais');
    ok(SYNTHETIC[l].test(words(page)), l + ' : l\'écran des sources ne dit pas que la voix est de synthèse');
    ok(/href="[^"]*docs\/attribution\/piper-nl_BE-nathalie-medium\.MODEL_CARD"/.test(page), l + ' : la fiche de la voix n\'est pas liée');
    const set = sheetWords(B), off = sheetWords(OFF);
    ok(SYNTHETIC[l].test(set) && set.indexOf('nl_BE-nathalie-medium') >= 0, l + ' : les réglages ne disent pas la voix de synthèse du cours : ' + set.slice(-700));
    ok(!SYNTHETIC[l].test(off) && off.indexOf('nathalie-medium') < 0, l + ' : sans enregistrements, les réglages parlent de la voix de synthèse');
  });
});

/* Avec les enregistrements, la voix de l'appareil n'est plus que le filet : le prénom, la commune, l'employeur et les
   mots de l'apprenant, et les chaînes que l'outil a tenues (tools/audio/held.tsv). Les avis qui la décrivent le disent (l'accueil, les réglages, le docteur), dans les deux langues
   et pour les trois voix possibles ; sans enregistrements, ils disent mot pour mot ce qu'ils disaient. */
const HELD = fs.readFileSync(path.join(ROOT, 'tools/audio/held.tsv'), 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.split('\t')[0]);
const DEVICES = {
  be: { voices: VOICES, note: 'voiceNoteBe', title: null, capability: 'capabilityFull' },
  nl: { voices: [{ name: 'Xander', lang: 'nl-NL', localService: true }], note: 'voiceNoteNl', title: 'voiceNorthTitle', capability: 'capabilityScored' },
  none: { voices: [], note: 'voiceNoteNone', title: 'voiceNoneTitle', capability: 'capabilityNoVoice' }
};
block('les avis sur la voix de l\'appareil : le filet des enregistrements, ou, sans eux, les mots d\'avant', async () => {
  for (const q of Object.keys(DEVICES)) for (const rec of [true, false]) {
    const D = DEVICES[q], B = await docPage(docFolder(true), { voices: D.voices, recogniser: true, ua: browser.UA.EDG, config: { recordings: rec } });
    for (const l of ['fr', 'en']) {
      toLang(B, l);
      const t = B.NL.t, where = q + ', ' + l + (rec ? '' : ', sans enregistrements') + ' : ';
      if (rec) ok(words(String(t.docHeardNoRec)).indexOf(words(String(t.docRecTitle))) >= 0, where + 'docHeardNoRec nomme une partie que l\'écran n\'a pas');
      const pick = k => { const v = t[rec ? k + 'Rec' : k]; ok(typeof v === 'string' && v.length > 0, where + 'la clé ' + (rec ? k + 'Rec' : k) + ' manque'); return words(String(v)); };
      const note = pick(D.note);
      if (rec) ok((note.indexOf(l === 'fr' ? 'mots et phrases du cours' : 'the course’s words and sentences') >= 0) === HELD.length > 0,
        where + 'l\'avis dit que des chaînes du cours n\'ont pas d\'enregistrement, tant qu\'il y en a de tenues (' + HELD.length + ') : ' + note);
      B.NL.ui.go('vandaag');
      const notice = (/<button class="notice"[\s\S]*?<\/button>/.exec(B.app.innerHTML) || [''])[0];
      if (!D.title) ok(notice === '', where + 'une voix flamande, et l\'accueil prévient quand même');
      else ok(words(notice).indexOf(pick(D.title)) >= 0 && words(notice).indexOf(note) >= 0, where + 'l\'avis de l\'accueil : ' + words(notice));
      ok(sheetWords(B).indexOf(note) >= 0, where + 'la ligne des réglages n\'est pas « ' + note + ' »');
      B.NL.ui.go('doctor');
      const doc = words(B.app.innerHTML), cap = q === 'be' ? words(t.capabilityFullNote) : pick(D.capability + 'Note');
      ok(doc.indexOf(q === 'be' ? words(t.capabilityFull) : pick(D.capability)) >= 0 && doc.indexOf(cap) >= 0, where + 'le docteur ne dit pas « ' + cap + ' »');
      if (q !== 'be') ok((doc.indexOf(words(String(t.docFixRec))) >= 0) === rec, where + 'le docteur dit, ou ne dit pas, que la voix à installer ne lit que le reste');
      ok(B.app.innerHTML.indexOf('heard-yes') < 0, where + 'le docteur demande « avez-vous entendu ? » avant tout son');
      B.tap({ act: 'play' }); B.tap({ act: 'heard-yes' });
      ok(words(B.app.innerHTML).indexOf(pick('docHeardYes')) >= 0, where + '« oui, entendu »');
      B.tap({ act: 'play' }); B.tap({ act: 'heard-no' });
      ok(words(B.app.innerHTML).indexOf(pick('docHeardNo')) >= 0, where + '« non, rien »');
    }
  }
});

/* Ce que l'écran montre quand la page a ses enregistrements vient tout entier de la table de texte : chaque texte de NL.t
   devient ⟦clé⟧, et il ne reste que du néerlandais et le crédit de la voix. test/lang.js fait ce contrôle sur tous les
   écrans, mais sur une page sans enregistrements : il ne voit ni les avis en Rec ni la voix sur l'écran des sources. */
block('avec les enregistrements, aucun mot hors de la table sur les sources, le docteur, l\'accueil et les réglages', async () => {
  const B = await docPage(docFolder(true), { voices: [], recogniser: true, ua: browser.UA.EDG }), T = B.NL.t;
  Object.keys(T).forEach(k => {
    T[k] = tree.rewrite(T[k], (x, key, where) => key === 'id' || key === 'nl' ? x
      : typeof x === 'string' ? '⟦' + where + '⟧' : typeof x === 'function' ? () => '⟦' + where + '⟧' : x, '', k);
  });
  tree.rewriteCourse(B.NL.content, (s, key) => typeof s === 'string' && (key === 'fr' || key === 'en' || PROSE.indexOf(key) >= 0) ? '⟪⟫' : s);
  const dutch = dutchWords(B.NL), SYSTEM = ['edge', 'localstorage'];   // le navigateur et le stockage, par leur nom
  const strays = html => words(html.replace(/<p class="credit-line"[\s\S]*?<\/p>/g, ' ')
    .replace(/\s(aria-label|placeholder|title|alt)="([^"]*)"/g, ' > $2 <').replace(/&[a-z]+;/g, ' ')).replace(/⟦[^⟧]*⟧/g, ' ')
    .split(/[^\p{L}\p{N}]+/u).map(w => w.toLowerCase())
    .filter(w => w.length > 1 && !/\p{N}/u.test(w) && !dutch.has(w) && SYSTEM.indexOf(w) < 0);
  const views = [['bronnen', 'creditsVoiceBody'], ['doctor', 'docFixRec'], ['vandaag', 'voiceNoteNoneRec'], ['instellingen', 'setVoiceRec']];
  for (const [name, key] of views) {
    B.NL.ui.go(name === 'instellingen' ? 'vandaag' : name);
    if (name === 'instellingen') B.NL.ui.openSheet(name);
    const html = B.app.innerHTML;
    ok(html.indexOf('⟦' + key + '⟧') >= 0, name + ' : le texte ' + key + ' n\'est pas à l\'écran, le contrôle ne voit pas ce qu\'il doit voir');
    ok(strays(html).length === 0, name + ' : mots hors de la table : ' + strays(html).join(', '));
  }
});

/* Une chaîne tenue (tools/audio/held.tsv) n'a pas d'enregistrement : touchée à l'écran, la voix de l'appareil la dit, au
   débit normal et au débit lent, même hors ligne, et la page ne demande rien au réseau. Sur le vrai audio/. */
block('une chaîne tenue, touchée à l\'écran : la voix de l\'appareil, le bouton lent compris, sans rien demander au réseau', async () => {
  const held = HELD[0];
  const B = page({ skip: [], recordings: { folder: path.join(ROOT, 'audio') } });
  await flush(); await flush();
  ok(B.NL.recordings.on() && !B.NL.recordings.has(held), 'la chaîne tenue « ' + held + ' » a un enregistrement');
  const asked = B.recordings.fetches.length;
  B.ctx.navigator.onLine = false;
  B.tap({ say: held }); B.tap({ say: held, slow: '1' });
  await flush();
  const said = B.spoken.filter(s => s.text === held);
  ok(said.length === 2 && said[0].rate !== 0.62 && said[1].rate === 0.62, 'la voix de l\'appareil : ' + JSON.stringify(said.map(s => s.rate)));
  ok(B.recordings.fetches.length === asked && B.recordings.elements.every(e => e.plays.every(p => !/^blob:/.test(p.src))), 'une chaîne tenue demande ou joue un enregistrement');
});

block('Lezen : un haut-parleur par phrase dès que la page a ses enregistrements, même sans voix néerlandaise', async () => {
  for (const [rec, want] of [[true, true], [false, false]]) {
    const B = await docPage(docFolder(true), { voices: [], config: { recordings: rec } });
    B.NL.content.textOpen = () => true;
    const x = B.NL.content.texts()[0];
    B.NL.ui.go('lezen', x.unit);
    const n = (B.app.innerHTML.match(/class="speaker tiny" data-say=/g) || []).length;
    ok(n === (want ? x.sentences.length : 0), 'sans voix néerlandaise, enregistrements ' + (rec ? 'posés' : 'absents') + ' : ' + n + ' haut-parleurs pour ' + x.sentences.length + ' phrases');
  }
});

(async () => {
  process.exitCode = 1;   // un bloc qui ne finit jamais ne doit pas passer : le code ne tombe à 0 qu'à la fin
  for (const b of blocks) {
    console.log(b.name);
    try { await b.fn(); } catch (e) { ok(false, b.name + ' : ' + String(e && e.stack || e).split(String.fromCharCode(10)).slice(0, 2).join(' ')); }
  }
  console.log('\n' + (fails ? fails + ' ÉCHEC(S) sur ' + checks : 'TOUT PASSE : ' + checks + ' vérifications'));
  fs.rmSync(FIX.dir, { recursive: true, force: true });
  docDirs.forEach(d => fs.rmSync(d, { recursive: true, force: true }));
  process.exitCode = fails ? 1 : 0;
})();
