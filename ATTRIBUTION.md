# Sources

## Wiktionnaire néerlandais — genre des noms

`test/data/dehet.tsv` est une table dérivée du Wiktionnaire néerlandais, via
l'extraction lisible par machine de [kaikki.org](https://kaikki.org/dictionary/Dutch/).

Elle ne contient que des **faits** : un nom, et son genre grammatical (`de`,
`het`, ou les deux quand les deux sont attestés). Aucune définition, aucun
exemple, aucune phrase n'en est tirée — rien de ce qui relève de la rédaction.
Le fichier source de 256 Mo n'est pas versionné ; seule la table dérivée l'est.

Régénérer :

```sh
curl -o nl.jsonl https://kaikki.org/dictionary/Dutch/kaikki.org-dictionary-Dutch.jsonl
node test/tools/build-dehet.js nl.jsonl
```

Le Wiktionnaire est publié sous CC BY-SA 3.0. Le crédit est donné ici par
correction, et parce qu'un fichier de données doit toujours dire d'où il vient.

## Wiktionnaire — sens marqués belges, et les entrées avec leur genre

`tools/content/kaikki.js` tire du même fichier de kaikki.org, épinglé dans
`tools/content/lib/cache.js` (adresse, date, taille, sha256), deux extraits :
les sens que le Wiktionnaire marque belges ou flamands (`belgian.tsv`), et
chaque entrée avec sa nature, son genre et la première glose de chacun de ses
sens (`senses.tsv`). Les deux restent dans `.cache/`, ignoré par git. Le premier
ne sert qu'à vérifier la preuve `wiktionary:<lemme>` d'une forme flamande
proposée pour `src/content/be.js` ; le second, la preuve `wiktionary:<lemme>`
d'un mot nouveau proposé pour un lexique, dont la nature (`pos`) s'accorde.
Rien n'en entre dans un fichier versionné, sauf le lemme qu'une preuve cite :
un **fait**, ce mot existe, ou est marqué belge. Aucune glose, aucun exemple : le
sens d'un mot du cours est écrit pour le cours, le lemme cité dit seulement d'où
il vient.

Régénérer :

```sh
node tools/content/fetch.js . kaikki/nl.jsonl
node tools/content/kaikki.js .
```

## Wiktionnaire — la prononciation des mots

`tools/audio/` compare la lecture que la voix ferait de chaque mot du cours à la prononciation
que donne le même extrait de kaikki.org (`kaikki/nl.jsonl`), avant de faire un enregistrement. Là
où elles diffèrent d'une façon que la règle nomme, la lecture est corrigée. Ce que la correction
prend au Wiktionnaire est un **fait** sur le mot : quelle voyelle porte l'accent, ou un son.
`tools/audio/words.tsv` donne pour chaque mot la ligne de l'outil de lecture, la ligne corrigée,
le nom de l'entrée consultée et le nombre de sons qui diffèrent encore ;
`tools/audio/corrections.tsv`, les lignes corrigées. Aucune prononciation du Wiktionnaire n'y est
recopiée.

## Tatoeba — phrases d'exemple

Les phrases de `src/content/sourced.js` dont le `src` est un numéro viennent de
[Tatoeba](https://tatoeba.org), avec leur traduction anglaise et française, ou l'une
des deux : l'autre est alors écrite pour le cours (D17).
Ce sont des textes, pas des faits : Tatoeba les publie sous
[CC BY 2.0 FR](https://creativecommons.org/licenses/by/2.0/fr/), et le crédit
est ici une condition de la licence. `docs/attribution/tatoeba.tsv` le donne
phrase par phrase : le numéro et l'auteur de la phrase néerlandaise, de sa
traduction anglaise et de sa traduction française, et la mention d'une
traduction adaptée : `adapted` nomme sa langue (`en`, `fr` ou `en fr`), et une
traduction écrite pour le cours, que Tatoeba n'a pas, s'y lit `-` dans ses deux colonnes. La fusion du genre `examples` (`tools/content/merge.js`)
le réécrit en entier. Une phrase dont le `src` vaut `gen` est écrite pour le
cours, et n'y figure pas.
Les phrases des unités 13 à 56 (`src/content/phrases.a1c.js` et `src/content/phrases.a2.js`, leur `src` un numéro) viennent de
Tatoeba de même, et `docs/attribution/tatoeba-phrases.tsv` (unités 13 à 34) et `docs/attribution/tatoeba-phrases.a2.tsv`
(unités 35 à 56), que la fusion du genre `phrases` ou `phrases-a2` réécrit en entier, les créditent une à une, sous leur
unité, dans les mêmes colonnes.

Les fichiers de Tatoeba, ceux du 7 novembre 2026, sont épinglés dans `tools/content/lib/cache.js` et
restent dans `.cache/`, ignoré par git ; `tools/content/tatoeba.js` en tire les
phrases traduites dans l'une des deux langues au moins, que les outils de contenu classent, celles traduites dans les deux d'abord.

Régénérer :

```sh
node tools/content/fetch.js . tatoeba
node tools/content/tatoeba.js .
```

## OpenTaal — formes de mots

`test/data/nl-words.txt.gz` est la liste de mots d'[OpenTaal](https://github.com/OpenTaal/opentaal-wordlist),
mise en minuscules, triée et compressée : environ 410 000 formes, flexions
comprises. Elle ne contient que des **faits** — une forme existe, ou non — et
sert au contrôle d'orthographe de `test/content.js`. Aucune définition n'en est
tirée.

Régénérer :

```sh
node test/tools/build-wordlist.js
```

La liste est publiée sous licence [BSD révisée](https://opensource.org/license/bsd-3-clause) et [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), au choix ; le fichier de licence d’OpenTaal est [`LICENSE.txt`](https://github.com/OpenTaal/opentaal-wordlist/blob/master/LICENSE.txt). Le crédit
est donné ici pour la même raison que ci-dessus.

## Les textes de *Lezen*

Les textes de `src/content/texts.js`, un par unité, et leurs traductions sont écrits
pour le cours : ils ne viennent d'aucune source et n'imposent aucune licence. Chaque
mot qui n'est pas un nom propre, un nombre ou un jeton y est relu contre l'orthographe
d'OpenTaal, comme le reste du contenu.

## Piper — la voix des enregistrements

Les enregistrements de `audio/` sont faits par `tools/audio/`, avec une voix de
synthèse : la voix [Piper](https://github.com/OHF-Voice/piper1-gpl)
`nl_BE-nathalie-medium`. Le crédit :

> Voice: Piper nl_BE-nathalie-medium; base model trained on Hi-Fi TTS (NVIDIA, CC BY 4.0, https://www.openslr.org/109/), reader Cori Samuel (LibriVox)

La fiche de la voix, telle que Piper la publie, est versionnée à l'octet près :
`docs/attribution/piper-nl_BE-nathalie-medium.MODEL_CARD`. Elle donne sa langue,
`nl_BE`, la licence de ses propres données, CC0
(<https://github.com/OHF-Voice/voice-datasets>), et sa base : la voix
`hifi_tts_92`, à partir de laquelle elle est affinée.

Cette base est entraînée sur les lectures de Cori Samuel, lectrice 92 de Hi-Fi
TTS, un jeu de données tiré de livres audio de LibriVox et publié sous
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) : « Hi-Fi Multi-Speaker
English TTS Dataset », Bakhturina, Lavrukhin, Ginsburg et Zhang, 2021,
<https://arxiv.org/abs/2104.01497>. La fiche de la base nomme NVIDIA Corporation
avec cette licence.

Piper écrit que toute voix affinée à partir de `hifi_tts_92` porte l'obligation
de créditer Hi-Fi TTS, et demande de créditer le jeu de données de la base
([`LICENSING.md`](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/LICENSING.md),
[`COMMERCIAL_USE.md`](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/COMMERCIAL_USE.md)).
Le crédit est donné ici à ce titre, pour la voix comme pour les enregistrements
qu'elle a faits.

La voix elle-même n'est pas versionnée : ses deux fichiers et sa fiche sont
épinglés dans `tools/audio/lib/pins.js` (adresse, date, taille, sha256) et
restent dans `.cache/`, ignoré par git.

Deux autres outils contrôlent les enregistrements, et rien d'eux n'est livré ni
versionné : le reconnaisseur Whisper large-v3-turbo (OpenAI, licence MIT), qui écrit
ce qu'il entend de chaque enregistrement de deux mots ou plus, et une seconde voix
Piper, `nl_BE-rdh-medium`, qui dit la même chose quand il ne rend pas le texte. Leurs
fichiers sont épinglés dans `tools/audio/lib/pins.js` et restent dans `.cache/` ; ce
que le reconnaisseur a écrit est dans `tools/audio/records.tsv` et `held.tsv`, et
aucun son de la seconde voix n'est gardé.

Régénérer :

```sh
node tools/audio/fetch.js . voice/MODEL_CARD
cp .cache/voice/MODEL_CARD docs/attribution/piper-nl_BE-nathalie-medium.MODEL_CARD
```

Les enregistrements ne se régénèrent pas à l'identique : la voix ne rend pas deux
fois les mêmes octets. `tools/audio/README.md` dit comment l'outil les fait, et
ce qu'il refait.
