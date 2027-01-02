/* Synchronisation avec Supabase.

   L'appareil reste la source de vérité immédiate : chaque écriture part d'abord
   dans IndexedDB, comme avant, puis dans une boîte d'envoi persistée. La boîte
   se vide vers la base dès qu'il y a du réseau. Dans le train, rien ne change ;
   au retour, tout rattrape.

   Conflits : par élément, la révision la plus récente gagne. Pour les réglages,
   une fusion champ par champ — l'XP d'un appareil ne doit pas effacer celle de
   l'autre.

   Sans configuration (pas d'URL Supabase au build), tout ce module est inerte et
   l'app fonctionne en local exactement comme avant. */
NL.sync = (function () {
  'use strict';
  const cfg = window.NL_CONFIG || {};
  const lib = window.supabase;
  const enabled = !!(cfg.supabaseUrl && cfg.supabaseAnonKey && lib && lib.createClient);

  const QKEY = 'vlaams/outbox';
  const OWNER = 'vlaams/owner';
  const PAGE = 1000;
  /* Ce qui range chaque table lue par pages : sa clé, sans le compte. Sans ORDER BY, Postgres ne
     promet aucun ordre d'une requête à l'autre : deux pages peuvent se chevaucher et laisser une
     ligne de côté, et le cours fait plus d'une page de fiches. */
  const PAGE_ORDER = { srs_records: ['item_id'], custom_words: ['id'], review_log: ['t', 'item_id'] };
  const LOG_DAYS = 62;            // deux mois : ce que l'écran des fautes relit

  let client = null, user = null;
  let state = enabled ? 'idle' : 'off';     // off | idle | syncing | error | offline
  let lastSync = null, lastError = null, timer = null, flushing = null;
  const subs = [];

  /* ---------------- boîte d'envoi ---------------- */
  const empty = () => ({ recs: {}, customs: {}, meta: false, logs: [], reset: 0 });
  let box = load();
  /* Ce qui part en ce moment. Sorti de la boîte, il reste dans ce que garde vlaams/outbox tant que
     l'envoi n'a pas réussi : une page fermée en route le retrouve au chargement suivant. */
  let sending = null;
  function load() {
    try { return Object.assign(empty(), JSON.parse(localStorage.getItem(QKEY) || '{}')); }
    catch (e) { return empty(); }
  }
  const logKey = l => (l ? l.t + '|' + l.id : '');
  /* Deux boîtes en une, de la même forme ; `b` l'emporte sur `a` pour une fiche ou un mot, et une
     réponse n'y est qu'une fois. */
  function join(a, b) {
    const have = new Set(b.logs.map(logKey));
    return {
      recs: Object.assign({}, a.recs, b.recs),
      customs: Object.assign({}, a.customs, b.customs),
      meta: a.meta || b.meta,
      logs: a.logs.filter(l => !have.has(logKey(l))).concat(b.logs),
      reset: Math.max(a.reset || 0, b.reset || 0)
    };
  }
  /* La boîte et ce qui part, en une : ce qui est stocké, et ce qui revient dans la boîte quand
     l'envoi échoue. */
  const whole = () => (sending ? join(sending, box) : box);
  function persist() {
    if (moved()) return;
    try { localStorage.setItem(QKEY, JSON.stringify(whole())); } catch (e) {}
  }
  const pending = () => Object.keys(box.recs).length + Object.keys(box.customs).length +
    (box.meta ? 1 : 0) + box.logs.length + (box.reset ? 1 : 0);

  /* Les réglages du compte, tels que cette page les a lus ou envoyés en dernier (une copie : ceux de
     l'appareil changent en place). null : rien lu depuis le chargement, alors que des réglages
     attendaient déjà ; ils peuvent porter de la progression. */
  let known = null;
  const copy = m => JSON.parse(JSON.stringify(m || {}));
  const earned = m => {
    const p = (m && m.progress) || {};
    return JSON.stringify([p.reached || 0, (p.scenariosDone || []).slice().sort(), (p.listenDone || []).slice().sort(),
      (m && m.xp) || 0, (m && m.streak) || 0]);
  };
  /* Ce qui n'est pas encore au compte, envoi en cours compris. n : les réponses, une par t|id, et les
     mots à soi. any : n, ou une fiche, une remise à zéro, ou des réglages qui portent de la progression,
     de l'XP ou une série que le compte n'a pas : ce que la fusion prendrait à l'appareil. Un thème ou un
     rythme changé seul ne compte pas, ni un compte en avance sur l'appareil. Compté aussi dans la boîte
     stockée : une autre page de ce navigateur y a mis ce qu'elle n'a pas encore envoyé, que celle-ci n'a
     pas en mémoire. */
  function unsent() {
    const w = join(load(), whole());
    const answers = new Set(w.logs.filter(l => l && l.id && l.t).map(logKey));
    const n = answers.size + wordsIn(w).length;
    const any = n > 0 || !!w.reset || Object.keys(w.recs).some(id => !!NL.state.rec(id)) ||
      (!!w.meta && (known === null || earned(mergeMeta(known, NL.state.meta())) !== earned(known)));
    return { n, any };
  }

  /* Les mots à soi qu'une boîte garde encore : ajoutés ici, pas supprimés. */
  function wordsIn(w) {
    const own = new Set(NL.state.customs().map(c => c.id));
    return Object.keys(w.customs).filter(id => w.customs[id] !== 'deleted' && own.has(id));
  }
  const unsentWords = () => wordsIn(join(load(), whole()));

  const owner = () => { try { return localStorage.getItem(OWNER); } catch (e) { return null; } };
  const setOwner = id => { try { id ? localStorage.setItem(OWNER, id) : localStorage.removeItem(OWNER); } catch (e) {} };
  /* Un compte possède l'appareil et la synchro est configurée : le repli des alias attend
     le tirage qui suit le chargement — ou, la session perdue, celui de la connexion
     suivante (app.js). */
  const owned = () => enabled && !!owner();
  /* Le compte que touche ce qu'on remplace ici : celui de la page, sinon celui qui possède l'appareil, sa session
     expirée ou non ; null, aucun. */
  const account = () => (enabled ? (user ? user.id : owner()) : null);

  function notify() { subs.forEach(fn => { try { fn(status()); } catch (e) {} }); }
  const onChange = fn => subs.push(fn);

  /* Chaque écriture locale atterrit ici. On ne garde que la dernière version
     d'un élément : dix révisions hors ligne ne font qu'une ligne à envoyer. */
  NL.state.onWrite((type, v) => {
    if (!enabled) return;
    if (type === 'rec') box.recs[v.id] = 1;
    else if (type === 'meta') box.meta = true;
    else if (type === 'custom') box.customs[v.id] = 1;
    else if (type === 'custom-del') box.customs[v] = 'deleted';
    else if (type === 'log') { box.logs.push(v); if (box.logs.length > 5000) box.logs.shift(); }
    /* Une remise à zéro : ce qui en descendait n'est plus à envoyer, et le
       serveur devra effacer la même chose avant d'être relu. Sans compte, elle
       reste sur l'appareil : à la connexion suivante, elle effacerait sinon
       tout l'historique du compte, sur le serveur et sur chacun de ses appareils.
       Connecté mais pas encore rattaché, elle est déjà celle du compte. */
    else if (type === 'reset') {
      if (owner() || user) box.reset = Math.max(box.reset || 0, v);
      prune(v); box.meta = true;
    }
    persist();
    schedule();
  });

  /* Ce qu'une remise à zéro retire de la boîte, et de ce qui part : les fiches
     effacées, et les lignes de journal qui descendent d'avant la coupe. Ce qui a
     été écrit depuis — une progression anonyme, par exemple — attend son envoi. */
  function prune(cut) {
    [box, sending].forEach(b => {
      if (!b) return;
      Object.keys(b.recs).forEach(id => { if (!NL.state.rec(id)) delete b.recs[id]; });
      b.logs = b.logs.filter(l => ((l && l.base) || 0) >= cut);
    });
  }

  /* Une réponse qui attend déjà, ou qui part, n'est pas mise deux fois. */
  function queueAll() {
    NL.state.allRecs().forEach(r => { box.recs[r.id] = 1; });
    NL.state.customs().forEach(c => { box.customs[c.id] = 1; });
    const have = new Set(whole().logs.map(logKey));
    NL.state.logs().forEach(l => { if (!have.has(logKey(l))) { have.add(logKey(l)); box.logs.push(l); } });
    box.meta = true;
    persist();
  }

  function schedule(ms) {
    if (!user) return;
    clearTimeout(timer);
    timer = setTimeout(() => flush(), ms == null ? 2500 : ms);
  }

  /* ---------------- connexion ---------------- */
  async function init() {
    if (!enabled) return null;
    /* Rien n'attend : le compte a ce que l'appareil a, pour autant qu'on le sache. */
    if (!whole().meta) known = copy(NL.state.meta());
    client = lib.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' }
    });
    client.auth.onAuthStateChange((event, session) => {
      const next = session && session.user;
      if (event === 'SIGNED_IN' && next && (!user || user.id !== next.id)) {
        user = next;
        adopt().then(() => { notify(); if (NL.ui && NL.ui.onAuth) NL.ui.onAuth(); });
      }
      if (event === 'SIGNED_OUT') { user = null; held = null; heldFrom = null; notify(); }
    });
    try {
      const { data } = await client.auth.getSession();
      user = data && data.session ? data.session.user : null;
    } catch (e) { user = null; }
    if (user) adopt().then(notify, notify);   // l'interface s'affiche sans attendre le réseau
    window.addEventListener('online', () => { state = 'idle'; notify(); if (!reattach()) flush(); });
    window.addEventListener('offline', () => { state = 'offline'; notify(); });
    /* Une autre page a écrit dans le stockage : si elle a donné l'appareil à un autre compte, celle-ci se recharge. */
    window.addEventListener('storage', () => { moved(); });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flush();
      else if (user && !reattach()) pull().then(() => flush());   // retour sur l'onglet : rattraper les autres appareils
    });
    setInterval(() => { if (!reattach()) flush(); }, 60000);
    return user;
  }

  /* Connecté mais pas rattaché : l'adoption a échoué sur le réseau. Chaque
     occasion de synchroniser la retente ; sinon la synchro resterait éteinte
     jusqu'au prochain chargement. Rend vrai quand une adoption est en route. */
  function reattach() {
    if (!user || attached()) return false;
    adopt().then(notify, notify);
    return true;
  }

  /* Rattache les données de cet appareil au compte connecté.
     - appareil vierge ou déjà à ce compte : on tire puis on pousse ;
     - progression anonyme : elle est adoptée par le compte ;
     - un AUTRE compte avait utilisé cet appareil : ses données sont effacées
       d'abord, pour ne jamais mélanger deux personnes. S'il en reste qui ne sont
       jamais parties (unsent), rien n'est effacé, envoyé ni rattaché : l'appareil
       est retenu (held) et l'écran compte le demande. « Continuer et effacer »
       (confirmHeld) efface et rattache ; « Arrêter ici » (leave) déconnecte cet
       appareil seulement. */
  /* Le retour du lien magique déclenche à la fois l’événement de connexion et
     getSession : un seul rattachement par compte. */
  let adopting = null, adoptedFor = null;
  /* Le compte auquel CETTE page a rattaché l'appareil. Distinct de vlaams/owner :
     si l'écriture de celui-ci échoue, la page reste rattachée au lieu de refaire
     l'adoption à chaque occasion — ou d'attendre, depuis pull(), l'adoption même
     qui l'appelle. */
  let attachedTo = null;
  /* La question posée à cet appareil : null, ou { n }, ce que compte unsent(). heldFrom : le compte
     auquel sont les données qu'il garde, pour voir une autre page les donner à quelqu'un (moved). */
  let held = null, heldFrom = null;
  /* yes : la personne a répondu « Continuer et effacer ». Sans lui, chaque essai retrouve la question. */
  function adopt(yes) {
    if (!yes && adoptedFor === user.id && adopting) return adopting;
    adoptedFor = user.id;
    adopting = doAdopt(yes).catch(e => { adoptedFor = null; throw e; });
    return adopting;
  }
  async function doAdopt(yes) {
    /* Un envoi en route finit d'abord : ce qu'il n'a pas pu envoyer est revenu dans la boîte, et
       l'appareil se juge tel qu'il est. */
    if (flushing) await flushing;
    if (moved()) return;
    const prev = owner();
    const left = prev && prev !== user.id && !yes ? unsent() : null;
    if (left && left.any) {
      held = { n: left.n }; heldFrom = prev; adoptedFor = null;
      return;
    }
    held = null; heldFrom = null;
    if (prev && prev !== user.id) {
      await NL.state.clearAll();
      box = empty(); known = null; persist();
    } else if (!prev) {
      /* La progression anonyme rejoint le compte telle quelle : elle descend
         désormais de la dernière remise à zéro du compte, si bien qu'une remise
         à zéro du compte ne l'efface pas, et qu'une remise à zéro faite ici
         sans compte ne passe pas au compte. Même sans rien à adopter : une
         remise à zéro faite sans compte ne laisse souvent rien sur l'appareil,
         mais son instant passerait au compte par la fusion des réglages. Les
         lignes déjà dans la boîte sont rebasées aussi : après un rechargement,
         ce sont d'autres objets que celles du journal. */
      let remote;
      try { remote = await readMeta(user.id); }
      catch (e) { adoptedFor = null; fail(e); return; }   // rien n'est rattaché : reattach() réessaiera
      known = copy(remote);
      /* Une remise à zéro pressée connecté, avant ce rattachement, est celle du
         compte : le rebasage ne la défait pas. */
      const at = Math.max((remote && remote.resetAt) || 0, box.reset || 0, NL.state.ENGINE_EPOCH);
      NL.state.rebase(at);
      /* Les réglages du compte gagnent : ceux d'ici comptent comme jamais datés, même choisis
         avant la connexion. La fusion garde ce que le compte n'a pas, comme les sons ou la
         langue d'affichage qu'aucun de ses appareils n'a encore choisis, et le score et la
         frontière suivent ses règles de toujours. Faite avant le rattachement : si le premier
         tirage échoue, une séance faite entre-temps date des réglages qui sont déjà ceux du
         compte, et les textes portent déjà son prénom et sa ville. Un compte sans réglages, ou
         dont les réglages n'ont pas de date (un appareil seulement ouvert l'a créé), prend ceux
         d'ici. */
      if (remote && remote.updatedAt) {
        takeMeta(mergeMeta(Object.assign({}, NL.state.meta(), { updatedAt: 0 }), remote));
        NL.content.refresh();
      }
      box.logs.forEach(l => { if (l && typeof l === 'object') l.base = at; });
      if (NL.state.seenCount() + NL.state.customs().length > 0) queueAll();
    }
    setOwner(user.id); attachedTo = user.id;
    await pull();
    await flush();
  }

  /* Tant que l'appareil n'est pas rattaché au compte connecté, rien ne part ni
     n'arrive : sa progression n'a pas encore été rebasée sur celle du compte,
     et une remise à zéro faite sans compte partirait avec elle. */
  const attached = () => !!user && attachedTo === user.id;

  /* Une autre page de ce navigateur a donné l'appareil à un autre compte : celle-ci porte encore, en
     mémoire, les données et la boîte du premier. Elle se recharge avant d'écrire ou d'envoyer quoi que
     ce soit. Un propriétaire qui n'a pas pu s'écrire (null) n'est pas un autre compte. Retenue, elle porte
     les données du compte d'avant : une autre page qui a continué et effacé les a données au suivant. */
  let leaving = false;
  function moved() {
    const o = owner(), mine = attachedTo || heldFrom;
    if (!mine || !o || o === mine) return false;
    if (!leaving) { leaving = true; try { location.reload(); } catch (e) {} }
    return true;
  }

  /* Une étape de la synchro faite pour un compte qui n'est plus celui de la page — une connexion est
     arrivée entre-temps — s'arrête là : rien de plus n'est écrit ici ni envoyé, et rien ne s'annonce. */
  function still(uid) {
    if (!user || user.id !== uid || moved()) throw Object.assign(new Error('the account changed'), { stale: true });
  }
  const real = e => !(e && e.stale);

  async function signIn(email) {
    if (!enabled) return { error: 'off' };
    const { error } = await client.auth.signInWithOtp({
      email, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: true }
    });
    return { error: error ? error.message : null };
  }

  /* Le code à six chiffres : indispensable quand le lien s'ouvre dans un autre
     navigateur que celui où tu l'as demandé — cas courant avec Outlook. */
  async function verifyCode(email, token) {
    if (!enabled) return { error: 'off' };
    const { data, error } = await client.auth.verifyOtp({ email, token: String(token).trim(), type: 'email' });
    if (error) return { error: error.message };
    /* supabase-js lance SIGNED_IN avant de rendre la main : l'adoption est alors déjà partie de
       l'événement. Dans un cas comme dans l'autre, le code ne rend la main qu'après elle. */
    if (data && data.user) {
      if (!user || user.id !== data.user.id) { user = data.user; adopt(); }
      try { await adopting; } catch (e) {}
      notify();
    }
    return { error: null };
  }

  /* Déconnexion : on envoie ce qui reste, puis on efface l'appareil. La personne
     suivante ne voit rien de la progression ; seule la langue d'affichage reste
     (clearAll la garde, sans updatedAt). Le compte suivant en hérite s'il n'en a
     pas, et l'envoie ; s'il en a une, c'est la sienne qui l'emporte. Pas encore
     rattaché, ce qui a été fait ici n'est pas encore au compte : on le
     rattache d'abord.
     Ce qui n'est toujours pas au compte après l'envoi n'est pas effacé sans demander : signOut() rend
     alors { held: { n } }, ne touche à rien et reste connecté ; signOut(true), la personne a choisi
     d'effacer. Rend { held: null } une fois déconnecté. Retenu (held), se déconnecter, c'est leave().
     Hors ligne, le jeton expiré, la bibliothèque tente de le renouveler pendant 25 secondes, échoue,
     et garde la session : l'écran attendait, et l'appareil vidé était encore connecté au chargement
     suivant. En ligne, elle a le temps de fermer la session au serveur (SIGNOUT_WAIT) ; hors ligne,
     elle ne le peut pas, et on ne l'attend pas. Puis la session part d'ici, quoi qu'elle réponde. */
  const SIGNOUT_WAIT = 3000;
  async function signOut(force) {
    if (!enabled || !user) return { held: null };
    if (!held && !attached()) { try { await adopt(); } catch (e) {} }
    if (held) { await leave(); return { held: null }; }
    try { await flush(); } catch (e) {}
    const left = unsent();
    if (left.any && force !== true) return { held: { n: left.n } };
    await endSession();
    await NL.state.clearAll();
    box = empty(); sending = null; known = null; persist(); setOwner(null);
    forget();
    return { held: null };
  }

  /* Personne n'est plus connecté sur cette page : ni compte, ni adoption, ni rattachement, ni question. */
  function forget() {
    user = null; adopting = null; adoptedFor = null; attachedTo = null; held = null; heldFrom = null;
    notify();
  }

  /* La session se ferme, au serveur si le réseau le permet (voir signOut), puis ici. opts : ceux de
     la bibliothèque ; { scope: 'local' } ne ferme que celle de cet appareil. */
  async function endSession(opts) {
    const out = Promise.resolve().then(() => client.auth.signOut(opts)).catch(() => {});
    if (typeof navigator === 'undefined' || navigator.onLine !== false) {
      await Promise.race([out, new Promise(r => setTimeout(r, SIGNOUT_WAIT))]);
    }
    dropSession();
  }

  /* « Continuer et effacer » : ce que l'appareil garde de l'autre compte est effacé, et il passe à
     celui-ci, comme sans question. */
  async function confirmHeld() {
    if (!enabled || !user || !held) return;
    try { await adopt(true); } catch (e) {}
    notify();
  }

  /* « Arrêter ici » : cet appareil seulement se déconnecte. Les données, la boîte et le propriétaire
     restent, pour l'autre compte qui se connectera ici et les enverra. */
  async function leave() {
    if (!enabled || !user) return;
    await endSession({ scope: 'local' });
    forget();
  }

  /* La session que la bibliothèque range dans localStorage, sous la clé que porte client.auth.storageKey,
     et l'utilisateur qu'elle garde à côté ; les codes de connexion en attente restent. */
  function dropSession() {
    const key = client.auth && client.auth.storageKey;
    if (!key) return;
    [key, key + '-user'].forEach(k => { try { localStorage.removeItem(k); } catch (e) {} });
  }

  /* ---------------- tirer ---------------- */
  /* Les lectures se bornent au compte comme les effacements : la politique de
     sécurité des lignes le fait déjà, ce filtre le fait encore si elle tombe.
     Chaque étape de la synchro nomme le compte pour lequel elle a commencé (uid). */
  async function selectAll(table, filter, uid) {
    const rows = [];
    for (let from = 0; ; from += PAGE) {
      let q = client.from(table).select('*').eq('user_id', uid);
      if (filter) q = filter(q);
      PAGE_ORDER[table].forEach(col => { q = q.order(col); });
      const { data, error } = await q.range(from, from + PAGE - 1);
      if (error) throw error;
      rows.push.apply(rows, data || []);
      if (!data || data.length < PAGE) return rows;
    }
  }

  /* Les remises à zéro passent AVANT tout le reste, dans les deux sens.
     La nôtre d'abord : le serveur efface ce que cet appareil a effacé, sinon la
     lecture qui suit le lui rendrait. Puis celle des autres : si le serveur
     porte une remise à zéro plus récente, la copie locale est périmée et rien
     d'elle ne doit repartir. Rend les réglages du serveur, déjà lus. */
  async function settleResets(uid) {
    await eraseWaiting(uid);
    const remote = await readMeta(uid);
    still(uid);
    known = copy(remote);
    /* Des réglages de l'ancien moteur : personne n'a encore migré ce compte. Le
       premier appareil qui les voit efface ce que la migration aurait effacé. */
    if (remote && attached() && (!remote.progress || (remote.dataVersion || 1) < 3)) {
      await eraseBefore(NL.state.ENGINE_EPOCH, uid);
      still(uid);
    }
    if (remote && (remote.resetAt || 0) > (NL.state.meta().resetAt || 0)) {
      NL.state.resetProgress(remote.resetAt, true);
      prune(remote.resetAt); persist();
      NL.content.refresh();
    }
    return remote;
  }

  /* Une remise à zéro qui arrive pendant l'effacement d'une autre (importer, repartir de zéro) s'efface à son tour : seule
     celle que le serveur vient de faire quitte la boîte. Un effacement à la fois, et jamais pendant un envoi : un tirage et
     un envoi peuvent se croiser, et des lignes d'avant la coupe arriveraient après elle, ou la coupe après les réponses
     d'une sauvegarde, plus vieilles qu'elle. */
  let erasing = null;
  async function eraseWaiting(uid) {
    while (box.reset) {
      const first = erasing || (sending && flushing);
      if (first) { await first; still(uid); continue; }
      const at = box.reset;
      erasing = eraseBefore(at, uid);
      try { await erasing; } finally { erasing = null; }
      still(uid);
      if (box.reset === at) { box.reset = 0; box.meta = true; persist(); }
    }
  }

  /* Le filtre sur user_id double la politique de sécurité des lignes : si elle
     tombait un jour, la remise à zéro d'une personne n'effacerait pas les autres. */
  async function eraseBefore(at, uid) {
    let r = await client.from('srs_records').delete().eq('user_id', uid).lt('updated_at', at);
    if (r.error) throw r.error;
    r = await client.from('review_log').delete().eq('user_id', uid).lt('t', at);
    if (r.error) throw r.error;
  }

  async function readMeta(uid) {
    const { data, error } = await client.from('user_meta').select('*').eq('user_id', uid).range(0, 0);
    if (error) throw error;
    return data && data[0] ? data[0].data : null;
  }

  /* Les réglages fusionnés prennent la place de ceux d'ici. Une langue d'affichage
     qui change ainsi vient d'un autre appareil : NL.lang le voit, et le dira dans l'avis. */
  function takeMeta(merged) {
    NL.lang.fromAccount(() => NL.state.setMeta(merged, true));
  }

  /* Une ligne du serveur qui descend d'une remise à zéro antérieure à la nôtre
     est en cours d'effacement ; sans `base`, elle vient de la version
     précédente, qui écrit encore après l'époque. Ni l'une ni l'autre n'entre. */
  const stale = (row, cut) => ((row.data && row.data.base) || 0) < cut;

  async function pull() {
    if (!user) return;
    /* « Synchroniser maintenant » après une adoption échouée : la retenter.
       L'adoption tire elle-même une fois rattachée. */
    if (!attached()) { try { await adopt(); } catch (e) { fail(e); } return; }
    if (moved()) return;
    const uid = user.id;
    state = 'syncing'; notify();
    try {
      const remoteMeta = await settleResets(uid);
      /* Relue à chaque ligne : une sauvegarde importée, ou une remise à zéro, pendant que la lecture est en route efface
         aussi ce que celle-ci rapporte. */
      const cut = () => NL.state.meta().resetAt || 0;
      const recs = await selectAll('srs_records', null, uid);
      still(uid);
      recs.forEach(row => {
        if (stale(row, cut())) return;
        const local = NL.state.rec(row.item_id);
        if (box.recs[row.item_id] && local && (local.updatedAt || 0) >= row.updated_at) return;
        if (!local || (local.updatedAt || 0) < row.updated_at) {
          NL.state.setRec(Object.assign({}, row.data, { id: row.item_id, updatedAt: row.updated_at }), true);
        }
      });

      const words = await selectAll('custom_words', null, uid);
      still(uid);
      words.forEach(row => {
        const local = NL.state.customs().find(c => c.id === row.id);
        if ((local && (local.updatedAt || 0) >= row.updated_at) || box.customs[row.id]) return;
        if (row.deleted) { if (local) NL.state.delCustom(row.id, true); }
        else NL.state.putCustom(Object.assign({}, row.data, { id: row.id, updatedAt: row.updated_at }), true);
      });

      if (remoteMeta) {
        const merged = mergeMeta(NL.state.meta(), remoteMeta);
        takeMeta(merged);
        if (JSON.stringify(merged) !== JSON.stringify(remoteMeta)) { box.meta = true; persist(); }
      } else {
        box.meta = true; persist();
      }

      const since = Date.now() - LOG_DAYS * 86400000;
      const have = new Set(NL.state.logs().map(l => l.t + '|' + l.id));
      const logs = await selectAll('review_log', q => q.gte('t', since), uid);
      still(uid);
      logs.sort((a, b) => a.t - b.t).forEach(row => {
        if (!stale(row, cut()) && !have.has(row.t + '|' + row.item_id)) NL.state.logReview(row.data, true);
      });

      NL.content.refresh();
      NL.srs.fold();
      done();
    } catch (e) { if (real(e)) fail(e); }
  }

  /* ---------------- pousser ---------------- */
  function flush() {
    if (!enabled || !attached() || moved()) return Promise.resolve();
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { state = 'offline'; notify(); return Promise.resolve(); }
    if (flushing) return flushing;
    flushing = doFlush().finally(() => { flushing = null; });
    return flushing;
  }

  async function doFlush() {
    if (!pending()) { done(); return; }
    const uid = user.id;
    state = 'syncing'; notify();
    let remoteMeta = null;
    /* Une remise à zéro arrivée pendant cette lecture s'efface avant l'envoi : prise avec la boîte, elle ne serait jamais
       faite au serveur, et les réponses d'une sauvegarde importée, qu'il a déjà, y garderaient leur ancienne base. */
    try { do { remoteMeta = await settleResets(uid); } while (box.reset); }
    catch (e) { if (real(e)) { fail(e); schedule(30000); } return; }
    if (!pending()) { done(); return; }
    /* On prend ce qui attend et la boîte repart vide : ce qui s'écrit PENDANT
       l'envoi y va, au lieu d'être effacé par erreur. Ce qui part reste stocké
       avec elle (whole) jusqu'à ce qu'il ait réussi. */
    const snap = box;
    sending = snap; box = empty();
    try {
      const recRows = Object.keys(snap.recs).map(id => NL.state.rec(id)).filter(Boolean).map(r => ({
        user_id: uid, item_id: r.id, data: r, updated_at: r.updatedAt || Date.now()
      }));
      for (let i = 0; i < recRows.length; i += 500) {
        still(uid);
        const { error } = await client.from('srs_records').upsert(recRows.slice(i, i + 500), { onConflict: 'user_id,item_id' });
        if (error) throw error;
      }

      const now = Date.now();
      const wordRows = Object.keys(snap.customs).map(id => {
        if (snap.customs[id] === 'deleted') return { user_id: uid, id, data: {}, deleted: true, updated_at: now };
        const c = NL.state.customs().find(x => x.id === id);
        return c ? { user_id: uid, id, data: c, deleted: false, updated_at: c.updatedAt || now } : null;
      }).filter(Boolean);
      if (wordRows.length) {
        still(uid);
        const { error } = await client.from('custom_words').upsert(wordRows, { onConflict: 'user_id,id' });
        if (error) throw error;
      }

      if (snap.meta) {
        /* Les réglages se fusionnent avec la copie du serveur AVANT l'envoi :
           l'XP gagnée ailleurs pendant que cet appareil était hors ligne reste. Pour le compte de
           la page seulement : la fusion s'écrit aussitôt dans le stockage de l'appareil. */
        still(uid);
        if (remoteMeta) takeMeta(mergeMeta(NL.state.meta(), remoteMeta));
        const m = NL.state.meta();
        /* Sans date, des réglages que personne n'a choisis : la ligne part à 0, pas à « maintenant »,
           sinon le serveur refuserait ceux qu'un autre appareil a écrits avant. */
        const { error } = await client.from('user_meta').upsert(
          { user_id: uid, data: m, updated_at: m.updatedAt || 0 }, { onConflict: 'user_id' });
        if (error) throw error;
        known = copy(m);
      }

      const logRows = snap.logs.filter(l => l && l.id && l.t).map(l => ({ user_id: uid, t: l.t, item_id: l.id, data: l }));
      for (let i = 0; i < logRows.length; i += 500) {
        still(uid);
        const { error } = await client.from('review_log').upsert(logRows.slice(i, i + 500),
          { onConflict: 'user_id,t,item_id', ignoreDuplicates: true });
        if (error) throw error;
      }
      sending = null; persist();
      done();
    } catch (e) {
      /* Échec : ce qui partait revient dans la boîte, fusionné avec ce qui est
         arrivé entre-temps. Rien n'est perdu ; on réessaie plus tard. Sauf si
         l'appareil est passé à un autre compte pendant l'envoi : rien du premier
         ne revient, pour ne jamais partir au second. */
      if (!moved() && (owner() || attachedTo) === uid) box = whole();
      sending = null; persist();
      if (real(e)) { fail(e); schedule(30000); }
    }
  }

  function done() { state = 'idle'; lastSync = Date.now(); lastError = null; notify(); }
  function fail(e) {
    state = (typeof navigator !== 'undefined' && navigator.onLine === false) ? 'offline' : 'error';
    lastError = (e && e.message) || String(e);
    notify();
  }

  /* ---------------- fusion des réglages ---------------- */
  /* Le cumul se prend au maximum, les listes s'unissent, la série suit le jour
     le plus récent, et le reste — thème, rythme, prénom — revient à la version
     modifiée en dernier. */
  function mergeMeta(a, b) {
    a = a || {}; b = b || {};
    const newer = (a.updatedAt || 0) >= (b.updatedAt || 0) ? a : b;
    const out = Object.assign({}, newer === a ? b : a, newer);
    out.xp = Math.max(a.xp || 0, b.xp || 0);
    out.best = Math.max(a.best || 0, b.best || 0, a.streak || 0, b.streak || 0);
    const la = a.lastDay || '', lb = b.lastDay || '';
    if (la !== lb) { const w = la > lb ? a : b; out.lastDay = w.lastDay; out.streak = w.streak; }
    else out.streak = Math.max(a.streak || 0, b.streak || 0);
    ['doneDay', 'exDay'].forEach(k => {
      const cnt = k === 'doneDay' ? 'doneToday' : 'exToday';
      const da = a[k] || '', db = b[k] || '';
      if (da === db) out[cnt] = Math.max(a[cnt] || 0, b[cnt] || 0);
      else { const w = da > db ? a : b; out[k] = w[k]; out[cnt] = w[cnt]; }
    });
    out.placed = !!(a.placed || b.placed);
    /* Le robot de sauvegarde écrit lastBackup sans toucher à updatedAt : le côté
       le plus récent peut porter la date d'avant. Elle ne fait que croître. */
    if (a.lastBackup || b.lastBackup) out.lastBackup = Math.max(a.lastBackup || 0, b.lastBackup || 0);
    /* La frontière ne recule jamais et les listes de choses faites s'unissent —
       sauf remise à zéro : tout ce qui relève de la progression suit alors le
       côté qui porte la plus récente, sinon l'autre appareil rendrait ce qu'on
       vient d'effacer.
       Elles se lisent dans `progress`, et là seulement : la version précédente
       réécrit le premier niveau par maximum et union et recopie `progress` sans
       le toucher. Un côté sans `progress` n'apporte rien. */
    const pa = a.progress || {}, pb = b.progress || {};
    const ra = a.resetAt || 0, rb = b.resetAt || 0;
    const later = ra > rb ? pa : pb;
    out.resetAt = Math.max(ra, rb);
    out.reached = ra === rb ? Math.max(pa.reached || 0, pb.reached || 0) : (later.reached || 0);
    ['scenariosDone', 'listenDone'].forEach(k => {
      out[k] = ra === rb ? Array.from(new Set([].concat(pa[k] || [], pb[k] || []))) : (later[k] || []).slice();
    });
    out.progress = { reached: out.reached, scenariosDone: out.scenariosDone.slice(), listenDone: out.listenDone.slice() };
    /* Une version de données ne redescend jamais : un appareil neuf ne reprend
       pas le dataVersion 2 d'un compte que personne n'a encore migré. */
    out.dataVersion = Math.max(a.dataVersion || 1, b.dataVersion || 1);
    out.updatedAt = Math.max(a.updatedAt || 0, b.updatedAt || 0);
    return out;
  }

  function status() {
    return { enabled, state, user: user ? { id: user.id, email: user.email } : null, pending: pending(), lastSync, lastError,
      held: held ? { n: held.n } : null };
  }

  return {
    enabled, init, owned, signIn, verifyCode, signOut, confirmHeld, leave, pull, flush, queueAll, unsent, unsentWords, account, moved, status, onChange, mergeMeta,
    get user() { return user; }
  };
})();
