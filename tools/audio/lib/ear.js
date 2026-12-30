/* Le reconnaisseur (D84) : Whisper large-v3-turbo, joué par la carte graphique du poste dans Edge (WebGPU), une page
   sans fenêtre que playwright-core ouvre. Il écrit ce qu'il entend de l'MP3 qui partira, tel quel.

     const ear = await openEar(repo)      les fichiers de .cache/ear/ (épinglés, pins.js) et ceux qu'on lui fait lire
     await ear.hear(file)                 le texte entendu
     await ear.close()

   Rien ne sort du poste : la page, la bibliothèque et le modèle viennent d'un serveur local sur 127.0.0.1. Une à la
   fois : deux lectures demandées ensemble attendent leur tour. */
const fs = require('fs'), path = require('path'), http = require('http');

const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json' };
const ISOLATED = { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' };

/* /ear/model/… est le dossier que la bibliothèque attend d'un modèle : ses JSON à la racine, ses .onnx sous onnx/. */
function serve(dir, clip) {
  return http.createServer((q, r) => {
    const url = decodeURIComponent(q.url.split('?')[0]);
    if (url === '/') { r.writeHead(200, Object.assign({ 'content-type': 'text/html' }, ISOLATED)); return r.end('<!doctype html><title>ear</title>'); }
    const file = url === '/clip' ? clip.file : url.indexOf('/ear/') === 0 ? path.join(dir, path.basename(url)) : null;
    if (!file || !fs.existsSync(file)) { r.writeHead(404, ISOLATED); return r.end(); }
    r.writeHead(200, Object.assign({ 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'content-length': fs.statSync(file).size, 'cache-control': 'no-store' }, ISOLATED));
    fs.createReadStream(file).pipe(r);
  });
}

async function openEar(repo) {
  const { chromium } = require('playwright-core');
  const clip = { file: null };
  const server = serve(path.join(path.resolve(repo), '.cache', 'ear'), clip);
  await new Promise((done, failed) => { server.once('error', failed); server.listen(0, '127.0.0.1', done); });
  let browser = null;
  const close = async () => { if (browser) await browser.close(); server.closeAllConnections(); server.close(); };
  try {
    browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--ignore-gpu-blocklist'] });
    const page = await browser.newPage();
    await page.goto('http://127.0.0.1:' + server.address().port + '/');
    const gpu = await page.evaluate(async () => { const a = navigator.gpu && await navigator.gpu.requestAdapter(); return a ? a.features.has('shader-f16') : false; });
    if (!gpu) throw new Error('Edge finds no graphics card that runs the recogniser (WebGPU, shader-f16)');
    await page.evaluate(async () => {
      const lib = await import('/ear/transformers.min.js');
      lib.env.allowRemoteModels = false;
      lib.env.allowLocalModels = true;
      lib.env.localModelPath = '/ear/';
      lib.env.useBrowserCache = false;
      lib.env.backends.onnx.wasm.wasmPaths = '/ear/';
      const listen = await lib.pipeline('automatic-speech-recognition', 'model', { device: 'webgpu', dtype: { encoder_model: 'fp16', decoder_model_merged: 'fp16' } });
      window.hear = async () => {
        const bytes = await (await fetch('/clip', { cache: 'no-store' })).arrayBuffer();
        const audio = await new OfflineAudioContext(1, 16000, 16000).decodeAudioData(bytes);
        return (await listen(audio.getChannelData(0), { language: 'dutch', task: 'transcribe' })).text;
      };
    });
    let last = Promise.resolve();
    const hear = file => {
      const turn = last.then(() => { clip.file = path.resolve(file); return page.evaluate(() => window.hear()); });
      last = turn.catch(() => {});
      return turn;
    };
    return { hear, close };
  } catch (e) { await close(); throw e; }
}

module.exports = { openEar };
