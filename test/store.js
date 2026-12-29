/* Les paquets gardés sur l'appareil (NL.packs, src/core/packs.js, tâche 6) et le service worker (sw.js) : la page jouée avec
   des doubles, sans réseau, sans son et sans outil de son (D90). Les paquets sont des faux, écrits ici dans un dossier
   temporaire, avec le vrai SHA-256 de leurs octets : la suite ne lit ni .cache, ni tools/audio/node_modules, et ne compte
   aucun enregistrement versionné.

   Ce qu'elle voit : l'ordre de la file (compose() d'abord), la reprise après un rechargement, les paquets que l'index ne
   nomme plus, un paquet de mauvaise longueur ou de mauvais SHA-256, un paquet qui manque ou un réseau qui tombe (la file
   s'arrête, « online » la relance), la page hors ligne avec et sans paquets, sans Cache Storage, persist() une seule fois,
   les autres caches nettoyés, un magasin qui échoue (le lecteur passe à la plage), ce que listen() et index() rendent, la
   longueur seule sans crypto.subtle, et le worker : vlaams-v3, rien sous audio/, vlaams-audio gardé. Ce qu'elle ne voit pas : un vrai Safari, un vrai quota, un vrai Cache Storage.
     node test/store.js . */
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const browser = require('./lib/browser');
const ROOT = path.resolve(process.argv[2] || '.');

let fails = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { console.log('  FAIL: ' + m); fails++; } };
const flush = () => new Promise(r => setImmediate(r));
const settle = async () => { for (let i = 0; i < 20; i++) await flush(); };
const same = (a, b) => !!a && Buffer.compare(Buffer.from(a), b) === 0;

/* Cinq faux paquets de trois textes (octets qui ne sont pas du MP3), dans l'ordre donné pour index.json. */
const UNIT = { overleven: 'overleven', ikengij: 'ikengij', tijd: 'tijd', scenarios: null, rest: null };
const dirs = [];   // les dossiers temporaires de la suite, retirés à la fin
function fixture(names) {
  const f = { dir: fs.mkdtempSync(path.join(os.tmpdir(), 'vlaams-store-')), packs: [], by: {}, bytes: {} };
  dirs.push(f.dir);
  f.text = (name, i) => name + ' regel ' + i;
  const make = (name, salt) => {
    const parts = [], recordings = [];
    let at = 0;
    const h = Array.from(name).reduce((n, c) => n + c.charCodeAt(0), 0);     // des octets propres à chaque paquet
    [0, 1, 2].forEach(i => {
      const b = Buffer.alloc(24 + 5 * i + salt + (h % 7), (h + i + salt) % 200 + 0x20);
      b[0] = 0xFF; b[1] = 0xFB;
      f.bytes[f.text(name, i)] = b; parts.push(b); recordings.push([f.text(name, i), at, b.length]); at += b.length;
    });
    const all = Buffer.concat(parts), sha = crypto.createHash('sha256').update(all).digest('hex');
    const file = name + '.' + sha.slice(0, 8) + '.pack';
    fs.writeFileSync(path.join(f.dir, file), all);
    return { file, unit: UNIT[name], bytes: all.length, sha256: sha, recordings };
  };
  f.save = () => fs.writeFileSync(path.join(f.dir, 'index.json'), JSON.stringify({ version: 1, voice: 'fixture', packs: f.packs }));
  (names || Object.keys(UNIT)).forEach(n => { f.by[n] = make(n, 0); f.packs.push(f.by[n]); });
  f.save();
  f.url = name => 'audio/' + f.by[name].file;
  f.edit = (name, fn) => { fn(f.by[name]); f.save(); };
  f.replace = name => { const i = f.packs.indexOf(f.by[name]); f.by[name] = make(name, 9); f.packs[i] = f.by[name]; f.save(); };
  f.remove = name => { f.packs = f.packs.filter(p => p !== f.by[name]); f.save(); };
  return f;
}

const VOICES = [{ name: 'Nathalie', lang: 'nl-BE', localService: true }];
function page(f, extra) {
  const B = browser.open(Object.assign({
    root: ROOT, seed: browser.SEED, timers: 'held', now: 1e12, voices: VOICES, skip: [browser.APP],
    recordings: { folder: f.dir, store: true }, config: { recordings: true }
  }, extra));
  B.say = (t, o) => B.NL.speech.say(t, o);
  B.heard = () => B.spoken.map(s => s.text);
  return B;
}
/* Une seconde page sur les mêmes paquets gardés : un rechargement. */
const reload = (f, A, extra) => page(f, Object.assign({ recordings: { folder: f.dir, store: { data: A.recordings.data } } }, extra));
const packUrls = B => B.recordings.fetches.map(x => x.url).filter(u => /\.pack$/.test(u));
const keptFiles = B => Array.from(B.recordings.data.get('vlaams-audio') || new Map()).map(e => e[0]).filter(k => /\.pack$/.test(k));
const stem = u => u.replace(/^audio\//, '').replace(/\.[0-9a-f]{8}\.pack$/, '');
const online = B => { const n = B.NL.packs.count(); return n.stored + '/' + n.total; };

const blocks = [];
const block = (name, fn) => blocks.push({ name, fn });

block('sans drapeau ou sans Cache Storage : rien n\'est demandé ni gardé, les enregistrements jouent par plage', async () => {
  const f = fixture();
  for (const [what, extra] of [['sans drapeau', { config: {} }], ['sans Cache Storage', { recordings: { folder: f.dir } }]]) {
    const B = page(f, extra);
    await B.NL.packs.start();
    const R = B.recordings;
    ok(R.fetches.length === 0 && (!R.data || R.data.size === 0) && !R.persistCalls, what + ' : start() a demandé ou gardé quelque chose : ' + JSON.stringify(R.fetches) + ', ' + (R.data ? R.data.size : 0) + ' cache(s), persist() ' + (R.persistCalls || 0) + ' fois');
    ok(online(B) === '0/0' && B.NL.packs.persisted() === null && await B.NL.packs.stored(f.text('rest', 0)) === null, what + ' : count() ' + online(B));
  }
  { /* des paquets gardés, mais le drapeau éteint : stored() ne les rend pas, count() n'a pas de total */
    const A = page(f); await A.NL.packs.start();
    const N = reload(f, A, { config: {} });
    await N.NL.packs.start();
    const got = await N.NL.packs.stored(f.text('rest', 0));
    ok(N.recordings.fetches.length === 0 && N.recordings.persistCalls === 0 && online(N) === '0/0' && got === null,
      'sans drapeau, avec des paquets gardés : ' + online(N) + ', ' + N.recordings.fetches.length + ' demande(s), persist() ' + N.recordings.persistCalls + ' fois, stored() ' + (got ? got.length + ' octet(s)' : got));
  }
  const B = page(f, { recordings: { folder: f.dir } });
  ok(B.ctx.caches === undefined && B.ctx.navigator.storage === undefined, 'la page sans store a Cache Storage');
  ok(await B.NL.recordings.load() === true, 'sans Cache Storage, la table ne vient pas du réseau');
  B.say(f.text('rest', 1)); await flush();
  const el = B.recordings.elements[0], rg = B.recordings.fetches[1];
  ok(el && same(el.plays[0].bytes, f.bytes[f.text('rest', 1)]) && /^bytes=\d+-\d+$/.test(rg.range), 'sans Cache Storage, pas de lecture par plage : ' + JSON.stringify(rg));
  el.start();
  ok(B.NL.recordings.last().source === 'range', 'la source sans Cache Storage : ' + B.NL.recordings.last().source);
});

block('l\'ordre : l\'unité de compose() d\'abord, les paquets sans unité, puis le cours', async () => {
  const f = fixture(['scenarios', 'rest', 'tijd', 'ikengij', 'overleven']);
  const B = page(f);
  const real = B.NL.srs.compose, asked = [];
  B.NL.srs.compose = (...a) => { asked.push(a.join(',')); return real(...a); };
  const c = real('vandaag'), units = Array.from(new Set(c.due.concat(c.fresh).map(i => i.unit)));
  ok(units.join() === 'overleven', 'la séance d\'une page neuve ne vient plus de l\'unité 1 : ' + units.join());
  const written = JSON.stringify([B.store, B.idb]);
  await B.NL.packs.start();
  ok(JSON.stringify([B.store, B.idb]) === written, 'la file écrit dans le stockage de la page : ' + JSON.stringify(B.store));
  ok(JSON.stringify(packUrls(B).map(stem)) === '["overleven","scenarios","rest","ikengij","tijd"]', 'l\'ordre de la file : ' + JSON.stringify(packUrls(B).map(stem)));
  ok(asked.length === 1 && asked[0] === 'vandaag', 'la file n\'a pas demandé compose(\'vandaag\') une fois : ' + JSON.stringify(asked));
  const first = B.recordings.fetches[0];
  ok(first.url === 'audio/index.json' && first.cache === 'no-store' && first.range === null && packUrls(B).every(u => B.recordings.fetches.find(x => x.url === u).cache === 'no-store'), 'l\'index d\'abord, sans cache : ' + JSON.stringify(first) + ', paquets : ' + JSON.stringify(packUrls(B).map(u => B.recordings.fetches.find(x => x.url === u).cache)));
  ok(online(B) === '15/15', 'count() après la file : ' + online(B));
  const keptIndex = await B.recordings.caches.match('audio/index.json');
  ok(keptIndex && JSON.stringify(await keptIndex.json()) === fs.readFileSync(path.join(f.dir, 'index.json'), 'utf8'), 'l\'index n\'est pas gardé tel quel');
  { /* une unité que le cours ne connaît pas passe en dernier, et deux paquets d'une même unité gardent l'ordre de l'index */
    const g = fixture(['tijd', 'scenarios', 'overleven', 'rest', 'ikengij']);
    g.edit('tijd', p => { p.unit = 'nergens'; });
    g.edit('scenarios', p => { p.unit = 'overleven'; });
    const C = page(g);
    await C.NL.packs.start();
    ok(JSON.stringify(packUrls(C).map(stem)) === '["scenarios","overleven","rest","ikengij","tijd"]', 'l\'ordre avec une unité inconnue et une égalité : ' + JSON.stringify(packUrls(C).map(stem)));
  }
});

block('la reprise : un rechargement au milieu de la file ne refait pas les paquets gardés', async () => {
  const f = fixture();
  const A = page(f);
  A.NL.packs.listen(() => { if (A.NL.packs.count().stored >= 6) A.recordings.fail.pack = 'reject'; });
  await A.NL.packs.start();
  ok(online(A) === '6/15' && keptFiles(A).length === 2 && packUrls(A).length === 3, 'la file ne s\'arrête pas à la coupure : ' + online(A) + ', ' + packUrls(A).length + ' demande(s)');
  const B = reload(f, A);
  await B.NL.packs.start();
  ok(JSON.stringify(packUrls(B).map(stem)) === '["rest","ikengij","tijd"]' && online(B) === '15/15', 'la reprise : ' + JSON.stringify(packUrls(B).map(stem)) + ', ' + online(B));
});

block('un index qui change : les paquets qu\'il ne nomme plus sortent, les autres restent', async () => {
  const f = fixture();
  const A = page(f); await A.NL.packs.start();
  const old = f.by.tijd.file;
  f.replace('tijd');
  const B = reload(f, A); await B.NL.packs.start();
  ok(keptFiles(B).length === 5 && keptFiles(B).indexOf('audio/' + old) < 0 && keptFiles(B).indexOf(f.url('tijd')) >= 0, 'après le remplacement : ' + keptFiles(B).join());
  ok(JSON.stringify(packUrls(B)) === JSON.stringify([f.url('tijd')]) && online(B) === '15/15', 'seul le paquet nouveau est demandé : ' + JSON.stringify(packUrls(B)));
  f.remove('rest');
  const C = reload(f, B); await C.NL.packs.start();
  ok(keptFiles(C).length === 4 && packUrls(C).length === 0 && online(C) === '12/12', 'un paquet sorti de l\'index reste gardé : ' + keptFiles(C).length + ', ' + online(C));
  const kept = await C.recordings.caches.match('audio/index.json');
  ok(JSON.stringify(await kept.json()) === fs.readFileSync(path.join(f.dir, 'index.json'), 'utf8'), 'l\'index gardé n\'est pas le nouveau');
});

block('un paquet qui échoue n\'est pas gardé et arrête la file ; « online » la relance', async () => {
  for (const [what, bad, fix] of [['longueur', p => { p.bytes += 1; }, p => { p.bytes -= 1; }],
                                   ['sha256', p => { p.sha256 = '0'.repeat(64); }, null]]) {
    const f = fixture();
    const good = f.by.scenarios.sha256;
    f.edit('scenarios', bad);
    const B = page(f);
    await B.NL.packs.start();
    ok(JSON.stringify(packUrls(B).map(stem)) === '["overleven","scenarios"]' && keptFiles(B).length === 1 && online(B) === '3/15', 'paquet de mauvaise ' + what + ' : ' + JSON.stringify(packUrls(B).map(stem)) + ', ' + online(B));
    f.edit('scenarios', fix || (p => { p.sha256 = good; }));
    B.recordings.online(true); await settle();
    ok(online(B) === '15/15' && packUrls(B).length === 6, 'après « online » (' + what + ') : ' + online(B) + ', ' + packUrls(B).length + ' demande(s)');
  }
  for (const mode of ['404', 'reject']) {
    const f = fixture();
    const B = page(f);
    B.recordings.fail.pack = mode;
    await B.NL.packs.start();
    ok(packUrls(B).length === 1 && online(B) === '0/15', 'paquet ' + mode + ' : ' + packUrls(B).length + ' demande(s), ' + online(B));
    B.recordings.fail.pack = null; B.recordings.online(true); await settle();
    ok(online(B) === '15/15', 'après « online » (' + mode + ') : ' + online(B));
  }
  { /* une file en cours n'est pas doublée par « online », et la requête de chaque paquet part une fois */
    const f = fixture();
    const B = page(f);
    B.recordings.fail.pack = 'hold';
    const done = B.NL.packs.start();
    await flush(); B.recordings.online(true); B.recordings.online(true);
    for (let i = 0; i < 40; i++) { await flush(); B.recordings.release(); }
    await done;
    ok(packUrls(B).length === 5 && B.recordings.fetches.filter(x => x.url === 'audio/index.json').length === 2 && online(B) === '15/15', 'la file en cours est doublée : ' + packUrls(B).length + ' paquet(s), ' + online(B) + ', ' + B.recordings.fetches.filter(x => x.url === 'audio/index.json').length + ' index');
  }
});

block('hors ligne : rien de gardé, la voix de l\'appareil ; paquets gardés, la table et les octets viennent du magasin', async () => {
  const f = fixture();
  const N = page(f);
  N.recordings.online(false);
  await N.NL.packs.start();
  ok(N.recordings.fetches.length === 0 && online(N) === '0/0', 'hors ligne, la file demande au réseau : ' + N.recordings.fetches.length);
  ok(await N.NL.recordings.load() === false, 'hors ligne et sans rien de gardé, la table existe');
  N.say(f.text('rest', 0)); await flush();
  ok(N.heard()[0] === f.text('rest', 0) && N.recordings.elements.length === 0, 'hors ligne et sans paquet, la voix de l\'appareil ne parle pas : ' + JSON.stringify(N.heard()));

  /* La coupure qui finit : « online » relance la file, qui relit la table que le lecteur n'avait pas pu lire. */
  N.recordings.online(true); await settle();
  ok(N.NL.recordings.has(f.text('rest', 0)) && online(N) === '15/15', 'après « online », la table n\'est pas relue : ' + online(N));

  const A = page(f); await A.NL.packs.start();
  A.recordings.data.get('vlaams-audio').delete(f.url('rest'));
  const B = reload(f, A);
  B.recordings.online(false);
  ok(await B.NL.recordings.load() === true, 'hors ligne, la table gardée ne sert pas');
  await B.NL.packs.start();
  ok(online(B) === '12/15', 'hors ligne, count() : ' + online(B));
  const t = f.text('scenarios', 1);
  B.say(t); await flush();
  const el = B.recordings.elements[0];
  ok(el && same(el.plays[0].bytes, f.bytes[t]) && B.recordings.fetches.every(x => x.range === null), 'hors ligne, les octets ne viennent pas du paquet gardé');
  el.start();
  ok(B.NL.recordings.last().source === 'stored', 'la source d\'un paquet gardé : ' + B.NL.recordings.last().source);
  B.say(f.text('rest', 2)); await flush();
  ok(B.heard()[0] === f.text('rest', 2) && B.recordings.elements[0].plays.length === 1, 'hors ligne, un texte dont le paquet manque : ' + JSON.stringify(B.heard()));
  /* La table prise au magasin n'est pas définitive : une fois en ligne, load() redemande le réseau. */
  const C = reload(f, A);
  C.recordings.online(false); await C.NL.recordings.load(); C.recordings.online(true);
  const n0 = C.recordings.fetches.length;
  await C.NL.recordings.load();
  ok(C.recordings.fetches.length === n0 + 1 && C.recordings.fetches[n0].url === 'audio/index.json', 'load() en ligne ne redemande pas l\'index après une table gardée');
  const D = reload(f, A);   // une page où NL.packs n'existe pas : le lecteur seul, comme la page de smoke.js
  D.recordings.online(false); D.NL.packs = undefined;
  ok(await D.NL.recordings.load() === false, 'sans NL.packs, load() hors ligne ne rend pas false');
});

block('le magasin qui échoue : stored() ne rejette jamais, le lecteur passe à la plage', async () => {
  const f = fixture();
  const A = page(f); await A.NL.packs.start();
  const cases = [
    ['stored rejette', B => { B.NL.packs.stored = () => Promise.reject(new Error('x')); }],
    ['stored lève', B => { B.NL.packs.stored = () => { throw new Error('x'); }; }],
    ['le cache ne s\'ouvre pas', B => { B.recordings.caches.open = () => Promise.reject(new Error('x')); }],
    ['stored rend autre chose qu\'octets', B => { B.NL.packs.stored = () => Promise.resolve(undefined); }]
  ];
  for (const [i, [what, sabotage]] of cases.entries()) {
    const B = reload(f, A);
    await B.NL.recordings.load();
    sabotage(B);
    const t = f.text('tijd', i % 3);
    B.say(t); await flush();
    const el = B.recordings.elements[0];
    ok(el && same(el.plays[0].bytes, f.bytes[t]) && B.heard().length === 0, what + ' : le lecteur ne joue pas la plage : ' + JSON.stringify(B.heard()));
    el.start();
    ok(B.NL.recordings.last().source === 'range', what + ' : la source est ' + B.NL.recordings.last().source);
  }
  const B = reload(f, A);
  await B.NL.packs.start();
  B.recordings.caches.open = () => Promise.reject(new Error('x'));
  ok(await B.NL.packs.stored(f.text('ikengij', 2)) === null, 'stored() rejette quand le cache ne s\'ouvre pas');
  B.recordings.caches.open = (n) => A.recordings.caches.open(n);
  const bytes = await B.NL.packs.stored(f.text('ikengij', 2));
  ok(same(bytes, f.bytes[f.text('ikengij', 2)]) && await B.NL.packs.stored('niet in de tabel') === null && await B.NL.packs.stored(f.text('ikengij', 2).slice(0, -1)) === null, 'stored() rend les octets du texte, null pour un texte absent ou qui n\'est que le début d\'un autre');
  A.recordings.data.get('vlaams-audio').set(f.url('ikengij'), B.ctx.Response(Buffer.alloc(5)));
  ok(await B.NL.packs.stored(f.text('ikengij', 2)) === null, 'un paquet gardé tronqué donne des octets');
});

block('persist() : une seule fois par chargement, et seulement si le navigateur ne garde pas déjà', async () => {
  const cases = [['accordé', {}, 1, true], ['déjà gardé', { persisted: true }, 0, true], ['refusé', { persist: false }, 1, false],
    ['échoue', { persist: 'reject' }, 1, false], ['sans l\'API', { storage: false }, 0, null]];
  for (const [what, cfg, calls, value] of cases) {
    const f = fixture();
    const B = page(f, { recordings: { folder: f.dir, store: cfg } });
    await B.NL.packs.start(); await B.NL.packs.start(); B.recordings.online(true); await settle();
    ok(B.recordings.persistCalls === calls && B.NL.packs.persisted() === value, 'persist() ' + what + ' : ' + B.recordings.persistCalls + ' appel(s), persisted() ' + B.NL.packs.persisted());
    ok(online(B) === '15/15', 'persist() ' + what + ' : la file ne va pas à son terme : ' + online(B));
  }
});

block('les autres caches : les entrées audio/ en sortent après chaque paquet, le reste y reste', async () => {
  const f = fixture();
  const B = page(f);
  const seed = async (cache, url) => (await B.recordings.caches.open(cache)).put(url, B.ctx.Response('x'));
  await seed('vlaams-v2', 'https://vlaams.example/audio/vieux.pack'); await seed('vlaams-v2', 'https://vlaams.example/index.html');
  await seed('vlaams-v3', 'audio/index.json'); await seed('vlaams-v3', 'index.html');
  let seen = null;   // les autres caches, vus par l'écouteur dès que le premier paquet est gardé
  const off = B.NL.packs.listen(() => { if (seen === null && B.NL.packs.count().stored >= 3) { seen = Array.from(B.recordings.data.get('vlaams-v2').keys()).join(); B.recordings.fail.pack = 'hold'; off(); } });
  const done = B.NL.packs.start();
  await settle();
  ok(seen === 'index.html', 'l\'écouteur est appelé avant que les autres caches soient nettoyés : ' + seen);
  const keys = async n => (await (await B.recordings.caches.open(n)).keys()).map(k => k.url).join();
  ok(await keys('vlaams-v2') === 'index.html' && await keys('vlaams-v3') === 'index.html', 'après le premier paquet : ' + await keys('vlaams-v2') + ' | ' + await keys('vlaams-v3'));
  ok(keptFiles(B).length === 1, 'la file n\'attend pas le deuxième paquet : ' + keptFiles(B).length);
  B.recordings.fail.pack = null; B.recordings.release(); await done;
  ok(online(B) === '15/15' && Array.from(await B.recordings.caches.keys()).sort().join() === 'vlaams-audio,vlaams-v2,vlaams-v3', 'à la fin : ' + online(B));
});

block('listen() : sans argument, après la table, chaque paquet et persist() ; son retour l\'arrête ; start() attend persist()', async () => {
  const f = fixture();
  { /* persist() seul : hors ligne, rien de gardé, la file n'a rien d'autre à dire */
    const N = page(f), seen = [];
    N.recordings.online(false);
    N.NL.packs.listen((...a) => seen.push([a.length, N.NL.packs.persisted()]));
    await N.NL.packs.start();
    ok(JSON.stringify(seen) === '[[0,true]]', 'listen() après persist() : ' + JSON.stringify(seen));
  }
  { /* la table lue puis la table du réseau, l'ancien paquet déjà jeté, puis le paquet gardé */
    const A = page(f); await A.NL.packs.start();
    f.replace('tijd');
    const B = reload(f, A, { recordings: { folder: f.dir, store: { data: A.recordings.data, storage: false } } }), seen = [];
    B.NL.packs.listen(() => seen.push(online(B) + ':' + keptFiles(B).length));
    await B.NL.packs.start();
    ok(JSON.stringify(seen) === '["15/15:5","12/15:4","15/15:5"]', 'listen() après la table, puis le paquet : ' + JSON.stringify(seen));
  }
  { /* le retour de listen() l'arrête */
    const C = page(f); let n = 0;
    const off = C.NL.packs.listen(() => { n++; });
    await C.NL.packs.start();
    const n1 = n; off();
    await C.NL.packs.start();
    ok(n1 > 0 && n === n1, 'listen() après son arrêt : ' + n1 + ' puis ' + n);
  }
  { /* start() ne rend la main qu'une fois persist() répondu */
    const P = page(f);
    let release = null, finished = false;
    P.ctx.navigator.storage.persist = () => new Promise(r => { release = r; });
    const done = P.NL.packs.start().then(() => { finished = true; });
    await settle();
    ok(release !== null && !finished && P.NL.packs.persisted() === false, 'start() rend avant que persist() ait répondu : ' + finished);
    release(true); await done;
    ok(finished && P.NL.packs.persisted() === true && online(P) === '15/15', 'start() après persist() : ' + P.NL.packs.persisted() + ', ' + online(P));
  }
});

block('index() : celle de la mémoire une fois connue, sinon la gardée, sinon null', async () => {
  const f = fixture();
  const A = page(f);
  ok(await A.NL.packs.index() === null && A.NL.packs.persisted() === null, 'index() avant tout : ' + JSON.stringify(await A.NL.packs.index()));
  await A.NL.packs.start();
  const kept = A.recordings.data.get('vlaams-audio'), saved = kept.get('audio/index.json');
  kept.delete('audio/index.json');
  const m = await A.NL.packs.index();
  ok(m && m.packs.length === 5 && same(await A.NL.packs.stored(f.text('rest', 0)), f.bytes[f.text('rest', 0)]), 'index() ne rend pas la table connue quand le cache ne la tient plus');
  const B = reload(f, A);
  ok(await B.NL.packs.index() === null && await B.NL.packs.stored(f.text('rest', 0)) === null && online(B) === '0/0', 'index() sans table gardée : ' + JSON.stringify(await B.NL.packs.index()));
  kept.set('audio/index.json', B.ctx.Response('{"version":2}'));
  ok(await reload(f, A).NL.packs.index() === null, 'index() rend une table qui n\'est pas une table');
  kept.set('audio/index.json', saved);
  const C = reload(f, A);
  const k = await C.NL.packs.index();
  ok(k && k.packs.length === 5 && online(C) === '0/0' && same(await C.NL.packs.stored(f.text('rest', 0)), f.bytes[f.text('rest', 0)]), 'index() ne rend pas la table gardée : ' + JSON.stringify(k));
});

block('sans crypto.subtle : la longueur seule est vérifiée', async () => {
  const f = fixture();
  f.edit('scenarios', p => { p.sha256 = '0'.repeat(64); });
  f.edit('rest', p => { p.bytes += 1; });
  const B = page(f, { recordings: { folder: f.dir, store: { crypto: false } } });
  ok(B.ctx.crypto === undefined, 'la page a crypto.subtle malgré crypto: false');
  await B.NL.packs.start();
  ok(JSON.stringify(packUrls(B).map(stem)) === '["overleven","scenarios","rest"]' && online(B) === '6/15', 'sans crypto.subtle : ' + JSON.stringify(packUrls(B).map(stem)) + ', ' + online(B));
});

block('la page entière : app.js lit la table et lance la file, et sans drapeau rien ne part', async () => {
  const f = fixture();
  const B = page(f, { skip: [] });
  await settle();
  ok(B.recordings.fetches.some(x => x.url === 'audio/index.json') && online(B) === '15/15' && packUrls(B).length === 5, 'la page démarrée : ' + packUrls(B).length + ' paquet(s), ' + online(B));
  const N = page(f, { skip: [], config: {} });
  await settle();
  ok(N.recordings.fetches.length === 0 && N.recordings.data.size === 0 && N.recordings.persistCalls === 0, 'sans drapeau, la page demande ou garde : ' + N.recordings.fetches.length);
});

block('les doubles : ce que les tâches 7 et 9 lisent', async () => {
  const B = page(fixture());
  const caches = B.ctx.caches, c = await caches.open('a');
  await c.put('x/y', B.ctx.Response('abc', { headers: { 'Content-Type': 'text/plain' } }));
  const r = await c.match('https://vlaams.example/x/y');
  ok(r.status === 200 && r.ok && r.headers.get('content-type') === 'text/plain' && await r.text() === 'abc' && await (await c.match('x/y')).text() === 'abc', 'cache.match');
  ok(JSON.stringify(await c.keys()) === '[{"url":"x/y"}]' && JSON.stringify(await caches.keys()) === '["a"]' && await caches.has('a') && !await caches.has('b'), 'keys, has');
  let refused = null;
  await c.put('z', B.ctx.Response('', { status: 206 })).catch(e => { refused = e; });
  ok(refused && refused.name === 'TypeError' && await c.match('z') === undefined, 'cache.put d\'un 206');
  ok(await c.delete('x/y') === true && await c.delete('x/y') === false && await caches.delete('a') === true && await caches.delete('a') === false, 'delete');
  const h = await B.ctx.crypto.subtle.digest('SHA-256', new Uint8Array([97, 98, 99]));
  ok(Buffer.from(h).toString('hex') === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', 'crypto.subtle.digest');
  const heard = [];
  B.listeners.offline = (B.listeners.offline || []).concat(() => heard.push('offline'));
  B.recordings.online(false);
  let err = null;
  await B.ctx.fetch('audio/index.json', { cache: 'no-store' }).catch(e => { err = e; });
  ok(B.ctx.navigator.onLine === false && heard[0] === 'offline' && err && err.name === 'TypeError' && B.recordings.fetches.length === 1 && B.recordings.fetches[0].url === 'audio/index.json', 'online(false)');
  B.recordings.online(true);
  ok(B.ctx.navigator.onLine === true && (await B.ctx.fetch('audio/index.json')).status === 200, 'online(true)');
  ok(await B.ctx.navigator.storage.persisted() === false && await B.ctx.navigator.storage.persist() === true && await B.ctx.navigator.storage.persisted() === true && B.recordings.persistCalls === 1, 'navigator.storage');
});

block('sw.js : vlaams-v3, rien sous audio/, vlaams-audio gardé', async () => {
  let B;
  B = browser.open({ root: ROOT, files: ['sw.js'], worker: { network: u => B.worker.response('réseau ' + u) } });
  const W = B.worker, caches = W.caches;
  const names = async () => (await caches.keys()).sort().join();
  const keys = async n => (await (await caches.open(n)).keys()).map(k => k.url).sort().join();
  await W.fire('install');
  ok(await names() === 'vlaams-v3' && await keys('vlaams-v3') === ',icons/icon.svg,index.html,manifest.webmanifest', 'install : ' + await names() + ' | ' + await keys('vlaams-v3'));
  /* Un appareil qui passe de vlaams-v2 : un ancien cache avec des entrées audio/, et les paquets gardés. */
  const put = async (n, url) => (await caches.open(n)).put(url, W.response('x'));
  await put('vlaams-v2', 'https://vlaams.example/audio/vieux.pack'); await put('vlaams-v2', 'https://vlaams.example/index.html');
  await put('vlaams-audio', 'audio/a.pack'); await put('vlaams-audio', 'audio/index.json');
  await W.fire('activate');
  ok(await names() === 'vlaams-audio,vlaams-v3', 'activate : ' + await names());
  ok(await keys('vlaams-audio') === 'audio/a.pack,audio/index.json' && await caches.match('audio/vieux.pack') === undefined, 'activate : les paquets gardés ou les entrées audio/ d\'un ancien cache');
  /* Rien sous audio/ : le navigateur va seul au réseau (la plage lui revient), et rien n'est gardé. */
  const before = W.requests.length, sizes = async () => (await keys('vlaams-v3')) + '|' + (await keys('vlaams-audio'));
  const was = await sizes();
  for (const url of ['https://vlaams.example/audio/a.pack', 'https://vlaams.example/audio/index.json', 'https://vlaams.example/media/audio/b.pack']) {
    const out = await W.fire('fetch', { request: { url, method: 'GET', headers: { Range: 'bytes=0-9' } } });
    ok(out.answered === false && out.response === null, 'le worker répond sous audio/ : ' + url);
  }
  await settle();
  ok(W.requests.length === before && await sizes() === was, 'le worker demande ou garde sous audio/ : ' + (W.requests.length - before) + ' demande(s)');
  /* Le reste ne change pas : le réseau d'abord, la copie dans vlaams-v3. */
  for (const url of ['https://vlaams.example/app.webmanifest', 'https://vlaams.example/radio/x', 'https://vlaams.example/audioplayer/x', 'https://vlaams.example/xaudio/x']) {
    const out = await W.fire('fetch', { request: { url, method: 'GET' } });
    ok(out.answered === true && out.response.status === 200, 'le worker ne répond pas hors audio/ : ' + url);
  }
  await settle();
  ok(await keys('vlaams-audio') === 'audio/a.pack,audio/index.json' && (await keys('vlaams-v3')).indexOf('app.webmanifest') >= 0, 'une copie est allée ailleurs que vlaams-v3');
  ok(W.requests.slice(before).join() === ['app.webmanifest', 'radio/x', 'audioplayer/x', 'xaudio/x'].map(p => 'https://vlaams.example/' + p).join(), 'ce que le worker a demandé au réseau : ' + W.requests.slice(before).join());
  { /* sans réseau donné, toute demande du worker échoue ; fire() attend les waitUntil, et rend answered et response */
    const D = browser.open({ root: ROOT, files: ['sw.js'], worker: true });
    const failed = await D.worker.fire('install').then(() => null, e => e && e.name);
    ok(failed === 'TypeError' && D.worker.requests.length > 0, 'le réseau du worker par défaut : ' + failed + ', ' + D.worker.requests.length + ' demande(s)');
    let release = null, finished = false;
    D.listeners.lent = [e => e.waitUntil(new Promise(r => { release = r; }))];
    D.listeners.reponse = [e => e.respondWith(Promise.resolve('oui'))];
    const slow = D.worker.fire('lent').then(x => { finished = true; return x; });
    await settle();
    ok(release !== null && !finished, 'fire() ne rend pas la main avant waitUntil');
    release(); const out = await slow;
    ok(out.answered === false && out.response === null, 'fire() sans respondWith : ' + JSON.stringify(out));
    const ans = await D.worker.fire('reponse');
    ok(ans.answered === true && ans.response === 'oui', 'fire() avec respondWith : ' + JSON.stringify(ans));
  }
});

(async () => {
  process.exitCode = 1;   // un bloc qui ne finit jamais ne doit pas passer : le code ne tombe à 0 qu'à la fin
  for (const b of blocks) {
    console.log(b.name);
    try { await b.fn(); } catch (e) { ok(false, b.name + ' : ' + String(e && e.stack || e).split(String.fromCharCode(10)).slice(0, 2).join(' ')); }
  }
  console.log('\n' + (fails ? fails + ' ÉCHEC(S) sur ' + checks : 'TOUT PASSE : ' + checks + ' vérifications'));
  dirs.forEach(d => fs.rmSync(d, { recursive: true, force: true }));
  process.exitCode = fails ? 1 : 0;
})();
