/* La commande de fabrication, sans processus ni voix : tout ce qui touche au son passe par `deps`, si bien que
   les tests la jouent avec des doubles. Elle fait ce qui est dû et rien d'autre : un enregistrement dont le
   cachet est celui de la table est gardé tel quel, les autres sont faits, et un paquet n'est écrit que quand
   tout ce qui lui est dû (dans la limite de --first) est fait. Les MP3 faits attendent dans
   .cache/audio-work/<cachet>.mp3 : un run arrêté reprend de là.

     run({ root, packs, minutes, first, workers }, deps) → { code, lines }
     deps = { strings, unitOrder, pins, need() → { ffmpeg }, make(text, out, lane) → Promise (écrit l'MP3 dans out),
              versions, now() }                                                                              */
const fs = require('fs'), path = require('path');
const P = require('./packs');
const forms = require('./forms');
const { isMono48 } = require('./voice');

/* le nombre de voies, et de processus (make.js), sans --workers */
const WORKERS = 4;
const read = f => fs.existsSync(f) ? fs.readFileSync(f) : null;
const put = (f, data) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.part', data); fs.renameSync(f + '.part', f); };

async function run(opts, deps) {
  const lines = [], say = l => lines.push(l);
  const root = path.resolve(opts.root);
  const AUDIO = path.join(root, 'audio'), TOOL = path.join(root, 'tools', 'audio'), WORK = path.join(root, '.cache', 'audio-work');
  const work = st => path.join(WORK, st + '.mp3');
  try {
    const all = P.split(deps.strings, deps.unitOrder);
    const bad = (opts.packs || []).filter(n => !all.some(p => p.name === n));
    if (bad.length) return { code: 1, lines: ['refused: no pack named ' + bad.join(', ') + ': a pack is a unit\'s id, scenarios or rest'] };
    const formsText = forms.formsTsv(deps.strings.map(s => s.text));
    const found = deps.need();
    const stopAt = opts.minutes ? deps.now() + opts.minutes * 60000 : Infinity;
    const fp = P.fingerprint(deps.pins);
    const stampOf = new Map(deps.strings.map(s => [s.text, P.stamp(s.text, forms.spoken(s.text), [], fp)]));

    /* ce que les fichiers disent déjà */
    const old = read(path.join(AUDIO, 'index.json'));
    const oldRows = new Map(P.parseRecords((read(path.join(TOOL, 'records.tsv')) || '').toString()).map(r => [r.pack + '\t' + r.text, r]));   // un texte peut avoir changé de paquet
    const state = new Map();   // nom → { unit, file, length, sha256, recordings, rows }
    (old ? JSON.parse(old).packs : []).forEach(p => {
      const name = /^(.*)\.[0-9a-f]{8}\.pack$/.exec(p.file)[1];
      state.set(name, { unit: p.unit, file: p.file, length: p.bytes, sha256: p.sha256, recordings: p.recordings,
        rows: p.recordings.map(r => oldRows.get(name + '\t' + r[0])).filter(Boolean) });
    });

    const commit = () => {
      const names = all.map(p => p.name).filter(n => state.has(n));
      const packs = names.map(n => state.get(n));
      const rows = [].concat(...packs.map(p => p.rows));
      put(path.join(AUDIO, 'index.json'), P.indexJson(packs));
      put(path.join(TOOL, 'records.tsv'), P.recordsTsv(rows));
      put(path.join(TOOL, 'spoken-forms.tsv'), formsText);
      put(path.join(TOOL, 'held.tsv'), 'text\treason\tdate\n');
      const fresh = new Set(rows.filter(r => stampOf.get(r.text) === r.stamp).map(r => r.text));
      const partial = all.filter(p => state.has(p.name) && p.strings.some(s => !fresh.has(s.text))).map(p => p.name);
      const count = (k) => rows.reduce((o, r) => { if (r[k]) o[r[k]] = (o[r[k]] || 0) + 1; return o; }, {});
      const report = { version: 1, strings: deps.strings.length, recorded: rows.length, held: 0, owed: deps.strings.filter(s => !fresh.has(s.text)).length,
        bytes: packs.reduce((n, p) => n + p.length, 0), states: count('state'), reasons: count('reason'), partial,
        versions: Object.assign({ node: process.version }, deps.versions, { ffmpeg: found.ffmpeg, voice: fp }) };
      put(path.join(TOOL, 'report.json'), JSON.stringify(report, null, 2) + '\n');
      const named = new Set(packs.map(p => p.file));
      (fs.existsSync(AUDIO) ? fs.readdirSync(AUDIO) : []).filter(f => /\.pack(\.part)?$/.test(f) && !named.has(f)).forEach(f => fs.unlinkSync(path.join(AUDIO, f)));
      return report;
    };

    let error = null, timeUp = false;
    for (const p of all) {
      if (error || timeUp || (opts.packs && opts.packs.indexOf(p.name) < 0)) continue;
      const cur = state.get(p.name);
      const bytes = cur && read(path.join(AUDIO, cur.file));
      const kept = new Map();   // texte → { mp3, stamp } : ce que le paquet tient et que la table confirme
      const rowOf = new Map(cur ? cur.rows.map(x => [x.text, x]) : []);
      if (bytes) cur.recordings.forEach(r => {
        const row = rowOf.get(r[0]), mp3 = bytes.subarray(r[1], r[1] + r[2]);
        if (row && P.sha256(mp3) === row.sha256) kept.set(r[0], { mp3, stamp: row.stamp });
      });
      const upToDate = s => kept.has(s.text) && kept.get(s.text).stamp === stampOf.get(s.text);
      const owed = p.strings.filter(s => !upToDate(s));
      const scoped = opts.first ? owed.slice(0, opts.first) : owed;
      const ready = s => { const b = read(work(stampOf.get(s.text))); return b && isMono48(b) ? b : null; };
      const todo = scoped.filter(s => !ready(s));
      const resumed = scoped.length - todo.length;

      let next = 0, made = 0;
      fs.mkdirSync(WORK, { recursive: true });
      const lane = async k => {
        while (!error) {
          if (next >= todo.length) return;
          if (deps.now() >= stopAt) { timeUp = true; return; }
          const s = todo[next++];
          try { await deps.make(s.text, work(stampOf.get(s.text)), k); made++; } catch (e) { error = error || e; }
        }
      };
      await Promise.all(Array.from({ length: Math.max(1, Math.min(opts.workers || WORKERS, todo.length)) }, (x, k) => lane(k)));

      const madeNow = new Map();
      scoped.forEach(s => { const b = ready(s); if (b) madeNow.set(s.text, b); });
      const done = madeNow.size === scoped.length;
      const head = 'pack ' + p.name + ': ' + p.strings.length + ' strings, ' + owed.length + ' owed' + (scoped.length < owed.length ? ', first ' + scoped.length + ' only' : '') +
        ', ' + made + ' made' + (resumed ? ', ' + resumed + ' resumed' : '');
      /* l'ordre : les places que le paquet avait (une chaîne refaite garde la sienne), puis les nouvelles, dans l'ordre du lister */
      const mine = new Set(p.strings.map(s => s.text));
      const slots = (cur ? cur.recordings.map(r => r[0]) : []).filter(t => mine.has(t));
      const taken = new Set(slots);
      const seq = slots.concat(p.strings.map(s => s.text).filter(t => !taken.has(t)));
      const items = seq.map(t => {
        if (madeNow.has(t)) return { text: t, mp3: madeNow.get(t), stamp: stampOf.get(t) };
        return kept.has(t) && kept.get(t).stamp === stampOf.get(t) ? { text: t, mp3: kept.get(t).mp3, stamp: kept.get(t).stamp } : null;
      }).filter(Boolean);
      if (!done) { say(head + ', not written: ' + (scoped.length - madeNow.size) + ' still owed'); continue; }
      if (cur && made === 0 && resumed === 0 && items.length === cur.recordings.length) { say(head + ', up to date'); continue; }
      const pack = P.build(p.name, items);
      put(path.join(AUDIO, pack.file), pack.bytes);
      state.set(p.name, { unit: p.unit, file: pack.file, length: pack.length, sha256: pack.sha256, recordings: pack.recordings, rows: pack.rows });
      scoped.forEach(s => { const f = work(stampOf.get(s.text)); if (fs.existsSync(f)) fs.unlinkSync(f); });
      say(head + ', written ' + pack.file + ' (' + pack.length + ' bytes, ' + items.length + ' recordings)');
      commit();
    }
    const report = commit();
    say('report: ' + report.recorded + ' recorded, ' + report.held + ' held, ' + report.owed + ' owed, ' + report.bytes + ' bytes; partial: ' + (report.partial.length ? report.partial.join(', ') : 'none'));
    if (error) { say('refused: ' + error.message); return { code: 1, lines }; }
    if (timeUp) say('stopped: --minutes ' + opts.minutes + ' is spent; run it again to go on');
    return { code: 0, lines };
  } catch (e) {
    lines.push('refused: ' + e.message);
    return { code: 1, lines };
  }
}

module.exports = { run, WORKERS };
