/* Synchronisation : deux appareils, un faux Supabase partagé.
   Ce qui est vérifié : l'adoption d'une progression anonyme, le passage d'un
   appareil à l'autre, la révision la plus récente qui gagne, la fusion des
   réglages, la boîte d'envoi qui survit à une panne réseau, l'effacement quand un
   autre compte se connecte, et l'inertie totale sans configuration. */
const browser = require('./lib/browser');
const { text, count } = require('./lib/langs');
const { dueReviews } = require('./lib/seed');
const ROOT = process.argv[2];

let fails = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { console.log('  FAIL: ' + m); fails++; } };
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------------- faux serveur ---------------- */
const { fakeSupabase, KEYS, keyOf, clone } = require('./lib/supabase');
const { server, fakeLib, rowsFor } = fakeSupabase();

/* ---------------- un appareil ---------------- */
/* config : false pour un appareil sans serveur ; store : le stockage d'un appareil, pour le
   recharger ; idb : true pour un IndexedDB neuf, ou le `idb` d'un appareil pour le recharger ;
   whole : la page entière (voir plus bas). */
function device(name, { config = true, store, idb, whole } = {}) {
  const dev = { name, store: store || {} };
  /* Des minuteurs réels : la boîte d'envoi se vide après un délai, et c'est ce
     délai que le test attend. app.js est laissé de côté, et boot() démarre ; sur la page
     entière (whole), app.js tourne et démarre seul, et les champs que lit l'écran se
     remplissent dans dev.fields. */
  const B = browser.open({
    root: ROOT, timers: 'real', skip: whole ? [] : [browser.APP], byId: whole ? 'stub' : null,
    store: dev.store, idb: idb || null, ua: 'Mozilla/5.0 Chrome/120',
    config: config ? { supabaseUrl: 'https://example.supabase.co', supabaseAnonKey: 'anon' } : null,
    supabase: config ? fakeLib(dev) : null
  });
  const ctx = B.ctx, root = B.app;
  dev.ctx = ctx; dev.NL = B.NL; dev.root = root; dev.idb = B.idb; dev.fields = B.fields;
  dev.boot = async () => {
    await dev.NL.state.open(); dev.NL.content.refresh();
    dev.NL.ui.bind(root);
    return dev.NL.sync.init();
  };
  dev.signIn = async email => {
    await dev.NL.sync.signIn(email);
    const r = await dev.NL.sync.verifyCode(email, '123456');
    await wait(5);
    return r;
  };
  dev.offline = v => { ctx.navigator.onLine = !v; (B.listeners[v ? 'offline' : 'online'] || []).forEach(f => f()); };
  dev.tap = B.tap;
  dev.fire = type => (B.listeners[type] || []).forEach(f => f());
  /* Un rechargement demandé par la page : compté, pas fait. */
  dev.reloads = 0;
  ctx.location.reload = () => { dev.reloads++; };
  return dev;
}

/* Ce qui attend d'être envoyé, tel que sync.js le compte (#218) ; sans unsent(), rien. */
const left = dev => (dev.NL.sync.unsent ? dev.NL.sync.unsent() : { n: null, any: null });

/* La prochaine requête de l'appareil sur une table reste en route jusqu'à ce que le test la laisse
   arriver. kind 'upsert' : un envoi, qui part à release() tel quel, ou échoue à fail() ; sans l'un ni
   l'autre, il ne répond jamais, comme pour une page fermée avant la réponse. kind 'answer' : un envoi,
   fait tout de suite, avec la session du moment, dont la réponse n'arrive qu'à release(). kind 'read' :
   une lecture, ou un effacement, faite tout de suite, avec la session du moment, et rendue à release().
   kind 'late' : la même, qui n'atteint le serveur qu'à release(). */
function hold(dev, table, kind) {
  const from = dev.client.from, h = { started: false, release: null, fail: null };
  dev.client.from = t => {
    const q = from(t);
    if (t !== table || h.started) return q;
    if (kind === 'upsert') {
      const up = q.upsert;
      q.upsert = (rows, o) => {
        h.started = true;
        return new Promise(res => { h.release = () => res(up(rows, o)); h.fail = () => res({ error: { message: 'network down' } }); });
      };
    } else if (kind === 'answer') {
      const up = q.upsert;
      q.upsert = (rows, o) => {
        h.started = true;
        const answer = up(rows, o);
        return new Promise(res => { h.release = () => res(answer); });
      };
    } else if (kind === 'late') {
      const then = q.then;
      q.then = (res, rej) => {
        h.started = true;
        return new Promise(r => { h.release = () => r(then.call(q, x => x)); }).then(res, rej);
      };
    } else {
      const then = q.then;
      q.then = (res, rej) => {
        h.started = true;
        const answer = then.call(q, x => x);
        return new Promise(r => { h.release = () => r(answer); }).then(res, rej);
      };
    }
    return q;
  };
  return h;
}

/* Ce que l'appareil demande au serveur à partir de maintenant : n, ses requêtes ; up, ses envois par table. */
function watch(dev) {
  const from = dev.client.from, w = { n: 0, up: {} };
  dev.client.from = t => {
    const q = from(t), up = q.upsert;
    w.n++;
    q.upsert = (rows, o) => { w.up[t] = (w.up[t] || 0) + 1; return up(rows, o); };
    return q;
  };
  return w;
}

/* La page entière : un appareil configuré où app.js tourne et le démarre seul, sans boot().
   Les champs que l'écran compte lit se remplissent dans dev.fields. */
const page = name => device(name, { whole: true });

const items = NL => NL.content.allItems();
/* Le texte qu'un appareil montre, balises retirées. */
const shown = dev => text(dev.root.innerHTML);

(async () => {
  console.log('SANS CONFIGURATION');
  {
    const d = device('local', { config: false });
    const user = await d.boot();
    ok(d.NL.sync.enabled === false, 'sync should be off without config');
    ok(user === null, 'init should resolve null without config');
    d.NL.srs.grade(items(d.NL)[0], true, { ex: 'pick' });
    await wait(10);
    ok(!d.store['vlaams/outbox'], 'an outbox was written with sync off');
    ok(d.NL.sync.status().state === 'off', 'status should read off');
    const r = await d.NL.sync.signIn('a@b.c');
    ok(r.error === 'off', 'signIn should refuse when off');
    console.log('  inerte : aucun envoi, aucune boîte');
  }

  console.log('\nAPPAREIL A — progression anonyme puis connexion');
  const A = device('A');
  ok(await A.boot() === null, 'A should start signed out');
  const its = items(A.NL);
  its.slice(0, 12).forEach((it, i) => A.NL.srs.grade(it, i % 3 !== 0, { ex: 'type' }));
  A.NL.state.setMeta({ xp: 120, theme: 'dark' });
  const word = A.NL.state.addCustom({ nl: 'de goesting', fr: 'l’envie' });
  ok(A.NL.sync.status().pending > 0, 'writes before sign-in should still be queued');
  ok(server.requests === 0, 'nothing should reach the server while signed out');

  const res = await A.signIn('learner@example.com');
  ok(!res.error, 'code sign-in failed: ' + res.error);
  const uid = A.NL.sync.user && A.NL.sync.user.id;
  ok(!!uid, 'A has no user after verifyCode');
  ok(A.store['vlaams/owner'] === uid, 'owner not recorded');
  ok(A.redirect === 'https://vlaams.example/', 'magic link should come back to the app: ' + A.redirect);
  ok(rowsFor('srs_records', uid).length === 12, 'expected 12 records on the server, got ' + rowsFor('srs_records', uid).length);
  ok(rowsFor('custom_words', uid).length === 1, 'custom word not pushed');
  ok(rowsFor('review_log', uid).length === 12, 'review log not pushed: ' + rowsFor('review_log', uid).length);
  const sm = rowsFor('user_meta', uid)[0];
  ok(sm && sm.data.xp === 120 && sm.data.theme === 'dark', 'meta not pushed');
  ok(A.NL.sync.status().pending === 0, 'outbox should be empty after adoption');
  ok(A.NL.sync.status().state === 'idle', 'state should be idle, is ' + A.NL.sync.status().state);
  console.log('  adoptée : 12 fiches, 1 mot, 12 lignes de journal, réglages');

  const bad = await A.NL.sync.verifyCode('learner@example.com', '000000');
  ok(!!bad.error, 'a wrong code must fail');

  console.log('\nAPPAREIL B — même compte, appareil vierge');
  const B = device('B');
  await B.boot();
  await B.signIn('learner@example.com');
  ok(B.NL.sync.user.id === uid, 'B signed into another account');
  ok(B.NL.state.seenCount() === 12, 'B should have pulled 12 records, has ' + B.NL.state.seenCount());
  ok(B.NL.state.meta().xp === 120, 'B xp not pulled');
  ok(B.NL.state.customs().some(c => c.nl === 'de goesting'), 'B custom word not pulled');
  ok(B.NL.state.logs().length === 12, 'B log not pulled: ' + B.NL.state.logs().length);
  const recA = A.NL.state.rec(its[1].id), recB = B.NL.state.rec(its[1].id);
  ok(recB && recA.stage === recB.stage && recA.due === recB.due, 'record content differs between devices');
  console.log('  B voit tout : ' + B.NL.state.seenCount() + ' fiches, xp ' + B.NL.state.meta().xp);

  console.log('\nLA PLUS RÉCENTE GAGNE');
  await wait(3);
  B.NL.srs.grade(its[1], true, { ex: 'cloze' });
  await B.NL.sync.flush();
  const bStage = B.NL.state.rec(its[1].id).stage;
  A.NL.state.setMeta({ xp: 130 });           // A écrit ses réglages, pas cette fiche
  await A.NL.sync.pull();
  ok(A.NL.state.rec(its[1].id).stage === bStage, 'A did not take the newer record from B');
  ok(A.NL.state.meta().xp === 130, 'A lost its own newer xp in the merge');

  /* Conflit : les deux modifient la même fiche hors ligne ; la plus tardive gagne partout. */
  A.offline(true); B.offline(true);
  A.NL.srs.grade(its[2], false, { ex: 'type' });
  await wait(5);
  B.NL.srs.grade(its[2], true, { ex: 'type' });
  const winner = B.NL.state.rec(its[2].id).stage;
  ok(A.NL.sync.status().state === 'offline', 'A should report offline');
  B.offline(false); await B.NL.sync.flush();
  A.offline(false); await A.NL.sync.flush(); await A.NL.sync.pull();
  await B.NL.sync.pull();
  ok(server.tables.srs_records.get(uid + '|' + its[2].id).data.stage === winner, 'server kept the older edit');
  ok(A.NL.state.rec(its[2].id).stage === winner, 'A kept its older edit after pull');
  ok(B.NL.state.rec(its[2].id).stage === winner, 'B lost its newer edit');
  console.log('  conflit hors ligne résolu pour la révision la plus tardive');

  /* Réglages : A, hors ligne, gagne de l'XP pendant que B change le thème. */
  A.offline(true);
  A.NL.state.setMeta({ xp: A.NL.state.meta().xp + 5 });
  await wait(3);
  B.NL.state.setMeta({ xp: 500, theme: 'light' });
  await B.NL.sync.flush();
  A.offline(false); await A.NL.sync.flush();
  const srvMeta = rowsFor('user_meta', uid)[0].data;
  ok(srvMeta.xp === 500 && srvMeta.theme === 'light', 'offline meta push clobbered newer settings: ' + srvMeta.xp + ' ' + srvMeta.theme);
  ok(A.NL.state.meta().theme === 'light', 'A did not take the newer theme when pushing');

  console.log('\nFUSION DES RÉGLAGES');
  const M = A.NL.sync.mergeMeta;
  const m1 = M({ xp: 10, streak: 3, best: 3, lastDay: '2026-09-16', theme: 'dark', updatedAt: 5, scenariosDone: ['a'], progress: { reached: 0, scenariosDone: ['a'], listenDone: [] }, doneDay: '2026-09-17', doneToday: 4, placed: true },
               { xp: 40, streak: 1, best: 2, lastDay: '2026-09-17', theme: 'light', updatedAt: 9, scenariosDone: ['b'], progress: { reached: 0, scenariosDone: ['b'], listenDone: [] }, doneDay: '2026-09-17', doneToday: 7, placed: false });
  ok(m1.xp === 40, 'xp should take the max');
  ok(m1.streak === 1 && m1.lastDay === '2026-09-17', 'streak should follow the latest day');
  ok(m1.best === 3, 'best should never drop');
  ok(m1.theme === 'light', 'newer setting should win');
  ok(m1.scenariosDone.length === 2, 'done lists should union');
  ok(m1.doneToday === 7, 'same-day counter should take the max');
  ok(m1.placed === true, 'placement should never be undone');
  /* Remise à zéro : ce qui relève de la progression suit le côté qui la porte,
     même si l'autre appareil a été modifié plus tard. */
  const m4 = M({ resetAt: 500, reached: 0, scenariosDone: [], progress: { reached: 0, scenariosDone: [], listenDone: [] }, xp: 9, updatedAt: 500 },
               { resetAt: 0, reached: 3, scenariosDone: ['a', 'b'], progress: { reached: 3, scenariosDone: ['a', 'b'], listenDone: [] }, xp: 4, updatedAt: 900 });
  ok(m4.reached === 0 && m4.scenariosDone.length === 0, 'a stale device gave back what the reset erased: ' + JSON.stringify([m4.reached, m4.scenariosDone]));
  ok(m4.resetAt === 500 && m4.xp === 9, 'the reset stamp or the score was lost in the merge');
  /* Le robot de sauvegarde écrit lastBackup sans toucher à updated_at : la
     fusion doit le garder même quand l'autre côté est « plus récent ». */
  const m3 = M({ xp: 5, updatedAt: 50 }, { xp: 4, lastBackup: 4242, updatedAt: 10 });
  ok(m3.lastBackup === 4242, 'merge dropped the backup stamp written by the robot');
  /* …et quand l'appareil porte déjà une date à lui : le robot ne touche pas à
     updatedAt, les deux côtés sont à égalité et c'est la date qui doit trancher. */
  const m5 = M({ xp: 5, lastBackup: 1000, updatedAt: 50 }, { xp: 5, lastBackup: 4242, updatedAt: 50 });
  ok(m5.lastBackup === 4242, 'a device kept its older backup date over the robot\'s: ' + m5.lastBackup);

  /* Ce que fait le robot chaque matin, puis une séance sur un appareil qui a déjà
     vu une sauvegarde : l'écran Réglages doit montrer la dernière, et l'envoi ne
     doit pas rendre au serveur la date d'avant. */
  {
    const robot = when => {
      const row = rowsFor('user_meta', uid)[0];
      row.data = Object.assign({}, row.data, { lastBackup: when });
    };
    const first = Date.now() - 2 * 86400000, second = Date.now() - 3600000;
    robot(first);
    await A.NL.sync.pull();
    ok(A.NL.state.meta().lastBackup === first, 'the fixture is wrong: A did not take its first backup date');
    robot(second);
    await A.NL.sync.pull();
    ok(A.NL.state.meta().lastBackup === second, 'A shows the backup before last: ' + new Date(A.NL.state.meta().lastBackup).toISOString());
    A.NL.state.setMeta({ xp: A.NL.state.meta().xp + 1 });
    await A.NL.sync.flush();
    const back = rowsFor('user_meta', uid)[0].data.lastBackup;
    ok(back === second, 'A gave the server back an older backup date: ' + new Date(back).toISOString());
  }

  const m2 = M({ doneDay: '2026-09-18', doneToday: 2, updatedAt: 1 }, { doneDay: '2026-09-17', doneToday: 50, updatedAt: 9 });
  ok(m2.doneDay === '2026-09-18' && m2.doneToday === 2, 'a later day should reset the counter');

  console.log('\nPANNE RÉSEAU — la boîte survit');
  server.down = true;
  its.slice(20, 25).forEach(it => A.NL.srs.grade(it, true, { ex: 'pick' }));
  await A.NL.sync.flush();
  ok(A.NL.sync.status().state === 'error', 'failed flush should show error');
  ok(A.NL.sync.status().pending >= 10, 'outbox lost writes on failure: ' + A.NL.sync.status().pending);
  const persisted = JSON.parse(A.store['vlaams/outbox']);
  ok(Object.keys(persisted.recs).length === 5, 'outbox not persisted to storage');
  /* Un rechargement de page pendant la panne : la boîte doit se relire. */
  const A2 = device('A2', { store: JSON.parse(JSON.stringify(A.store)) });
  ok(A2.NL.sync.status().pending === A.NL.sync.status().pending, 'outbox not reloaded after a page reload: ' + A2.NL.sync.status().pending);
  server.down = false;
  await A.NL.sync.flush();
  ok(A.NL.sync.status().pending === 0, 'outbox not drained after recovery');
  ok(rowsFor('srs_records', uid).length === 17, 'expected 17 records after recovery, got ' + rowsFor('srs_records', uid).length);
  console.log('  5 fiches gardées pendant la panne, envoyées au retour');

  console.log('\nMOT SUPPRIMÉ');
  A.NL.state.delCustom(word.id);
  await A.NL.sync.flush();
  await B.NL.sync.pull();
  ok(!B.NL.state.customs().some(c => c.id === word.id), 'deletion did not reach B');

  console.log('\nDÉCONNEXION ET AUTRE COMPTE');
  await B.NL.sync.signOut();
  ok(B.NL.state.seenCount() === 0, 'sign-out should wipe the device');
  ok(!B.store['vlaams/owner'], 'owner should be cleared');
  ok(B.NL.sync.user === null, 'user should be null after sign-out');
  await B.signIn('other@example.com');
  ok(B.NL.state.seenCount() === 0, 'second account saw the first account\'s records');
  ok(rowsFor('srs_records', B.NL.sync.user.id).length === 0, 'second account inherited rows');

  /* Appareil déjà rattaché à un compte, puis un autre se connecte sans passer par la déconnexion. */
  const C = device('C');
  await C.boot();
  await C.signIn('learner@example.com');
  ok(C.NL.state.seenCount() === 17, 'C should have 17 records');
  await wait(450);                            // la sauvegarde locale est différée
  delete C.store['sb-session'];
  const C2 = device('C2', { store: C.store });
  await C2.boot();
  ok(C2.NL.state.seenCount() === 17, 'C2 should reload local data');
  await C2.signIn('third@example.com');
  ok(C2.NL.state.seenCount() === 0, 'switching account must wipe the previous learner');
  ok(rowsFor('srs_records', C2.NL.sync.user.id).length === 0, 'previous learner leaked into the third account');
  ok(rowsFor('srs_records', uid).length === 17, 'first account lost rows');
  console.log('  aucun mélange entre comptes');

  console.log('\nREMISE À ZÉRO');
  {
    /* Deux appareils connectés au même compte, tous deux avec de la progression. */
    const R1 = device('R1'), R2 = device('R2');
    await R1.boot(); await R1.signIn('reset@example.com');
    const rid = R1.NL.sync.user.id, ri = items(R1.NL);
    ri.slice(0, 10).forEach(it => R1.NL.srs.grade(it, true, { ex: 'type' }));
    R1.NL.state.setMeta({ xp: 77, theme: 'dark', reached: 2, scenariosDone: ['bakker', 'dokter'] });
    R1.NL.state.addCustom({ nl: 'de koffiekoek', fr: 'la viennoiserie' });
    await R1.NL.sync.flush();
    await R2.boot(); await R2.signIn('reset@example.com');
    ok(R2.NL.state.seenCount() === 10 && rowsFor('srs_records', rid).length === 10, 'the fixture is wrong: both devices should hold 10 records');

    /* R2, hors ligne, répond encore à un élément : la réponse attend dans sa boîte. */
    R2.offline(true);
    R2.NL.srs.grade(ri[0], true, { ex: 'type' });
    await wait(5);

    R1.NL.state.resetProgress();
    await R1.NL.sync.flush();
    ok(R1.NL.state.seenCount() === 0 && R1.NL.state.logs().length === 0, 'the reset left progress on the device that asked for it');
    ok(rowsFor('srs_records', rid).length === 0, 'the reset left ' + rowsFor('srs_records', rid).length + ' records on the server');
    ok(rowsFor('review_log', rid).length === 0, 'the reset left the answer history on the server');
    ok(R1.NL.state.meta().xp === 77 && R1.NL.state.meta().theme === 'dark', 'the reset took the score or the settings with it');
    ok(R1.NL.state.customs().length === 1 && rowsFor('custom_words', rid).length === 1, 'the reset took the learner’s own words with it');
    ok(R1.NL.state.meta().reached === 0, 'the frontier survived the reset');
    ok(R1.NL.state.meta().scenariosDone.length === 0, 'after the reset the device still claims ' + R1.NL.state.meta().scenariosDone.length + ' conversations done');
    ok(rowsFor('user_meta', rid)[0].data.scenariosDone.length === 0, 'after the reset the server still lists conversations as done');

    /* La synchro suivante ne doit rien rendre. */
    await R1.NL.sync.pull();
    ok(R1.NL.state.seenCount() === 0, 'the next synchronisation restored ' + R1.NL.state.seenCount() + ' deleted records');

    /* R2 revient en ligne avec sa copie périmée et une réponse en attente. */
    R2.offline(false);
    await R2.NL.sync.flush();
    ok(rowsFor('srs_records', rid).length === 0, 'a stale device pushed ' + rowsFor('srs_records', rid).length + ' deleted record(s) back to the server');
    await R2.NL.sync.pull();
    ok(R2.NL.state.seenCount() === 0, 'the second device still shows ' + R2.NL.state.seenCount() + ' records after the reset');
    ok(R2.NL.state.meta().reached === 0, 'the second device kept its frontier');
    ok(R2.NL.state.meta().scenariosDone.length === 0, 'the second device still claims ' + R2.NL.state.meta().scenariosDone.length + ' conversations done');
    ok(R2.NL.state.meta().xp === 77 && R2.NL.state.customs().length === 1, 'the second device lost the score or the own words');

    /* Ce qui est appris APRÈS la remise à zéro circule normalement. */
    await wait(3);
    R2.NL.srs.grade(ri[3], true, { ex: 'type' });
    await R2.NL.sync.flush();
    await R1.NL.sync.pull();
    ok(R1.NL.state.seenCount() === 1 && rowsFor('srs_records', rid).length === 1, 'progress made after the reset did not travel');
    R2.NL.state.setMeta({ scenariosDone: ['bakker'] });
    await R2.NL.sync.flush();
    await R1.NL.sync.pull();
    ok(R1.NL.state.meta().scenariosDone.join() === 'bakker', 'a conversation done after the reset did not travel: ' + JSON.stringify(R1.NL.state.meta().scenariosDone));

    /* Un appareil neuf qui se connecte ne voit que l'après. */
    const R3 = device('R3');
    await R3.boot(); await R3.signIn('reset@example.com');
    ok(R3.NL.state.seenCount() === 1, 'a new device sees ' + R3.NL.state.seenCount() + ' records, expected the single one made since the reset');
    console.log('  effacé ici, sur le serveur et sur le second appareil ; réglages, score et mots gardés');

    /* Hors ligne au moment de la remise à zéro, puis page rechargée : le serveur
       est effacé AVANT d'être relu. */
    await wait(3);
    R1.offline(true);
    R1.NL.state.resetProgress();
    await wait(450);
    const R1b = device('R1b', { store: JSON.parse(JSON.stringify(R1.store)) });
    await R1b.boot();
    await wait(20);
    ok(rowsFor('srs_records', rid).length === 0, 'a reset made offline never reached the server');
    ok(R1b.NL.state.seenCount() === 0, 'after an offline reset and a reload, the server gave the progress back');
    console.log('  remise à zéro hors ligne : envoyée au rechargement, avant toute lecture');

    /* Restaurer une sauvegarde après coup reste possible, et se propage. */
    const dump = JSON.parse(JSON.stringify(R3.NL.state.exportAll()));
    ok(R3.NL.state.importAll(dump), 'import refused');
    R3.NL.sync.queueAll(); await R3.NL.sync.flush();
    ok(rowsFor('srs_records', rid).length === 1, 'a backup restored after a reset did not reach the server');
    await R2.NL.sync.pull();
    ok(R2.NL.state.seenCount() === 1, 'a backup restored after a reset did not reach the other device');
    console.log('  une sauvegarde restaurée ensuite se propage');
  }

  console.log('\nMIGRATION — l’ancien moteur');
  {
    const M1 = device('M1');
    await M1.boot(); await M1.signIn('old@example.com');
    const mid = M1.NL.sync.user.id, mi = items(M1.NL), EPOCH = M1.NL.state.ENGINE_EPOCH;
    /* De la progression datée d'avant le nouveau moteur, sur l'appareil et le serveur. */
    mi.slice(0, 6).forEach(it => M1.NL.state.setRec({ id: it.id, kind: it.kind, stage: 3, due: EPOCH, interval: 0, ease: 2.5, reps: 1, lapses: 0, last: 0, said: false, retired: false, lastEx: null, updatedAt: EPOCH - 5000 }, true));
    M1.NL.sync.queueAll(); await M1.NL.sync.flush();
    M1.NL.state.setMeta({ dataVersion: 2, xp: 40 });
    await M1.NL.sync.flush();
    ok(rowsFor('srs_records', mid).length === 6, 'the fixture is wrong: 6 old records should be on the server');
    await wait(450);
    const M2 = device('M2', { store: JSON.parse(JSON.stringify(M1.store)) });
    await M2.NL.state.open();
    ok(M2.NL.state.seenCount() === 6, 'the fixture is wrong: the reloaded device should hold 6 old records');
    ok(M2.NL.state.migrate() === true, 'a device carrying old progress did not migrate');
    ok(M2.NL.state.seenCount() === 0, 'the migration left old progress on the device');
    ok(M2.NL.state.meta().xp === 40, 'the migration took the score');
    ok(M2.NL.state.migrate() === false, 'the migration ran twice');
    M2.NL.content.refresh(); M2.NL.ui.bind(M2.root);
    await M2.NL.sync.init(); await wait(20);
    ok(rowsFor('srs_records', mid).length === 0, 'the migration left ' + rowsFor('srs_records', mid).length + ' old records on the server');
    ok(M2.NL.state.seenCount() === 0, 'the synchronisation gave the old progress back');
    /* Un second appareil qui migre plus tard n'efface pas ce qui a été appris depuis. */
    M2.NL.srs.grade(mi[0], true, { ex: 'type' });
    await M2.NL.sync.flush();
    const M3 = device('M3');
    await M3.NL.state.open();
    M3.NL.state.setMeta({ dataVersion: 2 });
    M3.NL.state.migrate(); M3.NL.content.refresh(); M3.NL.ui.bind(M3.root);
    await M3.NL.sync.init(); await M3.signIn('old@example.com');
    ok(rowsFor('srs_records', mid).length === 1, 'a second device migrating later deleted what had been learned since');
    ok(M3.NL.state.seenCount() === 1, 'the second device did not receive the new progress');
    console.log('  ancienne progression effacée partout, une seule fois ; la nouvelle survit à la migration d’un second appareil');
  }

  /* Ce que la version précédente laisse derrière elle est un ÉTAT : des fiches et
     des lignes de journal sans `base`, des réglages qui disent dataVersion 3 et
     resetAt = ENGINE_EPOCH qu'elle a recopiés du serveur, une frontière et des
     listes qui ne sont plus celles de `progress`, qu'elle ne connaît pas. On
     l'écrit tel quel, sans ancienne version. */
  const DAY = 86400000, EPOCH = A.NL.state.ENGINE_EPOCH, oi = items(A.NL);
  const account = email => server.users[email] || (server.users[email] = { id: 'uid-' + Object.keys(server.users).length, email });
  const putRow = (t, row) => server.tables[t].set(keyOf(t, row), clone(row));
  const oldRec = (it, at) => ({ id: it.id, kind: it.kind, stage: 4, due: at + DAY, interval: DAY, ease: 2.5, reps: 5, lapses: 0, last: at, said: false, retired: false, lastEx: 'type', updatedAt: at });
  const oldLog = (it, at) => ({ id: it.id, t: at, ok: false, stage: 1, kind: it.kind, ex: 'type' });
  const zero = () => ({ reached: 0, scenariosDone: [], listenDone: [] });

  console.log('\nUN APPAREIL RESTÉ SUR L’ANCIENNE VERSION');
  {
    /* 1. Un autre appareil a migré ; un onglet de l'ancienne version a ensuite
       recopié les réglages du serveur sans rien effacer. */
    const after = EPOCH + 3600000;
    const touched = progress => ({ 'vlaams/fallback': JSON.stringify({
      srs: oi.slice(0, 4).map(it => oldRec(it, after)).concat([Object.assign(oldRec(oi[4], after), { base: EPOCH })]),
      custom: [],
      meta: Object.assign({ dataVersion: 3, resetAt: EPOCH, xp: 40, reached: 5, scenariosDone: ['bakker', 'dokter', 'markt'], listenDone: ['les1'], updatedAt: after },
        progress ? { progress } : {})
    }) });
    const V1 = device('V1', { store: touched({ reached: 1, scenariosDone: ['bakker'], listenDone: [] }) });
    await V1.NL.state.open();
    oi.slice(0, 2).forEach(it => V1.NL.state.logReview(oldLog(it, after), true));
    V1.NL.state.logReview(Object.assign(oldLog(oi[4], after), { base: EPOCH }), true);
    ok(V1.NL.state.seenCount() === 5 && V1.NL.state.logs().length === 3, 'the fixture is wrong: the touched device should hold 5 records and 3 log lines');
    ok(V1.NL.state.migrate() === true, 'a device touched by the previous build did not migrate: its dataVersion 3 disarmed it');
    ok(V1.NL.state.seenCount() === 1 && !!V1.NL.state.rec(oi[4].id), 'the migration kept ' + V1.NL.state.seenCount() + ' record(s), expected only the one written by this build');
    ok(V1.NL.state.logs().length === 1, 'the migration kept ' + V1.NL.state.logs().length + ' log line(s), expected only the one written by this build');
    const vm = V1.NL.state.meta();
    ok(vm.reached === 1 && vm.scenariosDone.join() === 'bakker' && vm.listenDone.length === 0,
      'the migration kept the frontier and lists the previous build wrote: ' + JSON.stringify([vm.reached, vm.scenariosDone, vm.listenDone]));
    ok(vm.xp === 40, 'the migration took the score');
    ok(V1.NL.state.migrate() === false, 'the migration ran twice on the touched device');
    /* Des réglages que seule la version précédente a jamais écrits : aucune copie de confiance. */
    const V2 = device('V2', { store: touched(null) });
    await V2.NL.state.open();
    ok(V2.NL.state.migrate() === true, 'a device whose settings only the previous build wrote did not migrate');
    const v2 = V2.NL.state.meta();
    ok(v2.reached === 0 && v2.scenariosDone.length === 0 && v2.listenDone.length === 0,
      'with no trusted copy the frontier and lists should be zero: ' + JSON.stringify([v2.reached, v2.scenariosDone, v2.listenDone]));
    ok(V2.NL.state.migrate() === false, 'the migration ran twice on a device with no trusted copy');
    console.log('  migration malgré dataVersion 3 : fiches sans base effacées, frontière et listes reprises de progress');
  }

  console.log('\nLE SERVEUR ÉCRIT PAR L’ANCIENNE VERSION APRÈS LA MIGRATION');
  {
    /* 2. Les réglages et les lignes qu'un onglet de l'ancienne version a renvoyés. */
    const after = Date.now() - 3600000;
    ok(after > EPOCH, 'the fixture is wrong: the clock reads before ENGINE_EPOCH');
    const sid = account('stale-tab@example.com').id;
    putRow('user_meta', { user_id: sid, updated_at: after, data: {
      dataVersion: 3, resetAt: EPOCH, xp: 30, reached: 5, scenariosDone: ['bakker', 'dokter', 'markt'], listenDone: [],
      progress: zero(), updatedAt: after } });
    oi.slice(0, 4).forEach(it => {
      putRow('srs_records', { user_id: sid, item_id: it.id, data: oldRec(it, after), updated_at: after });
      putRow('review_log', { user_id: sid, t: after, item_id: it.id, data: oldLog(it, after) });
    });
    const S1 = device('S1');
    await S1.boot(); await S1.signIn('stale-tab@example.com');
    ok(S1.NL.state.seenCount() === 0, 'a device on this build imported ' + S1.NL.state.seenCount() + ' record(s) the previous build wrote');
    ok(S1.NL.state.meta().reached === 0, 'a device on this build took the frontier the previous build wrote: ' + S1.NL.state.meta().reached);
    ok(S1.NL.state.meta().scenariosDone.length === 0, 'a device on this build took ' + S1.NL.state.meta().scenariosDone.length + ' conversation(s) the previous build wrote');
    ok(S1.NL.state.logs().length === 0 && S1.NL.srs.mistakes().length === 0,
      '« Ce qui résiste » shows ' + S1.NL.srs.mistakes().length + ' miss(es) the previous build wrote');
    console.log('  rien de ce que l’ancienne version a renvoyé n’est importé');
  }

  console.log('\nUN COMPTE QUE PERSONNE N’A MIGRÉ');
  {
    /* 3. Un appareil neuf — une origine Preview — se connecte à un compte resté
       tel que l'ancien moteur l'a laissé. */
    const before = EPOCH - DAY;
    const lid = account('legacy@example.com').id;
    putRow('user_meta', { user_id: lid, updated_at: before, data: {
      dataVersion: 2, xp: 55, reached: 3, scenariosDone: ['bakker', 'dokter'], listenDone: ['les1'], updatedAt: before } });
    oi.slice(0, 5).forEach(it => {
      putRow('srs_records', { user_id: lid, item_id: it.id, data: oldRec(it, before), updated_at: before });
      putRow('review_log', { user_id: lid, t: before, item_id: it.id, data: oldLog(it, before) });
    });
    const L1 = device('L1');
    await L1.boot(); await L1.signIn('legacy@example.com');
    const lm = L1.NL.state.meta();
    ok(L1.NL.state.seenCount() === 0, 'a fresh device took ' + L1.NL.state.seenCount() + ' old-engine record(s) at its first sync');
    ok(lm.reached === 0 && lm.scenariosDone.length === 0 && lm.listenDone.length === 0,
      'a fresh device took the old frontier and lists: ' + JSON.stringify([lm.reached, lm.scenariosDone, lm.listenDone]));
    ok(lm.dataVersion === 3, 'a fresh device took dataVersion ' + lm.dataVersion + ' from the server');
    ok(lm.xp === 55, 'the score did not travel');
    ok(rowsFor('srs_records', lid).length === 0 && rowsFor('review_log', lid).length === 0,
      'the server still holds ' + rowsFor('srs_records', lid).length + ' record(s) and ' + rowsFor('review_log', lid).length + ' log line(s) older than the epoch');
    console.log('  première synchro : rien de l’ancien moteur, et le serveur nettoyé');
  }

  console.log('\nPROGRESSION ANONYME ET COMPTE QUI PORTE UNE REMISE À ZÉRO');
  {
    /* 4a. Le compte a été migré : il porte resetAt = ENGINE_EPOCH. */
    const after = Date.now() - 3600000;
    account('joined@example.com');
    putRow('user_meta', { user_id: account('joined@example.com').id, updated_at: after, data: Object.assign(
      { dataVersion: 3, resetAt: EPOCH, xp: 10, progress: zero(), updatedAt: after }, zero()) });
    const J1 = device('J1'), J2 = device('J2');
    await J1.boot(); await J1.signIn('joined@example.com');
    const jid = J1.NL.sync.user.id;
    await J2.boot();
    oi.slice(0, 5).forEach(it => J2.NL.srs.grade(it, true, { ex: 'type' }));
    await J2.signIn('joined@example.com');
    const onServer = id => rowsFor('srs_records', jid).some(r => r.item_id === id);
    ok(oi.slice(0, 5).every(it => onServer(it.id)), 'anonymous progress was not uploaded to a migrated account: ' + rowsFor('srs_records', jid).length + ' record(s) on the server');
    ok(J2.NL.sync.status().pending === 0, 'something is still pending after sign-in: ' + J2.NL.sync.status().pending);
    await J1.NL.sync.pull();
    ok(oi.slice(0, 5).every(it => !!J1.NL.state.rec(it.id)), 'the account’s other device did not receive the anonymous progress');

    /* 4b. Le compte porte une vraie remise à zéro, postérieure à l'époque ; la
       page est rechargée entre les réponses et la connexion. */
    const resetAt = Date.now() - 2 * 3600000;
    const kid = account('joined-reset@example.com').id;
    putRow('user_meta', { user_id: kid, updated_at: after, data: Object.assign(
      { dataVersion: 3, resetAt, xp: 10, progress: zero(), updatedAt: after }, zero()) });
    oi.slice(10, 12).forEach(it => putRow('srs_records', { user_id: kid, item_id: it.id, updated_at: after,
      data: Object.assign(oldRec(it, after), { stage: 1, reps: 1, base: resetAt }) }));
    const K1 = device('K1'), K2 = device('K2');
    await K1.boot(); await K1.signIn('joined-reset@example.com');
    ok(K1.NL.state.seenCount() === 2, 'the fixture is wrong: the other device should hold the 2 records made since the reset');
    await K2.boot();
    oi.slice(0, 5).forEach(it => K2.NL.srs.grade(it, true, { ex: 'type' }));
    await wait(450);
    const K2b = device('K2b', { store: JSON.parse(JSON.stringify(K2.store)) });
    await K2b.boot(); await K2b.signIn('joined-reset@example.com');
    const onK = id => rowsFor('srs_records', kid).some(r => r.item_id === id);
    ok(oi.slice(0, 5).every(it => onK(it.id)), 'anonymous progress was not uploaded to an account reset after the epoch: ' + rowsFor('srs_records', kid).length + ' record(s) on the server');
    ok(K2b.NL.sync.status().pending === 0, 'something is still pending after sign-in to a reset account: ' + K2b.NL.sync.status().pending);
    await K1.NL.sync.pull();
    ok(oi.slice(0, 5).every(it => !!K1.NL.state.rec(it.id)) && K1.NL.state.seenCount() === 7,
      'the other device holds ' + K1.NL.state.seenCount() + ' record(s), expected its 2 and the 5 adopted');
    const kLogs = new Set(K1.NL.state.logs().map(l => l.id));
    ok(oi.slice(0, 5).every(it => kLogs.has(it.id)), 'the anonymous answers did not reach the other device’s log');
    console.log('  la progression anonyme rejoint le compte telle quelle, migré ou remis à zéro');
  }

  console.log('\nUN APPAREIL PÉRIMÉ RÉPOND APRÈS LA REMISE À ZÉRO');
  {
    /* 5. Hors ligne, il n'a pas entendu la remise à zéro et répond sur des échelons effacés. */
    const F1 = device('F1'), F2 = device('F2');
    await F1.boot(); await F1.signIn('stale-answer@example.com');
    const fid = F1.NL.sync.user.id;
    oi.slice(0, 6).forEach(it => F1.NL.srs.grade(it, true, { ex: 'type' }));
    await F1.NL.sync.flush();
    await F2.boot(); await F2.signIn('stale-answer@example.com');
    ok(F2.NL.state.seenCount() === 6, 'the fixture is wrong: the second device should hold 6 records');
    F2.offline(true);
    await wait(3);
    F1.NL.state.resetProgress();
    await F1.NL.sync.flush();
    await wait(3);
    const late = [oi[0], oi[1]];
    late.forEach(it => F2.NL.srs.grade(it, true, { ex: 'type' }));
    F2.offline(false);
    await F2.NL.sync.flush(); await F2.NL.sync.pull();
    ok(late.every(it => !F2.NL.state.rec(it.id)), 'the stale device kept ' + late.filter(it => !!F2.NL.state.rec(it.id)).length + ' record(s) built on erased rungs');
    ok(rowsFor('srs_records', fid).length === 0 && rowsFor('review_log', fid).length === 0,
      'the stale device sent ' + rowsFor('srs_records', fid).length + ' record(s) and ' + rowsFor('review_log', fid).length + ' log line(s) built on erased progress');
    await F1.NL.sync.pull();
    ok(F1.NL.state.seenCount() === 0 && F1.NL.state.logs().length === 0,
      'the device that reset received ' + F1.NL.state.seenCount() + ' record(s) and ' + F1.NL.state.logs().length + ' log line(s) from the stale one');
    console.log('  ce qui est bâti sur une progression effacée ne voyage pas');
  }

  console.log('\nL’ANCIENNE VERSION RENVOIE DES RÉGLAGES D’AVANT LA REMISE À ZÉRO');
  {
    /* 5b. La limite 3 de l'ADR 0006 : un onglet de l'ancienne version recopie les
       réglages entiers, et s'ils sont plus récents, renvoie le resetAt et le
       progress d'avant. Il passe par l'upsert du faux serveur, celui qui reflète
       les déclencheurs : keep_newer, puis keep_reset. */
    const P1 = device('P1');
    await P1.boot(); await P1.signIn('stale-settings@example.com');
    const pid = P1.NL.sync.user.id;
    P1.NL.state.setMeta({ reached: 2, scenariosDone: ['bakker'] });
    await P1.NL.sync.flush();
    const before = clone(rowsFor('user_meta', pid)[0].data);
    ok(before.progress && before.progress.reached === 2, 'the fixture is wrong: the account should hold a frontier of 2 before the reset: ' + JSON.stringify(before.progress));
    await wait(3);
    P1.NL.state.resetProgress();
    await P1.NL.sync.flush();
    const cut = rowsFor('user_meta', pid)[0].data.resetAt;
    ok(cut > before.resetAt && rowsFor('user_meta', pid)[0].data.progress.reached === 0, 'the fixture is wrong: the reset did not reach the server');
    /* Ce que mergeMeta de l'ancienne version envoie : ses réglages, plus récents,
       avec le resetAt et le progress qu'elle a vus en dernier. */
    const stale = Object.assign(clone(before), { theme: 'dark', updatedAt: Date.now() + 1000 });
    const { error } = await fakeLib(P1).createClient().from('user_meta').upsert(
      { user_id: pid, data: stale, updated_at: stale.updatedAt }, { onConflict: 'user_id' });
    ok(!error, 'the previous build’s settings write was refused: ' + (error && error.message));
    const row = rowsFor('user_meta', pid)[0].data;
    ok(row.resetAt === cut, 'the server took the older resetAt: ' + row.resetAt + ', expected ' + cut);
    ok(row.progress.reached === 0 && row.progress.scenariosDone.length === 0,
      'the server took the older progress: ' + JSON.stringify(row.progress));
    ok(row.theme === 'dark', 'the rest of the write did not land: theme ' + row.theme);
    await P1.NL.sync.pull();
    const pm = P1.NL.state.meta();
    ok(pm.resetAt === cut && pm.reached === 0 && pm.progress.reached === 0,
      'the device that reset took the older reset or frontier at its next pull: ' + JSON.stringify([pm.resetAt, pm.reached, pm.progress]));
    console.log('  le serveur garde la remise à zéro et sa progression ; le reste de l’écriture passe');
  }

  console.log('\nREMISE À ZÉRO SANS COMPTE');
  {
    /* 6a. Un appareil que personne ne possède répond, remet à zéro, puis se connecte. */
    const E1 = device('E1'), E2 = device('E2');
    await E1.boot(); await E1.signIn('eight@example.com');
    const eid = E1.NL.sync.user.id;
    oi.slice(0, 8).forEach(it => E1.NL.srs.grade(it, true, { ex: 'type' }));
    await E1.NL.sync.flush();
    ok(rowsFor('srs_records', eid).length === 8, 'the fixture is wrong: the account should hold 8 records');
    await E2.boot();
    oi.slice(20, 22).forEach(it => E2.NL.srs.grade(it, true, { ex: 'type' }));
    await wait(3);
    E2.NL.state.resetProgress();
    await E2.signIn('eight@example.com');
    ok(rowsFor('srs_records', eid).length === 8, 'a reset made signed out erased the account: ' + rowsFor('srs_records', eid).length + ' record(s) left on the server');
    await E1.NL.sync.pull();
    ok(E1.NL.state.seenCount() === 8, 'a reset made signed out reached the account’s other device: it holds ' + E1.NL.state.seenCount() + ' record(s)');

    /* 6b. Connexion, déconnexion, remise à zéro, connexion. */
    const G1 = device('G1'), G2 = device('G2');
    await G1.boot(); await G1.signIn('eight-again@example.com');
    const gid = G1.NL.sync.user.id;
    oi.slice(0, 8).forEach(it => G1.NL.srs.grade(it, true, { ex: 'type' }));
    await G1.NL.sync.flush();
    await G2.boot(); await G2.signIn('eight-again@example.com');
    ok(G2.NL.state.seenCount() === 8, 'the fixture is wrong: the second device should hold 8 records');
    await G2.NL.sync.signOut();
    await wait(3);
    G2.NL.state.resetProgress();
    await G2.signIn('eight-again@example.com');
    ok(rowsFor('srs_records', gid).length === 8, 'a reset made between sign-out and sign-in erased the account: ' + rowsFor('srs_records', gid).length + ' record(s) left');
    await G1.NL.sync.pull();
    ok(G1.NL.state.seenCount() === 8, 'a reset made between sign-out and sign-in reached the other device: it holds ' + G1.NL.state.seenCount() + ' record(s)');
    console.log('  une remise à zéro faite sans compte reste sur l’appareil');
  }

  console.log('\nEFFACEMENTS ET LECTURES BORNÉS AU COMPTE');
  {
    /* 7. Sur des tables à part : sans la politique, un effacement non borné
       viderait aussi les autres comptes, et le reste du test en dépend. Y passe
       d'abord : ses réglages sont la première ligne qu'une lecture non bornée
       rendrait. */
    const kept = server.tables;
    server.tables = {}; Object.keys(KEYS).forEach(t => { server.tables[t] = new Map(); });
    const X = device('X'), Y = device('Y');
    await Y.boot(); await Y.signIn('y@example.com');
    const yid = Y.NL.sync.user.id;
    oi.slice(10, 14).forEach(it => Y.NL.srs.grade(it, true, { ex: 'type' }));
    Y.NL.state.setMeta({ xp: 999 });
    await Y.NL.sync.flush();
    await X.boot(); await X.signIn('x@example.com');
    const xid = X.NL.sync.user.id;
    oi.slice(0, 3).forEach(it => X.NL.srs.grade(it, true, { ex: 'type' }));
    await X.NL.sync.flush();
    ok(rowsFor('srs_records', yid).length === 4 && rowsFor('review_log', yid).length === 4, 'the fixture is wrong: the other account should hold 4 records and 4 log lines');
    server.rls = false;
    await X.NL.sync.pull();
    ok(X.NL.state.seenCount() === 3 && X.NL.state.logs().length === 3,
      'without row-level security a device read another account’s rows: it holds ' + X.NL.state.seenCount() + ' record(s) and ' + X.NL.state.logs().length + ' log line(s)');
    ok(X.NL.state.meta().xp !== 999, 'without row-level security a device read another account’s settings');
    await wait(3);
    X.NL.state.resetProgress();
    await X.NL.sync.flush();
    server.rls = true;
    ok(rowsFor('srs_records', xid).length === 0, 'the reset did not erase its own account');
    ok(rowsFor('srs_records', yid).length === 4 && rowsFor('review_log', yid).length === 4,
      'without row-level security a reset erased another account: ' + rowsFor('srs_records', yid).length + ' record(s) and ' + rowsFor('review_log', yid).length + ' log line(s) left');
    server.tables = kept;
    console.log('  sans la politique, un appareil ne lit et n’efface que son compte');
  }

  console.log('\nRATTACHEMENT RETENTÉ APRÈS UNE PANNE');
  {
    /* 8. La lecture des réglages du compte échoue à la connexion : l'appareil
       est connecté mais pas rattaché, et rien ne part. La prochaine occasion de
       synchroniser — le réseau qui revient, l'onglet qui revient au premier
       plan — doit retenter, sans attendre un rechargement. */
    const H1 = device('H1');
    await H1.boot();
    oi.slice(0, 3).forEach(it => H1.NL.srs.grade(it, true, { ex: 'type' }));
    server.failNext = 'user_meta';
    await H1.signIn('retry-online@example.com');
    const h1 = H1.NL.sync.user.id;
    ok(!H1.store['vlaams/owner'] && rowsFor('srs_records', h1).length === 0,
      'the fixture is wrong: a failed adoption should leave the device unattached with nothing sent');
    H1.offline(false);
    await wait(50);
    ok(H1.store['vlaams/owner'] === h1 && rowsFor('srs_records', h1).length === 3 && H1.NL.sync.status().pending === 0,
      'the network came back and the device stayed unattached: ' + rowsFor('srs_records', h1).length + ' record(s) on the server, ' + H1.NL.sync.status().pending + ' pending');

    const H2 = device('H2');
    await H2.boot();
    oi.slice(3, 5).forEach(it => H2.NL.srs.grade(it, true, { ex: 'type' }));
    server.failNext = 'user_meta';
    await H2.signIn('retry-tab@example.com');
    const h2 = H2.NL.sync.user.id;
    ok(!H2.store['vlaams/owner'], 'the fixture is wrong: the second failed adoption attached the device');
    H2.fire('visibilitychange');
    await wait(50);
    ok(H2.store['vlaams/owner'] === h2 && rowsFor('srs_records', h2).length === 2,
      'the tab came back to the front and the device stayed unattached: ' + rowsFor('srs_records', h2).length + ' record(s) on the server');
    console.log('  une adoption échouée est retentée au retour du réseau et de l’onglet');
  }

  console.log('\nCONNECTÉ, PAS ENCORE RATTACHÉ');
  {
    /* 9. Entre une connexion et un rattachement réussi : « synchroniser
       maintenant », la déconnexion et la remise à zéro doivent encore servir le
       compte, et rien de ce qui a été fait ici ne doit se perdre. */
    const N1 = device('N1');
    await N1.boot();
    oi.slice(0, 2).forEach(it => N1.NL.srs.grade(it, true, { ex: 'type' }));
    server.failNext = 'user_meta';
    await N1.signIn('unattached-sync@example.com');
    const n1 = N1.NL.sync.user.id;
    await N1.NL.sync.pull(); await N1.NL.sync.flush();      // ce que fait « synchroniser maintenant »
    ok(N1.store['vlaams/owner'] === n1 && rowsFor('srs_records', n1).length === 2,
      '« sync now » after a failed adoption left the device unattached: ' + rowsFor('srs_records', n1).length + ' record(s) on the server');

    const N2 = device('N2');
    await N2.boot();
    oi.slice(0, 3).forEach(it => N2.NL.srs.grade(it, true, { ex: 'type' }));
    server.failNext = 'user_meta';
    await N2.signIn('unattached-signout@example.com');
    const n2 = N2.NL.sync.user.id;
    ok(rowsFor('srs_records', n2).length === 0, 'the fixture is wrong: the failed adoption sent something');
    await N2.NL.sync.signOut();
    ok(rowsFor('srs_records', n2).length === 3, 'signing out after a failed adoption lost the anonymous progress: ' + rowsFor('srs_records', n2).length + ' record(s) on the server');

    /* Une remise à zéro pressée dans cet intervalle appartient au compte. */
    const N3 = device('N3'), N4 = device('N4');
    await N3.boot(); await N3.signIn('unattached-reset@example.com');
    const n3 = N3.NL.sync.user.id;
    oi.slice(0, 4).forEach(it => N3.NL.srs.grade(it, true, { ex: 'type' }));
    await N3.NL.sync.flush();
    await N4.boot();
    server.failNext = 'user_meta';
    await N4.signIn('unattached-reset@example.com');
    await wait(3);
    N4.NL.state.resetProgress();
    N4.offline(false);
    await wait(50);
    ok(N4.store['vlaams/owner'] === n3, 'the fixture is wrong: the device did not attach when the network came back');
    ok(rowsFor('srs_records', n3).length === 0, 'a reset pressed while signed in but not attached did not reach the server: ' + rowsFor('srs_records', n3).length + ' record(s) left');
    await N3.NL.sync.pull();
    ok(N3.NL.state.seenCount() === 0, 'a reset pressed while signed in but not attached was undone at attachment: the other device holds ' + N3.NL.state.seenCount() + ' record(s)');

    /* L'appareil n'a pas pu écrire qui le possède : il est rattaché pour cette page quand même. */
    const N5 = device('N5');
    await N5.boot();
    const write = N5.ctx.localStorage.setItem;
    N5.ctx.localStorage.setItem = (k, v) => { if (k === 'vlaams/owner') throw new Error('QuotaExceededError'); write(k, v); };
    await N5.signIn('owner-unwritable@example.com');
    const n5 = N5.NL.sync.user.id;
    N5.NL.srs.grade(oi[0], true, { ex: 'type' });
    await N5.NL.sync.flush();
    ok(rowsFor('srs_records', n5).length === 1, 'when the owner could not be stored, the signed-in device stopped synchronising');
    console.log('  synchroniser, se déconnecter, remettre à zéro : tout sert le compte, même avant le rattachement');
  }

  console.log('\nINDEXEDDB');
  {
    /* 10. Ce que fait un vrai navigateur : les fiches et le journal vivent dans
       IndexedDB et sont relus au chargement suivant. */
    const D1 = device('D1', { idb: true });
    await D1.NL.state.open();
    ok(D1.NL.state.storage === 'IndexedDB', 'the fixture is wrong: the fake IndexedDB was not used');
    oi.slice(0, 5).forEach(it => D1.NL.srs.grade(it, true, { ex: 'type' }));
    await wait(10);
    const dump = clone(D1.NL.state.exportAll());
    oi.slice(5, 8).forEach(it => D1.NL.srs.grade(it, true, { ex: 'type' }));
    await wait(10);
    ok(D1.NL.state.importAll(clone(dump)), 'import refused');
    await wait(10);
    const D1b = device('D1b', { store: clone(D1.store), idb: D1.idb });
    await D1b.NL.state.open();
    const restoredWiped = D1b.NL.state.migrate();
    ok(!restoredWiped, 'after a restore and a reload the migration fired and showed « le moteur a changé »');
    ok(D1b.NL.state.seenCount() === 5 && D1b.NL.state.logs().length === 5,
      'after a restore and a reload the device holds ' + D1b.NL.state.seenCount() + ' record(s) and ' + D1b.NL.state.logs().length + ' log line(s), expected the 5 and 5 restored');

    /* Ce que la version précédente laisse dans IndexedDB, écrit tel quel. */
    const P1 = device('P1', { idb: true });
    await P1.NL.state.open();
    const idbPut = (dev, store, value) => new Promise(res => {
      const r = dev.ctx.indexedDB.open('vlaams-onderweg', 1);
      r.onsuccess = e => { const q = e.target.result.transaction(store, 'readwrite').objectStore(store).put(value); q.onsuccess = res; };
    });
    for (const it of oi.slice(0, 4)) {
      await idbPut(P1, 'srs', oldRec(it, EPOCH + 3600000));
      await idbPut(P1, 'log', oldLog(it, EPOCH + 3600000));
    }
    await idbPut(P1, 'meta', { k: 'meta', v: { dataVersion: 2, xp: 40, reached: 3, scenariosDone: ['bakker'], listenDone: [], updatedAt: EPOCH + 3600000 } });
    const P2 = device('P2', { store: clone(P1.store), idb: P1.idb });
    await P2.NL.state.open();
    ok(P2.NL.state.seenCount() === 4 && P2.NL.state.logs().length === 4, 'the fixture is wrong: the previous build’s IndexedDB should hold 4 records and 4 log lines');
    ok(P2.NL.state.migrate() === true, 'a device of the previous build using IndexedDB did not migrate');
    await wait(10);
    const P3 = device('P3', { store: clone(P2.store), idb: P2.idb });
    await P3.NL.state.open();
    const again = P3.NL.state.migrate();
    ok(!again && P3.NL.state.seenCount() === 0 && P3.NL.state.logs().length === 0 && P3.NL.state.meta().reached === 0,
      'the migration did not empty IndexedDB: after a reload migrate() is ' + again + ', with ' + P3.NL.state.seenCount() + ' record(s) and ' + P3.NL.state.logs().length + ' log line(s)');

    /* Une progression anonyme, avec sa propre remise à zéro, adoptée par un
       compte remis à zéro après l'époque, puis rechargée. */
    const resetAt = Date.now() - 2 * 3600000;
    const aid = account('idb-adopt@example.com').id;
    putRow('user_meta', { user_id: aid, updated_at: resetAt, data: Object.assign(
      { dataVersion: 3, resetAt, xp: 5, progress: zero(), updatedAt: resetAt }, zero()) });
    const I1 = device('I1', { idb: true });
    await I1.boot();
    oi.slice(0, 3).forEach(it => I1.NL.srs.grade(it, true, { ex: 'type' }));
    await wait(3);
    I1.NL.state.resetProgress();
    oi.slice(3, 6).forEach(it => I1.NL.srs.grade(it, true, { ex: 'type' }));
    await I1.signIn('idb-adopt@example.com');
    await wait(20);
    ok(oi.slice(3, 6).every(it => rowsFor('srs_records', aid).some(r => r.item_id === it.id)), 'the fixture is wrong: the anonymous progress was not adopted');
    const I2 = device('I2', { store: clone(I1.store), idb: I1.idb });
    await I2.NL.state.open();
    ok(I2.NL.state.migrate() === false && I2.NL.state.seenCount() === 3 && I2.NL.state.logs().length === 3,
      'progress adopted and rebased did not survive a reload in IndexedDB: ' + I2.NL.state.seenCount() + ' record(s), ' + I2.NL.state.logs().length + ' log line(s)');
    ok(I2.NL.state.meta().resetAt === resetAt, 'after a reload the device does not carry the account’s reset');
    console.log('  restauration, migration et adoption survivent à un rechargement dans IndexedDB');
  }

  console.log('\nLA COUPE DE LA MIGRATION SUR LE SERVEUR');
  {
    /* 11a. Un appareil possédé, qui porte encore l'ancien moteur, migre pendant
       que le serveur tient une fiche qu'un autre appareil de cette version a
       écrite après l'époque : elle reste. */
    const Q1 = device('Q1'), Q2 = device('Q2');
    await Q1.boot(); await Q1.signIn('cut-migrate@example.com');
    const qid = Q1.NL.sync.user.id;
    await Q2.boot(); await Q2.signIn('cut-migrate@example.com');
    oi.slice(0, 3).forEach(it => {
      Q2.NL.state.setRec(oldRec(it, EPOCH - DAY), true);
      putRow('srs_records', { user_id: qid, item_id: it.id, data: oldRec(it, EPOCH - DAY), updated_at: EPOCH - DAY });
    });
    Q1.NL.srs.grade(oi[30], true, { ex: 'type' });
    await Q1.NL.sync.flush();
    await wait(450);
    const Q2b = device('Q2b', { store: clone(Q2.store) });
    await Q2b.NL.state.open();
    ok(Q2b.NL.state.migrate() === true, 'the fixture is wrong: the owned device holding old-engine records did not migrate');
    Q2b.NL.content.refresh(); Q2b.NL.ui.bind(Q2b.root);
    await Q2b.NL.sync.init(); await wait(30);
    ok(oi.slice(0, 3).every(it => !rowsFor('srs_records', qid).some(r => r.item_id === it.id)), 'the migration left old-engine rows on the server');
    ok(rowsFor('srs_records', qid).some(r => r.item_id === oi[30].id),
      'the migration of an owned device erased a record another device of this build wrote after the epoch');

    /* 11b. Des réglages de l'ancien moteur, et une fiche de cette version écrite
       après l'époque : le nettoyage du serveur la laisse. */
    const after = Date.now() - 3600000;
    const cid = account('cut-clean@example.com').id;
    putRow('user_meta', { user_id: cid, updated_at: after, data: {
      dataVersion: 2, xp: 12, reached: 2, scenariosDone: ['bakker'], listenDone: [], updatedAt: after } });
    oi.slice(0, 2).forEach(it => putRow('srs_records', { user_id: cid, item_id: it.id, data: oldRec(it, EPOCH - DAY), updated_at: EPOCH - DAY }));
    putRow('srs_records', { user_id: cid, item_id: oi[31].id, updated_at: after,
      data: Object.assign(oldRec(oi[31], after), { stage: 1, reps: 1, base: EPOCH }) });
    const C1 = device('Cc');
    await C1.boot(); await C1.signIn('cut-clean@example.com');
    ok(oi.slice(0, 2).every(it => !rowsFor('srs_records', cid).some(r => r.item_id === it.id)), 'the server clean-up left old-engine rows');
    ok(rowsFor('srs_records', cid).some(r => r.item_id === oi[31].id) && !!C1.NL.state.rec(oi[31].id),
      'the server clean-up erased a record this build wrote after the epoch');
    console.log('  le serveur ne perd que ce qui précède l’époque');
  }

  console.log('\nUNE REMISE À ZÉRO GARDE L’EFFORT DU JOUR');
  {
    /* 10. Remettre la progression à zéro n'efface pas ce qui a été dépensé aujourd'hui,
       ni ici, ni sur le serveur, ni après la synchro suivante. */
    const U1 = device('U1'), U2 = device('U2');
    await U1.boot(); await U1.signIn('keep-day@example.com');
    await U2.boot(); await U2.signIn('keep-day@example.com');
    U1.NL.srs.spend(7);
    await U1.NL.sync.flush();
    await U2.NL.sync.pull();
    const day = U1.NL.state.meta().exDay, uid1 = U1.NL.sync.user.id;
    ok(U2.NL.state.meta().exToday === 7, 'the fixture is wrong: the second device should know the 7 exercises of the day');
    await wait(3);
    const left = U1.NL.srs.budgetLeft();
    U1.NL.state.resetProgress();
    ok(U1.NL.state.meta().exToday === 7 && U1.NL.state.meta().exDay === day &&U1.NL.srs.budgetLeft() === left,
      'right after the reset, before any synchronisation, today’s counter is ' + U1.NL.state.meta().exToday + ' on ' + U1.NL.state.meta().exDay + ', expected 7 on ' + day + ' (budget left ' + U1.NL.srs.budgetLeft() + ')');
    await U1.NL.sync.flush();
    ok(U1.NL.state.meta().exToday === 7 &&U1.NL.state.meta().exDay === day,
      'the reset changed today’s counter: ' + U1.NL.state.meta().exToday + ' on ' + U1.NL.state.meta().exDay + ', expected 7 on ' + day);
    ok(rowsFor('user_meta', uid1)[0].data.exToday === 7, 'the reset sent a different counter to the server: ' + rowsFor('user_meta', uid1)[0].data.exToday);
    await U1.NL.sync.pull();
    ok(U1.NL.state.meta().exToday === 7, 'the synchronisation after the reset brought back a counter of ' + U1.NL.state.meta().exToday);
    await U2.NL.sync.pull();
    ok(U2.NL.state.meta().exToday === 7 && U2.NL.srs.budgetLeft() === U1.NL.srs.budgetLeft(),
      'the other device holds a counter of ' + U2.NL.state.meta().exToday + ' after the reset');
    console.log('  le compteur du jour survit à la remise à zéro, ici, sur le serveur et sur l’autre appareil');
  }

  console.log('\nUNE SAUVEGARDE DE L’ANCIEN MOTEUR');
  {
    /* 11. Une sauvegarde faite avant ENGINE_EPOCH rend ce qu'une remise à zéro garde —
       réglages sans la progression, score, mots personnels — et aucune fiche ni ligne. */
    const own = { id: 'x-old', kind: 'word', unit: 'eigen', level: 'eigen', nl: 'de goesting', fr: 'l’envie', updatedAt: 5 };
    const old = { app: 'vlaams-onderweg', v: 1, at: EPOCH - 1000,
      meta: { xp: 300, theme: 'dark', pace: 'fast', reached: 4, scenariosDone: ['bakker'], listenDone: ['les1'], dataVersion: 2, resetAt: 0, updatedAt: 9 },
      srs: oi.slice(0, 3).map(it => oldRec(it, EPOCH - DAY)), custom: [own], log: oi.slice(0, 3).map(it => oldLog(it, EPOCH - DAY)) };
    const O1 = device('O1', { config: false });
    await O1.NL.state.open();
    oi.slice(10, 12).forEach(it => O1.NL.srs.grade(it, false, { ex: 'type' }));
    O1.NL.state.addCustom({ id: 'x-here', nl: 'de kop', fr: 'la tasse' });
    ok(O1.NL.state.seenCount() === 2 && O1.NL.state.logs().length === 2, 'the fixture is wrong: the device should hold 2 records and 2 log lines');
    ok(O1.NL.state.isOldBackup(old) === true, 'a backup made before the epoch was not recognised as made on the old engine');
    ok(O1.NL.state.importAll(clone(old)), 'import refused an old-engine backup');
    const om = O1.NL.state.meta();
    ok(O1.NL.state.seenCount() === 0 && O1.NL.state.logs().length === 0,
      'an old-engine backup brought back ' + O1.NL.state.seenCount() + ' record(s) and ' + O1.NL.state.logs().length + ' log line(s)');
    ok(om.xp === 300 && om.theme === 'dark' && om.pace === 'fast', 'an old-engine backup did not restore the score or the settings: ' + JSON.stringify([om.xp, om.theme, om.pace]));
    ok(O1.NL.state.customs().map(c => c.id).join() === 'x-old', 'an old-engine backup did not restore the own words: ' + O1.NL.state.customs().map(c => c.id));
    ok(om.reached === 0 && om.scenariosDone.length === 0 && om.listenDone.length === 0,
      'an old-engine backup set the progress fields: ' + JSON.stringify([om.reached, om.scenariosDone, om.listenDone]));
    ok(om.dataVersion === 3 && om.resetAt > EPOCH, 'an old-engine backup left the data version or the reset stamp of the old engine');
    /* Rechargé : la migration n'a plus rien à effacer, et l'écran n'annonce rien. */
    await wait(450);
    const O2 = device('O2', { config: false, store: clone(O1.store) });
    await O2.NL.state.open();
    ok(O2.NL.state.migrate() === false && O2.NL.state.seenCount() === 0 && O2.NL.state.meta().xp === 300 && O2.NL.state.customs().length === 1,
      'after reloading an old-engine restore the device holds ' + O2.NL.state.seenCount() + ' record(s), xp ' + O2.NL.state.meta().xp);

    /* Une sauvegarde faite depuis l'époque se restaure comme avant. */
    const fresh = clone(O1.NL.state.exportAll());
    ok(O1.NL.state.isOldBackup(fresh) === false, 'a backup made since the epoch was taken for an old-engine one');
    const O3 = device('O3', { config: false });
    await O3.NL.state.open();
    oi.slice(0, 4).forEach(it => O3.NL.srs.grade(it, true, { ex: 'type' }));
    O3.NL.state.setMeta({ reached: 2, scenariosDone: ['bakker'] });
    const mine = clone(O3.NL.state.exportAll());
    O1.NL.state.importAll(mine);
    ok(O1.NL.state.seenCount() === 4 && O1.NL.state.logs().length === 4 && O1.NL.state.meta().reached === 2 && O1.NL.state.meta().scenariosDone.join() === 'bakker',
      'a backup made since the epoch no longer restores its records, log and progress: ' + O1.NL.state.seenCount() + ' / ' + O1.NL.state.logs().length);
    ok(typeof O1.NL.t.importedOld === 'string' && O1.NL.t.importedOld.length > 0, 'missing string importedOld');
    console.log('  ancienne : réglages, score, mots ; ni fiches ni journal. Récente : tout, comme avant');
  }

  console.log('\nUNE RESTAURATION VIDE LES MOTS PERSONNELS');
  {
    /* 11b. Un mot ajouté après la sauvegarde ne revient pas au chargement suivant. */
    const W1 = device('W1', { config: false, idb: true });
    await W1.NL.state.open();
    W1.NL.state.addCustom({ id: 'x-keep', nl: 'de kop', fr: 'la tasse' });
    await wait(10);
    const dump = clone(W1.NL.state.exportAll());
    W1.NL.state.addCustom({ id: 'x-later', nl: 'het glas', fr: 'le verre' });
    await wait(10);
    ok(W1.NL.state.importAll(clone(dump)), 'import refused');
    await wait(10);
    ok(W1.NL.state.customs().map(c => c.id).join() === 'x-keep', 'the restore kept the word added after the backup in memory');
    const W2 = device('W2', { config: false, store: clone(W1.store), idb: W1.idb });
    await W2.NL.state.open();
    ok(W2.NL.state.customs().map(c => c.id).join() === 'x-keep',
      'after a restore and a reload the words are ' + W2.NL.state.customs().map(c => c.id) + ', expected only x-keep');
    console.log('  le mot ajouté après la sauvegarde ne revient pas');
  }

  console.log('\nLE JOURNAL SUR LE REPLI localStorage ET DANS LA SAUVEGARDE');
  {
    /* 13. Sur le repli, le journal survit à un rechargement : « Ce qui résiste » les relit. */
    const F = device('Flog', { config: false });
    await F.NL.state.open();
    oi.slice(0, 5).forEach(it => F.NL.srs.grade(it, false, { ex: 'type' }));
    await wait(450);
    const F2 = device('Flog2', { config: false, store: clone(F.store) });
    await F2.NL.state.open();
    ok(F2.NL.state.storage === 'localStorage', 'the fixture is wrong: the fallback was not used');
    F2.NL.content.refresh();
    ok(F2.NL.state.logs().length === 5 && F2.NL.srs.mistakes().length === 5,
      'after a reload on the fallback « Ce qui résiste » lists ' + F2.NL.srs.mistakes().length + ' item(s), expected the 5 missed');
    /* Au plus 3 000 lignes dans localStorage, les dernières. */
    const big = device('Fbig', { config: false });
    await big.NL.state.open();
    for (let i = 0; i < 3200; i++) big.NL.state.logReview({ id: oi[i % 50].id, t: 1e12 + i, ok: false, stage: 1, kind: 'word', ex: 'type' });
    await wait(450);
    const big2 = device('Fbig2', { config: false, store: clone(big.store) });
    await big2.NL.state.open();
    const bl = big2.NL.state.logs();
    ok(bl.length === 3000 && bl[bl.length - 1].t === 1e12 + 3199 && bl[0].t === 1e12 + 200,
      'the fallback kept ' + bl.length + ' log line(s), expected the last 3000');

    /* 14. La sauvegarde garde tout le journal, pas ses 2 000 dernières lignes. */
    const L1 = device('L1', { config: false, idb: true });
    await L1.NL.state.open();
    for (let i = 0; i < 2500; i++) L1.NL.state.logReview({ id: oi[i % 50].id, t: Date.now() - 2500 + i, ok: i % 2 === 0, stage: 1, kind: 'word', ex: 'type' });
    const full = clone(L1.NL.state.exportAll());
    ok(full.log.length === 2500, 'the backup holds ' + full.log.length + ' log line(s), expected 2500');
    const L2 = device('L2', { config: false, idb: true });
    await L2.NL.state.open();
    ok(L2.NL.state.importAll(clone(full)), 'import refused');
    ok(L2.NL.state.logs().length === 2500, 'the restore brought back ' + L2.NL.state.logs().length + ' log line(s), expected 2500');
    await wait(20);
    const L3 = device('L3', { config: false, store: clone(L2.store), idb: L2.idb });
    await L3.NL.state.open();
    ok(L3.NL.state.logs().length === 2500, 'after a restore and a reload the log holds ' + L3.NL.state.logs().length + ' line(s), expected 2500');
    console.log('  journal relu sur le repli, 3 000 lignes au plus ; sauvegarde complète : 2 500 lignes aller-retour');
  }

  console.log('\nLANGUE CHANGÉE AILLEURS');
  {
    /* #69, 3. Le choix fait ici donne l'avis seul ; celui qui arrive d'un autre appareil,
       par une lecture ou par un envoi, dit d'où il vient, même après une séance. */
    const T1 = device('T1'), T2 = device('T2');
    for (const d of [T1, T2]) { await d.boot(); await d.signIn('langue@example.com'); d.NL.lang.apply(); d.NL.ui.go('vandaag'); }
    const fr = T1.NL.tables.fr, en = T1.NL.tables.en;
    T1.NL.lang.set('fr'); T1.NL.ui.render();
    ok(count(shown(T1), fr.langNotice) === 1 && shown(T1).indexOf(fr.langSynced) < 0, '69.3: the switch made on this device does not show the notice alone');
    await T1.NL.sync.flush();
    await T2.NL.sync.pull(); T2.NL.ui.render();
    ok(count(shown(T2), fr.langSynced + ' ' + fr.langNotice) === 1, '69.3: after a pull that brought French, the notice does not say the change came from another device');
    /* #73. Dessiné puis remplacé dans le même tour, l'avis n'a pas été vu : il suit. */
    T2.NL.ui.go('leerpad');
    ok(count(shown(T2), fr.langSynced + ' ' + fr.langNotice) === 1, '73: a notice drawn and replaced in the same tick counts as seen');
    await wait(1);
    T2.NL.ui.go('doctor');
    ok(shown(T2).indexOf(fr.langNotice) < 0, '69.3: the notice is still there after a go() in a later tick');
    T2.NL.state.setMeta({ theme: 'dark' });   // un réglage d'ici : l'envoi fusionne avant d'écrire
    await wait(3);
    T1.NL.lang.set('en'); T1.NL.ui.render(); await T1.NL.sync.flush();
    await T2.NL.sync.flush(); T2.NL.ui.render();
    ok(count(shown(T2), en.langSynced + ' ' + en.langNotice) === 1, '69.3: after a flush that brought English, doctor does not say the change came from another device');
    T2.NL.ui.go('vandaag');
    dueReviews(T2.NL, 12, Date.now());
    ok(T2.NL.screens.sessie.begin('vandaag'), '69.3: no session to start'); T2.NL.ui.go('sessie'); await wait(3);
    T1.NL.lang.set('fr'); T1.NL.ui.render(); await T1.NL.sync.flush();
    await T2.NL.sync.pull(); T2.NL.ui.render();
    ok(T2.NL.t.nav[1].label === en.nav[1].label, '69.3: a synced change applied in the middle of a session');
    T2.tap({ quitYes: '1' });
    ok(count(shown(T2), fr.langSynced + ' ' + fr.langNotice) === 1, '69.3: after the session, the notice does not say the change came from another device');
    /* Deux synchros contraires pendant une séance : rien n'a changé, rien ne s'annonce, et
       aucune marque ne reste pour la sauvegarde rendue ensuite. */
    T2.NL.ui.go('vandaag');
    ok(T2.NL.screens.sessie.begin('vandaag'), '69.3: no second session to start'); T2.NL.ui.go('sessie'); await wait(3);
    T1.NL.lang.set('en'); T1.NL.ui.render(); await T1.NL.sync.flush(); await T2.NL.sync.pull();
    ok(T2.NL.lang.current() === 'en', '69.3: the first opposite sync did not arrive during the session');
    await wait(3);
    T1.NL.lang.set('fr'); T1.NL.ui.render(); await T1.NL.sync.flush(); await T2.NL.sync.pull();
    T2.tap({ quitYes: '1' });
    ok(shown(T2).indexOf(fr.langNotice) < 0, '69.3: two opposite syncs during a session leave a notice');
    const backup = T2.NL.state.exportAll();
    backup.meta = Object.assign({}, backup.meta, { displayLang: 'en' });
    T2.NL.state.importAll(backup); T2.NL.content.refresh(); T2.NL.ui.render();   // comme restore() dans shell.js
    ok(count(shown(T2), en.langNotice) === 1 && shown(T2).indexOf(en.langSynced) < 0, '69.3: a restored backup says the language came from another device');
    T2.NL.sync.queueAll(); await T2.NL.sync.flush(); T2.NL.ui.render();
    ok(T2.NL.lang.current() === 'en' && shown(T2).indexOf(en.langSynced) < 0, '69.3: once sent, the restored backup says the language came from another device');
    console.log('  choisie ici : l’avis seul ; venue d’ailleurs, par lecture, par envoi ou après une séance : l’avis le dit');
  }

  console.log('\nCONNEXION FINIE SUR L’ÉCRAN COMPTE');
  {
    /* #73. Le compte est en français ; un appareil en anglais, sans session, attend sur
       l'écran compte. Que la connexion finisse par le code à six chiffres ou arrive d'un
       autre onglet (supabase-js y relaie SIGNED_IN), l'accueil où elle mène dit que la
       langue vient d'un autre appareil. app.js tourne ici : c'est lui qui redessine
       l'écran compte quand la session arrive, dans le tour où onAuth() en part. */
    const U = device('U');
    await U.boot(); await U.signIn('onglet@example.com');
    U.NL.lang.set('fr'); await U.NL.sync.flush();
    const fr = U.NL.tables.fr;
    const landed = (dev, how) => {
      ok(dev.NL.ui.route === 'vandaag' && dev.NL.lang.current() === 'fr',
        '73 (' + how + '): the sign-in landed on ' + dev.NL.ui.route + ' in ' + dev.NL.lang.current() + ', expected vandaag in French');
      ok(count(shown(dev), fr.langSynced + ' ' + fr.langNotice) === 1, '73 (' + how + '): vandaag does not say the language came from another device');
    };
    /* Sans session, la page s'ouvre sur l'écran compte, en anglais : la connexion y finit. */
    const onCompte = dev => ok(dev.NL.ui.route === 'compte' && dev.NL.lang.current() === 'en',
      '73 (' + dev.name + '): a device without a session does not open on compte in English');
    const V = page('V');
    await wait(5);
    onCompte(V);
    V.fields['acc-email'] = 'onglet@example.com'; V.tap({ act: 'send' }); await wait(5);
    V.fields['acc-code'] = '123456'; V.tap({ act: 'verify' }); await wait(20);
    landed(V, 'six-digit code');
    const W = page('W');
    await wait(5);
    onCompte(W);
    W.client.auth.verifyOtp({ email: 'onglet@example.com', token: '123456', type: 'email' });
    await wait(20);
    landed(W, 'another tab');
    console.log('  connexion finie sur l’écran compte, par le code ou par un autre onglet : l’accueil dit d’où vient la langue');
  }

  console.log('\nUN APPAREIL NEUF REJOINT LE COMPTE — les réglages du compte restent');
  {
    /* #213. app.js tourne ici : c'est l'ouverture de l'app qui datait de « maintenant » les
       réglages vides de l'appareil neuf, et la fusion les prenait pour les plus récents. */
    const email = 'reglages@example.com';
    const chosen = { learnerName: 'Alex', town: 'Gent', company: 'Acme', dailyGoal: 40, pace: 'calme', theme: 'dark' };
    const keys = Object.keys(chosen);
    const lost = m => keys.filter(k => m[k] !== chosen[k]).map(k => k + ' = ' + JSON.stringify(m[k])).join(', ');
    const X = page('X');
    await wait(5);
    X.NL.state.setMeta(chosen);
    await X.signIn(email); await X.NL.sync.flush();
    const onServer = () => rowsFor('user_meta', X.NL.sync.user.id)[0].data;
    ok(!lost(onServer()), '213: the fixture is wrong, the first device did not send its settings: ' + lost(onServer()));
    await wait(5);
    const Y = page('Y');
    await wait(5);
    ok(keys.every(k => Y.NL.state.meta()[k] !== chosen[k]), '213: the fixture is wrong, the new device already has the settings');
    await Y.signIn(email); await Y.NL.sync.flush();
    ok(Y.NL.sync.status().pending === 0, '213: the new device still has something to send');
    ok(!lost(Y.NL.state.meta()), '213: the new device lost the account’s settings: ' + lost(Y.NL.state.meta()));
    ok(!lost(onServer()), '213: opening a new device overwrote the account’s settings on the server: ' + lost(onServer()));
    console.log('  ouvert vide puis connecté : ' + keys.length + ' réglages comparés, ici et au serveur');
  }

  console.log('\nUN APPAREIL QUI A DÉJÀ SERVI REJOINT LE COMPTE — les réglages du compte gagnent');
  {
    /* #215. Avant de se connecter, l'appareil neuf a répondu, changé son thème et son objectif du
       jour : ses réglages, datés d'après ceux du compte, passaient devant eux à la fusion, prénom,
       ville et entreprise vides compris. Le compte gagne ; la réponse, le score et la frontière les
       plus hauts restent, ici, au serveur et sur l'autre appareil. Le réseau peut tomber entre la
       lecture des réglages du compte et le premier tirage, et la séance faite pendant la panne
       dater ceux de l'appareil : le compte gagne encore. */
    const chosen = { learnerName: 'Sam', town: 'Brugge', company: 'Acme', dailyGoal: 40, pace: 'calme', theme: 'dark' };
    const keys = Object.keys(chosen);
    const lost = m => keys.filter(k => m[k] !== chosen[k]).map(k => k + ' = ' + JSON.stringify(m[k])).join(', ');
    const joins = async (email, outage) => {
      const how = '215' + (outage ? ' (outage)' : '') + ': ';
      /* Le compte naît sur un appareil qui a choisi ses réglages : il les garde, avec leur date. */
      const P = page('P');
      await wait(5);
      P.NL.state.setMeta(Object.assign({ xp: 20, reached: 3 }, chosen));
      const stamp = P.NL.state.meta().updatedAt;
      await P.signIn(email); await P.NL.sync.flush();
      const onServer = () => rowsFor('user_meta', P.NL.sync.user.id)[0].data;
      ok(!lost(P.NL.state.meta()) && !lost(onServer()) && onServer().updatedAt === stamp,
        how + 'the account created by a device that chose its settings did not keep them: ' + (lost(onServer()) || 'dated ' + onServer().updatedAt + ', not ' + stamp));
      await wait(5);
      const N = page('N');
      await wait(5);
      const it = items(N.NL)[0];
      N.NL.srs.grade(it, true, { ex: 'type' });
      N.NL.state.setMeta({ xp: 30 });     // le score de la séance, comme à sa fin
      N.NL.state.setMeta({ theme: 'light', dailyGoal: 10, sfx: false });
      const nm = N.NL.state.meta();
      ok(keys.every(k => nm[k] !== chosen[k]) && nm.updatedAt > stamp && nm.xp > 20 && nm.reached < 3,
        how + 'the fixture is wrong, the new device should hold other, newer settings, a higher score and a lower frontier');
      if (outage) {
        /* Le réseau tombe juste après la lecture des réglages du compte : le premier tirage et son
           envoi échouent. */
        const from = N.client.from;
        let reads = 0;
        N.client.from = table => { if (table === 'user_meta' && ++reads === 2) server.down = true; return from(table); };
      }
      await N.signIn(email);
      const uid = N.NL.sync.user.id;
      if (outage) {
        ok(server.down && N.store['vlaams/owner'] === uid && !rowsFor('srs_records', uid).some(r => r.item_id === it.id),
          how + 'the fixture is wrong, the network should drop after the account’s settings were read, with the device attached and nothing sent');
        const texts = items(N.NL).map(x => x.nl);
        ok(texts.indexOf('Ik heet Sam.') >= 0 && texts.indexOf('Ik woon in Brugge.') >= 0,
          how + 'while the first pull fails, the texts do not carry the account’s name and town');
        N.NL.state.creditDay(1);     // une séance pendant la panne : les réglages d'ici sont datés de maintenant
        server.down = false;
        await N.NL.sync.pull();
      }
      await N.NL.sync.flush();
      ok(N.NL.sync.status().pending === 0, how + 'the new device still has something to send');
      await P.NL.sync.pull();
      [['the new device', N.NL.state.meta()], ['the server', onServer()], ['the first device', P.NL.state.meta()]].forEach(([where, m]) => {
        ok(!lost(m), how + where + ' lost the account’s settings: ' + lost(m));
        ok(m.xp === 30 && m.reached === 3 && m.progress.reached === 3,
          how + where + ' did not keep the highest score and frontier: xp ' + m.xp + ', frontier ' + m.reached + '/' + m.progress.reached + ', not 30 and 3');
      });
      ok(N.NL.state.meta().sfx === false, how + 'the new device lost a setting the account lacks: sfx = ' + N.NL.state.meta().sfx);
      ok(!!N.NL.state.rec(it.id) && rowsFor('srs_records', uid).some(r => r.item_id === it.id) && !!P.NL.state.rec(it.id),
        how + 'the new device’s answer did not stay here, reach the server and reach the first device');
    };
    await joins('gagne@example.com', false);
    await joins('gagne-panne@example.com', true);
    console.log('  répondu, thème et objectif changés, puis connecté, avec ou sans panne : ' + keys.length + ' réglages du compte, ici, au serveur et sur l’autre appareil');
  }

  console.log('\nCOMPTE CRÉÉ PAR UN APPAREIL SEULEMENT OUVERT — ce que l’autre avait fait y arrive');
  {
    /* #213. Le téléphone n'a fait qu'ouvrir l'app : ses réglages n'ont pas de date. Sa ligne,
       envoyée datée de « maintenant », faisait refuser sans erreur par le serveur (keep_newer)
       celle de l'ordinateur, écrite avant. */
    const email = 'ouvert@example.com';
    const L = page('L');
    await wait(5);
    L.NL.state.setMeta({ learnerName: 'Alex', xp: 120, reached: 3 });
    L.NL.state.creditDay(5);
    await wait(5);
    const T = page('T');
    await wait(5);
    await T.signIn(email); await T.NL.sync.flush();
    const onServer = () => rowsFor('user_meta', T.NL.sync.user.id)[0].data;
    ok(!onServer().updatedAt && !onServer().learnerName && !onServer().xp, '213: the fixture is wrong, the phone that only opened the app sent dated settings or progress');
    await wait(5);
    await L.signIn(email); await L.NL.sync.flush();
    ok(L.NL.sync.status().pending === 0, '213: the laptop still has something to send');
    const kept = m => JSON.stringify([m.learnerName, m.xp, m.progress.reached, m.streak]);
    const want = JSON.stringify(['Alex', 120, 3, 1]);
    ok(kept(onServer()) === want, '213: the account created by a phone just opened refused the laptop’s name, XP, frontier and streak: the server has ' + kept(onServer()) + ', not ' + want);
    await T.NL.sync.pull();
    ok(kept(T.NL.state.meta()) === want, '213: the phone did not receive the laptop’s name, XP, frontier and streak: ' + kept(T.NL.state.meta()) + ', not ' + want);
    console.log('  prénom, XP, frontière et série de l’ordinateur : au serveur ' + kept(onServer()));
  }

  console.log('\nÉCRAN COMPTE');
  {
    const t = A.NL.t;
    ['accTitle', 'accSend', 'accSkip', 'accCheckMail', 'accVerify', 'accSignOut', 'syncNow', 'syncLocalOnly'].forEach(k =>
      ok(typeof t[k] === 'string' && t[k].length > 0, 'missing string ' + k));
    /* Un texte fixe, pas un second calcul : la langue lue ici est celle de l'appareil d'essai. */
    const AGO = { fr: 'il y a 3 h', en: '3 h ago' };
    ok(t.syncAgo(3 * 3600000) === AGO[A.NL.lang.current()], 'time units (' + A.NL.lang.current() + '): ' + t.syncAgo(3 * 3600000));
    ok(A.NL.tables.fr.syncAgo(3 * 3600000) === AGO.fr && A.NL.tables.en.syncAgo(3 * 3600000) === AGO.en, 'time units of the tables: ' + A.NL.tables.fr.syncAgo(3 * 3600000) + ' / ' + A.NL.tables.en.syncAgo(3 * 3600000));
    const html = A.NL.screens.compte.render();
    ok(html.includes('learner@example.com'), 'signed-in screen should show the address');
    ok(html.includes(t.accSignOut), 'signed-in screen should offer sign-out');
    const html2 = C.NL.screens.compte.render();
    ok(html2.includes(t.accTitle) || html2.includes(t.accSignedIn), 'account screen did not render');
  }

  console.log('\nUN MOT LISTÉ DANS DEUX UNITÉS — sa progression d’avant les alias');
  {
    /* Avant les alias, « meenemen » s'apprenait aussi sous dedag:w4, son second listage. Le
       seul appareil du compte tournait sur cette version-là : le serveur ne porte que la
       fiche de l'alias, à l'échelon 4, dite à voix haute. */
    const at = Date.now() - 3600000;
    const email = 'alias@example.com', kid = account(email).id;
    const metaAt = t => ({ dataVersion: 3, resetAt: EPOCH, xp: 0, reached: 0, scenariosDone: [], listenDone: [], progress: zero(), updatedAt: t });
    const fiche = (id, stage, t) => Object.assign(oldRec({ id, kind: 'word' }, t), { stage, reps: stage + 1, base: EPOCH });
    const aliasRec = t => Object.assign(fiche('dedag:w4', 4, t), { due: t + 3 * DAY, interval: 3 * DAY, ease: 2.6, said: true });
    const rung = (dev, id) => { const r = dev.NL.state.rec(id); return r ? r.stage : -1; };
    const row = (uid, id) => rowsFor('srs_records', uid).find(r => r.item_id === id);
    const onServer = id => row(kid, id);
    putRow('user_meta', { user_id: kid, updated_at: at, data: metaAt(at) });
    putRow('srs_records', { user_id: kid, item_id: 'dedag:w4', data: aliasRec(at), updated_at: at });

    /* Un appareil neuf se connecte : le mot a la progression de l'alias, et le serveur aussi. */
    const K1 = device('K1');
    await K1.boot(); await K1.signIn(email);
    const k = Object.assign({}, K1.NL.state.rec('bakker:w22'));
    ok(k.stage === 4 && k.said === true && k.folded === true,
      'a fresh device signing in to alias-only progress has meenemen (bakker:w22) at rung ' + rung(K1, 'bakker:w22') + ': not the alias record’s rung 4, said, folded');
    ok(!!onServer('bakker:w22') && onServer('bakker:w22').data.folded === true, 'the folded record of bakker:w22 did not reach the server');

    /* Un raté après le repli. Puis un onglet resté sur l'ancienne version réécrit la fiche de
       l'alias : le tirage suivant la ramène, plus récente. Le raté tient, ici et sur un
       appareil qui se connecte ensuite. */
    await wait(3);
    K1.NL.srs.grade(K1.NL.content.byId('bakker:w22'), false, { ex: 'type' });
    await K1.NL.sync.flush();
    const lapsed = rung(K1, 'bakker:w22');
    await wait(3);
    putRow('srs_records', { user_id: kid, item_id: 'dedag:w4', data: aliasRec(Date.now()), updated_at: Date.now() });
    await K1.NL.sync.pull();
    const held = rung(K1, 'bakker:w22');
    ok(lapsed === 2 && held === 2, 'a miss after the fold left meenemen at rung ' + lapsed + ', and the pull that brought the alias record back put it at rung ' + held + ': the miss did not hold');
    const K2 = device('K2');
    await K2.boot(); await K2.signIn(email);
    const second = rung(K2, 'bakker:w22');
    ok(second === 2, 'a second device signing in has meenemen at rung ' + second + ', not 2: it folded the alias record again over the miss');

    /* Un troisième appareil, fermé depuis l'ancienne version, garde la fiche de l'alias.
       Entre-temps, une remise à zéro sur K1. Il s'ouvre sur cette version, toujours connecté :
       il ne replie pas au chargement, son tirage efface d'abord la fiche de l'alias, qui descend
       de l'ancienne remise à zéro, et le repli de la fin du tirage ne trouve rien. */
    await wait(3);
    K1.NL.state.resetProgress();
    await K1.NL.sync.flush();
    await wait(3);
    const K3 = device('K3', { whole: true, store: {
      'vlaams/fallback': JSON.stringify({ srs: [aliasRec(at)], custom: [], log: [], meta: metaAt(at) }),
      'vlaams/owner': kid,
      'sb-session': JSON.stringify({ user: account(email) })
    } });
    await wait(30);
    const left = rowsFor('srs_records', kid).map(r => r.item_id);
    ok(rung(K3, 'bakker:w22') < 0 && rung(K3, 'dedag:w4') < 0 && left.length === 0,
      'after a reset, a device that held an alias record has meenemen at rung ' + rung(K3, 'bakker:w22') + ', and the server holds ' + (left.join(', ') || 'nothing') + ': a fold outlived the reset');

    /* Une sauvegarde faite sur l'ancienne version : la fiche de l'alias, sans marque. Rendue
       depuis les réglages, elle se replie, et le repli part au serveur. */
    K3.fields['backup-in'] = JSON.stringify({ app: 'vlaams-onderweg', v: 1, at, meta: metaAt(at), srs: [aliasRec(at)], custom: [], log: [] });
    K3.tap({ act: 'paste-backup' });
    K3.tap({ act: 'import-yes' });
    await wait(20);
    const b = K3.NL.state.rec('bakker:w22');
    ok(!!b && b.stage === 4 && b.said === true && b.folded === true,
      'a backup from before the aliases, restored, has meenemen at rung ' + rung(K3, 'bakker:w22') + ': not its alias record’s rung 4, said, folded');
    ok(!!onServer('bakker:w22') && onServer('bakker:w22').data.folded === true, 'the record folded from a restored backup did not reach the server');
    console.log('  appareil neuf : échelon ' + k.stage + ', ' + held + ' après un raté, ' + second + ' sur un second appareil ; remise à zéro : ' + (left.join(', ') || 'rien') + ' ; sauvegarde rendue : échelon ' + rung(K3, 'bakker:w22'));

    /* Des copies d'avant sur un second appareil. P4 se connecte, replie, et fait monter
       « meenemen » à l'échelon 3. K4, fermé depuis l'ancienne version, porte encore les deux
       fiches d'avant et s'ouvre connecté : il prend l'échelon 3, et ne rend pas au serveur
       celui d'avant. */
    const copies = () => [fiche('bakker:w22', 1, at), fiche('dedag:w4', 2, at)];
    const serverRung = (uid, id) => { const r = row(uid, id); return r ? r.data.stage : -1; };
    const kept = (srs, mail) => {
      const store = { 'vlaams/fallback': JSON.stringify({ srs, custom: [], log: [], meta: metaAt(at) }) };
      if (mail) { store['vlaams/owner'] = account(mail).id; store['sb-session'] = JSON.stringify({ user: account(mail) }); }
      return store;
    };
    const two = 'alias-two@example.com', tid = account(two).id;
    putRow('user_meta', { user_id: tid, updated_at: at, data: metaAt(at) });
    copies().forEach(r => putRow('srs_records', { user_id: tid, item_id: r.id, data: r, updated_at: at }));
    const P4 = device('P4');
    await P4.boot(); await P4.signIn(two);
    await wait(3);
    P4.NL.srs.grade(P4.NL.content.byId('bakker:w22'), true, { ex: 'type' });
    await P4.NL.sync.flush();
    const climbed = rung(P4, 'bakker:w22');
    await wait(3);
    const K4 = device('K4', { whole: true, store: kept(copies(), two) });
    await wait(30);
    ok(climbed === 3 && rung(K4, 'bakker:w22') === 3 && serverRung(tid, 'bakker:w22') === 3,
      'a device reopened on copies from before has meenemen at rung ' + rung(K4, 'bakker:w22') + ' and the server at ' + serverRung(tid, 'bakker:w22') + ', after another device took it to rung ' + climbed + ': its fold went over newer progress');

    /* Un onglet resté sur l'ancienne version a fait monter dedag:w4 à l'échelon 4 après la
       dernière synchro de K5. K5 s'ouvre connecté sur ses copies d'avant : le tirage apporte
       la fiche de l'alias, et le mot en prend l'échelon, ici et au serveur. */
    const three = 'alias-three@example.com', hid = account(three).id;
    putRow('user_meta', { user_id: hid, updated_at: at, data: metaAt(at) });
    putRow('srs_records', { user_id: hid, item_id: 'bakker:w22', data: fiche('bakker:w22', 1, at), updated_at: at });
    putRow('srs_records', { user_id: hid, item_id: 'dedag:w4', data: fiche('dedag:w4', 4, at + 60000), updated_at: at + 60000 });
    const K5 = device('K5', { whole: true, store: kept(copies(), three) });
    await wait(30);
    const f5 = K5.NL.state.rec('bakker:w22') || {};
    ok(f5.stage === 4 && f5.folded === true && serverRung(hid, 'bakker:w22') === 4,
      'a device reopened on copies from before, with a newer alias record on the server, has meenemen at rung ' + rung(K5, 'bakker:w22') + ', folded ' + f5.folded + ', and the server at ' + serverRung(hid, 'bakker:w22') + ': not the alias record’s rung 4, folded');

    /* Un appareil sans compte porte les mêmes copies d'avant : il replie au chargement, puis
       rejoint le compte de P4. Son repli date des fiches qu'il replie, pas du chargement :
       l'échelon 3 de P4, plus récent, passe devant. */
    const K6 = device('K6', { whole: true, store: kept(copies()) });
    await wait(10);
    const alone = rung(K6, 'bakker:w22');
    await K6.signIn(two);
    await wait(20);
    ok(alone === 2 && rung(K6, 'bakker:w22') === 3 && serverRung(tid, 'bakker:w22') === 3,
      'a device without an account folded meenemen to rung ' + alone + ', and after joining an account where another device took it to rung ' + climbed + ', has it at rung ' + rung(K6, 'bakker:w22') + ' and the server at ' + serverRung(tid, 'bakker:w22') + ': its fold went over newer progress');
    console.log('  copies d’avant : échelon ' + rung(K4, 'bakker:w22') + ' sur un appareil rouvert, ' + rung(K5, 'bakker:w22') + ' quand l’alias est plus récent au serveur, ' + rung(K6, 'bakker:w22') + ' sur un appareil sans compte qui rejoint le compte (' + alone + ' avant)');
  }

  /* Le cours a plus de mille éléments : une fiche par élément fait deux pages, et une lecture par
     pages sans ordre peut les faire se chevaucher et laisser une ligne de côté. */
  console.log('\nTIRER PLUSIEURS PAGES');
  {
    const P = device('P');
    await P.boot();
    await P.signIn('pages@example.com');
    const pid = account('pages@example.com').id, now = Date.now(), N = 2300;
    const ids = Array.from({ length: N }, (_, i) => 'page:w' + i);
    ids.forEach((id, i) => {
      putRow('srs_records', { user_id: pid, item_id: id, updated_at: now, data: { id, kind: 'word', stage: 1, due: now + DAY, base: now } });
      putRow('custom_words', { user_id: pid, id: 'mine' + i, updated_at: now, deleted: false, data: { nl: 'woord' + i, en: 'word', kind: 'word' } });
      putRow('review_log', { user_id: pid, t: now - i, item_id: id, data: { id, t: now - i, ok: true, stage: 1, kind: 'word', ex: 'type', base: now } });
    });
    server.unstable = true;
    await P.NL.sync.pull();
    server.unstable = false;
    const recs = ids.filter(id => P.NL.state.rec(id)).length;
    const words = new Set(P.NL.state.customs().map(c => c.id)).size;
    const logs = new Set(P.NL.state.logs().map(l => l.t + '|' + l.id)).size;
    ok(recs === N, 'a pull over three pages kept ' + recs + ' records of ' + N);
    ok(words === N, 'a pull over three pages kept ' + words + ' own words of ' + N);
    ok(logs === N, 'a pull over three pages kept ' + logs + ' review lines of ' + N);
    console.log('  ' + recs + ' fiches, ' + words + ' mots à soi, ' + logs + ' lignes de journal sur ' + N);
  }

  /* #218. Ce qui attend d'être envoyé ne se perd pas et ne change jamais de compte. */
  const onFor = (uid, its) => t => rowsFor(t, uid).filter(r => its.some(it => it.id === r.item_id)).length;
  const stored = dev => JSON.parse(dev.store['vlaams/outbox'] || '{"recs":{},"customs":{},"logs":[]}');
  /* Une étape arrêtée parce que le compte a changé ne s'annonce pas comme une erreur. */
  const quiet = dev => dev.NL.sync.status().lastError === null && dev.NL.sync.status().state !== 'error';
  const said = dev => ' (« ' + dev.NL.sync.status().lastError + ' », ' + dev.NL.sync.status().state + ')';
  /* La question d'un appareil retenu (#218) : null, ou { n }. « Continuer et effacer » et « Arrêter ici » ; sans elles, rien ne
     se fait, et le test échoue sur ce qu'il vérifie ensuite. */
  const heldOf = dev => dev.NL.sync.status().held;
  const confirm = dev => (dev.NL.sync.confirmHeld ? dev.NL.sync.confirmHeld() : Promise.resolve());
  const stop = dev => (dev.NL.sync.leave ? dev.NL.sync.leave() : Promise.resolve());

  console.log('\nUNE PAGE FERMÉE PENDANT UN ENVOI');
  {
    /* doFlush vidait la boîte stockée avant d'envoyer : une page fermée avant la réponse du serveur
       perdait ce qu'elle envoyait. */
    const D = device('Dm');
    await D.boot(); await D.signIn('closed-mid-send@example.com');
    const did = D.NL.sync.user.id, mine = oi.slice(60, 63), on = onFor(did, oi.slice(60, 64));
    const h = hold(D, 'srs_records', 'upsert');
    mine.forEach(it => D.NL.srs.grade(it, true, { ex: 'type' }));
    D.NL.state.addCustom({ id: 'x-midsend', nl: 'de frieten', fr: 'les frites' });
    /* Une conversation finie, comme scenario.js la finit : des réglages partent aussi. */
    const m0 = D.NL.state.meta();
    D.NL.state.setMeta({ scenariosDone: (m0.scenariosDone || []).concat('bakker'), xp: (m0.xp || 0) + 12 });
    D.NL.state.creditDay();
    D.NL.sync.flush();
    await wait(450);                            // la copie locale s'écrit en différé
    ok(h.started, 'the fixture is wrong: the send did not start');
    const kept = b => JSON.stringify([Object.keys(b.recs).length, b.logs.length, b.customs['x-midsend'] === 1]);
    ok(kept(stored(D)) === kept({ recs: { a: 1, b: 1, c: 1 }, logs: [1, 2, 3], customs: { 'x-midsend': 1 } }),
      '218: while the send runs, the stored outbox holds ' + kept(stored(D)) + ' (records, answers, word), not the 3 records, 3 answers and the word being sent');
    ok(left(D).n === 4 && left(D).any === true, '218: while the send runs, ' + JSON.stringify(left(D)) + ' waits, not the 3 answers and the word being sent');
    /* Une réponse donnée pendant que l'envoi attend réécrit la boîte stockée : elle garde ce qui part. */
    D.NL.srs.grade(oi[63], true, { ex: 'type' });
    await wait(450);
    ok(kept(stored(D)) === kept({ recs: { a: 1, b: 1, c: 1, d: 1 }, logs: [1, 2, 3, 4], customs: { 'x-midsend': 1 } }),
      '218: an answer given while the send runs left the stored outbox with ' + kept(stored(D)) + ' (records, answers, word), not the 3 being sent, the word and the new one');
    ok(stored(D).meta === true, '218: an answer given while the send runs left the stored outbox without the settings being sent');
    ok(left(D).n === 5, '218: an answer given while the send runs counts ' + JSON.stringify(left(D)) + ', not 5');
    /* La page se ferme avant la réponse ; rouverte, tout attend encore, puis arrive une fois. */
    const D2 = device('Dm2', { store: clone(D.store) });
    await D2.NL.state.open();
    ok(left(D2).n === 5 && left(D2).any === true, '218: reopened after closing mid-send, ' + JSON.stringify(left(D2)) + ' waits, not the 4 answers and the word');
    D2.NL.content.refresh(); D2.NL.ui.bind(D2.root);
    await D2.NL.sync.init(); await wait(30);
    ok(on('srs_records') === 4 && on('review_log') === 4 && rowsFor('custom_words', did).filter(r => r.id === 'x-midsend').length === 1,
      '218: reopened, the page did not send what the closed one was sending, once: ' + on('srs_records') + ' record(s), ' + on('review_log') + ' answer(s) on the server');
    ok(left(D2).n === 0 && left(D2).any === false && D2.NL.sync.status().pending === 0, '218: once sent, ' + JSON.stringify(left(D2)) + ' still waits');
    const dm = rowsFor('user_meta', did)[0];
    ok(dm && (dm.data.progress.scenariosDone || []).indexOf('bakker') >= 0,
      '218: reopened, the page did not send the conversation the closed one was sending');
    /* La même page, restée ouverte : une remise à zéro pressée pendant l'envoi retire de ce qui est
       stocké les réponses effacées ; le mot, qu'elle garde, attend encore, et la remise à zéro aussi. */
    D.NL.state.resetProgress();
    ok(stored(D).logs.length === 0 && Object.keys(stored(D).recs).length === 0 && left(D).n === 1,
      '218: a reset pressed during the send left ' + stored(D).logs.length + ' erased answer(s) stored, and counts ' + left(D).n + ', not the word alone');
    ok(stored(D).reset > 0, '218: a reset pressed during the send is not in the stored outbox');
    console.log('  fermée en plein envoi : tout attend au chargement suivant, puis arrive une fois');
  }

  console.log('\nUN AUTRE COMPTE ARRIVE PENDANT UN ENVOI');
  {
    /* 1. Un envoi en route pour le premier compte quand le second arrive, comme supabase-js relaie une
       connexion faite dans un autre onglet : la requête part avec la session du second, le serveur la
       refuse, et l'échec remettait les réponses du premier dans la boîte du second. */
    const E = device('Em');
    await E.boot(); await E.signIn('mid-send-first@example.com');
    const first = E.NL.sync.user.id, mine = oi.slice(64, 67);
    const h = hold(E, 'srs_records', 'upsert');
    mine.forEach(it => E.NL.srs.grade(it, true, { ex: 'type' }));
    E.NL.sync.flush();
    await wait(5);
    ok(h.started, 'the fixture is wrong: the send did not start');
    E.client.auth.verifyOtp({ email: 'mid-send-second@example.com', token: '123456', type: 'email' });
    await wait(5);
    ok(E.store['vlaams/owner'] === first && E.NL.state.seenCount() === 3,
      '218: the device was judged while a send was in flight: owner ' + E.store['vlaams/owner'] + ', ' + E.NL.state.seenCount() + ' record(s) left of the first account’s 3');
    h.release();
    await wait(30);
    /* L'envoi a échoué : les trois réponses du premier, revenues dans sa boîte, ne sont jamais parties. L'appareil le demande, et
       la personne continue (D114). */
    ok(JSON.stringify(heldOf(E)) === JSON.stringify({ n: 3 }),
      '218: the first account’s 3 answers, back in the outbox after the send failed, are deleted without asking: held is ' + JSON.stringify(heldOf(E)) + ', not { n: 3 }');
    await confirm(E);
    await E.NL.sync.flush();
    const second = E.NL.sync.user.id, theirs = onFor(second, mine);
    ok(second !== first && E.store['vlaams/owner'] === second, 'the fixture is wrong: the second account did not take the device');
    ok(theirs('srs_records') + theirs('review_log') === 0,
      '218: the second account, arrived mid-send, received ' + theirs('srs_records') + ' record(s) and ' + theirs('review_log') + ' answer(s) of the first');
    ok(E.NL.state.seenCount() === 0 && left(E).n === 0 && stored(E).logs.length === 0,
      '218: after the second account arrived mid-send, the device holds ' + E.NL.state.seenCount() + ' record(s) of the first, counts ' + left(E).n + ' and stores ' + stored(E).logs.length + ' answer(s) to send');

    /* 2. Un tirage en route pour le premier compte : ses fiches arrivent après le second, et entraient sur
       l'appareil, au compte du second. */
    const G = device('Gm');
    await G.boot(); await G.signIn('mid-pull-first@example.com');
    const gA = G.NL.sync.user.id, theirsOnServer = oi.slice(68, 71), now = Date.now();
    theirsOnServer.forEach(it => putRow('srs_records', { user_id: gA, item_id: it.id, updated_at: now,
      data: Object.assign(oldRec(it, now), { stage: 1, reps: 1, base: EPOCH }) }));
    const r = hold(G, 'srs_records', 'read');
    const pulling = G.NL.sync.pull();
    await wait(5);
    ok(r.started, 'the fixture is wrong: the pull did not start reading the records');
    G.client.auth.verifyOtp({ email: 'mid-pull-second@example.com', token: '123456', type: 'email' });
    await wait(30);
    r.release();
    await pulling; await wait(10);
    const came = theirsOnServer.filter(it => !!G.NL.state.rec(it.id)).length;
    ok(G.NL.sync.user.id !== gA && came === 0, '218: a pull made for the first account, answered after the second arrived, put ' + came + ' of its records on the second account’s device');

    /* 3. Chaque autre lecture et chaque effacement du même tirage, tenus à leur tour : ce qui arrive
       après le second n'entre pas sur son appareil, n'y défait rien, et ne s'annonce pas. prep prépare le
       premier compte ; meanwhile agit pour le second, arrivé, avant la réponse. */
    const midPull = async (tag, table, prep, meanwhile) => {
      const dev = device('Gm-' + tag);
      await dev.boot(); await dev.signIn('mid-pull-' + tag + '@example.com');
      const a = dev.NL.sync.user.id;
      prep(dev, a);
      const r = hold(dev, table, 'read');
      const pulling = dev.NL.sync.pull();
      await wait(5);
      ok(r.started, 'the fixture is wrong: the pull did not reach ' + table + ' (' + tag + ')');
      dev.client.auth.verifyOtp({ email: 'mid-pull-' + tag + '-second@example.com', token: '123456', type: 'email' });
      await wait(30);
      if (heldOf(dev)) await confirm(dev);       // ce que le premier n'a pas reçu (une remise à zéro) : la personne continue
      ok(dev.NL.sync.user.id !== a && dev.store['vlaams/owner'] === dev.NL.sync.user.id, 'the fixture is wrong: the second account did not take the device (' + tag + ')');
      if (meanwhile) meanwhile(dev);
      r.release();
      await pulling; await wait(10);
      ok(quiet(dev), '218: a pull stopped because the account changed (' + tag + ') reported an error' + said(dev));
      return dev;
    };
    /* Le premier compte porte au serveur une remise à zéro plus récente que l'appareil ; effacer ce qui
       précède l'époque, pour des réglages de l'ancien moteur, se fait avant de la comparer. */
    const laterReset = extra => (dev, a) => {
      const row = rowsFor('user_meta', a)[0], at = Date.now() + 60000;
      dev.cut = at;
      putRow('user_meta', Object.assign({}, row, { updated_at: at, data: Object.assign({}, row.data, { resetAt: at, updatedAt: at }, extra) }));
    };
    const Gs = await midPull('settings', 'user_meta', laterReset({}));
    ok(Gs.NL.state.meta().resetAt < Gs.cut, '218: the first account’s reset, read before the second arrived, reset the second account’s device');
    const Ge = await midPull('epoch', 'srs_records', laterReset({ dataVersion: 2 }));
    ok(Ge.NL.state.meta().resetAt < Ge.cut, '218: the first account’s reset, after the erase of its old-engine rows answered once the second arrived, reset the second account’s device');
    const Gw = await midPull('words', 'custom_words', (dev, a) => putRow('custom_words', { user_id: a, id: 'x-first-word', updated_at: Date.now(), deleted: false,
      data: { id: 'x-first-word', nl: 'de pint', fr: 'la bière', kind: 'word', unit: 'eigen', level: 'eigen' } }));
    ok(!Gw.NL.state.customs().some(c => c.id === 'x-first-word'), '218: a pull for the first account, answered after the second arrived, put its own word on the second account’s device');
    const firstLogs = oi.slice(95, 97), logAt = Date.now() - 60000;
    const Gl = await midPull('logs', 'review_log', (dev, a) => firstLogs.forEach((it, i) => putRow('review_log',
      { user_id: a, t: logAt + i, item_id: it.id, data: Object.assign(oldLog(it, logAt + i), { base: EPOCH }) })));
    const cameLogs = Gl.NL.state.logs().filter(l => firstLogs.some(it => it.id === l.id)).length;
    ok(cameLogs === 0, '218: a pull for the first account, answered after the second arrived, put ' + cameLogs + ' of its answers on the second account’s device');
    /* Une remise à zéro du premier, pressée avant le tirage : son effacement répond après le second, qui a
       pressé la sienne, hors ligne, entre-temps. */
    const Gr = await midPull('reset', 'srs_records', dev => dev.NL.state.resetProgress(),
      dev => { dev.offline(true); dev.NL.state.resetProgress(); });
    ok(stored(Gr).reset > 0 && left(Gr).any === true, '218: the erase of the first account’s reset, answered after the second arrived, dropped the reset the second pressed: ' + stored(Gr).reset + ', ' + JSON.stringify(left(Gr)));
    console.log('  arrivé en plein envoi ou en plein tirage, le second compte ne reçoit rien du premier');
  }

  console.log('\nDEUX PAGES SUR UN STOCKAGE — le compte change dans l’une');
  {
    /* Deux onglets de la même app : le second passe à un autre compte. Le premier porte encore, en
       mémoire, les réponses et les fiches du premier compte ; il les envoyait au second. */
    const P1 = device('Tp1');
    await P1.boot(); await P1.signIn('tabs-first@example.com');
    const first = P1.NL.sync.user.id, mine = oi.slice(72, 75);
    const P2 = device('Tp2', { store: P1.store });   // un second onglet : le même localStorage, la même session
    await P2.boot(); await wait(20);
    ok(P2.NL.sync.user && P2.NL.sync.user.id === first, 'the fixture is wrong: the second tab is not signed in to the first account');
    /* Le premier onglet envoie ses réponses ; l'envoi est en route quand l'autre change de compte. */
    const h = hold(P1, 'srs_records', 'upsert');
    mine.forEach(it => P1.NL.srs.grade(it, true, { ex: 'type' }));
    P1.NL.sync.flush();
    await wait(450);
    ok(h.started, 'the fixture is wrong: the first tab’s send did not start');
    await P2.signIn('tabs-second@example.com');
    /* Ce que le premier onglet envoie n'est pas encore au compte, et le second ne l'a que dans la boîte stockée : il le compte,
       demande, et la personne continue (D114). */
    ok(JSON.stringify(heldOf(P2)) === JSON.stringify({ n: 3 }),
      '218: the second tab, switching account, did not count from the stored outbox the 3 answers the first tab is sending: held is ' + JSON.stringify(heldOf(P2)) + ', not { n: 3 }');
    await confirm(P2);
    const second = P2.NL.sync.user.id;
    ok(second !== first && P1.store['vlaams/owner'] === second, 'the fixture is wrong: the second tab did not take the device');
    P1.fire('storage');                         // le navigateur dit à la première page qu'une autre a écrit
    ok(P1.reloads === 1, '218: the first tab did not reload when the other gave the device to another account: ' + P1.reloads + ' reload(s)');
    /* La page ne s'est pas encore rechargée : l'envoi en route échoue (il part avec la session du second),
       elle envoie encore, la connexion lui est relayée, et elle répond encore une fois. */
    h.release(); await wait(20);
    ok(left(P1).n === 0, '218: the first tab’s failed send put its ' + left(P1).n + ' answer(s) back, on a device another account owns');
    /* Elle répond encore, puis tire et envoie : rien ne part au serveur, pas même une lecture. */
    P1.NL.srs.grade(oi[83], true, { ex: 'type' });
    const asked = watch(P1);
    await P1.NL.sync.pull(); await P1.NL.sync.flush();
    ok(asked.n === 0, '218: the first tab, the device given to another account, made ' + asked.n + ' request(s) to pull and send');
    P1.client.auth.verifyOtp({ email: 'tabs-second@example.com', token: '123456', type: 'email' });   // supabase-js relaie la connexion
    await wait(30);
    P1.NL.srs.grade(oi[75], true, { ex: 'type' });
    await wait(20);
    const all = mine.concat([oi[75], oi[83]]);
    const got = uid => onFor(uid, all)('srs_records') + onFor(uid, all)('review_log');
    ok(got(second) === 0 && got(first) === 0, '218: the first tab sent ' + got(second) + ' row(s) of its answers to the second account and ' + got(first) + ' to the first');
    ok(!stored(P1).logs.some(l => all.some(it => it.id === l.id)), '218: the first tab stored its answers in the outbox of the device the second account owns');

    /* Deux onglets neufs d'un compte ; away : le second passe à un autre compte, et le navigateur le dit au
       premier. */
    const tabs = async tag => {
      const T1 = device('T1-' + tag);
      await T1.boot(); await T1.signIn('tabs-' + tag + '@example.com');
      const T2 = device('T2-' + tag, { store: T1.store });
      await T2.boot(); await wait(20);
      return { T1, T2, first: T1.NL.sync.user.id };
    };
    const away = async (t, tag) => {
      await t.T2.signIn('tabs-' + tag + '-second@example.com');
      if (heldOf(t.T2)) await confirm(t.T2);    // ce que le premier onglet envoie encore : la personne continue
      t.T1.fire('storage');
    };

    /* 2. L'envoi du premier onglet part avec la session du premier compte ; sa réponse arrive après que
       l'autre a donné l'appareil au second. Les réglages du premier compte, que l'envoi fusionnait alors,
       s'écrivaient dans le stockage de l'appareil, et ses fiches avec eux. */
    {
      const t = await tabs('late'), theirs = oi.slice(84, 87);
      /* Au serveur, les réglages du premier compte portent un prénom que l'appareil n'a pas encore. */
      const row = rowsFor('user_meta', t.first)[0], later = Date.now() + 60000;
      putRow('user_meta', Object.assign({}, row, { updated_at: later, data: Object.assign({}, row.data, { learnerName: 'Premier', updatedAt: later }) }));
      const w = watch(t.T1), h = hold(t.T1, 'srs_records', 'answer');
      theirs.forEach(it => t.T1.NL.srs.grade(it, true, { ex: 'type' }));
      t.T1.NL.state.setMeta({ theme: 'dark' });
      t.T1.NL.sync.flush();
      await wait(450);
      ok(h.started && onFor(t.first, theirs)('srs_records') === 3, 'the fixture is wrong: the first tab’s records did not go out with its session');
      await away(t, 'late');
      await wait(450);
      const onDevice = () => {   // le stockage de l'appareil : les fiches du premier compte, et le prénom
        const f = JSON.parse(t.T1.store['vlaams/fallback'] || '{}');
        return JSON.stringify([(f.srs || []).filter(r => theirs.some(it => it.id === r.id)).length, (f.meta && f.meta.learnerName) || '']);
      };
      ok(t.T1.reloads === 1 && onDevice() === '[0,""]', 'the fixture is wrong: before the answer, the device holds ' + onDevice() + ', and the first tab reloaded ' + t.T1.reloads + ' time(s)');
      h.release(); await wait(450);
      ok(onDevice() === '[0,""]', '218: a send answered after the other tab gave the device to another account wrote the first account’s records and name into the device’s storage: ' + onDevice());
      ok(!w.up.user_meta && !w.up.review_log && quiet(t.T1), '218: a send answered after the other tab gave the device to another account went on: ' + JSON.stringify(w.up) + said(t.T1));
    }

    /* 3. Chaque étape de l'envoi, tenue à son tour — la lecture des réglages, puis les fiches, les mots à soi
       et les réglages : après sa réponse, aucun envoi ne suit, et rien ne s'annonce. */
    for (const [table, kind] of [['user_meta', 'read'], ['srs_records', 'answer'], ['custom_words', 'answer'], ['user_meta', 'answer']]) {
      const tag = table + '-' + kind, t = await tabs(tag);
      const w = watch(t.T1), h = hold(t.T1, table, kind);
      oi.slice(87, 89).forEach(it => t.T1.NL.srs.grade(it, true, { ex: 'type' }));
      t.T1.NL.state.addCustom({ id: 'x-walk', nl: 'de wafel', fr: 'la gaufre' });
      t.T1.NL.state.creditDay();
      t.T1.NL.sync.flush();
      await wait(20);
      ok(h.started, 'the fixture is wrong: the send did not reach ' + tag);
      await away(t, tag);
      const was = JSON.stringify(w.up);
      h.release(); await wait(30);
      ok(JSON.stringify(w.up) === was && quiet(t.T1),
        '218: after ' + tag + ' answered, the other tab having given the device to another account, the sends went from ' + was + ' to ' + JSON.stringify(w.up) + said(t.T1));
    }

    /* 4. Plus de 500 fiches partent en plusieurs fois : la réponse de la première fois arrive après le
       second compte, et la seconde fois ne part pas. */
    {
      const t = await tabs('chunks'), many = oi.slice(100, 601);
      ok(many.length === 501, 'the fixture is wrong: the course has fewer than 601 items');
      many.forEach(it => t.T1.NL.state.setRec(oldRec(it, Date.now())));
      const w = watch(t.T1), h = hold(t.T1, 'srs_records', 'answer');
      t.T1.NL.sync.flush();
      await wait(20);
      ok(h.started, 'the fixture is wrong: the first 500 records did not go out');
      await away(t, 'chunks');
      h.release(); await wait(30);
      ok(w.up.srs_records === 1 && quiet(t.T1), '218: after the first 500 records answered, the other tab having given the device to another account, ' +
        (w.up.srs_records - 1) + ' more send(s) of records went out' + said(t.T1));
    }
    console.log('  l’autre onglet se recharge ; son envoi échoué ne revient pas, et il n’envoie ni ne stocke plus rien');
  }

  console.log('\nCE QUI ATTEND D’ÊTRE ENVOYÉ — unsent()');
  {
    const U = device('Un');
    await U.boot(); await U.signIn('unsent@example.com');
    const uidU = U.NL.sync.user.id, mine = oi.slice(76, 79);
    ok(left(U).n === 0 && left(U).any === false, '218: right after signing in, ' + JSON.stringify(left(U)) + ' waits');
    /* Trois réponses, connecté, le réseau perdu. */
    U.offline(true);
    mine.forEach(it => U.NL.srs.grade(it, true, { ex: 'type' }));
    ok(left(U).n === 3 && left(U).any === true, '218: three answers given offline count as ' + JSON.stringify(left(U)) + ', not n 3');
    U.NL.sync.queueAll();
    ok(left(U).n === 3 && stored(U).logs.length === 3, '218: queueAll queued the answers twice: ' + stored(U).logs.length + ' line(s) stored, n ' + left(U).n);
    /* Le réseau revient, l'envoi part, puis échoue : tout revient, une fois. */
    const f = hold(U, 'srs_records', 'upsert');
    U.offline(false);
    await wait(5);
    ok(f.started && left(U).n === 3 && stored(U).logs.length === 3,
      '218: while the send runs, n is ' + left(U).n + ' and ' + stored(U).logs.length + ' line(s) are stored, not 3');
    f.fail(); await U.NL.sync.flush();
    ok(left(U).n === 3 && stored(U).logs.length === 3, '218: after a failed send, n is ' + left(U).n + ' and ' + stored(U).logs.length + ' line(s) are stored, not 3');
    await U.NL.sync.flush();
    ok(left(U).n === 0 && left(U).any === false && stored(U).logs.length === 0 && onFor(uidU, mine)('review_log') === 3,
      '218: once sent, ' + JSON.stringify(left(U)) + ' waits, ' + onFor(uidU, mine)('review_log') + ' answer(s) on the server');
    /* Un thème changé seul, hors ligne : rien de ce qui a été gagné n'attend. */
    U.offline(true);
    U.NL.state.setMeta({ theme: 'dark' });
    ok(left(U).n === 0 && left(U).any === false, '218: a theme changed alone counts as ' + JSON.stringify(left(U)) + ', not any false');
    /* Une conversation faite hors ligne, finie comme scenario.js la finit : aucune réponse, mais la
       progression et l'XP attendent ; après un rechargement aussi. */
    const m = U.NL.state.meta();
    U.NL.state.setMeta({ scenariosDone: (m.scenariosDone || []).concat('bakker'), xp: (m.xp || 0) + 12 });
    U.NL.state.creditDay();
    ok(left(U).n === 0 && left(U).any === true, '218: a conversation done offline counts as ' + JSON.stringify(left(U)) + ', not n 0 and any true');
    await wait(450);
    const U2 = device('Un2', { store: clone(U.store) });
    await U2.NL.state.open();
    ok(left(U2).n === 0 && left(U2).any === true, '218: after a reload, the conversation done offline counts as ' + JSON.stringify(left(U2)));
    U.offline(false); await U.NL.sync.flush();
    ok(left(U).any === false && rowsFor('user_meta', uidU)[0].data.progress.scenariosDone.indexOf('bakker') >= 0,
      '218: once sent, the conversation still waits: ' + JSON.stringify(left(U)));
    /* Rien n'attend. Rechargée hors ligne, le compte illisible : ce que l'appareil a, le compte l'a ; un
       thème changé seul ne compte pas. */
    await wait(450);
    const U3 = device('Un3', { store: clone(U.store) });
    U3.offline(true); server.failNext = 'user_meta';
    await U3.boot(); await wait(20);
    ok(server.failNext === null && U3.NL.sync.user && U3.NL.sync.user.id === uidU, 'the fixture is wrong: the reloaded page read the account’s settings, or is not signed in');
    U3.NL.state.setMeta({ theme: 'light' });
    ok(left(U3).n === 0 && left(U3).any === false, '218: reloaded with nothing waiting, the account unread, a theme changed alone counts as ' + JSON.stringify(left(U3)));
    /* Envoyée, la conversation est au compte : un thème changé seul, ensuite, ne compte pas. */
    U.offline(true);
    U.NL.state.setMeta({ theme: 'light' });
    ok(left(U).n === 0 && left(U).any === false, '218: once the conversation is sent, a theme changed alone counts as ' + JSON.stringify(left(U)));
    /* Rechargée avec ce thème en attente : le tirage lit les réglages du compte, et pendant l'envoi qui suit,
       le thème seul ne compte pas. */
    await wait(450);
    const U4 = device('Un4', { store: clone(U.store) });
    await U4.NL.state.open(); U4.NL.content.refresh(); U4.NL.ui.bind(U4.root);
    const booting = U4.NL.sync.init(), u4 = hold(U4, 'user_meta', 'upsert');   // le client existe dès l'appel
    await booting; await wait(30);
    ok(u4.started && U4.NL.sync.status().pending === 0, 'the fixture is wrong: the reloaded page did not start sending its settings');
    ok(left(U4).n === 0 && left(U4).any === false, '218: reloaded with a theme waiting, the account read, a theme alone counts as ' + JSON.stringify(left(U4)) + ' during the send');
    /* Une fiche changée sans réponse, hors ligne : elle attend. */
    U.NL.state.setRec(Object.assign({}, U.NL.state.rec(mine[0].id), { stage: 2 }));
    ok(left(U).n === 0 && left(U).any === true, '218: a record changed without an answer counts as ' + JSON.stringify(left(U)) + ', not any true');

    /* Une remise à zéro pressée pendant un envoi qui échoue attend encore ; l'envoi suivant efface au
       serveur ce qui la précède. */
    const R = device('Ur');
    await R.boot(); await R.signIn('unsent-reset@example.com');
    const uidR = R.NL.sync.user.id, before = oi.slice(91, 94), onR = onFor(uidR, before);
    before.forEach(it => R.NL.srs.grade(it, true, { ex: 'type' }));
    await R.NL.sync.flush();
    ok(onR('srs_records') === 3 && onR('review_log') === 3, 'the fixture is wrong: the answers before the reset did not reach the server');
    const rf = hold(R, 'srs_records', 'upsert');
    R.NL.srs.grade(oi[94], true, { ex: 'type' });
    R.NL.sync.flush(); await wait(5);
    ok(rf.started, 'the fixture is wrong: the send did not start');
    R.NL.state.resetProgress();
    rf.fail(); await R.NL.sync.flush();
    ok(stored(R).reset > 0 && left(R).any === true, '218: a reset pressed during a send that failed no longer waits: stored ' + stored(R).reset + ', ' + JSON.stringify(left(R)));
    await R.NL.sync.flush();
    ok(onR('srs_records') + onR('review_log') === 0, '218: the send after the failed one left ' + onR('srs_records') + ' record(s) and ' + onR('review_log') + ' answer(s) from before the reset on the server');

    /* Un appareil sans compte qui n'apporte qu'un thème, rechargé, se connecte hors ligne : le compte est
       lu, puis le tirage échoue. Le thème seul ne compte pas ; une remise à zéro seule, ensuite, compte. */
    const A1 = device('Ua');
    await A1.boot();
    A1.NL.state.setMeta({ theme: 'dark' });
    await wait(450);
    const A2 = device('Ua2', { store: clone(A1.store) });
    await A2.boot();
    A2.offline(true);
    const ah = hold(A2, 'user_meta', 'read');
    await A2.NL.sync.signIn('unsent-theme@example.com');
    const signing = A2.NL.sync.verifyCode('unsent-theme@example.com', '123456');
    await wait(5);
    ok(ah.started, 'the fixture is wrong: the adoption did not read the account’s settings');
    server.failNext = 'user_meta';              // la lecture du tirage qui suit échoue
    ah.release(); await signing; await wait(10);
    ok(server.failNext === null && A2.store['vlaams/owner'] === A2.NL.sync.user.id, 'the fixture is wrong: the pull read the account’s settings, or the device was not adopted');
    ok(left(A2).n === 0 && left(A2).any === false, '218: a device that brought only a theme counts as ' + JSON.stringify(left(A2)) + ' once the account is read');
    A2.NL.state.resetProgress();
    ok(left(A2).n === 0 && left(A2).any === true, '218: a reset pressed offline, alone, counts as ' + JSON.stringify(left(A2)) + ', not any true');

    /* Le compte a plus d'XP que l'appareil, qui ne l'a pas encore reçue : le tirage échoue après avoir lu
       ses réglages. Un thème changé seul ne compte pas : l'appareil n'a rien que le compte n'ait. */
    const X = device('Ux');
    await X.boot(); await X.signIn('unsent-ahead@example.com');
    const xid = X.NL.sync.user.id, xrow = rowsFor('user_meta', xid)[0], ahead = Date.now() + 60000;
    putRow('user_meta', Object.assign({}, xrow, { updated_at: ahead, data: Object.assign({}, xrow.data, { xp: (xrow.data.xp || 0) + 500, updatedAt: ahead }) }));
    server.failNext = 'srs_records';
    await X.NL.sync.pull();
    ok(server.failNext === null && X.NL.state.meta().xp < 500, 'the fixture is wrong: the pull did not fail before the account’s XP reached the device');
    X.offline(true);
    X.NL.state.setMeta({ theme: 'dark' });
    ok(left(X).n === 0 && left(X).any === false, '218: a theme changed alone, the account ahead of the device, counts as ' + JSON.stringify(left(X)));
    console.log('  3 réponses hors ligne : n 3, pendant l’envoi, après son échec, et queueAll ; un thème seul : rien ; une conversation : any');
  }

  console.log('\nLE CODE REND LA MAIN APRÈS L’ADOPTION');
  {
    /* supabase-js lance SIGNED_IN avant de rendre verifyOtp : l'adoption partait de l'événement, et
       verifyCode rendait la main avant elle. */
    const Q = device('Qv');
    await Q.boot();
    oi.slice(80, 82).forEach(it => Q.NL.srs.grade(it, true, { ex: 'type' }));
    const res = await Q.NL.sync.verifyCode('after-adoption@example.com', '123456');
    const q = Q.NL.sync.user.id;
    ok(!res.error && Q.store['vlaams/owner'] === q && rowsFor('srs_records', q).length === 2 && Q.NL.sync.status().pending === 0,
      '218: the code resolved before the adoption: owner ' + Q.store['vlaams/owner'] + ', ' + rowsFor('srs_records', q).length + ' record(s) on the server, ' + Q.NL.sync.status().pending + ' pending');
    /* Sur l'écran compte, l'adoption peut durer : qui quitte l'écran entre-temps n'est pas ramené à l'accueil. */
    const V = page('Vv');
    await wait(5);
    V.fields['acc-email'] = 'slow-adoption@example.com'; V.tap({ act: 'send' }); await wait(5);
    const h = hold(V, 'user_meta', 'read');
    V.fields['acc-code'] = '123456'; V.tap({ act: 'verify' }); await wait(5);
    ok(h.started, 'the fixture is wrong: the adoption did not read the account’s settings');
    V.NL.ui.go('leerpad');
    h.release(); await wait(30);
    ok(V.NL.sync.user && V.store['vlaams/owner'] === V.NL.sync.user.id && V.NL.ui.route === 'leerpad',
      '218: the code, answered after a slow adoption, took the learner from leerpad to ' + V.NL.ui.route);
    console.log('  le code rend la main rattaché, envoi fait ; l’écran ne ramène pas à l’accueil qui l’a quitté');
  }

  console.log('\nDÉCONNEXION HORS LIGNE — la bibliothèque garde la session');
  {
    /* Hors ligne, le jeton expiré, supabase-js tente de le renouveler pendant 25 s, échoue, et garde la
       session : l'écran attendait, et l'appareil vidé était encore connecté au chargement suivant. */
    const S = page('So');
    await wait(5);
    await S.signIn('signout-offline@example.com');
    S.NL.ui.go('compte');
    S.offline(true);
    S.signOutFails = true;
    S.tap({ act: 'signout' });
    await wait(50);
    ok(S.NL.sync.user === null && S.NL.ui.route === 'compte' && shown(S).indexOf(S.NL.t.accTitle) >= 0,
      '218: signed out offline, the screen waits for the library: ' + (S.NL.sync.user ? 'still signed in' : 'signed out') + ' on ' + S.NL.ui.route);
    ok(!S.store['sb-session'], '218: signed out offline, the session the library keeps is still stored');
    if (S.signOutAnswer) S.signOutAnswer();
    await wait(20);
    const S2 = device('So2', { whole: true, store: clone(S.store) });
    await wait(30);
    ok(S2.NL.sync.user === null, '218: after signing out offline, a reload is signed in as ' + (S2.NL.sync.user && S2.NL.sync.user.email));
    /* En ligne, la bibliothèque a le temps de fermer la session au serveur, quelques secondes au plus : le
       réseau qui ne répond pas ne fait pas attendre ses 25 secondes non plus. */
    const O = device('So3');
    await O.boot(); await O.signIn('signout-stalled@example.com');
    O.signOutFails = true;
    const t0 = Date.now();
    await Promise.race([O.NL.sync.signOut(), wait(6000)]);
    const took = Date.now() - t0;
    ok(O.NL.sync.user === null && !O.store['sb-session'] && took < 5000,
      '218: signed out online while the library hangs: ' + (O.NL.sync.user ? 'still signed in' : 'signed out') + ', session ' + (O.store['sb-session'] ? 'stored' : 'gone') + ', after ' + took + ' ms');
    console.log('  déconnecté hors ligne sans attendre la bibliothèque, en ligne après ' + took + ' ms au plus ; rechargé, personne n’est connecté');
  }

  console.log('\nDES RÉPONSES JAMAIS ENVOYÉES — un autre compte se connecte');
  {
    /* D114. La session du premier compte a expiré ; trois réponses et un mot, faits depuis hors ligne, ne sont jamais partis. Un
       second compte se connecte, par le code ou par une session qui arrive : l'appareil effaçait tout, sans un mot. */
    const first = 'held-first@example.com', second = 'held-second@example.com';
    const F = device('Hf');
    await F.boot(); await F.signIn(first);
    const fid = F.NL.sync.user.id, mine = oi.slice(110, 113), word = { id: 'x-held', nl: 'de pistolet', fr: 'le petit pain' };
    F.offline(true);
    mine.forEach(it => F.NL.srs.grade(it, true, { ex: 'type' }));
    F.NL.state.addCustom(word);
    await wait(450);                            // la copie locale s'écrit en différé
    const expired = clone(F.store);
    delete expired['sb-session'];               // la session a expiré : rechargée, la page n'est plus connectée
    /* L'appareil tel que le premier compte l'a laissé : son propriétaire, ses 3 fiches et son mot ; dans la boîte stockée, les 3
       réponses et le mot. */
    const kept = dev => JSON.stringify([dev.store['vlaams/owner'] === fid, mine.filter(it => !!dev.NL.state.rec(it.id)).length,
      dev.NL.state.customs().some(c => c.id === word.id), stored(dev).logs.length, stored(dev).customs[word.id] === 1]);
    const WAS = JSON.stringify([true, 3, true, 3, true]);
    const rows = uid => Object.keys(KEYS).reduce((n, t) => n + rowsFor(t, uid).length, 0);
    let sid = null;
    const asked = (dev, how) => {
      sid = dev.NL.sync.user && dev.NL.sync.user.id;
      ok(!!sid && sid !== fid, 'the fixture is wrong: the second account is not signed in (' + how + ')');
      ok(JSON.stringify(heldOf(dev)) === JSON.stringify({ n: 4 }),
        '218 (' + how + '): another account found 3 answers and a word never sent, and held is ' + JSON.stringify(heldOf(dev)) + ', not { n: 4 }');
      ok(kept(dev) === WAS, '218 (' + how + '): another account signed in, and the device holds ' + kept(dev) + ' (owner, records, word, answers and word stored), not ' + WAS);
      ok(rows(sid) === 0, '218 (' + how + '): another account signed in, and the server holds ' + rows(sid) + ' row(s) for it');
    };
    const byCode = device('Hc', { store: clone(expired) });
    await byCode.boot();
    ok(byCode.NL.sync.user === null && byCode.store['vlaams/owner'] === fid, 'the fixture is wrong: the reloaded device is signed in, or not the first account’s');
    await byCode.signIn(second);
    asked(byCode, 'by the code');
    /* Chaque nouvel essai retrouve la question, sans plus : ni lecture ni envoi. */
    const tries = watch(byCode);
    await byCode.NL.sync.pull(); await byCode.NL.sync.flush();
    byCode.fire('online'); byCode.fire('visibilitychange'); await wait(20);
    asked(byCode, 'tried again');
    ok(tries.n === 0, '218: held, the device made ' + tries.n + ' request(s) when tried again');
    /* La session finit : la question s'en va. Le second compte revient : elle revient. */
    byCode.client.auth.signOut();               // une autre page le déconnecte : supabase-js relaie SIGNED_OUT
    await wait(5);
    ok(byCode.NL.sync.user === null && heldOf(byCode) === null, '218: the session ended, and held is still ' + JSON.stringify(heldOf(byCode)));
    await byCode.signIn(second);
    asked(byCode, 'signed in again');
    /* Rechargée : la même question. */
    await wait(450);
    const heldStore = clone(byCode.store);      // l'appareil retenu, la session du second rangée
    const again = device('Hr', { store: clone(byCode.store) });
    await again.boot(); await wait(20);
    asked(again, 'reloaded');
    /* « Arrêter ici » : cet appareil seulement se déconnecte, et garde tout. Le premier compte, connecté ensuite, reçoit ce qu'il
       n'avait jamais reçu. */
    const scopes = [], out = again.client.auth.signOut;
    again.client.auth.signOut = o => { scopes.push(o); return out(o); };
    await stop(again);
    ok(again.NL.sync.user === null && heldOf(again) === null && !again.store['sb-session'],
      '218: « stop here » left ' + (again.NL.sync.user ? 'the second account signed in' : 'no one signed in') + ', held ' + JSON.stringify(heldOf(again)) + ', the session ' + (again.store['sb-session'] ? 'stored' : 'gone'));
    ok(JSON.stringify(scopes) === JSON.stringify([{ scope: 'local' }]), '218: « stop here » signed out with ' + JSON.stringify(scopes) + ', not this device only ({ scope: local })');
    ok(kept(again) === WAS, '218: « stop here » changed the device: ' + kept(again) + ', not ' + WAS);
    await again.signIn(first);
    const on = onFor(fid, mine), hasWord = uid => rowsFor('custom_words', uid).some(r => r.id === word.id);
    ok(on('srs_records') === 3 && on('review_log') === 3 && hasWord(fid) && left(again).n === 0,
      '218: after « stop here », the first account, signed in again, has ' + on('srs_records') + ' record(s), ' + on('review_log') + ' answer(s) and ' + (hasWord(fid) ? 'its' : 'no') + ' word on the server, and ' + JSON.stringify(left(again)) + ' still waits');
    ok(rows(sid) === 0, '218: after « stop here », the server holds ' + rows(sid) + ' row(s) for the second account');
    /* Retenu hors ligne, rechargé : la bibliothèque garde la session et ne relaie rien (signOutFails). « Arrêter ici » déconnecte
       quand même cet appareil : personne n'y est connecté, la question s'en va, l'écran offre de se connecter, et l'appareil
       garde tout. */
    const off = device('Hx', { whole: true, store: clone(heldStore) });
    await wait(30);
    ok(JSON.stringify(heldOf(off)) === JSON.stringify({ n: 4 }), 'the fixture is wrong: the reloaded page is not held (' + JSON.stringify(heldOf(off)) + ')');
    off.offline(true);
    off.signOutFails = true;
    off.tap({ act: 'held-stop' }); await wait(20);
    ok(off.NL.sync.user === null && heldOf(off) === null && shown(off).indexOf(off.NL.t.accTitle) >= 0 && shown(off).indexOf(off.NL.t.accHeldTitle) < 0 && kept(off) === WAS,
      '218: held offline, the library keeping the session, « stop here » left ' + (off.NL.sync.user ? 'the second account signed in' : 'no one signed in') + ', held ' +
      JSON.stringify(heldOf(off)) + ', the device ' + kept(off) + ', and the screen « ' + shown(off).slice(0, 90) + ' »');
    /* Retenu, et une autre page de ce navigateur s'arrête ici : supabase-js relaie SIGNED_OUT. La question s'en va avec la
       session, et l'écran offre de se connecter. */
    const gone = device('Hy', { whole: true, store: clone(heldStore) });
    await wait(30);
    ok(JSON.stringify(heldOf(gone)) === JSON.stringify({ n: 4 }), 'the fixture is wrong: the reloaded page is not held (' + JSON.stringify(heldOf(gone)) + ')');
    gone.client.auth.signOut();
    await wait(5);
    ok(gone.NL.sync.user === null && heldOf(gone) === null && shown(gone).indexOf(gone.NL.t.accTitle) >= 0 && shown(gone).indexOf(gone.NL.t.accHeldTitle) < 0,
      '218: held, another page signed out, and this one is ' + (gone.NL.sync.user ? 'still signed in' : 'signed out') + ', held ' + JSON.stringify(heldOf(gone)) +
      ', the screen « ' + shown(gone).slice(0, 90) + ' »');
    /* Retenu, se déconnecter, c'est « Arrêter ici ». */
    const viaSignOut = device('Hs', { store: clone(expired) });
    await viaSignOut.boot(); await viaSignOut.signIn(second);
    asked(viaSignOut, 'before signing out');
    const r = await viaSignOut.NL.sync.signOut();
    ok(JSON.stringify(r) === JSON.stringify({ held: null }) && viaSignOut.NL.sync.user === null && heldOf(viaSignOut) === null && kept(viaSignOut) === WAS,
      '218: held, signOut() gave ' + JSON.stringify(r) + ', ' + (viaSignOut.NL.sync.user ? 'still signed in' : 'signed out') + ', and left ' + kept(viaSignOut) + ', not « stop here »');
    /* Une session qui arrive (une connexion faite dans un autre onglet), puis « Continuer et effacer » : l'appareil est vidé et passe
       au second, comme avant. */
    const arrives = device('Ha', { store: clone(expired) });
    await arrives.boot();
    arrives.client.auth.verifyOtp({ email: second, token: '123456', type: 'email' });
    await wait(20);
    asked(arrives, 'a session that arrives');
    await confirm(arrives);
    ok(heldOf(arrives) === null && arrives.store['vlaams/owner'] === sid, '218: « continue and delete » left held ' + JSON.stringify(heldOf(arrives)) + ' and the owner ' + arrives.store['vlaams/owner']);
    ok(arrives.NL.state.seenCount() === 0 && arrives.NL.state.customs().length === 0 && arrives.NL.state.logs().length === 0 && stored(arrives).logs.length === 0 && left(arrives).any === false,
      '218: « continue and delete » left on the device ' + arrives.NL.state.seenCount() + ' record(s), ' + arrives.NL.state.customs().length + ' word(s), ' +
      arrives.NL.state.logs().length + ' answer(s), ' + stored(arrives).logs.length + ' stored, and ' + JSON.stringify(left(arrives)) + ' waiting');
    const theirs = onFor(sid, mine);
    ok(theirs('srs_records') + theirs('review_log') === 0 && !hasWord(sid), '218: « continue and delete » sent the first account’s answers or word to the second');

    /* Deux onglets sur l'appareil retenu. L'un continue et efface ; l'autre porte encore en mémoire ce que le premier compte n'a
       jamais reçu : il se recharge, et n'envoie rien, même si on y continue aussi. */
    const T1 = device('Ht1', { store: clone(expired) });
    await T1.boot();
    const T2 = device('Ht2', { store: T1.store });
    await T2.boot();
    await T2.signIn(second);
    T1.client.auth.verifyOtp({ email: second, token: '123456', type: 'email' });   // supabase-js relaie la connexion
    await wait(20);
    ok(JSON.stringify(heldOf(T1)) === JSON.stringify({ n: 4 }) && JSON.stringify(heldOf(T2)) === JSON.stringify({ n: 4 }),
      '218: two tabs on the device, another account signed in: held is ' + JSON.stringify(heldOf(T1)) + ' and ' + JSON.stringify(heldOf(T2)) + ', not { n: 4 } in both');
    await confirm(T2);
    const asks = watch(T1);
    T1.fire('storage');                         // le navigateur dit au premier onglet que l'autre a écrit
    ok(T1.reloads === 1, '218: the other tab gave the held device to the second account, and this one did not reload: ' + T1.reloads + ' reload(s)');
    await confirm(T1); await T1.NL.sync.pull(); await T1.NL.sync.flush(); await wait(20);
    const leaked = onFor(sid, mine);
    ok(asks.n === 0 && leaked('srs_records') + leaked('review_log') === 0,
      '218: the tab that still held the first account’s answers made ' + asks.n + ' request(s), and sent ' + (leaked('srs_records') + leaked('review_log')) + ' of its rows to the second account');

    /* Rien qui ne soit au compte : l'autre compte prend l'appareil sans rien demander, comme avant. */
    const Q = device('Hq');
    await Q.boot(); await Q.signIn('held-none-first@example.com');
    oi.slice(113, 115).forEach(it => Q.NL.srs.grade(it, true, { ex: 'type' }));
    await Q.NL.sync.flush(); await wait(450);
    const sent = clone(Q.store);
    delete sent['sb-session'];
    const Q2 = device('Hq2', { store: sent });
    await Q2.boot(); await Q2.signIn('held-none-second@example.com');
    ok(!heldOf(Q2) && Q2.store['vlaams/owner'] === Q2.NL.sync.user.id && Q2.NL.state.seenCount() === 0,
      '218: with nothing unsent, another account did not take the device at once: held ' + JSON.stringify(heldOf(Q2)) + ', owner ' + Q2.store['vlaams/owner'] + ', ' + Q2.NL.state.seenCount() + ' record(s) left');

    /* À 0 aussi (L3) : ce qui n'est jamais parti peut n'être aucune réponse. Une remise à zéro pressée hors ligne, seule, puis un
       rechargement ; une conversation finie hors ligne, sur une page qui a lu les réglages du compte. L'autre compte trouve { n: 0 },
       et l'appareil tel qu'il était. */
    const Z = device('Hz0');
    await Z.boot(); await Z.signIn('held-reset-first@example.com');
    const zid = Z.NL.sync.user.id;
    oi.slice(121, 123).forEach(it => Z.NL.srs.grade(it, true, { ex: 'type' }));
    await Z.NL.sync.flush();
    Z.offline(true);
    await wait(3);
    Z.NL.state.resetProgress();
    await wait(450);                            // la copie locale s'écrit en différé
    const reset = clone(Z.store);
    delete reset['sb-session'];
    const Z2 = device('Hz1', { store: reset });
    await Z2.boot(); await Z2.signIn('held-reset-second@example.com');
    ok(JSON.stringify(heldOf(Z2)) === JSON.stringify({ n: 0 }) && Z2.store['vlaams/owner'] === zid && stored(Z2).reset > 0 && rows(Z2.NL.sync.user.id) === 0,
      '218: a reset pressed offline was all that was never sent, and another account found held ' + JSON.stringify(heldOf(Z2)) + ', not { n: 0 }; the owner ' +
      (Z2.store['vlaams/owner'] === zid ? 'kept' : Z2.store['vlaams/owner']) + ', the reset ' + (stored(Z2).reset > 0 ? 'kept' : 'gone'));
    const C = device('Hc0');
    await C.boot(); await C.signIn('held-talk-first@example.com');
    const cid = C.NL.sync.user.id, scn = C.NL.content.scenarios[0].id, talk = C.NL.screens.scenario;
    C.offline(true);
    C.NL.ui.go('scenario', scn);
    for (let g = 0; g < 60 && talk.render(scn).indexOf('scn-done') < 0; g++) {
      const h = talk.render(scn);
      talk.click({ dataset: {} }, h.indexOf('data-step="next"') >= 0 ? { step: 'next' } : h.indexOf('data-choice=') >= 0 ? { choice: '0' } : { self: '1' });
    }
    const talked = dev => (dev.NL.state.meta().scenariosDone || []).indexOf(scn) >= 0;
    ok(talked(C) && left(C).n === 0, 'the fixture is wrong: the conversation was not finished offline, or left answers (' + JSON.stringify(left(C)) + ')');
    C.client.auth.verifyOtp({ email: 'held-talk-second@example.com', token: '123456', type: 'email' });   // une connexion faite dans un autre onglet
    await wait(20);
    ok(JSON.stringify(heldOf(C)) === JSON.stringify({ n: 0 }) && C.store['vlaams/owner'] === cid && talked(C) && rows(C.NL.sync.user.id) === 0,
      '218: a conversation finished offline was all that was never sent, and another account found held ' + JSON.stringify(heldOf(C)) + ', not { n: 0 }; the owner ' +
      (C.store['vlaams/owner'] === cid ? 'kept' : C.store['vlaams/owner']) + ', the conversation ' + (talked(C) ? 'kept' : 'gone'));
    console.log('  3 réponses et un mot jamais envoyés : l’autre compte, par le code, par une session ou rechargé, trouve { n: 4 } ; arrêter les envoie au premier, continuer efface');
  }

  console.log('\nSE DÉCONNECTER AVANT QUE TOUT SOIT PARTI');
  {
    /* L1. Hors ligne, signOut() n'envoyait rien, puis vidait l'appareil et la boîte : les réponses de la personne partaient sans un
       mot. */
    const O = device('Ho');
    await O.boot(); await O.signIn('out-offline@example.com');
    const oid = O.NL.sync.user.id, mine = oi.slice(115, 117), on = onFor(oid, mine);
    O.offline(true);
    mine.forEach(it => O.NL.srs.grade(it, true, { ex: 'type' }));
    const r1 = await O.NL.sync.signOut();
    ok(JSON.stringify(r1) === JSON.stringify({ held: { n: 2 } }), '218: signing out offline with 2 answers unsent gave ' + JSON.stringify(r1) + ', not { held: { n: 2 } }');
    ok(O.NL.sync.user && O.NL.sync.user.id === oid && !!O.store['sb-session'] && O.store['vlaams/owner'] === oid &&
      mine.every(it => !!O.NL.state.rec(it.id)) && stored(O).logs.length === 2,
      '218: signing out offline with answers unsent left ' + (O.NL.sync.user ? 'the account signed in' : 'no one signed in') + ', the session ' + (O.store['sb-session'] ? 'stored' : 'gone') +
      ', ' + mine.filter(it => !!O.NL.state.rec(it.id)).length + ' record(s) and ' + stored(O).logs.length + ' answer(s) stored');
    O.offline(false);
    const r2 = await O.NL.sync.signOut();
    ok(JSON.stringify(r2) === JSON.stringify({ held: null }) && O.NL.sync.user === null && O.NL.state.seenCount() === 0,
      '218: back online, signing out gave ' + JSON.stringify(r2) + ', ' + (O.NL.sync.user ? 'still signed in' : 'signed out') + ', ' + O.NL.state.seenCount() + ' record(s) left');
    ok(on('srs_records') === 2 && on('review_log') === 2, '218: back online, signing out did not send first: ' + on('srs_records') + ' record(s) and ' + on('review_log') + ' answer(s) on the server');
    /* signOut(true) : la personne a choisi d'effacer. */
    const P = device('Hp');
    await P.boot(); await P.signIn('out-forced@example.com');
    P.offline(true);
    oi.slice(117, 119).forEach(it => P.NL.srs.grade(it, true, { ex: 'type' }));
    const r3 = await P.NL.sync.signOut(true);
    ok(JSON.stringify(r3) === JSON.stringify({ held: null }) && P.NL.sync.user === null && P.NL.state.seenCount() === 0 && stored(P).logs.length === 0 && !P.store['vlaams/owner'],
      '218: signOut(true) offline gave ' + JSON.stringify(r3) + ' and left ' + (P.NL.sync.user ? 'the account signed in' : 'no one signed in') + ', ' +
      P.NL.state.seenCount() + ' record(s) and ' + stored(P).logs.length + ' answer(s) stored');
    /* Une remise à zéro pressée hors ligne attend aussi : sans réponse, la question parle d'une partie de la progression (n 0). */
    const Z = device('Hz');
    await Z.boot(); await Z.signIn('out-reset@example.com');
    oi.slice(119, 121).forEach(it => Z.NL.srs.grade(it, true, { ex: 'type' }));
    await Z.NL.sync.flush();
    Z.offline(true);
    await wait(3);
    Z.NL.state.resetProgress();
    const r4 = await Z.NL.sync.signOut();
    ok(JSON.stringify(r4) === JSON.stringify({ held: { n: 0 } }) && !!Z.NL.sync.user && stored(Z).reset > 0,
      '218: a reset pressed offline, then signing out, gave ' + JSON.stringify(r4) + ' and left ' + (Z.NL.sync.user ? 'the account signed in' : 'no one signed in') + ', the reset ' + (stored(Z).reset > 0 ? 'stored' : 'gone'));
    console.log('  hors ligne : { held: { n } }, rien d’effacé ; en ligne : envoyé puis déconnecté ; signOut(true) efface ; une remise à zéro demande aussi');
  }

  console.log('\nIMPORTER DEMANDE D’ABORD — le compte, la session expirée, les mots pas encore envoyés (#217)');
  {
    /* La page entière : la sauvegarde se colle et la question se répond comme le fait la personne. */
    const live = async (name, store) => { const P = device(name, { whole: true, store }); await wait(30); return P; };
    const paste = (P, data) => { P.fields['backup-in'] = JSON.stringify(data); P.tap({ act: 'paste-backup' }); };
    const yes = P => P.tap({ act: 'import-yes' });
    const sheetOf = P => { const h = P.root.innerHTML, k = h.indexOf('<div class="sheet-card"'); return k < 0 ? '' : h.slice(k); };
    const read = P => '« ' + text(sheetOf(P)).slice(0, 420) + ' »';
    const says = (P, k) => typeof P.NL.t[k] === 'string' && text(sheetOf(P)).indexOf(P.NL.t[k]) >= 0;
    const asks = P => says(P, 'importAskTitle');
    const off = P => /data-act="import-yes" disabled/.test(sheetOf(P));
    const ids = P => P.NL.state.allRecs().map(r => r.id).sort().join();
    const words = P => P.NL.state.customs().map(c => c.id).sort().join();
    const rowIds = (t, uid) => rowsFor(t, uid).filter(r => !r.deleted).map(r => r.item_id || r.id).sort().join();
    const idsOf = list => list.map(it => it.id).sort().join();
    const answers = (P, list) => list.forEach(it => P.NL.srs.grade(it, true, { ex: 'type' }));

    /* La sauvegarde : deux réponses, un thème, 40 XP et un mot, d'un appareil sans compte. */
    const Q = device('Iq');
    await Q.boot();
    const kept = oi.slice(130, 132), lost = oi.slice(132, 135);
    answers(Q, kept);
    Q.NL.state.setMeta({ xp: 40, theme: 'dark' });
    Q.NL.state.addCustom({ id: 'x-backup', nl: 'de sauvegarde', fr: 'la sauvegarde' });
    const backup = clone(Q.NL.state.exportAll());
    await wait(3);

    /* Connecté. Le compte a trois autres réponses, 500 XP, un mot à lui, et a supprimé le mot de la sauvegarde. */
    const email = 'import@example.com';
    const P = await live('I1', {});
    await P.signIn(email);
    const uid = P.NL.sync.user.id;
    answers(P, lost);
    P.NL.state.setMeta({ xp: 500 });
    P.NL.state.addCustom({ id: 'x-account', nl: 'de rekening', fr: 'le compte' });
    P.NL.state.addCustom({ id: 'x-backup', nl: 'de sauvegarde', fr: 'la sauvegarde' });
    P.NL.state.delCustom('x-backup');
    await P.NL.sync.flush();
    await wait(450);
    const before = clone(P.store);               // le même appareil, pour la session expirée
    const serverBefore = Object.keys(KEYS).map(t => [t, clone(rowsFor(t, uid))]);
    const serverIs = () => [rowIds('srs_records', uid), rowIds('custom_words', uid), rowsFor('review_log', uid).length].join(' / ');
    const was = serverIs();
    ok(was === idsOf(lost) + ' / x-account / 3', 'the fixture is wrong: the account holds ' + was);
    paste(P, backup); await wait(20);
    ok(asks(P) && says(P, 'importAskAccount') && !says(P, 'importAskUnsent') && !says(P, 'importAskOld') && !off(P),
      '217: signed in, everything sent, the pasted backup shows ' + read(P));
    ok(ids(P) === idsOf(lost) && serverIs() === was, '217: before the answer, the import changed the device (' + ids(P) + ') or the account (' + serverIs() + ')');
    P.tap({ close: '1' });
    yes(P); await wait(20);
    ok(!asks(P) && ids(P) === idsOf(lost) && serverIs() === was, '217: after Cancel, the device holds ' + ids(P) + ' and the account ' + serverIs());
    paste(P, backup);
    yes(P);
    const at = P.NL.state.meta().resetAt;
    await wait(5);
    yes(P); await wait(30);
    ok(P.NL.state.meta().resetAt === at, '217: a second tap on « Yes, replace » imported again');
    const m1 = rowsFor('user_meta', uid)[0].data;
    ok(ids(P) === idsOf(kept) && rowIds('srs_records', uid) === idsOf(kept) && rowsFor('review_log', uid).length === 2,
      '217: confirmed, the device holds ' + ids(P) + ' and the account ' + serverIs() + ': not the backup alone');
    ok(rowIds('custom_words', uid) === 'x-account,x-backup', '217: confirmed, the words in the account are ' + rowIds('custom_words', uid) + ': the one already there should stay, with the backup’s');
    ok(m1.xp === 500 && m1.theme === 'dark', '217: confirmed, the account has ' + m1.xp + ' XP and the theme ' + m1.theme + ', not its best score, 500, and the backup’s theme');

    /* La session expirée : l'appareil est toujours au compte, remis ici comme avant l'import. La connexion suivante envoie la
       sauvegarde, au lieu de vider le compte ; le mot supprimé depuis revient avec elle. */
    Object.keys(KEYS).forEach(t => rowsFor(t, uid).forEach(r => server.tables[t].delete(keyOf(t, r))));
    serverBefore.forEach(([t, rows]) => rows.forEach(r => putRow(t, r)));
    ok(serverIs() === was, 'the fixture is wrong: put back, the account holds ' + serverIs());
    const expired = clone(before);
    delete expired['sb-session'];
    const X = await live('I3', expired);
    X.NL.ui.go('vandaag');
    ok(!X.NL.sync.user && X.store['vlaams/owner'] === uid && ids(X) === idsOf(lost), 'the fixture is wrong: the reloaded page is signed in, or not the account’s');
    paste(X, backup);
    ok(asks(X) && says(X, 'importAskAccount') && !says(X, 'importAskUnsent'), '217: the session expired, the sheet says ' + read(X) + ': the account owns the device');
    yes(X); await wait(5);
    ok(serverIs() === was, '217: the session expired, the import reached the server: ' + serverIs());
    await X.signIn(email); await wait(20);
    const Y = device('I4');
    await Y.boot(); await Y.signIn(email);
    ok(ids(X) === idsOf(kept) && serverIs() === idsOf(kept) + ' / x-account,x-backup / 2',
      '217: imported with the session expired, then signed in: the device holds ' + ids(X) + ' and the account ' + serverIs());
    ok(ids(Y) === idsOf(kept) && words(Y) === 'x-account,x-backup' && Y.NL.state.logs().length === 2 && Y.NL.state.meta().theme === 'dark',
      '217: a second device gets ' + [ids(Y), words(Y), Y.NL.state.logs().length, Y.NL.state.meta().theme].join(' / ') + ', not the whole backup');

    /* Un mot ajouté hors ligne : la feuille dit qu'il part, et il part. Un mot que la sauvegarde a aussi n'est pas perdu. */
    X.offline(true);
    X.NL.state.addCustom({ id: 'x-off', nl: 'de trein', fr: 'le train' });
    const withIt = clone(backup);
    withIt.custom.push({ id: 'x-off', nl: 'de trein', fr: 'le train', kind: 'word', unit: 'eigen' });
    paste(X, withIt); await wait(5);
    ok(asks(X) && !says(X, 'importAskUnsent') && !off(X), '217: a word not sent yet, but in the backup too, is called lost: ' + read(X));
    X.tap({ close: '1' });
    paste(X, backup);
    ok(asks(X) && says(X, 'importAskAccount') && says(X, 'importAskUnsent') && !off(X), '217: a word added offline, the sheet says ' + read(X));
    /* Le réseau revient pendant la question : l'envoi part seul, et la phrase s'en va. */
    X.offline(false); await wait(30);
    ok(asks(X) && !says(X, 'importAskUnsent') && rowIds('custom_words', uid).indexOf('x-off') >= 0, '217: back online, the account has ' + rowIds('custom_words', uid) + ' and the sheet says ' + read(X));
    X.tap({ close: '1' });
    X.offline(true);
    X.NL.state.addCustom({ id: 'x-gone', nl: 'de bus', fr: 'le bus' });
    paste(X, backup); await wait(5);
    yes(X);
    ok(words(X) === 'x-backup', '217: offline, confirmed, the words are ' + words(X) + ', not the backup’s alone');
    /* Le mot perdu n'est plus ici : une seconde sauvegarde ne le dit pas perdu encore. */
    paste(X, backup);
    ok(asks(X) && !says(X, 'importAskUnsent'), '217: offline, imported again, the sheet still calls the lost word lost: ' + read(X));
    X.tap({ close: '1' });
    X.offline(false); await X.NL.sync.flush(); await wait(10);
    ok(rowIds('custom_words', uid).indexOf('x-gone') < 0 && rowIds('srs_records', uid) === idsOf(kept), '217: back online, the account holds ' + serverIs());

    /* En ligne, le mot part d'abord : le bouton attend, rien n'est dit perdu, et le mot est au compte. */
    X.NL.state.addCustom({ id: 'x-first', nl: 'de tram', fr: 'le tram' });
    paste(X, backup);
    ok(asks(X) && off(X) && !says(X, 'importAskUnsent'), '217: online, a word on its way, the button is ' + (off(X) ? 'off' : 'on') + ' and the sheet shows ' + read(X));
    yes(X);
    ok(words(X).indexOf('x-first') >= 0, '217: « Yes, replace » was taken before the word was sent');
    await wait(20);
    ok(asks(X) && !off(X) && !says(X, 'importAskUnsent') && rowIds('custom_words', uid).indexOf('x-first') >= 0,
      '217: the word sent, the account has ' + rowIds('custom_words', uid) + ', the button is ' + (off(X) ? 'off' : 'on') + ' and the sheet shows ' + read(X));
    yes(X); await wait(20);
    ok(rowIds('custom_words', uid).indexOf('x-first') >= 0 && ids(X) === idsOf(kept), '217: the word sent before the import did not stay in the account: ' + rowIds('custom_words', uid));

    /* Un envoi déjà en route est parti sans le mot : il part au suivant. */
    const mid = hold(X, 'custom_words', 'answer');
    X.NL.state.addCustom({ id: 'x-early', nl: 'de step', fr: 'la trottinette' });
    X.NL.sync.flush(); await wait(5);
    X.NL.state.addCustom({ id: 'x-mid', nl: 'de fiets', fr: 'le vélo' });
    paste(X, backup); await wait(5);
    ok(mid.started && rowIds('custom_words', uid).indexOf('x-mid') < 0, 'the fixture is wrong: no send on its way when the word was added');
    mid.release(); await wait(30);
    ok(asks(X) && !off(X) && !says(X, 'importAskUnsent') && rowIds('custom_words', uid).indexOf('x-mid') >= 0, '217: a word added during a send did not leave before the import: ' + read(X));
    X.tap({ close: '1' });

    /* Le serveur refuse : la phrase vient, et le bouton se rallume. */
    server.down = true;
    X.NL.state.addCustom({ id: 'x-refused', nl: 'de boot', fr: 'le bateau' });
    paste(X, backup); await wait(20);
    ok(asks(X) && !off(X) && says(X, 'importAskUnsent'), '217: the send refused, the button is ' + (off(X) ? 'off' : 'on') + ' and the sheet says ' + read(X));
    X.tap({ close: '1' });
    server.down = false; await X.NL.sync.flush();

    /* Un envoi qui ne répond pas : la question n'attend pas plus de trois secondes. S'il aboutit ensuite, la phrase s'en va. */
    const slow = hold(X, 'custom_words', 'upsert');
    X.NL.state.addCustom({ id: 'x-slow', nl: 'de stap', fr: 'le pas' });
    paste(X, backup); await wait(2000);
    ok(slow.started && asks(X) && off(X) && !says(X, 'importAskUnsent'), '217: two seconds into a slow send, the button is ' + (off(X) ? 'off' : 'on') + ' and the sheet shows ' + read(X));
    yes(X);                                     // un toucher de trop ne relance pas l'attente
    await wait(1200);
    ok(asks(X) && !off(X) && says(X, 'importAskUnsent'), '217: past three seconds, the button is ' + (off(X) ? 'off' : 'on') + ' and the sheet shows ' + read(X));
    slow.release(); await wait(30);
    ok(asks(X) && !says(X, 'importAskUnsent'), '217: the slow send arrived, and the sheet still calls the word lost');
    X.tap({ close: '1' });
    /* Annulée pendant l'envoi : l'envoi fini, elle ne revient pas. */
    const late = hold(X, 'custom_words', 'upsert');
    X.NL.state.addCustom({ id: 'x-late', nl: 'de trap', fr: 'l’escalier' });
    paste(X, backup); await wait(5);
    ok(late.started && asks(X), 'the fixture is wrong: no question over a send on its way');
    X.tap({ close: '1' });
    late.release(); await wait(30);
    ok(sheetOf(X) === '', '217: cancelled during the send, the question came back: ' + read(X));

    /* Un tirage en route quand on confirme : ce qu'il a lu du compte d'avant ne se mêle pas à la sauvegarde. */
    for (const table of ['srs_records', 'review_log']) {
      answers(X, lost); await X.NL.sync.flush();
      /* Une réponse faite sur un autre appareil : celui-ci ne l'a pas encore. */
      const t = Date.now() - DAY;
      putRow('review_log', { user_id: uid, t, item_id: lost[0].id, data: Object.assign(oldLog(lost[0], t), { base: X.NL.state.meta().resetAt }) });
      const h = hold(X, table, 'read'), pulling = X.NL.sync.pull();
      await wait(10);
      ok(h.started && rowIds('srs_records', uid) === idsOf(kept.concat(lost)), 'the fixture is wrong: no pull on its way (' + table + ')');
      paste(X, backup); await wait(5);
      yes(X);
      h.release(); await pulling; await wait(20);
      ok(ids(X) === idsOf(kept) && X.NL.state.logs().length === 2,
        '217: imported while a pull was reading ' + table + ', the device holds ' + ids(X) + ' and ' + X.NL.state.logs().length + ' answer(s): not the backup alone');
    }

    /* Sans compte : ni la phrase du compte, ni celle des mots, qui n'attendent aucun envoi. Un compte arrive pendant la
       question, et la page ne l'a pas encore redessinée : « Oui » ne remplace rien, la feuille le dit d'abord. */
    const N = await live('I5', {});
    N.NL.ui.go('vandaag');
    answers(N, lost);
    N.NL.state.addCustom({ id: 'x-anon', nl: 'de naam', fr: 'le nom' });
    paste(N, backup); await wait(5);
    ok(asks(N) && !off(N) && !says(N, 'importAskAccount') && !says(N, 'importAskUnsent'), '217: with no account, the sheet says ' + read(N));
    const arriving = hold(N, 'user_meta', 'read');
    N.client.auth.verifyOtp({ email: 'import-late@example.com', token: '123456', type: 'email' });
    await wait(5);
    ok(arriving.started && !says(N, 'importAskAccount'), 'the fixture is wrong: the account did not arrive, or the sheet was drawn again');
    yes(N);
    ok(ids(N) === idsOf(lost) && asks(N) && says(N, 'importAskAccount'), '217: an account arrived after the question, « Yes, replace » left ' + ids(N) + ' and the sheet ' + read(N));
    arriving.release(); await wait(30);
    ok(asks(N) && !off(N) && !says(N, 'importAskUnsent'), '217: the account joined, the button is ' + (off(N) ? 'off' : 'on') + ' and the sheet says ' + read(N));
    yes(N); await wait(20);
    const nid = N.NL.sync.user.id;
    ok(ids(N) === idsOf(kept) && rowIds('srs_records', nid) === idsOf(kept) && rowIds('custom_words', nid) === 'x-anon,x-backup',
      '217: confirmed again, the device holds ' + ids(N) + ', its account ' + rowIds('srs_records', nid) + ' and ' + rowIds('custom_words', nid));

    /* De même quand aucun mot n'attend : le compte seul suffit. */
    const N2 = await live('I8', {});
    N2.NL.ui.go('vandaag');
    answers(N2, lost);
    paste(N2, backup);
    const arriving2 = hold(N2, 'user_meta', 'read');
    N2.client.auth.verifyOtp({ email: 'import-late2@example.com', token: '123456', type: 'email' });
    await wait(5);
    yes(N2);
    ok(arriving2.started && ids(N2) === idsOf(lost) && asks(N2) && says(N2, 'importAskAccount'), '217: an account arrived after the question, no word waiting, « Yes, replace » left ' + ids(N2) + ' and the sheet ' + read(N2));
    arriving2.release(); await wait(30);

    /* Connecté, mais le rattachement a échoué : synchroniser, comme le fait l'écran compte, rattache et envoie le mot. */
    const W = await live('I6', {});
    W.NL.ui.go('vandaag');
    W.NL.state.addCustom({ id: 'x-wait', nl: 'de wacht', fr: 'l’attente' });
    server.down = true;
    await W.signIn('import-unattached@example.com');
    server.down = false;
    const wid = W.NL.sync.user && W.NL.sync.user.id;
    ok(!!wid && !W.store['vlaams/owner'], 'the fixture is wrong: the device was attached with the server down');
    paste(W, backup); await wait(30);
    ok(asks(W) && !off(W) && says(W, 'importAskAccount') && !says(W, 'importAskUnsent') && rowIds('custom_words', wid) === 'x-wait',
      '217: signed in but not attached, the account has ' + (rowIds('custom_words', wid) || 'no word') + ' and the sheet says ' + read(W));

    /* Une autre page a donné l'appareil à un autre compte : la page se recharge, et rien n'est remplacé. */
    const wasW = ids(W) + words(W);
    W.store['vlaams/owner'] = uid;
    yes(W);
    ok(W.reloads === 1 && ids(W) + words(W) === wasW, '217: the device went to another account, and « Yes, replace » reloaded ' + W.reloads + ' time(s) and left ' + ids(W) + words(W));

    /* La question d'un appareil retenu (#218) passe devant, et emporte celle-ci. */
    await wait(450);
    const heldStore = clone(X.store);
    delete heldStore['sb-session'];
    const H = await live('I7', heldStore);
    H.NL.ui.go('vandaag');
    answers(H, lost);
    const wasH = ids(H);
    paste(H, backup);
    ok(asks(H), '217: no question on a device whose session expired: ' + read(H));
    await H.signIn('import-other@example.com'); await wait(10);
    ok(!!heldOf(H) && !asks(H), '217: a held device still shows the import question');
    yes(H); await wait(10);
    ok(ids(H) === wasH && !!heldOf(H), '217: a held device took the backup: ' + ids(H));
    console.log('  rien avant « Oui, remplacer » ; puis la sauvegarde seule, ici, au compte et sur un second appareil, même la session expirée ; un mot part d’abord, ou la feuille le dit perdu');
  }

  console.log('\nUNE REMISE À ZÉRO PENDANT UN ENVOI — importer, ou repartir de zéro, à chaque attente (#217)');
  {
    const paste = (P, data) => { P.fields['backup-in'] = JSON.stringify(data); P.tap({ act: 'paste-backup' }); };
    /* La question se répond comme le fait la personne : un envoi en route ne la fait pas attendre, aucun mot n'étant en jeu. */
    const doImport = (P, data) => { paste(P, data); P.tap({ act: 'import-yes' }); };
    const startOver = P => P.tap({ resetYes: '1' });
    const ids = P => P.NL.state.allRecs().map(r => r.id).sort().join();
    const idsOf = list => list.map(it => it.id).sort().join();
    const answers = (P, list) => list.forEach(it => P.NL.srs.grade(it, true, { ex: 'type' }));
    const kept = oi.slice(140, 142), lost = oi.slice(142, 145), last = oi[145];
    /* Les effacements demandés au serveur à partir de maintenant : « table instant ». */
    const erases = P => {
      const from = P.client.from, seen = [];
      P.client.from = t => {
        const q = from(t), lt = q.lt;
        q.lt = (col, v) => { seen.push(t + ' ' + v); return lt(col, v); };
        return q;
      };
      return seen;
    };
    const both = list => list.reduce((a, v) => a.concat('srs_records ' + v, 'review_log ' + v), []).join();
    /* Un appareil connecté : deux réponses et leur sauvegarde, puis trois autres, envoyées. */
    let n = 0;
    const ready = async () => {
      const P = device('Z' + (++n), { whole: true });
      await wait(30);
      P.email = 'race' + n + '@example.com';
      await P.signIn(P.email);
      P.NL.ui.go('vandaag');
      P.uid = P.NL.sync.user.id;
      answers(P, kept); await P.NL.sync.flush();
      P.backup = clone(P.NL.state.exportAll());
      await wait(3);
      answers(P, lost); await P.NL.sync.flush();
      await wait(3);
      return P;
    };
    /* Ce que le compte garde à la fin, et ce qu'en tire un second appareil : la sauvegarde seule, ou rien. */
    const settled = async (P, want, m) => {
      await wait(20); await P.NL.sync.flush(); await wait(10);
      const S = device('Zs' + n);
      await S.boot(); await S.signIn(P.email);
      const at = P.NL.state.meta().resetAt, logs = rowsFor('review_log', P.uid);
      const recs = rowsFor('srs_records', P.uid).map(r => r.item_id).sort().join();
      ok(recs === idsOf(want) && logs.length === want.length && logs.every(l => l.data.base === at),
        m + ': the account holds the records ' + recs + ' and ' + logs.length + ' answer(s), ' + logs.filter(l => l.data.base !== at).length + ' of an earlier reset');
      ok(ids(S) === idsOf(want) && S.NL.state.logs().length === want.length,
        m + ': a second device gets ' + ids(S) + ' and ' + S.NL.state.logs().length + ' answer(s)');
      ok(ids(P) === idsOf(want) && P.NL.sync.status().pending === 0 && P.NL.sync.status().state === 'idle',
        m + ': the device holds ' + ids(P) + ', ' + P.NL.sync.status().pending + ' waiting, ' + P.NL.sync.status().state);
    };
    const ways = [['the import', P => doImport(P, P.backup), kept], ['starting over', startOver, []]];

    for (const [name, act, want] of ways) {
      /* Chaque requête d'un envoi, dans l'ordre : la lecture des réglages, l'effacement d'avant l'époque (un compte que
         personne n'a migré), puis les quatre envois. */
      for (const [table, kind, where, old] of [
        ['user_meta', 'read', 'reading the settings'],
        ['srs_records', 'read', 'erasing what precedes the epoch', true],
        ['srs_records', 'upsert', 'sending the records'],
        ['custom_words', 'upsert', 'sending the words'],
        ['user_meta', 'upsert', 'sending the settings'],
        ['review_log', 'upsert', 'sending the answers']
      ]) {
        const P = await ready(), m = '217: ' + name + ' while a send was ' + where;
        if (old) delete rowsFor('user_meta', P.uid)[0].data.progress;
        answers(P, [last]);
        P.NL.state.setMeta({ xp: 50 });
        P.NL.state.addCustom({ id: 'x-race', nl: 'de race', fr: 'la course' });
        if (name === 'the import') P.backup.custom.push({ id: 'x-race', nl: 'de race', fr: 'la course', kind: 'word', unit: 'eigen' });
        const h = hold(P, table, kind), sent = P.NL.sync.flush();
        await wait(5);
        const seen = erases(P);
        act(P);
        const at = P.NL.state.meta().resetAt;
        ok(h.started && ids(P) === idsOf(want), 'the fixture is wrong: ' + m + ', held ' + h.started + ', the device holds ' + ids(P));
        h.release(); await sent;
        if (kind === 'read') ok(P.NL.sync.status().pending === 0, m + ': it did not leave with that send');
        await settled(P, want, m);
        const mine = seen.filter(s => s.split(' ')[1] === String(at)).join();
        ok(mine === both([at]), m + ': the erases asked were [' + mine + '], not one of each table');
      }

      /* Une seconde remise à zéro pendant que la première s'efface : chacune est faite, une fois. */
      for (const table of ['srs_records', 'review_log']) {
        const P = await ready(), m = '217: ' + name + ' while an earlier reset was erasing ' + table;
        const seen = erases(P), h = hold(P, table, 'read');
        startOver(P); await wait(5);
        const first = P.NL.state.meta().resetAt;
        answers(P, [last]); await wait(3);
        act(P);
        const second = P.NL.state.meta().resetAt;
        ok(h.started && second > first, 'the fixture is wrong: ' + m);
        h.release(); await wait(20);
        ok(P.NL.sync.status().pending === 0, m + ': it did not leave with that send');
        await settled(P, want, m);
        ok(seen.join() === both([first, second]), m + ': the erases asked were [' + seen + '], not each reset once');
      }
    }

    /* Trois de suite, une à chaque lecture des réglages : trois effacements, puis plus une requête. */
    {
      const P = await ready(), seen = erases(P), cuts = [];
      const from = P.client.from;
      P.client.from = t => {
        const q = from(t), then = q.then;
        if (t === 'user_meta' && cuts.length < 3) {
          q.then = (res, rej) => then.call(q, async answer => {
            await wait(3);
            doImport(P, P.backup);
            cuts.push(P.NL.state.meta().resetAt);
            return answer;
          }).then(res, rej);
        }
        return q;
      };
      answers(P, [last]);
      await P.NL.sync.flush();
      ok(cuts.length === 3, '217: three imports were to come, one at each reading of the settings, and the send read them ' + cuts.length + ' time(s)');
      const asked = server.requests;
      await wait(20); await P.NL.sync.flush();
      ok(server.requests === asked, '217: three imports in a row, all sent, and the device still asked the server ' + (server.requests - asked) + ' thing(s)');
      await settled(P, kept, '217: three imports, one at each reading of the settings');
      ok(seen.join() === both(cuts), '217: three imports in a row, the erases asked were [' + seen + ']');
    }

    /* Le réseau tombe avant l'effacement : l'envoi s'arrête, rien n'est parti ni perdu, et le suivant fait tout. */
    {
      const P = await ready(), h = hold(P, 'user_meta', 'read');
      answers(P, [last]);
      const sent = P.NL.sync.flush();
      await wait(5);
      doImport(P, P.backup);
      server.down = true;
      const asked = server.requests;
      h.release(); await sent;
      ok(server.requests - asked === 1 && P.NL.sync.status().state === 'error' && P.NL.sync.unsent().any,
        '217: the network gone before the erase, the send asked ' + (server.requests - asked) + ' thing(s), says ' + P.NL.sync.status().state + ', something left: ' + P.NL.sync.unsent().any);
      ok(JSON.parse(P.store['vlaams/outbox']).reset === P.NL.state.meta().resetAt, '217: the network gone before the erase, the stored outbox lost the reset');
      ok(rowsFor('srs_records', P.uid).length === 5, '217: the network gone before the erase, the account holds ' + rowsFor('srs_records', P.uid).length + ' records, not its 5');
      server.down = false;
      await settled(P, kept, '217: the network back after an import during a send');
    }

    /* Il tombe pendant l'effacement, qu'un tirage attend aussi : une seule requête, et la même suite. */
    {
      const P = await ready(), h = hold(P, 'srs_records', 'late');
      doImport(P, P.backup);
      const sent = P.NL.sync.flush();
      await wait(5);
      const pulling = P.NL.sync.pull();
      await wait(5);
      server.down = true;
      const asked = server.requests;
      h.release(); await sent; await pulling;
      ok(server.requests - asked === 1 && P.NL.sync.status().state === 'error' && JSON.parse(P.store['vlaams/outbox']).reset === P.NL.state.meta().resetAt,
        '217: the network gone during the erase, the device asked ' + (server.requests - asked) + ' thing(s), says ' + P.NL.sync.status().state + ' and keeps ' + P.store['vlaams/outbox'].slice(-30));
      server.down = false;
      await settled(P, kept, '217: the network back after an erase that failed');
    }

    /* Une seconde remise à zéro pendant qu'un tirage seul efface la première : il fait les deux, et la boîte stockée le sait
       aussitôt : une page fermée avant la suite ne les refait pas. */
    {
      const P = await ready();
      P.offline(true); startOver(P);
      P.ctx.navigator.onLine = true;
      const first = P.NL.state.meta().resetAt, seen = erases(P), h = hold(P, 'review_log', 'read'), pulling = P.NL.sync.pull();
      await wait(5);
      P.NL.state.resetProgress();
      const second = P.NL.state.meta().resetAt;
      ok(h.started && second > first, 'the fixture is wrong: no second reset during the erase a pull makes');
      const reading = hold(P, 'user_meta', 'read');
      h.release(); await wait(10);
      ok(reading.started && seen.join() === both([first, second]) && !JSON.parse(P.store['vlaams/outbox']).reset,
        '217: a second reset during the erase a pull makes, the erases asked were [' + seen + '] and the stored outbox keeps ' + JSON.parse(P.store['vlaams/outbox']).reset);
      reading.release(); await pulling;
    }

    /* Un tirage part pendant que l'envoi efface : il ne refait pas l'effacement. Le sien, arrivé après l'envoi des réponses
       de la sauvegarde, plus vieilles que l'import, les enlèverait au compte. */
    {
      const P = await ready(), seen = erases(P), h = hold(P, 'srs_records', 'read');
      doImport(P, P.backup); await wait(5);
      const late = hold(P, 'review_log', 'late'), pulling = P.NL.sync.pull();
      await wait(5);
      h.release(); await wait(20);
      ok(h.started && late.started, 'the fixture is wrong: no erase on its way');
      late.release(); await pulling;
      await settled(P, kept, '217: a pull during the erase of an import');
      ok(seen.join() === both([P.NL.state.meta().resetAt]), '217: a pull during the erase of an import, the erases asked were [' + seen + ']');
    }
    /* Et dans l'autre sens : le tirage efface, l'envoi attend son tour avant de prendre la boîte. */
    {
      const P = await ready();
      P.offline(true); doImport(P, P.backup);
      P.ctx.navigator.onLine = true;
      const seen = erases(P), late = hold(P, 'review_log', 'late'), pulling = P.NL.sync.pull();
      await wait(5);
      const sent = P.NL.sync.flush();
      await wait(20);
      ok(late.started, 'the fixture is wrong: no erase on its way');
      late.release(); await pulling; await sent;
      await settled(P, kept, '217: a send during the erase a pull makes');
      ok(seen.join() === both([P.NL.state.meta().resetAt]), '217: a send during the erase a pull makes, the erases asked were [' + seen + ']');
    }

    /* Un tirage part pendant que des réponses d'avant l'import voyagent encore : il n'efface qu'une fois l'envoi arrivé.
       Sinon elles arriveraient après, et le compte garderait ces lignes à la place de celles de la sauvegarde. */
    for (const table of ['srs_records', 'review_log']) {
      const P = await ready();
      answers(P, [last]);
      const data = clone(P.NL.state.exportAll());
      await wait(3);
      const h = hold(P, table, 'upsert'), sent = P.NL.sync.flush();
      await wait(5);
      if (table === 'review_log') doImport(P, data); else startOver(P);
      const pulling = P.NL.sync.pull();
      await wait(20);
      ok(h.started, 'the fixture is wrong: nothing on its way (' + table + ')');
      h.release(); await sent; await pulling;
      await settled(P, table === 'review_log' ? kept.concat(lost, last) : [], '217: a pull while ' + table + ' from before a reset was on its way');
    }

    /* Une autre personne se connecte pendant un effacement : celui qui attendait son tour n'en demande pas un de plus. */
    {
      const P = await ready();
      P.offline(true); startOver(P);
      P.ctx.navigator.onLine = true;
      const seen = erases(P), h = hold(P, 'srs_records', 'read');
      const one = P.NL.sync.pull();
      await wait(5);
      const two = P.NL.sync.pull();
      await wait(5);
      await P.signIn('race-other@example.com');
      const asked = seen.length;
      ok(h.started && !!heldOf(P), 'the fixture is wrong: no erase on its way, or the device is not held');
      h.release(); await one; await two; await wait(5);
      ok(seen.slice(asked).every(s => s.indexOf('review_log') === 0) && seen.length <= asked + 1,
        '217: the account changed during an erase, and the device asked again [' + seen.slice(asked) + ']');
      ok(!!P.NL.sync.unsent().any, '217: the account changed during an erase, and the reset was forgotten');
    }
    console.log('  à chaque attente, l’effacement est fait, une fois, et le compte n’a que la sauvegarde, ou rien ; ni réseau coupé, ni tirage en même temps, ni remises à zéro en chaîne ne le perdent');
  }

  console.log('\n' + checks + ' checks, ' + (fails ? fails + ' FAILED' : 'SYNC OK'));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH ' + (e && e.stack || e)); process.exit(1); });
