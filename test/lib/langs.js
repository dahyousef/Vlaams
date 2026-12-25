/* Ce que les suites lisent d'un HTML, écrit une fois.

     const { text, joined, runs, count, argsOf } = require('./lib/langs');
     text(html)          le texte que l'écran montre, balises retirées
     joined(html)        ce texte d'un tenant : chaque balise ôtée sans rien à sa place
     runs(html, lang)    ses passages de texte, chacun avec la langue qu'il déclare et ses balises
     count(s, sub)       combien de fois `sub` paraît dans `s`
     argsOf(k, f, nums)  ce qu'une fonction des tables fr et en reçoit dans un test */

/* Le texte que l'écran montre : chaque balise devient un blanc, &nbsp; une espace, et les
   blancs se ramènent à un seul. */
const text = html => String(html).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

/* Le texte d'un HTML d'un tenant : chaque balise ôtée sans rien à sa place, si bien que ce
   qu'elle séparait se rejoint — un mot en gras et la virgule qui le suit. */
const joined = html => String(html).replace(/<[^>]*>/g, '');

/* Les passages de texte d'un HTML et la langue que chacun déclare : celle de l'attribut
   lang le plus proche qui l'enveloppe, sinon celle de la racine. tags nomme les balises qui
   l'enveloppent, de la plus lointaine à la plus proche : un passage en gras y a b. */
const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;
function runs(html, rootLang) {
  const out = [], stack = [], re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g;
  const cur = () => (stack.length ? stack[stack.length - 1].lang : rootLang);
  const src = String(html);
  let last = 0, m;
  const flush = to => {
    const t = src.slice(last, to).replace(/&nbsp;/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
    if (t) out.push({ text: t, lang: cur(), tags: stack.map(s => s.name) });
  };
  while ((m = re.exec(src))) {
    flush(m.index);
    last = m.index + m[0].length;
    if (m[0].charAt(1) === '!') continue;
    const name = m[2].toLowerCase();
    if (m[1]) {
      for (let i = stack.length - 1; i >= 0; i--) if (stack[i].name === name) { stack.length = i; break; }
    } else if (!VOID.test(name) && !/\/\s*$/.test(m[3])) {
      const l = /\slang="([^"]*)"/i.exec(m[3]);
      stack.push({ name, lang: l ? l[1] : cur() });
    }
  }
  flush(src.length);
  return out;
}
/* Combien de fois `sub` paraît dans `s` : un avis se dit une fois, pas deux. */
const count = (s, sub) => s.split(sub).length - 1;

/* Ce qu'une fonction des tables fr et en reçoit dans un test : un nombre par argument, pris
   dans `nums` ; paceNote, comme à l'écran, un rythme fait du premier et du dernier ; pathTitle,
   le premier pour le nombre d'unités et les niveaux du cours, A1 seul s'il vaut 1, A1 et A2 au-delà (D59). */
const argsOf = (k, f, nums) => k === 'paceNote' ? [{ mins: nums[0], cap: nums[nums.length - 1] }]
  : k === 'pathTitle' ? [nums[0], ['A1', 'A2'].slice(0, nums[0])]
  : nums.slice(0, f.length);

module.exports = { text, joined, runs, count, argsOf };
