/* Les deux crochets de SessionStart et l'ordre du vérificateur. Le rappel de reprise : .claude/settings.json le
   branche sur SessionStart (compact|resume), et ce qu'il imprime entre dans le contexte de la session. Le crochet
   du transcript (startup|clear) imprime le chemin que Claude Code lui donne sur stdin. verifier.md remet les
   sorties du build avant de vérifier l'arbre et laisse son retour dans un fichier que son contrôleur lit. Le texte
   du kit ne porte aucun caractère de contrôle, et sa commande de lancement prend claude dans le PATH ; son
   --settings arrive entier par PowerShell 5.1 et n'autorise que la commande Push de run.md. Le kit dit
   comment un agent en attend un autre, wait-suite.sh attend la fin de la suite, et fanout.js s'arrête à sa limite
   de temps. Chaque ligne Fan-out nomme le modèle de ses lecteurs : le kit n'en choisit aucun par défaut. L'attente après une
   coupure dépasse la plus longue suite mesurée, et CLAUDE.md donne la durée mesurée. La CI épingle un Node qui finit
   ses process.exit, et son job s'arrête à une limite de temps. Un CLAUDE_PROJECT_DIR sans
   crochets se rabat sur le sommet git, puis sur « . », et sans garde-fou nulle part tout reste bloqué. On lance
   les commandes telles que Claude Code les lance. */
const path = require('path'), fs = require('fs'), os = require('os'), { spawnSync } = require('child_process');
const ROOT = process.argv[2];
/* Les dossiers temporaires de la suite, retirés quand elle finit, sur une exception aussi. Une fausse suite peut vivre un
   instant après son dernier fichier, et Windows refuse d'effacer ce qu'un processus tient : d'où les reprises. */
const temps = [];
const tempDir = prefix => { const d = fs.mkdtempSync(path.join(os.tmpdir(), prefix)); temps.push(d); return d; };
process.on('exit', () => temps.forEach(d => fs.rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 })));
let fails = 0;
const ok = (cond, msg) => { if (!cond) { console.log('  FAIL: ' + msg); fails++; } };

const settings = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude/settings.json'), 'utf8'));
const hooks = settings.hooks || {};
const entry = (hooks.SessionStart || []).find(e => e.matcher === 'compact|resume');
ok(entry, 'SessionStart a une entrée compact|resume');
const cmd = entry ? entry.hooks[0].command : 'true';

// Sans CLAUDE_PROJECT_DIR (la CI, un autre shell) : le repli sur « . » doit suffire.
const env = Object.assign({}, process.env);
delete env.CLAUDE_PROJECT_DIR;
const r = spawnSync('sh', ['-c', cmd], { cwd: ROOT, env, encoding: 'utf8' });
const out = (r.stdout || '').trim();

console.log('HOOK');
console.log('  status          ' + r.status);
console.log('  output          ' + out.slice(0, 90));
ok(r.status === 0, 'le rappel sort avec 0');
ok(/re-read docs\/agents\/plan-runs\/run-controller\.md/.test(out), 'le rappel nomme run-controller.md');
ok(/status table/.test(out), 'le rappel nomme le tableau d\'état du registre');
ok(/batches table/.test(out), 'le rappel nomme le tableau des lots du registre');
ok(/rulings/.test(out), 'le rappel nomme les décisions du registre');

// Le crochet du transcript : il copie le chemin que Claude Code lui passe, au lieu de le deviner.
const tEntry = (hooks.SessionStart || []).find(e => e.matcher === 'startup|clear');
ok(tEntry && /transcript-path.js/.test(tEntry.hooks[0].command), 'SessionStart a une entrée startup|clear qui nomme transcript-path.js');
const tCmd = tEntry ? tEntry.hooks[0].command : 'true';
const runT = input => spawnSync('sh', ['-c', tCmd], { cwd: ROOT, env, encoding: 'utf8', input });
const t1 = runT(JSON.stringify({ source: 'startup', transcript_path: 'C:/x/projects/p/0000-test.jsonl' }));
const t2 = runT('');
const t3 = runT('not json');
console.log('TRANSCRIPT');
console.log('  status          ' + t1.status);
console.log('  output          ' + (t1.stdout || '').trim().slice(0, 90));
ok(t1.status === 0, 'le crochet du transcript sort avec 0');
ok((t1.stdout || '').includes("This session's transcript: C:/x/projects/p/0000-test.jsonl"), 'le crochet imprime le chemin reçu');
ok(t2.status === 0 && (t2.stdout || '').trim() === '', 'sans stdin : sortie 0 et rien n\'est imprimé');
ok(t3.status === 0 && (t3.stdout || '').trim() === '', 'avec un JSON invalide : sortie 0 et rien n\'est imprimé');

const rc = fs.readFileSync(path.join(ROOT, 'docs/agents/plan-runs/run-controller.md'), 'utf8');
ok(rc.includes("This session's transcript"), 'run-controller.md nomme la ligne du crochet');
ok(!rc.includes('newest `.jsonl`'), 'run-controller.md ne devine plus le transcript par le .jsonl le plus récent');

// Une commande du kit est copiée telle quelle. Un fichier écrit par une chaîne JS aux barres obliques inverses
// non doublées change « \b » en caractère de contrôle et efface les autres : la commande copiée ne marche plus.
const kit = path.join(ROOT, 'docs/agents/plan-runs');
for (const f of fs.readdirSync(kit).filter(f => f.endsWith('.md'))) {
  ok(!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(fs.readFileSync(path.join(kit, f), 'utf8')), f + ' ne contient aucun caractère de contrôle');
}
// Le claude.exe de ~\.local\bin n'existe plus sur ce poste : claude vient de npm, par le PATH.
ok(!rc.includes('.local\\bin') && /^ {4}claude --bg /m.test(rc) && rc.includes("'-Command', 'claude attach <id>'"), 'run-controller.md prend claude dans le PATH, au lancement et dans la fenêtre');

// Les agents tournent en arrière-plan : « au premier plan » ne se suit pas, et « ne termine jamais ton tour » défend
// ce qui les fait attendre. La règle qui a tenu en phase 4a se lit dans le kit, avec son script.
const page = f => fs.readFileSync(path.join(kit, f), 'utf8');
for (const f of fs.readdirSync(kit).filter(f => f.endsWith('.md'))) {
  ok(!/[Dd]ispatch[^.]*\bforeground\b/.test(page(f)), f + ' ne demande aucun agent au premier plan');
  ok(!/never\s+end\s+your\s+turn/.test(page(f)), f + ' ne défend plus de terminer son tour');
}
/* Un TERM ou un INT reçu par fanout.js arrive à l'enfant, et à l'outil que l'enfant attend. Le vrai travail de l'enfant est remplacé par un faux : le parent du
   fichier, tel qu'il est écrit, avec un enfant qui note son numéro, lance un petit processus qu'il attend avec spawnSync (comme le processus de contrainte), et
   dort. Le signal est celui du fichier : « process.emit » appelle ses gestionnaires, car Windows ne laisse envoyer à node aucun signal que le processus puisse
   voir (il le tue d'un coup) : sous Windows ce contrôle montre que le gestionnaire est branché et qu'il tue l'enfant, pas que le signal d'un autre processus l'atteint ;
   ailleurs le même contrôle envoie un vrai TERM. L'enfant et son petit processus doivent être morts, et vite. */
const fanSrc = fs.readFileSync(path.join(ROOT, 'test/tools/fanout.js'), 'utf8');
const fanParent = fanSrc.slice(0, fanSrc.indexOf('const ROOT = path.resolve(process.argv[2]'));
const fanDir = tempDir('fanout-stop-');
const fanFile = path.join(fanDir, 'fanout.js');
fs.writeFileSync(fanFile, fanParent.replace('  return;\n}', "  if (process.env.EMIT_SIG) setTimeout(() => process.emit(process.env.EMIT_SIG), 1500);\n  else if (process.env.PARENT_PID_FILE) fs.writeFileSync(process.env.PARENT_PID_FILE, String(process.pid));\n  return;\n}")
  + "const { spawnSync: sp } = require('child_process');\nfs.writeFileSync(process.env.CHILD_PID_FILE, String(process.pid));\nsp(process.execPath, ['-e', \"require('fs').writeFileSync(process.env.TOOL_PID_FILE, String(process.pid)); setTimeout(() => {}, 8000)\"], { stdio: 'inherit' });\n");
/* sous Linux, un processus tué que son parent n'a pas encore attendu (zombie) répond encore à kill -0 : il est mort pour ce contrôle */
const gone = pid => {
  try { process.kill(pid, 0); } catch (e) { return e.code === 'ESRCH'; }
  try { return /^\d+ \(.*\) Z/.test(fs.readFileSync('/proc/' + pid + '/stat', 'utf8')); } catch (e) { return false; }
};
const fanStop = (how) => {
  const pf = n => path.join(fanDir, how + '.' + n);
  const e = Object.assign({}, env, { FANOUT_LIMIT: '', CHILD_PID_FILE: pf('child'), TOOL_PID_FILE: pf('tool'), PARENT_PID_FILE: pf('parent') });
  if (how === 'emit') e.EMIT_SIG = 'SIGTERM';
  const t0 = Date.now();
  const p = require('child_process').spawn(process.execPath, [fanFile], { env: e, stdio: 'ignore' });
  const done = new Promise(res => p.once('exit', (code, sig) => res({ code, sig })));
  return { p, done, pf, t0 };
};
const fanChecks = async () => {
  const r = fanStop('emit');
  const out = await Promise.race([r.done, new Promise(res => setTimeout(() => res({ code: 'trop long' }), 6000))]);
  const secs = (Date.now() - r.t0) / 1000;
  if (out.code === 'trop long') r.p.kill();
  await new Promise(res => setTimeout(res, 500));
  const pids = ['child', 'tool'].map(n => Number(fs.readFileSync(r.pf(n), 'utf8')));
  ok(out.code === 143 && secs < 6 && pids.every(gone), 'fanout.js : un TERM reçu par le parent arrête l\'enfant et l\'outil qu\'il attend, sans attendre sa fin, et sort en 143 : ' + JSON.stringify(out) + ' ' + secs + ' s, morts ' + pids.map(gone));
  if (process.platform !== 'win32') {
    const t = fanStop('real');
    /* le TERM part quand l'enfant et l'outil ont écrit leur numéro (jusqu'à dix secondes), non après un délai fixe : une machine chargée ne rend pas le contrôle instable */
    for (let i = 0; i < 100 && !['child', 'tool'].every(n => fs.existsSync(t.pf(n)) && fs.readFileSync(t.pf(n), 'utf8') !== ''); i++) await new Promise(res => setTimeout(res, 100));
    t.p.kill('SIGTERM');
    const o2 = await Promise.race([t.done, new Promise(res => setTimeout(() => res({ code: 'trop long' }), 6000))]);
    if (o2.code === 'trop long') t.p.kill('SIGKILL');
    await new Promise(res => setTimeout(res, 500));
    const p2 = ['child', 'tool'].map(n => Number(fs.readFileSync(t.pf(n), 'utf8')));
    ok(o2.code === 143 && p2.every(gone), 'fanout.js : un vrai TERM arrête de même l\'enfant et son outil : ' + JSON.stringify(o2) + ' morts ' + p2.map(gone));
  } else console.log('  (sous Windows, le vrai TERM de fanout.js n\'est pas essayé : node y est tué d\'un coup)');
};
for (const f of ['task-controller.md', 'batch-controller.md', 'closing-review.md']) {
  ok(/end your turn: that is how you wait/.test(page(f).replace(/\s+/g, ' ')), f + ' dit comment attendre un agent');
}
ok(/wait-suite\.sh "<WS>\/tmp\/suite\.txt"[\s\S]{0,40}`run_in_background`/.test(page('task-controller.md')), 'task-controller.md nomme wait-suite.sh et run_in_background');
ok(/same controller/.test(page('run-controller.md')) && /same controller/.test(page('one-session.md')), 'un contrôleur rendu avant son agent reprend, il n\'a pas échoué');
// Ce que le contrôleur fait de chaque réveil : la ligne du vérificateur seule est un résultat ; STALE veut dire une suite
// coupée, donc un vérificateur neuf (décision du 2026-11-01, en phase 4a), et une seconde fois une question.
const oneLine = f => page(f).replace(/\s+/g, ' ');
const tc = oneLine('task-controller.md');
ok(/Only a line starting `VERIFIER:` is the verifier's result/.test(tc), 'task-controller.md dit ce qu\'est un résultat');
ok(/send it on with `SendMessage`/.test(tc), 'task-controller.md dit quoi faire d\'un vérificateur arrêté sans sa ligne');
ok(/`no suite runs`: [^.]*dispatch a new verifier with a new wait/.test(tc), 'task-controller.md relance un vérificateur après STALE');
ok(/A second cut-off on the same commit: return `needs ruling`/.test(tc), 'task-controller.md s\'arrête à la seconde suite coupée');
ok(/`a suite still runs`: [^.]*`needs ruling`/.test(tc), 'task-controller.md ne lance pas de seconde suite à côté d\'une suite qui tourne');
ok(/`VERIFIER: fail — suite cut off`/.test(tc) && /`VERIFIER: fail — suite cut off`/.test(oneLine('verifier.md')), 'une suite coupée n\'est pas un échec du code, pour le vérificateur comme pour son contrôleur');
ok(/suite\.txt\.pid/.test(oneLine('verifier.md')), 'verifier.md écrit le pid de sa suite, que wait-suite.sh lit');
ok(/`ToolSearch`/.test(tc), 'task-controller.md dit que TaskStop et SendMessage se chargent d\'abord');
ok(/`<WS>` out[^.]*absolute path/.test(oneLine('closing-review.md')) && /`<WS>` out[^.]*absolute path/.test(oneLine('batch-controller.md')) && /`<WS>` out[^.]*absolute path/.test(oneLine('run-controller.md')), 'chaque page qui envoie un agent écrit <WS> en chemin absolu');
ok(!/has no `exit=` line/.test(tc), 'task-controller.md dit STALE comme le script le calcule');
ok(/left over/.test(tc), 'task-controller.md dit quoi faire d\'une attente restée après la ligne du vérificateur');
ok(/`<WS>` out[^.]*absolute path/.test(tc), 'task-controller.md écrit <WS> en chemin absolu dans chaque envoi');
ok(/UNFINISHED: /.test(tc) && /`UNFINISHED:`/.test(oneLine('run-controller.md')), 'un retour forcé se reconnaît à sa ligne UNFINISHED');
ok(/forced hand-back/.test(oneLine('batch-controller.md')) && /forced hand-back/.test(oneLine('one-session.md')), 'un lot rendu de force se reconnaît à sa raison');
// Le modèle des lecteurs : chaque ligne Fan-out le nomme, et le kit n'en a aucun par défaut. En plan 4d, la ligne de la
// tâche open n'en nommait aucun, et ses lecteurs sont partis sur opus, le défaut d'alors, sans que la ligne le dise.
const fanTpl = (page('run-controller.md').match(/^ {4}Fan-out: .*$/m) || [''])[0];
ok(/ — reader model: <opus \| sonnet>$/.test(fanTpl), 'la ligne Fan-out de run.md nomme le modèle des lecteurs');
ok(/names none is not ready to run/.test(oneLine('run-controller.md')), 'la mise en place s\'arrête sur une tâche fan-out sans modèle de lecteurs');
ok(/^ {4}Reader model: <the model the task's `Fan-out:` line names>\.$/m.test(page('one-session.md')), 'one-session.md envoie toujours le modèle des lecteurs');
ok(/names no `reader model` is not started/.test(oneLine('one-session.md')), 'one-session.md ne lance pas une tâche fan-out sans modèle de lecteurs');
ok(/\| Reader \| the model your dispatch's `Reader model:` line names \|/.test(page('batch-controller.md')) && /No `Reader model:` line in your dispatch: return `failed — no reader model`/.test(oneLine('batch-controller.md')), 'batch-controller.md n\'a pas de modèle de lecteurs par défaut');
ok(/^ {4}Reader model: opus \| sonnet$/m.test(page('design-sitting.md')) && /copies its Kind, Drafting after, Split, Check, Merged by and Reader model/.test(oneLine('design-sitting.md')), 'la forme fan-out porte le modèle des lecteurs, que la ligne Fan-out copie');
ok(/Write no `VERIFIER:` line before step 4/.test(oneLine('verifier.md')), 'verifier.md n\'écrit sa ligne qu\'à la fin');
// Le vérificateur laisse son retour dans un fichier avant de le rendre, et son contrôleur le lit là quand le retour n'a
// pas sa ligne : en plan 4b, trois vérificateurs sur dix ont rendu la main sans elle, et leurs contrôleurs ont lu tmp/suite.txt.
ok(/with the one line `verifying <commit>`/.test(oneLine('verifier.md')) && /goes first to `<WS>\/tmp\/verifier\.txt`[^.]*`verified <commit>`/.test(oneLine('verifier.md')), 'verifier.md ouvre tmp/verifier.txt sur « verifying », puis y écrit son retour sous le commit vérifié');
ok(/stopped without that line, read `<WS>\/tmp\/verifier\.txt`[^.]*\. When its first line is `verified <the commit you gave it>`/.test(tc), 'task-controller.md lit tmp/verifier.txt quand le retour n\'a pas sa ligne, et vérifie le commit');
ok(/`DÉLAI DÉPASSÉ`[^.]*dispatch a new `start` and a new wait, once/.test(tc), 'task-controller.md relance un start et une attente, une fois, quand fanout.js a passé sa limite de temps');
ok(/Search the file for `FAIL` and for `DÉLAI DÉPASSÉ`/.test(oneLine('verifier.md')), 'verifier.md relève la ligne DÉLAI DÉPASSÉ, que FAIL ne trouve pas');
// La limite de temps de test/tools/fanout.js : relancé sous un délai d'un millième de seconde, il imprime sa ligne et sort en 1.
const cut = spawnSync(process.execPath, [path.join(ROOT, 'test/tools/fanout.js'), ROOT], { encoding: 'utf8', env: Object.assign({}, env, { FANOUT_LIMIT: '0.001' }) });
ok(cut.status === 1 && /^DÉLAI DÉPASSÉ : test\/tools\/fanout\.js n'a pas fini en 0\.001 s ; à relancer$/m.test(cut.stdout), 'fanout.js coupe son passage à sa limite de temps et le dit');
for (const f of ['task-controller.md', 'batch-controller.md', 'closing-review.md']) {
  ok(/naming what you wait for, never in your return's form/.test(oneLine(f)), f + ' dit avec quoi terminer son tour');
}
// #188 (D68) : depuis Claude Code 2.1.271, un agent qu'un contrôleur a envoyé rend la main quand il termine son tour, et la
// commande qu'il a lancée s'arrête avec lui. Le vérificateur ne lance donc rien et n'attend rien : il est envoyé deux fois,
// start puis read, et le contrôleur de tâche lance verify.sh et wait-suite.sh lui-même, entre les deux.
const vl = oneLine('verifier.md'), rcl = oneLine('run-controller.md');
ok(tc.includes('start: steps 1 to 3 of verifier.md for <commit>; write <WS>/tmp/verify.sh, do not run it; write ready <commit> to <WS>/tmp/verifier.txt and return that line. Run file: <WS>/run.md.'), 'task-controller.md envoie la ligne start, mot pour mot');
ok(tc.includes('read: step 4 of verifier.md on the finished <WS>/tmp/suite.txt, for <commit>. Run file: <WS>/run.md.'), 'task-controller.md envoie la ligne read, mot pour mot');
ok(/On `ready <commit>`, run `sh "<WS>\/tmp\/verify\.sh"` with `run_in_background`, then `sh docs\/agents\/plan-runs\/wait-suite\.sh "<WS>\/tmp\/suite\.txt"` with `run_in_background`, and end your turn/.test(tc), 'task-controller.md lance verify.sh puis wait-suite.sh en arrière-plan, et termine son tour');
ok(/Run both from the worktree\./.test(tc) && /dispatch a fresh `read`/.test(tc), "task-controller.md lance les deux depuis l'arbre de travail, puis envoie un read neuf");
ok(/`ready <commit>` is the answer to `start`, never a verdict/.test(tc) && /first line is `ready <the commit you gave it>`/.test(tc), 'task-controller.md ne prend pas ready pour un verdict, et le relit dans verifier.txt');
ok(/the one wait past the ten minutes a foreground command may run/.test(tc), "task-controller.md dit que la suite est la seule attente au-delà des dix minutes d'une commande au premier plan");
ok(/You never run the suite/.test(vl) && /You never wait for anything/.test(vl) && /#188/.test(vl), "verifier.md ne lance pas la suite, n'attend rien, et dit pourquoi");
ok(/Your dispatch begins with `start:` or `read:`/.test(vl), 'verifier.md dit que son envoi commence par start: ou read:');
ok(/Do not run it\. Write `ready <commit>` to `<WS>\/tmp\/verifier\.txt` over the `verifying` line and return that one line/.test(vl), "verifier.md n'exécute pas verify.sh, écrit ready <commit> dans verifier.txt et rend cette ligne");
ok(vl.includes('[ "<WS>/tmp/suite.txt" -nt "<WS>/tmp/verify.sh" ]') && /no suite ran since this `start`[^.]*`VERIFIER: fail — suite cut off`/.test(vl), 'verifier.md ne lit que la suite écrite depuis son start');
ok(!/run_in_background/.test(vl), 'verifier.md ne lance rien en arrière-plan');
const tenMin = "Run only foreground commands that end within ten minutes, one test file at a time; the whole suite is the verifier's `verify.sh`, started by the task controller.";
ok(oneLine('run-notes.md').includes(tenMin) && oneLine('reviewer.md').includes(tenMin), 'run-notes.md et reviewer.md ne laissent lancer que des commandes de dix minutes au plus');
ok(rcl.includes("A follow-up task's brief is written by an agent on `sonnet`. The closing review stays on `opus`; a brief that needs design goes to a design sitting (`design-sitting.md`)."), "run-controller.md fait écrire le brief d'une tâche de suite par sonnet (#183, D69)");
ok(/a suite its task controller started/.test(rcl) && !/its verifier started/.test(rcl), "run-controller.md dit que la suite d'une séance fermée est celle de son contrôleur de tâche");
ok(/Step 4 starts once all of them have returned/.test(oneLine('closing-review.md')), 'closing-review.md attend tous ses relecteurs');
ok(/^\*\.sh text eol=lf$/m.test(fs.readFileSync(path.join(ROOT, '.gitattributes'), 'utf8')), '.gitattributes garde les scripts en LF');

// La commande Push de run.md part sans le classifieur du mode auto, qui a refusé deux poussées en plan 4c : le
// lancement d'une séance l'autorise, elle seule, dans --settings, que la session garde quand le superviseur la
// redémarre. PowerShell 5.1 passe ce JSON au programme à sa façon : on refait son passage, calé sur des cas mesurés.
function ps51Argv(args) {
  // PowerShell 5.1 n'entoure un argument de guillemets que s'il y trouve un blanc après un nombre pair de « " »,
  // échappés compris. Le programme relit la ligne selon les règles de Microsoft C : \" est littéral, " bascule.
  const line = args.map(a => {
    let n = 0;
    for (const c of a) { if (c === '"') n++; else if (/\s/.test(c) && n % 2 === 0) return '"' + a + '"'; }
    return a;
  }).join(' ');
  const out = [];
  let cur = '', inArg = false, inQ = false;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '\\') {
      let k = 0;
      while (line[i] === '\\') { k++; i++; }
      if (line[i] === '"') { cur += '\\'.repeat(k >> 1); if (k % 2) cur += '"'; else inQ = !inQ; } else { cur += '\\'.repeat(k); i--; }
      inArg = true;
    } else if (line[i] === '"') { inQ = !inQ; inArg = true; }
    else if (/\s/.test(line[i]) && !inQ) { if (inArg) out.push(cur); cur = ''; inArg = false; }
    else { cur += line[i]; inArg = true; }
  }
  if (inArg) out.push(cur);
  return out;
}
const passed = s => JSON.stringify(ps51Argv([s]));
ok(ps51Argv([String.raw`{\"env\":{\"CLAUDE_CODE_AUTO_COMPACT_WINDOW\":\"200000\"},\"permissions\":{\"allow\":[\"Bash(git push origin HEAD:phase-test)\",\"PowerShell(git push origin HEAD:phase-test)\"]}}`]).length === 7, 'PowerShell 5.1 (mesuré) : un JSON échappé dont seules les chaînes ont des blancs arrive en sept morceaux');
ok(passed('{"permissions":{"allow":["Bash(git push origin HEAD:phase-test)"]}}') === JSON.stringify(['{permissions:{allow:[Bash(git push origin HEAD:phase-test)]}}']), 'PowerShell 5.1 (mesuré) : des guillemets non échappés se perdent');
ok(passed(String.raw`{\"env\": {\"CLAUDE_CODE_AUTO_COMPACT_WINDOW\":\"200000\"}, \"permissions\": {\"allow\":[\"Bash(git push origin HEAD:phase-test)\",\"PowerShell(git push origin HEAD:phase-test)\"]}}`) === JSON.stringify(['{"env": {"CLAUDE_CODE_AUTO_COMPACT_WINDOW":"200000"}, "permissions": {"allow":["Bash(git push origin HEAD:phase-test)","PowerShell(git push origin HEAD:phase-test)"]}}']), 'PowerShell 5.1 (mesuré) : un blanc après un nombre pair de guillemets fait passer le JSON entier');
// claude est claude.ps1 de npm (mesuré) : PowerShell garde pour lui un « -- » nu passé à un script ; « '--' » passe.
const psWords = s => (s.match(/'(?:[^']|'')*'|"[^"]*"|[^\s'"]+/g) || []).filter(w => w !== '--').map(w => w[0] === "'" ? w.slice(1, -1).replace(/''/g, "'") : w[0] === '"' ? w.slice(1, -1) : w);
const viaShim = s => JSON.stringify(ps51Argv(psWords(s).slice(1)));
ok(viaShim(String.raw`claude --model opus --settings '{\"env\": {}}' -- "-x prompt"`) === JSON.stringify(['--model', 'opus', '--settings', '{"env": {}}', '-x prompt']), 'PowerShell 5.1 (mesuré) : claude.ps1 ne passe pas un « -- » nu');
ok(viaShim(String.raw`claude --model opus --settings '{\"env\": {}}' '--' "-x prompt"`) === JSON.stringify(['--model', 'opus', '--settings', '{"env": {}}', '--', '-x prompt']), 'PowerShell 5.1 (mesuré) : claude.ps1 passe « \'--\' »');
const launchArgv = ps51Argv(psWords((rc.match(/^ {4}claude --bg .*$/m) || [''])[0]).slice(1));
ok(launchArgv.length > 2 && launchArgv[launchArgv.length - 2] === '--' && launchArgv[launchArgv.length - 1] === '<prompt>', 'le lancement passe « -- » à claude, juste avant la consigne');
ok(/^ {4}claude --bg .* '--' '<prompt>'$/m.test(rc), 'la consigne du lancement est entre apostrophes : PowerShell ne touche ni à « $ » ni aux accents graves');
const atSettings = launchArgv.indexOf('--settings');
let launchSettings = null;
try { launchSettings = JSON.parse(launchArgv[atSettings + 1]); } catch (e) { launchSettings = null; }
ok(atSettings > 0 && launchArgv.lastIndexOf('--settings') === atSettings && launchSettings, 'le --settings du lancement arrive en un seul JSON, tel que PowerShell 5.1 le passe');
ok(launchSettings && Object.keys(launchSettings).join() === 'permissions', 'le --settings du lancement ne porte que les permissions : la fenêtre de compaction vient des réglages de l\'utilisateur, qu\'une variable d\'environnement passée ici écraserait');
const runPush = (rc.match(/^\s*Push: (git push origin HEAD:<branch>)\s/m) || [])[1];
ok(runPush && launchSettings && JSON.stringify(launchSettings.permissions) === JSON.stringify({ allow: ['Bash(' + runPush + ')', 'PowerShell(' + runPush + ')'] }), 'le lancement autorise la commande Push de run.md, elle seule, pour Bash et PowerShell');
ok(!launchArgv.some(a => /^--(permission-mode|dangerously-skip-permissions|allow-dangerously-skip-permissions|allowedTools|allowed-tools|disallowedTools)$/.test(a)), 'le lancement ne change ni le mode ni d\'autres règles');
ok(/run `run\.md`'s push command, from the worktree, alone and word for word: no `cd` before it, no pipe or redirection after it/.test(tc) && /If it is refused anyway, return `needs ruling` with the refusal line/.test(tc) && /so the classifier judges it; if it refuses, return `needs ruling` the\s+same way/.test(tc), 'task-controller.md lance la commande Push seule et telle quelle, et va en question si elle est refusée, en relecture de repli aussi');

// wait-suite.sh : une suite finie après son lancement rend FINISHED ; le `exit=` de la suite d'avant ne compte pas.
const waitSuite = path.join(kit, 'wait-suite.sh').replace(/\\/g, '/');
const waitDir = tempDir('wait-suite-');
const suiteFile = path.join(waitDir, 'suite.txt').replace(/\\/g, '/');
const waitFor = script => (spawnSync('sh', ['-c', script], { cwd: ROOT, env, encoding: 'utf8', timeout: 60000 }).stdout || '').trim();
fs.writeFileSync(suiteFile, 'exit=0\n');
ok(/^STALE: /.test(waitFor(`sh "${waitSuite}" "${suiteFile}" 0 1`)), 'wait-suite.sh ne prend pas le exit= de la suite d\'avant');
// STALE dit si la suite tourne encore : une seconde suite à côté mêlerait le fichier et les sorties du build.
ok(/no suite runs$/.test(waitFor(`sh "${waitSuite}" "${suiteFile}" 0 1`)), 'wait-suite.sh dit qu\'aucune suite ne tourne');
ok(waitFor(`sh "${waitSuite}" --running "${suiteFile}"`) === 'no suite runs', 'wait-suite.sh --running sans pid : aucune suite');
const standIn = path.join(waitDir, 'run-all.sh').replace(/\\/g, '/');
// Une fausse suite finit quand le test le lui dit (au plus une minute), pas après un temps deviné : sur une machine
// chargée, un `sleep` court finirait avant le contrôle, et le contrôle dirait qu'aucune suite ne tourne.
const fakeSuite = dir => `for i in $(seq 60); do [ -f "${dir}/stop" ] && break; sleep 1; done\n`;
fs.writeFileSync(standIn, fakeSuite(waitDir));
ok(/^a suite still runs\nSTALE: .*a suite still runs$/.test(waitFor(`sh "${standIn}" >/dev/null 2>&1 & echo $! > "${suiteFile}.pid"; sh "${waitSuite}" --running "${suiteFile}"; sh "${waitSuite}" "${suiteFile}" 0 1; touch "${waitDir}/stop"; wait`)), 'wait-suite.sh dit qu\'une suite tourne encore, avec --running comme après STALE');
// Le numéro seul ne suffit pas : après un redémarrage, un autre programme peut le porter.
ok(waitFor(`sleep 60 >/dev/null 2>&1 & P=$!; echo $P > "${suiteFile}.pid"; sh "${waitSuite}" --running "${suiteFile}"; kill $P`) === 'no suite runs', 'wait-suite.sh ne prend pas un autre programme, au même numéro, pour la suite');
ok(waitFor(`sh "${waitSuite}" --running`).indexOf('usage') === 0, 'wait-suite.sh --running sans fichier dit son usage');
fs.rmSync(suiteFile + '.pid');
fs.writeFileSync(suiteFile, 'FAIL: la suite d\'avant\nexit=1\n');
ok(waitFor(`(sleep 2; echo exit=0 >> "${suiteFile}") & sh "${waitSuite}" "${suiteFile}" 0 900`) === 'FINISHED', 'wait-suite.sh rend FINISHED quand la suite finit');
ok(waitFor(`sh "${waitSuite}"`).indexOf('usage') === 0, 'wait-suite.sh sans fichier dit son usage au lieu d\'attendre');

const ver = fs.readFileSync(path.join(ROOT, 'docs/agents/plan-runs/verifier.md'), 'utf8');
const iCo = ver.indexOf('git checkout -- index.html artifact.html'), iSt = ver.indexOf('`git status --short`');
ok(iCo >= 0 && iSt >= 0 && iCo < iSt, 'verifier.md remet index.html et artifact.html avant la vérification de l\'arbre entier');

// verify.sh tel que verifier.md l'écrit, sur une fausse suite. Arrêter le shell d'un agent n'arrête pas sa suite (mesuré
// le 2026-11-02) : le pid laissé doit rester celui de la suite une fois ce shell tué, ou une seconde suite part à côté.
const verifyBlock = (ver.match(/Write `<WS>\/tmp\/verify\.sh` with the Write tool:\s*\n([\s\S]*?)\n\s*\n\s*Do not run it/) || [])[1] || '';
ok(verifyBlock.includes('exec sh test/run-all.sh'), 'verifier.md écrit un verify.sh qui lance la suite');
const verifyDir = tempDir('verify-sh-').replace(/\\/g, '/');
fs.mkdirSync(path.join(verifyDir, 'tmp'));
fs.mkdirSync(path.join(verifyDir, 'test'));
fs.writeFileSync(path.join(verifyDir, 'tmp/verify.sh'), verifyBlock.replace(/^\s+/gm, '').split('<WS>').join(verifyDir) + '\n');
const inVerifyDir = script => waitFor(`cd "${verifyDir}" && git init -q && ${script}`);
fs.writeFileSync(path.join(verifyDir, 'test/run-all.sh'), `echo $$ > "${verifyDir}/own.pid"\n${fakeSuite(verifyDir)}touch "${verifyDir}/ended"\nexit 3\n`);
const untilFile = file => `i=0; while [ ! -f "${file}" ] && [ $i -lt 30 ]; do sleep 1; i=$((i+1)); done`;
ok(/a suite still runs$/.test(inVerifyDir(`{ sh tmp/verify.sh & V=$!; ${untilFile(`${verifyDir}/own.pid`)}; kill -9 $V; sh "${path.resolve(waitSuite).replace(/\\/g, '/')}" "${verifyDir}/tmp/suite.txt" 0 1; cp tmp/suite.txt.pid left.pid; touch stop; ${untilFile(`${verifyDir}/ended`)}; }`)), 'le pid de verify.sh reste celui de la suite une fois son shell tué');
ok(fs.readFileSync(path.join(verifyDir, 'left.pid'), 'utf8').trim() === fs.readFileSync(path.join(verifyDir, 'own.pid'), 'utf8').trim(), 'le pid de verify.sh est celui de la suite elle-même, pas du shell qui la lance');
// Une garde, pas une preuve : le code de sortie passait déjà ; il doit survivre à la forme que prend le lancement.
fs.writeFileSync(path.join(verifyDir, 'test/run-all.sh'), 'exit 3\n');
inVerifyDir('sh tmp/verify.sh');
ok(/^exit=3$/m.test(fs.readFileSync(path.join(verifyDir, 'tmp/suite.txt'), 'utf8')), 'verify.sh écrit le code de sortie de la suite');
ok(!fs.existsSync(path.join(verifyDir, 'tmp/suite.txt.pid')), 'verify.sh retire son pid quand la suite finit : un numéro réutilisé ne se prend pas pour elle');
ok(waitFor(`cd "${verifyDir}" && [ tmp/suite.txt -nt tmp/verify.sh ] && echo newer`) === 'newer', 'la suite de verify.sh est plus récente que verify.sh : la garde -nt de verifier.md la reconnaît');

// La suite ne part qu'à un endroit, et il regarde d'abord : c'est ce qui couvre une suite orpheline, après une coupure.
const verLine = ver.replace(/\s+/g, ' ');
ok(/wait-suite\.sh --running "<WS>\/tmp\/suite\.txt"/.test(verLine) && verLine.indexOf('--running') < verLine.indexOf('git update-index'), 'verifier.md regarde si une suite tourne avant de toucher à l\'arbre');
ok(/`VERIFIER: fail — a suite still runs`/.test(verLine) && /`VERIFIER: fail — a suite still runs`: return `needs ruling` with the line, and start no `verify.sh`/.test(tc), 'une suite qui tourne déjà va en question, pas en seconde suite');
ok(/No `exit=` line, `exit=0` without that line[^.]*, or `exit=129`, `130`, `137` or `143`[^.]*commit\. Run step 1's `--running` check/.test(verLine), 'une suite qu\'on a tuée n\'est pas un échec du code, et le vérificateur regarde si elle tourne encore');
// Tuée depuis Windows (taskkill /F, mesuré le 2026-11-02), une suite rend exit=0 sans sa dernière ligne : exit=0 seul serait un faux succès.
const lastEcho = fs.readFileSync(path.join(ROOT, 'test/run-all.sh'), 'utf8').trim().split('\n').pop().replace(/^echo "|"$/g, '');
ok(verLine.indexOf('Pass: `exit=0`, the line `' + lastEcho + '` just above it') >= 0, 'verifier.md ne compte un succès qu\'avec la dernière ligne de run-all.sh');
// Un test qui plante (134, 139) arrête la suite aussi, mais c'est un résultat : `suite cut off` la relancerait sans rien corriger.
ok(!/above 128/.test(verLine), 'verifier.md ne prend pas le plantage d\'un test pour une coupure');
ok(!/kill -0/.test(verLine), 'verifier.md n\'a qu\'une façon de regarder, utilisable depuis PowerShell');
ok(/both count as a cut-off/.test(tc), 'STALE et suite cut off comptent tous deux pour une coupure');
ok(/`<WS>` out[^.]*absolute path/.test(oneLine('one-session.md')), 'one-session.md écrit <WS> en chemin absolu dans ses envois');
ok(/`UNFINISHED:`/.test(oneLine('closing-review.md')) && /UNFINISHED: /.test(oneLine('closing-review.md')), 'la revue de clôture dit un retour forcé par sa ligne UNFINISHED');

// run-all.sh lance plusieurs suites à la fois : une seule qui échoue fait échouer le tout, nommée, sans la dernière ligne ;
// et chaque suite de la liste tourne une fois. De fausses suites, qui disent leurs arguments, tiennent la place des vraies.
const runAll = fs.readFileSync(path.join(ROOT, 'test/run-all.sh'), 'utf8');
const listDir = tempDir('run-all-').split(path.sep).join('/');
const inList = script => spawnSync('sh', ['-c', `cd "${listDir}" && ${script}`], { env: Object.assign({}, env, { CI: '', TMPDIR: listDir + '/tmp' }), encoding: 'utf8', timeout: 120000 });
new Set(runAll.match(/\btest\/[\w/-]+\.js\b/g)).forEach(f => {
  fs.mkdirSync(path.join(listDir, path.dirname(f)), { recursive: true });
  fs.writeFileSync(path.join(listDir, f), "const fs = require('fs'), me = 'busy/' + process.pid; fs.writeFileSync(me, ''); const t = Date.now(); let n = 0; while (Date.now() - t < 800) n = Math.max(n, fs.readdirSync('busy').length); fs.unlinkSync(me); console.log('beside ' + n); console.log('ran ' + require('path').basename(process.argv[1]) + ' ' + process.argv.slice(2).join(' ')); process.exit(process.argv.indexOf(process.env.BREAK) < 0 ? 0 : 3);\n");
});
fs.mkdirSync(path.join(listDir, 'tmp'));
fs.mkdirSync(path.join(listDir, 'busy'));
fs.writeFileSync(path.join(listDir, 'test/run-all.sh'), runAll);
fs.writeFileSync(path.join(listDir, 'build.sh'), 'echo built\n');
fs.writeFileSync(path.join(listDir, '.gitignore'), 'tmp/\n');
inList('git init -q');
const allRan = inList('JOBS=99 sh test/run-all.sh'), oneBroke = inList('BREAK=SAF JOBS=3 sh test/run-all.sh');
const devices = (runAll.match(/^\s*for c in (.*); do/m)[1].match(/"[^"]*"/g) || []).length;   // les appareils de la boucle, comptés sur sa ligne
const listed = runAll.split('\n').filter(l => /^\s*t node test\//.test(l)).length - 1 + devices;
const ran = (allRan.stdout.match(/^ran .*$/gm) || []);
ok(allRan.status === 0 && allRan.stdout.trim().split('\n').pop() === 'TOUTE LA SUITE EST PASSÉE', 'run-all.sh : toutes les suites passent, et la dernière ligne le dit');
const beside = r => Math.max(...(r.stdout.match(/^beside \d+$/gm) || ['0']).map(l => Number(l.replace(/\D/g, ''))));
ok(beside(allRan) > 3 && beside(allRan) <= 8 && beside(oneBroke) > 1 && beside(oneBroke) <= 3, 'run-all.sh en lance plusieurs à la fois, JOBS et huit au plus : ' + beside(allRan) + ' et ' + beside(oneBroke));
ok(/(lang|smoke|fanout|pace|journey)[.]js/.test((oneBroke.stdout.match(/^ok .*$/m) || [''])[0]), 'run-all.sh commence par les plus longues');
ok(ran.length === listed && new Set(ran).size === listed, 'run-all.sh lance chaque suite de sa liste une fois : ' + ran.length + ' pour ' + listed);
ok(oneBroke.status === 1 && /^FAIL: node test\/journey\.js \. nl-BE SAF$/m.test(oneBroke.stdout) && !/TOUTE LA SUITE/.test(oneBroke.stdout) && oneBroke.stdout.split('ran ').length - 1 === listed,
  'run-all.sh : une seule suite qui échoue est nommée, le code est 1, et les autres vont à leur fin');
// Une suite longue garde sa sortie jusqu'à sa fin : run-all.sh dit entre-temps que les suites avancent, tant que l'une écrit
// (lang.js, 6 s), et se tait quand celle qui reste n'écrit plus (smoke.js, 14 s) : wait-suite.sh prend ce silence pour une panne.
fs.readdirSync(path.join(listDir, 'test')).filter(n => /\.js$/.test(n)).forEach(n => fs.writeFileSync(path.join(listDir, 'test', n),
  n === 'lang.js' ? "let n = 0; const i = setInterval(() => { console.log('x'); if (++n > 11) clearInterval(i); }, 500);\n" : n === 'smoke.js' ? 'setTimeout(() => {}, 14000);\n' : '\n'));
fs.readdirSync(path.join(listDir, 'test/tools')).forEach(n => fs.writeFileSync(path.join(listDir, 'test/tools', n), '\n'));
const slow = inList('BEAT=1 JOBS=8 sh test/run-all.sh').stdout.split('\n'), at = re => slow.findIndex(l => re.test(l));
const alive = (from, to) => slow.slice(from, to).filter(l => /^… les suites avancent/.test(l)).length, langEnd = at(/^ok .*lang\.js/), smokeEnd = at(/^ok .*smoke\.js/);
ok(alive(0, langEnd) >= 2, 'run-all.sh dit que les suites avancent pendant qu\'une seule écrit encore : ' + alive(0, langEnd) + ' ligne(s)');
ok(langEnd >= 0 && smokeEnd > langEnd && alive(langEnd, smokeEnd) <= 3, 'run-all.sh se tait quand la suite qui reste n\'écrit plus : ' + alive(langEnd, smokeEnd) + ' ligne(s) en huit secondes');
ok(fs.readdirSync(path.join(listDir, 'tmp')).length === 0, 'run-all.sh retire son dossier temporaire, qu\'il passe ou qu\'il échoue');
// Un shell tué par SIGKILL ne passe pas par son trap : la boucle des lignes « avancent » doit alors finir seule, sinon elle tient la sortie
// de la CI ou de l'agent ouverte sans fin. Une suite de quatre secondes garde la sortie un moment après la mort du shell ; la boucle, un BEAT
// d'une seconde plus tard, doit voir que son shell n'est plus là. spawnSync rend la main quand la sortie est fermée : un délai dépassé la dit tenue.
fs.writeFileSync(path.join(listDir, 'test', 'lang.js'), '\n');
fs.writeFileSync(path.join(listDir, 'test', 'smoke.js'), 'setTimeout(() => {}, 4000);\n');
const killed = Date.now(), orphan = spawnSync('sh', ['-c', `cd "${listDir}" && { BEAT=1 JOBS=8 sh test/run-all.sh & P=$!; sleep 1; kill -9 $P; wait $P; }`], { env: Object.assign({}, env, { CI: '', TMPDIR: listDir + '/tmp' }), encoding: 'utf8', timeout: 25000, killSignal: 'SIGKILL' });
ok(!orphan.error && Date.now() - killed < 20000, 'run-all.sh : un shell tué (SIGKILL) ne laisse pas la boucle des lignes tenir la sortie ouverte : ' + (orphan.error ? orphan.error.code : Math.round((Date.now() - killed) / 1000) + ' s'));

// Un TERM envoyé au seul shell de run-all.sh (pas à son groupe) l'arrête aussitôt, suites comprises : « wait » est interrompu par le signal,
// alors qu'une commande au premier plan le ferait attendre la fin des suites. run-all.sh n'a ni groupe de processus ni contrôle des tâches (dash sans terminal,
// la CI, n'en a pas, et sous Git Bash tuer un groupe n'est pas atomique) : il arrête chaque suite par son numéro. Un faux « node » note qu'il a commencé, dort
// six secondes, puis laisse une trace ; un TERM le fait sortir aussitôt, sans trace, comme le vrai node. Le TERM part quand les huit suites tournent (xargs
// n'en lance pas d'autre avant six secondes), du shell lui-même (un TERM venu de node ne passerait pas par le trap sous Windows). Après le TERM : le code 130,
// moins de trois secondes, aucune trace laissée par une suite, et le dossier temporaire retiré.
const termCheck = (shell, twice) => {
const termDir = tempDir('run-all-term-').split(path.sep).join('/');
['bin', 'surv', 'began', 'tmp', 'test'].forEach(d => fs.mkdirSync(path.join(termDir, d)));
/* avec « twice », chaque fausse suite met une seconde à céder au TERM : l'arrêt dure assez pour qu'un second TERM le surprenne, et le délai permis passe de 3 à 8 s (mesuré : 3 à 4 s sur ce bureau) */
/* le faux node doit être exécutable (sous Linux, un fichier sans le bit x est sauté par PATH et le vrai node tourne : code 1 aussitôt), et son trap est posé avant la trace « began » : un TERM qui arrive entre les deux le tuerait sans trap */
const fakeNode = path.join(termDir, 'bin/node');
fs.writeFileSync(fakeNode, '#!/bin/sh\ntrap \'' + (twice ? 'sleep 1; ' : '') + 'kill $p; exit 143\' TERM\n: > "$SURV/../began/$$"\nsleep 6 &\np=$!\nwait $p\n: > "$SURV/$$"\n', { mode: 0o755 });
fs.chmodSync(fakeNode, 0o755);
fs.writeFileSync(path.join(termDir, 'build.sh'), 'echo built\n');
fs.writeFileSync(path.join(termDir, 'test/run-all.sh'), runAll);
const termed = spawnSync('sh', ['-c', `cd "${termDir}" && { PATH="$(cd bin && pwd):$PATH" SURV="${termDir}/surv" TMPDIR="${termDir}/tmp" JOBS=8 ${shell} test/run-all.sh > out.txt 2>&1 & P=$!; for i in $(seq 30); do [ $(ls began | wc -l) -ge 8 ] && break; sleep 1; done; t=$(date +%s); kill -TERM $P; ${twice ? 'sleep 0.3; kill -TERM $P; kill -INT $P;' : ''} wait $P; echo "code=$? secs=$(( $(date +%s) - t ))"; sleep 8; echo "began=$(ls began | wc -l) left=$(ls surv | wc -l)"; }`],
  { env: Object.assign({}, env, { CI: '' }), encoding: 'utf8', timeout: 90000 });
const termOut = termed.stdout || '', termSecs = Number((termOut.match(/secs=(\d+)/) || [])[1]);
ok(/code=130\b/.test(termOut) && termSecs <= (twice ? 8 : 3) && /began=8 left=0\b/.test(termOut) && fs.readdirSync(path.join(termDir, 'tmp')).length === 0,
  (/began=0\b/.test(termOut) ? 'le faux node n\'a jamais tourné (non exécutable, ou hors de PATH ?) : ' : '') + shell + (twice ? ' : run-all.sh : un second TERM et un INT pendant l\'arrêt ne coupent pas le nettoyage (130, aucune suite, dossier temporaire retiré) : ' : ' : run-all.sh : un TERM envoyé au seul shell l\'arrête aussitôt (130), les suites avec lui, et retire son dossier temporaire : ') + termOut.trim().replace(/\n/g, ' '));
};
// Chaque shell que la machine a : la CI lance run-all.sh avec dash (ubuntu-latest, sans terminal, donc sans contrôle des tâches), le bureau avec bash.
// Un shell absent est sauté, et la ligne le dit.
['sh', 'dash'].forEach(shell => {
  if (spawnSync(shell, ['-c', 'exit 0']).status === 0) { termCheck(shell); termCheck(shell, true); }
  else console.log('  (sauté : ' + shell + ' est absent, le TERM de run-all.sh n\'y est pas essayé)');
});

// La durée de la suite, mesurée deux fois sur le bureau du mainteneur (#153) : 53 min 30 s et 45 min 45 s, 40 min 42 s
// en CI ; plan 5b1 : 94 min 18 s, puis 98 min 34 s une fois tout son contenu fusionné (#177), 90 min 48 s en CI ;
// plan 5b3 : 103 min 41 s ; plan 5b4 : 140 min 53 s (8453 s, mesurée seule). Depuis le plan 6b les suites tournent à
// plusieurs : 24 min 58 s seule, 70 min 14 s à côté d'une fabrication des enregistrements. L'attente après une coupure doit
// dépasser la plus longue de dix minutes au moins (le plan suivant ajoute du contenu, et la suite s'allonge avec lui), sinon la
// suite d'une session fermée réécrit encore <WS>/tmp/suite.txt et les sorties du build quand la suivante commence.
const LONGEST_SUITE_MIN = 71;
const WORDS = { thirty: 30, 'thirty-five': 35, forty: 40, 'forty-five': 45, fifty: 50, sixty: 60, seventy: 70, ninety: 90, 'ninety-nine': 99 };
const waitOf = (text, re) => { const m = text.match(re); return m ? (WORDS[m[1]] || Number(m[1]) || 0) : 0; };
const rcWait = waitOf(oneLine('run-controller.md'), /After a cut-off, wait ([\w-]+) minutes/);
const osWait = waitOf(oneLine('one-session.md'), /\(([\w-]+) minutes' wait/);
console.log('  cut-off wait    ' + rcWait + ' min (run-controller.md), ' + osWait + ' min (one-session.md)');
ok(rcWait > LONGEST_SUITE_MIN, 'run-controller.md attend après une coupure plus longtemps que la plus longue suite mesurée');
ok(rcWait - LONGEST_SUITE_MIN >= 10, 'run-controller.md garde dix minutes de marge sur la plus longue suite mesurée');
ok(osWait === rcWait, 'one-session.md répète l\'attente de run-controller.md');
const rcLongest = waitOf(oneLine('run-controller.md'), /runs on for up to ([\w-]+) minutes/), tcLongest = waitOf(tc, /background suite for up to ([\w-]+) minutes/);
const vfLongest = waitOf(oneLine('verifier.md'), /a suite of up to ([\w-]+) minutes cannot be yours/);
ok(rcLongest === LONGEST_SUITE_MIN && tcLongest === LONGEST_SUITE_MIN && vfLongest === LONGEST_SUITE_MIN, 'run-controller.md (' + rcLongest + '), task-controller.md (' + tcLongest + ') et verifier.md (' + vfLongest + ') donnent la plus longue suite mesurée, ' + LONGEST_SUITE_MIN + ' min');
ok(!/half an hour/.test(oneLine('run-controller.md')) && !/half an hour/.test(tc), 'le kit ne compte plus la suite en demi-heure');
const claudeMd = fs.readFileSync(path.join(ROOT, 'CLAUDE.md'), 'utf8').replace(/\s+/g, ' ');
ok(/The suite takes about twenty-five minutes on the maintainer's desktop when nothing else runs/.test(claudeMd), 'CLAUDE.md donne la durée mesurée de la suite');
// La limite de silence de wait-suite.sh (#200). Un fichier de test qui n'écrit qu'à sa fin reste muet jusqu'à sa limite de
// temps, aujourd'hui celle de fanout.js : un silence permis plus court fait passer une suite qui tourne pour une suite
// pendue (924 s de silence pendant la tâche 3 du plan 5b4, pour 900 s permises). Les deux nombres sont lus dans leurs
// fichiers : relever l'un sans l'autre fait échouer ce contrôle. Dix minutes de marge, comme pour la suite entière (#177).
const SILENCE_MARGIN = 600;
const silenceBound = Number((fs.readFileSync(waitSuite, 'utf8').match(/SILENCE="[^"]*:-([0-9]+)/) || [])[1]);
const fanoutLimit = Number((fs.readFileSync(path.join(ROOT, 'test/tools/fanout.js'), 'utf8').match(/process\.env\.FANOUT_LIMIT\) \|\| (\d+)/) || [])[1]);
console.log('  silence limit   ' + silenceBound + ' s (wait-suite.sh), ' + fanoutLimit + ' s (fanout.js)');
ok(silenceBound > 0 && fanoutLimit > 0, 'les deux limites se lisent : SILENCE dans wait-suite.sh, LIMIT dans fanout.js');
ok(silenceBound >= fanoutLimit + SILENCE_MARGIN, 'wait-suite.sh laisse un fichier de test muet plus longtemps que la limite de fanout.js, avec dix minutes de marge (' + silenceBound + ' s pour ' + fanoutLimit + ' s)');
ok(waitOf(tc, /written to the file for ([\w-]+) minutes/) * 60 === silenceBound, 'task-controller.md dit STALE avec la limite de silence du script (' + silenceBound / 60 + ' minutes)');

// La CI (#195). Avant Node 26.15.1, un process.exit peut ne jamais rendre la main (nodejs/node#64274), et des
// suites de test/ en appellent un : la CI épingle une version exacte, 26.15.1 au moins, car une majeure seule
// prendrait la 26 déjà en cache sur le runner, même plus ancienne. Une suite qui bloque malgré tout s'arrête à la limite
// du job, au-delà de la plus longue suite mesurée, et non après les six heures que GitHub laisse par défaut.
const workflow = fs.readFileSync(path.join(ROOT, '.github/workflows/test.yml'), 'utf8');
const ciNode = (workflow.match(/node-version:\s*['"]?([^'"\s]+)/) || [])[1] || '';
const ciLimit = Number((workflow.match(/^ {4}timeout-minutes: *(\d+) *$/m) || [])[1] || 0);
const versionNumber = v => v.split('.').reduce((n, x) => n * 1000 + Number(x), 0);
console.log('CI');
console.log('  node            ' + ciNode + ', limit ' + ciLimit + ' min');
ok(/^\d+\.\d+\.\d+$/.test(ciNode) && versionNumber(ciNode) >= versionNumber('26.15.1'), 'la CI épingle une version exacte de Node, 26.15.1 au moins (nodejs/node#64274)');
ok(ciLimit - LONGEST_SUITE_MIN >= 10 && ciLimit - LONGEST_SUITE_MIN <= 60, 'le job de la CI a une limite de temps, de dix minutes au moins et d\'une heure au plus au-delà de la plus longue suite mesurée');

// Le garde-fou git reste branché, pour les deux shells.
const guard = (hooks.PreToolUse || []).find(e => e.matcher === 'Bash|PowerShell');
ok(guard && /block-dangerous-git\.js/.test(guard.hooks[0].command), 'le garde-fou git est toujours branché');

// #154. Un CLAUDE_PROJECT_DIR qui ne porte pas les crochets (le dossier personnel, le 12 novembre) : chaque crochet
// se rabat sur le sommet git du dossier courant, puis sur « . ». Le garde-fou juge alors la commande lui-même, au
// lieu de tout bloquer sur un module introuvable ; et sans crochet nulle part, il bloque toujours.
const bare = tempDir('vlaams-hooks-');
const elsewhere = tempDir('vlaams-nowhere-');
const envBare = Object.assign({}, env, { CLAUDE_PROJECT_DIR: bare });
const runIn = (c, cwd, input) => spawnSync('sh', ['-c', c], { cwd, env: envBare, encoding: 'utf8', input });
const gCmd = guard ? guard.hooks[0].command : 'exit 2';
const asked = command => JSON.stringify({ tool_input: { command } });
const gHard = runIn(gCmd, path.join(ROOT, 'test'), asked('git reset --hard'));
const gSafe = runIn(gCmd, path.join(ROOT, 'test'), asked('git status'));
const gNone = runIn(gCmd, elsewhere, asked('git status'));
console.log('GUARD (CLAUDE_PROJECT_DIR sans crochets)');
console.log('  dangerous       ' + gHard.status + ' ' + (gHard.stderr || '').trim().split('\n')[0].slice(0, 80));
console.log('  safe            ' + gSafe.status + ', nowhere ' + gNone.status);
ok(gHard.status === 2 && /BLOCKED: git reset --hard/.test(gHard.stderr || ''), 'sans crochets sous CLAUDE_PROJECT_DIR, le garde-fou du dépôt bloque git reset --hard lui-même');
ok(!/Cannot find module/.test((gHard.stderr || '') + (gSafe.stderr || '')), 'sans crochets sous CLAUDE_PROJECT_DIR, aucun module introuvable');
ok(gSafe.status === 0, 'sans crochets sous CLAUDE_PROJECT_DIR, git status passe');
ok(gNone.status === 2 && /BLOCKED: the git guard is missing/.test(gNone.stderr || ''), 'sans garde-fou nulle part, toute commande est bloquée, et il dit pourquoi');
const rBare = runIn(cmd, path.join(ROOT, 'test'), '');
ok(rBare.status === 0 && /re-read docs\/agents\/plan-runs\/run-controller\.md/.test(rBare.stdout || ''), 'sans crochets sous CLAUDE_PROJECT_DIR, le rappel de reprise s\'imprime');
const tBare = runIn(tCmd, path.join(ROOT, 'test'), JSON.stringify({ source: 'startup', transcript_path: 'C:/x/p/1.jsonl' }));
ok(tBare.status === 0 && (tBare.stdout || '').includes("This session's transcript: C:/x/p/1.jsonl"), 'sans crochets sous CLAUDE_PROJECT_DIR, le crochet du transcript imprime le chemin');

fanChecks().then(() => {
  console.log('\n' + (fails === 0 ? 'ALL CHECKS PASSED' : fails + ' CHECK(S) FAILED'));
  process.exit(fails ? 1 : 0);
});
