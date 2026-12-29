/* Le lecteur d'enregistrements dans say (NL.recordings, src/core/recordings.js, tâche 5) : la page jouée avec des doubles,
   sans réseau, sans son et sans outil de son (D90). Le dossier que fetch sert est écrit ici, dans un dossier temporaire,
   avec des octets qui ne sont pas du MP3 : la suite ne lit ni .cache, ni tools/audio/node_modules, et ne compte aucun
   enregistrement versionné. Un seul bloc lit le vrai audio/ : le premier texte de index.json, choisi à l'exécution.

   Ce qu'elle voit : l'enregistrement quand il y en a un, la voix de l'appareil quand il n'y en a pas ou quand il échoue,
   les trois débits, onend une fois, stop(), un say plus récent devant un plus ancien, l'amorce du premier toucher, et la
   page sans drapeau, qui ne demande rien au réseau. Ce qu'elle ne voit pas : un vrai Safari, ni comment un enregistrement
   sonne (personne n'écoute, D78).
     node test/player.js . */
const fs = require('fs'), os = require('os'), path = require('path');
const browser = require('./lib/browser');
const ROOT = path.resolve(process.argv[2] || '.');

let fails = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { console.log('  FAIL: ' + m); fails++; } };
const flush = () => new Promise(r => setImmediate(r));

/* Trois paquets de faux octets : un texte par plage, le premier octet à 0xFF comme une trame. Le troisième a 52
 textes (« woord 1 » à « woord 52 »), de quoi remplir la mémoire du lecteur (50) et la dépasser. */
const TEXTS = ['hallo', 'Ik heet Tom.', 'goeiedag', 'Goeiemorgen, alles goed met u?'];
const MANY = Array.from({ length: 52 }, (_, i) => 'woord ' + (i + 1));
const FIX = (() => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vlaams-player-'));
  const bytes = {}, packs = [];
  [['a.00000000.pack', 'u1', TEXTS.slice(0, 3)], ['b.00000000.pack', null, TEXTS.slice(3)], ['c.00000000.pack', null, MANY]].forEach(([file, unit, texts], k) => {
    let at = 0;
    const parts = [], recordings = [];
    texts.forEach((t, i) => {
      const b = Buffer.alloc(30 + 7 * i + 3 * k, 0x40 + i + 8 * k);
      b[0] = 0xFF; b[1] = 0xFB;
      bytes[t] = b; parts.push(b); recordings.push([t, at, b.length]); at += b.length;
    });
    fs.writeFileSync(path.join(dir, file), Buffer.concat(parts));
    packs.push({ file, unit, bytes: at, sha256: '0'.repeat(64), recordings });
  });
  fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify({ version: 1, voice: 'fixture', packs }));
  return { dir, bytes };
})();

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

(async () => {
  for (const b of blocks) {
    console.log(b.name);
    try { await b.fn(); } catch (e) { ok(false, b.name + ' : ' + String(e && e.stack || e).split(String.fromCharCode(10)).slice(0, 2).join(' ')); }
  }
  console.log('\n' + (fails ? fails + ' ÉCHEC(S) sur ' + checks : 'TOUT PASSE : ' + checks + ' vérifications'));
  fs.rmSync(FIX.dir, { recursive: true, force: true });
  if (fails) process.exitCode = 1;
})();
