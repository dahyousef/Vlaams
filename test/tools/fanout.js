/* Le kit de répartition, tools/content/ : le cours tel que les outils le lisent, l'empreinte
   d'une source, Split, Check et Merge, le rédacteur des tables, le cache des données
   épinglées et l'outil de lecture. Le contrat est celui de
   docs/agents/plan-runs/design-sitting.md (« The fan-out form ») et du tableau des fichiers de
   batch-controller.md.
     node test/tools/fanout.js .
   Tout se joue dans une copie du dépôt (build.sh, src/, test/lib/, tools/), dans un dossier
   temporaire, avec un genre d'essai écrit ici : le dépôt n'est jamais écrit, et rien n'est
   téléchargé (le cache s'essaie sur un dossier et sur un serveur local).

   Ce que ce contrôle ne voit pas : si un vrai genre découpe bien son travail, et si ses
   règles sont les bonnes. Chaque genre a ses contrôles, dans sa propre suite. */
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), crypto = require('crypto');
const { spawn, spawnSync } = require('child_process');
/* La limite de temps. En plan 4b, un passage est resté plus de dix minutes dans le lot words, dans un check.js que
   spawnSync attendait ; relancé, il a passé en 34 s. La cause est connue depuis décembre 2026 : sous Node 24,
   process.exit peut ne jamais rendre la main (nodejs/node#64274, section 6). Les outils du kit et les scripts que ce
   fichier lance finissent désormais sans lui, et la limite reste pour ce qui bloquerait encore. Un minuteur ne
   couperait rien : spawnSync bloque la boucle d'événements, et aucun minuteur ne tire avant son retour (mesuré sous
   Node 24 : un setTimeout de 200 ms tire après un spawnSync de 1,5 s). Le fichier se relance donc lui-même en enfant,
   sous le délai de spawnSync, qui le tue de l'extérieur : passé le délai, une ligne nommée, sortie 1, et un contrôleur
   relance la commande. Un passage entier prenait jusqu'à 290 s sur ce poste avec les blocs du genre words-a2 (tranche
   5b1 : 241 s et 281 s après sa tâche 1, 290 s après la 2, 276 s et 281 s après la 3, et trois passages coupés à 300 s
   sous la charge d'autres suites ; la tranche grossissait encore le cours que le fichier lit). Il en prenait 42 à la fin
   du plan 4c (42,6 s et 42,1 s au commit d5f716d ; 24 s au premier commit du plan 4c, 6fc9227). La limite est 1500 s (469 s seul après la tâche 2 du plan 5b4 ; 994 s avant elle et 1 247 s après, sous la
   charge d'autres suites),
   et FANOUT_LIMIT=<secondes> la change, pour l'essayer. Un enfant tué laisse son dossier vlaams-fanout-* dans le
   dossier temporaire. Un TERM ou un INT reçu par le parent arrête l'enfant et les outils qu'il attendait (le bloc ci-dessous). */
const LIMIT = Number(process.env.FANOUT_LIMIT) || 1500;
if (!process.env.FANOUT_CHILD) {
  /* Le parent lance l'enfant avec spawn et non spawnSync, qui bloquerait ses signaux : un TERM ou un INT reçu par le parent
     est transmis à l'enfant, et l'outil que l'enfant attendait (le processus de contrainte, jusqu'à 60 s) finit avec lui. Hors
     Windows l'enfant est chef de son groupe, et le signal est envoyé au groupe entier ; sous Windows, tuer l'enfant suffit
     (l'objet job de libuv emporte les siens). Le parent finit quand l'enfant a fini : sortie 128 + le signal s'il en a reçu un. */
  const posix = process.platform !== 'win32';
  const child = spawn(process.execPath, [__filename].concat(process.argv.slice(2)),
    { stdio: 'inherit', detached: posix, env: Object.assign({}, process.env, { FANOUT_CHILD: '1' }) });
  let timedOut = false, signal = null, ended = false;
  const send = sig => {
    try { if (posix) process.kill(-child.pid, sig); else child.kill(sig); } catch (e) { /* déjà fini */ }
  };
  const stop = sig => {
    if (ended) return;
    if (signal === null) signal = sig;
    send(sig);
    /* un enfant qui ignorerait le signal ne bloque pas l'arrêt au-delà de deux secondes */
    setTimeout(() => { if (!ended) send('SIGKILL'); }, 2000).unref();
  };
  ['SIGTERM', 'SIGINT', 'SIGHUP'].forEach(sig => process.on(sig, () => stop(sig)));
  const timer = setTimeout(() => { timedOut = true; stop('SIGTERM'); }, LIMIT * 1000);
  child.on('error', () => { ended = true; clearTimeout(timer); process.exitCode = 1; });
  child.on('close', (status, sig) => {
    ended = true;
    clearTimeout(timer);
    if (timedOut) console.log('DÉLAI DÉPASSÉ : test/tools/fanout.js n\'a pas fini en ' + LIMIT + ' s ; à relancer');
    const num = { SIGHUP: 1, SIGINT: 2, SIGTERM: 15 };
    process.exitCode = timedOut ? 1 : signal !== null ? 128 + num[signal] : status === null ? 1 : status;
  });
  /* Le parent s'arrête ici, et finit quand sa boucle se vide ; la suite du fichier est l'enfant. */
  return;
}
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const LIB = path.join(ROOT, 'tools', 'content', 'lib');
const kit = require(path.join(LIB, 'kit'));
const table = require(path.join(LIB, 'table'));
const cache = require(path.join(LIB, 'cache'));
const { course } = require(path.join(LIB, 'course'));
const browser = require('../lib/browser');
const tree = require('../lib/tree');
const { QUOTED_FIELDS, HTML_FIELDS, names, bareDutch } = require('../lib/quoted');

let fails = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { console.log('  FAIL: ' + m); fails++; } };
const same = (got, want, m) => ok(JSON.stringify(got) === JSON.stringify(want), m + ' : ' + JSON.stringify(got) + ', attendu ' + JSON.stringify(want));
const throws = (f, re, m) => {
  let e = null;
  try { f(); } catch (x) { e = x; }
  ok(e && re.test(e.message), m + ' : ' + (e ? e.message : 'rien n\'est levé'));
};

/* La copie du dépôt. */
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vlaams-fanout-'));
/* Les pièces d'une copie du dépôt où les outils du kit se lancent, et l'outil lancé comme un agent le lance. Les copies sont sans node_modules : les paquets d'un outil (tools/audio) ne servent à aucun contrôle d'ici, et les recopier à chaque copie prenait plus de dix minutes. */
const KIT = ['build.sh', 'src', 'test/lib', 'test/data', 'tools'];
const copyKit = (from, dest, pieces) => { (pieces || KIT).forEach(p => fs.cpSync(path.join(from, p), path.join(dest, p), { recursive: true, filter: s => path.basename(s) !== 'node_modules' })); return dest; };
copyKit(ROOT, TMP, ['build.sh', 'src', 'test/lib', 'tools']);
const KINDS = path.join(TMP, 'tools', 'content', 'kinds');
fs.mkdirSync(KINDS, { recursive: true });
const kindFile = (name, text) => fs.writeFileSync(path.join(KINDS, name + '.js'), text);
const text = f => fs.readFileSync(f, 'utf8');
const put = (dir, file, v) => fs.writeFileSync(path.join(dir, file), typeof v === 'string' ? v : JSON.stringify(v, null, 2) + '\n');
/* Un lot déjà fondu, copié, dont le mainteneur écarte la ligne : les deux lectures la contestent, le lot ne prend rien, et Merge le dit. */
const dropped = (src, dest) => {
  fs.cpSync(src, dest, { recursive: true });
  fs.readdirSync(dest, { withFileTypes: true }).filter(d => d.isDirectory()).forEach(d => {
    const lot = path.join(dest, d.name), first = JSON.parse(text(path.join(lot, 'input.json')))[0];
    put(lot, 'review.json', [{ id: first.id, verdict: 'dispute: unclear' }]);
    put(lot, 'retry.json', JSON.parse(text(path.join(lot, 'draft.json'))));
    put(lot, 'retry-review.json', [{ id: first.id, verdict: 'dispute: still unclear' }]);
    put(lot, 'disputes.md', '## ' + first.id + '\nSource: ' + d.name + '\nRow: ' + first.id + '\nFirst reader: dispute\n');
    put(lot, 'rulings.json', [{ id: first.id, ruling: 'drop', words: 'leave it', confirmed: true, date: '2026-12-31' }]);
  });
};
/* Les lignes d'entrée d'un lot, ou aucune quand Split ne l'a pas écrit : un ÉCHEC, pas un plantage. */
const rowsOf = (dir, b) => { try { return JSON.parse(text(path.join(dir, b, 'input.json'))); } catch (e) { return []; } };
/* Les lignes d'un fichier récrit qui ont changé, fin de ligne ôtée ; un nombre de lignes changé se dit. */
const changedLines = (was, now) => {
  const a = was.split('\n'), b = now.split('\n');
  return a.length === b.length ? b.filter((l, k) => l !== a[k]).map(l => l.replace(/\r$/, '')) : ['lines ' + a.length + ', then ' + b.length];
};
/* La ligne rédigée et gardée par son relecteur (verdict : les champs qu'un genre ajoute au verdict), le dossier du lot
   fait au besoin : un Split refusé ne fait pas tomber les contrôles qui suivent. */
const draftC = (lot, id, stamp, row, verdict) => {
  fs.mkdirSync(lot, { recursive: true });
  put(lot, 'draft.json', [Object.assign({ id, stamp }, row)]);
  put(lot, 'review.json', [Object.assign({ id, verdict: 'keep' }, verdict)]);
};
const runIn = (dir, script, args) => {
  const r = spawnSync(process.execPath, [path.join(dir, 'tools', 'content', script)].concat(args), { encoding: 'utf8' });
  return { code: r.status, lines: (r.stdout || '').split(/\r?\n/).filter(Boolean) };
};
/* grammar.a2.js vidé par l'écrivain du genre grammar-a2 : ses règles veulent des unités du lexique A2, que beforeA2 vide. */
const emptyGrammarA2 = dir => fs.writeFileSync(path.join(dir, 'src', 'content', 'grammar.a2.js'),
  require(path.join(dir, 'tools', 'content', 'kinds', 'grammar-a2')).fileLines([]).map(l => l + '\n').join(''));
/* scenarios.a2.js vidé par l'écrivain du genre scenarios-a2 : le cours d'une copie reste celui des conversations d'A1. */
const emptyScenariosA2 = dir => fs.writeFileSync(path.join(dir, 'src', 'content', 'scenarios.a2.js'),
  require(path.join(dir, 'tools', 'content', 'kinds', 'scenarios-a2')).fileLines([]).map(l => l + '\n').join(''));
/* Ce que plusieurs genres attendent, écrit une fois. Les refus : un mot néerlandais que la prose plus ancienne écrit nu
   (6d.4 de test/lang.js ; bareAt nomme la première prose du cours chargé qui l'écrit nu, lue par la règle de 6d.4 elle-même, bareDutch de test/lib/quoted.js, car une ligne fondue avant elle la déplace), « merk », le mot de QUOTE_OK qui
   deviendrait du cours (6d.3), « hoe lang » en deux mots (#128), une conversation qui vouvoie l'apprenant (#135). Et
   l'épingle des sections qui lisent le cours d'avant les conversations d'A2 : il en a dix. */
const PROSE_BARE = (field, w, prose) => field + ': « ' + w + ' » would become Dutch of the course, and ' + prose + ' writes it bare in French and in English (test/lang.js 6d.4)';
const bareAt = (C, w) => {
  const NL = C.NL, named = names(NL), any = { has: () => true };
  let at = '';
  tree.visitCourse(NL.content, (x, key, where) => {
    if (at || !x || typeof x.fr !== 'string' || typeof x.en !== 'string' || QUOTED_FIELDS.concat(HTML_FIELDS).indexOf(key) < 0) return;
    if (bareDutch(NL, any, named, key, NL.content.fill(x.fr), NL.content.fill(x.en)).bare.indexOf(w) >= 0) at = where;
  });
  return at;
};
const QO = field => field + ': « merk » would become Dutch of the course, and test/lang.js 6d.3 then refuses its QUOTE_OK exception (test/lib/quoted.js)';
const HOE = field => field + ' writes « hoe lang »: the course writes the duration « hoelang » (#128)';
const VOUS = field => field + ': vouvoie the learner (« vous », « votre », « vos », « dites », « faites » or an imperative in -ez): the conversations say « tu » (#135)';
const pinA1Scenarios = C => same(C.RAW.scenarios.length, 10, 'le cours de cette section est celui d’avant les conversations d’A2');
/* phrases.a2.js vidé par l'écrivain du genre phrases-a2, son crédit (docs/attribution/tatoeba-phrases.a2.tsv, quand la copie
   l'a) remis à ses lignes « # » et ses colonnes, et les lignes <unité>:p<n> de ses unités ôtées de ids.tsv, leurs fins de
   ligne gardées : pour les sections qui gardent le lexique d'A2, et que beforeA2 appelle pour celles qui le vident. */
const emptyPhrasesA2 = dir => {
  const K = require(path.join(dir, 'tools', 'content', 'kinds', 'phrases-a2')), ids = path.join(dir, 'test', 'data', 'ids.tsv');
  const own = new Set(K.UNITS.map(u => u.id)), credit = path.join(dir, 'docs', 'attribution', 'tatoeba-phrases.a2.tsv');
  const rewrite = (f, keep, tail) => {
    if (!fs.existsSync(f)) return;
    const was = text(f), eol = /\r\n/.test(was) ? '\r\n' : '\n';
    fs.writeFileSync(f, was.split(/\r?\n/).filter(keep).concat(tail).map(l => l + eol).join(''));
  };
  fs.writeFileSync(path.join(dir, 'src', 'content', 'phrases.a2.js'), K.fileLines([]).map(l => l + '\n').join(''));
  rewrite(credit, l => l[0] === '#', [K.CREDITS]);
  rewrite(ids, l => !!l && !(/^[^:\t]+:p\d+\t/.test(l) && own.has(l.split(':')[0])), []);
};
/* Le lexique A2 (lexicon.a2.js), grammar.a2.js et scenarios.a2.js vidés par les écrivains des genres words-a2,
   grammar-a2 et scenarios-a2, et les lignes des unités de words-a2 ôtées de ids.tsv : les cas qui veulent le cours
   d'avant la tranche (14 unités, ou chaque unité dès la 13 sans règle ni phrase) gardent leur sens une fois que Merge
   a rempli ces fichiers, et ceux qui lisent des conversations lisent le cours d'avant celles d'A2, dont les mots ne
   changent pas ce qu'ils refusent. Chaque fichier garde ses fins de ligne. */
const beforeA2 = dir => {
  const K = require(path.join(dir, 'tools', 'content', 'kinds', 'words-a2')), ids = path.join(dir, 'test', 'data', 'ids.tsv');
  const own = new Set(K.UNITS.map(u => u.id)), was = text(ids), eol = /\r\n/.test(was) ? '\r\n' : '\n';
  fs.writeFileSync(path.join(dir, 'src', 'content', 'lexicon.a2.js'), K.fileLines([]).map(l => l + '\n').join(''));
  emptyGrammarA2(dir);
  emptyScenariosA2(dir);
  emptyPhrasesA2(dir);
  fs.writeFileSync(ids, was.split(/\r?\n/).filter(l => l && !own.has(l.split(':')[0])).map(l => l + eol).join(''));
};
/* Et grammar.a1c.js vidé par l'écrivain du genre grammar : ses règles veulent des unités du lexique, que le lexique vidé n'a plus. */
const beforeGrammar = dir => {
  fs.writeFileSync(path.join(dir, 'src', 'content', 'grammar.a1c.js'),
    require(path.join(dir, 'tools', 'content', 'kinds', 'grammar')).fileLines([]).map(l => l + '\n').join(''));
  beforeA2(dir);
};
/* Et phrases.a1c.js vidé par l'écrivain du genre phrases : ses phrases veulent leurs unités, de même ; les
   lignes <unité>:p<n> de ces unités ôtées de ids.tsv ; et son crédit (docs/attribution/tatoeba-phrases.tsv,
   quand la copie l'a) remis à ses lignes « # » et ses colonnes, comme Merge le récrit pour un fichier sans
   phrase. Chaque fichier garde ses fins de ligne : les nombres attendus ne bougent pas avec le cours. */
const beforePhrases = dir => {
  const K = require(path.join(dir, 'tools', 'content', 'kinds', 'phrases'));
  const own = new Set(require(path.join(dir, 'tools', 'content', 'kinds', 'words')).UNITS.map(u => u.id));
  fs.writeFileSync(path.join(dir, 'src', 'content', 'phrases.a1c.js'), K.fileLines([]).map(l => l + '\n').join(''));
  beforeA2(dir);
  const rewrite = (f, keep, tail) => {
    if (!fs.existsSync(f)) return;
    const was = text(f), eol = /\r\n/.test(was) ? '\r\n' : '\n';
    fs.writeFileSync(f, was.split(/\r?\n/).filter(keep).concat(tail).join(eol) + eol);
  };
  rewrite(path.join(dir, 'test', 'data', 'ids.tsv'), l => !!l && !(/^[^:\t]+:p\d+\t/.test(l) && own.has(l.split(':')[0])), []);
  rewrite(path.join(dir, 'docs', 'attribution', 'tatoeba-phrases.tsv'), l => l[0] === '#', [K.CREDITS]);
};
/* Le cours d'une copie de fixture tel qu'il était avant la tranche des unités 13 à 34 : le lexique vidé par
   l'écrivain du genre words sans ligne, et les lignes de ces unités ôtées de ids.tsv. Le kit se teste sur
   ses propres exemples, pas sur le cours que la fusion change ; les nombres attendus ne bougent pas avec lui.
   Le lexique d'A2, grammar.a2.js et scenarios.a2.js se vident par beforeGrammar et beforePhrases, qui appellent chacun beforeA2. */
const beforeWords = dir => {
  beforeGrammar(dir);
  beforePhrases(dir);
  const K = require(path.join(dir, 'tools', 'content', 'kinds', 'words'));
  const own = new Set(K.UNITS.map(u => u.id)), ids = path.join(dir, 'test', 'data', 'ids.tsv');
  fs.writeFileSync(path.join(dir, 'src', 'content', 'lexicon.a1c.js'), K.fileLines([]).map(l => l + '\n').join(''));
  fs.writeFileSync(ids, text(ids).split(/\r?\n/).filter(l => l && !own.has(l.split(':')[0])).map(l => l + '\n').join(''));
};
/* Un outil du kit, lancé comme un agent le lance : ses lignes et son code de sortie. */
const run = (script, args) => runIn(TMP, script, args);

/* Le genre d'essai : « mot » est le néerlandais de la source en capitales, « raison » est
   facultative, et une ligne dont la raison est « maître » va au mainteneur. Un verdict
   « keep » recopie le mot dans « echo ». Merge écrit « mot|raison » dans la table essai. */
kindFile('essai', `/* Le genre d'essai de test/tools/fanout.js. */
module.exports = {
  stamp: ['meaning', 'note'],
  fields: ['mot'],
  optional: ['raison'],
  verdictFields: ['echo'],
  tables: ['essai'],
  split: C => [
    { batch: 'een', rows: ['overleven:w1', 'overleven:w2', 'bakker:w22'].map(id => ({ id, nl: C.byId(id).nl })) },
    { batch: 'twee', rows: ['thuis:w24', 'thuis:w1'].map(id => ({ id, nl: C.byId(id).nl })) },
    { batch: 'leeg', rows: [] }
  ],
  check: (row, input) => row.mot === input.nl.toUpperCase() ? [] : ['mot is not ' + input.nl.toUpperCase()],
  forMaintainer: row => row.raison === 'maître' ? 'raison is maître' : '',
  checkVerdict: (v, row) => v.verdict === 'keep' && v.echo !== row.mot ? ['a keep echoes mot'] : [],
  merge: row => ({ essai: row.mot + '|' + (row.raison || '') }),
  write: taken => ['ok essai.txt ' + taken.length + ' rows']
};
`);

async function main() {
  console.log('KIT DE RÉPARTITION');
  /* Les copies sont sans node_modules : un outil qui a ses paquets (tools/audio) ne les fait pas recopier à chaque copie. */
  const PAQ = fs.mkdtempSync(path.join(os.tmpdir(), 'vlaams-paquets-'));
  try {
    fs.mkdirSync(path.join(PAQ, 'src', 'tools', 'audio', 'node_modules', 'x'), { recursive: true });
    fs.writeFileSync(path.join(PAQ, 'src', 'tools', 'audio', 'node_modules', 'x', 'index.js'), 'module.exports = 1;\n');
    fs.writeFileSync(path.join(PAQ, 'src', 'tools', 'audio', 'package.json'), '{}\n');
    fs.mkdirSync(path.join(PAQ, 'copie'));
    copyKit(path.join(PAQ, 'src'), path.join(PAQ, 'copie'), ['tools']);
    ok(!fs.existsSync(path.join(PAQ, 'copie', 'tools', 'audio', 'node_modules')), 'copyKit copie node_modules : les paquets d\'un outil ne se copient pas');
    ok(fs.existsSync(path.join(PAQ, 'copie', 'tools', 'audio', 'package.json')), 'copyKit ne garde pas le reste de l\'outil');
  } finally { fs.rmSync(PAQ, { recursive: true, force: true }); }

  /* ==================================================== 1. le cours des outils */
  const C = course(TMP);
  const B = browser.open({ root: TMP, seed: browser.SEED, skip: [browser.APP] });
  await B.NL.state.open();
  B.NL.content.refresh();
  const items = B.NL.content.allItems().filter(it => it.kind === 'word' || it.kind === 'phrase');
  same(C.sources.map(s => s.id), items.map(it => it.id), 'les sources sont les mots et les phrases que build() forme, dans son ordre');
  same(C.sources.map(s => s.copies), items.map(it => it.aliases || []), 'les copies d\'une source sont les alias de son élément');
  same(C.byId('bakker:w22').copies, ['dedag:w4'], 'meenemen, listé deux fois, a une copie');
  ok(C.byId('dedag:w4') === undefined, 'une copie n\'est pas une source');
  same(C.byId('ikengij:p4').nl, 'Ik werk bij {bedrijf}.', 'le néerlandais d\'une source garde ses jetons');
  ok(C.sources.every(s => s.kind === 'word' || s.kind === 'phrase'), 'un modèle n\'est pas une source');
  same([C.byId('overleven:w0').art, C.byId('overleven:w0').be], [null, 'hey, salut'], 'une source garde les champs de sa liste, et prend ceux de ses tables');
  const LEX = path.join(TMP, 'src', 'content', 'lexicon.a1.js'), lexicon = text(LEX);
  const edit = (from, to) => {
    ok(lexicon.indexOf(from) >= 0, 'lexicon.a1.js n\'a plus « ' + from + ' » : l\'essai est à refaire');
    fs.writeFileSync(LEX, lexicon.replace(from, to));
  };
  edit('P(\'Kunt u wat trager spreken, alstublieft?\'', 'P(\'dag\'');
  throws(() => course(TMP), /^overleven:p2 and overleven:w2 share the Dutch « dag »: a table keyed by it could not tell them apart$/,
    'un mot et une phrase au même néerlandais sont refusés');
  fs.writeFileSync(LEX, lexicon);
  console.log('  cours          ' + C.sources.length + ' sources, ' + C.sources.filter(s => s.copies.length).length + ' avec des copies');

  /* ==================================================== 2. l'empreinte */
  const essai = kit.loadKind(TMP, 'essai');
  const dag = C.byId('overleven:w2');
  const st = src => kit.stamp(essai, src, C.NL);
  const as = more => Object.assign({}, dag, more);
  same(st({ nl: 'dag', fr: 'salut', en: 'hi / bye', note: { fr: 'Une note.', en: 'A note.' } }), 'd713a3d0',
    'l\'empreinte ne change pas de calcul (sha1 du JSON de [nl, chaque champ lu], 8 hex) : un autre calcul rendrait périmé chaque lot déjà coupé');
  same(st(as({})), st(dag), 'la même source, la même empreinte');
  ok(st(as({ nl: 'Dag' })) !== st(dag), 'le néerlandais est toujours dans l\'empreinte');
  ok(st(as({ note: { fr: 'autre', en: dag.note.en } })) !== st(dag), 'un champ que le genre nomme la change');
  ok(st(as({ fr: 'bonjour' })) !== st(dag), '« meaning » lit le sens');
  same(st(as({ art: 'de', be: 'dag' })), st(dag), 'un champ que le genre ne nomme pas ne la change pas');
  same(st(as({ note: { fr: 'pareil', en: 'pareil' } })), st(as({ note: 'pareil' })), 'une note écrite en paire, lue pareil, garde son empreinte');
  same(st(as({ note: undefined })), st(as({ note: null })), 'une note absente se lit null');
  const byUnit = Object.assign({}, essai, { stamp: [s => s.unit] });
  ok(kit.stamp(byUnit, dag, C.NL) !== kit.stamp(byUnit, as({ unit: 'thuis' }), C.NL), 'un champ d\'empreinte peut être une fonction de la source');

  kindFile('casse', 'module.exports = { stamp: [], fields: [\'id\'], tables: [], split: () => [], check: () => [], merge: () => ({}) };\n');
  throws(() => kit.loadKind(TMP, 'casse'), /^kind casse: id is the kit's own field$/, 'un genre ne prend pas un champ du kit');
  kindFile('nu', 'module.exports = { stamp: [], fields: [\'mot\'], tables: [], split: () => [], check: () => [] };\n');
  throws(() => kit.loadKind(TMP, 'nu'), /^kind nu: merge is not a function$/, 'un genre déclare merge');
  throws(() => kit.loadKind(TMP, 'inconnu'), /^no kind module tools\/content\/kinds\/inconnu\.js$/, 'un genre sans module est refusé');

  /* ==================================================== 3. Split */
  const KIND = path.join(TMP, 'drafts', 'essai'), EEN = path.join(KIND, 'een'), TWEE = path.join(KIND, 'twee');
  same(run('split.js', [TMP, KIND]), { code: 0, lines: ['een 3', 'twee 2'] }, 'Split coupe en lots et dit leur taille ; un lot vide n\'est pas écrit');
  same(text(path.join(KIND, 'split.txt')), 'een 3\ntwee 2\n', 'split.txt liste les lots écrits');
  ok(!fs.existsSync(path.join(KIND, 'leeg')), 'le lot vide n\'a pas de dossier');
  const inputEen = JSON.parse(text(path.join(EEN, 'input.json'))), inputTwee = JSON.parse(text(path.join(TWEE, 'input.json')));
  same(inputEen[0], { id: 'overleven:w1', stamp: st(C.byId('overleven:w1')), copies: [], nl: 'goeiedag' },
    'une ligne d\'entrée : id, empreinte et copies, puis ce que le genre y met');
  same(inputEen[2].copies, ['dedag:w4'], 'une ligne d\'entrée porte les copies de sa source');
  same(inputTwee.map(r => r.id), ['thuis:w24', 'thuis:w1'], 'les lignes d\'un lot suivent l\'ordre que le genre donne');
  const S = id => inputEen.concat(inputTwee).find(r => r.id === id).stamp;
  const kept = text(path.join(EEN, 'input.json'));
  put(EEN, 'input.json', kept + ' ');
  same(run('split.js', [TMP, KIND]), { code: 0, lines: ['een 3', 'twee 2'] }, 'un genre déjà coupé redit ses lots');
  same(text(path.join(EEN, 'input.json')), kept + ' ', 'un genre déjà coupé n\'est pas recoupé');
  put(EEN, 'input.json', kept);
  /* Des ids nommés : leurs seules lignes, dans le lot où le genre les met ; un lot qui n'en garde
     aucune n'est pas écrit, et un id que le genre ne coupe pas est refusé, sans rien écrire. */
  const SEUL = path.join(TMP, 'seul', 'essai'), UN = path.join(TMP, 'un', 'essai'), REFUS = path.join(TMP, 'refus', 'essai');
  same([run('split.js', [TMP, SEUL, 'thuis:w1', 'bakker:w22']), ['een', 'twee'].map(b => JSON.parse(text(path.join(SEUL, b, 'input.json'))).map(r => r.id))],
    [{ code: 0, lines: ['een 1', 'twee 1'] }, [['bakker:w22'], ['thuis:w1']]], 'Split d\'ids nommés ne coupe que leurs lignes, dans le lot où le genre les met');
  same([run('split.js', [TMP, UN, 'thuis:w1']), fs.existsSync(path.join(UN, 'een'))], [{ code: 0, lines: ['twee 1'] }, false],
    'un lot qui ne garde aucune ligne nommée n\'est pas écrit');
  same([run('split.js', [TMP, REFUS, 'thuis:w1', 'overleven:w0', 'zzz:w9']), fs.existsSync(REFUS)], [{ code: 1, lines: [
    'fail essai overleven:w0: not a row the kind\'s split cuts',
    'fail essai zzz:w9: not a row the kind\'s split cuts'
  ] }, false], 'Split refuse un id que le genre ne coupe pas, et n\'écrit rien');
  /* Des ids nommés sur un dossier déjà coupé : ses lots doivent tenir exactement ces lignes, dans
     n'importe quel ordre. Alors Split redit ses lots ; sinon il nomme la différence, sans rien écrire. */
  const seul = () => ['split.txt', 'een/input.json', 'twee/input.json'].map(f => text(path.join(SEUL, f)));
  const seulAvant = seul();
  same(run('split.js', [TMP, SEUL, 'bakker:w22', 'thuis:w1']), { code: 0, lines: ['een 1', 'twee 1'] },
    'un dossier déjà coupé pour les mêmes ids, dans un autre ordre, redit ses lots');
  same(run('split.js', [TMP, SEUL, 'thuis:w1', 'thuis:w24']), { code: 1, lines: [
    'fail essai -: already split with other rows; named but not in its batches: thuis:w24; in its batches but not named: bakker:w22'
  ] }, 'un dossier déjà coupé pour d\'autres ids nomme la différence');
  same(run('split.js', [TMP, SEUL, 'thuis:w1', 'bakker:w22', 'thuis:w24']), { code: 1, lines: [
    'fail essai -: already split with other rows; named but not in its batches: thuis:w24'
  ] }, 'un id nommé que ses lots ne tiennent pas est refusé');
  same(run('split.js', [TMP, SEUL, 'thuis:w1']), { code: 1, lines: [
    'fail essai -: already split with other rows; in its batches but not named: bakker:w22'
  ] }, 'une ligne de ses lots qui n\'est pas nommée est refusée');
  same(seul(), seulAvant, 'un dossier déjà coupé n\'est pas récrit');
  /* Des ids nommés sur un dossier déjà coupé dont l'entrée d'un lot ne se lit pas, ou manque :
     une ligne fail nomme ce lot, sans lever ni rien écrire, comme Check nomme un fichier cassé. */
  put(path.join(SEUL, 'een'), 'input.json', '[{');
  const casse = run('split.js', [TMP, SEUL, 'thuis:w1', 'bakker:w22']);
  ok(casse.code === 1 && casse.lines.length === 1 && /^fail een\/input\.json -: not JSON \(/.test(casse.lines[0]),
    'une entrée de lot qui n\'est pas du JSON est nommée par une ligne fail : ' + JSON.stringify(casse));
  same(text(path.join(SEUL, 'een', 'input.json')), '[{', 'une entrée qui ne se lit pas n\'est pas récrite');
  put(path.join(SEUL, 'een'), 'input.json', seulAvant[1]);
  fs.rmSync(path.join(SEUL, 'twee', 'input.json'));
  let manque;
  try { manque = kit.split(TMP, SEUL, ['thuis:w1', 'bakker:w22']); } catch (e) { manque = 'it threw: ' + e.message; }
  same([manque, fs.existsSync(path.join(SEUL, 'twee', 'input.json'))], [{ ok: false, lines: ['fail twee/input.json -: missing'] }, false],
    'une entrée de lot qui manque est nommée par une ligne fail, sans lever ni rien écrire');
  put(path.join(SEUL, 'twee'), 'input.json', seulAvant[2]);
  same(seul(), seulAvant, 'un dossier déjà coupé dont un lot ne se lit pas n\'est pas récrit');

  kindFile('mauvais', `module.exports = {
  stamp: [], fields: ['mot'], tables: [], check: () => [], merge: () => ({}),
  split: () => [
    { batch: 'Un', rows: [{ id: 'dedag:w4' }, { id: 'overleven:w1' }] },
    { batch: 'deux', rows: [{ id: 'overleven:w1' }, { id: 'werkbasis:p0', stamp: 'x' }, { id: 'g-present' }] }
  ]
};
`);
  const MAUVAIS = path.join(TMP, 'drafts', 'mauvais');
  same(run('split.js', [TMP, MAUVAIS]), { code: 1, lines: [
    'fail mauvais -: batch name « Un » is not a fresh name in lowercase letters, digits and dashes',
    'fail mauvais dedag:w4: not an item (a copy, a pattern or an unknown id)',
    'fail mauvais overleven:w1: in batch Un and in batch deux',
    'fail mauvais werkbasis:p0: not an item (a copy, a pattern or an unknown id)',
    'fail mauvais werkbasis:p0: stamp and copies are the kit\'s to write',
    'fail mauvais g-present: not an item (a copy, a pattern or an unknown id)'
  ] }, 'Split refuse un nom de lot, une copie, un id deux fois, une empreinte écrite par le genre et un modèle');
  ok(!fs.existsSync(MAUVAIS), 'un Split refusé n\'écrit rien');
  kindFile('jette', 'module.exports = { stamp: [], fields: [\'mot\'], tables: [], check: () => [], merge: () => ({}), split: () => { throw new Error(\'boum\'); } };\n');
  same(run('split.js', [TMP, path.join(TMP, 'drafts', 'jette')]), { code: 1, lines: ['fail jette -: the kind\'s split threw: boum'] }, 'un genre qui lève est nommé');
  kindFile('jette', 'module.exports = { stamp: [], fields: [\'mot\'], tables: [], check: () => [], merge: () => ({}), split: () => [{ batch: \'een\', rows: [\'dag\'] }] };\n');
  same(run('split.js', [TMP, path.join(TMP, 'drafts', 'jette')]), { code: 1, lines: ['fail jette -: the kind\'s split returns a list of { batch, rows }, each row an object with its id'] },
    'un genre qui rend autre chose que des lots est nommé');
  same(run('split.js', [TMP, path.join(TMP, 'drafts', 'inconnu')]), { code: 1, lines: ['fail inconnu -: no kind module tools/content/kinds/inconnu.js'] },
    'un dossier sans genre est nommé');
  kindFile('sans', 'module.exports = { stamp: [], fields: [\'mot\'], tables: [], check: () => [], merge: () => ({}), split: () => [{ rows: [{ id: \'overleven:w1\' }] }] };\n');
  same(run('split.js', [TMP, path.join(TMP, 'drafts', 'sans')]), { code: 1, lines: ['fail sans -: the kind\'s split returns a list of { batch, rows }, each row an object with its id'] },
    'un lot sans nom est refusé');
  ok(!fs.existsSync(path.join(TMP, 'drafts', 'sans')), 'un lot sans nom n\'écrit aucun dossier');
  console.log('  Split          ' + inputEen.length + ' + ' + inputTwee.length + ' lignes, refus et reprise');

  /* ==================================================== 4. Check */
  const check = dir => kit.check(TMP, dir).lines;
  const only = (dir, file) => check(dir).filter(l => l.indexOf(' ' + file + ' ') >= 0);
  same(check(EEN), ['ok input.json 3 rows'], 'un lot qui n\'a que son entrée passe');

  const draftEen = [
    { id: 'overleven:w1', stamp: S('overleven:w1'), mot: 'GOEIEDAG' },
    { id: 'overleven:w2', stamp: S('overleven:w2'), mot: 'DAG', unsure: 'dag, or de dag?' },
    { id: 'bakker:w22', stamp: S('bakker:w22'), mot: 'MEENEMEN', raison: 'maître' }
  ];
  put(EEN, 'draft.json', [draftEen[1], draftEen[0], draftEen[2]]);
  same(only(EEN, 'draft.json'), ['fail draft.json -: entries are not in the input\'s order'], 'les lignes suivent l\'ordre de l\'entrée');
  put(EEN, 'draft.json', [draftEen[0], draftEen[0], { id: 'thuis:w1', stamp: S('thuis:w1'), mot: 'DE STRAAT' }]);
  same(only(EEN, 'draft.json'), [
    'fail draft.json overleven:w1: twice',
    'fail draft.json thuis:w1: not an entry this file holds',
    'fail draft.json overleven:w2: missing',
    'fail draft.json bakker:w22: missing'
  ], 'une ligne en double, une ligne d\'un autre lot et des lignes manquantes sont nommées');
  put(EEN, 'draft.json', [
    Object.assign({}, draftEen[0], { stamp: '00000000' }),
    { id: 'overleven:w2', stamp: S('overleven:w2'), unsure: 'two\nlines', autre: 1 },
    Object.assign({}, draftEen[2], { mot: 'MEE' })
  ]);
  same(only(EEN, 'draft.json'), [
    'fail draft.json overleven:w1: stamp 00000000, input has ' + S('overleven:w1'),
    'fail draft.json overleven:w2: missing field mot',
    'fail draft.json overleven:w2: unknown field autre',
    'fail draft.json overleven:w2: unsure is a reason on one line with no space at either end',
    'fail draft.json bakker:w22: mot is not MEENEMEN'
  ], 'une ligne : son empreinte, ses champs, « unsure » sur une ligne, puis les règles du genre');
  put(EEN, 'draft.json', [draftEen[0], Object.assign({}, draftEen[1], { unsure: 'dag,\ror de dag?' }), Object.assign({}, draftEen[2], { unsure: 'maître ' })]);
  same(only(EEN, 'draft.json'), ['fail draft.json overleven:w2: unsure is a reason on one line with no space at either end', 'fail draft.json bakker:w22: unsure is a reason on one line with no space at either end'],
    '« unsure » tient sur une ligne comme tout texte du kit : ni \\r, ni blanc autour');
  put(EEN, 'draft.json', '[{');
  ok(/^fail draft\.json -: not JSON \(/.test(only(EEN, 'draft.json')[0]), 'un fichier qui n\'est pas du JSON est nommé');
  /* Un fichier enregistré en Windows-1252 : lu en utf8, son « é » devient U+FFFD, le JSON reste valide, et la
     Merge l'écrirait dans le cours. Une marque d'ordre en tête reste refusée, comme avant. */
  fs.writeFileSync(path.join(EEN, 'draft.json'), Buffer.from('[{"id":"overleven:w1","mot":"café"}]', 'latin1'));
  same(only(EEN, 'draft.json'), ['fail draft.json -: not UTF-8'], 'un fichier qui n\'est pas en UTF-8 est nommé');
  put(EEN, 'draft.json', '\uFEFF[]');
  same(only(EEN, 'draft.json'), ['fail draft.json -: starts with a byte-order mark'], 'une marque d\'ordre en tête est nommée');
  /* U+FFFD, écrit tel quel ou en échappement : un caractère déjà perdu par une conversion, que la Merge écrirait aussi. */
  const PERDU = ['fail draft.json -: holds U+FFFD, a character lost in a conversion'];
  put(EEN, 'draft.json', '[{"id":"overleven:w1","mot":"caf\uFFFD"}]');
  same(only(EEN, 'draft.json'), PERDU, 'U+FFFD tel quel est nommé');
  put(EEN, 'draft.json', '[{"id":"overleven:w1","mot":"caf\\ufffd"}]');
  same(only(EEN, 'draft.json'), PERDU, 'U+FFFD en échappement est nommé');
  /* Un fichier qu'on ne peut pas lire n'est pas un fichier mal encodé. */
  fs.rmSync(path.join(EEN, 'draft.json'));
  fs.mkdirSync(path.join(EEN, 'draft.json'));
  same(only(EEN, 'draft.json'), ['fail draft.json -: cannot be read (EISDIR)'], 'un fichier illisible n\'est pas dit mal encodé');
  fs.rmdirSync(path.join(EEN, 'draft.json'));
  put(EEN, 'draft.json', {});
  same(only(EEN, 'draft.json'), ['fail draft.json -: not a JSON array'], 'un fichier est un tableau');
  put(EEN, 'draft.json', draftEen);

  put(EEN, 'review.json', [
    { id: 'overleven:w1', verdict: 'keep' },
    { id: 'overleven:w2', verdict: 'for maintainer: why not' },
    { id: 'bakker:w22', verdict: 'keep', echo: 'MEENEMEN', note: 'x' }
  ]);
  same(only(EEN, 'review.json'), [
    'fail review.json overleven:w1: a keep echoes mot',
    'fail review.json overleven:w2: « for maintainer » on a row the format does not send to the maintainer',
    'fail review.json bakker:w22: unknown field note',
    'fail review.json bakker:w22: the format sends this row to the maintainer (raison is maître): its verdict is « for maintainer: <reason> »'
  ], 'un verdict : ses champs, « for maintainer » sur exactement les lignes du format, et les règles du genre');
  put(EEN, 'review.json', [
    { id: 'overleven:w1', verdict: 'ok' },
    { id: 'overleven:w2', verdict: 'dispute: ' },
    { id: 'bakker:w22', verdict: 'for maintainer: two\nlines' }
  ]);
  same(only(EEN, 'review.json'), ['overleven:w1', 'overleven:w2', 'bakker:w22'].map(id =>
    'fail review.json ' + id + ': verdict is « keep », « dispute: <reason> » or « for maintainer: <reason> », on one line'),
  'un verdict est keep, ou une dispute ou un renvoi avec sa raison, sur une ligne');
  put(EEN, 'review.json', [
    { id: 'overleven:w1', verdict: 'keep', echo: 'GOEIEDAG' },
    { id: 'overleven:w2', verdict: 'dispute: « dag » is also the day' },
    { id: 'bakker:w22', verdict: 'for maintainer: raison is maître' }
  ]);

  put(EEN, 'retry.json', [{ id: 'overleven:w1', stamp: S('overleven:w1'), mot: 'GOEIEDAG' }]);
  same(only(EEN, 'retry.json'), ['fail retry.json overleven:w1: not an entry this file holds', 'fail retry.json overleven:w2: missing'],
    'une reprise tient les lignes disputées, et elles seules');
  put(EEN, 'retry.json', [{ id: 'overleven:w2', stamp: S('overleven:w2'), mot: 'DAG', raison: 'reprise' }]);
  put(EEN, 'retry-review.json', [{ id: 'overleven:w2', verdict: 'keep', echo: 'DAG' }]);

  const DISPUTES = '## bakker:w22\nSource: meenemen\nRow: MEENEMEN, raison maître\nFirst reader: for maintainer: raison is maître\nSecond reader: -\nYour ruling:\n';
  put(EEN, 'disputes.md', '# een\n');
  same(only(EEN, 'disputes.md'), ['fail disputes.md bakker:w22: no section, and the row is for the maintainer'], 'chaque ligne pour le mainteneur a sa section');
  put(EEN, 'disputes.md', DISPUTES.replace('Row: ', 'Rij: ') + '## overleven:w1\nSource: goeiedag\nRow: GOEIEDAG\nFirst reader: keep\n');
  same(only(EEN, 'disputes.md'), [
    'fail disputes.md bakker:w22: no « Row: » line',
    'fail disputes.md overleven:w1: a section for a row that is not for the maintainer'
  ], 'une section a ses lignes, et seules les lignes pour le mainteneur ont une section');
  fs.writeFileSync(path.join(EEN, 'disputes.md'), Buffer.from(DISPUTES, 'latin1'));
  same(only(EEN, 'disputes.md'), ['fail disputes.md -: not UTF-8'], 'disputes.md se décode comme les autres fichiers du lot');
  /* Une marque d'ordre cacherait son premier « ## » : la section passerait pour absente. */
  fs.writeFileSync(path.join(EEN, 'disputes.md'), Buffer.concat([Buffer.from([0xEF, 0xBB, 0xBF]), Buffer.from(DISPUTES)]));
  same(only(EEN, 'disputes.md'), ['fail disputes.md -: starts with a byte-order mark'], 'disputes.md nomme sa marque d\'ordre');
  put(EEN, 'disputes.md', DISPUTES);

  const change = { id: 'bakker:w22', ruling: 'change', words: 'keep it, and say why', confirmed: true, date: '2026-10-22' };
  put(EEN, 'rulings.json', []);
  same(only(EEN, 'rulings.json'), ['fail rulings.json bakker:w22: no ruling'], 'chaque section a sa décision');
  put(EEN, 'rulings.json', [{ id: 'bakker:w22', ruling: 'keep', words: null, confirmed: false, date: '22/10/2026', extra: 1 }]);
  same(only(EEN, 'rulings.json'), [
    'fail rulings.json bakker:w22: unknown field extra',
    'fail rulings.json bakker:w22: a keep ruling is confirmed: true',
    'fail rulings.json bakker:w22: date is YYYY-MM-DD'
  ], 'une décision : ses champs, sa confirmation et sa date');
  put(EEN, 'rulings.json', [Object.assign({}, change, { words: ' ', confirmed: false }), { id: 'overleven:w1', ruling: 'drop', words: null, confirmed: true, date: '2026-10-22' }]);
  same(only(EEN, 'rulings.json'), [
    'fail rulings.json bakker:w22: a change carries the maintainer\'s words',
    'fail rulings.json overleven:w1: no section in disputes.md'
  ], 'un changement porte les mots du mainteneur, et une décision a sa section');
  put(EEN, 'rulings.json', [change]);
  put(EEN, 'change.json', [{ id: 'bakker:w22', stamp: S('bakker:w22'), mot: 'MEENEMEN', raison: 'changé' }]);

  const GOOD_EEN = [
    'ok input.json 3 rows',
    'ok draft.json 3 rows',
    'ok review.json 1 keep, 1 dispute, 1 for maintainer',
    'ok retry.json 1 rows',
    'ok retry-review.json 1 keep, 0 dispute',
    'ok disputes.md 1 rows',
    'ok rulings.json 1 rows',
    'ok change.json 1 rows'
  ];
  same(run('check.js', [EEN]), { code: 0, lines: GOOD_EEN }, 'un lot complet passe, fichier par fichier');
  fs.renameSync(path.join(EEN, 'review.json'), path.join(EEN, 'review.json.old'));
  same(run('check.js', [EEN]), { code: 1, lines: [
    'ok input.json 3 rows',
    'ok draft.json 3 rows',
    'fail retry.json -: review.json missing or failing',
    'fail retry-review.json -: retry.json missing or failing',
    'fail disputes.md -: review.json missing or failing',
    'fail rulings.json -: disputes.md missing or failing',
    'fail change.json -: rulings.json missing or failing'
  ] }, 'un fichier dont le précédent manque ou échoue n\'est pas lu');
  fs.renameSync(path.join(EEN, 'review.json.old'), path.join(EEN, 'review.json'));
  fs.renameSync(path.join(EEN, 'input.json'), path.join(EEN, 'input.json.old'));
  same(run('check.js', [EEN]), { code: 1, lines: ['fail input.json -: missing'] }, 'un lot sans entrée est refusé');
  fs.renameSync(path.join(EEN, 'input.json.old'), path.join(EEN, 'input.json'));

  put(TWEE, 'draft.json', [
    { id: 'thuis:w24', stamp: S('thuis:w24'), mot: 'RUSTIG', raison: 'maître' },
    { id: 'thuis:w1', stamp: S('thuis:w1'), mot: 'DE STRAAT' }
  ]);
  put(TWEE, 'review.json', [{ id: 'thuis:w24', verdict: 'for maintainer: raison is maître' }, { id: 'thuis:w1', verdict: 'dispute: the article' }]);
  put(TWEE, 'retry.json', [{ id: 'thuis:w1', stamp: S('thuis:w1'), mot: 'DE STRAAT', raison: 'reprise' }]);
  put(TWEE, 'retry-review.json', [{ id: 'thuis:w1', verdict: 'dispute: still the article' }]);
  put(TWEE, 'disputes.md', ['thuis:w24', 'thuis:w1'].map(id => '## ' + id + '\nSource: -\nRow: -\nFirst reader: -\nSecond reader: -\nYour ruling:\n').join('\n'));
  put(TWEE, 'rulings.json', [
    { id: 'thuis:w24', ruling: 'drop', words: null, confirmed: true, date: '2026-10-22' },
    { id: 'thuis:w1', ruling: 'keep', words: 'the retry is right', confirmed: true, date: '2026-10-22' }
  ]);
  same(check(TWEE), [
    'ok input.json 2 rows',
    'ok draft.json 2 rows',
    'ok review.json 0 keep, 1 dispute, 1 for maintainer',
    'ok retry.json 1 rows',
    'ok retry-review.json 0 keep, 1 dispute',
    'ok disputes.md 2 rows',
    'ok rulings.json 2 rows'
  ], 'une seconde dispute va au mainteneur, comme un renvoi');
  console.log('  Check          ' + GOOD_EEN.length + ' fichiers, chacun avec ses refus');

  /* ==================================================== 5. ce que Merge prend */
  const D = { id: 'x', mot: 'D' }, R = { id: 'x', mot: 'R' }, K = { id: 'x', mot: 'K' };
  const v = verdict => [{ id: 'x', verdict }];
  const ruled = (ruling, confirmed) => [{ id: 'x', ruling, words: 'w', confirmed, date: '2026-10-22' }];
  const disputed = { 'draft.json': [D], 'review.json': v('dispute: a'), 'retry.json': [R] };
  const sent = { 'draft.json': [D], 'review.json': v('for maintainer: a') };
  same(kit.settle('x', { 'draft.json': [D], 'review.json': v('keep') }), { row: D, from: 'draft' }, 'le brouillon que la relecture garde');
  same(kit.settle('x', Object.assign({ 'retry-review.json': v('keep') }, disputed)), { row: R, from: 'retry' }, 'la reprise que la seconde relecture garde');
  same(kit.settle('x', Object.assign({ 'retry-review.json': v('dispute: b'), 'rulings.json': ruled('keep', true) }, disputed)), { row: R, from: 'retry' },
    'keep du mainteneur : la reprise, s\'il y en a une');
  same(kit.settle('x', Object.assign({ 'rulings.json': ruled('keep', true) }, sent)), { row: D, from: 'draft' }, 'keep du mainteneur : sinon le brouillon');
  same(kit.settle('x', Object.assign({ 'rulings.json': ruled('drop', true) }, sent)), { drop: true, dropped: D }, 'drop : rien à prendre, et la ligne reste à lire');
  same(kit.settle('x', Object.assign({ 'rulings.json': ruled('change', true), 'change.json': [K] }, sent)), { row: K, from: 'change' }, 'change confirmé : la ligne de change.json');
  same(kit.settle('x', Object.assign({ 'rulings.json': ruled('change', false), 'change.json': [K] }, sent)), { why: 'change not confirmed' }, 'un changement non confirmé n\'est pas pris');
  same(kit.settle('x', Object.assign({ 'rulings.json': ruled('change', true) }, sent)), { why: 'change.json has no row' }, 'un changement sans ligne n\'est pas pris');
  same(kit.settle('x', {}), { why: 'no draft' }, 'sans brouillon');
  same(kit.settle('x', { 'draft.json': [D] }), { why: 'no review' }, 'sans relecture');
  same(kit.settle('x', { 'draft.json': [D], 'review.json': v('dispute: a') }), { why: 'disputed, no retry' }, 'disputé, sans reprise');
  same(kit.settle('x', disputed), { why: 'no second review' }, 'une reprise sans seconde relecture');
  same(kit.settle('x', sent), { why: 'no ruling' }, 'pour le mainteneur, sans décision');

  /* ==================================================== 6. Merge */
  const TABLE = path.join(TMP, 'src', 'content', 'essai.js');
  same(run('merge.js', [TMP, path.join(TMP, 'ailleurs', 'essai')]), { code: 1, lines: ['fail essai -: never split: run Split first'] }, 'Merge refuse un genre jamais coupé');
  fs.renameSync(path.join(TWEE, 'rulings.json'), path.join(TWEE, 'rulings.json.old'));
  same(run('merge.js', [TMP, KIND]), { code: 1, lines: ['fail essai thuis:w24: unsettled, no ruling', 'fail essai thuis:w1: unsettled, no ruling'] },
    'Merge refuse une ligne non réglée');
  fs.renameSync(path.join(TWEE, 'rulings.json.old'), path.join(TWEE, 'rulings.json'));
  const review = text(path.join(EEN, 'review.json'));
  put(EEN, 'review.json', review.replace('"verdict": "keep"', '"verdict": "kept"'));
  const refused = run('merge.js', [TMP, KIND]);
  ok(refused.code === 1 && refused.lines[0] === 'fail review.json overleven:w1: verdict is « keep », « dispute: <reason> » or « for maintainer: <reason> », on one line' &&
    refused.lines[refused.lines.length - 1] === 'fail essai -: batch een does not pass Check', 'Merge refuse un lot qui ne passe pas Check : ' + JSON.stringify(refused));
  put(EEN, 'review.json', review);
  same(run('merge.js', [TMP, KIND]), { code: 1, lines: ['fail essai -: no table file src/content/essai.js'] }, 'Merge refuse une table sans fichier');

  const HEAD = '/* La table d\'essai de test/tools/fanout.js. */\r\n';
  const before = HEAD + table.MARKER + '\r\nNL.content.byDutch[\'essai\'] = {\r\n  \'hallo\': \'avant\',\r\n  \'rustig\': \'avant\',\r\n};\r\n';
  fs.writeFileSync(TABLE, before);
  /* La note de dag vit dans src/content/notes.js : la changer change l'empreinte de dag. Elle se
     change par la table, pas par son texte, que le Merge des explications récrit. */
  const NOTES = path.join(TMP, 'src', 'content', 'notes.js'), notes = text(NOTES), note = table.load(NOTES).entries.dag;
  ok(!!note, 'notes.js n\'a plus de note pour dag : l\'essai est à refaire');
  table.update(NOTES, { dag: Object.assign({}, note, { fr: (note ? note.fr : '') + ' Autrement dit.' }) });
  const now = st(course(TMP).byId('overleven:w2'));
  same(run('merge.js', [TMP, KIND]), { code: 1, lines: ['fail essai overleven:w2: stale, stamped ' + S('overleven:w2') + ' at Split, the source now stamps ' + now] },
    'Merge refuse une ligne dont la source a changé depuis Split');
  fs.writeFileSync(NOTES, notes);
  same(text(TABLE), before, 'un Merge refusé n\'écrit rien');

  const MERGED = ['ok essai 4 taken, 1 dropped', 'ok essai.js 4 set, 0 removed', 'ok essai.txt 4 rows'];
  same(run('merge.js', [TMP, KIND]), { code: 0, lines: MERGED }, 'Merge dit ce qu\'il prend, ce qu\'il écrit, et ce que le genre écrit de plus');
  const after = HEAD + table.MARKER + '\r\nNL.content.byDutch[\'essai\'] = {\r\n' + [
    '  \'dag\': \'DAG|reprise\',',
    '  \'de straat\': \'DE STRAAT|reprise\',',
    '  \'goeiedag\': \'GOEIEDAG|\',',
    '  \'hallo\': \'avant\',',
    '  \'meenemen\': \'MEENEMEN|changé\',',
    '  \'rustig\': \'avant\','
  ].join('\r\n') + '\r\n};\r\n';
  same(text(TABLE), after, 'chaque ligne réglée est écrite sous le néerlandais de sa source ; une ligne écartée et une clé d\'ailleurs restent');
  same(run('merge.js', [TMP, KIND]), { code: 0, lines: MERGED }, 'Merge se relance');
  same(text(TABLE), after, 'relancé, Merge redonne les mêmes octets');

  /* Un outil du kit finit quand sa boucle se vide, jamais par process.exit. Sous Node 24, process.exit attend les fils
     de V8 (DisposePlatform) pendant qu'un fil de fond attend un ramasse-miettes que seul le fil principal ferait : le
     processus ne finit plus, et spawnSync l'attend sans fin (nodejs/node#64274 ; corrigé dans Node 26.15.1, dans
     aucune version 24 en décembre 2026). Une exception non rattrapée sort par le même chemin. C'est le blocage du lot
     words, en plan 4b et, sur ce poste en décembre 2026, trois fois en 620 lancements de merge.js. PARK, chargé avec
     --stress-concurrent-allocation, le provoque comme le test de la correction (nodejs/node#66171) : à la sortie, une
     tâche d'une seconde au threadpool, qu'uv_library_shutdown attend avant DisposePlatform, et le tas rempli, pour que
     les fils d'allocation de fond s'y garent. Sur ce poste, merge.js, check.js et split.js sortis par process.exit se
     sont bloqués à chacun de dix lancements sans argument ; une tâche d'une demi-seconde ne suffit pas.
     Sous Node 20, le drapeau lui-même fait parfois avorter le processus à sa sortie, même quand sa boucle se vide : sur
     Linux par SIGABRT, sur une assertion de node_platform.cc (sur la CI en décembre 2026, 4 lancements sur 200 sous
     Node 20.20.2, aucun sur 200 sous Node 26.15.1), et sous Windows par le code 134
     (sur ce poste, reading.js une fois). Un outil qui ne finit ni par 0 ni par 1 le dit donc ici, avec son signal et le
     début de sa sortie d'erreur. */
  const PARK = path.join(TMP, 'park.js');
  fs.writeFileSync(PARK, `const { pbkdf2, pbkdf2Sync } = require('crypto');
process.on('exit', () => {
  const t = process.hrtime.bigint();
  pbkdf2Sync('a', 'b', 2e4, 64, 'sha512');
  const perRound = Number(process.hrtime.bigint() - t) / 2e4;
  pbkdf2('a', 'b', Math.ceil(1e9 / perRound), 64, 'sha512', () => {});
  for (let i = 0; i < 40; i++) new Array(1e5).fill(i);
});
`);
  const parked = (file, args) => {
    const r = spawnSync(process.execPath, ['--stress-concurrent-allocation', '--require', PARK, file].concat(args), { encoding: 'utf8', timeout: 60000 });
    const got = { code: r.status, lines: (r.stdout || '').split(/\r?\n/).filter(Boolean), hung: !!r.error && r.error.code === 'ETIMEDOUT' };
    if (r.status !== 0 && r.status !== 1) {
      if (r.signal) got.signal = r.signal;
      got.stderr = (r.stderr || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean).slice(0, 2).join(' / ');
    }
    return got;
  };
  const ABORTS = path.join(TMP, 'avorte.js');
  fs.writeFileSync(ABORTS, 'console.error(\'avorté exprès\');\nprocess.abort();\n');
  const aborted = parked(ABORTS, []);
  ok(aborted.code !== 0 && aborted.code !== 1 && /^avorté exprès/.test(aborted.stderr || ''),
    'un script qui avorte sous PARK dit son code ou son signal, et le début de sa sortie d\'erreur : ' + JSON.stringify(aborted));
  /* Chaque sortie d'un outil que les suites lancent : Split, Check et Merge au travail, fetch.js dans sa promesse, et
     chacun sans argument. Le premier bloqué arrête la liste, au bout d'une minute. */
  const usage = line => ({ code: 1, lines: ['usage: node tools/content/' + line] });
  [
    ['split.js', [TMP, KIND], { code: 0, lines: ['een 3', 'twee 2'] }],
    ['check.js', [EEN], run('check.js', [EEN])],
    ['merge.js', [TMP, KIND], { code: 0, lines: MERGED }],
    ['fetch.js', [TMP, 'zz'], { code: 1, lines: ['fail zz: no such pin'] }],
    ['split.js', [], usage('split.js <repo> <kind folder> [<id>…]')],
    ['check.js', [], usage('check.js <batch folder>')],
    ['merge.js', [], usage('merge.js <repo> <kind folder>')],
    ['fetch.js', [], usage('fetch.js <repo> [<name>...] [--from <folder>]')],
    ['reading.js', [], usage('reading.js <repo> <WS> [--kind <kind> | --unsentenced]')],
    ['texts-page.js', [], usage('texts-page.js <repo> <WS>')],
    ['kaikki.js', [], usage('kaikki.js <repo>')],
    ['tatoeba.js', [], usage('tatoeba.js <repo>')]
  ].some(([script, args, want]) => {
    const got = parked(path.join(TMP, 'tools', 'content', script), args);
    same(got, Object.assign({}, want, { hung: false }), script + (args.length ? '' : ' sans argument') + ' finit seul quand un fil de fond attend un ramasse-miettes à sa sortie');
    return got.hung;
  });
  same(text(TABLE), after, 'Merge, lancé ainsi, redonne les mêmes octets');
  /* Les sorties que PARK ne voit pas ici (un refus levé, un chargement qui échoue, la fin d'une suite) finissent de
     même : aucun fichier de tools/content/, ni aucun script que ce fichier lance, ne nomme process.exit. Le chargement
     qui échoue passe aussi sous PARK, dans le bloc du genre grammar (test/smoke.js). */
  const CONTENT = path.join(ROOT, 'tools', 'content');
  same(fs.readdirSync(CONTENT, { recursive: true }).filter(f => /\.js$/.test(f)).map(f => 'tools/content/' + f.split(path.sep).join('/'))
    .concat('test/smoke.js', 'test/content.js', 'test/lib/browser.js', 'test/tools/fanout.js')
    .filter(f => /\bprocess\.exit\s*\(/.test(text(path.join(ROOT, f)))), [], 'les outils du kit et les scripts que ce fichier lance finissent sans process.exit');
  /* Un cours qui ne se charge pas, dans une copie dont src/content/texts.js lève une erreur : test/lib/browser.js le dit
     une fois, Check le redit à chaque ligne sans rouvrir la page, et l'outil finit seul, avec 1, même quand le genre
     rattrape l'erreur. Deux genres d'essai ouvrent le cours dans leur check, comme les vrais ; « rattrape » en rattrape
     l'erreur, et chacune de ses lignes passe. */
  const BR = copyKit(ROOT, path.join(TMP, 'casse'));
  fs.appendFileSync(path.join(BR, 'src', 'content', 'texts.js'), '\nthrow new Error(\'cassé exprès\');\n');
  const opener = swallow => '/* Un genre d\'essai de test/tools/fanout.js : son check ouvre le cours. */\nmodule.exports = {\n' +
    '  stamp: [], fields: [\'mot\'], tables: [], split: () => [], merge: () => ({}),\n' +
    (swallow ? '  check: (row, input, ctx) => { try { ctx.course(); } catch (e) { /* rattrapée */ } return []; }\n'
      : '  check: (row, input, ctx) => { ctx.course(); return []; }\n') + '};\n';
  const BROKEN = ['a', 'b'].map(id => ({ id, stamp: '0000000' + id, copies: [] }));
  const brokenCheck = name => {
    fs.writeFileSync(path.join(BR, 'tools', 'content', 'kinds', name + '.js'), opener(name === 'rattrape'));
    const lot = path.join(BR, 'drafts', name, 'lot');
    fs.mkdirSync(lot, { recursive: true });
    put(lot, 'input.json', BROKEN);
    put(lot, 'draft.json', BROKEN.map(r => ({ id: r.id, stamp: r.stamp, mot: r.id })));
    return parked(path.join(BR, 'tools', 'content', 'check.js'), [lot]);
  };
  const LOADFAIL = 'LOAD FAIL src/content/texts.js: cassé exprès';
  same(brokenCheck('ouvre'), { code: 1, lines: [LOADFAIL, 'ok input.json 2 rows'].concat(BROKEN.map(r => 'fail draft.json ' + r.id + ': the kind\'s check threw: cassé exprès')), hung: false },
    'Check dit une fois que le cours ne se charge pas, refuse chaque ligne, et finit seul');
  same(brokenCheck('rattrape'), { code: 1, lines: [LOADFAIL, 'ok input.json 2 rows', 'ok draft.json 2 rows'], hung: false },
    'un cours qui ne se charge pas fait échouer Check, même quand le genre rattrape l\'erreur');

  /* Une seconde table illisible : rien n'est écrit, pas même la première. */
  const DEUX = path.join(TMP, 'drafts', 'deux');
  fs.cpSync(KIND, DEUX, { recursive: true });
  kindFile('deux', text(path.join(KINDS, 'essai.js')).replace('tables: [\'essai\']', 'tables: [\'essai\', \'casse2\']').replace('merge: row => ({ essai: row.mot + \'|\' + (row.raison || \'\') })', 'merge: row => ({ essai: \'autre\', casse2: row.mot })'));
  fs.writeFileSync(path.join(TMP, 'src', 'content', 'casse2.js'), '/* casse2 */\nNL.content.byDutch = {};\n');
  const tableBefore = text(TABLE);
  const broken = run('merge.js', [TMP, DEUX]);
  ok(broken.code === 1 && broken.lines.length === 1 && /^fail deux -: .*casse2\.js/.test(broken.lines[0]), 'Merge refuse une table illisible : ' + JSON.stringify(broken));
  same(text(TABLE), tableBefore, 'une seconde table illisible : la première n\'est pas écrite');

  /* Une seconde table qui ne s'écrit pas (une valeur tient undefined) : rien n'est écrit, pas
     même la première. */
  const TROIS = path.join(TMP, 'drafts', 'trois');
  fs.cpSync(KIND, TROIS, { recursive: true });
  kindFile('trois', text(path.join(KINDS, 'essai.js')).replace('tables: [\'essai\']', 'tables: [\'essai\', \'casse3\']').replace('merge: row => ({ essai: row.mot + \'|\' + (row.raison || \'\') })', 'merge: row => ({ essai: \'autre\', casse3: { mot: undefined } })'));
  fs.writeFileSync(path.join(TMP, 'src', 'content', 'casse3.js'), '/* casse3 */\n' + table.MARKER + '\nNL.content.byDutch[\'casse3\'] = {\n};\n');
  const unwritable = run('merge.js', [TMP, TROIS]);
  same(unwritable, { code: 1, lines: ['fail trois -: a table value holds undefined at « mot »: write null, or leave the key out'] }, 'Merge refuse une valeur qu\'une table ne sait pas écrire');
  same(text(TABLE), tableBefore, 'une seconde table qui ne s\'écrit pas : la première n\'est pas écrite');

  kindFile('vide','module.exports = { stamp: [], fields: [\'mot\'], tables: [\'vide\'], split: () => [], check: () => [], merge: () => ({}) };\n');
  same(run('split.js', [TMP, path.join(TMP, 'drafts', 'vide')]), { code: 0, lines: [] }, 'un genre sans travail se coupe en rien');
  same(run('merge.js', [TMP, path.join(TMP, 'drafts', 'vide')]), { code: 0, lines: ['ok vide 0 taken, 0 dropped'] }, 'un genre sans travail se fond sans table');
  console.log('  Merge          4 prises, 1 écartée, refus et relance ; chaque outil finit seul, même sur un cours qui ne se charge pas');

  /* ==================================================== 7. le rédacteur des tables */
  const LS = String.fromCharCode(0x2028), BS = '\\';
  same(table.literal('l\'eau\n\t\\\u0001' + LS), String.raw`'l\'eau\n\t\\\u0001` + BS + 'u2028\'', 'une chaîne s\'écrit entre apostrophes, échappée, U+2028 compris');
  same(table.literal({ fr: 'a', 'en-GB': null, n: 2, b: false, l: [1, 'x'], re: /a\/b/i, o: {} }),
    String.raw`{ fr: 'a', 'en-GB': null, n: 2, b: false, l: [1, 'x'], re: /a\/b/i, o: {} }`, 'un objet garde l\'ordre de ses clés');
  throws(() => table.literal(undefined), /^a table value holds undefined:/, 'undefined n\'est pas une valeur');
  throws(() => table.literal({ a: undefined }), /^a table value holds undefined at « a »:/, 'ni dans un objet');
  throws(() => table.literal(new Date(0)), /^a table value holds \[object Date\]:/, 'une date n\'est pas une valeur');
  throws(() => table.literal(NaN), /^a table value holds number:/, 'NaN n\'est pas une valeur');

  const ROND = path.join(TMP, 'src', 'content', 'rond.js');
  fs.writeFileSync(ROND, '/* rond */\n' + table.MARKER + '\nNL.content.byDutch[\'rond\'] = {\n};\n');
  const odd = { 'z': 'l\'eau\n\u0001' + LS, 'a b': { fr: 'x', en: null }, 'É': [1, true, /x+/g] };
  same(table.update(ROND, odd), { set: 3, removed: 0 }, 'update dit ce qu\'il pose');
  const back = table.load(ROND);
  same(Object.keys(back.entries), ['a b', 'z', 'É'], 'les clés sont triées par unités de code');
  same([back.entries.z, back.entries['a b'], String(back.entries['É'][2])], [odd.z, odd['a b'], '/x+/g'], 'une valeur écrite se relit telle quelle');
  same([back.head, back.eol, back.name], ['/* rond */\n', '\n', 'rond'], 'l\'en-tête et les fins de ligne LF sont gardés');
  same(table.update(ROND, { z: null, absent: null }), { set: 0, removed: 1 }, 'null ôte une clé, et une clé absente ne compte pas');
  same(table.serialize(table.load(TABLE)), text(TABLE), 'une table récrite sans changement redonne ses octets, en CRLF');
  fs.writeFileSync(ROND, '/* rond */\nNL.content.byDutch = {};\n');
  throws(() => table.load(ROND), /: no « NL\.content\.byDutch = NL\.content\.byDutch \|\| \{\}; » line$/, 'un fichier sans la ligne de table est refusé');
  fs.writeFileSync(ROND, table.MARKER + '\nNL.content.byDutch[\'rond\'] = {};\nNL.content.byDutch[\'autre\'] = {};\n');
  throws(() => table.load(ROND), /: sets byDutch\['rond'\], byDutch\['autre'\], and a table file sets byDutch\['rond'\] alone$/, 'un fichier tient une table');
  /* Les tables du cours sont écrites comme le rédacteur les écrit : un Merge qui en récrit une
     ne change que ses lignes. */
  C.NL.content.TABLES.forEach(t => {
    const f = path.join(ROOT, 'src', 'content', t.table + '.js');
    ok(table.serialize(table.load(f)) === text(f), 'src/content/' + t.table + '.js n\'est pas écrite comme tools/content/lib/table.js l\'écrit');
  });
  console.log('  tables         littéraux, tri, en-tête, fins de ligne ; ' + C.NL.content.TABLES.map(t => t.table).join(', ') + ' dans sa forme');

  /* ==================================================== 8. le cache épinglé */
  const keys = Object.keys(cache.PINS);
  same(keys.length, 7, 'sept fichiers épinglés');
  keys.forEach(k => {
    const p = cache.PINS[k];
    ok(/^https:\/\//.test(p.url) && /^\d{4}-\d{2}-\d{2}$/.test(p.date) && Number.isInteger(p.bytes) && /^[0-9a-f]{64}$/.test(p.sha256),
      k + ' : une épingle a son adresse https, sa date, sa taille et son sha256');
  });
  same(cache.select(['kaikki', 'x'], cache.PINS), { keys: ['kaikki/nl.jsonl'], unknown: ['x'] }, 'un nom est une clé ou son préfixe');
  same(cache.select(['tatoeba'], cache.PINS).keys.length, 6, 'tatoeba désigne ses six fichiers');
  same(require(path.join(ROOT, 'tools', 'content', 'tatoeba')).KEYS.map(k => cache.PINS[k].date + ' ' + cache.PINS[k].bytes),
    ['2026-11-07 19573559', '2026-11-07 198969137', '2026-11-07 76213829', '2026-11-07 2746200', '2026-11-07 992641', '2026-11-07 2435399'],
    'tatoeba : les six fichiers du 7 novembre 2026, par leur date et leur taille');

  const sha = s => crypto.createHash('sha256').update(s).digest('hex');
  const PIN = (url, body, more) => Object.assign({ url, date: '2026-10-22', bytes: Buffer.byteLength(body), sha256: sha(body) }, more);
  const SEED = path.join(TMP, 'seed');
  fs.mkdirSync(SEED);
  fs.writeFileSync(path.join(SEED, 'a.txt'), 'bonjour\n');
  fs.writeFileSync(path.join(SEED, 'b.txt'), 'pas pareil\n');
  const pins = { 't/a.txt': PIN('https://example.invalid/a.txt', 'bonjour\n'), 't/b.txt': PIN('https://example.invalid/b.txt', 'autre\n'), 't/c.txt': PIN('https://example.invalid/c.txt', 'c') };
  same(await cache.fetch(TMP, ['t'], { from: SEED, pins }), { ok: false, lines: [
    'ok t/a.txt 8 bytes, sha256 ' + sha('bonjour\n').slice(0, 12) + '…',
    'fail t/b.txt: sha256 ' + sha('pas pareil\n').slice(0, 12) + '…, pinned ' + sha('autre\n').slice(0, 12) + '… on 2026-10-22: the source changed, and the pin is to redo in a task',
    'fail t/c.txt: no c.txt in ' + SEED
  ] }, 'un fichier copié est vérifié contre son épingle');
  same(fs.readdirSync(path.join(TMP, '.cache', 't')), ['a.txt'], 'un fichier qui ne correspond pas est effacé');
  same(await cache.fetch(TMP, ['t/a.txt', 'zz'], { from: SEED, pins }), { ok: false, lines: ['fail zz: no such pin', 'ok t/a.txt (cached)'] },
    'un fichier déjà vérifié n\'est pas recopié, et un nom inconnu est nommé');
  same(cache.get(TMP, 't/a.txt', pins), path.join(TMP, '.cache', 't', 'a.txt'), 'get rend le chemin d\'un fichier en cache');
  throws(() => cache.get(TMP, 't/b.txt', pins), /^\.cache\/t\/b\.txt is missing: run node tools\/content\/fetch\.js \. t\/b\.txt$/, 'get dit la commande qui manque');
  fs.writeFileSync(path.join(SEED, 'd.txt'), 'pas pareil\n');
  const pinsD = { 't2/d.txt': PIN('https://example.invalid/d.txt', 'bonjour\n') };
  fs.mkdirSync(path.join(TMP, '.cache', 't2'), { recursive: true });
  fs.writeFileSync(path.join(TMP, '.cache', 't2', 'd.txt'), 'bonjour?\n');
  await cache.fetch(TMP, ['t2'], { from: SEED, pins: pinsD });
  ok(!fs.existsSync(path.join(TMP, '.cache', 't2', 'd.txt')), 'un fichier en cache de la bonne taille mais d\'un autre sha256 est effacé');

  /* Un serveur local : une redirection, un .bz2, un .tar.bz2 dont on prend un membre, et
     une adresse absente. Les archives sont faites ici, avec bzip2 et tar. */
  const WORK = path.join(TMP, 'archives');
  fs.mkdirSync(WORK);
  fs.writeFileSync(path.join(WORK, 'h.txt'), 'hallo\n');
  fs.writeFileSync(path.join(WORK, 'user.csv'), '1\tnld\n');
  [['bzip2', ['-k', 'h.txt']], ['tar', ['-cf', 'u.tar', 'user.csv']], ['bzip2', ['u.tar']]].forEach(c => {
    const r = spawnSync(c[0], c[1], { cwd: WORK, encoding: 'utf8' });
    ok(r.status === 0, c[0] + ' ' + c[1].join(' ') + ' : ' + (r.error ? r.error.code : r.stderr));
  });
  const server = http.createServer((req, res) => {
    if (req.url === '/r/h.txt.bz2') { res.writeHead(302, { location: '/f/h.txt.bz2' }); res.end(); return; }
    const m = /^\/f\/([\w.]+)$/.exec(req.url);
    if (m && fs.existsSync(path.join(WORK, m[1]))) { res.writeHead(200); res.end(fs.readFileSync(path.join(WORK, m[1]))); return; }
    res.writeHead(404);
    res.end();
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const base = 'http://127.0.0.1:' + server.address().port;
  const served = {
    'h/h.txt': PIN(base + '/r/h.txt.bz2', 'hallo\n'),
    'h/user.csv': PIN(base + '/f/u.tar.bz2', '1\tnld\n', { member: 'user.csv' }),
    'h/x.txt': PIN(base + '/f/x.txt.bz2', 'x')
  };
  const fetched = await cache.fetch(TMP, ['h'], { pins: served });
  server.close();
  same(fetched, { ok: false, lines: [
    'ok h/h.txt 6 bytes, sha256 ' + sha('hallo\n').slice(0, 12) + '…',
    'ok h/user.csv 6 bytes, sha256 ' + sha('1\tnld\n').slice(0, 12) + '…',
    'fail h/x.txt: HTTP 404'
  ] }, 'un téléchargement suit une redirection, se décompresse, et prend son membre dans un tar');
  same(fs.readdirSync(path.join(TMP, '.cache', 'h')).sort(), ['h.txt', 'user.csv'], 'aucun fichier partiel ne reste');
  same(run('fetch.js', [TMP, 'zz']), { code: 1, lines: ['fail zz: no such pin'] }, 'fetch.js nomme un fichier qui n\'est pas épinglé');
  same(run('fetch.js', []).code, 1, 'fetch.js sans dépôt dit son usage');
  ok(text(path.join(ROOT, '.gitignore')).split(/\r?\n/).indexOf('.cache/') >= 0, '.gitignore n\'ignore pas .cache/ : les données téléchargées entreraient dans le dépôt');
  console.log('  cache          dossier, serveur local, redirection, bzip2, tar');

  /* ==================================================== une source hors du cours, et les ids nommés */
  {
    /* Un genre peut donner lui-même la source de ses lignes (sourceOf) : ici une table, sans copies ;
       le genre words donne une unité à venir. Le kit lit la source par lui, et le split du genre
       reçoit les ids nommés (ctx.ids), ou null. */
    kindFile('unite', `/* Le genre d'essai de test/tools/fanout.js dont la source n'est pas un élément du cours. */
const UNITS = { x: { nl: 'x', fr: 'l’unité x', en: 'unit x', n: 1 } };
module.exports = {
  stamp: [s => s.n],
  fields: ['mot'],
  tables: [],
  sourceOf: (C, id) => UNITS[id.split(':')[0]],
  split: (C, ctx) => [{ batch: 'x', rows: ['x:s00', 'x:s01'].map(id => ({ id, asked: ctx.ids })) }],
  check: row => (row.mot === 'ok' || row.mot === 'doute' ? [] : ['mot is not ok']),
  forMaintainer: row => (row.mot === 'doute' ? 'à voir' : ''),
  merge: () => ({}),
  write: taken => ['ok unite.txt ' + taken.map(x => x.id).join(' ')]
};
`);
    const UX = path.join(TMP, 'drafts', 'unite'), XB = path.join(UX, 'x');
    same(run('split.js', [TMP, UX]), { code: 0, lines: ['x 2'] }, 'Split coupe les lignes d\'une source hors du cours');
    const xin = f => (fs.existsSync(f) ? JSON.parse(text(f)) : null);
    const xrows = xin(path.join(XB, 'input.json')) || [];
    same(xrows, [{ id: 'x:s00', stamp: kit.stamp(kit.loadKind(TMP, 'unite'), { nl: 'x', n: 1 }, C.NL), copies: [], asked: null }, { id: 'x:s01', stamp: (xrows[0] || {}).stamp, copies: [], asked: null }],
      'une ligne d\'entrée : l\'empreinte de la source que le genre donne, aucune copie, et le split a reçu ids null');
    const UN = path.join(TMP, 'nommes', 'unite');
    same([run('split.js', [TMP, UN, 'x:s01']), (xin(path.join(UN, 'x', 'input.json')) || []).map(r => [r.id, r.asked])],
      [{ code: 0, lines: ['x 1'] }, [['x:s01', ['x:s01']]]], 'le split d\'un genre reçoit les ids nommés');
    fs.mkdirSync(XB, { recursive: true });
    put(XB, 'draft.json', xrows.map(r => ({ id: r.id, stamp: r.stamp, mot: 'ok' })));
    put(XB, 'review.json', xrows.map(r => ({ id: r.id, verdict: 'keep' })));
    same(run('check.js', [XB]), { code: 0, lines: ['ok input.json 2 rows', 'ok draft.json 2 rows', 'ok review.json 2 keep, 0 dispute'] }, 'Check lit un lot dont la source est hors du cours');
    same(run('merge.js', [TMP, UX]), { code: 0, lines: ['ok unite 2 taken, 0 dropped', 'ok unite.txt x:s00 x:s01'] }, 'Merge lit la source par le genre et, sans table, n\'écrit que ce que write écrit');
    const readingU = require(path.join(LIB, 'reading'));
    same(readingU.every(TMP, TMP, 'unite').lines.slice(0, 7), ['# unite: every row', '', '2 rows: 2 taken, 0 dropped.', '', '- `x` (x:s00) — l’unité x · unit x', '  - kept by the first reader', '  - row: {"mot":"ok"}'],
      'l\'outil de lecture lit la source par le genre, et sous une ligne d\'un genre sans table, ce qu\'elle écrit');
    /* Une ligne écartée par le mainteneur montre aussi ce qu'elle écrivait. */
    const UDW = path.join(TMP, 'ecartee'), UD = path.join(UDW, 'drafts', 'unite'), UDX = path.join(UD, 'x');
    run('split.js', [TMP, UD, 'x:s01']);
    fs.mkdirSync(UDX, { recursive: true });
    const udRows = xin(path.join(UDX, 'input.json')) || [];
    put(UDX, 'draft.json', udRows.map(r => ({ id: r.id, stamp: r.stamp, mot: 'doute' })));
    put(UDX, 'review.json', udRows.map(r => ({ id: r.id, verdict: 'for maintainer: à voir' })));
    put(UDX, 'disputes.md', '## x:s01\nSource: x\nRow: doute\nFirst reader: for maintainer: à voir\n');
    put(UDX, 'rulings.json', [{ id: 'x:s01', ruling: 'drop', words: 'pas celui-là', confirmed: true, date: '2026-10-22' }]);
    same(readingU.every(TMP, UDW, 'unite').lines.slice(2), ['1 rows: 0 taken, 1 dropped.', '', '- `x` (x:s01) — l’unité x · unit x', '  - ruled drop on 2026-10-22: pas celui-là', '  - row: {"mot":"doute"}'],
      'une ligne écartée d\'un genre sans table montre ce qu\'elle écrivait');
    /* course() donne les unités du cours. */
    same(C.units && C.units.map(u => u.id).join(' '), C.RAW.units.map(u => u.id).join(' '), 'C.units : les unités du cours dans l\'ordre');
    console.log('  source du genre sourceOf, ctx.ids : Split, Check, Merge, lecture');
  }

  /* ==================================================== le genre flemish */
  {
    /* tools/content/kinds/flemish.js dans un dépôt à lui, sous la copie : test/data en plus
       (OpenTaal et flemish.tsv), les sources de l'essai ôtées de be.js et deux formes ôtées de
       flemish.tsv, pour que l'essai ne dépende pas de ce que le cours tient déjà, et un extrait
       du Wiktionnaire fait ici, d'une ligne. check.js lit le dépôt qui le contient : les outils
       se lancent donc depuis celui-ci. */
    const spelling = require('../lib/spelling');
    const FR = path.join(TMP, 'flamand');
    copyKit(ROOT, FR);
    beforeWords(FR);
    const runFr = (script, args) => runIn(FR, script, args);
    const PICK = {
      'overleven:p3': { be: 'Sorry, ik heb da nie verstaan.', evidence: 'rule:da+nie' },
      'dokter:p6': { be: 'Hebde een voorschrift nodig?', evidence: 'rule:kunde' },
      'onderweg:w0': { be: 'de velo, de fiets', evidence: 'wiktionary:velo' },
      'weekend:p1': { be: 'Allez, ’t regent weer.', evidence: 'none' }
    };
    const BE = path.join(FR, 'src', 'content', 'be.js'), TSV = path.join(FR, 'test', 'data', 'flemish.tsv');
    const off = {};
    Object.keys(PICK).concat(['overleven:w2', 'overleven:w12', 'overleven:p9', 'ikengij:p4']).forEach(id => { off[C.byId(id).nl] = null; });
    table.update(BE, off);
    fs.writeFileSync(TSV, text(TSV).replace(/^(allez|hebde)\t[^\n]*\n/gm, ''));
    const EXTRACT = path.join(FR, '.cache', 'kaikki', 'belgian.tsv');
    fs.mkdirSync(path.dirname(EXTRACT), { recursive: true });
    fs.writeFileSync(EXTRACT, '# kaikki/nl.jsonl sha256 ' + cache.PINS['kaikki/nl.jsonl'].sha256 + '\nvelo\tnoun\tBelgium\t(essai)\n');
    const K = require(path.join(FR, 'tools', 'content', 'kinds', 'flemish'));
    const CF = course(FR);

    /* Les règles : celles que be.js suit déjà, sur des mots entiers, majuscule gardée. */
    same(K.RULES.map(r => r.name), ['kunde', 'ge', 'da', 'nie', 't', 'is'], 'six règles, dans leur ordre');
    [['Dat is lekker.', 'rule:da'], ['Wat betekent dat?', 'rule:da'], ['Is dat alles?', 'rule:da'], ['Sorry, ik heb dat niet verstaan.', 'rule:da+nie'],
      ['Kunt u mij helpen?', 'rule:kunde'], ['Hoe laat is het?', 'rule:t'], ['Hoeveel is het?', 'rule:t'], ['nog eens', 'rule:is']].forEach(([nl, ev]) =>
      same(K.outputs(nl)[ev], C.NL.content.byDutch.be[nl], 'les règles écrivent ce que be.js tient déjà : « ' + nl + ' », ' + ev));
    same(K.compose('Wat is dat? Dat is het.', ['da', 't']), { text: 'Wa is da? Da’s ’t.', idle: [] }, '« dat is » se contracte, et une règle garde la majuscule');
    same(K.compose('Het regent. Kunt u het?', ['kunde', 't']).text, '’t Regent. Kunde ’t?', '« ’t » passe sa majuscule au mot suivant');
    same(K.compose('Water, niets en wattig.', ['da', 'nie']), { text: 'Water, niets en wattig.', idle: ['da', 'nie'] }, 'une règle ne touche que des mots entiers');
    const all = K.outputs('Kunt u dat niet eens?');
    same([Object.keys(all).length, all['rule:kunde+da+nie+is'], 'rule:kunde+ge' in all], [23, 'Kunde da nie is?', false],
      'outputs donne chaque combinaison où chaque règle change quelque chose');
    same(K.outputs('Goedemorgen.'), {}, 'sans règle qui s\'applique, rien');
    /* Les règles kunde et ge : dans une question, derrière un verbe inversé en tête ou derrière le mot qui
       la pose, « ge » et le verbe à sa forme en t, ou la forme contractée ; ailleurs, derrière un verbe qui
       n'a pas la forme de son sujet, devant ce qui peut suivre « ton », ou quand un « je », un « u » ou un
       « zich » reste, rien plutôt qu'une forme fausse (#92). */
    const FIRES = [['Wat doe je meestal?', 'ge'], ['Heeft u dat?', 'ge'], ['Hoe oud ben je?', 'ge'], ['Hoe zeg je dat in het Nederlands?', 'ge'],
      ['Kunt u mij helpen?', 'ge'], ['u', 'ge'], ['U', 'ge'], ['Sorry, kan je dat herhalen?', 'ge'], ['Om hoe laat kom je?', 'ge'],
      ['Met wie ga je?', 'ge'], ['Hoe heet je?', 'ge'], ['Kan je Engels?', 'ge'], ['Kunt u dat spellen, a.u.b.?', 'ge'], ['En waar woon je?', 'ge'],
      ['Heb je tijd?', 'kunde']];
    same(FIRES.map(([nl, rule]) => K.compose(nl, [rule]).text),
      ['Wat doet ge meestal?', 'Hebt ge dat?', 'Hoe oud zijt ge?', 'Hoe zegt ge dat in het Nederlands?', 'Kunt ge mij helpen?', 'ge', 'Ge',
        'Sorry, kunt ge dat herhalen?', 'Om hoe laat komt ge?', 'Met wie gaat ge?', 'Hoe heet ge?', 'Kunt ge Engels?', 'Kunt ge dat spellen, a.u.b.?',
        'En waar woont ge?', 'Hebde tijd?'],
      'dans une question, derrière un verbe inversé, la règle ge met le verbe à sa forme en t, et la règle kunde le contracte');
    const IDLE = [['Ik stuur u een mail.', 'ge'], ['Niks speciaals, en bij u?', 'ge'], ['dank u wel', 'ge'], ['Ik zie je morgen.', 'ge'],
      ['Fiets je naar het werk?', 'ge'], ['Dat doet je goed.', 'ge'], ['De dokter ziet je nu.', 'ge'], ['Morgen bent u vrij.', 'ge'],
      ['Doe je best!', 'ge'], ['Je moet je haasten.', 'ge'], ['Wie heeft je geholpen?', 'ge'], ['Wie heeft u geholpen?', 'ge'],
      ['Wat heeft je zo boos gemaakt?', 'ge'], ['Wat doet je vader?', 'ge'], ['Hoe heet je zus?', 'ge'], ['Hoe heet je haar?', 'ge'], ['Heb je je fiets?', 'ge'],
      ['Weet u welke maat u hebt?', 'ge'], ['Ik heb je vriend ontmoet.', 'kunde'], ['Ik ben je broer.', 'kunde'], ['Daar ben je niet veilig.', 'kunde'],
      ['Heb je je zus gevonden?', 'kunde'], ['Kunt u zich even omdraaien?', 'kunde']];
    same(IDLE.map(([nl, rule]) => K.compose(nl, [rule]).text), IDLE.map(([nl]) => nl),
      'hors d\'une question, derrière « wie » ou un verbe qui n\'a pas la forme de son sujet, devant ce qui peut suivre « ton », ou quand un « je », un « u » ou un « zich » reste, les règles kunde et ge n\'écrivent rien');
    /* Chaque forme qu'une règle écrit a sa raison dans `why`, et `why` ne garde rien qu'elle n'écrive pas :
       sinon Merge lèverait, et Check refuserait une forme juste, le jour où flemish.tsv ne la tient plus.
       Les formes en t que la règle ge donne au verbe n'en ont pas : ce sont des formes qu'OpenTaal tient. */
    const SAMPLE = { kunde: 'Kunt u? Kun je? Hebt u? Heeft u? Heb je? Bent u? Ben je?', ge: 'Doe je dat? Heeft u dat? Ben je dat?', da: 'Dat is wat dat', nie: 'niet', t: 'het', is: 'eens' };
    const SP = spelling.open(FR, CF.NL);
    K.RULES.forEach(r => {
      const verbs = new Set(Object.values(r.verbs || {}));
      const before = new Set(spelling.tokens(SAMPLE[r.name]).map(spelling.stem));
      const written = spelling.tokens(r.apply(SAMPLE[r.name])).map(spelling.stem).filter(f => !before.has(f));
      same([...new Set(written)].filter(f => f !== 't' && !verbs.has(f)).sort(), Object.keys(r.why).sort(), 'la règle ' + r.name + ' donne une raison à chaque forme qu\'elle écrit');
      same([...verbs].filter(f => !SP.forms.has(f)), [], 'la règle ' + r.name + ' ne donne au verbe que des formes qu\'OpenTaal tient');
    });

    /* Split, sans id nommé : rien des unités 1 à 12, lues en phase 3 (une réponse null n'est pas stockée), même quand
       le cours n'a qu'elles. Nommées (ctx.ids), leurs lignes se coupent, be ou non, en un lot d'unités entières. */
    same(runFr('split.js', [FR, path.join(FR, 'vide', 'flemish')]), { code: 0, lines: [] }, 'sans id nommé, Split ne recoupe rien des unités 1 à 12');
    const IDS = ['overleven:w0', 'overleven:w2', 'overleven:w12', 'overleven:p3', 'overleven:p9', 'ikengij:p4', 'onderweg:w0', 'werkbasis:p7', 'dokter:w2', 'dokter:p6', 'weekend:p1'];
    const KD = path.join(FR, 'drafts', 'flemish');
    same(runFr('split.js', [FR, KD].concat(IDS)), { code: 0, lines: ['overleven-weekend 11'] },
      'nommées, des lignes des unités 1 à 12 se coupent, en un lot nommé de sa première et de sa dernière unité');
    const B1 = path.join(KD, 'overleven-weekend');
    const rowOf = id => JSON.parse(text(path.join(B1, 'input.json'))).find(r => r.id === id);
    same((rowOf('overleven:w0') || {}).nl, 'hallo', 'nommé, un mot que be.js tient se recoupe');
    const sorry = CF.byId('overleven:p3');
    same(rowOf('overleven:p3'), {
      id: 'overleven:p3', stamp: kit.stamp(kit.loadKind(FR, 'flemish'), sorry, CF.NL), copies: [],
      nl: 'Sorry, ik heb dat niet verstaan.', kind: 'phrase', unit: 'overleven', meaning: CF.NL.gloss.meaning(sorry), siblings: [],
      rules: { 'rule:da': 'Sorry, ik heb da niet verstaan.', 'rule:nie': 'Sorry, ik heb dat nie verstaan.', 'rule:da+nie': 'Sorry, ik heb da nie verstaan.' }
    }, 'une ligne d\'entrée : le néerlandais, son genre, son unité, son sens, ses frères de sens et ce que les règles en font');
    same(rowOf('overleven:w2').siblings.map(s => s.nl), ['de dag'], 'les frères de sens d\'une source sont dans sa ligne');

    /* Split sur le cours entier, be.js vidé des formes des 22 unités de UNITS (words-a2.js, 35 à 56). Les nombres suivent le cours
       (les phrases du plan 4c s'y ajoutent) : rien n'est épinglé. */
    const FS = path.join(TMP, 'flamand-split');
    copyKit(ROOT, FS, ['build.sh', 'src', 'test/lib', 'tools']);
    const OWN = new Set(require(path.join(ROOT, 'tools', 'content', 'kinds', 'words-a2')).UNITS.map(u => u.id));
    const clear = {};
    C.sources.filter(s => OWN.has(s.unit)).forEach(s => { clear[s.nl] = null; });
    table.update(path.join(FS, 'src', 'content', 'be.js'), clear);
    const KS = path.join(FS, 'drafts', 'flemish'), cutS = runIn(FS, 'split.js', [FS, KS]);
    const lots = cutS.lines.map(l => ({ batch: l.split(' ')[0], rows: JSON.parse(text(path.join(KS, l.split(' ')[0], 'input.json'))) }));
    const unitsOf = b => [...new Set(b.rows.map(r => r.unit))], sizes = lots.map(b => b.rows.length);
    same([cutS.code, [].concat(...lots.map(b => b.rows.map(r => r.id)))], [0, C.sources.filter(s => OWN.has(s.unit)).map(s => s.id)],
      'Split coupe exactement les mots et les phrases sans forme des 22 unités de UNITS (35 à 56), dans l\'ordre du cours, et rien des unités d\'avant');
    same(lots.map(b => b.batch), lots.map(b => { const u = unitsOf(b); return u[0] + (u.length > 1 ? '-' + u[u.length - 1] : ''); }),
      'un lot porte le nom de sa première unité, et de sa dernière quand il en a plusieurs');
    ok(lots.every((b, k) => k === 0 || unitsOf(lots[k - 1]).indexOf(unitsOf(b)[0]) < 0), 'un lot tient des unités entières');
    ok(sizes.every(n => n <= 80), '80 lignes au plus par lot : ' + JSON.stringify(sizes));
    ok(lots.every((b, k) => k === 0 || sizes[k - 1] + b.rows.filter(r => r.unit === unitsOf(b)[0]).length > 80),
      'les lots sont serrés : un lot et la première unité du suivant font plus de 80 lignes : ' + JSON.stringify(sizes));
    ok(lots.length > 1 && lots.length < OWN.size, lots.length + ' lots pour ' + OWN.size + ' unités : des unités entières se groupent');
    /* Sans id nommé, rien des unités 13 à 34 non plus, même sans leurs formes dans be.js ; nommée, une de leurs lignes se coupe, seule. */
    const A1 = new Set(require(path.join(ROOT, 'tools', 'content', 'kinds', 'words')).UNITS.map(u => u.id)), clearA1 = {};
    C.sources.filter(s => A1.has(s.unit)).forEach(s => { clearA1[s.nl] = null; });
    table.update(path.join(FS, 'src', 'content', 'be.js'), clearA1);
    same(runIn(FS, 'split.js', [FS, path.join(FS, 'sans-a1', 'flemish')]), cutS, 'sans id nommé, Split ne coupe rien des unités 13 à 34, même sans leurs formes dans be.js');
    const named34 = C.sources.find(s => A1.has(s.unit)), KN = path.join(FS, 'nomme', 'flemish');
    const cutN = runIn(FS, 'split.js', [FS, KN, named34.id]), lotN = (cutN.lines[0] || '').split(' ')[0];
    same(cutN, { code: 0, lines: [lotN + ' 1'] }, 'nommée, une ligne d\'une unité de 13 à 34 se coupe');
    same(JSON.parse(text(path.join(KN, lotN, 'input.json'))).map(r => r.id), [named34.id], 'et ne coupe qu\'elle');
    /* Une unité de plus de 80 lignes fait un lot à elle seule. */
    const grp = (unit, n) => ({ unit, rows: Array.from({ length: n }, (x, k) => ({ id: unit + ':w' + k, unit })) });
    same(K.pack([grp('a', 40), grp('b', 40), grp('c', 1), grp('d', 90), grp('e', 3)], 80).map(b => b.batch + ' ' + b.rows.length),
      ['a-b 80', 'c 1', 'd 90', 'e 3'], 'pack : des unités entières jusqu\'à 80 lignes, et une unité plus grande seule dans son lot');

    /* Check : les raisons du genre, une par une. */
    const ctx = { repo: FR, course: () => CF };
    const why = (id, be, evidence, c) => K.check({ id, be, evidence }, rowOf(id), c || ctx);
    Object.keys(PICK).forEach(id => same(why(id, PICK[id].be, PICK[id].evidence), [], 'une ligne juste passe : ' + id + ', ' + PICK[id].evidence));
    same(why('overleven:w12', null, null), [], 'be null, sans preuve : le néerlandais suffit');
    same(why('overleven:w12', null, 'none'), ['evidence is null when be is null'], 'be null n\'a pas de preuve');
    same([why('overleven:w12', ' nie', 'rule:nie'), why('overleven:w12', 'nie ', 'rule:nie'), why('overleven:w12', 'ni\re', 'rule:nie')],
      [['be is a form on one line with no space at either end, or null'], ['be is a form on one line with no space at either end, or null'], ['be is a form on one line with no space at either end, or null']],
      'be est une forme sur une ligne : ni blanc devant ou derrière, ni \\r');
    same(why('overleven:w12', 'nie', 'rule'), ['evidence is rule:<rule>[+<rule>…], wiktionary:<lemma> or none'], 'une preuve a sa forme');
    same(why('overleven:w12', 'Niet', 'none'), ['be is the Dutch itself: with nothing Flemish to teach, be is null'], 'be n\'est pas le néerlandais');
    same(why('onderweg:w0', 'de fiets, de velo', 'wiktionary:velo'), ['a word\'s first form is the Flemish one, and here it is the Dutch itself'],
      'la première forme d\'un mot est la flamande');
    same(why('onderweg:w0', 'de velo, , de fiets', 'wiktionary:velo'), ['a word\'s forms are separated by commas, none empty, none twice'], 'pas de forme vide');
    same(why('overleven:p9', 'Kunde?', 'none'), ['be has 1 tiles: a phrase\'s be has at least 3'], 'une phrase garde de quoi faire ses tuiles');
    same([why('werkbasis:p7', 'Da’s klaar.', 'rule:da'), rowOf('werkbasis:p7').rules], [['be has 2 tiles: a phrase\'s be has at least 3'], {}],
      'une sortie de règle qui laisse trop peu de tuiles est refusée, et Split ne l\'offre pas');
    same([why('dokter:w2', '’t hoofd', 'rule:t'), why('dokter:w2', '’t hoofd, het hoofd', 'none'), rowOf('dokter:w2').rules],
      [['only the article changes, « ’t » for « het »: everyone says that, so be is null'], ['only the article changes, « ’t » for « het »: everyone says that, so be is null'], {}],
      'un mot dont seul l\'article devient « ’t » n\'a rien de flamand à apprendre, et Split ne l\'offre pas');
    same(why('ikengij:p4', 'Ik werk bij de firma.', 'none'), ['be keeps the Dutch\'s {…} tokens: « {bedrijf} »'], 'be garde les jetons du néerlandais');
    same(why('overleven:p3', PICK['overleven:p3'].be, 'rule:da+zeg'), ['no rule « zeg »: the rules are kunde, ge, da, nie, t, is'], 'une règle inconnue est nommée');
    same(why('overleven:p3', PICK['overleven:p3'].be, 'rule:nie+da'), ['rules are cited once each, in the order kunde, ge, da, nie, t, is'], 'les règles se citent dans leur ordre');
    same(why('overleven:p3', PICK['overleven:p3'].be, 'rule:da+nie+t'), ['rule t changes nothing here'], 'une règle citée change quelque chose');
    same(why('overleven:p3', PICK['overleven:p3'].be, 'rule:da'), ['rule:da gives « Sorry, ik heb da niet verstaan. », not be'], 'les règles citées donnent be, exactement');
    same(why('onderweg:w0', 'de velo, de fiets', 'wiktionary:fietske'), ['« fietske » has no Belgian or Flemish sense in the pinned Wiktionary extract'],
      'le lemme est dans l\'extrait');
    same(why('onderweg:w0', 'het rijwiel, de fiets', 'wiktionary:velo'), ['be does not use the lemma « velo »'], 'be emploie le lemme');
    same(why('onderweg:w0', 'de velo, het velootje', 'wiktionary:velo'), [], 'une forme tirée du lemme a sa raison, même inconnue d\'OpenTaal');
    same(why('onderweg:w0', 'de velo, het fietske', 'wiktionary:velo'),
      ['« fietske » is not a form OpenTaal knows, and wiktionary:velo does not account for it: correct it, or cite evidence none'], 'une forme inconnue sans raison est nommée');
    same(why('onderweg:w0', 'de machine, de fiets', 'none'), ['be: « machine » would become Dutch of the course, and units[11].blurb writes it bare in French and in English (test/lang.js 6d.4)'],
      'une forme que la prose écrit nue en français et en anglais ne devient pas néerlandais (6d.4)');
    same(why('onderweg:w0', 'de jam, de fiets', 'none'), ['be: « jam » would become Dutch of the course, and test/lang.js 6d.3 then refuses its QUOTE_OK exception (test/lib/quoted.js)'], 'un mot de QUOTE_OK ne devient pas néerlandais (6d.3)');
    same(why('onderweg:w0', 'de velo hoe lang, de fiets', 'wiktionary:velo'), ['be writes « hoe lang »: the course writes the duration « hoelang » (#128)'], 'be n\'écrit pas « hoe lang »');
    same(why('onderweg:w0', 'het velootje, de fiets', 'wiktionary:velo'), ['be does not use the lemma « velo »'], 'le lemme est un mot entier de be, pas le début d\'un autre');
    same(why('weekend:p1', PICK['weekend:p1'].be, 'rule:t'), [
      'rule:t gives « ’t Regent weer. », not be',
      '« allez » is not a form OpenTaal knows, and rule:t does not account for it: correct it, or cite evidence none'
    ], 'chaque raison est dite');
    /* Ce que test/content.js (« leurres ») refuserait à Merge : un leurre écrit d'un autre élément, article ou non. */
    same([why('overleven:p9', 'Da duurt een half uren.', 'none'), why('dokter:w2', 'vélo, het hoofd', 'none')],
      [['« Da duurt een half uren. » is a written wrong option of « Dat duurt een half uur. » (src/content/decoys.js): the course would then accept it'],
        ['« de vélo » is a written wrong option of « de fiets » (src/content/decoys.js): the course would then accept it']],
      'une forme de be qui est un leurre d\'un autre élément est refusée, article ou non');
    /* Ce qu'aucun contrôle de la suite ne voit : un mot dont seul l'article change, l'apostrophe droite, none pour la
       forme qu'une règle donne. */
    same([why('dokter:w2', 'de hoofd', 'none'), why('dokter:w2', 'een hoofd, het hoofd', 'none')],
      [['be is the Dutch itself: with nothing Flemish to teach, be is null'], ['a word\'s first form is the Flemish one, and here it is the Dutch itself']],
      'un mot dont seul l\'article change n\'a rien de flamand à apprendre, comme srs.supports le juge');
    same(why('weekend:p1', 'Allez, \'t regent weer.', 'none'), ['be writes a straight apostrophe « \' »: write « ’ », as rules does: « ’t », « da’s »'],
      'be écrit l\'apostrophe typographique');
    same(why('overleven:p3', PICK['overleven:p3'].be, 'none'), ['rule:da+nie gives be: cite rule:da+nie, not none'],
      'une forme qu\'une règle donne se cite par sa règle, pas par none');
    fs.renameSync(EXTRACT, EXTRACT + '.old');
    same(why('onderweg:w0', PICK['onderweg:w0'].be, 'wiktionary:velo', { repo: FR, course: () => CF }), ['.cache/kaikki/belgian.tsv is missing: run node tools/content/kaikki.js .'],
      'sans extrait, une preuve du Wiktionnaire dit la commande qui manque');
    fs.renameSync(EXTRACT + '.old', EXTRACT);
    same([K.forMaintainer(PICK['weekend:p1']), K.forMaintainer(PICK['dokter:p6']), K.forMaintainer({ be: null, evidence: null })], ['evidence none', '', ''],
      'evidence none, et elle seule, va au mainteneur');
    same([K.readWhole(PICK['dokter:p6']), K.readWhole({ be: null, evidence: null })], ['new be', ''], 'le relecteur lit en entier chaque forme nouvelle');

    /* De bout en bout : chaque lot rédigé (be null, sauf les lignes de l'essai) et relu,
       check.js, puis Merge, et Merge relancée. */
    const batches = text(path.join(KD, 'split.txt')).split('\n').filter(Boolean).map(l => l.split(' ')[0]);
    let rows = 0;
    batches.forEach(b => {
      const dir = path.join(KD, b), inp = JSON.parse(text(path.join(dir, 'input.json')));
      rows += inp.length;
      put(dir, 'draft.json', inp.map(r => Object.assign({ id: r.id, stamp: r.stamp }, PICK[r.id] || { be: null, evidence: null })));
      put(dir, 'review.json', inp.map(r => ({ id: r.id, verdict: PICK[r.id] && PICK[r.id].evidence === 'none' ? 'for maintainer: evidence none' : 'keep' })));
    });
    const draft = text(path.join(B1, 'draft.json'));
    put(B1, 'draft.json', draft.replace('"rule:kunde"', '"rule:ge"'));
    same(runFr('check.js', [B1]).lines.filter(l => /^fail /.test(l)), [
      'fail draft.json dokter:p6: rule:ge gives « Hebt ge een voorschrift nodig? », not be',
      'fail draft.json dokter:p6: « hebde » is not a form OpenTaal knows, and rule:ge does not account for it: correct it, or cite evidence none',
      'fail review.json -: draft.json missing or failing'
    ], 'check.js dit les raisons du genre, et ne lit pas la suite');
    put(B1, 'draft.json', draft);
    const review = text(path.join(B1, 'review.json'));
    put(B1, 'review.json', review.replace('"for maintainer: evidence none"', '"keep"'));
    same(runFr('check.js', [B1]).lines.filter(l => /^fail /.test(l)),
      ['fail review.json weekend:p1: the format sends this row to the maintainer (evidence none): its verdict is « for maintainer: <reason> »'],
      'une ligne sans preuve va au mainteneur, quoi qu\'en dise la relecture');
    put(B1, 'review.json', review);
    put(B1, 'disputes.md', '## weekend:p1\nSource: Het regent weer.\nRow: Allez, ’t regent weer. (none)\nFirst reader: for maintainer: evidence none\nYour ruling:\n');
    put(B1, 'rulings.json', [{ id: 'weekend:p1', ruling: 'keep', words: null, confirmed: true, date: '2026-10-22' }]);
    same(runFr('check.js', [B1]).code, 0, 'le lot, avec la décision du mainteneur, passe');

    const n0 = Object.keys(table.load(BE).entries).length, tsv0 = text(TSV);
    const MERGED_FR = ['ok flemish ' + rows + ' taken, 0 dropped', 'ok be.js 4 set, 0 removed', 'ok flemish.tsv 2 added: allez, hebde'];
    same(runFr('merge.js', [FR, KD]), { code: 0, lines: MERGED_FR },
      'Merge prend chaque ligne, n\'écrit rien pour be null, et inscrit dans flemish.tsv les formes qu\'OpenTaal ne connaît pas');
    const entries = table.load(BE).entries;
    same(Object.keys(PICK).map(id => entries[CF.byId(id).nl]), Object.keys(PICK).map(id => PICK[id].be), 'be.js tient chaque forme sous son néerlandais');
    same(Object.keys(entries).length, n0 + 4, 'et rien d\'autre');
    const forms = spelling.readFlemish(TSV), eol = /\r\n/.test(tsv0) ? '\r\n' : '\n';
    same([forms.get('allez'), forms.get('hebde')], ['forme flamande sans source écrite, gardée par le mainteneur', '« hebt ge » contracté, flamand parlé'],
      'chaque forme nouvelle a la raison que sa preuve donne');
    same(forms.size, tsv0.split(/\r?\n/).filter(l => l && l[0] !== '#').length + 2, 'flemish.tsv garde ses formes');
    ok(text(TSV).split(eol).every(l => !/[\r\n]/.test(l)) && text(TSV).indexOf(tsv0.split(/\r?\n/).filter(l => l[0] === '#').join(eol) + eol) === 0,
      'flemish.tsv garde ses commentaires en tête et ses fins de ligne');
    const beAfter = text(BE), tsvAfter = text(TSV);
    const again = runFr('merge.js', [FR, KD]);
    same([again.code, again.lines.map(l => l.replace(/: stale, stamped [0-9a-f]{8} at Split, the source now stamps [0-9a-f]{8}$/, ': stale'))],
      [1, ['overleven:p3', 'onderweg:w0', 'dokter:p6', 'weekend:p1'].map(id => 'fail flemish ' + id + ': stale')],
      'le tampon couvre be : relancée après un succès, Merge refuse comme périmée chaque ligne dont elle a écrit la forme');
    ok(text(BE) === beAfter && text(TSV) === tsvAfter, 'refusée, Merge n\'écrit rien');
    console.log('  flemish        ' + lots.length + ' lots sur les 22 unités (' + sizes.reduce((n, k) => n + k, 0) + ' lignes), ' + rows + ' lignes nommées ; six règles ; Check, Merge et flemish.tsv');
  }

  /* ==================================================== le genre examples */
  {
    /* tools/content/kinds/examples.js dans un dépôt à lui, sous la copie : test/data en plus
       (OpenTaal et flemish.tsv) et docs/attribution (le crédit des phrases), src/content/sourced.js
       vidé, pour que l'essai ne dépende pas des phrases que le cours tient déjà, et un extrait de
       Tatoeba fait ici, de cinq phrases, sous les vraies épingles. check.js lit le dépôt qui le
       contient : les outils se lancent donc depuis celui-ci. */
    const EX = path.join(TMP, 'exemples');
    copyKit(ROOT, EX, KIT.concat('docs/attribution'));
    beforeWords(EX);
    const runEx = (script, args) => runIn(EX, script, args);
    const SOURCED = path.join(EX, 'src', 'content', 'sourced.js');
    const emptied = {};
    Object.keys(table.load(SOURCED).entries).forEach(nl => { emptied[nl] = null; });
    table.update(SOURCED, emptied);
    const tatoeba = require(path.join(EX, 'tools', 'content', 'tatoeba'));
    const EXTRACT = path.join(EX, '.cache', 'tatoeba', 'extract.tsv');
    fs.mkdirSync(path.dirname(EXTRACT), { recursive: true });
    fs.writeFileSync(EXTRACT, ['# ' + tatoeba.KEYS.map(k => k + ' ' + cache.PINS[k].sha256).join(' '),
      'nld\t101\tanna\t1\tSorry, spreekt u Engels?\t201\t301',
      'nld\t102\t\t0\tZe spreekt goed Engels.\t202,203\t302',
      'nld\t104\tanna\t1\tMisschien is het waar.\t204\t304',
      'nld\t105\tbob\t0\tHet is drie uur.\t205\t305',
      'nld\t106\t\t0\tze spreekt goed engels\t202\t302',
      'nld\t107\tanna\t1\tMisschien is het nu waar.\t207\t',
      'nld\t108\tanna\t1\tSpreekt u goed Engels?\t\t308',
      'eng\t201\tbob\tSorry, do you speak English?',
      'eng\t202\tbob\tShe speaks good English.',
      'eng\t203\tcarl\tShe speaks English well.',
      'eng\t204\tbob\tMaybe it\'s true.',
      'eng\t205\tcarl\tIt\'s three o\'clock.',
      'eng\t207\tbob\tMaybe it\'s true now.',
      'fra\t301\t\tPardon, parlez-vous anglais ?',
      'fra\t302\tdora\tElle parle bien anglais.',
      'fra\t304\tdora\tC\'est peut-être vrai.',
      'fra\t305\tdora\tIl est trois heures.',
      'fra\t308\tdora\tParlez-vous bien anglais ?'].join('\n') + '\n');
    const K = require(path.join(EX, 'tools', 'content', 'kinds', 'examples'));
    const kind = kit.loadKind(EX, 'examples');
    const CE = course(EX);

    /* Les lots : des unités entières, dans l'ordre du cours, autant qu'il en faut pour 40 lignes
       par lot, le plus gros le plus petit possible. Les comptes sont ceux du cours mesuré. */
    const g = (unit, n) => ({ unit, rows: Array.from({ length: n }, (x, k) => unit + k) });
    const measured = [['overleven', 9], ['ikengij', 16], ['tijd', 24], ['bakker', 4], ['thuis', 7], ['familie', 7], ['onderweg', 1],
      ['dedag', 1], ['winkel', 2], ['dokter', 4], ['weekend', 1]].map(([u, n]) => g(u, n));
    const cut = K.cut(measured, 40);
    same(cut.map(b => b.batch + ' ' + b.rows.length), ['overleven-tijd 49', 'bakker-weekend 27'],
      'les 76 mots mesurés font deux lots d\'unités entières, nommés par leur première et leur dernière unité');
    same([cut[0].rows[0], cut[0].rows[9], cut[1].rows[26]], ['overleven0', 'ikengij0', 'weekend0'], 'un lot garde ses lignes dans l\'ordre du cours');
    same(K.cut([g('tijd', 50), g('bakker', 5)], 40).map(b => b.batch + ' ' + b.rows.length), ['tijd 50', 'bakker 5'], 'une unité n\'est jamais coupée');
    same(K.cut([], 40), [], 'rien à couper, aucun lot');

    /* Split : les mots sans phrase qui ont une candidate. « sorry » n'en a pas : la seule phrase
       qui l'écrit, 101, emprunte « engels » à ikengij. « het uur » a ses phrases écrites à la
       main, et 105 ne lui est pas proposée. */
    const KD = path.join(EX, 'drafts', 'examples');
    const NAMED = ['overleven:w9', 'ikengij:w24', 'tijd:w3'];
    same(runEx('split.js', [EX, path.join(EX, 'sans-id', 'examples')]), { code: 0, lines: [] }, 'sans id nommé, Split ne coupe aucun mot des unités d\'avant la 35');
    {
      /* Chaque mot a une candidate : Split ne garde que les unités 35 à 56, et les mots nommés. */
      const tat = require(path.join(EX, 'tools', 'content', 'tatoeba')), rank = tat.rank;
      const A2 = new Set(require(path.join(EX, 'tools', 'content', 'kinds', 'words-a2')).UNITS.map(u => u.id));
      const rowsOf = ids => [].concat(...K.split(CE, { repo: EX, ids }).map(b => b.rows.map(r => r.id)));
      tat.rank = () => [{ id: 1 }];
      try {
        same(rowsOf(null), CE.sources.filter(s => s.kind === 'word' && !(s.drills && s.drills.length) && A2.has(s.unit)).map(s => s.id),
          'sans id nommé, Split coupe les mots sans phrase des unités 35 à 56, dans l\'ordre du cours, et eux seuls');
        same(rowsOf(['ikengij:w24']).filter(id => !A2.has(CE.byId(id).unit)), ['ikengij:w24'], 'nommé, un mot d\'une unité d\'avant s\'y ajoute, et un seul');
      } finally { tat.rank = rank; }
    }
    same(runEx('split.js', [EX, KD].concat(NAMED)), { code: 0, lines: ['overleven-tijd 3'] }, 'Split coupe un lot des mots qui ont une candidate');
    const BATCH = path.join(KD, 'overleven-tijd');
    const input = JSON.parse(text(path.join(BATCH, 'input.json')));
    same(input.map(r => r.id), ['overleven:w9', 'ikengij:w24', 'tijd:w3'], 'misschien, het Engels et drie ; ni sorry ni het uur');
    const engels = input[1];
    same(Object.keys(engels), ['id', 'stamp', 'copies', 'nl', 'unit', 'art', 'meaning', 'candidates'], 'une ligne d\'entrée');
    same([engels.nl, engels.unit, engels.art, engels.meaning, input[0].art], ['het Engels', 'ikengij', 'het', { fr: 'l’anglais', en: 'English' }, null],
      'le néerlandais, l\'unité, l\'article (null sans article) et le sens');
    same(engels.candidates.map(c => c.id), [101, 102, 106, 108], 'les deux traductions d\'abord, puis l\'auteur de langue maternelle ; 108, sans traduction anglaise, en dernier');
    same(engels.candidates[3], { id: 108, nl: 'Spreekt u goed Engels?', owner: 'anna', en: [], fr: [{ id: 308, text: 'Parlez-vous bien anglais ?', owner: 'dora' }], tiles: 4 },
      'une candidate sans traduction anglaise : en vide');
    same(input[0].candidates.map(c => c.id), [104, 107], 'misschien : 107, sans traduction française, est candidate après 104');
    same(engels.candidates[1], { id: 102, nl: 'Ze spreekt goed Engels.', owner: '',
      en: [{ id: 202, text: 'She speaks good English.', owner: 'bob' }, { id: 203, text: 'She speaks English well.', owner: 'carl' }],
      fr: [{ id: 302, text: 'Elle parle bien anglais.', owner: 'dora' }], tiles: 4 },
    'une candidate, avec ses traductions et leurs auteurs');

    /* L'empreinte : le sens, l'article, et les phrases écrites à la main seules. */
    const src = CE.byId('ikengij:w24');
    const st = s => kit.stamp(kind, s, CE.NL);
    same(engels.stamp, st(src), 'Split pose l\'empreinte de la source');
    same(st(Object.assign({}, src, { drills: [{ nl: 'Ze spreekt goed Engels.', src: 102 }] })), st(src),
      'une phrase sourcée ne la change pas : une seconde Merge ne trouve pas ses propres lignes périmées');
    ok(st(Object.assign({}, src, { drills: [{ nl: 'Ze spreekt goed Engels.' }] })) !== st(src), 'une phrase écrite à la main la change');
    ok(st(Object.assign({}, src, { art: 'de' })) !== st(src), 'l\'article la change');

    /* Check, raison par raison, sur la ligne de « het Engels ». */
    const ctx = { repo: EX, course: () => CE };
    const good = { src: 102, nl: 'Ze spreekt goed Engels.', gap: 'Engels', en: 'She speaks English well.', enSrc: 203, fr: 'Elle parle bien anglais.', frSrc: 302 };
    const other = { src: 101, nl: 'Sorry, spreekt u Engels?', gap: 'Engels', en: 'Sorry, do you speak English?', enSrc: 201, fr: 'Pardon, parlez-vous anglais ?', frSrc: 301 };
    const as = more => Object.assign({}, good, more);
    const without = k => { const d = Object.assign({}, good); delete d[k]; return d; };
    const why = (sentences, more) => K.check(Object.assign({ id: engels.id, stamp: engels.stamp, sentences }, more), engels, ctx);
    same(why([good]), [], 'une phrase prise telle que Tatoeba l\'écrit passe');
    same(why([good, other]), [], 'deux phrases passent');
    same(why([good, as({ enSrc: 202, en: 'She speaks good English.' })]), ['the two sentences are one sentence'], 'deux fois la même phrase, non');
    same(why([good, other, good]), ['sentences is a list of 0 to 2 sentences'], 'trois phrases, non');
    same(why([]), ['a row with no sentence says why in skip, on one line with no space at either end'], 'aucune phrase : skip dit pourquoi');
    same(why([], { skip: 'neither candidate is how a Fleming says it' }), [], 'aucune phrase, et skip');
    same(why([good], { skip: 'no' }), ['skip is for a row with no sentence'], 'skip avec une phrase, non');
    same(why([without('frSrc')]), ['sentence 1 has the fields src, nl, gap, en, enSrc, fr, frSrc (and edited when a translation is not Tatoeba\'s), not src, nl, gap, en, enSrc, fr'],
      'les champs d\'une phrase');
    same(why([as({ src: 104 })]), ['sentence 1: src 104 is not one of the row\'s candidates'], 'une phrase de l\'extrait qui n\'est pas une candidate de la ligne, non');
    same(why([as({ nl: 'Ze spreekt heel goed Engels.' })]), ['sentence 1: nl is not Tatoeba\'s sentence 102, « Ze spreekt goed Engels. »: a sentence is taken as Tatoeba writes it'],
      'la phrase telle que Tatoeba l\'écrit');
    same(why([as({ enSrc: 201 })]), ['sentence 1: enSrc 201 is not a translation Tatoeba links to 102'], 'une traduction que Tatoeba lie à la phrase');
    same(why([as({ en: 'She speaks English very well.' })]),
      ['sentence 1: en « She speaks English very well. » is not Tatoeba\'s 203, « She speaks English well. »: take it as written, or say why in edited, on one line with no space at either end'],
      'une traduction changée sans raison, non');
    same(why([as({ en: 'She speaks English very well.', edited: 'the learner hears the adverb' })]), [], 'une traduction changée, et sa raison');
    same(why([as({ edited: 'nothing' })]), ['sentence 1: edited is for a translation that is not Tatoeba\'s, and both are'], 'edited sans traduction changée, non');
    const written = { src: 108, nl: 'Spreekt u goed Engels?', gap: 'Engels', en: 'Do you speak English well?', enSrc: null, fr: 'Parlez-vous bien anglais ?', frSrc: 308 };
    same(why([written]), [], 'une traduction anglaise écrite pour le cours, la française de Tatoeba : passe');
    same(why([as({ enSrc: null })]), ['sentence 1: enSrc is null, but Tatoeba links 202, 203 to 102: take one'], 'une traduction écrite alors que Tatoeba en lie une, non');
    same(why([Object.assign({}, written, { frSrc: null })]), ['sentence 1: enSrc and frSrc are both null: a sentence keeps at least one translation Tatoeba links'], 'une phrase garde une traduction de Tatoeba au moins');
    same(why([Object.assign({}, written, { edited: 'x' })]), ['sentence 1: edited is for a translation that is not Tatoeba\'s, and the linked one is'], 'edited, la seule traduction liée n\'est pas changée, non');
    same(why([Object.assign({}, written, { fr: 'Vous parlez bien anglais ?', edited: 'a plain question' })]), [], 'edited, la traduction liée est changée : passe');
    same(why([Object.assign({}, written, { en: 'You speak English well, don\'t you?' })]), ['sentence 1: en, written or edited for the course, writes a straight apostrophe « \' »: write « ’ »'],
      'une traduction écrite pour le cours prend l\'apostrophe « ’ », comme le cours');
    same(why([Object.assign({}, written, { en: 'You speak English well, don’t you?' })]), [], 'une traduction écrite avec l\'apostrophe « ’ » passe');
    const mis = input[0];
    same(K.check({ id: mis.id, stamp: mis.stamp, sentences: [{ src: 107, nl: 'Misschien is het nu waar.', gap: 'Misschien', en: 'Maybe it\'s true now.', enSrc: 207, fr: 'C\'est peut-être vrai.', frSrc: null }] }, mis, ctx), ['sentence 1: fr, written or edited for the course, writes a straight apostrophe « \' »: write « ’ »'],
      'le côté français écrit pour le cours prend lui aussi l\'apostrophe « ’ »');
    same(why([as({ fr: 'Elle parle bien l\'anglais.', edited: 'the learner hears the article' })]), ['sentence 1: fr, written or edited for the course, writes a straight apostrophe « \' »: write « ’ »'],
      'une traduction changée prend l\'apostrophe « ’ », comme une écrite (D109)');
    same(why([as({ fr: 'Elle parle bien l’anglais.', edited: 'the learner hears the article' })]), [], 'changée avec l\'apostrophe « ’ », elle passe');
    same(K.check({ id: mis.id, stamp: mis.stamp, sentences: [{ src: 104, nl: 'Misschien is het waar.', gap: 'Misschien', en: 'Maybe it\'s true.', enSrc: 204, fr: 'C\'est peut-être vrai.', frSrc: 304 }] }, mis, ctx), [],
      'deux côtés laissés tels que Tatoeba les écrit gardent leur apostrophe « \' » (D109)');

    same(why([as({ en: 'two\nlines' })]), ['sentence 1: nl, gap, en and fr are each a string on one line with no space at either end'], 'une traduction sur plusieurs lignes, non');
    same(why([as({ gap: '' })]), ['sentence 1: nl, gap, en and fr are each a string on one line with no space at either end'], 'un trou vide, non');
    same(why([as({ en: 'She speaks English well. ', edited: 'the learner hears the space' })]), ['sentence 1: nl, gap, en and fr are each a string on one line with no space at either end'],
      'une traduction avec un blanc autour, non, même avec sa raison');
    same(why([], { skip: ' no candidate fits' }), ['a row with no sentence says why in skip, on one line with no space at either end'], 'skip sans blanc autour');
    same(why([as({ en: 'She speaks English very well.', edited: 'the learner hears the adverb ' })]),
      ['sentence 1: en « She speaks English very well. » is not Tatoeba\'s 203, « She speaks English well. »: take it as written, or say why in edited, on one line with no space at either end'],
      'edited sans blanc autour');
    same(why([as({ frSrc: 301 })]), ['sentence 1: frSrc 301 is not a translation Tatoeba links to 102'], 'une traduction française que Tatoeba ne lie pas à la phrase');
    same(why([as({ fr: 'Elle parle très bien anglais.' })]),
      ['sentence 1: fr « Elle parle très bien anglais. » is not Tatoeba\'s 302, « Elle parle bien anglais. »: take it as written, or say why in edited, on one line with no space at either end'],
      'une traduction française changée sans raison, non');
    same(why([as({ fr: 'Elle parle très bien anglais.', edited: 'the learner hears the adverb' })]), [], 'une traduction française changée, et sa raison');
    same(why([good, as({ src: 106, nl: 'ze spreekt goed engels', gap: 'engels', enSrc: 202, en: 'She speaks good English.' })]), ['the two sentences are one sentence'],
      'deux sources différentes au même texte (casse et ponctuation près), non');
    same(K.readWhole({ sentences: [as({ edited: 'x' })] }), 'edited translation', 'la lecture entière : une traduction changée');
    same([K.readWhole({ sentences: [good] }), K.readWhole({ sentences: [] })], ['', ''], 'la lecture entière : rien à relire sans traduction changée');
    same([K.readWhole({ sentences: [good, written] }), K.readWhole({ sentences: [as({ edited: 'x' }), written] })], ['written translation', 'written translation'],
      'la lecture entière : une traduction écrite passe avant une traduction changée');

    /* Les règles d'une phrase, à l'unité du mot : ce que test/content.js tient, et le classement. */
    const rules = (d, id) => K.RULES(Object.assign({ en: 'English.', fr: 'Anglais.' }, d), 's', CE.byId(id || 'ikengij:w24'), CE, EX);
    same(rules({ nl: 'Ze spreekt goed Engels.', gap: 'Engels' }), [], 'une phrase qui suit les règles');
    same(rules({ nl: 'Ik spreek Engels.', gap: 'Engels' }), ['s has 3 tiles: 4 to 8'], 'de 4 à 8 tuiles');
    ['engels', 'spreekt', 'goed Engels'].forEach(gap => same(rules({ nl: 'Ze spreekt goed Engels.', gap }),
      ['s: gap « ' + gap + ' » is not the word, one tile as nl writes it, that the cloze can hide'], 'le trou « ' + gap + ' », non'));
    same(rules({ nl: 'Spreekt u ook Frans?', gap: 'u' }, 'ikengij:w2'), [], 'le trou du mot « u », une seule lettre');
    same(rules({ nl: 'Dank u wel, tot ziens!', gap: 'u' }, 'overleven:w5'), [], 'le trou « u » dans « dank u wel »');
    same(rules({ nl: 'Spreekt u goed Engels?', gap: 'u' }), ['s: gap « u » is not the word, one tile as nl writes it, that the cloze can hide'], 'mais pas une lettre qui n’est pas le mot');
    same(rules({ nl: 'Misschien spreekt ze Engels.', gap: 'Misschien' }, 'overleven:w9'), ['s borrows from a later unit: spreekt, engels'], 'rien d\'une unité ultérieure');
    same(rules({ nl: 'Ze leest vloeiend Engels.', gap: 'Engels' }), ['s uses forms the course never teaches: leest, vloeiend'], 'aucune forme que le cours n\'enseigne jamais');
    same(rules({ nl: 'Ze spreekt vloeiend Engels.', gap: 'Engels' }), ['s uses forms the course never teaches: vloeiend'], 'pas même une (#12, récit 39)');
    same(rules({ nl: 'Hij leert al twee jaar Engels.', gap: 'Engels' }), ['s uses forms the course never teaches: leert'],
      'pas même une forme fléchie d\'un mot vu : leert, de leren (test/lib/sequence.js dit pourquoi)');
    same(rules({ nl: 'Ze spreekt goedd Engels.', gap: 'Engels' }), ['s uses forms the course never teaches: goedd', 's: « goedd » not a form OpenTaal knows'],
      'l\'orthographe, et une forme mal écrite que le cours n\'enseigne donc pas');
    same(rules({ nl: 'Ze spreekt goed Engels met {naam}.', gap: 'Engels' }), ['s names no one by default and holds no {…} token'], 'ni nom ni jeton');
    same(rules({ nl: 'Ze spreekt goed Engels.', gap: 'Engels', en: 'She speaks 2 languages.' }), ['s: en and fr do not hold the same digits'], 'les mêmes chiffres');
    same(rules({ nl: 'Ze spreekt goed Engels, merk.', gap: 'Engels' }).filter(w => /6d\.3/.test(w)), ['s: « merk » would become Dutch of the course, and test/lang.js 6d.3 then refuses its QUOTE_OK exception (test/lib/quoted.js)'], 'un mot de QUOTE_OK ne devient pas néerlandais (6d.3)');
    same(rules({ nl: 'Hoe lang is het weekend?', gap: 'weekend' }, 'weekend:w7'), ['s writes « hoe lang »: the course writes the duration « hoelang » (#128)'], 'hoe lang s\'écrit hoelang (#128)');
    same(rules({ nl: 'De Engels is goed.', gap: 'Engels' }), ['s: « de engels » contradicts the article « het » of the word (test/dehet.js)'], 'l\'article du mot, pas un autre (test/dehet.js)');
    same(K.RULES({ nl: 'De teams zijn hier.', gap: 'teams', en: 'The teams are here.', fr: 'Les équipes sont ici.' }, 's',
      { id: 'bakker:w99', kind: 'word', nl: 'het team', art: 'het', fr: 'l’équipe', en: 'the team', unit: 'bakker' }, CE, EX),
    ['s: « teams » would become Dutch of the course, and ' + bareAt(CE, 'teams') + ' writes it bare in French and in English (test/lang.js 6d.4)'], 'un mot que le français et l\'anglais écrivent nus ne devient pas néerlandais (test/lang.js 6d.4)');
    same(rules({ nl: 'Spreekt u goed Engels?', gap: 'Engels', en: 'Do you speak English well? (formal)' }), ['s: en carries a register tag, which is for an item\'s meaning, not for a sentence (test/content.js)'], 'pas d\'étiquette de registre dans une phrase');

    /* Check sur le lot, comme un agent le lance. */
    const row = (id, more) => Object.assign({ id, stamp: input.find(r => r.id === id).stamp }, more);
    const draft = [
      row('overleven:w9', { sentences: [{ src: 104, nl: 'Misschien is het waar.', gap: 'Misschien', en: 'Maybe it\'s true.', enSrc: 204, fr: 'C\'est peut-être vrai.', frSrc: 304 }] }),
      row('ikengij:w24', { sentences: [good, other] }),
      row('tijd:w3', { sentences: [], skip: 'the one candidate teaches the clock, not the number' })
    ];
    put(BATCH, 'draft.json', draft);
    same(runEx('check.js', [BATCH]), { code: 0, lines: ['ok input.json 3 rows', 'ok draft.json 3 rows'] }, 'le lot passe Check');
    draft[0].sentences[0].gap = 'misschien';
    put(BATCH, 'draft.json', draft);
    same(runEx('check.js', [BATCH]), { code: 1, lines: ['ok input.json 3 rows',
      'fail draft.json overleven:w9: sentence 1: gap « misschien » is not the word, one tile as nl writes it, that the cloze can hide'] }, 'Check nomme la ligne et sa raison');

    /* Sans l'extrait : Check et Split disent la commande à lancer. */
    fs.renameSync(EXTRACT, EXTRACT + '.ôté');
    const missing = '.cache/tatoeba/extract.tsv is missing: run node tools/content/tatoeba.js .';
    same(K.check(row('ikengij:w24', { sentences: [good] }), engels, { repo: EX, course: () => course(EX) }), [missing], 'Check sans l\'extrait');
    same(runEx('split.js', [EX, path.join(EX, 'sans-extrait', 'examples')]), { code: 1, lines: ['fail examples -: the kind\'s split threw: ' + missing] }, 'Split sans l\'extrait');
    fs.renameSync(EXTRACT + '.ôté', EXTRACT);

    /* Merge : les phrases sous le néerlandais du mot dans sourced.js, et le crédit récrit. Avant,
       sourced.js tient une phrase de « sorry », créditée, et le crédit une ligne de trop. */
    draft[0].sentences[0].gap = 'Misschien';
    /* Les trois valeurs de adapted : fr seul (102), en seul (104), les deux (101). */
    draft[0].sentences[0] = Object.assign({}, draft[0].sentences[0], { en: 'Maybe it is true.', edited: 'the learner hears the plain verb' });
    draft[0].sentences[1] = { src: 107, nl: 'Misschien is het nu waar.', gap: 'Misschien', en: 'Maybe it\'s true now.', enSrc: 207, fr: 'C’est peut-être vrai maintenant.', frSrc: null };
    draft[1].sentences[0] = Object.assign({}, good, { fr: 'Elle parle bien l’anglais.', edited: 'the learner hears the article' });
    draft[1].sentences[1] = Object.assign({}, other, { en: 'Excuse me, do you speak English?', fr: 'Pardon, vous parlez anglais ?', edited: 'the learner hears a plain question' });
    put(BATCH, 'draft.json', draft);
    put(BATCH, 'review.json', draft.map(r => ({ id: r.id, verdict: 'keep' })));
    const sorry = [{ nl: 'Sorry, ik ben te laat.', fr: 'Pardon, je suis en retard.', en: 'Sorry, I am late.', gap: 'Sorry', src: 900 }];
    table.update(SOURCED, { sorry });
    /* Le crédit de la copie réduit à ses commentaires et à son en-tête, comme sourced.js est vidé. */
    const CREDITS = path.join(EX, 'docs', 'attribution', 'tatoeba.tsv'), was = text(CREDITS);
    const eol = /\r\n/.test(was) ? '\r\n' : '\n';
    const credits = was.split(/\r?\n/).filter(l => l[0] === '#').concat([K.CREDITS]).join(eol) + eol;
    fs.writeFileSync(CREDITS, credits + ['sorry\t900\tanna\t901\tbob\t902\tdora\t-', 'drie\t777\tanna\t778\tbob\t779\tdora\t-'].join(eol) + eol);
    const MERGED = ['ok examples 3 taken, 0 dropped', 'ok sourced.js 2 set, 0 removed', 'ok tatoeba.tsv 5 rows'];
    same(runEx('merge.js', [EX, KD]), { code: 0, lines: MERGED }, 'Merge écrit les phrases prises, rien pour une ligne sans phrase, et récrit le crédit');
    const held = table.load(SOURCED).entries;
    same([held['het Engels'], held.misschien, held.sorry, 'drie' in held], [[
      { nl: 'Ze spreekt goed Engels.', fr: 'Elle parle bien l’anglais.', en: 'She speaks English well.', gap: 'Engels', src: 102 },
      { nl: 'Sorry, spreekt u Engels?', fr: 'Pardon, vous parlez anglais ?', en: 'Excuse me, do you speak English?', gap: 'Engels', src: 101 }
    ], [{ nl: 'Misschien is het waar.', fr: 'C\'est peut-être vrai.', en: 'Maybe it is true.', gap: 'Misschien', src: 104 },
      { nl: 'Misschien is het nu waar.', fr: 'C’est peut-être vrai maintenant.', en: 'Maybe it\'s true now.', gap: 'Misschien', src: 107 }], sorry, false],
    'sourced.js : { nl, fr, en, gap, src } dans l\'ordre de la ligne, la phrase d\'avant gardée');
    same(text(CREDITS), credits + ['het Engels\t101\tanna\t201\tbob\t301\t-\ten fr', 'het Engels\t102\t-\t203\tcarl\t302\tdora\tfr',
      'misschien\t104\tanna\t204\tbob\t304\tdora\ten', 'misschien\t107\tanna\t207\tbob\t-\t-\tfr', 'sorry\t900\tanna\t901\tbob\t902\tdora\t-'].join(eol) + eol,
    'le crédit : une ligne par phrase de Tatoeba que sourced.js tient, triée, l\'auteur absent écrit « - », adapted : fr, en ou en fr, selon la traduction changée');
    same(course(EX).byId('ikengij:w24').drills, held['het Engels'], 'le mot a ses phrases');
    const after = text(SOURCED);
    same(runEx('merge.js', [EX, KD]), { code: 0, lines: MERGED }, 'une seconde Merge ne trouve pas ses lignes périmées');
    same(text(SOURCED), after, 'et ne change rien');
    same(runEx('split.js', [EX, path.join(EX, 'encore', 'examples'), 'tijd:w3']), { code: 0, lines: ['tijd 1'] }, 'Split ne propose plus un mot qui a ses phrases');

    /* examples-gen : les mots nommés dans named.txt, une phrase écrite pour chacun, lue deux fois. */
    const G = require(path.join(EX, 'tools', 'content', 'kinds', 'examples-gen'));
    const genDir = parent => path.join(EX, parent, 'examples-gen');
    const named = (parent, body) => { fs.mkdirSync(genDir(parent), { recursive: true }); fs.writeFileSync(path.join(genDir(parent), 'named.txt'), body); };
    same(runEx('split.js', [EX, genDir('sans-liste')]), { code: 1, lines: ['fail examples-gen -: the kind\'s split threw: named.txt is missing: it holds the words the maintainer named, one per line, or none'] },
      'Split refuse sans named.txt');
    named('mauvaise', 'drie\nhet Engels\nzzz\ndrie\n');
    same(runEx('split.js', [EX, genDir('mauvaise')]), { code: 1, lines: ['fail examples-gen -: the kind\'s split threw: named.txt: « het Engels » already has sentences; « zzz » is not a word of the course; « drie » twice'] },
      'un mot nommé est un mot du cours encore sans phrase, une fois');
    named('aucun', '# the maintainer named none\n\n');
    same(runEx('split.js', [EX, genDir('aucun')]), { code: 0, lines: [] }, 'aucun mot nommé : zéro ligne');
    same(runEx('merge.js', [EX, genDir('aucun')]), { code: 0, lines: ['ok examples-gen 0 taken, 0 dropped'] }, 'et Merge n\'écrit rien');
    same(text(SOURCED), after, 'sourced.js n\'a pas changé');
    const GD = genDir('drafts');
    named('drafts', '# gate 35\nde dorst\r\ndrie\n');
    same(runEx('split.js', [EX, GD]), { code: 0, lines: ['tijd-bakker 2'] }, 'Split coupe les mots nommés, dans l\'ordre du cours');
    const GB = path.join(GD, 'tijd-bakker'), gin = JSON.parse(text(path.join(GB, 'input.json')));
    same(gin.map(r => [r.id, Object.keys(r).join(' ')]), [['tijd:w3', 'id stamp copies nl unit art meaning'], ['bakker:w19', 'id stamp copies nl unit art meaning']], 'une ligne d\'entrée');
    const gen = (id, sentence) => ({ id, stamp: gin.find(r => r.id === id).stamp, sentence });
    const gdraft = [gen('tijd:w3', { nl: 'Het is drie uur.', gap: 'drie', en: 'It is three o’clock.', fr: 'Il est trois heures.' }),
      gen('bakker:w19', { nl: 'Ik heb dorst, gij ook?', gap: 'dorst', en: 'I am thirsty, are you?', fr: 'J’ai soif, et toi ?' })];
    const gctx = { repo: EX, course: () => course(EX) };
    const gwhy = sentence => G.check(gen('bakker:w19', sentence), gin[1], gctx);
    same(gwhy(gdraft[1].sentence), [], 'une phrase écrite qui suit les règles');
    same(gwhy({ nl: 'Ik heb dorst, gij ook, merk?', gap: 'dorst', en: 'I am thirsty, are you, mate?', fr: 'J’ai soif, et toi, mec ?' }).filter(w => /6d\.3/.test(w)), ['sentence: « merk » would become Dutch of the course, and test/lang.js 6d.3 then refuses its QUOTE_OK exception (test/lib/quoted.js)'],
      'un mot de QUOTE_OK ne devient pas néerlandais (6d.3)');
    /* #99 : une règle de grammaire enseigne le trou de ses phrases, à la première unité qui la
       liste. « Zijt », le trou de g-gegij, est vu à ikengij ; « begint », que g-halfuur écrit
       autour de son trou, n'est enseigné nulle part. */
    const gwhyThree = sentence => G.check(gen('tijd:w3', sentence), gin[0], gctx);
    same(gwhyThree({ nl: 'Zijt gij hier al drie jaar?', gap: 'drie', en: 'Have you been here for three years?', fr: 'Tu es ici depuis trois ans ?' }), [],
      'une forme qu\'une règle de grammaire enseigne compte comme vue à l\'unité qui liste la règle (#99)');
    same(gwhyThree({ nl: 'Zijt gij om drie uur vrij?', gap: 'drie', en: 'Are you free at three?', fr: 'Tu es libre à trois heures ?' }),
      ['sentence uses forms the course never teaches: vrij'], 'une forme qu\'aucune unité ni aucune règle n\'enseigne reste refusée');
    same(gwhyThree({ nl: 'Het begint om drie uur.', gap: 'drie', en: 'It starts at three.', fr: 'Ça commence à trois heures.' }),
      ['sentence uses forms the course never teaches: begint'], 'une règle enseigne le trou de ses phrases, pas les mots qui l\'entourent');
    same(gwhy({ nl: 'Heb jij ook dorst?', gap: 'dorst', en: 'Are you thirsty too?', fr: 'Tu as soif aussi ?' }), ['sentence: « jij » is not how the course says you: ge or gij'], 'ge ou gij, jamais jij');
    same(gwhy({ nl: 'Ik heb dorst.', gap: 'dorst', en: 'I am thirsty.', fr: 'J’ai soif.' }), ['sentence has 3 tiles: 4 to 8'], 'les règles des phrases sourcées');
    same(gwhy({ nl: 'Ik heb dorst, gij ook?', gap: 'dorst', en: 'I am thirsty, are you?' }), ['sentence has the fields nl, gap, en, fr'], 'ses quatre champs');
    same(gwhy(Object.assign({}, gdraft[1].sentence, { fr: 'J’ai soif, et toi ? ' })), ['sentence: nl, gap, en and fr are each a string on one line with no space at either end'], 'chaque champ sans blanc autour');
    same(gwhy(Object.assign({}, gdraft[1].sentence, { fr: "J'ai soif, et toi ?" })), ['sentence: fr, written or edited for the course, writes a straight apostrophe « \' »: write « ’ »'], 'l’apostrophe typographique en français');
    same(gwhyThree({ nl: 'Het is drie uur.', gap: 'drie', en: 'It is three o\'clock.', fr: 'Il est trois heures.' }), ['sentence: en, written or edited for the course, writes a straight apostrophe « \' »: write « ’ »'],
      'et en anglais : le cours écrit les deux côtés d’une phrase écrite (D109)');
    same(gwhy(Object.assign({}, gdraft[1].sentence, { fr: 'J’ai soif, et toi ? "Oui."' })), ['sentence: fr writes a straight quote « " »: no straight quote'], 'nul guillemet droit en français');
    same(gwhy({ nl: 'Ik heb dorst. Gij ook?', gap: 'dorst', en: 'I am thirsty. You too?', fr: 'J’ai soif. Et toi ?' }), ['sentence: nl is one sentence, not two'], 'une seule phrase');
    same(G.checkVerdict({ id: 'tijd:w3', verdict: 'keep', en: ' It is three o\'clock.', fr: 'Il est trois heures.' }),
      ['a verdict carries the reader\'s own en and fr of nl, each on one line with no space at either end'], 'la traduction du lecteur sans blanc autour');
    put(GB, 'draft.json', gdraft);
    put(GB, 'review.json', gdraft.map(r => ({ id: r.id, verdict: 'keep' })));
    same(runEx('check.js', [GB]), { code: 1, lines: ['ok input.json 2 rows', 'ok draft.json 2 rows',
      'fail review.json tijd:w3: a verdict carries the reader\'s own en and fr of nl, each on one line with no space at either end',
      'fail review.json bakker:w19: a verdict carries the reader\'s own en and fr of nl, each on one line with no space at either end'] }, 'le verdict porte la traduction du lecteur');
    put(GB, 'review.json', [{ id: 'tijd:w3', verdict: 'keep', en: 'It\'s three o\'clock.', fr: 'Il est trois heures.' },
      { id: 'bakker:w19', verdict: 'keep', en: 'I\'m thirsty, and you?', fr: 'J’ai soif, et vous ?' }]);
    same(runEx('check.js', [GB]), { code: 0, lines: ['ok input.json 2 rows', 'ok draft.json 2 rows', 'ok review.json 2 keep, 0 dispute'] }, 'le lot passe Check');
    same(G.readWhole(gdraft[0]), 'generated sentence', 'le mainteneur lit chaque phrase écrite');
    same(runEx('merge.js', [EX, GD]), { code: 0, lines: ['ok examples-gen 2 taken, 0 dropped', 'ok sourced.js 2 set, 0 removed'] }, 'Merge écrit les phrases, sans crédit');
    same(table.load(SOURCED).entries.drie, [{ nl: 'Het is drie uur.', fr: 'Il est trois heures.', en: 'It is three o’clock.', gap: 'drie', src: 'gen' }], 'src « gen »');
    same(text(CREDITS).split(eol).length, credits.split(eol).length + 5, 'le crédit n\'a pas changé');
    console.log('  examples       ' + cut.length + ' lots sur le cours mesuré ; Split, Check, ses règles, Merge et le crédit sur un extrait de 7 phrases, 2 à une seule traduction ; examples-gen sur 2 mots nommés');
  }

  /* ==================================================== le genre open */
  {
    /* tools/content/kinds/open.js dans un dépôt à lui, sous la copie, avec test/data (Check
       épelle l'exemple par test/lib/spelling.js) : check.js lit le dépôt qui le contient, les
       outils se lancent donc depuis celui-ci. Les lignes écrites ici sont faites à la main. */
    const OP = path.join(TMP, 'open');
    copyKit(ROOT, OP);
    const runOp = (script, args) => runIn(OP, script, args);
    /* Le cours est entier : les 66 phrases des unités 13 à 34 et les 66 de 35 à 56 sont dans PHRASES. La copie
       ne garde que les 36 tâches des unités 1 à 12 : les nombres attendus ne bougent pas avec les lignes que
       Merge a prises dans le vrai cours. open.phrases.js ne garde que les tâches des 36 phrases des unités 1 à
       12, open.js que les neuf règles écrites à la main (drop et dropR vident le reste, A2 compris, par les
       mêmes boucles : table.update ignore une clé que la table n'a pas). */
    const K = kit.loadKind(OP, 'open'), C0 = course(OP);
    const drop = {}, dropR = {};
    /* Les neuf règles écrites à la main viennent en tête de RULES, dans l'ordre du cours ; les 42 autres suivent. */
    const NINE_IDS = ['g-v2', 'g-present', 'g-gegij', 'g-dehet', 'g-scheidbaar', 'g-getallen', 'g-halfuur', 'g-perfect-intro', 'g-bezit'];
    const RULES42 = K.RULES.filter(id => NINE_IDS.indexOf(id) < 0);
    K.PHRASES.slice(36).forEach(id => { drop[C0.byId(id).nl] = null; });
    table.update(path.join(OP, 'src', 'content', 'open.phrases.js'), drop);
    RULES42.forEach(id => { dropR[id] = null; });
    table.update(path.join(OP, 'src', 'content', 'open.js'), dropR);
    const CO = course(OP), U = CO.NL.util;
    const ctx = { repo: OP, course: () => CO };
    const KD = path.join(OP, 'drafts', 'open'), LOTS = ['units-1-6', 'units-7-12'];
    const LAST = 'units-31-34';
    const A2 = [['units-35-36', 8], ['units-37-38', 9], ['units-39-40', 9], ['units-41-42', 9], ['units-43-44', 9], ['units-45-46', 8], ['units-47-48', 9], ['units-49-50', 9], ['units-51-52', 9], ['units-53-54', 9], ['units-55-56', 7]];

    /* Split tient les phrases sans tâche : les 66 des unités 13 à 34, six unités par lot. */
    same(K.PHRASES.length, 168, 'PHRASES tient 168 phrases, trois par unité');
    const HELD = path.join(OP, 'held', 'open');
    same(runOp('split.js', [OP, HELD]), { code: 0, lines: ['units-13-18 18', 'units-19-24 18', 'units-25-30 18', LAST + ' 12'].concat(A2.map(([b, n]) => b + ' ' + n), 'rules 13') },
      'Split ne coupe que les phrases et les règles sans tâche : six unités entières par lot de A1, deux par lot de A2 (phrases et règles ensemble), puis les 13 règles de A1');
    const heldRows = ['units-13-18', 'units-19-24', 'units-25-30', LAST].concat(A2.map(a => a[0])).map(b => rowsOf(HELD, b));
    same([].concat(...heldRows).filter(r => !r.drills).map(r => r.id), K.PHRASES.slice(36), 'les 132 phrases, dans l\'ordre du cours');
    same([].concat(...heldRows).filter(r => r.drills).map(r => r.id), RULES42.slice(13), 'les 29 règles de A2, chacune dans le lot de son unité, dans l\'ordre du cours');
    same(heldRows.slice(4).map(rows => rows.every((r, i) => !r.drills || rows.slice(i).every(x => x.drills))), A2.map(() => true), 'dans un lot de A2, les phrases passent avant les règles');
    const sizeOf = file => { try { return fs.statSync(file).size; } catch (e) { return -1; } };
    const biggest = A2.map(a => sizeOf(path.join(HELD, a[0], 'input.json'))).reduce((m, n) => Math.max(m, n), 0);
    ok(biggest > 0 && biggest < 262144, 'chaque lot de A2 reste lisible d\'un bloc (moins de 262 144 octets) : le plus gros fait ' + biggest);
    same(runOp('split.js', [OP, path.join(OP, 'named-mixed', 'open'), 'woordjes:p0', 'g-deze-die']), { code: 0, lines: ['units-35-36 2'] }, 'une phrase et une règle de A2 nommées tombent dans le même lot de deux unités');
    same(runOp('split.js', [OP, path.join(OP, 'named', 'open'), 'bakker:p1', 'vragen:p2']), { code: 0, lines: ['units-1-6 1', 'units-13-18 1'] },
      'une phrase nommée se coupe, qu\'elle ait sa tâche ou non');
    const RULE_IDS = ['g-niet-geen', 'g-bijzin', 'g-vraag', 'g-twee-werkwoorden', 'g-perfect-zijn', 'g-was-had', 'g-deelwoord',
      'g-hem-haar', 'g-er-is', 'g-meervoud', 'g-gebiedend', 'g-verkleinwoord', 'g-om-op-in'];
    const RULE_IDS_A2 = ['g-deze-die', 'g-scheidbaar-ge', 'g-mijn-hand', 'g-verleden-zwak', 'g-geleden', 'g-vergrotend', 'g-verleden-sterk', 'g-indirecte-vraag', 'g-toen-als', 'g-vast-voorzetsel', 'g-betrekkelijk', 'g-zou', 'g-staan-liggen', 'g-nadat-na', 'g-wederkerend', 'g-te-infinitief', 'g-jaartal', 'g-samenstelling', 'g-zullen', 'g-om-te', 'g-aan-het', 'g-er-twee', 'g-er-voorzetsel', 'g-mag-niet', 'g-laten', 'g-overtreffend', 'g-passief', 'g-hem-het', 'g-men-je'];
    same(K.RULES, NINE_IDS.concat(RULE_IDS, RULE_IDS_A2), 'RULES tient les 51 règles, dans l\'ordre du cours : les neuf écrites à la main d\'abord');
    const RL = rowsOf(HELD, 'rules');
    same(RL.map(r => r.id), RULE_IDS, 'le lot « rules » tient les 13 règles de A1, dans l\'ordre du cours');
    const erRow = RL.find(r => r.id === 'g-er-is') || { vocab: [] };
    const erPat = CO.RAW.patterns.find(p => p.id === 'g-er-is');
    same(Object.assign({}, erRow, { vocab: null }), {
      id: 'g-er-is', stamp: kit.stamp(K, K.sourceOf(CO, 'g-er-is'), CO.NL), copies: [], unit: 'waar', title: erPat.title, rule: erPat.rule,
      example: { nl: erPat.nl, fr: erPat.fr, en: erPat.en }, explain: erPat.explain,
      drills: erPat.drills.map(d => ({ nl: d.nl, fr: d.fr, en: d.en })), vocab: null
    }, 'une ligne de règle : sa règle, son exemple, ses cinq exercices, et vocab');
    same(erRow.vocab, (rowsOf(HELD, 'units-13-18').find(r => r.id === 'waar:p0') || { vocab: null }).vocab, 'le vocab d\'une règle est celui de son unité');
    const erSrc = K.sourceOf(CO, 'g-er-is');
    ok(kit.stamp(K, Object.assign({}, erSrc, { drills: erSrc.drills.slice(1) }), CO.NL) !== erRow.stamp, 'l\'empreinte d\'une règle change avec un exercice de moins');
    ok(kit.stamp(K, Object.assign({}, erSrc, { example: { nl: 'Er is een hond.', fr: erSrc.example.fr, en: erSrc.example.en } }), CO.NL) !== erRow.stamp, 'et avec un autre exemple');
    const NR = path.join(OP, 'named-rule', 'open');
    same(runOp('split.js', [OP, NR, 'g-er-is']), { code: 0, lines: ['rules 1'] }, 'une règle nommée se coupe');
    const OPENJS = path.join(OP, 'src', 'content', 'open.js'), NINE = table.load(OPENJS).entries, NINE_KEYS = Object.keys(NINE);
    same(NINE_KEYS, ['g-bezit', 'g-dehet', 'g-gegij', 'g-getallen', 'g-halfuur', 'g-perfect-intro', 'g-present', 'g-scheidbaar', 'g-v2'], 'open.js tient les neuf tâches écrites à la main, triées');
    /* Les neuf tâches écrites à la main ont leurs lignes (#213) : un Split nommé coupe g-v2 avec current, la tâche telle que la
       table la tient, chaque rx par sa source ; un Split sans nom n'en coupe aucune ; un Merge de la tâche telle quelle ne
       change rien ; une faute de plus est refusée seule. Six des neuf ne passent pas le Check d'aujourd'hui : current en
       ôte les raisons qu'il donne déjà. */
    same(RL.map(r => r.id).filter(id => NINE_IDS.indexOf(id) >= 0), [], 'un Split sans nom ne coupe aucune des neuf');
    const NG = path.join(OP, 'named-nine', 'open'), NGB = path.join(NG, 'rules');
    same(runOp('split.js', [OP, NG, 'g-v2']), { code: 0, lines: ['rules 1'] }, 'un Split nommé de g-v2 donne le lot rules, une ligne');
    const g2row = rowsOf(NG, 'rules')[0], g2pat = CO.RAW.patterns.find(p => p.id === 'g-v2');
    const asSource = t => Object.assign({}, t, { need: t.need.map(n => (Object.prototype.toString.call(n.rx) === '[object RegExp]' ? Object.assign({}, n, { rx: n.rx.source }) : n)) });
    same(Object.assign({}, g2row, { vocab: null }), {
      id: 'g-v2', stamp: kit.stamp(K, K.sourceOf(CO, 'g-v2'), CO.NL), copies: [], unit: 'overleven', title: g2pat.title, rule: g2pat.rule,
      example: { nl: g2pat.nl, fr: g2pat.fr, en: g2pat.en }, explain: g2pat.explain,
      drills: g2pat.drills.map(d => ({ nl: d.nl, fr: d.fr, en: d.en })), vocab: null, current: asSource(NINE['g-v2'])
    }, 'g-v2 : la règle, son exemple, ses cinq exercices, et current, la tâche telle que la table la tient');
    same(g2row.drills.length, 5, 'ses cinq exercices');
    const taskRow = (id, stamp, patch) => Object.assign({ id, stamp }, JSON.parse(JSON.stringify(asSource(NINE[id]))), patch || {});
    put(NGB, 'draft.json', [taskRow('g-v2', g2row.stamp)]);
    put(NGB, 'review.json', [{ id: 'g-v2', verdict: 'keep', right: ['Vandaag werk ik thuis aan mijn project.', 'Morgen vertrek ik vroeg naar Gent.'] }]);
    same(runOp('check.js', [NGB]), { code: 0, lines: ['ok input.json 1 rows', 'ok draft.json 1 rows', 'ok review.json 1 keep, 0 dispute'] }, 'la tâche de g-v2 telle quelle passe Check');
    const openBefore = text(OPENJS);
    same(runOp('merge.js', [OP, NG]), { code: 0, lines: ['ok open 1 taken, 0 dropped', 'ok open.phrases.js 0 set, 0 removed', 'ok open.js 1 set, 0 removed'] }, 'Merge de g-v2 telle quelle');
    same([text(OPENJS) === openBefore, table.literal(table.load(OPENJS).entries['g-v2'])], [true, table.literal(NINE['g-v2'])], 'les entrées de open.js sont égales');
    const faulty = taskRow('g-v2', g2row.stamp);
    faulty.ask.fr += ' C\'est tout.';
    put(NGB, 'draft.json', [faulty]);
    same(runOp('check.js', [NGB]).lines.filter(l => /^fail draft/.test(l)), ['fail draft.json g-v2: ask.fr writes a straight apostrophe « \' »: write « ’ »'], 'une faute de plus est refusée pour elle seule');
    /* Une règle corrigée depuis son Split : Merge refuse la ligne dont le cours ne tient plus ni current ni la tâche corrigée, et
       n'écrit rien ; une seconde Merge de la même ligne ne change rien. */
    const NM = path.join(OP, 'moved-rule', 'open'), NMB = path.join(NM, 'rules');
    same(runOp('split.js', [OP, NM, 'g-v2']), { code: 0, lines: ['rules 1'] }, 'un Split nommé de g-v2, pour une Merge qui viendra après une autre correction');
    put(NMB, 'draft.json', [taskRow('g-v2', rowsOf(NM, 'rules')[0].stamp)]);
    put(NMB, 'review.json', [{ id: 'g-v2', verdict: 'keep', right: ['Vandaag werk ik thuis aan mijn project.', 'Morgen vertrek ik vroeg naar Gent.'] }]);
    table.update(OPENJS, { 'g-v2': Object.assign({}, NINE['g-v2'], { model: NINE['g-v2'].model + ' vandaag' }) });
    const openMoved = text(OPENJS);
    same(runOp('merge.js', [OP, NM]), { code: 1, lines: ['fail open -: g-v2 holds a task in the course that is neither its current nor its corrected one: the course moved since Split'] },
      'open : Merge refuse une règle corrigée autrement depuis Split');
    ok(text(OPENJS) === openMoved, "open : refusée, Merge n'a rien écrit");
    table.update(OPENJS, { 'g-v2': NINE['g-v2'] });
    const openKept = text(OPENJS);
    same(runOp('merge.js', [OP, NM]).code, 0, 'open : la règle que le cours tient comme sa tâche corrigée se fond');
    ok(text(OPENJS) === openKept, 'open : une Merge de la même ligne laisse open.js octet pour octet');
    same(runOp('merge.js', [OP, NM]).code, 0, 'open : une seconde Merge de la même ligne se fond encore');
    ok(text(OPENJS) === openKept, 'open : une seconde Merge de la même ligne ne change rien');
    const NGG = path.join(OP, 'named-nine-gegij', 'open'), NGGB = path.join(NGG, 'rules');
    same(runOp('split.js', [OP, NGG, 'g-gegij']), { code: 0, lines: ['rules 1'] }, 'un Split nommé de g-gegij');
    put(NGGB, 'draft.json', [taskRow('g-gegij', rowsOf(NGG, 'rules')[0].stamp, { model: 'Zqxw blub foo.' })]);
    const bad = runOp('check.js', [NGGB]);
    ok(bad.code === 1 && bad.lines.some(l => l.indexOf('fail draft.json g-gegij: the model « Zqxw blub foo. » does not meet need 1') === 0), 'g-gegij avec le modèle « Zqxw blub foo. » est refusée : ' + JSON.stringify(bad.lines));
    const REAL = path.join(ROOT, 'src', 'content', 'open.js');
    ok(table.serialize(table.load(REAL)) === text(REAL), 'le open.js du vrai cours se récrit à l\'identique');
    ok(CO.NL.content.openTasks === CO.NL.content.byDutch.open, 'NL.content.openTasks est la table open');
    const g2 = CO.NL.content.allItems().find(x => x.id === 'g-v2');
    ok(g2.open === CO.NL.content.openTasks['g-v2'] && Object.prototype.toString.call(g2.open.need[0].rx) === '[object RegExp]', 'g-v2 porte sa tâche, son rx une expression régulière');
    /* Les 36 premières, nommées : deux lots de six unités. */
    same(runOp('split.js', [OP, KD].concat(K.PHRASES.slice(0, 36))), { code: 0, lines: ['units-1-6 18', 'units-7-12 18'] }, 'Split coupe les 36 phrases nommées en deux lots de six unités');
    const inputs = LOTS.map(b => JSON.parse(text(path.join(KD, b, 'input.json'))));
    const all = [].concat(...inputs);
    const rowOf = id => all.find(r => r.id === id);
    same(all.map(r => r.id), K.PHRASES.slice(0, 36), 'chaque phrase nommée une fois, dans l\'ordre du cours');
    const units = CO.RAW.units.map(u => u.id);
    same(inputs.map((rows, i) => rows.every(r => (units.indexOf(r.unit) < 6) === (i === 0))), [true, true], 'les unités 1 à 6 dans le premier lot, 7 à 12 dans le second');
    const pain = CO.byId('bakker:p1');
    same(Object.assign({}, rowOf('bakker:p1'), { vocab: null }), {
      id: 'bakker:p1', stamp: kit.stamp(K, pain, CO.NL), copies: [], nl: 'Mag ik twee pistolets?', unit: 'bakker',
      meaning: { fr: CO.NL.gloss.of(pain, 'fr'), en: CO.NL.gloss.of(pain, 'en') }, vocab: null
    }, 'une ligne d\'entrée : la phrase, son unité, son sens, et vocab');
    const vocab = id => rowOf(id).vocab;
    ok(all.every(r => U.words(r.nl).every(w => r.vocab.indexOf(w.toLowerCase()) >= 0)), 'vocab tient les mots de la phrase');
    ok(vocab('bakker:p1').every(w => vocab('weekend:p7').indexOf(w) >= 0) && vocab('weekend:p7').indexOf('goesting') >= 0 &&
      vocab('bakker:p1').indexOf('goesting') < 0, 'vocab est ce que le cours a enseigné jusqu\'à l\'unité de la phrase, pas après');

    /* Check : la ligne de la boulangerie passe, puis chaque raison du genre, une par une. */
    const BAKKER = {
      id: 'bakker:p1', stamp: rowOf('bakker:p1').stamp,
      ask: { fr: 'À la boulangerie, demande ce que tu veux, et combien. Commence par « Mag ik ».', en: 'At the bakery, ask for what you want, and how many. Start with “Mag ik”.' },
      need: [
        { what: { fr: 'commence par « mag ik »', en: 'starts with “mag ik”' }, rx: '^\\s*mag\\s+ik\\b', miss: 'Ik wil twee pistolets, alstublieft.' },
        { what: { fr: 'dit combien', en: 'says how many' }, any: ['een', 'twee', 'drie', 'vier', 'vijf', 'zes'], miss: 'Mag ik pistolets, alstublieft?' },
        { what: { fr: 'au moins 4 mots', en: 'at least 4 words' }, min: 4, miss: 'Mag ik twee?' }
      ],
      model: 'Mag ik drie pistolets, alstublieft?'
    };
    const why = (patch, id, c) => {
      const r = JSON.parse(JSON.stringify(BAKKER));
      if (patch) patch(r);
      return K.check(r, rowOf(id || 'bakker:p1'), c || ctx);
    };
    same(why(), [], 'la ligne de la boulangerie passe');
    const N1 = 'need 1 « starts with “mag ik” »', N2 = 'need 2 « says how many »', N3 = 'need 3 « at least 4 words »';
    const name = U.words(CO.NL.content.DEFAULTS.naam)[0].toLowerCase();
    [
      [r => { r.need = [r.need[0]]; }, ['need is a list of 2 to 4 needs'], 'deux à quatre besoins'],
      [r => { r.need[0].flags = 'i'; }, ['need 1: unknown field flags'], 'un besoin n\'a pas de champ inconnu'],
      [r => { r.need[0].min = 4; }, ['need 1: exactly one of rx, any and min'], 'un besoin se note d\'une seule façon'],
      [r => { r.need[0].miss = ''; }, ['need 1: miss is one line of Dutch with no space at either end'], 'chaque besoin a sa réponse manquée'],
      [r => { r.ask.en = 'At the bakery,\rask for what you want, and how many. Start with “Mag ik”.'; }, ['ask is { "fr": …, "en": … }, each one line with no space at either end'], 'une paire tient sur une ligne : pas de \\r'],
      [r => { r.model = 'Mag ik drie\rpistolets, alstublieft?'; }, ['model is one line of Dutch with no space at either end'], 'l\'exemple tient sur une ligne : pas de \\r'],
      [r => { r.need[0].miss = ' Ik wil twee pistolets, alstublieft.'; }, ['need 1: miss is one line of Dutch with no space at either end'], 'une réponse manquée sans blanc autour'],
      [r => { r.need[1].any[1] = 'twee '; }, ['need 2: any is a list of words or runs of words, each with no space at either end'], 'un mot de any sans blanc autour'],
      [r => { r.ask.fr += ' '; }, ['ask is { "fr": …, "en": … }, each one line with no space at either end'], 'une paire sans blanc autour'],
      [r => { r.model = ' ' + r.model; }, ['model is one line of Dutch with no space at either end'], 'l\'exemple sans blanc autour'],
      [r => { r.need[1].what.en += ' '; }, ['need 2: what is { "fr": …, "en": … }, each one line with no space at either end'], 'le what d\'un besoin sans blanc autour'],
      [r => { r.need[2].min = 2; r.need[2].what = { fr: 'au moins 2 mots', en: 'at least 2 words' }; }, ['need 3: min is a whole number from 3 to 12'], 'min va de 3 à 12'],
      [r => { r.need[2].what.en = 'at least four words'; }, ['need 3: its what names its number, 4, in fr and in en'], 'le what d\'un min dit son nombre'],
      [r => { r.need.pop(); }, ['one need is a min, and only one: 0 are'], 'un besoin est un min'],
      [r => { r.model = 'Ja, twee pistolets, alstublieft.'; }, ['the model « Ja, twee pistolets, alstublieft. » does not meet ' + N1], 'l\'exemple remplit chaque besoin, par le barème de la séance'],
      [r => { r.model = 'Mag ik twee pistolets?'; }, ['the model is the phrase itself: a task asks for an answer of the learner\'s own'], 'l\'exemple n\'est pas la phrase'],
      [r => { r.need[1].miss = 'Mag ik twee pistolets?'; }, [N2 + ': its miss « Mag ik twee pistolets? » meets it'], 'une réponse manquée manque son besoin'],
      [r => { r.need[2].miss = 'Mag ik?'; }, [N3 + ': its miss « Mag ik? » also fails ' + N2 + ': a miss fails its own need alone'], 'et lui seul'],
      [r => { r.model = 'Mag ik drie pistolets? Ik heb goesting.'; }, ['the model uses « goesting », which unit 12 (weekend) teaches, after this phrase\'s unit 4'], 'l\'exemple n\'emploie rien que le cours enseigne plus tard'],
      [r => { r.model = 'Mag ik drie pistolets, zqx?'; }, ['the model writes « zqx », which is not a known Dutch form'], 'l\'exemple s\'épelle'],
      [r => { r.ask.fr = 'À {stad}, demande. Commence par « Mag ik ».'; }, ['a task holds no { } token'], 'aucun jeton'],
      [r => { r.ask.fr = name + ' demande. Commence par « Mag ik ».'; r.ask.en = name + ' asks. Start with “Mag ik”.'; },
        ['fr', 'en'].map(() => '« ' + name + ' » is a default name: a task holds no name of a learner, a town or a company'), 'aucun nom par défaut'],
      [r => { r.ask.en = 'At the bakery, ask for what you want, and how many.'; }, ['ask: fr quotes ["Mag ik"], en quotes []: both sides quote the same Dutch, in the same order'], 'fr et en citent le même néerlandais'],
      [r => { r.ask.en = 'Start with "Mag ik".'; }, ['ask: en quotes with “ ” only'], 'en cite entre “ ”'],
      [r => { r.ask.fr = 'Commence par « Mag « ik ».'; }, ['ask: a quote inside a quote'], 'une citation se ferme'],
      [r => { r.ask.fr = 'Commence par « Mag ik », jamais par « goesting ».'; r.ask.en = 'Start with “Mag ik”, never with “goesting”.'; },
        ['ask: « goesting » is quoted, and the course has not taught it by this unit: a quote holds taught Dutch, and a translation goes in parentheses'], 'une citation tient du néerlandais déjà enseigné'],
      [r => { r.ask.fr = 'Demande 2 ou 3 pistolets. Commence par « Mag ik ».'; r.ask.en = 'Ask for some. Start with “Mag ik”.'; }, ['ask: fr has the numbers [2 3], en []'], 'fr et en ont les mêmes nombres'],
      [r => { r.ask.fr = 'Commence par « Mag ik », et demande des pistolets.'; r.ask.en = 'Start with “Mag ik”, and ask for pistolets.'; },
        ['ask: « pistolets » is Dutch the course has, written bare in fr and in en: quote it, or reword'], 'un mot du cours écrit des deux côtés se cite'],
      [r => { r.ask.fr = 'Commence par « Mag ik », et parle de tennis.'; r.ask.en = 'Start with “Mag ik”, and talk about tennis.'; },
        ['ask: « tennis » is Dutch the course has, written bare in fr and in en: quote it, or reword'], 'le néerlandais du cours est tout le cours (dutchWords), pas ses seules unités'],
      [r => { r.model = 'Mag ik 4 pistolets, alstublieft?'; r.need[1].any.push('4'); }, [], 'un chiffre n\'est pas du néerlandais : le 4 du min reste nu'],
      [r => { r.need[1].any.push('hoe lang'); }, ['need 2 writes « hoe lang »: the course writes the duration « hoelang » (#128)'], '« hoe lang » en deux mots, nulle part dans la tâche'],
      [r => { r.need[1].any.push('hoe', 'lang'); }, [], '« hoe » puis « lang », deux variantes d\'un any, ne font pas « hoe lang » : chaque chaîne se lit seule, comme test/content.js'],
      [r => { r.model = 'Mag ik twee pistolets met jam?'; }, ['the model: « jam » would become Dutch of the course, and test/lang.js 6d.3 then refuses its QUOTE_OK exception (test/lib/quoted.js)'], 'l\'exemple n\'ajoute au cours aucun mot de QUOTE_OK'],
      [r => { r.model = 'Mag ik twee pistolets voor de date?'; }, ['the model: « date » would become Dutch of the course, and units[23].blurb writes it bare in French and in English (test/lang.js 6d.4)'], 'ni un mot que le cours écrit nu en français et en anglais'],
      [r => { r.ask.en += ' Say hoe lang.'; }, ['ask writes « hoe lang »: the course writes the duration « hoelang » (#128)'], '« hoe lang » dans ask'],
      [r => { r.need[1].what.en = 'says hoe lang'; }, ['need 2 writes « hoe lang »: the course writes the duration « hoelang » (#128)'], '« hoe lang » dans le what d\'un besoin'],
      [r => { r.need[1].miss = 'Mag ik hoe lang pistolets?'; }, ['need 2 writes « hoe lang »: the course writes the duration « hoelang » (#128)'], '« hoe lang » dans le miss d\'un besoin'],
      [r => { r.need[0].rx += '|hoe lang'; }, ['need 1 writes « hoe lang »: the course writes the duration « hoelang » (#128)'], '« hoe lang » dans le rx d\'un besoin'],
      [r => { r.ask.fr = 'Commence par « Mag ik », et parle de ticket.'; r.ask.en = 'Start with “Mag ik”, and talk about ticket.'; }, [], 'un mot de SHARED_OK reste nu, comme test/lang.js l\'excuse']
    ].forEach(([patch, want, m]) => same(why(patch), want, 'Check : ' + m));
    /* Un mot de l'exemple d'une autre ligne : celle-ci le rend néerlandais du cours à Merge. */
    const SIB = path.join(OP, 'sib', 'open');
    fs.mkdirSync(path.join(SIB, 'lot'), { recursive: true });
    put(path.join(SIB, 'lot'), 'draft.json', [{ id: 'bakker:p1', model: 'Ik speel golf.' }, { id: 'vrijetijd:p1', model: 'Ik kan golf spelen.' }]);
    const GOLF = r => { r.ask.fr = 'Commence par « Mag ik », et parle de golf.'; r.ask.en = 'Start with “Mag ik”, and talk about golf.'; };
    const GOLFLINE = 'ask: « golf » is in the model of vrijetijd:p1, which Merge makes Dutch of the course: written bare in fr and in en, quote it, or reword';
    same([why(GOLF), why(GOLF, null, Object.assign({ kindDir: SIB }, ctx))], [[], [GOLFLINE]], 'Check : un mot de l\'exemple d\'une autre ligne se cite comme le néerlandais du cours');
    const SIB2 = path.join(OP, 'sib2', 'open');
    fs.mkdirSync(path.join(SIB2, 'lot'), { recursive: true });
    put(path.join(SIB2, 'lot'), 'draft.json', [{ id: 'vrijetijd:p1', model: 'Ik kan golf spelen.' }]);
    put(path.join(SIB2, 'lot'), 'retry.json', [{ id: 'vrijetijd:p1', model: 'Ik kan squash spelen.' }]);
    const SQUASH = r => { r.ask.fr = 'Commence par « Mag ik », et parle de squash.'; r.ask.en = 'Start with “Mag ik”, and talk about squash.'; };
    const RETRY = Object.assign({ kindDir: SIB2 }, ctx);
    same([why(GOLF, null, RETRY), why(SQUASH, null, RETRY)], [[], [GOLFLINE.replace('golf', 'squash')]], 'Check : le retry remplace le draft, comme Merge le prend');
    /* Les règles que d'autres raisons recouvrent : la phrase est cherchée parmi les raisons. */
    const has = (patch, line, m) => ok(why(patch).indexOf(line) >= 0, 'Check : ' + m + ' : ' + JSON.stringify(why(patch)));
    const SAME = r => { r.need[1].what = JSON.parse(JSON.stringify(r.need[0].what)); };
    has(r => { r.model = 'Mag ik.'; }, 'the model has fewer than 3 words: the session judges no shorter answer', 'l\'exemple a au moins 3 mots');
    has(SAME, 'need 2: its fr what is another need\'s', 'deux besoins n\'ont pas le même what (fr)');
    has(SAME, 'need 2: its en what is another need\'s', 'deux besoins n\'ont pas le même what (en)');
    has(r => { r.model = 'Mag ik hoe lang drie pistolets?'; }, 'model writes « hoe lang »: the course writes the duration « hoelang » (#128)', 'l\'exemple n\'écrit pas « hoe lang »');
    [
      [r => { r.ask = 'Mag ik'; }, 'ask is { "fr": …, "en": … }, each one line with no space at either end', 'ask est une paire'],
      [r => { r.model = ['Mag ik']; }, 'model is one line of Dutch with no space at either end', 'l\'exemple est une ligne'],
      [r => { r.need[0] = 4; }, 'need 1 is an object', 'un besoin est un objet'],
      [r => { r.need[0].rx = 4; }, 'need 1: rx is the source of a regular expression, a string', 'un rx est une chaîne'],
      [r => { r.need[1].any = []; }, 'need 2: any is a list of words or runs of words, each with no space at either end', 'any est une liste de mots'],
      [r => { r.ask.fr = 'Commence par » Mag ik.'; }, 'ask: a » with no « before it', 'un » sans «'],
      [r => { r.ask.fr = 'Commence par « Mag ik.'; }, 'ask: a « never closed', 'un « se ferme'],
      [r => { r.ask.fr = 'Commence par « » Mag ik.'; }, 'ask: an empty quote', 'une citation n\'est pas vide'],
      [r => { r.ask.fr += ' C\'est simple.'; }, 'ask.fr writes a straight apostrophe « \' »: write « ’ »', 'l\'ask fr n\'écrit pas l\'apostrophe droite'],
      [r => { r.ask.en += ' It\'s simple.'; }, 'ask.en writes a straight apostrophe « \' »: write « ’ »', 'l\'ask en n\'écrit pas l\'apostrophe droite'],
      [r => { r.need[0].what.fr += ' (c\'est simple)'; }, 'need 1: what.fr writes a straight apostrophe « \' »: write « ’ »', 'le what fr d\'un besoin n\'écrit pas l\'apostrophe droite'],
      [r => { r.need[0].what.en += ' (it\'s simple)'; }, 'need 1: what.en writes a straight apostrophe « \' »: write « ’ »', 'le what en d\'un besoin n\'écrit pas l\'apostrophe droite']
    ].forEach(([patch, line, m]) => has(patch, line, m));
    same(why(r => { r.ask.fr += ' C’est simple.'; r.ask.en += ' It’s simple.'; r.need[0].what.fr += ' (c’est simple)'; r.need[0].what.en += ' (it’s simple)'; }), [],
      'l\'apostrophe typographique passe, dans un ask et dans un what, en français et en anglais');
    ok(/^need 1: rx « \(mag » does not compile: /.test(why(r => { r.need[0].rx = '(mag'; }).join('|')), 'Check : un rx se compile');
    same(why(null, 'overleven:p1'), ['the model uses « drie », which unit 3 (tijd) teaches, after this phrase\'s unit 1',
      'the model uses « pistolets », which unit 4 (bakker) teaches, after this phrase\'s unit 1'], 'Check : l\'unité est celle de la ligne d\'entrée');
    same(why(r => { r.model = 'Mag ik drie pistolets voor ons?'; }), ['the model uses « ons », which unit 6 (familie) teaches, after this phrase\'s unit 4'],
      'Check : « ons », le trou de g-bezit, est enseigné à familie, la première unité qui liste la règle (#99)');

    /* Une tâche de règle : Check lit la règle (exemple, exercices), pas la phrase. */
    const ER = {
      id: 'g-er-is', stamp: erRow.stamp,
      ask: { fr: 'Dis ce qu’il y a dans ta rue. Commence par « Er is » ou « Er zijn ».', en: 'Say what your street has. Start with “Er is” or “Er zijn”.' },
      need: [
        { what: { fr: 'commence par « er is » ou « er zijn »', en: 'starts with “er is” or “er zijn”' }, rx: '^\\s*er\\s+(is|zijn)\\b', miss: 'In mijn straat is een bakker.' },
        { what: { fr: 'au moins 5 mots', en: 'at least 5 words' }, min: 5, miss: 'Er is een bakker.' }
      ],
      model: 'Er is een bakker in mijn straat.'
    };
    const whyRule = patch => {
      const r = JSON.parse(JSON.stringify(ER));
      if (patch) patch(r);
      return K.check(r, erRow, ctx);
    };
    same(whyRule(), [], 'la tâche de g-er-is passe');
    same(whyRule(r => { r.model = erPat.nl; }), ['the model is the rule\'s example: a task asks for an answer of the learner\'s own'], 'l\'exemple de la tâche n\'est pas celui de la règle');
    same(whyRule(r => { r.model = 'Er zijn geen mensen meer op kantoor.'; }), ['the model is one of the rule\'s drills, « Er zijn geen mensen meer op kantoor. »: a task asks for an answer of the learner\'s own'], 'ni un de ses exercices');
    same(whyRule(r => { r.model = 'Er is een ambulance in mijn straat.'; }), ['the model uses « ambulance », which unit 34 (spoed) teaches, after this rule\'s unit 18'], 'l\'exemple de la règle n\'emploie rien que le cours enseigne plus tard');
    same([K.readWhole(ER, erRow, K.sourceOf(CO, 'g-er-is')), K.readWhole(BAKKER, rowOf('bakker:p1'), pain)], ['rule task', ''], 'le relecteur lit entière la tâche d\'une règle, non celle d\'une phrase');
    const RRIGHT = ['Er zijn twee winkels in mijn straat.', 'Er is een huis met een tuin in mijn straat.'];

    /* Le verdict : un keep porte deux bonnes réponses du relecteur, que la tâche accepte. */
    const RIGHT = ['Mag ik een koffiekoek en twee pistolets?', 'Mag ik vier pistolets hebben?'];
    const verdict = (v, right) => K.checkVerdict(Object.assign({ id: 'bakker:p1', verdict: v }, right ? { right } : {}), BAKKER, rowOf('bakker:p1'), ctx);
    const TWO = 'a keep carries right: two right answers of the reader\'s own, each one line of Dutch with no space at either end';
    same([verdict('keep', RIGHT), verdict('dispute: trop vague')], [[], []], 'un keep porte right, une contestation non');
    same([verdict('keep'), verdict('keep', RIGHT.slice(1)), verdict('dispute: trop vague', RIGHT)], [[TWO], [TWO], ['only a keep carries right']],
      'un keep sans ses deux réponses est refusé, une contestation qui en porte aussi');
    same(verdict('keep', [RIGHT[0], RIGHT[1] + ' ']), [TWO], 'une bonne réponse sans blanc autour');
    same(verdict('keep', [BAKKER.model, RIGHT[1]]), ['right answer 1 « Mag ik drie pistolets, alstublieft? » is the model: write one of your own'], 'une bonne réponse n\'est pas l\'exemple');
    same(verdict('keep', [RIGHT[1], 'mag ik vier pistolets hebben']), ['the two right answers are the same answer'], 'les deux réponses diffèrent');
    ok(verdict('keep', [RIGHT[1], 'Ja ja']).indexOf('right answer 2 « Ja ja » has fewer than 3 words: the session judges no shorter answer') >= 0, 'une bonne réponse a au moins 3 mots');
    same(verdict('keep', [RIGHT[1], 'Ik wil vier pistolets, alstublieft.']),
      ['right answer 2 « Ik wil vier pistolets, alstublieft. » does not meet ' + N1 + ': the task would reject a right answer'], 'une bonne réponse que la tâche refuse est nommée');

    /* Split refuse une phrase à jeton et un id qui n'est plus une phrase du cours. */
    const withSources = f => Object.assign({}, CO, { sources: f(CO.sources.map(x => Object.assign({}, x))) });
    throws(() => K.split(withSources(a => { a.find(x => x.id === 'bakker:p1').nl = 'Mag ik {naam}?'; return a; }), ctx),
      /^bakker:p1 « Mag ik \{naam\}\? » holds a token: a task is the same for every learner$/, 'Split refuse une phrase à jeton');
    throws(() => K.split(withSources(a => a.filter(x => x.id !== 'bakker:p1')), ctx),
      /^bakker:p1 is no phrase of the course$/, 'Split refuse un id qui n\'est plus une phrase');
    const sansRegle = Object.assign({}, CO, { RAW: Object.assign({}, CO.RAW, { patterns: CO.RAW.patterns.filter(p => p.id !== 'g-er-is') }) });
    throws(() => K.split(sansRegle, Object.assign({}, ctx, { ids: ['g-er-is'] })),
      /^g-er-is is no rule of the course$/, 'Split refuse une règle dont le cours n\'a plus le motif');

    /* Par les outils : une ligne fautive, puis deux lots écrits et relus, puis Merge. Chaque
       ligne faite à la main dit « ja » puis la phrase ; la boulangerie est la vraie. */
    const made = r => {
      if (r.id === 'bakker:p1') return BAKKER;
      const w = U.words(r.nl), n = w.length + 1;
      return {
        id: r.id, stamp: r.stamp,
        ask: { fr: 'Réponds « ja », puis redis la phrase.', en: 'Answer “ja”, then say the phrase again.' },
        need: [
          { what: { fr: 'commence par « ja »', en: 'starts with “ja”' }, rx: '^\\s*ja\\b', miss: r.nl + ' Ja.' },
          { what: { fr: 'au moins ' + n + ' mots', en: 'at least ' + n + ' words' }, min: n, miss: 'Ja, ' + w.slice(0, -1).join(' ') }
        ],
        model: 'Ja, ' + r.nl
      };
    };
    const right = r => (r.id === 'bakker:p1' ? RIGHT : ['Ja ja, ' + r.nl, 'Ja, ' + r.nl + ' Ja.']);
    LOTS.forEach((b, i) => put(path.join(KD, b), 'draft.json', inputs[i].map(made)));
    const EEN = path.join(KD, 'units-1-6');
    put(EEN, 'draft.json', inputs[0].map(r => (r.id === 'bakker:p1' ? Object.assign({}, BAKKER, { model: 'Ja, twee pistolets, alstublieft.' }) : made(r))));
    same(runOp('check.js', [EEN]), { code: 1, lines: ['ok input.json 18 rows', 'fail draft.json bakker:p1: the model « Ja, twee pistolets, alstublieft. » does not meet ' + N1] },
      'check.js nomme la ligne fautive et sa raison');
    put(EEN, 'draft.json', inputs[0].map(made));
    LOTS.forEach((b, i) => put(path.join(KD, b), 'review.json', inputs[i].map(r => ({ id: r.id, verdict: 'keep', right: right(r) }))));
    put(EEN, 'review.json', inputs[0].map(r => ({ id: r.id, verdict: 'keep', right: r.id === 'bakker:p1' ? [RIGHT[0], 'Ik wil vier pistolets, alstublieft.'] : right(r) })));
    same(runOp('check.js', [EEN]).lines.slice(-1), ['fail review.json bakker:p1: right answer 2 « Ik wil vier pistolets, alstublieft. » does not meet ' + N1 + ': the task would reject a right answer'],
      'check.js relit les bonnes réponses du relecteur par le barème');
    put(EEN, 'review.json', inputs[0].map(r => ({ id: r.id, verdict: 'keep', right: right(r) })));
    LOTS.forEach(b => same(runOp('check.js', [path.join(KD, b)]), { code: 0, lines: ['ok input.json 18 rows', 'ok draft.json 18 rows', 'ok review.json 18 keep, 0 dispute'] },
      'les lignes faites à la main passent Check : ' + b));

    /* Merge écrit chaque tâche sous le néerlandais de sa phrase, son rx en expression régulière. */
    const OPEN = path.join(OP, 'src', 'content', 'open.phrases.js');
    const MERGED = { code: 0, lines: ['ok open 36 taken, 0 dropped', 'ok open.phrases.js 36 set, 0 removed', 'ok open.js 0 set, 0 removed'] };
    same(runOp('merge.js', [OP, KD]), MERGED, 'Merge prend les 36 lignes');
    const written = text(OPEN);
    ok(written.indexOf('\'Mag ik twee pistolets?\': { ask: { fr: \'À la boulangerie, demande ce que tu veux, et combien. Commence par « Mag ik ».\', ' +
      'en: \'At the bakery, ask for what you want, and how many. Start with “Mag ik”.\' }, need: [{ what: { fr: \'commence par « mag ik »\', en: \'starts with “mag ik”\' }, ' +
      'rx: /^\\s*mag\\s+ik\\b/i, miss: \'Ik wil twee pistolets, alstublieft.\' }') >= 0, 'un rx s\'écrit en expression régulière, drapeau i');
    const back = table.load(OPEN).entries;
    same(Object.keys(back), all.map(r => CO.byId(r.id).nl).sort(), 'une clé par phrase, sous son néerlandais, triées');
    same(runOp('merge.js', [OP, KD]), MERGED, 'Merge se relance');
    same(text(OPEN), written, 'relancé, Merge redonne les mêmes octets');

    /* L'app pose la tâche sur la phrase, son rx gardé, et la séance accepte l'exemple. */
    const CM = course(OP), item = CM.NL.content.allItems().find(it => it.id === 'bakker:p1');
    ok(Object.prototype.toString.call(item.open.need[0].rx) === '[object RegExp]', 'le rx de la phrase est une expression régulière une fois posé');
    same(CM.NL.ex.rubric(item.open, item.open.model).length, 3, 'la séance accepte l\'exemple');
    same(CM.NL.ex.rubric(item.open, RIGHT[1]).length, 3, 'et une bonne réponse du relecteur');

    /* La règle : sa tâche s'écrit dans open.js, sous l'id de la règle. */
    const NRB = path.join(NR, 'rules');
    put(NRB, 'draft.json', [ER]);
    put(NRB, 'review.json', [{ id: 'g-er-is', verdict: 'keep', right: RRIGHT }]);
    same(runOp('check.js', [NRB]), { code: 0, lines: ['ok input.json 1 rows', 'ok draft.json 1 rows', 'ok review.json 1 keep, 0 dispute'] }, 'la tâche d\'une règle passe Check');
    same(runOp('merge.js', [OP, NR]), { code: 0, lines: ['ok open 1 taken, 0 dropped', 'ok open.phrases.js 0 set, 0 removed', 'ok open.js 1 set, 0 removed'] }, 'Merge écrit la tâche de la règle dans open.js');
    const TEN = table.load(OPENJS).entries;
    same([Object.keys(TEN), NINE_KEYS.map(k => table.literal(TEN[k]))], [NINE_KEYS.concat('g-er-is').sort(), NINE_KEYS.map(k => table.literal(NINE[k]))],
      'open.js tient les neuf tâches, inchangées, et celle de g-er-is, triées');
    const CR = course(OP), itemR = CR.NL.content.allItems().find(x => x.id === 'g-er-is');
    ok(itemR.open === CR.NL.content.openTasks['g-er-is'] && Object.prototype.toString.call(itemR.open.need[0].rx) === '[object RegExp]', 'la tâche de la règle est sur son élément, son rx une expression régulière');
    same([CR.NL.ex.rubric(itemR.open, itemR.open.model).length, CR.NL.ex.rubric(itemR.open, RRIGHT[0]).length], [2, 2], 'la séance accepte l\'exemple et une bonne réponse de la règle');
    /* Un lot de A2 mêle une phrase et une règle : Merge route chaque ligne vers sa table. La copie vide ses propres
       woordjes:p0 et g-deze-die, car Split ne coupe une règle nommée que sans tâche (E32). */
    const OM = path.join(TMP, 'open-mixed');
    copyKit(ROOT, OM);
    const runOm = (script, args) => runIn(OM, script, args);
    const CM0 = course(OM);
    table.update(path.join(OM, 'src', 'content', 'open.phrases.js'), { [CM0.byId('woordjes:p0').nl]: null });
    table.update(path.join(OM, 'src', 'content', 'open.js'), { 'g-deze-die': null });
    const MD = path.join(OM, 'drafts', 'open'), MB = path.join(MD, 'units-35-36');
    same(runOm('split.js', [OM, MD, 'woordjes:p0', 'g-deze-die']), { code: 0, lines: ['units-35-36 2'] }, 'le lot mêlé : une phrase et une règle de A2');
    const MI = JSON.parse(text(path.join(MB, 'input.json')));
    same(MI.map(r => r.id), ['woordjes:p0', 'g-deze-die'], 'le lot mêlé : la phrase d\'abord, puis la règle');
    put(MB, 'draft.json', [
      { id: 'woordjes:p0', stamp: MI[0].stamp,
        ask: { fr: 'Un collègue veut commencer la réunion avant que tu sois prêt. Demande-lui d’attendre un instant et dis-lui pourquoi, avec « ik ben », « ik moet », « omdat » ou « want ». Commence par « Wacht ».',
          en: 'A colleague wants to start the meeting before you are ready. Ask them to wait a moment and say why, with “ik ben”, “ik moet”, “omdat” or “want”. Start with “Wacht”.' },
        need: [
          { what: { fr: 'commence par « wacht »', en: 'starts with “wacht”' }, rx: '^\\s*wacht\\b', miss: 'Ik ben bijna klaar, even geduld.' },
          { what: { fr: 'dit pourquoi : « ik ben », « ik moet », « omdat » ou « want »', en: 'says why: “ik ben”, “ik moet”, “omdat” or “want”' }, any: ['ik ben', 'ik moet', 'omdat', 'want'], miss: 'Wacht even, wacht nog heel even.' },
          { what: { fr: 'au moins 6 mots', en: 'at least 6 words' }, min: 6, miss: 'Wacht, ik ben klaar.' }
        ],
        model: 'Wacht even, ik ben bijna klaar met mijn werk.' },
      { id: 'g-deze-die', stamp: MI[1].stamp,
        ask: { fr: 'Tu ranges le bureau et tu montres deux choses : une près de toi avec « deze » ou « dit », une plus loin avec « die » ou « dat ».',
          en: 'You are tidying the office and pointing out two things: one near you with “deze” or “dit”, one further away with “die” or “dat”.' },
        need: [
          { what: { fr: 'montre ce qui est près avec « deze » ou « dit »', en: 'points out what is near with “deze” or “dit”' }, rx: '\\b(deze|dit)\\b', miss: 'De stoel is van mij en die jas is van jou.' },
          { what: { fr: 'montre ce qui est loin avec « die » ou « dat »', en: 'points out what is further away with “die” or “dat”' }, rx: '\\b(die|dat)\\b', miss: 'Deze stoel is van mij en de jas is van jou.' },
          { what: { fr: 'au moins 6 mots', en: 'at least 6 words' }, min: 6, miss: 'Deze stoel en die jas.' }
        ],
        model: 'Deze stoel is van mij en die jas is van jou.' }
    ]);
    put(MB, 'review.json', [
      { id: 'woordjes:p0', verdict: 'keep', right: ['Wacht even, want ik ben nog niet klaar.', 'Wacht een moment, omdat ik nog moet werken.'] },
      { id: 'g-deze-die', verdict: 'keep', right: ['Deze tas is van mij en die pen is van jou.', 'Dit boek is nieuw en dat boek is oud.'] }
    ]);
    same(runOm('check.js', [MB]), { code: 0, lines: ['ok input.json 2 rows', 'ok draft.json 2 rows', 'ok review.json 2 keep, 0 dispute'] }, 'le lot mêlé passe Check');
    same(runOm('merge.js', [OM, MD]), { code: 0, lines: ['ok open 2 taken, 0 dropped', 'ok open.phrases.js 1 set, 0 removed', 'ok open.js 1 set, 0 removed'] }, 'Merge route la phrase vers open.phrases.js et la règle vers open.js');
    same([Object.keys(table.load(path.join(OM, 'src', 'content', 'open.phrases.js')).entries).indexOf(CM0.byId('woordjes:p0').nl) >= 0,
      Object.keys(table.load(path.join(OM, 'src', 'content', 'open.js')).entries).indexOf('g-deze-die') >= 0], [true, true],
    'les deux tables tiennent la phrase sous son néerlandais et la règle sous son id');
    console.log('  genre open     36 phrases en 2 lots, ' + Object.keys(back).length + ' tâches écrites, rx en expression régulière ; ' + RL.length + ' règles, ' + (Object.keys(TEN).length - 9) + ' tâche écrite dans open.js');
  }
  /* ==================================================== le genre texts */
  {
    /* tools/content/kinds/texts.js dans un dépôt à lui, avec test/data (Check épelle chaque mot par
       test/lib/spelling.js). texts.js y est vidé : les nombres attendus ne bougent pas avec les textes
       que Merge a pris dans le vrai cours. Le texte écrit ici est fait à la main. */
    const TX = path.join(TMP, 'texts');
    copyKit(ROOT, TX);
    const runTx = (script, args) => runIn(TX, script, args);
    const TEXTS = path.join(TX, 'src', 'content', 'texts.js'), drop = {};
    Object.keys(table.load(TEXTS).entries).forEach(k => { drop[k] = null; });
    table.update(TEXTS, drop);
    const K = kit.loadKind(TX, 'texts'), CT = course(TX), units = CT.RAW.units;

    /* Split : chaque unité sans texte, deux par lot, dans l'ordre du cours. */
    const LOTS = [];
    for (let i = 0; i < units.length; i += 2) LOTS.push('units-' + (i + 1) + '-' + Math.min(i + 2, units.length) + ' ' + Math.min(2, units.length - i));
    const HELD = path.join(TX, 'held', 'texts');
    same(runTx('split.js', [TX, HELD]), { code: 0, lines: LOTS }, 'Split coupe les ' + units.length + ' unités, deux par lot');
    const first = rowsOf(HELD, 'units-1-2')[0] || {}, u0 = units[0];
    const index = new Map(units.map((u, i) => [u.id, i])), line = x => [x.nl, x.id, CT.NL.gloss.of(x, 'en'), CT.NL.gloss.of(x, 'fr'), x.be || ''].join('\t');
    same(Object.assign({}, first, { taught: null, later: null }), {
      id: u0.id, stamp: kit.stamp(K, K.sourceOf(CT, u0.id), CT.NL), copies: [], unit: 1, name: { fr: u0.name.fr, en: u0.name.en },
      nlName: u0.nlName, blurb: u0.blurb, words: { min: 40, max: 150, outside: 5 }, taught: null, later: null
    }, 'une ligne d\'entrée : l\'unité, son nom, son thème, ses bornes');
    same([first.taught, first.later], [CT.sources.filter(x => x.unit === u0.id).map(line), CT.sources.filter(x => x.unit !== u0.id).map(line)],
      'taught tient les éléments de l\'unité 1, later tous les autres, « néerlandais<TAB>id<TAB>anglais<TAB>français<TAB>flamand »');
    /* La forme flamande que le cours enseigne (D34) est sur sa ligne, au cinquième champ ; sans forme, le champ est vide. */
    const flem = CT.sources.find(x => x.be), plain = CT.sources.find(x => !x.be), all = first.taught.concat(first.later);
    ok(flem && all.indexOf([flem.nl, flem.id, CT.NL.gloss.of(flem, 'en'), CT.NL.gloss.of(flem, 'fr'), flem.be].join('\t')) >= 0,
      'la ligne d\'un élément à forme flamande ne la porte pas en cinquième champ : ' + (flem ? flem.id + ' « ' + flem.be + ' »' : 'aucun élément à forme flamande'));
    ok(plain && all.some(l => l.split('\t')[1] === plain.id && l.split('\t').length === 5 && l.split('\t')[4] === ''),
      'la ligne d\'un élément sans forme flamande n\'a pas de cinquième champ vide : ' + (plain && plain.id));
    const seventh = rowsOf(HELD, 'units-7-8')[0] || { words: {} };
    same([seventh.unit, seventh.words.min, seventh.taught.length + seventh.later.length],
      [7, 80, CT.sources.length], 'après l\'unité 6, 80 mots au moins ; taught et later couvrent le cours');
    ok(seventh.taught.every(l => index.get(CT.byId(l.split('\t')[1]).unit) <= 6), 'taught ne tient que les unités 1 à 7');

    /* Check : un texte de dix phrases passe ; une raison de test/lib/texts.js arrive par check.js. */
    const S1 = require('../lib/texts').sample(u0.id);
    const KD = path.join(TX, 'drafts', 'texts'), LOT = path.join(KD, 'units-1-2');
    same(runTx('split.js', [TX, KD, u0.id]), { code: 0, lines: ['units-1-2 1'] }, 'une unité nommée se coupe seule');
    const stamp = rowsOf(KD, 'units-1-2')[0].stamp;
    const TEXT = { id: u0.id, stamp, sentences: Array.from({ length: 10 }, () => S1) };
    put(LOT, 'draft.json', [Object.assign({}, TEXT, { sentences: TEXT.sentences.slice(1) })]);
    same(runTx('check.js', [LOT]), { code: 1, lines: ['ok input.json 1 rows', 'fail draft.json ' + u0.id + ': the text has 36 words: at least 40 in unit 1'] },
      'check.js nomme le texte trop court');
    put(LOT, 'draft.json', [TEXT]);
    same(runTx('texts-page.js', [TX, TX]), { code: 1, lines: ['fail texts ' + u0.id + ': unsettled, no review'] }, 'la page des textes refuse un texte non relu');
    put(LOT, 'review.json', [{ id: u0.id, verdict: 'keep' }]);
    const PAGE = runTx('texts-page.js', [TX, TX]);
    same(PAGE.lines.slice(0, 6).concat(PAGE.lines.length), ['# Texts', '1 texts: 1 taken, 0 dropped. Each in full, its Dutch with its tokens unfilled, then its English and its French, then the words outside its units.',
      '## Unit 1: ' + u0.name.en + ' · ' + u0.name.fr + ' (' + u0.id + ')', 'Taken. 40 words, 0 outside units 1 to 1.', '1. ' + S1.nl, '   - ' + S1.en, 34],
      'la page des textes montre le texte relu entier, sous son unité : dix phrases, chacune en trois lignes');
    same(runTx('check.js', [LOT]), { code: 0, lines: ['ok input.json 1 rows', 'ok draft.json 1 rows', 'ok review.json 1 keep, 0 dispute'] }, 'le texte fait à la main passe Check');

    /* Le plancher d'A2 (D50) : le Split donne 100 mots à l'unité 35 et 80 à l'unité 33 ; Check refuse un texte de
       90 mots à l'unité 35 et admet un texte de 85 mots à l'unité 34 (la même fonction que test/content.js). */
    const A2 = units.findIndex(u => u.level === 'A2'), u35 = units[A2], u34 = units[A2 - 1];
    same([rowsOf(HELD, 'units-33-34')[0].words.min, rowsOf(HELD, 'units-35-36')[0].words.min, rowsOf(HELD, 'units-55-56')[1].words.min], [80, 100, 100],
      'le Split donne 80 mots au moins à l\'unité 33, et 100 aux unités 35 et 56');
    const FD = path.join(TX, 'floor', 'texts');
    same(runTx('split.js', [TX, FD, u34.id, u35.id]), { code: 0, lines: ['units-33-34 1', 'units-35-36 1'] }, 'deux unités nommées, de chaque côté du plancher');
    const sized = (u, n) => {
      const wi = u.words.findIndex(x => !/[ -]/.test(x.nl)), w = u.words[wi], one = k => ({ nl: Array(k).fill(w.nl).join(' ') + '.', fr: Array(k).fill(w.fr || w.nl).join(' ') + '.', en: Array(k).fill(w.en).join(' ') + '.', words: Array(k).fill(u.id + ':w' + wi) });
      const t = Array.from({ length: Math.floor(n / 4) }, () => one(4));
      if (n % 4) t.push(one(n % 4));
      return t;
    };
    const drafted = (batch, u, n) => { put(path.join(FD, batch), 'draft.json', [{ id: u.id, stamp: rowsOf(FD, batch)[0].stamp, sentences: sized(u, n) }]); return runTx('check.js', [path.join(FD, batch)]); };
    same(drafted('units-35-36', u35, 90), { code: 1, lines: ['ok input.json 1 rows', 'fail draft.json ' + u35.id + ': the text has 90 words: at least 100 in unit 35'] }, 'Check refuse 90 mots à l\'unité 35');
    same(drafted('units-35-36', u35, 100), { code: 0, lines: ['ok input.json 1 rows', 'ok draft.json 1 rows'] }, 'Check admet 100 mots à l\'unité 35');
    same(drafted('units-33-34', u34, 85), { code: 0, lines: ['ok input.json 1 rows', 'ok draft.json 1 rows'] }, 'Check admet 85 mots à l\'unité 34');
    same(drafted('units-33-34', u34, 79), { code: 1, lines: ['ok input.json 1 rows', 'fail draft.json ' + u34.id + ': the text has 79 words: at least 80 in unit 34'] }, 'Check refuse 79 mots à l\'unité 34');
    /* Le néerlandais qu'un texte ajoute au cours : un mot de QUOTE_OK et un mot que la prose du cours écrit nu sont
       refusés à Check (test/lang.js 6d.3 et 6d.4), un autre mot nouveau passe. La phrase est la 26e, après 100 mots. */
    const added = w => {
      const t = sized(u35, 100), one = t[0].words[0], nl = t[0].nl.split(' ')[0];
      t.push({ nl: nl + ' ' + w + '.', fr: 'Un mot.', en: 'A word.', words: [one, { fr: 'mot', en: 'word' }] });
      put(path.join(FD, 'units-35-36'), 'draft.json', [{ id: u35.id, stamp: rowsOf(FD, 'units-35-36')[0].stamp, sentences: t }]);
      return runTx('check.js', [path.join(FD, 'units-35-36')]);
    };
    const refusedAt = why => ({ code: 1, lines: ['ok input.json 1 rows', 'fail draft.json ' + u35.id + ': ' + why] });
    same(added('merk'), refusedAt(QO('sentence 26')), 'Check refuse un texte qui écrit « merk », un mot de QUOTE_OK');
    same(added('service'), refusedAt(PROSE_BARE('sentence 26', 'service', bareAt(CT, 'service'))), 'Check refuse un texte qui écrit « service », que la prose du cours écrit nu');
    same(added('egel'), { code: 0, lines: ['ok input.json 1 rows', 'ok draft.json 1 rows'] }, 'Check admet un texte qui ajoute au cours un mot que rien n\'écrit nu');

    /* Les autres branches de la page : un mot d'une unité d'après et une glose propre (la liste « Outside its
       units », chacun une fois), la ligne « Unsure », l'en-tête d'un texte écarté. Chacune dans un espace de
       travail à elle, ses lots coupés pour l'unité 1. */
    const lotOf = name => {
      const ws = path.join(TX, name), dir = path.join(ws, 'drafts', 'texts');
      runTx('split.js', [TX, dir, u0.id]);
      return { ws, lot: path.join(dir, 'units-1-2') };
    };
    const S2 = { nl: 'Hallo, ik ben nul paddenstoel paddenstoel.', fr: 'Bonjour, je suis zéro champignon champignon.', en: 'Hello, I am zero mushroom mushroom.',
      words: [u0.id + ':w0', u0.id + ':p0', u0.id + ':p0', 'tijd:w0', { fr: 'champignon', en: 'mushroom' }, { fr: 'champignon', en: 'mushroom' }] };
    const OUT = lotOf('ws-outside');
    const TEXT2 = { id: u0.id, stamp, sentences: TEXT.sentences.slice(1).concat([S2]), unsure: 'paddenstoel is glossed here, not taught' };
    put(OUT.lot, 'draft.json', [TEXT2]);
    put(OUT.lot, 'review.json', [{ id: u0.id, verdict: 'keep' }]);
    const PAGE2 = runTx('texts-page.js', [TX, OUT.ws]);
    same(PAGE2.lines.slice(3, 5).concat(PAGE2.lines.slice(-3)), ['Taken. 42 words, 2 outside units 1 to 1.', 'Unsure: ' + TEXT2.unsure,
      'Outside its units:', '- `nul`: tijd:w0, unit 3, zero · zéro', '- `paddenstoel`: own gloss, mushroom · champignon'],
      'la page montre la ligne Unsure et, une fois chacun, les mots hors des unités : l\'élément d\'une unité d\'après avec son numéro, la glose propre');
    const DROP = lotOf('ws-drop');
    put(DROP.lot, 'draft.json', [TEXT]);
    put(DROP.lot, 'review.json', [{ id: u0.id, verdict: 'dispute: the text is thin' }]);
    put(DROP.lot, 'retry.json', [TEXT]);
    put(DROP.lot, 'retry-review.json', [{ id: u0.id, verdict: 'dispute: still thin' }]);
    put(DROP.lot, 'disputes.md', '## ' + u0.id + '\nSource: ' + u0.id + '\nRow: a text\nFirst reader: dispute\n');
    put(DROP.lot, 'rulings.json', [{ id: u0.id, ruling: 'drop', words: 'too thin', confirmed: true, date: '2026-12-01' }]);
    const PAGE3 = runTx('texts-page.js', [TX, DROP.ws]);
    same([PAGE3.lines[1].slice(0, 28), PAGE3.lines[3]], ['1 texts: 0 taken, 1 dropped.', 'Dropped, ruled drop on 2026-12-01: too thin. 40 words, 0 outside units 1 to 1.'],
      'la page montre l\'en-tête d\'un texte écarté : la décision, sa date et les mots du mainteneur');

    /* Merge écrit le texte sous l'id de l'unité ; relancé, les mêmes octets ; l'app le lit, ses jetons remplis. */
    const MERGED = { code: 0, lines: ['ok texts 1 taken, 0 dropped', 'ok texts.js 1 set, 0 removed'] };
    same(runTx('merge.js', [TX, KD]), MERGED, 'Merge prend le texte');
    const written = text(TEXTS);
    same(Object.keys(table.load(TEXTS).entries), [u0.id], 'texts.js tient le texte, sous l\'id de son unité');
    same(runTx('merge.js', [TX, KD]), MERGED, 'Merge se relance');
    same(text(TEXTS), written, 'relancé, Merge redonne les mêmes octets');
    const CM = course(TX), got = CM.NL.content.texts();
    same([got.length, got[0].unit, got[0].sentences.length, got[0].sentences[0].parts.filter(x => typeof x !== 'string').length], [1, u0.id, 10, 4],
      'l\'app lit le texte : une unité, dix phrases, quatre mots touchables par phrase');
    ok(got[0].sentences[0].nl.indexOf('{naam}') < 0, 'le jeton est rempli au chargement');

    /* Une unité nommée qui a son texte se recoupe avec lui (current) : Check tient le nouveau brouillon au
       même texte, mêmes phrases, mêmes nl, fr et en ; seuls les éléments nommés (words) changent (#161). */
    const RD = path.join(TX, 'redraft', 'texts'), RL = path.join(RD, 'units-1-2');
    same(runTx('split.js', [TX, RD, u0.id]), { code: 0, lines: ['units-1-2 1'] }, 'une unité nommée qui a son texte se recoupe');
    const back = rowsOf(RD, 'units-1-2')[0] || {};
    same(back.current, TEXT.sentences, 'sa ligne d\'entrée porte le texte du cours, tel que la table le tient (current)');
    const redraft = sentences => { put(RL, 'draft.json', [{ id: u0.id, stamp: back.stamp, sentences }]); return runTx('check.js', [RL]); };
    same(redraft(TEXT.sentences), { code: 0, lines: ['ok input.json 1 rows', 'ok draft.json 1 rows'] }, 'le même texte passe Check');
    const S1fr = Object.assign({}, S1, { fr: 'Salut, je suis {naam}.' });
    same(redraft(TEXT.sentences.slice(0, 2).concat([S1fr], TEXT.sentences.slice(3))),
      { code: 1, lines: ['ok input.json 1 rows', 'fail draft.json ' + u0.id + ': sentence 3: fr is « ' + S1fr.fr + ' », and the text has « ' + S1.fr + ' »: a redraft changes only words'] },
      'une traduction française changée ne passe pas : une reprise ne change que les mots');
    const S1nl = Object.assign({}, S1, { nl: 'Hallo, ik ben {naam}!' }), S1en = Object.assign({}, S1, { en: 'Hi, I am {naam}.' });
    same(redraft(TEXT.sentences.slice(0, 2).concat([S1nl], TEXT.sentences.slice(3))),
      { code: 1, lines: ['ok input.json 1 rows', 'fail draft.json ' + u0.id + ': sentence 3: nl is « ' + S1nl.nl + ' », and the text has « ' + S1.nl + ' »: a redraft changes only words'] },
      'une phrase néerlandaise changée ne passe pas');
    same(redraft(TEXT.sentences.slice(0, 2).concat([S1en], TEXT.sentences.slice(3))),
      { code: 1, lines: ['ok input.json 1 rows', 'fail draft.json ' + u0.id + ': sentence 3: en is « ' + S1en.en + ' », and the text has « ' + S1.en + ' »: a redraft changes only words'] },
      'une traduction anglaise changée ne passe pas');
    same(redraft(TEXT.sentences.concat([S1])),
      { code: 1, lines: ['ok input.json 1 rows', 'fail draft.json ' + u0.id + ': the text has 10 sentences, and the redraft 11: a redraft changes only words'] },
      'une phrase ajoutée ne passe pas');
    /* Les blancs (#213) : un texte dont le français a une espace simple devant « ! » se reprend avec l'espace
       insécable, et cela seul ; une lettre changée en plus, ou un nl changé, reste refusé ; et une espace simple
       devant « ! » dans la reprise est refusée par Check, comme par test/content.js. */
    { const NB = '\u00a0', plainFr = 'Bonjour, je suis {naam} !', nbFr = 'Bonjour, je suis {naam}' + NB + '!';
      const was = TEXT.sentences.map((s, k) => k === 2 ? Object.assign({}, S1, { fr: plainFr }) : s);
      put(RL, 'input.json', [Object.assign({}, back, { current: was })]);
      const swap = (k, patch) => TEXT.sentences.map((s, j) => j === k ? Object.assign({}, S1, patch) : s);
      same(redraft(swap(2, { fr: nbFr })), { code: 0, lines: ['ok input.json 1 rows', 'ok draft.json 1 rows'] },
        'une reprise dont le français ne change que par ses blancs passe Check');
      same(redraft(swap(2, { fr: 'Salut, je suis {naam}' + NB + '!' })),
        { code: 1, lines: ['ok input.json 1 rows', 'fail draft.json ' + u0.id + ': sentence 3: fr is « Salut, je suis {naam}' + NB + '! », and the text has « ' + plainFr + ' »: a redraft changes only words'] },
        'une lettre changée en plus des blancs ne passe pas');
      same(redraft(swap(2, { fr: nbFr, nl: 'Hallo, ik ben {naam}!' })),
        { code: 1, lines: ['ok input.json 1 rows', 'fail draft.json ' + u0.id + ': sentence 3: nl is « Hallo, ik ben {naam}! », and the text has « ' + S1.nl + ' »: a redraft changes only words'] },
        'un nl changé ne passe pas, même avec les blancs du français');
      same(redraft(swap(2, { fr: plainFr })),
        { code: 1, lines: ['ok input.json 1 rows', 'fail draft.json ' + u0.id + ': sentence 3: fr has a plain space before « ! »: write a no-break space (U+00A0)'] },
        'Check refuse une espace simple devant « ! »');
      put(RL, 'input.json', [back]); }
    /* Un texte corrigé depuis son Split : Merge refuse la ligne dont le cours ne tient plus ni current ni le texte corrigé, et
       n'écrit rien ; une seconde Merge de la même ligne ne change rien. */
    { const MV = path.join(TX, 'moved', 'texts'), MVL = path.join(MV, 'units-1-2');
      same(runTx('split.js', [TX, MV, u0.id]), { code: 0, lines: ['units-1-2 1'] }, "texts : un Split nommé de l'unité, pour une Merge qui viendra après une autre correction");
      put(MVL, 'draft.json', [{ id: u0.id, stamp: (rowsOf(MV, 'units-1-2')[0] || {}).stamp, sentences: TEXT.sentences }]);
      put(MVL, 'review.json', [{ id: u0.id, verdict: 'keep' }]);
      table.update(TEXTS, { [u0.id]: TEXT.sentences.map((s, k) => (k === 0 ? Object.assign({}, s, { en: s.en + ' (again)' }) : s)) });
      const textsMoved = text(TEXTS);
      same(runTx('merge.js', [TX, MV]), { code: 1, lines: ['fail texts -: ' + u0.id + ' holds a text in the course that is neither its current nor its corrected one: the course moved since Split'] },
        'texts : Merge refuse un texte corrigé autrement depuis Split');
      ok(text(TEXTS) === textsMoved, "texts : refusée, Merge n'a rien écrit");
      table.update(TEXTS, { [u0.id]: TEXT.sentences });
      const textsKept = text(TEXTS);
      same(runTx('merge.js', [TX, MV]).code, 0, 'texts : le texte que le cours tient comme son texte corrigé se fond');
      ok(text(TEXTS) === textsKept, 'texts : une Merge de la même ligne laisse texts.js octet pour octet');
      same(runTx('merge.js', [TX, MV]).code, 0, 'texts : une seconde Merge de la même ligne se fond encore');
      ok(text(TEXTS) === textsKept, 'texts : une seconde Merge de la même ligne ne change rien'); }
    /* refs arrive par check.js : dans l'unité 2, « ik » est enseigné par un élément d'un seul mot. */
    const u1 = units[1], R2 = path.join(TX, 'refs', 'texts');
    runTx('split.js', [TX, R2, u1.id]);
    const r2 = rowsOf(R2, 'units-1-2')[0] || {};
    put(path.join(R2, 'units-1-2'), 'draft.json', [{ id: u1.id, stamp: r2.stamp, sentences: TEXT.sentences }]);
    const REFS = runTx('check.js', [path.join(R2, 'units-1-2')]);
    ok(!('current' in r2) && REFS.code === 1 && REFS.lines.some(l => l.indexOf('fail draft.json ' + u1.id + ': sentence 1: « ik » is taught by ') === 0),
      'Check refuse une phrase nommée là où un élément d\'un seul mot enseigne le mot, et une unité sans texte n\'a pas de current : ' + JSON.stringify([r2.current, REFS]));
    /* Un second sens et une autre forme (#161), par check.js : « dat », enseigné à l'unité 13, porte sa propre glose ;
       un mot qui n'est pas une forme de celui qu'il nomme est refusé. */
    const S4 = Object.assign({}, S1, { words: [S1.words[0], u1.id + ':w0'].concat(S1.words.slice(2)) });
    const checked2 = last => { put(path.join(R2, 'units-1-2'), 'draft.json', [{ id: u1.id, stamp: r2.stamp, sentences: Array(9).fill(S4).concat([last]) }]); return runTx('check.js', [path.join(R2, 'units-1-2')]); };
    same(checked2({ nl: 'Hallo, ik ben {naam}, dat.', fr: 'Bonjour, je suis {naam}, cela.', en: 'Hello, I am {naam}, that.', words: S4.words.concat([{ fr: 'cela', en: 'that' }]) }),
      { code: 0, lines: ['ok input.json 1 rows', 'ok draft.json 1 rows'] }, 'Check admet « dat » avec sa propre glose');
    same(checked2(Object.assign({}, S4, { words: [u1.id + ':w0'].concat(S4.words.slice(1)) })),
      { code: 1, lines: ['ok input.json 1 rows', 'fail draft.json ' + u1.id + ': sentence 10: « Hallo » names ' + u1.id + ':w0 « ik » (unit 2), which it is no form of: name its item, or gloss it'] },
      'Check refuse un mot qui n\'est pas une forme de celui qu\'il nomme');
    /* La page des textes, sous un texte repris, nomme chaque mot dont l'élément a changé depuis le texte du cours,
       ou dit qu'aucun n'a changé : la porte lit les changements, pas les phrases qu'elle a déjà lues (#161). */
    const RW = lotOf('ws-redraft'), IK = u1.id + ':w0', P0 = S1.words[1];
    const S3 = Object.assign({}, S1, { words: [S1.words[0], IK].concat(S1.words.slice(2)) });
    put(RW.lot, 'review.json', [{ id: u0.id, verdict: 'keep' }]);
    put(RW.lot, 'draft.json', [{ id: u0.id, stamp: back.stamp, sentences: TEXT.sentences }]);
    ok(runTx('texts-page.js', [TX, RW.ws]).lines.indexOf('No word\'s item changed from the course\'s text.') >= 0,
      'la page dit d\'un texte repris tel quel qu\'aucun mot n\'a changé d\'élément');
    put(RW.lot, 'draft.json', [{ id: u0.id, stamp: back.stamp, sentences: TEXT.sentences.slice(0, 2).concat([S3], TEXT.sentences.slice(3)) }]);
    const MOVED = runTx('texts-page.js', [TX, RW.ws]).lines, at = MOVED.indexOf('Words whose item changed from the course\'s text:');
    same(at < 0 ? MOVED : MOVED.slice(at + 1, MOVED.indexOf('Outside its units:')),
      ['- sentence 3, `ik`: was ' + P0 + ' « ' + CM.byId(P0).nl + ' », now ' + IK + ' « ' + CM.byId(IK).nl + ' » (' +
        CM.NL.gloss.of(CM.byId(IK), 'en') + ' · ' + CM.NL.gloss.of(CM.byId(IK), 'fr') + ')'],
      'la page nomme, sous un texte repris, le mot dont l\'élément a changé : sa phrase, l\'ancien élément, le nouveau et son sens');
    /* Un texte du cours dont un mot porte sa propre glose, repris avec un élément : la page dit « its own gloss ». */
    const OWN = { en: 'hello', fr: 'salut' }, inp = JSON.parse(text(path.join(RW.lot, 'input.json')));
    inp[0].current = TEXT.sentences.slice(0, 2).concat([Object.assign({}, S1, { words: [OWN].concat(S1.words.slice(1)) })], TEXT.sentences.slice(3));
    put(RW.lot, 'input.json', inp);
    put(RW.lot, 'draft.json', [{ id: u0.id, stamp: back.stamp, sentences: TEXT.sentences }]);
    const OWNL = runTx('texts-page.js', [TX, RW.ws]).lines, at2 = OWNL.indexOf('Words whose item changed from the course\'s text:');
    same(at2 < 0 ? OWNL : OWNL.slice(at2 + 1),
      ['- sentence 3, `Hallo`: was its own gloss, now ' + S1.words[0] + ' « ' + CM.byId(S1.words[0]).nl + ' » (' +
        CM.NL.gloss.of(CM.byId(S1.words[0]), 'en') + ' · ' + CM.NL.gloss.of(CM.byId(S1.words[0]), 'fr') + ')'],
      'la page dit d\'un mot dont le texte du cours a une glose propre : « its own gloss », puis le nouvel élément et son sens');
    /* Les autres sens d'un changement : un mot qui perd son élément pour une glose propre ou pour rien (un jeton, un nom).
       Le texte du cours porte un élément ou une glose là où le brouillon met la glose ou null : la page ne fait que le dire. */
    const GL = { fr: 'champignon', en: 'mushroom' }, W2 = S2.words;
    const SJ = Object.assign({}, S1, { words: S1.words.slice(0, 3).concat([OWN]) });
    const SK = Object.assign({}, S2, { words: W2.slice(0, 4).concat(['tijd:w0', null]) });
    const mix = (a, b) => TEXT.sentences.slice(0, 2).concat([a, b], TEXT.sentences.slice(4));
    inp[0].current = mix(SJ, SK);
    put(RW.lot, 'input.json', inp);
    put(RW.lot, 'draft.json', [{ id: u0.id, stamp: back.stamp, sentences: mix(S1, S2) }]);
    const MIXL = runTx('texts-page.js', [TX, RW.ws]).lines, at3 = MIXL.indexOf("Words whose item changed from the course's text:");
    same(at3 < 0 ? MIXL : MIXL.slice(at3 + 1, MIXL.indexOf('Outside its units:')),
      ['- sentence 3, `{naam}`: was its own gloss, now no item',
        '- sentence 4, `paddenstoel`: was tijd:w0 « ' + CM.byId('tijd:w0').nl + ' », now its own gloss (' + GL.en + ' · ' + GL.fr + ')',
        '- sentence 4, `paddenstoel`: was no item, now its own gloss (' + GL.en + ' · ' + GL.fr + ')'],
      "la page dit d'un mot repris : « its own gloss » ou « no item » en sens inverse, et le sens de la glose nouvelle");
    /* Une glose propre, la même dans le texte du cours et dans sa reprise, n'a pas changé : la page compare les
       gloses par ce qu'elles disent, pas par l'objet qui les porte. */
    inp[0].current = mix(S1, S2);
    put(RW.lot, 'input.json', inp);
    ok(runTx('texts-page.js', [TX, RW.ws]).lines.indexOf('No word\'s item changed from the course\'s text.') >= 0,
      'la page dit d\'une glose propre, la même dans le texte du cours et dans sa reprise, qu\'elle a changé');
    same(runTx('split.js', [TX, path.join(TX, 'again', 'texts')]).lines.slice(0, 1), ['units-1-2 1'], 'Split ne recoupe pas une unité qui a son texte');
    same(runTx('split.js', [TX, path.join(TX, 'zq', 'texts'), 'zq']), { code: 1, lines: ['fail texts zq: not a row the kind\'s split cuts'] }, 'un id qui n\'est pas une unité ne se coupe pas');
    console.log('  genre texts    ' + units.length + ' unités en ' + LOTS.length + ' lots, un texte écrit, ' + got[0].sentences.length + ' phrases');
  }

  /* ==================================================== les genres d'explications */
  {
    /* tools/content/kinds/explanations-be.js et explanations.js, dans un dépôt à eux sous la
       copie, avec test/data (l'orthographe) et un extrait du Wiktionnaire d'une ligne. Trois
       sources de l'essai y sont fixées, quoi que le cours leur donne plus tard : « Ik ben
       Nederlands aan het leren. » et hallo gardent leur forme flamande, et « het gemeentehuis »
       n'en a pas. */
    const EX = path.join(TMP, 'explications');
    copyKit(ROOT, EX);
    beforeWords(EX);
    const X = require(path.join(EX, 'tools', 'content', 'lib', 'explain'));
    const runEx = (script, args) => runIn(EX, script, args);
    const LEREN = C.byId('overleven:p0').nl, HALLO = C.byId('overleven:w0').nl, HUIS = C.byId('thuis:w12').nl;
    const BE = path.join(EX, 'src', 'content', 'be.js'), fixed = {};
    fixed[LEREN] = 'Ik ben Nederlands aan het leren, hè.';
    fixed[HALLO] = 'hey, salut';
    fixed[HUIS] = null;
    table.update(BE, fixed);
    /* Le genre explanations ne coupe que les sources sans note : dans la copie, chaque source en a une
       (une note d'essai pour celles que le vrai cours laisse sans, les mots neufs d'une fusion récente),
       sauf « het gemeentehuis » et « Ik ben Nederlands aan het leren. », dont la note est ôtée, et « de brievenbus »,
       qui ne garde que sa note française ; jij perd ses leurres. */
    const notesFixed = {};
    C.sources.filter(s => !s.note).forEach(s => { notesFixed[s.nl] = { fr: 'Une note d’essai.', en: 'A trial note.' }; });
    notesFixed[HUIS] = null;
    notesFixed[LEREN] = null;
    notesFixed[C.byId('thuis:w11').nl] = { fr: 'Une note d’essai.' };
    table.update(path.join(EX, 'src', 'content', 'notes.js'), notesFixed);
    const JIJ = C.byId('ikengij:w1').nl, decoysFixed = {}; decoysFixed[JIJ] = null;
    table.update(path.join(EX, 'src', 'content', 'decoys.js'), decoysFixed);
    const EXTRACT = path.join(EX, '.cache', 'kaikki', 'belgian.tsv');
    fs.mkdirSync(path.dirname(EXTRACT), { recursive: true });
    fs.writeFileSync(EXTRACT, '# kaikki/nl.jsonl sha256 ' + cache.PINS['kaikki/nl.jsonl'].sha256 + '\ngemeentehuis\tnoun\tBelgium\t(essai)\n');
    const CE = course(EX), NLE = CE.NL;

    /* Les lots, par unités entières de 40 lignes au plus (une unité plus longue fait un lot à elle
       seule) : les mots, puis les phrases, de explanations-be, et les notes de explanations. */
    const mk = (u, n) => Array.from({ length: n }, (x, i) => ({ id: u + i, unit: u }));
    const sizes = r => r.map(b => b.batch + ' ' + b.rows.length);
    same([sizes(X.chunks('be-words', mk('a', 30).concat(mk('b', 15)))), sizes(X.chunks('be-words', mk('a', 20).concat(mk('b', 20), mk('c', 5)))),
      sizes(X.chunks('be-words', mk('a', 50).concat(mk('b', 3)))), sizes(X.chunks('be-phrases', mk('a', 3)))],
    [['be-words-1 30', 'be-words-2 15'], ['be-words-1 40', 'be-words-2 5'], ['be-words-1 50', 'be-words-2 3'], ['be-phrases 3']],
    'un lot tient 40 lignes au plus, sans couper une unité');
    const BED = path.join(EX, 'drafts', 'explanations-be'), RD = path.join(EX, 'drafts', 'explanations');
    const be = CE.sources.filter(s => X.flemish(s, NLE)), rest = CE.sources.filter(s => !X.flemish(s, NLE));
    same([be.length + rest.length, be.every(s => s.be && NLE.util.norm(s.be) !== NLE.util.norm(s.nl))], [CE.sources.length, true],
      'chaque source est d\'un genre, et explanations-be a celles dont la forme flamande n\'est pas le néerlandais');
    const beSplit = runEx('split.js', [EX, BED]);
    const ids = (dir, b) => (fs.existsSync(path.join(dir, b, 'input.json')) ? JSON.parse(text(path.join(dir, b, 'input.json'))).map(r => r.id) : null);
    same(beSplit, { code: 0, lines: ['be-words 1', 'be-phrases 1'] }, 'Split de explanations-be ne coupe que les sources qui doivent leurs leurres ou leur note');
    same([ids(BED, 'be-words'), ids(BED, 'be-phrases')], [['ikengij:w1'], ['overleven:p0']], 'jij, ses leurres ; « Ik ben Nederlands aan het leren. », sa note');
    const BEN = path.join(EX, 'nommes', 'explanations-be');
    same(runEx('split.js', [EX, BEN, 'overleven:w0', 'overleven:w7', 'ikengij:w1', 'overleven:p0']), { code: 0, lines: ['be-words 3', 'be-phrases 1'] },
      'nommée, une source de explanations-be qui ne doit rien est coupée aussi (#106)');
    /* Le genre explanations ne coupe que les sources sans note dans les deux langues (deux ici), et celles que Split nomme. */
    const unnoted = rest.filter(s => !s.note);
    same(unnoted.map(s => s.id), ['thuis:w12'], 'une seule source de explanations est sans note');
    same(runEx('split.js', [EX, RD]), { code: 0, lines: ['notes 2'] }, 'Split de explanations coupe des lots notes d\'unités entières, des seules sources sans note');
    same(ids(RD, 'notes'), ['thuis:w11', 'thuis:w12'], 'une note dans une seule langue est due : Split la coupe aussi');
    const RD2 = path.join(EX, 'nommes', 'explanations');
    same(runEx('split.js', [EX, RD2, 'overleven:w2', 'thuis:w12']), { code: 0, lines: ['notes 2'] },
      'nommée, une source qui a sa note est coupée aussi (#106)');
    const rowIn = (dir, id) => {
      const b = text(path.join(dir, 'split.txt')).split('\n').filter(Boolean).map(l => l.split(' ')[0])
        .find(x => JSON.parse(text(path.join(dir, x, 'input.json'))).some(r => r.id === id));
      return JSON.parse(text(path.join(dir, b, 'input.json'))).find(r => r.id === id);
    };
    const leren = CE.byId('overleven:p0'), huis = CE.byId('thuis:w12');
    same(rowIn(BED, 'overleven:p0'), {
      id: 'overleven:p0', stamp: kit.stamp(kit.loadKind(EX, 'explanations-be'), leren, NLE), copies: [],
      nl: LEREN, kind: 'phrase', unit: 'overleven', be: 'Ik ben Nederlands aan het leren, hè.', meaning: NLE.gloss.meaning(leren),
      note: leren.note || null, also: [], siblings: [], vlaams: true, right: 'Ik ben Nederlands aan het leren, hè.', labelled: null
    }, 'une ligne de explanations-be : la source, son sens, sa note, ses « on dit aussi », et la réponse de « Comment le dit-on ici ? »');
    same(rowIn(RD, 'thuis:w12'), {
      id: 'thuis:w12', stamp: kit.stamp(kit.loadKind(EX, 'explanations'), huis, NLE), copies: [],
      nl: HUIS, kind: 'word', unit: 'thuis', be: null, meaning: NLE.gloss.meaning(huis),
      note: huis.note || null, also: [], siblings: [], vlaams: false, right: null, labelled: ['noun (Belgium): (essai)']
    }, 'une ligne de explanations : sans forme flamande ni exercice, et les sens belges que l\'extrait donne au mot');
    same(rowIn(RD2, 'overleven:w2').siblings.map(s => s.nl), ['de dag'], 'les frères de sens d\'une source sont dans sa ligne');

    /* Check : la note, ses langues et ses citations. */
    const KB = require(path.join(EX, 'tools', 'content', 'kinds', 'explanations-be'));
    const KR = require(path.join(EX, 'tools', 'content', 'kinds', 'explanations'));
    const ctxB = { repo: EX, course: () => CE }, ctxR = { repo: EX, course: () => CE };
    /* Une ligne écrite : sa note, aucun « on dit aussi », et deux leurres quand « Comment le dit-on
       ici ? » pose la source. Les leurres sont des fautes d'apprenant, proches du néerlandais. */
    const DECOYS = { 'overleven:w0': ['hai', 'helo'], 'overleven:p0': ['Ik zijn Nederlands aan het leren, hè.', 'Ik ben Nederlands an het leren, hè.'] };
    const line = (id, note) => Object.assign({ id, note, also: [] }, DECOYS[id] ? { decoys: DECOYS[id] } : {});
    const why = (fr, en) => KB.check(line('overleven:p0', { fr, en }), rowIn(BED, 'overleven:p0'), ctxB);
    const GOOD = ['Le « hè » final cherche ton accord, comme « toch ».', 'The final “hè” asks you to agree, like “toch”.'];
    same(why(GOOD[0], GOOD[1]), [], 'une note juste passe');
    same(KR.check(line('thuis:w12', { fr: 'Où tu vas pour tout ce qui est administratif à {stad}.', en: 'Where you go for anything administrative in {stad}.' }),
      rowIn(RD, 'thuis:w12'), ctxR), [], 'un jeton {stad} n\'est pas du néerlandais nu');
    const shape = ['note is { "fr": …, "en": … }, each a text with no space at either end'];
    same([KB.check(line('overleven:p0', { fr: GOOD[0] }), rowIn(BED, 'overleven:p0'), ctxB), why(GOOD[0], null), why(' ' + GOOD[0], GOOD[1]),
      KB.check(line('overleven:p0', GOOD[0]), rowIn(BED, 'overleven:p0'), ctxB)], [shape, shape, shape, shape],
    'une note est une paire fr, en, deux textes sans blanc autour');
    const LONG = GOOD[0] + ' ' + 'x'.repeat(120);
    same(why(LONG, GOOD[1]), ['note.fr is ' + Array.from(LONG).length + ' characters: at most 160'], '160 caractères au plus');
    same(why('Le <b>final</b>.', 'The "final".'), ['note.fr holds <, a newline or a straight quote "', 'note.en holds <, a newline or a straight quote "'],
      'ni balise, ni retour à la ligne, ni guillemet droit');
    same(why(GOOD[0], 'The final « hè » asks you to agree, like “toch”.'), ['note.en quotes with “ ” only'], 'chaque langue a ses guillemets');
    same(why('Le « hè final cherche ton accord.', GOOD[1]), ['note.fr has a quote mark without its pair, a quote inside a quote, or an empty quote'],
      'un guillemet a sa paire');
    same(why('Un. Deux. Trois.', 'One. Two. Three.'), ['note.fr has 3 sentences: at most 2', 'note.en has 3 sentences: at most 2'], 'deux phrases au plus');
    same(why('Comme « hè. Toch. Ja. ».', 'Like “hè. Toch. Ja.”.'), [], 'la ponctuation d\'une citation ne fait pas de phrase');
    const NAAM = NLE.content.DEFAULTS.naam;
    same(why('Dis-le à ' + NAAM + '.', 'Say it to ' + NAAM + '.'), ['fr', 'en'].map(l => 'note.' + l + ' names « ' + NAAM + ' »: write {naam}'),
      'un nom par défaut s\'écrit en jeton');
    same(why(NLE.gloss.meaning(leren).fr, NLE.gloss.meaning(leren).en), ['note.fr only repeats the meaning', 'note.en only repeats the meaning'], 'une note ne redit pas le sens');
    same(why(GOOD[0], 'The final “hè” asks avec you to agree, like “toch”.'), ['note.en uses French words outside quotes: « avec »'], 'pas de français dans l\'anglais');
    same(why('Le « hè » final cherche ton accord, with « toch ».', GOOD[1]), ['note.fr uses English words outside quotes: « with »'], 'pas d\'anglais dans le français');
    same(why('Le « hè » final, 2 fois.', 'The final “hè”, three times.'), ['note.fr and note.en hold different digits or {…} tokens'], 'les mêmes chiffres et les mêmes jetons');
    same(why('Le « hè » final cherche ton accord.', 'The final “toch” asks you to agree.'),
      ['note.fr and note.en quote different Dutch: only en « toch »; only fr « hè »'], 'les deux langues citent le même néerlandais');
    same(why('Le « hè » final, comme « voilà ».', 'The final “hè”, like “voilà”.'),
      ['« voilà » is quoted, but « voilà » is not Dutch that OpenTaal, flemish.tsv or this row knows: quotes hold Dutch only, a translation goes in parentheses'],
      'une citation ne tient que du néerlandais');
    same(why('Ajoute hè à la fin.', 'Add hè at the end.'), ['« hè » is Dutch of the course, outside quotes in fr and in en: quote it, or say it another way'],
      'le néerlandais du cours se cite');
    same(why('Ajoute « hè » à la fin, comme hè.', 'Add “hè” at the end.'), [], 'un mot nu dans une seule langue passe : 6d.4 ne le voit pas');
    const kunde = r => r.filter(x => /^note\.(fr|en) quotes « kunde »/.test(x));
    same([kunde(why('À l’oral, « kunde » remplace « kunt u ».', 'Spoken, “kunde” replaces “kunt u”.')),
      kunde(why('« Kunde » est « kunt ge » contracté, pas « kunt u ».', '“Kunde” is “kunt ge” run together, not “kunt u”.'))],
    [['fr', 'en'].map(l => 'note.' + l + ' quotes « kunde » beside a « u » and not « kunt ge »: « kunde » is « kunt ge » run together, not « kunt u »'), []],
    'une note qui cite « kunde » et « kunt u » cite aussi « kunt ge », comme test/content.js le veut');
    /* La note : « hoe lang » (#128), l'apostrophe droite, un mot d'une lettre nu (6d.4, hors SHARED_OK). */
    const hoe = r => r.filter(x => /hoe lang/.test(x));
    same(hoe(why('« Hoe laat » demande l’heure, « hoe lang » la durée.', '“Hoe laat” asks the time, “hoe lang” the duration.')),
      [HOE('note.fr'), HOE('note.en')], 'une note n\'écrit pas « hoe lang »');
    same(why('Le « hè » final cherche l\'accord, comme « toch ».', GOOD[1]), ['note.fr writes a straight apostrophe « \' »: write « ’ », as notes.js does'],
      'une note écrit l\'apostrophe typographique');
    same(why('En Flandre, « ge » remplace u.', 'In Flanders, “ge” replaces u.').filter(x => /Dutch of the course/.test(x)),
      ['« u » is Dutch of the course, outside quotes in fr and in en: quote it, or say it another way'], 'un mot d\'une lettre nu se cite aussi');
    /* La note : un affixe cité avec son tiret. « ge- », le préfixe du participe passé, se cite (#178) ; un affixe
       dont l'orthographe ne connaît pas les lettres (« -teit ») est refusé. */
    same(why('Le participe passé n’a pas de « ge- ».', 'The past participle has no “ge-”.'), [], 'une note cite « ge- », le préfixe du participe passé (#178)');
    same(why('Le « hè » final, comme la fin « -teit ».', 'The final “hè”, like the ending “-teit”.'),
      ['« -teit » is quoted, but « teit » is not Dutch that OpenTaal, flemish.tsv or this row knows: quotes hold Dutch only, a translation goes in parentheses'],
      'un affixe dont les lettres ne sont pas une forme connue ne se cite pas');

    /* Check : les « on dit aussi » de chaque ligne, et les leurres d'une ligne que « Comment le
       dit-on ici ? » pose. hallo tient déjà dag, qui n'est pas de son sens : une forme que la source
       tient déjà reste. ja a une forme flamande, mais la première est le néerlandais : l'exercice
       ne le pose pas. */
    const HALLO_IN = rowIn(BEN, 'overleven:w0'), JA_IN = rowIn(BEN, 'overleven:w7');
    same([HALLO_IN.vlaams, HALLO_IN.right, HALLO_IN.also, JA_IN.vlaams], [true, 'hey', ['dag'], false],
      'hallo a l\'exercice, sa réponse hey, et un « on dit aussi » ; ja n\'a pas l\'exercice');
    const rule = (id, extra) => {
      const r = id === 'thuis:w12';
      return (r ? KR : KB).check(Object.assign(line(id, { fr: GOOD[0], en: GOOD[1] }), extra), rowIn(r ? RD : BEN, id), r ? ctxR : ctxB);
    };
    same(['overleven:w0', 'overleven:p0', 'overleven:w7', 'thuis:w12'].map(id => rule(id, {})), [[], [], [], []],
      'une ligne juste passe : sa note, ses « on dit aussi », et deux leurres quand l\'exercice la pose');
    const listOf = ['also is a list of Dutch forms, [] for none, each a text on one line with no space at either end'];
    same([rule('thuis:w12', { also: 'het stadhuis' }), rule('thuis:w12', { also: [' het stadhuis'] }), rule('thuis:w12', { also: [''] }), rule('thuis:w12', { also: [3] })],
      [listOf, listOf, listOf, listOf], 'also est une liste de formes');
    same(rule('overleven:w7', { also: ['ja', 'jaja', 'jawel, jazeker', 'oké / goed', 'oké; goed'] }), [
      'also « ja » is the Dutch itself',
      'also « jaja » is a Flemish form in be.js',
      'also « jawel, jazeker » holds more than one form: one form per entry',
      'also « oké / goed » holds more than one form: one form per entry',
      'also « oké; goed » holds more than one form: one form per entry'
    ], 'ni le néerlandais, ni une forme flamande, et une forme par entrée');
    same(rule('thuis:w12', { also: ['het stadhuis', 'het Stadhuis', 'raadhuis', 'het stadhuus'] }), [
      'also lists « het Stadhuis » twice',
      'also « raadhuis » drops the article of « het gemeentehuis »',
      'also « het stadhuus »: « stadhuus » is not Dutch that OpenTaal or flemish.tsv knows: leave it out, and say why in unsure if it is Flemish'
    ], 'une forme une fois, un nom garde son article, et l\'orthographe de test/content.js');
    same(rule('overleven:p0', { also: ['Ik leer Nederlands, hè.'] }).filter(r => /more than one form/.test(r)), [], 'une virgule est permise dans une phrase');
    const stad = { fr: 'Dit « stadhuus » is een vorm.', en: 'Say “stadhuus” here.' };
    const quoted = r => r.filter(x => /is quoted/.test(x));
    same([quoted(rule('thuis:w12', { also: ['het stadhuus'], note: stad })), quoted(rule('thuis:w12', { note: stad })).length],
      [[], 1], 'une note peut citer une forme que seul le « on dit aussi » de la ligne porte');
    same([rule('overleven:w0', { also: ['dag', 'goeiedag'] }), rule('overleven:w7', { also: ['dag'] })],
      [[], ['also « dag » is the Dutch of overleven:w2, which is not of the same sense: an answer to one is not right for the other']],
      'le néerlandais d\'un autre élément, seulement s\'il est du même sens ou si la source le tient déjà');
    const pair = ['decoys is two wrong answers to « Comment le dit-on ici ? », each a text on one line with no space at either end'];
    same([rule('overleven:w0', { decoys: undefined }), rule('overleven:w0', { decoys: ['hai'] }), rule('overleven:w0', { decoys: ['hai', 'helo', 'hoi'] }),
      rule('overleven:w0', { decoys: ['hai', ' helo'] })], [pair, pair, pair, pair], 'deux leurres quand l\'exercice pose la source');
    same(rule('overleven:w7', { decoys: ['jo', 'jaa'] }), ['decoys are for a row that « Comment le dit-on ici ? » asks (vlaams), and this one is not'],
      'pas de leurres sans l\'exercice');
    same(rule('overleven:w0', { decoys: ['hai', 'Hai'] }), ['decoys « hai » and « Hai » are one answer'], 'deux leurres distincts');
    same([rule('overleven:w0', { also: ['dag', 'hoi'], decoys: ['ja', 'hoi'] }), rule('overleven:p0', { decoys: [LEREN, 'Ik ben Nederlands an het leren, hè.'] })], [[
      'decoy « ja » is an answer the course accepts, for overleven:w7',
      'decoy « hoi » is an answer the course accepts, for overleven:w0'
    ], ['decoy « Ik ben Nederlands aan het leren. » is an answer the course accepts, for overleven:p0']],
    'un leurre n\'est une réponse juste pour aucun élément, ni pour sa source avec les « on dit aussi » que la ligne lui donne');
    same(rule('overleven:p0', { decoys: ['Ik zijn Nederlands aan het leren, hè', 'Nederlands ben ik aan het leren, hè.'] }), [
      'decoy « Ik zijn Nederlands aan het leren, hè » ends with no punctuation, and the answer with « . »',
      'decoy « Nederlands ben ik aan het leren, hè. » is further from the Dutch than the answer: 0.50, at least 0.76'
    ], 'un leurre finit comme la réponse, et reste une faute proche du néerlandais');
    same([rule('overleven:w0', { decoys: ['h', 'hallootje'] }), rule('overleven:p0', { decoys: [DECOYS['overleven:p0'][0], 'Ik leer het, hè.'] })], [[
      'decoy « hallootje » is 9 characters: 1 to 5, the length of the answer « hey » give or take 40% or two letters, whichever is more'
    ], [
      'decoy « Ik leer het, hè. » is 16 characters: 22 to 50, the length of the answer « Ik ben Nederlands aan het leren, hè. » give or take 40% or two letters, whichever is more',
      'decoy « Ik leer het, hè. » is further from the Dutch than the answer: 0.35, at least 0.76'
    ]], 'un leurre a la longueur de la réponse, à 40 % ou à deux lettres près');
    same([rule('ikengij:w1', { decoys: ['je', 'jou'] }), rule('ikengij:w1', { decoys: ['je', 'zqz'] })],
      [[], ['decoy « zqz » is further from the Dutch than the answer: 0.00, at least 0.33']],
      'une réponse de trois lettres a ses fautes : une forme courte du même pronom passe, un mot sans rapport non');
    const HEET = NLE.content.fill(CE.byId('ikengij:p0').nl), six = r => r.filter(x => /test\/lang\.js 6d/.test(x));
    same(rule('overleven:p0', { decoys: [HEET, DECOYS['overleven:p0'][1]] }).filter(x => /accepts/.test(x)),
      ['decoy « ' + HEET + ' » is an answer the course accepts, for ikengij:p0'], 'un leurre n\'est pas la réponse d\'un élément aux jetons remplis');
    same(rule('overleven:w0', { decoys: ['he\'y', 'hai'] }).filter(x => /apostrophe/.test(x)),
      ['decoy « he\'y » writes a straight apostrophe « \' »: write « ’ », as the answer does: « ’t », « da’s »'], 'un leurre écrit l\'apostrophe typographique');
    same([six(rule('overleven:w0', { decoys: ['zeldzaam', 'hai'] })), six(rule('thuis:w12', { also: ['conversation'] }))], [
      ['decoy « zeldzaam »: « zeldzaam » would become Dutch of the course, and test/lang.js 6d.3 then refuses its QUOTE_OK exception (test/lib/quoted.js)'],
      ['also « conversation »: « conversation » would become Dutch of the course, and units[0].blurb writes it bare in French and in English (test/lang.js 6d.4)']
    ], 'un leurre ou un « on dit aussi » ne fait pas du néerlandais du cours un mot que test/lang.js refuserait alors');
    /* « hoe lang » ; un « on dit aussi » qui est le leurre d'un autre élément ; un leurre à jeton, lu rempli (g-present). */
    const DUUR = 'Hoe lang ben ik aan het leren, hè.', HEI = NLE.content.byDutch.decoys[HALLO][0];
    same([hoe(rule('overleven:p0', { decoys: [DUUR, DECOYS['overleven:p0'][1]] })), hoe(rule('overleven:p0', { also: [DUUR] }))],
      [[HOE('decoy « ' + DUUR + ' »')], [HOE('also « ' + DUUR + ' »')]], 'ni un leurre ni un « on dit aussi » n\'écrit « hoe lang »');
    same(rule('overleven:w7', { also: [HEI] }).filter(x => /decoy of/.test(x)),
      ['also « ' + HEI + ' » is a decoy of overleven:w0 in decoys.js: the suite refuses a decoy the course accepts'], 'un « on dit aussi » n\'est le leurre d\'aucun élément');
    same(rule('overleven:p0', { decoys: ['Ik werk bij {bedrijf}.', DECOYS['overleven:p0'][1]] }).filter(x => /accepts/.test(x)),
      ['decoy « Ik werk bij {bedrijf}. » is an answer the course accepts, for ikengij:p4, g-present'], 'un leurre écrit avec un jeton se lit rempli, comme la page le montre');
    const N = { fr: GOOD[0], en: GOOD[1] };
    same([KB.readWhole(line('overleven:w0', N), HALLO_IN), KB.readWhole(Object.assign(line('overleven:w0', N), { also: ['dag'] }), HALLO_IN),
      KB.readWhole(Object.assign(line('overleven:w0', N), { also: ['dag', 'hoi'] }), HALLO_IN)], ['', '', 'new also'],
    'le relecteur lit en entier la ligne qui ajoute un « on dit aussi »');
    same(['explanations-be', 'explanations'].map(k => { const K = kit.loadKind(EX, k); return [K.fields, K.optional, K.tables]; }),
      [[['note', 'also'], ['decoys'], ['notes', 'also', 'decoys']], [['note', 'also'], [], ['notes', 'also']]],
      'chaque ligne porte sa note et ses « on dit aussi », et une ligne de explanations-be ses leurres');
    same([KB.merge(line('overleven:w7', N)), KB.merge(line('overleven:w0', N)), KR.merge(Object.assign(line('thuis:w12', N), { also: ['het stadhuis'] }))],
      [{ notes: N, also: null, decoys: null }, { notes: N, also: null, decoys: DECOYS['overleven:w0'] }, { notes: N, also: ['het stadhuis'] }],
      'Merge écrit la note, les « on dit aussi » et les leurres ; une liste vide ou pas de leurres ôtent la clé');

    /* De bout en bout, sur deux sources : be.js ne garde que les deux formes flamandes fixées,
       puis Split, chaque lot rédigé et relu, check.js, Merge, et Merge relancée. */
    const gone = {};
    Object.keys(table.load(BE).entries).forEach(k => { if (k !== LEREN && k !== HALLO) gone[k] = null; });
    table.update(BE, gone);
    const E2E = path.join(EX, 'bout-en-bout', 'explanations-be');
    same(runEx('split.js', [EX, E2E, 'overleven:w0', 'overleven:p0']), { code: 0, lines: ['be-words 1', 'be-phrases 1'] }, 'Split de explanations-be, nommées, coupe les deux sources gardées');
    const NOTE = { fr: 'Une note d’essai sur cette source.', en: 'A trial note on this source.' };
    const batches = ['be-words', 'be-phrases'];
    batches.forEach(b => {
      const dir = path.join(E2E, b), inp = JSON.parse(text(path.join(dir, 'input.json')));
      put(dir, 'draft.json', inp.map(r => Object.assign(line(r.id, r.id === 'overleven:p0' ? { fr: GOOD[0], en: GOOD[1] } : NOTE), { stamp: r.stamp, also: r.also })));
      put(dir, 'review.json', inp.map(r => ({ id: r.id, verdict: 'keep' })));
    });
    const PHR = path.join(E2E, 'be-phrases');
    const draft = text(path.join(PHR, 'draft.json'));
    put(PHR, 'draft.json', draft.replace('“toch”', '“hein”'));
    same(runEx('check.js', [PHR]).lines.filter(l => /^fail /.test(l)), [
      'fail draft.json overleven:p0: note.fr and note.en quote different Dutch: only en « hein »; only fr « toch »',
      'fail review.json -: draft.json missing or failing'
    ], 'check.js dit les raisons du genre');
    put(PHR, 'draft.json', draft);
    same(runEx('check.js', [PHR]).code, 0, 'le lot rédigé et relu passe');
    const NOTES = path.join(EX, 'src', 'content', 'notes.js');
    /* Les tables tiennent déjà ce que les genres ont fusionné avant : Merge n'en change que les clés
       de ses deux sources. */
    const keys = f => Object.keys(table.load(path.join(EX, 'src', 'content', f)).entries).sort();
    const was = { also: keys('also.js'), decoys: keys('decoys.js') };
    same(runEx('merge.js', [EX, E2E]), { code: 0, lines: ['ok explanations-be 2 taken, 0 dropped', 'ok notes.js 2 set, 0 removed',
      'ok also.js 1 set, ' + (was.also.indexOf(LEREN) >= 0 ? 1 : 0) + ' removed', 'ok decoys.js 2 set, 0 removed'] },
    'Merge écrit chaque note dans notes.js, les « on dit aussi » dans also.js et les leurres dans decoys.js');
    const notes = table.load(NOTES).entries, also = table.load(path.join(EX, 'src', 'content', 'also.js')).entries;
    const decoys = table.load(path.join(EX, 'src', 'content', 'decoys.js')).entries;
    same([notes[LEREN], notes[HALLO]], [{ fr: GOOD[0], en: GOOD[1] }, NOTE], 'notes.js tient chaque note sous le néerlandais de sa source');
    same([also[HALLO], also[LEREN], keys('also.js')], [['dag'], undefined, Array.from(new Set(was.also.concat(HALLO))).filter(k => k !== LEREN).sort()],
      'also.js tient les « on dit aussi » de hallo, rien pour une liste vide, et ses autres clés');
    same([decoys[LEREN], decoys[HALLO], keys('decoys.js')], [DECOYS['overleven:p0'], DECOYS['overleven:w0'], Array.from(new Set(was.decoys.concat(LEREN, HALLO))).sort()],
      'decoys.js tient les deux leurres de chaque source, et ses autres clés');
    const notesAfter = text(NOTES), again = runEx('merge.js', [EX, E2E]), CA = course(EX);
    same(again, { code: 1, lines: ['overleven:w0', 'overleven:p0'].map(id => 'fail explanations-be ' + id + ': stale, stamped ' + rowIn(E2E, id).stamp +
      ' at Split, the source now stamps ' + kit.stamp(kit.loadKind(EX, 'explanations-be'), CA.byId(id), CA.NL)) },
    'le tampon couvre la note : relancée après un succès, Merge refuse comme périmée chaque ligne dont elle a écrit la note');
    ok(text(NOTES) === notesAfter, 'refusée, Merge n\'écrit rien');
    /* Les leurres et les « on dit aussi » s'écrivent à l'écran en néerlandais, sans passer par la table
       de texte : test/lang.js (3a) les lit comme le néerlandais du cours, que dutchWords donne. */
    const { dutchWords } = require(path.join(EX, 'test', 'lib', 'dutch'));
    CA.NL.content.byDutch.also[HALLO] = ['dag', 'hoezee'];
    same(['hai', 'helo', 'an', 'hoezee'].filter(w => !dutchWords(CA.NL).has(w)), [], 'les mots des leurres et des « on dit aussi » sont du néerlandais du cours');
    const hallo = CE.byId('overleven:w0'), ja = CE.byId('overleven:w7');
    same([X.owes(hallo, NLE), X.owes(Object.assign({}, hallo, { decoys: undefined }), NLE), X.owes(Object.assign({}, hallo, { note: { fr: hallo.note.fr } }), NLE), X.owes(Object.assign({}, ja, { decoys: undefined }), NLE)], [false, true, true, false],
      'une source doit ses leurres quand l\'exercice la pose sans eux, et sa note quand elle ne se lit pas dans les deux langues');
    console.log('  explanations   ' + beSplit.lines.length + ' + 1 lots, ' + (be.filter(s => X.owes(s, NLE)).length) + ' + ' + ids(RD, 'notes').length + ' lignes dues sur ' + be.length + ' + ' + rest.length + ' ; la note et ses citations, les « on dit aussi », les leurres ; Merge');
  }

  /* ==================================================== le genre words */
  {
    /* tools/content/kinds/words.js dans un dépôt à lui sous la copie, avec test/data (l'orthographe et
       de / het) et un extrait des sens du Wiktionnaire fait ici, de quelques lignes, sous la vraie
       épingle. Sa source est une unité à venir : le cours de la copie n'en a aucune, et Split coupe
       les 22. check.js lit le dépôt qui le contient : les outils se lancent depuis celui-ci. */
    const { oneLine } = require('../lib/text');
    /* Chaque lexique est chargé par la page (SRC de build.sh) et par test/smoke.js, qui a sa propre liste : un
       lexique oublié de l'une d'elles reste vert tant qu'il est vide. */
    const lexica = [...new Set(fs.readdirSync(path.join(ROOT, 'src', 'content')).filter(f => /^lexicon\..*\.js$/.test(f)).concat('lexicon.a1c.js'))];
    same(lexica.filter(f => text(path.join(ROOT, 'test', 'smoke.js')).indexOf('\'src/content/' + f + '\'') < 0), [], 'la liste de test/smoke.js nomme chaque lexique de src/content');
    same(lexica.filter(f => text(path.join(ROOT, 'build.sh')).split(/\r?\n/).indexOf('src/content/' + f) < 0), [], 'le SRC de build.sh nomme chaque lexique de src/content');
    const WD = path.join(TMP, 'mots');
    copyKit(ROOT, WD);
    beforeWords(WD);
    const runWd = (script, args) => runIn(WD, script, args);
    const SENSES = path.join(WD, '.cache', 'kaikki', 'senses.tsv');
    fs.mkdirSync(path.dirname(SENSES), { recursive: true });
    fs.writeFileSync(SENSES, '# kaikki/nl.jsonl sha256 ' + cache.PINS['kaikki/nl.jsonl'].sha256 + '\n' + [
      'België\tname\thet\tBelgium', 'douche\tnoun\tde\tshower', 'evengoed\tadv\t\tall the same | anyway | still', 'januari\tnoun\t\tJanuary', 'kunnen\tverb\t\tto be able', 'kruk\tnoun\tde\tstool',
      'tafel\tnoun\tde\ttable', 'toch\tadv\t\tstill | anyway', 'waarom\tadv\t\twhy', 'wie\tpron\t\twho'
    ].join('\n') + '\n');
    const K = require(path.join(WD, 'tools', 'content', 'kinds', 'words'));
    const LEX = path.join(WD, 'src', 'content', 'lexicon.a1c.js'), IDS = path.join(WD, 'test', 'data', 'ids.tsv');
    const CW = course(WD), NLW = CW.NL;

    /* L'en-tête de chaque fichier que Merge écrit entier : celui du dépôt est celui que le genre écrirait. Merge
       récrit le fichier depuis HEADER, sans lire l'ancien : un en-tête changé d'un seul côté serait écrasé, ou
       écraserait l'autre, à la prochaine fusion, et aucune autre vérification ne le voit. */
    const headOf = lines => lines.slice(0, lines.indexOf('') >= 0 ? lines.indexOf('') : lines.length - 1).join('\n') + '\n';
    [['lexicon.a1c.js', K.fileLines([])], ['lexicon.a2.js', require(path.join(WD, 'tools', 'content', 'kinds', 'words-a2')).fileLines([])], ['grammar.a1c.js', require(path.join(WD, 'tools', 'content', 'kinds', 'grammar')).fileLines([])],
      ['grammar.a2.js', require(path.join(WD, 'tools', 'content', 'kinds', 'grammar-a2')).fileLines([])],
      ['scenarios.a1c.js', require(path.join(WD, 'tools', 'content', 'kinds', 'scenarios')).fileLines([])],
      ['scenarios.a2.js', require(path.join(WD, 'tools', 'content', 'kinds', 'scenarios-a2')).fileLines([])],
      ['phrases.a1c.js', require(path.join(WD, 'tools', 'content', 'kinds', 'phrases')).fileLines([])],
      ['phrases.a2.js', require(path.join(WD, 'tools', 'content', 'kinds', 'phrases-a2')).fileLines([])]].forEach(([file, empty]) => {
      const real = text(path.join(ROOT, 'src', 'content', file)).replace(/\r\n/g, '\n');
      ok(real.startsWith(headOf(empty)), 'l\'en-tête de src/content/' + file + ' est celui que son genre écrit (HEADER)');
    });

    /* Les 22 unités : leurs ids, leurs numéros, leurs cibles, chacune ses deux noms et ses deux présentations. */
    same([K.UNITS.length, K.UNITS.map(u => u.n).join(' '), K.UNITS.reduce((s, u) => s + u.target, 0), new Set(K.UNITS.map(u => u.id)).size],
      [22, Array.from({ length: 22 }, (x, k) => 13 + k).join(' '), 605, 22], '22 unités, numérotées de 13 à 34, 605 slots, chacune son id');
    ok(K.UNITS.every(u => ['fr', 'en'].every(l => oneLine(u.name[l]) && oneLine(u.blurb[l])) && oneLine(u.nlName) && u.icon && ['beide', 'leven', 'werk'].indexOf(u.track) >= 0 &&
      u.samples.length <= u.target && !CW.units.some(x => x.id === u.id)), 'chaque unité a ses noms, ses présentations, son icône, sa voie, au plus autant de témoins que de slots, et n\'est pas encore dans le cours');
    same(K.sourceOf(CW, 'wonen:s03'), Object.assign({}, K.UNITS[10], { nl: 'wonen', fr: 'Aménager la maison', en: 'Furnishing the house' }), 'la source d\'un slot est son unité, dont nl est l\'id, fr et en ses noms');
    ok(K.sourceOf(CW, 'zzz:s00') === undefined, 'un slot d\'une unité inconnue n\'a pas de source');

    /* Split : un lot par unité, autant de lignes que de slots ; une ligne porte son slot et son témoin. */
    const KW = path.join(WD, 'drafts', 'words');
    same(runWd('split.js', [WD, KW]), { code: 0, lines: K.UNITS.map(u => u.id + ' ' + u.target) }, 'Split coupe un lot par unité, une ligne par slot');
    const rowW = (dir, id) => JSON.parse(text(path.join(dir, id.split(':')[0], 'input.json'))).find(r => r.id === id);
    same(rowW(KW, 'wonen:s00'), { id: 'wonen:s00', stamp: kit.stamp(K, K.sourceOf(CW, 'wonen:s00'), NLW), copies: [], unit: 'wonen', n: 23, nlName: 'Het huis inrichten',
      name: { fr: 'Aménager la maison', en: 'Furnishing the house' }, target: 30, slot: 0, sample: 'de tafel' }, 'une ligne d\'entrée : son slot, son unité et le mot du mainteneur');
    same([rowW(KW, 'wonen:s29').sample, rowW(KW, 'wonen:s29').slot, rowW(KW, 'vragen:s09').sample], [null, 29, 'nu'], 'un slot sans témoin en a null');

    /* Check : chaque règle, sur une ligne juste et une ligne fausse. */
    const ctxW = { repo: WD, course: () => CW };
    const TAFEL = { nl: 'de tafel', fr: 'la table', en: 'table', art: 'de', pos: 'noun', evidence: 'wiktionary:tafel' };
    const WIE = { nl: 'wie', fr: 'qui', en: 'who', art: null, pos: 'pron', evidence: 'wiktionary:wie' };
    const at = (id, row) => K.check(Object.assign({ id }, row), rowW(KW, id), ctxW);
    const wrong = (id, base, more) => at(id, Object.assign({}, base, more));
    same([at('wonen:s00', TAFEL), at('vragen:s00', WIE), at('wonen:s10', { nl: 'de douche', fr: 'la douche', en: 'shower', art: 'de', pos: 'noun', evidence: 'course' }),
      at('kalender:s00', { nl: 'januari', fr: 'janvier', en: 'January', art: null, pos: 'name', evidence: 'wiktionary:januari' })],
    [[], [], [], []], 'une ligne juste passe : un nom avec son article, un pronom, une preuve course, un nom sans article (name)');
    same(K.forMaintainer({ evidence: 'course' }) + '|' + K.forMaintainer(TAFEL), 'evidence course|', 'une preuve course va au mainteneur');
    same([wrong('wonen:s00', TAFEL, { nl: ' de tafel' }), wrong('wonen:s00', TAFEL, { fr: '' }), wrong('wonen:s00', TAFEL, { art: 'een' }), wrong('wonen:s00', TAFEL, { pos: 'nom' }),
      wrong('wonen:s00', TAFEL, { evidence: 'wiktionary' })], [
      ['nl is a text on one line with no space at either end'], ['fr is a text on one line with no space at either end'], ['art is de, het or null'],
      ['pos is one of noun, name, verb, adj, adv, pron, prep, conj, num, other'], ['evidence is wiktionary:<lemma> or course']
    ], 'la forme des six champs');
    same(wrong('wonen:s00', TAFEL, { nl: 'de taffel' }), ['« taffel » is not Dutch that OpenTaal or flemish.tsv knows: pick another word, or say in unsure why the course needs this one',
      '« taffel » is not in test/data/dehet.tsv, so test/dehet.js would refuse it after Merge: pick another word, or say in unsure why the course needs this one',
      'this slot writes the sample « de tafel », not « de taffel »', 'nl does not use the lemma « tafel »'], 'l\'orthographe, de / het, le témoin du slot, et le lemme que nl emploie');
    same([wrong('wonen:s00', TAFEL, { art: null }), wrong('wonen:s00', TAFEL, { nl: 'tafel' }), wrong('wonen:s00', TAFEL, { nl: 'het tafel', art: 'het' }),
      wrong('wonen:s10', { nl: 'de zqzq', fr: 'le zq', en: 'zq', art: 'de', pos: 'noun', evidence: 'course' }, {}).slice(1)], [
      ['a noun carries its article: art is de or het'], ['nl starts with its article « de »'], ['« het tafel »: test/data/dehet.tsv says « de »'],
      ['« zqzq » is not in test/data/dehet.tsv, so test/dehet.js would refuse it after Merge: pick another word, or say in unsure why the course needs this one']
    ], 'un nom porte son article, celui de dehet.tsv, et un nom que la table ignore est refusé');
    same([wrong('vragen:s00', WIE, { art: 'de' }), wrong('vragen:s00', WIE, { nl: 'de wie' })],
      [['art is null for a word that is not a noun'], ['a word that is not a noun carries no article: nl is « wie »']],
      'un mot qui n\'est pas un nom n\'a pas d\'article');
    const DAG = CW.byId('overleven:w2');
    same(wrong('vragen:s10', WIE, { nl: DAG.nl, fr: DAG.fr, en: DAG.en, pos: 'other', evidence: 'course' }),
      ['« ' + DAG.nl + ' » is already an item of the course, overleven:w2 « ' + DAG.nl + ' »: a new word never repeats an existing item\'s Dutch'], 'un mot que le cours a déjà est refusé');
    same([wrong('wonen:s00', TAFEL, { evidence: 'wiktionary:tafels' }), wrong('wonen:s00', TAFEL, { evidence: 'wiktionary:toch' }), wrong('vragen:s00', WIE, { pos: 'adv' })], [
      ['« tafels » is not an entry of the pinned Wiktionary extract (.cache/kaikki/senses.tsv): cite the lemma as the extract spells it, or evidence course'],
      ['« toch » is « adv » in the extract, not noun', 'nl does not use the lemma « toch »'], ['« wie » is « pron » in the extract, not adv']
    ], 'la preuve : un lemme de l\'extrait, de la même nature, que nl emploie');
    same([wrong('kunnen:s00', { nl: 'kunnen', fr: 'pouvoir', en: 'can', art: null, pos: 'verb', evidence: 'wiktionary:kunnen' }, {}),
      wrong('wonen:s00', TAFEL, { en: 'the table' }), wrong('wonen:s00', TAFEL, { fr: '2 tables' }), wrong('vragen:s10', WIE, { nl: 'hoezo', fr: 'bonjour', en: 'hi', evidence: 'course' })], [
      ['a verb\'s en starts with « to »'], ['a noun\'s en takes no article'], ['fr and en hold different digits or {…} tokens'],
      ['en shares a sense with overleven:w2 « dag » (hi / bye), which shares no French sense and no Dutch: give one of them another English, or the French they share']
    ], 'les gardes de test/content.js sur l\'anglais : « to », pas d\'article, mêmes chiffres, pas de sens anglais partagé sans le français');
    same([wrong('wonen:s00', TAFEL, { fr: 'l\'table' }), wrong('wonen:s00', TAFEL, { fr: 'la "table"' }), wrong('wonen:s00', TAFEL, { nl: 'de tafel"' }).filter(w => /^nl writes/.test(w)),
      at('wonen:s10', { nl: 'de douche', fr: 'l’eau de la douche', en: 'shower', art: 'de', pos: 'noun', evidence: 'course' })], [
      ['fr writes a straight apostrophe « \' » or quote « " »: write « ’ », and no straight quote'], ['fr writes a straight apostrophe « \' » or quote « " »: write « ’ », and no straight quote'],
      ['nl writes a straight apostrophe « \' » or quote « " »: write « ’ », and no straight quote'], []
    ], 'le français et le néerlandais écrivent l\'apostrophe typographique, et aucun guillemet droit');
    fs.renameSync(SENSES, SENSES + '.old');
    same(K.check(Object.assign({ id: 'wonen:s00' }, TAFEL), rowW(KW, 'wonen:s00'), { repo: WD, course: () => CW }), ['.cache/kaikki/senses.tsv is missing: run node tools/content/kaikki.js .'],
      'sans extrait, Check dit la commande à lancer');
    fs.renameSync(SENSES + '.old', SENSES);

    /* De bout en bout : quatre slots de deux unités, nommés à Split, rédigés et relus, check.js,
       Merge (refusée tant que deux slots écrivent le même mot), le lexique et ids.tsv récrits, Merge
       relancée à l'identique, et un second Split qui ne coupe plus ces unités. */
    const E2WS = path.join(WD, 'bout-en-bout'), E2W = path.join(E2WS, 'drafts', 'words');
    same(runWd('split.js', [WD, E2W, 'vragen:s00', 'vragen:s10', 'wonen:s00', 'wonen:s10']), { code: 0, lines: ['vragen 2', 'wonen 2'] }, 'Split nommé coupe quatre slots');
    const ROWS = {
      'vragen:s00': WIE,
      'vragen:s10': { nl: 'evengoed', fr: 'quand même', en: 'anyway', art: null, pos: 'adv', evidence: 'wiktionary:evengoed' },
      'wonen:s00': TAFEL,
      'wonen:s10': { nl: 'evengoed', fr: 'pourtant', en: 'still', art: null, pos: 'adv', evidence: 'wiktionary:evengoed' }
    };
    ['vragen', 'wonen'].forEach(b => {
      const dir = path.join(E2W, b), inp = JSON.parse(text(path.join(dir, 'input.json')));
      put(dir, 'draft.json', inp.map(r => Object.assign({ id: r.id, stamp: r.stamp }, ROWS[r.id])));
      if (b === 'wonen') {
        /* vragen est rédigé et relu, wonen rédigé seulement : sa ligne est comparée aux autres lignes du dossier. */
        const unreadW = runWd('check.js', [dir]);
        same([unreadW.code, unreadW.lines.filter(l => /one word, one slot/.test(l))], [1, ['fail draft.json wonen:s10: « evengoed » is already written by row vragen:s10: one word, one slot']],
          'une ligne pas encore relue est comparée aux lignes des autres lots : le mot écrit deux fois est refusé');
      }
      put(dir, 'review.json', inp.map(r => ({ id: r.id, verdict: 'keep' })));
      same(runWd('check.js', [dir]).code, 0, 'le lot ' + b + ', rédigé et relu, passe');
    });
    const lexBefore = text(LEX), idsBefore = text(IDS);
    same(runWd('merge.js', [WD, E2W]), { code: 1, lines: ['fail words -: wonen:s10 and vragen:s10 both write « evengoed »: one word, one slot'] }, 'Merge refuse deux slots qui écrivent le même mot');
    same([text(LEX), text(IDS)], [lexBefore, idsBefore], 'refusée, Merge n\'écrit rien');
    const slotOf = (id, nl, unit) => ({ id, row: { nl }, input: { unit } });
    throws(() => K.write([slotOf('vragen:s10', 'evengoed', 'vragen'), slotOf('vragen:s11', 'de douche', 'vragen'), slotOf('wonen:s10', 'evengoed', 'wonen'), slotOf('wonen:s11', 'de douche', 'wonen')], ctxW),
      /^wonen:s10 and vragen:s10 both write « evengoed »; wonen:s11 and vragen:s11 both write « de douche »: one word, one slot$/, 'Merge nomme chaque mot écrit deux fois, d\'un coup');
    const WONEN = path.join(E2W, 'wonen');
    put(WONEN, 'draft.json', JSON.parse(text(path.join(WONEN, 'draft.json'))).map(r => (r.id === 'wonen:s10' ? Object.assign(r, { nl: 'de douche', fr: 'la douche', en: 'shower', art: 'de', pos: 'noun', evidence: 'wiktionary:douche' }) : r)));
    same(runWd('merge.js', [WD, E2W]), { code: 0, lines: ['ok words 4 taken, 0 dropped', 'ok lexicon.a1c.js 4 words in 2 units', 'ok ids.tsv 4 added'] },
      'Merge écrit le lexique et ids.tsv, et le dit');
    const lexAfter = text(LEX), idsAfter = text(IDS);
    ok(lexAfter.indexOf('W(\'de tafel\', { fr: \'la table\', en: \'table\' }, \'de\')') > 0 && lexAfter.indexOf('W(\'wie\', { fr: \'qui\', en: \'who\' })') > 0 &&
      lexAfter.indexOf('id: \'vragen\', n: 13,') < lexAfter.indexOf('id: \'wonen\', n: 23,'), 'le lexique écrit chaque mot comme lexicon.a1b.js, les unités dans l\'ordre');
    same(text(IDS).slice(idsBefore.length).split(/\r?\n/).filter(Boolean), ['vragen:w0\twie', 'vragen:w1\tevengoed', 'wonen:w0\tde tafel', 'wonen:w1\tde douche'],
      'ids.tsv gagne une ligne par mot, numérotés sans trou dans l\'ordre des slots');
    const CM = course(WD);
    const unitM = id => CM.units.find(u => u.id === id);
    same([CM.units.length, unitM('wonen').words.map(w => w.nl), unitM('vragen').n, unitM('wonen').phrases, unitM('wonen').grammar],
      [14, ['de tafel', 'de douche'], 13, [], []], 'le cours relu a ses deux unités nouvelles, leurs mots, sans phrase ni grammaire');
    same([unitM('vragen').level, unitM('wonen').level], ['A1', 'A1'], 'les unités que le genre words fond sont de niveau A1');
    same(runWd('merge.js', [WD, E2W]), { code: 0, lines: ['ok words 4 taken, 0 dropped', 'ok lexicon.a1c.js 4 words in 2 units', 'ok ids.tsv 0 added'] },
      'relancée, Merge récrit le même lexique et n\'ajoute rien à ids.tsv');
    same([text(LEX), text(IDS)], [lexAfter, idsAfter], 'le lexique et ids.tsv sont les mêmes octet pour octet');
    /* Un mot déjà fondu n'est pas « le cours » : la relance ne compare l'anglais d'une ligne qu'au cours hors UNITS.
       « de tafel » écrit ici « who », que « wie » (vragen) a déjà fondu, sans français ni néerlandais en commun :
       Check ne l'a pas vu au premier Merge, la relance ne le refuse pas non plus. Sans son relecteur, la ligne n'est pas lue, et Check la compare
       aux autres lignes du dossier. */
    const WONEN0 = path.join(E2W, 'wonen'), draft0 = text(path.join(WONEN0, 'draft.json'));
    put(WONEN0, 'draft.json', JSON.parse(draft0).map(r => (r.id === 'wonen:s00' ? Object.assign(r, { en: 'who' }) : r)));
    same(runWd('merge.js', [WD, E2W]), { code: 0, lines: ['ok words 4 taken, 0 dropped', 'ok lexicon.a1c.js 4 words in 2 units', 'ok ids.tsv 0 added'] },
      'relancée, Merge ne prend pas ses propres mots fondus pour le cours dans la garde de l’anglais');
    fs.renameSync(path.join(WONEN0, 'review.json'), path.join(WONEN0, 'review.json.old'));
    const unreadS = runWd('check.js', [WONEN0]);
    same([unreadS.code, unreadS.lines.filter(l => /shares a sense with row/.test(l))], [1, ['fail draft.json wonen:s00: en shares a sense with row vragen:s00 « wie » (who), which shares no French sense and no Dutch: give one of them another English, or the French they share']],
      'sans son relecteur, une ligne qui écrit « who » est comparée aux autres lignes du dossier');
    fs.renameSync(path.join(WONEN0, 'review.json.old'), path.join(WONEN0, 'review.json'));
    put(WONEN0, 'draft.json', draft0);
    fs.writeFileSync(LEX, lexAfter);
    /* Un autre mot sous un id déjà épinglé : refusé avant toute écriture. */
    const wonenDraft = text(path.join(WONEN, 'draft.json'));
    put(WONEN, 'draft.json', JSON.parse(wonenDraft).map(r => (r.id === 'wonen:s10' ? Object.assign(r, { nl: 'de kruk', fr: 'le tabouret', en: 'stool', evidence: 'wiktionary:kruk' }) : r)));
    same(runWd('merge.js', [WD, E2W]), { code: 1, lines: ['fail words -: test/data/ids.tsv pins wonen:w1 to « de douche », and Merge writes « de kruk » there'] }, 'Merge refuse un autre mot sous un id épinglé');
    same([text(LEX), text(IDS)], [lexAfter, idsAfter], 'refusée pour un id épinglé, Merge n\'a rien écrit');
    put(WONEN, 'draft.json', wonenDraft);
    /* Ce que Merge refuse encore avant d'écrire : un mot que le cours a pris depuis Split, et une unité du
       lexique que plus aucune ligne prise n'écrit (il est récrit entier). */
    throws(() => K.write([slotOf('vragen:s00', DAG.nl, 'vragen')], ctxW), /^vragen:s00 « dag » is already an item of the course, overleven:w2: the course moved since Split$/,
      'Merge refuse une ligne qui redit un élément du cours');
    throws(() => K.write([slotOf('vragen:s00', 'wie', 'vragen')], { repo: WD, course: () => CM }), /^lexicon\.a1c\.js holds the unit wonen, and no taken row writes it: Merge rewrites the file whole$/,
      'Merge refuse de récrire un lexique dont une unité n\'a plus de ligne prise');
    /* Les fins de ligne du lexique et d'ids.tsv sont gardées, et une dernière ligne sans fin de ligne n'en colle pas deux. */
    const lf = s => s.replace(/\r\n/g, '\n'), crlf = s => lf(s).replace(/\n/g, '\r\n');
    fs.writeFileSync(LEX, crlf(lexAfter));
    fs.writeFileSync(IDS, crlf(lf(idsAfter).split('\n').filter(Boolean).slice(0, -1).join('\n')));
    same(runWd('merge.js', [WD, E2W]), { code: 0, lines: ['ok words 4 taken, 0 dropped', 'ok lexicon.a1c.js 4 words in 2 units', 'ok ids.tsv 1 added'] }, 'Merge relancée complète ids.tsv sans fin de ligne');
    same([text(LEX), text(IDS)], [crlf(lexAfter), crlf(idsAfter)], 'le lexique et ids.tsv gardent leurs fins de ligne \r\n, sans mélange');
    fs.writeFileSync(LEX, lexAfter);
    fs.writeFileSync(IDS, idsAfter);
    /* Ce que le mainteneur lit d'un slot : son unité, et le mot écrit (task 3 : un genre sans table). */
    const readingW = require(path.join(WD, 'tools', 'content', 'lib', 'reading'));
    same(readingW.every(WD, E2WS, 'words').lines.slice(2, 7), ['4 rows: 4 taken, 0 dropped.', '', '- `vragen` (vragen:s00) — Questions et petits mots · Questions and small words', '  - kept by the first reader',
      '  - row: {"nl":"wie","fr":"qui","en":"who","art":null,"pos":"pron","evidence":"wiktionary:wie"}'], 'l\'outil de lecture montre le mot d\'un slot, et son unité');
    same(readingW.list(WD, E2WS).lines.filter(l => /^ {2}- row: /.test(l)).length, 4, 'la liste du contrôle du contenu aussi');
    same(runWd('split.js', [WD, path.join(WD, 'apres', 'words')]), { code: 0, lines: K.UNITS.filter(u => u.id !== 'vragen' && u.id !== 'wonen').map(u => u.id + ' ' + u.target) },
      'un second Split ne coupe plus les unités fondues');
    console.log('  words          ' + K.UNITS.length + ' unités, ' + K.UNITS.reduce((s, u) => s + u.target, 0) + ' slots ; chaque règle, Merge de bout en bout, relancée, second Split');
  }

  /* ==================================================== le genre words-a2 */
  {
    /* tools/content/kinds/words-a2.js : les 22 unités A2 (35 à 56), faites par la même usine que le genre words
       (tools/content/lib/words.js). Le Split du genre words saute en silence une unité que le cours a déjà : un
       id d'unité A2 égal à celui d'une unité du cours ne couperait rien, d'où le test des ids. */
    const { oneLine } = require('../lib/text');
    const K1 = require(path.join(ROOT, 'tools', 'content', 'kinds', 'words')), K2 = require(path.join(ROOT, 'tools', 'content', 'kinds', 'words-a2'));
    const fixed = u => u.samples.concat(u.must || [], u.rules || []), U = C.NL.util;
    const own2 = new Set(K2.UNITS.map(u => u.id));
    same(Object.keys(K2).sort(), Object.keys(K1).sort(), 'les deux genres sortent de la même usine : mêmes noms exportés');
    same([K2.UNITS.length, K2.UNITS.map(u => u.n).join(' '), K2.UNITS.reduce((s, u) => s + u.target, 0), own2.size],
      [22, Array.from({ length: 22 }, (x, k) => 35 + k).join(' '), 637, 22], '22 unités A2, numérotées de 35 à 56, 637 slots, chacune son id');
    same([K2.UNITS.reduce((s, u) => s + u.samples.length + (u.must || []).length, 0), K2.UNITS.reduce((s, u) => s + (u.rules || []).length, 0), new Set([].concat(...K2.UNITS.map(fixed))).size],
      [573, 3, 576], '573 mots témoins ou des 1 000 plus fréquents, 3 mots de règle, 576 mots fixés distincts');
    same(K2.UNITS.filter(u => u.rules).map(u => u.n + ':' + u.rules.join()), ['45:ons', '47:duizend', '55:men'], 'les mots de règle : ons (45), duizend (47), men (55)');
    ok(K2.UNITS.every(u => ['fr', 'en'].every(l => oneLine(u.name[l]) && oneLine(u.blurb[l])) && oneLine(u.nlName) && u.icon && ['beide', 'leven', 'werk'].indexOf(u.track) >= 0 && fixed(u).length <= u.target),
      'chaque unité A2 a ses noms, ses présentations, son icône, sa voie, et au plus autant de mots fixés que de slots');
    same([K1.UNITS.filter(u => own2.has(u.id)).length, C.units.filter(u => own2.has(u.id) && !K2.UNITS.some(x => x.id === u.id && x.n === u.n)).length], [0, 0],
      'aucun id d\'unité A2 n\'est celui d\'une unité du cours ou du genre words : Split ne sauterait pas une unité A2 en silence');
    const course2 = new Set(C.sources.filter(s => !own2.has(s.unit)).map(s => (s.kind === 'word' ? U.norm(U.bare(s.nl)) : U.norm(s.nl))));
    same([].concat(...K2.UNITS.map(fixed)).filter(w => course2.has(U.norm(U.bare(w)))), [], 'aucun mot fixé d\'une unité A2 n\'est déjà un élément du cours');

    /* Split : sur le cours d'avant la tranche (les lexiques A1c et A2 vidés), 22 lots et 637 lignes ; le mot fixé d'un slot
       est le témoin, puis le mot des 1 000, puis le mot de règle ; au-delà, le slot est libre. Sur le cours du dépôt, le
       genre words, lui, ne coupe rien. */
    const WA = path.join(TMP, 'mots-a2');
    copyKit(ROOT, WA);
    beforeWords(WA);
    const runWa = (script, args) => runIn(WA, script, args);
    const DA = path.join(WA, 'drafts', 'words-a2'), sa = runWa('split.js', [WA, DA]);
    same(sa, { code: 0, lines: K2.UNITS.map(u => u.id + ' ' + u.target) }, 'Split words-a2 coupe un lot par unité A2, une ligne par slot');
    same(sa.lines.length + ' ' + sa.lines.reduce((s, l) => s + Number(l.split(' ')[1]), 0), '22 637', '22 lots, 637 lignes');
    const rowA = id => JSON.parse(text(path.join(DA, id.split(':')[0], 'input.json'))).find(r => r.id === id).sample;
    same(['woordjes:s00', 'woordjes:s25', 'gezond:s21', 'gezond:s22', 'gezond:s23', 'geld:s23', 'afval:s17'].map(rowA), ['deze', 'nodig', 'wakker', 'ons', null, 'duizend', 'men'],
      'un slot porte le témoin, puis le mot des 1 000, puis le mot de règle, puis rien');
    const REAL = path.join(TMP, 'cours-reel');
    copyKit(ROOT, REAL);
    same(runIn(REAL, 'split.js', [REAL, path.join(REAL, 'drafts', 'words')]), { code: 0, lines: [] }, 'sur le cours du dépôt, Split words ne coupe rien : les 22 unités A1 y sont');

    /* Merge de bout en bout, sur quatre mots à la main : deux unités A2, un extrait des sens fait ici sous la vraie
       épingle, Split nommé, rédigés, relus, Check, Merge. Il laisse WA fondu pour le cas qui suit. */
    const SA = path.join(WA, '.cache', 'kaikki', 'senses.tsv');
    fs.mkdirSync(path.dirname(SA), { recursive: true });
    fs.writeFileSync(SA, '# kaikki/nl.jsonl sha256 ' + cache.PINS['kaikki/nl.jsonl'].sha256 + '\n' + [
      'gewoon\tadj\t\tordinary', 'precies\tadv\t\texactly', 'gooien\tverb\t\tto throw', 'hangen\tverb\t\tto hang'
    ].join('\n') + '\n');
    const E2AS = path.join(WA, 'bout-en-bout'), E2A = path.join(E2AS, 'drafts', 'words-a2');
    same(runWa('split.js', [WA, E2A, 'woordjes:s08', 'woordjes:s09', 'gaanworden:s10', 'gaanworden:s12']), { code: 0, lines: ['woordjes 2', 'gaanworden 2'] }, 'Split nommé coupe quatre slots A2');
    const ROWA = {
      'woordjes:s08': { nl: 'gewoon', fr: 'simplement', en: 'simply', art: null, pos: 'adj', evidence: 'wiktionary:gewoon' },
      'woordjes:s09': { nl: 'precies', fr: 'précisément', en: 'exactly', art: null, pos: 'adv', evidence: 'wiktionary:precies' },
      'gaanworden:s10': { nl: 'gooien', fr: 'jeter', en: 'to throw', art: null, pos: 'verb', evidence: 'wiktionary:gooien' },
      'gaanworden:s12': { nl: 'hangen', fr: 'pendre', en: 'to hang', art: null, pos: 'verb', evidence: 'wiktionary:hangen' }
    };
    ['woordjes', 'gaanworden'].forEach(b => {
      const dir = path.join(E2A, b), inp = JSON.parse(text(path.join(dir, 'input.json')));
      put(dir, 'draft.json', inp.map(r => Object.assign({ id: r.id, stamp: r.stamp }, ROWA[r.id])));
      put(dir, 'review.json', inp.map(r => ({ id: r.id, verdict: 'keep' })));
      same(runWa('check.js', [dir]).code, 0, 'le lot A2 ' + b + ', rédigé et relu, passe');
    });
    const A1C = path.join(WA, 'src', 'content', 'lexicon.a1c.js'), A2F = path.join(WA, 'src', 'content', 'lexicon.a2.js'), IDA = path.join(WA, 'test', 'data', 'ids.tsv');
    const a1Before = text(A1C), idsBefore = text(IDA);
    same(runWa('merge.js', [WA, E2A]), { code: 0, lines: ['ok words-a2 4 taken, 0 dropped', 'ok lexicon.a2.js 4 words in 2 units', 'ok ids.tsv 4 added'] }, 'Merge words-a2 écrit lexicon.a2.js et ids.tsv, et le dit');
    const a2After = text(A2F), idsAfterA = text(IDA);
    same(text(A1C) === a1Before, true, 'lexicon.a1c.js est inchangé octet pour octet');
    ok(/level: 'A2'/.test(a2After) && !/level: 'A1'/.test(a2After), 'lexicon.a2.js écrit le niveau A2');
    same(idsAfterA.slice(idsBefore.length).split(/\r?\n/).filter(Boolean), ['woordjes:w0\tgewoon', 'woordjes:w1\tprecies', 'gaanworden:w0\tgooien', 'gaanworden:w1\thangen'],
      'ids.tsv gagne une ligne par mot A2, numérotés sans trou');
    const CA = course(WA);
    same([CA.units.length, CA.units.filter(u => u.n >= 35).map(u => u.n + ':' + u.words.map(w => w.nl).join()), CA.units.filter(u => u.n >= 35).map(u => u.level)],
      [14, ['35:gewoon,precies', '36:gooien,hangen'], ['A2', 'A2']], 'le cours relu a 14 unités, les deux A2 avec leurs mots, de niveau A2');
    same(runWa('merge.js', [WA, E2A]), { code: 0, lines: ['ok words-a2 4 taken, 0 dropped', 'ok lexicon.a2.js 4 words in 2 units', 'ok ids.tsv 0 added'] }, 'relancée, Merge words-a2 n\'ajoute rien à ids.tsv');
    same([text(A2F), text(IDA)], [a2After, idsAfterA], 'relancée, Merge récrit les mêmes octets');
    const WB = path.join(TMP, 'mots-a2-remplis');
    copyKit(WA, WB);
    same(course(WB).units.length, 14, 'une copie dont lexicon.a2.js est rempli a 14 unités : un cas qui en veut 14 casserait');
    beforeWords(WB);
    same([course(WB).units.length, text(path.join(WB, 'src', 'content', 'lexicon.a2.js')) === K2.fileLines([]).map(l => l + '\n').join(''), /^(woordjes|gaanworden):/m.test(text(path.join(WB, 'test', 'data', 'ids.tsv')))],
      [12, true, false], 'beforeWords vide lexicon.a2.js et ôte ses lignes de ids.tsv : le cours d\'avant la tranche, 12 unités');
    console.log('  words-a2       ' + K2.UNITS.length + ' unités, ' + K2.UNITS.reduce((s, u) => s + u.target, 0) + ' slots ; Split sur le cours d\'avant, Merge de bout en bout, relancée, fixtures vidées');
  }

  /* ==================================================== la correction d'un mot fondu */
  {
    /* tools/content/lib/words.js, pour ses deux genres : un mot fondu se corrige par une ligne rebâtie depuis le cours
       (D105, #130). Un Split nommé de son id du cours le coupe avec current, le mot tel que le cours le tient, dans le lot
       de son unité. Check garde son néerlandais, article compris, et compare son sens à tout le cours sauf lui. Merge
       récrit le lexique depuis le cours, la ligne corrigée à sa place, et laisse ids.tsv et flemish.tsv ; l'empreinte est
       celle de l'unité, et Merge refuse un mot que le cours n'écrit plus ni comme current ni comme la ligne corrigée.
       Une copie du dépôt dont le cours est le vrai, et un extrait des sens fait ici sous la vraie épingle. */
    const WC = path.join(TMP, 'corrections');
    copyKit(ROOT, WC);
    const runWc = (script, args) => runIn(WC, script, args);
    const SC = path.join(WC, '.cache', 'kaikki', 'senses.tsv');
    fs.mkdirSync(path.dirname(SC), { recursive: true });
    fs.writeFileSync(SC, '# kaikki/nl.jsonl sha256 ' + cache.PINS['kaikki/nl.jsonl'].sha256 + '\n' + ['duim\tnoun\tde\tthumb', 'tafel\tnoun\tde\ttable'].join('\n') + '\n');
    const CC = course(WC), ctxC = { repo: WC, course: () => CC };
    const lexC = f => path.join(WC, 'src', 'content', f), IDC = path.join(WC, 'test', 'data', 'ids.tsv'), FLC = path.join(WC, 'test', 'data', 'flemish.tsv');
    const idsC = text(IDC), flC = text(FLC);

    /* Pour chaque genre : un Split nommé de l'id du cours d'un mot fondu, un refus des ids qu'il ne coupe pas, la ligne
       inchangée fondue sans changer un octet, puis l'anglais corrigé, qui change une ligne du lexique et rien d'autre. */
    const correction = o => {
      const K = require(path.join(WC, 'tools', 'content', 'kinds', o.kind)), unit = o.id.split(':')[0], u = K.UNITS.find(x => x.id === unit);
      const dir = path.join(WC, 'drafts', o.kind), lot = path.join(dir, unit);
      same(runWc('split.js', [WC, dir, o.id]), { code: 0, lines: [unit + ' 1'] }, o.kind + ' : un Split nommé de ' + o.id + ', un mot fondu, coupe une ligne dans le lot de son unité');
      const inp = rowsOf(dir, unit), stampC = (inp[0] || {}).stamp;
      same(inp, [{ id: o.id, stamp: kit.stamp(K, K.sourceOf(CC, o.id), CC.NL), copies: [], unit, n: u.n, nlName: u.nlName, name: u.name, current: o.current }],
        o.kind + ' : la ligne porte son unité et current, « ' + o.current.nl + ' » tel que le cours le tient');
      same(runWc('split.js', [WC, path.join(WC, 'refus', o.kind), unit + ':w99', o.other]), { code: 1, lines: [unit + ':w99', o.other].map(x => 'fail ' + o.kind + ' ' + x + ': not a row the kind\'s split cuts') },
        o.kind + ' : un id qui n\'est pas un mot fondu du genre est refusé');
      const was = text(lexC(o.file)), otherWas = text(lexC(o.otherFile)), row = Object.assign({}, o.current, { pos: 'noun', evidence: o.evidence });
      draftC(lot, o.id, stampC, row);
      same(runWc('merge.js', [WC, dir]), { code: 0, lines: ['ok ' + o.kind + ' 1 taken, 0 dropped', 'ok ' + o.file + ' 1 words corrected, 0 changed'] }, o.kind + ' : la ligne inchangée se fond');
      same(text(lexC(o.file)) === was, true, o.kind + ' : fondue inchangée, la ligne laisse ' + o.file + ' octet pour octet');
      draftC(lot, o.id, stampC, Object.assign({}, row, { en: o.en }));
      same(runWc('merge.js', [WC, dir]), { code: 0, lines: ['ok ' + o.kind + ' 1 taken, 0 dropped', 'ok ' + o.file + ' 1 words corrected, 1 changed'] }, o.kind + ' : l\'anglais corrigé se fond');
      same(changedLines(was, text(lexC(o.file))), [o.line], o.kind + ' : ' + o.file + ' ne diffère que de la ligne du mot corrigé');
      same([text(lexC(o.otherFile)) === otherWas, text(IDC) === idsC, text(FLC) === flC], [true, true, true], o.kind + ' : ' + o.otherFile + ', ids.tsv et flemish.tsv ne changent pas');
      return { K, dir, inp, row };
    };

    const A2 = correction({ kind: 'words-a2', file: 'lexicon.a2.js', otherFile: 'lexicon.a1c.js', id: 'lichaam:w12', other: 'wonen:w0', evidence: 'wiktionary:duim',
      current: { nl: 'de duim', fr: 'le pouce', en: 'thumb', art: 'de' }, en: 'thumb (of the hand)', line: '      W(\'de duim\', { fr: \'le pouce\', en: \'thumb (of the hand)\' }, \'de\'),' });
    const A2F = lexC('lexicon.a2.js'), corrected = text(A2F);
    same(runWc('merge.js', [WC, A2.dir]), { code: 0, lines: ['ok words-a2 1 taken, 0 dropped', 'ok lexicon.a2.js 1 words corrected, 0 changed'] }, 'relancée, Merge de la correction ne change rien');
    same(text(A2F) === corrected, true, 'relancée, Merge laisse le lexique octet pour octet');

    /* Une autre correction du même mot, fondue depuis : le cours n'écrit plus ni current ni la ligne corrigée. */
    const D2 = path.join(WC, 'seconde', 'words-a2');
    same(runWc('split.js', [WC, D2, 'lichaam:w12']), { code: 0, lines: ['lichaam 1'] }, 'un second Split nommé coupe le mot corrigé');
    const in2 = rowsOf(D2, 'lichaam');
    same((in2[0] || {}).current, { nl: 'de duim', fr: 'le pouce', en: 'thumb (of the hand)', art: 'de' }, 'son current est le mot corrigé, tel que le cours le tient');
    draftC(path.join(D2, 'lichaam'), 'lichaam:w12', (in2[0] || {}).stamp, Object.assign({}, A2.row, { en: 'thumb (digit)' }));
    same(runWc('merge.js', [WC, D2]), { code: 0, lines: ['ok words-a2 1 taken, 0 dropped', 'ok lexicon.a2.js 1 words corrected, 1 changed'] }, 'la seconde correction se fond');
    const moved = text(A2F);
    same(runWc('merge.js', [WC, A2.dir]), { code: 1, lines: ['fail words-a2 -: lichaam:w12 is « de duim » { fr: \'le pouce\', en: \'thumb (digit)\' } in the course, neither its current nor its corrected row: the course moved since Split'] },
      'Merge refuse une correction dont le mot a été corrigé autrement depuis Split');
    same(text(A2F) === moved, true, 'refusée, Merge n\'a rien écrit');

    /* Un Split qui nomme deux fois le même mot ne le coupe qu'une fois. */
    same(runWc('split.js', [WC, path.join(WC, 'deux-fois', 'words-a2'), 'lichaam:w12', 'lichaam:w12']), { code: 0, lines: ['lichaam 1'] },
      'un Split qui nomme deux fois lichaam:w12 ne le coupe qu\'une fois');

    /* Une correction contestée deux fois, que le mainteneur écarte : Merge ne prend rien et n'écrit rien. */
    const D3 = path.join(WC, 'ecartee', 'words-a2'), L3 = path.join(D3, 'lichaam');
    same(runWc('split.js', [WC, D3, 'lichaam:w12']), { code: 0, lines: ['lichaam 1'] }, 'un Split nommé coupe la correction qui sera écartée');
    const row3 = Object.assign({ id: 'lichaam:w12', stamp: (rowsOf(D3, 'lichaam')[0] || {}).stamp }, A2.row);
    fs.mkdirSync(L3, { recursive: true });
    put(L3, 'draft.json', [row3]);
    put(L3, 'review.json', [{ id: 'lichaam:w12', verdict: 'dispute: the English is no clearer' }]);
    put(L3, 'retry.json', [row3]);
    put(L3, 'retry-review.json', [{ id: 'lichaam:w12', verdict: 'dispute: still no clearer' }]);
    put(L3, 'disputes.md', '## lichaam:w12\nSource: lichaam\nRow: de duim\nFirst reader: dispute\n');
    put(L3, 'rulings.json', [{ id: 'lichaam:w12', ruling: 'drop', words: 'the course keeps its word', confirmed: true, date: '2026-12-31' }]);
    same(runWc('merge.js', [WC, D3]), { code: 0, lines: ['ok words-a2 0 taken, 1 dropped', 'ok lexicon.a2.js unchanged: no row taken'] },
      'Merge d\'une correction écartée ne prend rien, sans refus');
    same(text(A2F) === moved, true, 'écartée, la correction laisse le lexique octet pour octet');

    /* Un mot que le cours n'a plus depuis Split (lexicon.a2.js vidé) : Merge refuse, et n'écrit rien. Une copie à elle. */
    const WN = path.join(TMP, 'corrections-sans-mot'), DN = path.join(WN, 'drafts', 'words-a2'), A2N = path.join(WN, 'src', 'content', 'lexicon.a2.js');
    copyKit(ROOT, WN);
    fs.cpSync(path.join(WC, '.cache'), path.join(WN, '.cache'), { recursive: true });
    same(runIn(WN, 'split.js', [WN, DN, 'lichaam:w12']), { code: 0, lines: ['lichaam 1'] }, 'un Split nommé coupe le mot que le cours va perdre');
    draftC(path.join(DN, 'lichaam'), 'lichaam:w12', (rowsOf(DN, 'lichaam')[0] || {}).stamp, Object.assign({}, A2.row, { en: 'thumb (of the hand)' }));
    beforeA2(WN);
    const emptied = text(A2N);
    same(runIn(WN, 'merge.js', [WN, DN]), { code: 1, lines: ['fail words-a2 -: lichaam:w12 is no longer a word of the course: the course moved since Split'] },
      'Merge refuse une correction dont le mot n\'est plus dans le cours');
    same(text(A2N) === emptied, true, 'refusée, Merge laisse lexicon.a2.js tel que vidé');

    /* Check d'une correction : le néerlandais et l'article restent ceux du cours ; le sens se compare à tout le cours sauf le
       mot lui-même, les mots du genre compris. */
    const VINGER = CC.sources.find(s => s.nl === 'de vinger') || {};
    const atC = more => A2.K.check(Object.assign({ id: 'lichaam:w12' }, A2.row, more), A2.inp[0] || {}, ctxC);
    same([atC({}), atC({ nl: 'de vinger' }), atC({ art: 'het' }), atC({ en: 'finger' })], [[],
      ['nl is « de vinger », and the course writes « de duim »: a correction keeps the Dutch'],
      ['art is « het », and the course writes « de »: a correction keeps the Dutch'],
      ['en shares a sense with ' + VINGER.id + ' « de vinger » (finger), which shares no French sense and no Dutch: give one of them another English, or the French they share']],
      'une correction passe telle quelle, garde son néerlandais et son article, et ne prend pas l\'anglais d\'un autre mot du lexique');
    throws(() => A2.K.write([{ id: 'lichaam:w12', row: A2.row, input: A2.inp[0] || {} }, { id: 'woordjes:s00', row: A2.row, input: { unit: 'woordjes', slot: 0 } }], ctxC),
      /^lichaam:w12 is a correction and woordjes:s00 a new word: a Merge takes corrections or new words, never both$/, 'Merge refuse des corrections mêlées à des mots nouveaux');

    correction({ kind: 'words', file: 'lexicon.a1c.js', otherFile: 'lexicon.a2.js', id: 'wonen:w0', other: 'lichaam:w12', evidence: 'wiktionary:tafel',
      current: { nl: 'de tafel', fr: 'la table', en: 'table', art: 'de' }, en: 'table (furniture)', line: '      W(\'de tafel\', { fr: \'la table\', en: \'table (furniture)\' }, \'de\'),' });
    console.log('  corrections    un mot de chaque lexique : Split nommé, nommé deux fois, refus, Merge inchangée, corrigée, relancée, écartée, refusée après une autre ou sans son mot');
  }

  /* ==================================================== la garde du lemme */
  {
    /* tools/content/lib/words.js : une unité par lemme (D45). Une ligne est lue contre les mots du cours tels qu'ils sont
       écrits (« enkel », « elk » et « de mens » passent, le cours enseignant « enkele », « elke » et « de mensen » ;
       « de klantendienst » passe), contre les lignes encore dans les mains de leur rédacteur (les lignes lues ne se
       comparent plus : elles ont passé le Check qui comptait), et un lieu libre contre les mots fixés de ses unités.
       Une copie du dépôt dont le cours est le vrai, lexicon.a2.js vidé, et un extrait des sens fait ici sous la vraie épingle. */
    const WL = path.join(TMP, 'mots-lemme');
    copyKit(ROOT, WL);
    beforeA2(WL);
    const SL = path.join(WL, '.cache', 'kaikki', 'senses.tsv');
    fs.mkdirSync(path.dirname(SL), { recursive: true });
    fs.writeFileSync(SL, '# kaikki/nl.jsonl sha256 ' + cache.PINS['kaikki/nl.jsonl'].sha256 + '\n' + [
      'bal\tnoun\tde\tball', 'ballen\tnoun\t\tplural of bal', 'ballen\tverb\t\tto clench', 'elk\tpron\t\teach', 'elke\tadj\t\tinflection of elk',
      'enkel\tadj\t\tsingle', 'enkele\tadj\t\tinflection of enkel', 'groot\tadj\t\tbig', 'grote\tadj\t\tinflection of groot', 'klant\tnoun\tde\tcustomer',
      'mens\tnoun\tde\tperson', 'mensen\tnoun\t\tplural of mens', 'mossel\tnoun\tde\tmussel', 'mosselen\tnoun\t\tplural of mossel',
      'stem\tnoun\tde\tvoice | vote', 'stemmen\tnoun\t\tplural of stem', 'stemmen\tverb\t\tto vote', 'tanken\tverb\t\tto refuel', 'bals\tnoun\t\tplural of bal'
    ].join('\n') + '\n');
    const KL = require(path.join(WL, 'tools', 'content', 'kinds', 'words-a2')), CL = course(WL);
    const ctxs = new Map();
    /* Un contexte par dossier : chacun lit OpenTaal une fois (94 000 formes). */
    const ctxFor = kindDir => {
      if (!ctxs.has(kindDir || '')) ctxs.set(kindDir || '', { repo: WL, course: () => CL, kindDir });
      return ctxs.get(kindDir || '');
    };
    const WORD = (nl, pos, art, lemma) => ({ nl: (art ? art + ' ' : '') + nl, fr: 'le ' + nl, en: nl + ' (en)', art: art || null, pos, evidence: 'wiktionary:' + lemma });
    const LEMMA = /one unit per lemma/;
    /* Check d'une ligne comme un lieu libre (sample null), les lignes que `re` retient. */
    const atL = (id, row, kindDir, re) => KL.check(Object.assign({ id, stamp: 'x' }, row), { id, sample: null }, ctxFor(kindDir)).filter(l => (re || LEMMA).test(l));
    /* Check d'une ligne dans le dossier kindDir, le lot b (ctx.batchDir) et le fichier file, les lignes « un mot, un lieu ». */
    const atR = (id, row, b, file) => {
      const c = ctxFor(RD);
      if (b) c.batchDir = path.join(RD, b);
      try { return KL.check(Object.assign({ id, stamp: 'x' }, row), { id, sample: null }, c, file).filter(l => /one word, one slot/.test(l)); } finally { delete c.batchDir; }
    };
    const fixedOf = u => u.samples.concat(u.must || [], u.rules || []);
    const GROOT = CL.sources.find(s => s.nl === 'groot');
    const BAL = WORD('bal', 'noun', 'de', 'bal'), BALLEN = WORD('ballen', 'noun', 'de', 'bal'), GROTE = WORD('grote', 'adj', null, 'groot');

    /* a, b, c : le cours se lit tel qu'il est écrit. */
    same(atL('geld:s24', GROTE), ['« grote » is a form of « groot », which ' + GROOT.id + ' « groot » already teaches: one unit per lemma'], 'une forme d\'un mot du cours est refusée, avec l\'élément qui l\'enseigne');
    same([atL('geld:s24', WORD('enkel', 'adj', null, 'enkel')), atL('geld:s24', WORD('elk', 'other', null, 'elk')), atL('geld:s24', WORD('mens', 'noun', 'de', 'mens'))], [[], [], []],
      'enkel, elk et de mens passent : le cours enseigne enkele, elke et de mensen, et se lit tel qu\'il est écrit');
    same(atL('geld:s24', WORD('klantendienst', 'noun', 'de', 'klant')), [], 'un composé passe : de klantendienst à côté de de klant');

    /* d, e : un lot pas encore relu est comparé aux lots du dossier ; une ligne lue ne l'est plus qu'au cours. */
    const DL = path.join(WL, 'drafts', 'words-a2');
    same(runIn(WL, 'split.js', [WL, DL, 'geld:s24', 'koken:s25', 'koken:s26']), { code: 0, lines: ['geld 1', 'koken 2'] }, 'Split nommé coupe trois lieux libres');
    const draftOf = (b, rows) => {
      const dir = path.join(DL, b);
      put(dir, 'draft.json', JSON.parse(text(path.join(dir, 'input.json'))).map(r => Object.assign({ id: r.id, stamp: r.stamp }, rows[r.id])));
      return dir;
    };
    const keepAll = dir => put(dir, 'review.json', JSON.parse(text(path.join(dir, 'draft.json'))).map(r => ({ id: r.id, verdict: 'keep' })));
    const gelD = draftOf('geld', { 'geld:s24': BAL }), kokD = draftOf('koken', { 'koken:s25': BALLEN, 'koken:s26': GROTE });
    keepAll(gelD);
    same(atL('geld:s24', BAL, DL), ['« de bal » is the lemma of « de ballen », which row koken:s25 already teaches: one unit per lemma'], 'un nom dont un lot voisin écrit le pluriel est refusé');
    const checkL = dir => runIn(WL, 'check.js', [dir]).lines.filter(l => LEMMA.test(l));
    const FORM_BAL = 'fail draft.json koken:s25: « de ballen » is a form of « bal », which row geld:s24 (« de bal ») already teaches: one unit per lemma';
    const FORM_GROOT = 'fail draft.json koken:s26: « grote » is a form of « groot », which ' + GROOT.id + ' « groot » already teaches: one unit per lemma';
    same(checkL(kokD), [FORM_BAL, FORM_GROOT], 'Check d\'un lot pas relu : la forme d\'un nom d\'un autre lot, et la forme d\'un mot du cours');
    keepAll(kokD);
    same(checkL(kokD), [FORM_GROOT], 'relu, le lot n\'est plus tenu qu\'au cours');

    /* f, g, h, i : les lignes que Merge prendrait aujourd'hui, de chaque lot du dossier ; le mot écrit deux fois ; le sens anglais. */
    const SR = path.join(WL, 'sibling-rows'), RD = path.join(WL, 'read-rows');
    const batchOf = (dir, b, files) => {
      fs.mkdirSync(path.join(dir, b), { recursive: true });
      Object.keys(files).forEach(f => put(path.join(dir, b), f, files[f]));
    };
    const rowOf = (id, w) => Object.assign({ id, stamp: 'x' }, w);
    batchOf(SR, 'a', { 'draft.json': [rowOf('a:s00', BAL), rowOf('a:s01', BALLEN)] });
    batchOf(SR, 'b', { 'draft.json': [rowOf('b:s00', BAL)], 'retry.json': [rowOf('b:s00', WORD('dag', 'noun', 'de', 'dag'))] });
    same(atL('a:s01', BALLEN, SR), ['« de ballen » is a form of « bal », which row a:s00 (« de bal ») already teaches: one unit per lemma'], 'une ligne d\'un lot du dossier qui écrit le singulier : la forme est refusée');
    same([atL('c:s00', BALLEN, SR), atL('c:s00', BAL, SR), atL('c:s00', WORD('ballen', 'verb', null, 'ballen'), SR)], [
      ['« de ballen » is a form of « bal », which row a:s00 (« de bal ») already teaches: one unit per lemma'],
      ['« de bal » is the lemma of « de ballen », which row a:s01 already teaches: one unit per lemma'], []
    ], 'le lemme et sa forme se refusent l\'un l\'autre ; le verbe ballen ne forme rien ; la reprise remplace le brouillon');
    const ONCE = /one word, one slot/;
    same([atL('c:s00', BAL, SR, ONCE), atL('a:s02', BAL, SR, ONCE), atL('c:s00', WORD('dag', 'noun', 'de', 'dag'), SR, ONCE), atL('c:s00', WORD('hond', 'noun', 'de', 'hond'), SR, ONCE), atL('a:s00', BAL, SR, ONCE)], [
      ['« de bal » is already written by row a:s00: one word, one slot'], ['« de bal » is already written by row a:s00: one word, one slot'],
      ['« de dag » is already written by row b:s00: one word, one slot'], [], []
    ], 'le même mot dans un autre lot ou le même lot est refusé, avec la ligne qui l\'écrit ; la reprise remplace le brouillon ; une ligne ne se compare pas à elle-même');
    batchOf(SR, 'e', { 'draft.json': [rowOf('e:s00', Object.assign(WORD('hond', 'noun', 'de', 'hond'), { fr: 'chien', en: 'zorp' }))] });
    const TEEF = Object.assign(WORD('teef', 'noun', 'de', 'teef'), { fr: 'chienne', en: 'zorp' }), SENSE = /shares a sense with row/;
    same([atL('f:s00', TEEF, SR, SENSE), atL('e:s01', TEEF, SR, SENSE), atL('f:s00', Object.assign({}, TEEF, { fr: 'chien / chienne' }), SR, SENSE), atL('f:s00', Object.assign({}, TEEF, { en: 'zork' }), SR, SENSE)], [
      ['en shares a sense with row e:s00 « de hond » (zorp), which shares no French sense and no Dutch: give one of them another English, or the French they share'],
      ['en shares a sense with row e:s00 « de hond » (zorp), which shares no French sense and no Dutch: give one of them another English, or the French they share'], [], []
    ], 'un sens anglais déjà écrit par une autre ligne est refusé, sauf s\'ils partagent un sens français ou si l\'anglais diffère');

    /* n, o, p : seule une ligne pas encore lue par son relecteur est comparée aux autres ; une ligne écartée ou contestée sans reprise ne tient aucun mot. */
    const P0 = 'p:s00', LINE = (nl, id) => '« ' + nl + ' » is already written by row ' + id + ': one word, one slot';
    batchOf(RD, 'p', { 'draft.json': [rowOf('p:s00', BAL)], 'review.json': [{ id: 'p:s00', verdict: 'keep' }] });
    batchOf(RD, 'q', { 'draft.json': [rowOf('q:s00', BAL)] });
    same([atR('q:s00', BAL, 'q', 'draft.json'), atR('p:s00', BAL, 'p', 'draft.json'), atR('p:s00', BAL, 'p', 'change.json'), atR('p:s00', BAL)],
      [[LINE('de bal', 'p:s00')], [], [LINE('de bal', 'q:s00')], [LINE('de bal', 'q:s00')]], 'une ligne lue n\'est pas comparée aux autres ; une ligne pas lue, si ; change.json et un appel sans fichier ne sont jamais lus');
    put(path.join(RD, 'q'), 'review.json', [{ id: 'q:s00', verdict: 'dispute: x' }]);
    const R1 = [atR('q:s00', BAL, 'q', 'draft.json'), atR('x:s00', BAL)];
    put(path.join(RD, 'q'), 'retry.json', [rowOf('q:s00', BAL)]);
    const R2 = [atR('q:s00', BAL, 'q', 'retry.json'), atR('x:s00', BAL)];
    put(path.join(RD, 'q'), 'retry.json', [rowOf('q:s00', WORD('kwast', 'noun', 'de', 'kwast'))]);
    const R3 = [atR('q:s00', WORD('kwast', 'noun', 'de', 'kwast'), 'q', 'retry.json'), atR('x:s00', BAL)];
    same([R1, R2, R3], [[[], [LINE('de bal', P0)]], [[LINE('de bal', P0)], [LINE('de bal', P0), LINE('de bal', 'q:s00')]], [[], [LINE('de bal', P0)]]],
      'une ligne contestée sans reprise ne tient aucun mot ; la reprise la remplace, dans l\'ordre des lots');
    const DAG = WORD('dag', 'noun', 'de', 'dag');
    batchOf(RD, 'r', { 'draft.json': [rowOf('r:s00', DAG)], 'review.json': [{ id: 'r:s00', verdict: 'dispute: x' }], 'retry.json': [rowOf('r:s00', DAG)], 'retry-review.json': [{ id: 'r:s00', verdict: 'dispute: y' }] });
    const ruled = (ruling, change) => {
      put(path.join(RD, 'r'), 'rulings.json', [{ id: 'r:s00', ruling, confirmed: ruling !== 'change' }]);
      if (change) put(path.join(RD, 'r'), 'change.json', [rowOf('r:s00', change)]);
      return atR('x:s00', DAG);
    };
    same([ruled('drop'), ruled('keep'), ruled('change', DAG), ruled('change', WORD('vos', 'noun', 'de', 'vos'))], [[], [LINE('de dag', 'r:s00')], [LINE('de dag', 'r:s00')], []],
      'une décision du mainteneur : drop ne tient aucun mot, keep la reprise, change la ligne de change.json, confirmée ou non');

    /* Une reprise lue et gardée : la ligne lue de retry.json ne se compare plus aux autres ; la reprise gardée remplace un brouillon contesté. */
    batchOf(RD, 't', { 'draft.json': [rowOf('t:s00', BAL)], 'review.json': [{ id: 't:s00', verdict: 'dispute: x' }], 'retry.json': [rowOf('t:s00', BAL)], 'retry-review.json': [{ id: 't:s00', verdict: 'keep' }] });
    same(atR('t:s00', BAL, 't', 'retry.json'), [], 'une reprise lue et gardée n\'est pas comparée aux autres');
    const KAT = WORD('kat', 'noun', 'de', 'kat'), MUIS = WORD('muis', 'noun', 'de', 'muis');
    batchOf(RD, 'u', { 'draft.json': [rowOf('u:s00', KAT)], 'review.json': [{ id: 'u:s00', verdict: 'dispute: x' }], 'retry.json': [rowOf('u:s00', MUIS)], 'retry-review.json': [{ id: 'u:s00', verdict: 'keep' }] });
    same([atR('x:s00', MUIS), atR('x:s00', KAT)], [[LINE('de muis', 'u:s00')], []], 'une reprise gardée par son relecteur tient le mot de la reprise, non celui du brouillon');

    /* q : un lieu libre ne prend ni un mot fixé, ni son lemme. */
    same([atL('afval:s18', WORD('tanken', 'verb', null, 'tanken'), undefined, /fixed word/), atL('afval:s18', WORD('mossel', 'noun', 'de', 'mossel'), undefined, /fixed word/),
      atL('lichaam:s20', WORD('stem', 'noun', 'de', 'stem'), undefined, /fixed word/),
      KL.check(Object.assign({ id: 'auto:s00', stamp: 'x' }, WORD('tanken', 'verb', null, 'tanken')), { id: 'auto:s00', sample: 'tanken' }, ctxFor()).filter(l => /fixed word/.test(l))], [
      ['« tanken » is « tanken », a fixed word of unit auto: an open place never takes a fixed word, so choose another word'],
      ['« de mossel » shares the lemma « mossel » with « mosselen », a fixed word of unit koken: an open place never takes the lemma of a fixed word, so choose another word'], [], []
    ], 'un lieu libre est tenu aux mots fixés de ses unités et à leurs lemmes ; stemmen n\'a qu\'un sens à lui, le verbe ; un lieu fixé écrit son mot');
    same([KL.UNITS.filter(u => fixedOf(u).indexOf('tanken') >= 0).map(u => u.id), KL.UNITS.filter(u => fixedOf(u).indexOf('mosselen') >= 0).map(u => u.id)], [['auto'], ['koken']], 'tanken est un mot fixé de auto, mosselen de koken');

    /* m : une virgule entre deux sens (l'appli ne coupe les sens que sur « / »). */
    const MENS = WORD('mens', 'noun', 'de', 'mens'), COMMA = /holds a comma/;
    same([atL('geld:s24', Object.assign({}, MENS, { fr: 'l’homme, la personne' }), undefined, COMMA), atL('geld:s24', Object.assign({}, MENS, { en: 'human, person' }), undefined, COMMA),
      atL('geld:s24', Object.assign({}, MENS, { fr: 'l’homme / la personne', en: 'human / person' }), undefined, COMMA),
      atL('geld:s24', Object.assign({}, MENS, { fr: 'l’homme (au sens large, ici)', en: 'human (broadly, here)' }), undefined, COMMA)], [
      ['fr holds a comma between two senses: the app splits senses on « / » only, so write « / » (a comma inside parentheses is fine)'],
      ['en holds a comma between two senses: the app splits senses on « / » only, so write « / » (a comma inside parentheses is fine)'], [], []
    ], 'une virgule hors parenthèse entre deux sens est refusée, en fr comme en en ; « / » et une virgule entre parenthèses passent');

    /* Deux lignes qui sont des formes d'un troisième lemme : aucune n'est le lemme de l'autre, et aucune n'est dite en être la forme. */
    const S3 = path.join(WL, 'third-lemma');
    batchOf(S3, 'h', { 'draft.json': [rowOf('h:s00', BALLEN)] });
    same(atL('h:s01', WORD('bals', 'noun', 'de', 'bal'), S3), ['« de bals » and « de ballen » (row h:s00) share the lemma « bal »: one unit per lemma'], 'deux formes d\'un même lemme se refusent comme deux formes de ce lemme');

    /* j, k, l : Merge refuse deux lignes d'un lemme, avant d'écrire ; et passe enkel, elk et de mens. */
    const LEXL = path.join(WL, 'src', 'content', 'lexicon.a2.js'), IDL = path.join(WL, 'test', 'data', 'ids.tsv');
    const takeL = (id, unit, w, slot) => ({ id, row: w, input: { unit, slot: slot || 0 } });
    const wasL = [text(LEXL), text(IDL)];
    throws(() => KL.write([takeL('geld:s24', 'geld', BAL), takeL('koken:s25', 'koken', BALLEN), takeL('koken:s26', 'koken', GROTE, 1)], ctxFor()),
      new RegExp('^geld:s24 « de bal » and koken:s25 « de ballen » share the lemma « bal »; koken:s26 « grote » is a form of « groot », which ' + GROOT.id + ' « groot » already teaches: one unit per lemma$'),
      'Merge refuse deux lignes d\'un même lemme et la forme d\'un mot du cours, d\'un coup');
    same([text(LEXL), text(IDL)], wasL, 'refusée pour un lemme, Merge n\'a rien écrit');
    throws(() => KL.write([takeL('a:s00', 'geld', BAL), takeL('b:s00', 'geld', BAL, 1), takeL('c:s00', 'koken', BALLEN)], ctxFor()),
      /^b:s00 and a:s00 both write « de bal »: one word, one slot; a:s00 « de bal » and c:s00 « de ballen » share the lemma « bal »; b:s00 « de bal » and c:s00 « de ballen » share the lemma « bal »: one unit per lemma$/,
      'Merge dit le mot écrit deux fois, puis chaque paire d\'un lemme');
    same(KL.write([takeL('woordjes:s00', 'woordjes', WORD('enkel', 'adj', null, 'enkel')), takeL('woordjes:s01', 'woordjes', WORD('elk', 'other', null, 'elk'), 1), takeL('dingen:s00', 'dingen', MENS)], ctxFor()),
      ['ok lexicon.a2.js 3 words in 2 units', 'ok ids.tsv 3 added'], 'Merge prend enkel, elk et de mens : le cours se lit tel qu\'il est écrit');
    fs.writeFileSync(LEXL, wasL[0]);
    fs.writeFileSync(IDL, wasL[1]);
    console.log('  lemme          une unité par lemme : le cours tel qu\'il est écrit, les lignes pas encore lues, les mots fixés, une virgule, Merge');
  }

  /* ==================================================== les noms vérifiés à la main et les deux plats */
  {
    /* VERIFIED passe à test/lib/dehet.js (le genre words le lit comme test/dehet.js) et gagne les onze noms de l'A2 ; l'unité
       koken assume stoemp et speculoos (flemish de UNITS) ; un lieu libre ne prend pas un mot que la prose du cours écrit nu en
       deux langues (6d.4) ; un français à parenthèse qui, sans elle, ressemble au néerlandais est refusé (2b). Une copie du
       dépôt dont le cours est le vrai, lexicon.a2.js vidé. */
    const WF = path.join(TMP, 'mots-verifies');
    copyKit(ROOT, WF);
    beforeA2(WF);
    /* Merge words-a2 a écrit stoemp et speculoos dans le vrai flemish.tsv : la copie les retire, pour que son Merge les ajoute. */
    const FT0 = path.join(WF, 'test', 'data', 'flemish.tsv');
    const NLC = String.fromCharCode(10);
    fs.writeFileSync(FT0, text(FT0).split(NLC).filter(l => !/^(stoemp|speculoos)	/.test(l)).join(NLC));
    const KF = require(path.join(WF, 'tools', 'content', 'kinds', 'words-a2')), CF = course(WF), CTXF = { repo: WF, course: () => CF };
    const atF = (id, unit, row, sample) => KF.check(Object.assign({ id, stamp: 'x' }, row), { id, unit, sample: sample === undefined ? null : sample }, CTXF);
    const NOUN = (nl, art) => ({ nl: art + ' ' + nl, fr: 'le ' + nl, en: nl + ' (en)', art, pos: 'noun', evidence: 'course' });
    const only = (ls, re) => ls.filter(l => re.test(l));
    const VF = (require(path.join(WF, 'test', 'lib', 'dehet')).VERIFIED) || {};
    const NINE = ['verhuurder', 'mutualiteit', 'interimkantoor', 'proefperiode', 'fitness', 'webshop', 'kleren', 'klantendienst', 'wegenwerken'];
    const ELEVEN = NINE.concat(['stoemp', 'speculoos']);
    const artOf = w => (w === 'interimkantoor' ? 'het' : 'de');

    /* a, b, c : la liste. */
    same(Object.keys(VF).sort(), ['containerpark', 'frans', 'koffiekoek', 'match', 'nederlands'].concat(ELEVEN).sort(), 'VERIFIED : les cinq noms de test/dehet.js et les onze du plan 5b1');
    const tsv = require(path.join(WF, 'test', 'lib', 'dehet')).load(ROOT);
    same(Object.keys(VF).filter(w => !(/^[a-zà-ÿ]+$/.test(w) && Array.isArray(VF[w]) && (VF[w][0] === 'de' || VF[w][0] === 'het') && /^[^\t\r\n]+$/.test(String(VF[w][1])) && !tsv.has(w))), [],
      'chaque entrée de VERIFIED : un mot en minuscules, de ou het, une raison d\'une ligne, absent de dehet.tsv');
    const DH = text(path.join(ROOT, 'test', 'dehet.js'));
    same([/const VERIFIED =/.test(DH), /require\('\.\/lib\/dehet'\)/.test(DH)], [false, true], 'test/dehet.js lit VERIFIED dans test/lib/dehet.js : une seule liste');

    /* d : les plats de l'unité koken. */
    same(KF.UNITS.filter(u => u.flemish).map(u => u.id + ':' + Object.keys(u.flemish).join(',')), ['koken:stoemp,speculoos'], 'l\'unité koken assume ses deux plats');
    const KOKEN = KF.UNITS.find(u => u.id === 'koken');
    same(Object.keys(KOKEN.flemish || {}).filter(f => KOKEN.samples.indexOf(f) < 0 || !/^[^\t\r\n]+$/.test(KOKEN.flemish[f])), [], 'chaque plat est un mot fixé de koken, sa raison d\'une ligne sans tabulation');

    /* e, f, g, h : les articles. */
    same(NINE.map(w => atF('geld:s24', 'geld', NOUN(w, artOf(w)), w)), NINE.map(() => []), 'les neuf noms vérifiés passent avec leur article, à un lieu fixé');
    const says = (row, id, unit, sample) => only(atF(id, unit, row, sample), /VERIFIED says/);
    const want = (w, art) => ['« ' + art + ' ' + w + ' »: test/lib/dehet.js VERIFIED says « ' + (VF[w] || [])[0] + ' » (' + (VF[w] || [])[1] + ')'];
    same([says(NOUN('verhuurder', 'het'), 'geld:s24', 'geld', 'verhuurder'), says(NOUN('interimkantoor', 'de'), 'geld:s24', 'geld', 'interimkantoor'), says(NOUN('speculoos', 'het'), 'koken:s21', 'koken', 'speculoos')],
      [want('verhuurder', 'het'), want('interimkantoor', 'de'), want('speculoos', 'het')], 'un article que VERIFIED contredit est refusé, avec la raison de l\'entrée');
    same(only(atF('geld:s24', 'geld', NOUN('zqzq', 'de'), 'zqzq'), /dehet\.tsv/).length, 1, 'un nom que ni la table ni VERIFIED ne connaît : une seule ligne sur dehet.tsv');
    const DISH = /is not Dutch/, UNK = '« stoemp » is not Dutch that OpenTaal or flemish.tsv knows: pick another word, or say in unsure why the course needs this one';
    same([only(atF('koken:s17', 'koken', NOUN('stoemp', 'de'), 'stoemp'), DISH), only(atF('koken:s21', 'koken', NOUN('speculoos', 'de'), 'speculoos'), DISH),
      only(atF('geld:s24', 'geld', NOUN('stoemp', 'de')), DISH), only(atF('koken:s17', 'koken', NOUN('stoempje', 'de'), 'stoemp'), DISH)],
      [[], [], [UNK], [UNK.replace('stoemp', 'stoempje')]], 'les deux plats sont connus dans koken seulement, et ce qu\'on en forme ne l\'est pas');

    /* l, m : 6d.4 pour un lieu libre. */
    const BARE = /6d\.4/;
    same(only(atF('sport:s20', 'sport', NOUN('restaurant', 'de')), BARE), ['« restaurant » would become Dutch of the course, and ' + bareAt(CF, 'restaurant') + ' writes it bare in French and in English (test/lang.js 6d.4)'],
      'un mot libre que la prose écrit nu en deux langues est refusé (restaurant)');
    same([only(atF('sport:s13', 'sport', NOUN('restaurant', 'de'), 'restaurant'), BARE), only(atF('sport:s20', 'sport', NOUN('wafel', 'de')), BARE), only(atF('sport:s20', 'sport', NOUN('dag', 'de')), BARE)], [[], [], []],
      'un mot fixé n\'est jamais refusé par 6d.4 ; un mot libre que la prose n\'écrit pas nu, ni un mot du cours, non plus');

    /* n : 2b. */
    const TWOB = /test\/lang\.js 2b/, INT = NOUN('interest', 'de');
    same([only(atF('geld:s24', 'geld', Object.assign({}, INT, { fr: 'l’intérêt (d’un compte)' })), TWOB), only(atF('geld:s24', 'geld', Object.assign({}, INT, { fr: 'l’intérêt' })), TWOB),
      only(atF('geld:s24', 'geld', Object.assign({}, INT, { fr: 'la curiosité (d’un compte)' })), TWOB)],
      [['fr has a parenthesis, but « l’intérêt » without it still reads as the Dutch (more than 0.62 alike): test/lang.js 2b would fail once the word is in the course; write fr with no parenthesis, or choose another word'], [], []],
      'un français à parenthèse qui, sans elle, ressemble au néerlandais est refusé (de interest) ; sans parenthèse, ou sans ressemblance, non');

    /* i, j, k : Merge et flemish.tsv. */
    const FLF = path.join(WF, 'test', 'data', 'flemish.tsv'), LEXF = path.join(WF, 'src', 'content', 'lexicon.a2.js');
    const takeF = (id, unit, row, slot) => ({ id, row, input: { unit, slot } });
    const WAFEL = NOUN('wafel', 'de'), STOEMP = NOUN('stoemp', 'de'), SPEC = NOUN('speculoos', 'de');
    const flBefore = text(FLF);
    same(KF.write([takeF('koken:s00', 'koken', WAFEL, 0)], CTXF), ['ok lexicon.a2.js 1 words in 1 units', 'ok ids.tsv 1 added', 'ok flemish.tsv 0 added'], 'Merge d\'une unité qui assume des formes : la troisième ligne dit 0 quand aucune ligne prise ne les emploie');
    same(text(FLF), flBefore, 'flemish.tsv n\'a pas changé');
    const three = [takeF('koken:s00', 'koken', WAFEL, 0), takeF('koken:s17', 'koken', STOEMP, 17), takeF('koken:s21', 'koken', SPEC, 21)];
    same(KF.write(three, CTXF), ['ok lexicon.a2.js 3 words in 1 units', 'ok ids.tsv 2 added', 'ok flemish.tsv 2 added'], 'Merge de stoemp et speculoos : deux formes ajoutées à flemish.tsv');
    const flAfter = text(FLF), mapAfter = require(path.join(WF, 'test', 'lib', 'spelling')).readFlemish(FLF);
    same([flAfter.split('\n').length - flBefore.split('\n').length, mapAfter.get('stoemp') === (KOKEN.flemish || {}).stoemp, mapAfter.get('speculoos') === (KOKEN.flemish || {}).speculoos], [2, true, true],
      'flemish.tsv : deux lignes de plus, triées (readFlemish le refuse sinon), chacune avec sa raison');
    same(KF.write(three, CTXF), ['ok lexicon.a2.js 3 words in 1 units', 'ok ids.tsv 0 added', 'ok flemish.tsv 0 added'], 'relancée, Merge n\'ajoute rien');
    same(text(FLF), flAfter, 'relancée, flemish.tsv est le même, octet pour octet');
    /* flAfter a les fins de ligne de la copie de travail, \r\n sous core.autocrlf true : ramené à \n, puis écrit en \r\n. */
    fs.writeFileSync(FLF, flAfter.replace(/\r\n/g, '\n').replace(/^stoemp\t.*\n/m, '').replace(/\n/g, '\r\n'));
    same([require(path.join(WF, 'test', 'lib', 'spelling')).readFlemish(FLF).has('stoemp'), /(^|[^\r])\n|\r\r/.test(text(FLF))], [false, false],
      'stoemp ôtée, flemish.tsv écrit en fins de ligne \\r\\n, quelles que soient celles de la copie de travail');
    same(KF.write(three, CTXF), ['ok lexicon.a2.js 3 words in 1 units', 'ok ids.tsv 0 added', 'ok flemish.tsv 1 added'], 'une forme ôtée est remise');
    same(/(^|[^\r])\n/.test(text(FLF)), false, 'flemish.tsv gardait ses fins de ligne \\r\\n : il les garde');
    fs.writeFileSync(FLF, flBefore);
    fs.writeFileSync(LEXF, KF.fileLines([]).map(l => l + '\n').join(''));
    console.log('  noms vérifiés  VERIFIED partagée, les deux plats de koken, 6d.4 pour un lieu libre, 2b, Merge de flemish.tsv');
  }

  /* ==================================================== le genre grammar */
  {
    /* tools/content/kinds/grammar.js dans un dépôt à lui sous la copie, avec test/data (l'orthographe) : le
       cours y est celui d'avant la fusion, grammar.a1c.js vidé par l'écrivain du genre. Sa source est une
       règle de RULES, nommée par son id ; Split coupe les 13 en 9 lots, un par unité. */
    const GR = path.join(TMP, 'regles');
    copyKit(ROOT, GR);
    beforeGrammar(GR);
    const runGr = (script, args) => runIn(GR, script, args);
    const copyGr = name => copyKit(GR, path.join(TMP, name));
    const K = require(path.join(GR, 'tools', 'content', 'kinds', 'grammar'));
    const CG = course(GR), ctxG = { repo: GR, course: () => CG };
    pinA1Scenarios(CG);

    /* Le câblage : la page charge grammar.a1c.js après lexicon.a1c.js (dont les unités gardent grammar: [])
       et grammar.js, avant index.js ; test/smoke.js a sa propre liste. Un fichier absent de l'une d'elles
       ne charge rien, et rien ne le dit. */
    const src = text(path.join(ROOT, 'build.sh')).split(/\r?\n/).map(l => l.trim()), pos = f => src.indexOf('src/content/' + f);
    ok(pos('lexicon.a1c.js') >= 0 && pos('grammar.js') >= 0 && pos('grammar.a1c.js') > pos('lexicon.a1c.js') && pos('grammar.a1c.js') > pos('grammar.js') && pos('grammar.a1c.js') < pos('index.js'),
      'le SRC de build.sh charge grammar.a1c.js après lexicon.a1c.js et grammar.js, avant index.js');
    const smk = text(path.join(ROOT, 'test', 'smoke.js')), sp = f => smk.indexOf('\'src/content/' + f + '\'');
    ok(sp('lexicon.a1c.js') >= 0 && sp('grammar.js') >= 0 && sp('grammar.a1c.js') > sp('lexicon.a1c.js') && sp('grammar.a1c.js') > sp('grammar.js') && sp('grammar.a1c.js') < sp('index.js'),
      'la liste de test/smoke.js nomme grammar.a1c.js au même endroit');

    /* Les 13 règles : leurs ids, leurs unités, leurs numéros, et une instruction en anglais chacune. */
    same(K.RULES.map(r => r.id + '@' + r.unit), ['g-niet-geen@vragen', 'g-bijzin@vragen', 'g-vraag@vragen', 'g-twee-werkwoorden@kunnen', 'g-perfect-zijn@doen', 'g-was-had@doen',
      'g-deelwoord@doen', 'g-hem-haar@mensen', 'g-er-is@waar', 'g-meervoud@eten', 'g-gebiedend@cafe', 'g-verkleinwoord@wonen', 'g-om-op-in@kalender'], 'les 13 règles, leurs ids et leurs unités');
    ok(K.RULES.every(r => CG.units.find(u => u.id === r.unit).n === r.n && require('../lib/text').oneLine(r.teach) && r.teach.length > 100), 'chaque règle a le numéro de son unité et une instruction sur une ligne');
    same(K.TILES, { min: 3, max: 8 }, 'une phrase de gap compte de 3 à 8 tuiles (la plus longue de grammar.js en a 8)');
    same(K.readWhole(), 'course-written', 'toutes les lignes vont sur la liste du mainteneur');
    same([CG.RAW.patterns.length, CG.units.filter(u => u.n >= 13).every(u => (u.grammar || []).length === 0)], [9, true], 'le fichier vide ne change rien au cours : 9 règles, aucune unité 13 à 34 n\'en liste');

    /* Split : un lot par unité de RULES, une ligne par règle. */
    const DG = path.join(GR, 'drafts', 'grammar');
    same(runGr('split.js', [GR, DG]), { code: 0, lines: ['vragen 3', 'kunnen 1', 'doen 3', 'mensen 1', 'waar 1', 'eten 1', 'cafe 1', 'wonen 1', 'kalender 1'] }, 'Split coupe 9 lots et 13 lignes');
    const inputOf = (dir, id) => JSON.parse(text(path.join(dir, 'drafts', 'grammar', K.RULES.find(r => r.id === id).unit, 'input.json'))).find(r => r.id === id);
    const IN = inputOf(GR, 'g-niet-geen');
    same([IN.unit, IN.n, IN.name.en, IN.teach === K.RULES[0].teach, IN.words.length > 0], ['vragen', 13, 'Questions and small words', true, true], 'une ligne porte sa règle, son unité et les mots de l\'unité');

    /* Check : une ligne juste passe ; chaque règle refuse ce qu'elle doit. */
    const D = (nl, fr, en, gap) => ({ nl, fr, en, gap });
    const GOOD = {
      id: 'g-niet-geen',
      title: { fr: '<span class="nl">niet</span> ou <span class="nl">geen</span>', en: '<span class="nl">niet</span> or <span class="nl">geen</span>' },
      rule: { fr: '« geen » devant un nom sans article, « niet » ailleurs.', en: '“geen” before a noun with no article, “niet” elsewhere.' },
      nl: 'Ik heb geen tijd.', fr: 'Je n’ai pas de temps.', en: 'I have no time.',
      explain: {
        fr: 'Pour nier un nom sans article, on met <i class="nl">geen</i> devant : <span class="ex">Ik heb geen tijd</span>. Pour tout le reste, on met <i class="nl">niet</i> : <span class="ex">Ik werk niet</span>.',
        en: 'To negate a noun with no article, put <i class="nl">geen</i> in front: <span class="ex">Ik heb geen tijd</span>. For everything else, use <i class="nl">niet</i>: <span class="ex">Ik werk niet</span>.'
      },
      drills: [D('Ik heb geen tijd.', 'Je n’ai pas de temps.', 'I have no time.', 'geen'), D('Ik werk niet vandaag.', 'Je ne travaille pas aujourd’hui.', 'I am not working today.', 'niet'),
        D('Geen probleem voor mij.', 'Pas de problème pour moi.', 'No problem for me.', 'Geen'), D('Hij is niet thuis.', 'Il n’est pas à la maison.', 'He is not at home.', 'niet'),
        D('Wij hebben geen auto.', 'Nous n’avons pas de voiture.', 'We have no car.', 'geen')]
    };
    const chk = more => K.check(Object.assign({}, GOOD, more), IN, ctxG);
    const drillsWith = (k, d) => GOOD.drills.map((x, i) => i === k ? Object.assign({}, x, d) : x);
    same(chk({}), [], 'une ligne juste passe');
    /* Un trou en tête de phrase passe (le 3e exercice de GOOD) ; un trou écrit deux fois est refusé, avec l'exercice. */
    same(chk({ drills: drillsWith(2, { gap: 'Geen' }) }), [], 'un trou en tête de phrase est accepté');
    same(chk({ drills: drillsWith(0, { nl: 'Ik heb geen tijd en geen geld.', fr: 'Je n’ai pas de temps ni d’argent.', en: 'I have no time and no money.' }) }),
      ['drill 1 « Ik heb geen tijd en geen geld. »: gap « geen » occurs 2 times in the drill: the cloze hides the first, and the learner cannot tell which'], 'un trou écrit deux fois est refusé, en nommant l\'exercice');
    same(chk({ drills: drillsWith(0, { gap: 'heb geen' }) }), ['drill 1 « Ik heb geen tijd. »: gap « heb geen » is not one tile: the cloze hides one word'], 'un trou de deux tuiles est refusé');
    same(chk({ drills: drillsWith(0, { nl: 'Geen tijd.', fr: 'Pas de temps.', en: 'No time.', gap: 'Geen' }) }),
      ['drill 1 « Geen tijd. » has 2 tiles: 3 to 8 (the longest the course has is 8)'], 'une phrase de deux tuiles est refusée');
    same(chk({ drills: drillsWith(0, { nl: 'Ik heb vandaag echt geen tijd voor jou nu.', fr: 'Je n’ai vraiment pas de temps pour toi maintenant.', en: 'I really have no time for you today now.' }) }), [
      'drill 1 « Ik heb vandaag echt geen tijd voor jou nu. » has 9 tiles: 3 to 8 (the longest the course has is 8)',
      'drill 1 « Ik heb vandaag echt geen tijd voor jou nu. » borrows from a later unit: echt',
      'drill 1 « Ik heb vandaag echt geen tijd voor jou nu. » uses forms the course never teaches: jou'], 'neuf tuiles, un mot d\'une unité à venir, une forme que le cours n\'enseigne jamais');
    same(chk({ drills: drillsWith(1, GOOD.drills[0]) }), ['drill 2 « Ik heb geen tijd. » repeats drill 1'], 'deux exercices identiques sont refusés');
    same(chk({ drills: GOOD.drills.slice(0, 4) }), ['drills is a list of 5 sentences, not 4'], 'cinq exercices exactement');
    same(chk({ drills: drillsWith(1, { nl: 'Ik werk niet vandaagx.' }) }), [
      'drill 2: « vandaagx » is not Dutch that OpenTaal or flemish.tsv knows: pick another word',
      'drill 2 « Ik werk niet vandaagx. » uses forms the course never teaches: vandaagx'], 'une forme que l\'orthographe ne connaît pas est refusée');
    same(chk({ nl: 'Ik heb "geen" tijd.' }), ['nl: nl writes a straight apostrophe « \' » or quote « " »: write « ’ », and no straight quote'], 'aucun guillemet droit');
    same(chk({ title: { fr: 'L\'article <span class="nl">geen</span>', en: GOOD.title.en } }).filter(x => /apostrophe/.test(x)),
      ['title.fr writes a straight apostrophe « \' »: write « ’ »'], 'un titre écrit l\'apostrophe « ’ », et la raison nomme l\'apostrophe droite (#152)');
    same(chk({ fr: 'Je n’ai pas de {temps}.' }), ['nl: fr and en hold different digits or {…} tokens', 'nl: nl and fr hold different {…} tokens', 'nl: {temps} is not a token of the course ({naam}, {stad}, {bedrijf})'], 'un jeton {…} hors du cours est refusé');
    same(chk({ explain: { fr: 'Pour nier un nom.', en: 'To negate a noun.' } }), ['explain.fr shows no Dutch: an example goes in <span class="ex"> or <i class="nl">', 'explain.en shows no Dutch: an example goes in <span class="ex"> or <i class="nl">'],
      'une explication montre du néerlandais balisé');
    /* Un mot néerlandais qui est aussi un mot du français (« en ») n'est pas du néerlandais laissé nu : seul un mot du
       cours que le français et l'anglais écrivent tous deux l'est. */
    same(chk({ explain: { fr: GOOD.explain.fr + ' Rien ne se passe en double.', en: GOOD.explain.en }, drills: drillsWith(1, { nl: 'Ik werk en jij werkt.', fr: 'Je travaille et tu travailles.', en: 'I work and you work.', gap: 'werkt' }) }), [], 'un mot néerlandais qui est aussi français passe dans la prose');
    /* Ce que test/lang.js 6d refuserait à Merge (test/lib/quoted.js) : une traduction citée, un mot du cours nu des deux côtés. */
    same(chk({ rule: { fr: '« voilà » devant un nom sans article.', en: '“here you are” before a noun.' } }), [
      'rule.fr quotes « voilà », which is not Dutch of the course: a translation goes in parentheses, with no quotes',
      'rule.en quotes « here you are », which is not Dutch of the course: a translation goes in parentheses, with no quotes'], 'une citation qui n\'est pas du néerlandais du cours est refusée dans rule');
    same(chk({ explain: { fr: GOOD.explain.fr + ' Cela veut dire « pas de ».', en: GOOD.explain.en + ' It means “no”.' } }), [
      'explain.fr quotes « pas de », which is not Dutch of the course: a translation goes in parentheses, with no quotes',
      'explain.en quotes « no », which is not Dutch of the course: a translation goes in parentheses, with no quotes'], 'une citation qui n\'est pas du néerlandais du cours est refusée dans explain');
    same(chk({ explain: { fr: GOOD.explain.fr + ' Le mot tijd est courant.', en: GOOD.explain.en + ' The word tijd is common.' } }),
      ['explain: « tijd » is Dutch of the course, written bare in fr and in en: put it in <i class="nl"> or <span class="ex">'], 'un mot du cours écrit nu des deux côtés est refusé dans explain');
    same(chk({ rule: { fr: 'Werk devant un nom.', en: 'Werk before a noun.' } }),
      ['rule: « werk » is Dutch of the course, written bare in fr and in en: quote it « … »'], 'un mot du cours écrit nu des deux côtés est refusé dans rule');
    same(chk({ rule: { fr: '« geen » devant un nom sans article.', en: '“geen” before a noun.' } }), [], 'un mot du cours cité passe dans rule');
    same(chk({ rule: { fr: '« geen devant un nom.', en: '“geen” before a noun.' } }), ['rule.fr has a quote mark with no partner, or an empty quote'], 'un guillemet sans son pendant est refusé');
    /* Un nombre n'est pas un mot du cours (courseWords, test/lib/dutch.js) : il s'écrit le même en néerlandais, en français
       et en anglais, et les deux sens d'un texte portent les mêmes chiffres. dutchWords ne le range pas, et une explication
       qui écrit nu, des deux côtés, le chiffre d'une phrase de sa ligne passe, comme test/lang.js 6d.4 la lit. */
    const { dutchWords } = require(path.join(GR, 'test', 'lib', 'dutch'));
    same(Array.from(dutchWords({ content: { DEFAULTS: { naam: 'Jan' }, units: [{ id: 'g-v2', nl: 'Kerstmis is op 25 december.' }] }, t: { nav: [] } })).sort(),
      ['december', 'g', 'is', 'jan', 'kerstmis', 'op', 'v2'], 'dutchWords ne range pas un nombre (25) ; un mot qui porte un chiffre (v2) reste');
    const KIDS = D('Wij hebben 2 kinderen en geen auto.', 'Nous avons 2 enfants et pas de voiture.', 'We have 2 children and no car.', 'geen');
    same(chk({ drills: drillsWith(4, KIDS), explain: { fr: GOOD.explain.fr + ' Un chiffre ne change rien : <span class="ex">Wij hebben 2 kinderen en geen auto</span> (2 enfants, pas de voiture).',
      en: GOOD.explain.en + ' A figure changes nothing: <span class="ex">Wij hebben 2 kinderen en geen auto</span> (2 children, no car).' } }), [], 'le chiffre d\'un exercice, écrit nu en français et en anglais, passe dans explain');
    /* Le texte de l'apprenant ({naam}, {stad}, {bedrijf}) n'entre pas dans un champ que la feuille montre en HTML, title et
       explain : il y serait lu comme du balisage (test/lang.js 6d.7). Les phrases, que la feuille échappe, gardent leurs jetons. */
    const MINE = (f, l) => f + '.' + l + ': {stad} is the learner\'s text, and ' + f + ' is shown as HTML: write no token there';
    same([chk({ explain: { fr: GOOD.explain.fr.replace('Ik werk niet<', 'Ik werk niet in {stad}<'), en: GOOD.explain.en.replace('Ik werk niet<', 'Ik werk niet in {stad}<') } }),
      chk({ title: { fr: GOOD.title.fr + ' à {stad}', en: GOOD.title.en + ' in {stad}' } })],
      [[MINE('explain', 'fr'), MINE('explain', 'en')], [MINE('title', 'fr'), MINE('title', 'en')]], 'un {jeton} dans explain ou title est refusé : la feuille les montre en HTML');
    /* L'exemple de la règle suit l'ordre du cours, comme un exercice. */
    same(chk({ nl: 'Ik zie jou.', fr: 'Je te vois.', en: 'I see you.' }), ['nl « Ik zie jou. » uses forms the course never teaches: zie, jou'], 'l\'exemple d\'une forme que le cours n\'enseigne pas est refusé');
    same(chk({ nl: 'Ik heb vandaag echt geen tijd voor jou nu.', fr: 'Je n’ai vraiment pas de temps pour toi maintenant.', en: 'I really have no time for you today now.' }), [
      'nl « Ik heb vandaag echt geen tijd voor jou nu. » borrows from a later unit: echt',
      'nl « Ik heb vandaag echt geen tijd voor jou nu. » uses forms the course never teaches: jou'], 'l\'exemple d\'une unité à venir est refusé');
    /* Une phrase qu'une autre règle écrit déjà : un lot frère (retry.json au lieu de draft.json), un pattern du cours. */
    const XB = path.join(TMP, 'regles-lots', 'grammar');
    const asRule = (id, more) => Object.assign({}, GOOD, { id }, more);
    ['vragen', 'kunnen'].forEach(b => fs.mkdirSync(path.join(XB, b), { recursive: true }));
    put(path.join(XB, 'vragen'), 'draft.json', [asRule('g-bijzin', {})]);
    put(path.join(XB, 'kunnen'), 'draft.json', [asRule('g-twee-werkwoorden', {})]);
    const ctxX = { repo: GR, course: () => CG, kindDir: XB, batchDir: path.join(XB, 'vragen') };
    const clash = (id, row) => K.check(Object.assign({}, GOOD, { id }, row || {}), inputOf(GR, id), ctxX).filter(w => /is also written by/.test(w));
    same(clash('g-vraag'), [
      'nl « Ik heb geen tijd. » is also written by g-bijzin', 'drill 1 « Ik heb geen tijd. » is also written by g-bijzin', 'drill 2 « Ik werk niet vandaag. » is also written by g-bijzin',
      'drill 3 « Geen probleem voor mij. » is also written by g-bijzin', 'drill 4 « Hij is niet thuis. » is also written by g-bijzin', 'drill 5 « Wij hebben geen auto. » is also written by g-bijzin'],
      'une phrase qu\'une règle plus haut dans RULES écrit déjà, dans le lot ou dans un autre, est refusée, avec la règle');
    same(clash('g-niet-geen'), [], 'la règle la plus haute n\'est refusée par aucune règle plus bas');
    put(path.join(XB, 'vragen'), 'retry.json', [asRule('g-bijzin', { nl: 'Ik werk niet.', fr: 'Je ne travaille pas.', en: 'I do not work.', drills: GOOD.drills.map((d, i) => i === 4 ? d : Object.assign({}, d, { nl: 'Zij werkt ' + ['hier', 'niet', 'veel', 'thuis'][i] + '.' })) })]);
    same(clash('g-vraag'), ['drill 5 « Wij hebben geen auto. » is also written by g-bijzin'], 'retry.json remplace la ligne du même id : seules les phrases de la reprise sont lues');
    const handP = CG.RAW.patterns[0], hd = handP.drills[0];
    same(chk({ drills: drillsWith(0, { nl: hd.nl, fr: hd.fr, en: hd.en, gap: hd.gap }) }).filter(w => /is also written by/.test(w)),
      ['drill 1 « ' + hd.nl + ' » is also written by ' + handP.id], 'une phrase d\'exercice d\'un pattern du cours est refusée, avec le pattern');
    same(chk({ rule: { fr: 'x'.repeat(71), en: 'ok' } }), ['rule.fr is 71 signs, 70 at most: the sheet shows it on one line'], 'la règle tient sur une ligne');

    /* Une unité que le cours n'a pas, un id que le cours a déjà. Chaque cas est une copie dont on change le genre ou le cours. */
    const rewrite = (dir, file, from, to) => {
      const f = path.join(dir, file), t = text(f);
      ok(t.indexOf(from) >= 0, 'le texte à changer est dans ' + file + ' : ' + from);
      fs.writeFileSync(f, t.replace(from, to));
    };
    const KIND = path.join('tools', 'content', 'kinds', 'grammar.js');
    const U1 = copyGr('regles-unite');
    rewrite(U1, KIND, "id: 'g-niet-geen', unit: 'vragen'", "id: 'g-niet-geen', unit: 'zzz'");
    same(runIn(U1, 'split.js', [U1, path.join(U1, 'drafts', 'grammar')]),
      { code: 1, lines: ['fail grammar -: the kind\'s split threw: rule g-niet-geen is listed on the unit « zzz », which is not a unit of the course'] }, 'Split refuse une unité que le cours n\'a pas, en la nommant');
    const H1 = copyGr('regles-main');
    rewrite(H1, path.join('src', 'content', 'grammar.js'), "id: 'g-v2', unit: 'overleven'", "id: 'g-niet-geen', unit: 'overleven'");
    same(runIn(H1, 'split.js', [H1, path.join(H1, 'drafts', 'grammar')]),
      { code: 1, lines: ['fail grammar -: the kind\'s split threw: rule g-niet-geen is already the id of a pattern of src/content/grammar.js: an id is fixed once shipped'] }, 'Split refuse un id que grammar.js a déjà');
    const I1 = copyGr('regles-item');
    rewrite(I1, KIND, "id: 'g-niet-geen', unit: 'vragen'", "id: 'overleven:w1', unit: 'vragen'");
    const itemLine = runIn(I1, 'split.js', [I1, path.join(I1, 'drafts', 'grammar')]);
    same([itemLine.code, itemLine.lines.length, /^fail grammar -: the kind's split threw: rule overleven:w1 is already the id of the item overleven:w1 « .+ » of the course$/.test(itemLine.lines[0] || '')], [1, 1, true], 'Split refuse un id d\'élément du cours, en nommant les deux');

    /* Côté Merge : write refuse la même unité inconnue et le même numéro faux, et deux règles qui écrivent une phrase
       (Check ne voit que les lots déjà écrits). Ces gardes n'ont pas de « vieux code » : le genre n'existait pas. */
    const takeOf = id => ({ id, row: GOOD });
    const r0 = K.RULES[0];
    try {
      r0.unit = 'zzz';
      throws(() => K.write([takeOf('g-niet-geen')], ctxG), /rule g-niet-geen is listed on the unit « zzz », which is not a unit of the course/, 'Merge refuse une unité que le cours n\'a pas, en la nommant');
      r0.unit = 'vragen'; r0.n = 99;
      throws(() => K.write([takeOf('g-niet-geen')], ctxG), /rule g-niet-geen is listed on the unit « vragen » as n 99, and the course numbers it 13/, 'Merge refuse un numéro d\'unité faux');
    } finally { r0.unit = 'vragen'; r0.n = 13; }
    throws(() => K.write([takeOf('g-niet-geen'), takeOf('g-bijzin')], ctxG), /g-bijzin and g-niet-geen both write « Ik heb geen tijd\. ».*: one sentence, one rule/, 'Merge refuse deux règles qui écrivent la même phrase');

    /* La boucle de chargement : la règle dans une unité absente lève une erreur qui nomme la règle et l'unité, et
       test/smoke.js échoue sur elle ; avec l'unité, la règle est rangée dans la liste de son unité. */
    const withRule = unit => K.fileLines([{ rule: { id: 'g-niet-geen', unit }, row: GOOD, level: 'A1' }]).map(l => l + '\n').join('');
    const load = (code, units) => {
      const NLs = { content: { units, patterns: [] }, gloss: { pair: g => ({ fr: g.fr, en: g.en }) } };
      new Function('NL', code)(NLs);
      return NLs.content;
    };
    throws(() => load(withRule('zzz'), [{ id: 'vragen' }]), /g-niet-geen.*zzz/, 'le chargement lève une erreur qui nomme la règle et l\'unité');
    const loaded = load(withRule('vragen'), [{ id: 'vragen', grammar: [] }]);
    same([loaded.patterns.length, loaded.patterns[0].id, loaded.units[0].grammar, loaded.patterns[0].drills.length], [1, 'g-niet-geen', ['g-niet-geen'], 5], 'avec son unité, la règle est ajoutée aux patterns et rangée dans la liste de l\'unité');
    const S1 = copyGr('regles-smoke');
    fs.mkdirSync(path.join(S1, 'test'), { recursive: true });
    fs.copyFileSync(path.join(ROOT, 'test', 'smoke.js'), path.join(S1, 'test', 'smoke.js'));
    fs.writeFileSync(path.join(S1, 'src', 'content', 'grammar.a1c.js'), withRule('zzz'));
    const sm = spawnSync(process.execPath, [path.join(S1, 'test', 'smoke.js'), S1], { encoding: 'utf8' });
    ok(sm.status !== 0 && /g-niet-geen/.test((sm.stdout || '') + (sm.stderr || '')), 'test/smoke.js échoue quand une règle de grammar.a1c.js veut une unité absente, et nomme la règle');
    /* Sous PARK (section 6), la page qui ne se charge pas finit seule : test/lib/browser.js lève l'erreur, que son
       gestionnaire attend. */
    const smParked = parked(path.join(S1, 'test', 'smoke.js'), [S1]);
    ok(smParked.code === 1 && !smParked.hung && smParked.lines.length === 1 && /^LOAD FAIL src\/content\/grammar\.a1c\.js: .*g-niet-geen/.test(smParked.lines[0]),
      'test/smoke.js, sa page qui ne se charge pas, finit seul quand un fil de fond attend un ramasse-miettes à sa sortie : ' + JSON.stringify(smParked));

    /* De bout en bout, une règle : rédigée et relue, check.js, Merge, le fichier récrit et chargé, Merge relancée, un second Split. */
    const E2E = path.join(GR, 'bout-en-bout', 'grammar');
    same(runGr('split.js', [GR, E2E, 'g-niet-geen']), { code: 0, lines: ['vragen 1'] }, 'Split nommé coupe une règle');
    const dir = path.join(E2E, 'vragen'), inp = JSON.parse(text(path.join(dir, 'input.json')));
    put(dir, 'draft.json', inp.map(r => Object.assign({}, GOOD, { id: r.id, stamp: r.stamp })));
    put(dir, 'review.json', inp.map(r => ({ id: r.id, verdict: 'keep' })));
    same(runGr('check.js', [dir]).code, 0, 'le lot vragen, rédigé et relu, passe check.js');
    const GFILE = path.join(GR, 'src', 'content', 'grammar.a1c.js'), empty = text(GFILE);
    same(runGr('merge.js', [GR, E2E]), { code: 0, lines: ['ok grammar 1 taken, 0 dropped', 'ok grammar.a1c.js 1 rules in 1 units'] }, 'Merge écrit la règle');
    const merged = text(GFILE);
    ok(merged !== empty && merged.indexOf('id: \'g-niet-geen\', unit: \'vragen\', level: \'A1\'') > 0 && merged.indexOf('[\'g-niet-geen\', \'vragen\']') > 0, 'grammar.a1c.js tient la règle et la liste de son unité');
    const CM = course(GR);
    same([CM.RAW.patterns.length, CM.units.find(u => u.id === 'vragen').grammar, CM.RAW.patterns[9].drills.map(d => d.gap)], [10, ['g-niet-geen'], ['geen', 'niet', 'Geen', 'niet', 'geen']], 'la page chargée a la règle, rangée dans son unité, ses cinq trous');
    same(runGr('merge.js', [GR, E2E]), { code: 0, lines: ['ok grammar 1 taken, 0 dropped', 'ok grammar.a1c.js 1 rules in 1 units'] }, 'Merge relancée écrit la même chose');
    ok(text(GFILE) === merged, 'Merge relancée laisse le fichier à l\'identique');
    same(runGr('split.js', [GR, path.join(GR, 'apres', 'grammar')]), { code: 0, lines: ['vragen 2', 'kunnen 1', 'doen 3', 'mensen 1', 'waar 1', 'eten 1', 'cafe 1', 'wonen 1', 'kalender 1'] }, 'un second Split ne coupe plus la règle fondue');
    /* Toutes les lignes écartées : Merge ne prend rien et n'écrit rien, que le fichier tienne une règle ou non. */
    const DGR = path.join(GR, 'ecartee', 'grammar'), kept = text(GFILE);
    dropped(E2E, DGR);
    same(runGr('merge.js', [GR, DGR]), { code: 0, lines: ['ok grammar 0 taken, 1 dropped', 'ok grammar.a1c.js unchanged: no row taken'] }, 'Merge de lignes toutes écartées ne prend rien, sans refus');
    ok(text(GFILE) === kept, 'écartée, la ligne laisse grammar.a1c.js octet pour octet, règle fondue comprise');
    fs.writeFileSync(GFILE, empty);
    same(runGr('merge.js', [GR, DGR]), { code: 0, lines: ['ok grammar 0 taken, 1 dropped', 'ok grammar.a1c.js unchanged: no row taken'] }, 'de même, le fichier livré vide');
    ok(text(GFILE) === empty, 'et le fichier vide reste tel que livré');
    same(K.write([], ctxG), ['ok grammar.a1c.js unchanged: no row taken'], 'write([]) ne prend rien');
    ok(text(GFILE) === empty, 'et laisse grammar.a1c.js tel que livré');
    console.log('  grammar        ' + K.RULES.length + ' règles, ' + new Set(K.RULES.map(r => r.unit)).size + ' unités ; chaque garde, la boucle de chargement, Merge de bout en bout, relancée, second Split');
  }

  /* ==================================================== le genre grammar-a2 */
  {
    /* tools/content/kinds/grammar-a2.js dans un dépôt à lui sous la copie : le cours y est celui du dépôt (le lexique
       d'A2 reste, les 13 règles d'A1 aussi), grammar.a2.js vidé par l'écrivain du genre. Sa source est une règle de
       RULES, nommée par son id ; Split coupe les 29 en 21 lots, un par unité. */
    const GA = path.join(TMP, 'regles-a2');
    copyKit(ROOT, GA);
    emptyGrammarA2(GA);
    /* Les cas de cette section lisent le cours d'avant les conversations d'A2. */
    emptyScenariosA2(GA);
    const runGa = (script, args) => runIn(GA, script, args);
    const copyGa = name => copyKit(GA, path.join(TMP, name));
    const K = require(path.join(GA, 'tools', 'content', 'kinds', 'grammar-a2')), K1 = require(path.join(GA, 'tools', 'content', 'kinds', 'grammar'));
    const CA = course(GA), ctxA = { repo: GA, course: () => CA };
    pinA1Scenarios(CA);

    /* Le câblage : la page charge grammar.a2.js après lexicon.a2.js et grammar.a1c.js, avant index.js ; test/smoke.js a sa
       propre liste. Un fichier absent de l'une d'elles ne charge rien, et rien ne le dit. */
    const src = text(path.join(ROOT, 'build.sh')).split(/\r?\n/).map(l => l.trim()), pos = f => src.indexOf('src/content/' + f);
    ok(pos('lexicon.a2.js') >= 0 && pos('grammar.a1c.js') >= 0 && pos('grammar.a2.js') > pos('lexicon.a2.js') && pos('grammar.a2.js') > pos('grammar.a1c.js') && pos('grammar.a2.js') < pos('index.js'),
      'le SRC de build.sh charge grammar.a2.js après lexicon.a2.js et grammar.a1c.js, avant index.js');
    const smk = text(path.join(ROOT, 'test', 'smoke.js')), sp = f => smk.indexOf('\'src/content/' + f + '\'');
    ok(sp('lexicon.a2.js') >= 0 && sp('grammar.a1c.js') >= 0 && sp('grammar.a2.js') > sp('lexicon.a2.js') && sp('grammar.a2.js') > sp('grammar.a1c.js') && sp('grammar.a2.js') < sp('index.js'),
      'la liste de test/smoke.js nomme grammar.a2.js au même endroit');

    /* Le fichier livré à l'octet : les 13 règles du cours, relues puis réécrites par l'usine, redonnent grammar.a1c.js. */
    const CR = course(ROOT), shippedA1 = text(path.join(ROOT, 'src', 'content', 'grammar.a1c.js')).replace(/\r\n/g, '\n');
    const rowsA1 = K1.RULES.map(r => { const p = CR.RAW.patterns.find(x => x.id === r.id); return { rule: r, level: p.level, row: { title: p.title, rule: p.rule, nl: p.nl, fr: p.fr, en: p.en, explain: p.explain, drills: p.drills.map(d => ({ nl: d.nl, fr: d.fr, en: d.en, gap: d.gap })) } }; });
    ok(K1.fileLines(rowsA1).map(l => l + '\n').join('') === shippedA1, 'grammar écrit grammar.a1c.js à l\'octet : les 13 règles livrées, réécrites, redonnent le fichier');

    /* Les 29 règles : leurs ids dans l'ordre du plan, 21 unités (deux au plus chacune, de la 35 à la 55), et g-deze-die seule
       nomme gaps. L'empreinte d'une règle de grammar ne bouge pas (gaps n'y entre que pour un genre qui en nomme). */
    same(K.RULES.map(r => r.id + '@' + r.unit), ['g-deze-die@woordjes', 'g-scheidbaar-ge@gaanworden', 'g-mijn-hand@lichaam', 'g-verleden-zwak@tijdstip', 'g-geleden@tijdstip', 'g-vergrotend@karakter',
      'g-verleden-sterk@praten', 'g-indirecte-vraag@praten', 'g-toen-als@liefde', 'g-vast-voorzetsel@liefde', 'g-betrekkelijk@dingen', 'g-zou@huren', 'g-staan-liggen@huren', 'g-nadat-na@verbinden',
      'g-wederkerend@gezond', 'g-te-infinitief@werkzoeken', 'g-jaartal@geld', 'g-samenstelling@geld', 'g-zullen@project', 'g-om-te@gemeente', 'g-aan-het@koken', 'g-er-twee@koken',
      'g-er-voorzetsel@overleg', 'g-mag-niet@auto', 'g-laten@auto', 'g-overtreffend@sport', 'g-passief@klachten', 'g-hem-het@klachten', 'g-men-je@afval'], 'les 29 règles d\'A2, leurs ids et leurs unités');
    const perUnit = {};
    K.RULES.forEach(r => { perUnit[r.unit] = (perUnit[r.unit] || 0) + 1; });
    same([Object.keys(perUnit).length, Math.max.apply(null, Object.values(perUnit))], [21, 2], '21 unités, deux règles au plus chacune');
    ok(K.RULES.every(r => CA.units.find(u => u.id === r.unit).n === r.n && r.n >= 35 && r.n <= 55 && require('../lib/text').oneLine(r.teach) && r.teach.length > 100), 'chaque règle a le numéro de son unité, de la 35 à la 55, et une instruction sur une ligne');
    same(K.RULES.filter(r => r.gaps).map(r => r.id + ':' + r.gaps.join()), ['g-deze-die:hetzelfde'], 'seule g-deze-die nomme gaps : hetzelfde');
    same(K.TILES, { min: 3, max: 8 }, 'une phrase de gap compte de 3 à 8 tuiles, comme pour grammar');
    same(K.readWhole(), 'course-written', 'toutes les lignes vont sur la liste du mainteneur');
    const NLA = CA.NL, KG = kit.loadKind(GA, 'grammar'), SG = K1.sourceOf(CA, 'g-niet-geen');
    same([kit.stamp(KG, SG, NLA), kit.stamp(KG, SG, NLA) === kit.stamp(KG, Object.assign({}, SG, { gaps: ['x'] }), NLA)],
      ['7183ea6d', true], 'l\'empreinte de g-niet-geen est celle d\'avant l\'usine, et gaps n\'y entre pas');
    ok(kit.stamp(kit.loadKind(GA, 'grammar-a2'), K.sourceOf(CA, 'g-deze-die'), NLA) !== kit.stamp(kit.loadKind(GA, 'grammar-a2'), Object.assign({}, K.sourceOf(CA, 'g-deze-die'), { gaps: ['x'] }), NLA), 'gaps entre dans l\'empreinte de grammar-a2');
    same([CA.RAW.patterns.length, CA.units.filter(u => u.n >= 35).every(u => (u.grammar || []).length === 0)], [CR.RAW.patterns.length - CR.units.filter(u => u.n >= 35).reduce((n, u) => n + (u.grammar || []).length, 0), true], 'le fichier vide ne change rien au cours : aucune unité 35 à 56 ne liste de règle d\'A2');

    /* Split : un lot par unité de RULES, une ligne par règle ; grammar, dont les 13 règles sont fondues, n'en coupe aucune. */
    const DA = path.join(GA, 'drafts', 'grammar-a2');
    same(runGa('split.js', [GA, DA]), { code: 0, lines: ['woordjes 1', 'gaanworden 1', 'lichaam 1', 'tijdstip 2', 'karakter 1', 'praten 2', 'liefde 2', 'dingen 1', 'huren 2', 'verbinden 1', 'gezond 1',
      'werkzoeken 1', 'geld 2', 'project 1', 'gemeente 1', 'koken 2', 'overleg 1', 'auto 2', 'sport 1', 'klachten 2', 'afval 1'] }, 'Split coupe 21 lots et 29 lignes');
    same(runGa('split.js', [GA, path.join(GA, 'drafts', 'grammar')]), { code: 0, lines: [] }, 'Split de grammar ne coupe rien : ses 13 règles sont fondues');
    const inputsOf = dir => [].concat(...fs.readdirSync(dir, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => JSON.parse(text(path.join(dir, e.name, 'input.json')))));
    const rowsA2 = inputsOf(DA);
    same([rowsA2.length, rowsA2.filter(r => 'gaps' in r).map(r => r.id + ':' + r.gaps.join())], [29, ['g-deze-die:hetzelfde']], 'la ligne de g-deze-die porte gaps : hetzelfde, les 28 autres n\'ont pas de clé gaps');
    const INA = rowsA2.find(r => r.id === 'g-deze-die');

    /* Check : une ligne juste passe ; gaps oblige un exercice au trou nommé, et un id de grammar ne l'est pas. */
    const D = (nl, fr, en, gap) => ({ nl, fr, en, gap });
    const GOOD = {
      id: 'g-deze-die',
      title: { fr: '<span class="nl">deze</span> et <span class="nl">die</span>', en: '<span class="nl">deze</span> and <span class="nl">die</span>' },
      rule: { fr: 'Proche : « deze » ; loin : « die » ; pour « het » : « dit », « dat ».', en: 'Near: “deze”; far: “die”; for “het”: “dit”, “dat”.' },
      nl: 'Deze stoel is te duur.', fr: 'Cette chaise est trop chère.', en: 'This chair is too expensive.',
      explain: {
        fr: 'Devant un mot en <i class="nl">de</i> ou un pluriel, <i class="nl">deze</i> montre ce qui est proche et <i class="nl">die</i> ce qui est loin : <span class="ex">Deze stoel is te duur</span>. Pour une chose, on dit <i class="nl">hetzelfde</i> devant un mot en <i class="nl">het</i>.',
        en: 'Before a <i class="nl">de</i>-word or a plural, <i class="nl">deze</i> points to what is near and <i class="nl">die</i> to what is far: <span class="ex">Deze stoel is te duur</span>. Before a <i class="nl">het</i>-word, say <i class="nl">hetzelfde</i>.'
      },
      drills: [D('Dit is hetzelfde huis.', 'C’est la même maison.', 'This is the same house.', 'hetzelfde'), D('Deze stoel is mooi.', 'Cette chaise est belle.', 'This chair is beautiful.', 'Deze'),
        D('Die tafel is te groot.', 'Cette table est trop grande.', 'That table is too big.', 'Die'), D('Deze mensen werken hier.', 'Ces gens travaillent ici.', 'These people work here.', 'Deze'),
        D('Die man is mijn collega.', 'Cet homme est mon collègue.', 'That man is my colleague.', 'Die')]
    };
    const chk = more => K.check(Object.assign({}, GOOD, more), INA, ctxA);
    const drillsWith = (k, d) => GOOD.drills.map((x, i) => i === k ? Object.assign({}, x, d) : x);
    const MUST = 'the rule must drill « hetzelfde »: none of the 5 drills has it as its gap';
    same(chk({}), [], 'une ligne juste passe');
    same(chk({ drills: drillsWith(0, D('Dit is mijn huis.', 'C’est ma maison.', 'This is my house.', 'Dit')) }), [MUST], 'gaps : aucun exercice n\'a hetzelfde pour trou, la règle est refusée');
    same(chk({ drills: drillsWith(0, D('Hetzelfde is mooi.', 'La même chose est belle.', 'The same is beautiful.', 'Hetzelfde')) }), [], 'hetzelfde en tête de phrase, avec sa majuscule, est le trou : accepté');
    same(chk({ drills: drillsWith(0, D('Dit is hetzelfde huis.', 'C’est la même maison.', 'This is the same house.', 'Dit')) }),
      ['drill 1 « Dit is hetzelfde huis. » uses forms the course never teaches: hetzelfde', MUST], 'hetzelfde dans une phrase dont il n\'est pas le trou ne suffit pas : le cours ne l\'enseigne pas');
    same(K1.check(Object.assign({}, GOOD, { id: 'g-niet-geen' }), { id: 'g-niet-geen', unit: 'vragen', n: 13 }, ctxA).filter(w => /must drill/.test(w)), [], 'une règle de grammar, sans gaps, n\'est jamais refusée pour cela');

    /* Un mot néerlandais que la prose plus ancienne écrit nu (6d.4), un mot de QUOTE_OK qui deviendrait du cours (6d.3), « hoe lang » en
       deux mots, un u dont l'étiquette ne va pas, des chiffres qui diffèrent : refusés par Check, dans leur lot, le champ nommé. */
    const REG = (at, nl, tag) => at + '.en: « ' + nl + ' » says u and its English carries a register label: the label must be « ' + tag + ' »';
    const SERVICE = bareAt(CA, 'service');
    const SVC = D('Die service is mooi.', 'Ce service est beau.', 'That service is beautiful.', 'service');
    same(chk({ drills: drillsWith(2, SVC) }), [PROSE_BARE('drill 3', 'service', SERVICE)], 'un trou que la prose écrit nu (service) : refusé, le mot et le champ nommés');
    same(chk({ nl: SVC.nl, fr: SVC.fr, en: SVC.en, drills: drillsWith(2, SVC) }), [PROSE_BARE('nl', 'service', SERVICE), PROSE_BARE('drill 3', 'service', SERVICE)], 'le même mot dans l\'exemple de la règle : une ligne par champ');
    same(chk({ drills: drillsWith(2, D('Die merk is mooi.', 'Cette marque est belle.', 'That brand is beautiful.', 'merk')) }), [QO('drill 3')], 'un mot de QUOTE_OK (merk) qui deviendrait du cours : refusé, 6d.3 nommé');
    same(chk({ drills: drillsWith(2, D('Die film is mooi.', 'Ce film est beau.', 'That film is beautiful.', 'film')) }), [], 'un mot de SHARED_OK (film) n\'est pas refusé');
    same(chk({ drills: drillsWith(2, D('Die tafel is mooi.', 'Cette table est belle.', 'That table is beautiful.', 'tafel')) }), [], 'un mot que le cours enseigne (tafel) n\'est pas refusé');
    same(rowsA1.map(x => K1.check(x.row, { id: x.rule.id, unit: x.rule.unit, n: x.rule.n }, ctxA).filter(w => /6d\.[34]|hoe lang|register label|different digits/.test(w))), rowsA1.map(() => []),
      'les 13 règles d\'A1 ne sont refusées par aucune de ces gardes');
    const HL = D('Hoe lang is dat al zo?', 'Depuis quand est-ce ainsi ?', 'How long has that been so?', 'lang');
    same(chk({ drills: drillsWith(2, HL) }), [HOE('drill 3.nl')], '« hoe lang » en deux mots dans un exercice : refusé');
    same(chk({ drills: drillsWith(2, Object.assign({}, HL, { fr: 'Depuis combien de temps (hoe lang) ?' })) }), [HOE('drill 3.nl'), HOE('drill 3.fr')], '« hoe lang » dans le français aussi : une ligne par champ');
    same(chk({ drills: drillsWith(2, Object.assign({}, HL, { nl: 'Hoelang is dat al zo?', gap: 'Hoelang' })) }), [], '« hoelang » en un mot n\'est pas refusé');
    const dU = D('Hebt u tijd?', 'Tu as le temps ?', 'Do you have time? (formal)', 'tijd');
    same(chk({ drills: drillsWith(2, dU) }), [REG('drill 3', 'Hebt u tijd?', '(informal, Flemish u)')], 'un u tutoyé dont l\'anglais dit « (formal) » : refusé, le champ nommé');
    same(chk({ nl: dU.nl, fr: dU.fr, en: dU.en }), [REG('nl', 'Hebt u tijd?', '(informal, Flemish u)')], 'le même u dans l\'exemple de la règle');
    same(chk({ drills: drillsWith(2, Object.assign({}, dU, { en: 'Do you have time? (informal, Flemish u)' })) }), [], 'le bon libellé n\'est pas refusé');
    same(chk({ title: { fr: GOOD.title.fr + ' 2', en: GOOD.title.en } }), ['title: fr and en hold different digits or {…} tokens'], 'des chiffres qui diffèrent entre fr et en dans title : refusé');
    /* Chaque champ que les gardes lisent a son propre test : « hoe lang » dans title, rule, explain (fr et en) et dans le trou d'un exercice,
       des chiffres qui diffèrent dans title, rule et explain. */
    const HOEONLY = r => r.filter(x => /writes « hoe lang »/.test(x));
    ['title', 'rule', 'explain'].forEach(f => ['fr', 'en'].forEach(l => {
      const v = Object.assign({}, GOOD[f]); v[l] += ' hoe lang';
      same(HOEONLY(chk({ [f]: v })), [HOE(f + '.' + l)], '« hoe lang » dans ' + f + '.' + l + ' : refusé, le champ nommé');
    }));
    same(HOEONLY(chk({ drills: drillsWith(2, Object.assign({}, HL, { nl: 'Hoelang is dat al zo?', gap: 'hoe lang' })) })), [HOE('drill 3.gap')], '« hoe lang » dans le trou de l’exercice : refusé');
    ['title', 'rule', 'explain'].forEach(f => {
      const v = { fr: GOOD[f].fr + ' 2', en: GOOD[f].en };
      same(chk({ [f]: v }).filter(x => /different digits/.test(x)), [f + ': fr and en hold different digits or {…} tokens'], 'des chiffres qui diffèrent entre fr et en dans ' + f + ' : refusé');
    });

    /* Un id que grammar.js ou grammar.a1c.js écrit déjà, et une unité que le cours n'a pas : chaque cas est une copie dont on change le genre. */
    const rewrite = (dir, file, from, to) => {
      const f = path.join(dir, file), t = text(f);
      ok(t.indexOf(from) >= 0, 'le texte à changer est dans ' + file + ' : ' + from);
      fs.writeFileSync(f, t.replace(from, to));
    };
    const KIND = path.join('tools', 'content', 'kinds', 'grammar-a2.js');
    const reuse = (name, to) => { const d = copyGa(name); rewrite(d, KIND, "id: 'g-deze-die', unit: 'woordjes'", to); return runIn(d, 'split.js', [d, path.join(d, 'drafts', 'grammar-a2')]); };
    const THREW = 'fail grammar-a2 -: the kind\'s split threw: ';
    same(reuse('regles-a2-a1c', "id: 'g-niet-geen', unit: 'woordjes'"), { code: 1, lines: [THREW + 'rule g-niet-geen is already the id of a pattern of src/content/grammar.a1c.js: an id is fixed once shipped'] },
      'Split refuse un id que grammar.a1c.js écrit déjà, en nommant le fichier');
    same(reuse('regles-a2-main', "id: 'g-v2', unit: 'woordjes'"), { code: 1, lines: [THREW + 'rule g-v2 is already the id of a pattern of src/content/grammar.js: an id is fixed once shipped'] },
      'Split refuse un id que grammar.js écrit déjà, en nommant le fichier');
    same(reuse('regles-a2-unite', "id: 'g-deze-die', unit: 'zzz'"), { code: 1, lines: [THREW + 'rule g-deze-die is listed on the unit « zzz », which is not a unit of the course'] },
      'Split refuse une unité que le cours n\'a pas, en la nommant');

    /* La boucle de chargement : la règle dans une unité absente lève une erreur qui nomme le fichier, la règle et l'unité ;
       avec l'unité, la règle est ajoutée aux patterns, au niveau A2, et rangée dans la liste de son unité. */
    const withRule = unit => K.fileLines([{ rule: { id: 'g-deze-die', unit }, row: GOOD, level: 'A2' }]).map(l => l + '\n').join('');
    const load = (code, units) => {
      const NLs = { content: { units, patterns: [] }, gloss: { pair: g => ({ fr: g.fr, en: g.en }) } };
      new Function('NL', code)(NLs);
      return NLs.content;
    };
    throws(() => load(withRule('zzz'), [{ id: 'woordjes' }]), /^grammar\.a2\.js : la règle g-deze-die veut l’unité « zzz », que le cours n’a pas \(lexicon\.a2\.js se charge avant\)$/, 'le chargement lève une erreur qui nomme le fichier, la règle et l\'unité');
    const loaded = load(withRule('woordjes'), [{ id: 'woordjes', grammar: [] }]);
    same([loaded.patterns.length, loaded.patterns[0].id, loaded.patterns[0].level, loaded.units[0].grammar], [1, 'g-deze-die', 'A2', ['g-deze-die']], 'avec son unité, la règle est ajoutée aux patterns, au niveau A2, et rangée dans la liste de l\'unité');

    /* De bout en bout, une règle : write([]) laisse le fichier livré ; rédigée et relue, check.js, Merge, le fichier récrit et chargé,
       Merge relancée, un second Split ; write refuse une règle fondue que nulle ligne prise n'écrit. */
    const GFILE = path.join(GA, 'src', 'content', 'grammar.a2.js'), empty = text(GFILE);
    same([K.write([], ctxA), text(GFILE) === empty], [['ok grammar.a2.js unchanged: no row taken'], true], 'write([]) laisse grammar.a2.js tel que livré');
    const E2E = path.join(GA, 'bout-en-bout', 'grammar-a2');
    same(runGa('split.js', [GA, E2E, 'g-deze-die']), { code: 0, lines: ['woordjes 1'] }, 'Split nommé coupe une règle');
    const dir = path.join(E2E, 'woordjes'), inp = JSON.parse(text(path.join(dir, 'input.json')));
    put(dir, 'draft.json', inp.map(r => Object.assign({}, GOOD, { id: r.id, stamp: r.stamp })));
    put(dir, 'review.json', inp.map(r => ({ id: r.id, verdict: 'keep' })));
    same(runGa('check.js', [dir]).code, 0, 'le lot woordjes, rédigé et relu, passe check.js');
    same(runGa('merge.js', [GA, E2E]), { code: 0, lines: ['ok grammar-a2 1 taken, 0 dropped', 'ok grammar.a2.js 1 rules in 1 units'] }, 'Merge écrit la règle');
    const merged = text(GFILE);
    ok(merged !== empty && merged.indexOf('id: \'g-deze-die\', unit: \'woordjes\', level: \'A2\'') > 0 && merged.indexOf('[\'g-deze-die\', \'woordjes\']') > 0, 'grammar.a2.js tient la règle, au niveau A2, et la liste de son unité');
    const CM = course(GA);
    same([CM.RAW.patterns.length - CA.RAW.patterns.length, CM.units.find(u => u.id === 'woordjes').grammar, CM.RAW.patterns.find(p => p.id === 'g-deze-die').drills.map(d => d.gap)],
      [1, ['g-deze-die'], ['hetzelfde', 'Deze', 'Die', 'Deze', 'Die']], 'la page chargée a la règle, rangée dans son unité, ses cinq trous');
    same(runGa('merge.js', [GA, E2E]), { code: 0, lines: ['ok grammar-a2 1 taken, 0 dropped', 'ok grammar.a2.js 1 rules in 1 units'] }, 'Merge relancée écrit la même chose');
    ok(text(GFILE) === merged, 'Merge relancée laisse le fichier à l\'identique');
    const after = runGa('split.js', [GA, path.join(GA, 'apres', 'grammar-a2')]);
    same([after.code, after.lines.length, after.lines.some(l => /^woordjes /.test(l))], [0, 20, false], 'un second Split ne coupe plus la règle fondue');
    throws(() => K.write([{ id: 'g-scheidbaar-ge', row: GOOD }], { repo: GA, course: () => CM }), /^grammar\.a2\.js holds the rule g-deze-die, and no taken row writes it: Merge rewrites the file whole$/, 'Merge refuse une règle fondue que nulle ligne prise n\'écrit');
    const DGA = path.join(GA, 'ecartee', 'grammar-a2'), keptA = text(GFILE);
    dropped(E2E, DGA);
    same(runGa('merge.js', [GA, DGA]), { code: 0, lines: ['ok grammar-a2 0 taken, 1 dropped', 'ok grammar.a2.js unchanged: no row taken'] }, 'Merge de lignes toutes écartées ne prend rien, sans refus');
    ok(text(GFILE) === keptA, 'écartée, la ligne laisse grammar.a2.js octet pour octet, règle fondue comprise');
    fs.writeFileSync(GFILE, empty);
    same(runGa('merge.js', [GA, DGA]), { code: 0, lines: ['ok grammar-a2 0 taken, 1 dropped', 'ok grammar.a2.js unchanged: no row taken'] }, 'de même, le fichier livré vide');
    ok(text(GFILE) === empty, 'et le fichier vide reste tel que livré');
    console.log('  grammar-a2     ' + K.RULES.length + ' règles, ' + new Set(K.RULES.map(r => r.unit)).size + ' unités ; l\'usine de grammar à l\'octet, gaps, id fixé, boucle de chargement, Merge de bout en bout');
  }


  /* ==================================================== le genre phrases */
  {
    /* tools/content/kinds/phrases.js dans un dépôt à lui sous la copie, avec test/data (l'orthographe) et
       docs/attribution (le crédit) : le cours y est celui du dépôt, ses 22 unités sans phrase (phrases.a1c.js
       remis vide, quoi que la fusion y ait écrit), et un extrait de Tatoeba fait ici, de douze phrases autour
       des mots de vragen, sous les vraies épingles. Sa source est une unité : Split coupe 22 lignes en 4 lots. */
    const PH = path.join(TMP, 'frasen');
    copyKit(ROOT, PH, KIT.concat('docs/attribution'));
    beforePhrases(PH);
    const runPh = (script, args) => runIn(PH, script, args);
    const K = require(path.join(PH, 'tools', 'content', 'kinds', 'phrases'));
    const CP = course(PH), ctxP = { repo: PH, course: () => CP };
    const PFILE = path.join(PH, 'src', 'content', 'phrases.a1c.js'), PIDS = path.join(PH, 'test', 'data', 'ids.tsv');
    const PCREDITS = path.join(PH, 'docs', 'attribution', 'tatoeba-phrases.tsv');

    /* Le câblage : la page charge phrases.a1c.js juste après lexicon.a1c.js (dont les unités gardent phrases: []),
       avant index.js ; test/smoke.js a sa propre liste. Un fichier absent de l'une d'elles ne charge rien. */
    const srcP = text(path.join(ROOT, 'build.sh')).split(/\r?\n/).map(l => l.trim());
    same(srcP.indexOf('src/content/phrases.a1c.js') - srcP.indexOf('src/content/lexicon.a1c.js'), 1, 'le SRC de build.sh charge phrases.a1c.js juste après lexicon.a1c.js');
    same(/'src\/content\/lexicon\.a1c\.js',\s*'src\/content\/phrases\.a1c\.js'/.test(text(path.join(ROOT, 'test', 'smoke.js'))), true, 'la liste de test/smoke.js nomme phrases.a1c.js juste après lexicon.a1c.js');
    same([K.PHRASES, K.TILES, K.MAX, K.PER_BATCH], [5, { min: 3, max: 8 }, 40, 6], 'cinq phrases par unité, de 3 à 8 tuiles, 40 candidates au plus, 6 unités par lot');
    same(K.CREDITS, 'unit\tnld\tnld_owner\teng\teng_owner\tfra\tfra_owner\tadapted', 'le crédit a les huit colonnes de tatoeba.tsv, unit pour word');
    same(text(PCREDITS).split(/\r?\n/).filter(l => l && l[0] !== '#'), [K.CREDITS], 'docs/attribution/tatoeba-phrases.tsv : ses commentaires et son en-tête, aucune ligne avant la première fusion');
    same(CP.units.filter(u => u.n >= 13).every(u => (u.phrases || []).length === 0), true, 'le fichier vide ne change rien au cours : aucune unité 13 à 34 n\'a de phrase');

    /* L'extrait : douze phrases ; 504 redit 501 sans casse ni ponctuation et partage ses traductions ; 505 n'a que
       l'anglais, 511 que le français (D17). */
    const tatoebaP = require(path.join(PH, 'tools', 'content', 'tatoeba'));
    const PEXTRACT = path.join(PH, '.cache', 'tatoeba', 'extract.tsv');
    fs.mkdirSync(path.dirname(PEXTRACT), { recursive: true });
    fs.writeFileSync(PEXTRACT, ['# ' + tatoebaP.KEYS.map(k => k + ' ' + cache.PINS[k].sha256).join(' '),
      'nld\t501\tanna\t1\tWie is dat?\t601\t701',
      'nld\t502\t\t0\tWie is dat nu?\t602\t702',
      'nld\t503\tanna\t1\tWaarom nu?\t603\t703',
      'nld\t504\tcarl\t0\twie is dat\t601\t701',
      'nld\t505\tanna\t1\tWanneer is dat?\t605\t',
      'nld\t506\tanna\t1\tWie heeft de muziek?\t606\t706',
      'nld\t507\tanna\t1\tHoe gaat het met de familie?\t607\t707',
      'nld\t508\tanna\t1\tWie ben je?\t608\t708',
      'nld\t509\tanna\t1\tHoe lang is dat?\t609\t709',
      'nld\t510\tanna\t1\tWat wilt u?\t610\t710',
      'nld\t511\tanna\t1\tHoe is het nu?\t\t711',
      'nld\t512\tbob\t0\tDat is waar.\t612\t712',
      'eng\t601\tbob\tWho is that?', 'eng\t602\tbob\tWho is that now?', 'eng\t603\tbob\tWhy now?', 'eng\t605\tbob\tWhen is that?',
      'eng\t606\tbob\tWho has the music?', 'eng\t607\tbob\tHow is the family?', 'eng\t608\tbob\tWho are you?', 'eng\t609\tbob\tHow long is that?',
      'eng\t610\tbob\tWhat do you want?', 'eng\t612\tbob\tThat is true.',
      'fra\t701\tdora\tQui est-ce ?', 'fra\t702\tdora\tQui est-ce maintenant ?', 'fra\t703\tdora\tPourquoi maintenant ?', 'fra\t706\tdora\tQui a la musique ?',
      'fra\t707\tdora\tComment va la famille ?', 'fra\t708\tdora\tQui es-tu ?', 'fra\t709\tdora\tC\'est long comment ?', 'fra\t710\tdora\tQue voulez-vous ?',
      'fra\t711\tdora\tComment ça va maintenant ?', 'fra\t712\t\tC’est vrai.'].join('\n') + '\n');

    /* Split : une ligne par unité, 4 lots de 6 unités au plus ; la ligne de vragen, ses candidates classées. */
    const DP = path.join(PH, 'drafts', 'phrases');
    same(runPh('split.js', [PH, DP]), { code: 0, lines: ['vragen-waar 6', 'landen-kalender 6', 'stad-afspraak 6', 'team-spoed 4'] }, 'Split coupe les 22 unités en 4 lots d\'unités entières');
    const pin = JSON.parse(text(path.join(DP, 'vragen-waar', 'input.json')));
    same(pin.map(r => r.id), ['vragen', 'kunnen', 'doen', 'mensen', 'hoeveel', 'waar'], 'une ligne par unité, l\'id de l\'unité');
    const VR = pin[0];
    same([Object.keys(VR), VR.unit, VR.n, VR.name.en, VR.words.length, VR.words[0], VR.stamp === kit.stamp(kit.loadKind(PH, 'phrases'), K.sourceOf(CP, 'vragen'), CP.NL)],
      [['id', 'stamp', 'copies', 'unit', 'n', 'name', 'words', 'candidates'], 'vragen', 13, 'Questions and small words', 30, 'wie', true], 'une ligne d\'entrée : l\'unité, son numéro, son nom, ses mots, l\'empreinte de la source');
    same(VR.candidates.map(c => c.id), [502, 501, 504, 512, 510, 508, 505, 511],
      'les candidates : les deux traductions d\'abord, puis l\'anglais seul (505) et le français seul (511) ; dans chaque classe, le plus de mots de l\'unité (502 en écrit trois), puis sans je (510 avant 508), de langue maternelle (501 avant 504), moins de tuiles, l\'id');
    same(VR.candidates[0], { id: 502, nl: 'Wie is dat nu?', owner: '', en: [{ id: 602, text: 'Who is that now?', owner: 'bob' }], fr: [{ id: 702, text: 'Qui est-ce maintenant ?', owner: 'dora' }], tiles: 4, words: ['wie', 'nu', 'dat'] },
      'une candidate : ses traductions et leurs auteurs, ses tuiles, les mots de l\'unité qu\'elle écrit, dans l\'ordre de l\'unité');
    same(VR.candidates[6], { id: 505, nl: 'Wanneer is dat?', owner: 'anna', en: [{ id: 605, text: 'When is that?', owner: 'bob' }], fr: [], tiles: 3, words: ['wanneer', 'dat'] }, 'une candidate à une seule traduction : l\'autre liste vide');
    same(pin.slice(1).map(r => r.candidates.length), [0, 0, 0, 0, 0], 'kunnen n\'a plus de candidate : 510 (« wilt », une forme de willen) est à vragen, qui le garde, et une phrase va à une seule ligne ; les quatre autres unités du lot, aucune');

    /* Les règles d'une phrase, à l'unité de vragen : ce que la suite tiendrait à Merge, et que Split a écarté. */
    const uiV = CP.units.findIndex(u => u.id === 'vragen');
    const rulesP = nl => K.rules(nl, uiV, K.tools(ctxP), 's');
    same(rulesP('Wie is dat?'), [], 'une phrase qui suit les règles');
    same(rulesP('Waarom nu?'), ['s has 2 tiles: 3 to 8'], 'de 3 à 8 tuiles : moins, et test/content.js compte un échelon sans exercice');
    same(rulesP('Wie heeft de muziek?'), ['s borrows from a later unit: muziek (vrijetijd)'], 'rien d\'une unité ultérieure, et l\'unité qui l\'enseigne est nommée');
    same(rulesP('Wie is dat ginder?'), ['s uses forms no unit up to « vragen » teaches: ginder'], 'rien que le cours n\'ait enseigné jusqu\'à l\'unité : la règle stricte, les mots-outils exceptés');
    same(rulesP('Wie is dat ginderr?'), ['s uses forms no unit up to « vragen » teaches: ginderr', 's: « ginderr » not a form OpenTaal or flemish.tsv knows'], 'l\'orthographe (test/content.js 1)');
    same(rulesP('Wie is Tom?'), ['s uses forms no unit up to « vragen » teaches: tom', 's names no one by default and holds no {…} token'], 'ni nom par défaut ni jeton');
    same(rulesP('Hoe lang is dat?'), ['s writes « hoe lang »: the course writes the duration « hoelang » (#128)'], 'hoelang, en un mot (test/content.js)');
    same(rulesP('Hoe gaat het met de familie?'), ['s « Hoe gaat het met de familie? » is already the Dutch of familie:p3'], 'pas le néerlandais d\'un élément (course() le refuserait)');
    same(rulesP('Dat is niet waar.'), ['s « Dat is niet waar. » is already an example sentence of overleven:w12'], 'pas une phrase d\'exemple d\'un mot');
    same(rulesP('Wat is de date?'), ['s uses forms no unit up to « vragen » teaches: date', 's: « date » would become Dutch of the course, and units[23].blurb writes it bare in French and in English (test/lang.js 6d.4)'],
      'une forme nouvelle qu\'une prose écrit déjà nue dans les deux langues (test/lang.js 6d.4)');

    /* Check, raison par raison, sur la ligne de vragen. */
    const cand = id => VR.candidates.find(c => c.id === id);
    const take = (id, more) => Object.assign({ src: id, nl: cand(id).nl, en: cand(id).en.length ? cand(id).en[0].text : '', enSrc: cand(id).en.length ? cand(id).en[0].id : null,
      fr: cand(id).fr.length ? cand(id).fr[0].text : '', frSrc: cand(id).fr.length ? cand(id).fr[0].id : null }, more);
    const GOODP = [take(502), take(501), take(512), take(505, { fr: 'Quand est-ce ?' }), take(510, { en: 'What do you want? (formal)' })];
    const whyP = (phrases, more) => K.check(Object.assign({ id: 'vragen', stamp: VR.stamp, phrases }, more), VR, ctxP);
    const withP = (k, d) => GOODP.map((x, i) => (i === k ? Object.assign({}, x, d) : x));
    const ROW = { edited: 'the learner reads the register of u' };
    same(whyP(GOODP, ROW), [], 'cinq phrases prises telles que Tatoeba les écrit, un français écrit (D17), un anglais changé et sa raison : la ligne passe');
    same(whyP(GOODP.slice(0, 4), ROW), ['phrases is a list of 5 phrases, not 4'], 'cinq phrases exactement');
    same(whyP(GOODP, { edited: ' x' }), ['edited is a reason on one line with no space at either end',
      'phrase 5: en « What do you want? (formal) » is not Tatoeba\'s 610, « What do you want? »: take it as written, or say why in edited, on one line with no space at either end'], 'edited sans blanc autour : la raison ne compte pas');
    same(whyP(withP(0, { gap: 'nu' }), ROW), ['phrase 1 has the fields src, nl, en, enSrc, fr, frSrc, not src, nl, en, enSrc, fr, frSrc, gap'], 'les champs d\'une phrase');
    same(whyP(withP(0, { en: 'two\nlines' }), ROW), ['phrase 1: nl, en and fr are each a string on one line with no space at either end'], 'une traduction sur plusieurs lignes, non');
    same(whyP(withP(0, { src: 503, nl: 'Waarom nu?' }), ROW), ['phrase 1: src 503 is not one of the row\'s candidates'], 'une phrase de l\'extrait qui n\'est pas une candidate, non');
    same(whyP(withP(0, { nl: 'Wie is dat nu ?' }), ROW), ['phrase 1: nl is not Tatoeba\'s sentence 502, « Wie is dat nu? »: a phrase is taken as Tatoeba writes it'], 'la phrase telle que Tatoeba l\'écrit');
    same(whyP(withP(0, { enSrc: null }), ROW), ['phrase 1: enSrc is null, but Tatoeba links 602 to 502: take one'], 'null quand Tatoeba lie une traduction, non');
    same(whyP(withP(3, { enSrc: null }), ROW), ['phrase 4: enSrc and frSrc are both null: a phrase keeps at least one translation Tatoeba links'], 'les deux null, non');
    same(whyP(withP(0, { frSrc: 701 }), ROW), ['phrase 1: frSrc 701 is not a translation Tatoeba links to 502'], 'une traduction que Tatoeba ne lie pas à la phrase');
    same(whyP(GOODP), ['phrase 5: en « What do you want? (formal) » is not Tatoeba\'s 610, « What do you want? »: take it as written, or say why in edited, on one line with no space at either end'],
      'une traduction changée sans raison, non');
    same(whyP(withP(4, take(510)), ROW), ['phrase 5: nl says « u » and en « you »: en carries « (formal) » (« (informal, Flemish u) » when fr says tu, « (formal) » otherwise), as test/content.js asks',
      'edited is for a translation that is not Tatoeba\'s, and every linked one is taken as written'], 'un u glosé you sans son étiquette, non ; edited sans traduction changée, non');
    same(whyP(withP(2, take(504)), ROW), ['phrase 3 « wie is dat » repeats phrase 2'], 'deux fois la même phrase, à la casse et à la ponctuation près, non');
    same(whyP(withP(3, { en: 'When is that at 3?' }), ROW), ['phrase 4: en and fr do not hold the same digits'], 'les mêmes chiffres en fr et en en (test/content.js 6)');
    same(whyP(withP(3, { fr: 'C\'est quand ?' }), ROW), ['phrase 4: fr, written or edited for the course, writes a straight apostrophe « \' »: write « ’ »'], 'un côté écrit pour le cours prend l\'apostrophe « ’ », comme le cours');
    same(whyP(withP(3, { fr: 'Quand vient Tom ?' }), ROW), ['phrase 4: en and fr name no one by default and hold no {…} token'], 'ni nom par défaut ni jeton dans les sens');
    same(whyP(withP(2, take(511, { en: 'How is the family?' })), ROW), ['phrase 3: en « How is the family? » shares a sense with familie:p3 « Hoe gaat het met de familie? » (How is the family?), which shares no French sense and no Dutch: give one of them another English, or the French they share'],
      'un anglais qu\'un élément dit déjà sans sens français commun, non (bySense, test/content.js)');
    same(whyP(withP(2, take(511, { en: 'Who is that now?' })), ROW), ['phrase 3: en « Who is that now? » shares a sense with vragen:p0 « Wie is dat nu? » (Who is that now?), which shares no French sense and no Dutch: give one of them another English, or the French they share'],
      'le même anglais pour deux phrases de la ligne, non');
    /* Un passage de Check (un ctx par lot, kit.js) tient les lignes déjà vues : une autre ligne qui dit le même anglais
       sans sens français commun est refusée ; la même ligne relue (retry, change) remplace la précédente. */
    const ctxR = { repo: PH, course: () => CP }, KUN = Object.assign({}, VR, { id: 'kunnen', unit: 'kunnen' });
    const passP = (id, input, phrases) => K.check(Object.assign({ id, stamp: input.stamp, phrases }, ROW), input, ctxR);
    same([passP('vragen', VR, GOODP), passP('vragen', VR, GOODP), passP('kunnen', KUN, withP(2, take(508, { en: 'That is true.' })))],
      [[], [], ['phrase 3: en « That is true. » shares a sense with vragen:p2 « Dat is waar. » (That is true.), which shares no French sense and no Dutch: give one of them another English, or the French they share']],
      'le même anglais dans deux lignes du lot sans sens français commun, non ; la même ligne relue ne se heurte pas à elle-même');
    same([K.readWhole({ phrases: GOODP, edited: 'x' }), K.readWhole({ phrases: [take(502)], edited: 'x' }), K.readWhole({ phrases: [take(502)] })], ['written translation', 'edited translation', ''],
      'la lecture entière : une traduction écrite pour le cours avant une changée (D15, D17), rien sinon');

    /* Le fichier : l'unité absente lève une erreur qui la nomme ; présente, ses phrases y sont rangées, avec src. */
    const withUnit = unit => K.fileLines([{ unit, phrases: GOODP }]).map(l => l + '\n').join('');
    const loadP = (code, units) => { const NLs = { content: { units }, gloss: { pair: g => ({ fr: g.fr, en: g.en }) } }; new Function('NL', code)(NLs); return NLs.content; };
    throws(() => loadP(withUnit('zzz'), [{ id: 'vragen', phrases: [] }]), /phrases\.a1c\.js : les phrases de l’unité « zzz »/, 'le chargement lève une erreur qui nomme l\'unité');
    same(loadP(withUnit('vragen'), [{ id: 'vragen', phrases: [] }]).units[0].phrases.map(p => [p.kind, p.nl, p.fr, p.en, p.src]).slice(0, 2),
      [['phrase', 'Wie is dat nu?', 'Qui est-ce maintenant ?', 'Who is that now?', 502], ['phrase', 'Wie is dat?', 'Qui est-ce ?', 'Who is that?', 501]], 'avec son unité, chaque phrase est rangée dans sa liste, avec son numéro');

    /* Merge refuse deux lignes qui écrivent la même phrase, et un id qu'ids.tsv épingle à une autre phrase. */
    const takeOf = (id, phrases) => ({ id, row: { phrases }, input: VR });
    throws(() => K.write([takeOf('vragen', GOODP), takeOf('kunnen', GOODP)], ctxP), /^kunnen and vragen both write « Wie is dat nu\? »; .*« Wat wilt u\? »: one phrase, one unit$/, 'Merge refuse deux unités qui écrivent la même phrase, en les nommant toutes');
    throws(() => K.write([takeOf('vragen', GOODP), takeOf('kunnen', [take(508, { en: 'That is true.' })])], ctxP),
      /^vragen:p2 « Dat is waar\. » and kunnen:p0 « Wie ben je\? » share the English sense « That is true\. » with no French sense in common: give one of them another English$/,
      'Merge refuse deux unités dont les phrases disent le même anglais sans sens français commun');
    const I2 = copyKit(PH, path.join(TMP, 'frasen-ids'), KIT.concat('docs/attribution'));
    fs.appendFileSync(path.join(I2, 'test', 'data', 'ids.tsv'), 'vragen:p1\tWie is daar?\n');
    throws(() => K.write([takeOf('vragen', GOODP)], { repo: I2, course: () => course(I2) }), /test\/data\/ids\.tsv pins vragen:p1 to « Wie is daar\? », and Merge writes « Wie is dat\? » there/, 'Merge refuse un id qu\'ids.tsv épingle à une autre phrase');

    /* De bout en bout : Split nommé, le lot rédigé et relu, check.js, Merge, les trois fichiers écrits et le cours
       rechargé, Merge relancée à l'identique, un second Split. */
    const E2P = path.join(PH, 'bout-en-bout', 'phrases');
    same(runPh('split.js', [PH, E2P, 'vragen']), { code: 0, lines: ['vragen-waar 1'] }, 'Split nommé coupe une unité');
    const dirP = path.join(E2P, 'vragen-waar'), inpP = JSON.parse(text(path.join(dirP, 'input.json')));
    put(dirP, 'draft.json', [Object.assign({ id: 'vragen', stamp: inpP[0].stamp, phrases: GOODP }, ROW)]);
    put(dirP, 'review.json', [{ id: 'vragen', verdict: 'keep' }]);
    same(runPh('check.js', [dirP]), { code: 0, lines: ['ok input.json 1 rows', 'ok draft.json 1 rows', 'ok review.json 1 keep, 0 dispute'] }, 'le lot, rédigé et relu, passe check.js');
    const emptyP = text(PFILE), idsBefore = text(PIDS), creditsBefore = text(PCREDITS);
    const MERGED_P = ['ok phrases 1 taken, 0 dropped', 'ok phrases.a1c.js 5 phrases in 1 units', 'ok ids.tsv 5 added', 'ok tatoeba-phrases.tsv 5 rows'];
    same(runPh('merge.js', [PH, E2P]), { code: 0, lines: MERGED_P }, 'Merge écrit le fichier, ids.tsv et le crédit');
    const mergedP = text(PFILE);
    ok(mergedP !== emptyP && mergedP.indexOf('  U(\'vragen\', [') > 0 && mergedP.indexOf('P(\'Wanneer is dat?\', { fr: \'Quand est-ce ?\', en: \'When is that?\' }, 505)') > 0, 'phrases.a1c.js tient l\'unité et ses phrases, avec leur numéro');
    const CMP = course(PH), vr = CMP.units.find(u => u.id === 'vragen');
    same([vr.phrases.length, vr.phrases.map(p => p.nl), CMP.byId('vragen:p0').nl, CMP.byId('vragen:p4').en], [5, GOODP.map(d => d.nl), 'Wie is dat nu?', 'What do you want? (formal)'], 'la page chargée a les cinq phrases de vragen, à leurs ids');
    const ieolP = /\r\n/.test(idsBefore) ? '\r\n' : '\n';
    same(text(PIDS), idsBefore + GOODP.map((d, i) => 'vragen:p' + i + '\t' + d.nl + ieolP).join(''), 'ids.tsv : une ligne par phrase, vragen:p0 à p4, aux fins de ligne du fichier');
    const peol = /\r\n/.test(creditsBefore) ? '\r\n' : '\n';
    same(text(PCREDITS), creditsBefore + ['vragen\t502\t-\t602\tbob\t702\tdora\t-', 'vragen\t501\tanna\t601\tbob\t701\tdora\t-', 'vragen\t512\tbob\t612\tbob\t712\t-\t-',
      'vragen\t505\tanna\t605\tbob\t-\t-\tfr', 'vragen\t510\tanna\t610\tbob\t710\tdora\ten'].join(peol) + peol,
    'le crédit : une ligne par phrase, dans l\'ordre du fichier, l\'auteur absent écrit « - », une traduction écrite pour le cours « - » dans ses deux colonnes et sa langue dans adapted, une changée sa langue (D17)');
    same(runPh('merge.js', [PH, E2P]), { code: 0, lines: ['ok phrases 1 taken, 0 dropped', 'ok phrases.a1c.js 5 phrases in 1 units', 'ok ids.tsv 0 added', 'ok tatoeba-phrases.tsv 5 rows'] }, 'Merge relancée écrit la même chose, et n\'ajoute rien à ids.tsv');
    ok(text(PFILE) === mergedP, 'Merge relancée laisse le fichier à l\'identique');
    same(runPh('split.js', [PH, path.join(PH, 'apres', 'phrases')]), { code: 0, lines: ['kunnen-landen 6', 'eten-stad 6', 'vrijetijd-team 6', 'reis-spoed 3'] }, 'un second Split ne coupe plus l\'unité fondue');
    console.log('  phrases        22 unités, 4 lots ; les règles d\'une candidate, chaque garde de Check, le chargement, Merge de bout en bout, relancée, second Split');
  }

  /* ==================================================== le genre phrases-a2 */
  {
    /* tools/content/kinds/phrases-a2.js, frère du genre phrases par la même usine (tools/content/lib/phrases.js), dans un
       dépôt à lui sous la copie : le cours y est celui du dépôt, avec le lexique d'A2 (ses 22 unités) et ses phrases
       vidées (emptyPhrasesA2), A1 gardant les siennes ; un extrait de Tatoeba fait ici, de huit phrases (901 à 908), sous
       les vraies épingles. Split coupe les 22 unités en 4 lots. */
    const PA = path.join(TMP, 'frasen-a2');
    copyKit(ROOT, PA, KIT.concat('docs/attribution'));
    emptyPhrasesA2(PA);
    const runPa = (script, args) => runIn(PA, script, args);
    const K = require(path.join(PA, 'tools', 'content', 'kinds', 'phrases-a2'));
    const K1 = require(path.join(PA, 'tools', 'content', 'kinds', 'phrases'));
    const CA = course(PA), ctxA = { repo: PA, course: () => CA };
    const PAFILE = path.join(PA, 'src', 'content', 'phrases.a2.js'), PAIDS = path.join(PA, 'test', 'data', 'ids.tsv');
    const PACREDITS = path.join(PA, 'docs', 'attribution', 'tatoeba-phrases.a2.tsv');
    const A1FILE = path.join(PA, 'src', 'content', 'phrases.a1c.js'), A1CREDITS = path.join(PA, 'docs', 'attribution', 'tatoeba-phrases.tsv');

    /* Le câblage : la page charge phrases.a2.js juste après lexicon.a2.js (dont les unités gardent phrases: []) ;
       test/smoke.js a sa propre liste. Un fichier absent de l'une d'elles ne charge rien. */
    const srcA = text(path.join(ROOT, 'build.sh')).split(/\r?\n/).map(l => l.trim());
    same(srcA.indexOf('src/content/phrases.a2.js') - srcA.indexOf('src/content/lexicon.a2.js'), 1, 'le SRC de build.sh charge phrases.a2.js juste après lexicon.a2.js');
    same(/'src\/content\/lexicon\.a2\.js',\s*'src\/content\/phrases\.a2\.js'/.test(text(path.join(ROOT, 'test', 'smoke.js'))), true, 'la liste de test/smoke.js nomme phrases.a2.js juste après lexicon.a2.js');
    same(K.UNITS.map(u => u.id), require(path.join(PA, 'tools', 'content', 'kinds', 'words-a2')).UNITS.map(u => u.id), 'les unités du genre sont les 22 de words-a2');
    same([K.UNITS.length, K.HEADER.join('\n').indexOf('phrases.a2.js') > 0, K.HEADER.join('\n').indexOf('phrases.a1c.js'), K.HEADER[0].indexOf('unités 35 à 56') > 0], [22, true, -1, true],
      'l\'en-tête du fichier nomme phrases.a2.js et les unités 35 à 56, jamais phrases.a1c.js');
    same([K.PHRASES, K.TILES, K.MAX, K.PER_BATCH, K.CREDITS], [5, { min: 3, max: 8 }, 40, 6, 'unit\tnld\tnld_owner\teng\teng_owner\tfra\tfra_owner\tadapted'], 'les mêmes mesures que le genre phrases');
    ok(text(PAFILE).replace(/\r\n/g, '\n') === K.fileLines([]).map(l => l + '\n').join(''), 'phrases.a2.js vidé : l\'en-tête, les deux aides et rien d\'autre');
    same(text(PACREDITS).split(/\r?\n/).filter(l => l && l[0] !== '#'), [K.CREDITS], 'docs/attribution/tatoeba-phrases.a2.tsv : ses commentaires et son en-tête, aucune ligne avant la première fusion');
    same(text(path.join(ROOT, 'docs', 'attribution', 'tatoeba-phrases.a2.tsv')).split(/\r?\n/).filter(l => l[0] === '#').join(' ').indexOf('phrases-a2') > 0, true, 'le crédit d\'A2 nomme son genre');
    same(CA.units.filter(u => u.n >= 35).every(u => (u.phrases || []).length === 0), true, 'le fichier vide ne change rien au cours : aucune unité 35 à 56 n\'a de phrase');

    /* A1 reste ce qu'il était : l'usine, appelée pour le genre phrases, récrit phrases.a1c.js à l'octet près ; Split, sur le
       cours du dépôt (chaque unité d'A1 a ses phrases), ne lit pas l'extrait, que ni une copie fraîche ni la CI n'ont. */
    const unitsA1 = K1.UNITS.map(u => ({ unit: u.id, phrases: CA.units.find(x => x.id === u.id).phrases.map(p => ({ nl: p.nl, fr: p.fr, en: p.en, src: p.src })) }));
    same(unitsA1.length, 22, 'le genre phrases a toujours ses 22 unités');
    ok(K1.fileLines(unitsA1).map(l => l + '\n').join('') === text(path.join(ROOT, 'src', 'content', 'phrases.a1c.js')).replace(/\r\n/g, '\n'), 'le genre phrases, par l\'usine, récrit src/content/phrases.a1c.js à l\'octet près');
    const REALP = copyKit(ROOT, path.join(TMP, 'frasen-reel'));
    same(runIn(REALP, 'split.js', [REALP, path.join(REALP, 'drafts', 'phrases')]), { code: 0, lines: [] }, 'sur le cours du dépôt, Split phrases ne coupe rien : aucune unité d\'A1 n\'est sans phrase, et l\'extrait n\'est pas lu');

    /* L'extrait : huit phrases. 905 n'a que l'anglais (D17) ; 907 écrit « ding », d'une unité ultérieure à woordjes ;
       908 écrit un mot de gaanworden (veranderen) et un de dingen (mensen) ; 901 n'est pas d'un auteur de langue maternelle ;
       902 écrit jouw. Chaque phrase a sa traduction anglaise 1000 + n et sa française 2000 + n. */
    const tatoebaA = require(path.join(PA, 'tools', 'content', 'tatoeba'));
    const AEXTRACT = path.join(PA, '.cache', 'tatoeba', 'extract.tsv');
    const HEAD = '# ' + tatoebaA.KEYS.map(k => k + ' ' + cache.PINS[k].sha256).join(' ');
    fs.mkdirSync(path.dirname(AEXTRACT), { recursive: true });
    fs.writeFileSync(AEXTRACT, [HEAD,
      'nld\t901\tcarl\t0\tDat is gewoon zo.\t1901\t2901',
      'nld\t902\tanna\t1\tIk heb jouw boek.\t1902\t2902',
      'nld\t903\tanna\t1\tDat is precies zo.\t1903\t2903',
      'nld\t904\tanna\t1\tDat is zelfs waar.\t1904\t2904',
      'nld\t905\tanna\t1\tHij is net thuis.\t1905\t',
      'nld\t906\tanna\t1\tHet is vooral mooi.\t1906\t2906',
      'nld\t907\tanna\t1\tDat is gewoon een ding.\t1907\t2907',
      'nld\t908\tanna\t1\tKunnen mensen veranderen?\t1908\t2908',
      'nld\t909\tanna\t1\tDe man is gewoon thuis\t1909\t2909',
      'eng\t1901\tbob\tThat is just so.', 'eng\t1902\tbob\tI have your book.', 'eng\t1903\tbob\tThat is exactly so.', 'eng\t1904\tbob\tThat is even true.',
      'eng\t1905\tbob\tHe just got home.', 'eng\t1906\tbob\tIt is mostly beautiful.', 'eng\t1907\tbob\tThat is just a thing.', 'eng\t1908\tbob\tCan people change?', 'eng\t1909\tbob\tThe man is just at home',
      'fra\t2901\tdora\tC’est comme ça.', 'fra\t2902\tdora\tJ’ai ton livre.', 'fra\t2903\tdora\tC’est exactement ça.', 'fra\t2904\tdora\tC’est même vrai.',
      'fra\t2906\tdora\tC’est surtout beau.', 'fra\t2907\tdora\tC’est juste une chose.', 'fra\t2908\tdora\tLes gens peuvent-ils changer ?', 'fra\t2909\tdora\tL’homme est simplement chez lui'].join('\n') + '\n');

    /* Split : une ligne par unité, 4 lots de 6 unités au plus ; Split nommé refuse une unité d'A1 ; la ligne de woordjes,
       ses candidates classées ; 908 reste à gaanworden seule, que dingen écrit aussi (une phrase, une ligne). */
    const DA = path.join(PA, 'drafts', 'phrases-a2');
    same(runPa('split.js', [PA, DA]), { code: 0, lines: ['woordjes-praten 6', 'liefde-werkzoeken 6', 'geld-auto 6', 'sport-nieuws 4'] }, 'Split coupe les 22 unités en 4 lots d\'unités entières');
    const ain = JSON.parse(text(path.join(DA, 'woordjes-praten', 'input.json')));
    same(ain.map(r => r.id), ['woordjes', 'gaanworden', 'lichaam', 'tijdstip', 'karakter', 'praten'], 'une ligne par unité, l\'id de l\'unité');
    const WO = ain[0];
    same([Object.keys(WO), WO.unit, WO.n, WO.stamp === kit.stamp(kit.loadKind(PA, 'phrases-a2'), K.sourceOf(CA, 'woordjes'), CA.NL)], [['id', 'stamp', 'copies', 'unit', 'n', 'name', 'words', 'candidates'], 'woordjes', 35, true],
      'une ligne d\'entrée : l\'unité, son numéro, l\'empreinte de la source');
    ok(WO.candidates.some(c => c.id === 905), 'fixture 905 « Hij is net thuis. » n\'est plus candidate de woordjes : le cours l\'écrit désormais (src/content) ; en prendre une autre que le cours n\'a pas, ni l\'extrait de Tatoeba, ni les brouillons');
    same(WO.candidates.map(c => c.id), [903, 901, 904, 906, 902, 905],
      'les candidates : les deux traductions d\'abord, puis l\'anglais seul (905) ; dans chaque classe, le plus de mots de l\'unité (903 et 901 en écrivent deux), puis sans jouw (902 après 906), de langue maternelle (903 avant 901), moins de tuiles, l\'id');
    same(WO.candidates.some(c => c.id === 909), false, '909 (« De man is gewoon thuis », sans point final) ne fait pas partie des candidates : Check la refuserait, son néerlandais devant être celui de Tatoeba');
    same(WO.candidates[5], { id: 905, nl: 'Hij is net thuis.', owner: 'anna', en: [{ id: 1905, text: 'He just got home.', owner: 'bob' }], fr: [], tiles: 4, words: ['thuis', 'net'] }, 'une candidate à une seule traduction : l\'autre liste vide');
    const IN2 = JSON.parse(text(path.join(DA, 'liefde-werkzoeken', 'input.json')));
    same([ain[1].candidates.map(c => c.id), IN2.find(r => r.id === 'dingen').candidates.map(c => c.id)], [[908], [907]], '908 reste à gaanworden seule ; dingen garde 907, qui écrit « ding »');
    same(runPa('split.js', [PA, path.join(PA, 'refus', 'phrases-a2'), 'vragen']).code, 1, 'Split nommé refuse une unité d\'A1 : vragen n\'est pas une unité du genre');

    /* Les règles d'une phrase, à l'unité de woordjes : ce que la suite tiendrait à Merge, et que Split a écarté. */
    const uiW = CA.units.findIndex(u => u.id === 'woordjes');
    const rulesA = nl => K.rules(nl, uiW, K.tools(ctxA), 's');
    same(rulesA('Dat is gewoon zo.'), [], 'une phrase qui suit les règles');
    same(rulesA('Dat is gewoon een ding.'), ['s borrows from a later unit: ding (dingen)'], 'rien d\'une unité ultérieure, et l\'unité qui l\'enseigne est nommée');
    same(rulesA('Dat is gewoon zo, merk.').filter(w => /6d\.3/.test(w)), ['s: « merk » would become Dutch of the course, and test/lang.js 6d.3 then refuses its QUOTE_OK exception (test/lib/quoted.js)'], 'un mot de QUOTE_OK ne devient pas néerlandais (6d.3)');
    same(rulesA('Kunnen mensen veranderen?').length, 1, 'une phrase qui écrit un mot de gaanworden n\'est pas une candidate de woordjes');

    /* Check, raison par raison, sur la ligne de woordjes. */
    const cand = id => WO.candidates.find(c => c.id === id) || { nl: '', en: [], fr: [] };
    const take = (id, more) => Object.assign({ src: id, nl: cand(id).nl, en: cand(id).en.length ? cand(id).en[0].text : '', enSrc: cand(id).en.length ? cand(id).en[0].id : null,
      fr: cand(id).fr.length ? cand(id).fr[0].text : '', frSrc: cand(id).fr.length ? cand(id).fr[0].id : null }, more);
    const GOODA = [take(903), take(901), take(904), take(905, { fr: 'Je viens d’arriver.' }), take(906, { en: 'It is especially beautiful.' })];
    const whyA = (phrases, more) => K.check(Object.assign({ id: 'woordjes', stamp: WO.stamp, phrases }, more), WO, ctxA);
    const withA = (k, d) => GOODA.map((x, i) => (i === k ? Object.assign({}, x, d) : x));
    const ROWA = { edited: 'the learner reads especially, not mostly' };
    same(whyA(GOODA, ROWA), [], 'cinq phrases prises telles que Tatoeba les écrit, un français écrit (D17), un anglais changé et sa raison : la ligne passe');
    same(whyA(GOODA.slice(0, 4), ROWA), ['phrases is a list of 5 phrases, not 4'], 'cinq phrases exactement');
    same(whyA(withA(3, { fr: 'La maison est là' }), ROWA).map(m => m.replace(/ \(.*\): /, ' (…): ')),
      ['phrase 4: test/smoke.js ARTICLES would cut fr « La maison est là » to « maison est là » (…): end the phrase with . ! ? or …'],
      'un français écrit que test/smoke.js ARTICLES amputerait de son article, non');
    same(whyA(withA(3, { fr: 'La maison est là.' }), ROWA), [], 'terminé par un point, il passe : l\'article reste');

    /* Le fichier : l'unité absente lève une erreur qui la nomme (phrases.a2.js, jamais phrases.a1c.js). */
    const withUnit = unit => K.fileLines([{ unit, phrases: GOODA }]).map(l => l + '\n').join('');
    const loadA = (code, units) => { const NLs = { content: { units }, gloss: { pair: g => ({ fr: g.fr, en: g.en }) } }; new Function('NL', code)(NLs); return NLs.content; };
    throws(() => loadA(withUnit('zzz'), [{ id: 'woordjes', phrases: [] }]), /phrases\.a2\.js : les phrases de l’unité « zzz »/, 'le chargement lève une erreur qui nomme l\'unité et phrases.a2.js');
    same(loadA(withUnit('woordjes'), [{ id: 'woordjes', phrases: [] }]).units[0].phrases.map(p => p.src), [903, 901, 904, 905, 906], 'avec son unité, chaque phrase est rangée dans sa liste, avec son numéro');

    /* De bout en bout : Split nommé, le lot rédigé et relu, check.js, Merge, les trois fichiers écrits et le cours
       rechargé, Merge relancée à l'identique, A1 intact, un second Split. */
    const E2A = path.join(PA, 'bout-en-bout', 'phrases-a2');
    same(runPa('split.js', [PA, E2A, 'woordjes']), { code: 0, lines: ['woordjes-praten 1'] }, 'Split nommé coupe une unité');
    const dirA = path.join(E2A, 'woordjes-praten'), inpA = JSON.parse(text(path.join(dirA, 'input.json')));
    put(dirA, 'draft.json', [Object.assign({ id: 'woordjes', stamp: inpA[0].stamp, phrases: GOODA }, ROWA)]);
    put(dirA, 'review.json', [{ id: 'woordjes', verdict: 'keep' }]);
    same(runPa('check.js', [dirA]), { code: 0, lines: ['ok input.json 1 rows', 'ok draft.json 1 rows', 'ok review.json 1 keep, 0 dispute'] }, 'le lot, rédigé et relu, passe check.js');
    const bytes = f => fs.readFileSync(f);
    const same5 = [PAFILE, PAIDS, PACREDITS, A1FILE, A1CREDITS];
    const before = same5.map(bytes);
    /* Merge d'une unité d'A1 par le genre phrases-a2 : aucune unité du genre, aucune phrase écrite, rien ne bouge. */
    same(K.write([{ id: 'vragen', row: { phrases: GOODA }, input: WO }], { repo: PA, course: () => CA }),
      ['ok phrases.a2.js 0 phrases in 0 units', 'ok ids.tsv 0 added', 'ok tatoeba-phrases.a2.tsv 0 rows'], 'Merge d\'une unité d\'A1 par phrases-a2 n\'écrit aucune phrase');
    same(same5.map(bytes).map((b, i) => b.equals(before[i])), [true, true, true, true, true], 'et ne change aucun des cinq fichiers : phrases.a2.js, ids.tsv, le crédit d\'A2, phrases.a1c.js et le crédit d\'A1');
    const MERGED_A = ['ok phrases-a2 1 taken, 0 dropped', 'ok phrases.a2.js 5 phrases in 1 units', 'ok ids.tsv 5 added', 'ok tatoeba-phrases.a2.tsv 5 rows'];
    same(runPa('merge.js', [PA, E2A]), { code: 0, lines: MERGED_A }, 'Merge écrit le fichier, ids.tsv et le crédit');
    const after = same5.map(bytes);
    same(after.map((b, i) => b.equals(before[i])), [false, false, false, true, true], 'Merge change phrases.a2.js, ids.tsv et le crédit d\'A2, et laisse les deux fichiers d\'A1 à l\'octet près');
    const mergedA = text(PAFILE);
    ok(mergedA.indexOf('  U(\'woordjes\', [') > 0 && mergedA.indexOf('P(\'Hij is net thuis.\', { fr: \'Je viens d’arriver.\', en: \'He just got home.\' }, 905)') > 0, 'phrases.a2.js tient l\'unité et ses phrases, avec leur numéro');
    const CMA = course(PA), wo = CMA.units.find(u => u.id === 'woordjes');
    same([wo.phrases.length, wo.phrases.map(p => p.nl), CMA.byId('woordjes:p0').nl, CMA.byId('woordjes:p4').en], [5, GOODA.map(d => d.nl), 'Dat is precies zo.', 'It is especially beautiful.'], 'la page chargée a les cinq phrases de woordjes, à leurs ids');
    const ieolA = /\r\n/.test(before[1].toString()) ? '\r\n' : '\n';
    same(text(PAIDS), before[1].toString() + GOODA.map((d, i) => 'woordjes:p' + i + '\t' + d.nl + ieolA).join(''), 'ids.tsv : une ligne par phrase, woordjes:p0 à p4, aux fins de ligne du fichier');
    const aeol = /\r\n/.test(before[2].toString()) ? '\r\n' : '\n';
    same(text(PACREDITS), before[2].toString() + ['woordjes\t903\tanna\t1903\tbob\t2903\tdora\t-', 'woordjes\t901\tcarl\t1901\tbob\t2901\tdora\t-', 'woordjes\t904\tanna\t1904\tbob\t2904\tdora\t-',
      'woordjes\t905\tanna\t1905\tbob\t-\t-\tfr', 'woordjes\t906\tanna\t1906\tbob\t2906\tdora\ten'].join(aeol) + aeol, 'le crédit d\'A2 : une ligne par phrase, une traduction écrite « - » dans ses deux colonnes, une changée sa langue');
    same(runPa('merge.js', [PA, E2A]), { code: 0, lines: ['ok phrases-a2 1 taken, 0 dropped', 'ok phrases.a2.js 5 phrases in 1 units', 'ok ids.tsv 0 added', 'ok tatoeba-phrases.a2.tsv 5 rows'] }, 'Merge relancée écrit la même chose, et n\'ajoute rien à ids.tsv');
    same(same5.map(bytes).map((b, i) => b.equals(after[i])), [true, true, true, true, true], 'Merge relancée laisse chacun des cinq fichiers à l\'octet près');
    same(runPa('split.js', [PA, path.join(PA, 'apres', 'phrases-a2')]), { code: 0, lines: ['gaanworden-liefde 6', 'dingen-geld 6', 'project-sport 6', 'klachten-nieuws 3'] }, 'un second Split ne coupe plus l\'unité fondue');

    /* Une phrase, une ligne : sur une copie du cours du dépôt, sans phrase d'A2, et un extrait de quarante phrases que
       gaanworden seule écrit et classe d'abord, plus 908 en anglais seul (41e pour gaanworden). Une unité ne prend que les
       candidates qu'elle garde, ses 40 premières : 908 reste libre, et dingen la prend. */
    emptyPhrasesA2(REALP);
    const tatoebaR = require(path.join(REALP, 'tools', 'content', 'tatoeba'));
    fs.mkdirSync(path.join(REALP, '.cache', 'tatoeba'), { recursive: true });
    const forty = Array.from({ length: 40 }, (_, i) => i + 1);
    fs.writeFileSync(path.join(REALP, '.cache', 'tatoeba', 'extract.tsv'), ['# ' + tatoebaR.KEYS.map(k => k + ' ' + cache.PINS[k].sha256).join(' ')]
      .concat(forty.map(i => 'nld\t' + (1000 + i) + '\tanna\t1\tWij veranderen niet.\t' + (3000 + i) + '\t' + (4000 + i)))
      .concat(forty.map(i => 'eng\t' + (3000 + i) + '\tbob\tWe do not change.'), forty.map(i => 'fra\t' + (4000 + i) + '\tdora\tNous ne changeons pas.'),
        ['nld\t908\tanna\t1\tKunnen mensen veranderen?\t1908\t', 'eng\t1908\tbob\tCan people change?']).join('\n') + '\n');
    const D40 = path.join(REALP, 'drafts40', 'phrases-a2');
    same(runIn(REALP, 'split.js', [REALP, D40]).code, 0, 'Split sur quarante phrases');
    const inGa = JSON.parse(text(path.join(D40, 'woordjes-praten', 'input.json'))).find(r => r.id === 'gaanworden').candidates.map(c => c.id);
    const inDi = JSON.parse(text(path.join(D40, 'liefde-werkzoeken', 'input.json'))).find(r => r.id === 'dingen').candidates.map(c => c.id);
    same([inGa, inDi], [forty.map(i => 1000 + i), [908]], 'gaanworden prend ses quarante premières, pas 908 ; dingen prend 908, qu\'aucune ligne ne gardait');

    /* Le crédit : test/content.js refuse une phrase d'A2 créditée dans le fichier d'A1 seulement, et le crédit d'A1 d'une
       phrase que phrases.a1c.js n'a pas. */
    const CC = copyKit(ROOT, path.join(TMP, 'frasen-credit'), KIT.concat('docs/attribution', 'test/content.js'));
    emptyPhrasesA2(CC);
    const ccFile = path.join(CC, 'src', 'content', 'phrases.a2.js'), ccLines = text(ccFile).split('\n');
    ccLines.splice(ccLines.length - 2, 0, '', '  U(\'woordjes\', [', '    P(\'Dat is gewoon zo.\', { fr: \'C’est comme ça.\', en: \'That is just so.\' }, 901)', '  ]);');
    fs.writeFileSync(ccFile, ccLines.join('\n'));
    fs.appendFileSync(path.join(CC, 'docs', 'attribution', 'tatoeba-phrases.tsv'), 'woordjes\t901\tanna\t1901\tbob\t2901\tdora\t-\n');
    const cc = spawnSync(process.execPath, [path.join(CC, 'test', 'content.js'), CC], { encoding: 'utf8' }).stdout || '';
    same([cc.indexOf('n’est pas créditée dans docs/attribution/tatoeba-phrases.a2.tsv') > 0, cc.indexOf('docs/attribution/tatoeba-phrases.tsv crédite la phrase 901 de l’unité « woordjes », qui n’est pas dans src/content/phrases.a1c.js') > 0], [true, true],
      'content.js refuse une phrase d’A2 créditée dans le fichier d’A1 seulement');
    console.log('  phrases-a2     22 unités, 4 lots ; l\'usine, A1 à l\'octet près, une phrase une ligne, les gardes de Check, le chargement, Merge de bout en bout, relancée, second Split, le crédit');
  }

  /* ==================================================== la correction d'une phrase fondue */
  {
    /* tools/content/kinds/examples.js : une phrase d'exemple fondue se corrige par une ligne rebâtie depuis le cours (D105,
       #191). Un Split nommé coupe un mot qui a ses phrases sourcées avec current, sa liste telle que src/content/sourced.js la
       tient, et ses candidates tiennent toujours les phrases de Tatoeba de current ; un mot dont les phrases sont écrites à la
       main (src/content/examples.js) ne se coupe pas. Merge remplace la liste, skip la laisse, et le crédit ne change que dans
       les lignes du mot. L'empreinte ne couvre pas les phrases sourcées : Merge refuse un mot dont le cours ne tient plus ni
       current ni la liste corrigée. Les genres examples-gen, phrases et phrases-a2 suivent la même règle, et un côté que le
       cours écrit ou change prend « ’ » (D109, #192). Une copie du dépôt dont le cours est le vrai, sauf les mots et l'unité
       que ces contrôles corrigent, remis à ce qu'ils tenaient avant la fusion des corrections du plan 7 : la fusion du vrai
       cours ne les fait pas bouger. Et un extrait de Tatoeba fait ici, sous les vraies épingles, des phrases que les
       corrections lisent. */
    const WP = path.join(TMP, 'corrections-phrases');
    copyKit(ROOT, WP, KIT.concat('docs/attribution'));
    const runWp = (script, args) => runIn(WP, script, args);
    const KE = require(path.join(WP, 'tools', 'content', 'kinds', 'examples'));
    const KP = require(path.join(WP, 'tools', 'content', 'kinds', 'phrases'));
    const SRCW = path.join(WP, 'src', 'content', 'sourced.js'), CREDW = path.join(WP, 'docs', 'attribution', 'tatoeba.tsv');
    const PHW = path.join(WP, 'src', 'content', 'phrases.a1c.js'), PCRW = path.join(WP, 'docs', 'attribution', 'tatoeba-phrases.tsv'), IDW = path.join(WP, 'test', 'data', 'ids.tsv');
    const PHA = path.join(WP, 'src', 'content', 'phrases.a2.js'), PCRA = path.join(WP, 'docs', 'attribution', 'tatoeba-phrases.a2.tsv');
    /* Les phrases d'une unité telles que le fichier du genre les écrit. */
    const phrasesOf = (C, unit) => C.units.find(u => u.id === unit).phrases.map(p => ({ nl: p.nl, fr: p.fr, en: p.en, src: p.src }));
    const REIS = [{ nl: 'Ik ben toerist.', fr: 'Je suis touriste.', en: 'I\'m a tourist.', src: 514770 },
      { nl: 'Neem een taxi naar het hotel.', fr: 'Prenez un taxi jusqu\'à l\'hôtel.', en: 'Take a taxi to the hotel.', src: 377869 },
      { nl: 'Dit is mijn kamer.', fr: 'Voici ma chambre.', en: 'This is my room.', src: 7904231 },
      { nl: 'Reis je alleen?', fr: 'Voyages-tu seul ?', en: 'Are you traveling alone?', src: 11872634 },
      { nl: 'Mag ik uw paspoort, alstublieft?', fr: 'Puis-je voir votre passeport s\'il vous plaît ?', en: 'May I see your passport, please? (formal)', src: 638476 }];
    /* phrases.a1c.js récrit, les phrases d'unit remises à phrases, celles des autres unités telles que le cours les tient. */
    const eolPh = /\r\n/.test(text(PHW)) ? '\r\n' : '\n';
    const pinPhrases = (unit, phrases) => {
      const C = course(WP);
      fs.writeFileSync(PHW, KP.fileLines(KP.UNITS.map(u => ({ unit: u.id, phrases: u.id === unit ? phrases : phrasesOf(C, u.id) }))).map(l => l + eolPh).join(''));
    };
    pinPhrases('reis', REIS);
    const ELF = { nl: 'Ik kom vandaag om elf uur.', fr: 'Je viens aujourd\'hui à onze heures.', en: 'I am coming at eleven o\'clock today.', gap: 'elf', src: 'gen' };
    table.update(SRCW, { elf: [ELF] });
    /* Les lignes d'un mot (ou d'une unité) dans un crédit rangé par mot, remises à lines, à leur place. */
    const creditOf = (file, word, lines) => {
      const all = text(file).split(/\r?\n/), eol = /\r\n/.test(text(file)) ? '\r\n' : '\n', mine = l => l.split('\t')[0] === word, at = all.findIndex(mine);
      fs.writeFileSync(file, all.slice(0, at).concat(lines, all.slice(at).filter(l => !mine(l))).join(eol));
    };
    /* Les lignes de crédit de reis telles que ses cinq phrases les tenaient, avec les liens que l'extrait ci-dessous donne. */
    creditOf(PCRW, 'reis', ['reis\t514770\tPaulP\t3856063\tCK\t514787\tMicsmithel\t-', 'reis\t377869\tDorenda\t33354\tBlaz\t338443\tSprachprofi\t-',
      'reis\t7904231\tMarijnKp\t1273375\tCK\t1272734\tsacredceltic\t-', 'reis\t11872634\tSlam4\t6630731\tHybrid\t6632895\tGB3\t-',
      'reis\t638476\tCitrine\t35267\tCK\t431727\tEdouard\ten fr']);
    /* Le nombre de lignes d'un crédit, ni « # » ni l'en-tête des colonnes. */
    const creditRows = (file, header) => text(file).split(/\r?\n/).filter(l => l && l[0] !== '#' && l !== header).length;
    const MIDDAG = [{ nl: 'Het was heel heet deze middag.', fr: 'Il a fait très chaud cet après-midi.', en: 'It was very hot this afternoon.', gap: 'middag', src: 1622171 },
      { nl: 'Heb je morgen middag iets te doen?', fr: 'Tu es occupé demain après-midi ?', en: 'Are you busy tomorrow afternoon?', gap: 'middag', src: 7275276 }];
    table.update(SRCW, { 'de middag': MIDDAG });
    creditOf(CREDW, 'de middag', ['de middag\t1622171\tGlobetrotter\t242543\tCK\t6461312\tAiji\t-', 'de middag\t7275276\tPaulP\t323148\tCK\t1009631\telgranjuego\t-']);
    const tatoebaW = require(path.join(WP, 'tools', 'content', 'tatoeba'));
    fs.mkdirSync(path.join(WP, '.cache', 'tatoeba'), { recursive: true });
    fs.writeFileSync(path.join(WP, '.cache', 'tatoeba', 'extract.tsv'), ['# ' + tatoebaW.KEYS.map(k => k + ' ' + cache.PINS[k].sha256).join(' '),
      'nld\t847797\tVulgaris\t0\tHet was bijna middag.\t33292\t',
      'nld\t1622171\tGlobetrotter\t1\tHet was heel heet deze middag.\t242543\t6461312,6461313',
      'nld\t7118926\tMicsmithel\t1\tEr is geen stroom meer.\t\t4322695',
      'nld\t7275276\tPaulP\t1\tHeb je morgen middag iets te doen?\t323148\t1009631',
      'nld\t10299580\tMicsmithel\t1\tHij is tegen de middag terug.\t\t8685255',
      'eng\t33292\tCK\tIt was nearly noon.', 'eng\t242543\tCK\tIt was very hot this afternoon.', 'eng\t323148\tCK\tAre you busy tomorrow afternoon?',
      'fra\t1009631\telgranjuego\tTu es occupé demain après-midi ?', 'fra\t4322695\tgillux\tY a plus de jus.', 'fra\t6461312\tAiji\tIl a fait très chaud cet après-midi.',
      'fra\t6461313\tAiji\tIl faisait très chaud cette après-midi.', 'fra\t8685255\tJulien_PDC\tIl revient pour midi.',
      /* reis, l'unité 32, et woordjes, la 35 : leurs cinq phrases, avec les traductions que leur crédit nomme. */
      'nld\t514770\tPaulP\t1\tIk ben toerist.\t3856063\t514787', 'nld\t377869\tDorenda\t1\tNeem een taxi naar het hotel.\t33354\t338443',
      'nld\t7904231\tMarijnKp\t1\tDit is mijn kamer.\t1273375\t1272734', 'nld\t11872634\tSlam4\t1\tReis je alleen?\t6630731\t6632895',
      'nld\t638476\tCitrine\t1\tMag ik uw paspoort, alstublieft?\t35267\t431727',
      'eng\t3856063\tCK\tI\'m a tourist.', 'eng\t33354\tBlaz\tTake a taxi to the hotel.', 'eng\t1273375\tCK\tThis is my room.', 'eng\t6630731\tHybrid\tAre you traveling alone?',
      'eng\t35267\tCK\tMay I see your passport, please?',
      'fra\t514787\tMicsmithel\tJe suis touriste.', 'fra\t338443\tSprachprofi\tPrenez un taxi jusqu\'à l\'hôtel.', 'fra\t1272734\tsacredceltic\tVoici ma chambre.',
      'fra\t6632895\tGB3\tVoyages-tu seul ?', 'fra\t431727\tEdouard\tPuis-je voir votre passeport s\'il vous plait ?',
      'nld\t4722699\tOpenSystemenHOGent\t1\tWacht gewoon even.\t4719524\t810281', 'nld\t7918776\tPaulP\t1\tKennen jullie hen?\t3913979\t8974660',
      'nld\t3218834\tsimonbr\t1\tDeze zijn van mij.\t2252705\t3252106', 'nld\t8591550\tMicsmithel\t1\tWanneer komt die aan?\t280089\t4901031',
      'nld\t13147100\tPaulP\t1\tDat had ik nu net nodig.\t749589\t2217937',
      'eng\t4719524\tdhirensahu\tJust wait a little while.', 'eng\t3913979\tCH\tDo you guys know them?', 'eng\t2252705\tCK\tThese are mine.', 'eng\t280089\tCK\tWhen does it arrive?',
      'eng\t749589\tSerhiy\tThat\'s just what I needed.',
      'fra\t810281\tsacredceltic\tAttends une minute.', 'fra\t8974660\tMicsmithel\tLes connaissez-vous ?', 'fra\t3252106\tsacredceltic\tCe sont les miens.',
      'fra\t4901031\tsacredceltic\tQuand arrive-t-il ?', 'fra\t2217937\tsacredceltic\tC\'est précisément ce qu\'il me fallait.',
      /* Trois phrases faites ici, sous des numéros que Tatoeba n'a pas : deux trop longues (plus de 8 tuiles), que les
         classements écartent, l'une pour « de middag », l'autre pour reis ; et une que le classement garde pour « verstaan »,
         un mot aux phrases écrites à la main. */
      'nld\t90000001\tanna\t1\tHet was deze middag heel erg heet in de grote stad bij ons.\t\t',
      'nld\t90000002\tanna\t1\tDit is mijn kamer in het hotel bij de zee en de haven.\t\t',
      'nld\t90000003\tanna\t1\tIk kan u niet verstaan.\t\t'].join('\n') + '\n');
    const CW = course(WP), kindE = kit.loadKind(WP, 'examples');

    /* Split nommé : tijdstip:w5, « de middag », que Tatoeba montrait l'après-midi (#191) ; un mot aux phrases écrites à la main, non. */
    const DX = path.join(WP, 'drafts', 'examples'), LX = path.join(DX, 'tijdstip');
    same(runWp('split.js', [WP, DX, 'tijdstip:w5']), { code: 0, lines: ['tijdstip 1'] }, 'examples : un Split nommé de tijdstip:w5, un mot qui a ses phrases sourcées, le coupe');
    const inX = rowsOf(DX, 'tijdstip'), rowX = inX[0] || {};
    same([Object.keys(rowX), rowX.stamp === kit.stamp(kindE, CW.byId('tijdstip:w5'), CW.NL), rowX.current],
      [['id', 'stamp', 'copies', 'nl', 'unit', 'art', 'meaning', 'current', 'candidates'], true, MIDDAG], 'examples : la ligne porte current, les deux phrases de « de middag » telles que sourced.js les tient');
    same((rowX.candidates || []).map(c => c.id), [1622171, 7275276, 847797, 10299580], 'examples : ses candidates tiennent les phrases de current et les deux du midi, 847797 et 10299580');
    /* L'extrait a une phrase que le classement garde pour « verstaan » (90000003) : seule la garde des phrases écrites à la
       main le refuse. */
    same(runWp('split.js', [WP, path.join(WP, 'refus', 'examples'), 'overleven:w16']), { code: 1, lines: ['fail examples overleven:w16: not a row the kind\'s split cuts'] },
      'examples : un mot dont les phrases sont écrites à la main (src/content/examples.js, « verstaan ») ne se coupe pas, même avec une candidate');

    /* Merge : les deux phrases du midi remplacent les deux de l'après-midi ; sourced.js ne change que d'une ligne, le crédit que
       des lignes du mot ; relancée, rien. */
    const NOON = [{ src: 847797, nl: 'Het was bijna middag.', gap: 'middag', en: 'It was nearly noon.', enSrc: 33292, fr: 'Il était presque midi.', frSrc: null },
      { src: 10299580, nl: 'Hij is tegen de middag terug.', gap: 'middag', en: 'He will be back around noon.', enSrc: null, fr: 'Il revient pour midi.', frSrc: 8685255 }];
    draftC(LX, 'tijdstip:w5', rowX.stamp, { sentences: NOON });
    same(runWp('check.js', [LX]), { code: 0, lines: ['ok input.json 1 rows', 'ok draft.json 1 rows', 'ok review.json 1 keep, 0 dispute'] }, 'examples : la correction passe Check');
    const srcWas = text(SRCW), credWas = text(CREDW), nCred = creditRows(CREDW, KE.CREDITS);
    const MERGED_X = ['ok examples 1 taken, 0 dropped', 'ok sourced.js 1 set, 0 removed', 'ok tatoeba.tsv ' + nCred + ' rows'];
    same(runWp('merge.js', [WP, DX]), { code: 0, lines: MERGED_X }, 'examples : la correction se fond');
    same(changedLines(srcWas, text(SRCW)), ['  \'de middag\': [{ nl: \'Het was bijna middag.\', fr: \'Il était presque midi.\', en: \'It was nearly noon.\', gap: \'middag\', src: 847797 }, ' +
      '{ nl: \'Hij is tegen de middag terug.\', fr: \'Il revient pour midi.\', en: \'He will be back around noon.\', gap: \'middag\', src: 10299580 }],'], 'examples : sourced.js ne diffère que de la ligne de « de middag »');
    same(changedLines(credWas, text(CREDW)), ['de middag\t847797\tVulgaris\t33292\tCK\t-\t-\tfr', 'de middag\t10299580\tMicsmithel\t-\t-\t8685255\tJulien_PDC\ten'],
      'examples : le crédit ne change que dans les lignes de « de middag »');
    const srcFixed = text(SRCW), credFixed = text(CREDW);
    same(runWp('merge.js', [WP, DX]), { code: 0, lines: MERGED_X }, 'examples : relancée, Merge de la correction se fond encore');
    same([text(SRCW) === srcFixed, text(CREDW) === credFixed], [true, true], 'examples : relancée, Merge laisse sourced.js et le crédit octet pour octet');

    /* skip : la ligne d'une correction sans phrase laisse l'entrée telle qu'elle est. */
    const DS = path.join(WP, 'garde', 'examples');
    same(runWp('split.js', [WP, DS, 'tijdstip:w5']), { code: 0, lines: ['tijdstip 1'] }, 'examples : un second Split nommé coupe le mot corrigé');
    const inS = rowsOf(DS, 'tijdstip');
    same((inS[0] || {}).current, NOON.map(d => ({ nl: d.nl, fr: d.fr, en: d.en, gap: d.gap, src: d.src })), 'examples : son current est la liste corrigée, telle que le cours la tient');
    draftC(path.join(DS, 'tijdstip'), 'tijdstip:w5', (inS[0] || {}).stamp, { sentences: [], skip: 'the course keeps its two noon sentences' });
    /* Le crédit n'est récrit que si une phrase est prise : une ligne que sourced.js ne tient pas (celle d'un autre) reste. */
    fs.writeFileSync(CREDW, credFixed + 'orphan\t1\tsomeone\t-\t-\t-\t-\t-' + (/\r\n/.test(credFixed) ? '\r\n' : '\n'));
    const credOrphan = text(CREDW);
    same(runWp('merge.js', [WP, DS]), { code: 0, lines: ['ok examples 1 taken, 0 dropped', 'ok sourced.js 0 set, 0 removed', 'ok tatoeba.tsv unchanged: no sentence taken'] }, 'examples : une correction sans phrase (skip) se fond');
    same([text(SRCW) === srcFixed, text(CREDW) === credOrphan], [true, true], "examples : skip laisse l'entrée, sourced.js et le crédit octet pour octet, même avec une ligne que sourced.js ne tient pas");
    fs.writeFileSync(CREDW, credFixed);

    /* Une autre correction du même mot, fondue depuis : le cours ne tient plus ni current ni la liste corrigée du premier lot. */
    const D2X = path.join(WP, 'seconde', 'examples');
    same(runWp('split.js', [WP, D2X, 'tijdstip:w5']), { code: 0, lines: ['tijdstip 1'] }, 'examples : un troisième Split nommé coupe le mot corrigé');
    draftC(path.join(D2X, 'tijdstip'), 'tijdstip:w5', (rowsOf(D2X, 'tijdstip')[0] || {}).stamp, { sentences: NOON.slice(0, 1) });
    same(runWp('merge.js', [WP, D2X]), { code: 0, lines: ['ok examples 1 taken, 0 dropped', 'ok sourced.js 1 set, 0 removed', 'ok tatoeba.tsv ' + (nCred - 1) + ' rows'] }, 'examples : l\'autre correction se fond');
    const srcMoved = text(SRCW), credMoved = text(CREDW);
    same(runWp('merge.js', [WP, DX]), { code: 1, lines: ['fail examples -: tijdstip:w5 « de middag » has « Het was bijna middag. » in the course, neither its current nor its corrected sentences: the course moved since Split'] },
      'examples : Merge refuse une correction dont le mot a été corrigé autrement depuis Split');
    same([text(SRCW) === srcMoved, text(CREDW) === credMoved], [true, true], 'examples : refusée, Merge n\'a rien écrit');

    /* Les phrases de Tatoeba de current sont toujours parmi les candidates, même celles que le classement écarte : « de middag »
       remise un temps à 90000001, plus de 8 tuiles, et à 1622171. Une phrase de current que l'extrait n'a pas arrête Split. Puis
       sourced.js revient à ce qu'il tenait. */
    const LONG = { nl: 'Het was deze middag heel erg heet in de grote stad bij ons.', fr: 'Il faisait très chaud en ville cet après-midi.', en: 'It was very hot in town this afternoon.', gap: 'middag', src: 90000001 };
    table.update(SRCW, { 'de middag': [LONG, MIDDAG[0]] });
    same(runWp('split.js', [WP, path.join(WP, 'longue', 'examples'), 'tijdstip:w5']), { code: 0, lines: ['tijdstip 1'] }, 'examples : un Split nommé coupe le mot dont une phrase est trop longue');
    const longs = ((rowsOf(path.join(WP, 'longue', 'examples'), 'tijdstip')[0] || {}).candidates || []), longC = longs[longs.length - 1] || {};
    same([longs.map(c => c.id), Object.keys(longC), [longC.nl, longC.owner, longC.en, longC.fr], longC.tiles > 8],
      [[1622171, 7275276, 847797, 10299580, 90000001], ['id', 'nl', 'owner', 'en', 'fr', 'tiles'], [LONG.nl, 'anna', [], []], true],
      'examples : la phrase de current que le classement écarte vient après les siennes, une candidate comme les autres');
    table.update(SRCW, { 'de middag': [Object.assign({}, LONG, { src: 90000009 })] });
    same(runWp('split.js', [WP, path.join(WP, 'absente', 'examples'), 'tijdstip:w5']),
      { code: 1, lines: ['fail examples -: the kind\'s split threw: tijdstip:w5 « de middag » holds the sentence 90000009, which .cache/tatoeba/extract.tsv does not have'] },
      'examples : une phrase de current que l\'extrait n\'a pas arrête Split');
    fs.writeFileSync(SRCW, srcMoved);

    /* D109 sur le cours : afval:w19, « de stroom », dont le français changé écrivait « ' » (#192). */
    const DA = path.join(WP, 'stroom', 'examples'), ctxW = { repo: WP, course: () => CW };
    same(runWp('split.js', [WP, DA, 'afval:w19']), { code: 0, lines: ['afval 1'] }, 'examples : un Split nommé de afval:w19 le coupe');
    const inA = Object.assign({ id: 'afval:w19' }, rowsOf(DA, 'afval')[0]);
    same((inA.candidates || []).map(c => c.id), [7118926], 'examples : sa phrase de Tatoeba est parmi ses candidates');
    const STROOM = { src: 7118926, nl: 'Er is geen stroom meer.', gap: 'stroom', en: 'There is no power left.', enSrc: null, fr: 'Il n’y a plus de courant.', frSrc: 4322695, edited: 'Tatoeba says it in slang' };
    const whyS = fr => KE.check({ id: 'afval:w19', stamp: inA.stamp, sentences: [Object.assign({}, STROOM, { fr })] }, inA, ctxW);
    same([whyS('Il n\'y a plus de courant.'), whyS('Il n’y a plus de courant.')], [['sentence 1: fr, written or edited for the course, writes a straight apostrophe « \' »: write « ’ »'], []],
      'examples : le français changé de afval:w19 est refusé avec « \' », et passe avec « ’ » (D109)');

    /* examples-gen : elf, tijd:w11, dont la phrase écrite pour le cours écrivait « ' » de ses deux côtés (#192). Un mot de
       named.txt qui a ses phrases n'est coupé que si toutes sont écrites pour le cours et que son id est nommé. */
    const KG = require(path.join(WP, 'tools', 'content', 'kinds', 'examples-gen'));
    const genW = parent => path.join(WP, parent, 'examples-gen');
    const namedW = (parent, body) => { fs.mkdirSync(genW(parent), { recursive: true }); fs.writeFileSync(path.join(genW(parent), 'named.txt'), body); };
    namedW('gen-sans-id', 'elf\n');
    same(runWp('split.js', [WP, genW('gen-sans-id')]), { code: 1, lines: ['fail examples-gen -: the kind\'s split threw: named.txt: « elf » already has sentences'] },
      'examples-gen : sans son id nommé, un mot qui a ses phrases est refusé, comme avant');
    namedW('gen-tatoeba', 'de middag\n');
    same(runWp('split.js', [WP, genW('gen-tatoeba'), 'tijdstip:w5']), { code: 1, lines: ['fail examples-gen -: the kind\'s split threw: named.txt: « de middag » already has sentences'] },
      'examples-gen : un mot dont les phrases viennent de Tatoeba est refusé, même nommé');
    namedW('gen', 'elf\n');
    same(runWp('split.js', [WP, genW('gen'), 'tijd:w11']), { code: 0, lines: ['tijd 1'] }, 'examples-gen : nommé avec son id, un mot dont la phrase est écrite pour le cours est coupé');
    const inG = Object.assign({ id: 'tijd:w11' }, rowsOf(genW('gen'), 'tijd')[0]);
    same([Object.keys(inG), inG.current], [['id', 'stamp', 'copies', 'nl', 'unit', 'art', 'meaning', 'current'], [ELF]], 'examples-gen : la ligne porte current, la phrase de « elf » telle que le cours la tient');
    same(KG.check({ id: 'tijd:w11', stamp: inG.stamp, sentence: { nl: ELF.nl, gap: ELF.gap, en: ELF.en, fr: ELF.fr } }, inG, ctxW),
      ['sentence: en, written or edited for the course, writes a straight apostrophe « \' »: write « ’ »', 'sentence: fr, written or edited for the course, writes a straight apostrophe « \' »: write « ’ »'], 'examples-gen : telle qu\'elle est, la phrase est refusée, en anglais et en français (D109)');
    const ELF2 = { nl: ELF.nl, gap: ELF.gap, en: 'I am coming at eleven o’clock today.', fr: 'Je viens aujourd’hui à onze heures.' };
    const VG = { en: 'I am coming at eleven today.', fr: 'Je viens aujourd’hui à onze heures.' }, MERGED_G = ['ok examples-gen 1 taken, 0 dropped', 'ok sourced.js 1 set, 0 removed'];
    draftC(path.join(genW('gen'), 'tijd'), 'tijd:w11', inG.stamp, { sentence: ELF2 }, VG);
    const srcG = text(SRCW);
    same(runWp('merge.js', [WP, genW('gen')]), { code: 0, lines: MERGED_G }, 'examples-gen : la même phrase, « ’ » pour « \' », se fond');
    same(changedLines(srcG, text(SRCW)), ['  \'elf\': [{ nl: \'Ik kom vandaag om elf uur.\', fr: \'Je viens aujourd’hui à onze heures.\', en: \'I am coming at eleven o’clock today.\', gap: \'elf\', src: \'gen\' }],'],
      'examples-gen : sourced.js ne diffère que de la ligne de « elf »');
    const srcG2 = text(SRCW);
    same(runWp('merge.js', [WP, genW('gen')]), { code: 0, lines: MERGED_G }, 'examples-gen : relancée, la correction se fond encore');
    same(text(SRCW) === srcG2, true, 'examples-gen : relancée, Merge laisse sourced.js octet pour octet');
    namedW('gen-seconde', 'elf\n');
    same(runWp('split.js', [WP, genW('gen-seconde'), 'tijd:w11']), { code: 0, lines: ['tijd 1'] }, 'examples-gen : un second Split nommé coupe le mot corrigé');
    draftC(path.join(genW('gen-seconde'), 'tijd'), 'tijd:w11', (rowsOf(genW('gen-seconde'), 'tijd')[0] || {}).stamp, { sentence: Object.assign({}, ELF2, { en: 'I am coming today at eleven o’clock.' }) }, VG);
    same(runWp('merge.js', [WP, genW('gen-seconde')]), { code: 0, lines: MERGED_G }, 'examples-gen : l\'autre correction se fond');
    const srcG3 = text(SRCW);
    same(runWp('merge.js', [WP, genW('gen')]), { code: 1, lines: ['fail examples-gen -: tijd:w11 « elf » has « Ik kom vandaag om elf uur. » in the course, neither its current nor its corrected sentences: the course moved since Split'] },
      'examples-gen : Merge refuse une correction dont le mot a été corrigé autrement depuis Split');
    same(text(SRCW) === srcG3, true, 'examples-gen : refusée, Merge n\'a rien écrit');

    /* phrases : reis, l'unité 32, dont la phrase 638476 changeait son français avec « ' » (#192, K4). Un Split nommé coupe
       l'unité avec current, ses cinq phrases, premières de ses candidates ; Check garde chaque phrase, son numéro et sa place ;
       Merge récrit le fichier depuis le cours, la ligne corrigée à sa place, et garde les lignes du crédit des autres unités. */
    const DP = path.join(WP, 'drafts', 'phrases');
    same(runWp('split.js', [WP, DP, 'reis']), { code: 0, lines: ['reis 1'] }, 'phrases : un Split nommé de reis, une unité qui a ses phrases, la coupe');
    const inP = Object.assign({ unit: 'reis' }, rowsOf(DP, 'reis')[0]);
    same([Object.keys(inP), inP.current, (inP.candidates || []).slice(0, 5).map(c => c.id)],
      [['unit', 'id', 'stamp', 'copies', 'n', 'name', 'words', 'current', 'candidates'], REIS, REIS.map(p => p.src)], 'phrases : la ligne porte current, les cinq phrases de reis, premières de ses candidates');
    /* Chaque phrase liée aux traductions que son crédit nomme, les seules de l'extrait ; 638476 change son anglais et son français. */
    const linked = (input, p, k) => {
      const c = (input.candidates || [])[k] || { en: [], fr: [] };
      return { src: p.src, nl: p.nl, en: p.en, enSrc: c.en.length ? c.en[0].id : null, fr: p.fr, frSrc: c.fr.length ? c.fr[0].id : null };
    };
    const EDITED = 'the course tags the formal u, and writes plaît';
    const whyR = phrases => KP.check({ id: 'reis', stamp: inP.stamp, phrases, edited: EDITED }, inP, ctxW);
    const asIs = REIS.map((p, k) => linked(inP, p, k)), fixedR = asIs.map((d, k) => (k === 4 ? Object.assign({}, d, { fr: 'Puis-je voir votre passeport s’il vous plaît ?' }) : d));
    same(whyR(asIs), ['phrase 5: fr, written or edited for the course, writes a straight apostrophe « \' »: write « ’ »'], 'phrases : telle qu\'elle est, 638476 est refusée : son français changé écrit « \' » (D109)');
    same(whyR(fixedR), [], 'phrases : avec « ’ », la correction passe ; 377869, telle que Tatoeba l\'écrit, garde son « \' »');
    const KEEPS = ' there: a correction keeps each phrase, its number and its place';
    same(whyR(fixedR.map((d, k) => (k === 0 ? Object.assign({}, d, { nl: 'Ik ben een toerist.' }) : d))), ['phrase 1 is 514770 « Ik ben een toerist. », and the course writes 514770 « Ik ben toerist. »' + KEEPS],
      'phrases : une phrase dont le néerlandais change est refusée');
    same(whyR([fixedR[1], fixedR[0]].concat(fixedR.slice(2))), ['phrase 1 is 377869 « Neem een taxi naar het hotel. », and the course writes 514770 « Ik ben toerist. »' + KEEPS,
      'phrase 2 is 514770 « Ik ben toerist. », and the course writes 377869 « Neem een taxi naar het hotel. »' + KEEPS], 'phrases : deux phrases qui changent de place sont refusées');
    /* Le sens anglais partagé se lit hors des phrases de l'unité que la ligne récrit : la phrase 1 prend l'anglais que la phrase 2
       avait, et la phrase 2 en prend un autre. Une ligne pour l'essai : son anglais ne dit pas la phrase 1. */
    same(whyR(fixedR.map((d, k) => (k === 0 ? Object.assign({}, d, { en: 'Take a taxi to the hotel.' }) : k === 1 ? Object.assign({}, d, { en: 'Take a cab to the hotel.' }) : d))), [],
      'phrases : une phrase peut prendre l\'anglais qu\'une autre phrase de l\'unité avait, que la ligne remplace');
    const nPh = creditRows(PCRW, KP.CREDITS), mergedP = n => ['ok phrases 1 taken, 0 dropped', 'ok phrases.a1c.js 1 units corrected, ' + n + ' changed', 'ok tatoeba-phrases.tsv ' + nPh + ' rows'];
    draftC(path.join(DP, 'reis'), 'reis', inP.stamp, { phrases: fixedR, edited: EDITED });
    const phWas = text(PHW), pcrWas = text(PCRW), idWas = text(IDW);
    same(runWp('merge.js', [WP, DP]), { code: 0, lines: mergedP(1) }, 'phrases : la correction de reis se fond');
    same(changedLines(phWas, text(PHW)), ['    P(\'Mag ik uw paspoort, alstublieft?\', { fr: \'Puis-je voir votre passeport s’il vous plaît ?\', en: \'May I see your passport, please? (formal)\' }, 638476)'],
      'phrases : phrases.a1c.js ne diffère que de la ligne de 638476');
    same([text(PCRW) === pcrWas, text(IDW) === idWas], [true, true], 'phrases : le crédit et ids.tsv ne changent pas');
    const phFixed = text(PHW);
    same(runWp('merge.js', [WP, DP]), { code: 0, lines: mergedP(0) }, 'phrases : relancée, la correction se fond encore, sans rien changer');
    same([text(PHW) === phFixed, text(PCRW) === pcrWas], [true, true], 'phrases : relancée, Merge laisse le fichier et le crédit octet pour octet');
    throws(() => KP.write([{ id: 'reis', row: { phrases: fixedR }, input: inP }, { id: 'vragen', row: { phrases: fixedR }, input: { unit: 'vragen' } }], ctxW),
      /^reis is a correction and vragen a new unit: a Merge takes corrections or new units, never both$/, 'phrases : Merge refuse des corrections mêlées à des unités nouvelles');

    /* Une correction contestée deux fois, que le mainteneur écarte : Merge ne prend rien et n'écrit rien. */
    const D3P = path.join(WP, 'ecartee', 'phrases'), L3P = path.join(D3P, 'reis');
    same(runWp('split.js', [WP, D3P, 'reis']), { code: 0, lines: ['reis 1'] }, 'phrases : un Split nommé coupe la correction qui sera écartée');
    const row3P = { id: 'reis', stamp: (rowsOf(D3P, 'reis')[0] || {}).stamp, phrases: fixedR, edited: EDITED };
    fs.mkdirSync(L3P, { recursive: true });
    put(L3P, 'draft.json', [row3P]);
    put(L3P, 'review.json', [{ id: 'reis', verdict: 'dispute: the French is no better' }]);
    put(L3P, 'retry.json', [row3P]);
    put(L3P, 'retry-review.json', [{ id: 'reis', verdict: 'dispute: still no better' }]);
    put(L3P, 'disputes.md', '## reis\nSource: reis\nRow: Ik ben toerist.\nFirst reader: dispute\n');
    put(L3P, 'rulings.json', [{ id: 'reis', ruling: 'drop', words: 'the course keeps its phrases', confirmed: true, date: '2026-12-31' }]);
    same(runWp('merge.js', [WP, D3P]), { code: 0, lines: ['ok phrases 0 taken, 1 dropped', 'ok phrases.a1c.js unchanged: no row taken'] }, 'phrases : Merge d\'une correction écartée ne prend rien, sans refus');
    same([text(PHW) === phFixed, text(PCRW) === pcrWas], [true, true], 'phrases : écartée, la correction laisse le fichier et le crédit octet pour octet');

    /* Une autre correction de reis, fondue depuis : le cours ne tient plus ni current ni la ligne corrigée du premier lot. */
    const D2P = path.join(WP, 'seconde', 'phrases');
    same(runWp('split.js', [WP, D2P, 'reis']), { code: 0, lines: ['reis 1'] }, 'phrases : un second Split nommé coupe l\'unité corrigée');
    same((rowsOf(D2P, 'reis')[0] || {}).current, fixedR.map(d => ({ nl: d.nl, fr: d.fr, en: d.en, src: d.src })), 'phrases : son current est la ligne corrigée, telle que le cours la tient');
    draftC(path.join(D2P, 'reis'), 'reis', (rowsOf(D2P, 'reis')[0] || {}).stamp, { phrases: fixedR.map((d, k) => (k === 2 ? Object.assign({}, d, { fr: 'C’est ma chambre.' }) : d)), edited: EDITED });
    same(runWp('merge.js', [WP, D2P]), { code: 0, lines: mergedP(1) }, 'phrases : l\'autre correction se fond');
    const phMoved = text(PHW), pcrMoved = text(PCRW);
    same(runWp('merge.js', [WP, DP]), { code: 1, lines: ['fail phrases -: reis: the course holds phrases that are neither its current nor its corrected row: the course moved since Split'] },
      'phrases : Merge refuse une correction dont l\'unité a été corrigée autrement depuis Split');
    same([text(PHW) === phMoved, text(PCRW) === pcrMoved], [true, true], 'phrases : refusée, Merge n\'a rien écrit');

    /* Les phrases de current sont gardées premières sans relire les règles : la phrase 3 de reis remise un temps à 90000002,
       plus de 8 tuiles, que le classement écarte. Une phrase de current que l'extrait n'a pas arrête Split. Puis
       phrases.a1c.js revient à ce qu'il tenait. */
    const REIS_NOW = phrasesOf(course(WP), 'reis'), ROOM = { nl: 'Dit is mijn kamer in het hotel bij de zee en de haven.', fr: 'Voici ma chambre à l’hôtel, près de la mer et du port.', en: 'This is my room in the hotel by the sea and the harbour.', src: 90000002 };
    pinPhrases('reis', REIS_NOW.map((p, k) => (k === 2 ? ROOM : p)));
    same(runWp('split.js', [WP, path.join(WP, 'longue', 'phrases'), 'reis']), { code: 0, lines: ['reis 1'] }, 'phrases : un Split nommé coupe l\'unité dont une phrase est trop longue');
    same(((rowsOf(path.join(WP, 'longue', 'phrases'), 'reis')[0] || {}).candidates || []).slice(0, 5).map(c => c.id), REIS_NOW.map((p, k) => (k === 2 ? ROOM.src : p.src)),
      'phrases : la phrase trop longue reste à sa place parmi les cinq premières candidates');
    pinPhrases('reis', REIS_NOW.map((p, k) => (k === 2 ? Object.assign({}, ROOM, { src: 90000009 }) : p)));
    same(runWp('split.js', [WP, path.join(WP, 'absente', 'phrases'), 'reis']),
      { code: 1, lines: ['fail phrases -: the kind\'s split threw: reis: its phrase 90000009 « ' + ROOM.nl + ' » is not a sentence of .cache/tatoeba/extract.tsv that writes a word of the unit'] },
      'phrases : une phrase de current que l\'extrait n\'a pas arrête Split');
    fs.writeFileSync(PHW, phMoved);

    /* phrases-a2, par la même usine : woordjes, l'unité 35, coupée nommée ; sa ligne inchangée se fond sans changer un octet,
       ni d'A2 ni d'A1, et relancée de même ; après une autre correction de woordjes, elle est refusée. */
    const DPA = path.join(WP, 'drafts', 'phrases-a2'), WOORDJES = phrasesOf(CW, 'woordjes');
    same(runWp('split.js', [WP, DPA, 'woordjes']), { code: 0, lines: ['woordjes 1'] }, 'phrases-a2 : un Split nommé de woordjes la coupe');
    const inPA = Object.assign({ unit: 'woordjes' }, rowsOf(DPA, 'woordjes')[0]);
    same([inPA.current, (inPA.candidates || []).slice(0, 5).map(c => c.id)], [WOORDJES, WOORDJES.map(p => p.src)], 'phrases-a2 : la ligne porte current, les cinq phrases de woordjes, premières de ses candidates');
    draftC(path.join(DPA, 'woordjes'), 'woordjes', inPA.stamp, { phrases: WOORDJES.map((p, k) => linked(inPA, p, k)) });
    const five = [PHA, PCRA, PHW, PCRW, IDW], before5 = five.map(text);
    const nPa = creditRows(PCRA, KP.CREDITS), mergedPA = n => ['ok phrases-a2 1 taken, 0 dropped', 'ok phrases.a2.js 1 units corrected, ' + n + ' changed', 'ok tatoeba-phrases.a2.tsv ' + nPa + ' rows'];
    same(runWp('merge.js', [WP, DPA]), { code: 0, lines: mergedPA(0) }, 'phrases-a2 : la ligne inchangée se fond');
    same(five.map((f, i) => text(f) === before5[i]), [true, true, true, true, true], 'phrases-a2 : inchangée, elle laisse phrases.a2.js, son crédit, les deux fichiers d\'A1 et ids.tsv octet pour octet');
    same(runWp('merge.js', [WP, DPA]), { code: 0, lines: mergedPA(0) }, 'phrases-a2 : relancée, la ligne se fond encore');
    same(five.map((f, i) => text(f) === before5[i]), [true, true, true, true, true], 'phrases-a2 : relancée, Merge laisse les cinq fichiers octet pour octet');
    const D2PA = path.join(WP, 'seconde', 'phrases-a2');
    same(runWp('split.js', [WP, D2PA, 'woordjes']), { code: 0, lines: ['woordjes 1'] }, 'phrases-a2 : un second Split nommé coupe woordjes');
    const in2PA = Object.assign({ unit: 'woordjes' }, rowsOf(D2PA, 'woordjes')[0]);
    draftC(path.join(D2PA, 'woordjes'), 'woordjes', in2PA.stamp,
      { phrases: WOORDJES.map((p, k) => (k === 0 ? Object.assign(linked(in2PA, p, k), { fr: 'Attends juste un peu.' }) : linked(in2PA, p, k))), edited: 'the learner hears gewoon as juste' });
    same(runWp('merge.js', [WP, D2PA]), { code: 0, lines: mergedPA(1) }, 'phrases-a2 : l\'autre correction de woordjes se fond');
    const a2Moved = [PHA, PCRA].map(text);
    same(runWp('merge.js', [WP, DPA]), { code: 1, lines: ['fail phrases-a2 -: woordjes: the course holds phrases that are neither its current nor its corrected row: the course moved since Split'] },
      'phrases-a2 : Merge refuse une correction dont l\'unité a été corrigée autrement depuis Split');
    same([PHA, PCRA].map((f, i) => text(f) === a2Moved[i]), [true, true], 'phrases-a2 : refusée, Merge n\'a rien écrit');
    console.log('  corrections    une phrase d\'exemple, une phrase écrite, une unité de phrases d\'A1 et d\'A2 : Split nommé, refus, Merge, relancée, skip ou écartée, refusée après une autre ; « ’ » où le cours écrit');
  }

  /* ==================================================== le genre scenarios */
  {
    /* tools/content/kinds/scenarios.js dans une copie à lui sous la copie, avec test/data (l'orthographe).
       Sa source est une conversation à venir : le cours de la copie n'en a aucune des quatre. Le fichier
       src/content/scenarios.a1c.js de la copie est remis vide : le cours de la fixture reste celui des six
       conversations écrites à la main, quoi que la fusion du dépôt y ait écrit. */
    const { oneLine } = require('../lib/text');
    /* Le fichier est chargé par la page (SRC de build.sh) et par test/smoke.js, qui a sa propre liste, juste après
       scenarios.js : oublié de l'une d'elles, il reste vert tant qu'il est vide. */
    same(/'src\/content\/scenarios\.js',\s*'src\/content\/scenarios\.a1c\.js',/.test(text(path.join(ROOT, 'test', 'smoke.js'))), true,
      'la liste de test/smoke.js nomme scenarios.a1c.js juste après scenarios.js');
    const srcLines = text(path.join(ROOT, 'build.sh')).split(/\r?\n/);
    same(srcLines.indexOf('src/content/scenarios.a1c.js') - srcLines.indexOf('src/content/scenarios.js'), 1, 'le SRC de build.sh nomme scenarios.a1c.js juste après scenarios.js');
    const SD = path.join(TMP, 'conversations');
    copyKit(ROOT, SD);
    const runSd = (script, args) => runIn(SD, script, args);
    const KS = require(path.join(SD, 'tools', 'content', 'kinds', 'scenarios')), KWS = require(path.join(SD, 'tools', 'content', 'kinds', 'words'));
    const A1C = path.join(SD, 'src', 'content', 'scenarios.a1c.js'), emptyFile = KS.fileLines([]).map(l => l + '\n').join('');
    fs.writeFileSync(A1C, emptyFile);
    emptyScenariosA2(SD);
    const CS = course(SD), NLS = CS.NL;

    /* Les 4 conversations : leurs ids (rangés dans scenariosDone), leur unité, leur voie (s-afspraak sous leven, D21). */
    same(KS.CONVERSATIONS.map(c => [c.id, c.unit, c.n, c.track].join(' ')), ['s-cafe cafe 21 leven', 's-afspraak afspraak 30 leven', 's-school school 29 leven', 's-gemeente stad 25 leven'],
      'quatre conversations, leurs ids, leurs unités et leur voie');
    ok(KS.CONVERSATIONS.every(c => oneLine(c.place) && c.situation.length > 200 && oneLine(c.situation) && KWS.UNITS.some(u => u.id === c.unit && u.n === c.n)),
      'chaque conversation a son lieu, une situation, et une unité de UNITS avec son numéro');
    same(CS.RAW.scenarios.map(s => s.id), ['s-bakker', 's-buur', 's-trein', 's-standup', 's-koffie', 's-status'], 'le fichier vide ne pousse rien : le cours de la copie a ses six conversations');
    same(KS.sourceOf(CS, 's-school'), { id: 's-school', nl: 's-school', fr: KS.CONVERSATIONS[2].place, en: KS.CONVERSATIONS[2].place, unit: 'school', n: 29, track: 'leven', setting: KS.CONVERSATIONS[2].place, situation: KS.CONVERSATIONS[2].situation },
      'la source d\'une ligne est sa conversation, dont nl est l\'id');
    ok(KS.sourceOf(CS, 's-bakker') === undefined, 'une conversation écrite à la main n\'a pas de source');

    /* Split : un lot par conversation, une ligne par lot. */
    const KSD = path.join(SD, 'drafts', 'scenarios');
    same(runSd('split.js', [SD, KSD]), { code: 0, lines: ['s-cafe 1', 's-afspraak 1', 's-school 1', 's-gemeente 1'] }, 'Split coupe un lot par conversation, une ligne par lot');
    const rowS = (dir, id) => JSON.parse(text(path.join(dir, id, 'input.json'))).find(r => r.id === id);
    same(rowS(KSD, 's-afspraak'), { id: 's-afspraak', stamp: kit.stamp(KS, KS.sourceOf(CS, 's-afspraak'), NLS), copies: [], unit: 'afspraak', n: 30, track: 'leven', setting: KS.CONVERSATIONS[1].place, situation: KS.CONVERSATIONS[1].situation },
      'une ligne d\'entrée : son unité, sa voie, son lieu et sa situation');

    /* Check : une ligne juste, puis chaque règle. */
    const ctxS = { repo: SD, course: () => CS };
    const p = (fr, en) => ({ fr, en });
    const CAFE = {
      icon: '\u{1F37A}', title: p('Sur la terrasse', 'On the terrace'), place: p('{stad}, terrasse, samedi après-midi', '{stad}, terrace, Saturday afternoon'),
      blurb: p('Commander et payer, du début à la fin. Six échanges.', 'Ordering and paying, start to finish. Six exchanges.'),
      steps: [
        { them: { nl: 'Goeiemiddag! Wat mag het zijn?', fr: 'Bonjour ! Qu’est-ce que ce sera ?', en: 'Good afternoon! What will it be?', be: 'Goeiemiddag! Wat mag het zijn?' } },
        { you: { ask: p('Commande un café et demande ce qu’on conseille à manger.', 'Order a coffee and ask what they recommend to eat.'), choices: [
          { nl: 'Een koffie alstublieft. Wat raadt u aan om te eten?', fr: 'Un café s’il vous plaît. Que me conseillez-vous à manger ?', en: 'A coffee, please. What do you recommend to eat?',
            reply: { nl: 'De dagschotel is lekker vandaag.', fr: 'Le plat du jour est bon aujourd’hui.', en: 'The dish of the day is good today.', be: 'De dagschotel is lekker vandaag.' }, note: null },
          { nl: 'Een koffie alstublieft. Is er iets vegetarisch?', fr: 'Un café s’il vous plaît. Y a-t-il quelque chose de végétarien ?', en: 'A coffee, please. Is there anything vegetarian?', reply: null,
            note: p('« Alstublieft » ouvre toute commande.', '“Alstublieft” opens any order.') }
        ], hint: p('Un seul mot de politesse suffit : « alstublieft ».', 'One polite word is enough: “alstublieft”.') } },
        { them: { nl: 'Komt in orde. Wilt u nog iets anders?', fr: 'C’est noté. Vous voulez autre chose ?', en: 'Coming up. Would you like anything else?', be: 'Komt in orde. Wilt ge nog iets anders?' } },
        { you: { ask: p('Dis que ça suffit.', 'Say that is all.'), choices: [
          { nl: 'Nee, dat is alles, dank u wel.', fr: 'Non, c’est tout, merci beaucoup.', en: 'No, that is all, thank you.', reply: null, note: null },
          { nl: 'Ja, ook een glas water alstublieft.', fr: 'Oui, et aussi un verre d’eau s’il vous plaît.', en: 'Yes, and a glass of water as well, please.', reply: null, note: null }
        ], hint: null } },
        { them: { nl: 'Zo, alstublieft. Zegt het maar als u wilt betalen.', fr: 'Voilà. Dites-le quand vous voulez payer.', en: 'There you are. Just say when you want to pay.', be: 'Zo, alstublieft. Zegt het maar als ge wilt betalen.' } },
        { you: { ask: p('Demande l’addition.', 'Ask for the bill.'), choices: [
          { nl: 'De rekening alstublieft. Kan ik met bancontact betalen?', fr: 'L’addition s’il vous plaît. Je peux payer par Bancontact ?', en: 'The bill, please. Can I pay by Bancontact?', reply: null, note: null },
          { nl: 'De rekening alstublieft. Ik betaal contant.', fr: 'L’addition s’il vous plaît. Je paie en liquide.', en: 'The bill, please. I will pay cash.', reply: null, note: null }
        ], hint: null } }
      ],
      outro: p('Tu as commandé et payé. Sur une terrasse, la politesse tient en un mot.', 'You ordered and paid. On a terrace, politeness fits in one word.')
    };
    const clone = o => JSON.parse(JSON.stringify(o));
    const atS = (row, id) => KS.check(Object.assign({ id: id || 's-cafe' }, row), rowS(KSD, id || 's-cafe'), ctxS);
    const wrongS = f => { const r = clone(CAFE); f(r); return atS(r); };
    same(atS(CAFE), [], 'une conversation juste passe');
    same(KS.forMaintainer(CAFE) + '|' + KS.readWhole(CAFE), '|course-written', 'aucune ligne ne va au mainteneur par une règle, et chacune est lue entière');
    same([wrongS(r => { r.icon = 'cafe'; }), wrongS(r => { r.icon = '\u{1F37A}\u{1F37A}\u{1F37A}'; })],
      [['icon: is one or two non-ASCII characters, a pictogram'], ['icon: is one or two non-ASCII characters, a pictogram']], 'l\'icône : un ou deux caractères hors ASCII');
    same([wrongS(r => { r.title.en = ' On the terrace'; }), wrongS(r => { r.blurb = { fr: 'Six échanges.' }; }), wrongS(r => { r.outro.en = 'You ordered and paid in 1 go.'; })],
      [['title.en: is a text on one line with no space at either end'], ['blurb: is { fr, en } and nothing else'], ['outro: fr and en hold different digits or {…} tokens']],
      'un sens manque ou est mal écrit, dans une langue ou l\'autre, et mêmes chiffres des deux côtés');
    same([wrongS(r => { r.steps.pop(); r.steps.pop(); }), wrongS(r => { r.steps.splice(1, 0, clone(r.steps[0])); }), wrongS(r => { r.steps.shift(); })],
      [['steps: holds 3 to 4 steps of yours (you), like the conversations of the course: 2 here'],
        ['steps[1]: two steps of theirs in a row: the learner answers in between'], ['steps[0]: the first step is theirs (them): the other speaks first']],
      'les bornes des six : étapes de l\'autre, étapes à toi, la première est à l\'autre, jamais deux à la suite');
    const two = wrongS(r => { r.steps.splice(2); });
    ok(!two.some(m => /more than 2 steps/.test(m)) && two.some(m => /steps of theirs \(them\)/.test(m)) && two.some(m => /steps of yours \(you\)/.test(m)),
      'une conversation de deux étapes est refusée par les bornes des six, sans ligne qui dise la règle comme une faute : ' + JSON.stringify(two));
    same([wrongS(r => { delete r.steps[0].them.be; }), wrongS(r => { r.steps[0].them.be = ''; }), wrongS(r => { r.steps[0].them.en = ''; })],
      [['steps[0].them: is { nl, fr, en, be } and nothing else'], ['steps[0].them.be: is a text on one line with no space at either end'], ['steps[0].them.en: is a text on one line with no space at either end']],
      'une réplique de l\'autre porte son be et ses deux sens');
    same([wrongS(r => { r.steps[1].you.choices.pop(); }), wrongS(r => { r.steps[1].you.choices.push(clone(r.steps[1].you.choices[0]), clone(r.steps[1].you.choices[0])); r.steps[1].you.choices[2].nl = 'Een thee alstublieft.'; r.steps[1].you.choices[3].nl = 'Een bier alstublieft.'; }),
      wrongS(r => { r.steps[1].you.choices[1].nl = r.steps[1].you.choices[0].nl; }), wrongS(r => { delete r.steps[1].you.choices[0].reply; }), wrongS(r => { r.steps[1].you.choices[0].reply.be = ''; }),
      wrongS(r => { r.steps[1].you.hint = { fr: 'Un mot.' }; })],
      [['steps[1].you.choices: holds 2 or 3 choices, like the conversations of the course'], ['steps[1].you.choices: holds 2 or 3 choices, like the conversations of the course'],
        ['steps[1].you.choices[1]: says what another choice of the step says'], ['steps[1].you.choices[0]: is { nl, fr, en, reply, note } and nothing else: reply and note are null when absent'],
        ['steps[1].you.choices[0].reply.be: is a text on one line with no space at either end'], ['steps[1].you.hint: is { fr, en } and nothing else']],
      'un choix : deux ou trois par étape, des néerlandais distincts, reply et note null quand ils manquent, la réponse porte son be');
    same([wrongS(r => { r.steps[0].them.nl = 'Goeiemiddag! Wat mag het zijn, zqzqx?'; }), wrongS(r => { r.steps[2].them.be = 'Komt in orde. Wilt ge nog iets anders, zqzqx?'; }),
      wrongS(r => { r.steps[1].you.choices[0].reply.nl = 'De dagschotel is zqzqy.'; })],
      [['« zqzqx » is not Dutch that OpenTaal or flemish.tsv knows: pick another word'],
        ['« zqzqx » is not Dutch that OpenTaal or flemish.tsv knows: pick another word'],
        ['« zqzqy » is not Dutch that OpenTaal or flemish.tsv knows: pick another word']],
      'un néerlandais que l\'orthographe ne connaît pas est refusé, dans nl, dans be et dans une réponse');
    same([wrongS(r => { r.steps[0].them.fr = 'Bonjour {prénom} !'; r.steps[0].them.en = 'Hello {prénom}!'; }), wrongS(r => { r.place.fr = '{stad}, terrasse'; r.place.en = 'terrace'; }),
      wrongS(r => { r.steps[0].them.nl = 'Goeiemiddag, {naam}! Wat mag het zijn?'; }), wrongS(r => { r.steps[0].them.fr = 'Qu\'est-ce que ce sera ?'; }), wrongS(r => { r.steps[0].them.fr = 'Bonjour "madame" !'; }),
      wrongS(r => { r.steps[0].them.en = 'Good afternoon! "What" will it be?'; }), wrongS(r => { r.steps[1].you.ask.en = 'Order a “coffee'; })],
      [['steps[0].them.fr: the token {prénom} is not one of {naam}, {stad}, {bedrijf}', 'steps[0].them.en: the token {prénom} is not one of {naam}, {stad}, {bedrijf}'],
        ['place: fr and en hold different digits or {…} tokens'], [],
        ['steps[0].them.fr: writes a straight apostrophe « \' »: write « ’ »'], ['steps[0].them.fr: quotes with « » only'], ['steps[0].them.en: quotes with “ ” only'],
        ['steps[1].you.ask.en: a “ never closed']],
      'les {jetons} du cours seuls, l\'apostrophe typographique, les guillemets de chaque langue');
    /* Ce que test/lang.js 6d refuserait à Merge, refusé dès Check (test/lib/quoted.js) : une citation qui n'est pas du
       néerlandais du cours, une citation dans title ou place, un mot du cours laissé nu en français et en anglais. Le
       néerlandais de la ligne compte comme celui du cours : ses phrases n'y entrent qu'à Merge. */
    const WAS = 'wasknijper', ownNl = r => { r.steps[1].you.choices[1].nl = 'Een koffie alstublieft. Hebt u een ' + WAS + '?'; };
    ok(!require(path.join(SD, 'test', 'lib', 'dutch')).dutchWords(NLS).has(WAS), 'le cours de la copie n\'enseigne pas « ' + WAS + ' » : la ligne qui le cite apporte seule ce néerlandais');
    const NOT_DUTCH = (where, q) => where + ': quotes « ' + q + ' », which is not Dutch of the course: a translation goes in parentheses, with no quotes';
    same([wrongS(r => { r.blurb.fr = 'Commander et payer, du début à la fin. « Voilà » (six échanges).'; }),
      wrongS(r => { r.steps[1].you.hint.en = 'One polite word is enough: “here you are”.'; }),
      wrongS(r => { r.steps[1].you.choices[1].note = p('« Wasknijper » est le mot du nord.', '“Wasknijper” is the northern word.'); }),
      wrongS(r => { ownNl(r); r.steps[1].you.choices[1].note = p('« Wasknijper » est le mot du nord.', '“Wasknijper” is the northern word.'); })],
      [[NOT_DUTCH('blurb.fr', 'Voilà')], [NOT_DUTCH('steps[1].you.hint.en', 'here you are')],
        [NOT_DUTCH('steps[1].you.choices[1].note.fr', 'Wasknijper'), NOT_DUTCH('steps[1].you.choices[1].note.en', 'Wasknijper')], []],
      '6d : une citation hors du néerlandais du cours est refusée (une traduction va entre parenthèses) ; celle du néerlandais de la ligne passe');
    const NO_QUOTE = where => where + ': carries no quotation marks: the screen cites nothing there';
    same([wrongS(r => { r.title.fr = 'Sur la « terrasse »'; r.title.en = 'On the “terrace”'; }), wrongS(r => { r.place.fr = '{stad}, « terrasse »'; r.place.en = '{stad}, “terrace”'; })],
      [[NO_QUOTE('title.fr'), NO_QUOTE('title.en')], [NO_QUOTE('place.fr'), NO_QUOTE('place.en')]], '6d : title et place ne portent aucun guillemet');
    const BARE = (where, w) => where + ': « ' + w + ' » is Dutch of the course, written bare in fr and in en: quote it, or use the French or English word';
    same([wrongS(r => { r.blurb = p('Un koffie, du début à la fin. Six échanges.', 'A koffie, start to finish. Six exchanges.'); }),
      wrongS(r => { r.title = p('Le koffie', 'The koffie'); }),
      wrongS(r => { r.steps[1].you.hint = p('Un seul mot de politesse suffit : alstublieft.', 'One polite word is enough: alstublieft.'); }),
      wrongS(r => { ownNl(r); r.outro = p('Une ' + WAS + ' ou rien.', 'A ' + WAS + ' or nothing.'); })],
      [[BARE('blurb', 'koffie')], [BARE('title', 'koffie')], [BARE('steps[1].you.hint', 'alstublieft')], [BARE('outro', WAS)]],
      '6d : un mot du néerlandais du cours (ou de la ligne) écrit nu en français et en anglais est refusé');
    /* Un nombre n'est pas un mot du cours (courseWords, test/lib/dutch.js) : celui d'un choix de la ligne, écrit nu en
       français et en anglais dans une prose, passe. */
    same(wrongS(r => { Object.assign(r.steps[5].you.choices[1], { nl: 'De rekening alstublieft. Hier is 20 euro.', fr: 'L’addition s’il vous plaît. Voici 20 euros.', en: 'The bill, please. Here are 20 euros.' });
      r.outro = p('Tu as commandé, puis payé : 20 euros, pourboire compris.', 'You ordered, then paid: 20 euros, tip included.'); }), [], '6d : le chiffre d\'un choix, écrit nu en français et en anglais, passe dans outro');
    /* Le texte de l'apprenant n'entre pas dans title, que l'écran montre en HTML (test/lang.js 6d.7). Une prose que l'écran
       cite (blurb) l'échappe et le garde, comme place, que CAFE remplit de {stad}. */
    const MINE = l => 'title.' + l + ': {stad} is the learner\'s text, and title is shown as HTML: write no token there';
    same([wrongS(r => { r.title = p('Sur une terrasse de {stad}', 'On a terrace in {stad}'); }), wrongS(r => { r.blurb = p('Commander et payer à {stad}. Six échanges.', 'Ordering and paying in {stad}. Six exchanges.'); })],
      [[MINE('fr'), MINE('en')], []], 'un {jeton} dans title est refusé : l\'écran le montre en HTML ; blurb et place le gardent');
    same([wrongS(r => { r.steps[0].me = 1; }).length, wrongS(r => { r.steps.push({ them: r.steps[0].them, you: r.steps[1].you }); }).length], [1, 1], 'une clé en trop dans une étape est refusée');
    /* Les gardes de test/content.js §6 que Check reprend : une conversation tutoie l'apprenant (#135), et l'anglais d'une
       réplique ou d'un choix en u porte l'étiquette de registre que son français dit. */
    same([wrongS(r => { r.blurb.fr = 'Commandez et payez, du début à la fin. Six échanges.'; }), wrongS(r => { r.outro.fr = 'Vous avez commandé et payé. Sur une terrasse, la politesse tient en un mot.'; }),
      wrongS(r => { r.steps[1].you.ask.fr = 'Commande un café et demandez ce qu’on conseille à manger.'; }), wrongS(r => { r.steps[1].you.hint.fr = 'Dites simplement alstublieft.'; }), wrongS(r => { r.steps[1].you.choices[1].note.fr = 'Votre « alstublieft » ouvre toute commande.'; }),
      wrongS(r => { r.steps[1].you.choices[1].note = p('« Alstublieft » (s’il vous plaît) ouvre toute commande.', '“Alstublieft” (please) opens any order.'); })],
      [[VOUS('blurb.fr')], [VOUS('outro.fr')], [VOUS('steps[1].you.ask.fr')], [VOUS('steps[1].you.hint.fr')], [VOUS('steps[1].you.choices[1].note.fr')], []],
      'le tutoiement : un « vous », un « votre » ou un impératif en -ez dans le français adressé à l\'apprenant est refusé, la traduction d\'un « alstublieft » passe');
    const U = (fr, en) => wrongS(r => { r.steps[0].them.nl = 'Goeiemiddag! Wat kunt u doen?'; r.steps[0].them.be = 'Goeiemiddag! Wat kunt u doen?'; r.steps[0].them.fr = fr; r.steps[0].them.en = en; });
    const LABEL = l => ['steps[0].them.en: « Goeiemiddag! Wat kunt u doen? » says u and its English carries a register label: the label must be « ' + l + ' »'];
    same([U('Bonjour ! Que peux-tu faire ?', 'Good afternoon! What can you do? (formal)'), U('Bonjour ! Que pouvez-vous faire ?', 'Good afternoon! What can you do? (informal, Flemish u)'),
      U('Bonjour ! Que peux-tu faire ?', 'Good afternoon! What can you do? (informal, Flemish u)'), U('Bonjour ! Que pouvez-vous faire ?', 'Good afternoon! What can you do? (formal)'),
      U('Bonjour ! Que pouvez-vous faire ?', 'Good afternoon! What can you do?'),
      wrongS(r => { Object.assign(r.steps[1].you.choices[0], { nl: 'Kunt u mij helpen?', fr: 'Pouvez-vous m’aider ?', en: 'Can you help me? (informal, Flemish u)' }); })],
      [LABEL('(informal, Flemish u)'), LABEL('(formal)'), [], [], [], ['steps[1].you.choices[0].en: « Kunt u mij helpen? » says u and its English carries a register label: the label must be « (formal) »']],
      'l\'étiquette de registre : un « you » étiqueté à l\'inverse de ce que le français dit est refusé, l\'étiquette juste ou aucune passe');

    /* Un id que le cours a déjà : refusé par Split, qui nomme l'entrée de CONVERSATIONS et le scénario du cours. */
    KS.CONVERSATIONS.push({ id: 's-bakker', unit: 'cafe', n: 21, track: 'leven', place: 'x', situation: 'y' });
    try {
      throws(() => KS.split(CS, ctxS), /^CONVERSATIONS id « s-bakker » is the id of the course's scenario « s-bakker » \(At the baker’s\): a conversation never repeats an existing scenario's id$/, 'Split refuse un id que le cours a déjà');
    } finally { KS.CONVERSATIONS.pop(); }
    KS.CONVERSATIONS.push(Object.assign({}, KS.CONVERSATIONS[0]));
    try {
      throws(() => KS.split(CS, ctxS), /^CONVERSATIONS names « s-cafe » twice$/, 'Split refuse deux entrées de même id');
    } finally { KS.CONVERSATIONS.pop(); }
    /* Et par l'outil : la ligne fail du kit, sans que rien ne soit coupé. */
    const kfile = path.join(SD, 'tools', 'content', 'kinds', 'scenarios.js'), kold = text(kfile);
    fs.writeFileSync(kfile, kold.replace(/const CONVERSATIONS = \[\r?\n/, 'const CONVERSATIONS = [\n  { id: \'s-trein\', unit: \'cafe\', n: 21, track: \'leven\', place: \'x\', situation: \'y\' },\n'));
    const refused = runSd('split.js', [SD, path.join(SD, 'refus', 'scenarios')]);
    fs.writeFileSync(kfile, kold);
    same(refused, { code: 1, lines: ['fail scenarios -: the kind\'s split threw: CONVERSATIONS id « s-trein » is the id of the course\'s scenario « s-trein » (The train to Brussels): a conversation never repeats an existing scenario\'s id'] },
      'Split, lancée par l\'outil, dit la faute et ne coupe rien');
    ok(!fs.existsSync(path.join(SD, 'refus', 'scenarios')), 'refusée, Split n\'a rien écrit');

    /* De bout en bout : une ligne nommée à Split, rédigée et relue, check.js, Merge, le fichier récrit, Merge
       relancée à l'identique, les fins de ligne gardées, et un second Split qui ne coupe plus cette conversation. */
    const E2SS = path.join(SD, 'bout-en-bout'), E2S = path.join(E2SS, 'drafts', 'scenarios');
    same(runSd('split.js', [SD, E2S, 's-cafe']), { code: 0, lines: ['s-cafe 1'] }, 'Split nommé coupe une conversation');
    const dirS = path.join(E2S, 's-cafe'), inpS = JSON.parse(text(path.join(dirS, 'input.json')));
    put(dirS, 'draft.json', inpS.map(r => Object.assign({ id: r.id, stamp: r.stamp }, CAFE)));
    put(dirS, 'review.json', inpS.map(r => ({ id: r.id, verdict: 'keep' })));
    same(runSd('check.js', [dirS]).code, 0, 'le lot, rédigé et relu, passe');
    const merged = runSd('merge.js', [SD, E2S]);
    same(merged, { code: 0, lines: ['ok scenarios 1 taken, 0 dropped', 'ok scenarios.a1c.js 1 scenarios'] }, 'Merge écrit le fichier, et le dit');
    const after = text(A1C);
    ok(after.indexOf('  S({\n    id: \'s-cafe\', track: \'leven\', level: \'A1\', icon: \'\\u{1F37A}\',') > 0 && after.indexOf('      T(\'Goeiemiddag! Wat mag het zijn?\', { fr: ') > 0 &&
      after.indexOf('        C(\'Een koffie alstublieft. Is er iets vegetarisch?\', { fr: ') > 0 && after.indexOf('\n    outro: { fr: ') > 0 && !/\bunit\s*:/.test(after), 'le fichier écrit la conversation comme scenarios.js, sans clé unit (D22)');
    const CM = course(SD), got = CM.RAW.scenarios.find(s => s.id === 's-cafe');
    const norm = o => JSON.parse(JSON.stringify(o, (k, v) => (v === null ? undefined : v)));
    same([CM.RAW.scenarios.length, CM.RAW.scenarios[6].id, got.track, got.level, 'unit' in got, norm(got.steps)], [7, 's-cafe', 'leven', 'A1', false, norm(CAFE.steps)], 'le cours relu a sept conversations, la nouvelle en dernier, ses étapes telles qu\'écrites, sans unité');
    same(runSd('merge.js', [SD, E2S]), merged, 'relancée, Merge dit la même chose');
    same(text(A1C), after, 'le fichier est le même octet pour octet');
    const crlf = after.replace(/\n/g, '\r\n');
    fs.writeFileSync(A1C, crlf);
    runSd('merge.js', [SD, E2S]);
    same(text(A1C), crlf, 'le fichier garde ses fins de ligne \\r\\n, sans mélange');
    fs.writeFileSync(A1C, after);
    /* Ce que Merge refuse avant d'écrire : un id de CONVERSATIONS que le cours a écrit à la main (le cours a pu bouger
       depuis Split), et une conversation du fichier que plus aucune ligne prise n'écrit (il est récrit entier). */
    KS.CONVERSATIONS.push({ id: 's-bakker', unit: 'cafe', n: 21, track: 'leven', place: 'x', situation: 'y' });
    try {
      throws(() => KS.write([{ id: 's-afspraak' }], { repo: SD, course: () => CM }), /^CONVERSATIONS id « s-bakker » is the id of the course's scenario « s-bakker » \(At the baker’s\): a conversation never repeats an existing scenario's id$/,
        'Merge refuse un id de CONVERSATIONS que le cours a écrit à la main');
    } finally { KS.CONVERSATIONS.pop(); }
    throws(() => KS.write([{ id: 's-afspraak' }], { repo: SD, course: () => CM }), /^scenarios\.a1c\.js holds the conversation s-cafe, and no taken row writes it: Merge rewrites the file whole$/,
      'Merge refuse de récrire un fichier dont une conversation n\'a plus de ligne prise');
    same(runSd('split.js', [SD, path.join(SD, 'apres', 'scenarios')]), { code: 0, lines: ['s-afspraak 1', 's-school 1', 's-gemeente 1'] }, 'un second Split ne coupe plus la conversation fondue');
    /* Ce que le mainteneur lit d'une ligne : sa conversation, et la conversation écrite (comme le genre words : un genre sans table). */
    const readingS = require(path.join(SD, 'tools', 'content', 'lib', 'reading'));
    const everyS = readingS.every(SD, E2SS, 'scenarios').lines;
    same(everyS.slice(2, 6), ['1 rows: 1 taken, 0 dropped.', '', '- `s-cafe` (s-cafe) — ' + KS.CONVERSATIONS[0].place + ' · ' + KS.CONVERSATIONS[0].place, '  - course-written; kept by the first reader'],
      'l\'outil de lecture montre la conversation d\'une ligne');
    same(readingS.list(SD, E2SS).lines.filter(l => /^ {2}- row: /.test(l)).length, 1, 'la liste du contrôle du contenu la montre entière : chaque conversation est lue entière');
    /* Toutes les lignes écartées : Merge ne prend rien et n'écrit rien, que le fichier tienne une conversation ou non. */
    const DSD = path.join(SD, 'ecartee', 'scenarios'), keptS = text(A1C);
    dropped(E2S, DSD);
    same(runSd('merge.js', [SD, DSD]), { code: 0, lines: ['ok scenarios 0 taken, 1 dropped', 'ok scenarios.a1c.js unchanged: no row taken'] }, 'Merge de lignes toutes écartées ne prend rien, sans refus');
    ok(text(A1C) === keptS, 'écartée, la ligne laisse scenarios.a1c.js octet pour octet, conversation fondue comprise');
    fs.writeFileSync(A1C, emptyFile);
    same(runSd('merge.js', [SD, DSD]), { code: 0, lines: ['ok scenarios 0 taken, 1 dropped', 'ok scenarios.a1c.js unchanged: no row taken'] }, 'de même, le fichier livré vide');
    ok(text(A1C) === emptyFile, 'et le fichier vide reste tel que livré');
    same(KS.write([], { repo: SD, course: () => CM }), ['ok scenarios.a1c.js unchanged: no row taken'], 'write([]) ne prend rien');
    ok(text(A1C) === emptyFile, 'et laisse scenarios.a1c.js tel que livré');
    fs.writeFileSync(A1C, keptS);
    console.log('  scenarios      ' + KS.CONVERSATIONS.length + ' conversations ; chaque règle, Merge de bout en bout, relancée, second Split');
  }

  /* ==================================================== le genre scenarios-a2 */
  {
    /* tools/content/kinds/scenarios-a2.js dans une copie à lui : le cours y est celui du dépôt (les dix conversations
       d'A1, quatre écrites par le genre scenarios), scenarios.a2.js vidé par l'écrivain du genre. Le genre est le
       frère de scenarios, par la même usine : ses gardes, ses refus et son fichier sont ceux de l'usine. */
    const { oneLine } = require('../lib/text');
    const GS = path.join(TMP, 'conversations-a2');
    copyKit(ROOT, GS);
    emptyScenariosA2(GS);
    const runGs = (script, args) => runIn(GS, script, args);
    const K1 = require(path.join(GS, 'tools', 'content', 'kinds', 'scenarios')), KA = require(path.join(GS, 'tools', 'content', 'kinds', 'scenarios-a2'));
    const CB = course(GS), ctxB = { repo: GS, course: () => CB };
    const A1F = path.join(GS, 'src', 'content', 'scenarios.a1c.js'), A2F = path.join(GS, 'src', 'content', 'scenarios.a2.js');
    const emptyA2 = KA.fileLines([]).map(l => l + '\n').join('');

    /* Le câblage : la page charge scenarios.a2.js juste après scenarios.a1c.js, avant index.js ; test/smoke.js a sa propre liste. */
    const lines = text(path.join(ROOT, 'build.sh')).split(/\r?\n/).map(l => l.trim());
    same([lines.indexOf('src/content/scenarios.a2.js') - lines.indexOf('src/content/scenarios.a1c.js'), lines.indexOf('src/content/index.js') - lines.indexOf('src/content/scenarios.a2.js')], [1, 1],
      'le SRC de build.sh nomme scenarios.a2.js juste après scenarios.a1c.js, avant index.js');
    same(/'src\/content\/scenarios\.a1c\.js',\s*'src\/content\/scenarios\.a2\.js',\s*'src\/content\/index\.js'/.test(text(path.join(ROOT, 'test', 'smoke.js'))), true,
      'la liste de test/smoke.js nomme scenarios.a2.js entre scenarios.a1c.js et index.js');

    /* Le fichier livré à l'octet : les quatre conversations du cours, relues puis réécrites par l'usine, redonnent scenarios.a1c.js. */
    const rowOfS = s => ({ icon: s.icon, title: s.title, place: s.place, blurb: s.blurb, outro: s.outro, steps: s.steps.map(st => st.them ? st : { you: {
      ask: st.you.ask, hint: st.you.hint === undefined ? null : st.you.hint,
      choices: st.you.choices.map(c => ({ nl: c.nl, fr: c.fr, en: c.en, reply: c.reply === undefined ? null : c.reply, note: c.note === undefined ? null : c.note })) } }) });
    const rebuilt = K1.fileLines(K1.CONVERSATIONS.map(c => ({ c, row: rowOfS(CB.RAW.scenarios.find(s => s.id === c.id)) }))).map(l => l + '\n').join('');
    ok(rebuilt === text(path.join(ROOT, 'src', 'content', 'scenarios.a1c.js')).replace(/\r\n/g, '\n'),
      'l\'usine écrit scenarios.a1c.js à l\'octet, depuis les quatre conversations du cours : ' + rebuilt.length + ' signes');

    /* Les 4 conversations : ids, unités, voies ; chacune une situation, son unité du cours avec son numéro, et un id que le cours n'a pas. */
    same(KA.CONVERSATIONS.map(c => [c.id, c.unit, c.n, c.track].join(' ')), ['s-huisbaas huren 43 leven', 's-garage auto 52 leven', 's-klacht klachten 54 leven', 's-overleg overleg 51 werk'],
      'quatre conversations d\'A2, leurs ids, leurs unités et leur voie');
    ok(KA.CONVERSATIONS.every(c => oneLine(c.place) && oneLine(c.situation) && c.situation.length > 200 && CB.units.some(u => u.id === c.unit && u.n === c.n) && !CB.RAW.scenarios.some(s => s.id === c.id)),
      'chaque conversation a son lieu, une situation, une unité du cours avec son numéro, et un id que le cours n\'a pas');
    same([CB.RAW.scenarios.length, K1.CONVERSATIONS.length, CB.RAW.scenarios.every(s => s.level === 'A1')], [10, 4, true], 'le fichier vide ne pousse rien : dix conversations, toutes A1');

    /* Split : un lot par conversation d'A2 ; celui de scenarios ne coupe plus rien (le cours a ses quatre). */
    const KAD = path.join(GS, 'drafts', 'scenarios-a2');
    same(runGs('split.js', [GS, KAD]), { code: 0, lines: ['s-huisbaas 1', 's-garage 1', 's-klacht 1', 's-overleg 1'] }, 'Split de scenarios-a2 coupe un lot par conversation, une ligne par lot');
    same(runGs('split.js', [GS, path.join(GS, 'drafts', 'scenarios')]), { code: 0, lines: [] }, 'Split de scenarios ne coupe rien : le cours a ses quatre');
    const rowB = (dir, id) => JSON.parse(text(path.join(dir, id, 'input.json'))).find(r => r.id === id);
    same(rowB(KAD, 's-overleg'), { id: 's-overleg', stamp: kit.stamp(KA, KA.sourceOf(CB, 's-overleg'), CB.NL), copies: [], unit: 'overleg', n: 51, track: 'werk', setting: KA.CONVERSATIONS[3].place, situation: KA.CONVERSATIONS[3].situation },
      'une ligne d\'entrée : son unité, sa voie, son lieu et sa situation');

    /* Check : une conversation juste passe, et les gardes de l'usine valent pour ce genre. */
    const p = (fr, en) => ({ fr, en });
    const HUIS = {
      icon: '\u{1F527}', title: p('Le chauffage est en panne', 'The heating is broken'), place: p('{stad}, au téléphone, un soir de semaine', '{stad}, on the phone, a weekday evening'),
      blurb: p('Signaler une panne au propriétaire et convenir du jour de la réparation. Trois échanges.', 'Report a breakdown to the landlord and agree the day of the repair. Three exchanges.'),
      steps: [
        { them: { nl: 'Goedenavond, met de verhuurder. Wat kan ik voor u doen?', fr: 'Bonsoir, ici le propriétaire. Que puis-je faire pour vous ?', en: 'Good evening, this is the landlord. What can I do for you?', be: 'Goedenavond, met de verhuurder. Wat kan ik voor u doen?' } },
        { you: { ask: p('Dis ton nom et signale ce qui ne va pas.', 'Give your name and say what is wrong.'), choices: [
          { nl: 'Goedenavond, met {naam}. De verwarming werkt niet meer.', fr: 'Bonsoir, ici {naam}. Le chauffage ne marche plus.', en: 'Good evening, this is {naam}. The heating no longer works.', reply: null, note: null },
          { nl: 'Goedenavond, met {naam}. Er zit een lek in de badkamer.', fr: 'Bonsoir, ici {naam}. Il y a une fuite dans la salle de bains.', en: 'Good evening, this is {naam}. There is a leak in the bathroom.', reply: null,
            note: p('Un lek « zit » dans quelque chose : le verbe dit la position.', 'A leak “zit” in something: the verb says the position.') }
        ], hint: p('Commence par ton nom, puis dis le problème en une phrase.', 'Start with your name, then say the problem in one sentence.') } },
        { them: { nl: 'Dat is vervelend. Sinds wanneer is dat, en is het erg?', fr: 'C’est ennuyeux. Depuis quand, et est-ce grave ?', en: 'That is annoying. Since when is that, and is it bad?', be: 'Dat is vervelend. Sinds wanneer is dat, en is het erg?' } },
        { you: { ask: p('Dis depuis quand et demande la réparation.', 'Say since when and ask for the repair.'), choices: [
          { nl: 'Sinds gisteren, en het is erg koud. Kunt u een herstelling regelen?', fr: 'Depuis hier, et il fait très froid. Pouvez-vous organiser une réparation ?', en: 'Since yesterday, and it is very cold. Can you arrange a repair?', reply: null, note: null },
          { nl: 'Sinds twee dagen. Kunt u de loodgieter sturen?', fr: 'Depuis deux jours. Pouvez-vous envoyer le plombier ?', en: 'Since two days. Can you send the plumber?', reply: null, note: null }
        ], hint: null } },
        { them: { nl: 'Ik bel de loodgieter. Past donderdag om acht uur?', fr: 'J’appelle le plombier. Jeudi à huit heures, ça vous va ?', en: 'I will call the plumber. Does Thursday at eight o’clock suit you?', be: 'Ik bel de loodgieter. Past donderdag om acht uur?' } },
        { you: { ask: p('Accepte, ou propose un autre jour.', 'Accept, or suggest another day.'), choices: [
          { nl: 'Ja, donderdag om acht uur past goed. Dank u wel.', fr: 'Oui, jeudi à huit heures me convient. Merci beaucoup.', en: 'Yes, Thursday at eight o’clock suits me. Thank you.',
            reply: { nl: 'Goed, tot donderdag dan.', fr: 'Bien, à jeudi alors.', en: 'Good, see you Thursday then.', be: 'Goed, tot donderdag dan.' }, note: null },
          { nl: 'Nee, ik werk dan. Kan het vrijdag?', fr: 'Non, je travaille à ce moment-là. Ça peut être vendredi ?', en: 'No, I am working then. Could it be Friday?', reply: null, note: null }
        ], hint: null } }
      ],
      outro: p('Tu as signalé la panne et fixé le jour. Au téléphone, des phrases courtes suffisent.', 'You reported the breakdown and fixed the day. On the phone, short sentences are enough.')
    };
    const clone = o => JSON.parse(JSON.stringify(o));
    const atB = row => KA.check(Object.assign({ id: 's-huisbaas' }, row), rowB(KAD, 's-huisbaas'), ctxB);
    same(atB(HUIS), [], 'une conversation d\'A2 juste passe');
    same(atB(Object.assign(clone(HUIS), { blurb: p('Commandez et payez. Trois échanges.', 'Order and pay. Three exchanges.') })), [VOUS('blurb.fr')],
      'les gardes de l\'usine valent pour scenarios-a2 : un « vous » dans le français est refusé');

    /* Un mot néerlandais que la prose plus ancienne écrit nu (6d.4), un mot de QUOTE_OK qui deviendrait du cours (6d.3), « hoe lang » en deux mots. */
    const SERVICE = bareAt(CB, 'service');
    const withS = f => { const r = clone(HUIS); r.id = 's-huisbaas'; f(r); return r; };
    const chkS = row => KA.check(row, rowB(KAD, 's-huisbaas'), ctxB);
    const nlS = (r, i, t) => { r.steps[i].them.nl = t; r.steps[i].them.be = t; };
    same(chkS(withS(r => { r.steps[1].you.choices[0] = { nl: 'Goedenavond, met {naam}. De service werkt niet meer.', fr: 'Bonsoir, ici {naam}. Le service ne marche plus.', en: 'Good evening, this is {naam}. The service no longer works.', reply: null, note: null }; })),
      [PROSE_BARE('steps[1].you.choices[0].nl', 'service', SERVICE)], 'un mot que la prose écrit nu (service) dans un choix : refusé, le champ nommé');
    same(chkS(withS(r => nlS(r, 0, 'Goedenavond, met de service. Wat kan ik voor u doen?'))),
      [PROSE_BARE('steps[0].them.nl', 'service', SERVICE), PROSE_BARE('steps[0].them.be', 'service', SERVICE)], 'dans une réplique : nl, puis be');
    same(chkS(withS(r => { r.steps[5].you.choices[0].reply.nl = 'Goed, tot de service dan.'; r.steps[5].you.choices[0].reply.be = 'Goed, tot de service dan.'; })),
      [PROSE_BARE('steps[5].you.choices[0].reply.nl', 'service', SERVICE), PROSE_BARE('steps[5].you.choices[0].reply.be', 'service', SERVICE)], 'dans une réponse : nl, puis be');
    same(chkS(withS(r => { r.steps[1].you.choices[0].nl = 'Goedenavond, met {naam}. Het merk werkt niet meer.'; })),
      [QO('steps[1].you.choices[0].nl')], 'un mot de QUOTE_OK (merk) : refusé, 6d.3 nommé');
    same(chkS(withS(r => { r.steps[1].you.choices[0].nl = 'Goedenavond, met Tom. De film werkt niet meer.'; })), [], 'un nom et un mot de SHARED_OK ne sont pas refusés');
    same(K1.CONVERSATIONS.map(c => K1.check(Object.assign({ id: c.id }, rowOfS(CB.RAW.scenarios.find(s => s.id === c.id))), { id: c.id }, ctxB).filter(w => /6d\.[34]|hoe lang/.test(w))), [[], [], [], []],
      'les quatre conversations d\'A1 ne sont refusées par aucune de ces gardes');
    same(chkS(withS(r => nlS(r, 2, 'Hoe lang is dat al zo, en is het erg?'))), [HOE('steps[2].them.nl'), HOE('steps[2].them.be')], '« hoe lang » en deux mots dans une réplique : nl, puis be');
    same(chkS(withS(r => { r.steps[1].you.choices[0].en = 'Good evening, this is {naam}. The heating no longer works (hoe lang).'; })), [HOE('steps[1].you.choices[0].en')], '« hoe lang » dans l\'anglais aussi');
    same(chkS(withS(r => nlS(r, 2, 'Hoelang is dat al zo, en is het erg?'))), [], '« hoelang » en un mot n\'est pas refusé');

    /* Un id que le cours a déjà : refusé par Split, qui nomme le fichier qui le tient (scenarios.a1c.js ou scenarios.js), et un id deux fois. */
    const kfile = path.join(GS, 'tools', 'content', 'kinds', 'scenarios-a2.js'), kold = text(kfile);
    const refuse = (from, to) => {
      fs.writeFileSync(kfile, kold.replace('id: \'' + from + '\'', 'id: \'' + to + '\''));
      try { return runGs('split.js', [GS, path.join(GS, 'refus', 'scenarios-a2')]); } finally { fs.writeFileSync(kfile, kold); }
    };
    const FAIL = tail => ({ code: 1, lines: ['fail scenarios-a2 -: the kind\'s split threw: ' + tail] });
    same(refuse('s-huisbaas', 's-cafe'), FAIL('CONVERSATIONS id « s-cafe » is the id of the course\'s scenario « s-cafe » (Having a drink), written by src/content/scenarios.a1c.js: a conversation never repeats an existing scenario\'s id'),
      'Split refuse l\'id d\'une conversation de scenarios.a1c.js, et nomme le fichier');
    same(refuse('s-huisbaas', 's-trein'), FAIL('CONVERSATIONS id « s-trein » is the id of the course\'s scenario « s-trein » (The train to Brussels), written by src/content/scenarios.js: a conversation never repeats an existing scenario\'s id'),
      'Split refuse l\'id d\'une conversation de scenarios.js, et nomme le fichier');
    ok(!fs.existsSync(path.join(GS, 'refus', 'scenarios-a2')), 'refusée, Split n\'a rien écrit');
    same(refuse('s-garage', 's-huisbaas'), FAIL('CONVERSATIONS names « s-huisbaas » twice'), 'Split refuse deux entrées de même id');

    /* De bout en bout : write([]) laisse le fichier vide, puis une ligne nommée à Split, rédigée et relue, check.js, Merge, le fichier récrit,
       Merge relancée à l'identique, scenarios.a1c.js intact, et un fichier qui tient une conversation sans ligne prise refusé. */
    same(KA.write([], ctxB), ['ok scenarios.a2.js unchanged: no row taken'], 'write([]) ne prend rien');
    ok(text(A2F) === emptyA2, 'et laisse le fichier tel que livré');
    const E2B = path.join(GS, 'bout-en-bout', 'drafts', 'scenarios-a2');
    same(runGs('split.js', [GS, E2B, 's-huisbaas']), { code: 0, lines: ['s-huisbaas 1'] }, 'Split nommé coupe une conversation');
    const dirB = path.join(E2B, 's-huisbaas'), inpB = JSON.parse(text(path.join(dirB, 'input.json')));
    put(dirB, 'draft.json', inpB.map(r => Object.assign({ id: r.id, stamp: r.stamp }, HUIS)));
    put(dirB, 'review.json', inpB.map(r => ({ id: r.id, verdict: 'keep' })));
    same(runGs('check.js', [dirB]).code, 0, 'le lot, rédigé et relu, passe');
    const a1Before = text(A1F);
    const mergedB = runGs('merge.js', [GS, E2B]);
    same(mergedB, { code: 0, lines: ['ok scenarios-a2 1 taken, 0 dropped', 'ok scenarios.a2.js 1 scenarios'] }, 'Merge écrit le fichier, et le dit');
    const afterB = text(A2F);
    ok(afterB.indexOf('  S({\n    id: \'s-huisbaas\', track: \'leven\', level: \'A2\', icon: \'\\u{1F527}\',') > 0 && !/\bunit\s*:/.test(afterB), 'le fichier écrit la conversation au niveau A2, sans clé unit (D22)');
    ok(text(A1F) === a1Before, 'scenarios.a1c.js n\'a pas bougé');
    const CN = course(GS);
    same([CN.RAW.scenarios.length, CN.RAW.scenarios[10].id, CN.RAW.scenarios[10].level, CN.RAW.scenarios[10].track], [11, 's-huisbaas', 'A2', 'leven'], 'le cours relu a onze conversations, la nouvelle en dernier, au niveau A2');
    same(runGs('merge.js', [GS, E2B]), mergedB, 'relancée, Merge dit la même chose');
    ok(text(A2F) === afterB, 'le fichier est le même octet pour octet');
    throws(() => KA.write([{ id: 's-garage' }], { repo: GS, course: () => CN }), /^scenarios\.a2\.js holds the conversation s-huisbaas, and no taken row writes it: Merge rewrites the file whole$/,
      'Merge refuse de récrire un fichier dont une conversation n\'a plus de ligne prise');
    const DGS = path.join(GS, 'ecartee', 'scenarios-a2');
    dropped(E2B, DGS);
    same(runGs('merge.js', [GS, DGS]), { code: 0, lines: ['ok scenarios-a2 0 taken, 1 dropped', 'ok scenarios.a2.js unchanged: no row taken'] }, 'Merge de lignes toutes écartées ne prend rien, sans refus');
    ok(text(A2F) === afterB, 'écartée, la ligne laisse scenarios.a2.js octet pour octet, conversation fondue comprise');
    fs.writeFileSync(A2F, emptyA2);
    same(runGs('merge.js', [GS, DGS]), { code: 0, lines: ['ok scenarios-a2 0 taken, 1 dropped', 'ok scenarios.a2.js unchanged: no row taken'] }, 'de même, le fichier livré vide');
    ok(text(A2F) === emptyA2, 'et le fichier vide reste tel que livré');
    console.log('  scenarios-a2   ' + KA.CONVERSATIONS.length + ' conversations ; l\'usine à l\'octet, les gardes, les refus d\'id, Merge de bout en bout, relancée');
  }

  /* ==================================================== 9. l'outil de lecture
     Un bloc : ses noms ne croisent pas ceux des sections que d'autres tâches ajoutent. */
  {
    const reading = require(path.join(LIB, 'reading'));
    const G = C.NL.gloss, WS = path.join(TMP, 'lecture-ws');
    const head = id => '- `' + C.byId(id).nl + '` (' + id + ') — ' + G.LANGS.map(l => G.of(C.byId(id), l)).join(' · ');
    const part = (lines, name) => {
      const a = lines.indexOf('## ' + name);
      let b = a + 1;
      while (b < lines.length && !/^## /.test(lines[b])) b++;
      return lines.slice(a, b);
    };

    /* L'espace de travail : le genre d'essai tel que la section 6 l'a fondu, le genre vide, et
       deux genres écrits ici. « lecture » prend les 25 premiers mots en deux lots, tous gardés,
       et un mot de plus d'un mot s'y lit en entier ; « exemples » donne des phrases, ou une
       raison de n'en pas donner (« skip »), et « skip: ask » va au mainteneur. */
    fs.cpSync(KIND, path.join(WS, 'drafts', 'essai'), { recursive: true });
    same(run('split.js', [TMP, path.join(WS, 'drafts', 'vide')]), { code: 0, lines: [] }, 'le genre vide se coupe dans l\'espace de lecture');
    kindFile('lecture', `module.exports = {
  stamp: ['meaning'],
  fields: ['mot'],
  tables: ['lecture'],
  split: C => {
    const ids = C.sources.filter(s => s.kind === 'word').slice(0, 25).map(s => s.id);
    const rows = list => list.map(id => ({ id, nl: C.byId(id).nl }));
    return [{ batch: 'a', rows: rows(ids.slice(0, 12)) }, { batch: 'b', rows: rows(ids.slice(12)) }];
  },
  check: (row, input) => row.mot === input.nl.toUpperCase() ? [] : ['mot is not ' + input.nl.toUpperCase()],
  readWhole: row => row.mot.indexOf(' ') >= 0 ? 'two words' : '',
  merge: row => ({ lecture: row.mot })
};
`);
    const LDIR = path.join(WS, 'drafts', 'lecture');
    same(run('split.js', [TMP, LDIR]), { code: 0, lines: ['a 12', 'b 13'] }, 'le genre « lecture » se coupe');
    ['a', 'b'].forEach(b => {
      const input = JSON.parse(text(path.join(LDIR, b, 'input.json')));
      put(path.join(LDIR, b), 'draft.json', input.map(r => Object.assign({ id: r.id, stamp: r.stamp, mot: r.nl.toUpperCase() },
        r.nl === 'tot ziens' ? { unsure: 'tot ziens, or tot straks?' } : {})));
      put(path.join(LDIR, b), 'review.json', input.map(r => ({ id: r.id, verdict: 'keep' })));
    });
    const LT = path.join(TMP, 'src', 'content', 'lecture.js');
    fs.writeFileSync(LT, '/* La table de lecture de test/tools/fanout.js. */\n' + table.MARKER + '\nNL.content.byDutch[\'lecture\'] = {\n};\n');
    same(run('merge.js', [TMP, LDIR]), { code: 0, lines: ['ok lecture 25 taken, 0 dropped', 'ok lecture.js 25 set, 0 removed'] }, 'le genre « lecture » se fond');
    /* Les mots sans phrase à HEAD, et un mot qui a la sienne, lus dans le cours et pas écrits ici :
       le Merge des phrases (tâches 34 et 41) en donne à des mots qui n'en avaient pas. */
    /* Le cours n'a plus de mot sans phrase : la copie en fait trois, en retirant à sourced.js les trois premiers mots qu'il tient. */
    const SRCT = path.join(TMP, 'src', 'content', 'sourced.js');
    let cut = 0;
    fs.writeFileSync(SRCT, fs.readFileSync(SRCT, 'utf8').split(/\r?\n/).filter(l => !(cut < 3 && /^  '[^']+': \[\{ nl:/.test(l) && ++cut)).join('\n'));
    same(cut, 3, 'la copie de sourced.js perd trois mots');
    const CX = course(TMP);
    const bare = CX.sources.filter(s => s.kind === 'word' && !(s.drills && s.drills.length)).map(s => s.id);
    const sentenced = CX.sources.find(s => s.kind === 'word' && s.drills && s.drills.length).id;
    kindFile('exemples', `module.exports = {
  stamp: ['meaning'],
  fields: ['phrases'],
  optional: ['skip'],
  tables: [],
  split: () => [{ batch: 'een', rows: [{ id: '${bare[0]}' }, { id: '${bare[2]}' }, { id: '${sentenced}' }] }],
  check: () => [],
  forMaintainer: row => row.skip === 'ask' ? 'skip is ask' : '',
  merge: () => ({})
};
`);
    const XDIR = path.join(WS, 'drafts', 'exemples'), XEEN = path.join(XDIR, 'een');
    same(run('split.js', [TMP, XDIR]), { code: 0, lines: ['een 3'] }, 'le genre « exemples » se coupe');
    const xs = JSON.parse(text(path.join(XEEN, 'input.json')));
    put(XEEN, 'draft.json', [
      { id: bare[0], stamp: xs[0].stamp, phrases: [], skip: 'no candidate fits' },
      { id: bare[2], stamp: xs[1].stamp, phrases: [], skip: 'ask' },
      { id: sentenced, stamp: xs[2].stamp, phrases: ['Ik versta u.'] }
    ]);
    put(XEEN, 'review.json', [{ id: bare[0], verdict: 'keep' }, { id: bare[2], verdict: 'for maintainer: skip is ask' }, { id: sentenced, verdict: 'keep' }]);
    put(XEEN, 'disputes.md', '## ' + bare[2] + '\nSource: ' + C.byId(bare[2]).nl + '\nRow: skip ask\nFirst reader: for maintainer: skip is ask\n');
    put(XEEN, 'rulings.json', [{ id: bare[2], ruling: 'drop', words: 'leave it', confirmed: true, date: '2026-10-22' }]);
    ok(kit.check(TMP, XEEN).ok, 'le lot « exemples » passe Check');

    /* Ce que le kit donne à l'outil : readKind, et readWhole dans le module d'un genre. */
    const rk = kit.readKind(TMP, KIND);
    same(rk.name, 'essai', 'readKind nomme le genre par son dossier');
    same(rk.lines, GOOD_EEN.concat(check(TWEE)), 'readKind dit les lignes de Check de chaque lot');
    same(rk.rows.map(x => [x.input.id, x.batch, x.from || (x.drop ? 'drop' : x.why), x.ruling ? x.ruling.ruling : null]), [
      ['overleven:w1', 'een', 'draft', null],
      ['overleven:w2', 'een', 'retry', null],
      ['bakker:w22', 'een', 'change', 'change'],
      ['thuis:w24', 'twee', 'drop', 'drop'],
      ['thuis:w1', 'twee', 'retry', 'keep']
    ], 'readKind rend chaque ligne d\'entrée, son lot, ce que Merge en prend et la décision du mainteneur');
    same(kit.loadKind(TMP, 'essai').readWhole(), '', 'un genre qui ne dit rien ne fait rien lire en entier');
    kindFile('entier', 'module.exports = { stamp: [], fields: [\'mot\'], tables: [], split: () => [], check: () => [], merge: () => ({}), readWhole: \'oui\' };\n');
    throws(() => kit.loadKind(TMP, 'entier'), /^kind entier: readWhole is not a function$/, 'readWhole est une fonction');

    /* L'échantillon : 1 sur 10, au moins 10, et le même à chaque lecture. */
    same([0, 5, 10, 11, 100, 101, 360].map(reading.size), [0, 5, 10, 10, 10, 11, 36], 'la taille de l\'échantillon : 1 sur 10, au moins 10, au plus tout');
    const words = C.sources.filter(s => s.kind === 'word').slice(0, 25).map(s => s.id);
    const whole = words.filter(id => C.byId(id).nl.indexOf(' ') >= 0), others = words.filter(id => whole.indexOf(id) < 0);
    const sha1 = s => crypto.createHash('sha1').update(s).digest('hex');
    const ranked = others.slice().sort((a, b) => sha1('lecture ' + a) < sha1('lecture ' + b) ? -1 : 1).slice(0, 10);
    const sample = others.filter(id => ranked.indexOf(id) >= 0);
    same(reading.pick('lecture', others), sample, 'l\'échantillon : les plus petits sha1 de « <genre> <id> », dans l\'ordre de l\'entrée');

    /* La liste du contrôle du contenu. */
    const L = reading.list(TMP, WS);
    ok(L.ok, 'la liste se lit : ' + L.lines.filter(l => /^fail /.test(l)).join(' | '));
    same(L.lines.slice(0, 3), ['# Reading list', '', 'Read for the content check, at HEAD: every row its kind marks to read whole (a new Flemish form, a generated sentence, a written or edited translation), every row the maintainer ruled, and a sample of the other taken rows, 1 in 10 and at least 10 per kind, the same on every run. Under each row, what each of its kind\'s tables holds for it.'],
      'la liste dit ce qu\'elle tient');
    same(L.lines.filter(l => /^## /.test(l)), ['## essai', '## exemples', '## lecture', '## vide'], 'un titre par genre coupé, dans l\'ordre des noms');
    const ESSAI = [
      head('overleven:w1'), '  - kept by the first reader; sampled', '  - essai.js: \'GOEIEDAG|\'',
      head('overleven:w2'), '  - kept by the second reader; sampled', '  - essai.js: \'DAG|reprise\'',
      head('bakker:w22'), '  - ruled change on 2026-10-22: keep it, and say why', '  - essai.js: \'MEENEMEN|changé\'',
      head('thuis:w24'), '  - ruled drop on 2026-10-22', '  - essai.js: \'avant\'',
      head('thuis:w1'), '  - ruled keep on 2026-10-22: the retry is right', '  - essai.js: \'DE STRAAT|reprise\''
    ];
    same(part(L.lines, 'essai'), ['## essai', '', '5 rows: 4 taken, 1 dropped. Listed: 3 ruled, 0 read whole, 2 sampled of 2 others.', ''].concat(ESSAI, ['']),
      'un genre : ses comptes, puis chaque ligne listée, sa source, pourquoi elle est là, et ce que ses tables tiennent à HEAD');
    same(part(L.lines, 'exemples').slice(0, 3), ['## exemples', '', '3 rows: 2 taken, 1 dropped. Listed: 1 ruled, 0 read whole, 2 sampled of 2 others.'], 'une ligne écartée par le mainteneur est listée');
    const lecture = part(L.lines, 'lecture');
    same(lecture.slice(0, 3), ['## lecture', '', '25 rows: 25 taken, 0 dropped. Listed: 0 ruled, 4 read whole, 10 sampled of 21 others.'], 'un genre de 21 autres lignes en lit 10');
    same(lecture.filter(l => /^- /.test(l)), words.filter(id => whole.indexOf(id) >= 0 || sample.indexOf(id) >= 0).map(head),
      'les lignes à lire en entier et l\'échantillon, dans l\'ordre de l\'entrée');
    const w3 = lecture.indexOf(head('overleven:w3'));
    same(lecture.slice(w3 + 1, w3 + 4), ['  - two words; kept by the first reader', '  - lecture.js: \'TOT ZIENS\'', '  - unsure: tot ziens, or tot straks?'],
      'une ligne lue en entier dit la raison de son genre, et son doute');
    same(part(L.lines, 'vide'), ['## vide', '', '0 rows: 0 taken, 0 dropped. Listed: 0 ruled, 0 read whole, 0 sampled of 0 others.'], 'un genre sans ligne n\'a que ses comptes');
    same(reading.list(TMP, WS), L, 'la liste est la même à chaque lecture');
    same(run('reading.js', [TMP, WS]), { code: 0, lines: L.lines.filter(Boolean) }, 'reading.js imprime la liste');

    /* --kind : chaque ligne d'un genre. */
    const EVERY = ['# essai: every row', '', '5 rows: 4 taken, 1 dropped.', ''].concat(ESSAI.map(l => l.replace('; sampled', '')));
    same(reading.every(TMP, WS, 'essai'), { ok: true, lines: EVERY }, '--kind liste chaque ligne du genre, sans échantillon');
    same(run('reading.js', [TMP, WS, '--kind', 'essai']), { code: 0, lines: EVERY.filter(Boolean) }, 'reading.js --kind imprime chaque ligne');
    same(run('reading.js', [TMP, WS, '--kind', 'inconnu']), { code: 1, lines: ['fail inconnu -: never split: run Split first'] }, '--kind refuse un genre jamais coupé');

    /* --unsentenced : les mots sans phrase à HEAD, et la ligne de chacun dans le genre des exemples. */
    const U = reading.unsentenced(TMP, WS, { sentences: 'exemples' });
    ok(U.ok, '--unsentenced se lit : ' + U.lines.filter(l => /^fail /.test(l)).join(' | '));
    same(U.lines.slice(0, 10), ['# Words without a sentence', '', bare.length + ' words have no example sentence. Under each, its row in drafts/exemples.', '',
      head(bare[0]), '  - exemples: {"phrases":[],"skip":"no candidate fits"}; kept by the first reader',
      head(bare[1]), '  - exemples: no row',
      head(bare[2]), '  - exemples: ruled drop on 2026-10-22: leave it'
    ], 'chaque mot sans phrase : sa ligne gardée et sa raison, pas de ligne, ou la décision qui l\'écarte');
    same(U.lines.filter(l => /^- /.test(l)), bare.map(head), 'les mots sans phrase, dans l\'ordre du cours, et eux seuls (' + C.byId(sentenced).nl + ' a la sienne)');
    same(run('reading.js', [TMP, WS, '--unsentenced']), { code: 1, lines: ['fail examples -: never split: run Split first'] }, 'reading.js --unsentenced lit le genre examples');

    /* Les refus. */
    same(reading.list(TMP, path.join(TMP, 'nulle')), { ok: false, lines: ['fail reading -: no split kind in ' + path.join(TMP, 'nulle', 'drafts')] }, 'un espace sans genre coupé est refusé');
    const LA = path.join(LDIR, 'a'), lrev = text(path.join(LA, 'review.json'));
    put(LA, 'review.json', lrev.replace('"keep"', '"kept"'));
    const bad = reading.every(TMP, WS, 'lecture');
    ok(!bad.ok && bad.lines[bad.lines.length - 1] === 'fail lecture -: batch a does not pass Check', 'un lot qui ne passe pas Check est refusé : ' + JSON.stringify(bad.lines.slice(-1)));
    put(LA, 'review.json', lrev);
    fs.renameSync(path.join(LDIR, 'b', 'review.json'), path.join(LDIR, 'b', 'review.json.old'));
    const open = reading.list(TMP, WS);
    same([open.ok, open.lines.length, open.lines[0]], [false, 13, 'fail lecture ' + words[12] + ': unsettled, no review'], 'une ligne non réglée est refusée, et la liste avec');
    fs.renameSync(path.join(LDIR, 'b', 'review.json.old'), path.join(LDIR, 'b', 'review.json'));
    fs.renameSync(LT, LT + '.old');
    same(reading.every(TMP, WS, 'lecture'), { ok: false, lines: ['fail lecture -: no table file src/content/lecture.js'] }, 'une table sans fichier est refusée');
    fs.renameSync(LT + '.old', LT);
    edit('W(\'goeiedag\'', 'W(\'hallo\'');
    same(reading.every(TMP, WS, 'essai'), { ok: false, lines: ['fail essai overleven:w1: no longer an item'] }, 'une ligne dont l\'élément n\'est plus est refusée');
    fs.writeFileSync(LEX, lexicon);
    const USAGE = ['usage: node tools/content/reading.js <repo> <WS> [--kind <kind> | --unsentenced]'];
    [[TMP], [TMP, WS, '--kind'], [TMP, WS, '--unsentenced', 'essai'], [TMP, WS, '--tout']].forEach(a =>
      same(run('reading.js', a), { code: 1, lines: USAGE }, 'reading.js ' + a.slice(1).join(' ') + ' dit son usage'));
    console.log('  lecture        liste, --kind, --unsentenced, échantillon ' + sample.length + ' sur ' + others.length + ', refus');
  }

  console.log('\n' + checks + ' contrôles, ' + (fails === 0 ? 'KIT CONFORME' : fails + ' ÉCHEC(S)'));
}

/* Le code de sortie est posé, et l'enfant finit quand sa boucle se vide (section 6). */
main().then(() => {
  fs.rmSync(TMP, { recursive: true, force: true });
  process.exitCode = fails ? 1 : 0;
}, e => {
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log('CRASH ' + (e && e.stack || e));
  process.exitCode = 1;
});
