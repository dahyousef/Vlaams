/* Boot. Storage first, because every screen reads from it synchronously. */
(function () {
  'use strict';
  function start() {
    const root = document.getElementById('app');
    NL.errlog.watch();
    NL.state.open().then(() => {
      const wiped = NL.state.migrate();
      NL.lang.apply();
      NL.content.refresh();
      /* Le repli des alias. Un appareil qu'un compte possède le fait à la fin du tirage qui
         suit (sync.js), sur les fiches de tous les appareils du compte : fait ici, sur ses
         seules copies, il marquerait le mot replié, et une fiche d'alias plus récente
         qu'apporte le tirage ne passerait plus. */
      if (!NL.sync.owned()) NL.srs.fold();
      NL.state.touchDay();
      NL.ui.bind(root);
      NL.ui.boot();
      /* The recordings' table, once the first screen is up; without the flag nothing is asked. */
      if (NL.recordings.on()) { NL.recordings.load(); NL.packs.start(); }
      if (wiped) NL.ui.toast(NL.t.migrated);
      /* Compte : l'app s'affiche d'abord avec les données locales, la synchro
         suit en arrière-plan. Sans compte ni refus explicite, on propose la
         connexion une fois. */
      NL.sync.init().then(user => {
        if (NL.sync.enabled && !user && !NL.screens.compte.skipped()) NL.ui.go('compte');
      });
      /* La question d'un appareil retenu se montre en pleine séance aussi, et s'en va avec lui (shell.js). */
      let wasHeld = false;
      NL.sync.onChange(st => {
        const r = NL.ui.route, held = !!st.held, was = wasHeld;
        wasHeld = held;
        if (held || was) { NL.ui.render(); return; }
        if (r === 'sessie' || r === 'scenario') return;
        if (r === 'compte' && !NL.sync.user) return;   // ne pas effacer l'adresse en cours de saisie
        NL.ui.render();
      });
      /* Voice lists arrive late in some browsers; repaint once they do. */
      if ('speechSynthesis' in window) {
        setTimeout(() => { NL.speech.rescanVoices(); NL.ui.render(); }, 700);
      }
    });
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
