/* Les icônes PNG de l'app installée, tirées de icons/maskable.svg par un vrai navigateur (Edge) :
     node tools/icons/make.js <dépôt>
   iOS ne lit pas de SVG pour l'écran d'accueil. Il arrondit les coins lui-même et peint le transparent en noir :
   le dessin est un carré plein, et le PNG écrit n'a pas de couche alpha. L'outil se lance une fois, quand le dessin
   change ; les PNG sont versionnés, ni build.sh ni la CI ne le lancent. playwright-core est celui de
   tools/learner-pass (npm install, dans ce dossier). */
const fs = require('fs'), path = require('path');
const { chromium } = require(path.join(__dirname, '..', 'learner-pass', 'node_modules', 'playwright-core'));
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const SIZES = { 'apple-touch-icon.png': 180, 'icon-192.png': 192, 'icon-512.png': 512 };

(async () => {
  const svg = fs.readFileSync(path.join(ROOT, 'icons', 'maskable.svg'), 'utf8');
  const browser = await chromium.launch({ channel: 'msedge' });
  try {
    for (const name of Object.keys(SIZES)) {
      const size = SIZES[name];
      const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
      await page.setContent('<style>html,body{margin:0}svg{display:block;width:' + size + 'px;height:' + size + 'px}</style>' + svg);
      const png = await page.screenshot({ type: 'png' });
      await page.close();
      /* L'en-tête d'un PNG : la largeur et la hauteur (octets 16 à 23), puis le type de couleur (25) ; 4 et 6 ont un alpha. */
      if (png.readUInt32BE(16) !== size || png.readUInt32BE(20) !== size) throw new Error(name + ' : ' + png.readUInt32BE(16) + '×' + png.readUInt32BE(20));
      if (png[25] === 4 || png[25] === 6) throw new Error(name + ' a une couche alpha');
      fs.writeFileSync(path.join(ROOT, 'icons', name), png);
      console.log('icons/' + name + '  ' + size + '×' + size + ', ' + png.length + ' octets');
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e.message); process.exitCode = 1; });
