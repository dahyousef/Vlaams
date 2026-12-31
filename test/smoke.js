/* Headless smoke test: loads every module into a stubbed browser and exercises
   the content model, the scheduler and all ten exercise types. */
const path = require('path'), fs = require('fs');
const browser = require('./lib/browser');
const ROOT = process.argv[2];
/* A file of the repository, read as it is. */
const read = (f, as) => fs.readFileSync(path.join(ROOT, f), as === undefined ? 'utf8' : as);   // as : null rend les octets

/* Le contenu, le planificateur et les exercices : ni interface, ni synchro, ni
   phrases d'exemple. */
const B = browser.open({
  root: ROOT, seed: browser.SEED, timers: 'real', location: { protocol: 'file:' },
  files: ['src/core/util.js', 'src/core/gloss.js', 'src/core/fr.js', 'src/core/state.js', 'src/core/srs.js', 'src/core/speech.js',
    'src/core/audio.js', 'src/content/lexicon.a1.js', 'src/content/lexicon.a1b.js', 'src/content/lexicon.a1c.js', 'src/content/phrases.a1c.js', 'src/content/lexicon.a2.js', 'src/content/phrases.a2.js', 'src/content/be.js', 'src/content/notes.js',
    'src/content/decoys.js', 'src/content/grammar.js', 'src/content/grammar.a1c.js', 'src/content/grammar.a2.js',
    'src/content/open.js', 'src/content/open.phrases.js', 'src/content/texts.js', 'src/content/reference.js', 'src/content/scenarios.js', 'src/content/scenarios.a1c.js', 'src/content/scenarios.a2.js', 'src/content/index.js',
    'src/core/lang.js', 'src/ex/index.js']
});
const NL = B.NL;
let fails = 0;
const ok = (cond, msg) => { if (!cond) { console.log('  FAIL: ' + msg); fails++; } };

/* Le numéro de la ligne où tombe la position k du texte s. */
const lineAt = (s, k) => s.slice(0, k).split('\n').length;

/* Une source relue sans ses chaînes, ses commentaires, ses regex ni le texte de ses
   gabarits : { code, found }. Dans code, chacun de leurs caractères devient une espace,
   les sauts de ligne restent, et les numéros de ligne avec eux. Une chaîne ou une regex
   encore ouverte en fin de ligne, ou quoi que ce soit d'ouvert en fin de fichier, est
   dans found à sa ligne : la relecture a perdu le fil, elle ne passe pas en silence. */
function codeOnly(src) {
  const out = src.split(''), found = [], frames = [];   // frames : un par ${ ouvert
  const lost = (what, k) => found.push({ line: lineAt(src, k), what: 'unclosed ' + what });
  const blank = (a, b) => { for (let k = a; k < Math.min(b, src.length); k++) if (out[k] !== '\n') out[k] = ' '; };
  /* Une barre ouvre une regex, sauf après ce qui finit une valeur : un nom (hors
     return, typeof…), un nombre, une chaîne, ) ou ]. */
  const regexAt = k => {
    let j = k - 1;
    while (j >= 0 && /\s/.test(out[j])) j--;
    if (j < 0 || !/[\w$)\]'"`]/.test(out[j])) return true;
    if (!/[\w$]/.test(out[j])) return false;
    let w = j;
    while (w >= 0 && /[\w$]/.test(out[w])) w--;
    return out[w] !== '.' && /^(return|typeof|instanceof|in|of|new|delete|void|throw|case|do|else|yield|await)$/
      .test(out.slice(w + 1, j + 1).join(''));
  };
  /* Le texte d'un gabarit, de k jusqu'au ` qui le ferme ou au ${ qui rouvre du code. */
  const templateText = k => {
    const a = k;
    while (k < src.length && src[k] !== '`' && !(src[k] === '$' && src[k + 1] === '{')) k += src[k] === '\\' ? 2 : 1;
    blank(a, k);
    if (k >= src.length) { lost('template', a - 1); return src.length; }
    if (src[k] === '`') return k + 1;
    frames.push({ depth: 0, at: k });
    return k + 2;
  };
  let i = 0;
  while (i < src.length) {
    const c = src[i], d = src[i + 1], top = frames[frames.length - 1];
    if (c === '/' && d === '/') {
      const e = src.indexOf('\n', i);
      blank(i, e < 0 ? src.length : e);
      i = e < 0 ? src.length : e;
    } else if (c === '/' && d === '*') {
      const e = src.indexOf('*/', i + 2);
      if (e < 0) lost('comment', i);
      blank(i, e < 0 ? src.length : e + 2);
      i = e < 0 ? src.length : e + 2;
    } else if (c === '"' || c === "'") {
      let k = i + 1;
      while (k < src.length && src[k] !== c && src[k] !== '\n') k += src[k] === '\\' ? 2 : 1;
      blank(i + 1, k);
      if (src[k] === c) i = k + 1; else { lost('string', i); i = k; }
    } else if (c === '/' && regexAt(i)) {
      let k = i + 1, cls = false;
      while (k < src.length && src[k] !== '\n' && (cls || src[k] !== '/')) {
        if (src[k] === '\\') k++;
        else if (src[k] === '[') cls = true;
        else if (src[k] === ']') cls = false;
        k++;
      }
      blank(i + 1, k);
      if (src[k] === '/') i = k + 1; else { lost('regex', i); i = k; }
    } else if (c === '`') {
      i = templateText(i + 1);
    } else if (c === '}' && top && top.depth === 0) {
      frames.pop();
      i = templateText(i + 1);
    } else {
      if (top && c === '{') top.depth++;
      if (top && c === '}') top.depth--;
      i++;
    }
  }
  frames.forEach(f => lost('template', f.at));
  return { code: out.join(''), found };
}

/* Les `var` et les `?.` d'une source, chacun avec sa ligne, lus dans ce que codeOnly() en
   laisse, avec ce que la relecture y a perdu. */
function syntaxFindings(src) {
  const { code, found } = codeOnly(src);
  [[/(?<![\w$.])var(?=\s+[\w$[{])/g, 'var'], [/\?\.(?!\d)/g, '?.']].forEach(([rx, what]) =>
    Array.from(code.matchAll(rx)).forEach(m => found.push({ line: lineAt(code, m.index), what })));
  return found.sort((a, b) => a.line - b.line);
}

/* Les blocs d'une source qui s'ouvrent sur une ligne où `head` se trouve : { line, m, text }.
   Un bloc va jusqu'à la ligne qui revient au retrait de sa tête, l'accolade ou le crochet
   qui le ferme compris. Il suit le retrait, pas la syntaxe : il sert aux gardes, sur du code
   tenu. */
function blocks(src, head) {
  const lines = src.split('\n'), out = [];
  const indent = l => l.match(/^\s*/)[0].length;
  lines.forEach((l, i) => {
    const m = head.exec(l);
    if (!m) return;
    let j = i + 1;
    while (j < lines.length && (lines[j].trim() === '' || indent(lines[j]) > indent(l))) j++;
    if (j < lines.length && indent(lines[j]) === indent(l) && /^\s*[}\])]/.test(lines[j])) j++;
    out.push({ line: i + 1, m, text: lines.slice(i, j).join('\n') });
  });
  return out;
}
/* La source sans les blocs qui s'ouvrent sur `head`. */
const outside = (src, head) => blocks(src, head).reduce((s, b) => s.replace(b.text, ''), src);

/* Les fonctions d'une source qui parcourent un arbre à la main : une fonction qui s'appelle
   elle-même, ou se passe elle-même (forEach(walk)), en allant de clé en clé (Object.keys,
   values, entries, ou for … in). Ni son nom ni son argument ne comptent, ni `async`. Une
   fonction nommée (`function walk`, `const walk = …`) s'appelle par son nom seul. Une méthode
   d'objet (`walk(v) {`, `walk: function`) ou un `x.walk = …` s'appelle par `this.walk` ou
   `x.walk` : pour elle, c'est le nom qualifié qui compte, hors Object.keys et ses sœurs, que
   la méthode `keys` d'un objet ne prend pas pour elle-même. La tête d'un `if`, d'un `for`,
   d'un `while`, d'un `switch` ou d'un `catch` s'écrit comme celle d'une méthode, et n'en est
   pas une. */
function handWalkers(src) {
  const named = /^\s*(?:(?:async\s+)?function\s+(\w+)\s*\(|(?:const|let)\s+(\w+)\s*=\s*(?:async\s+)?(?:function\b|\([^)]*\)\s*=>|\w+\s*=>))/;
  const owned = /^\s*(?:(?:async\s+)?(?!(?:if|for|while|switch|catch)\b)(\w+)\s*\([^)]*\)\s*\{|(?:(\w+)\s*:|[\w$.]+\.(\w+)\s*=)\s*(?:async\s+)?(?:function\b|\([^)]*\)\s*=>|\w+\s*=>))/;
  const callsItself = f => new RegExp('(?<![\\w$.])' + f.by + f.name + '\\s*\\(|[(,]\\s*' + f.by + f.name + '\\s*[),]').test(f.body);
  return blocks(src, named).map(b => ({ line: b.line, name: b.m[1] || b.m[2], body: b.text.slice(b.m[0].length), by: '' }))
    .concat(blocks(src, owned).map(b => ({ line: b.line, name: b.m[1] || b.m[2] || b.m[3], body: b.text.slice(b.m[0].length), by: '(?!Object\\.)[\\w$.]+\\.' })))
    .filter(f => callsItself(f) && /Object\.(keys|values|entries)\(|for\s*\(\s*(const|let)\s+\w+\s+in\b/.test(f.body))
    .sort((a, b) => a.line - b.line);
}

/* Les actes d'une source et les textes du journal d'erreurs : combien de blocs s'ouvrent sur
   l'acte errcopy, et chaque autre acte dont le bloc montre errCopied ou errCopyByHand. Tous
   les actes de la condition qui ouvre le bloc comptent, pas le premier seul : avec
   `act === 'save' || act === 'errcopy'`, les deux actes partagent le bloc. Une condition dont
   la ligne finit sur || ou && continue sur la suivante, et l'acte d'une ligne qui continue
   une condition est lu avec elle, pas comme un bloc à lui. */
function errTextActs(src) {
  const out = { errcopy: 0, wrong: [] }, lines = src.split('\n');
  const goesOn = k => k >= 0 && /(\|\||&&)\s*$/.test(lines[k]);
  blocks(src, /\bact === '[\w-]+'/).filter(b => !goesOn(b.line - 2)).forEach(b => {
    let k = b.line - 1;
    while (goesOn(k) && k + 1 < lines.length) k++;
    const acts = Array.from(lines.slice(b.line - 1, k + 1).join('\n').matchAll(/\bact === '([\w-]+)'/g), m => m[1]);
    if (acts.indexOf('errcopy') >= 0) out.errcopy++;
    if (/\berrCop(ied|yByHand)\b/.test(b.text)) acts.filter(a => a !== 'errcopy').forEach(a => out.wrong.push({ line: b.line, act: a }));
  });
  return out;
}

/* Une relecture du code s'éprouve sur des cas écrits à la main : chaque cas est
   [source, ce que `f` doit y trouver], et un cas raté dit ce que la relecture `name` y a
   trouvé. */
const selfTest = (name, f, cases) => cases.forEach(([src, want]) =>
  ok(JSON.stringify(f(src)) === JSON.stringify(want),
    name + ' check on ' + JSON.stringify(src) + ' found ' + JSON.stringify(f(src)) + ', wanted ' + JSON.stringify(want)));

NL.state.open().then(() => {
  NL.content.refresh();
  const items = NL.content.allItems();

  console.log('CONTENT');
  console.log('  units           ' + NL.content.units.length);
  console.log('  items           ' + items.length +
    '  (words ' + items.filter(i => i.kind === 'word').length +
    ', phrases ' + items.filter(i => i.kind === 'phrase').length +
    ', patterns ' + items.filter(i => i.kind === 'pattern').length + ')');
  console.log('  scenarios       ' + NL.content.scenarios.length +
    ', steps ' + NL.content.scenarios.reduce((n, s) => n + s.steps.length, 0));
  console.log('  listen clips    ' + NL.content.listenClips().length);
  console.log('  cheat sheets    ' + NL.content.sheets.length +
    ', rows ' + NL.content.sheets.reduce((n, s) => n + s.groups.reduce((m, g) => m + g.rows.length, 0), 0));
  console.log('  register pairs  ' + NL.content.register.length);
  console.log('  flemish variants ' + items.filter(i => i.be).length);

  const ids = new Set();
  items.forEach(i => {
    ok(!ids.has(i.id), 'duplicate id ' + i.id); ids.add(i.id);
    ok(i.nl && i.fr, 'missing nl/en on ' + i.id);
    ok(['word', 'phrase', 'pattern'].includes(i.kind), 'bad kind on ' + i.id);
  });
  /* No placeholder may survive into what the learner reads. */
  ['units', 'patterns', 'scenarios', 'sheets'].forEach(k =>
    ok(JSON.stringify(NL.content[k]).indexOf('{naam}') < 0
      && JSON.stringify(NL.content[k]).indexOf('{stad}') < 0
      && JSON.stringify(NL.content[k]).indexOf('{bedrijf}') < 0,
      'an unsubstituted placeholder survived in ' + k));
  NL.state.setMeta({ learnerName: 'Testnaam', town: 'Testdorp', company: 'Testbedrijf' });
  NL.content.refresh();
  const mine = JSON.stringify(NL.content.allItems());
  ok(mine.indexOf('Ik woon in Testdorp') >= 0, 'the town setting did not reach the sentences');
  ok(mine.indexOf('Ik werk bij Testbedrijf') >= 0, 'the employer setting did not reach the sentences');
  ok(mine.indexOf('Ik heet Testnaam') >= 0, 'the name setting did not reach the sentences');
  NL.state.setMeta({ learnerName: '', town: '', company: '' });
  NL.content.refresh();
  ok(JSON.stringify(NL.content.allItems()).indexOf('Testdorp') < 0, 'clearing the settings left personal data behind');
  console.log('  personalisation  placeholders fill and clear cleanly');

  /* Build sweep: every built-in item has a French gloss, and the page declares English. */
  items.forEach(i => {
    ok(i.fr, 'no French gloss on ' + i.id);
  });
  const built = path.join(ROOT, 'index.html');
  if (fs.existsSync(built)) {
    const html = fs.readFileSync(built, 'utf8');
    ['>Overslaan<', '>Nakijken<', '>Start de sessie<', '>Terug naar Vandaag<',
     'Welke is het?', 'Tik de woorden hieronder'].forEach(s =>
      ok(html.indexOf(s) < 0, 'untranslated interface string in build: ' + s));
    ok(html.indexOf('<html lang="en-GB">') >= 0, 'index.html must declare <html lang="en-GB">');
    ok(html.indexOf('<meta name="description" content="Learn Flemish Dutch: spaced repetition, speaking aloud, and the language as it is really spoken in Flanders.">') >= 0, 'index.html must carry the English meta description');
    console.log('  build sweep     build is clean of known EN/NL interface strings, and declares en-GB');
  }

  /* Les deux sorties du build sont en LF, quelle que soit la fin de ligne des sources dans la copie de
     travail (core.autocrlf=true les y met en CRLF) : sinon git les montre modifiées après chaque build. */
  ['index.html', 'artifact.html'].forEach(f => {
    const p = path.join(ROOT, f);
    if (fs.existsSync(p)) ok(fs.readFileSync(p, 'utf8').indexOf('\r') < 0, f + ' contient un retour chariot : build.sh doit écrire du LF');
  });

  /* L'icône de l'écran d'accueil : iOS la lit dans la page, les autres dans le manifeste. artifact.html, publié ailleurs,
     n'a aucune icône. iOS arrondit les coins lui-même et peint le transparent en noir : les PNG sont pleins. */
  {
    const HEAD = ['<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">', '<meta name="apple-mobile-web-app-title" content="Vlaams">'];
    HEAD.forEach(l => {
      ok(read('index.html').split('\n').indexOf(l) >= 0, 'index.html lacks the head line ' + l);
      ok(read('artifact.html').indexOf(l) < 0, 'artifact.html has a head line of the installed app: ' + l);
    });
    const PNG = { 'icons/apple-touch-icon.png': 180, 'icons/icon-192.png': 192, 'icons/icon-512.png': 512 };
    Object.keys(PNG).forEach(f => {
      if (!fs.existsSync(path.join(ROOT, f))) return ok(false, f + ' is missing: node tools/icons/make.js .');
      const b = read(f, null), type = b[25];
      ok(b.toString('latin1', 1, 4) === 'PNG' && b.toString('latin1', 12, 16) === 'IHDR', f + ' is not a PNG');
      ok(b.readUInt32BE(16) === PNG[f] && b.readUInt32BE(20) === PNG[f], f + ' is ' + b.readUInt32BE(16) + '×' + b.readUInt32BE(20) + ', wanted ' + PNG[f]);
      ok((type === 0 || type === 2 || type === 3) && b.indexOf('tRNS') < 0, f + ' has an alpha channel or a transparent colour (colour type ' + type + ')');
    });
    const listed = JSON.parse(read('manifest.webmanifest')).icons;
    ['icons/icon-192.png', 'icons/icon-512.png', 'icons/icon.svg', 'icons/maskable.svg'].forEach(f =>
      ok(listed.some(i => i.src === f), 'the manifest does not list ' + f));
    listed.forEach(i => {
      ok(fs.existsSync(path.join(ROOT, 'dist', i.src)), 'the manifest lists ' + i.src + ', which is not in dist/ (sh build.sh makes it)');
      if (PNG[i.src]) ok(i.sizes === PNG[i.src] + 'x' + PNG[i.src] && i.type === 'image/png', 'the manifest gives ' + i.src + ' the size ' + i.sizes + ' and the type ' + i.type);
    });
    console.log('  home-screen     ' + Object.keys(PNG).length + ' opaque PNG icons at their size, ' + listed.length + ' icons of the manifest in dist/');
  }

  /* Ni `var` ni chaînage optionnel (`?.`) dans les sources. Les listes sont celles de
     build.sh : un fichier ajouté plus tard est relu lui aussi. Les sources actuelles
     n'en ont aucun ; les cas ci-dessous prouvent que la relecture voit encore quelque
     chose, et qu'elle ne compte ni les chaînes ni les commentaires. */
  const found = src => syntaxFindings(src).map(f => f.line + ' ' + f.what);
  selfTest('syntax', found, [
    ['var x = 1;', ['1 var']],
    ['const a = 1;\nconst b = a?.c;', ['2 ?.']],
    ['f?.(); a?.[0];', ['1 ?.', '1 ?.']],
    ['const s = "Quoi ?. var x";', []],
    ['// a?.b var y\n/* var z;\n a?.b */ const n = 1;', []],
    ['const r = /["?.]/g; var q;', ['1 var']],
    ["if (n) return /'/.test(s) ? 1 : 2;", []],
    ['const d = a / b; const s = "?.";', []],
    ['const n = c?.5:1; o.var = 2; const variable = 3;', []],
    ['const t = `a ?. var ${x?.y} b`;', ['1 ?.']],
    ['const s = "abc\nvar x;', ['1 unclosed string', '2 var']]
  ]);
  const sources = browser.sources(ROOT);
  /* sw.js n'est pas dans SRC : build.sh le copie à côté de la page (cp … dist/), et
     chaque appareil qui ouvre l'app l'installe. Les .js des lignes cp sont donc relus
     aussi. vendor/supabase.js, du code tiers, entre dans la page par cat : il n'est
     sur aucune des deux listes, et la relecture ne le lit pas. */
  const copied = (read('build.sh').match(/^cp .* dist\/\s*$/gm) || [])
    .flatMap(l => l.trim().split(/\s+/).slice(1, -1)).filter(f => /\.js$/.test(f));
  const why = { 'var': 'a var declaration, use const, or let where it changes', '?.': 'optional chaining (?.)' };
  let seen = 0;
  ok(sources.length > 0, 'the syntax check read no source file from build.sh');
  ok(copied.length > 0, 'the syntax check read no .js file from a cp … dist/ line of build.sh');
  sources.concat(copied).forEach(f => syntaxFindings(read(f)).forEach(x => {
    ok(false, f + ':' + x.line + ': ' + (why[x.what] || x.what + ', as the syntax check reads it'));
    seen++;
  }));
  console.log('  syntax          ' + sources.length + ' sources in SRC and ' + copied.length + ' copied to dist/ (' +
    copied.join(', ') + ') from build.sh: ' + (seen ? seen + ' finding(s)' : 'no var, no ?.'));

  /* The language of a shown text has one source: NL.gloss.TAGS names the tag of each language,
     NL.gloss.attr writes the attribute of a language and NL.gloss.langAttr that of a meaning.
     #75.2: a lang="…" written in the code, or an en-GB written outside gloss.js, is a second
     source, and the two drift apart. data-display-lang="…" is not a lang attribute. src/content
     marks its Dutch with class="nl", which NL.gloss.prose turns into the attribute. */
  ok(sources.indexOf('src/core/gloss.js') >= 0, 'the lang check looks for src/core/gloss.js, which build.sh no longer lists');
  sources.filter(f => f !== 'src/core/gloss.js').forEach(f => {
    const src = read(f);
    const written = src.split('\n').map((l, i) => /(?<![\w-])lang="/.test(l) ? i + 1 : 0).filter(Boolean);
    ok(written.length === 0, f + ':' + written.join(',') + ': writes a lang attribute by hand; use NL.gloss.attr or NL.gloss.langAttr');
    ok(src.indexOf('en-GB') < 0, f + ': en-GB is written outside gloss.js; use NL.gloss.tag');
  });

  /* #74. What already has a name is not written out again: the other language is
     NL.gloss.other, the comparison of senses is read from NL.gloss alone, and « the text,
     if there is any » is NL.ui.ifText, whatever the text is: a meaning read through NL.gloss,
     a message, a score or what the microphone heard. #77: byHand holds two patterns. The
     first is a meaning read twice through NL.gloss.of. The second is every other spelling:
     the test either way round (x ? … : '' or !x ? '' : …), the tag written out or held in a
     variable (tagged), esc() on the text or on an expression that names it, in single or
     double quotes, on one line or over several. */
  const tagged = (name, q) => String.raw`${q}<(?:\w[^${q}<>]*|${q}\s*\+\s*\w+\s*\+\s*${q}[^${q}<>]*)>${q}\s*\+\s*esc\([^;'"]*?(?<![\w$.])${name}(?![\w$])[^;'"]*?\)\s*\+\s*${q}<\/(?:\w+|${q}\s*\+\s*\w+\s*\+\s*${q})>${q}`;
  const byHand = [/NL\.gloss\.of\(([\w.]+)\) \? '<\w+[^']*>' \+ esc\(NL\.gloss\.of\(\1\)\)/g].concat(["'", '"'].map(q =>
    new RegExp(String.raw`(?<![\w$.])([\w.]+)\s*\?\s*${tagged('\\1', q)}\s*:\s*${q}${q}(?!\s*\+)|!([\w.]+)\s*\?\s*${q}${q}\s*:\s*${tagged('\\2', q)}(?!\s*\+)`, 'g')));
  const ifTextByHand = src => byHand.reduce((all, rx) => all.concat(src.match(rx) || []), []);
  /* What the guard reads, and what it leaves alone: ifText's own line, a test that is not on
     the escaped text, a text inside two tags, and a branch with more after it. */
  selfTest('ifText by hand', ifTextByHand, [
    ["x = NL.gloss.of(it.note) ? '<p class=\"v-note\">' + esc(NL.gloss.of(it.note)) + '</p>' : '';", ["NL.gloss.of(it.note) ? '<p class=\"v-note\">' + esc(NL.gloss.of(it.note))"]],
    ["x = sp.partial ? '<p class=\"heard\">' + esc(sp.partial) + '</p>' : '';", ["sp.partial ? '<p class=\"heard\">' + esc(sp.partial) + '</p>' : ''"]],
    ["x = !msg ? '' : '<p class=\"acc-err\">' + esc(msg) + '</p>';", ["!msg ? '' : '<p class=\"acc-err\">' + esc(msg) + '</p>'"]],
    ["x = b.score ? '<' + tag + '>' + esc(b.score) + '</' + tag + '>' : '';", ["b.score ? '<' + tag + '>' + esc(b.score) + '</' + tag + '>' : ''"]],
    ["x = it.note ? '<p class=\"v-note\">' + esc(NL.gloss.of(it.note)) + '</p>' : '';", ["it.note ? '<p class=\"v-note\">' + esc(NL.gloss.of(it.note)) + '</p>' : ''"]],
    ["return s ? '<' + tag + (cls ? ' class=\"' + cls + '\"' : '') + '>' + esc(s) + '</' + tag + '>' : '';", []],
    ["x = phase !== 'ask' ? '<p class=\"fix\">' + esc(t.target) + '</p>' : '';", []],
    ["x = ok ? '<p>' + esc(ans) + '</p>' : '';", []],
    ["x = note ? '<div class=\"notice\"><p>' + esc(note) + '</p></div>' : '';", []],
    ["x = !msg ? '' : '<p>' + esc(msg) + '</p>' + more;", []],
    ["x = msg ? '<p>' + esc(msg) + '</p>' : '' + more;", []],
    ['x = msg ? "<p class=e>" + esc(msg) + "</p>" : "";', ['msg ? "<p class=e>" + esc(msg) + "</p>" : ""']],
    ['x = !msg ? "" : "<" + tag + ">" + esc(NL.gloss.of(msg)) + "</" + tag + ">";', ['!msg ? "" : "<" + tag + ">" + esc(NL.gloss.of(msg)) + "</" + tag + ">"']],
    ["x = msg\n    ? '<p>' + esc(msg) + '</p>'\n    : '';", ["msg\n    ? '<p>' + esc(msg) + '</p>'\n    : ''"]],
    ["x = !msg\n    ? ''\n    : '<p>' + esc(msg) + '</p>';", ["!msg\n    ? ''\n    : '<p>' + esc(msg) + '</p>'"]],
    ['x = ok ? "<p>" + esc(ans) + "</p>" : "";', []],
    ['x = note ? "<div><p>" + esc(note) + "</p></div>" : "";', []],
    ['x = msg ? "<p>" + esc(msg) + "</p>" : "" + more;', []],
    ["x = msg\n    ? '<p>' + esc(msg) + '</p>'\n    : '' + more;", []]
  ]);
  sources.forEach(f => {
    const src = read(f);
    if (f !== 'src/core/gloss.js') ok(!/=== '(en|fr)' \? '(?!\1)(?:en|fr)' : '\1'/.test(src), f + ': works out the other language by hand; use NL.gloss.other');
    ifTextByHand(src).forEach(m => ok(false, f + ': ' + m + '… writes « the text, if there is any » by hand; use NL.ui.ifText'));
  });
  ok(!('sameSense' in NL.ex), 'NL.ex re-exports sameSense; read it from NL.gloss');
  /* #75.1. A meaning in the reading languages is copied in one place, NL.gloss.meaning, which
     reads NL.gloss.LANGS: a third language is then one edit there. `fr: x.fr, en: x.en`
     written out is a second copy, and it forgets the next language. */
  const meaningByHand = src => src.match(/(?<![\w$.])(fr|en)\s*:\s*([\w$.]+)\.\1\s*,\s*(?!\1)(fr|en)\s*:\s*\2\.\3(?![\w$])/g) || [];
  selfTest('meaning by hand', meaningByHand, [
    ['d = { nl: item.nl, fr: item.fr, en: item.en };', ['fr: item.fr, en: item.en']],
    ["P.log.push({ who: 'them', nl: c.reply.nl, en: c.reply.en, fr: c.reply.fr });", ['en: c.reply.en, fr: c.reply.fr']],
    ['x = { fr: t.fr,\n  en: t.en };', ['fr: t.fr,\n  en: t.en']],
    ['x = { fr: a.fr, en: b.en };', []],
    ['x = { fr: s, en: e };', []],
    ['x = { fr: t.fr, nl: t.nl };', []]
  ]);
  ok(Array.isArray(NL.gloss.LANGS) && NL.gloss.LANGS.join() === 'fr,en', 'NL.gloss.LANGS is ' + JSON.stringify(NL.gloss.LANGS) + ', not the reading languages fr, en');
  const meaningOf = x => typeof NL.gloss.meaning === 'function' ? JSON.stringify(NL.gloss.meaning(x)) : 'no NL.gloss.meaning';
  ok(meaningOf({ nl: 'x', be: 'y', fr: 'a', en: null, note: 'n' }) === '{"fr":"a","en":null}', 'NL.gloss.meaning of an item gives ' + meaningOf({ nl: 'x', be: 'y', fr: 'a', en: null, note: 'n' }) + ', not its fr and en alone, a null kept');
  ok(meaningOf({ fr: 'a' }) === '{"fr":"a"}', 'NL.gloss.meaning of a text with no en gives ' + meaningOf({ fr: 'a' }) + ', not fr alone');
  ok(Object.keys(NL.gloss.pair({ fr: 'a' })).join() === 'fr', 'NL.gloss.pair of a text with no en gives the keys ' + Object.keys(NL.gloss.pair({ fr: 'a' })) + ': it is not built on NL.gloss.meaning');
  sources.filter(f => f !== 'src/core/gloss.js').forEach(f =>
    meaningByHand(read(f)).forEach(m => ok(false, f + ': ' + m + ' copies a meaning by hand; use NL.gloss.meaning')));
  /* A text is copied in one place, NL.ui.copy (shell.js): outside its block, no source names
     the clipboard or the browser's old copy command. The backup and the error log each wrote
     their own, and the two drifted apart. The block is blanked, not cut, so that every other
     line keeps its number. */
  sources.forEach(f => {
    const src = read(f);
    const own = f === 'src/ui/shell.js' ? blocks(src, /^  const copy = /) : [];
    const code = own.reduce((s, b) => s.replace(b.text, b.text.replace(/[^\n]+/g, '')), src);
    const at = code.split('\n').findIndex(l => /navigator\.clipboard|execCommand\(/.test(l));
    ok(at < 0, f + ':' + (at + 1) + ' copies a text by hand; use NL.ui.copy');
  });

  /* #74. What the device can do with speech is told in two keys of NL.t, read at draw time
     as home.js and shell.js read t[v.noteKey]: in doctor.js's CAPABILITIES, each speech capability that
     NL.speech.capability() can name holds { labelKey, noteKey }, two keys of NL.t, and no getter
     stands in for them. */
  const doctor = read('src/ui/doctor.js');
  const capabilityKeys = {};
  ((doctor.match(/const CAPABILITIES = \{([\s\S]*?)\r?\n  \};/) || [])[1] || '').split(/\r?\n/).forEach(l => {
    const m = /^\s*(\w+): \{ labelKey: '(\w+)', noteKey: '(\w+)' \},?$/.exec(l);
    if (m) capabilityKeys[m[1]] = [m[2], m[3]];
  });
  const capabilityIds = (read('src/core/speech.js').match(/\{ id: '\w+'/g) || []).map(s => s.slice(7, -1));
  ok(capabilityIds.length > 0, 'src/core/speech.js: capability() names no speech capability this check can read; the check on CAPABILITIES reads nothing');
  capabilityIds.forEach(id => ok(!!capabilityKeys[id] && capabilityKeys[id].every(k => typeof NL.t[k] === 'string'),
    'src/ui/doctor.js: CAPABILITIES.' + id + ' does not hold { labelKey, noteKey }, two keys of NL.t read at draw time'));
  ok(!/\bget (label|note)\(\)/.test(doctor), 'src/ui/doctor.js reads a speech text through a getter; CAPABILITIES hold keys, read as t[info.labelKey] and t[info.noteKey]');

  /* #78. What the device can do with speech is a speech capability, not a tier: « tier » is
     the ceiling of an item's rung (GLOSSARY.md). In speech.js and doctor.js the word is gone,
     comments included; no key of fr.js or en.js starts with tier or docTier; styles.css holds
     no doc-tier. item.tier, TIER_MAX and the glossary's Tier are in other files, and stay. */
  ['src/core/speech.js', 'src/ui/doctor.js'].forEach(f =>
    ok(!/\btiers?\b/i.test(read(f)), f + ' says tier for what the device can do with speech; say capability'));
  ['src/core/fr.js', 'src/core/en.js'].forEach(f =>
    ok(!/^\s*(tier|docTier)\w*:/m.test(read(f)), f + ' holds a key starting tier or docTier; say capability'));
  ok(!/doc-tier/.test(read('styles.css')), 'styles.css holds doc-tier; say doc-capability');

  /* Rebuilt settings keep the device's language in one place: outside withDeviceLang,
     nothing sets their displayLang. */
  const state = read('src/core/state.js');
  ok(!/\.displayLang\s*=[^=]/.test(outside(state, /^\s*const withDeviceLang = /)), 'src/core/state.js gives rebuilt settings the device\'s language by hand; use withDeviceLang');

  /* The suites share their helpers through test/lib, and a copy drifts from the original.
     A click goes through B.tap, there is one fake Supabase, a due date comes from the
     suite's clock, never from an epoch written out by hand, timers that wait for the end
     of the tick are the fake browser's timers ('held', ended by B.tick()), so are the
     fields a screen reads (byId: 'stub', filled through B.fields), and the text a page
     shows, without its tags, is text() from test/lib/langs.js, or joined() where what a tag
     splits reads as one, a bold word and the punctuation beside it. A source runs only
     through browser.open, in a page or in a page without the app (skip: [browser.APP]);
     what comes before src/app.js starts goes in its prepare. The check reads any call of
     node's vm that runs code, whatever context it is given. */
  const suites = ['test', 'test/tools'].reduce((all, d) => all.concat(fs.readdirSync(path.join(ROOT, d))
    .filter(f => /\.js$/.test(f)).map(f => d + '/' + f)), []);
  suites.forEach(f => {
    const src = read(f);
    ok(!/target:\s*\{\s*closest:\s*\(\)\s*=>\s*\(\{\s*dataset/.test(src), f + ': builds a click by hand; use B.tap from test/lib/browser.js');
    ok(!/createClient\s*(:|\([^)]*\)\s*\{)/.test(src), f + ': defines a second fake Supabase; use test/lib/supabase.js');
    ok(!/\.due\s*=\s*\d{10,}/.test(src), f + ': writes a due date from a bare epoch; use the suite clock, as test/lib/seed.js does');
    ok(!/\.setTimeout\s*=[^=]/.test(src), f + ': replaces setTimeout by hand; use timers: \'held\' and B.tick() from test/lib/browser.js');
    ok(!/\.getElementById\s*=[^=]/.test(src), f + ': fakes the page\'s fields by hand; use byId: \'stub\' and B.fields from test/lib/browser.js');
    ok(!/\.replace\(\/<\[\^>\]\*>\/g/.test(src), f + ': strips a page\'s tags by hand; use text() or joined() from test/lib/langs.js');
    ok(!/\brunIn(?:New|This)?Context\b/.test(src), f + ': runs a source by hand with node\'s vm; load it through browser.open, with what comes before src/app.js in prepare');
  });
  console.log('  suites          ' + suites.length + ' files: no hand-built click, no second fake Supabase, no due date from a bare epoch, no timer, page field, tag-stripper or hand-run source of their own');

  /* #74. A name says what it holds. What is typed into « Mes mots » beside the Dutch is a
     gloss (GLOSSARY.md), in either language; the notice's list holds keys of NL.t; only the
     error log's own copy (errcopy) shows its two texts, and the backup's copy has its own;
     and voiceInfo() hands back a key of NL.t, read as t[v.noteKey]. The old names kept out
     are the ones main had: a name that lived only on a branch has nowhere to come back from. */
  sources.concat(suites).forEach(f => {
    const src = read(f);
    ok(!/\bwords(Ph)?Fr\b|\badd-en\b/.test(src), f + ': names the gloss typed into « Mes mots » by an old name; it is wordsGloss, wordsPhGloss and add-gloss');
    ok(!/\bv\.note\b|voiceInfo\(\)\.note\b/.test(src), f + ': reads the voice report\'s key under its old name; it is noteKey');
  });
  ok(!/\bconst en\b/.test(read('src/ui/library.js')), 'src/ui/library.js: the gloss typed into « Mes mots » is held under an old name; it is gloss');
  ok(!/\bnotice\s*=[^=]/.test(read('src/core/lang.js')), 'src/core/lang.js: the notice\'s list of keys is named notice; it is noticeKeys');
  selfTest('error-text', errTextActs, [
    ["if (d.act === 'errcopy') copy(t.errCopied, t.errCopyByHand);", { errcopy: 1, wrong: [] }],
    ["if (d.act === 'errcopy' || d.act === 'save') copy(t.errCopied, t.errCopyByHand);", { errcopy: 1, wrong: [{ line: 1, act: 'save' }] }],
    ["if (d.act === 'save') {\n  copy(t.errCopied);\n}", { errcopy: 0, wrong: [{ line: 1, act: 'save' }] }],
    ["if (d.act === 'save' || d.act === 'errcopy') {\n  copy(t.errCopyByHand);\n}", { errcopy: 1, wrong: [{ line: 1, act: 'save' }] }],
    ["if (d.act === 'errcopy' ||\n    d.act === 'save') {\n  copy(t.errCopyByHand);\n}", { errcopy: 1, wrong: [{ line: 1, act: 'save' }] }],
    ["if (d.act === 'save' ||\n    d.act === 'errcopy') {\n  copy(t.errCopyByHand);\n}", { errcopy: 1, wrong: [{ line: 1, act: 'save' }] }]
  ]);
  const errActs = sources.map(f => Object.assign({ f }, errTextActs(read(f))));
  errActs.forEach(a => a.wrong.forEach(w => ok(false, a.f + ':' + w.line + ': the ' + w.act + ' act shows the error log\'s texts; only errcopy does, and the backup has backupCopied and backupCopyByHand')));
  ok(errActs.some(a => a.errcopy > 0), 'no source opens a block on the errcopy act: the error log\'s copy was moved or renamed, and the check above reads nothing');
  ok(typeof NL.tables.fr.backupCopied === 'string' && typeof NL.tables.fr.backupCopyByHand === 'string', 'fr.js has no backupCopied or backupCopyByHand');
  ok(typeof NL.t[NL.speech.voiceInfo().noteKey] === 'string', 'voiceInfo() has no noteKey naming a key of NL.t');
  /* Applying the language and telling it are two calls, not one call and a flag. */
  ok(NL.lang.apply.length === 0 && typeof NL.lang.applyAndTell === 'function', 'NL.lang.apply takes a flag; apply() is silent, applyAndTell() raises the notice');
  sources.concat(suites).forEach(f => ok(!/lang\.apply\((true|false)\)/.test(read(f)),
    f + ': passes a flag to NL.lang.apply; call apply() or applyAndTell()'));

  /* #74. The course as it is written is copied by raw() in test/lib/prose.js, and a tree is
     walked by test/lib/tree.js, the whole course by its visitCourse() and rewriteCourse().
     A walker written by hand is what handWalkers() finds. These guards read the suites
     only: test/lib holds the walkers, and src/content/index.js copies the course on purpose
     when it builds it (build(), about line 37). */
  const walks = src => handWalkers(src).map(w => w.line + ' ' + w.name);
  selfTest('walker', walks, [
    ['function walk(v) { if (v && typeof v === \'object\') Object.keys(v).forEach(k => walk(v[k])); }', ['1 walk']],
    ['const flat = (o, out) => {\n  for (const k in o) flat(o[k], out);\n  return out;\n};', ['1 flat']],
    ['const each = v => { if (v && typeof v === \'object\') Object.values(v).forEach(each); };', ['1 each']],
    ['  const strip = function (v) {\n    Object.entries(v).forEach(([k, x]) => { if (x && typeof x === \'object\') strip(x); });\n  };', ['1 strip']],
    ['function size(o) {\n  return Object.keys(o).length;\n}\nfunction walk(t) {\n  if (Array.isArray(t)) t.forEach(walk);\n  else Object.keys(t).forEach(k => walk(t[k]));\n}', ['4 walk']],
    ['async function walk(v) {\n  for (const k in v) await walk(v[k]);\n}', ['1 walk']],
    ['const each = async (v) => { Object.values(v).forEach(each); };', ['1 each']],
    ['function files(d) {\n  return fs.readdirSync(d).flatMap(f => /\\./.test(f) ? [f] : files(d + \'/\' + f));\n}', []],
    ['const visit = C => Object.keys(C).forEach(k => tree.visit(C[k], f));', []],
    ['const T = {\n  walk(v) {\n    Object.keys(v).forEach(k => this.walk(v[k]));\n  }\n};', ['2 walk']],
    ['const T = {\n  walk: function (v) {\n    for (const k in v) T.walk(v[k]);\n  }\n};', ['2 walk']],
    ['T.each = v => { if (v && typeof v === \'object\') Object.values(v).forEach(T.each); };', ['1 each']],
    ['NL.x.walk = async function (v) {\n  for (const k in v) await NL.x.walk(v[k]);\n};', ['1 walk']],
    ['const T = {\n  async walk(v) {\n    for (const k in v) await this.walk(v[k]);\n  }\n};', ['2 walk']],
    ['const T = {\n  walk: v => {\n    Object.keys(v).forEach(k => T.walk(v[k]));\n  }\n};', ['2 walk']],
    ['const T = {\n  walk(v) {\n    Object.keys(v).forEach(k => walk(v[k]));\n  }\n};', []],
    ['const o = {\n  keys(o) { return Object.keys(o).length; }\n};', []],
    ['if (o) {\n  Object.keys(o).forEach(k => rules.if(k));\n}', []],
    ['for (const k in o) {\n  Object.keys(o[k]).forEach(j => Symbol.for(j));\n}', []],
    ['while (o) {\n  Object.keys(o).forEach(k => q.while(k));\n}', []],
    ['switch (o) {\n  default: Object.keys(o).forEach(k => q.switch(k));\n}', []],
    ['catch (e) {\n  Object.keys(e).forEach(k => p.catch(k));\n}', []],
    ['const T = {\n  format(v) {\n    Object.keys(v).forEach(k => this.format(v[k]));\n  }\n};', ['2 format']]
  ]);
  /* A loop over COLLECTIONS that calls visit() or rewrite() walks the course one collection
     at a time, whatever its argument is written as and whatever comes before the call: the
     lines such loops open on. The suite is read as codeOnly() leaves it, so a loop written in
     a string or a comment, as in this table, does not count; a suite codeOnly() loses the
     thread of is named, since what it lost would go unread. */
  const perCollection = code => blocks(code, /(?<![\w$])COLLECTIONS\.forEach\(/)
    .filter(b => /\b(visit|rewrite)\(/.test(b.text)).map(b => b.line);
  selfTest('collection', src => perCollection(codeOnly(src).code), [
    ['COLLECTIONS.forEach(k => tree.visit(C[k], f, k, k));', [1]],
    ['COLLECTIONS.forEach((k) => { C[k] = tree.rewrite(C[k], f, k, k); });', [1]],
    ['const n = 0;\nCOLLECTIONS.forEach(k => {\n  const x = C[k];\n  tree.visit(x, f, k, k);\n});', [2]],
    ['COLLECTIONS.forEach(k => owed(C[k], k, \'\', out));', []],
    ['// COLLECTIONS.forEach(k => tree.visit(C[k], f));', []],
    ['/*\n  COLLECTIONS.forEach(k => tree.visit(C[k], f));\n*/', []],
    ['const s = "a COLLECTIONS.forEach(k => tree.visit(C[k], f))";', []]
  ]);
  suites.forEach(f => {
    const src = read(f), { code, found } = codeOnly(src);
    ok(!/JSON\.parse\(JSON\.stringify\(NL\.content/.test(src), f + ': copies the course by hand; use raw() from test/lib/prose.js');
    handWalkers(src).forEach(w => ok(false, f + ':' + w.line + ': ' + w.name + '() walks a tree by hand; use test/lib/tree.js'));
    perCollection(code).forEach(line => ok(false, f + ':' + line +
      ': walks the course one collection at a time; use visitCourse() or rewriteCourse() from test/lib/tree.js'));
    found.forEach(x => ok(false, f + ':' + x.line + ': ' + x.what + ' as the collection check reads it, which may hide a loop'));
  });

  /* A file of the repository is read through read(), not spelt out again at each check:
     outside read() itself, no line of this suite reads a path under ROOT. */
  read('test/smoke.js').split('\n').forEach((l, i) => {
    if (/readFileSync\(path\.join\(ROOT,/.test(l) && !/^const read = /.test(l)) ok(false, 'test/smoke.js:' + (i + 1) + ': reads a file of the repository by hand; use read()');
  });

  /* A check that reads code proves itself on cases written out by hand, through selfTest():
     outside it, no table of cases is run through ok() by hand. */
  ok(!/\.forEach\(\(\[src, want\]\)/.test(outside(read('test/smoke.js'), /^const selfTest = /)), 'test/smoke.js checks a table of cases by hand; use selfTest()');

  items.filter(i => i.art).forEach(i =>
    ok(i.nl.startsWith(i.art + ' '), 'article mismatch: ' + i.nl + ' / ' + i.art));

  /* Every unit's grammar ids must resolve. */
  NL.content.units.forEach(u => (u.grammar || []).forEach(g =>
    ok(NL.content.patterns.some(p => p.id === g), 'unknown pattern ' + g + ' in ' + u.id)));

  /* Scenario shape. */
  NL.content.scenarios.forEach(s => {
    ok(s.steps.length > 2, s.id + ' too short');
    ok(s.outro, s.id + ' has no outro');
    s.steps.forEach((st, i) => {
      ok(st.them || st.you, s.id + ' step ' + i + ' is neither');
      if (st.you) {
        ok(st.you.choices && st.you.choices.length >= 2, s.id + ' step ' + i + ' needs 2+ choices');
        st.you.choices.forEach(c => ok(c.nl && c.fr, s.id + ' choice missing text'));
      }
    });
  });

  console.log('\nSCHEDULER');
  const w = items.find(i => i.kind === 'word' && i.art);
  const p = items.find(i => i.kind === 'phrase');
  const g = items.find(i => i.kind === 'pattern');

  const ladder = [];
  for (let s = 0; s <= NL.srs.MAX_STAGE; s++) {
    NL.srs.seed(w, s);
    ladder.push(NL.srs.exerciseFor(w));
  }
  console.log('  word ladder     ' + ladder.join(' -> '));
  ok(ladder.includes('speak'), 'word ladder never reaches speak');

  const pl = [];
  for (let s = 0; s <= NL.srs.MAX_STAGE; s++) { NL.srs.seed(p, s); pl.push(NL.srs.exerciseFor(p)); }
  console.log('  phrase ladder   ' + pl.join(' -> '));
  ok(pl.includes('speak'), 'phrase ladder never reaches speak');

  /* Un échec fait perdre deux échelons. */
  NL.srs.seed(w, 5);
  NL.srs.grade(w, false);
  const r = NL.state.rec(w.id);
  ok(r.stage === 3, 'a lapse must drop two rungs (got ' + r.stage + ')');
  /* PIÈGE 2 : une rechute rentre dans l'échelle. Repartir du bas (un jour) puis
     multiplier fait osciller l'élément sous son plafond sans fin. L'échelon 3
     (trois jours) se distingue du bas : les trois premiers pas valent un jour. */
  ok(r.interval === NL.srs.STEP[3], 'lapse must re-enter the step ladder at its rung, not restart at the bottom (got ' + Math.round(r.interval / 86400000) + ' days)');
  NL.srs.grade(w, true);
  ok(NL.state.rec(w.id).stage === 4, 'pass did not advance');
  console.log('  rechute         -2 échelons, intervalle ' + Math.round(r.interval / 86400000) + ' jours, puis remonte');

  /* PIÈGE 1 : au sommet de son palier, l'intervalle doit continuer de croître,
     sinon l'élément revient tous les jours à vie. */
  const cap = items.find(i => i.kind === 'word' && i.id !== w.id);
  cap.tier = 'recognise';
  NL.srs.seed(cap, 2);
  let last = 0, grew = 0;
  for (let k = 0; k < 12; k++) {
    NL.srs.grade(cap, true);
    const rr = NL.state.rec(cap.id);
    if (rr.interval > last) grew++;
    last = rr.interval;
  }
  ok(grew >= 5 && last >= 200 * 86400000,
    'an item at its tier ceiling never grew its interval — it would return daily forever');
  ok(NL.state.rec(cap.id).retired, 'a consolidated item never left the daily deck');
  console.log('  plafond         intervalle ×' + grew + ', sorti du paquet à ' +
    Math.round(last / 86400000) + ' jours');
  delete cap.tier;

  /* Le mot transparent saute les présentations. */
  const cog = items.find(i => i.cognate);
  if (cog) {
    NL.state.setRec({ id: cog.id, kind: 'word', stage: 0, due: 0, interval: 0, ease: 2.5, reps: 0, lapses: 0, last: 0, said: false, retired: false, lastEx: null });
    NL.srs.grade(cog, true);
    ok(NL.srs.stageOf(cog) === 2, 'a cognate skips one rung, the meaning drill, and no more — it sits on rung ' + NL.srs.stageOf(cog));
    console.log('  transparent     « ' + cog.nl + ' » saute le sens, et rien d’autre : échelon ' + NL.srs.stageOf(cog));
  }

  /* La frontière est contiguë : impossible d'ouvrir une unité par-dessus un trou.
     Le trou, c'est une unité dont rien n'a été RENCONTRÉ. */
  NL.state.clearAll();
  const gapUnit = NL.content.units[3];
  NL.content.units.forEach(u => { if (u !== gapUnit) NL.content.itemsOf(u.id).forEach(it => NL.srs.seed(it, 5)); });
  const opened = NL.content.units.map(u => NL.content.unitOpen(u.id));
  const firstShut = opened.indexOf(false);
  ok(firstShut < 0 || opened.slice(firstShut).every(o => !o),
    'the open range is not contiguous — a unit is open beyond a locked one');
  console.log('  frontière       ' + (firstShut < 0 ? 'tout ouvert' : firstShut + ' unités ouvertes, puis fermé') + ' — contigu');

  /* Une unité ouverte ne se referme pas : la frontière est gardée en mémoire,
     et des rechutes dans l'unité 1 ne referment rien. */
  {
    NL.state.clearAll();
    NL.content.units.forEach(u => NL.content.itemsOf(u.id).forEach(it => NL.srs.seed(it, 5)));
    ok(NL.content.units.every(u => NL.content.unitOpen(u.id)), 'a fully met course is not fully open');
    NL.content.itemsOf(NL.content.units[0].id).forEach(it => NL.srs.grade(it, false));
    const stillOpen = NL.content.units.filter(u => NL.content.unitOpen(u.id)).length;
    ok(stillOpen === NL.content.units.length, 'lapses in unit 1 closed ' + (NL.content.units.length - stillOpen) + ' unit(s) that were already open');
    console.log('  frontière       une unité ouverte le reste, même après des rechutes');
  }

  console.log('\nARTICLES');
  /* bare() et bareFr() retirent l'article d'un MOT pour l'afficher nu. Ils
     tronquaient aussi les phrases (« Het regent weer. » → « regent weer. ») et
     coupaient des mots en deux (« leur » → « ur », « un » → rien). */
  {
    const UU = NL.util;
    [['de fiets', 'fiets'], ['het huis', 'huis'], ['een', 'een'], ['Het regent weer.', 'Het regent weer.'],
     ['Een goed weekend nog!', 'Een goed weekend nog!'], ['De vergaderzaal', 'vergaderzaal']].forEach(([a, b]) =>
      ok(UU.bare(a) === b, 'bare("' + a + '") gave "' + UU.bare(a) + '", wanted "' + b + '"'));
    [['le jambon', 'jambon'], ['l’eau', 'eau'], ['une tasse', 'tasse'], ['un', 'un'], ['leur', 'leur'], ['durer', 'durer'],
     ['Une bière, s’il vous plaît.', 'Une bière, s’il vous plaît.'], ['La réunion commence.', 'La réunion commence.']].forEach(([a, b]) =>
      ok(UU.bareFr(a) === b, 'bareFr("' + a + '") gave "' + UU.bareFr(a) + '", wanted "' + b + '"'));
    const all = NL.content.allItems();
    const cutNl = all.filter(i => i.kind !== 'word' && UU.bare(i.nl) !== i.nl);
    const cutFr = all.filter(i => i.kind !== 'word' && UU.bareFr(i.fr) !== i.fr);
    const midWord = all.filter(i => { const b = UU.bareFr(i.fr); return b !== i.fr && !/(\s|’|')$/.test(i.fr.slice(0, i.fr.length - b.length)); });
    const empty = all.filter(i => !UU.bare(i.nl).trim() || !UU.bareFr(i.fr).trim());
    ok(cutNl.length === 0, cutNl.length + ' sentence(s) lose their first word, e.g. ' + (cutNl[0] || {}).nl);
    ok(cutFr.length === 0, cutFr.length + ' French sentence(s) lose their first word, e.g. ' + (cutFr[0] || {}).fr);
    ok(midWord.length === 0, midWord.length + ' gloss(es) cut mid-word, e.g. ' + (midWord[0] || {}).fr);
    ok(empty.length === 0, empty.length + ' item(s) would show an empty label');
    console.log('  ' + all.length + ' éléments : aucune phrase tronquée, aucun mot coupé, aucune étiquette vide');
  }

  console.log('\nQUALITÉ DES LEURRES');
  /* Un QCM ne vaut que par ses mauvaises réponses. Deux tricheries se mesurent
     sans juger le sens : la bonne réponse qui est toujours la plus longue, et
     le seul mot du bon genre. */
  {
    const UU = NL.util, all = NL.content.allItems();
    const artOf = {};
    all.forEach(x => { if (x.kind === 'word' && x.art) artOf[UU.bare(x.nl)] = x.art; });
    const words = all.filter(i => i.kind === 'word' && i.art);
    let n = 0, longest = 0, sameArt = 0, dup = 0;
    words.forEach(it => {
      const t = NL.ex.get('pick').build(it);
      const right = UU.bare(it.nl);
      const wrong = t.opts.filter(o => !o.ok).map(o => o.label);
      if (wrong.length < 2) return;
      n++;
      if (wrong.every(l => l.length < right.length)) longest++;
      if (wrong.some(l => artOf[l] === it.art)) sameArt++;
      if (wrong.some(l => UU.norm(l) === UU.norm(right)) || new Set(wrong.map(UU.norm)).size !== wrong.length) dup++;
    });
    const pct = x => (x / n * 100).toFixed(1) + '%';
    console.log('  ' + n + ' mots à article : bonne réponse la plus longue ' + pct(longest) +
      ', un leurre du même genre ' + pct(sameArt));
    ok(n > 50, 'not enough article words to measure: ' + n);
    ok(dup === 0, 'an option was repeated or equalled the answer, ' + dup + ' times');
    ok(sameArt / n >= 0.8, 'distractors give the gender away too often: only ' + pct(sameArt) + ' share it');
    ok(longest / n <= 0.25, 'the answer is the longest option too often: ' + pct(longest));
  }

  /* Un cran plus dur : quatre options, et des leurres de même nature. « oui »
     face à un verbe et deux noms se devinait sans connaître le mot. */
  {
    const UU = NL.util, all = NL.content.allItems();
    const words = all.filter(i => i.kind === 'word' && !i.art);
    const verbish = w => /en$/.test(UU.bare(w.nl)) && /^\S+(er|ir|re|oir)$/.test(UU.bareFr(w.fr).split(/\s*\/\s*/)[0]) && UU.bareFr(w.fr).indexOf('-') < 0;
    let n = 0, four = 0, sameKind = 0;
    words.forEach(it => {
      const t = NL.ex.get('pick').build(it); n++;
      if (t.opts.length === 4) four++;
      const wrong = t.opts.filter(o => !o.ok).map(o => all.find(x => x.kind === 'word' && UU.bare(x.nl) === o.label)).filter(Boolean);
      if (wrong.filter(x => verbish(x) === verbish(it) && !x.art).length >= 2) sameKind++;
    });
    ok(four === n, 'a word question offered fewer than four options (' + (n - four) + ' of ' + n + ')');
    ok(sameKind / n >= 0.75, 'distractors are too often a different kind of word: only ' + Math.round(sameKind / n * 100) + '% of questions have two of the same kind');
    console.log('  ' + n + ' mots sans article : 4 options partout, deux leurres de même nature dans ' + Math.round(sameKind / n * 100) + '% des cas');
  }

  console.log('\nORTHOGRAPHE');
  /* Une faute pardonnée sur un mot de trois lettres, c'est un tiers du mot. */
  {
    const UU = NL.util, typeEx = NL.ex.get('type');
    const shortW = NL.content.allItems().find(i => i.kind === 'word' && UU.bare(i.nl) === 'dag');
    const longW = NL.content.allItems().find(i => i.kind === 'word' && UU.bare(i.nl).length >= 8 && UU.tiles(UU.bare(i.nl)).length === 1);
    const judge = (it, input) => { const t = typeEx.build(it); return typeEx.judge(t, { input }); };
    ok(!judge(shortW, 'dat').ok, 'a one-letter slip on a short word ("dag" typed "dat") was accepted');
    ok(judge(shortW, 'dat').close, 'a one-letter slip on a short word is not flagged as close');
    ok(judge(shortW, 'dag').ok, 'the exact short word was refused');
    const noun = NL.content.allItems().find(i => i.kind === 'word' && i.art && UU.bare(i.nl) === 'fiets');
    if (noun) ok(judge(noun, 'de fiets').ok, 'typing the article with the noun ("de fiets") was refused');
    ok(!judge(shortW, 'de dat').ok, 'an article must not excuse a misspelt word');
    const lw = UU.bare(longW.nl), slip = lw.slice(0, -1) + (lw.slice(-1) === 'x' ? 'y' : 'x');
    ok(judge(longW, slip).ok, 'one slip on a long word ("' + slip + '") was refused');
    console.log('  « dag » exact obligatoire, « ' + lw + ' » tolère une lettre, le quasi-juste est signalé');
  }

  /* Un leurre qui est une AUTRE bonne réponse : « bonjour » avec « hallo » ET
     « goeiedag » à l'écran, l'un des deux est compté faux. */
  {
    const UU = NL.util, all = NL.content.allItems().filter(i => i.kind === 'word' || i.kind === 'phrase');
    const senses = s => String(s || '').split(/\s*\/\s*/).map(UU.norm).filter(Boolean);
    const overlap = (a, b) => senses(a).some(x => senses(b).indexOf(x) >= 0);
    const byNl = {};
    all.forEach(x => { (byNl[UU.norm(UU.bare(x.nl))] = byNl[UU.norm(UU.bare(x.nl))] || []).push(x); });
    let built = 0, second = 0, example = '';
    /* Le sens se lit par NL.gloss, dans chaque langue lue. */
    const was = NL.gloss.current();
    ['fr', 'en'].forEach(l => {
      NL.gloss.use(l);
      /* Les mots qui ont un jumeau de sens sont rares : on les tire bien plus
         souvent, sinon le hasard ne les met presque jamais face à face. */
      const hasTwin = it => all.some(x => x !== it && x.kind === it.kind && overlap(NL.gloss.bare(x), NL.gloss.bare(it)));
      all.forEach(it => {
        const reps = hasTwin(it) ? 60 : 3;
        for (let k = 0; k < reps; k++) {
          const p = NL.ex.get('pick').build(it), r = NL.ex.get('recall').build(it);
          built += 2;
          p.opts.filter(o => !o.ok).forEach(o => {
            if ((byNl[UU.norm(o.label)] || []).some(x => overlap(NL.gloss.bare(x), NL.gloss.bare(it)))) {
              second++; example = example || NL.gloss.bare(it) + ' → ' + o.label;
            }
          });
          r.opts.filter(o => !o.ok).forEach(o => {
            if (overlap(o.label, NL.gloss.bare(it))) { second++; example = example || it.nl + ' → ' + o.label; }
          });
        }
      });
    });
    NL.gloss.use(was);

    /* « Comment le dit-on ici ? » : une phrase face à deux mots isolés se devine, un mot face à deux
       phrases aussi, une bonne option seule à porter un article, ou seule à n'en pas porter, aussi
       (« een pintje » face à « hey » et « toe »), et un leurre peut être juste : une forme que
       l'élément accepte (« salut », qui ouvre la liste de tot ziens, est aussi à hallo), ou celle
       d'un élément au même sens (goeiendag face à hallo). Seuls les leurres tirés au hasard le
       peuvent : ceux qu'on écrit (src/content/decoys.js), test/content.js les lit. Chaque élément
       est donc tiré sans les siens, comme un mot à soi, qui n'en a jamais : le contrôle ne se vide
       pas quand la table se remplit. Un leurre tiré est la forme que l'exercice propose pour un
       autre élément qui le porte (NL.srs.supports), la première de sa liste. Soixante tirages par
       élément : hallo a une chance sur sept de tirer « salut » à chacun. */
    let stray = 0, right = 0, alone = 0, vl = 0;
    const firstBe = x => NL.content.beVariants(x)[0];
    const art = f => UU.norm(UU.bare(f)) !== UU.norm(f);
    all.filter(i => NL.srs.supports(i, 'vlaams')).forEach(it => {
      const mine = NL.ex.accepted(it), key = it.kind === 'word' ? f => UU.norm(UU.bare(f)) : UU.norm;
      const asOwn = Object.assign({}, it, { decoys: null });
      for (let k = 0; k < 60; k++) {
        const t = NL.ex.get('vlaams').build(asOwn); vl++;
        const good = t.opts.find(o => o.ok), bad = t.opts.filter(o => !o.ok);
        if (bad.every(o => art(o.label) !== art(good.label))) alone++;
        bad.forEach(o => {
          const from = all.filter(x => x.id !== it.id && firstBe(x) === o.label);
          const offered = from.filter(x => NL.srs.supports(x, 'vlaams'));
          if (!offered.length || offered.some(x => x.kind !== it.kind)) stray++;
          if (mine.indexOf(key(o.label)) >= 0 || from.some(x => NL.gloss.sameMeaning(x, it))) right++;
        });
      }
    });
    ok(stray === 0, 'standaard/Vlaams gave an item a distractor that is not the form the exercise offers another item of its kind, ' + stray + ' times in ' + vl);
    ok(right === 0, 'standaard/Vlaams offered a right answer as a wrong one ' + right + ' times in ' + vl + ': a form the item accepts, or the form of an item with the same meaning');
    ok(alone === 0, 'standaard/Vlaams offered the right answer as the only option with an article, or the only one without, ' + alone + ' times in ' + vl);
    console.log('  ' + built + ' QCM construits, deuxième bonne réponse parmi les leurres : ' + second);
    ok(second === 0, 'a distractor was another correct answer, ' + second + ' times (e.g. ' + example + ')');
  }

  console.log('\nEXERCISES');
  const blank = () => ({ sel: null, picked: [], input: '', matchSel: null, matchGone: [], matchBad: null, speech: { phase: 'idle', tries: 0, selfRated: null } });
  const U = NL.util;

  const cases = [
    ['pick', w], ['recall', w], ['article', w],
    ['bank', p], ['cloze', p], ['dictation', p], ['type', p], ['speak', p],
    ['order', g], ['cloze', g], ['type', g], ['speak', g],
    ['dictation', w], ['type', w]
  ];

  cases.forEach(([name, item]) => {
    const ex = NL.ex.get(name);
    let task, L = blank();
    try { task = ex.build(item); } catch (e) { console.log('  FAIL build ' + name + ': ' + e.message); fails++; return; }

    /* Feed it the correct answer. */
    if (task.opts) { const i = task.opts.findIndex(o => o.ok); L.sel = { i }; }
    if (task.bank) {
      const want = U.tiles(ex.answer(task));
      const used = new Set();
      want.forEach(t => {
        const i = task.bank.findIndex((b, k) => !used.has(k) && U.norm(b) === U.norm(t));
        if (i >= 0) { used.add(i); L.picked.push(i); }
      });
    }
    if (name === 'type' || (name === 'dictation' && !task.bank)) L.input = ex.answer(task);
    if (name === 'speak') L.speech.selfRated = true;

    let html, ready, verdict;
    try {
      html = ex.view(task, L, 'ask');
      ready = ex.ready(task, L);
      verdict = ex.judge(task, L);
      ex.view(task, L, 'ok');
    } catch (e) { console.log('  FAIL run ' + name + ': ' + e.message); fails++; return; }

    ok(typeof html === 'string' && html.length > 20, name + ' rendered nothing');
    ok(ready, name + ' not ready after a correct answer');
    ok(verdict.ok, name + ' rejected the correct answer (' + ex.answer(task) + ')');
    console.log('  ' + (name + ' (' + item.kind + ')').padEnd(20) + (verdict.ok && ready ? 'ok' : 'BROKEN'));
  });

  /* match takes an array */
  const mItems = items.filter(i => i.kind === 'word').slice(0, 5);
  const mt = NL.ex.registry.match.build(mItems);
  const mL = blank(); mL.matchGone = ['l0', 'r0', 'l1', 'r1', 'l2', 'r2', 'l3', 'r3', 'l4'];
  ok(!NL.ex.registry.match.ready(mt, mL), 'match completed with a card still on the board');
  mL.matchGone.push('r4');
  ok(NL.ex.registry.match.ready(mt, mL), 'match never completes');
  ok(NL.ex.registry.match.view(mt, mL).length > 50, 'match rendered nothing');
  console.log('  match (5 pairs)     ok');

  /* Deux mots, une même traduction : à l'écran les deux cartes « bonjour » sont
     identiques, donc l'une ou l'autre doit être acceptée. */
  {
    NL.state.setMeta({ displayLang: 'fr' }); NL.lang.apply();
    const hallo = items.find(i => U.bare(i.nl) === 'hallo'), goeiedag = items.find(i => U.bare(i.nl) === 'goeiedag');
    const dag = items.find(i => U.bare(i.nl) === 'dag');
    ok(hallo && goeiedag && U.norm(U.bareFr(hallo.fr)) === U.norm(U.bareFr(goeiedag.fr)),
      'the fixture for twin translations is gone (hallo/goeiedag no longer share one)');
    if (hallo && goeiedag && dag) {
      const tw = NL.ex.registry.match.build([hallo, goeiedag, dag]);
      ok(NL.ex.registry.match.fits(tw, 0, 1) && NL.ex.registry.match.fits(tw, 1, 0),
        'two cards with the same text are not interchangeable');
      ok(!NL.ex.registry.match.fits(tw, 0, 2), 'match accepted a genuinely wrong pair');
      console.log('  match (twin « ' + U.bareFr(hallo.fr) + ' »)   either card accepted');
    }
  }

  /* Micro refusé : le message promet l'auto-évaluation, les boutons doivent suivre. */
  {
    /* Ce faux navigateur n'a pas de reconnaissance : on fait comme s'il en avait
       une, pour passer par le chemin où le refus arrive. */
    const realBlocked = NL.speech.listenBlocked;
    NL.speech.listenBlocked = () => null;
    const sp = NL.ex.get('speak'), st = sp.build(p), sL = blank();
    ok(sp.view(st, sL, 'ask').indexOf('data-self=') < 0, 'self-rating offered before the microphone was even tried');
    sL.speech.error = 'denied';
    ok(sp.view(st, sL, 'ask').indexOf('data-self="1"') >= 0, 'a refused microphone leaves no way to rate yourself');
    sL.speech.selfRated = true;
    ok(sp.ready(st, sL) && sp.judge(st, sL).ok, 'rating yourself after a refusal does not count');
    NL.speech.listenBlocked = realBlocked;
    console.log('  speak (mic refused) self-rating offered');
  }

  console.log('\nSPEECH SCORING');
  const t = 'Ik ben Nederlands aan het leren';
  [[t, true, 'exact'], ['ik ben nederlands aan het leren', true, 'lowercase'],
   ['ik ben nederlands aan het leeren', true, 'one typo'],
   ['ik ben frans aan het leren', false, 'wrong word'],
   ['goeiedag meneer', false, 'unrelated']].forEach(([said, want, label]) => {
    const r = NL.speech.score([said], t);
    ok(r.pass === want, 'scoring "' + label + '" gave ' + r.pct + '% pass=' + r.pass + ', wanted ' + want);
    console.log('  ' + label.padEnd(14) + r.pct + '%  ' + (r.pass ? 'pass' : 'fail'));
  });
  /* La voix n'a pas de blancs : le reconnaisseur écrit « hoe lang » ou « hoelang » à son gré, et
     celui qui a bien dit la phrase n'en est pas responsable (#128). Seuls des mots qui, collés,
     font exactement le mot attendu comptent pour lui. */
  [['hoe lang duurt het', 'Hoelang duurt het?', true, 'heard in two'],
   ['hoelang duurt het', 'Hoelang duurt het?', true, 'heard in one'],
   ['hoe lang', 'hoelang', true, 'the word alone'],
   ['hoever is het', 'Hoe ver is het?', true, 'joined by ear'],
   ['ik werk en ik wil werken', 'Ik werk en ik wil werken.', true, 'stays apart'],
   ['een en twintig', 'eenentwintig', true, 'three words'],
   ['ik ben java ontwikkelaar', 'Ik ben Java-ontwikkelaar.', true, 'hyphen a space'],
   ['ik ben javaontwikkelaar', 'Ik ben Java-ontwikkelaar.', true, 'hyphen unheard'],
   ['is t ver van hier', 'Is ’t ver van hier?', true, 'no apostrophe'],
   ['een twintig', 'eenentwintig', false, 'letters short'],
   ['hoe laat duurt het', 'Hoelang duurt het?', false, 'another word'],
   ['lang duurt het', 'Hoelang duurt het?', false, 'half the word'],
   ['hoe duurt het', 'Hoelang duurt het?', false, 'other half']].forEach(([said, target, want, label]) => {
    const r = NL.speech.score([said], target);
    ok(r.pass === want, 'scoring "' + said + '" for "' + target + '" gave ' + r.pct + '% pass=' + r.pass + ', wanted ' + want);
    ok(!want || r.pct === 100, 'scoring "' + said + '" for "' + target + '" passes at ' + r.pct + '%: the screen would show it as a partial match');
    console.log('  ' + label.padEnd(14) + r.pct + '%  ' + (r.pass ? 'pass' : 'fail'));
  });

  /* Un trou en tête de phrase tient sa majuscule : si les leurres n'en ont pas, la seule option
     qui en porte une est la réponse, sans lire la phrase. */
  for (let i = 0; i < 40; i++) {
    const t = NL.ex.get('cloze').build(NL.content.byId('onderweg:p4'));
    const labels = t.opts.map(o => o.label);
    ok(t.gap === 'Hoelang', 'the cloze of onderweg:p4 hides « ' + t.gap + ' », this check wants a capitalised gap');
    ok(labels.every(l => l[0] !== l[0].toLowerCase()), 'only the answer is capitalised among ' + JSON.stringify(labels));
    ok(new Set(labels.map(l => NL.util.norm(l))).size === labels.length, 'two options are one word: ' + JSON.stringify(labels));
  }

  console.log('\nPROGRESS');
  const before = NL.content.unitProgress('overleven');
  NL.content.itemsOf('tijd').forEach(i => { if (i.kind !== 'pattern') NL.srs.seed(i, 2); });
  console.log('  unit progress   overleven ' + before.met + '/' + before.total + ' met, tijd ' + NL.content.unitProgress('tijd').met + '/' + NL.content.unitProgress('tijd').total);
  console.log('  course          ' + NL.content.courseProgress().met + ' met, ' + NL.content.courseProgress().produce + ' produced');
  console.log('  unit 2 open?    ' + NL.content.unitOpen('ikengij'));
  console.log('  counts          ' + JSON.stringify(NL.srs.counts()));
  console.log('  storage         ' + NL.state.storage);

  console.log('\n' + (fails === 0 ? 'ALL CHECKS PASSED' : fails + ' CHECK(S) FAILED'));
  /* Le code de sortie est posé, et le processus finit quand sa boucle se vide : sous Node 24,
     process.exit peut ne jamais rendre la main (nodejs/node#64274, test/tools/fanout.js). */
  process.exitCode = fails ? 1 : 0;
}).catch(e => { console.log('BOOT FAIL: ' + e.stack); process.exitCode = 1; });
