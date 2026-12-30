/* Des processus qui font les enregistrements : un par voie, chacun avec sa voix (openVoice) chargée une fois.
   Une voie n'a qu'un travail à la fois ; un processus qui s'arrête, ou qui se tait cinq minutes, rejette son travail, et la
   commande s'arrête là.
     const pool = openPool(repo, n[, fichier, ms])    fichier : le script d'un processus (celui de worker.js par défaut)
     await pool.make(text, out, lane, more)       le processus de la voie écrit l'MP3 dans `out` ; more = { clauses, voice }
     pool.close()                                                                                         */
const path = require('path');
const { fork } = require('child_process');

function openPool(repo, n, file, wait) {
  const workers = Array.from({ length: n }, () => {
    const c = fork(file || path.join(__dirname, '..', 'worker.js'), [path.resolve(repo)], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] });
    const w = { c, job: null, dead: false };
    const settle = (err, m) => { const j = w.job; w.job = null; if (j) clearTimeout(j.timer); if (j) (err ? j.reject(err) : j.resolve(m)); };
    c.on('message', m => settle(m.error ? new Error(m.error) : null, m));
    c.on('exit', code => { w.dead = true; settle(new Error('a worker stopped (exit code ' + code + ')')); });
    c.on('error', e => { w.dead = true; settle(e); });
    return w;
  });
  const make = (text, out, lane, more) => new Promise((resolve, reject) => {
    const w = workers[lane % workers.length];
    if (w.dead) return reject(new Error('a worker stopped'));
    const timer = setTimeout(() => { w.dead = true; w.c.kill(); w.job = null; reject(new Error('a worker gave no answer in five minutes')); }, wait || 300000);
    w.job = { resolve, reject, timer };
    w.c.send(Object.assign({ text, out }, more));
  });
  return { make, close: () => workers.forEach(w => { if (!w.dead) w.c.kill(); }) };
}

module.exports = { openPool };
