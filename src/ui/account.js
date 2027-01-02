/* Compte : connexion par lien magique (ou code), et état de la synchro. */
NL.screens.compte = (function () {
  'use strict';
  const esc = NL.util.esc, t = NL.t;
  const SKIP = 'vlaams/noaccount';
  let step = 'email', email = '', msg = '', busy = false;
  /* Se déconnecter a trouvé ce qui n'est pas encore au compte : { n }, la question posée ; null, aucune. */
  let out = null;

  const skipped = () => { try { return localStorage.getItem(SKIP) === '1'; } catch (e) { return false; } };
  const setSkipped = v => { try { v ? localStorage.setItem(SKIP, '1') : localStorage.removeItem(SKIP); } catch (e) {} };

  function when(ts) {
    if (!ts) return t.syncNever;
    const s = Math.round((Date.now() - ts) / 1000);
    return s < 60 ? t.syncJustNow : t.syncAgo(Date.now() - ts);
  }

  /* Supabase et le navigateur répondent en anglais : l'écran le dit dans la langue de la personne, par une clé de NL.t, et le
     message brut va au journal d'erreurs. « coded » : on vient de taper un code. Un refus d'envoyer un mail peut nommer le code
     (« otp ») sans qu'aucun ait été tapé, et l'attente se lit d'abord. */
  function explain(raw, coded) {
    NL.errlog.note(raw, 'sign-in');
    if (navigator.onLine === false || /failed to fetch|load failed|network/i.test(raw)) return 'accNetwork';
    if (/rate limit|security purposes|too many|seconds/i.test(raw)) return 'accWait';
    if (coded && /token|otp|expired|invalid/i.test(raw)) return 'accCodeWrong';
    return 'accFailedOther';
  }

  /* L'erreur de synchro que la ligne d'état explique. Chaque dessin la relit, et chaque nouvel essai repasse par « syncing » :
     le journal ne la reçoit qu'une fois, jusqu'à ce qu'une synchro réussisse, ce que dit lastSync même si cet écran ne l'a pas vue. */
  let told = { raw: null, since: null, key: null };
  function syncFailure(st) {
    const raw = st.lastError || '';
    if (told.raw !== raw || told.since !== st.lastSync) told = { raw, since: st.lastSync, key: explain(raw, false) };
    return t[told.key];
  }

  function statusLine(st) {
    if (st.state === 'syncing') return t.syncBusy;
    if (st.state === 'offline') return t.syncOffline(st.pending);
    if (st.state === 'error') return t.syncError(syncFailure(st));
    return st.pending ? t.syncPending(st.pending) : t.syncOk(when(st.lastSync));
  }

  /* Une question seule sur l'écran, à deux réponses : celle d'un appareil retenu, ou celle de la déconnexion. Ses boutons
     s'éteignent pendant que la synchro répond. */
  function question(title, text, yes, yesAct, no, noAct) {
    return '<span class="eyebrow">' + t.accEyebrow + '</span>' +
      '<h1>' + title + '</h1>' +
      '<p>' + text + '</p>' +
      '<div class="acc-actions">' +
      '<button class="btn btn-primary wide" data-act="' + yesAct + '"' + (busy ? ' disabled' : '') + '>' + yes + '</button>' +
      '<button class="btn btn-ghost wide danger" data-act="' + noAct + '"' + (busy ? ' disabled' : '') + '>' + no + '</button>' +
      '</div>';
  }

  function render() {
    const st = NL.sync.status();
    /* Un lien demandé ici s'ouvre dans le navigateur, qui n'a pas la moitié du secret gardée ici (PKCE) : il ne connecte
       pas l'app installée. Elle demande donc le code. */
    const app = NL.util.installed();
    let body;

    /* L'appareil garde ce qu'un autre compte n'a jamais reçu : la question seule (shell.js n'ouvre rien d'autre). */
    if (st.held) {
      body = question(t.accHeldTitle, t.accHeldBody(st.held.n), t.accHeldStop, 'held-stop', t.accHeldGo, 'held-go');
    } else if (st.user && out) {
      body = question(t.accOutTitle, t.accOutBody(out.n), t.accOutStay, 'out-stay', t.accOutGo, 'out-go');
    } else if (st.user) {
      body = '<span class="eyebrow">' + t.accEyebrow + '</span>' +
        '<h1>' + t.accSignedIn + '</h1>' +
        '<p class="acc-mail">' + esc(st.user.email || '') + '</p>' +
        '<p class="acc-status ' + st.state + '">' + esc(statusLine(st)) + '</p>' +
        '<div class="acc-actions">' +
        '<button class="btn btn-blue wide" data-act="sync"' + (busy ? ' disabled' : '') + '>' + t.syncNow + '</button>' +
        '<button class="btn btn-ghost wide" data-act="home">' + t.accBack + '</button>' +
        '<button class="btn btn-ghost wide danger" data-act="signout"' + (busy ? ' disabled' : '') + '>' + t.accSignOut + '</button>' +
        '</div><p class="acc-note">' + t.accSignOutNote + '</p>';
    } else if (step === 'sent') {
      body = '<span class="eyebrow">' + t.accEyebrow + '</span>' +
        '<h1>' + t.accCheckMail + '</h1>' +
        '<p>' + (app ? t.accSentCode : t.accSentTo)(esc(email)) + '</p>' +
        '<label class="acc-field"><span>' + t.accCode + '</span>' +
        '<input class="textin acc-code" id="acc-code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="123456"></label>' +
        NL.ui.ifText(msg, 'p', 'acc-err') +
        '<div class="acc-actions">' +
        '<button class="btn btn-primary wide" data-act="verify"' + (busy ? ' disabled' : '') + '>' + t.accVerify + '</button>' +
        '<button class="btn btn-ghost wide" data-act="resend"' + (busy ? ' disabled' : '') + '>' + t.accResend + '</button>' +
        '<button class="btn btn-ghost wide" data-act="change">' + t.accChange + '</button>' +
        '</div>';
    } else {
      body = '<span class="eyebrow">' + t.accEyebrow + '</span>' +
        '<h1>' + t.accTitle + '</h1>' +
        '<p>' + t[NL.util.installedKey('accBody')] + '</p>' +
        (app ? '<p>' + t.accInstalled + '</p>' : '') +
        '<label class="acc-field"><span>' + t.accEmail + '</span>' +
        '<input class="textin" id="acc-email" type="email" autocomplete="email" value="' + esc(email) + '" placeholder="' + NL.t.accEmailPh + '"></label>' +
        NL.ui.ifText(msg, 'p', 'acc-err') +
        '<div class="acc-actions">' +
        '<button class="btn btn-primary wide" data-act="send"' + (busy ? ' disabled' : '') + '>' + (busy ? t.accSending : t[NL.util.installedKey('accSend')]) + '</button>' +
        (app ? '<button class="btn wide" data-act="havecode"' + (busy ? ' disabled' : '') + '>' + t.accHaveCode + '</button>' : '') +
        '<button class="btn btn-ghost wide" data-act="skip">' + t.accSkip + '</button>' +
        '</div><p class="acc-note">' + t.accSkipNote + '</p>';
    }

    return '<div class="lesson"><div class="lesson-body"><div class="stage acc">' +
      '<div class="acc-mark"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M5 18.5c3.5-1.5 4.5-5 4.5-8.5S8 4.5 8 4.5"/><path d="M19 18.5c-3.5-1.5-4.5-5-4.5-8.5S16 4.5 16 4.5"/><path d="M4.5 11.5h15"/></svg></div>' +
      body + '</div></div></div>';
  }

  /* Personne n'est plus connecté ici : l'étape de l'adresse, vide. */
  function signedOut() {
    step = 'email'; email = ''; msg = ''; out = null; setSkipped(false);
    NL.ui.go('compte');
  }

  const val = id => ((document.getElementById(id) || {}).value || '').trim();
  const looksLikeEmail = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

  /* L'adresse tapée, gardée ; fausse, l'écran le dit. */
  function readEmail() {
    email = val('acc-email') || email;
    if (looksLikeEmail(email)) return true;
    msg = t.accBadEmail; NL.ui.render();
    return false;
  }

  async function send() {
    if (!readEmail()) return;
    busy = true; msg = ''; NL.ui.render();
    const r = await NL.sync.signIn(email);
    busy = false;
    if (r.error) msg = t[explain(r.error, false)]; else step = 'sent';
    NL.ui.render();
  }

  /* Le mail est déjà parti : iOS peut recharger l'app pendant qu'on le lit. On va au code sans en demander un second. */
  function haveCode() {
    if (!readEmail()) return;
    step = 'sent'; msg = ''; NL.ui.render();
  }

  async function verify() {
    const code = val('acc-code');
    if (!/^\d{6,10}$/.test(code)) { msg = t.accBadCode; NL.ui.render(); return; }
    busy = true; msg = ''; NL.ui.render();
    const r = await NL.sync.verifyCode(email, code);
    busy = false;
    if (r.error) { msg = t[explain(r.error, true)]; NL.ui.render(); return; }
    step = 'email'; setSkipped(false);
    /* Le code rend la main après l'adoption, qui peut durer : la personne a pu quitter l'écran entre-temps,
       ou onAuth l'a déjà menée à l'accueil. Comme onAuth, on ne la mène que si elle y est encore. */
    if (NL.ui.route === 'compte') NL.ui.go('vandaag');
  }

  return {
    render,
    skipped,
    click(el, d) {
      if (d.act === 'send' || d.act === 'resend') return send();
      if (d.act === 'havecode') return haveCode();
      if (d.act === 'verify') return verify();
      if (d.act === 'change') { step = 'email'; msg = ''; NL.ui.render(); return; }
      if (d.act === 'skip') { setSkipped(true); NL.ui.go('vandaag'); return; }
      if (d.act === 'home') { NL.ui.go('vandaag'); return; }
      if (d.act === 'sync') {
        busy = true; NL.ui.render();
        NL.sync.pull().then(() => NL.sync.flush()).then(() => { busy = false; NL.ui.render(); });
        return;
      }
      if (d.act === 'signout' || d.act === 'out-go') {
        busy = true; NL.ui.render();
        NL.sync.signOut(d.act === 'out-go').then(r => {
          busy = false;
          out = r && r.held ? r.held : null;
          if (out) { NL.ui.render(); return; }
          signedOut();
        });
        return;
      }
      if (d.act === 'out-stay') { out = null; NL.ui.render(); return; }
      if (d.act === 'held-stop') {
        busy = true; NL.ui.render();
        NL.sync.leave().then(() => { busy = false; signedOut(); });
        return;
      }
      if (d.act === 'held-go') {
        busy = true; NL.ui.render();
        NL.sync.confirmHeld().then(() => {
          busy = false;
          if (NL.ui.route === 'compte') NL.ui.go('vandaag');
        });
      }
    },
    /* La question de la déconnexion ne se pose qu'à celui qui l'a demandée : revenu sur l'écran, il ne l'a plus. Le shell
       dessine l'écran avant d'y entrer : il est redessiné sans elle, avant que rien ne s'affiche. */
    entered() { if (out) { out = null; NL.ui.render(); } },
    key(e) {
      if (e.key !== 'Enter') return;
      if (e.target && e.target.tagName === 'BUTTON') return;   // Entrée sur un bouton le presse : elle n'envoie pas le mail
      e.preventDefault();
      if (NL.sync.user) return;
      if (step === 'sent') verify(); else send();
    }
  };
})();
