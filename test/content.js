/* Six contrôles mécaniques sur le contenu. Le cours va être multiplié par dix
   et il n'y a pas de relecteur néerlandophone : tout ce qu'une machine peut
   vérifier, elle le vérifie, à chaque changement.

   Ce que ces contrôles NE voient PAS : l'idiome, le registre, l'ordre des mots,
   si une phrase vaut la peine d'être apprise, et l'article devant un autre nom
   que le mot drillé. Voir TESTING.md. */
const fs = require('fs'), path = require('path');
const browser = require('./lib/browser');
const spelling = require('./lib/spelling');
const sequence = require('./lib/sequence');
const { raw, owed, at, owedTables, has } = require('./lib/prose');
const tree = require('./lib/tree');
const { oneLine, sig, hoeLang, hasU, uTag, vouvoie, citesKunde, wrongKunde, ownKey } = require('./lib/text');
const ROOT = process.argv[2] || path.join(__dirname, '..');

let fails = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { console.log('  FAIL: ' + m); fails++; } };

const B = browser.open({ root: ROOT, seed: browser.SEED, skip: [browser.APP] });
const NL = B.NL, U = NL.util;
/* Le cours tel qu'il est écrit, avant la première construction : {naam}, {stad} et
   {bedrijf} y sont encore, et le contrôle 6 compare les jetons. */
const RAW = raw(NL.content);
const tokens = spelling.tokens;

NL.state.open().then(() => {
  NL.content.refresh();
  const units = NL.content.units, items = NL.content.allItems();
  console.log('CONTENU — ' + items.length + ' éléments');

  /* ======================================================== 1. orthographe */
  /* Les formes flamandes voulues sont dans test/data/flemish.tsv, une par une, chacune avec
     sa raison. Sans la raison, cette liste devient l'endroit où l'on enterre les fautes.
     test/lib/spelling.js lit OpenTaal, les noms par défaut et cette liste. */
  const S = spelling.open(ROOT, NL);

  /* La variante flamande vient de src/content/be.js, les « on dit aussi » de src/content/also.js :
     les deux se lisent sur l'élément, que seul le premier listage forme. */
  const beOf = id => { const it = NL.content.byId(id); return it && it.id === id ? it.be : null; };
  const alsoOf = id => { const it = NL.content.byId(id); return it && it.id === id ? it.also || [] : []; };
  const texts = [];
  units.forEach(u => {
    (u.words || []).forEach((w, i) => {
      texts.push([w.nl, u.id + ':w' + i]);
      if (beOf(u.id + ':w' + i)) texts.push([beOf(u.id + ':w' + i), u.id + ':w' + i + ' (variante)']);
      alsoOf(u.id + ':w' + i).forEach(a => texts.push([a, u.id + ':w' + i + ' (on dit aussi)']));
      (w.drills || []).forEach((d, j) => texts.push([d.nl, u.id + ':w' + i + ' phrase ' + (j + 1)]));
    });
    (u.phrases || []).forEach((p, i) => {
      texts.push([p.nl, u.id + ':p' + i]);
      if (beOf(u.id + ':p' + i)) texts.push([beOf(u.id + ':p' + i), u.id + ':p' + i + ' (variante)']);
      alsoOf(u.id + ':p' + i).forEach(a => texts.push([a, u.id + ':p' + i + ' (on dit aussi)']));
    });
  });
  (NL.content.patterns || []).forEach(g => (g.drills || []).forEach((d, j) => texts.push([d.nl, g.id + ' phrase ' + (j + 1)])));

  const unknown = new Map(), used = new Set();
  let count = 0;
  texts.forEach(([text, where]) => tokens(text).forEach(t => {
    count++;
    if (S.flemishOf(t)) used.add(S.flemishOf(t));
    if (!S.known(t) && !unknown.has(t)) unknown.set(t, where);
  }));
  unknown.forEach((where, t) => ok(false, '« ' + t + ' » n’est pas une forme néerlandaise connue   [' + where +
    '] — corriger, ou l’inscrire dans test/data/flemish.tsv avec sa raison'));
  /* Une exception qui ne sert plus ne protège plus rien. */
  S.flemish.forEach((why, t) => ok(used.has(t), '« ' + t + ' » est dans test/data/flemish.tsv mais plus dans le cours : retirer l’exception'));
  ok(count > 3000, 'only ' + count + ' tokens were checked: the content did not load');
  console.log('  orthographe     ' + count + ' formes vérifiées contre ' + S.forms.size + ', ' + unknown.size + ' inconnue(s), ' +
    S.flemish.size + ' flamandes assumées');

  /* Un nombre écrit en un seul mot (1 à 999 000) : l'orthographe le lit, et refuse celui qui est mal écrit. */
  const NUM_READ = ['negentienhonderdnegentig', 'negentienhonderdvierentachtig', 'achthonderdvijfenzestig', 'driehonderdtwintig',
    'achttienhonderddertig', 'negenhonderdnegenennegentig', 'honderdeen', 'tweehonderdvijftig', 'twaalfhonderd', 'vijftienhonderd',
    'tweeduizend', 'tienduizend', 'honderdduizend', 'vijfhonderdduizend', 'duizend', 'vijfentwintig', 'tweeëntwintig', 'drieëndertig',
    'vijfentwintighonderd', 'tweehonderdvijftigduizend', 'vijfentwintigduizend'];
  const NUM_REFUSED = ['tweeduizendvijfentwintig', 'duizendnegenhonderd', 'tweeentwintig', 'vierëntwintig', 'eenhonderd', 'tienhonderd',
    'twintighonderd', 'negentiennegentig', 'elfhonderdduizend', 'eenduizend', 'honderdhonderd', 'negentienhonderdnegentigen'];
  ok(typeof spelling.numeral === 'function', 'test/lib/spelling.js n’exporte pas numeral : un nombre écrit en un mot n’y est pas lu');
  NUM_READ.forEach(t => ok(S.known(t), '« ' + t + ' » est un nombre écrit en un mot : l’orthographe doit le connaître'));
  NUM_REFUSED.forEach(t => ok(!S.known(t), '« ' + t + ' » n’est pas un nombre bien écrit : l’orthographe ne doit pas le connaître'));
  ok(S.known('miljoen'), '« miljoen » est listé par OpenTaal : le lecteur de nombres ne le lui retire pas');

  /* Les tables indexées par le néerlandais (TABLES, src/content/index.js) : chacune est chargée,
     et chacune de ses clés est le néerlandais d'un mot ou d'une phrase du cours, tel que son
     premier listage l'écrit. Sinon la valeur ne se pose sur rien, et rien ne le dit. */
  const report = NL.content.tableReport || {};
  (NL.content.TABLES || []).forEach(t => {
    const r = report[t.table];
    ok(!!r, 'src/content/' + t.table + '.js n’est pas chargé : l’inscrire dans SRC (build.sh), après les lexiques');
    ok(!r || r.missing.length === 0, 'src/content/' + t.table + '.js : ' + (r ? r.missing.join(', ') : '') + ' ne correspond à aucun mot ni aucune phrase du cours');
  });
  ok((NL.content.TABLES || []).length > 0, 'NL.content.TABLES est vide ou absent : aucune table n’est contrôlée');
  /* Ce qu'une table pose, le lexique ne l'écrit plus : écrit aux deux endroits, la table
     masquerait le lexique sans rien dire. */
  const MOVED = ['be', 'note', 'also'];
  const written = [];
  RAW.units.forEach(u => ['word', 'phrase'].forEach(kind => (u[kind + 's'] || []).forEach((x, i) =>
    MOVED.forEach(f => { if (x[f] !== undefined && x[f] !== null) written.push(u.id + ':' + kind[0] + i + ' ' + f); }))));
  ok(written.length === 0, written.length + ' champ(s) écrit(s) au lexique (' + written.slice(0, 4).join(', ') + (written.length > 4 ? ', …' : '') +
    ') : leur place est la table de src/content qui pose ce champ');
  console.log('  tables          ' + (NL.content.TABLES || []).map(t => t.table + ' ' + (report[t.table] ? report[t.table].attached : 'absente')).join(', ') +
    ' ; ' + MOVED.join(', ') + ' hors du lexique');

  /* ============================== 2. tout exercice promis se construit */
  /* La séance saute en silence un élément dont l'exercice échoue : un mot peut
     donc n'être jamais drillé sans que rien ne le dise. */
  const blank = () => ({ sel: null, picked: [], input: '', matchSel: null, matchGone: [], matchBad: null, speech: { phase: 'idle', tries: 0, selfRated: null } });
  let pairs = 0, broken = 0, hollow = 0;
  items.forEach(it => {
    (NL.srs.RUNGS[it.kind] || NL.srs.RUNGS.word).forEach((rung, r) => {
      const claimed = rung.filter(n => NL.srs.supports(it, n));
      if (!claimed.length) hollow++;
      claimed.forEach(name => {
        pairs++;
        try {
          const ex = NL.ex.get(name), task = ex.build(it);
          if (!task) throw new Error('build n’a rien rendu');
          if (typeof ex.view(task, blank(), 'ask') !== 'string') throw new Error('view n’a rien rendu');
          if (!ex.answer(task)) throw new Error('aucune réponse attendue');
        } catch (e) {
          broken++;
          ok(false, 'l’échelon ' + r + ' promet « ' + name + ' » pour ' + it.id + ' « ' + it.nl + ' » et ne le construit pas : ' + e.message);
        }
      });
    });
  });
  /* Un échelon où rien n'est possible retombe sur un exercice de secours : toléré,
     mais compté, et le compte ne peut que baisser. */
  const HOLLOW_BUDGET = 3;
  ok(hollow <= HOLLOW_BUDGET, hollow + ' échelons sans aucun exercice possible, budget ' + HOLLOW_BUDGET + ' — baisser le budget, jamais le lever');
  ok(hollow >= HOLLOW_BUDGET, 'seulement ' + hollow + ' échelons de secours : baisser HOLLOW_BUDGET à ' + hollow + ' pour verrouiller le gain');
  ok(pairs > 5000, 'only ' + pairs + ' exercises were built: the content did not load');
  console.log('  exercices       ' + pairs + ' construits, ' + broken + ' échec(s), ' + hollow + ' échelon(s) de secours');

  /* Les leurres de « Comment le dit-on ici ? » (src/content/decoys.js) : deux formes distinctes par
     item, dont aucune n'est une réponse que le cours accepte, pour cet item ou pour un autre :
     son néerlandais, ses formes flamandes, ses « on dit aussi » (NL.ex.accepted). Sinon l'exercice
     compte faux ce qui est juste. Un leurre est faux exprès : l'orthographe ne le lit pas. */
  ok(typeof NL.ex.accepted === 'function', 'NL.ex.accepted n’est pas exporté : les leurres ne se comparent à rien');
  const acceptedForms = new Set([].concat(...items.map(x => (NL.ex.accepted || (() => []))(x))));
  /* Les fautes d'une liste de [id, leurres] : la forme de la valeur, puis chaque leurre accepté. */
  const decoyFaults = list => [].concat(...list.map(([id, d]) => {
    const forms = Array.isArray(d) ? d : [];
    const shape = forms.length === 2 && U.norm(forms[0]) !== U.norm(forms[1]) ? [] : [id + ' : ' + JSON.stringify(d) + ' n’est pas deux formes distinctes'];
    return shape.concat(forms.filter(f => acceptedForms.has(U.norm(f)) || acceptedForms.has(U.norm(U.bare(f))))
      .map(f => id + ' : « ' + f + ' » est une réponse que le cours accepte'));
  }));
  const planted = decoyFaults([['plant:p0', ['Is da alles?', 'hallo']], ['plant:p1', ['Is dat alle?']]]);
  ok(planted.length === 3, 'les leurres plantés donnent ' + planted.length + ' faute(s), pas 3 : ' + planted.join(' ; '));
  const decoyed = items.filter(x => x.decoys);
  const wrongDecoys = decoyFaults(decoyed.map(x => [x.id, x.decoys]));
  ok(wrongDecoys.length === 0, wrongDecoys.length + ' leurre(s) fautif(s) : ' + wrongDecoys.slice(0, 3).join(' ; '));
  console.log('  leurres         ' + decoyed.length + ' item(s) avec leurs leurres, ' + wrongDecoys.length + ' faute(s)');

  /* Un item de « Comment le dit-on ici ? » sans leurres écrits tire ses options au hasard, et la
     bonne se devine. Chacun a les siens, que le genre explanations-be écrit dans src/content/decoys.js. */
  const undecoyed = items.filter(x => NL.srs.supports(x, 'vlaams') && !x.decoys).map(x => x.id);
  ok(undecoyed.length === 0, undecoyed.length + ' item(s) de « Comment le dit-on ici ? » sans leurres écrits : ' + undecoyed.slice(0, 6).join(', '));
  console.log('  sans leurres    ' + undecoyed.length + ' item(s) de « Comment le dit-on ici ? » (exigé : 0)');

  /* L'explication d'un élément (NL.ex.explanation : la note d'un mot ou d'une phrase, la règle d'un
     motif) se lit dans les deux langues d'affichage. Chacun a la sienne : les genres explanations-be
     et explanations écrivent celles des mots et des phrases dans src/content/notes.js. */
  const bilingual = x => !!x && has(x.fr) && has(x.en);
  const unexplained = items.filter(x => !bilingual(NL.ex.explanation(x))).map(x => x.id);
  ok(unexplained.length === 0, unexplained.length + ' item(s) sans explication en français et en anglais : ' + unexplained.slice(0, 6).join(', '));
  console.log('  explications    ' + unexplained.length + ' / ' + items.length + ' item(s) sans explication dans les deux langues (exigé : 0)');

  /* Une réponse libre se note sur ce qu'elle contient, par le barème de la séance
     (NL.ex.rubric). L'exemple, montré après « Vérifier », coche chaque besoin. Et chaque
     besoin a sa réponse manquée (`miss`), qui le manque, lui seul : un besoin que rien ne
     manque ne note rien, et un besoin que sa réponse manquée coche ne se distingue pas. */
  ok(typeof NL.ex.rubric === 'function', 'NL.ex.rubric n’est pas exporté : la réponse libre ne se note pas hors de la séance');
  const rubric = NL.ex.rubric || (() => []);
  const needName = n => '« ' + NL.gloss.of(n.what, 'fr') + ' »';
  const openItems = items.filter(it => it.open);
  let whole = 0, alone = 0;
  openItems.forEach(it => {
    const task = it.open, need = task.need || [];
    const byModel = rubric(task, task.model), lacks = need.filter(n => byModel.indexOf(n.what) < 0);
    ok(lacks.length === 0, it.id + ' : l’exemple « ' + task.model + ' » ne coche pas ' + lacks.map(needName).join(', '));
    if (!lacks.length) whole++;
    need.forEach(n => {
      if (typeof n.miss !== 'string' || !n.miss) { ok(false, it.id + ' : le besoin ' + needName(n) + ' n’a pas de réponse manquée (`miss`)'); return; }
      const met = rubric(task, n.miss), hit = met.indexOf(n.what) >= 0, also = need.filter(m => m !== n && met.indexOf(m.what) < 0);
      ok(!hit, it.id + ' : « ' + n.miss + ' » coche ' + needName(n) + ', le besoin qu’il doit manquer');
      ok(also.length === 0, it.id + ' : « ' + n.miss + ' » manque aussi ' + also.map(needName).join(', ') + ' : il ne doit manquer que ' + needName(n));
      if (!hit && !also.length) alone++;
    });
  });
  ok(openItems.length > 0, 'aucune réponse libre dans le cours : le contrôle est creux');
  console.log('  réponse libre   ' + openItems.length + ' tâches, ' + whole + ' exemples qui cochent tout, ' + alone + ' besoins manqués un à un');

  /* ================= 3. une phrase d'exemple n'emprunte pas en avant */
  /* src/content/examples.js s'impose « du vocabulaire déjà rencontré ». Non
     vérifiée, la règle était tenue six fois sur sept. Les mots-outils ne
     comptent pas : on ne peut pas écrire une phrase sans eux. L'ordre du cours
     et les mots-outils sont dans test/lib/sequence.js, que les outils de contenu
     lisent aussi. */
  const first = sequence.firstUnits(NL.content);
  /* « zijt » n'est le néerlandais d'aucun mot ni d'aucune phrase du cours : ikengij le pose en listant
     le patron g-gegij, dont les exercices le donnent en lacune. Une phrase d'exemple peut l'écrire dès
     ikengij (#99). */
  ok(first.get('zijt') === units.findIndex(u => u.id === 'ikengij'),
    '« zijt » n’est pas enseigné dès ikengij, qui liste g-gegij (#99) : première unité ' + first.get('zijt'));
  let ahead = 0, sentences = 0;
  units.forEach((u, ui) => (u.words || []).forEach(w => (w.drills || []).forEach(d => {
    sentences++;
    if (sequence.ahead(d.nl, ui, first).length) ahead++;
  })));
  /* Révélé par les unités 13–34, qui ont fait monter ce compte de 61 à 129 : chaque phrase comptée en plus
     employait un de leurs mots avant qu'il soit enseigné. Ces 136 phrases sont écrites à la main dans les unités
     1 à 12 ; les phrases sourcées des unités 13 à 34 (plan 4c) n'empruntent rien en avant, Check le refuse avant
     Merge, et ne changent donc pas ce compte : il reste à 136 tant que ces phrases-là ne sont pas corrigées (D26). */
  /* Les règles de grammar.a1c.js l'ont fait monter de 129 à 136 : le trou d'une règle enseigne sa forme à l'unité
     qui la liste, et « werkt » et « blijf » (g-bijzin, g-vraag, à vragen), « wacht » (g-gebiedend, à cafe) font
     emprunter en avant sept phrases qui les écrivaient déjà. Les règles n'ont rien emprunté : un mot de plus est
     enseigné, plus tard que des phrases qui l'ont. */
  /* Les mots de words-a2 (plan 5b1) l'ont fait monter de 136 à 150 : des phrases écrites à la main dans les unités 1 à 34
     employaient déjà des mots que les unités 35 à 56 enseignent. Rien n'a été emprunté en avant. */
  /* Les règles de grammar.a2.js (plan 5b2) l'ont fait monter de 150 à 170 : le trou d'une règle enseigne sa forme à l'unité
     qui la liste, et vingt phrases écrites à la main dans les unités 1 à 34 l'écrivaient déjà. Les voici, chacune sous
     son unité, rangées par la règle dont elle écrit la forme :
     g-staan-liggen (à huren), dix-huit phrases.
       « staat » : thuis « Mijn huis staat in een rustige straat. » ; onderweg « Mijn fiets staat buiten. »,
       « De auto staat in de garage. », « Er staat file richting Brussel. », « De bakker staat rechts. » ; werkbasis
       « Dat staat niet in de planning. », « De code staat op de server. », « Het verslag staat in de mail. » ; winkel
       « Aan de kassa staat een lange rij. », « Die kleur staat u goed. » ; weekend « Er staat veel wind vandaag. ».
       « zit » : werkbasis « Onze klant zit in Antwerpen. », « Ik zit in een vergadering. », « Er zit een fout in de code. »,
       « Het probleem zit in de databank. » ; doen « Ik zit in de auto. ».
       « hangt » : thuis « De sleutel van de garage hangt daar. ». « leg » : doen « Waarom leg je het hier? ».
     g-overtreffend (à sport), une phrase : « beste », bakker « De frieten hier zijn de beste. ».
     g-indirecte-vraag (à praten), une phrase : « bedoelt », kunnen « Is dat wat je bedoelt? ».
     Sept phrases déjà comptées gagnent une forme (« wordt », g-passief, à klachten ; « staat » et « leg »). Aucune règle
     n'a rien emprunté. */
  /* Les phrases de phrases.a2.js (plan 5b3) ne le bougent pas : ce compte lit les phrases d’exemple des mots (drills), et Check refuse avant Merge une phrase qui emprunte en avant ou qu’aucune unité n’enseigne. */
  const AHEAD_BUDGET = 170;
  ok(ahead <= AHEAD_BUDGET, ahead + ' phrases d’exemple empruntent du vocabulaire à une unité ultérieure, budget ' + AHEAD_BUDGET +
    ' — baisser le budget quand on en corrige, jamais le lever (ses seules hausses comptaient des emprunts qui existaient déjà, que d’autres écritures ont révélés : les unités 13–34 de 61 à 129, les règles de grammar.a1c.js de 129 à 136, les mots de words-a2 de 136 à 150, les règles de grammar.a2.js de 150 à 170)');
  ok(ahead >= AHEAD_BUDGET, 'seulement ' + ahead + ' phrases empruntent en avant : baisser AHEAD_BUDGET à ' + ahead + ' pour verrouiller le gain');
  console.log('  séquence        ' + ahead + ' / ' + sentences + ' phrases empruntent en avant (budget ' + AHEAD_BUDGET + ')');

  /* La durée s'écrit en un mot, « hoelang » : le cours ne doit pas enseigner une orthographe ici et
     l'autre là (#128). « Hoe lang » en deux mots reste juste quand il porte sur la longueur ; si une
     leçon l'enseigne un jour, ce contrôle doit nommer la ligne qu'il laisse passer. */
  const CONTENT = path.join(ROOT, 'src', 'content');
  fs.readdirSync(CONTENT).filter(f => /\.js$/.test(f)).forEach(f =>
    fs.readFileSync(path.join(CONTENT, f), 'utf8').split(/\r?\n/).forEach((line, i) =>
      ok(!hoeLang(line), 'src/content/' + f + ':' + (i + 1) + ' écrit « hoe lang » : la durée s’écrit « hoelang »')));

  /* Les phrases sourcées, src/content/sourced.js : tirées de Tatoeba (src, le numéro de la
     phrase) ou écrites pour le cours (src 'gen'), rangées sous le néerlandais du mot tel que son
     premier listage l'écrit. src/content/examples.js, chargé juste après, les pose sur le mot
     comme les siennes : les contrôles 1, 3 et 6 et test/dehet.js les lisent donc comme les
     autres. Ici : chaque clé est un mot du cours qui n'a pas aussi des phrases écrites à la
     main ; chaque phrase a ses cinq champs, un trou que le texte à trous sait cacher, et aucun
     des noms par défaut ; chaque phrase de Tatoeba est créditée dans
     docs/attribution/tatoeba.tsv, et le fichier ne crédite qu'elles ; aucune n'emploie une forme
     que le cours n'a pas encore enseignée. */
  const sourced = (NL.content.byDutch || {}).sourced, sr = NL.content.sourcedReport;
  ok(!!sourced && !!sr, 'src/content/sourced.js n’est pas chargé : l’inscrire dans SRC (build.sh), juste avant src/content/examples.js');
  ok(!sr || sr.missing.length === 0, 'src/content/sourced.js : ' + (sr ? sr.missing.join(', ') : '') + ' ne correspond à aucun mot du cours');
  const FIELDS = ['en', 'fr', 'gap', 'nl', 'src'];
  const credited = [], keys = new Set(), neverTaught = [];
  let fromSource = 0;
  RAW.units.forEach((u, ui) => (u.words || []).forEach((w, i) => {
    if (!sourced || !ownKey(sourced, w.nl) || keys.has(w.nl)) return;
    keys.add(w.nl);
    const where = u.id + ':w' + i + ' « ' + w.nl + ' »';
    ok(Array.isArray(sourced[w.nl]) && sourced[w.nl].length >= 1 && sourced[w.nl].length <= 2, where + ' : une ou deux phrases dans src/content/sourced.js, pas ' + JSON.stringify(sourced[w.nl]));
    if (!Array.isArray(sourced[w.nl])) return;
    ok(JSON.stringify(w.drills || []) === JSON.stringify(sourced[w.nl]), where + ' a des phrases dans src/content/examples.js et dans src/content/sourced.js : les garder à un seul endroit');
    const own = sequence.forms(w, NL);
    sourced[w.nl].forEach((d, j) => {
      fromSource++;
      const at = where + ' phrase ' + (j + 1);
      ok(Object.keys(d).sort().join() === FIELDS.join(), at + ' : ses champs sont ' + Object.keys(d).sort().join(', ') + ', pas ' + FIELDS.join(', '));
      ok((Number.isInteger(d.src) && d.src > 0) || d.src === 'gen', at + ' : src vaut le numéro d’une phrase de Tatoeba ou « gen », pas ' + JSON.stringify(d.src));
      ok(['nl', 'fr', 'en', 'gap'].every(k => oneLine(d[k])), at + ' : nl, fr, en et gap tiennent chacun sur une ligne, non vide, sans blanc autour');
      if (!oneLine(d.nl) || !oneLine(d.gap)) return;
      const cloze = NL.ex.get('cloze').build(Object.assign({}, NL.content.byId(u.id + ':w' + i), { drills: [d] }));
      ok(cloze.gap === d.gap && cloze.shown !== d.nl, at + ' : le texte à trous ne sait pas cacher « ' + d.gap + ' » dans « ' + d.nl + ' »');
      ok(![d.nl, d.fr, d.en].some(s => spelling.named(s, NL)), at + ' : une phrase sourcée n’a ni jeton ni nom par défaut (NL.content.DEFAULTS)');
      const never = sequence.unmet(d.nl, ui, first, new Set([...own, ...tokens(d.gap)]));
      if (never.length) neverTaught.push(at + ' : ' + never.join(', '));
      if (Number.isInteger(d.src)) credited.push(w.nl + '\t' + d.src);
    });
  }));
  const CREDITS = 'word\tnld\tnld_owner\teng\teng_owner\tfra\tfra_owner\tadapted';
  const creditFile = path.join(ROOT, 'docs', 'attribution', 'tatoeba.tsv');
  const rows = fs.existsSync(creditFile) ? fs.readFileSync(creditFile, 'utf8').split(/\r?\n/).filter(l => l && l[0] !== '#') : [];
  ok(rows[0] === CREDITS, 'docs/attribution/tatoeba.tsv manque, ou sa première ligne n’est pas « ' + CREDITS.replace(/\t/g, ' ') + ' »');
  const cells = rows.slice(1).map(l => l.split('\t'));
  cells.forEach(c => ok(c.length === 8 && c.every(x => x !== ''), 'docs/attribution/tatoeba.tsv : « ' + c.join(' ') + ' » n’a pas ses huit colonnes remplies'));
  /* Une traduction écrite pour le cours (D17), que Tatoeba n'a pas, s'écrit « - » dans ses deux colonnes, et adapted nomme sa langue ;
     une phrase garde au moins une traduction de Tatoeba. Les Merges des genres examples et examples-gen l'écrivent ainsi : le fichier
     d'aujourd'hui n'a pas encore de côté écrit, ce contrôle est planté d'abord. */
  const creditFaults = list => [].concat(...list.map(c => {
    const row = '« ' + c.join(' ') + ' » : ', out = [], adapted = c[7] || '';
    [['en', 3, 4], ['fr', 5, 6]].forEach(([l, n, o]) => {
      if (c[n] === '-') {
        if (c[o] !== '-') out.push(row + l + ' : « - », mais un auteur');
        if (adapted.split(' ').indexOf(l) < 0) out.push(row + l + ' : « - », et adapted ne la nomme pas');
      } else if (!/^[1-9]\d*$/.test(c[n] || '')) out.push(row + l + ' : ni « - » ni le numéro d’une phrase de Tatoeba');
    });
    if (c[3] === '-' && c[5] === '-') out.push(row + 'aucune traduction de Tatoeba');
    if (['-', 'en', 'fr', 'en fr'].indexOf(adapted) < 0) out.push(row + 'adapted vaut « - », « en », « fr » ou « en fr »');
    return out;
  }));
  const plantedCredits = creditFaults([['x', '1', '-', '-', '-', '3', '-', '-'], ['x', '1', '-', '-', '-', '-', '-', 'en fr'], ['x', '1', '-', 'a', 'b', '3', '-', 'fr en']]);
  ok(plantedCredits.length === 4, 'les crédits plantés donnent ' + plantedCredits.length + ' faute(s), pas 4 : ' + plantedCredits.join(' ; '));
  ok(creditFaults(cells).length === 0, 'docs/attribution/tatoeba.tsv : ' + creditFaults(cells).join(' ; '));
  /* Les fautes des paires unité et numéro d'un fichier de crédits : une phrase du cours sans crédit, un crédit sans
     phrase, un crédit en double. file dit le fichier de crédits, unitCol la première colonne, where le fichier
     du cours où les phrases se trouvent. */
  const pairFaults = (credited, inFile, file, unitCol, where) => credited.filter(p => inFile.indexOf(p) < 0)
    .map(p => 'la phrase Tatoeba ' + p.split('\t')[1] + ' de ' + unitCol + ' « ' + p.split('\t')[0] + ' » n’est pas créditée dans ' + file + ' : relancer Merge')
    .concat(...inFile.map((p, k) => (credited.indexOf(p) < 0 ? [file + ' crédite la phrase ' + p.split('\t')[1] + ' de ' + unitCol + ' « ' + p.split('\t')[0] + ' », qui n’est pas dans ' + where + ' : relancer Merge'] : [])
      .concat(inFile.indexOf(p) < k ? [file + ' crédite deux fois la phrase ' + p.split('\t')[1] + ' de ' + unitCol + ' « ' + p.split('\t')[0] + ' »'] : [])));
  const plantedPairs = pairFaults(['x\t1', 'x\t3'], ['x\t3', 'x\t2', 'x\t3'], 'f.tsv', 'l’unité', 'g.js');
  ok(plantedPairs.length === 3, 'les crédits plantés donnent ' + plantedPairs.length + ' faute(s), pas 3 : ' + plantedPairs.join(' ; '));
  pairFaults(credited, cells.map(c => c[0] + '\t' + c[1]), 'docs/attribution/tatoeba.tsv', 'du mot', 'src/content/sourced.js').forEach(m => ok(false, m));
  /* Tout mot a une phrase d'exemple, écrite à la main ou sourcée : aucun n'attend plus (D14), et la liste de ceux qui
     attendaient n'existe plus. Un mot listé dans deux unités est un seul élément : seul son premier listage compte. */
  const bareWords = [], seenWord = new Set();
  RAW.units.forEach(u => (u.words || []).forEach((w, i) => {
    if (seenWord.has(w.nl)) return;
    seenWord.add(w.nl);
    if (!(w.drills || []).length) bareWords.push(u.id + ':w' + i + ' « ' + w.nl + ' »');
  }));
  ok(bareWords.length === 0, bareWords.length + ' mot(s) sans phrase d’exemple : ' + bareWords.join(', '));
  /* Une traduction que le cours écrit ou change prend « ’ », jamais « ' » : le côté d'une phrase que son crédit dit adapté
     (en, fr, ou les deux), ou écrit pour le cours (« - » dans ses deux colonnes), et les deux côtés d'une phrase « gen » (D109).
     Un côté de Tatoeba laissé tel quel garde le sien. */
  const straight = [];
  const sidesOf = c => [['en', 3], ['fr', 5]].filter(([l, n]) => c[n] === '-' || (c[7] || '').split(' ').indexOf(l) >= 0).map(x => x[0]);
  const creditOf = (list, key, src) => list.find(c => c[0] === key && c[1] === String(src));
  const checkSides = (at, d, c) => {
    const sides = d.src === 'gen' ? ['en', 'fr'] : (c ? sidesOf(c) : []);
    sides.forEach(l => { if (typeof d[l] === 'string' && d[l].indexOf("'") >= 0) straight.push(at + ' ' + l + ' « ' + d[l] + ' »'); });
  };
  RAW.units.forEach(u => (u.words || []).forEach((w, i) => (w.drills || []).forEach((d, j) => {
    if ('src' in d) checkSides(u.id + ':w' + i + ' phrase ' + (j + 1), d, creditOf(cells, w.nl, d.src));
  })));
  /* Une phrase sourcée n'emploie, hors des formes de son mot et de son trou, que ce que le cours
     a enseigné jusqu'à l'unité du mot (#12, récit 39) : pas une forme jamais enseignée, pas même
     fléchie d'un mot vu (test/lib/sequence.js dit pourquoi). Check le tient phrase par phrase ;
     ce contrôle le tient ensuite, quand le cours change autour d'elles. Zéro, pas un budget. */
  ok(neverTaught.length === 0, neverTaught.length + ' phrase(s) sourcée(s) emploient ce que le cours n’a pas encore enseigné à l’unité de leur mot : ' +
    neverTaught.join(' ; ') + ' — enseigner la forme plus tôt, ou retirer la phrase');
  /* Une phrase posée dans sourced.js donne au mot les exercices de phrase : une page chargée avec,
     à la place de sourced.js dans SRC, une table d'une seule phrase pour un mot qui n'en a pas
     d'écrite à la main, le montre. */
  const lone = items.find(it => it.kind === 'word' && it.art && it.nl.indexOf('{') < 0 && U.tiles(it.nl).length < 3 && (it.drills || []).every(d => 'src' in d));
  const seeded = { [lone.nl]: [{ nl: 'Waar is ' + lone.nl + ' nu?', fr: '-', en: '-', gap: U.bare(lone.nl), src: 1 }] };
  const TMP = fs.mkdtempSync(path.join(require('os').tmpdir(), 'vlaams-sourced-'));
  fs.writeFileSync(path.join(TMP, 'sourced.js'), 'NL.content.byDutch = NL.content.byDutch || {};\nNL.content.byDutch[\'sourced\'] = ' + JSON.stringify(seeded) + ';\n');
  const P = browser.open({ root: ROOT, seed: browser.SEED, skip: [browser.APP],
    files: browser.sources(ROOT).map(f => (f === 'src/content/sourced.js' ? path.join(TMP, 'sourced.js') : f)) }).NL;
  const pit = P.content.byId(lone.id);
  ok(JSON.stringify(pit.drills) === JSON.stringify(seeded[lone.nl]) && P.srs.supports(pit, 'cloze') && P.ex.get('cloze').build(pit).gap === U.bare(lone.nl),
    'une phrase de src/content/sourced.js ne donne pas à ' + lone.id + ' « ' + lone.nl + ' » son texte à trous');
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log('  sourcées        ' + fromSource + ' phrase(s) sur ' + keys.size + ' mot(s), ' + credited.length + ' de Tatoeba créditée(s)');

  /* Les phrases prises dans Tatoeba, src/content/phrases.a1c.js (plan 4c) et phrases.a2.js : chacune porte src, le
     numéro de sa phrase, et une ligne du fichier de crédit de son fichier (docs/attribution/tatoeba-phrases.tsv, et
     tatoeba-phrases.a2.tsv pour A2) la crédite sous son unité ; chaque fichier ne crédite que les siennes, une fois
     chacune, et ses lignes ont la forme de celles de tatoeba.tsv (creditFaults), unit pour word. */
  const PCREDITS = 'unit\tnld\tnld_owner\teng\teng_owner\tfra\tfra_owner\tadapted';
  const phraseCredits = (credit, lo, hi, where) => {
    const pFile = path.join(ROOT, 'docs', 'attribution', credit), name = 'docs/attribution/' + credit;
    const pRows = fs.existsSync(pFile) ? fs.readFileSync(pFile, 'utf8').split(/\r?\n/).filter(l => l && l[0] !== '#') : [];
    ok(pRows[0] === PCREDITS, name + ' manque, ou sa première ligne n’est pas « ' + PCREDITS.replace(/\t/g, ' ') + ' »');
    const cells = pRows.slice(1).map(l => l.split('\t'));
    cells.forEach(c => ok(c.length === 8 && c.every(x => x !== ''), name + ' : « ' + c.join(' ') + ' » n’a pas ses huit colonnes remplies'));
    const wrong = creditFaults(cells);
    ok(wrong.length === 0, name + ' : ' + wrong.join(' ; '));
    const credited = [];
    RAW.units.filter(u => u.n >= lo && u.n <= hi).forEach(u => (u.phrases || []).forEach((p, i) => {
      ok(Number.isInteger(p.src) && p.src > 0, u.id + ':p' + i + ' « ' + p.nl + ' » : src vaut le numéro d’une phrase de Tatoeba, pas ' + JSON.stringify(p.src));
      credited.push(u.id + '\t' + p.src);
    }));
    pairFaults(credited, cells.map(c => c[0] + '\t' + c[1]), name, 'l’unité', where).forEach(m => ok(false, m));
    return { credited, cells };
  };
  const pA1 = phraseCredits('tatoeba-phrases.tsv', 13, 34, 'src/content/phrases.a1c.js');
  const pA2 = phraseCredits('tatoeba-phrases.a2.tsv', 35, 56, 'src/content/phrases.a2.js');
  console.log('  phrases         ' + (pA1.credited.length + pA2.credited.length) + ' phrase(s) de Tatoeba dans les unités, ' +
    (pA1.cells.length + pA2.cells.length) + ' créditée(s) (A1 ' + pA1.credited.length + ', A2 ' + pA2.credited.length + ')');

  RAW.units.forEach(u => (u.phrases || []).forEach((p, i) => {
    if (Number.isInteger(p.src)) checkSides(u.id + ':p' + i, p, creditOf((u.n <= 34 ? pA1 : pA2).cells, u.id, p.src));
  }));
  ok(straight.length === 0, straight.length + ' côté(s) écrit(s) ou changé(s) par le cours avec une apostrophe droite au lieu de « ’ » : ' + straight.join(' ; '));

  /* ========================================================== 4. alias */
  /* Un mot ou une phrase listé dans deux unités est un seul élément : build() garde le
     premier listage, dans l'ordre du cours, et fait des suivants ses alias. Sinon il serait
     drillé deux fois en parallèle, et compterait deux fois pour le seuil qui ouvre l'unité
     suivante. On compare le néerlandais, jamais l'identifiant, qui change dès qu'on insère
     un mot. */

  /* Les listages d'un même mot ou d'une même phrase disent la même chose : les mêmes sens
     dans chaque langue, le même article. Une fois les suivants devenus des alias, seul le
     premier se montre : ce qu'un alias dirait seul serait perdu sans bruit. Un groupe, c'est
     le genre d'élément et le néerlandais tel qu'il est écrit, jetons compris, sans casse ni
     ponctuation. La variante flamande et la remarque ne sont plus au lexique (MOVED, plus
     haut) : src/content/be.js et src/content/notes.js en tiennent une par élément. */
  const listings = new Map();
  RAW.units.forEach(u => ['word', 'phrase'].forEach(kind => (u[kind + 's'] || []).forEach((x, i) => {
    const key = kind + '|' + U.norm(x.nl);
    if (!listings.has(key)) listings.set(key, []);
    listings.get(key).push(Object.assign({}, x, { id: u.id + ':' + kind[0] + i }));
  })));
  const senseSet = (x, l) => [...new Set(NL.gloss.senses(x, l))].sort().join(' / ');
  const orNull = v => (v === undefined ? null : v);
  let twice = 0, disagree = 0;
  listings.forEach(group => {
    if (group.length < 2) return;
    twice++;
    const first = group[0];
    group.slice(1).forEach(x => {
      const differ = NL.gloss.LANGS.filter(l => senseSet(x, l) !== senseSet(first, l))
        .map(l => l + ' « ' + NL.gloss.of(x, l) + ' » / « ' + NL.gloss.of(first, l) + ' »')
        .concat(['art'].filter(k => orNull(x[k]) !== orNull(first[k])));
      if (differ.length) disagree++;
      ok(!differ.length, x.id + ' « ' + x.nl + ' » est un alias de ' + first.id + ' et ne dit pas la même chose : ' + differ.join(', '));
    });
  });
  ok(twice > 0, 'aucun élément listé deux fois : le contrôle des alias ne compare rien');
  console.log('  alias           ' + twice + ' élément(s) listé(s) deux fois, ' + disagree + ' en désaccord');

  /* Une seule fiche par groupe : le premier listage est l'élément et porte les ids des
     suivants dans `aliases` ; l'id d'un alias trouve l'élément, pour que ses fiches et ses
     réponses déjà écrites se lisent comme les siennes. Seul le premier est construit : il
     n'est servi, compté et ouvert qu'une fois, dans l'unité qui l'enseigne d'abord. */
  let listed = 0;
  listings.forEach(group => {
    listed += group.length;
    const first = group[0], it = NL.content.byId(first.id), others = group.slice(1).map(x => x.id);
    ok(!!it && JSON.stringify(it.aliases || []) === JSON.stringify(others),
      first.id + ' « ' + first.nl + ' » a pour alias ' + JSON.stringify(it && it.aliases) + ', pas ' + JSON.stringify(others));
    others.forEach(id => ok(NL.content.byId(id) === it,
      id + ' se lit comme ' + (NL.content.byId(id) || {}).id + ', pas comme son premier listage ' + first.id));
  });
  const built = items.filter(it => it.unit !== 'eigen' && it.kind !== 'pattern').length;
  ok(built === listings.size, built + ' mots et phrases construits pour ' + listings.size + ' distincts : un alias est construit à part');
  console.log('  une fiche       ' + listed + ' listages, ' + built + ' mots et phrases construits, ' + listings.size + ' distincts');

  /* ====================================== 5. chaque id garde son néerlandais */
  /* Les ids sont des positions (« overleven:w3 ») : insérer, retirer ou déplacer un
     mot donne son historique à un autre. Ajouter en fin d'unité passe ; une
     correction du néerlandais met à jour test/data/ids.tsv dans le même commit. */
  const IDS = path.join(__dirname, 'data', 'ids.tsv');
  const pinned = fs.existsSync(IDS) ? fs.readFileSync(IDS, 'utf8').split(/\r?\n/).filter(Boolean).map(l => l.split('\t')) : [];
  ok(pinned.length > 0, 'test/data/ids.tsv absent ou vide');
  let moved = 0;
  pinned.forEach(([id, nl]) => {
    const it = NL.content.byId(id);
    if (!it || it.nl !== nl) { moved++; ok(false, id + ' devait être « ' + nl + ' », est ' + (it ? '« ' + it.nl + ' »' : 'absent')); }
  });
  console.log('  ids             ' + (pinned.length - moved) + ' / ' + pinned.length + ' à leur place');

  /* ============================================ 6. l'anglais qui reste dû */
  /* Chaque sens et chaque texte du cours doit porter un `en`. Il ne reste rien à écrire. */
  ok(JSON.stringify(RAW).indexOf('{naam}') >= 0, 'RAW n’a pas été pris avant la première construction : {naam} a disparu');
  const batches = { lexiqueA1: [], lexiqueA1b: [], lexiqueA1c: [], exemples: [], grammaire: [], references: [], scenarios: [] };
  const lexique = n => (n <= 6 ? 'lexiqueA1' : n <= 12 ? 'lexiqueA1b' : 'lexiqueA1c');
  RAW.units.forEach((u, i) => owed(u, 'units[' + i + ']', '', []).forEach(r => {
    if (/\.drills\[/.test(r.where)) batches.exemples.push(r);
    else batches[lexique(u.n)].push(r);
  }));
  ['patterns', 'openTasks'].forEach(k => owed(RAW[k], k, '', []).forEach(r => batches.grammaire.push(r)));
  ['register', 'hetRules', 'deRules', 'sheets'].forEach(k => owed(RAW[k], k, '', []).forEach(r => batches.references.push(r)));
  owed(RAW.scenarios, 'scenarios', '', []).forEach(r => batches.scenarios.push(r));
  /* La note d'un mot vit dans src/content/notes.js, sous le néerlandais de son premier listage :
     elle va au lot de l'unité qui l'enseigne d'abord. */
  const unitOf = new Map();
  RAW.units.forEach(u => ['words', 'phrases'].forEach(k => (u[k] || []).forEach(x => { if (!unitOf.has(x.nl)) unitOf.set(x.nl, u.n); })));
  const tabled = owedTables(RAW, []);
  tabled.forEach(r => batches[lexique(unitOf.get(r.nl))].push(r));
  ok(tabled.length > 0, 'aucune note lue dans src/content/notes.js : le contrôle 6 ne la voit pas');
  /* La tâche ouverte d'une phrase vit dans src/content/open.phrases.js : son ask et ses what doivent
     leur anglais, et chacun se relit par son chemin. */
  const phraseTasks = Object.keys((NL.content.byDutch || {})['open.phrases'] || {}).length;
  const phraseProse = tabled.filter(r => r.where.indexOf('byDutch["open.phrases"]') === 0).length;
  ok(phraseTasks === 0 || phraseProse >= 2 * phraseTasks, phraseTasks + ' tâches de phrase dans src/content/open.phrases.js, ' +
    phraseProse + ' textes lus : il en faut au moins deux par tâche, son ask et un what');
  const left = [];
  Object.keys(batches).forEach(b => batches[b].filter(r => !r.ok).forEach(r => left.push(b + ' ' + r.where)));
  ok(left.length === 0, 'rien n’est dû : ' + left.length + ' anglais manquent   [' + left.slice(0, 3).join(', ') + ']');
  console.log('  anglais dû     ' + left.length + ' (rien n’est dû)');
  /* La fiche de grammaire : la 1re ligne du groupe de l'ordre des mots nomme la manière entre le temps
     et le lieu (D46, D63), et le groupe garde quatre lignes. */
  const grammatica = NL.content.sheets.filter(c => c.id === 'grammatica')[0];
  const ordre = grammatica ? grammatica.groups.filter(g => g.h.en === 'Word order')[0] : null;
  ok(!!ordre, 'ordre des mots : le groupe « Word order » de la fiche grammatica est absent');
  const ligne = ordre ? ordre.rows[0] : {};
  ok(ligne.nl === 'Ik ga morgen met de trein naar Brussel.', 'ordre des mots, 1re ligne : nl attendu « Ik ga morgen met de trein naar Brussel. », lu « ' + ligne.nl + ' »');
  ok(ligne.fr === 'sujet - verbe - temps - manière - lieu', 'ordre des mots, 1re ligne : fr attendu « sujet - verbe - temps - manière - lieu », lu « ' + ligne.fr + ' »');
  ok(ligne.en === 'subject - verb - time - manner - place', 'ordre des mots, 1re ligne : en attendu « subject - verb - time - manner - place », lu « ' + ligne.en + ' »');
  ok(ordre && ordre.rows.length === 4, 'ordre des mots : quatre lignes attendues, lu ' + (ordre ? ordre.rows.length : 'aucune'));
  /* La séance de contrôle relit chaque endroit par son `where` (test/tools/check-files.js) : chacun
     désigne quelque chose, et un chemin qui ne désigne rien s'arrête au lieu de donner une ligne vide. */
  const lost = [];
  Object.keys(batches).forEach(b => batches[b].forEach(r => { try { at(RAW, r.where); } catch (e) { lost.push(r.where); } }));
  ok(lost.length === 0, 'where : ' + lost.length + ' chemins de owed() ne désignent rien   [' + lost.slice(0, 3).join(', ') + ']');
  let refused = '';
  try { at(RAW, 'units[0].nowhere[3]'); } catch (e) { refused = e.message; }
  ok(refused.indexOf('units[0].nowhere[3]') >= 0, 'where : at() rend une valeur pour un chemin qui ne désigne rien');

  /* Parcours de RAW : tout objet qui porte un `en` porte un `fr`, et les mêmes chiffres et {jetons}. */
  let lonely = 0, drift = 0;
  ok(sig('{naam} arrive à 3 h') === sig('Arrives at 3, {naam}'), 'sig : un jeton et un chiffre dans un autre ordre ne sont pas une dérive');
  ok(sig('3 h') !== sig('4 h'), 'sig : un chiffre qui change reste une dérive');
  tree.visitCourse(RAW, (v, key, where) => {
    if (!v || typeof v !== 'object') return;
    if (typeof v.en === 'string' && typeof v.fr !== 'string') { lonely++; ok(false, 'un `en` sans `fr` : ' + where); }
    if (typeof v.en === 'string' && typeof v.fr === 'string' && sig(v.fr) !== sig(v.en)) {
      drift++; ok(false, 'les chiffres ou les {jetons} diffèrent entre fr et en : ' + where + '  « ' + v.fr + ' » / « ' + v.en + ' »');
    }
  });
  console.log('  anglais        ' + lonely + ' sans fr, ' + drift + ' chiffre(s) ou jeton(s) qui diffèrent');

  /* Les gardes sur l'anglais écrit. */
  const G = NL.gloss, glossed = items.filter(it => it.unit !== 'eigen' && it.kind !== 'pattern' && G.has(it, 'en'));
  const bySense = new Map();
  glossed.forEach(it => G.senses(it, 'en').forEach(s => { if (!bySense.has(s)) bySense.set(s, []); bySense.get(s).push(it); }));
  /* Les paires d'éléments qui partagent un sens anglais sans partager de sens français ni néerlandais. */
  const clashes = its => {
    const out = [];
    for (let i = 0; i < its.length; i++) for (let j = i + 1; j < its.length; j++) if (!G.sameSense(its[i], its[j])) out.push([its[i], its[j]]);
    return out;
  };
  { const A = { id: 'A', nl: 'aa', fr: 'x / y', en: 'e' }, Bb = { id: 'B', nl: 'bb', fr: 'x', en: 'e' }, C = { id: 'C', nl: 'cc', fr: 'y', en: 'e' };
    const found = clashes([A, Bb, C]);
    ok(found.length === 1 && found[0][0].id === 'B' && found[0][1].id === 'C',
      'clashes : B et C partagent un sens anglais sans sens français commun, la garde doit le dire'); }
  bySense.forEach((its, s) => clashes(its).forEach(p => {
    ok(false, 'même anglais « ' + s + ' » pour deux éléments sans sens français ni néerlandais commun : ' +
      p[0].id + ' « ' + p[0].nl + ' » et ' + p[1].id + ' « ' + p[1].nl + ' »');
  }));
  /* Le néerlandais u/uw glosé « you » : en Flandre, u est aussi le tutoiement, et c'est le français qui le dit. */
  ok(uTag('C’était comment, ton week-end ?') === '(informal, Flemish u)', 'uTag : « ton » est un tutoiement');
  ok(uTag('Et vous ?') === '(formal)', 'uTag : « vous » est formel');
  ok(uTag('Je t’appelle demain.') === '(informal, Flemish u)', 'uTag : « t’ » est un tutoiement');
  ok(uTag('Il a mis la table') === '(formal)', 'uTag : « ta » ne se lit pas au milieu d’un mot');
  glossed.forEach(it => {
    if (G.wordClass(it, 'fr') === 'verb') ok(/^to\s+\S/i.test(it.en), it.id + ' « ' + it.nl + ' » est un verbe en français, et son anglais « ' + it.en + ' » ne commence pas par « to »');
    if (hasU(it.nl) && /\byou(r)?\b/i.test(it.en)) { const t = uTag(it.fr);
      ok(it.en.indexOf(t) >= 0, it.id + ' « ' + it.nl + ' » : « ' + it.en + ' » doit porter « ' + t + ' » (« (informal, Flemish u) » si le français tutoie, « (formal) » sinon)'); }
    if (it.art) ok(!/^(the|an|a)\s/i.test(it.en), it.id + ' « ' + it.nl + ' » est un nom : « ' + it.en + ' » ne prend pas d’article');
  });
  /* Toute autre ligne du cours (référence, scénarios, phrases d'exemple…) dont l'anglais porte déjà une étiquette
     de registre : si son néerlandais a u/uw, l'étiquette doit être la bonne. Une ligne sans étiquette n'est pas tenue d'en prendre une. */
  tree.visitCourse(RAW, (v, key, where) => {
    if (!v || typeof v.nl !== 'string' || typeof v.fr !== 'string' || typeof v.en !== 'string' || !hasU(v.nl)) return;
    if (!/\((formal|informal)/.test(v.en)) return;
    const t = uTag(v.fr);
    ok(v.en.indexOf(t) >= 0, where + ' « ' + v.nl + ' » : « ' + v.en + ' » doit porter « ' + t + ' »');
  });
  /* Une note qui cite « kunde » à côté d'un « u » (« kunt u ») cite aussi « kunt ge » : « kunde » est « kunt ge »
     contracté, et c'est le « ge » flamand qui vaut pour u comme pour je. « Kunde » qui remplacerait « kunt u » est
     l'erreur que #12 corrige (issuecomment-6338329078). */
  { ok(wrongKunde('À l’oral, « kunde » remplace « kunt u ».') && wrongKunde('“Kunde” covers “kunt u”.') &&
      !wrongKunde('« Kunde » est « kunt ge » contracté, pas « kunt u ».') && !wrongKunde('« Kunde » se dit à l’oral.'),
      'kunde : la garde doit voir « kunde » cité avec « kunt u » sans « kunt ge », et cela seul');
    const notes = (NL.content.byDutch || {}).notes || {};
    let kunde = 0;
    Object.keys(notes).forEach(nl => ['fr', 'en'].forEach(l => {
      const s = (notes[nl] || {})[l];
      if (typeof s !== 'string' || !citesKunde(s)) return;
      kunde++;
      ok(!wrongKunde(s), 'la note (' + l + ') de « ' + nl + ' » cite « kunde » et un « u » sans « kunt ge » : « kunde » est « kunt ge » contracté, pas « kunt u » : « ' + s + ' »');
    }));
    ok(kunde > 0, 'aucune note ne cite « kunde » : la garde est creuse'); }
  /* Dans l'explication d'un point de grammaire, un <i> dont le texte est le même en français et en anglais est du
     néerlandais (<i>Morgen ik ga</i>) ; <i>element</i> / <i>élément</i> diffèrent, c'est de la prose. Il porte class="nl",
     que NL.gloss.prose déclare nl-BE : le cours n'écrit aucun lang="…". */
  { let seenI = 0;
    /* Chaque <i> sans balise dedans : la balise entière, et son texte, lu dans la balise même. */
    const iTags = s => Array.from(String(s).matchAll(/<i(?:\s[^>]*)?>([^<]*)<\/i>/g), m => ({ tag: m[0], text: m[1] }));
    (RAW.patterns || []).forEach(g => {
      const ex = g.explain;
      if (!ex || typeof ex.fr !== 'string' || typeof ex.en !== 'string') return;
      const en = iTags(ex.en).map(i => i.text);
      iTags(ex.fr).forEach(i => {
        seenI++;
        if (en.indexOf(i.text) >= 0) ok(/^<i\s[^>]*class="nl"/.test(i.tag), g.id + ' : « ' + i.text + ' » est du néerlandais dans <i> : lui donner class="nl"');
      });
    });
    ok(seenI > 0, 'aucun <i> dans les explications de grammaire : le contrôle est creux'); }
  /* Une conversation tutoie l'apprenant, comme les six premières (#135) : son français à lui (blurb, outro, la
     consigne et l'indice d'un tour, la note d'un choix) ne dit ni « vous », ni « votre », ni « vos », ni un impératif
     en -ez. Ce qui rend le u d'un néerlandophone garde « vous » : une parenthèse qui traduit une citation en u ou
     en « alstublieft », que la garde ôte avant de lire, comme « rendez-vous », qui est un nom. Les répliques et les
     choix ne sont pas lus : ce sont les mots des personnages. */
  {
    [['Commandez une boisson.', 'un impératif en -ez'], ['Vous payez.', '« vous »'], ['Donne votre nom.', '« votre »'],
      ['Range vos affaires.', '« vos »'], ['Dites merci.', '« dites »'], ['Faites-le.', '« faites »'], ['Écoutez.', 'un impératif en -ez']]
      .forEach(c => ok(vouvoie(c[0]), 'vouvoie : la garde doit voir ' + c[1] + ' dans « ' + c[0] + ' »'));
    [['Commande une boisson, chez le boulanger.', '« chez »'], ['Ton rendez-vous est à dix heures.', '« rendez-vous »'],
      ['Assez, c’est un nez.', '« assez » et « nez »'], ['« Wat raadt u aan? » (Que conseillez-vous ?) se dit au café.', 'la traduction d’un u néerlandais'],
      ['« alstublieft » (s’il vous plaît)', 'la traduction de « alstublieft »']]
      .forEach(c => ok(!vouvoie(c[0]), 'vouvoie : la garde doit laisser passer ' + c[1] + ' dans « ' + c[0] + ' »'));
    let seen = 0;
    (RAW.scenarios || []).forEach(sc => {
      const fields = [['blurb', sc.blurb], ['outro', sc.outro]];
      (sc.steps || []).forEach((st, i) => {
        if (!st.you) return;
        fields.push(['steps[' + i + '].ask', st.you.ask], ['steps[' + i + '].hint', st.you.hint]);
        (st.you.choices || []).forEach((c, j) => fields.push(['steps[' + i + '].choices[' + j + '].note', c.note]));
      });
      fields.forEach(f => {
        if (!f[1] || typeof f[1].fr !== 'string') return;
        seen++;
        ok(!vouvoie(f[1].fr), sc.id + ' ' + f[0] + ' vouvoie l’apprenant, que les conversations tutoient (#135) : « ' + f[1].fr + ' »');
      });
    });
    ok(seen > 0, 'aucun français de conversation adressé à l’apprenant : la garde du tutoiement est creuse'); }
  console.log('  gardes         ' + glossed.length + ' éléments glosés en anglais contrôlés');

  /* ======================================================== 7. les textes de Lezen */
  /* Un texte par unité, sous l'id de l'unité (src/content/texts.js, D34–D36) : chacun tenu aux règles
     de test/lib/texts.js. Chaque règle voit d'abord son texte cassé exprès : une garde qui ne voit
     rien ne garde rien. */
  {
    const TX = require('./lib/texts'), K = TX.facts(NL, ROOT), tb = NL.content.unitTexts || {};
    ok(tb === (NL.content.byDutch || {}).texts, 'NL.content.unitTexts n’est pas la table src/content/texts.js : l’inscrire dans SRC (build.sh), avant src/content/index.js');
    /* Un texte juste de l'unité 1, puis chaque règle cassée une fois. « Hallo » est un mot de l'unité 1
       (overleven:w0) ; « ik » et « ben » s'y lisent dans la phrase overleven:p0. */
    const S1 = TX.sample(units[0].id);
    const base = () => Array.from({ length: 10 }, () => JSON.parse(JSON.stringify(S1)));
    ok(TX.problems(base(), 0, K).length === 0, 'texte témoin : ' + TX.problems(base(), 0, K).join(' ; '));
    const broken = (what, patch, want, ui) => {
      const t = base(); patch(t);
      const got = TX.problems(t, ui || 0, K);
      ok(got.some(r => r.indexOf(want) >= 0), 'garde des textes, ' + what + ' : attendu « ' + want + ' », obtenu ' + JSON.stringify(got));
    };
    broken('un id inconnu', t => { t[0].words[0] = 'overleven:w99'; }, 'which is no item of the course');
    broken('une phrase qui n’écrit pas le mot', t => { t[0].words[0] = 'overleven:p0'; }, 'which does not write it');
    broken('un mot sans entrée', t => { t[0].words.pop(); }, 'words gives one entry per word of nl');
    broken('une traduction manquante', t => { delete t[0].en; }, 'holds nl, fr, en and words');
    broken('une traduction vide', t => { t[0].fr = ''; }, 'fr is one line');
    broken('un jeton perdu en traduction', t => { t[0].en = 'Hello, I am Tom.'; }, 'the same numbers and tokens');
    broken('un nom par défaut', t => { t[0].nl = 'Hallo, ik ben Tom.'; t[0].fr = 'Bonjour, je suis Tom.'; t[0].en = 'Hello, I am Tom.'; }, 'is a default name');
    broken('un mot nu sans glose', t => { t[0].nl = 'Hallo, ik ben moe.'; t[0].fr = 'Bonjour, je suis fatigué.'; t[0].en = 'Hello, I am tired.'; }, 'which is for a token, a number or a name');
    broken('une glose pour un mot du cours', t => { t[0].words[0] = { fr: 'bonjour', en: 'hello' }; }, 'name that item, not a gloss of its own');
    broken('une glose pour un nom du cours, écrit avec son article', t => { t[1].nl = 'Hallo, ik ben {naam}, buurvrouw.'; t[1].words.push({ fr: 'la voisine', en: 'the neighbour' }); }, 'is taught by thuis:w4');
    broken('un nom par défaut glosé', t => { t[1].nl = 'Hallo, ik ben {naam}, Tom.'; t[1].words.push({ fr: 'Tom', en: 'Tom' }); }, 'is a default name');
    broken('un guillemet droit', t => { t[0].en = 'Hello, I am "{naam}".'; }, 'no straight quote');
    broken('un mot du cours à trait d’union pris pour un nom', t => { t[1].nl = 'Hallo, ik ben {naam}, Java-ontwikkelaar.'; t[1].fr = 'Bonjour, je suis {naam}, développeur Java.'; t[1].en = 'Hello, I am {naam}, Java developer.'; t[1].words.push(null); }, 'is taught by unit', K.items.get('werkbasis:p1').ui);
    /* Une phrase couvre ses mots tels que le texte les lit : « collega’s » entier. */
    { const t = base(), P = [...K.items.keys()].find(id => K.items.get(id).kind === 'phrase' && K.items.get(id).nl === 'Mijn collega’s spreken allemaal Nederlands.');
      t[0] = { nl: K.items.get(P).nl, fr: 'Mes collègues parlent tous néerlandais.', en: 'My colleagues all speak Dutch.', words: [P, P, P, P, P] };
      ok(TX.problems(t, K.items.get(P).ui, K).length === 0, 'garde des textes : une phrase couvre « collega’s » : ' + TX.problems(t, K.items.get(P).ui, K).join(' ; ')); }
    broken('une apostrophe droite', t => { t[0].fr = 'Bonjour, c\'est {naam}.'; }, 'straight apostrophe');
    /* Le français suit la typographie de l'app (#213) : l'espace insécable (U+00A0) devant « ? », « ! », « : », « ; » et « » »,
       et après « « » ; une espace simple est refusée, une par phrase, en disant la marque. « : » entre deux chiffres fait exception. */
    { const NB = '\u00a0', one = fr => { const t = base(); t[0].fr = fr; return TX.problems(t, 0, K); };
      [['?', 'Bonjour, qui est {naam} ?', 'before « ? »'], ['!', 'Bonjour, {naam} !', 'before « ! »'], [':', 'Bonjour : {naam}.', 'before « : »'],
        ['»', 'Bonjour, «' + NB + '{naam} ».', 'before « » »'], ['«', 'Bonjour, « {naam}' + NB + '».', 'after « « »'], [';', 'Bonjour ; {naam}.', 'before « ; »']].forEach(([m, fr, want]) => {
        const got = one(fr);
        ok(got.length === 1 && got[0].indexOf('sentence 1: fr has a plain space ' + want + ': write a no-break space') === 0, 'garde des textes, espace simple à côté de « ' + m + ' » : attendu « ' + want + ' », obtenu ' + JSON.stringify(got));
      });
      ['Bonjour, qui est {naam}' + NB + '?', 'Bonjour, {naam}' + NB + '!', 'Bonjour' + NB + ': {naam}.', 'Bonjour' + NB + '; {naam}.', 'Bonjour, «' + NB + '{naam}' + NB + '».']
        .forEach(fr => ok(one(fr).length === 0, 'garde des textes, le français avec ses espaces insécables passe : ' + JSON.stringify(fr) + ' : ' + one(fr).join(' ; ')));
      { const t = base(), nl = 'Hallo, 10:30.', ws = K.textWords(nl);
        t.push({ nl, fr: 'Bonjour, 10 : 30.', en: 'Hello, 10:30.', words: [S1.words[0]].concat(ws.slice(1).map(() => null)) });
        ok(TX.problems(t, 0, K).length === 0, 'garde des textes : « : » entre deux chiffres garde son espace simple : ' + TX.problems(t, 0, K).join(' ; ')); }
    }
    broken('un mot inconnu de l’orthographe', t => { t[1].nl = 'Hallo, ik ben {naam} zqxw.'; t[1].words.push({ fr: 'zqxw', en: 'zqxw' }); }, 'is not a known Dutch form');
    /* Le meilleur élément (#161) : un mot qu'enseigne un élément d'un seul mot, déjà vu, nomme cet élément et non
       une phrase ; « de » et « het » devant un nom déjà vu de cet article nomment ce nom, et nommant un mot, un nom,
       hors ce nom tel qu'il s'écrit derrière l'autre article (« de ramen » nomme bien « het raam ») ; les mots à
       plusieurs sens (SENSES, dans test/lib/texts.js) gardent leur phrase. La garde vit à part, dans TX.refs. */
    const brokenRefs = (what, sentence, ui, want) => {
      const got = TX.refs([sentence], ui, K);
      ok(want === '' ? got.length === 0 : got.some(r => r.indexOf(want) >= 0), 'garde des références, ' + what + ' : attendu ' + (want === '' ? 'rien' : '« ' + want + ' »') + ', obtenu ' + JSON.stringify(got));
    };
    /* Les mots à plusieurs sens, pour les deux blocs qui suivent : la liste écrite, et non lue de test/lib/texts.js,
       pour qu'un mot ôté de SENSES fasse échouer ses lignes. */
    const MANY = ['dat', 'weer', 'op', 'werk', 'half', 'een', 'in', 'met', 'wat', 'al', 'over', 'aan'];
    { const IK = K.wordItem.get('ik'), BUUR = K.wordItem.get('buurvrouw'), RAAM = K.wordItem.get('raam');
      const uiOf = id => K.items.get(id).ui;
      ok(TX.refs(base(), 0, K).length === 0, 'texte témoin, références : ' + TX.refs(base(), 0, K).join(' ; '));
      brokenRefs('« ik » d’une phrase, son mot pas encore vu', S1, uiOf(IK) - 1, '');
      brokenRefs('« ik » d’une phrase, son mot déjà vu', S1, uiOf(IK), '« ik » is taught by ' + IK);
      /* Chaque mot à plusieurs sens, nommé par la première phrase qui l'écrit, à l'unité où son élément d'un seul mot
         est déjà vu. */
      const phraseOf = (...ws) => [...K.items].filter(([, y]) => y.kind === 'phrase' && ws.every(w => K.textWords(y.nl).some(x => x.toLowerCase() === w))).sort((a, b) => a[1].ui - b[1].ui).map(([id]) => id)[0];
      MANY.forEach(w => brokenRefs('« ' + w + ' » garde sa phrase ' + phraseOf(w), { nl: 'Hallo, ' + w + '.', fr: 'Bonjour.', en: 'Hello.', words: [units[0].id + ':w0', phraseOf(w)] }, uiOf(K.wordItem.get(w)), ''));
      const PDE = phraseOf('de'), PHET = phraseOf('het'), PWERK = phraseOf('het', 'werk');
      brokenRefs('l’article d’un nom déjà vu, nommé par une phrase', { nl: 'Hallo, de buurvrouw.', fr: 'Bonjour, la voisine.', en: 'Hello, the neighbour.', words: [units[0].id + ':w0', PDE, BUUR] }, uiOf(BUUR), 'is the article of « buurvrouw », taught by ' + BUUR);
      brokenRefs('l’article d’un nom pas encore vu', { nl: 'Hallo, de buurvrouw.', fr: 'Bonjour, la voisine.', en: 'Hello, the neighbour.', words: [units[0].id + ':w0', PDE, { fr: 'voisine', en: 'neighbour' }] }, uiOf(BUUR) - 1, '');
      brokenRefs('l’article d’une phrase devant un nom de l’autre article', { nl: 'Hallo, het buurvrouw.', fr: 'Bonjour, la voisine.', en: 'Hello, the neighbour.', words: [units[0].id + ':w0', PHET, BUUR] }, uiOf(BUUR), '');
      brokenRefs('l’article d’une phrase devant un mot à plusieurs sens (« het werk »)', { nl: 'Hallo, het werk.', fr: 'Bonjour, le travail.', en: 'Hello, the work.', words: [units[0].id + ':w0', PWERK, PWERK] }, uiOf(PWERK), '');
      brokenRefs('un article qui nomme un nom de l’autre article', { nl: 'Hallo, het buurvrouw.', fr: 'Bonjour, la voisine.', en: 'Hello, the neighbour.', words: [units[0].id + ':w0', BUUR, BUUR] }, uiOf(BUUR), 'which is no noun with « het »');
      brokenRefs('un article qui nomme son nom', { nl: 'Hallo, de buurvrouw.', fr: 'Bonjour, la voisine.', en: 'Hello, the neighbour.', words: [units[0].id + ':w0', BUUR, BUUR] }, uiOf(BUUR), '');
      brokenRefs('un article qui nomme un mot qui n’est pas un nom', { nl: 'Hallo, de buurvrouw.', fr: 'Bonjour, la voisine.', en: 'Hello, the neighbour.', words: [units[0].id + ':w0', IK, BUUR] }, uiOf(BUUR), 'names ' + IK + ' « ik » (unit ' + (uiOf(IK) + 1) + '), which is no noun with « de »');
      brokenRefs('« de » devant le pluriel d’un nom en « het » (« de ramen »)', { nl: 'Hallo, de ramen.', fr: 'Bonjour, les fenêtres.', en: 'Hello, the windows.', words: [units[0].id + ':w0', RAAM, RAAM] }, uiOf(RAAM), '');
      /* Ce qui nomme un mot est une de ses formes (#161). Un mot du texte et l'élément qu'il nomme, à l'unité de cet
         élément ; les formes d'OTHER_FORMS sont écrites ici, et non lues de test/lib/texts.js, pour qu'une forme ôtée
         fasse échouer sa ligne. */
      const HALLO = units[0].id + ':w0', named = nl => [...K.items].filter(([, y]) => y.kind === 'word' && y.nl === nl).map(([id]) => id)[0];
      const naming = (w, id) => ({ nl: 'Hallo, ' + w + '.', fr: 'Bonjour.', en: 'Hello.', words: [HALLO, id] });
      const noForm = (w, id) => '« ' + w + ' » names ' + id + ' « ' + K.items.get(id).nl + ' » (unit ' + (uiOf(id) + 1) + '), which it is no form of';
      ['kabouter', 'moe'].forEach(w => brokenRefs('« ' + w + ' » qui nomme « hallo »', naming(w, HALLO), 0, noForm(w, HALLO)));
      [['werkt', 'werken'], ['Oude', 'oud'], ['ramen', 'het raam'], ['gewerkt', 'werken'], ['genomen', 'nemen'], ['nodigen', 'uitnodigen'], ['u', 'dank u wel'],
        ['is', 'zijn'], ['ben', 'zijn'], ['bent', 'zijn'], ['was', 'zijn'], ['waren', 'zijn'], ['geweest', 'zijn'], ['ge', 'jij'], ['gij', 'jij'],
        ['kwam', 'aankomen'], ['merci', 'dank u wel'], ['keurt', 'goedkeuren'], ['één', 'een']].forEach(([w, nl]) => {
        const id = named(nl);
        brokenRefs('« ' + w + ' » est une forme de « ' + nl + ' »', naming(w, id), uiOf(id), '');
        brokenRefs('« ' + w + ' » n’est pas une forme de « hallo »', naming(w, HALLO), uiOf(id), noForm(w, HALLO));
      });
      /* Ce que sequence.forms donne suffit. Aucune forme qu'il donne aujourd'hui n'échappe à la première lettre ni au
         morceau du mot : la condition se voit sur un élément planté, et la source des formes sur « werken ». */
      { const planted = Object.assign({}, K, { items: new Map(K.items).set(HALLO, Object.assign({}, K.items.get(HALLO), { forms: new Set(['kabouter']) })) }), got = TX.refs([naming('kabouter', HALLO)], 0, planted);
        ok(got.length === 0, 'garde des références : une forme que donne sequence.forms est admise : ' + JSON.stringify(got));
        const have = [...K.items.get(named('werken')).forms].sort().join(), want = [...sequence.forms(NL.content.byId(named('werken')), NL)].sort().join();
        ok(have === want && have.indexOf('werkt') >= 0, 'garde des références : les formes de « werken » sont celles de sequence.forms : ' + have + ', attendu ' + want); }
      /* « ge » n'est mis de côté que devant une fin de participe (d, t, n), ce qui reste commence alors comme l'élément,
         et l'article d'un nom n'est pas sa première lettre. */
      brokenRefs('« geweer » n’a pas la fin d’un participe', naming('geweer', named('werken')), uiOf(named('werken')), noForm('geweer', named('werken')));
      brokenRefs('« gezond », sans son « ge », ne commence pas comme « werken »', naming('gezond', named('werken')), uiOf(named('werken')), noForm('gezond', named('werken')));
      brokenRefs('« hond » ne partage que l’article de « het raam »', naming('hond', RAAM), uiOf(RAAM), noForm('hond', RAAM));
      brokenRefs('« een » est laissé hors de la règle', naming('een', HALLO), 0, ''); }
    /* Une phrase qui est, mot pour mot et hors ponctuation, une phrase du cours (sa première inscription) : chacun de ses
       mots qui nomme une phrase nomme celle-là (#213). « Tot straks! » est tijd:p5, « Tot maandag. » est tijd:p6. */
    { const phraseNl = nl => [...K.items].filter(([, y]) => y.kind === 'phrase' && y.nl === nl).map(([id]) => id)[0];
      const P5 = phraseNl('Tot straks!'), P6 = phraseNl('Tot maandag.'), at = K.items.get(P5).ui;
      ok(!!P5 && !!P6, 'les phrases « Tot straks! » et « Tot maandag. » sont du cours');
      const SOON = K.wordItem.get('straks'), soon = (tot, straks) => ({ nl: 'Tot straks!', fr: 'À tout à l’heure\u00a0!', en: 'See you later!', words: [tot, straks] });
      brokenRefs('« Tot straks! » dont « Tot » nomme « Tot maandag. »', soon(P6, SOON), at, '« Tot » names ' + P6 + ' « Tot maandag. » (unit ' + (K.items.get(P6).ui + 1) + '), and the sentence is the phrase ' + P5 + ' « Tot straks! » (unit ' + (at + 1) + '): name that phrase');
      brokenRefs('« Tot straks! » dont « Tot » nomme « Tot straks! »', soon(P5, SOON), at, '');
      brokenRefs('une phrase qui n’est pas une phrase du cours nomme une autre phrase', { nl: 'Tot straks, {naam}.', fr: 'À tout à l’heure, {naam}.', en: 'See you later, {naam}.', words: [P6, SOON, null] }, at, ''); }
    /* Un second sens (#161) : un mot de SENSES peut porter sa propre glose. Déjà enseigné, il ne compte pas dans les
       cinq ; enseigné plus tard, il y compte. Un autre mot enseigné la refuse encore. */
    { const glossed = (w, n) => {
        const t = Array.from({ length: n / 4 }, () => JSON.parse(JSON.stringify(S1)));
        t[0].nl = 'Hallo, ik ben {naam}, ' + w + '.'; t[0].words.push({ fr: 'x', en: 'y' });
        return t;
      };
      /* 100 mots : « aan » est enseigné à l'unité 35 ou après, dont le plancher est de 100. */
      MANY.forEach(w => {
        const at = K.items.get(K.wordItem.get(w)).ui, seen = [at, at - 1].filter(ui => ui >= 0).map(ui => [TX.problems(glossed(w, 100), ui, K), TX.count(glossed(w, 100), ui, K).outside.filter(x => x === 'gloss:' + w)]);
        ok(JSON.stringify(seen) === JSON.stringify([[[], []], [[], ['gloss:' + w]]]), 'garde des textes : « ' + w + ' » avec sa glose, à l’unité ' + (at + 1) + ' qui l’enseigne (sans compter) puis à celle d’avant (compté) : ' + JSON.stringify(seen));
      });
      ok(K.items.get(K.wordItem.get('dat')).ui === 12, '« dat » n’est pas enseigné à l’unité 13');
      broken('« dat » glosé à l’unité 3 est un des cinq', t => {
        t.push(...base());
        ['dat', 'kabouter', 'vuurtoren', 'kameel', 'walvis', 'tulp'].forEach((w, i) => { t[i].nl = 'Hallo, ik ben {naam}, ' + w + '.'; t[i].words.push({ fr: 'x' + i, en: 'y' + i }); });
      }, '6 words are outside units 1 to 3 (dat, ', 2);
      ok(TX.problems(glossed('dokter', 80), 12, K).some(r => r.indexOf('« dokter » is taught by ' + K.wordItem.get('dokter')) >= 0), 'garde des textes : « dokter » avec une glose doit rester refusé : ' + JSON.stringify(TX.problems(glossed('dokter', 80), 12, K))); }
    broken('trop court', t => { t.length = 9; }, 'at least 40 in unit 1');
    broken('trop court après l’unité 6', t => { t.length = 10; }, 'at least 80 in unit 7', 6);
    /* Le plancher d'A2 (D50) : 100 mots dès l'unité 35, 80 pour les unités 7 à 34, 40 pour les six premières. Un texte
       de n mots : des phrases de quatre mots, puis une phrase des premiers mots de la première (« Hallo ik ben. »). */
    const sized = n => {
      const t = Array.from({ length: Math.floor(n / 4) }, () => JSON.parse(JSON.stringify(S1))), r = n % 4;
      if (r) t.push({ nl: ['Hallo', 'ik', 'ben'].slice(0, r).join(' ') + '.', fr: ['Bonjour', 'je', 'suis'].slice(0, r).join(' ') + '.', en: ['Hello', 'I', 'am'].slice(0, r).join(' ') + '.', words: S1.words.slice(0, r) });
      return t;
    };
    const first35 = units.findIndex(u => u.level === 'A2'), floorAt = (n, ui) => TX.problems(sized(n), ui, K).filter(r => /^the text has \d+ words: at least/.test(r));
    ok(first35 === 34, 'la première unité d’A2 n’est pas la 35 : ' + (first35 + 1));
    ok(TX.count(sized(90), 34, K).words === 90 && TX.count(sized(85), 33, K).words === 85, 'garde des textes : sized(n) n’a pas n mots');
    ok(floorAt(90, first35).join() === 'the text has 90 words: at least 100 in unit 35', 'garde des textes, 90 mots en unité 35 : attendu « at least 100 in unit 35 », obtenu ' + JSON.stringify(floorAt(90, first35)));
    ok(floorAt(99, first35).length === 1 && floorAt(100, first35).length === 0, 'garde des textes : 99 mots refusés et 100 admis en unité 35 : ' + JSON.stringify([floorAt(99, first35), floorAt(100, first35)]));
    ok(floorAt(85, first35 - 1).length === 0 && floorAt(79, first35 - 1).join() === 'the text has 79 words: at least 80 in unit 34', 'garde des textes : 85 mots admis et 79 refusés en unité 34 : ' + JSON.stringify([floorAt(85, first35 - 1), floorAt(79, first35 - 1)]));
    ok(floorAt(100, units.length - 1).length === 0 && floorAt(99, units.length - 1).length === 1, 'garde des textes : le plancher de 100 tient jusqu’à la dernière unité : ' + JSON.stringify([floorAt(100, units.length - 1), floorAt(99, units.length - 1)]));
    /* Les unités 36 à 55 : A2 est exactement l’ensemble des unités de la 35 à la dernière, et le plancher suit la place,
       unité par unité (le niveau lu à l’exécution, aucun compte écrit). */
    ok(units.every((u, i) => (u.level === 'A2') === (i >= first35)), 'garde des textes : A2 n’est pas exactement l’ensemble des unités ' + (first35 + 1) + ' à ' + units.length);
    { const bad = units.map((u, i) => i).filter(i => TX.floor(i, units) !== (i < 6 ? 40 : i < first35 ? 80 : 100));
      ok(!bad.length, 'garde des textes : le plancher ne suit pas la place aux unités ' + bad.map(i => i + 1).join()); }
    broken('trop long', t => { while (t.length < 38) t.push(JSON.parse(JSON.stringify(S1))); }, 'at most 150');
    /* Six mots hors des unités 1 à n : cinq gloses propres et un élément d'une unité ultérieure. */
    const later = [...K.items.keys()].find(id => K.items.get(id).ui > 0 && K.items.get(id).kind === 'word' && K.items.get(id).words.length === 1);
    broken('six mots hors des unités 1 à n', t => {
      ['kabouter', 'vuurtoren', 'kameel', 'walvis', 'tulp'].forEach((w, i) => { t[i].nl = 'Hallo, ik ben {naam}, ' + w + '.'; t[i].words.push({ fr: 'x' + i, en: 'y' + i }); });
      t[5].nl = 'Hallo, ik ben {naam}, ' + K.items.get(later).nl + '.'; t[5].words.push(later);
    }, 'outside units 1 to 1');
    /* Les mots déjà glosés une fois ne comptent qu'une fois : cinq fois la même glose reste un mot. */
    { const t = base(); t.forEach(s => { s.nl = 'Hallo, ik ben {naam}, kabouter.'; s.words.push({ fr: 'le lutin', en: 'the gnome' }); });
      ok(TX.problems(t, 0, K).length === 0 && TX.count(t, 0, K).outside.length === 1, 'garde des textes : une glose répétée compte une fois : ' + TX.problems(t, 0, K).join(' ; ')); }
    /* Les jetons restent dans la table, remplis au chargement : un prénom de deux mots reste un mot. */
    tb.zq = base();
    const uid = units[0].id, had = tb[uid];
    tb[uid] = base();
    NL.state.setMeta({ learnerName: 'Anne Marie' }); NL.content.refresh();
    const t1 = NL.content.texts().find(x => x.unit === uid);
    ok(!!t1 && t1.sentences[0].nl === 'Hallo, ik ben Anne Marie.' && t1.sentences[0].parts.filter(p => typeof p !== 'string').length === 4,
      'texts() remplit {naam} et garde un mot par entrée de words : ' + JSON.stringify(t1 && t1.sentences[0]));
    ok(tb[uid][0].nl === S1.nl, 'texts() a rempli la table elle-même : ' + tb[uid][0].nl);
    ok(!NL.content.texts().some(x => x.unit === 'zq'), 'texts() rend un texte qui n’est l’id d’aucune unité');
    ok(t1.n === units[0].n && Object.keys(t1).sort().join() === 'n,sentences,unit', 'texts() rend le numéro de l’unité, ses phrases, et aucun compte de mots (D38) : ' + JSON.stringify(Object.assign({}, t1, { sentences: t1.sentences.length })));
    /* textOpen : le texte de l’unité n s’ouvre une fois la frontière passée ; le dernier, avec sa propre porte. */
    const reached0 = NL.state.meta().reached || 0, last = units[units.length - 1];
    ok(NL.content.textOpen('nope') === false, 'textOpen() refuse un id qui n’est celui d’aucune unité');
    ok(NL.content.textOpen(units[0].id) === (NL.content.frontier() > 0), 'textOpen() suit la frontière pour la première unité');
    NL.state.setMeta({ reached: units.length - 1 });
    ok(NL.content.textOpen(units[units.length - 2].id) === true, 'textOpen() ouvre l’avant-dernière unité quand la frontière est sur la dernière');
    ok(NL.content.textOpen(last.id) === NL.content.unitComplete(last.id), 'textOpen() suit la porte de la dernière unité');
    NL.state.setMeta({ reached: units.length - 2 });
    ok(NL.content.frontier() === units.length - 2 && NL.content.textOpen(units[units.length - 2].id) === false, 'textOpen() reste fermé pour l’unité même de la frontière (frontier() === i)');
    NL.state.setMeta({ reached: reached0 });
    delete tb.zq; if (had) tb[uid] = had; else delete tb[uid];
    NL.state.setMeta({ learnerName: '' }); NL.content.refresh();

    /* La table elle-même. */
    const ids = new Set(units.map(u => u.id));
    Object.keys(tb).forEach(k => ok(ids.has(k), 'src/content/texts.js : « ' + k + ' » n’est l’id d’aucune unité'));
    /* Chaque unité a son texte (D34) : la garde voit d'abord une table où il en manque un. */
    const lacking = t => units.filter(u => !ownKey(t, u.id)).map(u => u.id);
    /* Le Merge des textes de A2 (plan 5b4, D55) a rempli les 22 derniers : la table est entière, et la demande
       redevient celle de `main`, sans budget. Une unité sans texte échoue, une par une. */
    { const t = Object.assign({}, tb); delete t[units[0].id];
      ok(lacking(t).join() === units[0].id, 'garde des textes, une unité sans texte : attendu « ' + units[0].id + ' », obtenu ' + JSON.stringify(lacking(t))); }
    lacking(tb).forEach(id => ok(false, 'src/content/texts.js : l’unité ' + id + ' n’a pas de texte (D34 : un texte par unité)'));
    let words = 0;
    units.forEach((u, ui) => {
      if (!ownKey(tb, u.id)) return;
      TX.reasons(tb[u.id], ui, K).forEach(r => ok(false, 'texte de ' + u.id + ' (unité ' + (ui + 1) + ') : ' + r));
      words += TX.count(tb[u.id], ui, K).words;
    });
    /* Les mots corrigés par un lecteur (#213, plan 7, closing-content) : quel sens a un mot qui nomme une phrase, aucune règle
       ne le lit (Task 7b) ; un lecteur l'a lu, et cette table en est la trace. Chaque place (unité/phrase/mot, de 1 pour la phrase
       et de 0 pour le mot) nomme l'item ci-contre, et non celui qu'elle nommait (un « het » d'une phrase du cours qui n'est pas le « het »
       de la phrase lue, un « aan » pris pour « attached to »). kleren/11/8 (« nu heb je het niet meer koud », le « het » de « het koud hebben ») a été disputé
       par le lecteur et garde sa valeur : aucune phrase du cours ne le nomme juste. Les onze derniers (le « het » du temps et de la pluie, le « het » objet) sont la même faute, vue
       par le lecteur hors des listes de la tâche. */
    const CORRECTED = [['weekend', 11, 7, 'weekend:w0'], ['reis', 10, 3, 'tijd:p1'], ['reis', 10, 7, 'thuis:p6'],
      ['lichaam', 3, 3, 'dokter:p2'], ['lichaam', 3, 7, 'dokter:p2'],
      ['doen', 1, 4, 'familie:p3'], ['gezond', 1, 4, 'familie:p3'], ['hoeveel', 1, 4, 'familie:p3'], ['hoeveel', 2, 3, 'dokter:p7'],
      ['doen', 9, 7, 'weekend:p1'], ['project', 11, 2, 'thuis:p6'], ['lichaam', 12, 0, 'beschrijven:p1'],
      ['kalender', 13, 1, 'doen:p0'], ['kalender', 13, 8, 'doen:p0'], ['waar', 4, 2, 'doen:p0'], ['waar', 5, 2, 'doen:p0'],
      ['weekend', 7, 0, 'tijd:p1'], ['waar', 9, 1, 'weekend:p1'], ['kalender', 6, 5, 'weekend:p1'],
      ['kunnen', 2, 11, 'kunnen:p1'], ['kunnen', 3, 8, 'kunnen:p1'], ['kunnen', 5, 8, 'overleven:p1'], ['kunnen', 8, 4, 'kunnen:p1'],
      ['landen', 10, 9, 'overleven:p1'], ['onderweg', 7, 0, 'onderweg:p4'], ['onderweg', 9, 2, 'overleven:p1'], ['praten', 8, 3, 'praten:p1']];
    CORRECTED.forEach(([u, s, w, id]) => {
      const sent = ownKey(tb, u) && tb[u][s - 1];
      ok(sent && sent.words[w] === id, 'src/content/texts.js : ' + u + '/' + s + '/' + w + ' (« ' + (sent && K.textWords(sent.nl)[w]) + ' » dans « ' + (sent && sent.nl) + ' ») nomme ' + JSON.stringify(sent && sent.words[w]) + ', et un lecteur a lu ' + id);
    });
    { const c = NL.content.byId('auto:w27');
      ok(c && c.nl === 'de controle' && c.en === 'check-up / inspection', 'auto:w27 « de controle » : son sens dit « check-up / inspection », comme sa phrase (« a check-up at the dentist ») : ' + JSON.stringify(c && c.en)); }
    console.log('  textes          ' + Object.keys(tb).length + ' / ' + units.length + ' unités, ' + words + ' mots, ' + TX.LIMITS.glossed + ' mots hors cours au plus chacun');
  }

  /* Un français qui salue par « salut » (le tutoiement) ne dit pas aussi « vous », « votre » ou « -vous » : « Salut, comment allez-vous ? »
     traduisait « Dag, hoe gaat het met u? » (#213). Chaque `fr` des tables du cours (phrases, exemples, textes de Lezen), une raison par entrée. */
  { const frs = [], dir = path.join(ROOT, 'src', 'content'), val = /\bfr:\s*('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")/g;
    fs.readdirSync(dir).filter(f => /\.js$/.test(f)).forEach(f => {
      const src = fs.readFileSync(path.join(dir, f), 'utf8'); let m;
      while ((m = val.exec(src))) frs.push([f, m[1].slice(1, -1)]);
    });
    const bad = fr => /\bsalut\b/i.test(fr) && /\bvous\b|-vous\b|\bvotre\b|\bvos\b/i.test(fr);
    ok(bad('Salut, comment allez-vous ?') && !bad('Salut, comment vas-tu ?') && !bad('Bonjour, comment allez-vous ?'), 'garde du registre : « salut » et « vous » dans un même français, sur des phrases écrites exprès');
    ok(frs.length > 1000, 'garde du registre : ' + frs.length + ' français lus dans src/content, la garde est creuse');
    frs.forEach(([f, fr]) => ok(!bad(fr), 'src/content/' + f + ' : un français dit « salut » et « vous » à la fois : « ' + fr + ' »'));
  }

  console.log('\n' + checks + ' contrôles, ' + (fails === 0 ? 'CONTENU CONFORME' : fails + ' ÉCHEC(S)'));
  /* Le code de sortie est posé, et le processus finit quand sa boucle se vide : sous Node 24, process.exit
     peut ne jamais rendre la main (nodejs/node#64274, test/tools/fanout.js). */
  process.exitCode = fails ? 1 : 0;
}).catch(e => { console.log('CRASH ' + (e && e.stack || e)); process.exitCode = 1; });
