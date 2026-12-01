/* Les textes de Lezen : un texte par unité, sous l'id de l'unité (bakker…), une liste de phrases. Une
   phrase porte son néerlandais (nl), jetons non remplis, ses traductions française et anglaise (fr,
   en), écrites ensemble, et words : pour chaque mot de nl, dans l'ordre où NL.content.textWords les
   lit, l'id de l'élément du cours qu'il est, sa propre glose { fr, en }, ou null pour un nom, un
   nombre ou un jeton. src/content/index.js lit cette table comme NL.content.unitTexts, et
   NL.content.texts() la rend remplie. test/content.js tient chaque texte à ses règles
   (test/lib/texts.js : D34, D35). Merge du genre texts (tools/content/kinds/texts.js) la récrit :
   un texte change par sa ligne, jamais à la main. */
NL.content.byDutch = NL.content.byDutch || {};
NL.content.byDutch['texts'] = {
};
