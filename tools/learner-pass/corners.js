/* Ce qu'une séance ne montre pas : l'écoute (Comprendre, Répéter), une conversation
   (chacune du cours, sa dernière réplique en vue à chaque dessin) et le défi, joués en touchant l'écran.
     node tools/learner-pass/corners.js [dossier] */
const { open, verdict, sleep } = require('./common');
const { playSession, playConversation, shot, passesOf, STUCK } = require('./session');

(async () => {
  const A = await open();
  const p = A.page, problems = [];
  p.setDefaultTimeout(4000);
  /* Un texte qui a un enregistrement s'écrit « rec: <débit> <texte> », les autres « tts:<texte> », et un enregistrement démarre
     après la lecture du paquet gardé : on attend le son qui suit `after` (le nombre de sons notés avant), 3 s au plus. */
  const spokenLines = () => p.evaluate(() => window.__log.filter(l => /^(rec: |tts:)/.test(l)).map(l => l.replace(/^rec: [^ ]+ /, '').replace(/^tts:/, '')));
  const spokenCount = () => spokenLines().then(a => a.length);
  const lastSpoken = async after => {
    for (const t0 = Date.now(); ; await sleep(50)) {
      const a = await spokenLines();
      if (a.length > after) return a[a.length - 1];
      if (Date.now() - t0 > 3000) return '';
    }
  };
  const screenText = () => p.evaluate(() => document.querySelector('.screen, main, body').innerText.replace(/\s+/g, ' ').slice(0, 140));

  /* 1. Comprendre : huit phrases entendues, une option touchée pour chacune. */
  console.log('COMPRENDRE');
  await p.click('[data-go="luisteren"]');
  await sleep(200);
  await p.click('[data-act="begrijpen"]');
  for (let i = 0; i < 8; i++) {
    const n0 = await spokenCount();
    await sleep(350);
    const heard = await lastSpoken(n0);
    await p.click('[data-opt="0"]', { timeout: 3000 });
    const shown = !!(await p.waitForSelector('[data-act="next"]', { timeout: 3000 }).catch(() => null));
    console.log('  ' + i + ' heard ' + JSON.stringify(heard) + (shown ? '' : ' -> NO VERDICT'));
    if (!heard) problems.push('Comprendre ' + i + ': nothing was spoken');
    if (!shown) { problems.push('Comprendre ' + i + ': no verdict after an option'); break; }
    if (i === 0) await shot(p, 'comprendre');
    await p.click('[data-act="next"]');
  }
  await sleep(250);
  console.log('  end: ' + await screenText());

  /* 2. Répéter : la phrase entendue, redite telle quelle ; toucher le micro pour finir, comme sur Safari. */
  console.log('\nRÉPÉTER');
  await p.click('[data-act="menu"]').catch(() => {});
  await sleep(150);
  await p.click('[data-act="nazeggen"]');
  for (let i = 0; i < 8; i++) {
    const n0 = await spokenCount();
    await sleep(350);
    const said = await lastSpoken(n0);
    await p.evaluate(s => { window.__say = s; }, said);
    await p.click('[data-act="mic"]', { timeout: 3000 });
    await sleep(450);
    if (i === 0) await shot(p, 'repeter-listening');
    await p.click('[data-act="micstop"]', { force: true, timeout: 3000 });
    const panel = await p.waitForSelector('.mic-panel.good, .mic-panel.bad', { timeout: 4000 }).then(e => e.getAttribute('class'), () => 'NEVER SCORED');
    const score = await p.evaluate(() => (document.querySelector('.score') || {}).textContent || '');
    console.log('  ' + i + ' said ' + JSON.stringify(said) + ' -> ' + panel + ' ' + score);
    if (!/\bgood\b/.test(panel)) problems.push('Répéter: « ' + said + ' », said as heard -> ' + panel + ' ' + score);
    if (i === 0) await shot(p, 'repeter-scored');
    if (panel === 'NEVER SCORED') break;
    await p.click('[data-act="next"]');
  }
  await sleep(250);
  console.log('  end: ' + await screenText());

  /* 3. Chaque conversation du cours : chaque réplique à dire est dite telle qu'elle s'affiche ;
     une passe par rang de choix : à la passe q, le choix q % n à chaque tour « vous » (playConversation),
     de 0 au plus grand nombre de choix d'un tour, moins un. */
  /* Chaque dessin d'une conversation est mesuré dès qu'il est posé : le bas de la dernière réplique est dans la partie visible
     de .lesson-body, au-dessus du panneau, que celui-ci montre les choix, le micro ou la fin. */
  await p.evaluate(() => {
    window.__draws = [];
    /* Le panneau montré sous la conversation : lu ici à chaque dessin, et plus bas quand on relit. */
    window.__panel = () => document.querySelector('.scn-done') ? 'end' : document.querySelector('.choices') ? 'choices' : document.querySelector('.say-now') ? 'microphone' : 'next';
    const measure = () => {
      const body = document.querySelector('.lesson-body'), foot = document.querySelector('.chat-foot'), bubs = document.querySelectorAll('.stage.chat .bub');
      if (!body || !foot || !bubs.length) return;
      const box = body.getBoundingClientRect(), b = bubs[bubs.length - 1].getBoundingClientRect(), end = Math.min(box.bottom, foot.getBoundingClientRect().top);
      const panel = window.__panel();
      window.__draws.push({ panel, line: bubs.length, under: Math.round(b.bottom - end), above: Math.round(box.top - b.bottom), scrolls: body.scrollHeight > body.clientHeight + 1,
        text: bubs[bubs.length - 1].querySelector('.bub-nl').textContent });
    };
    new MutationObserver(measure).observe(document.getElementById('app'), { childList: true });
  });
  const ids = await p.evaluate(() => NL.content.scenarios.map(s => s.id));
  const passes = (await p.evaluate(() => NL.content.scenarios.map(s => s.steps.filter(x => x.you).map(x => x.you.choices.length)))).map(passesOf);
  for (let c = 0; c < ids.length; c++) {
    console.log('\nCONVERSATION ' + ids[c]);
    if (!passes[c]) { console.log('  NO STEP OF YOURS'); problems.push('conversation ' + ids[c] + ' has no step of yours'); continue; }
    for (let q = 0; q < passes[c]; q++) {
      console.log('  pass ' + (q + 1) + ' of ' + passes[c]);
      await p.evaluate(() => NL.ui.go('praten'));
      await sleep(150);
      await p.click('[data-scn="' + ids[c] + '"]');
      const r = await playConversation(p, ids[c], { pass: q, firstShots: c === 0 && q === 0 });
      r.lines.forEach(l => console.log(l));
      r.problems.forEach(x => problems.push(x));
      const draws = await p.evaluate(() => window.__draws.splice(0)), hidden = draws.filter(d => d.under > 1 || d.above >= 0);
      console.log('  ' + draws.length + ' draws, ' + draws.filter(d => d.scrolls).length + ' longer than their box, last line out of view on ' + hidden.length);
      if (!draws.length) problems.push('conversation ' + ids[c] + ': no draw was measured');
      if (hidden.length) problems.push('conversation ' + ids[c] + ', pass ' + (q + 1) + ': the last line is out of view on ' + hidden.length + ' of ' + draws.length + ' draws, first line ' +
        hidden[0].line + ' « ' + hidden[0].text + ' » over the ' + hidden[0].panel + ', ' + hidden[0].under + ' px under the edge');
      await p.click('[data-step="back"]').catch(() => {});
    }
  }

  /* Relire : on a fait défiler vers le haut ; un dessin qui n'ajoute pas de réplique laisse la page où elle est, sous chaque panneau. */
  console.log('\nCONVERSATION, READ BACK');
  await p.evaluate(() => NL.ui.go('praten'));
  await p.click('[data-scn="' + ids[0] + '"]');
  const back = {};
  for (let k = 0; k < 60; k++) {
    await sleep(60);
    const r = await p.evaluate(() => {
      const body = () => document.querySelector('.lesson-body');
      const panel = window.__panel();
      const room = body().scrollHeight - body().clientHeight;
      if (room < 40) return { panel, room };
      const end = body().scrollTop, want = Math.round(room / 3);
      body().scrollTop = want; NL.ui.render();
      const at = Math.round(body().scrollTop);
      body().scrollTop = end;
      return { panel, room, want, at };
    });
    if (r.want !== undefined) {
      back[r.panel] = (back[r.panel] || 0) + 1;
      if (Math.abs(r.at - r.want) > 1) problems.push('conversation ' + ids[0] + ': a redraw over the ' + r.panel + ' moved the reader from ' + r.want + ' to ' + r.at);
    }
    if (r.panel === 'end') break;
    if (r.panel === 'next') await p.click('[data-step="next"]');
    else if (r.panel === 'choices') await p.click('[data-choice="0"]');
    else await p.evaluate(() => NL.screens.scenario.click({ dataset: {} }, { self: '1' }));
  }
  console.log('  redraws after scrolling up: ' + JSON.stringify(back));
  ['choices', 'microphone', 'end'].forEach(k => { if (!back[k]) problems.push('conversation ' + ids[0] + ': the page never scrolled under the ' + k + ', the check read nothing'); });
  await p.click('[data-step="back"]').catch(() => {});

  /* 4. Le défi : d'abord une séance, pour rencontrer des éléments, puis le défi, une faute toutes les trois cartes. */
  console.log('\nDÉFI');
  await p.evaluate(() => NL.ui.go('vandaag'));
  await playSession(p, 'defi-day', { wrongEvery: 0 });
  await p.evaluate(() => NL.ui.go('vandaag'));
  await sleep(200);
  const defi = await playSession(p, 'defi', { startSel: '[data-act="defi"]', wrongEvery: 3 });
  const tally = defi.log.reduce((m, e) => { m[e.result] = (m[e.result] || 0) + 1; return m; }, {});
  console.log('  cards ' + defi.log.length + ' ' + JSON.stringify(tally));
  console.log('  end: ' + defi.endText.replace(/\s+/g, ' ').slice(0, 200));
  defi.log.filter(e => STUCK.test(e.result)).forEach(e => problems.push('défi card ' + e.step + ' (' + e.ex + '): ' + e.result));
  /* Le résumé compte les cartes jouées, pas la longueur du défi. */
  const line = await p.evaluate(([n, of]) => NL.t.defiScoreLine(n, of), [tally.right || 0, (tally.right || 0) + (tally.wrong || 0)]);
  if (defi.endText.replace(/\s+/g, ' ').indexOf(line) < 0) problems.push('the challenge summary should say « ' + line + ' »');

  A.errors.forEach(e => problems.push('console ' + e));
  await A.close();
  verdict(problems, 'LISTENING, CONVERSATION AND CHALLENGE PLAY THROUGH');
})().catch(e => { console.error(e); process.exit(1); });
