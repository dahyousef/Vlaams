/* La vérification de la sortie (D54) : la sauvegarde des unités 1 à 45 collée dans la page, le
   premier jour joué (rien à revoir, des mots neufs de l'unité 46 seule), puis trois textes de
   l'A2 ouverts. Sur une page en ligne : LEARNER_PASS_URL (voir common.js).
     node tools/learner-pass/release.js <dossier> <sauvegarde.json>      (« . » pour le dépôt) */
const fs = require('fs');
const { open, verdict } = require('./common');
const { playSession, STUCK } = require('./session');
const { MET_UNTIL } = require('./backup');

/* La première séance est celle de l'unité qui suit les unités rencontrées de backup.js. */
const FIRST_NEW_UNIT = MET_UNTIL + 1;

/* Le premier, celui du milieu et le dernier des textes ouverts des unités 35 à 45, chacun une fois. */
function pickTexts(list) {
  const at = [0, Math.floor((list.length - 1) / 2), list.length - 1];
  return at.filter((k, i) => list.length && at.indexOf(k) === i).map(k => list[k]);
}

/* Ce que la première séance a de faux : rien à revoir, du neuf, et du neuf de l'unité 46 seule. */
function judgeHome(home) {
  const out = [];
  if (home.due) out.push(home.due + ' item(s) due on the first day, 0 wanted');
  if (!home.fresh) out.push('no new item on the first day');
  else if (home.units.some(n => n !== FIRST_NEW_UNIT)) out.push('new items come from unit(s) ' + home.units.join(', ') + ', not unit ' + FIRST_NEW_UNIT + ' only');
  return out;
}

/* Un pas qui lève (un délai de Playwright) devient un seul problème : le script finit sur son verdict. */
async function guarded(problems, step, fn) {
  try { await fn(); } catch (e) { problems.push(step + ': ' + String(e && e.message).split('\n')[0]); }
}

async function main() {
  const raw = fs.readFileSync(process.argv[3], 'utf8');
  const A = await open();
  const p = A.page, problems = [];
  await guarded(problems, 'the paste', async () => {
    await p.click('[data-sheet="instellingen"]');
    await p.click('[data-act="paste-show"]');
    /* Un seul appel : l'app redessine 700 ms après le démarrage, et un rendu entre un fill et un clic vide le champ. */
    const asked = await p.evaluate(text => {
      document.getElementById('backup-in').value = text;
      document.querySelector('[data-act="paste-backup"]').click();
      /* L'app demande avant de remplacer (#217) : la question est dessinée dans le même tour. */
      const yes = document.querySelector('[data-act="import-yes"]');
      if (yes) yes.click();
      return !!yes;
    }, raw);
    if (!asked) problems.push('the pasted backup was not asked about: no « Yes, replace » button');
    await p.waitForFunction(() => !document.querySelector('#backup-in, [data-act="import-yes"]'), null, { timeout: 15000 })
      .catch(() => problems.push('the pasted backup was not taken: the import sheet is still open'));
  });
  await guarded(problems, 'the first day', async () => {
    const home = await p.evaluate(() => {
      const d = NL.srs.compose();
      const n = id => NL.content.units.find(u => u.id === id).n;
      return { due: d.due.length, fresh: d.fresh.length, units: Array.from(new Set(d.fresh.map(it => n(it.unit)))).sort((a, b) => a - b) };
    });
    console.log('FIRST DAY: ' + home.due + ' to review, ' + home.fresh + ' new, from unit(s) ' + home.units.join(', '));
    judgeHome(home).forEach(x => problems.push(x));
  });
  await guarded(problems, 'the session', async () => {
    const s = await playSession(p, 'release', {});
    console.log('SESSION: ' + s.log.length + ' cards');
    s.log.filter(e => STUCK.test(e.result)).forEach(e => problems.push('session card ' + e.ex + ': ' + e.result));
  });
  await guarded(problems, 'the texts', async () => {
    const openMet = await p.evaluate(last => NL.content.texts().filter(t => t.n >= 35 && t.n <= last && NL.content.textOpen(t.unit)).map(t => ({ unit: t.unit, n: t.n })), MET_UNTIL);
    const picked = pickTexts(openMet);
    if (openMet.length < 3) problems.push('only ' + openMet.length + ' open A2 text(s) of units 35 to ' + MET_UNTIL + ', 3 wanted');
    for (const t of picked) {
      await p.evaluate(u => NL.ui.go('lezen', u), t.unit);
      const seen = await p.evaluate(() => ({ route: NL.ui.route, words: document.querySelectorAll('.lz-w').length, text: document.getElementById('app').innerText }));
      console.log('TEXT unit ' + t.n + ': ' + seen.words + ' words');
      if (seen.route !== 'lezen') problems.push('text of unit ' + t.n + ': the route is ' + seen.route + ', not lezen');
      else if (!seen.words) problems.push('text of unit ' + t.n + ': no word to tap');
      else if (/[{}]/.test(seen.text)) problems.push('text of unit ' + t.n + ': a { or } shows on the page');
    }
  });
  A.errors.forEach(e => problems.push('console ' + e));
  await A.close();
  verdict(problems, 'THE RELEASE CHECK PLAYS THROUGH');
}

if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
module.exports = { pickTexts, judgeHome, guarded };
