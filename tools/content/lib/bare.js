/* Le néerlandais du cours que sa prose écrit nu, et ce que le kit en refuse à Check, écrits une fois pour chaque
   genre : les refus de test/lang.js 6d.3 et 6d.4 pour un mot qu'une ligne ajouterait au néerlandais du cours, et
   celui de « hoe lang » en deux mots, que test/content.js refuse (le cours écrit la durée « hoelang », #128).
   Chaque texte est rendu sans le champ qui le précède : qui l'appelle le fait précéder du sien.

     const { bareOf, bareRefusals, wordRefusal, proseBare, hoeLangRefusal, registerRefusal } = require('./bare');
     bareOf(C)               { dutch, bare } : les mots du cours, et chaque mot que 6d.4 lirait comme du
                             néerlandais laissé nu, avec le premier champ qui l'écrit ; lu une fois par cours
     bareRefusals(B, words)  les refus de 6d.3 et 6d.4 pour des mots (B = bareOf(C)), un par mot, dans leur
                             ordre, sans ceux que le cours enseigne déjà (B.dutch)
     wordRefusal(B, w)       le refus d'un mot : 6d.3 (QUOTE_OK) d'abord, puis 6d.4 ; '' sinon
     proseBare(B, w)         le refus de 6d.4 seul, pour un mot que B.bare tient
     hoeLangRefusal(at)      le refus de « hoe lang », at nommant le champ
     registerRefusal(where, item)  le refus d'un libellé de registre faux sur un « u » (item : { nl, fr, en }) ; null sinon
     straightRefusal(at, side, text)  le refus d'une apostrophe droite dans une traduction que le cours écrit ou change
                             (side : en ou fr) ; null sinon

   La règle de « hoe lang » reste dans test/lib/text.js : test/content.js la lit aussi, et rien sous test/, hors
   de test/tools/, ne requiert tools/. Ce module n'écrit que le refus (hoeLangRefusal) ; qui teste la règle la requiert de là. */
const path = require('path');
const tree = require(path.join(__dirname, '..', '..', '..', 'test', 'lib', 'tree'));
const { dutchWords } = require(path.join(__dirname, '..', '..', '..', 'test', 'lib', 'dutch'));
const { QUOTED_FIELDS, HTML_FIELDS, QUOTE_OK, names, bareDutch } = require(path.join(__dirname, '..', '..', '..', 'test', 'lib', 'quoted'));
const { hasU, uTag } = require(path.join(__dirname, '..', '..', '..', 'test', 'lib', 'text'));

/* Le néerlandais du cours que la prose du cours écrit nu, en français et en anglais (test/lang.js 6d.4) :
   dutch, les mots du cours, et bare, chaque mot que 6d.4 lirait comme du néerlandais laissé nu, une fois
   qu'il en serait, avec le premier champ qui l'écrit. Une ligne qui l'ajouterait au cours ferait échouer 6d.4 à Merge. */
const memo = new WeakMap();
function bareOf(C) {
  if (!memo.has(C)) {
    const NL = C.NL, dutch = dutchWords(NL), named = names(NL), bare = new Map();
    tree.visitCourse(NL.content, (x, key, where) => {
      if (!x || typeof x !== 'object' || typeof x.fr !== 'string' || typeof x.en !== 'string') return;
      if (QUOTED_FIELDS.indexOf(key) < 0 && HTML_FIELDS.indexOf(key) < 0) return;
      bareDutch(NL, { has: () => true }, named, key, NL.content.fill(x.fr), NL.content.fill(x.en)).bare.forEach(w => {
        if (!dutch.has(w) && !bare.has(w)) bare.set(w, where);
      });
    });
    memo.set(C, { dutch, bare });
  }
  return memo.get(C);
}

/* Le refus de 6d.4 : w deviendrait du néerlandais du cours, et la prose du cours l'écrit nu (B.bare). */
const proseBare = (B, w) => '« ' + w + ' » would become Dutch of the course, and ' + B.bare.get(w) + ' writes it bare in French and in English (test/lang.js 6d.4)';

/* Le refus d'un mot qui deviendrait du néerlandais du cours : un mot de QUOTE_OK (test/lib/quoted.js), dont 6d.3
   refuserait alors l'exception, puis un mot que la prose plus ancienne écrit nu (6d.4) ; '' pour un autre mot. */
function wordRefusal(B, w) {
  if (QUOTE_OK[w]) return '« ' + w + ' » would become Dutch of the course, and test/lang.js 6d.3 then refuses its QUOTE_OK exception (test/lib/quoted.js)';
  return B.bare.has(w) ? proseBare(B, w) : '';
}

/* Ce que 6d.3 et 6d.4 refuseraient à Merge pour des mots de néerlandais, une fois par mot. Un mot que le cours
   enseigne déjà (B.dutch) n'est pas refusé. */
const bareRefusals = (B, words) => [...new Set(words)].filter(w => !B.dutch.has(w)).map(w => wordRefusal(B, w)).filter(m => m);

/* Le refus de « hoe lang » en deux mots (hoeLang) : at nomme le champ. */
const hoeLangRefusal = at => at + ' writes « hoe lang »: the course writes the duration « hoelang » (#128)';

/* Le refus d'une étiquette de registre fausse : un « u » que l'anglais glose you avec un libellé (formal|informal) qui n'est
   pas celui du français (uTag, test/content.js §6). where nomme le champ, item porte { nl, fr, en } ; null quand il n'y a rien à refuser. */
const registerRefusal = (where, item) => (hasU(item.nl) && /\((formal|informal)/.test(item.en) && item.en.indexOf(uTag(item.fr)) < 0
  ? where + '.en: « ' + item.nl + ' » says u and its English carries a register label: the label must be « ' + uTag(item.fr) + ' »' : null);

/* Le refus d'une apostrophe droite dans une traduction que le cours écrit (D17) ou change (D109) : at nomme la phrase, side la
   langue (en ou fr), text la traduction ; null quand elle n'en a pas. Un côté laissé tel que Tatoeba l'écrit ne passe pas ici. */
const straightRefusal = (at, side, text) => (/'/.test(text) ? at + ': ' + side + ', written or edited for the course, writes a straight apostrophe « \' »: write « ’ »' : null);

module.exports = { bareOf, bareRefusals, wordRefusal, proseBare, hoeLangRefusal, registerRefusal, straightRefusal };
