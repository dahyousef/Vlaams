/* Chaque écran, rendu dans plusieurs états, puis relu comme le lirait la
   personne : le texte, sans les balises. C'est ici que se voient un compte qui
   se lit mal, une chaîne manquante, un chiffre qui ne veut rien dire — et tout
   ce qui est resté d'un écran supprimé. */
const fs = require('fs'), path = require('path');
const browser = require('./lib/browser');
const ROOT = process.argv[2];
const T0 = Date.parse('2026-10-05T08:00:00Z');
const DAY = 86400000;

let fails = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { console.log('  FAIL: ' + m); fails++; } };

const B = browser.open({
  root: ROOT, seed: browser.SEED, now: T0, ua: browser.UA.EDG, byId: 'stub', media: true,
  voices: [{ name: 'Microsoft Bart - Dutch (Belgium)', lang: 'nl-BE', localService: true }]
});
const NL = B.NL, S = NL.screens.sessie, t = NL.t;
const answer = require('./lib/answer')(B);

const { text } = require('./lib/langs');
const put = (it, rung, due) => { NL.srs.seed(it, rung); const r = NL.state.rec(it.id); r.due = due; NL.state.setRec(r); };
const fresh = () => { NL.state.clearAll(); NL.content.refresh(); B.clock.set(T0); };
const { SCREENS } = require('./lib/screens');
const { inZone, offsets } = require('./lib/zone');
const { ownKey } = require('./lib/text');

/* Une page à elle, aux minuteurs retenus, ouverte et sans minuteur en attente : ce qui suit n'y
   avance que par P.tick(). */
async function heldPage() {
  const P = browser.open({ root: ROOT, seed: browser.SEED, byId: 'stub', timers: 'held' });
  await new Promise(r => setImmediate(r));
  while (P.waiting()) P.tick();
  return P;
}

/* Ce qu'aucun écran ne doit montrer, quel que soit l'état. */
function read(name, html, state) {
  const txt = text(html), where = name + ' (' + state + ')';
  /* La dictée d'un mot nu se tape dans un champ (src/ex/index.js, R.dictation : pas de tuiles) :
     sa page est courte par construction. Une phrase garde le plancher de 60. */
  const bareDictation = name === 'sessie/dictation' && html.indexOf('class="textin"') >= 0;
  ok(txt.length > (bareDictation ? 40 : 60), where + ' rendered almost nothing');
  ok(!/undefined|NaN|\[object/.test(txt), where + ' printed a hole: ' + (txt.match(/.{0,30}(undefined|NaN|\[object).{0,20}/) || [''])[0]);
  ok(!/\d\s?%/.test(txt), where + ' shows a percentage: « ' + (txt.match(/.{0,40}\d\s?%.{0,15}/) || [''])[0] + ' »');
  ok(!/ma[iî]tris|\bmaster/i.test(txt), where + ' still speaks of mastery: « ' + (txt.match(/.{0,30}(ma[iî]tris|\bmaster).{0,20}/i) || [''])[0] + ' »');
  ok(!/test de niveau/i.test(txt) && html.indexOf('placement') < 0, where + ' still offers the placement test');
  /* Un bouton sans texte, une icône seule, se nomme par son aria-label : sans lui, un lecteur
     d'écran ne dit que « bouton ». Un bouton dans un <label> qui a du texte porte ce texte pour
     nom : les interrupteurs des réglages. */
  const unlabelled = html.replace(/<label\b[^>]*>[\s\S]*?<\/label>/g, l => text(l).trim() ? '' : l);
  const unnamed = (unlabelled.match(/<button\b[^>]*>[\s\S]*?<\/button>/g) || [])
    .map(b => [b.match(/^<button\b[^>]*>/)[0], text(b).trim()])
    .filter(([open, said]) => !said && !/\saria-label="[^"]+"/.test(open)).map(([open]) => open);
  ok(unnamed.length === 0, where + ' has a button with neither text nor aria-label: ' + unnamed.join(' '));
  return txt;
}
const sweep = state => SCREENS.forEach(name => {
  try { read(name, NL.screens[name].render(), state); }
  catch (e) { ok(false, name + ' (' + state + ') threw: ' + e.message); }
});

NL.state.open().then(async () => {
  NL.content.refresh();
  const units = NL.content.units, all = NL.content.allItems();

  /* ------------------------------------------------------------------ */
  console.log('CHAQUE ÉCRAN, QUATRE ÉTATS');
  fresh(); sweep('compte neuf');
  /* À mi-parcours : trois unités entamées, tous les échelons, une part due. */
  fresh();
  all.filter(it => units.indexOf(NL.content.unit(it.unit)) < 3)
    .forEach((it, i) => put(it, i % 7, i % 3 === 0 ? T0 - DAY : T0 + 5 * DAY));
  sweep('mi-parcours');
  /* Tout rencontré, tout produit. */
  fresh(); all.forEach(it => put(it, 6, T0 + 30 * DAY)); sweep('cours fini');
  /* Budget du jour épuisé : l'accueil n'a plus de séance à annoncer. */
  fresh(); NL.srs.spend(NL.srs.pace().cap); sweep('budget épuisé');
  NL.content.sheets.forEach(sh => read('spiek/' + sh.id, NL.screens.spiek.render(sh.id), 'fiche'));
  ['instellingen', 'reset-confirm'].forEach(s => { NL.ui.go('vandaag'); NL.ui.openSheet(s); read('panneau ' + s, B.app.innerHTML, 'ouvert'); });
  NL.ui.closeSheet();
  ok(!NL.screens.placement, 'the placement screen still exists');
  console.log('  ' + SCREENS.length + ' écrans × 4 états, ' + NL.content.sheets.length + ' fiches, 2 panneaux : ni pourcentage, ni maîtrise, ni test de niveau');

  /* ------------------------------------------------------------------ */
  console.log('\nDES COMPTES, ET LE NOM DE L’UNITÉ');
  {
    fresh();
    const home = text(NL.screens.vandaag.render());
    ok(home.indexOf(t.unitOne(1)) >= 0, 'on a blank account the session card does not name unit 1: « ' + home.slice(0, 90) + ' »');
    ok(home.indexOf(NL.gloss.of(units[0].name)) >= 0, 'the session card gives the unit number without its name');
    /* L'écran de la séance dit la même chose que la carte. */
    const label = t.unitOne(1) + ' · ' + NL.gloss.of(units[0].name);
    ok(S.begin('vandaag'), 'the session did not start');
    NL.ui.go('sessie');
    const first = text(B.app.innerHTML);
    S.abandon();
    ok(first.indexOf(label) >= 0, 'on a blank account the session screen does not say « ' + label + ' »: « ' + first.slice(0, 90) + ' »');

    /* Une séance à cheval sur deux unités les nomme toutes les deux. */
    const u1 = NL.content.itemsOf(units[0].id);
    u1.slice(0, u1.length - 3).forEach(it => put(it, 2, T0 + 5 * DAY));
    const span = NL.srs.plan().units;
    ok(span && span.from === 1 && span.to === 2, 'the fixture is wrong: the plan should span units 1–2, spans ' + JSON.stringify(span));
    const two = text(NL.screens.vandaag.render());
    ok(two.indexOf(t.unitsRange(1, 2)) >= 0, 'a session spanning two units names only one: « ' + two.slice(0, 90) + ' »');
    /* Et l'écran de la séance aussi, à chaque exercice, pas seulement la carte. */
    ok(S.begin('vandaag'), 'the session did not start');
    NL.ui.go('sessie');
    let asked = 0, named = 0;
    while (S.peek() && asked < 80) {
      const wasMatch = S.peek().ex === 'match';
      asked++;
      if (text(B.app.innerHTML).indexOf(t.unitsRange(1, 2)) >= 0) named++;
      answer.right();
      answer.next(wasMatch);
      if (B.app.innerHTML.indexOf('done-stage') >= 0) break;
    }
    S.abandon();
    ok(asked > 0 && named === asked, 'the session screen leaves out « ' + t.unitsRange(1, 2) + ' » on ' + (asked - named) + ' of ' + asked + ' exercises');

    /* Le parcours : des comptes, et un compte à rebours vers l'unité suivante. */
    fresh();
    const n = NL.content.itemsOf(units[0].id).length, need = Math.ceil(n * 0.75);
    NL.content.itemsOf(units[0].id).slice(0, need - 4).forEach(it => put(it, 4, T0 + 5 * DAY));
    const path = text(NL.screens.leerpad.render());
    ok(path.indexOf(t.unitGate(4)) >= 0, 'the unit card does not count down the 4 items left before the next unit');
    ok(path.indexOf(t.unitCounts(need - 4, need - 4, n)) >= 0, 'the unit card does not report ' + (need - 4) + ' met and produced out of ' + n);
    ok(path.indexOf(t.courseCounts(need - 4, need - 4, all.length)) >= 0, 'the course header does not report its two counts');
    put(NL.content.itemsOf(units[0].id)[need - 4], 0, T0 + DAY);
    ok(text(NL.screens.leerpad.render()).indexOf(t.unitGate(3)) >= 0, 'meeting one more item did not move the countdown');
    console.log('  accueil et séance : « ' + t.unitsRange(1, 2) + ' » ; parcours : « ' + t.unitGate(3) + ' »');
  }

  /* ------------------------------------------------------------------ */
  /* Le titre du parcours compte les cartes que l'écran montre, dans les deux langues : il a dit
     « douze » au-dessus de 34 cartes, et aucune suite ne le lisait. L'anglais en dernier : ce qui
     suit tourne en anglais. */
  console.log('\nLE TITRE DU PARCOURS');
  {
    fresh();
    const titles = ['fr', 'en'].map(l => {
      NL.state.setMeta({ displayLang: l }); NL.lang.apply();
      const page = NL.screens.leerpad.render();
      const title = text((page.match(/<h1>[\s\S]*?<\/h1>/) || [''])[0]);
      const cards = page.split('<section class="unit-card').length - 1;
      const said = title.match(/\b\d+\b/g) || [];
      ok(said.length === 1 && +said[0] === cards, 'in ' + l + ', the Path title « ' + title + ' » does not count the ' + cards + ' unit cards on the screen');
      ok(!/douze|twelve/i.test(title), 'in ' + l + ', the Path title still spells out the old size: « ' + title + ' »');
      return '« ' + title + ' » sur ' + cards + ' cartes';
    });
    console.log('  ' + titles.join(' ; '));

    /* Il dit aussi les niveaux (D59) : un seul, « Level A1 » ; plusieurs, du premier au dernier, « From A1 to A2 ». */
    const levelsOf = N => N.content.units.reduce((acc, u) => acc.indexOf(u.level) < 0 ? acc.concat(u.level) : acc, []);
    const said = (lv, n) => ({
      fr: lv.length === 1 ? 'Le niveau ' + lv[0] + ', en ' + n + ' unités' : 'De ' + lv[0] + ' à ' + lv[lv.length - 1] + ', en ' + n + ' unités',
      en: lv.length === 1 ? 'Level ' + lv[0] + ', in ' + n + ' units' : 'From ' + lv[0] + ' to ' + lv[lv.length - 1] + ', in ' + n + ' units'
    });
    const titleOf = (N, l) => {
      N.state.setMeta({ displayLang: l }); N.lang.apply();
      return text((N.screens.leerpad.render().match(/<h1>[\s\S]*?<\/h1>/) || [''])[0]);
    };
    ['fr', 'en'].forEach(l => {
      const want = said(levelsOf(NL), NL.content.units.length)[l], got = titleOf(NL, l);
      ok(got === want, 'in ' + l + ', the Path title of the course as it is should read « ' + want + ' », it reads « ' + got + ' »');
    });
    /* Un cours à qui l'on pousse une unité A2 avant le rendu : le titre nomme les deux niveaux. */
    const A2 = browser.open({
      root: ROOT, seed: browser.SEED, now: T0, ua: browser.UA.EDG, byId: 'stub', media: true,
      prepare: N => N.content.units.push({
        id: 'proef', n: N.content.units.length + 1, name: { fr: 'Essai', en: 'Trial' }, nlName: 'Proef', level: 'A2', track: 'beide', icon: '\u{1F9E9}',
        blurb: { fr: 'Essai.', en: 'Trial.' }, grammar: [], words: [{ kind: 'word', nl: 'proefwoord', ...N.gloss.pair({ fr: 'essai', en: 'trial' }) }], phrases: []
      })
    });
    ok(levelsOf(A2.NL).join() === 'A1,A2', 'the course with an A2 unit pushed in should hold the levels A1, A2, it holds ' + levelsOf(A2.NL).join());
    ['fr', 'en'].forEach(l => {
      const want = said(['A1', 'A2'], A2.NL.content.units.length)[l], got = titleOf(A2.NL, l);
      ok(got === want, 'in ' + l + ', the Path title of a course that reaches A2 should read « ' + want + ' », it reads « ' + got + ' »');
    });
    console.log('  avec une unité A2 poussée : « ' + titleOf(A2.NL, 'fr') + ' » ; « ' + titleOf(A2.NL, 'en') + ' »');

    /* Le jour où A2 arrive (Review Focus 4) : chaque unité A1 à sa porte, et le reached qu'elle a laissé, l'index de la
       dernière. La frontière passe à la première unité A2 par son cliquet ordinaire ; les suivantes restent fermées. */
    {
      const N = A2.NL, us = N.content.units, k = us.filter(u => u.level === 'A1').length - 1;
      N.state.clearAll(); N.content.refresh();
      us.slice(0, k + 1).forEach(u => N.content.itemsOf(u.id).forEach(it => {
        N.srs.seed(it, 6); const r = N.state.rec(it.id); r.due = T0 + 30 * DAY; N.state.setRec(r);
      }));
      N.content.refresh(); N.state.setMeta({ reached: k });
      const recs = () => JSON.stringify(us.slice(0, k + 1).map(u => N.content.itemsOf(u.id).map(it => N.state.rec(it.id))));
      const before = recs();
      ok(N.content.unitOpen(us[k + 1].id) && N.content.frontier() === k + 1, 'with units 1 to ' + (k + 1) + ' at their gate and a stored reached of ' + k + ', the first A2 unit is not the one open: frontier ' + N.content.frontier());
      ok(N.state.meta().reached === k + 1, 'the frontier did not move reached from ' + k + ' to ' + (k + 1) + ': it reads ' + N.state.meta().reached);
      ok(us.slice(k + 2).every(u => !N.content.unitOpen(u.id)), 'the day A2 arrives, a unit after the first A2 one opens too: ' + us.slice(k + 2).filter(u => N.content.unitOpen(u.id)).map(u => u.id).join(', '));
      ok(N.content.textOpen(us[k].id), 'the text of unit ' + (k + 1) + ' is still shut once the frontier has passed it');
      ok(recs() === before, 'opening the first A2 unit changed a record of units 1 to ' + (k + 1));
      console.log('  le jour où une unité A2 arrive : frontière ' + N.content.frontier() + ', reached ' + N.state.meta().reached + ', le texte de l’unité ' + (k + 1) + (N.content.textOpen(us[k].id) ? ' ouvert' : ' fermé'));
    }
  }

  /* ------------------------------------------------------------------ */
  /* Trente-quatre cartes font plusieurs écrans. Le parcours s'ouvre sur l'unité en cours, et tout
     autre écran en haut, pas à la hauteur où le précédent défilait : c'est la fenêtre qui défile.
     Un écran redessiné sur place ne bouge pas : on y lit peut-être autre chose. */
  console.log("\nOÙ S'OUVRE UN ÉCRAN");
  {
    fresh();
    const entering = route => { B.scrolls.length = 0; NL.ui.go(route); return B.scrolls.join(', '); };
    ok(entering('leerpad') === 'window 0', 'at unit 1, entering the Path did « ' + B.scrolls.join(', ') + ' », not the top of the page');
    NL.content.allItems().slice(0, 500).forEach(it => put(it, 2, T0 + DAY));
    NL.content.refresh();
    const at = NL.content.courseProgress().current;
    ok(at && at.id !== NL.content.units[0].id, 'the 500 items seeded should put the learner past unit 1');
    ok(entering('leerpad') === 'window 0, .unit-card.now start', 'past unit 1, entering the Path did « ' + B.scrolls.join(', ') + ' », not the current unit');
    B.scrolls.length = 0;
    NL.ui.render();
    ok(B.scrolls.length === 0, 'redrawing the Path in place moved the page: ' + B.scrolls.join(', '));
    ok(entering('woorden') === 'window 0', 'entering the Library did « ' + B.scrolls.join(', ') + ' », not the top of the page');
    NL.ui.go('vandaag');
    /* Précédent : le hash change sans passer par go(), l'écran s'ouvre pareil. */
    B.ctx.location.hash = '#leerpad';
    B.scrolls.length = 0;
    B.listeners.hashchange.forEach(f => f());
    ok(NL.ui.route === 'leerpad' && B.scrolls.join(', ') === 'window 0, .unit-card.now start', 'Back to the Path did « ' + B.scrolls.join(', ') + ' » on ' + NL.ui.route);
    NL.ui.go('vandaag');
    console.log('  parcours : le haut à l\'unité 1, puis « ' + at.id + ' » ; un autre écran : le haut');
  }

  /* ------------------------------------------------------------------ */
  /* Une recherche lit tout le cours, et chaque touche redessine la page : une lettre trouvait 831
     lignes, plus d'une demi-seconde par touche sur un téléphone lent (mesuré sur Edge, processeur
     divisé par six). La liste s'arrête, et dit ce qu'elle tait. */
  console.log('\nCHERCHER DANS TOUT LE COURS');
  {
    fresh();
    NL.ui.go('woorden');
    const search = q => { NL.screens.woorden.input({ id: 'wsearch', value: q }); return B.app.innerHTML; };
    const rows = page => page.split('class="vrow"').length - 1;
    const said = page => { const m = /and (\d+) more: narrow your search/.exec(text(page)); return m ? +m[1] : 0; };
    const U = NL.util, found = q => NL.content.allItems().filter(it => [it.nl, it.be, NL.gloss.of(it, 'fr'), NL.gloss.of(it, 'en')].some(s => !!s && U.norm(s).indexOf(q) >= 0)).length;
    const wide = search('a');
    ok(rows(wide) === 60, 'a one-letter search drew ' + rows(wide) + ' rows, where 60 are the most it should draw');
    ok(60 + said(wide) === found('a'), 'a one-letter search finds ' + found('a') + ' items: the page draws ' + rows(wide) + ' and announces ' + said(wide) + ' more');
    const narrow = search('ka');
    ok(rows(narrow) === found('ka') && rows(narrow) > 0 && rows(narrow) < 60, 'a narrow search drew ' + rows(narrow) + ' rows of the ' + found('ka') + ' it finds');
    ok(!said(narrow), 'a search that shows everything it found still says there is more');
    search('');
    console.log('  « a » : ' + rows(wide) + ' lignes, et ' + said(wide) + ' de plus annoncées ; « ka » : ' + rows(narrow) + ' lignes');
  }

  /* ------------------------------------------------------------------ */
  console.log('\nLA SÉANCE — plus de rangée de repères, et un score qui se compte');
  {
    fresh();
    ok(S.begin('vandaag'), 'the session did not start');
    NL.ui.go('sessie');
    let guard = 0, pips = 0, asked = 0;
    while (S.peek() && guard++ < 80) {
      const wasMatch = S.peek().ex === 'match';
      const html = B.app.innerHTML;
      asked++;
      if (html.indexOf('class="pips"') >= 0) pips++;
      read('sessie/' + S.peek().ex, html, 'question');
      answer.right();
      if (!wasMatch) read('sessie/verdict', B.app.innerHTML, 'réponse');
      answer.next(wasMatch);
      if (B.app.innerHTML.indexOf('done-stage') >= 0) break;
    }
    ok(pips === 0, pips + ' of ' + asked + ' exercises still show the row of rung markers under the progress bar');
    const done = read('sessie/fin', B.app.innerHTML, 'bilan');
    const tally = (done.match(/\b(\d+)\/\1\b/) || [''])[0];
    ok(tally, 'the summary does not count the right answers out of the total: « ' + done.slice(0, 160) + ' »');
    S.abandon();
    console.log('  ' + asked + ' exercices lus, bilan en « ' + tally + ' »');
  }

  /* ------------------------------------------------------------------ */
  console.log('\nLA SÉRIE');
  {
    /* La clé du jour local n jours avant l'horloge du test, comptés sur le calendrier comme
       NL.util.daysBack() les compte, jamais n fois 24 heures (#105). */
    const day = n => NL.util.dayKey(NL.util.daysBack(n));
    const streakOnHome = () => {
      const h = text(NL.screens.vandaag.render());
      return (h.match(new RegExp('(\\d+)\\s+(?:' + t.statStreak(1) + '|' + t.statStreak(2) + ')')) || [])[1];
    };
    fresh();
    NL.state.setMeta({ lastDay: day(10), streak: 2 });
    ok(streakOnHome() === '0', 'la série est coupée depuis dix jours mais l\'accueil lit « ' + streakOnHome() + ' jours d\'affilée »');
    ok(NL.state.meta().streak === 2 && NL.state.meta().lastDay === day(10), 'lire l\'accueil a modifié la série ou le dernier jour enregistrés');
    NL.state.setMeta({ lastDay: day(1), streak: 2 });
    ok(streakOnHome() === '2', 'étudié hier : l\'accueil devrait garder la série de 2, il lit « ' + streakOnHome() + ' »');
    NL.state.setMeta({ lastDay: day(0), streak: 2 });
    ok(streakOnHome() === '2', 'étudié aujourd\'hui : l\'accueil devrait garder la série de 2, il lit « ' + streakOnHome() + ' »');
    NL.state.setMeta({ lastDay: day(2), streak: 2 });
    ok(streakOnHome() === '0', 'avant-hier : la série est coupée, l\'accueil lit « ' + streakOnHome() + ' »');
    NL.state.setMeta({ lastDay: null, streak: 0 });
    ok(streakOnHome() === '0', 'jamais étudié : l\'accueil devrait lire 0');

    /* Le bilan : « 1 Jour », « 2 Jours ». */
    fresh();
    ok(S.begin('vandaag'), 'la séance n\'a pas démarré');
    NL.ui.go('sessie');
    let guard = 0;
    while (S.peek() && guard++ < 80) { const wm = S.peek().ex === 'match'; answer.right(); answer.next(wm); if (B.app.innerHTML.indexOf('done-stage') >= 0) break; }
    ok(B.app.innerHTML.indexOf('done-stage') >= 0, 'la séance n\'est pas arrivée au bilan');
    NL.state.setMeta({ streak: 1 });
    NL.ui.render();
    const one = text(B.app.innerHTML);
    ok(one.indexOf('1 ' + t.tallyDays(1)) >= 0 && one.indexOf('1 ' + t.tallyDays(2)) < 0, 'le bilan avec une série de 1 ne lit pas « 1 ' + t.tallyDays(1) + ' » : « ' + (one.match(new RegExp('.{0,20}' + t.tallyDays(1) + '.{0,10}')) || [''])[0] + ' »');
    NL.state.setMeta({ streak: 2 });
    NL.ui.render();
    const two = text(B.app.innerHTML);
    ok(two.indexOf('2 ' + t.tallyDays(2)) >= 0, 'le bilan avec une série de 2 ne lit pas « 2 ' + t.tallyDays(2) + ' »');
    S.abandon();
  }

  /* ------------------------------------------------------------------ */
  console.log('\nCE QUI RÉSISTE');
  {
    fresh();
    const [a, b, c, d] = all.filter(it => it.kind === 'word').slice(0, 4);
    [a, b, c, d].forEach(it => put(it, 2, T0 + 5 * DAY));
    const log = (it, okAns, ago) => NL.state.logReview({ id: it.id, t: T0 - ago, ok: okAns, stage: 1, kind: it.kind, ex: 'type' });
    log(a, false, 3 * DAY); log(a, false, 2 * DAY); log(a, true, DAY);      // raté deux fois
    log(b, false, DAY);                                                    // raté une fois
    log(c, true, DAY); log(c, true, 2 * DAY);                              // toujours juste
    log(d, false, 70 * DAY);                                               // raté, mais il y a plus de deux mois
    NL.state.logReview({ id: 'disparu:w99', t: T0 - DAY, ok: false, stage: 1, kind: 'word', ex: 'type' });

    const list = NL.srs.mistakes();
    ok(list.length === 2, 'expected 2 missed items, got ' + list.length + ' (' + list.map(x => x.item.nl).join(', ') + ')');
    ok(list[0] && list[0].item.id === a.id && list[0].wrong === 2 && list[0].right === 1, 'the most-missed item is not first, or is miscounted');
    ok(!list.some(x => x.item.id === c.id), 'an item answered right every time is listed');
    ok(!list.some(x => x.item.id === d.id), 'a miss older than two months is still counted');

    const screen = read('fouten', NL.screens.fouten.render(), 'deux ratés');
    ok(screen.indexOf(t.missTitle(2)) >= 0, 'the screen does not announce 2 items');
    ok(screen.indexOf(t.missRow(2, 3)) >= 0, 'the screen does not say « ' + t.missRow(2, 3) + ' »');
    ok(screen.indexOf(NL.util.bare(a.nl)) < screen.indexOf(NL.util.bare(b.nl)), 'the list is not ordered most-missed first');
    ok(text(NL.screens.meer.render()).indexOf(t.missTile(2)) >= 0, 'the Plus screen does not lead to the mistakes');

    /* « Fragile », dans le dictionnaire, veut maintenant dire raté. */
    NL.screens.woorden.click({ dataset: { f: 'zwak' } }, { act: 'filter' });
    const weak = NL.screens.woorden.render();
    const rows = (weak.match(/class="vrow"/g) || []).length;
    ok(rows === 2, 'the fragile filter lists ' + rows + ' items: it should list the 2 that were missed, not the 4 sitting on a low rung');
    NL.screens.woorden.click({ dataset: { f: 'alles' } }, { act: 'filter' });

    /* Une séance sur exactement ces éléments. */
    NL.screens.fouten.click({ dataset: {} }, { act: 'start' });
    const served = [];
    let guard = 0;
    while (S.peek() && guard++ < 20) { served.push(S.peek().items[0].id); answer.right(); answer.next(false); if (B.app.innerHTML.indexOf('done-stage') >= 0) break; }
    S.abandon();
    ok(served.length === 2 && served.indexOf(a.id) >= 0 && served.indexOf(b.id) >= 0, 'the mistakes session served ' + JSON.stringify(served));

    /* Rien de raté : l'écran le dit, et n'offre pas de séance vide. */
    fresh();
    const none = NL.screens.fouten.render();
    ok(text(none).indexOf(t.missNone) >= 0 && none.indexOf('data-act="start"') < 0, 'with nothing missed the screen still offers a session');
    console.log('  classés du plus raté au moins raté, séance sur ces éléments, filtre « fragiles » aligné');
  }

  /* ------------------------------------------------------------------ */
  console.log('\nÀ VOIX HAUTE — le bouton « ' + t.cantSpeak + ' »');
  {
    fresh();
    const words = all.filter(it => it.kind !== 'pattern' && !it.cognate);
    words.slice(0, 4).forEach(it => put(it, 3, T0 - 2 * DAY));      // jamais dits : à dire
    words.slice(4, 30).forEach(it => put(it, 2, T0 - DAY));         // rien à dire
    ok(S.begin('vandaag'), 'the session did not start');
    NL.ui.go('sessie');
    let guard = 0, stray = 0, asked = 0;
    while (S.peek() && S.peek().ex !== 'speak' && guard++ < 60) {
      const wasMatch = S.peek().ex === 'match';
      asked++;
      if (S.render().indexOf('data-quiet') >= 0) stray++;
      answer.right(); answer.next(wasMatch);
    }
    ok(S.peek() && S.peek().ex === 'speak', 'the fixture is wrong: the session holds no spoken exercise');
    ok(stray === 0, stray + ' of ' + asked + ' exercises that are not spoken carry the button');
    const q = read('sessie/speak', S.render(), 'question');
    ok(S.render().indexOf('data-quiet="1"') >= 0 && q.indexOf(t.cantSpeak) >= 0, 'the spoken exercise does not offer « ' + t.cantSpeak + ' »');

    /* Une fois la réponse donnée, c'est une réponse : le bouton s'en va. */
    answer.click({ self: '1' });
    ok(S.render().indexOf('data-quiet') < 0, 'the button is still offered after the answer was given');
    answer.click({ check: '1' }); answer.next(false);

    /* Appuyé : l'écran suivant se lit, et il n'y a plus rien à voix haute. */
    while (S.peek() && S.peek().ex !== 'speak' && guard++ < 120) { const wasMatch = S.peek().ex === 'match'; answer.right(); answer.next(wasMatch); }
    ok(S.peek() && S.peek().ex === 'speak', 'the fixture is wrong: no second spoken exercise');
    ok(answer.cantSpeak(), 'the button does nothing');
    if (S.peek()) read('sessie/' + S.peek().ex, S.render(), 'sans parler');
    let spoken = 0;
    while (S.peek() && guard++ < 200) { const wasMatch = S.peek().ex === 'match'; if (S.peek().ex === 'speak') spoken++; answer.right(); answer.next(wasMatch); if (B.app.innerHTML.indexOf('done-stage') >= 0) break; }
    ok(spoken === 0, spoken + ' spoken exercise(s) after the button was pressed');
    S.abandon();
    console.log('  présent sur l’exercice parlé, absent des ' + asked + ' autres, retiré une fois la réponse donnée ; appuyé : plus rien à voix haute');
  }

  /* ------------------------------------------------------------------ */
  console.log('\nLES CONVERSATIONS D’A2 — ouvertes dès le départ (D22)');
  {
    /* Une apprenante qui a joué les dix conversations d'A1, frontière à l'unité 34 : les unités 43, 51, 52 et 54 sont
       fermées, et leurs conversations n'ont pas d'unité. Praten les liste sous leur voie, l'accueil en propose une, et
       rien ne change dans ses dossiers avant qu'elle en joue une. */
    const FOUR = { 's-huisbaas': ['leven', 43], 's-garage': ['leven', 52], 's-klacht': ['leven', 54], 's-overleg': ['werk', 51] };
    fresh();
    const ten = NL.content.scenarios.map(s => s.id).filter(id => !FOUR[id]);
    NL.state.setMeta({ reached: 33, scenariosDone: ten }); NL.content.refresh();
    ok(ten.length === 10, 'the course holds ' + ten.length + ' conversations beside the four of A2, not ten');
    ok(NL.content.frontier() === 33, 'the frontier is at unit ' + (NL.content.frontier() + 1) + ', not 34');
    const records = () => JSON.stringify(NL.content.allItems().map(it => NL.state.rec(it.id)));
    const before = records();
    const list = NL.screens.praten.render(), work = list.indexOf('<h3 class="sec">' + t.talkWork);
    Object.keys(FOUR).forEach(id => {
      const [track, n] = FOUR[id], at = list.indexOf('class="scn-card" data-scn="' + id + '"');
      ok(!NL.content.unitOpen(NL.content.units[n - 1].id), 'unit ' + n + ' is open at the frontier of unit 34, the check is hollow');
      ok(NL.content.scenario(id) && !('unit' in NL.content.scenario(id)), id + ' is not a conversation of the course without a unit');
      ok(at >= 0, 'praten does not list « ' + id + ' » for a learner at unit 34, who has played the ten');
      ok(at < 0 || (track === 'werk') === (at > work), id + ' is listed under the wrong track');
    });
    const home = NL.screens.vandaag.render(), suggested = (home.match(/data-scn="([^"]+)"/) || [])[1];
    ok(FOUR[suggested], 'the home suggestion is « ' + suggested + ' », not one of the four conversations');
    ok(NL.content.listenClips().some(c => c.id.indexOf('s-huisbaas:') === 0), 'the listening clips hold no line of « s-huisbaas »');
    ok(JSON.stringify(NL.state.meta().scenariosDone) === JSON.stringify(ten) && records() === before, 'listing the four changed scenariosDone or a record');
    let g = 0;
    NL.ui.go('scenario', 's-garage');
    while (NL.content.scenario('s-garage') && NL.screens.scenario.render('s-garage').indexOf('scn-done') < 0 && g++ < 60) {
      const h = NL.screens.scenario.render('s-garage');
      NL.screens.scenario.click({ dataset: {} }, h.indexOf('data-step="next"') >= 0 ? { step: 'next' } : h.indexOf('data-choice=') >= 0 ? { choice: '0' } : { self: '1' });
    }
    ok(NL.screens.scenario.render('s-garage').indexOf('scn-done') >= 0, '« s-garage » does not play to its end for a learner at unit 34');
    ok(/<div class="done-actions"><button[^>]*data-step="again"[^>]*>[^]*?<\/button><button[^>]*data-step="back"[^>]*>[^]*?<\/button><\/div>/.test(NL.screens.scenario.render('s-garage')), 'the two buttons at the end of « s-garage » do not sit in a .done-actions, so they touch');
    ok(JSON.stringify(NL.state.meta().scenariosDone) === JSON.stringify(ten.concat('s-garage')) && records() === before, 'playing « s-garage » did more than add its id to scenariosDone');
    console.log('  dix jouées, frontière 34 : ' + Object.keys(FOUR).length + ' conversations d’A2 listées sous leur voie, « ' + suggested + ' » proposée à l’accueil, « s-garage » jouée jusqu’au bout');
    fresh();
  }

  /* ------------------------------------------------------------------ */
  console.log('\nLE MICRO A UN NOM — fermé et ouvert');
  {
    /* Le micro n'est qu'une icône, et read() demande un nom à tout bouton sans texte. Mais la page
       de ce fichier n'a pas de reconnaissance vocale : ses écrans montrent l'enregistreur ou un avis
       à la place du micro. Une page qui en a une le montre, fermé puis ouvert : au tour de parole
       d'une conversation, qui prend les boutons de l'exercice parlé, et au nazeggen, qui passe les
       siens. Le nom se lit dans la langue du moment : en anglais aussi. */
    const R = browser.open({ root: ROOT, seed: browser.SEED, now: T0, ua: browser.UA.EDG, byId: 'stub', media: true, recogniser: true,
      voices: [{ name: 'Microsoft Bart - Dutch (Belgium)', lang: 'nl-BE', localService: true }] });
    await R.NL.state.open();
    const page = () => R.app.innerHTML;
    /* Un résultat provisoire garde l'écoute ouverte (test/lib/browser.js) : sans lui, le faux
       micro entend un silence et se ferme aussitôt. */
    const named = (where, start, stop, closed) => {
      ok(page().indexOf(closed) >= 0, where + ': the microphone is not on screen, the check is hollow');
      read(where, page(), 'micro fermé');
      R.ctx.__partialNext = 'nog'; start();
      ok(page().indexOf('mic big listening') >= 0, where + ': the microphone did not open, the check is hollow');
      read(where, page(), 'micro ouvert');
      stop();
    };
    const shadowing = () => { R.NL.ui.go('luisteren'); R.NL.screens.luisteren.click({ dataset: {} }, { act: 'nazeggen' }); };
    R.NL.ui.go('scenario', 's-bakker');
    for (let g = 0; page().indexOf('data-mic="start"') < 0 && g < 20; g++) {
      R.NL.screens.scenario.click({ dataset: {} }, { step: 'next' }); R.NL.screens.scenario.click({ dataset: {} }, { choice: '0' });
    }
    named('scenario', () => R.tap({ mic: 'start' }), () => R.tap({ mic: 'stop' }), 'data-mic="start"');
    shadowing();
    named('nazeggen', () => R.tap({ act: 'mic' }), () => R.tap({ act: 'micstop' }), 'data-act="mic"');
    /* En anglais, le micro fermé du nazeggen dit « Speak » : un nom écrit au chargement resterait
       dans la langue où la page s'est ouverte. */
    R.NL.state.setMeta({ displayLang: 'en' }); R.NL.lang.apply();
    shadowing();
    const mic = (page().match(/<button class="mic big"[^>]*>/) || [''])[0];
    ok(mic.indexOf('aria-label="' + R.NL.tables.en.speak + '"') >= 0, 'in English, the nazeggen microphone is not named « ' + R.NL.tables.en.speak + ' »: ' + (mic || 'no microphone'));
    console.log('  au tour de parole et au nazeggen, le micro fermé et ouvert a un nom ; en anglais, « ' + R.NL.tables.en.speak + ' »');
  }

  /* ------------------------------------------------------------------ */
  /* Le menu d'« Écouter » garde la barre du haut et les onglets. Une série en cours, et son bilan,
     prennent l'écran comme une séance : sinon le pied de l'exercice, « Je ne sais pas » puis
     « Continuer », tombe sous les onglets, hors de l'écran du téléphone (#114). */
  console.log('\nÉCOUTER EN PLEIN ÉCRAN');
  {
    fresh();
    const L = NL.screens.luisteren, page = () => B.app.innerHTML, tap = d => L.click({ dataset: {} }, d);
    const full = () => page().indexOf('<div class="screen full">') >= 0;
    const bars = () => page().indexOf('<nav class="nav">') >= 0 || page().indexOf('<main class="screen">') >= 0;
    const menu = where => ok(!full() && bars(), where + ', the Listen menu loses its top bar and tab bar');
    NL.ui.go('luisteren');
    menu('opened');
    ['begrijpen', 'nazeggen'].forEach(mode => {
      NL.ui.go('luisteren'); tap({ act: mode });
      ok(full() && !bars(), mode + ': a running set is drawn between the top bar and the tab bar, so its footer falls under the tab bar');
      for (let k = 0; k < 20 && page().indexOf('data-act="menu"') < 0; k++) {
        if (page().indexOf('data-act="giveup"') >= 0) tap({ act: 'giveup' });
        tap({ act: 'next' });
      }
      ok(page().indexOf('data-act="menu"') >= 0, mode + ': the set never reached its summary, the check is hollow');
      ok(full() && !bars(), mode + ': the summary is drawn between the top bar and the tab bar');
      tap({ act: 'menu' });
      menu(mode + ', back from the summary');
      tap({ act: mode });
      tap({ act: 'exit' });
      menu(mode + ', left mid-set');
    });
    /* En plein écran, une série tient comme une séance : une langue changée sur un autre appareil
       attend sa sortie, et son avis avec elle, qui sinon repousserait le pied hors de l'écran (ADR 0009). */
    NL.state.setMeta({ displayLang: 'en' }); NL.ui.go('luisteren');
    tap({ act: 'begrijpen' });
    NL.state.setMeta({ displayLang: 'fr' }); NL.ui.render();
    ok(NL.t.next === NL.tables.en.next && page().indexOf('class="notice"') < 0,
      'a language changed mid-set applies inside the running set' + (page().indexOf('class="notice"') >= 0 ? ', and its notice pushes the footer down' : ''));
    tap({ act: 'exit' });
    ok(NL.t.next === NL.tables.fr.next && page().indexOf('class="notice"') >= 0, 'leaving the set, the language changed mid-set is not applied and told');
    NL.state.setMeta({ displayLang: 'en' }); NL.ui.go('vandaag'); NL.ui.go('luisteren');
    console.log('  le menu avec ses barres ; Comprendre et Répéter, en cours et au bilan, en plein écran ; une langue changée attend la sortie');
  }

  /* ------------------------------------------------------------------ */
  console.log('\nCE QUI A CASSÉ SUR CET APPAREIL');
  {
    fresh(); NL.errlog.clear();
    ok(text(NL.screens.doctor.render()).indexOf(t.errNone) >= 0, 'with no error recorded the doctor screen does not say so');
    ok((B.listeners.error || []).length > 0 && (B.listeners.unhandledrejection || []).length > 0, 'the app does not listen for errors');
    NL.ui.go('leerpad');
    B.listeners.error.forEach(f => f({ error: new Error('boum dans le parcours') }));
    B.listeners.unhandledrejection.forEach(f => f({ reason: new Error('promesse perdue') }));
    const doc = read('doctor', NL.screens.doctor.render(), 'deux erreurs');
    ok(doc.indexOf('boum dans le parcours') >= 0 && doc.indexOf('promesse perdue') >= 0, 'a recorded error is not shown');
    ok(doc.indexOf('[leerpad') >= 0, 'the error does not say which screen it happened on');
    ok(Object.keys(B.store).some(k => k === 'vlaams/errors'), 'the errors are not kept across a reload');
    for (let i = 0; i < 40; i++) NL.errlog.note(new Error('n° ' + i), 'essai');
    ok(NL.errlog.all().length === NL.errlog.KEEP, 'the log keeps ' + NL.errlog.all().length + ' errors instead of the last ' + NL.errlog.KEEP);
    NL.screens.doctor.click({ dataset: {} }, { act: 'errclear' });
    ok(NL.errlog.all().length === 0, 'the list cannot be emptied');
    console.log('  erreur de fenêtre et promesse rejetée enregistrées avec leur écran, vingt au plus, vidables');
  }

  /* ------------------------------------------------------------------ */
  console.log('\nPLUS COMPTE COMME L’ACCUEIL — rencontrés, produits, et « à toi »');
  {
    fresh();
    const course = all.filter(it => it.unit !== 'eigen');
    course.slice(0, 12).forEach((it, i) => put(it, i % 7, T0 + 5 * DAY));
    /* Un élément du palier « reconnaître » plafonne à l'échelon 2 : produit sans passer l'échelon PRODUCE. */
    const mine = [1, 2, 3].map(i => NL.state.addCustom({ id: 'x-test' + i, nl: 'het eigen' + i, fr: 'le mien ' + i }));
    NL.content.refresh();
    const low = NL.content.byId(course[20].id); low.tier = 'recognise'; put(low, 2, T0 + 5 * DAY);
    mine.forEach((w, i) => put(NL.content.byId(w.id), i === 0 ? 6 : 0, T0 + 5 * DAY));
    const cp = NL.content.courseProgress();
    const home = text(NL.screens.vandaag.render()), more = NL.screens.meer.render(), plus = text(more);
    ok(plus.indexOf(t.wordsTile(cp.met, cp.produce)) >= 0, 'the Plus tile does not give the course counts « ' + t.wordsTile(cp.met, cp.produce) + ' »: « ' + (plus.match(/Mon dictionnaire.{0,80}|\d+ rencontrés,.{0,40}/) || [''])[0] + ' »');
    const strip = (more.match(/<div class="mini-stats">[\s\S]*?<\/div>/) || [''])[0];
    const cell = label => { const m = strip.match(new RegExp('<b>([0-9]+)</b> ' + label + '<')); return m ? +m[1] : null; };
    ok(cell(t.statMet) === cp.met, 'the strip does not give ' + cp.met + ' « ' + t.statMet + ' », it gives ' + cell(t.statMet));
    ok(cell(t.statProduced) === cp.produce, 'the strip does not give ' + cp.produce + ' « ' + t.statProduced + ' », it gives ' + cell(t.statProduced));
    ok(home.indexOf(cp.met + ' ' + t.statMet) >= 0 && home.indexOf(cp.produce + ' ' + t.statProduce) >= 0, 'the home screen does not give the same two numbers');
    ok(cell(t.statMine) === 3 && plus.split(t.statMine).length - 1 === 1, 'the own words do not appear once as « 3 ' + t.statMine + ' »: ' + cell(t.statMine) + ' / ' + (plus.split(t.statMine).length - 1));
    const want = [t.statMet, t.statProduced, t.statMine, t.statSpoken, t.statBest, t.statCombo, t.statDefi, t.tallyXp].join(' | ');
    const got = (strip.match(/<b>[0-9]+<\/b> [^<]*/g) || []).map(c => c.replace(/^<b>[0-9]+<\/b> /, '')).join(' | ');
    ok(got === want, 'the Plus strip shows « ' + got + ' » instead of « ' + want + ' »');
    SCREENS.forEach(n => { let err = null; try { NL.screens[n].render(); } catch (e) { err = e; } ok(!err, n + ' throws: ' + (err && err.message)); });
    NL.screens.woorden.click({ dataset: { f: 'sterk' } }, { act: 'filter' });
    const rows = (NL.screens.woorden.render().match(/class="vrow"/g) || []).length;
    const expect = cp.produce;
    ok(rows === expect && expect > 0, 'the « produits » filter lists ' + rows + ' items, the count says ' + expect);
    ok(NL.content.allItems().some(it => it.unit !== 'eigen' && NL.content.produced(it) && NL.srs.stageOf(it) < NL.srs.PRODUCE), 'the fixture is wrong: no item is produced below the PRODUCE rung');
    NL.screens.woorden.click({ dataset: { f: 'alles' } }, { act: 'filter' });
    delete low.tier;
    /* Sans mot à soi, la case disparaît. */
    fresh(); NL.content.refresh();
    ok(!/à toi/.test(text(NL.screens.meer.render())), 'with no own words the strip still shows « à toi »');
    console.log('  tuile et bandeau de Plus = ' + cp.met + ' rencontrés, ' + cp.produce + ' produits, 3 à toi ; filtre « produits » : ' + rows + ' lignes');
  }

  /* ------------------------------------------------------------------ */
  console.log('\nLA SEMAINE DE PLUS — sept jours du calendrier, chacun sous son nom');
  /* Un jour se compte sur le calendrier local, jamais en 24 heures : à Bruxelles, le
     dernier dimanche d'octobre dure 25 heures, le dernier dimanche de mars 23 (#105).
     Les instants sont écrits en UTC ; les jours attendus, relevés sur le calendrier
     du fuseau, et leur nom tiré de la date seule, hors de tout fuseau. À Montréal,
     une date lue comme minuit UTC tombe la veille : chaque barre y portait le nom du
     jour d'avant. Chaque instant tourne dans son fuseau le temps de ses contrôles
     (test/lib/zone.js).
     Chaque barre compte les révisions de sa date locale (#112). Sur les huit dates qui
     finissent aujourd'hui, une révision à 00:30 et, à 23:30, un nombre propre à chaque
     date : aucune barre ne porte le compte d'une voisine. Les heures se posent sur le
     calendrier du fuseau par new Date(a, m, j, h, mn), sans NL.util, et jamais après
     l'instant tenu. Datées en UTC, celles de 00:30 passeraient à Bruxelles sur la barre
     de la veille, celles de 23:30 à Montréal sur celle du lendemain. */
  {
    const before = offsets();
    const U = NL.util;
    const back = (key, n) => new Date(Date.parse(key + 'T00:00:00Z') - n * DAY).toISOString().slice(0, 10);
    const named = key => key + ' ' + t.days[new Date(key + 'T00:00:00Z').getUTCDay()];
    const bars = () => [...NL.screens.meer.render().matchAll(/class="spark-col" title="(\d{4}-\d\d-\d\d) : \d+">[\s\S]*?<span>([^<]*)<\/span>/g)]
      .map(m => m[1] + ' ' + m[2]).join(', ');
    const counts = () => [...NL.screens.meer.render().matchAll(/class="spark-col" title="(\d{4}-\d\d-\d\d : \d+)"/g)]
      .map(m => m[1]).join(', ');
    const late = n => 9 - n;   // les révisions de 23:30, n dates avant aujourd'hui
    function logDays(today, now) {
      const it = all[0];
      const review = (key, hour) => {
        const [y, m, d] = key.split('-').map(Number);
        NL.state.logReview({ id: it.id, t: Math.min(new Date(y, m - 1, d, hour, 30).getTime(), now), ok: true, stage: 1, kind: it.kind, ex: 'type' });
      };
      [7, 6, 5, 4, 3, 2, 1, 0].forEach(n => {
        const key = back(today, n);
        review(key, 0);
        for (let k = 0; k < late(n); k++) review(key, 23);
      });
    }
    [
      ['Europe/Brussels', '25 October 2026, 23:30', '2026-10-25T22:30:00Z', '2026-10-25'],   // le jour de 25 heures
      ['Europe/Brussels', '27 October 2026, 23:30', '2026-10-27T22:30:00Z', '2026-10-27'],   // il est dans la semaine
      ['Europe/Brussels', '30 March 2026, 00:30', '2026-03-29T22:30:00Z', '2026-03-30'],     // le lendemain du jour de 23 heures
      ['America/Montreal', '25 October 2026, 18:30', '2026-10-25T22:30:00Z', '2026-10-25']   // à l'ouest de UTC
    ].forEach(([tz, when, at, today]) => inZone(tz, () => {
      fresh();
      B.clock.set(Date.parse(at));
      logDays(today, Date.parse(at));
      const want = [6, 5, 4, 3, 2, 1, 0].map(n => named(back(today, n))).join(', '), got = bars();
      ok(got === want, 'at ' + when + ' in ' + tz + ', the week chart reads « ' + got + ' », not « ' + want + ' »');
      const wantN = [6, 5, 4, 3, 2, 1, 0].map(n => back(today, n) + ' : ' + (1 + late(n))).join(', '), gotN = counts();
      ok(gotN === wantN, 'at ' + when + ' in ' + tz + ', with one review at 00:30 on each date and, at 23:30, ' + late(6) + ' on the oldest bar up to ' + late(0) + ' today, the week chart counts « ' + gotN + ' », not « ' + wantN + ' »');
      /* §12 de test/journey.js compte la série sur les jours que l'aide lui donne. */
      const said = typeof U.daysBack === 'function' ? [1, 3].map(n => U.dayKey(U.daysBack(n))).join(' and ') : 'no NL.util.daysBack';
      const meant = [1, 3].map(n => back(today, n)).join(' and ');
      ok(said === meant, 'at ' + when + ' in ' + tz + ', one and three days back, as §12 of test/journey.js counts them, are ' + said + ', not ' + meant);
    }));
    ok(offsets() === before, 'after the week chart block the rest of the suite runs at UTC offsets ' + offsets() + ' (January / July), not ' + before + ' as before it');
    console.log('  Bruxelles, autour des deux changements d’heure : sept jours de suite ; Montréal : chaque barre sous le nom de son jour ; chaque barre, les révisions de sa date locale ; un et trois jours plus tôt, comme les compte la série');
  }

  /* ------------------------------------------------------------------ */
  console.log('\nQUOTA ATTEINT, DES RÉVISIONS DUES — l’accueil le dit');
  {
    fresh();
    all.slice(0, 200).forEach(it => put(it, 3, T0 - DAY));
    NL.srs.spend(NL.srs.pace().cap);
    ok(NL.srs.plan().total === 0 && NL.srs.dueItems().length === 200, 'the fixture is wrong: expected nothing planned and 200 due');
    const spent = text(NL.screens.vandaag.render());
    ok(spent.indexOf(text(t.budgetDone)) >= 0, 'with the budget spent and 200 items due the home screen does not say « ' + t.budgetDone + ' »: « ' + spent.slice(0, 120) + ' »');
    ok(spent.indexOf(t.todayAllDone) < 0, 'with 200 items due the home screen says « ' + t.todayAllDone + ' »');
    /* Rien de dû : « Tout est à jour » reste. */
    fresh(); all.slice(0, 20).forEach(it => put(it, 3, T0 + 5 * DAY)); NL.srs.spend(NL.srs.pace().cap);
    const idle = text(NL.screens.vandaag.render());
    ok(idle.indexOf(t.todayAllDone) >= 0 && idle.indexOf(text(t.budgetDone)) < 0, 'with nothing due the home screen no longer says « ' + t.todayAllDone + ' »');
    console.log('  200 dus, quota atteint : « ' + t.budgetDone + ' » ; rien de dû : « ' + t.todayAllDone + ' »');
  }

  /* ------------------------------------------------------------------ */
  console.log('\nLE TEXTE, S’IL Y EN A UN — NL.ui.ifText, NL.ui.ifProse');
  {
    /* Sans texte, rien ; un texte sort échappé dans sa balise, avec sa classe s'il en a une. Un
       sens qui n'a rien à dire dans aucune langue ne donne rien non plus. #77 : un sens qui vaut
       null dans la langue lue n'a rien à dire à ce lecteur, même quand l'autre langue a un
       texte, en anglais comme en français ; un sens qui a un texte dans les deux sort dans
       celle qui est lue. La page est celle de ce bloc : aucun autre contrôle ne lit la langue
       où il la laisse. */
    const P = browser.open({ root: ROOT, seed: browser.SEED, byId: 'stub' });
    const table = (name, rows) => rows.forEach(([args, l, want]) => {
      P.NL.gloss.use(l);
      const got = typeof P.NL.ui[name] === 'function' ? P.NL.ui[name](...args) : '(NL.ui.' + name + ' is missing)';
      ok(got === want, 'NL.ui.' + name + '(' + JSON.stringify(args).slice(1, -1) + '), read in ' + l + ', gave « ' + got + ' »; wanted « ' + want + ' »');
    });
    table('ifText', [
      [['', 'p'], 'en', ''],
      [[null, 'p', 'heard'], 'en', ''],
      [[undefined, 'div', 'toast'], 'en', ''],
      [['a', 'p'], 'en', '<p>a</p>'],
      [['3/4', 'p', 'bub-score'], 'en', '<p class="bub-score">3/4</p>'],
      [['<b> & "x"', 'em'], 'en', '<em>&lt;b&gt; &amp; &quot;x&quot;</em>'],
      [[{ fr: null, en: null }, 'p', 'v-note'], 'en', ''],
      [[{ fr: 'texte', en: null }, 'p'], 'en', ''],
      [[{ fr: null, en: 'text' }, 'p'], 'fr', ''],
      [[{ fr: 'texte', en: 'text' }, 'p'], 'en', '<p>text</p>'],
      [[{ fr: 'texte', en: 'text' }, 'p'], 'fr', '<p>texte</p>'],
      /* Un texte dans une autre langue que la page, ce que le micro entend, déclare la sienne. */
      [['nog is', 'p', 'heard', 'nl'], 'en', '<p class="heard" lang="nl-BE">nog is</p>'],
      [['nog is', 'p', null, 'nl'], 'fr', '<p lang="nl-BE">nog is</p>'],
      [['', 'p', 'heard', 'nl'], 'en', '']
    ]);
    console.log('  rien sans texte, ni pour un sens qui vaut null dans la langue lue ; sinon le texte échappé, dans sa balise, avec sa classe et sa langue');
    /* E1. NL.ui.ifProse fait de même pour une prose du cours, et y déclare nl-BE chaque passage
       cité, « … » ou “…” (NL.gloss.quoted). ifText, lui, ne déclare que la langue qu'on lui donne. */
    table('ifProse', [
      [[null, 'p', 'v-note'], 'en', ''],
      [[{ fr: 'dit « ja »', en: null }, 'p'], 'en', ''],
      [['« a » & <b>', 'em'], 'fr', '<em>« <span lang="nl-BE">a</span> » &amp; &lt;b&gt;</em>'],
      [[{ fr: 'dit « trager »', en: 'says “trager”' }, 'p', 'v-note'], 'en', '<p class="v-note">says “<span lang="nl-BE">trager</span>”</p>'],
      [[{ fr: 'dit « trager »', en: 'says “trager”' }, 'p', 'v-note'], 'fr', '<p class="v-note">dit « <span lang="nl-BE">trager</span> »</p>']
    ]);
    table('ifText', [[['dit « trager »', 'p'], 'fr', '<p>dit « trager »</p>']]);
    console.log('  ifProse : de même, chaque passage cité déclaré nl-BE');
  }

  /* ------------------------------------------------------------------ */
  console.log('\nLE TOAST — posé sur la page, sans la redessiner');
  {
    /* Chaque toast redessinait la page, à son arrivée puis 2,4 s plus tard à son départ : la
       feuille des réglages qu'on faisait défiler revenait en haut, deux fois par toast. Le toast
       se pose et s'en va seul. La page lue est marquée d'un commentaire, qu'un rendu effacerait.
       Aux minuteurs retenus, le départ du toast attend P.tick(). */
    const P = await heldPage();
    P.NL.ui.go('vandaag'); P.NL.ui.openSheet('instellingen');
    const page = P.app.innerHTML + '<!--lue-->', t = P.NL.t;
    const shown = m => P.NL.ui.ifText(m, 'div', 'toast');
    P.app.innerHTML = page;
    P.NL.ui.toast(t.exported);
    ok(P.app.innerHTML === page + shown(t.exported), 'a toast redrew the page under it: the open settings sheet goes back to the top');
    P.NL.ui.toast(t.imported);
    ok(P.app.innerHTML === page + shown(t.imported), 'a second toast did not take the place of the first');
    P.tick();
    ok(P.app.innerHTML === page, 'the toast going away redrew the page, or stayed: « ' + P.app.innerHTML.slice(page.length) + ' »');
    /* Un rendu pendant qu'il dure le garde. */
    P.NL.ui.toast(t.exported); P.NL.ui.render();
    ok(P.app.innerHTML.indexOf(shown(t.exported)) >= 0, 'a render during a toast dropped it');
    P.tick();
    console.log('  le toast arrive, cède sa place et s’en va sans redessiner la feuille des réglages ; un rendu le garde');
  }

  /* ------------------------------------------------------------------ */
  console.log('\nLES RÉGLAGES — une feuille redessinée garde sa place');
  {
    /* Un interrupteur, le thème, le rythme et la langue redessinent la page, et la feuille ouverte
       avec : elle revenait en haut, et qui l'avait fait défiler jusqu'aux interrupteurs perdait
       sa place à chaque toucher (#103). Le faux #app pose une carte neuve, revenue en haut, à
       chaque rendu (test/lib/browser.js). Une autre feuille, ou la même rouverte, part du haut. */
    const P = await heldPage();
    const card = () => P.app.querySelector('.sheet-card');
    const top = () => (card() ? card().scrollTop + ' px' : 'no sheet');
    P.NL.ui.go('vandaag'); P.NL.ui.openSheet('instellingen');
    [{ toggle: 'showFlemish' }, { toggle: 'autoplay' }, { toggle: 'sfx' }, { theme: 'dark' }, { pace: 'calme' }, { displayLang: 'fr' }].forEach((d, i) => {
      const at = 400 + 40 * i, page = P.app.innerHTML;
      card().scrollTop = at;
      P.tap(d);
      ok(P.app.innerHTML !== page, 'a tap on ' + JSON.stringify(d) + ' did not redraw the settings sheet');
      ok(top() === at + ' px', 'a tap on ' + JSON.stringify(d) + ' in the settings sheet, scrolled to ' + at + ' px, left it at ' + top());
    });
    card().scrollTop = 600;
    P.tap({ reset: '1' });
    ok(top() === '0 px', 'the reset confirmation opened at ' + top() + ', where the settings sheet had been scrolled');
    P.tap({ close: '1' }); P.NL.ui.openSheet('instellingen');
    ok(top() === '0 px', 'the settings sheet, closed and opened again, opened at ' + top());
    console.log('  les trois interrupteurs, le thème, le rythme et la langue redessinent la feuille à sa place ; une autre feuille, ou la même rouverte, part du haut');
  }

  /* ------------------------------------------------------------------ */
  console.log('\nCOPIER — la sauvegarde et le journal d’erreurs');
  {
    /* Les deux copies vont de la même façon : par le presse-papiers s'il existe, sinon par
       l'ancienne commande du navigateur, et le toast dit « Copié » si l'un ou l'autre a copié,
       « copie-le à la main » sinon. Une page à elle, aux minuteurs retenus : le toast reste à
       lire jusqu'à P.tick(), qui l'efface avant le cas suivant. La sauvegarde se copie depuis
       n'importe quel écran ; le journal, depuis le sien. */
    const P = browser.open({ root: ROOT, seed: browser.SEED, byId: 'stub', media: true, timers: 'held' });
    const settle = () => new Promise(r => setImmediate(r));
    await settle();
    P.NL.errlog.note('boum', 'essai');
    P.fields['backup-out'] = '{"sauvegarde":1}';
    P.NL.ui.go('doctor');
    const t = P.NL.t;
    const acts = [
      ['copy-backup', 'backup-out', () => P.fields['backup-out'], t.backupCopied, t.backupCopyByHand],
      ['errcopy', 'err-out', () => P.NL.errlog.text(), t.errCopied, t.errCopyByHand]
    ];
    /* Le presse-papiers : true l'accepte, false le refuse, null l'ôte ; de même l'ancienne commande. */
    const ways = [
      ['the clipboard', true, null],
      ['the clipboard refusing', false, null],
      ['the old command', null, true],
      ['the old command refusing', null, false],
      ['neither', null, null]
    ];
    /* Le champ copié est sélectionné avant toute copie : l'ancienne commande copie la sélection.
       P.events garde, dans l'ordre, le « select <id> » que le champ de la page y écrit et les
       appels des faux (presse-papiers, ancienne commande) : le contrôle compare cette suite. */
    for (const [act, box, text, copied, byHand] of acts) {
      for (const [way, clip, cmd] of ways) {
        P.events.length = 0;
        P.ctx.navigator.clipboard = clip === null ? undefined : { writeText: s => { P.events.push('writeText ' + s); return clip ? Promise.resolve() : Promise.reject(new Error('refused')); } };
        P.ctx.document.execCommand = cmd === null ? undefined : c => { P.events.push('execCommand ' + c); return cmd; };
        P.tap({ act });
        await settle();
        const wrote = 'select ' + box + (clip !== null ? ' | writeText ' + text() : cmd !== null ? ' | execCommand copy' : '');
        const toast = (P.app.innerHTML.match(/<div class="toast">([^<]*)<\/div>/) || [])[1];
        const said = clip === true || cmd === true ? copied : byHand;
        ok(P.events.join(' | ') === wrote, act + ' with ' + way + ' did « ' + P.events.join(' | ') + ' »; wanted « ' + wrote + ' »');
        ok(toast === said, act + ' with ' + way + ' showed « ' + toast + ' »; wanted « ' + said + ' »');
        P.tick();
      }
    }
    /* Sans presse-papiers ni champ à sélectionner, l'ancienne commande copierait une sélection
       qui n'est pas la nôtre : copy() rend false et ne la lance pas. */
    {
      P.events.length = 0;
      P.ctx.navigator.clipboard = undefined;
      P.ctx.document.execCommand = c => { P.events.push('execCommand ' + c); return true; };
      const got = await P.NL.ui.copy('x', null);
      ok(got === false, 'NL.ui.copy(\'x\', null) with only the old command gave ' + got + '; wanted false');
      ok(P.events.join(' | ') === '', 'NL.ui.copy(\'x\', null) with only the old command did « ' + P.events.join(' | ') + ' »; wanted nothing');
    }
    console.log('  sauvegarde et journal : le presse-papiers, sinon l’ancienne commande ; « ' + t.backupCopied + ' » si l’un a copié, sinon « ' + t.backupCopyByHand + ' »');
  }

  /* ------------------------------------------------------------------ */
  console.log('\nL’APP INSTALLÉE — la connexion par le code, et le micro sans barre d’adresse');
  {
    const settle = () => new Promise(r => setImmediate(r));
    const { fakeSupabase } = require('./lib/supabase');
    const inLang = async (P, lang) => { P.NL.state.setMeta({ displayLang: lang }); P.NL.lang.apply(); };

    /* Se connecter. Un lien demandé ici et ouvert dans le navigateur ne connecte pas l'app installée : elle le dit, et
       un code déjà reçu se tape sans demander un second mail. Un onglet garde les textes et les boutons d'avant. */
    for (const how of ['display-mode', 'navigator', null]) for (const lang of ['en', 'fr']) {
      const where = 'compte, ' + (how ? 'installed (' + how + ')' : 'in a tab') + ', ' + lang + ': ';
      const dev = { store: {} };
      const P = browser.open({ root: ROOT, seed: browser.SEED, byId: 'stub', timers: 'held', installed: how, store: dev.store,
        config: { supabaseUrl: 'https://example.supabase.co', supabaseAnonKey: 'anon' }, supabase: fakeSupabase().fakeLib(dev) });
      await settle();
      while (P.waiting()) P.tick();
      const sent = [], signIn = P.NL.sync.signIn;
      P.NL.sync.signIn = e => { sent.push(e); return signIn(e); };
      await inLang(P, lang);
      const t = P.NL.t, has = s => P.app.innerHTML.indexOf(s) >= 0, code = () => has('id="acc-code"');
      ok(P.NL.util.installed() === !!how, where + 'NL.util.installed() is ' + P.NL.util.installed());
      P.NL.ui.go('compte');
      ok(has(t.accInstalled) === !!how, where + 'accInstalled is ' + (how ? 'missing' : 'shown'));
      /* Le lien demandé ici ne connecte pas l'app installée : l'étape de l'adresse y promet un code. */
      ['accBody', 'accSend'].forEach(k => {
        const said = P.app.innerHTML.split('>' + t[k] + '<').length - 1, saidApp = P.app.innerHTML.split('>' + t[k + 'App'] + '<').length - 1;
        ok(said === (how ? 0 : 1) && saidApp === (how ? 1 : 0), where + 'the email step shows ' + k + ' ' + said + ' times and ' + k + 'App ' + saidApp + ' times');
        ok(!/link|lien/.test(t[k + 'App'] || 'link') && /code/.test(t[k + 'App']), where + k + 'App is missing, offers a link or names no code: ' + t[k + 'App']);
      });
      ok(has('data-act="havecode"') === !!how && has('>' + t.accHaveCode + '<') === !!how, where + 'the « ' + t.accHaveCode + ' » button is ' + (how ? 'missing' : 'shown'));
      if (how) {
        P.fields['acc-email'] = 'pas-une-adresse'; P.tap({ act: 'havecode' }); await settle();
        ok(has(t.accBadEmail) && !code(), where + 'a bad address opens the code field, or is not told');
        P.fields['acc-email'] = 'learner@example.com'; P.tap({ act: 'havecode' }); await settle();
        ok(code() && !has(t.accBadEmail) && has(t.accSentCode('learner@example.com')), where + '« ' + t.accHaveCode + ' » does not open the code field for the address typed');
        ok(sent.length === 0, where + '« ' + t.accHaveCode + ' » asked for a mail');
        P.tap({ act: 'change' });
        /* Entrée sur le bouton le presse ; elle n'envoie pas le mail à sa place. */
        P.NL.screens.compte.key({ key: 'Enter', target: { tagName: 'BUTTON' }, preventDefault() {} }); await settle();
        ok(sent.length === 0, where + 'Enter on a button of the screen asked for a mail');
      }
      P.fields['acc-email'] = 'learner@example.com'; P.tap({ act: 'send' }); await settle(); await settle();
      ok(sent.join() === 'learner@example.com' && code(), where + 'asking for the mail does not open the code field');
      ok(has(t.accSentCode('learner@example.com')) === !!how && has(t.accSentTo('learner@example.com')) === !how, where + 'the « sent » step shows the wrong text');
      P.fields['acc-code'] = '123456'; P.tap({ act: 'verify' }); await settle(); await settle();
      ok(!!P.NL.sync.user, where + 'the code does not sign in');
    }

    /* Le micro. Sur un iPhone, l'app installée essaie ; « service-not-allowed » y veut dire « pas de service », et
       l'exercice passe aussitôt à s'enregistrer et comparer ; « not-allowed » reste un refus, qui parle des réglages. */
    const FORMS = ['micDenied', 'micRefusedLine', 'docRecDenied', 'capabilityRefusedNote'];
    const BAR = /address bar|padlock|barre d’adresse|cadenas/;
    ['en', 'fr'].forEach(l => FORMS.forEach(k => {
      const T = NL.tables[l];
      ok(T[k + 'App'] && !BAR.test(T[k + 'App']) && /iPhone/.test(T[k + 'App']), l + '.' + k + 'App is missing, speaks of the address bar, or does not name the iPhone’s settings: ' + T[k + 'App']);
      ok(BAR.test(T[k]), l + '.' + k + ' no longer speaks of the address bar, as a browser tab does');
    }));
    const speaking = async (ua, installed, recogniser, lang, more) => {
      more = more || {};
      const P = browser.open({ root: ROOT, seed: browser.SEED, byId: 'stub', timers: 'held', media: more.media !== false, ua: browser.UA[ua], installed, recogniser, voices: [{ name: 'Ellen', lang: 'nl-BE', localService: true }] });
      await settle();
      while (P.waiting()) P.tick();
      await inLang(P, lang);
      /* Un mot jamais dit, dû sur l'échelon 3, ouvre la séance par « dire » (comme test/journey.js, section 16). */
      const items = P.NL.content.allItems(), words = items.filter(it => it.kind === 'word' && !it.cognate).slice(0, 4);
      items.forEach(it => P.NL.srs.seed(it, it === words[0] ? 3 : 2));
      words.forEach(it => { const r = P.NL.state.rec(it.id); r.due = 0; P.NL.state.setRec(r); });
      const S = P.NL.screens.sessie;
      S.begin('vandaag');
      ok(S.peek() && S.peek().ex === 'speak', 'the fixture is wrong: no spoken exercise');
      P.NL.ui.go('sessie');
      if (more.firstTry !== false) ok(P.app.innerHTML.indexOf('data-mic="start"') >= 0 && P.app.innerHTML.indexOf('data-rec=') < 0, ua + ' : the app did not try the recogniser first');
      return P;
    };
    for (const lang of ['en', 'fr']) {
      const A = await speaking('APP', 'navigator', 'no-service', lang), sp = A.NL.speech;
      A.tap({ mic: 'start' });
      ok(A.app.innerHTML.indexOf('data-rec="start"') >= 0 && A.app.innerHTML.indexOf('data-mic=') < 0, 'installed on iOS, no service: record-and-compare is not offered at once');
      ok(sp.micRefused() === false && sp.noService() === 'ios' && sp.listenBlocked() === 'browser' && !sp.canListen() && sp.capability().id === 'compare',
        'installed on iOS, no service: micRefused ' + sp.micRefused() + ', noService ' + sp.noService() + ', listenBlocked ' + sp.listenBlocked() + ', capability ' + sp.capability().id);
      /* L'enregistrement refusé, lui, est un refus. */
      A.tap({ rec: 'start' }); await settle();
      ok(sp.micRefused() === true && A.app.innerHTML.indexOf(A.NL.t.micDeniedApp) >= 0 && A.app.innerHTML.indexOf('data-self="1"') >= 0, 'installed, a refused recording does not say where to allow the microphone, or offers no way on');

      const D = await speaking('APP', 'navigator', true, lang), t = D.NL.t, shows = s => D.app.innerHTML.indexOf(s) >= 0;
      D.ctx.__denyNext = true; D.tap({ mic: 'start' });
      ok(D.NL.speech.micRefused() === true && D.NL.speech.noService() === null && D.NL.speech.capability().id === 'refused', 'installed on iOS, not-allowed is no longer a refusal');
      ok(shows(t.micDeniedApp) && !shows(t.micDenied), 'installed, a refused microphone still sends to the address bar');
      D.NL.screens.sessie.abandon(); D.NL.ui.go('vandaag');
      D.NL.ui.openSheet('instellingen');
      ok(shows(t.micRefusedLineApp) && !shows(t.micRefusedLine), 'installed, the settings sheet still speaks of the padlock');
      D.NL.ui.closeSheet(); D.NL.ui.go('doctor');
      ok(shows(t.capabilityRefusedNoteApp) && !shows(t.capabilityRefusedNote), 'installed, the audio doctor’s headline still speaks of the padlock');
      D.tap({ act: 'rec' }); await settle();
      ok(shows(t.docRecDeniedApp) && !shows(t.docRecDenied), 'installed, the audio doctor’s verdict still speaks of the padlock');

      /* Le texte du « pas de reconnaissance » suit où l'on est : l'app installée d'un iPhone n'est pas « Chrome ou Edge,
         Safari déguisé » et n'a pas d'Opera ; un onglet Chrome d'iPhone garde son texte ; Opera aussi. */
      const WRONGAPP = /Opera|Chrome|Edge|Open the app in Safari|Ouvre l’app dans Safari/;
      const onlyApp = (P, where) => {
        const h = P.app.innerHTML, T = P.NL.t;
        ok(h.indexOf(T.micNoBrowserIOSApp) >= 0 && h.indexOf(T.micNoBrowserIOS) < 0 && h.indexOf(T.micNoBrowser) < 0, where + ': the installed text is not the one shown');
      };
      ok(A.NL.t.micNoBrowserIOSApp && A.NL.t.docNoServiceIosApp && !WRONGAPP.test(A.NL.t.micNoBrowserIOSApp + A.NL.t.docNoServiceIosApp), lang + ': the installed forms are missing or name a browser');
      const B2 = await speaking('APP', 'navigator', 'no-service', lang);
      B2.tap({ mic: 'start' });
      B2.NL.screens.sessie.abandon(); B2.NL.ui.go('vandaag');
      B2.NL.ui.openSheet('instellingen');
      onlyApp(B2, 'installed on iOS, no service: the settings line');
      B2.NL.ui.closeSheet(); B2.NL.ui.go('doctor');
      ok(B2.app.innerHTML.indexOf(B2.NL.t.docNoServiceIosApp) >= 0 && B2.app.innerHTML.indexOf(B2.NL.t.docNoServiceIos) < 0, 'installed on iOS, no service: the audio doctor does not say the installed text');
      B2.NL.ui.go('luisteren'); B2.NL.screens.luisteren.click({ dataset: {} }, { act: 'nazeggen' });
      onlyApp(B2, 'installed on iOS, no service: the shadowing exercise');
      const H = await speaking('APP', 'navigator', 'no-service', lang, { media: false });
      H.tap({ mic: 'start' });
      onlyApp(H, 'installed on iOS, no service, no recorder: the hard stop');
      const C = await speaking('IOS', null, true, lang, { media: false, firstTry: false });
      ok(C.app.innerHTML.indexOf(C.NL.t.micNoBrowserIOS) >= 0 && C.app.innerHTML.indexOf(C.NL.t.micNoBrowserIOSApp) < 0, 'an iPhone’s Chrome in a tab does not show the text about Safari');
      const O = await speaking('OPR', null, true, lang, { media: false, firstTry: false });
      ok(O.app.innerHTML.indexOf(O.NL.t.micNoBrowser) >= 0 && O.app.innerHTML.indexOf(O.NL.t.micNoBrowserIOS) < 0, 'Opera does not keep its own text');
    }
    /* Ailleurs, rien ne change : dans Safari, et dans l'app installée d'un ordinateur, le même code reste un refus. */
    for (const [ua, installed] of [['SAF', null], ['EDG', 'display-mode']]) {
      const P = await speaking(ua, installed, 'no-service', 'en');
      P.tap({ mic: 'start' });
      ok(P.NL.speech.micRefused() === true && P.NL.speech.noService() === null, ua + (installed ? ' installed' : '') + ': service-not-allowed is no longer a refusal');
      ok(P.app.innerHTML.indexOf(P.NL.t[installed ? 'micDeniedApp' : 'micDenied']) >= 0, ua + (installed ? ' installed' : '') + ': the refusal is not explained');
    }
    console.log('  installée : le code sans second mail, le micro sans service enregistre et compare, un refus parle des réglages ; un onglet garde ses textes');
  }

  /* ------------------------------------------------------------------ */
  console.log('\nAVANT D’EFFACER CE QUI N’EST PAS ENVOYÉ — les deux questions (#218)');
  {
    const settle = () => new Promise(r => setImmediate(r));
    const { fakeSupabase } = require('./lib/supabase');
    const { dueReviews } = require('./lib/seed');
    /* Les textes de D114 et de L1, tels que le plan les donne. À 0, « une partie de la progression » ; à 1, le singulier
       partout. */
    const HELD = {
      fr: { title: 'Des réponses jamais envoyées', stop: 'Arrêter ici', go: 'Continuer et effacer',
        0: 'Cet appareil garde une partie de la progression d’un autre compte, jamais envoyée. Pour la sauver, arrête ici et connecte-toi avec cet autre compte. Si tu continues, elle est effacée.',
        1: 'Cet appareil garde 1 réponse ou mot d’un autre compte, jamais envoyée. Pour la sauver, arrête ici et connecte-toi avec cet autre compte. Si tu continues, elle est effacée.',
        4: 'Cet appareil garde 4 réponses ou mots d’un autre compte, jamais envoyés. Pour les sauver, arrête ici et connecte-toi avec cet autre compte. Si tu continues, ils sont effacés.' },
      en: { title: 'Answers never sent', stop: 'Stop here', go: 'Continue and delete',
        0: 'This device holds some progress from another account, never sent. To save it, stop here and sign in with that other account. If you continue, it is deleted.',
        1: 'This device holds 1 answer or word from another account, never sent. To save it, stop here and sign in with that other account. If you continue, it is deleted.',
        4: 'This device holds 4 answers or words from another account, never sent. To save them, stop here and sign in with that other account. If you continue, they are deleted.' }
    };
    const OUT = {
      fr: { title: 'Tout n’est pas encore envoyé', stay: 'Rester connecté', go: 'Me déconnecter et effacer',
        0: 'Une partie de ta progression n’est pas encore dans ton compte. Reste connecté et retrouve le réseau pour l’envoyer. Si tu te déconnectes maintenant, elle est effacée.',
        1: '1 réponse ou mot n’est pas encore dans ton compte. Reste connecté et retrouve le réseau pour l’envoyer. Si tu te déconnectes maintenant, elle est effacée.',
        4: '4 réponses ou mots ne sont pas encore dans ton compte. Reste connecté et retrouve le réseau pour les envoyer. Si tu te déconnectes maintenant, ils sont effacés.' },
      en: { title: 'Not everything is sent yet', stay: 'Stay signed in', go: 'Sign out and delete',
        0: 'Some of your progress is not in your account yet. Stay signed in and get back online to send it. If you sign out now, it is deleted.',
        1: '1 answer or word is not in your account yet. Stay signed in and get back online to send it. If you sign out now, it is deleted.',
        4: '4 answers or words are not in your account yet. Stay signed in and get back online to send them. If you sign out now, they are deleted.' }
    };
    /* La question seule : l'écran compte, son titre, la phrase et les deux boutons ; ni barre, ni onglets, ni feuille. */
    const alone = (lang, Q, n, a, b) => [NL.tables[lang].accEyebrow, Q[lang].title, Q[lang][n], Q[lang][a], Q[lang][b]].join(' ');
    const shown = () => text(B.app.innerHTML);
    const keep = { status: NL.sync.status, signOut: NL.sync.signOut }, was = NL.lang.current();
    const status = (held, state) => () => ({ enabled: true, state: state || 'idle', user: { id: 'u', email: 'b@example.be' }, pending: 0, lastSync: null, lastError: null, held });
    for (const lang of ['fr', 'en']) {
      NL.state.setMeta({ displayLang: lang }); NL.lang.apply();
      fresh(); NL.ui.go('vandaag');
      for (const n of [0, 1, 4]) {
        NL.sync.status = status({ n });
        NL.ui.render();
        ok(NL.ui.route === 'compte' && shown() === alone(lang, HELD, n, 'stop', 'go'), lang + ', ' + n + ' never sent: the screen shows « ' + shown() + ' » on ' + NL.ui.route + ', not the question alone');
      }
      /* Retenu, rien d'autre ne se montre : un écran demandé, un bouton, une feuille, Précédent. */
      const four = alone(lang, HELD, 4, 'stop', 'go');
      NL.ui.go('vandaag');
      ok(NL.ui.route === 'compte' && shown() === four, lang + ', held: go(\'vandaag\') shows « ' + shown().slice(0, 90) + ' » on ' + NL.ui.route);
      B.tap({ go: 'leerpad' });
      ok(NL.ui.route === 'compte' && shown() === four, lang + ', held: a button led to ' + NL.ui.route + ': « ' + shown().slice(0, 90) + ' »');
      NL.ui.openSheet('instellingen');
      ok(B.app.innerHTML.indexOf('sheet-card') < 0 && shown() === four, lang + ', held: the settings opened over the question');
      B.ctx.location.hash = '#leerpad';
      B.listeners.hashchange.forEach(f => f());
      ok(NL.ui.route === 'compte' && shown() === four, lang + ', held: Back led to ' + NL.ui.route + ': « ' + shown().slice(0, 90) + ' »');
      /* Se déconnecter avec ce qui n'est pas parti : l'écran compte demande ; rester revient au compte, effacer le demande à la
         synchro (signOut(true)). */
      for (const n of [0, 1, 4]) {
        const calls = [];
        NL.sync.status = status(null, 'offline');
        NL.sync.signOut = f => { calls.push(f === true); return Promise.resolve({ held: f === true ? null : { n } }); };
        NL.ui.go('compte');
        B.tap({ act: 'signout' }); await settle();
        ok(shown() === alone(lang, OUT, n, 'stay', 'go'), lang + ', signing out with ' + n + ' unsent: the screen shows « ' + shown() + ' »');
        B.tap({ act: 'out-stay' }); await settle();
        ok(shown().indexOf(NL.t.accSignedIn) >= 0 && shown().indexOf(OUT[lang].title) < 0, lang + ', ' + n + ': « ' + OUT[lang].stay + ' » did not go back to the account: « ' + shown() + ' »');
        B.tap({ act: 'signout' }); await settle();
        B.tap({ act: 'out-go' }); await settle();
        ok(calls.join() === 'false,false,true' && shown().indexOf(OUT[lang].title) < 0,
          lang + ', ' + n + ': « ' + OUT[lang].go + ' » asked the sync ' + JSON.stringify(calls) + ' (true: to delete), and the screen shows « ' + shown().slice(0, 90) + ' »');
      }
      Object.assign(NL.sync, keep);
    }
    /* La langue changée juste avant (en pleine séance, elle attendait) : la question se pose dans celle-ci, sans l'avis. */
    NL.sync.status = status({ n: 4 });
    NL.lang.set('fr');
    NL.ui.render();
    ok(NL.lang.current() === 'fr' && shown() === alone('fr', HELD, 4, 'stop', 'go'), 'held, the language changed to fr: the screen shows « ' + shown().slice(0, 120) + ' »');
    /* Son avis ne se perd pas : un go() pendant la question ne l'efface pas, et il se dit sur le premier écran après elle, une
       fois (ADR 0009). */
    const notice = () => B.app.innerHTML.indexOf('class="notice"') >= 0;
    NL.ui.go('leerpad');
    ok(shown() === alone('fr', HELD, 4, 'stop', 'go'), 'held, the language changed to fr: after go(), the screen shows « ' + shown().slice(0, 120) + ' »');
    Object.assign(NL.sync, keep);
    NL.ui.go('vandaag');
    ok(NL.ui.route === 'vandaag' && notice() && NL.t.next === NL.tables.fr.next,
      'the question over, the language switched while it was asked is not told on the first screen after it: ' + (notice() ? 'a notice' : 'no notice') + ' on ' + NL.ui.route);
    NL.ui.go('leerpad');
    ok(!notice(), 'the language switched while the question was asked is told on a second screen too');
    /* Le premier écran d'après est une conversation, où un avis attend : il se dit à la sortie. */
    NL.sync.status = status({ n: 4 });
    NL.lang.set('en'); NL.ui.render();
    Object.assign(NL.sync, keep);
    NL.ui.go('scenario', NL.content.scenarios[0].id);
    ok(!notice(), 'the language switched while the question was asked is told in a conversation');
    NL.ui.go('praten');
    ok(notice(), 'the language switched while the question was asked, a conversation opened after it: the notice is lost');
    NL.ui.go('leerpad');
    ok(!notice(), 'the language switched while the question was asked, a conversation opened after it: told on a second screen too');
    NL.state.setMeta({ displayLang: was }); NL.lang.apply();
    fresh(); NL.ui.go('vandaag');

    /* La question de la déconnexion, quittée par Précédent, puis l'écran compte rouvert : le compte connecté, pas la question
       d'avant et son vieux compte. */
    NL.sync.status = status(null, 'offline');
    NL.sync.signOut = () => Promise.resolve({ held: { n: 2 } });
    NL.ui.go('compte');
    B.tap({ act: 'signout' }); await settle();
    ok(shown().indexOf(NL.t.accOutTitle) >= 0, 'the fixture is wrong: signing out with 2 unsent did not ask');
    B.ctx.location.hash = '#vandaag';
    B.listeners.hashchange.forEach(f => f());
    NL.ui.go('compte');
    ok(shown().indexOf(NL.t.accSignedIn) >= 0 && shown().indexOf(NL.t.accOutTitle) < 0,
      'the sign-out question, left by Back, is drawn again when the account screen opens again: « ' + shown().slice(0, 90) + ' »');
    Object.assign(NL.sync, keep);

    /* Pendant que la synchro répond, rien ne se touche deux fois : « Se déconnecter », puis les deux réponses de chaque question,
       sont éteints ; la réponse venue, l'écran suivant paraît. */
    const off = act => / disabled/.test((B.app.innerHTML.match(new RegExp('<button[^>]*data-act="' + act + '"[^>]*>')) || [''])[0]);
    const later = () => { const w = {}; w.p = new Promise(r => { w.done = r; }); return w; };
    const keepQ = { leave: NL.sync.leave, confirmHeld: NL.sync.confirmHeld };
    let w = later();
    NL.sync.status = status(null, 'offline');
    NL.sync.signOut = () => w.p;
    NL.ui.go('compte');
    B.tap({ act: 'signout' }); await settle();
    ok(off('signout'), '« ' + NL.t.accSignOut + ' » can be tapped again while the sync answers');
    w.done({ held: { n: 4 } }); await settle();
    ok(shown().indexOf(NL.t.accOutTitle) >= 0 && !off('out-stay') && !off('out-go'), 'the sign-out question did not come, or its buttons stayed off: « ' + shown().slice(0, 90) + ' »');
    w = later();
    B.tap({ act: 'out-go' }); await settle();
    ok(off('out-stay') && off('out-go'), 'the sign-out question can be answered again while the sync answers');
    w.done({ held: null }); await settle();
    ok(shown().indexOf(NL.t.accOutTitle) < 0, 'the sign-out question stayed after its answer: « ' + shown().slice(0, 90) + ' »');
    for (const [act, fn] of [['held-stop', 'leave'], ['held-go', 'confirmHeld']]) {
      w = later();
      NL.sync.status = status({ n: 4 });
      NL.sync[fn] = () => w.p;
      NL.ui.go('vandaag');
      B.tap({ act }); await settle();
      ok(off('held-stop') && off('held-go'), '« ' + act + ' »: the question can be answered again while the sync answers');
      NL.sync.status = status(null);
      w.done(); await settle();
      ok(shown().indexOf(NL.t.accHeldTitle) < 0 && !off('held-stop'), '« ' + act + ' »: the question stayed after its answer: « ' + shown().slice(0, 90) + ' »');
    }
    Object.assign(NL.sync, keep, keepQ);

    /* La question arrive en pleine conversation : la voix se tait. */
    const voice = { stop: NL.speech.stop, abort: NL.speech.abort }, hushed = [];
    fresh(); NL.ui.go('scenario', NL.content.scenarios[0].id);
    NL.speech.stop = () => { hushed.push('stop'); }; NL.speech.abort = () => { hushed.push('abort'); };
    NL.sync.status = status({ n: 4 });
    NL.ui.render();
    Object.assign(NL.speech, voice);
    ok(NL.ui.route === 'compte' && hushed.indexOf('stop') >= 0 && hushed.indexOf('abort') >= 0,
      'the question came over a conversation, and the voice was told ' + JSON.stringify(hushed) + ', not to stop and abort');
    Object.assign(NL.sync, keep);
    fresh(); NL.ui.go('vandaag');

    /* La question arrive en pleine conversation et en pleine série : l'une et l'autre sont abandonnées, même quittées plus tôt,
       et le compte suivant ne les reprend pas, ni n'en reçoit l'XP. Rouverte, la conversation part du début ; « Écouter » montre
       son menu. La réplique que la série allait jouer ne part pas. */
    const G = await heldPage(), GN = G.NL, run = () => { while (G.waiting()) G.tick(); };
    const gKeep = GN.sync.status, gHeld = () => Object.assign(gKeep(), { user: { id: 'u', email: 'b@example.be' }, held: { n: 4 } });
    const bubbles = () => (G.app.innerHTML.match(/class="bub /g) || []).length;
    const talk = GN.content.scenarios[0].id;
    const gSay = GN.speech.say, lines = [];
    GN.speech.say = x => { lines.push(x); };
    GN.ui.go('scenario', talk); run();
    GN.speech.say = gSay;
    ok(lines.length === 1, 'a conversation opened with no question in the way says ' + lines.length + ' line(s), not its first one');
    const start = bubbles();
    for (let k = 0; k < 2; k++) {
      if (G.app.innerHTML.indexOf('data-choice=') >= 0) { G.tap({ choice: '0' }); run(); G.tap({ self: '1' }); run(); }
      while (G.app.innerHTML.indexOf('data-step="next"') >= 0) { G.tap({ step: 'next' }); run(); }
    }
    const moved = bubbles();
    ok(moved > start, 'the fixture is wrong: the conversation did not move (' + start + ' then ' + moved + ' bubble(s))');
    GN.ui.go('luisteren'); run();
    G.tap({ act: 'begrijpen' });
    G.tap({ opt: '0' }); G.tap({ act: 'next' });          // une réponse ; la réplique suivante part au tour d'après
    ok(GN.screens.luisteren.full(), 'the fixture is wrong: no listening series in progress');
    GN.sync.status = gHeld;
    GN.ui.render(); run();
    GN.sync.status = gKeep;
    GN.ui.go('scenario', talk); run();
    ok(bubbles() === start, 'a conversation in progress when the question came resumes after it, at ' + bubbles() + ' bubble(s), not ' + start + ' (its start)');
    GN.ui.go('luisteren'); run();
    ok(!GN.screens.luisteren.full() && G.app.innerHTML.indexOf('data-act="begrijpen"') >= 0, 'a listening series in progress when the question came resumes after it');

    /* Sur le faux serveur. Une séance en cours, hors ligne, quand un second compte arrive (une connexion faite dans un autre
       onglet) : elle est abandonnée, ses réponses déjà comptées, et la question paraît seule. Rechargée sur une conversation,
       la page la montre encore. */
    const srv = fakeSupabase();
    const page = (store, extra) => {
      const dev = { store };
      const P = browser.open(Object.assign({ root: ROOT, seed: browser.SEED, byId: 'stub', timers: 'held', store,
        config: { supabaseUrl: 'https://example.supabase.co', supabaseAnonKey: 'anon' }, supabase: srv.fakeLib(dev) }, extra));
      P.dev = dev;
      return P;
    };
    const ready = async P => { await settle(); while (P.waiting()) P.tick(); await settle(); };
    const held = (T, n) => [T.accEyebrow, T.accHeldTitle, typeof T.accHeldBody === 'function' ? T.accHeldBody(n) : T.accHeldBody, T.accHeldStop, T.accHeldGo].join(' ');
    const L = page({});
    await ready(L);
    await L.NL.sync.verifyCode('held-first@example.be', '123456');
    dueReviews(L.NL, 6, Date.now());
    await L.NL.sync.flush();
    L.ctx.navigator.onLine = false;
    (L.listeners.offline || []).forEach(f => f());
    const LS = L.NL.screens.sessie, ans = require('./lib/answer')(L);
    ok(LS.begin('vandaag'), 'the fixture is wrong: no session to start');
    L.NL.ui.go('sessie');
    ans.wrong(); ans.next(); ans.wrong(); ans.next();
    const unsent = L.NL.sync.unsent ? L.NL.sync.unsent().n : 0, had = L.NL.state.seenCount();
    ok(LS.active() && unsent > 0 && had >= 6, 'the fixture is wrong: no lesson in progress with answers unsent (' + unsent + ', ' + had + ' record(s))');
    L.dev.client.auth.verifyOtp({ email: 'held-second@example.be', token: '123456', type: 'email' });
    await settle(); await settle();
    const lt = () => text(L.app.innerHTML);
    ok(L.NL.ui.route === 'compte' && !LS.active() && L.app.innerHTML.indexOf('sheet-card') < 0 && lt() === held(L.NL.t, unsent),
      'an account arriving in the middle of a lesson: the lesson is ' + (LS.active() ? 'still on' : 'given up') + ', and the screen shows « ' + lt().slice(0, 120) + ' » on ' + L.NL.ui.route);
    L.NL.ui.go('vandaag');
    ok(L.NL.ui.route === 'compte' && lt() === held(L.NL.t, unsent), 'held on the server: go(\'vandaag\') shows « ' + lt().slice(0, 90) + ' »');
    while (L.waiting()) L.tick();               // la copie locale s'écrit en différé
    const R = page(JSON.parse(JSON.stringify(L.dev.store)), { location: { hash: '#scenario/' + L.NL.content.scenarios[0].id } });
    const spoke = [], rSay = R.NL.speech.say;
    R.NL.speech.say = x => { spoke.push(x); };
    await ready(R);
    R.NL.speech.say = rSay;
    const rt = () => text(R.app.innerHTML);
    ok(R.NL.ui.route === 'compte' && rt() === held(R.NL.t, unsent), 'reloaded on a conversation while held: the screen shows « ' + rt().slice(0, 120) + ' » on ' + R.NL.ui.route);
    /* Le démarrage a dessiné la conversation avant que la session arrive : sa première réplique était en route, et se tait. */
    ok(!spoke.length, 'reloaded on a conversation while held: the question is up, and the page says ' + JSON.stringify(spoke));
    /* L'avis d'un changement de langue se dit sur un seul écran (ADR 0009), où que la question tombe. tells : les écrans où
       il est une fois le tour fini, de la fin de la question à trois écrans plus loin. */
    const again = () => JSON.parse(JSON.stringify(L.dev.store));
    const told = P => text(P.app.innerHTML).indexOf(text(P.NL.t.langNotice)) >= 0;
    const turn = async P => { for (let k = 0; k < 3; k++) await ready(P); };
    const french = async P => { P.NL.lang.set('fr'); P.NL.ui.render(); await turn(P); };
    const tells = async P => {
      const on = [];
      const see = () => { if (told(P)) on.push(P.NL.ui.route); };
      see();
      for (const to of ['vandaag', 'leerpad', 'meer']) { P.NL.ui.go(to); await turn(P); see(); }
      return on.join();
    };
    /* Changée pendant la question, qui finit par une autre page qui se déconnecte, ou par « Arrêter ici » : l'écran compte le
       dit, et lui seul. */
    for (const [how, end] of [['another page signs out', P => { P.dev.client.auth.signOut(); }], ['« ' + L.NL.t.accHeldStop + ' »', P => { P.tap({ act: 'held-stop' }); }]]) {
      const P = page(again());
      await turn(P);
      ok(!!P.NL.sync.status().held, 'the fixture is wrong: the reloaded page is not held (' + how + ')');
      await french(P);
      ok(!told(P), 'the language switched while held: its notice is on the question');
      end(P); await turn(P);
      const on = await tells(P);
      ok(!P.NL.sync.user && on === 'compte', 'the language switched while held, then ' + how + ': told on « ' + on + ' », not on the account screen alone');
    }
    /* « Continuer et effacer » : l'écran compte n'est qu'un passage le temps de la synchronisation, et l'app va seule à l'accueil,
       qui le dit, et lui seul. Le serveur répond en plusieurs tours, comme un vrai ; il tombe, ou le réseau : pareil. */
    const slowly = P => {
      const c = P.dev.client, from = c.from;
      const later = async () => { for (let k = 0; k < 3; k++) await settle(); };
      c.from = table => {
        const q = from(table), then = q.then, upsert = q.upsert;
        q.then = (res, rej) => later().then(() => new Promise((a, z) => { then(a, z); })).then(res, rej);
        q.upsert = (rows, o) => later().then(() => upsert(rows, o));
        return q;
      };
    };
    for (const how of ['the server answers', 'the server is down', 'the device is offline']) {
      const P = page(again());
      await turn(P);
      await french(P);
      ok(!!P.NL.sync.status().held && !told(P), 'the fixture is wrong: not held, or the notice is on the question (' + how + ')');
      slowly(P);
      srv.server.down = how !== 'the server answers';
      if (how === 'the device is offline') { P.ctx.navigator.onLine = false; (P.listeners.offline || []).forEach(f => f()); }
      P.tap({ act: 'held-go' });
      let passing = 0, early = 0;
      for (let k = 0; k < 200 && P.NL.ui.route === 'compte'; k++) {
        await ready(P);
        if (P.NL.ui.route === 'compte' && !P.NL.sync.status().held) { passing++; if (told(P)) early++; }
      }
      srv.server.down = false;
      await turn(P);
      ok(passing > (how === 'the server answers' ? 1 : 0) && P.NL.ui.route === 'vandaag', 'the fixture is wrong: ' + passing + ' turn(s) on the account screen, then ' + P.NL.ui.route + ' (' + how + ')');
      const on = await tells(P);
      ok(!early && on === 'vandaag', 'the language switched while held, then « ' + P.NL.t.accHeldGo + ' », ' + how + ': told on the account screen for ' + early +
        ' turn(s) of the synchronisation, then on « ' + on + ' », not on Today alone');
    }
    /* Sans question, l'écran compte de quelqu'un de connecté le dit tout de suite : rien n'y attend. */
    {
      const P = page({});
      await ready(P);
      await P.NL.sync.verifyCode('notice-plain@example.be', '123456'); await turn(P);
      P.NL.ui.go('compte'); await turn(P);
      await french(P);
      const on = await tells(P);
      ok(!!P.NL.sync.user && on === 'compte', 'the language switched on the account screen, signed in and no question asked: told on « ' + on + ' », not there alone');
    }
    /* Lu avant la question, sur l'accueil ou sur l'écran compte : il ne revient pas après elle. */
    for (const from of ['vandaag', 'compte']) {
      const st = again();
      delete st['sb-session'];
      const P = page(st);
      await turn(P);
      P.NL.ui.go(from); await turn(P);
      await french(P);
      ok(told(P) && P.NL.ui.route === from, 'the fixture is wrong: the language switched on ' + from + ' is not told there');
      await P.NL.sync.verifyCode('held-second@example.be', '123456'); await turn(P);
      ok(!!P.NL.sync.status().held, 'the fixture is wrong: the second account did not find the question');
      P.tap({ act: 'held-stop' }); await turn(P);
      const on = await tells(P);
      ok(on === '', 'a language notice read on ' + from + ' before the question is told again after it, on « ' + on + ' »');
    }
    /* « Arrêter ici » : personne n'est plus connecté ici, et l'appareil garde tout. « Continuer et effacer » : vidé, à l'accueil. */
    const owner = L.dev.store['vlaams/owner'];
    R.tap({ act: 'held-stop' }); await settle(); await ready(R);
    ok(!R.NL.sync.user && R.NL.ui.route === 'compte' && rt().indexOf(R.NL.t.accTitle) >= 0 && R.NL.state.seenCount() === had && R.store['vlaams/owner'] === owner,
      '« ' + R.NL.t.accHeldStop + ' »: ' + (R.NL.sync.user ? 'still signed in' : 'signed out') + ' on ' + R.NL.ui.route + ', ' + R.NL.state.seenCount() + ' record(s) kept, the screen « ' + rt().slice(0, 60) + ' »');
    L.tap({ act: 'held-go' }); await settle(); await ready(L);
    ok(L.NL.sync.user && !L.NL.sync.status().held && L.NL.ui.route === 'vandaag' && L.NL.state.seenCount() === 0 && L.dev.store['vlaams/owner'] === L.NL.sync.user.id,
      '« ' + L.NL.t.accHeldGo + ' »: held ' + JSON.stringify(L.NL.sync.status().held) + ', on ' + L.NL.ui.route + ', ' + L.NL.state.seenCount() + ' record(s) left');
    /* Se déconnecter hors ligne, quatre réponses pas encore envoyées : la question ; « Me déconnecter et effacer » efface. */
    const O = page({});
    await ready(O);
    await O.NL.sync.verifyCode('out-first@example.be', '123456');
    O.ctx.navigator.onLine = false;
    (O.listeners.offline || []).forEach(f => f());
    O.NL.content.allItems().slice(0, 4).forEach(it => O.NL.srs.grade(it, true, { ex: 'type' }));
    O.NL.ui.go('compte');
    O.tap({ act: 'signout' }); await settle(); await settle();
    const ot = () => text(O.app.innerHTML), T = O.NL.t;
    ok(!!O.NL.sync.user && ot() === [T.accEyebrow, T.accOutTitle, typeof T.accOutBody === 'function' ? T.accOutBody(4) : T.accOutBody, T.accOutStay, T.accOutGo].join(' '),
      'signing out offline with 4 answers unsent: ' + (O.NL.sync.user ? 'signed in' : 'signed out') + ', the screen « ' + ot().slice(0, 120) + ' »');
    O.tap({ act: 'out-go' }); await settle(); await settle();
    ok(!O.NL.sync.user && O.NL.state.seenCount() === 0 && ot().indexOf(T.accTitle) >= 0,
      '« ' + T.accOutGo + ' »: ' + (O.NL.sync.user ? 'still signed in' : 'signed out') + ', ' + O.NL.state.seenCount() + ' record(s) left, the screen « ' + ot().slice(0, 60) + ' »');
    console.log('  ' + ['fr', 'en'].length + ' langues, à 0, 1 et 4 : la question seule, que l’on aille ailleurs, touche, ouvre une feuille, revienne, recharge, ou qu’un compte arrive en pleine séance');
  }

  /* ------------------------------------------------------------------ */
  console.log('\nIMPORTER UNE SAUVEGARDE — la question d’abord (#217)');
  {
    /* Les textes du plan, tels quels. body(d) : d, le jour ; sans lui, la sauvegarde n'en a pas. */
    const ASK = {
      fr: { title: 'Remplacer ta progression ?', yes: 'Oui, remplacer', no: 'Annuler',
        body: d => (d ? 'La sauvegarde du ' + d : 'Cette sauvegarde') + ' remplace la progression, les réglages et tes mots sur cet appareil. C’est définitif.',
        account: 'Elle remplace aussi la progression de ton compte, sur tous tes appareils. Ton meilleur score et les mots déjà dans ton compte restent.',
        unsent: 'Les mots que tu as ajoutés ici ne sont pas encore envoyés : ils seront perdus.',
        old: 'Elle vient de l’ancien moteur : la progression repart de zéro.',
        first: '1er janvier 2027', day: '24 décembre 2026', past: '3 mars 2026' },
      en: { title: 'Replace your progress?', yes: 'Yes, replace', no: 'Cancel',
        body: d => (d ? 'The backup of ' + d : 'This backup') + ' replaces the progress, the settings and your words on this device. This is final.',
        account: 'It also replaces the progress in your account, on all your devices. Your best score and the words already in your account stay.',
        unsent: 'The words you added here are not sent yet: they will be lost.',
        old: 'It comes from the old engine: progress starts again from zero.',
        first: '1 January 2027', day: '24 December 2026', past: '3 March 2026' }
    };
    const was = NL.lang.current(), stub = { account: NL.sync.account, unsentWords: NL.sync.unsentWords };
    const noon = (y, m, d) => new Date(y, m, d, 12).getTime();
    /* La feuille ouverte, sans le toast qui la suit. */
    const sheetText = () => {
      const h = B.app.innerHTML.replace(/<div class="toast">[^]*$/, ''), k = h.indexOf('<div class="sheet-card"');
      return k < 0 ? '' : text(h.slice(k));
    };
    /* Le dernier toast posé : sur cette page, les minuteurs finissent aussitôt et l'ôtent. */
    const pose = B.app.insertAdjacentHTML;
    let toastHtml = '';
    B.app.insertAdjacentHTML = (where, h) => { if (h) toastHtml = h; pose(where, h); };
    const toasted = s => { const is = text(toastHtml) === s; toastHtml = ''; return is; };
    const mine = all.slice(0, 3), theirs = all.slice(10, 12);
    const holds = () => NL.state.allRecs().map(r => r.id).sort().join();
    const idsOf = list => list.map(it => it.id).sort().join();
    const words = () => NL.state.customs().map(c => c.id).join();
    const state = () => JSON.stringify(NL.state.exportAll(), (k, v) => (k === 'at' ? 0 : v));
    /* La sauvegarde de deux éléments, 77 XP, un thème et un mot, faite par l'app. */
    fresh(); theirs.forEach(it => put(it, 3, T0 + DAY));
    NL.state.setMeta({ xp: 77, theme: 'dark' });
    NL.state.addCustom({ id: 'x-saved', nl: 'de bewaring', fr: 'la garde' });
    const saved = JSON.parse(JSON.stringify(NL.state.exportAll()));
    const backup = at => {
      const d = JSON.parse(JSON.stringify(saved));
      if (at === undefined) delete d.at; else d.at = at;
      delete d.meta.displayLang;
      return d;
    };
    const plain = JSON.stringify(backup(noon(2026, 11, 24)));
    /* Les deux chemins, depuis les réglages : collée, ou lue d'un fichier choisi. */
    const ways = {
      paste(raw) {
        NL.ui.openSheet('instellingen'); B.tap({ act: 'paste-show' });
        B.fields['backup-in'] = raw; B.tap({ act: 'paste-backup' });
      },
      file(raw) {
        B.picked['import-file'] = [{ text: raw }];
        NL.ui.openSheet('instellingen'); B.tap({ import: '1' });
        delete B.picked['import-file'];
      }
    };
    const start = lang => {
      fresh(); NL.state.setMeta({ displayLang: lang }); NL.lang.apply(); NL.ui.go('vandaag');
      mine.forEach(it => put(it, 2, T0 + DAY)); NL.state.setMeta({ xp: 5, theme: 'light' });
      NL.state.addCustom({ id: 'x-mine', nl: 'de mijne', fr: 'le mien' });
    };
    const escape = () => B.listeners.keydown.forEach(f => f({ key: 'Escape', target: {}, preventDefault() {} }));
    for (const lang of ['fr', 'en']) {
      const A = ASK[lang], full = (...s) => [A.title, ...s, A.yes, A.no].join(' ');
      for (const way of ['paste', 'file']) {
        const where = lang + ', by ' + way + ': ';
        start(lang);
        const now = state();
        /* Annuler, Échap, un autre écran : la sauvegarde s'en va, « Oui » ne la retrouve pas. */
        for (const [how, leave] of [['Cancel', () => B.tap({ close: '1' })], ['Escape', escape], ['another screen', () => { NL.ui.go('leerpad'); NL.ui.go('vandaag'); }]]) {
          ways[way](plain);
          ok(sheetText() === full(A.body(A.day)), where + 'the sheet says « ' + sheetText() + ' », not « ' + full(A.body(A.day)) + ' »');
          ok(state() === now, where + 'before the answer, the import changed the device: ' + holds());
          leave();
          ok(sheetText() === '', where + how + ' left « ' + sheetText() + ' »');
          B.tap({ act: 'import-yes' });
          ok(state() === now, where + 'after ' + how + ', the device changed: ' + holds());
        }
        ways[way](plain);
        B.tap({ act: 'import-yes' });
        const m = NL.state.meta();
        ok(holds() === idsOf(theirs) && m.xp === 77 && m.theme === 'dark' && words() === 'x-saved',
          where + 'confirmed, the device holds ' + holds() + ', ' + m.xp + ' XP, ' + m.theme + ', ' + words());
        ok(sheetText() === '' && toasted(NL.tables[lang].imported), where + 'confirmed, no toast, or a sheet left: « ' + sheetText() + ' »');
        /* Un mauvais fichier : le toast, pas de question, et la feuille d'où l'on vient reste. */
        for (const bad of ['', '{', 'null', '[]', '{"app":"autre","srs":[]}', '{"app":"vlaams-onderweg"}']) {
          start(lang); const as = state();
          ways[way](bad);
          ok(sheetText() !== '' && sheetText().indexOf(A.title) < 0 && toasted(NL.tables[lang].importFailed) && state() === as,
            where + 'the bad file « ' + bad + ' » shows « ' + sheetText().slice(0, 80) + ' »');
        }
      }
      /* Le jour, dans la langue ; le premier du mois ; une sauvegarde sans date, ou dont la date n'en est pas une. */
      start(lang);
      const shows = (data, ...s) => {
        ways.paste(JSON.stringify(data));
        ok(sheetText() === full(...s), lang + ', dated ' + JSON.stringify(data.at) + ': the sheet says « ' + sheetText() + ' », not « ' + full(...s) + ' »');
      };
      shows(backup(noon(2027, 0, 1)), A.body(A.first));
      shows(backup(undefined), A.body(), A.old);
      shows(backup(0), A.body(), A.old);
      shows(backup('hier'), A.body());
      shows(backup('2026-12-24T12:00:00Z'), A.body());
      shows(backup(1e300), A.body());
      shows(backup(noon(2026, 2, 3)), A.body(A.past), A.old);
      B.tap({ act: 'import-yes' });
      ok(holds() === '' && words() === 'x-saved' && toasted(NL.tables[lang].importedOld), lang + ', from the old engine, confirmed: ' + holds() + ', ' + words() + ', or not its own toast');
      /* Avec un compte, et un mot qui n'a pas pu partir : les quatre phrases, dans l'ordre. */
      start(lang);
      NL.sync.account = () => 'u';
      NL.sync.unsentWords = () => [];
      shows(backup(noon(2026, 11, 24)), A.body(A.day), A.account);
      NL.sync.unsentWords = () => ['x-mine'];
      shows(backup(noon(2026, 2, 3)), A.body(A.past), A.account, A.unsent, A.old);
      /* La langue change pendant la question : elle la suit. */
      const o = ASK[lang === 'fr' ? 'en' : 'fr'];
      NL.lang.set(lang === 'fr' ? 'en' : 'fr'); NL.ui.render();
      ok(sheetText() === [o.title, o.body(o.past), o.account, o.unsent, o.old, o.yes, o.no].join(' '), 'the language changed during the question: « ' + sheetText() + ' »');
      /* Un mot que la feuille n'a pas dit perdu : « Oui » le dit d'abord, puis remplace. */
      NL.lang.set(lang); NL.ui.render();
      NL.sync.unsentWords = () => [];
      ways.paste(plain);
      NL.sync.unsentWords = () => ['x-mine'];
      const as = holds();
      B.tap({ act: 'import-yes' });
      ok(holds() === as && sheetText() === full(A.body(A.day), A.account, A.unsent), lang + ', a word the sheet had not called lost: « ' + sheetText() + ' », ' + holds());
      B.tap({ act: 'import-yes' });
      ok(holds() === idsOf(theirs), lang + ', the loss said, then confirmed: ' + holds());
      Object.assign(NL.sync, stub);
      NL.ui.closeSheet();
    }
    B.app.insertAdjacentHTML = pose;
    NL.state.setMeta({ displayLang: was }); NL.lang.apply();
    fresh(); NL.ui.go('vandaag');
    console.log('  2 langues, collée ou par fichier : rien avant « Oui », rien après Annuler ; les quatre phrases, le jour, et un mauvais fichier sans question');
  }

  /* ------------------------------------------------------------------ */
  console.log('\nLE TOAST — à lire, pas à toucher');
  {
    /* Le toast reste 2,4 s au-dessus de tout, et la feuille des réglages a son « Fermer » juste
       dessous : « Sauvegarde téléchargée », et le toucher suivant tombait sur le toast. Il ne
       contient que du texte : les touchers le traversent. */
    const css = (/(^|[}\s])\.toast\s*\{([^}]*)\}/.exec(require('fs').readFileSync(require('path').join(ROOT, 'styles.css'), 'utf8')) || [])[2] || '';
    ok(/pointer-events:\s*none/.test(css), 'styles.css lets the toast take taps: .toast has no pointer-events:none');
    console.log('  .toast laisse passer les touchers');
  }

  /* ------------------------------------------------------------------ */
  console.log('\nUN MOT LISTÉ DANS DEUX UNITÉS — compté une fois');
  {
    /* Neuf mots et phrases sont listés dans deux unités : le second listage est un alias du
       premier. Un compte qui les a appris avant les alias a des fiches et des réponses sous
       les deux ids ; ce que la personne voit compte le mot une fois, dans l'unité qui
       l'enseigne d'abord. */
    const ALIASES = { 'werkbasis:p0': 'ikengij:p4', 'weekend:p9': 'tijd:p6', 'dedag:w4': 'bakker:w22',
      'weekend:w16': 'thuis:w24', 'werkbasis:w1': 'familie:w13', 'dedag:w2': 'onderweg:w13',
      'dokter:w15': 'werkbasis:w20', 'dedag:w7': 'werkbasis:w25', 'weekend:w17': 'dedag:w13' };
    fresh();
    /* « meenemen » : unité 4 (bakker:w22), puis unité 9 (dedag:w4). Dit à voix haute et raté
       sous ses deux ids. */
    ['bakker:w22', 'dedag:w4'].forEach(id => {
      NL.srs.seed({ id, kind: 'word' }, 3);
      const r = NL.state.rec(id); r.said = true; r.due = T0 + 5 * DAY; NL.state.setRec(r);
      NL.state.logReview({ id, t: T0 - DAY, ok: false, stage: 3, kind: 'word', ex: 'type' });
    });
    const c = NL.srs.counts();
    ok(c.seen === 1 && c.said === 1, 'one word recorded under its two listings counts ' + c.seen + ' seen and ' + c.said + ' said, not 1 and 1');
    const more = NL.screens.meer.render();
    const strip = (more.match(/<div class="mini-stats">[\s\S]*?<\/div>/) || [''])[0];
    const spoken = strip.match(new RegExp('<b>([0-9]+)</b> ' + t.statSpoken + '<'));
    ok(!!spoken && +spoken[1] === 1, 'the Plus strip gives ' + (spoken ? spoken[1] : 'nothing') + ' « ' + t.statSpoken + ' » for one word said under its two listings');
    const miss = NL.srs.mistakes();
    ok(miss.length === 1 && miss[0].item.id === 'bakker:w22' && miss[0].wrong === 2,
      'one word missed under its two listings is listed as ' + miss.map(x => x.item.id + ' ×' + x.wrong).join(', ') + ', not once as bakker:w22 ×2');
    ok(text(more).indexOf(t.missTile(1)) >= 0, 'the Plus screen does not say « ' + t.missTile(1) + ' »');
    NL.screens.woorden.click({ dataset: { f: 'zwak' } }, { act: 'filter' });
    const rows = (NL.screens.woorden.render().match(/class="vrow"/g) || []).length;
    NL.screens.woorden.click({ dataset: { f: 'alles' } }, { act: 'filter' });
    ok(rows === 1, 'the fragile filter lists ' + rows + ' rows for one word missed under its two listings');
    /* Le parcours : chaque carte compte ce que son unité enseigne d'abord, et l'en-tête le
       cours sans ses alias. */
    const path = NL.screens.leerpad.render();
    const cards = path.split('<section class="unit-card').slice(1).map(text);
    let listed = 0;
    units.forEach((u, i) => {
      const own = (u.words || []).length + (u.phrases || []).length + NL.content.itemsOf(u.id).filter(it => it.kind === 'pattern').length;
      listed += own;
      const want = t.unitCounts(u.id === 'bakker' ? 1 : 0, 0, own - Object.keys(ALIASES).filter(id => id.split(':')[0] === u.id).length);
      ok((cards[i] || '').indexOf(want) >= 0, 'the card of unit ' + u.id + ' does not say « ' + want + ' »');
    });
    const course = t.courseCounts(1, 0, listed - Object.keys(ALIASES).length);
    ok(text(path).indexOf(course) >= 0, 'the course header does not say « ' + course + ' »');
    const head = text((path.match(/<p class="muted small">[^<]*<\/p>/) || [''])[0]);
    console.log('  « meenemen » sous deux ids : ' + c.said + ' dit, ' + miss.length + ' raté, ' + rows + ' ligne « fragile » ; parcours : « ' + head + ' »');
  }

  /* ------------------------------------------------------------------ */
  console.log('\nLEZEN — un texte par unité, ouvert quand la frontière a passé son unité (D36, D38)');
  {
    /* Trois textes posés dans la table pour l'essai : celui de l'unité 1, de l'unité 2 et de la dernière.
       La table du cours peut être vide (avant le genre texts) : l'écran se lit sur ceux-ci. */
    const tb = NL.content.unitTexts, keep = Object.assign({}, tb), last = units[units.length - 1];
    const S1 = require('./lib/texts').sample(units[0].id);
    Object.keys(tb).forEach(k => delete tb[k]);
    [units[0], units[1], last].forEach(u => { tb[u.id] = [S1, { nl: 'Dank u wel!', fr: 'Merci beaucoup !', en: 'Thank you very much!', words: ['overleven:w5', 'overleven:w5', 'overleven:w5'] }]; });
    const list = () => text(NL.screens.lezen.render());
    fresh();
    ok(NL.tables.fr.readOpen(0) === '0 texte ouvert', 'French: zero texts open is singular, not « ' + NL.tables.fr.readOpen(0) + ' »');
    ok(list().indexOf(t.readOpen(0)) >= 0, 'a blank account does not say « ' + t.readOpen(0) + ' »: ' + list().slice(0, 120));
    ok(list().indexOf(t.readLocked(2)) >= 0 && list().indexOf(t.readLockedLast(units.length)) >= 0, 'a locked text does not say which unit opens it: ' + list());
    ok(NL.screens.lezen.render().indexOf('data-unit=') < 0, 'a locked text can be opened');
    ok(text(NL.screens.lezen.render(units[0].id)).indexOf(t.readAll) < 0, 'the text of unit 1 opens on a blank account');
    /* Unité 1 acquise : son texte s'ouvre, celui de l'unité 2 attend. */
    NL.content.itemsOf(units[0].id).forEach(it => put(it, 6, T0 + 30 * DAY)); NL.content.refresh();
    ok(NL.content.textOpen(units[0].id) && !NL.content.textOpen(units[1].id), 'with unit 1 done, the text of unit 1 is not alone open');
    ok(list().indexOf(t.readOpen(1)) >= 0, 'with unit 1 done, the list does not say « ' + t.readOpen(1) + ' »');
    /* Le seul compte est « N textes ouverts » (D38) : une tuile ouverte ne compte pas ses mots. */
    ok(!/\d+ (mots|words)\b/.test(list()), 'an open tile counts its words (D38: the only count is « N texts open »): ' + list());
    ok(['fr', 'en'].every(l => !ownKey(NL.tables[l], 'readWords')), 'readWords is still in the tables, and no screen reads it');
    read('lezen', NL.screens.lezen.render(), 'un texte ouvert');
    NL.ui.go('lezen', units[0].id);
    const view = () => B.app.innerHTML;
    read('lezen/' + units[0].id, view(), 'texte');
    ok(/nav-btn on" data-go="meer"/.test(view()), 'on a text, the Meer tab is not the one lit');
    ok(view().indexOf('aria-pressed="false"') >= 0 && view().indexOf('aria-expanded="false"') >= 0, 'a word or translation tap has no state for assistive tech');
    ok(require('./lib/langs').joined(view()).indexOf(NL.content.texts()[0].sentences[0].nl) >= 0, 'the text does not show its Dutch, filled: ' + text(view()));
    ok(/\{naam\}/.test(view()) === false, 'the text shows a token unfilled');
    ok((view().match(/data-act="word"/g) || []).length === 7, 'the text does not offer each of its 7 words to tap');
    ok(view().indexOf('data-say=') >= 0, 'with a Flemish voice, a sentence has no read-aloud button');
    /* Sans voix néerlandaise, pas de bouton (D38) : la voix trouvée est française, ou il n'y en a pas. */
    const vi = NL.speech.voiceInfo;
    ['none', 'unknown'].forEach(q => {
      NL.speech.voiceInfo = () => Object.assign({}, vi(), { quality: q });
      ok(NL.screens.lezen.render(units[0].id).indexOf('data-say=') < 0, 'with voice quality « ' + q + ' », a sentence still has a read-aloud button');
    });
    NL.speech.voiceInfo = vi;
    /* Lire n'écrit rien (D37) : toucher un mot, une traduction ou le haut-parleur ne passe par aucune
       écriture de NL.state et laisse le stockage tel quel. */
    const writes = [], stored = JSON.stringify(B.store);
    let watch = true;
    NL.state.onWrite(type => { if (watch) writes.push(type); });
    /* Un mot touché montre son sens dans la langue d'affichage ; touché encore, il se replie. */
    const tap = d => { B.tap(d); return true; };
    ok(view().indexOf('data-act="word" data-s="0" data-w="0"') >= 0, 'the first word has no button');
    tap({ act: 'word', s: '0', w: '0' });
    ok(text(view()).indexOf(NL.gloss.of(NL.content.byId('overleven:w0'))) >= 0, 'a tapped word does not show its meaning « ' + NL.gloss.of(NL.content.byId('overleven:w0')) + ' »');
    tap({ act: 'word', s: '0', w: '0' });
    ok(view().indexOf('lz-gloss') < 0, 'a word tapped twice keeps its meaning open');
    const tr = NL.gloss.of(NL.content.texts()[0].sentences[0]);
    ok(text(view()).indexOf(tr) < 0 && tap({ act: 'tr', s: '0' }) && text(view()).indexOf(tr) >= 0, 'the translation « ' + tr + ' » is not behind a tap');
    ok(text(view()).indexOf(t.readHide) >= 0, 'an open translation does not offer to hide it');
    /* Le haut-parleur d'une phrase la fait lire, sans rien écrire non plus. */
    const heard = B.spoken.length;
    tap({ say: NL.content.texts()[0].sentences[0].nl });
    ok(B.spoken.length === heard + 1, 'the speaker of a sentence does not read it aloud: ' + JSON.stringify(B.spoken.slice(heard)));
    watch = false;
    ok(writes.length === 0 && JSON.stringify(B.store) === stored, 'tapping a word, a translation or the speaker writes (D37): ' + JSON.stringify(writes));
    /* Un mot se touche du doigt, et le mot touché se lit dans les deux thèmes : pas de blanc sur --groen. */
    const css = require('fs').readFileSync(require('path').join(ROOT, 'styles.css'), 'utf8');
    const rule = sel => (new RegExp('(^|[}\\s])' + sel.replace(/\./g, '\\.') + '\\s*\\{([^}]*)\\}').exec(css) || [])[2] || '';
    ok(/padding:\s*[2-9]px\s+[2-9]px/.test(rule('.lz-w')), 'styles.css: a word of a text is a tap target the size of its letters: .lz-w {' + rule('.lz-w') + '}');
    ok(/var\(--groen-soft\)/.test(rule('.lz-w.on')) && !/#fff/i.test(rule('.lz-w.on')), 'styles.css: a tapped word is white on --groen, about 3:1 in the dark theme: .lz-w.on {' + rule('.lz-w.on') + '}');
    /* Une tuile fermée ne répond pas comme une tuile qui s'ouvre : ni bord vert au survol, ni enfoncement au toucher. */
    ok(/border-color:\s*var\(--line\)/.test(rule('.tile-card.lz-locked:hover')), 'styles.css: a locked tile turns green on hover, as an open one does: .tile-card.lz-locked:hover {' + rule('.tile-card.lz-locked:hover') + '}');
    ok(/transform:\s*none/.test(rule('.tile-card.lz-locked:active')), 'styles.css: a locked tile sinks when pressed, as an open one does: .tile-card.lz-locked:active {' + rule('.tile-card.lz-locked:active') + '}');
    /* Le bouton ordinaire est de la couleur de la carte qui le porte : sans cadre, il perd son haut et ses côtés. */
    ok(/0 0 0 1px var\(--line-2\)/.test(rule('.btn')) && /\.btn:active:not\(:disabled\)\{[^}]*0 0 0 1px var\(--line-2\)/.test(css),
      'styles.css: the default button has no ring, so on a card-coloured surface it looks cut off: .btn {' + rule('.btn') + '}');
    /* L'avis de langue est un enfant direct de .screen, hors de .wrap : il a la largeur des cartes dessous (.wrap, moins ses 18 px de marge de chaque côté). */
    ok(/\.screen>\.notice\{[^}]*width:\s*calc\(100% - 36px\)/.test(css) && /\.screen>\.notice\{[^}]*max-width:\s*604px/.test(css) && /min-width:900px\)\{\.screen>\.notice\{[^}]*max-width:\s*644px/.test(css),
      'styles.css: the language notice has no .screen>.notice rule, so it is wider than the cards under it');
    /* « Make it yours » : la valeur frappée a la couleur du texte, pas celle des indications, et l'étiquette a de l'air au-dessus. */
    ok(/\.mine \.textin\{[^}]*color:\s*var\(--ink\)/.test(css) && /\.mine \.textin::placeholder\{[^}]*color:\s*var\(--ink-3\)/.test(css),
      'styles.css: a value typed in « Make it yours » is as dim as a placeholder: .mine .textin has no color of its own');
    ok(/\.set-note\+\.mine\{[^}]*margin-top:\s*1\d+px/.test(css), 'styles.css: the first label of « Make it yours » touches the note above it: no .set-note+.mine margin');
    /* Un bouton fantôme, vert, rouge ou ambre enfoncé garde son aspect : le cadre gris de .btn:active (0,3,0) ne le couvre pas, sans !important. */
    const pressed = sel => (new RegExp('(^|[}\\s])' + sel.replace(/[.:()]/g, '\\$&') + '\\s*\\{([^}]*)\\}').exec(css) || [])[2] || '';
    ['.btn-ghost', '.btn-good', '.btn-bad', '.btn-primary', '.btn-blue'].forEach(k => {
      const r = pressed(k + ':active:not(:disabled)');
      ok(r !== '' && !/line-2/.test(r) && /box-shadow:\s*(none|0 1px 0 [^,;}]+)\s*(;|$)/.test(r),
        'styles.css: a pressed ' + k + ' button shows the grey ring of .btn:active, its own rule is outranked: ' + k + ':active:not(:disabled) {' + r + '}');
    });
    ok(!/!important/.test(css.slice(css.indexOf('/* ---------- buttons'), css.indexOf('/* ---------- chrome'))), 'styles.css: the button rules use !important instead of specificity');
    /* « Kept recording » (docteur) et « Add a word of my own » (Mes mots) ont de l'air au-dessus, comme les boutons sous un texte (.lead-actions : 16 px). */
    ok(/\.doc-block\[data-doc="recordings"\] \.row\{[^}]*margin-top:\s*1\d+px/.test(css), 'styles.css: the row of « Kept recording » touches the line above it');
    ok(/\.lead p\+\.btn\{[^}]*margin-top:\s*1\d+px/.test(css), 'styles.css: « Add a word of my own » touches the paragraph above it');
    /* La traduction et le mot touché suivent la langue d'affichage : en français, puis de retour en anglais. */
    const s0 = NL.content.texts()[0].sentences[0];
    tap({ act: 'word', s: '0', w: '0' });
    ['fr', 'en'].forEach(l => {
      NL.state.setMeta({ displayLang: l }); NL.lang.apply();
      NL.ui.go('lezen', units[0].id);
      const other = l === 'fr' ? 'en' : 'fr', w0 = NL.content.byId('overleven:w0');
      ok(text(view()).indexOf(s0[l]) >= 0 && text(view()).indexOf(s0[other]) < 0, 'in ' + l + ', the open translation is not « ' + s0[l] + ' » alone: ' + text(view()));
      ok(text(view()).indexOf(NL.gloss.of(w0, l)) >= 0 && text(view()).indexOf(NL.t.readHide) >= 0, 'in ' + l + ', the tapped word or the button is not in ' + l);
    });
    tap({ act: 'word', s: '0', w: '0' });
    /* Un mot qui nomme une phrase (« ik » nomme overleven:p0) montre la phrase, le mot en gras, puis son sens ;
       un mot qui nomme un mot n'en montre aucune. Dans les deux langues, chacune avec ses guillemets. */
    const asIn = (l, p) => NL.tables[l].readAsIn(p);
    const p0 = NL.content.byId('overleven:p0');
    /* Une troisième phrase, le temps de ces lignes : « het » y nomme overleven:p1, qui l'écrit deux fois. */
    tb[units[0].id] = tb[units[0].id].concat([{ nl: 'Mag ik het in het Nederlands proberen?', fr: 'Puis-je essayer en néerlandais ?', en: 'May I try in Dutch?', words: ['overleven:p1', 'overleven:p1', 'overleven:p1', 'overleven:p1', 'overleven:p1', 'overleven:p1', 'overleven:w19'] }]);
    NL.content.refresh();
    ['fr', 'en'].forEach(l => {
      NL.state.setMeta({ displayLang: l }); NL.lang.apply();
      NL.ui.go('lezen', units[0].id);
      tap({ act: 'word', s: '0', w: '0' });
      /* Le début de « comme dans « … » », sans sa phrase : il ne paraît pas sous un mot qui nomme un mot. */
      ok(view().indexOf(asIn(l, '\u0001').split('\u0001')[0]) < 0 && text(view()).indexOf(NL.gloss.of(NL.content.byId('overleven:w0'), l)) >= 0, 'in ' + l + ', a word that names a word shows a phrase: ' + text(view()));
      tap({ act: 'word', s: '0', w: '1' });
      ok(view().indexOf(asIn(l, '<span lang="nl-BE"><b>Ik</b> ben Nederlands aan het leren.</span>')) >= 0, 'in ' + l + ', « ik » does not show « ' + asIn(l, '<span lang="nl-BE"><b>Ik</b> ben Nederlands aan het leren.</span>') + ' »: ' + view().slice(view().indexOf('lz-gloss') - 12, view().indexOf('lz-gloss') + 260));
      ok(text(view()).indexOf(NL.gloss.of(p0, l)) >= 0, 'in ' + l + ', « ik » does not show the meaning of its phrase « ' + NL.gloss.of(p0, l) + ' »');
      tap({ act: 'word', s: '0', w: '1' });
      /* « het » est deux fois dans sa phrase overleven:p1 : les deux sont en gras. */
      tap({ act: 'word', s: '2', w: '2' });
      ok(view().indexOf(asIn(l, '<span lang="nl-BE">Mag ik <b>het</b> in <b>het</b> Nederlands proberen?</span>')) >= 0, 'in ' + l + ', « het » of « Mag ik het in het Nederlands proberen? » is not bold twice: ' + view().slice(view().indexOf('lz-gloss') - 12, view().indexOf('lz-gloss') + 260));
      tap({ act: 'word', s: '2', w: '2' });
    });
    tb[units[0].id] = tb[units[0].id].slice(0, 2);
    NL.content.refresh();
    NL.ui.go('meer');
    ok(text(B.app.innerHTML).indexOf(t.readOpen(1)) >= 0, 'Meer does not say « ' + t.readOpen(1) + ' » on its tile');
    /* Le cours fini : tous ouverts, celui de la dernière unité aussi. */
    fresh(); all.forEach(it => put(it, 6, T0 + 30 * DAY)); NL.content.refresh();
    ok(list().indexOf(t.readOpen(3)) >= 0, 'with the course done, the list does not say « ' + t.readOpen(3) + ' »');
    Object.keys(tb).forEach(k => delete tb[k]); Object.assign(tb, keep); NL.content.refresh();
    console.log('  3 textes posés : fermés, un ouvert, tous ouverts ; un mot touché, une traduction dépliée');
  }

  console.log('\nBRONNEN — les sources du cours, depuis les réglages (D80, D87)');
  {
    const fs = require('fs'), path = require('path'), at = f => path.join(ROOT, f);
    const doc = fs.readFileSync(at('ATTRIBUTION.md'), 'utf8').replace(/\r\n/g, '\n');
    NL.ui.go('vandaag'); NL.ui.openSheet('instellingen');
    ok(new RegExp('<button[^>]* data-go="bronnen">' + t.setCredits + '</button>').test(B.app.innerHTML), 'the settings do not lead to the sources');
    B.tap({ go: 'bronnen' });
    const page = B.app.innerHTML;
    ok(page.indexOf('<h1>' + t.creditsTitle + '</h1>') >= 0 && page.indexOf('sheet-card') < 0, 'the settings\' button does not open the sources, the sheet closed');
    ok(/nav-btn on" data-go="meer"/.test(page), 'on the sources, the Meer tab is not the one lit');
    ok(/<button class="backlink" data-go="meer">/.test(page), 'the sources have no way back');
    /* Chaque source d'ATTRIBUTION.md, par son titre de niveau deux, a sa carte : une source ajoutée là et oubliée ici
       échoue, comme un titre que cette table ne connaît pas. La voix n'est nommée que sur une page qui la joue
       (test/player.js, qui pose le drapeau). */
    const CARDS = [[/^Wiktionnaire/, 'wiktionary'], [/^Tatoeba/, 'tatoeba'], [/^OpenTaal/, 'opentaal'], [/^Les textes de \*Lezen\*/, 'texts'], [/^Piper/, 'voice']];
    const heads = (doc.match(/^## .*$/gm) || []).map(h => h.slice(3));
    ok(heads.length >= 6, 'ATTRIBUTION.md: this check reads ' + heads.length + ' sources');
    heads.forEach(h => {
      const c = CARDS.find(x => x[0].test(h));
      ok(!!c, 'ATTRIBUTION.md names a source the credits screen does not know: « ' + h + ' »');
      if (c && c[1] !== 'voice') ok(page.indexOf('data-source="' + c[1] + '"') >= 0, 'the credits screen does not name « ' + h + ' »');
    });
    ok(page.indexOf('data-source="voice"') < 0 && !/nathalie/i.test(page), 'without recordings, the page credits a voice it does not play');
    /* Chaque lien s'ouvre à côté de l'app, et la liste entière de chaque source est un fichier du dépôt qui existe. */
    const links = (page.match(/<a [^>]*>/g) || []);
    ok(links.length > 0 && links.every(a => /href="https:\/\/[^"]+"/.test(a) && a.indexOf('target="_blank"') >= 0 && a.indexOf('rel="noopener"') >= 0), 'a source\'s link is not https, or replaces the app: ' + links.join(' '));
    const files = links.map(a => (/blob\/main\/([^"]+)"/.exec(a) || [])[1]).filter(Boolean);
    files.forEach(f => ok(fs.existsSync(at(f)), 'the credits screen links to « ' + f + ' », which the repository does not hold'));
    fs.readdirSync(at('docs/attribution')).filter(f => /\.tsv$/.test(f)).forEach(f =>
      ok(files.indexOf('docs/attribution/' + f) >= 0, 'the credits screen does not link to docs/attribution/' + f));
    /* Une licence nommée dans une carte y est liée, à la même version. */
    const cards = page.split('<section class="card credit"').slice(1);
    const CC = [['CC BY 2.0 FR', 'https://creativecommons.org/licenses/by/2.0/fr/'], ['CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/'], ['CC BY 3.0', 'https://github.com/OpenTaal/opentaal-wordlist/blob/master/LICENSE.txt']];
    CC.forEach(c => ok(cards.some(k => k.indexOf(c[0]) >= 0 && k.indexOf('href="' + c[1] + '"') >= 0), 'the card that names « ' + c[0] + ' » does not link to ' + c[1]));
    ok(cards.every(k => /data-source="texts"/.test(k) || (k.match(/<a /g) || []).length >= 2), 'a source has no list and no licence to open');
    const said = links.map(a => (/aria-label="([^"]+)"/.exec(a) || [])[1]).filter(Boolean);
    ok(said.length === links.length - 1 && new Set(said).size === said.length, 'two links are read out with the same words, or one without its source: ' + said.join(' / '));
    ok(files.indexOf('ATTRIBUTION.md') >= 0, 'the credits screen does not link to ATTRIBUTION.md');
    /* Les licences dites à l'écran sont celles d'ATTRIBUTION.md, dans les deux langues. */
    ['fr', 'en'].forEach(l => {
      NL.state.setMeta({ displayLang: l }); NL.lang.apply();
      const txt = read('bronnen', NL.screens.bronnen ? NL.screens.bronnen.render() : '', l);
      ['CC BY 2.0 FR', 'CC BY-SA 3.0', 'CC BY 3.0'].forEach(x => ok(txt.indexOf(x) >= 0 && doc.indexOf(x) >= 0, 'in ' + l + ', the licence « ' + x + ' » is not on the screen, or no longer in ATTRIBUTION.md'));
      ok(txt.indexOf(NL.tables[l].creditsTitle) >= 0, 'in ' + l + ', the title is not in ' + l);
    });
    console.log('  ' + heads.length + ' titres d\'ATTRIBUTION.md, ' + links.length + ' liens, ' + files.length + ' fichiers du dépôt');
  }

  /* ------------------------------------------------------------------ */
  console.log('\nLA CONVERSATION — la dernière réplique reste à l’écran');
  {
    /* Chaque dessin pose un corps de leçon neuf, revenu en haut : la réplique qui vient d'arriver restait sous le panneau. Ce
       navigateur n'a pas de mise en page : on lit où l'écran fait défiler ; qu'on voie la réplique, c'est corners.js (#213). */
    fresh();
    const body = () => B.ctx.document.querySelector('.lesson-body');
    const bubbles = () => (B.app.innerHTML.match(/class="bub (them|you)"/g) || []).length;
    const bottom = why => ok(body().scrollTop === body().scrollHeight, 'conversation: ' + why + ', the page is at ' + body().scrollTop + ', not at its end (' + body().scrollHeight + ')');
    /* Un geste : il ajoute une réplique, et la page va à sa fin ; il n'en ajoute pas, et elle reste où on l'avait mise, à sa
       fin comme ailleurs. */
    const grows = (why, act) => { body().scrollTop = 120; const n = bubbles(); act(); ok(bubbles() > n, 'conversation: ' + why + ' added no line, the check is hollow'); bottom('after ' + why); };
    const stays = (why, act) => [120, body().scrollHeight].forEach(at => {
      body().scrollTop = at; const n = bubbles(); act();
      ok(bubbles() === n, 'conversation: ' + why + ' added a line, the check is hollow');
      ok(body().scrollTop === at, 'conversation: ' + why + ' moved the page from ' + at + ' to ' + body().scrollTop);
    });
    NL.ui.go('scenario', 's-buur'); bottom('on opening');
    let turns = 0, drawn = 0;
    for (let g = 0; B.app.innerHTML.indexOf('scn-done') < 0 && g < 40; g++) {
      if (B.app.innerHTML.indexOf('data-step="next"') >= 0) { grows('« next »', () => B.tap({ step: 'next' })); continue; }
      stays('a redraw over the choices', () => NL.ui.render());
      body().scrollTop = body().scrollHeight; const n = bubbles();
      B.tap({ choice: '0' });
      ok(B.app.innerHTML.indexOf('say-now') >= 0 && bubbles() === n, 'conversation: a choice did not open the microphone, the check is hollow');
      bottom('at the end, then a choice tapped');
      stays('a redraw over the microphone', () => NL.ui.render());
      stays('the recorder', () => B.tap({ rec: 'start' }));
      grows('a turn said', () => B.tap({ self: '1' }));
      turns++;
    }
    ok(turns === 4, 'conversation: s-buur was not played to its end: ' + turns + ' turns');
    stays('a redraw over the end', () => NL.ui.render());
    /* Rejouée, ou quittée par le retour du navigateur puis rouverte : elle s'ouvre sur sa dernière réplique. */
    B.tap({ step: 'again' }); bottom('on playing it again');
    NL.ui.go('praten'); NL.ui.go('scenario', 's-buur'); bottom('on coming back to it');
    NL.ui.go('doctor'); body().scrollTop = 120; NL.ui.go('scenario', 's-buur'); bottom('on coming back from another full screen');
    B.tap({ step: 'back' });
    console.log('  s-buur, ' + turns + ' tours : chaque réplique ajoutée amène à la fin ; le micro et un dessin sans réplique gardent la place');
  }

  /* ------------------------------------------------------------------ */
  console.log('\nHORS LIGNE — le docteur ne dit pas qu’il n’y a pas de reconnaissance');
  {
    const BE = [{ name: 'Microsoft Bart - Dutch (Belgium)', lang: 'nl-BE', localService: true }];
    const page = async o => { const P = browser.open(Object.assign({ root: ROOT, seed: browser.SEED, byId: 'stub', ua: browser.UA.EDG, voices: BE, recogniser: true }, o)); await P.NL.state.open(); return P; };
    const D = await page({ media: true });
    const id = P => P.NL.speech.capability().id;
    const online = id(D);
    ok(online === 'full', 'the fixture is wrong: online, the capability is ' + online);
    D.ctx.navigator.onLine = false;
    ok(id(D) === 'offline', 'offline with a recogniser and a recorder, the capability is « ' + id(D) + ' », not « offline »');
    const SAYS = {
      en: ['Offline', 'Speech recognition needs a connection. You can still record yourself and compare with the model; scoring is back when you are online.'],
      fr: ['Hors ligne', 'La reconnaissance vocale a besoin d’une connexion. Tu peux quand même t’enregistrer et te comparer au modèle ; la notation revient en ligne.']
    };
    ['en', 'fr'].forEach(l => {
      D.NL.state.setMeta({ displayLang: l }); D.NL.lang.apply(); D.NL.ui.go('doctor');
      const head = (/<section class="doc-capability[\s\S]*?<\/section>/.exec(D.app.innerHTML) || [''])[0];
      SAYS[l].forEach(s => ok(text(head).indexOf(s) >= 0, 'offline, the doctor does not say « ' + s + ' »: ' + text(head)));
      ok(text(head).indexOf(D.NL.tables[l].capabilityCompareNote) < 0, 'offline, the doctor says there is no recogniser: ' + text(head));
    });
    D.ctx.navigator.onLine = true;
    ok(id(D) === online, 'online again, the capability is « ' + id(D) + ' », not « ' + online + ' »');
    /* Sans enregistreur : l'auto-évaluation. Sans reconnaissance du tout (Opera, Chrome sur iPhone) : rien ne revient en ligne. */
    for (const [o, want] of [[{}, 'self'], [{ media: true, ua: browser.UA.OPR }, 'compare'], [{ ua: browser.UA.OPR }, 'self'], [{ media: true, ua: browser.UA.IOS }, 'compare'], [{ media: true, recogniser: false }, 'compare']]) {
      const P = await page(o);
      P.ctx.navigator.onLine = false;
      ok(id(P) === want, 'offline with ' + JSON.stringify(o) + ', the capability is « ' + id(P) + ' », not « ' + want + ' »');
    }
    console.log('  hors ligne : « ' + SAYS.fr[0] + ' », puis « ' + online + ' » au retour du réseau');
  }

  /* ------------------------------------------------------------------ */
  console.log('\nLE COMPTE — une erreur dans la langue de la personne');
  {
    /* Supabase et le navigateur répondent en anglais, et l'écran le recopiait dans une page en français. */
    fresh();
    const settle = () => new Promise(r => setImmediate(r));
    const SAYS = {
      network: { en: 'No connection. Try again when you are online.', fr: 'Pas de connexion. Réessaie quand tu es en ligne.' },
      code: { en: 'That code is wrong or has expired. Ask for a new one.', fr: 'Ce code est faux ou a expiré. Demande-en un nouveau.' },
      wait: { en: 'Too many tries. Wait a minute, then ask again.', fr: 'Trop d’essais. Attends une minute, puis redemande.' },
      other: { en: 'That didn’t work. Try again in a moment.', fr: 'Ça n’a pas marché. Réessaie dans un moment.' }
    };
    const keep = { signIn: NL.sync.signIn, verifyCode: NL.sync.verifyCode, status: NL.sync.status };
    const shown = () => text(B.app.innerHTML);
    const says = (where, raw, want) => ['network', 'code', 'wait', 'other'].forEach(k => {
      const there = shown().indexOf(SAYS[k][NL.lang.current()]) >= 0;
      ok(there === (k === want), where + ', « ' + raw + ' »: the screen ' + (there ? 'says' : 'does not say') + ' « ' + SAYS[k][NL.lang.current()] + ' »: ' + shown());
    });
    const mute = (where, raw) => {
      ok(B.app.innerHTML.indexOf(NL.util.esc(raw)) < 0 && shown().indexOf(raw) < 0, where + ': the screen shows the raw message « ' + raw + ' »');
      ok(NL.errlog.all().some(e => e.msg === raw && e.where === 'sign-in'), where + ': the error log does not hold « ' + raw + ' »');
    };
    const ASK = [['Failed to fetch', 'network'], ['Load failed', 'network'], ['NetworkError when attempting to fetch resource.', 'network'],
      ['email rate limit exceeded', 'wait'], ['For security purposes, you can only request this after 42 seconds.', 'wait'], ['Too many requests', 'wait'],
      ['Signups not allowed for otp', 'other'], ['Unable to validate email address: invalid format', 'other'], ['Database error saving new user', 'other']];
    const CODE = [['Token has expired or is invalid', 'code'], ['Invalid OTP', 'code'], ['Failed to fetch', 'network'], ['Request rate limit reached', 'wait'], ['Internal Server Error', 'other']];
    for (const lang of ['fr', 'en']) {
      NL.state.setMeta({ displayLang: lang }); NL.lang.apply();
      NL.ui.go('compte');
      for (const act of ['send', 'resend']) for (const [raw, want] of ASK) {
        const where = lang + ', ' + act;
        NL.errlog.clear();
        NL.sync.signIn = () => Promise.resolve({ error: raw });
        B.tap({ act: 'change' }); B.fields['acc-email'] = 'a@example.be';
        if (act === 'resend') B.tap({ act: 'havecode' });
        B.tap({ act }); await settle();
        says(where, raw, want); mute(where, raw);
      }
      for (const [raw, want] of CODE) {
        NL.errlog.clear();
        NL.sync.verifyCode = () => Promise.resolve({ error: raw });
        B.tap({ act: 'change' }); B.tap({ act: 'havecode' }); B.fields['acc-code'] = '123456';
        B.tap({ act: 'verify' }); await settle();
        says(lang + ', code', raw, want); mute(lang + ', code', raw);
      }
      /* Hors ligne, quoi que dise le message. */
      B.ctx.navigator.onLine = false;
      NL.sync.verifyCode = () => Promise.resolve({ error: 'x' });
      B.tap({ act: 'verify' }); await settle();
      says(lang + ', offline', 'x', 'network');
      B.ctx.navigator.onLine = true;
      /* La ligne d'état d'un compte connecté : lastError, noté une fois et non à chaque dessin. */
      for (const [raw, want] of [['Failed to fetch', 'network'], ['JWT expired', 'other'], ['duplicate key value violates unique constraint', 'other']]) {
        NL.errlog.clear();
        NL.sync.status = () => ({ enabled: true, state: 'error', user: { id: 'u', email: 'a@example.be' }, pending: 1, lastSync: null, lastError: raw });
        NL.ui.render(); NL.ui.render();
        says(lang + ', status', raw, want); mute(lang + ', status', raw);
        ok(shown().indexOf(NL.t.syncError('').trim()) >= 0, lang + ', status: the line no longer says the sync failed: ' + shown());
        ok(NL.errlog.all().length === 1, lang + ', status: two draws of one error wrote ' + NL.errlog.all().length + ' lines in the log');
      }
      /* L'envoi raté est retenté toutes les 30 s : entre deux erreurs l'état repasse par « syncing », lastError gardé. La même panne
         ne s'écrit qu'une fois, sans quoi elle chasse toutes les autres du journal ; revenue après une synchro réussie, elle s'y écrit. */
      const draw = (state, lastError, lastSync) => {
        NL.sync.status = () => ({ enabled: true, state, user: { id: 'u', email: 'a@example.be' }, pending: 1, lastSync, lastError });
        NL.ui.render();
      };
      const noted = (n, when) => ok(NL.errlog.all().length === n, lang + ', status: ' + when + ', the log holds ' + NL.errlog.all().length + ' lines, not ' + n);
      NL.errlog.clear();
      draw('error', 'Failed to fetch', null);
      for (let i = 0; i < 25; i++) { draw('syncing', 'Failed to fetch', null); draw('error', 'Failed to fetch', null); }
      noted(1, '25 retries of one failure');
      draw('offline', 'Failed to fetch', null); draw('error', 'Failed to fetch', null);
      noted(1, 'a failure that went through offline');
      draw('syncing', 'Failed to fetch', null); draw('idle', null, T0); draw('syncing', null, T0); draw('error', 'Failed to fetch', T0);
      noted(2, 'the same failure after a success');
      draw('error', 'Failed to fetch', T0 + 60000);
      noted(3, 'the same failure after a success this screen did not draw');
      draw('idle', null, T0 + 120000);
      NL.sync.status = keep.status;
    }
    Object.assign(NL.sync, keep); B.tap({ act: 'change' }); B.fields['acc-email'] = ''; NL.errlog.clear();
    ok(['fr', 'en'].every(l => !ownKey(NL.tables[l], 'accFailed')), 'accFailed is still in the tables, and no screen reads it');
    console.log('  ' + (ASK.length * 2 + CODE.length) + ' erreurs dans deux langues : la connexion, le code, l’attente, le reste ; le message brut au journal');
  }

  /* ------------------------------------------------------------------ */
  console.log('\nUN SEUL COMPTE DES MOTS RENCONTRÉS');
  {
    /* « Mes mots » comptait aussi un mot à soi jamais travaillé ; Plus et Aujourd'hui, non. */
    const agree = state => {
      const met = NL.content.courseProgress().met, words = NL.screens.woorden.render();
      ok(words.indexOf('<h1>' + t.wordsTitle(met) + '</h1>') >= 0, state + ': the words screen says « ' + (/<h1>(.*?)<\/h1>/.exec(words) || [])[1] + ' », Plus and today count ' + met);
      ok(text(words).indexOf('de paraplu') >= 0 || /paraplu/.test(text(words)), state + ': the own word is no longer listed: ' + text(words).slice(0, 200));
      const tile = (/data-go="woorden"[\s\S]*?<\/button>/.exec(NL.screens.meer.render()) || [''])[0];
      ok(new RegExp('(^|\\D)' + met + '(\\D|$)').test(text(tile)), state + ': the tile of Plus does not say ' + met + ': ' + text(tile));
      /* Le nombre de la case, et lui seul : « 7 » se lit aussi dans « about 7 minutes ». */
      const box = NL.screens.vandaag.render().split('<div class="stat-box">').slice(1).filter(s => s.indexOf('<div class="s-l">' + NL.util.esc(t.statMet) + '</div>') >= 0);
      const n = box.length === 1 ? (/<div class="s-n">(.*?)<\/div>/.exec(box[0]) || [])[1] : box.length + ' boxes';
      ok(n === String(met), state + ': today says ' + n + ' beside « ' + t.statMet + ' », not ' + met);
      return met;
    };
    fresh();
    NL.state.addCustom({ nl: 'de paraplu', fr: 'le parapluie', en: 'the umbrella', be: null, kind: 'word' }); NL.content.refresh();
    ok(agree('a blank account and one own word') === 0, 'the fixture is wrong: a blank account has met words');
    NL.content.itemsOf(units[0].id).slice(0, 7).forEach(it => put(it, 2, T0 + 5 * DAY));
    ok(agree('seven words met and one own word') === 7, 'the fixture is wrong: seven words are not met');
    fresh();
    console.log('  un mot à soi est listé, et ne compte pas parmi les mots du cours rencontrés');
  }

  /* ------------------------------------------------------------------ */
  console.log('\nLE TEXTE À TROU — ni double à une majuscule près, ni majuscule qui trahit');
  {
    fresh();
    const cloze = NL.ex.get('cloze'), twins = [], told = [], low = c => c === c.toLowerCase(), letter = c => c.toLowerCase() !== c.toUpperCase();
    let built = 0;
    const words = all.filter(it => it.kind === 'word' && (it.drills || []).length);
    words.forEach(it => {
      for (let i = 0; i < (/^raken$/.test(it.nl) ? 300 : 12); i++) {
        const k = cloze.build(it), labels = k.opts.map(o => o.label);
        built++;
        if (new Set(labels.map(NL.util.norm)).size !== labels.length) twins.push(it.nl + ': ' + labels.join(' / '));
        if (letter(k.gap[0]) && labels.some(l => letter(l[0]) && low(l[0]) !== low(k.gap[0]))) told.push(it.nl + ': ' + labels.join(' / '));
      }
    });
    const few = a => a.length + ' of ' + built + ', « ' + [...new Set(a)].slice(0, 3).join(' », « ') + ' »';
    ok(words.some(it => it.nl === 'raken'), 'the fixture is wrong: « raken » is not in the course');
    ok(!twins.length, 'the gap offers a word twice, apart from its capital: ' + few(twins));
    ok(!told.length, 'the gap’s capital, or its lack, names the answer: ' + few(told));
    const raken = twins.filter(s => /^raken:/.test(s));
    ok(!raken.length, '« raken »: ' + raken.length + ' gaps with a twin, « ' + raken[0] + ' »');
    console.log('  ' + words.length + ' mots, ' + built + ' textes à trou');
  }

  /* Les couleurs (#171) : 4,5:1 au moins dans chaque thème, sans navigateur. On lit les jetons de :root, du
     bloc prefers-color-scheme et de [data-theme="dark"], puis chaque règle de styles.css qui pose une couleur de
     texte et un fond. Le message dit la règle, le thème et le rapport. */
  {
    const css = require('fs').readFileSync(require('path').join(ROOT, 'styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const rules = [];
    css.replace(/([^{}]+)\{([^{}]*)\}/g, (m, sel, body) => {
      const decl = {};
      body.split(';').forEach(d => { const i = d.indexOf(':'); if (i > 0) decl[d.slice(0, i).trim()] = d.slice(i + 1).replace(/\s*!important\s*$/, '').trim(); });
      rules.push({ sel: sel.trim().replace(/\s+/g, ' '), decl });
      return m;
    });
    const decl = sel => (rules.filter(r => r.sel === sel)[0] || { decl: {} }).decl;
    const tokensOf = sel => { const r = rules.filter(x => x.sel === sel)[0]; const o = {}; if (r) Object.keys(r.decl).forEach(k => { if (k.indexOf('--') === 0) o[k] = r.decl[k]; }); return o; };
    const light = tokensOf(':root');
    const darkMedia = tokensOf(':root:not([data-theme="light"])'), darkAttr = tokensOf(':root[data-theme="dark"]');
    ok(Object.keys(darkAttr).length > 0 && JSON.stringify(Object.keys(darkMedia).sort().map(k => [k, darkMedia[k]])) === JSON.stringify(Object.keys(darkAttr).sort().map(k => [k, darkAttr[k]])),
      'styles.css: the two dark blocks (prefers-color-scheme and [data-theme="dark"]) are not equal');
    /* Le second bloc sombre n'agit que dans la requête prefers-color-scheme:dark : hors d'elle, il rendrait sombre un téléphone clair. */
    {
      const at = css.indexOf('@media (prefers-color-scheme:dark){'), sel = css.indexOf(':root:not([data-theme="light"])');
      let depth = 0, end = -1;
      for (let i = at + '@media (prefers-color-scheme:dark)'.length; at >= 0 && i < css.length; i++) {
        if (css[i] === '{') depth++;
        if (css[i] === '}' && --depth === 0) { end = i; break; }
      }
      ok(at >= 0 && sel > at && sel < end, 'styles.css: the :root:not([data-theme="light"]) block is not inside @media (prefers-color-scheme:dark){');
    }
    /* Chaque var(--x) de styles.css nomme un jeton que :root ou une règle définit. */
    {
      const defined = {}, used = {};
      css.replace(/(--[\w-]+)\s*:/g, (m, k) => { defined[k] = true; return m; });
      css.replace(/var\(\s*(--[\w-]+)/g, (m, k) => { used[k] = true; return m; });
      const undef = Object.keys(used).filter(k => !defined[k]);
      ok(undef.length === 0, 'styles.css: var() names a token nobody defines: ' + undef.join(', '));
    }
    /* Le trait et le fond d'une icône de src/ui/ suivent les jetons : un #fff écrit reste blanc sur --groen en thème sombre. */
    {
      const dir = path.join(ROOT, 'src/ui'), bad = [];
      fs.readdirSync(dir).filter(f => /\.js$/.test(f)).forEach(f => {
        if (/(stroke|fill)="#fff/i.test(fs.readFileSync(path.join(dir, f), 'utf8'))) bad.push(f);
      });
      ok(bad.length === 0, 'src/ui: a stroke or fill written #fff: ' + bad.join(', '));
    }
    const themes = { light: light, dark: Object.assign({}, light, darkAttr) };
    const lum = hex => {
      let h = hex.replace('#', ''); if (h.length === 3) h = h.replace(/./g, c => c + c);
      const v = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
      return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
    };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    /* Un jeton ou une couleur hexadécimale, avec son repli ; sinon null (transparent, dégradé, rgba). */
    const resolve = (v, th) => {
      if (!v) return null;
      let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v); if (m) return v;
      m = /^var\((--[\w-]+)\s*(?:,\s*(.+))?\)$/.exec(v);
      if (!m) return null;
      return th[m[1]] ? resolve(th[m[1]], th) : (m[2] ? resolve(m[2].trim(), th) : null);
    };
    const MIN = 4.5;
    const low = (name, th, fg, bg) => {
      const a = resolve(fg, themes[th]), b = resolve(bg, themes[th]);
      if (!a || !b) return ok(false, 'styles.css: ' + name + ' (' + th + '): cannot read ' + fg + ' on ' + bg);
      const r = ratio(a, b);
      ok(r >= MIN, 'styles.css: ' + name + ' (' + th + '): ' + fg + ' ' + a + ' on ' + bg + ' ' + b + ' is ' + r.toFixed(2) + ':1, under ' + MIN + ':1');
    };
    Object.keys(themes).forEach(th => {
      /* Chaque règle qui pose la couleur du texte et le fond. */
      rules.forEach(r => {
        const bg = r.decl.background || r.decl['background-color'];
        if (r.decl.color && bg && resolve(r.decl.color, themes[th]) && resolve(bg, themes[th])) low(r.sel, th, r.decl.color, bg);
      });
      /* Chaque jeton posé en `color` : sur --card et sur --stone ; --ink-3 aussi sur --sunk. --on-fill et le --stone du toast se lisent ailleurs. */
      const used = {};
      rules.forEach(r => { const m = /^var\((--[\w-]+)/.exec(r.decl.color || ''); if (m) used[m[1]] = true; });
      Object.keys(used).filter(k => k !== '--on-fill' && k !== '--stone').forEach(k => {
        if (!themes[th][k]) return;
        low('token ' + k + ' as text', th, 'var(' + k + ')', 'var(--card)');
        low('token ' + k + ' as text', th, 'var(' + k + ')', 'var(--stone)');
      });
      low('--ink-3 on --sunk', th, 'var(--ink-3)', 'var(--sunk)');
      ['--groen', '--goed', '--fout'].forEach(k => low('--on-fill on ' + k, th, 'var(--on-fill)', 'var(' + k + ')'));
      const toast = rules.filter(r => r.sel === '.toast')[0];
      ok(!!toast && /var\(--stone\)/.test(toast.decl.color || ''), 'styles.css: .toast has no --stone text');
      if (toast) low('.toast', th, toast.decl.color, toast.decl.background);
      /* Les paires qu'une règle seule ne montre pas. */
      low('.btn-ghost.danger:hover', th, 'var(--fout)', decl('.btn-ghost.danger:hover').background || 'var(--sunk)');
      low('.reg-cell.be:hover', th, 'var(--amber-deep)', decl('.reg-cell.be:hover').background || 'var(--groen-soft)');
      low('.nav-nl on --card', th, decl('.nav-nl').color || 'var(--ink)', 'var(--card)');
      low('.nav-btn.on .nav-nl on --card', th, decl('.nav-btn.on .nav-nl').color || decl('.nav-nl').color || 'var(--ink)', 'var(--card)');
      low('hint of a locked card', th, 'var(--ink-3)', 'var(--card)');
      low('.uc-lock on --card', th, decl('.uc-lock').color || 'var(--ink)', 'var(--card)');
    });
    /* Aucune règle qui porte du texte n'a d'opacité sous 1, sauf :disabled, .tile.spent et .pair.gone. */
    rules.forEach(r => {
      if (r.decl.opacity === undefined || parseFloat(r.decl.opacity) >= 1) return;
      if (/:disabled|^\.tile\.spent$|^\.pair\.gone$/.test(r.sel) || /^(\d+%|from|to)(,|$)/.test(r.sel)) return;
      ok(false, 'styles.css: ' + r.sel + ' has opacity:' + r.decl.opacity + ', which dims text');
    });
    rules.forEach(r => { if (/^#fff(fff)?$/i.test(r.decl.color || '')) ok(false, 'styles.css: ' + r.sel + ' writes color:' + r.decl.color + ', not var(--on-fill)'); });
    ok(/\.btn-ghost\.danger:hover\{[^}]*background:\s*var\(--card\)/.test(css), 'styles.css: .btn-ghost.danger:hover keeps no --card under --fout');
    ok(/\.reg-cell\.be:hover\{[^}]*background:\s*var\(--amber-soft\)/.test(css), 'styles.css: .reg-cell.be:hover keeps no --amber-soft');
    /* L'app installée, viewport-fit=cover : ce qui touche un bord de l'écran laisse libres l'horloge et la barre du bas.
       Aucun navigateur ici : la règle est lue, la passe dans Edge regarde les écrans. */
    const T = 'env(safe-area-inset-top)', D = 'env(safe-area-inset-bottom)';
    [['.topbar', [T]], ['.nav', [D]], ['.screen', [D]], ['.screen.full', [T]], ['.foot-in', [D]], ['.lesson-body:last-child', [D]],
      ['.sheet', [T, D]], ['.sheet-card', [T, D]], ['.toast', [D]], ['.unit-card.now', [T]]].forEach(([sel, edges]) => {
      const said = rules.filter(r => r.sel === sel).map(r => Object.keys(r.decl).map(k => r.decl[k]).join(' ')).join(' ');
      edges.forEach(e => ok(said.indexOf(e) >= 0, 'styles.css: ' + sel + ' ignores ' + e));
    });
    /* La règle qui s'applique à un sélecteur, seul ou dans une liste : la dernière écrite l'emporte. */
    const said = (sel, prop) => rules.filter(r => r.sel.split(/\s*,\s*/).indexOf(sel) >= 0 && r.decl[prop] !== undefined).map(r => r.decl[prop]).pop();
    /* Le texte tapé (#213) : un textarea n'hérite pas de la couleur sans qu'on le dise, et un champ corrigé est disabled, que le
       navigateur grise et que Safari pâlit. La couleur calculée se lit dans looks.js. */
    ['input', 'select', 'textarea'].forEach(k => ok(said(k, 'color') === 'inherit', 'styles.css: ' + k + ' does not take the colour of the page: a text typed there is black in the dark'));
    ok(/^var\(--ink(-2)?\)$/.test(said('.textin:disabled', 'color') || ''), 'styles.css: .textin:disabled has no token for its text: ' + said('.textin:disabled', 'color'));
    /* Son étiquette est en --ink-3, la couleur des indications : ce qu'on écrit ne s'y confond pas, et ne fonce pas une fois corrigé. */
    ok(said('.open-box', 'color') === 'var(--ink)', 'styles.css: what is typed in the free-writing box is as dim as its label: .open-box ' + said('.open-box', 'color'));
    ok(said('.textin:disabled', '-webkit-text-fill-color') === said('.textin:disabled', 'color'), 'styles.css: .textin:disabled leaves Safari its grey: -webkit-text-fill-color ' + said('.textin:disabled', '-webkit-text-fill-color'));
    ok(said('.textin:disabled', 'opacity') === '1', 'styles.css: .textin:disabled is not at full opacity: ' + said('.textin:disabled', 'opacity'));
    /* La carte du trou (#213) : la marge négative du sens reprend ce que la phrase laisse ; il doit en rester 8 px au moins, comme
       sous une consigne. */
    {
      const last = (sel, side) => rules.filter(r => r.sel.split(/\s*,\s*/).indexOf(sel) >= 0).reduce((v, r) => {
        const m = (r.decl.margin || '').split(/\s+/).filter(Boolean), one = side === 'top' ? m[0] : m[2] || m[0];
        return parseFloat(r.decl['margin-' + side] || one || v);
      }, 0);
      const gap = last('.cloze-line', 'bottom'), back = last('.gloss-line', 'top');
      ok(back < 0, 'styles.css: .gloss-line has no negative margin left, this check is hollow');
      ok(gap + back >= 8, 'styles.css: .cloze-line leaves ' + gap + ' px, .gloss-line takes ' + -back + ' back: the line of the gap runs through the meaning');
      ok(gap === last('.sentence.prompt', 'bottom'), 'styles.css: .cloze-line leaves ' + gap + ' px, .sentence.prompt ' + last('.sentence.prompt', 'bottom'));
    }
    /* Les familles de/het (#213) : chaque classe que l'écran écrit a une règle. */
    {
      const classes = new Set((NL.screens.dehet.render().match(/class="[^"]+"/g) || []).join(' ').replace(/class=|"/g, '').split(/\s+/).filter(Boolean));
      ok(classes.has('rule-row') && classes.has('rule-ex') && classes.has('sure-tag'), 'the de/het screen no longer writes the classes this check reads');
      /* « nl » dit la langue d'un passage cité (NL.gloss.quoted), pas un aspect. */
      const bare = [...classes].filter(c => c !== 'nl' && !rules.some(r => new RegExp('\\.' + c + '(?![\\w-])').test(r.sel)));
      ok(!bare.length, 'the de/het screen writes classes styles.css does not know: ' + bare.join(', '));
      ok(said('.rule-row b', 'display') === 'block', 'styles.css: the rule and its example share a line');
      /* .sec empile ses enfants : le titre en est un seul, sinon le mot néerlandais passe à la ligne. L'étiquette en est un autre. */
      ok(said('.sec', 'flex-direction') === 'column', 'styles.css: .sec no longer stacks its children, the check below is hollow');
      const heads = NL.screens.dehet.render().match(/<h3 class="sec">[\s\S]*?<\/h3>/g) || [];
      ok(heads.length === 2, 'the de/het screen has ' + heads.length + ' headings, not 2');
      heads.forEach(h => {
        let depth = 0, bits = 0, loose = false;
        h.replace(/^<h3[^>]*>|<\/h3>$/g, '').split(/(<[^>]+>)/).filter(s => s.trim()).forEach(s => {
          if (s[0] !== '<') { if (!depth && !loose) { bits++; loose = true; } }
          else if (s[1] === '/') depth--;
          else { if (!depth) { bits++; loose = false; } depth++; }
        });
        ok(bits === 2, 'the de/het heading « ' + text(h) + ' » stacks ' + bits + ' lines, not its title and its tag');
      });
      ok(parseFloat(said('.rule-ex', 'min-height')) >= 44, 'styles.css: .rule-ex is under 44 px high: ' + said('.rule-ex', 'min-height'));
    }
    /* Chaque chose que l'appareil sait faire a son cadre dans le docteur ; hors ligne, celui d'« enregistre et compare ». */
    ['background', 'border-color'].forEach(k => ok(said('.doc-capability.offline', k) && said('.doc-capability.offline', k) === said('.doc-capability.compare', k),
      'styles.css: .doc-capability.offline has ' + k + ' ' + said('.doc-capability.offline', k) + ', .doc-capability.compare ' + said('.doc-capability.compare', k)));
    /* Les barres de défilement et les champs suivent le thème (#213). */
    [[':root', 'light'], [':root:not([data-theme="light"])', 'dark'], [':root[data-theme="dark"]', 'dark']].forEach(([sel, want]) =>
      ok(decl(sel)['color-scheme'] === want, 'styles.css: ' + sel + ' declares color-scheme ' + decl(sel)['color-scheme'] + ', not ' + want));
    /* .lesson fait 100dvh : sous la marge du haut, elle ne garde son pied à l'écran que si elle prend la hauteur qui reste. */
    const full = decl('.screen.full'), lesson = decl('.screen.full>.lesson');
    ok(full.display === 'flex' && full['flex-direction'] === 'column', 'styles.css: .screen.full is not a flex column');
    ok(lesson.flex === '1' && lesson['min-height'] === '0', 'styles.css: a full-screen lesson does not take the height that is left, so its foot leaves the screen: .screen.full>.lesson ' + JSON.stringify(lesson));
  }

  console.log('\n' + checks + ' checks, ' + (fails ? fails + ' FAILED' : 'SCREENS OK'));
  process.exit(fails ? 1 : 0);
}).catch(e => { console.log('CRASH ' + (e && e.stack || e)); process.exit(1); });
