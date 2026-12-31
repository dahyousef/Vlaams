/* Les sources du cours (D80, D87), depuis les réglages : la voix des enregistrements, puis chaque source
   qu'ATTRIBUTION.md nomme, avec sa licence et un lien vers sa liste entière dans le dépôt, qui est public. Une source
   ajoutée là s'ajoute ici : test/screens.js relit les titres d'ATTRIBUTION.md. La voix n'est nommée que sur une page qui
   joue ses enregistrements (NL.recordings.on()) : artifact.html parle avec la voix de l'appareil. */
NL.screens.bronnen = (function () {
  'use strict';
  const esc = NL.util.esc, t = NL.t;
  const REPO = 'https://github.com/dahyousef/Vlaams/blob/main/';
  /* Le crédit de la voix, mot pour mot celui d'ATTRIBUTION.md : il ne se traduit pas (test/player.js compare les deux). */
  const CREDIT = 'Voice: Piper nl_BE-nathalie-medium; base model trained on Hi-Fi TTS (NVIDIA, CC BY 4.0, https://www.openslr.org/109/), reader Cori Samuel (LibriVox)';
  /* Une source : son titre et son texte, deux clés de NL.t lues au dessin, et ses liens, [clé du libellé, adresse]. */
  const VOICE = {
    id: 'voice', titleKey: 'creditsVoice', bodyKey: 'creditsVoiceBody', credit: CREDIT,
    links: [['creditsCard', REPO + 'docs/attribution/piper-nl_BE-nathalie-medium.MODEL_CARD'], ['creditsHifi', 'https://www.openslr.org/109/']]
  };
  const SOURCES = [
    {
      id: 'tatoeba', titleKey: 'creditsTatoeba', bodyKey: 'creditsTatoebaBody',
      links: [['creditsListExamples', REPO + 'docs/attribution/tatoeba.tsv'], ['creditsListA1', REPO + 'docs/attribution/tatoeba-phrases.tsv'],
        ['creditsListA2', REPO + 'docs/attribution/tatoeba-phrases.a2.tsv'], ['creditsLicence', 'https://creativecommons.org/licenses/by/2.0/fr/']]
    },
    {
      id: 'wiktionary', titleKey: 'creditsWiktionary', bodyKey: 'creditsWiktionaryBody',
      links: [['creditsListNouns', REPO + 'test/data/dehet.tsv'], ['creditsSource', 'https://kaikki.org/dictionary/Dutch/'],
        ['creditsLicence', 'https://creativecommons.org/licenses/by-sa/3.0/']]
    },
    {
      id: 'opentaal', titleKey: 'creditsOpenTaal', bodyKey: 'creditsOpenTaalBody',
      links: [['creditsListWords', 'https://github.com/OpenTaal/opentaal-wordlist'],
        ['creditsLicence', 'https://github.com/OpenTaal/opentaal-wordlist/blob/master/LICENSE.txt']]
    },
    { id: 'texts', titleKey: 'creditsTexts', bodyKey: 'creditsTextsBody', links: [] }
  ];

  /* `of` : la source, dite à qui n'entend que le lien. */
  const link = (label, url, of) => '<a href="' + esc(url) + '" target="_blank" rel="noopener"' + (of ? ' aria-label="' + label + ' (' + of + ')"' : '') + '>' + label + '</a>';
  const card = s => '<section class="card credit" data-source="' + s.id + '">' +
    '<h2>' + t[s.titleKey] + '</h2><p>' + t[s.bodyKey] + '</p>' +
    NL.ui.ifText(s.credit, 'p', 'credit-line', 'en') +
    (s.links.length ? '<p class="credit-links">' + s.links.map(l => link(t[l[0]], l[1], t[s.titleKey])).join('') + '</p>' : '') +
    '</section>';

  return {
    render() {
      return '<div class="wrap">' +
        '<button class="backlink" data-go="meer">' + NL.ui.I.back + ' ' + t.back + '</button>' +
        '<section class="card lead slim"><span class="eyebrow">' + t.setCredits + '</span>' +
        '<h1>' + t.creditsTitle + '</h1><p>' + t.creditsBody + '</p>' +
        '<p class="credit-links">' + link(t.creditsAll, REPO + 'ATTRIBUTION.md') + '</p></section>' +
        (NL.recordings.on() ? [VOICE] : []).concat(SOURCES).map(card).join('') +
        '</div>';
    }
  };
})();
