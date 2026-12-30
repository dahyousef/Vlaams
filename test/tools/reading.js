/* Le contrôle de la lecture, tools/audio/lib/reading.js (D84) : ce que le front end lit pour un mot, comparé au
   dictionnaire, et ce que la voix reçoit à la place.
     node test/tools/reading.js .
   Sans paquet, sans voix, sans dictionnaire, sans .cache/ et sans réseau : les lignes du front end et les prononciations du
   dictionnaire sont écrites ici, et inventées : aucune prononciation du vrai dictionnaire n'entre dans le dépôt, qui n'en
   reprend que des faits (ATTRIBUTION.md). Ce que ce contrôle ne voit pas : si une correction sonne
   mieux. Personne n'écoute (D78) : le dictionnaire a raison, par décision. */
const fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.resolve(process.argv[2] || '.');
const R = require(path.join(ROOT, 'tools', 'audio', 'lib', 'reading'));

let fails = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { console.log('  FAIL: ' + m); fails++; } };
const same = (got, want, m) => ok(JSON.stringify(got) === JSON.stringify(want), m + ' : ' + JSON.stringify(got) + ', attendu ' + JSON.stringify(want));
const E = (ipa, word, ...tags) => ({ word: word || 'x', ipa, tags });
/* le verdict et la ligne corrigée d'un mot, contre une ou plusieurs prononciations */
const v = (line, ...ipa) => { const r = R.judge('x', line, ipa.map(i => typeof i === 'string' ? E(i) : i)); return [r.verdict, r.reads]; };

async function suite(TMP) {
  /* ==================================================== 1. deux façons d'écrire un son ne sont pas une différence */
  [['hˈɑmp', '/ɦɑmp/', 'h et ɦ'], ['bˈɵp', '/bʏp/', 'ɵ et ʏ'], ['tˈɛɪt', '/tɛit/', 'ɪ et i après une voyelle'], ['zˈʌʊt', '/zɑut/', 'ʌʊ et ɑu'],
    ['wˈɛl', '/wɛl/', 'rien à redire'], ['flˈɪːr', '/fleːr/', 'ɪː devant r'], ['knˈɔːr', '/knoːr/', 'ɔː devant r'], ['flˈɪr', '/fleːr/', 'ɪ devant le r final'],
    ['vˈiːp', '/vip/', 'la longueur de i'], ['hˈuːs', '/ɦus/', 'la longueur de u'], ['hˈɑmd', '/ɦɑmt/', 'd et t en fin de mot'], ['ˈɑfstˌɑnt', '/ˈɑvstɑnt/', 'f et v devant une consonne'],
    ['bˈɑkkər', '/bɑkər/', 'une consonne double'], ['fˈɑnk', '/fɑŋk/', 'n et ŋ devant k'], ['ʃˈaːl', '/sjaːl/', 'ʃ et sj'], ['kˈɑtʲə', '/kɑtjə/', 'tʲ et tj'],
    ['mˈiːjə', '/miə/', 'un j entre i et une voyelle'], ['mˈɔɾri', '/ˈmɔ.ri/', 'ɾ devant r'], ['ˌɑlst', '/ɑ(l)st/', 'un son facultatif']]
    .forEach(t => same(v(t[0], t[1])[0], 'agrees', 'même son : ' + t[2]));
  same(v('mˈɔɾri', '/ˈmɔ.ri/')[1], 'mˈɔri', 'ɾ devant r est ôté de ce que la voix lit');
  same(v('ˈɔɲə', '/ˈɔnjə/'), ['agrees', 'ˈɔnjə'], 'ɲ s\'écrit nj, le symbole que la voix connaît');
  same(R.settle('ˈɔɾˈrɲ'), 'ˈɔˈrnj', 'les deux symboles sont récrits partout, marque comprise');
  [['lˈɛɪ', '/lɛi̯/', 'la marque d\'une voyelle qui ne fait pas syllabe'], ['pˈœytɣˌaːp', '/ˈpœytxaːp/', 'ɣ et x après une consonne'], ['ˈɔnɣəp', '/ˈɔŋɣəp/', 'n et ŋ devant ɣ'],
    ['pˈɪnzdɑp', '/ˈpɪnsdɑp/', 'z et s'], ['ˈɑbsoːl', '/ˈɑpsoːl/', 'b et p'], ['pˈiwjaːp', '/ˈpiu̯jaːp/', 'w et u après une voyelle'], ['pˈiwə', '/ˈpiu̯ə/', 'w et u entre deux voyelles']]
    .forEach(t => same(v(t[0], t[1]), ['agrees', t[0]], 'même son : ' + t[2]));

  /* ==================================================== 2. l'accent */
  same(v('mˈoːjɛp', '/moːˈjɛp/'), ['stress', 'moːjˈɛp'], 'l\'accent va sur la voyelle, jamais sur le j qui la précède');
  same(v('ˈaːjœyf', '/aːˈjœyf/'), ['stress', 'aːjˈœyf'], 'de même au début du mot');
  same(v('mˈuləfˌɑp', '/mu.lə.ˈfɑp/'), ['stress', 'muləfˈɑp'], 'l\'accent va sur la voyelle que le dictionnaire accentue, et prend la place de la marque secondaire');
  same(v('hˈɑmoː', E('[ɦɑˈmoː]', 'x', 'Belgium')), ['stress', 'hɑmˈoː'], 'de même sans marque secondaire');
  same(v('fˈɑp', '/fɑp/')[0], 'agrees', 'un dictionnaire sans marque ne contredit pas l\'accent');

  /* ==================================================== 3. les cinq sons corrigés, et ceux qui ne le sont pas */
  same(v('pˈɪkɛl', '/ˈpɪkəl/'), ['rewritten', 'pˈɪkəl'], 'une voyelle pleine où le dictionnaire a un schwa');
  same(v('ʋˈɔmən', '/ˈʋoːmə(n)/'), ['rewritten', 'ʋˈoːmən'], 'ɔ où il a oː');
  same(v('ˌɑlspɵklˈif', '/ˌɑ(l)spyˈklif/'), ['rewritten', 'ˌɑlspyklˈif'], 'ɵ où il a y');
  same(v('lˈɪvaː', '/ˈli.vaː/'), ['rewritten', 'lˈivaː'], 'ɪ où il a i');
  same(v('wˈeːkər', '/ˈʋeːkər/'), ['rewritten', 'ʋˈeːkər'], 'w où il a ʋ');
  same(v('dˈɛvlʌʊ', '/dəˈvlɑu/'), ['rewritten+stress', 'dəvlˈʌʊ'], 'un son et l\'accent ensemble');
  same(v('pˈɑnkən', '/ˈpɛŋkə(n)/'), ['differs', 'pˈɑnkən'], 'un son que la règle ne nomme pas reste tel quel, et compte contre la lecture');
  same(v('jˈɔf', '/dʒɔf/')[0], 'misread', 'un son d\'emprunt (ʒ) lu à la néerlandaise : mal lu');
  same(v('bˈɵx', '/bɵɡ/')[0], 'misread', 'un son d\'emprunt (ɡ) : mal lu');
  same(v('dˌeːɑdlˈinə', '/ˈdɛtlɑin/')[0], 'misread', 'trois sons ou plus : mal lu');
  same([v('pˈɑlɔm', '/ˈtɛsɔm/'), v('pˈɑlɔm', '/ˈtɛlɔm/')].map(r => r[0]), ['misread', 'differs'], 'trois sons, puis deux');
  same(v('pˈɑlɔmɛn', '/ˈtɛlɔmən/')[0], 'differs', 'un son que la règle corrige ne compte pas parmi les trois');
  same(v('zˈyːr', '/zyr/')[0], 'agrees', 'la longueur de y');
  same(v('sˈaːnə'), ['none', 'sˈaːnə'], 'sans prononciation au dictionnaire : rien à comparer');
  same(v('pˈivɪp', '/ˈpɪvɪp/')[0], 'differs', 'i où le dictionnaire a ɪ : la règle ne va que dans l\'autre sens');

  /* ==================================================== 4. quelle prononciation compte */
  same(v('pˈɪkəl', '/dʒɔf/', '/ˈpɪkəl/')[0], 'agrees', 'la prononciation qui laisse le moins de différences');
  same(v('hˈɑmoː', '/ɦɑˈmoː/', '/ˈɦɑmoː/')[0], 'agrees', 'à différences égales, celle dont l\'accent s\'accorde');
  same(v('pˈɪkɛlɛn', '/ˈpɪpɛlɛn/', '/ˈpikələn/')[0], 'rewritten', 'moins de différences sans règle passe avant moins de différences en tout');
  same(R.judge('x', 'fˈɑp', [E('/fɑp/', 'nord'), E('/fɑp/', 'ici', 'Belgium')]).entry, 'ici', 'puis une prononciation belge : son entrée est nommée');

  /* ==================================================== 5. la correction dans une proposition */
  const moved = R.judge('moelefap', 'mˈuləfˌɑp', [E('/mu.lə.ˈfɑp/')]).change, pikkel = R.judge('pikkel', 'pˈɪkɛl', [E('/ˈpɪkəl/')]).change;
  same(R.apply('mˌuləfɑp', moved), 'muləfˌɑp', 'la marque que le mot porte là est celle qui bouge');
  same(R.apply('muləfɑp', moved), 'muləfɑp', 'un mot sans marque n\'en reçoit pas');
  same(R.apply('bˈɪkɛl', pikkel), 'bˈɪkəl', 'un son différent au bord du mot n\'empêche rien');
  same([R.apply('pˈɪkɛlə', pikkel), R.apply('pˈɪkɑl', pikkel)], [null, null], 'un autre nombre de sons, ou un autre son à la place changée : pas de correction');

  /* ==================================================== 6. le plan des chaînes */
  const LINES = { fap: 'fˈɑp', pikkel: 'pˈɪkɛl', hep: 'hˈəp', jof: 'jˈɔf', panken: 'pˈɑnkən', sofie: 'sˈoːfi', ge: 'ɣˈə', bug: 'bˈɵx' };
  const calls = [];
  const lines = async t => {
    calls.push(t);
    return [].concat(...t.split('\n\n').map(x => x.split(/[,.?!](?:\s|$)/).filter(y => y.trim()).map(c => c.trim().split(/\s+/).map(w => LINES[w.toLowerCase()] || (w === 'ge/gij' ? 'ɣˈə ɣˈɛi' : 'zz')).join(' '))));
  };
  const DICT = { fap: [E('/fɑp/', 'fap')], pikkel: [E('/ˈpɪkəl/', 'pikkel')], hep: [E('/ɦəp/', 'hep')], jof: [E('/dʒɔf/', 'jof')], panken: [E('/ˈpɛŋkə(n)/', 'panken')] };
  const entries = async words => new Map(Object.keys(DICT).filter(k => words.has(k)).map(k => [k, DICT[k]]));
  const S = ['Fap, hep pikkel.', 'fap', 'Pikkel', 'panken', 'Sofie', 'de jof (werk)', 'hep panken', 'pikkel ge/gij'].map(text => ({ text }));
  const p = await R.plan(S, { lines, entries });
  const of = t => p.of.get(t);
  same([of('Fap, hep pikkel.').clauses.map(c => c.ph), of('Fap, hep pikkel.').corrections, of('Fap, hep pikkel.').single], [['fˈɑp', 'hˈəp pˈɪkəl'], [[1, 'hˈəp pˈɪkəl']], false], 'une chaîne : chaque proposition, corrigée mot à mot, et ce qui a changé pour le cachet');
  same([of('fap').corrections, of('fap').single, of('fap').none, of('fap').wrong], [[], true, [], []], 'un mot qui s\'accorde : rien ne change, et son cachet reste celui de 6a');
  same([of('Pikkel').clauses[0].ph, of('panken').wrong, of('Sofie').none], ['pˈɪkəl', ['panken'], ['Sofie']], 'un mot corrigé, un mot que le dictionnaire contredit, un mot qu\'il n\'a pas');
  same([of('de jof (werk)').spoken, of('de jof (werk)').misread, of('hep panken').wrong], ['de jof', ['jof'], ['panken']], 'la forme parlée est celle qu\'on lit ; un mot mal lu se retrouve dans la chaîne qui le porte');
  same([of('pikkel ge/gij').uncorrected, of('pikkel ge/gij').clauses[0].ph], [['pikkel'], 'pˈɪkɛl ɣˈə ɣˈɛi'], 'plus de sons que de mots : la proposition reste telle quelle, et le mot non corrigé est nommé');
  same(p.words.map(w => w.word + ' ' + w.verdict), ['fap agrees', 'hep agrees', 'pikkel rewritten', 'panken differs', 'Sofie none', 'de none', 'jof misread', 'ge/gij none'], 'un mot par ligne, écrit en minuscules si le cours l\'écrit ainsi une fois');
  const left = await R.plan(S, { lines, entries, left: new Set(['panken', 'pikkel']) });
  const cased = await R.plan([{ text: 'fap' }], { lines, entries: async () => new Map([['fap', [E('/fɔp/', 'Fap'), E('/fɑp/', 'fap')]]]) });
  const other = await R.plan([{ text: 'fap' }], { lines, entries: async () => new Map([['fap', [E('/fɑp/', 'Fap'), E('/fɔp/', 'fap')]]]) });
  same([cased.words[0].verdict, other.words[0].verdict], ['agrees', 'differs'], 'l\'entrée écrite comme le mot compte seule, quand il y en a une');
  same([left.of.get('panken').wrong, left.of.get('Pikkel').corrections, left.words.filter(w => w.verdict === 'left').length], [[], [], 2], 'un mot de left-as-read.tsv est laissé comme il est lu, et rien ne compte contre lui');
  const nja = await R.plan([{ text: 'nja' }], { lines: async () => ['ɲˈaː'], entries: async () => new Map() });
  same(nja.of.get('nja').corrections, [[0, 'njˈaː']], 'les deux symboles sont récrits aussi dans un mot que rien d\'autre ne corrige');
  const joined = await R.plan([{ text: 'pikkel' }, { text: 'de pikkel' }], { entries, lines: async t => t.split('\n\n').map(x => ({ pikkel: 'pˈɪkɛl', de: 'də', 'de pikkel': 'də pˈɪkɛ' })[x]) });
  same([joined.of.get('de pikkel').uncorrected, joined.of.get('de pikkel').corrections], [['pikkel'], []], 'un mot que la proposition dit avec un autre nombre de sons n\'est pas corrigé, et il est nommé');

  /* ==================================================== 7. les textes passent par cent */
  calls.length = 0;
  await R.plan(Array.from({ length: 150 }, (x, i) => ({ text: 'fap ' + i })), { lines, entries });
  same(calls.length, 4, 'cent cinquante chaînes, 151 mots : quatre appels du front end');
  calls.length = 0;
  const odd = await R.plan([{ text: 'fap' }, { text: 'hep pikkel' }, { text: 'Ah ... !' }], { entries, lines: async t => { calls.push(t); return t.split('\n\n').filter(x => x !== 'Ah ... !' || t === x).map(x => x === 'hep pikkel' ? 'hˈəp pˈɪkɛl' : LINES[x] || 'zz'); } });
  same([odd.of.get('hep pikkel').clauses[0].ph, calls.slice(0, 5)], ['hˈəp pˈɪkəl', ['fap\n\nhep pikkel\n\nAh ... !', 'fap', 'hep pikkel\n\nAh ... !', 'hep pikkel', 'Ah ... !']], 'un lot dont le nombre de lignes n\'est pas le bon est coupé en deux, jusqu\'au texte seul');

  /* ==================================================== 8. le dictionnaire, et la table */
  const file = path.join(TMP, 'nl.jsonl');
  fs.writeFileSync(file, [{ word: 'Fap', lang_code: 'nl', sounds: [{ ipa: '/fɑp/', tags: ['Belgium'] }, { audio: 'x.ogg' }] }, { word: 'fap', lang_code: 'de', sounds: [{ ipa: '/daːk/' }] }, { word: 'kaf', lang_code: 'nl', sounds: [{ ipa: '/kɑf/' }] }, { word: 'fap', lang_code: 'nl' }].map(o => JSON.stringify(o)).join('\n') + '\n\n');
  same(Array.from(await R.loadDictionary(file, new Set(['fap', 'huis']))), [['fap', [{ word: 'Fap', ipa: '/fɑp/', tags: ['Belgium'] }]]], 'le dictionnaire : les entrées néerlandaises des mots demandés, avec une prononciation');
  const tsv = R.wordsTsv(p.words);
  same(tsv.split('\n').slice(0, 2).concat(tsv.split('\n').filter(l => /^pikkel/.test(l))), ['word\tline\tverdict\treads\tentry\tdiffers', 'Sofie\tsˈoːfi\tnone\tsˈoːfi\t\t0', 'pikkel\tpˈɪkɛl\trewritten\tpˈɪkəl\tpikkel\t0'], 'words.tsv : une ligne par mot, triée');
  const fixed = R.correctionsTsv(p.of);
  same([fixed, Array.from(R.parseCorrections(fixed))], ['text\tclause\tphonemes\nFap, hep pikkel.\t1\thˈəp pˈɪkəl\nPikkel\t0\tpˈɪkəl\n', [['Fap, hep pikkel.', [[1, 'hˈəp pˈɪkəl']]], ['Pikkel', [[0, 'pˈɪkəl']]]]], 'corrections.tsv : une ligne par proposition corrigée, et elle se relit');
  ok(tsv.indexOf('dʒɔf') < 0 && tsv.indexOf('pɛŋk') < 0, 'words.tsv ne copie aucune prononciation du dictionnaire');
}

async function main() {
  const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vlaams-reading-'));
  try { await suite(TMP); } finally { fs.rmSync(TMP, { recursive: true, force: true }); }
  console.log('\n' + checks + ' contrôles, ' + (fails === 0 ? 'LECTURE CONFORME' : fails + ' ÉCHEC(S)'));
}
process.exitCode = 1;   // une attente qui ne finit jamais ne doit pas passer : main() le pose à la fin
main().then(() => { process.exitCode = fails ? 1 : 0; }, e => { console.log('CRASH ' + (e && e.stack || e)); process.exitCode = 1; });
