# Comment Vlaams est testé

## Lancer toute la suite

```sh
sh test/run-all.sh
```

Build, puis chaque test, dans l'ordre. C'est la même commande que la CI : il
n'y a qu'une seule liste. Il faut Node et un `sh` (sous Windows, celui de Git).

| Test | Ce qu'il vérifie |
| --- | --- |
| `smoke.js` | Le contenu, l'échelle, chaque type d'exercice, la notation, la qualité des leurres (ceux que « Comment le dit-on ici ? » tire au hasard, chaque item tiré sans ses leurres écrits : la forme que l'exercice propose pour un autre item du même genre, jamais une réponse juste, et jamais une bonne option seule à porter un article, ou seule à n'en pas porter), l'orthographe ; que le build ne garde aucune des chaînes d'interface néerlandaises connues non traduites, qu'il déclare `<html lang="en-GB">` et porte la description anglaise (l'anglais est l'affichage par défaut ; `lang.js` contrôle les deux tables d'interface), et que `index.html` et `artifact.html` en sortent en LF, sans retour chariot ; et les gardes qui relisent les sources et les suites comme du texte, listées sous « Les gardes de `smoke.js` » |
| `helpers.js` | Les aides de `test/lib` dont chaque suite dépend sans les voir : les minuteurs `'held'` du faux navigateur suivent les règles d'un vrai tour (rien ne part avant `B.tick()`, puis tout part dans l'ordre de pose ; `clearTimeout` retire un minuteur avant le tour ou pendant ; un minuteur posé pendant le tour attend le suivant), `B.waiting()` compte ceux qui attendent, une erreur dans l'un d'eux sort de `B.tick()` une fois les autres partis, et un mode de minuteurs inconnu échoue en se nommant ; `onTimerError` ne sert qu'aux minuteurs `'sync'`, dont il reçoit l'erreur que, sans lui, ils ignorent, et échoue en se nommant à côté d'un autre mode ; `prepare` part juste avant `src/app.js`, les autres sources chargées, et échoue sur une page qui ne charge pas `src/app.js` ; `joined()` ôte chaque balise sans rien à sa place, là où `text()` met une espace (`test/lib/langs.js`) |
| `lang.js` | La langue d'affichage (contrôles 2 à 6) : le cours chargé tel quel puis « apparié » (un anglais factice par sens et par texte), aucune chaîne d'interface hors des deux tables, mêmes clés, même forme, mêmes chiffres et mêmes `{…}` dans `fr.js` et `en.js`, aucun écran qui mêle les langues (et là, les séances montrent tout le cours à chaque échelon, et le contrôle échoue si elles n'y arrivent plus), le réglage, le changement qui attend la fin de la séance et l'avis qui l'annonce (un écran ouvert dans le tour où l'avis s'est levé le montre encore, un écran d'un tour suivant ne le montre plus ; deux avis levés dans un même tour n'attendent qu'un minuteur, et chaque essai part d'un tour fini), ce que la restauration et la remise à zéro gardent, et le néerlandais du cours déclaré comme tel (`lang`), chaque balise prise dans la table de `gloss.js` (`fr`, `en-GB`, `nl-BE`), le sens montré dans l'autre langue marqué comme tel, à l'écran (jusqu'aux exemples d'une règle et aux lignes d'une fiche) et dans chaque exercice du registre, ce que le micro entend déclaré `nl-BE` (le texte provisoire, ce qu'il a entendu, les mots comparés : séance, nazeggen, conversation), la zone où l'on tape une réponse libre déclarée `nl-BE`, au verdict (une phrase du cours y est plantée), sans aucun texte de la page sous elle, attribut compris, et sa consigne à l'écran dans la langue de la page, à la question comme au verdict (#155), la langue où chaque exercice pose et répond (`asks`, `answers` : sur chacun, et lus par le pied, qui en tire la langue de la réponse et la ligne du sens), et ce que chacun dit avoir reçu de la personne (`given`, sur chacun), l'avis sur doctor et compte, la recherche par l'un ou l'autre sens, les mots transparents (2b, 5e : qu'une précision française ne change rien, qu'une précision anglaise garde un faux ami), `wordClass` et `gloss.option` sur des sens à parenthèses, et les guillemets (6d) : ce que la prose du cours et le piège d'un faux ami citent entre « » ou “ ” déclaré `nl-BE` sur chaque écran qui les montre, dans le pied d'une réponse fausse comme ailleurs, le néerlandais d'un titre (`title`, `h`), qui porte `class="nl"` sans guillemets, déclaré `nl-BE` sur chaque écran qui le montre, celui de la page de / het et de sa tuile, le texte de l'apprenant (`{naam}`, `{stad}`, `{bedrijf}`) échappé sur chaque écran qui le montre, et ce qui est cité, jusque dans les tables des sons et des faux amis, relu contre le néerlandais du cours, les exceptions de `QUOTE_OK` chacune avec sa raison, une note de mot ou de phrase relue comme le kit la vérifie (une citation qu'elle fait dans ses deux langues et dont l'orthographe connaît chaque forme est du néerlandais, même hors du cours), et rien d'autre, et le néerlandais du cours qu'une prose laisse nu quand le français et l'anglais l'écrivent tous deux hors de `nl-BE`, les exceptions de `SHARED_OK` chacune avec sa raison, et le gras de la table des sons, lu sur son écran : le néerlandais (l'orthographe du son enseigné, la syllabe accentuée d'un exemple) déclaré `nl-BE`, la lettre ou le mot auquel on compare le son (français, une fois le w anglais) laissé nu et nommé dans `SOUND_OK` avec sa raison (« le u de tu » est le u français, que le contrôle 6 ne prend pas pour du néerlandais), et la tête de chaque ligne, le nom du son, dont seule l'orthographe néerlandaise, celle qu'un exemple de la ligne écrit, est déclarée `nl-BE` (« accent tonique » et le « final » de « -en final » sont du français) ; elle ne voit pas le néerlandais nu qu'un seul côté écrit, ni celui d'une table écrite dans une seule langue (le texte des sons hors de son gras, les faux amis), ni celui que le cours n'enseigne pas, ni un mot anglais cité qui s'écrit comme un mot du cours (« slim », « door »), ni un mot anglais ou français que l'orthographe connaît aussi et qu'une note cite dans ses deux langues (« on », « has »). C'est le plus long contrôle de la suite : il écrit une ligne par parcours des écrans, au fil des échelons, et échoue s'il reste sans rien écrire plus de la moitié du silence que `wait-suite.sh` prend pour une suite pendue (#177) |
| `dehet.js` | Chaque nom du cours confronté au Wiktionnaire : `de` ou `het`, sur la fiche **et** dans ses phrases d'exemple (les noms que le Wiktionnaire ignore, vérifiés à la main, sont dans `VERIFIED` de `test/lib/dehet.js`, avec leur raison : le Check des genres `words` et `words-a2` le lit aussi) ; le cours chargé par `browser.open`, sans `src/app.js`, comme dans les autres suites |
| `content.js` | L'orthographe contre 410 000 formes néerlandaises, qu'elle lise un nombre écrit en un seul mot (`numeral`, `test/lib/spelling.js` : de 1 à 999 000, des formes lues et des formes refusées ; le garde de séquence ne le lit pas : il ne connaît un nombre que si une unité l'écrit ou si c'est le trou de l'exercice), que chaque exercice promis se construise vraiment, que l'exemple de chaque réponse libre coche chacun de ses besoins et que chaque besoin ait sa réponse manquée (`miss`), qui le manque, lui seul, que les deux budgets qui restent (`AHEAD_BUDGET`, `HOLLOW_BUDGET`) valent le compte qu'ils épinglent dans les deux sens, que les leurres, les explications et les textes n'aient plus de budget : aucun item ni aucune unité n'en manque (la forme stricte de `main`), qu'une phrase d'exemple n'emprunte pas de vocabulaire à une unité ultérieure, que la durée s'écrive « hoelang » et jamais « hoe lang » (#128), et qu'un mot ou une phrase listé dans deux unités dise la même chose et ne soit qu'un item, dont le second listage est un alias ; les tables indexées par le néerlandais (`TABLES`, `src/content/index.js`) : chacune chargée, chaque clé le néerlandais d'un mot ou d'une phrase du cours, et ce qu'une table pose (`be`, `note`, `also`), qu'aucun lexique n'écrit plus ; les phrases sourcées (`src/content/sourced.js`, chargé juste avant `examples.js`) : chaque clé un mot du cours qui n'a pas de phrase écrite à la main, une ou deux phrases à cinq champs (`nl`, `fr`, `en`, `gap`, `src`) d'une ligne chacun, sans blanc autour, `src` le numéro d'une phrase de Tatoeba ou `gen`, un trou que le texte à trous sait cacher, ni jeton ni nom par défaut, chaque phrase de Tatoeba créditée dans `docs/attribution/tatoeba.tsv`, qui ne crédite qu'elles (une traduction écrite pour le cours y vaut « - » dans ses deux colonnes et sa langue dans `adapted`, D17) ; les phrases prises dans Tatoeba pour les unités 13 à 56 (`src/content/phrases.a1c.js` et `src/content/phrases.a2.js`, leur `src` un numéro) : chacune créditée une fois dans le fichier de son niveau, `docs/attribution/tatoeba-phrases.tsv` pour A1 et `docs/attribution/tatoeba-phrases.a2.tsv` pour A2, sous son unité, qui ne crédite qu'elles, dans les mêmes huit colonnes (une phrase d'A2 créditée dans le seul fichier d'A1 est refusée ; le contrôle est d'abord essayé sur des crédits plantés) ; aucune forme que le cours n'a pas encore enseignée à l'unité de leur mot, ce mot et sa lacune exceptés, pas même la forme fléchie d'un mot vu (#12, récit 39), et une table d'une seule phrase qui donne à son mot le texte à trous ; le contrôle 5 : chaque id garde son néerlandais, le 6 : l'anglais qui reste dû ; un « u » ou « uw » néerlandais glosé « you » porte « (informal, Flemish u) » quand le français tutoie, « (formal) » sinon ; le français qu'une conversation adresse à l'apprenant (`blurb`, `outro`, la consigne et l'indice d'un tour, la note d'un choix) le tutoie, comme les six premières, et seule la traduction d'un u néerlandais garde « vous » (#135) ; une note de mot ou de phrase qui cite « kunde » à côté d'un « u » cite aussi « kunt ge », dont il est la contraction ; un `<i>` d'une explication de grammaire qui se lit pareil en français et en anglais est du néerlandais, et porte `class="nl"`, que `NL.gloss.prose` déclare `nl-BE` ; les textes de *Lezen* (`src/content/texts.js`, lu comme `NL.content.unitTexts`, D34–D36) : chacun sous l'id d'une unité, de 40 à 150 mots dans les unités 1 à 6, de 80 à 150 dans les unités 7 à 34 et de 100 à 150 dès l'unité 35 (`floor` de `test/lib/texts.js`, que le Check du genre `texts` lit aussi, D50), chaque phrase en `nl`, `fr` et `en` d'une ligne, sans apostrophe droite, guillemet droit ni chevron, aux mêmes chiffres et jetons, chaque mot de `nl` nommant l'item du cours qu'il est (une phrase seulement si elle l'écrit), sa propre glose quand aucun item d'un mot, article compris, ne l'enseigne, ou `null` pour un jeton, un nombre ou un nom, cinq mots au plus hors des unités 1 à *n*, chacun connu de l'orthographe, et aucun nom par défaut, même glosé ; à part (`refs`, #161), le meilleur item : un mot qu'enseigne un item d'un seul mot déjà vu ne nomme pas une phrase, ni « de » ou « het » devant un nom déjà vu de cet article, et un article ne nomme qu'un nom, hors ce nom derrière l'autre article (« de ramen » nomme bien « het raam »), sauf les mots à plusieurs sens (`SENSES`), montré sur des phrases cassées exprès ; chaque règle d'abord montrée sur un texte cassé exprès (`test/lib/texts.js`, que le Check du genre `texts` lit aussi) ; la fiche de grammaire (`grammatica`) : la première ligne du groupe « Word order » met la manière entre le temps et le lieu (« sujet - verbe - temps - manière - lieu », D46, D63), et le groupe garde ses quatre lignes |
| `engine.js` | Ce qu'une séance contient et quand un item revient, horloge en marche : la panne d'octobre, deux jours de suite, ce qui revient le lendemain à la même heure, l'heure de la réponse à Bruxelles (minuit, 23 h 50, les deux nuits de changement d'heure), le renforcement dans la séance, la réserve de nouveautés, la séance qui suit l'arriéré (trente places de base, une de plus par quarante items dus, onze au plus, la réserve calculée sur les trente, lue sur une page à part), le seuil des unités, la première demande à voix haute et l'exercice écrit qui la suit, l'écrit de l'échelon 3 toujours tapé, « je ne peux pas parler », un mot listé dans deux unités servi une fois, et sa progression d'avant les alias repliée une fois ; « Comment le dit-on ici ? » à l'échelon 1 d'un mot qui a sa forme d'ici, jamais d'un mot dont la première forme flamande est son néerlandais (ja, de dokter) |
| `screens.js` | Chaque écran dans quatre états, relu comme du texte : ni pourcentage, ni maîtrise ; les comptes, le nom de l'unité, ce qui résiste, le bouton « je ne peux pas parler », un nom (aria-label) à tout bouton sans texte, le micro compris, fermé et ouvert, au tour de parole et au nazeggen, en anglais aussi ; le journal d'erreurs ; `NL.ui.ifText` et `NL.ui.ifProse`, sur une page à eux : rien sans texte, ni pour un sens qui vaut `null` dans la langue lue, même quand l'autre langue en a un, en anglais comme en français, et sinon le texte échappé dans sa balise, avec sa classe, et pour `ifText` la langue qu'on lui donne, et pour `ifProse` chaque passage cité déclaré `nl-BE` ; la copie de la sauvegarde et celle du journal d'erreurs, toutes deux par `NL.ui.copy`, sur une page aux minuteurs retenus : le champ sélectionné avant toute copie, ce que chacune copie, par le presse-papiers s'il existe, sinon par l'ancienne commande du navigateur, et le toast qui dit « Copié » si l'un d'eux a copié, « copie-le à la main » s'il a refusé ou s'il n'y a ni l'un ni l'autre ; un mot listé dans deux unités, compté une fois : les comptes, les totaux des unités, ce qui résiste, la bibliothèque ; la semaine de Plus, sept jours de suite sur le calendrier local, chacun sous le nom de son jour et comptant les révisions de sa date locale, celles de 00:30 comme celles de 23:30, à Bruxelles autour des deux changements d'heure et à Montréal, à l'ouest de UTC, et les jours en arrière que la série de `journey.js` (§12) compte à ces instants ; la feuille des réglages qu'on a fait défiler garde sa place : le toast s'y pose et s'en va sans la redessiner, un interrupteur, le thème, le rythme ou la langue la redessinent au même endroit, et une autre feuille, ou la même rouverte, part du haut ; *Lezen*, trois textes posés pour l'essai : fermés sur un compte neuf, chacun disant quelle unité l'ouvre, le premier ouvert quand l'unité 1 est acquise, tous le cours fini, le seul compte, « N textes ouverts », sur la liste et sur la tuile de Plus, et aucun compte de mots sur une tuile, chaque mot à toucher, son sens (pour un mot qui nomme une phrase, la phrase d'abord, le mot en gras) et la traduction d'une phrase dans la langue d'affichage, en français comme en anglais, et le bouton de lecture seulement avec une voix néerlandaise ou flamande ; le titre du parcours, qui nomme le niveau du cours (« Level A1 ») ou, dès qu'une unité d'A2 s'y trouve, du premier au dernier (« From A1 to A2 »), avec le nombre d'unités, en français et en anglais ; les conversations d'A2, ouvertes dès le départ (D22) : pour une apprenante qui a joué les dix d'A1, la frontière à l'unité 34 et les unités de ces quatre conversations fermées, Praten les liste sous leur voie, l'accueil en propose une, l'écoute a leurs répliques, et « s-garage » se joue jusqu'au bout sans rien changer à ses dossiers que son id ajouté à `scenariosDone` |
| `typed.js` | Ce qu'une réponse tapée accepte, tapée à l'écran : la cible, la variante flamande, les autres façons de dire (`also`), et la réponse d'un item au même sens, mais pas celle d'un mot qu'un même mot français traduit sans dire la même chose (« negen » pour « nieuw »), la consigne française disant lequel : seules les cinq paires de #129 sont couvertes ; les quatre options de « recall », dans les deux langues, pour un mot et pour une phrase : la parenthèse qui termine un seul sens tombe et le pied la montre, celle qui dit lequel de deux sens reste, comme celle du milieu d'une phrase et celle sans laquelle l'option se lirait comme son néerlandais (« half »), et deux options ne disent jamais la même chose, précisions tombées, sauf dans une unité qui n'a rien d'autre à offrir, où la carte garde ses quatre options ; la note qu'elle laisse, « Presque » mesuré contre chaque réponse acceptée, la dictée qui garde sa seule cible, les leurres qui ne sont jamais une réponse juste, et le panneau : une bonne réponse qu'il ne redit pas (ni la ligne en gras, ni « Ici on dit », ni la variante choisie dans « Comment le dit-on ici ? », dont les autres formes restent, même sans la ligne flamande dans les réglages), « Ici on dit » sans répétition, la variante flamande telle que le cours l'écrit, chaque forme dans son propre passage en `nl-BE`, sa ponctuation collée au mot qu'elle suit, les mots flamands en gras, « On dit aussi », le sens de l'item quand l'exercice pose et répond en néerlandais (dans la langue d'affichage, juste ou faux, avant l'explication ; celui du mot de trop dans l'intrus, celui du mot et non de sa phrase dans le texte à trou) ; la règle d'un motif, qui est son explication, sous la réponse du texte à trou et d'« Écris-le », et pas redite après « Remets dans l'ordre », qui la montre au-dessus de ses tuiles ; la réponse libre, dont chaque besoin se lit en mots entiers (« in » n'est pas dans « kind », « om half » mot à mot) et sur les lettres au-delà de l'ASCII (« geïnstalleerd », « één »), pour `\b`, `\B`, `\w`, `\W` et `\w` entre crochets, et une phrase qui la reçoit de `src/content/open.phrases.js`, servie à son échelon 6 ; et tout le cours : pour chaque item, sa cible puis chaque forme que le panneau présente comme juste (« Ici on dit », `also`), tapées à l'écran, justes et notées comme la cible |
| `sim.js` | Chaque écran, une séance, un scénario, une série d'écoute |
| `firstrun.js` | Une base vide : premier écran, première séance, le défi, la sauvegarde |
| `sync.js` | Deux appareils et le faux Supabase de `test/lib/supabase.js` : adoption, conflits, panne, comptes, la remise à zéro sur deux appareils (dont un hors ligne qui revient), la migration unique, un appareil resté sur l'ancienne version et un serveur qui garde la remise à zéro la plus récente, et une langue d'affichage changée sur un autre appareil, que l'avis nomme ; une connexion qui finit sur l'écran compte, par le code à six chiffres ou par un autre onglet, dont l'accueil dit d'où vient la langue ; et la progression d'un mot listé dans deux unités, apprise sous son second listage avant les alias : repliée sur un appareil neuf, un raté d'après qui tient, rien après une remise à zéro, une sauvegarde d'avant repliée quand on la rend, et des copies d'avant qui ne passent pas devant une progression plus récente faite sur un autre appareil ni ne cachent une fiche d'alias plus récente au serveur, sur un appareil connecté rouvert comme sur un appareil sans compte qui rejoint le compte (six pages chargent `app.js`, les seules de la suite : les deux connexions et les quatre appareils qui s'ouvrent sur leurs copies d'avant) |
| `hooks.js` | Le rappel de reprise : `.claude/settings.json` le branche sur SessionStart (`compact\|resume`), il imprime où une exécution de plan garde son état, même sans `CLAUDE_PROJECT_DIR`, le crochet de démarrage imprime le chemin du transcript que Claude Code lui donne, et `run-controller.md` le nomme, `verifier.md` remet les sorties du build avant de vérifier l'arbre et laisse son retour dans `tmp/verifier.txt` sous le commit vérifié, que `task-controller.md` lit quand le retour n'a pas sa ligne, le kit dit comment un agent en attend un autre, le vérificateur est envoyé deux fois, start puis read, le contrôleur de tâche lançant verify.sh (#188) et `wait-suite.sh` attend la fin de la suite et dit si une suite tourne encore, `verify.sh` y laisse le numéro de la suite même quand son shell est tué, `tools/fanout.js` coupe son passage à sa limite de temps, les scripts `.sh` restent en LF, le garde-fou git reste branché, et chaque crochet, quand `CLAUDE_PROJECT_DIR` ne le porte pas, se rabat sur le sommet git du dossier courant, puis sur « . » (le garde-fou juge alors lui-même, et sans garde-fou nulle part tout reste bloqué, #154), chaque ligne `Fan-out:` de `run.md` nomme le modèle de ses lecteurs, sans défaut dans le kit, l'attente après une coupure (`run-controller.md`, répétée par `one-session.md`) dépasse la plus longue suite mesurée (#153), et `CLAUDE.md` donne cette durée mesurée, et la commande qui lance une séance (`run-controller.md`) prend `claude` dans le PATH, au lancement comme dans la fenêtre, passe `'--'` juste avant sa consigne, elle-même entre apostrophes, et un seul `--settings` : un JSON qui arrive entier, tel que PowerShell 5.1 le passe (`ps51Argv`, calé sur des cas mesurés), ne porte que `permissions` (aucune fenêtre de compaction : une séance prend celle des réglages de l'utilisateur), et n'autorise que la commande Push de `run.md`, pour Bash et PowerShell, sans changer de mode ni ajouter d'autre règle ; `task-controller.md` lance cette commande seule et telle quelle, et revient en `needs ruling` si elle est refusée, en relecture de repli aussi ; l'attente après une coupure dépasse de dix minutes au moins la plus longue suite mesurée, que `run-controller.md` et `task-controller.md` donnent tous deux (#177) ; la CI (`.github/workflows/test.yml`) épingle une version exacte de Node, 26.15.1 au moins, la première version stable qui corrige le blocage d'un `process.exit` (nodejs/node#64274), et son job s'arrête à une limite qui dépasse de dix minutes au moins la plus longue suite mesurée, au lieu des six heures de GitHub (#195) ; la limite de silence de `wait-suite.sh` dépasse de dix minutes au moins la limite de temps de `fanout.js`, la plus longue qu'un fichier de test se donne, au lieu de prendre une suite qui tourne pour une suite pendue (#200) |
| `spoken.js` | La liste de tout ce que le cours prononce (`tools/audio/lib/spoken.js`), que l'outil des enregistrements fait et que la page cherche par le texte exact qu'elle remet à `NL.speech.say` : les endroits de `src/` qui en remettent un et leurs comptes (textes distincts, caractères, textes qui portent un jeton, textes d'une unité), aucun texte deux fois, aucun jeton resté dans un texte (le nom, la ville et l'entreprise par défaut y sont remplis), le même ordre à chaque appel ; la garde 1 : chaque `say(`, chaque `playBoth(` et chaque `data-say=` de `src/` est déclaré par un endroit, fichier par fichier et dans les deux sens (un appel de plus ou un appel disparu échouent, une phrase par écart) ; la garde 2 : un écran de chaque sorte est joué dans le faux navigateur, avec une synthèse qui note chaque texte, et chaque texte entendu est dans la liste. Un texte de plus ou de moins au cours la fait échouer, comme `recordings.js`, jusqu'à ce que la liste suive. Elle ne voit pas le bouton « modèle » de l'écoute, qu'aucun écran n'affiche : seul le texte de `NL.ex.micPanel` est épinglé |
| `recordings.js` | Les enregistrements versionnés (`audio/`, `tools/audio/*.tsv`, `report.json`), sans outil de son, sans paquet, sans `.cache/` et sans réseau : `index.json` (version, voix, une seule ligne en LF, les paquets dans l'ordre), chaque paquet (un nom qui porte les 8 premiers caractères de son sha256, l'unité, la longueur, le sha256), chaque tranche (bout à bout, une chaîne du lister dans son paquet, une trame MPEG et jamais `ID3`, mono, 48 kbit/s), chaque ligne de `records.tsv` (le sha256 de sa tranche, `unchecked`, le cachet d'aujourd'hui), `audio/` qui ne tient que `index.json` et les paquets qu'il nomme, les comptes et la taille épinglés (`RECORDED`, `UNCHECKED`, `HELD`, `OWED`, `BYTES` : le seul endroit où un nombre d'enregistrements versionnés s'écrit ; elle ne suppose jamais un paquet entier, si bien qu'une fabrication limitée par `--first` la passe), `spoken-forms.tsv` octet pour octet, les clés de `report.json`, la fiche de la voix contre son épingle, le crédit de `ATTRIBUTION.md` et les règles de `.gitattributes` ; puis le build : le drapeau `recordings:true` dans `index.html` seul (`artifact.html` n'a pas de `NL_CONFIG`), `audio/` copié dans `dist/`, le texte de `vercel.json` (les deux règles de `audio/`) et de `.gitignore`, et `sh build.sh` lancé sur une copie faite sous le dossier temporaire du système, où un build qui échoue laisse les pages d'avant. Elle ne voit ni comment un enregistrement sonne (personne n'écoute, D78) ni sa durée décodée ; deux fabrications ne se comparent jamais, la voix n'étant pas déterministe ; ce que l'hôte répond (les en-têtes, une plage d'octets) se lit sur l'aperçu |
| `player.js` | Le lecteur d'enregistrements (`NL.recordings`, `src/core/recordings.js`) dans `say`, et le bloc du docteur, la page jouée avec les doubles de `test/lib/browser.js`, sans réseau, sans son et sans outil de son : le dossier que `fetch` sert est écrit dans un dossier temporaire (trois faux paquets), et deux blocs lisent le vrai `audio/`. L'enregistrement quand il y en a un, par la plage, avec sa source et son délai ; la voix de l'appareil quand il n'y en a pas (un autre nom, un mot ajouté par l'apprenant, un texte absent, `opts.device`, un `say` vide, une table pas encore arrivée) ou quand il échoue (un `fetch` refusé, un 404, une tranche trop courte, un `play()` refusé, un événement d'erreur, l'attente écoulée, un `playing` tardif) ; un seul son à la fois, le plus récent l'emporte, `stop()`, les trois débits, l'amorce du premier toucher, la mémoire des 50 derniers textes ; `last()` et son délai (nul tant que le son n'a pas démarré), `listen()` et `opts.range` ; la page sans drapeau, ou sans `NL_CONFIG` comme `artifact.html`, ne demande rien au réseau et parle sur la voix de l'appareil, par `say` comme par un haut-parleur de l'écran ; le docteur, qui sans drapeau est ce qu'il était, et dont le bloc, avec le drapeau, montre une première ligne sous ses trois formes (« n sur N », « pas encore connus », « ce navigateur ne garde pas les enregistrements »), le stockage, le dernier son, et quatre boutons (la phrase test jouée depuis le paquet gardé, par plage, sur la voix de l'appareil, puis 1,5 s plus tard), dans les deux langues, la rangée des quatre boutons passant à la ligne. Elle ne voit pas un vrai Safari ni un vrai `Audio` (la règle du son sans toucher), ni comment un enregistrement sonne (D78) ; le délai de 1,5 s se lit dans la constante du code (`LATE_MS`), pas sur l'horloge |
| `store.js` | Les paquets gardés sur l'appareil (`NL.packs`, `src/core/packs.js`) et le service worker (`sw.js`), la page jouée avec le Cache Storage, `navigator.storage`, `crypto.subtle` et le worker de `test/lib/browser.js` : cinq faux paquets de trois textes, au vrai SHA-256 de leurs octets, écrits dans un dossier temporaire. L'ordre de la file (les unités que `compose()` donne d'abord, puis les paquets sans unité, puis le reste du cours), la reprise après un rechargement, les paquets que l'index ne nomme plus, un paquet de mauvaise longueur ou de mauvais SHA-256 (jamais gardé : la file s'arrête jusqu'au rechargement ou à `online`), un paquet qui manque ou un réseau qui tombe, la page hors ligne avec ou sans paquets (sans paquet, la voix de l'appareil), sans Cache Storage (les enregistrements se jouent par plage), `persist()` demandé une fois, les entrées `audio/` des autres caches retirées, un magasin qui échoue, `listen()` et `index()`, la longueur seule sans `crypto.subtle` ; et `sw.js` : son cache `vlaams-v3`, rien de répondu sous `audio/`, `vlaams-audio` gardé à l'activation. Elle ne voit pas un vrai Safari, un vrai quota ni un vrai Cache Storage ; ce que l'hôte répond à un paquet entier (un 200 est supposé) se lit sur l'aperçu |
| `tools/fanout.js` | Le kit de répartition (`tools/content/`), dans une copie du dépôt et sans réseau : le cours tel que les outils le lisent, l'empreinte d'une source, Split, Check et Merge sur un genre d'essai (refus, reprise, ligne écartée, relance refusée comme périmée, un Split d'ids nommés qui ne coupe que leurs lignes et refuse, sans rien écrire, un id que le genre ne coupe pas ou, sur un dossier déjà coupé, des ids autres que les lignes de ses lots, ou un lot dont l'entrée manque ou ne se lit pas), le rédacteur des tables (littéraux, tri, en-tête, fins de ligne, et chaque table du cours relue dans sa forme), le cache épinglé (un dossier, un serveur local), l'outil de lecture ; puis chaque vrai genre, sur le cours tel qu'il est : son découpage, chacune de ses règles sur une ligne juste et une ligne fausse (tout texte d'une ligne refusé avec un blanc devant ou derrière, ou un `\r`), et un Merge de bout en bout (`flemish`, dont le Split se tient aux 22 unités de `UNITS`, en lots d'unités entières de 80 lignes au plus, ne recoupe rien des unités 1 à 12 sans id nommé et recoupe une ligne nommée, `be` ou non, et dont Check refuse une forme qui est un leurre écrit d'un autre item, l'apostrophe droite, la preuve `none` d'une forme qu'une règle donne et, pour un mot, le néerlandais à l'article près ; `examples` et `examples-gen` (dont le Split, sans id nommé, ne coupe que les mots des unités 35 à 56, et coupe encore un mot d'une unité d'avant quand on le nomme, et dont Check refuse l'apostrophe droite d'une traduction écrite pour le cours, en français seulement pour `examples-gen`), `open`, dont le Split coupe les phrases de `PHRASES` et les règles de `RULES` qui n'ont pas de tâche (sur une copie où les 132 phrases des unités 13 à 56 et les 42 règles de `grammar.a1c.js` et de `grammar.a2.js` n'en ont pas : quatre lots de six unités entières au plus pour A1, jusqu'à l'unité 34, onze lots de deux unités entières pour A2, de 35-36 à 55-56, les phrases et les règles d'une unité ensemble, puis un lot `rules` des règles de A1, chaque règle avec son titre, sa règle, son explication, son exemple, ses cinq exercices et les mots enseignés jusqu'à son unité), coupe une phrase ou une règle nommée et refuse une des neuf règles écrites à la main, dont Check refuse « hoe lang » partout dans une tâche (chaque chaîne lue seule), une apostrophe droite dans un `ask` ou un `what`, un mot de l'exemple d'une autre ligne écrit nu dans une consigne, dont Merge ferait du néerlandais du cours, et, pour une règle, un exemple de tâche qui est celui de la règle ou l'un de ses exercices, ou qui emploie un mot que le cours enseigne plus tard, et dont le Merge écrit la tâche d'une règle dans `src/content/open.js`, sous son id : la table garde ses neuf tâches écrites à la main, l'app la lit comme `NL.content.openTasks`, et le vrai `open.js` se récrit à l'identique ; les deux genres d'explications, dont le Split ne coupe que les lignes dues, en lots d'unités entières de 40 lignes au plus, une unité plus longue faisant un lot à elle seule (pour `explanations-be`, une source sans ses leurres quand « Comment le dit-on ici ? » la pose, ou sans sa note dans les deux langues ; pour `explanations`, une source sans note dans les deux langues), et coupe aussi une source nommée qui ne doit rien, et dont Check refuse « hoe lang » dans une note, un leurre ou un « on dit aussi », l'apostrophe droite, un mot d'une lettre laissé nu, une note qui cite « kunde » à côté d'un « u » sans citer « kunt ge », un affixe cité dont l'orthographe ne connaît pas les lettres (« -teit », quand « ge- », le préfixe du participe passé, se cite, #178), un leurre qui est la réponse d'un item, jetons remplis, un leurre ou un « on dit aussi » qui ferait du néerlandais du cours un mot que 6d.3 ou 6d.4 de `lang.js` refuserait alors, et un « on dit aussi » qui est le leurre d'un autre item ; et `words`, dont la source est une unité à venir : ses 22 unités et leurs places, ses règles, son Merge qui récrit `src/content/lexicon.a1c.js` et ajoute à `test/data/ids.tsv`, relancée à l'identique, et un second Split qui ne recoupe pas une unité fondue ; `words-a2`, bâti par la même usine (`tools/content/lib/words.js`) sur les 22 unités de 35 à 56, son Split sur le cours d'avant et son Merge (qui récrit `lexicon.a2.js`, ajoute à `ids.tsv` et à `flemish.tsv`) ; la garde du lemme des deux genres (un lemme n'est enseigné qu'une fois : la forme d'un mot du cours ou d'une autre ligne est refusée, comme un mot écrit par deux lignes ou un même sens anglais dans deux lots ; une place libre ne prend ni un mot fixé d'une unité du genre, ni un mot qui en partage le lemme, lu dans les seules natures où le mot fixé a un sens propre (« de stem » reste libre à côté de « stemmen », dont le nom n'est que « plural of stem », mais « de rede » est refusé par « reden », nom qui a un sens propre et dont une entrée dit « plural of rede ») ; et Merge refuse ce que Check n'a pas vu), les noms de `VERIFIED` et les deux plats de l'unité 50, et un mot ouvert que la prose du cours écrit nu dans les deux langues (6d.4 de `lang.js`) ; `grammar`, dont la source est une règle à venir : ses 13 règles et leurs 9 unités, chaque garde de Check (cinq exercices, un trou d'une seule tuile qui n'est pas écrit deux fois, de 3 à 8 tuiles par exercice, rien que l'unité de la règle n'ait enseigné, l'orthographe, le néerlandais de l'explication dans `<i class="nl">` ou `<span class="ex">`, les citations et le néerlandais nu que 6d de `lang.js` refuserait, et un `{jeton}` dans le titre ou l'explication, que la feuille montre en HTML et que 6d.7 refuserait), la boucle de `src/content/grammar.a1c.js` qui range chaque règle dans la liste de son unité au chargement et lève une erreur nommant la règle quand l'unité manque, et son Merge de bout en bout ; `grammar-a2`, bâti par la même usine (`tools/content/lib/grammar.js`) sur les 29 règles des unités 35 à 55 : l'usine rend `grammar.a1c.js` à l'octet, les ids de `grammar.js` et de `grammar.a1c.js` sont fixés (un id repris est refusé par Split, Check et Merge, en nommant son fichier), une règle qui nomme `gaps` (*g-deze-die* : *hetzelfde*, qu'aucun lexique n'enseigne) refuse la ligne dont aucun exercice n'a ce mot pour trou, et son Merge récrit `grammar.a2.js` ; son Check, celui de l'usine, refuse aussi un mot néerlandais que la ligne ajoute au cours et que la prose plus ancienne écrit nu (*service*, *correct*…) ou qu'une exception de `QUOTE_OK` (`test/lib/quoted.js`) excuse (6d.4 et 6d.3 de `lang.js`), « hoe lang » en deux mots, une étiquette de registre de l'anglais (« (formal) » ou « (informal… ») qui n'est pas celle que le français d'un « u » appelle (dans l'exemple et dans chaque exercice) et des chiffres ou des `{jetons}` qui diffèrent entre le français et l'anglais du titre, de la règle ou de l'explication (`content.js`) ; `scenarios`, dont la source est une conversation à venir : ses 4 conversations, la forme d'un scénario et les bornes des six du cours, une réplique de l'autre sans `be`, un sens manquant, un `{jeton}` hors `{naam}` `{stad}` `{bedrijf}`, un jeton dans le titre, que l'écran montre en HTML (6d.7), les mêmes citations et le même néerlandais nu, et son Merge qui récrit `src/content/scenarios.a1c.js` ; `scenarios-a2`, bâti par la même usine (`tools/content/lib/scenarios.js`) sur les 4 conversations d'A2 (D48), au niveau A2 et sans unité (D22) : l'usine rend `scenarios.a1c.js` à l'octet, les ids de `scenarios.js` et de `scenarios.a1c.js` sont fixés (Split et Merge refusent un id repris en nommant son fichier), son Merge récrit `scenarios.a2.js`, et son Check, celui de l'usine, refuse aussi un français adressé à l'apprenant (le blurb, l'outro, la consigne, l'indice, la note d'un choix) qui vouvoie (les conversations disent « tu », #135 ; les répliques des personnages ne sont pas lues), une étiquette de registre de l'anglais qui n'est pas celle que le français d'un « u » appelle, « hoe lang » en deux mots et un mot néerlandais que la ligne ajoute au cours et que la prose plus ancienne écrit nu ou qu'une exception de `QUOTE_OK` excuse ; `phrases`, dont la source est une unité : ses 22 unités en 4 lots, les candidates d'une unité classées (les deux traductions d'abord, D17, puis ses mots), les règles d'une candidate (de 3 à 8 tuiles, rien que l'unité n'ait enseigné, l'unité qui l'enseigne nommée, l'orthographe, ni nom ni jeton, « hoelang », pas le néerlandais d'un item ni d'une phrase d'exemple, pas une forme qu'une prose écrit nue dans les deux langues), chaque garde de Check (une candidate de la ligne, telle que Tatoeba l'écrit, ses traductions liées ou l'une écrite, l'apostrophe « ’ » d'un côté écrit, l'étiquette d'un u glosé you, les mêmes chiffres, un anglais qu'un item ou une autre ligne du lot dit déjà sans sens français commun), le chargement de `src/content/phrases.a1c.js` qui lève une erreur nommant l'unité absente, et son Merge de bout en bout, qui refuse deux unités au même anglais sans sens français commun, récrit le fichier, ajoute à `test/data/ids.tsv` et récrit `docs/attribution/tatoeba-phrases.tsv` ; `phrases-a2`, bâti par la même usine (`tools/content/lib/phrases.js`) sur les 22 unités de 35 à 56, avec son propre fichier de crédits (`docs/attribution/tatoeba-phrases.a2.tsv`), dont le Split ne donne une phrase de Tatoeba qu'à une seule ligne et dont le Merge récrit `src/content/phrases.a2.js` ; et, pour les huit fichiers qu'un Merge écrit entiers (`lexicon.a1c.js`, `lexicon.a2.js`, `grammar.a1c.js`, `grammar.a2.js`, `scenarios.a1c.js`, `scenarios.a2.js`, `phrases.a1c.js`, `phrases.a2.js`), que son en-tête est celui que son genre écrit (`HEADER`), puisque Merge ne lit pas l'ancien) ; et le fichier se relance en enfant sous une limite de temps (1500 s ; `FANOUT_LIMIT=<s>` la change ; `hooks.js` veut que la limite de silence de `wait-suite.sh` la dépasse de dix minutes au moins, les durées mesurées du plan 5b4 la fixent), passée laquelle il imprime `DÉLAI DÉPASSÉ` et sort en 1 ; chaque outil du kit, au travail et sans argument, et `test/smoke.js` dont la page ne se charge pas, finissent seuls quand un fil de fond attend un ramasse-miettes à leur sortie (`--stress-concurrent-allocation` et une tâche d'une seconde au threadpool : sous Node 24, `process.exit` et une exception non rattrapée y bloquent sans fin, nodejs/node#64274), et aucun fichier de `tools/content/`, ni aucun script que le fichier lance, ne nomme `process.exit` ; un outil ainsi lancé qui ne finit ni par 0 ni par 1 dit son code ou son signal et le début de sa sortie d'erreur, car sous Node 20 le drapeau lui-même fait parfois avorter le processus à sa sortie (SIGABRT sous Linux, le code 134 sous Windows), ce qu'aucun de 200 lancements n'a fait sur la CI sous Node 26.15.1 ; Check, sur un cours qui ne se charge pas, le dit une fois (`LOAD FAIL`), refuse chaque ligne dont le genre ouvre le cours, et finit avec 1, même quand le genre rattrape l'erreur ; chaque raison qui refuse une apostrophe droite la nomme, puis dit d'écrire « ’ », sous une seule forme (#152) ; `texts`, dont la source est une unité : ses 56 unités en 28 lots de deux, chaque ligne avec les items des unités 1 à *n* et ceux d'après, chacun avec sa forme flamande quand le cours en enseigne une, Check qui tient la ligne aux règles de `test/lib/texts.js`, au meilleur item (`refs`) compris, une unité nommée qui a son texte recoupée avec lui, dont Check refuse une phrase de plus ou de moins, et toute phrase ou traduction changée, son Merge qui écrit `src/content/texts.js`, et la page de lecture (`tools/content/texts-page.js`), qui refuse un lot non tranché et, sous un texte repris, nomme chaque mot dont l'item a changé ou dit qu'aucun n'a changé |
| `tools/learner-pass.js` | Les outils de la passe d'apprenant (`tools/learner-pass/`), sans navigateur : une séance qui ne finit pas est dite, une conversation est jouée une fois par position de choix et dite bloquée quand elle l'est, `sweep.js` ne s'arrête pas à un nombre fixe de touchers, et la feuille d'une règle est jugée (`judgeSheet` : titre, règle, explication, exemples, rien qui déborde de 390 px), et `rules.js` lit les puces sur la page et le compte attendu dans chaque unité du cours, ouverte ou non, sans nommer de règle ; `LEARNER_PASS_URL` joue une page en ligne, sans en-tête ni secret, et refuse une adresse qui porte un identifiant ou un jeton, `backup.js` écrit la sauvegarde d'un cours : les unités 1 à 45 vues, aucune due, rien de 46 à 56, et refuse une sortie dans un dépôt, `release.js` joue la première séance sur elle et lit trois textes d'A2 (leurs fins, `BACKUP WRITTEN` et `THE RELEASE CHECK PLAYS THROUGH`, sont dans le README de `tools/learner-pass/`) ; le serveur de la passe répond à une plage d'octets par 206 (416 au-delà du fichier, 200 sinon), son faux synthétiseur note `tts:<texte>` pour la voix de l'appareil et `rec: <débit> <texte>` pour un enregistrement qui part, `open()` donne `offline(on)` et `fresh()`, et `corners.js` et `phone.js` sont épinglés sur leur source (`phone.js` prend sa table de la page qu'il joue : il ne nomme ni conversation ni phrase et ne compte aucun enregistrement). |
| `tools/sources.js` | Les sources externes du kit, sur des fichiers que la suite écrit avec leur épingle : les deux extraits du Wiktionnaire (`tools/content/kaikki.js` : les sens belges, et chaque entrée avec sa nature, son genre et ses gloses) et le classement des phrases de Tatoeba (`tools/content/tatoeba.js`) : une traduction, anglaise ou française, suffit, et les phrases qui ont les deux passent devant, D17, avec l'ordre du cours qu'il lit (`sequence.firstUnits`) ; rien n'est téléchargé, et les vrais fichiers épinglés (ceux du 7 novembre 2026) ne sont pas lus |
| `tools/audio.js` | L'outil des enregistrements (`tools/audio/`), sans paquet, sans voix, sans ffmpeg, sans `.cache/` et sans réseau : la voix et ffmpeg sont des doubles injectés (`deps`, `io`), et chaque fichier s'écrit dans un dossier temporaire. Ce qui fait un enregistrement : les trois épingles de la voix, la forme parlée (« / » lu comme « , », la glose entre parenthèses ôtée, aucune autre règle), le front end (les clauses, les phonèmes, les identifiants ; un phonème que la voix n'a pas est refusé), le rognage (0,05 s gardées de chaque côté), le WAV, l'en-tête MP3 et les drapeaux exacts de ffmpeg, `need()` et ses refus d'une ligne, le cache épinglé (`fetchPinned`, que `cache.fetch` appelle), `fetch.js` et `one.js` rejoués depuis une copie sans `node_modules`. Ce qui les range : la règle des paquets, l'empreinte de la voix et les cachets, `index.json`, `records.tsv`, et `make.js` joué avec une voix de pacotille (une première fabrication ; la seconde, qui ne doit rien et ne change aucun fichier ; un texte changé qui ne refait que lui ; un paquet que plus rien ne nomme, retiré ; une autre voix qui refait tout ; un octet changé à la main qui ne refait que sa chaîne ; `--first`, `--packs`, `--minutes` avec une horloge fausse et la reprise ; un refus qui arrête à sa ligne), puis ses processus (un par voie, un refus rendu en une ligne, un processus qui s'arrête). `test/tools/fanout.js` copie `tools/` sans aucun `node_modules`, pour que les paquets de l'outil, s'ils sont installés, n'alourdissent pas ses copies. Elle ne voit ni la vraie voix, ni le vrai front end, ni le vrai ffmpeg (on les joue sur quelques chaînes avec `node tools/audio/one.js`), ni le son d'un enregistrement, ni deux fabrications comparées |
| `journey.js` | Le parcours complet d'un utilisateur, pour une voix et un navigateur donnés. Il écrit une ligne par tour de la section 4, où il pousse chaque item d'échelon en échelon, et échoue s'il reste sans rien écrire plus de la moitié du silence que `wait-suite.sh` prend pour une suite pendue, comme `lang.js` : les deux mesurent ce silence par `test/lib/silence.js` (#177) |
| `pace.js` | 200 jours simulés (300 pour le grand cours), pour cinq apprenants (budget épuisé chaque jour ; une seule séance par jour ; une seule séance, dont une sur cinq là où l’on ne peut pas parler ; une seule séance, commencée à 21 h puis vingt minutes plus tôt chaque jour jusqu’à 7 h, et qui remonte, à l’heure de Bruxelles ; une seule séance, 300 jours, sur un cours grossi à au moins 1 950 items par `test/lib/grow.js`) ; chez ceux qui font une seule séance, l’arriéré reste sous les trois quarts du cours (la séance suit l’arriéré, ADR 0007) et, chez le grand cours seul, tout est rencontré au plus tard 45 jours avant la fin (le jour 255 sur 300), assez tôt pour que ce plafond juge quelque chose : charge quotidienne, variété, exigence — aucune journée sans item nouveau tant qu’il en reste, des items laissés à un jour qui reviennent le lendemain, y compris les jours où la séance commence plus tôt que la veille, un item du premier jour demandé à voix haute en dix jours et jamais après trois semaines, l’échelon de l’écrit passé en écrivant, et « je ne peux pas parler » qui ne note rien, ne coûte rien et ne fait rien sauter. L’horloge avance pendant la journée. Sous trente jours, ce qui ne se juge que sur la durée (le lendemain, la première demande à voix haute, une séance sans parler qui croise un exercice à voix haute, la fréquence d’un item, l’étalement) dit « non jugé » et n’est pas un problème : la suite lance aussi un seul jour, comme les tâches d’un plan. La simulation écrit une ligne tous les dix jours et au dernier, et échoue si elle reste sans rien écrire la moitié ou plus du silence que `wait-suite.sh` prend pour une suite pendue, comme `lang.js` et `journey.js` : les trois mesurent ce silence par `test/lib/silence.js` (#177) |

`journey.js` tourne huit fois : trois voix (flamande, néerlandaise du nord,
aucune) sous Opera et Edge, plus Chrome et Safari sur iPhone. Les tests sont
déterministes : la graine est fixe, `SEED=...` en rejoue une autre.

`test/tools/check-files.js` est un outil, mais `run-all.sh` lance ses contrôles :
sans dossier, `node test/tools/check-files.js .` ne fait qu'eux et n'écrit rien.
`node test/tools/check-files.js . <dossier>` écrit les fichiers que lit une
séance de contrôle de l'anglais : `glosses.tsv` (chaque item, son français et
son anglais), `blind.tsv` (les mêmes sans l'anglais), `sentences.tsv` (phrases
d'exemple et répliques de scénario), `prose.tsv` (toute autre paire de texte du
cours) et `interface.tsv` (chaque clé des deux tables). Il sort avec 1 si
`glosses.tsv` et `owed()` ne comptent pas les mêmes gloses (celle d'un mot listé
dans deux unités, au second listage, se compte à part : `test/content.js` vérifie
qu'elle dit ce que dit le premier), ou si une ligne a un côté vide que le contenu
n'explique pas (seule une note dont l'anglais est `null` exprès en laisse un), ou
lit « undefined ».

Le balayage de `typed.js` passe par l'écran, pas par le juge : mesuré le 18
octobre 2026, une réponse tapée coûte 11 ms, et les cibles et les formes du
cours se tapent en quelques secondes, loin de la minute qu'il ne devait pas
dépasser. Par l'écran, il voit aussi ce que la séance fait de la réponse :
l'échelon, la rechute, le panneau. Il lit les formes dans le panneau lui-même
(`hereLine`) et non dans le contenu : ce qu'il vérifie est ce que la personne
voit présenté comme juste.

L'apprenant qui dérive tient à part le compte du lendemain pour les jours où sa
séance commence plus tôt que la veille. Sur la règle d'avant #28, qui faisait
revenir un item vingt-quatre heures pile après la réponse, l'apprenant à
heure fixe ne revoyait aucun des 722 items laissés à un jour. Celui qui
dérive en revoyait encore 27 sur 772, tous venus des jours où il commençait
plus tard, et aucun des 521 des jours où il commençait plus tôt : son compte
global seul n'aurait rien vu. Ce qu'il garde, c'est un lendemain qui ne dépend
pas de l'heure à laquelle on commence.

L'arriéré d'un cours de phase 4 se voit désormais sur le vrai cours : sur ses 1 035
items et 200 jours, une séance de 22 places fixes le laissait monter à 857 ; la
séance qui suit l'arriéré (ADR 0007) le tient à 654 sur 1 048 items, sous les trois
quarts du cours (786) qu'exige chaque apprenant à une séance par jour. L'apprenant du
grand cours (`groot`) regarde un peu au-delà : sur 200 jours, 993 sur 1 192 items avec 22 places
fixes, 731 sur 1 172 (plafond 879) avec la séance qui suit l'arriéré ; sur 300 jours, 1 729 sur 1 988 avec 22 places fixes (plafond 1 491, tout rencontré le jour 283, la suite échoue : le rouge de la tâche 4, compté alors, avant les mots d'A2) et 1 337 sur 1 981 (plafond 1 485) avec la séance qui suit l'arriéré, une fois les règles d'A2 du plan 5b2 fusionnées (1 317 sur 1 952, plafond 1 464, avant elles). Ces pics
bougent de quelques dizaines dès que le contenu change : c'est le plafond qui est
exigé, pas le chiffre.

Ce plafond a une limite, et `pace.js` la dit : il ne juge qu'un cours rencontré à
temps. Sur 1 580 items, 200 jours ne suffisent plus : 22 places fixes restent à
1 160, sous les trois quarts. Le grand cours tourne donc 300 jours, et lui seul juge que tout est rencontré 45 jours avant la fin : s'il ne l'est qu'après le jour 255, la suite échoue (les trois autres gardent 200 jours, sans cette borne).

Chaque bug corrigé laisse un test qui échoue sur l'ancien code ; une correction
faite à plusieurs endroits, un test qui échoue à chacun.

Ce que plusieurs suites font vit une fois dans `test/lib/`, et chaque fichier y
dit en tête ce qu'il offre : une suite le prend là au lieu de le refaire. Ses
dates partent de l'horloge de la suite (`T0`), chacune différente : deux
écritures dans la même milliseconde ne testent rien. Un jour se compte sur le
calendrier local, jamais en 24 heures : à Bruxelles, le dernier dimanche
d'octobre en dure 25 et celui de mars 23, et un jour compté en arrière par pas
de 24 heures tombe ces semaines-là sur la mauvaise date (#105).
`NL.util.daysBack(n)` le compte sur le calendrier. Une suite qui fixe le fuseau
pour un bloc le fait par `inZone()` de `test/lib/zone.js`, qui le remet ensuite.
`test/lib/quoted.js` dit ce qu'une prose du cours cite et ce qu'elle laisse nu : `test/lang.js`
(6d.3 et 6d.4) le lit sur tout le cours, le Check de chaque genre qui ajoute du néerlandais au cours sur une
ligne avant Merge (`tools/content/lib/bare.js` ; `words` et `words-a2` n'y lisent que 6d.4, pour un lieu libre). Ni l'un ni l'autre ne prend un nombre pour un mot du cours : `courseWords`,
de `test/lib/dutch.js`, l'ôte des mots qu'ajoutent `dutchWords` et ces genres. Et
`htmlTokens` fait refuser à Check un `{jeton}` dans un champ que l'écran montre en HTML,
comme 6d.7 le refuse sur le cours.

## Les gardes de `smoke.js`

`smoke.js` relit aussi les sources et les suites comme du texte, sans les lancer. Il
refuse :

- dans les sources listées par `build.sh`, `var` et le chaînage optionnel `?.` (les
  chaînes, les commentaires et les regex ne comptent pas) ;
- hors de `gloss.js`, un attribut `lang="…"` écrit dans le code (`NL.gloss.attr`,
  `NL.gloss.langAttr` ; le cours écrit `class="nl"`), ou `en-GB` écrit en toutes lettres ;
- dans une suite, ce que `test/lib` partage, refait à la main :
  - un clic construit à la main (`B.tap`) ;
  - un second faux Supabase (`test/lib/supabase.js`) ;
  - une échéance tirée d'une date écrite en dur (`test/lib/seed.js`) ;
  - un minuteur remplacé à la main (`timers: 'held'` et `B.tick()`,
    `test/lib/browser.js`) ;
  - un champ de page simulé à la main (`byId: 'stub'` et `B.fields`) ;
  - un HTML dépouillé de ses balises à la main (`text()`, ou `joined()` quand ce
    qu'une balise sépare se lit d'un tenant, `test/lib/langs.js`) ;
  - une source lancée à la main par le `vm` de node, dans le contexte d'une page ou
    dans un contexte à elle (`browser.open`, et `prepare` pour ce qui précède
    `src/app.js`, `test/lib/browser.js`) ;
  - une copie du cours tel qu'il est écrit (`raw()`, `test/lib/prose.js`) ;
  - un arbre parcouru à la main, par une fonction, une méthode d'objet ou un
    `x.y = function`, la tête d'un `if`, d'un `for`, d'un `while`, d'un `switch` ou
    d'un `catch` n'étant pas une méthode (`test/lib/tree.js`) ;
  - le cours parcouru collection par collection (`visitCourse()` et
    `rewriteCourse()`), une boucle écrite dans une chaîne ou un commentaire mise à
    part ; une suite où cette relecture perd le fil (une chaîne, une regex, un
    gabarit ou un commentaire qui ne se ferme pas) est nommée à sa ligne ;
- dans une source ou une suite, ce qui a déjà un nom, écrit de nouveau :
  - l'autre langue (`NL.gloss.other`) ;
  - un sens recopié langue par langue, `fr: x.fr, en: x.en` (`NL.gloss.meaning`) ;
  - « le texte, s'il y en a un » (`NL.ui.ifText`), qu'il soit un sens lu par
    `NL.gloss`, un message, un score ou ce que le micro a entendu, le test écrit
    dans un sens ou dans l'autre, la balise écrite en toutes lettres ou tenue dans
    une variable, `esc()` posé sur le texte ou sur une expression qui le lit, entre
    guillemets simples ou doubles, sur une ligne ou plusieurs ;
  - la comparaison des sens (lue dans `NL.gloss` seul) ;
  - la langue de l'appareil dans des réglages reconstruits (`withDeviceLang`) ;
  - la langue appliquée sans rien dire ou annoncée (`apply()`, `applyAndTell()`) ;
  - une copie par le presse-papiers ou par l'ancienne commande `execCommand` du
    navigateur (`NL.ui.copy`), hors de son bloc dans `shell.js` ;
- un ancien nom revenu : `wordsFr`, `wordsPhFr`, `add-en`, `en` dans `library.js`,
  `voiceInfo().note`, `notice` dans `lang.js`, les textes du journal d'erreurs
  ailleurs que dans sa propre copie (`errcopy`), chaque acte d'une condition lu,
  même sur plusieurs lignes ;
- dans `CAPABILITIES` (`doctor.js`), un `id` que rend `NL.speech.capability()` sans les deux
  textes de ce que l'appareil sait faire de la parole en deux clés de `NL.t`,
  `labelKey` et `noteKey`, lues au dessin, ou un accesseur à leur place ;
- ce que l'appareil sait faire de la parole appelé « tier » : le mot dans `speech.js` ou
  `doctor.js`, une clé de `fr.js` ou `en.js` qui commence par `tier` ou `docTier`, `doc-tier`
  dans `styles.css` (« tier » est le plafond d'un item, voir `GLOSSARY.md`) ;
- dans `smoke.js` même, un fichier du dépôt lu autrement que par son `read()`, ou
  une relecture éprouvée autrement que par son `selfTest()`.

## Ce que les tests ne voient pas

Ils tournent sans navigateur. Cinq choses ne se vérifient qu'en vrai :

- le **micro réel** et la reconnaissance vocale ;
- une **vraie voix** néerlandaise, et ce qu'elle donne à l'oreille ;
- **deux séances, deux jours de suite**, sur un vrai appareil : la simulation
  avance son horloge, mais elle ne remplace pas ça ;
- les **textes de *Lezen***, lus en entier : le contrôle voit qu'un mot nomme un
  item du cours, et `refs` qu'il nomme le meilleur dans deux cas : un mot
  qu'enseigne un item d'un seul mot déjà vu, et un article devant son nom. Il
  ne voit pas qu'un mot nomme un item d'une autre forme, ni un homographe pris
  dans son autre sens (« dat » démonstratif glosé « que »), ce que #161 laisse
  ouvert, ni que le néerlandais et ses deux traductions se lisent naturellement.
  La porte de lecture de la phase 5a et la vérification de l'apprenant (trois
  textes lus sur le téléphone, D41) le font.
- le **son des enregistrements**, et ce que fait l'**iPhone** : les suites jugent les octets
  d'un enregistrement (une trame MPEG, mono, 48 kbit/s) et jouent le lecteur contre des
  doubles ; personne n'écoute (D78). Comment la voix sonne, si Safari joue un `Audio` sans
  qu'on ait touché, ce que font l'amorce du premier toucher et l'attente avant la voix de
  l'appareil sur un téléphone, et un vrai quota ne se voient que sur l'iPhone (la
  vérification du téléphone, D89).

Le faux micro de `test/lib/browser.js` imite ce que Safari sur iPhone a fait en
octobre 2026 : un résultat jamais marqué final, une écoute qui ne finit pas seule
(`journey.js`, section 16). Il imite ce qu'on a vu, pas Safari lui-même.

Les doubles que `test/lib/browser.js` offre pour les enregistrements sont à la demande, et
aucune suite plus ancienne ne les demande : `opts.recordings = { folder, fail }` donne à la
page un `fetch` qui honore `Range`, `Blob`, `URL` et un `Audio` à part (`test/player.js`) ;
`opts.recordings.store`, le Cache Storage, `navigator.storage` et `crypto.subtle`
(`test/store.js`, et le docteur de `test/player.js`) ; `opts.worker`, le `self` du service
worker, que `browser.open({ files: ['sw.js'], worker })` charge. Le docteur n'en ajoute
aucun. Les faux paquets de `test/player.js` et de `test/store.js` (des octets qui ne sont
pas du MP3, et leur `index.json`) s'écrivent par `test/lib/fakepacks.js`. Ce sont des
doubles : le condensé de `crypto.subtle` y est celui de `createHash`, rendu dans le même
tour, quand le vrai finit un tour plus tard sur un autre fil. Le vrai Cache Storage, ce vrai
condensé, un vrai `Audio`, le vrai service worker et, sur une page déjà en ligne
(`LEARNER_PASS_URL`), ce que son hôte répond à une plage d'octets ne se voient que par la
passe d'apprenant dans un vrai navigateur, Chrome ou Edge (`phone.js`), et par le téléphone.

`B.tap` passe par les sélecteurs du shell, comme un vrai clic : un `data-*` que le
shell oublie n'y mène nulle part. `test/lib/answer.js` touche « Je ne peux pas
parler » de la même façon, mais répond aux exercices en appelant l'écran
directement : une option, une tuile ou le micro qu'un sélecteur oublierait ne se
voit qu'à un `B.tap`.

La **passe d'apprenant** (`tools/learner-pass/`, voir son README) joue la page
construite dans un vrai Chrome habillé en Safari sur iPhone, en touchant l'écran :
des jours d'étude jusqu'aux cartes parlées et chaque façon de s'en servir, l'écoute,
chaque conversation du cours (`corners.js` les prend dans `NL.content.scenarios`, une
ligne `CONVERSATION <id>` chacune, jouée une fois par position de choix : chaque choix
de chaque étape est touché), le défi, la feuille de chaque règle de grammaire
ouverte depuis sa pastille sur le parcours, à 390 px (`rules.js` : une règle listée sur
plusieurs unités a plusieurs pastilles et une seule feuille, et celles d'une unité encore fermée, comme les unités d'A2 le premier jour, s'ouvrent aussi ; une fin
`EVERY RULE SHEET OPENS`), puis chaque bouton de dix-huit écrans. Elle a besoin de
Chrome, ou d'Edge (`LEARNER_PASS_CHANNEL=msedge`), et d'un `npm install` : elle n'est ni dans `run-all.sh` ni dans la CI. Avec `LEARNER_PASS_URL`
elle joue une page déjà en ligne au lieu du dossier, sans en-tête ni secret ; `release.js` joue
sur elle le contrôle de la sortie, avec la sauvegarde que `backup.js` écrit hors de tout dépôt.
`phone.js` joue, sur la page construite avec ses enregistrements, les rangées de la
vérification du téléphone (D89) qu'un bureau peut jouer : les quatre boutons de test du
docteur, une séance, puis une conversation (la première entièrement enregistrée, sinon la
mieux enregistrée) et ses clips d'écoute,
le bouton lent, le compte du docteur à « n sur n » puis la page hors ligne, et une page neuve
du même navigateur où le compte est resté ; l'interrupteur silencieux et l'écran d'accueil,
que seul le téléphone a, n'y sont pas joués. La ligne `measured:` donne la réponse à une plage
d'octets du serveur de la passe, qui répond 206 à toute plage valide, quand elle joue le dossier
construit, et celle de l'hôte quand elle joue une page déjà en ligne (`LEARNER_PASS_URL`) :
jamais une faute. Comme le reste de la passe, elle n'est pas dans la suite.
On la
lance avant de demander au mainteneur de vérifier en apprenant. La phase 3 est
partie en production avec « Je ne peux pas parler » sans effet et le micro de Safari
qui ne notait rien, la suite au vert ; la passe trouve les deux sur ce code-là.
Son micro est faux lui aussi : la vraie voix et le vrai micro restent à essayer sur
un téléphone.

La **branche IndexedDB**, celle que prend tout vrai navigateur, n'est atteinte
que par `test/sync.js`, à travers un faux IndexedDB minimal (`idb` dans
`test/lib/browser.js`) qui survit à un rechargement : la restauration d'une
sauvegarde, la migration et le rebasage d'une progression adoptée y sont relus
au chargement suivant. Les autres suites tournent sur le repli localStorage.
Trois choses restent hors d'atteinte : le **vrai IndexedDB** d'un navigateur
(transactions qui échouent, quota, onglets qui écrivent ensemble) ; les
**suppressions contre le vrai serveur** (seul le faux serveur de
`test/sync.js` les a exécutées) ; et un **vrai appareil qui tourne encore sur
la version précédente** quand la nouvelle est déployée — les suites en écrivent
l'état, elles ne font pas tourner l'ancienne version.

Les déclencheurs de `supabase/schema.sql` ne tournent que sur la vraie base :
`test/sync.js` les reflète en JavaScript, et le SQL de `keep_reset` a été
vérifié une fois contre un Postgres local (PGlite), hors de la suite.

Et une limite du test `de`/`het` : il vérifie l'article du mot drillé, pas tous
les articles d'une phrase. Un balayage large demanderait une analyse
grammaticale — « het » est aussi le pronom impersonnel (« is het druk »), et un
infinitif substantivé est neutre quand son pluriel prend « de » (« van het
werken »). Restent donc invérifiés : l'article devant un **autre** nom à
l'intérieur d'une phrase d'exemple, l'idiome, et le registre.

Certains de ces contrôles portent un budget plutôt qu'une exigence de zéro, parce
que le contenu actuel enfreint déjà la règle : 170 phrases d'exemple (`AHEAD_BUDGET`) empruntent du
vocabulaire à une unité ultérieure, et 3 échelons n'ont aucun exercice possible.
Un budget ne peut que baisser, et chacun échoue aussi quand le compte passe
dessous, pour que le gain soit verrouillé. Le premier a fait quatre exceptions : il est
monté de 61 à 129 avec les unités 13–34, puis de 129 à 136 avec les règles de
`grammar.a1c.js`, sans qu'aucune phrase change. Ces phrases employaient déjà des mots
que le cours n'enseignait nulle part, un emprunt que rien ne comptait ; les unités,
puis les règles, en les enseignant plus tard, l'ont révélé. Il est monté une troisième fois, de 136 à 150, avec les mots d'A2 (plan 5b1, D52), qui en empruntent d'autres. Il est monté une quatrième fois, de 150 à 170, avec les règles d'A2 (plan 5b2, D52), dont les exercices en empruntent aussi. Les guillemets n'en ont plus : `lang.js` exige que la prose du cours ne mette entre
guillemets que du néerlandais (une traduction va entre parenthèses). Les leurres, les explications et les textes n'ont plus de budget : `content.js` exige que chaque item de « Comment le dit-on ici ? » ait ses leurres, que chaque item ait son explication en français et en anglais et que chaque unité ait son texte, sans en manquer un (0, la forme stricte de `main`), depuis les Merges explanations-be, explanations et texts du plan 5b4 (D52, D55) ; un compte au-dessus de 0 est une faute, jamais un budget à relever. `AHEAD_BUDGET` reste à 170, et `HOLLOW_BUDGET` à 3 (une hausse serait une faute, D52).

Les phrases sourcées (`src/content/sourced.js`) n'ont pas de budget : `content.js`
exige qu'aucune n'emploie une forme que le cours n'a pas encore enseignée à l'unité
de son mot, ce mot et sa lacune exceptés, pas même une forme fléchie d'un mot vu
(#12, récit 39). `test/lib/sequence.js` devine les formes d'un mot en lui ajoutant
les terminaisons de sa classe, sans lexique, et ne sait pas reconnaître une flexion :
il prendrait « Engelsen » pour le pluriel de « het Engels ». Le Check d'`examples` et
d'`examples-gen` refuse ces phrases avant le Merge, et `content.js` les tient
ensuite, quand le cours change autour d'elles. Ce n'est donc pas une exception à
« Un budget ne peut que baisser » : il n'y a rien à baisser.

Le balayage de `typed.js` ne tape que les formes que le contenu tient : une
façon juste de dire que ni `be` ni `also` ne connaît reste refusée, et aucun
test ne le saura. Il tape chaque forme exactement, sans faute de frappe, et ne
regarde ni la dictée ni les réponses parlées. L'apprenant qui dérive commence
une fois par jour, chaque jour, entre 7 h et 21 h, toujours à Bruxelles : il
ne voit ni une séance qui passe minuit, ni plusieurs séances à des heures qui
changent, ni des heures au hasard, ni un jour sauté. En deux cents jours, il ne
traverse que le passage à l'heure d'été du 29 mars ; celui d'octobre, c'est
`engine.js` qui le vérifie. Et comme tous les apprenants simulés, il n'oublie
rien : il répond juste 85 fois sur 100, quoi qu'il arrive. L'apprenant du grand
cours apprend en partie des copies : ses 1 972 items (comptés le 20 décembre 2026 par `grow(NL, 1950)`, comme `node test/pace.js . 300 one groot` l'appelle) sont les 1 934 du cours, et 38 repris avec un suffixe (`test/lib/grow.js`), de même difficulté et des mêmes
types d'exercice.
Il voit l'arriéré que la séance doit suivre, pas ce que des mots nouveaux feraient
au mélange des types ni à la charge d'une journée.

Le barème de la réponse libre lit les lettres au-delà de l'ASCII par le regard
arrière des regex. Un navigateur qui ne le connaît pas (Safari avant 16.4) note
avec la regex telle qu'écrite, où « één » n'est pas un mot. Aucune suite ne le
voit : Node connaît le regard arrière.

`lang.js` ne voit pas si l'anglais est naturel : il compare des clés, des chiffres et des langues, pas le sens. C'est le travail de la séance de contrôle et du mainteneur.

Les contrôles du kit (`tools/content/`, un Check par genre) relisent chaque ligne
avant Merge, mais une ligne à la fois : un leurre qui est la réponse qu'une autre
ligne du même lot ajoute (un « on dit aussi ») ne se voit qu'après Merge, dans
`content.js`. Ils ne voient ni l'idiome, ni le registre, ni si un Flamand le dit
vraiment, ni si une note explique bien : c'est ce que lisent le relecteur de chaque
lot et le mainteneur, sur la liste de `tools/content/reading.js`.
Check de `grammar` et de `scenarios` relit la garde 6d de `test/lang.js` par
`test/lib/quoted.js` (des guillemets seulement autour du néerlandais du cours, aucun mot
du cours nu dans la prose) : il ne lit pas ce que 6d ne lit pas, soit, dans un scénario,
les répliques, les choix et leurs réponses.
`test/tools/fanout.js` essaie chaque règle sur des lignes écrites pour lui, pas sur
celles des lots, et `test/tools/sources.js` ne voit pas le vrai fichier épinglé,
qui vit dans `.cache/`, que la CI n'a pas.

Et ce qu'aucun d'eux ne voit : l'idiome, le registre, l'ordre des mots, si une
phrase vaut la peine d'être apprise. Les six scénarios écrits à la main et les
antisèches ne passent pas par le contrôle d'orthographe ; les huit conversations des
genres `scenarios` et `scenarios-a2` y passent, par leur Check. Et aucun contrôle ne dit si la règle
d'une fiche est vraie, si une conversation sonne flamand, si la réponse libre d'une
règle la fait employer, ni si une nouvelle forme « on dit aussi » se dit en Flandre :
ce sont les 50 lignes des genres `grammar`, `grammar-a2`, `scenarios` et `scenarios-a2` (13, 29, 4 et 4), les 42 tâches de
règle du genre `open` (celles de A1 et de A2) et chaque nouvelle forme « on dit aussi » que le mainteneur
lit entières.

## Le passage complet du 30 septembre 2026

Un passage à la main dans un vrai navigateur, sur un build local : test de
placement (48 questions, les 12 unités d'alors), environ 540 exercices couvrant les 12
unités et les 14 types, les 6 scénarios, les deux modes d'écoute, « Mes mots »,
les 8 antisèches, le docteur audio, tous les réglages, la sauvegarde, la remise
à zéro, le clavier, le thème sombre, et chaque écran à 375 px de large.

Il a trouvé quinze bugs, tous corrigés (`cef9723`, `05d3d57`) :

- **Le thème Sombre ou Clair bloquait chaque clic.** `<html data-theme>` était
  pris pour un bouton de thème. Seul « Système » fonctionnait.
- **« Passer » sur l'échauffement par paires** laissait sans bouton pour
  continuer, et recomptait cinq échecs à chaque nouvel appui.
- **Les unités se refermaient** après quelques rechutes dans l'unité 1.
- **Deux mots, une même traduction** : une seule des deux cartes identiques
  était acceptée.
- **Micro refusé dans un scénario** : l'auto-évaluation promise n'avait pas de
  boutons.
- **Le docteur audio** annonçait une voix du nord sans aucune voix installée.
- **Des textes tronqués** : 22 phrases sans leur premier mot, « leur » affiché
  « ur », « un » affiché vide.
- **Le test de placement** pouvait afficher deux fois la même option.
- Et sept défauts plus petits : messages, leurres trop faciles, reprises.

Le même jour (`bc69373`), les exercices sont devenus un cran plus exigeants :
quatre options, orthographe exacte sous six lettres, une question à taper au
test de placement, la dictée plus tôt, la série et le défi.

## Encore ouvert

- Le contenu reste le plafond : 1 934 items, de niveau A1 et A2 ; les 22 unités d'A2 (35 à 56) ont leurs 637 mots (Merge words-a2 du plan 5b1), leurs explications (Merge explanations du plan 5b1), leurs 29 règles de grammaire (unités 35 à 55, Merge grammar-a2 du plan 5b2), quatre conversations (Merge scenarios-a2 du plan 5b2), leurs phrases prises dans Tatoeba (cinq par unité, Merge phrases-a2 du plan 5b3), leurs phrases d'exemple (Merges examples et examples-gen du plan 5b3) et leurs formes flamandes (Merge flemish du plan 5b3), leurs tâches libres (trois phrases par unité et chacune des 29 règles, Merge open du plan 5b4), leur texte de *Lezen* (Merge texts du plan 5b4), leurs leurres (Merge explanations-be du plan 5b4) et la note de chacune de leurs phrases (Merge explanations du plan 5b4) ; 40 mots n'ont pas de phrase d'exemple ; les unités 13 à 34 ont leurs mots, treize règles de grammaire (neuf unités), quatre conversations et leurs phrases prises dans Tatoeba (cinq par unité, Merge phrases du plan 4c), avec leurs explications (Merge explanations-be et Merge explanations du plan 4d), et leurs formes flamandes (Merge flemish du plan 4c), avec leurs leurres écrits (Merge explanations-be du plan 4d) ; trois de ces phrases par unité et chacune des treize règles ont leur réponse libre (Merge open du plan 4d).
- 17 mots sur 912 n'ont pas encore de phrase d'exemple (comptés après Merge examples-gen du plan 4c) : ceux dont Tatoeba avait des candidates mais que le rédacteur a passés faute d'une qui convienne, qui attendent (D14).
