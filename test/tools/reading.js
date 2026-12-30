/* Le contrôle de la lecture, tools/audio/lib/reading.js (D84) : ce que le front end lit pour un mot, comparé au
   dictionnaire, et ce que la voix reçoit à la place.
     node test/tools/reading.js .
   Sans paquet, sans voix, sans dictionnaire, sans .cache/ et sans réseau : les lignes du front end et les entrées du
   dictionnaire sont écrites ici, prises du vrai cours. Ce que ce contrôle ne voit pas : si une correction sonne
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
  [['hˈɑnt', '/ɦɑnt/', 'h et ɦ'], ['bˈɵs', '/bʏs/', 'ɵ et ʏ'], ['tˈɛɪt', '/tɛit/', 'ɪ et i après une voyelle'], ['zˈʌʊt', '/zɑut/', 'ʌʊ et ɑu'],
    ['wˈɛl', '/wɛl/', 'rien à redire'], ['mˈɪːr', '/meːr/', 'ɪː devant r'], ['dˈɔːr', '/doːr/', 'ɔː devant r'], ['mˈɪr', '/meːr/', 'ɪ devant le r final'],
    ['zˈiːk', '/zik/', 'la longueur de i'], ['hˈuːs', '/ɦus/', 'la longueur de u'], ['hˈɑnd', '/ɦɑnt/', 'd et t en fin de mot'], ['ˈɑfstˌɑnt', '/ˈɑvstɑnt/', 'f et v devant une consonne'],
    ['bˈɑkkər', '/bɑkər/', 'une consonne double'], ['bˈɑnk', '/bɑŋk/', 'n et ŋ devant k'], ['ʃˈaːl', '/sjaːl/', 'ʃ et sj'], ['kˈɑtʲə', '/kɑtjə/', 'tʲ et tj'],
    ['mˈiːjə', '/miə/', 'un j entre i et une voyelle'], ['sˈɔɾri', '/ˈsɔ.ri/', 'ɾ devant r'], ['ˌɑlst', '/ɑ(l)st/', 'un son facultatif']]
    .forEach(t => same(v(t[0], t[1])[0], 'agrees', 'même son : ' + t[2]));
  same(v('sˈɔɾri', '/ˈsɔ.ri/')[1], 'sˈɔri', 'ɾ devant r est ôté de ce que la voix lit');
  same(v('ˈɔɲə', '/ˈɔnjə/'), ['agrees', 'ˈɔnjə'], 'ɲ s\'écrit nj, le symbole que la voix connaît');
  same(R.settle('ˈɔɾˈrɲ'), 'ˈɔˈrnj', 'les deux symboles sont récrits partout, marque comprise');

  /* ==================================================== 2. l'accent */
  same(v('ɣˈujədˌɑx', '/ɣu.jə.ˈdɑx/'), ['stress', 'ɣujədˈɑx'], 'l\'accent va sur la voyelle que le dictionnaire accentue, et prend la place de la marque secondaire');
  same(v('hˈɑloː', E('[ɦɑˈloː]', 'x', 'Belgium')), ['stress', 'hɑlˈoː'], 'de même sans marque secondaire');
  same(v('dˈɑx', '/dɑx/')[0], 'agrees', 'un dictionnaire sans marque ne contredit pas l\'accent');

  /* ==================================================== 3. les cinq sons corrigés, et ceux qui ne le sont pas */
  same(v('tˈɪkɛt', '/ˈtɪkət/'), ['rewritten', 'tˈɪkət'], 'une voyelle pleine où le dictionnaire a un schwa');
  same(v('ʋˈɔnən', '/ˈʋoːnə(n)/'), ['rewritten', 'ʋˈoːnən'], 'ɔ où il a oː');
  same(v('ˌɑlstɵblˈift', '/ˌɑ(l)styˈblift/'), ['rewritten', 'ˌɑlstyblˈift'], 'ɵ où il a y');
  same(v('pˈɪzaː', '/ˈpi.zaː/'), ['rewritten', 'pˈizaː'], 'ɪ où il a i');
  same(v('wˈeːkər', '/ˈʋeːkər/'), ['rewritten', 'ʋˈeːkər'], 'w où il a ʋ');
  same(v('mˈɛvrʌʊ', '/məˈvrɑu/'), ['rewritten+stress', 'məvrˈʌʊ'], 'un son et l\'accent ensemble');
  same(v('tˈɑnkən', '/ˈtɛŋkə(n)/'), ['differs', 'tˈɑnkən'], 'un son que la règle ne nomme pas reste tel quel, et compte contre la lecture');
  same(v('jˈɔp', '/dʒɔp/')[0], 'misread', 'un son d\'emprunt (ʒ) lu à la néerlandaise : mal lu');
  same(v('bˈɵx', '/bɵɡ/')[0], 'misread', 'un son d\'emprunt (ɡ) : mal lu');
  same(v('dˌeːɑdlˈinə', '/ˈdɛtlɑin/')[0], 'misread', 'trois sons ou plus : mal lu');
  same([v('pˈɑlɔm', '/ˈtɛsɔm/'), v('pˈɑlɔm', '/ˈtɛlɔm/')].map(r => r[0]), ['misread', 'differs'], 'trois sons, puis deux');
  same(v('pˈɑlɔmɛn', '/ˈtɛlɔmən/')[0], 'differs', 'un son que la règle corrige ne compte pas parmi les trois');
  same(v('zˈyːr', '/zyr/')[0], 'agrees', 'la longueur de y');
  same(v('sˈaːnə'), ['none', 'sˈaːnə'], 'sans prononciation au dictionnaire : rien à comparer');

  /* ==================================================== 4. quelle prononciation compte */
  same(v('tˈɪkət', '/dʒɔp/', '/ˈtɪkət/')[0], 'agrees', 'la prononciation qui laisse le moins de différences');
  same(v('hˈɑloː', '/ɦɑˈloː/', '/ˈɦɑloː/')[0], 'agrees', 'à différences égales, celle dont l\'accent s\'accorde');
  same(v('tˈɪkɛtɛn', '/ˈtɪpɛtɛn/', '/ˈtikətən/')[0], 'rewritten', 'moins de différences sans règle passe avant moins de différences en tout');
  same(R.judge('x', 'dˈɑx', [E('/dɑx/', 'nord'), E('/dɑx/', 'ici', 'Belgium')]).entry, 'ici', 'puis une prononciation belge : son entrée est nommée');

  /* ==================================================== 5. la correction dans une proposition */
  const day = R.judge('goeiedag', 'ɣˈujədˌɑx', [E('/ɣu.jə.ˈdɑx/')]).change, ticket = R.judge('ticket', 'tˈɪkɛt', [E('/ˈtɪkət/')]).change;
  same(R.apply('ɣˌujədɑx', day), 'ɣujədˌɑx', 'la marque que le mot porte là est celle qui bouge');
  same(R.apply('ɣujədɑx', day), 'ɣujədɑx', 'un mot sans marque n\'en reçoit pas');
  same(R.apply('dˈɪkɛt', ticket), 'dˈɪkət', 'un son différent au bord du mot n\'empêche rien');
  same([R.apply('tˈɪkɛtə', ticket), R.apply('tˈɪkɑt', ticket)], [null, null], 'un autre nombre de sons, ou un autre son à la place changée : pas de correction');

  /* ==================================================== 6. le plan des chaînes */
  const LINES = { dag: 'dˈɑx', ticket: 'tˈɪkɛt', het: 'hˈət', job: 'jˈɔp', tanken: 'tˈɑnkən', sofie: 'sˈoːfi', ge: 'ɣˈə', bug: 'bˈɵx' };
  const calls = [];
  const lines = async t => {
    calls.push(t);
    return [].concat(...t.split('\n\n').map(x => x.split(/[,.?!](?:\s|$)/).filter(y => y.trim()).map(c => c.trim().split(/\s+/).map(w => LINES[w.toLowerCase()] || (w === 'ge/gij' ? 'ɣˈə ɣˈɛi' : 'zz')).join(' '))));
  };
  const DICT = { dag: [E('/dɑx/', 'dag')], ticket: [E('/ˈtɪkət/', 'ticket')], het: [E('/ɦət/', 'het')], job: [E('/dʒɔp/', 'job')], tanken: [E('/ˈtɛŋkə(n)/', 'tanken')] };
  const entries = async words => new Map(Object.keys(DICT).filter(k => words.has(k)).map(k => [k, DICT[k]]));
  const S = ['Dag, het ticket.', 'dag', 'Ticket', 'tanken', 'Sofie', 'de job (werk)', 'het tanken', 'ticket ge/gij'].map(text => ({ text }));
  const p = await R.plan(S, { lines, entries });
  const of = t => p.of.get(t);
  same([of('Dag, het ticket.').clauses.map(c => c.ph), of('Dag, het ticket.').corrections, of('Dag, het ticket.').single], [['dˈɑx', 'hˈət tˈɪkət'], [[1, 'hˈət tˈɪkət']], false], 'une chaîne : chaque proposition, corrigée mot à mot, et ce qui a changé pour le cachet');
  same([of('dag').corrections, of('dag').single, of('dag').none, of('dag').wrong], [[], true, [], []], 'un mot qui s\'accorde : rien ne change, et son cachet reste celui de 6a');
  same([of('Ticket').clauses[0].ph, of('tanken').wrong, of('Sofie').none], ['tˈɪkət', ['tanken'], ['Sofie']], 'un mot corrigé, un mot que le dictionnaire contredit, un mot qu\'il n\'a pas');
  same([of('de job (werk)').spoken, of('de job (werk)').misread, of('het tanken').wrong], ['de job', ['job'], ['tanken']], 'la forme parlée est celle qu\'on lit ; un mot mal lu se retrouve dans la chaîne qui le porte');
  same([of('ticket ge/gij').uncorrected, of('ticket ge/gij').clauses[0].ph], [['ticket'], 'tˈɪkɛt ɣˈə ɣˈɛi'], 'plus de sons que de mots : la proposition reste telle quelle, et le mot non corrigé est nommé');
  same(p.words.map(w => w.word + ' ' + w.verdict), ['dag agrees', 'het agrees', 'ticket rewritten', 'tanken differs', 'Sofie none', 'de none', 'job misread', 'ge/gij none'], 'un mot par ligne, écrit en minuscules si le cours l\'écrit ainsi une fois');
  const left = await R.plan(S, { lines, entries, left: new Set(['tanken', 'ticket']) });
  const cased = await R.plan([{ text: 'dag' }], { lines, entries: async () => new Map([['dag', [E('/dɔx/', 'Dag'), E('/dɑx/', 'dag')]]]) });
  const other = await R.plan([{ text: 'dag' }], { lines, entries: async () => new Map([['dag', [E('/dɑx/', 'Dag'), E('/dɔx/', 'dag')]]]) });
  same([cased.words[0].verdict, other.words[0].verdict], ['agrees', 'differs'], 'l\'entrée écrite comme le mot compte seule, quand il y en a une');
  same([left.of.get('tanken').wrong, left.of.get('Ticket').corrections, left.words.filter(w => w.verdict === 'left').length], [[], [], 2], 'un mot de left-as-read.tsv est laissé comme il est lu, et rien ne compte contre lui');

  /* ==================================================== 7. les textes passent par cent */
  calls.length = 0;
  await R.plan(Array.from({ length: 150 }, (x, i) => ({ text: 'dag ' + i })), { lines, entries });
  same(calls.length, 4, 'cent cinquante chaînes, 151 mots : quatre appels du front end');
  calls.length = 0;
  const odd = await R.plan([{ text: 'dag' }, { text: 'het ticket' }, { text: 'Ah ... !' }], { entries, lines: async t => { calls.push(t); return t.split('\n\n').filter(x => x !== 'Ah ... !' || t === x).map(x => x === 'het ticket' ? 'hˈət tˈɪkɛt' : LINES[x] || 'zz'); } });
  same([odd.of.get('het ticket').clauses[0].ph, calls.slice(0, 5)], ['hˈət tˈɪkət', ['dag\n\nhet ticket\n\nAh ... !', 'dag', 'het ticket\n\nAh ... !', 'het ticket', 'Ah ... !']], 'un lot dont le nombre de lignes n\'est pas le bon est coupé en deux, jusqu\'au texte seul');

  /* ==================================================== 8. le dictionnaire, et la table */
  const file = path.join(TMP, 'nl.jsonl');
  fs.writeFileSync(file, [{ word: 'Dag', lang_code: 'nl', sounds: [{ ipa: '/dɑx/', tags: ['Belgium'] }, { audio: 'x.ogg' }] }, { word: 'dag', lang_code: 'de', sounds: [{ ipa: '/daːk/' }] }, { word: 'kat', lang_code: 'nl', sounds: [{ ipa: '/kɑt/' }] }, { word: 'dag', lang_code: 'nl' }].map(o => JSON.stringify(o)).join('\n') + '\n\n');
  same(Array.from(await R.loadDictionary(file, new Set(['dag', 'huis']))), [['dag', [{ word: 'Dag', ipa: '/dɑx/', tags: ['Belgium'] }]]], 'le dictionnaire : les entrées néerlandaises des mots demandés, avec une prononciation');
  const tsv = R.wordsTsv(p.words);
  same(tsv.split('\n').slice(0, 2).concat(tsv.split('\n').filter(l => /^ticket/.test(l))), ['word\tline\tverdict\treads\tentry\tdiffers', 'Sofie\tsˈoːfi\tnone\tsˈoːfi\t\t0', 'ticket\ttˈɪkɛt\trewritten\ttˈɪkət\tticket\t0'], 'words.tsv : une ligne par mot, triée');
  const fixed = R.correctionsTsv(p.of);
  same([fixed, Array.from(R.parseCorrections(fixed))], ['text\tclause\tphonemes\nDag, het ticket.\t1\thˈət tˈɪkət\nTicket\t0\ttˈɪkət\n', [['Dag, het ticket.', [[1, 'hˈət tˈɪkət']]], ['Ticket', [[0, 'tˈɪkət']]]]], 'corrections.tsv : une ligne par proposition corrigée, et elle se relit');
  ok(tsv.indexOf('dʒɔp') < 0 && tsv.indexOf('tɛŋk') < 0, 'words.tsv ne copie aucune prononciation du dictionnaire');
}

async function main() {
  const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vlaams-reading-'));
  try { await suite(TMP); } finally { fs.rmSync(TMP, { recursive: true, force: true }); }
  console.log('\n' + checks + ' contrôles, ' + (fails === 0 ? 'LECTURE CONFORME' : fails + ' ÉCHEC(S)'));
}
process.exitCode = 1;   // une attente qui ne finit jamais ne doit pas passer : main() le pose à la fin
main().then(() => { process.exitCode = fails ? 1 : 0; }, e => { console.log('CRASH ' + (e && e.stack || e)); process.exitCode = 1; });
