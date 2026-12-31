/* Le décor de la passe d'apprenant : la page construite servie en local, et Chrome habillé
   en Safari sur iPhone (390×844, tactile, fr-BE), avec une reconnaissance vocale factice qui
   se comporte comme celle de Safari.
     node tools/learner-pass/<script>.js [dossier qui contient index.html]     (le dépôt par défaut)
   Le navigateur est le Chrome installé ; LEARNER_PASS_CHANNEL=msedge prend Edge (un canal de
   Playwright).
   LEARNER_PASS_URL=https://… joue une page déjà en ligne au lieu du dossier : l'adresse seule, sans
   en-tête ni secret (la dérogation de la protection du déploiement est la seule porte). Une adresse
   avec identifiant, requête ou fragment est refusée. */
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const SHOTS = path.join(__dirname, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.pack': 'application/octet-stream' };
const sleep = ms => new Promise(r => setTimeout(r, ms));

function serve() {
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      let p = decodeURIComponent(q.url.split('?')[0]);
      if (p === '/') p = '/index.html';
      const f = path.join(ROOT, p);
      fs.readFile(f, (e, b) => {
        if (e) { r.writeHead(404); r.end(); return; }
        const type = TYPES[path.extname(f)] || 'application/octet-stream';
        const m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || '');
        if (m && (m[1] || m[2])) {
          const from = m[1] ? +m[1] : Math.max(0, b.length - +m[2]), to = m[1] && m[2] ? Math.min(+m[2], b.length - 1) : b.length - 1;
          if (from > to || from >= b.length) { r.writeHead(416, { 'content-range': 'bytes */' + b.length }); r.end(); return; }
          r.writeHead(206, { 'content-type': type, 'accept-ranges': 'bytes', 'content-range': 'bytes ' + from + '-' + to + '/' + b.length, 'content-length': to - from + 1 });
          r.end(b.subarray(from, to + 1));
          return;
        }
        r.writeHead(200, { 'content-type': type, 'accept-ranges': 'bytes', 'content-length': b.length });
        r.end(b);
      });
    });
    s.listen(0, '127.0.0.1', () => res(s));
  });
}

/* Safari sur iPhone tel qu'il s'est comporté en octobre 2026 : des résultats provisoires
   seulement, jamais marqués finals, pas de fin avant stop(), et un onend asynchrone.
   window.__say est ce que l'apprenant « dit » ; window.__selfEnd fait finir l'écoute seule.
   La synthèse vocale ne parle pas : elle note chaque phrase dans window.__log (« tts:… »). */
const INIT = `
(() => {
  window.__log = [];
  class FakeSR {
    constructor() { this.lang = ''; this.interimResults = false; this.continuous = false; this.maxAlternatives = 1; this._live = false; }
    start() {
      this._live = true; window.__log.push('sr.start');
      setTimeout(() => {
        if (!this._live) return;
        const t = window.__say || '';
        if (!t || !this.onresult) return;
        const res = [{ transcript: t, confidence: 0.9 }]; res.isFinal = false;
        this.onresult({ resultIndex: 0, results: [res] });
        window.__log.push('sr.interim:' + t);
      }, 250);
      if (window.__selfEnd) setTimeout(() => { if (this._live) { this._live = false; this.onend && this.onend(); } }, 900);
    }
    stop() { window.__log.push('sr.stop'); if (!this._live) return; this._live = false; setTimeout(() => { this.onend && this.onend(); }, 60); }
    abort() { window.__log.push('sr.abort'); if (!this._live) return; this._live = false; setTimeout(() => { this.onend && this.onend(); }, 10); }
  }
  window.webkitSpeechRecognition = FakeSR;
  try { delete window.SpeechRecognition; } catch (e) {}
  /* La voix de l'appareil ne parle pas : l'énoncé est noté (« tts:… »), son départ part tout de suite puis sa fin
     30 ms après, comme la page les écoute (u.onstart, que speech.js pose avec les enregistrements). L'amorce du
     premier toucher est un énoncé d'une espace, muet : elle ne s'écrit pas dans __log (elle ne compte ni pour une
     phrase dite, ni pour un toucher qui a fait quelque chose), elle se compte dans __primes. */
  window.__primes = 0;
  if (window.speechSynthesis) {
    window.speechSynthesis.speak = u => {
      const silent = !String(u.text).trim();
      if (silent) window.__primes++; else window.__log.push('tts:' + u.text);
      setTimeout(() => { if (!silent && typeof u.onstart === 'function') u.onstart({}); }, 0);
      setTimeout(() => { u.onend && u.onend({}); }, 30);
    };
  }
  /* Les enregistrements : « rec: <débit> <texte> » quand un enregistrement démarre. Le texte vient de
     NL.recordings.last(), lu depuis NL.recordings.listen, que la page appelle après son propre « playing » : un
     écouteur posé ici sur l'élément lirait le son d'avant. Le débit est celui de l'élément à cet instant ;
     l'élément est celui dont la page appelle play(). */
  window.__el = null;
  if (window.HTMLMediaElement) {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () { window.__el = this; return play.apply(this, arguments); };
  }
  const hook = () => {
    const rec = window.NL && window.NL.recordings;
    if (window.__recHooked || !(rec && rec.listen)) return;
    window.__recHooked = true;
    rec.listen(() => {
      const l = rec.last();
      if (l && l.source !== 'device') window.__log.push('rec: ' + (window.__el ? window.__el.playbackRate : '?') + ' ' + l.text);
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook); else hook();
})();`;

/* L'adresse d'une page déjà en ligne, ou null. Sans identifiant, sans requête, sans fragment : un
   jeton écrit dans le chemin ne se voit pas, et le message ne répète jamais l'adresse. */
function remoteUrl() {
  const raw = process.env.LEARNER_PASS_URL;
  if (!raw) return null;
  let u = null;
  try { u = new URL(raw); } catch (e) { /* refusé plus bas */ }
  if (!u || !/^https?:$/.test(u.protocol) || u.username || u.password || u.search || u.hash)
    throw new Error('LEARNER_PASS_URL must be a plain http(s) address: no login or token belongs in it');
  return raw;
}

/* Sur une préversion, Vercel ajoute sa barre de retours (<vercel-live-feedback>, de vercel.live) : un
   élément de la page qui couvre des boutons, absent de l'app et de la production. On l'écarte de la page
   plutôt que de couper ses requêtes : une route de Playwright désactive le cache du navigateur, et la
   préversion refuse alors (403) l'icône redemandée à chaque écran. */
const HIDE_VERCEL_LIVE = `(() => {
  const css = 'vercel-live-feedback { display: none !important; pointer-events: none !important; }';
  const hook = () => {
    const st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);
    const drop = () => document.querySelectorAll('vercel-live-feedback').forEach(e => e.remove());
    drop(); new MutationObserver(drop).observe(document.documentElement, { childList: true, subtree: true });
  };
  if (document.documentElement) hook(); else document.addEventListener('DOMContentLoaded', hook);
})();`;
async function hideVercelLive(context) {
  await context.addInitScript(HIDE_VERCEL_LIVE);
}

/* Une page avec la synchro ouvre sur l'écran du compte : « Continuer sans compte » une fois, jusqu'à l'accueil.
   Si l'apprenant l'a déjà choisi (clé gardée), l'app ne le remontre pas : on n'attend rien. Sans clé, l'écran
   doit venir, et son absence est signalée. */
async function skipAccount(page, errors) {
  if (!(await page.evaluate(() => !!(window.NL && NL.sync && NL.sync.enabled)))) return;
  if (await page.evaluate(() => { try { return !!localStorage.getItem('vlaams/noaccount'); } catch (e) { return false; } })) return;
  try { await page.waitForFunction(() => NL.ui.route === 'compte', null, { timeout: 10000 }); }
  catch (e) { errors.push('error: the account screen did not open within 10 s'); return; }
  await page.click('[data-act="skip"]');
  await page.waitForFunction(() => NL.ui.route === 'vandaag');
}

/* Ouvre la page sur une base vide. `errors` recueille les erreurs et avertissements de la console. */
async function open() {
  const remote = remoteUrl();
  if (!remote && !fs.existsSync(path.join(ROOT, 'index.html'))) throw new Error(ROOT + ' ne contient pas index.html : lancer sh build.sh');
  const server = remote ? null : await serve();
  const url = remote || 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({ channel: process.env.LEARNER_PASS_CHANNEL || 'chrome', headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'fr-BE' });
  await context.addInitScript(INIT);
  if (remote) await hideVercelLive(context);
  const errors = [];
  /* Une seconde page du même contexte (fresh) garde le stockage de la première : c'est ce que la ligne 6 de la vérification demande. */
  const load = async () => {
    const page = await context.newPage();
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    await page.goto(url);
    /* NL.ui.route est posée dès que le module de l'interface est lu, avant l'ouverture du stockage ; la racine n'est liée qu'après : on attend le premier écran. */
    await page.waitForFunction(() => window.NL && NL.ui && NL.ui.route && document.querySelector('#app > *'));
    if (remote) await skipAccount(page, errors);
    return page;
  };
  const page = await load();
  return { page, errors, fresh: load, offline: on => context.setOffline(!!on), close: async () => { await browser.close(); if (server) server.close(); } };
}

/* Le verdict d'un script : chaque problème sur sa ligne, et 1 s'il y en a. */
function verdict(problems, clean) {
  problems.forEach(p => console.log('  PROBLEM: ' + p));
  console.log('\n' + (problems.length ? problems.length + ' PROBLEM(S)' : clean));
  process.exit(problems.length ? 1 : 0);
}

module.exports = { open, verdict, sleep, skipAccount, hideVercelLive, HIDE_VERCEL_LIVE, ROOT, SHOTS };
