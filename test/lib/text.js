/* Ce que le kit de contenu (tools/content/) et test/content.js lisent d'un texte, écrit une
   fois : une forme sur une ligne, ses chiffres et ses {jetons}, ses citations.

     const { QUOTES, oneLine, sig, hoeLang, untoken, quotes, strayQuotes, hasU, uTag, vouvoie, citesKunde, wrongKunde, ownKey } = require('./lib/text');
     QUOTES          les guillemets de chaque langue : fr « », en “ ”
     ownKey(o, k)    vrai quand l'objet o a la clé k en propre, pas par son prototype
     oneLine(s)      vrai pour une chaîne non vide, sans blanc autour, sans \r ni \n
     sig(s)          les chiffres et les {jetons} d'un texte, triés : deux textes qui disent la
                     même chose, en fr et en en, ont la même
     hoeLang(s)      vrai quand un texte écrit « hoe lang » en deux mots : le cours écrit la durée « hoelang » (#128)
     untoken(s)      le texte, chaque {jeton} remplacé par un blanc
     quotes(s, l)    les citations d'un texte de langue l : { quoted, outside, why }, voir plus bas
     hasU(nl)        vrai si le néerlandais dit u ou uw (en Flandre, u est aussi le tutoiement)
     uTag(fr)        l'étiquette que l'anglais « you » d'un tel texte porte : « (informal, Flemish u) » quand
                     le français tutoie, « (formal) » sinon
     strayQuotes(s, l, banned)
                     la raison qu'un texte de langue l écrit les guillemets de l'autre langue,
                     ou l'un des signes de banned ; '' sinon. Elle ne nomme pas le texte : qui
                     l'appelle la fait précéder du nom de son champ (fr, note.fr)
     vouvoie(fr)     vrai quand un français de conversation vouvoie l'apprenant : « vous », « votre », « vos »,
                     « dites », « faites » ou un impératif en -ez (hors « chez », « assez », « nez » et « rendez-vous »).
                     Ce qui rend le u d'un néerlandophone garde « vous » : une parenthèse qui traduit une citation
                     en u ou en « alstublieft » est ôtée avant la lecture
     citesKunde(s)   vrai quand une citation de s (« » ou “ ”) dit « kunde » comme un mot
     wrongKunde(s)   vrai quand s cite « kunde » et un « u » (hasU) sans citer « kunt ge » : « kunde » est
                     « kunt ge » contracté, pas « kunt u » (#12) */

const QUOTES = { en: ['“', '”'], fr: ['«', '»'] };
const ownKey = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const oneLine = s => typeof s === 'string' && s !== '' && s === s.trim() && !/[\r\n]/.test(s);
const sig = s => (String(s).match(/\d+|\{[a-z]+\}/g) || []).sort().join('|');
const hoeLang = s => /\bhoe\s+lang\b/i.test(s);
const untoken = s => String(s).replace(/\{[a-z]+\}/g, ' ');

/* Un texte et ses citations entre les guillemets de sa langue. quoted : les passages cités,
   rognés. outside : le texte hors citations, chacune remplacée par « # », pour que la
   ponctuation qu'elle porte ne compte pas. why : '' quand chaque guillemet a sa paire, sinon la
   première faute dans l'ordre du texte, en anglais comme les raisons du kit. Les guillemets de
   l'autre langue ne comptent pas ici : strayQuotes les lit. */
function quotes(s, l) {
  const [open, close] = QUOTES[l], quoted = [];
  let depth = 0, cur = '', outside = '', why = '';
  const fail = r => { why = why || r; };
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === open) {
      if (depth) fail(s.indexOf(close, i) >= 0 ? 'a quote inside a quote' : 'a ' + open + ' never closed');
      depth = 1; cur = '';
    } else if (ch === close) {
      if (!depth) fail('a ' + close + ' with no ' + open + ' before it');
      else if (!cur.trim()) fail('an empty quote');
      else { quoted.push(cur.trim()); outside += '#'; }
      depth = 0;
    } else if (depth) cur += ch;
    else outside += ch;
  }
  if (depth) fail('a ' + open + ' never closed');
  return { quoted, outside, why };
}

/* Chaque langue ne cite qu'avec ses guillemets : la raison, en anglais comme celles du kit,
   qu'un texte de langue l écrit ceux de l'autre langue ou l'un des signes de banned, '' sinon.
   Elle ne nomme pas le texte : qui l'appelle la fait précéder du nom de son champ. open.js
   passe le guillemet droit dans banned ; explain.js le refuse d'une autre raison. */
const strayQuotes = (s, l, banned) => (QUOTES[l === 'fr' ? 'en' : 'fr'].concat(banned || []).some(m => s.indexOf(m) >= 0) ?
  'quotes with ' + QUOTES[l].join(' ') + ' only' : '');

/* Le u/uw glosé « you » : c'est le français qui dit si u tutoie. */
const hasU = nl => /(^|[^a-zà-ÿ])uw?(?![a-zà-ÿ])/i.test(nl);
const frTu = fr => /(^|[^a-zà-ÿ])((tu|te|toi|ton|ta|tes)(?![a-zà-ÿ])|t['’])/i.test(fr);
const uTag = fr => (frTu(fr) ? '(informal, Flemish u)' : '(formal)');

const EZ_OK = ['chez', 'assez', 'nez'];
const vouvoie = fr => {
  const s = String(fr).replace(/rendez-vous/gi, '')
    .replace(/«([^«»]*)»\s*\(([^()]*)\)/g, (m, nl) => hasU(nl) || /alstublieft/i.test(nl) ? '' : m);
  return /(^|[^a-zà-ÿ])(vous|votre|vos|dites|faites)(?![a-zà-ÿ])/i.test(s) ||
    (s.match(/[a-zà-ÿ]+ez(?![a-zà-ÿ])/gi) || []).some(w => EZ_OK.indexOf(w.toLowerCase()) < 0);
};

/* Une note qui cite « kunde » à côté d'un « u » (« kunt u ») cite aussi « kunt ge » : voir test/content.js. */
const cited = s => Array.from(String(s).matchAll(/[«“]([^«»“”]*)[»”]/g), m => m[1]);
const says = (q, w) => new RegExp('(^|[^a-zà-ÿ])' + w + '(?![a-zà-ÿ])', 'i').test(q);
const citesKunde = s => cited(s).some(x => says(x, 'kunde'));
const wrongKunde = s => { const q = cited(s); return citesKunde(s) && q.some(hasU) && !q.some(x => says(x, 'kunt ge')); };

module.exports = { QUOTES, oneLine, sig, hoeLang, untoken, quotes, strayQuotes, hasU, uTag, vouvoie, citesKunde, wrongKunde, ownKey };
