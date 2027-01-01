/* Ce que seul un vrai navigateur montre de l'aspect : la couleur calculée d'un texte tapé, les boîtes de la carte à trou, les
   familles de/het, et color-scheme. test/screens.js lit la règle dans styles.css ; ici on lit ce qu'elle donne, dans les deux
   thèmes, à 390 px.
     node tools/learner-pass/looks.js [dossier] */
const { open, verdict, sleep } = require('./common');
const { shot } = require('./session');

/* Les mots que la relecture de la phase 7 a trouvés barrés par leur trou, ou près de l'être. */
const WORDS = ('dag|de agent|de bankrekening|de controle|de dood|de duim|de favoriet|de gang|de koek|de koers|de lader|de macht|de middag|de peter|' +
  'de ploeg|de post|de pot|de stroom|de wet|door|enkele|fietsen|gemeen|het blad|het hoofdgerecht|het kot|het pak|het scherm|het spel|het totaal|' +
  'laatst|mager|merken|ophangen|opnemen|raken|rekenen|schatten|slaan|stappen|west|zakken').split('|');

/* Le rapport de contraste d'un champ : sa couleur sur son propre fond, et son opacité. Tourne dans la page. */
function inked(sel) {
  const e = document.querySelector(sel);
  if (!e) return null;
  const c = getComputedStyle(e), n = x => x.match(/[\d.]+/g).map(Number);
  const lum = a => { const f = a.slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  const against = ink => { const x = lum(n(ink)), y = lum(n(c.backgroundColor)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  return { value: e.value, disabled: e.disabled, color: c.color, fill: c.webkitTextFillColor, back: c.backgroundColor, opacity: +c.opacity, ratio: Math.min(against(c.color), against(c.webkitTextFillColor)) };
}

/* La carte à trou de chaque mot de `names`, une phrase après l'autre, puis la plus longue phrase à trou du cours ; `names` null :
   tout le cours. La carte en cours de la séance est remplacée par celle qu'on veut voir, et l'écran se redessine. Tourne dans la page. */
function gapCards(names) {
  const c = NL.screens.sessie.peek(), R = NL.ex.get('cloze'), out = [];
  const drillsOf = it => (it.drills && it.drills.length ? it.drills : [Object.assign({ nl: it.nl }, NL.gloss.meaning(it))]).filter(d => d.nl.split(/\s+/).length >= 3);
  const show = (it, d) => {
    c.ex = 'cloze'; c.task = R.build(Object.assign({}, it, { drills: [d] })); NL.ui.render();
    const gap = document.querySelector('.gap').getBoundingClientRect(), line = document.querySelector('.cloze-line'), gloss = document.querySelector('.gloss-line'), g = gloss.getBoundingClientRect();
    const wide = [line, gloss].concat(Array.from(document.querySelectorAll('.opt'))).some(e => e.getBoundingClientRect().right > innerWidth || e.scrollWidth > e.clientWidth + 1 || (e !== gloss && e.scrollHeight > e.clientHeight + 1));
    out.push({ word: it.nl, nl: d.nl, clear: Math.round((g.top - gap.bottom) * 10) / 10, wide, body: document.querySelector('.lesson-body').scrollWidth > innerWidth });
  };
  const all = NL.content.allItems();
  const of = names ? all.filter(it => it.kind === 'word' && names.indexOf(it.nl) >= 0) : all;
  of.forEach(it => drillsOf(it).forEach(d => show(it, d)));
  let long = null;
  all.forEach(it => drillsOf(it).forEach(d => { if (!long || d.nl.length > long.d.nl.length) long = { it, d }; }));
  show(long.it, long.d);
  return { found: new Set(of.map(it => it.nl)).size, cards: out, longest: long.d.nl };
}

(async () => {
  const A = await open();
  const p = A.page, problems = [];
  p.setDefaultTimeout(4000);
  const THEMES = ['light', 'dark'];

  /* Une séance neuve dont la première carte devient l'exercice `ex` sur un élément du cours qui le permet. */
  async function card(ex) {
    await p.evaluate(() => { NL.screens.sessie.abandon(); NL.ui.go('vandaag'); });
    await p.click('[data-act="start"]');
    await p.waitForFunction(() => NL.ui.route === 'sessie' && NL.screens.sessie.peek());
    await p.evaluate(ex => {
      const c = NL.screens.sessie.peek(), it = NL.content.allItems().find(i => (ex === 'open' ? !!i.open : i.kind === 'word' && (i.drills || []).length));
      c.ex = ex; c.task = NL.ex.get(ex).build(it); NL.ui.render();
    }, ex);
  }
  async function ink(what, sel) {
    for (const th of THEMES) {
      await p.emulateMedia({ colorScheme: th });
      await sleep(60);
      const r = await p.evaluate(inked, sel);
      if (!r) { problems.push(what + ', ' + th + ': ' + sel + ' is not on the screen'); continue; }
      console.log('  ' + what + ', ' + th + ': ' + r.color + ' on ' + r.back + ', ' + r.ratio.toFixed(2) + ':1' + (r.disabled ? ', disabled' : ''));
      if (!r.value) problems.push(what + ', ' + th + ': the box is empty, nothing was read');
      if (r.ratio < 4.5 || r.opacity < 1) problems.push(what + ', ' + th + ': the text typed is ' + r.color + ' (fill ' + r.fill + ', opacity ' + r.opacity + ') on ' + r.back + ', ' + r.ratio.toFixed(2) + ':1');
      await shot(p, what.replace(/\W+/g, '-') + '-' + th);
    }
  }

  /* 1. Le texte tapé : en écrivant, puis corrigé (le champ est alors disabled). */
  console.log('TYPED TEXT');
  await card('open');
  await p.click('textarea.open-box');
  await p.keyboard.type('Ik werk bij een bank in Lokeren.');
  await ink('write asking', 'textarea.open-box');
  await p.click('[data-check]');
  await p.waitForSelector('textarea.open-box[disabled]');
  await ink('write checked', 'textarea.open-box');
  await card('type');
  await p.click('input.textin');
  await p.keyboard.type('fiets');
  await ink('typing asking', 'input.textin');
  await p.click('[data-check]');
  await p.waitForSelector('input.textin[disabled]');
  await ink('typing checked', 'input.textin');

  /* 2. La carte à trou : le trait du trou à 4 px au moins du sens écrit dessous, et rien de coupé. La réponse vide, puis écrite. */
  console.log('\nGAP CARD');
  await p.emulateMedia({ colorScheme: 'light' });
  await card('cloze');
  const gaps = (when, r) => {
    const near = r.cards.filter(c => c.clear < 4), cut = r.cards.filter(c => c.wide || c.body), least = r.cards.reduce((m, c) => Math.min(m, c.clear), Infinity);
    console.log('  ' + when + ': ' + r.cards.length + ' cards, the line of the gap at least ' + least + ' px above the meaning; the longest « ' + r.longest + ' »');
    if (near.length) problems.push('gap card, ' + when + ': on ' + near.length + ' of ' + r.cards.length + ' cards the line of the gap is under 4 px from the meaning, « ' + near[0].word + ' » at ' + near[0].clear + ' px: « ' + near[0].nl + ' »');
    if (cut.length) problems.push('gap card, ' + when + ': ' + cut.length + ' cards are wider than the screen or cut: « ' + cut[0].nl + ' »');
  };
  const pick = async name => {
    await p.evaluate(gapCards, [name]);   // la dernière dessinée est la plus longue du cours
    await shots('gap longest');
    await p.evaluate(n => {
      const c = NL.screens.sessie.peek(); c.task = NL.ex.get('cloze').build(NL.content.allItems().find(i => i.nl === n)); NL.ui.render();
    }, name);
    await shots('gap ' + name);
  };
  const shots = async name => { for (const th of THEMES) { await p.emulateMedia({ colorScheme: th }); await sleep(60); await shot(p, name.replace(/\W+/g, '-') + '-' + th); } await p.emulateMedia({ colorScheme: 'light' }); };
  const asked = await p.evaluate(gapCards, WORDS);
  if (asked.found !== WORDS.length) problems.push('gap card: ' + asked.found + ' of the ' + WORDS.length + ' words are in the course');
  gaps('the ' + WORDS.length + ' words, asking', asked);
  gaps('the whole course, asking', await p.evaluate(gapCards, null));
  await pick('raken');
  await p.click('[data-opt="0"]');
  await p.click('[data-check]');
  await p.waitForSelector('[data-next]');
  gaps('the ' + WORDS.length + ' words, answered', await p.evaluate(gapCards, WORDS));
  gaps('the whole course, answered', await p.evaluate(gapCards, null));
  await p.evaluate(() => { NL.screens.sessie.abandon(); NL.ui.go('vandaag'); });

  /* 3. Les familles de/het : l'exemple sous sa règle, à toucher du doigt, et rien de plus large que l'écran. */
  console.log('\nDE / HET');
  for (const th of THEMES) {
    await p.emulateMedia({ colorScheme: th });
    await p.evaluate(() => NL.ui.go('dehet'));
    await sleep(80);
    const r = await p.evaluate(() => ({
      rows: Array.from(document.querySelectorAll('.rule-row')).map(row => {
        const b = row.querySelector('b').getBoundingClientRect(), x = row.querySelector('.rule-ex').getBoundingClientRect();
        return { rule: row.querySelector('b').textContent, under: x.top >= b.bottom, high: Math.round(x.height) };
      }),
      /* Le titre d'une section sur une ligne, dans les deux langues, et son étiquette dessous. */
      heads: ['fr', 'en'].reduce((a, l) => {
        NL.state.setMeta({ displayLang: l }); NL.lang.apply(); NL.ui.go('dehet');
        return a.concat(Array.from(document.querySelectorAll('h3.sec')).map(h => {
          const tag = h.querySelector('.anchor'), r = document.createRange();
          r.setStart(h, 0); r.setEndBefore(tag);
          const b = Array.from(r.getClientRects()).filter(x => x.width > 0), low = Math.min.apply(null, b.map(x => x.bottom)), end = Math.max.apply(null, b.map(x => x.bottom));
          return { title: r.toString().trim(), one: b.length > 0 && b.every(x => x.top < low), under: tag.getBoundingClientRect().top >= end - 1 };
        }));
      }, []),
      wide: Array.from(document.querySelectorAll('.screen *')).filter(e => e.getBoundingClientRect().right > innerWidth + 0.5).length, page: document.documentElement.scrollWidth
    }));
    const beside = r.rows.filter(x => !x.under), low = r.rows.filter(x => x.high < 44);
    console.log('  ' + th + ': ' + r.rows.length + ' rules, ' + beside.length + ' beside their example, ' + low.length + ' examples under 44 px high');
    const split = r.heads.filter(h => !h.one), high = r.heads.filter(h => !h.under);
    console.log('  ' + th + ': ' + r.heads.length + ' headings in two languages, ' + split.length + ' over two lines, ' + high.length + ' beside their tag');
    if (r.heads.length !== 4) problems.push('de/het, ' + th + ': ' + r.heads.length + ' headings in two languages, not 4');
    if (split.length) problems.push('de/het, ' + th + ': the heading breaks over two lines: « ' + split.map(h => h.title).join(' », « ') + ' »');
    if (high.length) problems.push('de/het, ' + th + ': the tag is not under its heading, « ' + high[0].title + ' »');
    if (!r.rows.length) problems.push('de/het, ' + th + ': no rule on the screen');
    if (beside.length) problems.push('de/het, ' + th + ': ' + beside.length + ' examples do not start under their rule, « ' + beside[0].rule + ' »');
    if (low.length) problems.push('de/het, ' + th + ': ' + low.length + ' examples are under 44 px high (' + low[0].high + ')');
    if (r.wide || r.page > 390) problems.push('de/het, ' + th + ': ' + r.wide + ' elements are wider than the screen, the page is ' + r.page + ' px');
    await shot(p, 'dehet-' + th, true);
  }

  /* 4. color-scheme : les barres de défilement et les champs suivent le thème du système, puis celui qu'on a choisi. */
  console.log('\nCOLOR SCHEME');
  const scheme = async (how, want) => {
    const got = await p.evaluate(() => getComputedStyle(document.documentElement).colorScheme);
    console.log('  ' + how + ': ' + got);
    if (got !== want) problems.push('color-scheme, ' + how + ': ' + got + ', not ' + want);
  };
  for (const th of THEMES) { await p.emulateMedia({ colorScheme: th }); await scheme('system ' + th + ', no choice', th); }
  await p.evaluate(() => NL.ui.go('vandaag'));
  await p.click('[data-sheet="instellingen"]');
  await p.click('.seg-btn[data-theme="light"]');
  await scheme('system dark, light chosen', 'light');
  await p.emulateMedia({ colorScheme: 'light' });
  await p.click('.seg-btn[data-theme="dark"]');
  await scheme('system light, dark chosen', 'dark');

  A.errors.forEach(e => problems.push('console ' + e));
  await A.close();
  verdict(problems, 'THE LOOKS HOLD');
})().catch(e => { console.error(e); process.exit(1); });
