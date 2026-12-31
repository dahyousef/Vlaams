/* Les fichiers de l'outil, épinglés comme ceux du kit (tools/content/lib/cache.js, PINS) : une adresse,
   une date, une taille et un sha256. Des données seulement : ce fichier ne requiert rien, si bien
   qu'une suite le lit sans paquet, sans .cache/ et sans réseau.
   Le sha256 est l'épingle, et un fichier qui a changé arrête le travail. La date est celle où chaque fichier a été
   confirmé à son adresse.
   - voice/ : la voix du cours (B, nathalie), sa fiche (que make.js ne demande pas : elle se copie dans
     docs/attribution/), et la voix A (rdh), qui ne sert qu'au contrôle du son et n'est jamais livrée ;
   - ear/ : le reconnaisseur, Whisper large-v3-turbo en fp16, et ce qui le joue dans Edge (lib/ear.js). */
const PIPER = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/nl/nl_BE/';
const WHISPER = 'https://huggingface.co/onnx-community/whisper-large-v3-turbo/resolve/20ccdf3fb3c2a33b7f66a4da0ce50b4b1c2db0c0/';
const NPM = 'https://cdn.jsdelivr.net/npm/';
const ORT = NPM + 'onnxruntime-web@1.31.0-dev.20260914-8d85527a0/dist/';
const ONNX = 'voice/nl_BE-nathalie-medium.onnx';
const CONFIG = ONNX + '.json';
const CARD = 'voice/MODEL_CARD';
const ONNX_A = 'voice/nl_BE-rdh-medium.onnx';

const PINS = {
  [ONNX]: { url: PIPER + 'nathalie/medium/nl_BE-nathalie-medium.onnx', date: '2026-12-26', bytes: 63221984, sha256: '2f12aea027806c24a0e9fb00080d2ee4cb0954604cc74e2fcdfe40b5d1015a09' },
  [CONFIG]: { url: PIPER + 'nathalie/medium/nl_BE-nathalie-medium.onnx.json', date: '2026-12-26', bytes: 6251, sha256: 'eb3acc456a61317d72c34a5ca97a047e60a6e7b8b31a9b9cb9318d5217374034' },
  [CARD]: { url: PIPER + 'nathalie/medium/MODEL_CARD', date: '2026-12-26', bytes: 455, sha256: 'f3a3d03509b055f587999b26a78813859c926a0a7da67dcc42bf02552ee7b9b4' },
  [ONNX_A]: { url: PIPER + 'rdh/medium/nl_BE-rdh-medium.onnx', date: '2026-12-30', bytes: 63221984, sha256: '59fcf2d6037e1c12386e3d2cf6721c727f286cfeec9db5617407d3bfb4c32559' },
  [ONNX_A + '.json']: { url: PIPER + 'rdh/medium/nl_BE-rdh-medium.onnx.json', date: '2026-12-30', bytes: 5457, sha256: '83a5719c3cf138cc5fd4a9ad7d6752982a7fb5ccf94b6b6d4a9637bcee1b5d46' },
  'ear/transformers.min.js': { url: NPM + '@huggingface/transformers@4.3.2/dist/transformers.min.js', date: '2026-12-30', bytes: 587917, sha256: '8b5a3171f8876bab2b1820a7d65eb87628e3d30bb5ea85b9dd398e76eb34decb' },
  'ear/ort-wasm-simd-threaded.asyncify.mjs': { url: ORT + 'ort-wasm-simd-threaded.asyncify.mjs', date: '2026-12-30', bytes: 53057, sha256: '0966b6105cd936744498aa60df7a22cbd47af3374dbc64a9ab561c08a71e3611' },
  'ear/ort-wasm-simd-threaded.asyncify.wasm': { url: ORT + 'ort-wasm-simd-threaded.asyncify.wasm', date: '2026-12-30', bytes: 26861777, sha256: '49871f5a4409519797e127440868a6d1923339d9185907f301a5b2a1d90af082' },
  'ear/config.json': { url: WHISPER + 'config.json', date: '2026-12-30', bytes: 1332, sha256: '35cd83669f75bc2867f3b3a4461850392d5e308cd6ea951c3700539883c28df1' },
  'ear/generation_config.json': { url: WHISPER + 'generation_config.json', date: '2026-12-30', bytes: 3897, sha256: '16f95291d2f47c944d3c2b19390bba7965666555c1ea2a0bdc850d1fab45612f' },
  'ear/preprocessor_config.json': { url: WHISPER + 'preprocessor_config.json', date: '2026-12-30', bytes: 340, sha256: '7ccc62c6f2765af1f3b46c00c9b5894426835a05021c8b9c01eecb6dfb542711' },
  'ear/tokenizer.json': { url: WHISPER + 'tokenizer.json', date: '2026-12-30', bytes: 2480617, sha256: '6d8cbd7cd0d8d5815e478dac67b85a26bbe77c1f5e0c6d76d1ce2abc0e5f21ca' },
  'ear/tokenizer_config.json': { url: WHISPER + 'tokenizer_config.json', date: '2026-12-30', bytes: 282843, sha256: '844b642c73a91359722f47b35705f7174686df33d252695d8572cf9ac03a6389' },
  'ear/encoder_model_fp16.onnx': { url: WHISPER + 'onnx/encoder_model_fp16.onnx', date: '2026-12-30', bytes: 1274342603, sha256: 'fdadc70836e6b028fd5e580417c312208dad073d2d01e509e2d127c1373399d8' },
  'ear/decoder_model_merged_fp16.onnx': { url: WHISPER + 'onnx/decoder_model_merged_fp16.onnx', date: '2026-12-30', bytes: 344227339, sha256: 'fdf10afca73a0c7bf87286cfb96cf7028a9edbc9bb02512509a526f95b126c9d' }
};
const VOICE_B = { ONNX, CONFIG }, VOICE_A = { ONNX: ONNX_A, CONFIG: ONNX_A + '.json' };
/* ce que la fabrication demande : tout, sauf la fiche */
const NEEDED = Object.keys(PINS).filter(k => k !== CARD);

module.exports = { PINS, ONNX, CONFIG, CARD, VOICE_A, VOICE_B, NEEDED };
