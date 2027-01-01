# Vlaams

Hébergé sur Vercel, progression enregistrée par compte (Supabase). À ouvrir dans
Edge pour la reconnaissance vocale, ou à installer sur le téléphone.

Un cours de flamand pour quelqu'un qui vit en Flandre depuis des années, entend
du néerlandais tous les jours et n'arrive toujours pas à le parler.

Le cours prend **ton** prénom, **ta** commune et **ton** employeur et les glisse
dans les phrases : tu t'entraînes sur ce que tu diras vraiment. Voir
« Rends-le tien » plus bas.

Interface et traductions **en français**. Trois partis pris :

1. **Du flamand, pas du néerlandais des Pays-Bas.** Duolingo enseigne `jij`,
   `leuk`, `hoi` et un g raclé. Le Brabant flamand dit `ge`, `plezant`, `hey`,
   un g doux, commande des *pistolets* chez le *bakker* et de la *hesp* chez le
   *beenhouwer*. Tu apprends à **produire** le standard — ce que tu écris dans un
   mail au travail — et à **comprendre** la tussentaal de tes voisins. Les deux
   sont affichées côte à côte.
2. **Rien n'est acquis tant que tu ne l'as pas dit à voix haute.** Chaque élément
   monte une échelle de six barreaux et le dernier est oral.
3. **C'est le planificateur qui décide, pas un arbre de leçons.** La répétition
   espacée choisit quoi et quand. Les unités ne font que l'alimenter.

## Rends-le tien

**Réglages → Rends-le tien** : trois champs, ton prénom, ta commune, ton
employeur. Ils remplacent `{naam}`, `{stad}` et `{bedrijf}` partout — phrases,
scénarios, exercices de grammaire, jusqu'au sous-titre en haut de l'écran.

```
Ik woon in {stad}.        →  Ik woon in Aalst.
Ik werk bij {bedrijf}.    →  Ik werk bij Proximus.
Dag {naam}. Kunt ge ons een korte status geven?
```

Sans réglage, le cours reste neutre (Tom, Gent, Novatech). Tes valeurs ne
quittent jamais l'appareil : elles vivent dans le même stockage local que ta
progression, jamais dans le dépôt.

## Lancer

Ouvre `index.html`. Aucune dépendance, aucune étape de build, aucun serveur.

Pour le micro, il faut une vraie origine — `file://` ne l'accorde pas :

```sh
python -m http.server 8080      # puis http://localhost:8080
```

## Son et micro : lis ceci avant de râler

Tout dépend du navigateur, et l'app le mesure au lieu de le supposer :
**Plus → Son et micro** teste tes voix, joue une phrase, demande le micro et te
dit dans quel niveau tu es. Cet écran liste aussi les dernières erreurs vues
sur l'appareil, à copier et à envoyer.

La page hébergée parle par des **enregistrements** faits d'avance avec une voix de synthèse
flamande, téléchargés à la première visite et joués aussi hors ligne. La voix de l'appareil,
celle du tableau, lit le reste : ton prénom, ta commune, ton employeur, les mots que tu ajoutes
et les textes que les contrôles ont retenus.
[tools/audio/README.md](tools/audio/README.md) dit comment ils sont faits et contrôlés.

| Où | Voix de l'appareil | Oral |
| --- | --- | --- |
| Artefact claude.ai (Opera) | Voix système, une fois le flamand installé | Enregistre-et-compare, ou auto-évaluation si le cadre bloque le micro |
| Fichier hébergé ou servi | Idem | Enregistre-et-compare |
| Hébergé, sous Edge | Voix neuronales flamandes, sans installation | Notation automatique, mot par mot |

**Opera est le seul navigateur Chromium sans service de reconnaissance vocale.**
`webkitSpeechRecognition` y existe mais ne répond pas. Aucun code ne corrige ça,
donc l'app le détecte et bascule sur **enregistre-et-compare** : tu écoutes le
modèle, tu t'enregistres, tu joues les deux à la suite. C'est ainsi qu'on
travaillait en laboratoire de langues pendant cinquante ans.

La synthèse vocale, elle, se répare : **Paramètres → Heure et langue → Langue et
région → Ajouter une langue → Nederlands (België)**, en cochant *Voix*. Ça
installe une voix système que tous les navigateurs voient, Opera compris. Le
docteur audio a un bouton **Revérifier** — pas besoin de redémarrer.

## Sur l'écran d'accueil

Sur iPhone, **Partager → Sur l'écran d'accueil** installe Vlaams avec sa propre icône :
pas d'abonnement, pas de renouvellement, pas d'App Store. L'app installée garde sa propre copie
des données, séparée de celle du navigateur : connecte-toi avec la même adresse et tape le
**code** du mail, pas le lien, qui s'ouvre dans le navigateur. Si iOS ne reconnaît pas la voix
dans l'app installée, les exercices oraux passent à enregistre-et-compare.

## Sauvegarde — à faire avant de changer d'adresse

Passer d'une adresse à une autre, c'est changer d'origine : autre base locale,
vide. **Réglages → Exporter ma progression** avant de bouger, puis importe sur la
nouvelle adresse. Si tu es connecté, l'import part aussi dans ton compte.

Trois routes, parce que la page tourne à trois endroits : la capacité de
téléchargement de l'hôte dans l'artefact, un téléchargement classique en local ou
hébergé, et **copier/coller** qui marche partout.

## Les écrans

| Écran | À quoi il sert |
| --- | --- |
| **Aujourd'hui** | L'écran par défaut, et le seul dont tu as besoin la plupart des jours. Une seule action, environ quinze minutes. |
| **Parcours** | Cinquante-six unités, d'A1 à A2, chacune avec ses mots, et la plupart avec une règle de grammaire. Chaque carte d'unité dit combien d'éléments il reste à rencontrer avant que la suivante s'ouvre. Alimente le planificateur. |
| **Parler** | Quatorze jeux de rôle. Tu choisis ta réplique puis tu la dis. |
| **Écouter** | Du flamand à vitesse réelle sans texte, plus du shadowing. |
| **Plus** | Tes mots, les antisèches, standard/flamand, le français caché, les sons, les familles de de/het, le docteur audio. |
| **Lezen** | Depuis **Plus**. Un texte court par unité, écrit pour le cours, qui s'ouvre quand le parcours a passé son unité. Chaque mot se touche pour son sens, chaque phrase pour sa traduction. Rien n'y est noté. |
| **Ce qui résiste** | Depuis **Plus**. Les éléments le plus souvent répondus à tort sur les deux derniers mois, le plus raté d'abord, et une séance sur ces éléments seulement. |

## Le budget quotidien

Un plafond dur : **120 exercices par jour, environ 25 minutes** au rythme Normal.
Une séance a trente places de base, et l'arriéré lui en ajoute : une place de
révision de plus par quarante éléments dus, onze au plus. Une part de chaque
séance est réservée aux éléments jamais rencontrés : trente pour cent des places
de base, et jamais moins de quatre. Elle est prélevée avant que les révisions ne
remplissent le reste, et ne rétrécit pas, tant qu'il reste du nouveau à
rencontrer. Une seule fonction décide du contenu d'une séance
(`NL.srs.compose()`), et l'écran d'accueil l'interroge elle aussi (ADR 0007).
Ce qui déborde attend, et ne s'affiche jamais comme un arriéré.

C'est le seul mécanisme qui empêche la dette de révisions : sans lui, une
simulation sur 400 jours passe à deux heures par jour au sixième mois.

| Rythme | Par jour | Plafond |
| --- | --- | --- |
| Tranquille | 15 min | 70 exercices |
| **Normal** | **25 min** | **120** |
| Intensif | 45 min | 200 |

Chaque élément porte aussi un **palier** : tout le vocabulaire ne monte pas
jusqu'à l'oral. On comprend 4 000 mots, on en produit 1 500.

## L'échelle de production

Le type d'exercice n'est pas tiré au hasard : il dépend de ce que tu sais déjà.

Chaque barreau propose un **ensemble** de types, jamais un seul, et un
gouverneur évite ce que l'élément a eu la dernière fois. Une passe d'étalement
réordonne ensuite la file pour qu'aucun type ne colle à lui-même.

| Barreau | Nom | Mot | Phrase |
| --- | --- | --- | --- |
| 0 | découverte | pick · recall | pick · recall |
| 1 | reconnaissance | article · l'intrus · dictée | assemblage · standaard/Vlaams · trou |
| 2 | à l'oreille | dictée · écrire | trou · corrige l'erreur · dictée |
| 3 | à l'écrit | écrire · dictée · parler | parler · écrire |
| 4 | à voix haute | écrire · trou · dictée | écrire · trou · corrige l'erreur |
| 5 | consolidé | **parler** | **parler** |
| 6 | ancré | alterné | alterné, dont réponse libre |

L'échelon 5 est **parler** et rien d'autre : c'est ce qui garantit que rien n'est
acquis sans être sorti de ta bouche. Un élément jamais dit se voit proposer
**parler** en premier dès l'échelon 3 ; il garde alors son échelon, et c'est
l'exercice écrit qui suit, dans la même séance, qui le fait monter. Cet exercice
écrit se **tape** au clavier : un trou à choisir ou des tuiles à ranger ne
montrent pas que tu sais l'écrire.

Les QCM proposent **quatre** options, et les leurres sont choisis de même nature
(nom contre nom, verbe contre verbe) et du même genre : on ne les élimine pas
sans connaître le mot. À l'écrit, un mot de moins de six lettres s'écrit
**exactement** ; au-delà, une lettre de travers est pardonnée. Une réponse à une
lettre près est signalée « Presque ».

## Série et défi

Chaque bonne réponse d'affilée fait monter la **série** (🔥) ; au-delà de 5,
chaque réponse rapporte un point d'XP de plus, au-delà de 10, deux. La première
faute la remet à zéro, et le record est gardé.

Le **Défi** (⚡, sur Aujourd'hui et dans Plus) : vingt exercices de production
tirés de ce que tu as déjà rencontré — écrire, dictée, trou, corrige, ordre —,
**trois vies**, aucune reprise. Parler en est exclu : l'auto-évaluation n'a pas
sa place dans un score. Les réponses comptent comme de vraies révisions, et le
meilleur score reste à battre. Il se débloque après dix éléments rencontrés.

Deux règles trouvées en simulation, et testées :

- une rechute redescend de **deux** barreaux et **rentre dans l'échelle** — elle
  ne repart pas du bas pour remonter en multipliant (aucun intervalle ne dure
  moins d'un jour), sinon l'élément oscille sous son plafond sans jamais en
  sortir ;
- elle ne redescend **jamais sous le barreau 1** : on ne te REPRÉSENTE pas un mot
  que tu connais depuis des mois ;
- au sommet de son palier, l'intervalle **continue de croître** puis l'élément
  sort du paquet quotidien. Figé, il reviendrait tous les jours à vie.

Les mots transparents — *de tram, de garage, direct* — ne sautent que l'exercice
de sens : ils démarrent au barreau 1 et gardent l'article, les dictées et
l'exercice parlé. Ressembler à un mot connu dit le sens, pas l'article ni le son
(ADR 0004).

## Ce que le français t'apporte

Une part du flamand vient directement du français : `merci`, `allez`, `plezant`
(plaisant), `ambetant` (embêtant), `een tas koffie`, `de confituur`, `het
pistolet`. La fiche **Le français caché dans le flamand** les rassemble, avec les
faux amis en contrepoids. Trois voyelles néerlandaises — `eu`, `oe`, `u` —
existent déjà en français, ce qu'un anglophone n'a pas.

Et les nombres suivent : `zeventig` = **septante**, `negentig` = **nonante**.

## Compte et synchronisation

Connexion sans mot de passe : un lien par mail, ou le **code à six chiffres** du
même mail — indispensable quand le lien s'ouvre dans un autre navigateur que
celui où tu étudies.

L'appareil reste la source immédiate. Chaque réponse s'écrit d'abord en local
(IndexedDB), puis dans une boîte d'envoi qui part vers la base dès qu'il y a du
réseau. Hors ligne, rien ne change ; au retour, tout rattrape.

- **Conflits** : par fiche, la révision la plus récente gagne — côté serveur
  aussi, par un déclencheur qui ignore une écriture plus ancienne.
- **Réglages** : fusion champ par champ. L'XP se prend au maximum, la série suit
  le jour le plus récent, les listes s'unissent.
- **Première connexion** : la progression déjà présente sur l'appareil est
  adoptée par le compte.
- **Remise à zéro** : « Remettre la progression à zéro » efface la progression
  (fiches, historique des réponses, frontière, conversations et écoutes faites)
  sur l'appareil et sur le serveur, avant que la synchro suivante ne le relise.
  Réglages, score et mots personnels restent ; les autres appareils comparent la
  date de la remise à zéro et abandonnent ce qui est plus ancien (ADR 0006).
- **Autre compte sur le même appareil** : l'appareil est effacé d'abord. La
  déconnexion envoie ce qui reste, puis efface.
- **Sans configuration** (pas de variables Supabase au build), la synchro est
  inerte : l'app fonctionne en local, comme l'artefact et les tests.

## Mettre en ligne — Supabase + Vercel

**1. Supabase** — crée un projet sur supabase.com, puis :

- **SQL Editor** : colle et exécute [supabase/schema.sql](supabase/schema.sql).
  Tables, RLS (chacun ne voit que ses lignes) et déclencheur « le plus récent
  gagne ». Le script peut être relancé sans danger.
- **Authentication → URL Configuration** : *Site URL* = l'adresse Vercel,
  et ajoute-la aussi dans *Redirect URLs*.
- **Authentication → Email Templates → Magic Link** et **Confirm signup** : ajoute le code aux
  **deux** mails, par exemple `<p>Ou tape ce code : <b>{{ .Token }}</b></p>`. Une adresse
  nouvelle ou non confirmée reçoit le second (Supabase, « Passwordless email logins »), et
  l'app installée ne peut se connecter que par le code.
- **Project Settings → API** : copie *Project URL* et la clé *anon / publishable*.
  Cette clé est publique par conception ; c'est la RLS qui protège les données.

**2. Vercel** — *Add New → Project*, importe ce dépôt GitHub, puis dans
*Environment Variables* :

| Nom | Valeur |
| --- | --- |
| `SUPABASE_URL` | l'URL du projet |
| `SUPABASE_ANON_KEY` | la clé anon |

Rien d'autre à régler : [vercel.json](vercel.json) donne la commande de build
(`sh build.sh`) et le dossier publié (`dist/`). Chaque push sur `main`
redéploie. Après avoir changé une variable, relance un déploiement.

**3. Adresse finale** — reviens dans Supabase mettre l'adresse définitive dans
*Site URL* et *Redirect URLs* si elle a changé (domaine perso, par exemple).

Le workflow [.github/workflows/test.yml](.github/workflows/test.yml) teste chaque
push dans les quatre combinaisons voix/navigateur, plus un build avec la synchro
activée. Un run rouge veut dire : ne fais pas confiance à ce déploiement.

Build local avec la synchro :

```sh
SUPABASE_URL=https://xxxx.supabase.co SUPABASE_ANON_KEY=... sh build.sh
```

## Fichiers

```
src/core/     util  fr (toute l'interface)  state (IndexedDB)  srs  speech  audio  sync (Supabase)  errlog (journal d'erreurs local)
src/content/  lexicon.a1  lexicon.a1b  lexicon.a1c (écrit par le kit)  lexicon.a2 (écrit par le kit)  grammar  reference  scenarios  index
src/ex/       les types d'exercices, derrière une seule interface
src/ui/       shell  session  home  scenario  listen  library  doctor  account  mistakes
styles.css    le système de design
build.sh      concatène le tout en index.html + artifact.html, et prépare dist/
vendor/       supabase-js (UMD, version dans SUPABASE_VERSION), seulement dans index.html
supabase/     schéma de la base, RLS et déclencheurs
vercel.json   build et en-têtes pour Vercel
tools/icons/  les PNG de l'icône d'accueil, tirés de icons/maskable.svg : node tools/icons/make.js . (une fois, quand le dessin change)
test/         tests sans navigateur
```

Pas de bundler. Chaque fichier est un script qui accroche son objet à `NL.*`,
donc le build est une concaténation et seul l'ordre (dans `build.sh`) compte.
Après toute modification : `sh build.sh`.

## Ajouter du contenu

```js
W(nl, fr, art, be, note)   // W('de hesp', 'le jambon', 'de', null, 'Mot flamand ; le nord dit "ham".')
P(nl, fr, be, note)        // P('Hoeveel is het?', 'Ça fait combien ?', 'Hoeveel is ’t?')
```

`art` (`de`/`het`) doit correspondre à l'article dans `nl` — les tests le
vérifient. Les identifiants viennent de la position dans l'unité : **réordonner
un tableau renomme ses éléments et efface leur historique**. Ajoute à la fin.

## Tests

Toute la suite, comme la CI : `sh test/run-all.sh`. Ce qu'elle couvre, ce
qu'elle ne voit pas et le dernier passage complet sont dans
[TESTING.md](TESTING.md). Un par un :

```sh
node test/smoke.js    "$(pwd)"              # contenu, échelle, exercices, notation, balayage français
node test/content.js  "$(pwd)"              # orthographe, exercices constructibles, vocabulaire d'une unité ultérieure, alias
node test/engine.js   "$(pwd)"              # contenu d'une séance et retour des éléments, horloge en marche
node test/screens.js  "$(pwd)"              # chaque écran dans quatre états, relu comme du texte
node test/sim.js      "$(pwd)"              # chaque écran, une séance, un scénario, une série d'écoute
node test/firstrun.js "$(pwd)"              # base vide : premier écran, première séance, sauvegarde
node test/sync.js     "$(pwd)"              # deux appareils, faux Supabase : adoption, conflits, panne, comptes
node test/journey.js  "$(pwd)" nl-BE OPR    # parcours complet d'un utilisateur
node test/pace.js     "$(pwd)" 400          # 400 jours : charge, variété, exigence
```

`journey.js` prend une voix (`nl-BE`, `nl-NL`, `none`) et un navigateur (`OPR`,
`EDG`), parce que c'est là que vivent les vrais problèmes. Lance les huit :

```sh
for c in "nl-BE OPR" "nl-NL OPR" "none OPR" "nl-BE EDG" "nl-NL EDG" "none EDG" "nl-BE IOS" "nl-BE SAF"; do
  set -- $c; node test/journey.js "$(pwd)" "$1" "$2" | tail -1
done
```

`smoke.js` vérifie aussi qu'aucune chaîne d'interface anglaise ou néerlandaise ne
survit dans le build.

## État

**Livré** : interface et contenu en français de Belgique (56 unités, 1934
éléments, 14 scénarios, 8 antisèches, 51 règles) ; docteur audio et
enregistre-et-compare pour Opera ; sauvegarde export/import ; personnalisation
prénom/commune/employeur ; le cours dit par des enregistrements.

**Moteur, refait après simulation** : budget quotidien borné, paliers par
élément, les deux correctifs d'intervalle, gouverneur de variété et étalement,
déverrouillage par frontière contiguë, deux comptes, rencontrés et produits, sans pourcentage,
quatre nouveaux types d'exercice — l'intrus, corrige l'erreur, standaard of
Vlaams, réponse libre notée sur rubrique.

**À venir** : A2 est livré : les unités 35 à 56 ont tout ce qu'ont les trente-quatre premières, leurs
mots, leurs règles de grammaire, leurs conversations, leurs phrases et leurs exemples,
leurs formes flamandes, leurs explications, leurs tâches ouvertes et leur texte de *Lezen*
(phases 5a et 5b). La suite, dans l'ordre : les *Missions* et l'écoute longue, puis B1 → B2.
