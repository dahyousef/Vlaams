/* La commande de fabrication, sans processus ni voix : tout ce qui touche au son passe par `deps`, si bien que
   les tests la jouent avec des doubles. Elle fait ce qui est dû et rien d'autre : une chaîne enregistrée ou tenue dont
   le cachet est celui d'aujourd'hui est gardée telle quelle, les autres sont faites et contrôlées, et un paquet n'est
   écrit que quand tout ce qui lui est dû (dans la limite de --first) est fait. Ce qui est fait attend dans
   .cache/audio-work/ : <cachet>.json (l'état, la raison, ce qui a été entendu, ce qui l'a décidé) et, sauf pour une
   chaîne tenue, <cachet>.mp3, dont l'état dit le sha256. Un run arrêté reprend de là, sauf une chaîne dont la lecture, les
   listes décidées à la main ou les règles du contrôle ont changé depuis (`basis`) : elle est jugée de nouveau. Une seule
   commande à la fois touche aux fichiers : run, pull et again prennent .cache/audio-work/lock.

     run({ root, packs, minutes, first, workers }, deps) → { code, lines }
     deps = { strings, unitOrder, pins, corrections(text) → [[clause, phonèmes], …], basis(text) → texte, need() → { ffmpeg },
              make(text, out, lane) → Promise({ state, reason, heard }) (écrit l'MP3 dans out, sauf pour « held »),
              tables : { 'words.tsv': texte } écrites avec les autres, log(line), versions, now() }             */
const fs = require('fs'), path = require('path'), net = require('net'), crypto = require('crypto');
const P = require('./packs');
const forms = require('./forms');
const { isMono48 } = require('./voice');

/* le nombre de voies, et de processus (make.js), sans --workers */
const WORKERS = 6;
const STATES = ['confirmed', 'unconfirmed', 'held'];
const read = f => fs.existsSync(f) ? fs.readFileSync(f) : null;
const text = f => (read(f) || '').toString();
const put = (f, data) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.part', data); fs.renameSync(f + '.part', f); };
/* Une raison commence par son genre : « no dictionary: Leuven » compte dans « no dictionary ». */
const kind = reason => reason.split(':')[0];

const workDir = root => path.join(root, '.cache', 'audio-work');
/* Prend le verrou et rend de quoi le lâcher. Deux commandes à la fois liraient les mêmes fichiers et la dernière écrirait par-dessus
   l'autre. Le verrou est une écoute sur un nom que le système réserve, tiré du chemin réel du dépôt (un lien ou une jonction vers lui partage son verrou ; un tube nommé sous Windows, une prise
   abstraite sous Linux) : une seule commande l'obtient, d'un coup, et le système le reprend quand son processus meurt, tué compris, sans
   fichier qui reste ni numéro de processus qu'un autre processus pourrait porter. Deux dépôts, ou la copie d'un dépôt, ont chacun le leur. */
const lockName = root => {
  let key = path.resolve(root);
  try { key = fs.realpathSync(key); } catch (e) { /* un dossier qui n'existe pas encore garde son chemin écrit */ }
  const id = crypto.createHash('sha256').update(process.platform === 'win32' ? key.toLowerCase() : key).digest('hex').slice(0, 24);
  return process.platform === 'win32' ? '\\\\.\\pipe\\vlaams-audio-' + id : '\0vlaams-audio-' + id;
};
const lock = root => new Promise((done, failed) => {
  const server = net.createServer();
  server.once('error', e => failed(e.code === 'EADDRINUSE' ? new Error('another making or pull is running: wait until it ends') : e));
  server.listen(lockName(root), () => done(() => server.close()));
});

/* Ce que les fichiers versionnés disent déjà : les paquets, leurs lignes, et les chaînes tenues.
   → { packs: Map(nom → { unit, file, length, sha256, recordings, rows }), held: Map(texte → ligne) } */
function load(root) {
  const AUDIO = path.join(root, 'audio'), TOOL = path.join(root, 'tools', 'audio');
  const rows = new Map(P.parseRecords(text(path.join(TOOL, 'records.tsv'))).map(r => [r.pack + '\t' + r.text, r]));   // un texte peut avoir changé de paquet
  const packs = new Map(), index = read(path.join(AUDIO, 'index.json'));
  (index ? JSON.parse(index).packs : []).forEach(p => {
    const name = /^(.*)\.[0-9a-f]{8}\.pack$/.exec(p.file)[1];
    packs.set(name, { unit: p.unit, file: p.file, length: p.bytes, sha256: p.sha256, recordings: p.recordings,
      rows: p.recordings.map(r => rows.get(name + '\t' + r[0])).filter(Boolean) });
  });
  return { packs, held: new Map(P.parseHeld(text(path.join(TOOL, 'held.tsv'))).map(r => [r.text, r])) };
}

/* Ce qu'un paquet tient et que la table confirme : Map(texte → { mp3, row }). */
function keptOf(root, pack) {
  const out = new Map(), bytes = pack && read(path.join(root, 'audio', pack.file));
  if (!bytes) return out;
  const rowOf = new Map(pack.rows.map(x => [x.text, x]));
  pack.recordings.forEach(r => {
    const row = rowOf.get(r[0]), mp3 = bytes.subarray(r[1], r[1] + r[2]);
    if (row && P.sha256(mp3) === row.sha256) out.set(r[0], { mp3, row });
  });
  return out;
}

/* Écrire un paquet, et le dire dans `packs` ; un paquet sans enregistrement n'existe pas. */
function store(root, packs, name, unit, items) {
  if (!items.length) { packs.delete(name); return null; }
  const pack = P.build(name, items);
  put(path.join(root, 'audio', pack.file), pack.bytes);
  packs.set(name, { unit, file: pack.file, length: pack.length, sha256: pack.sha256, recordings: pack.recordings, rows: pack.rows });
  return pack;
}

/* held.tsv, index.json et records.tsv d'après `state`, dans l'ordre de `all`, et les paquets qu'aucun index ne nomme ôtés.
   held.tsv d'abord : coupée là, une chaîne ôtée est tenue et encore dans son paquet, que la fabrication suivante refait sans
   elle ; dans l'autre ordre elle ne serait ni l'un ni l'autre, donc refaite, et les mots du mainteneur perdus. */
function commit(root, all, state) {
  const AUDIO = path.join(root, 'audio'), TOOL = path.join(root, 'tools', 'audio');
  const packs = all.map(p => p.name).filter(n => state.packs.has(n)).map(n => state.packs.get(n));
  const rows = [].concat(...packs.map(p => p.rows));
  const held = [].concat(...all.map(p => p.strings)).map(s => state.held.get(s.text)).filter(Boolean);
  put(path.join(TOOL, 'held.tsv'), P.heldTsv(held));
  put(path.join(AUDIO, 'index.json'), P.indexJson(packs));
  put(path.join(TOOL, 'records.tsv'), P.recordsTsv(rows));
  const named = new Set(packs.map(p => p.file));
  fs.readdirSync(AUDIO).filter(f => /\.pack(\.part)?$/.test(f) && !named.has(f)).forEach(f => fs.unlinkSync(path.join(AUDIO, f)));
  return { packs, rows, held };
}

/* Le cachet d'aujourd'hui de chaque chaîne : Map(texte → cachet). */
const stamps = (strings, corrections, pins) => { const fp = P.fingerprint(pins); return new Map(strings.map(s => [s.text, P.stamp(s.text, forms.spoken(s.text), corrections(s.text), fp)])); };

/* Ce qui reste dû : les chaînes ni tenues ni enregistrées, contrôlées, avec leur cachet d'aujourd'hui ; et les paquets
   écrits qui en doivent une. */
function isOwed(all, state, rows, stampOf) {
  const fresh = new Set(rows.filter(r => stampOf.get(r.text) === r.stamp && STATES.indexOf(r.state) >= 0).map(r => r.text));
  return [].concat(...all.map(p => p.strings)).filter(s => !fresh.has(s.text) && !state.held.has(s.text));
}
function owing(all, state, rows, stampOf) {
  const owed = new Set(isOwed(all, state, rows, stampOf));
  return { owed: owed.size, partial: all.filter(p => state.packs.has(p.name) && p.strings.some(s => owed.has(s))).map(p => p.name) };
}

/* Les comptes de report.json. */
function counts(rows, held, packs) {
  const count = k => rows.concat(held.map(h => ({ state: 'held', reason: h.reason }))).reduce((o, r) => { const v = kind(r[k]); if (v) o[v] = (o[v] || 0) + 1; return o; }, {});
  return { recorded: rows.length, held: held.length, bytes: packs.reduce((n, p) => n + p.length, 0), states: count('state'), reasons: count('reason') };
}

async function run(opts, deps) {
  const lines = [], say = l => { lines.push(l); if (deps.log) deps.log(l); };
  const root = path.resolve(opts.root);
  const TOOL = path.join(root, 'tools', 'audio'), WORK = workDir(root);
  const work = (st, ext) => path.join(WORK, st + ext);
  const refuse = l => { say('refused: ' + String(l).split('\n')[0]); return { code: 1, lines }; };
  let unlock = null;
  try {
    const all = P.split(deps.strings, deps.unitOrder);
    const bad = (opts.packs || []).filter(n => !all.some(p => p.name === n));
    if (bad.length) return refuse('no pack named ' + bad.join(', ') + ': a pack is a unit\'s id, scenarios or rest');
    const formsText = forms.formsTsv(deps.strings.map(s => s.text));
    const found = deps.need();
    const stopAt = opts.minutes ? deps.now() + opts.minutes * 60000 : Infinity;
    const fp = P.fingerprint(deps.pins), stampOf = stamps(deps.strings, deps.corrections, deps.pins);
    const basis = t => deps.basis ? deps.basis(t) : '';
    unlock = await lock(root);
    fs.mkdirSync(WORK, { recursive: true });
    const state = load(root);
    /* une chaîne tenue dont le cachet a changé est due de nouveau */
    state.held.forEach((h, t) => { if (h.stamp !== stampOf.get(t)) state.held.delete(t); });
    /* au travail ne reste que ce qui est dû : ce qu'un arrêt a laissé d'une chaîne rangée depuis reviendrait à la place
       d'un nouvel essai, le jour où elle serait rendue à la fabrication */
    const waiting = new Set(isOwed(all, state, [].concat(...Array.from(state.packs.values(), p => p.rows)), stampOf).map(s => stampOf.get(s.text)));
    fs.readdirSync(WORK).filter(f => !(/\.(json|mp3)$/.test(f) && waiting.has(f.replace(/\.\w+$/, '')))).forEach(f => fs.rmSync(path.join(WORK, f), { force: true }));

    const save = () => {
      const got = commit(root, all, state);
      put(path.join(TOOL, 'spoken-forms.tsv'), formsText);
      Object.keys(deps.tables || {}).forEach(n => put(path.join(TOOL, n), deps.tables[n]));
      const report = Object.assign({ version: 1, strings: deps.strings.length }, counts(got.rows, got.held, got.packs), owing(all, state, got.rows, stampOf), {
        versions: Object.assign({ node: process.version }, deps.versions, { ffmpeg: found.ffmpeg, voice: fp }) });
      put(path.join(TOOL, 'report.json'), JSON.stringify(report, null, 2) + '\n');
      return report;
    };

    let error = null, timeUp = false;
    for (const p of all) {
      if (error || timeUp || (opts.packs && opts.packs.indexOf(p.name) < 0)) continue;
      const cur = state.packs.get(p.name), kept = keptOf(root, cur);
      /* un enregistrement « unchecked » (la phase 6a, ou --again) est dû ; il reste dans son paquet tant qu'il n'est pas refait */
      const stamped = t => kept.has(t) && kept.get(t).row.stamp === stampOf.get(t);
      const current = t => stamped(t) && STATES.indexOf(kept.get(t).row.state) >= 0;
      const owed = p.strings.filter(s => !current(s.text) && !state.held.has(s.text));
      const scoped = opts.first ? owed.slice(0, opts.first) : owed;
      const ready = s => {
        const st = stampOf.get(s.text), note = read(work(st, '.json')), mp3 = read(work(st, '.mp3'));
        let r = null;
        try { r = note && JSON.parse(note); } catch (e) { return null; }   // un état écrit à moitié n'en est pas un
        if (!r || r.basis !== basis(s.text)) return null;
        if (r.state === 'held') return r;
        /* l'MP3 est celui que l'état juge, et non un essai écrit depuis par-dessus, que rien n'a contrôlé */
        return mp3 && P.sha256(mp3) === r.sha256 && isMono48(mp3) ? Object.assign(r, { mp3 }) : null;
      };
      const todo = scoped.filter(s => !ready(s));
      const resumed = scoped.length - todo.length;

      let next = 0, made = 0;
      fs.mkdirSync(WORK, { recursive: true });
      const lane = async k => {
        while (!error) {
          if (next >= todo.length) return;
          if (deps.now() >= stopAt) { timeUp = true; return; }
          const s = todo[next++], st = stampOf.get(s.text);
          try {
            const r = await deps.make(s.text, work(st, '.mp3'), k);
            put(work(st, '.json'), JSON.stringify({ state: r.state, reason: r.reason, heard: r.heard, basis: basis(s.text), sha256: r.state === 'held' ? '' : P.sha256(read(work(st, '.mp3'))) }));
            made++;
          } catch (e) { error = error || e; }
        }
      };
      await Promise.all(Array.from({ length: Math.max(1, Math.min(opts.workers || WORKERS, todo.length)) }, (x, k) => lane(k)));

      const got = new Map();
      scoped.forEach(s => { const r = ready(s); if (r) got.set(s.text, r); });
      const head = 'pack ' + p.name + ': ' + p.strings.length + ' strings, ' + owed.length + ' owed' + (scoped.length < owed.length ? ', first ' + scoped.length + ' only' : '') +
        ', ' + made + ' made' + (resumed ? ', ' + resumed + ' resumed' : '');
      if (got.size < scoped.length) { say(head + ', not written: ' + (scoped.length - got.size) + ' still owed'); continue; }
      const today = new Date(deps.now()).toISOString().slice(0, 10);
      got.forEach((r, t) => { if (r.state === 'held') state.held.set(t, { text: t, reason: r.reason, heard: r.heard, stamp: stampOf.get(t), date: today }); });
      /* l'ordre : les places que le paquet avait (une chaîne refaite garde la sienne), puis les nouvelles, dans l'ordre du lister */
      const mine = new Set(p.strings.map(s => s.text));
      const slots = (cur ? cur.recordings.map(r => r[0]) : []).filter(t => mine.has(t));
      const taken = new Set(slots);
      const items = slots.concat(p.strings.map(s => s.text).filter(t => !taken.has(t))).map(t => {
        if (state.held.has(t)) return null;
        if (got.has(t)) return Object.assign({ text: t, stamp: stampOf.get(t) }, got.get(t));
        return stamped(t) ? Object.assign({}, kept.get(t).row, { mp3: kept.get(t).mp3 }) : null;
      }).filter(Boolean);
      if (cur && made === 0 && resumed === 0 && items.length === cur.recordings.length) { say(head + ', up to date'); continue; }
      const pack = store(root, state.packs, p.name, p.unit, items);
      say(head + (pack ? ', written ' + pack.file + ' (' + pack.length + ' bytes, ' + items.length + ' recordings)' : ', every string held'));
      save();
      scoped.forEach(s => ['.json', '.mp3'].forEach(ext => { const f = work(stampOf.get(s.text), ext); if (fs.existsSync(f)) fs.unlinkSync(f); }));
    }
    const report = save();
    say('report: ' + report.recorded + ' recorded, ' + report.held + ' held, ' + report.owed + ' owed, ' + report.bytes + ' bytes; partial: ' + (report.partial.length ? report.partial.join(', ') : 'none'));
    if (error) return refuse(error.message);
    if (timeUp) say('stopped: --minutes ' + opts.minutes + ' is spent; run it again to go on');
    return { code: 0, lines };
  } catch (e) { return refuse(e.message); } finally { if (unlock) unlock(); }
}

/* Une chaîne ôtée sur la parole du mainteneur (D92) : elle quitte son paquet et entre dans held.tsv, « pulled: ses mots »,
   avec le cachet de l'enregistrement ôté, si bien qu'elle n'est refaite que si son texte, sa lecture ou la voix a changé
   depuis cet enregistrement. `again`
   rend une chaîne tenue ou non confirmée à la fabrication : la première sort de held.tsv, la seconde redevient
   « unchecked » et garde son enregistrement jusque-là ; ce qui l'attendait au travail est ôté : c'est un autre essai qu'on
   demande. stampOf : stamps(). Rendent la ligne à dire. */
const locked = work => async (root, ...args) => { const unlock = await lock(root); try { return work(root, ...args); } finally { unlock(); } };
const pull = locked((root, all, t, why, now, stampOf) => {
  const state = load(root), p = all.find(x => x.strings.some(s => s.text === t));
  if (!p) throw new Error('the course never speaks ' + JSON.stringify(t));
  const cur = state.packs.get(p.name), row = cur && cur.rows.find(r => r.text === t);
  if (!row) throw new Error(JSON.stringify(t) + ' has no recording' + (state.held.has(t) ? ': it is held, ' + state.held.get(t).reason : ''));
  const kept = keptOf(root, cur);
  if (kept.size !== cur.recordings.length) throw new Error('audio/' + cur.file + ' does not match records.tsv: run node tools/audio/make.js . first');
  state.held.set(t, { text: t, reason: 'pulled: ' + why.replace(/\s+/g, ' ').trim(), heard: row.heard, stamp: row.stamp, date: new Date(now).toISOString().slice(0, 10) });
  const pack = store(root, state.packs, p.name, cur.unit, cur.recordings.map(r => r[0]).filter(x => x !== t).map(x => Object.assign({}, kept.get(x).row, { mp3: kept.get(x).mp3 })));
  recount(root, all, state, stampOf);
  return 'pulled ' + JSON.stringify(t) + ': the device\'s voice speaks it; ' + (pack ? pack.file + ' holds ' + pack.recordings.length + ' recordings' : 'pack ' + p.name + ' is empty');
});
const again = locked((root, all, t, stampOf) => {
  const state = load(root), row = [].concat(...Array.from(state.packs.values(), p => p.rows)).find(r => r.text === t);
  if (!state.held.has(t) && !(row && row.state === 'unconfirmed')) throw new Error(JSON.stringify(t) + ' is neither held nor unconfirmed');
  ['.json', '.mp3'].forEach(ext => fs.rmSync(path.join(workDir(root), stampOf.get(t) + ext), { force: true }));
  state.held.delete(t);
  if (row) Object.assign(row, { state: 'unchecked', reason: '', heard: '' });
  const report = recount(root, all, state, stampOf);
  return 'owed again ' + JSON.stringify(t) + ': run node tools/audio/make.js . (' + report.owed + ' owed)';
});
/* report.json après une chaîne ôtée ou rendue : ses comptes, et rien de ce que la fabrication seule sait. */
function recount(root, all, state, stampOf) {
  const got = commit(root, all, state);
  const f = path.join(root, 'tools', 'audio', 'report.json'), old = JSON.parse(text(f));
  const report = Object.assign(old, counts(got.rows, got.held, got.packs), owing(all, state, got.rows, stampOf));
  put(f, JSON.stringify(report, null, 2) + '\n');
  return report;
}

module.exports = { run, pull, again, lock, stamps, WORKERS };
