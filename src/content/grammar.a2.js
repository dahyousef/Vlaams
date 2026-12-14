/* Règles de grammaire des unités 35 à 55 (A2). Même forme que grammar.js.
   Écrit par la fusion du genre grammar-a2 (tools/content/kinds/grammar-a2.js) depuis ses lignes prises :
   une correction passe par ses lignes, jamais par ce fichier (CLAUDE.md). Les unités de
   lexicon.a2.js gardent grammar: [] dans leur fichier ; la boucle en bas range chaque règle dans la
   liste de son unité au chargement, et lève une erreur, avec l’id de la règle, quand l’unité manque. */
NL.content = NL.content || {};
NL.content.patterns = NL.content.patterns || [];
(function () {
  'use strict';
  const D = (nl, g, gap) => ({ nl, ...NL.gloss.pair(g), gap });
  const P = p => NL.content.patterns.push(p);

  P({
    id: 'g-deze-die', unit: 'woordjes', level: 'A2',
    title: { fr: '<span class="nl">Deze</span>, <span class="nl">die</span>, <span class="nl">dit</span>, <span class="nl">dat</span>', en: '<span class="nl">Deze</span>, <span class="nl">die</span>, <span class="nl">dit</span>, <span class="nl">dat</span>' },
    rule: { fr: '« de » : « deze, die, dezelfde » ; « het » : « dit, dat, hetzelfde ».', en: '“de”: “deze, die, dezelfde”; “het”: “dit, dat, hetzelfde”.' },
    nl: 'Dat probleem is niet groot.', fr: 'Ce problème-là n’est pas grand.', en: 'That problem is not big.',
    explain: {
      fr: 'Devant un mot en <i class="nl">de</i> ou un pluriel : <i class="nl">deze</i> (près), <i class="nl">die</i> (loin), <i class="nl">dezelfde</i> (le même) ; devant un mot en <i class="nl">het</i> : <i class="nl">dit</i>, <i class="nl">dat</i>, <i class="nl">hetzelfde</i> ; l’adjectif prend -e : <span class="ex">Dit grote huis is nieuw</span>. Devant <i class="nl">zijn</i>, <i class="nl">dit</i> introduit tout : <span class="ex">Dit is mijn collega</span>. Le français suit le genre (ce, cette, ces) et n’ajoute -ci ou -là que pour marquer près ou loin ; le néerlandais le dit dans le mot. En flamand, <i class="nl">die</i> reprend quelqu’un qu’on vient de nommer : <span class="ex">Mijn buurman? Die werkt bij ons</span>.',
      en: 'Before a <i class="nl">de</i>-word or a plural: <i class="nl">deze</i> (near), <i class="nl">die</i> (far), <i class="nl">dezelfde</i> (the same); before a <i class="nl">het</i>-word: <i class="nl">dit</i>, <i class="nl">dat</i>, <i class="nl">hetzelfde</i>; the adjective takes -e: <span class="ex">Dit grote huis is nieuw</span>. Before <i class="nl">zijn</i>, <i class="nl">dit</i> introduces anything: <span class="ex">Dit is mijn collega</span>. French follows gender (ce, cette, ces) and adds -ci or -là only to mark near or far; Dutch says it in the word. In Flemish, <i class="nl">die</i> picks up someone just named: <span class="ex">Mijn buurman? Die werkt bij ons</span>.'
    },
    drills: [
      D('Ik neem deze stoel niet.', { fr: 'Je ne prends pas cette chaise-ci.', en: 'I am not taking this chair.' }, 'deze'),
      D('Mijn buurman? Die werkt bij ons.', { fr: 'Mon voisin ? Lui, il travaille chez nous.', en: 'My neighbour? He works with us.' }, 'Die'),
      D('Dit zijn mijn kinderen.', { fr: 'Ce sont mes enfants.', en: 'These are my children.' }, 'Dit'),
      D('Hoeveel kost dat boek?', { fr: 'Combien coûte ce livre ?', en: 'How much does that book cost?' }, 'dat'),
      D('Wij hebben hetzelfde probleem.', { fr: 'Nous avons le même problème.', en: 'We have the same problem.' }, 'hetzelfde')
    ]
  });

  P({
    id: 'g-scheidbaar-ge', unit: 'gaanworden', level: 'A2',
    title: { fr: 'Verbes séparables : <span class="nl">ge</span> au milieu', en: 'Separable verbs: <span class="nl">ge</span> in the middle' },
    rule: { fr: 'Au participe, « ge » se glisse entre le préfixe et le verbe.', en: 'In the participle, “ge” goes between the prefix and the verb.' },
    nl: 'Ik ben gisteren teruggekomen.', fr: 'Je suis revenu hier.', en: 'I came back yesterday.',
    explain: {
      fr: 'Le préfixe séparable est accentué et reste à part, donc <b><i class="nl">ge</i></b> s’insère entre lui et le verbe : <i class="nl">ophalen</i> donne <i class="nl">opgehaald</i>, <i class="nl">terugkomen</i> donne <i class="nl">teruggekomen</i>. Le mot reste entier, et il se ressoude à la fin de la phrase : <span class="ex">Ik moet de kinderen ophalen</span>. Un préfixe non accentué (<i class="nl">be-</i>, <i class="nl">ge-</i>, <i class="nl">her-</i>, <i class="nl">ont-</i>, <i class="nl">ver-</i>) ne se détache pas et n’ajoute pas de <i class="nl">ge</i> : <i class="nl">ontmoeten</i> donne <i class="nl">ontmoet</i>. Le français n’a pas de verbe qui se brise ainsi : écoutez le préfixe, et cherchez <i class="nl">ge</i> au milieu du mot.',
      en: 'The separable prefix is stressed and stands apart, so <b><i class="nl">ge</i></b> goes between it and the verb: <i class="nl">ophalen</i> gives <i class="nl">opgehaald</i>, <i class="nl">terugkomen</i> gives <i class="nl">teruggekomen</i>. The word stays whole, and it joins up again at the end of the clause: <span class="ex">Ik moet de kinderen ophalen</span>. An unstressed prefix (<i class="nl">be-</i>, <i class="nl">ge-</i>, <i class="nl">her-</i>, <i class="nl">ont-</i>, <i class="nl">ver-</i>) does not split and adds no <i class="nl">ge</i>: <i class="nl">ontmoeten</i> gives <i class="nl">ontmoet</i>. French has no verb that breaks apart like this: listen for the prefix, and look for <i class="nl">ge</i> in the middle of the word.'
    },
    drills: [
      D('Is de vergadering al afgelopen?', { fr: 'La réunion est-elle déjà terminée ?', en: 'Is the meeting over already?' }, 'afgelopen'),
      D('De regen is al opgehouden.', { fr: 'La pluie a déjà cessé.', en: 'The rain has already stopped.' }, 'opgehouden'),
      D('Wanneer is hij teruggekomen?', { fr: 'Quand est-il revenu ?', en: 'When did he come back?' }, 'teruggekomen'),
      D('Wie heeft het licht uitgedaan?', { fr: 'Qui a éteint la lumière ?', en: 'Who turned off the light?' }, 'uitgedaan'),
      D('Het feest kan niet doorgaan.', { fr: 'La fête ne peut pas avoir lieu.', en: 'The party cannot go ahead.' }, 'doorgaan')
    ]
  });

  P({
    id: 'g-mijn-hand', unit: 'lichaam', level: 'A2',
    title: { fr: 'Le corps : <span class="nl">mijn arm</span>', en: 'The body: <span class="nl">mijn arm</span>' },
    rule: { fr: 'Verbe sur son corps : « zijn arm », sans « zich ».', en: 'A verb on your own body: “zijn arm”, no “zich”.' },
    nl: 'Ik kan mijn schouder bewegen.', fr: 'Je peux bouger mon épaule.', en: 'I can move my shoulder.',
    explain: {
      fr: 'Le français ajoute se avec l’article quand l’action est faite à son propre corps (il <b>s’est cassé le bras</b>, elle s’est coupé le doigt), et met seulement l’article pour un mouvement (ouvre la bouche, lève la main) et pour la douleur (j’ai mal au genou). Le néerlandais met le <b>possessif</b> dans tous les cas, sans <i class="nl">zich</i> : <span class="ex">Hij heeft zijn arm gebroken</span>. Douleur : <span class="ex">Ik heb pijn aan mijn knie</span>. <i class="nl">Hij heeft zich de arm gebroken</i> est faux. À reconnaître : <i class="nl">pijn aan de knie</i>, <i class="nl">op de schouder</i>.',
      en: 'French adds se with the article when the action is done to one’s own body (il <b>s’est cassé le bras</b>, elle s’est coupé le doigt), and puts only the article for a movement (ouvre la bouche, lève la main) and for pain (j’ai mal au genou). Dutch puts the <b>possessive</b> in every case, with no <i class="nl">zich</i>: <span class="ex">Hij heeft zijn arm gebroken</span>. Pain: <span class="ex">Ik heb pijn aan mijn knie</span>. <i class="nl">Hij heeft zich de arm gebroken</i> is wrong. To recognise: <i class="nl">pijn aan de knie</i>, <i class="nl">op de schouder</i>.'
    },
    drills: [
      D('Hij heeft zijn arm gebroken.', { fr: 'Il s’est cassé le bras.', en: 'He has broken his arm.' }, 'zijn'),
      D('Ik heb pijn aan mijn knie.', { fr: 'J’ai mal au genou.', en: 'I have a pain in my knee.' }, 'mijn'),
      D('Haar rug doet pijn.', { fr: 'Elle a mal au dos.', en: 'Her back hurts.' }, 'Haar'),
      D('Doe je mond open.', { fr: 'Ouvre la bouche.', en: 'Open your mouth.' }, 'je'),
      D('Zij ademen door hun neus.', { fr: 'Ils respirent par le nez.', en: 'They breathe through their nose.' }, 'hun')
    ]
  });

  P({
    id: 'g-verleden-zwak', unit: 'tijdstip', level: 'A2',
    title: { fr: 'Le prétérit des verbes réguliers', en: 'The simple past of regular verbs' },
    rule: { fr: 'Radical + « -te » ou « -de » : « maakte », « woonde ».', en: 'Stem + “-te” or “-de”: “maakte”, “woonde”.' },
    nl: 'Toen woonde mijn oom in {stad}.', fr: 'À l’époque, mon oncle habitait à {stad}.', en: 'Back then my uncle lived in {stad}.',
    explain: {
      fr: 'Le verbe régulier prend, au prétérit, le radical + <i class="nl">-te</i> (pluriel <i class="nl">-ten</i>) après les consonnes de <i class="nl">’t kofschip</i>, sinon <i class="nl">-de</i> (<i class="nl">-den</i>) : <i class="nl">werkte</i>, <i class="nl">woonde</i>. On juge d’après l’infinitif : <i class="nl">leven</i> donne <i class="nl">leefde</i>. Ce temps dit comment c’était et plante le décor : <span class="ex">Vroeger woonde ik hier</span>. Il joue le rôle de l’imparfait et, contrairement au passé simple, c’est un temps parlé. Le passé composé reste le parfait néerlandais, et en Flandre on le garde pour un fait précis : <span class="ex">Gisteren heb ik gewerkt</span>.',
      en: 'A regular verb takes, in the simple past, the stem + <i class="nl">-te</i> (plural <i class="nl">-ten</i>) after the consonants of <i class="nl">’t kofschip</i>, otherwise <i class="nl">-de</i> (<i class="nl">-den</i>): <i class="nl">werkte</i>, <i class="nl">woonde</i>. Judge from the infinitive: <i class="nl">leven</i> gives <i class="nl">leefde</i>. This tense says how things were and sets the scene: <span class="ex">Vroeger woonde ik hier</span>. It does the work of the French imparfait and, unlike the passé simple, it is a spoken tense. The passé composé stays the Dutch perfect, and in Flanders the perfect is kept for a single event: <span class="ex">Gisteren heb ik gewerkt</span>.'
    },
    drills: [
      D('Waar woonde je vroeger?', { fr: 'Où habitais-tu autrefois ?', en: 'Where did you live before?' }, 'woonde'),
      D('Speelden jullie vaak op straat?', { fr: 'Vous jouiez souvent dans la rue ?', en: 'Did you often play in the street?' }, 'Speelden'),
      D('Mijn opa maakte vroeger altijd soep.', { fr: 'Mon grand-père faisait toujours de la soupe autrefois.', en: 'My grandfather always used to make soup.' }, 'maakte'),
      D('Als kind wandelde ik elke dag naar school.', { fr: 'Enfant, je marchais chaque jour jusqu’à l’école.', en: 'As a child I walked to school every day.' }, 'wandelde'),
      D('Wij fietsten vroeger naar de stad.', { fr: 'Autrefois, nous allions à vélo en ville.', en: 'We used to cycle into town.' }, 'fietsten')
    ]
  });

  P({
    id: 'g-geleden', unit: 'tijdstip', level: 'A2',
    title: { fr: '<span class="nl">geleden</span> et <span class="nl">over</span>', en: '<span class="nl">geleden</span> and <span class="nl">over</span>' },
    rule: { fr: '« geleden » suit la durée ; « over » la précède.', en: '“geleden” follows the length; “over” comes before it.' },
    nl: 'Dat was lang geleden.', fr: 'C’était il y a longtemps.', en: 'That was a long time ago.',
    explain: {
      fr: '<i class="nl">geleden</i> vient <b>après</b> la durée, avec le passé : <span class="ex">Ik was daar twee jaar geleden</span> (il y a deux ans). Pour l’avenir, <i class="nl">over</i> précède la durée, avec le présent : <span class="ex">Over een week is het weekend</span> (dans une semaine) ; en Flandre aussi <i class="nl">binnen een week</i>. <i class="nl">in een week</i> veut dire en une semaine, non dans une semaine. Ce qui dure encore se dit au présent : <i class="nl">al</i> + une durée, <i class="nl">sinds</i> + un point de départ : <span class="ex">Ik woon hier al drie jaar</span> (depuis trois ans), <span class="ex">Ik woon hier sinds januari</span> ; le passé dirait que c’est fini.',
      en: '<i class="nl">geleden</i> comes <b>after</b> the length, with a past tense: <span class="ex">Ik was daar twee jaar geleden</span> (two years ago). For the future, <i class="nl">over</i> comes before the length, with the present: <span class="ex">Over een week is het weekend</span> (in a week); in Flanders also <i class="nl">binnen een week</i>. <i class="nl">in een week</i> means within a week, not in a week’s time. What is still going on is said in the present: <i class="nl">al</i> + a length, <i class="nl">sinds</i> + a starting point: <span class="ex">Ik woon hier al drie jaar</span> (for three years), <span class="ex">Ik woon hier sinds januari</span>; the past would say it is over.'
    },
    drills: [
      D('Ik heb haar een uur geleden gezien.', { fr: 'Je l’ai vue il y a une heure.', en: 'I saw her an hour ago.' }, 'geleden'),
      D('Mijn vakantie is over een week.', { fr: 'Mes vacances sont dans une semaine.', en: 'My holiday is in a week.' }, 'over'),
      D('Ik ken hem al tien jaar.', { fr: 'Je le connais depuis dix ans.', en: 'I have known him for ten years.' }, 'al'),
      D('Sinds maandag ben ik ziek.', { fr: 'Je suis malade depuis lundi.', en: 'I have been ill since Monday.' }, 'Sinds'),
      D('Een week geleden was ik nog in Brussel.', { fr: 'Il y a une semaine, j’étais encore à Bruxelles.', en: 'A week ago I was still in Brussels.' }, 'geleden')
    ]
  });

  P({
    id: 'g-vergrotend', unit: 'karakter', level: 'A2',
    title: { fr: 'Le comparatif', en: 'The comparative' },
    rule: { fr: 'Adjectif + « -er », puis « dan » : « grappiger dan ».', en: 'Adjective + “-er”, then “dan”: “grappiger dan”.' },
    nl: 'Hij is grappiger dan zijn baas.', fr: 'Il est plus drôle que son patron.', en: 'He is funnier than his boss.',
    explain: {
      fr: 'On ajoute <i class="nl">-er</i> à l’adjectif, puis <i class="nl">dan</i> : <span class="ex">Mijn broer is grappiger dan ik</span>. Le français met un petit mot devant l’adjectif et ne le change pas ; le néerlandais change l’adjectif lui-même, même long (<i class="nl">interessanter</i>), et n’y met pas <i class="nl">meer</i>. Après un r, c’est <i class="nl">-der</i> (<i class="nl">duur</i>, <i class="nl">duurder</i>). Irréguliers : <i class="nl">goed</i>, <i class="nl">beter</i> ; <i class="nl">graag</i>, <i class="nl">liever</i> : <span class="ex">Ik wil liever thee</span> (je préfère le thé). À l’oral on entend souvent <i class="nl">groter als</i> ; à l’écrit, <i class="nl">dan</i>.',
      en: 'Add <i class="nl">-er</i> to the adjective, then <i class="nl">dan</i>: <span class="ex">Mijn broer is grappiger dan ik</span>. French puts a small word before the adjective and leaves it unchanged; Dutch changes the adjective itself, even a long one (<i class="nl">interessanter</i>), and does not put <i class="nl">meer</i> before it. After an r it is <i class="nl">-der</i> (<i class="nl">duur</i>, <i class="nl">duurder</i>). Irregular: <i class="nl">goed</i>, <i class="nl">beter</i>; <i class="nl">graag</i>, <i class="nl">liever</i>: <span class="ex">Ik wil liever thee</span> (I prefer tea). In speech you often hear <i class="nl">groter als</i>; in writing, <i class="nl">dan</i>.'
    },
    drills: [
      D('Mijn zus is veel grappiger dan ik.', { fr: 'Ma sœur est beaucoup plus drôle que moi.', en: 'My sister is much funnier than me.' }, 'grappiger'),
      D('Deze fiets is duurder dan die.', { fr: 'Ce vélo est plus cher que celui-là.', en: 'This bike is more expensive than that one.' }, 'duurder'),
      D('Ik wil liever thee dan koffie.', { fr: 'Je préfère du thé plutôt que du café.', en: 'I would rather have tea than coffee.' }, 'liever'),
      D('Is hij echt koppiger dan ik?', { fr: 'Est-il vraiment plus têtu que moi ?', en: 'Is he really more stubborn than me?' }, 'koppiger'),
      D('Het weer is beter dan gisteren.', { fr: 'Le temps est meilleur qu’hier.', en: 'The weather is better than yesterday.' }, 'beter')
    ]
  });

  P({
    id: 'g-verleden-sterk', unit: 'praten', level: 'A2',
    title: { fr: 'Le prétérit des verbes forts', en: 'The simple past of strong verbs' },
    rule: { fr: 'Beaucoup de verbes courants changent de voyelle au prétérit.', en: 'Many common verbs change vowel in the simple past.' },
    nl: 'Wat zei de baas?', fr: 'Qu’a dit le patron ?', en: 'What did the boss say?',
    explain: {
      fr: 'Ces verbes irréguliers changent de voyelle là où les verbes réguliers ajoutent <i class="nl">-te</i> ou <i class="nl">-de</i> : <i class="nl">gaan, ging</i>, <i class="nl">komen, kwam</i>, <i class="nl">zien, zag</i>. Au singulier, aucune terminaison ; au pluriel, <i class="nl">-en</i> : <i class="nl">ging</i>, <i class="nl">gingen</i>. Quelques-uns changent aussi de consonne : <i class="nl">denken, dacht</i>. Là où le français choisit entre deux temps (il a dit, je pensais), le néerlandais dit <i class="nl">zei</i>, <i class="nl">dacht</i> : <span class="ex">Ik dacht dat hij ziek was</span>. Le passé simple français ne s’emploie qu’à l’écrit ; les Flamands emploient ce prétérit même à l’oral, à côté du passé composé, surtout pour rapporter ce qu’on a dit ou pensé.',
      en: 'These irregular verbs change vowel where regular verbs add <i class="nl">-te</i> or <i class="nl">-de</i>: <i class="nl">gaan, ging</i>, <i class="nl">komen, kwam</i>, <i class="nl">zien, zag</i>. The singular has no ending; the plural adds <i class="nl">-en</i>: <i class="nl">ging</i>, <i class="nl">gingen</i>. A few change consonant too: <i class="nl">denken, dacht</i>. Where French chooses between two tenses (he said, I was thinking), Dutch says <i class="nl">zei</i>, <i class="nl">dacht</i>: <span class="ex">Ik dacht dat hij ziek was</span>. The French simple past is only written; Flemings use this past even in speech, beside the perfect, above all to report what was said or thought.'
    },
    drills: [
      D('Hij zei dat hij ziek was.', { fr: 'Il a dit qu’il était malade.', en: 'He said he was ill.' }, 'zei'),
      D('Ik wist het niet.', { fr: 'Je ne le savais pas.', en: 'I did not know it.' }, 'wist'),
      D('Toen kwam de baas binnen.', { fr: 'Alors le patron est entré.', en: 'Then the boss came in.' }, 'kwam'),
      D('Hoe vond je het?', { fr: 'Comment l’as-tu trouvé ?', en: 'What did you think of it?' }, 'vond'),
      D('Ik zag hem gisteren in de stad.', { fr: 'Je l’ai vu hier en ville.', en: 'I saw him yesterday in town.' }, 'zag')
    ]
  });

  P({
    id: 'g-indirecte-vraag', unit: 'praten', level: 'A2',
    title: { fr: 'La question dans la phrase', en: 'A question inside a sentence' },
    rule: { fr: 'Dans une question insérée, le verbe va à la fin.', en: 'In an embedded question, the verb goes to the end.' },
    nl: 'Kun je me zeggen waar het station is?', fr: 'Peux-tu me dire où est la gare ?', en: 'Can you tell me where the station is?',
    explain: {
      fr: 'Une question insérée est une subordonnée, comme après <i class="nl">dat</i> ou <i class="nl">omdat</i> : elle garde son mot interrogatif et envoie le verbe <b>à la fin</b>, sans inversion : <span class="ex">Ik wil weten waar het station is</span>. Une question oui/non commence par <i class="nl">of</i> : <span class="ex">Ik vraag me af of ze komt</span>. Le français garde l’ordre de la question (savez-vous où est la gare) ; <i class="nl">of</i> rend si au sens de est-ce que, jamais <i class="nl">als</i>, qui n’est si que dans une condition. À l’oral, les Flamands ajoutent souvent <i class="nl">dat</i> (<i class="nl">waar dat het station is</i>) : reconnaissez-le, écrivez la forme simple.',
      en: 'An embedded question is a subordinate clause, as after <i class="nl">dat</i> or <i class="nl">omdat</i>: it keeps its question word and sends the verb <b>to the end</b>, with no inversion: <span class="ex">Ik wil weten waar het station is</span>. A yes/no question starts with <i class="nl">of</i>: <span class="ex">Ik vraag me af of ze komt</span>. French keeps the question order (do you know where is the station); <i class="nl">of</i> means whether, never <i class="nl">als</i>, which is if only in a condition. In speech Flemings often add <i class="nl">dat</i> (<i class="nl">waar dat het station is</i>): recognise it, write the plain form.'
    },
    drills: [
      D('Ik wil weten wat hij bedoelt.', { fr: 'Je veux savoir ce qu’il veut dire.', en: 'I want to know what he means.' }, 'bedoelt'),
      D('Zeg me wat je denkt.', { fr: 'Dis-moi ce que tu penses.', en: 'Tell me what you think.' }, 'denkt'),
      D('Ik vraag me af of ze komt.', { fr: 'Je me demande si elle vient.', en: 'I wonder whether she is coming.' }, 'of'),
      D('Ik kan niet begrijpen waarom hij lacht.', { fr: 'Je ne peux pas comprendre pourquoi il rit.', en: 'I can’t understand why he is laughing.' }, 'lacht'),
      D('Hier kun je zien hoe het werkt.', { fr: 'Ici tu peux voir comment ça marche.', en: 'Here you can see how it works.' }, 'werkt')
    ]
  });

  P({
    id: 'g-toen-als', unit: 'liefde', level: 'A2',
    title: { fr: '<span class="nl">Toen</span>, <span class="nl">als</span>, <span class="nl">wanneer</span> : trois façons de dire quand', en: '<span class="nl">Toen</span>, <span class="nl">als</span>, <span class="nl">wanneer</span>: three ways to say when' },
    rule: { fr: '« toen » : passé unique ; « als » : sinon ; « wanneer » : question.', en: '“toen”: one time in the past; “als”: otherwise; “wanneer”: question.' },
    nl: 'Toen ik jong was, had ik veel tijd.', fr: 'Quand j’étais jeune, j’avais beaucoup de temps.', en: 'When I was young, I had a lot of time.',
    explain: {
      fr: 'Le français dit <b>quand</b> partout ; le néerlandais choisit. <i class="nl">Toen</i> : un moment ou une période du passé, verbe au passé en fin de proposition : <span class="ex">Toen ik jong was, had ik veel tijd</span>. <i class="nl">Als</i> : le présent, le futur, ou ce qui se répète, même au passé : <span class="ex">Als ik moe ben, ga ik slapen</span>. <i class="nl">Wanneer</i> pose la question : <span class="ex">Wanneer is de bruiloft?</span> Après ces propositions, la principale commence par son verbe. Piège du francophone : <i class="nl">als ik klein was</i> pour un fait unique du passé.',
      en: 'French says <b>quand</b> everywhere; Dutch chooses. <i class="nl">Toen</i>: one moment or one stretch of the past, with a past tense at the end of the clause: <span class="ex">Toen ik jong was, had ik veel tijd</span>. <i class="nl">Als</i>: the present, the future, or what happens again and again, even in the past: <span class="ex">Als ik moe ben, ga ik slapen</span>. <i class="nl">Wanneer</i> asks the question: <span class="ex">Wanneer is de bruiloft?</span> After these clauses, the main clause starts with its verb. The French speaker’s trap: <i class="nl">als ik klein was</i> for a single fact of the past.'
    },
    drills: [
      D('Toen ik werk had, ben ik hier gekomen.', { fr: 'Quand j’avais du travail, je suis venu ici.', en: 'When I had work, I came here.' }, 'Toen'),
      D('Als ik moe ben, ga ik slapen.', { fr: 'Quand je suis fatigué, je vais dormir.', en: 'When I am tired, I go to sleep.' }, 'Als'),
      D('Wanneer is de bruiloft?', { fr: 'Quand est le mariage ?', en: 'When is the wedding?' }, 'Wanneer'),
      D('Mijn zus is getrouwd toen ik ziek was.', { fr: 'Ma sœur s’est mariée quand j’étais malade.', en: 'My sister got married when I was ill.' }, 'toen'),
      D('Wij blijven thuis als het regent.', { fr: 'Nous restons à la maison quand il pleut.', en: 'We stay at home when it rains.' }, 'als')
    ]
  });

  P({
    id: 'g-vast-voorzetsel', unit: 'liefde', level: 'A2',
    title: { fr: 'Verbes à préposition fixe', en: 'Verbs with a fixed preposition' },
    rule: { fr: 'Beaucoup de verbes gardent leur préposition : « wachten op ».', en: 'Many verbs keep their own preposition: “wachten op”.' },
    nl: 'Wij zorgen voor het gezin.', fr: 'Nous nous occupons de la famille.', en: 'We look after the family.',
    explain: {
      fr: 'Beaucoup de verbes s’apprennent avec leur préposition, qui diffère souvent du français : <i class="nl">wachten op</i> (attendre, sans préposition), <i class="nl">luisteren naar</i> (écouter), <i class="nl">houden van</i> (aimer), <i class="nl">praten over</i> (parler de), <i class="nl">denken aan</i> (penser à), <i class="nl">zorgen voor</i> (s’occuper de). Elle reste avec son objet : <span class="ex">Wij wachten op de bus</span>. Après la préposition, un pronom de personne prend sa forme d’objet : <span class="ex">Ik denk aan hem</span>. Le français n’a souvent aucune préposition (attendre un ami), ou une autre : on retient le couple verbe et préposition.',
      en: 'Many verbs are learnt with their preposition, which often differs from French: <i class="nl">wachten op</i> (to wait, French has none), <i class="nl">luisteren naar</i> (to listen), <i class="nl">houden van</i> (to love), <i class="nl">praten over</i> (to talk about), <i class="nl">denken aan</i> (to think of), <i class="nl">zorgen voor</i> (to look after). It stays with its object: <span class="ex">Wij wachten op de bus</span>. After the preposition, a pronoun for a person takes its object form: <span class="ex">Ik denk aan hem</span>. French often has no preposition (attendre un ami), or another one: learn the verb and its preposition as a pair.'
    },
    drills: [
      D('Wij wachten op de bus.', { fr: 'Nous attendons le bus.', en: 'We are waiting for the bus.' }, 'op'),
      D('Naar wie luisteren jullie?', { fr: 'Qui écoutez-vous ?', en: 'Who are you listening to?' }, 'Naar'),
      D('Vaak praten wij over het huwelijk.', { fr: 'Nous parlons souvent du mariage.', en: 'We often talk about the wedding.' }, 'over'),
      D('Denken jullie aan het cadeau?', { fr: 'Pensez-vous au cadeau ?', en: 'Are you thinking of the present?' }, 'aan'),
      D('Mijn ouders houden van muziek.', { fr: 'Mes parents aiment la musique.', en: 'My parents love music.' }, 'van')
    ]
  });

  P({
    id: 'g-betrekkelijk', unit: 'dingen', level: 'A2',
    title: { fr: 'Décrire avec <span class="nl">die</span> et <span class="nl">dat</span>', en: 'Describing with <span class="nl">die</span> and <span class="nl">dat</span>' },
    rule: { fr: '« die » après « de » ou un pluriel, « dat » après « het ».', en: '“die” after “de” or a plural, “dat” after “het”.' },
    nl: 'De mensen die hier wonen zijn vriendelijk.', fr: 'Les gens qui habitent ici sont sympathiques.', en: 'The people who live here are friendly.',
    explain: {
      fr: 'Une proposition relative décrit un nom, et son verbe part <b>à la fin</b>. <i class="nl">die</i> suit un mot en <i class="nl">de</i> ou un pluriel, <i class="nl">dat</i> un mot en <i class="nl">het</i> au singulier, que le nom soit sujet ou objet : <span class="ex">Het plan dat we bespreken is goed</span>. Le français choisit qui ou que selon le rôle du nom ; le néerlandais, selon son article. Pour un lieu : <i class="nl">waar</i> ; après <i class="nl">reden</i> : <i class="nl">waarom</i> ; après <i class="nl">alles</i>, <i class="nl">iets</i>, <i class="nl">niets</i> : <i class="nl">wat</i>.',
      en: 'A relative clause describes a noun, and its verb goes <b>to the end</b>. <i class="nl">die</i> follows a <i class="nl">de</i>-word or a plural, <i class="nl">dat</i> a singular <i class="nl">het</i>-word, whether the noun is subject or object: <span class="ex">Het plan dat we bespreken is goed</span>. French picks qui or que by the noun’s role; Dutch picks by its article. For a place: <i class="nl">waar</i>; after <i class="nl">reden</i>: <i class="nl">waarom</i>; after <i class="nl">alles</i>, <i class="nl">iets</i>, <i class="nl">niets</i>: <i class="nl">wat</i>.'
    },
    drills: [
      D('Waar is het ding dat ik zoek?', { fr: 'Où est la chose que je cherche ?', en: 'Where is the thing I am looking for?' }, 'dat'),
      D('Ik werk op de plek waar jij woont.', { fr: 'Je travaille à l’endroit où tu habites.', en: 'I work at the place where you live.' }, 'waar'),
      D('Dat is de man die ik ken.', { fr: 'C’est l’homme que je connais.', en: 'That is the man I know.' }, 'die'),
      D('Ik zoek een collega die Frans spreekt.', { fr: 'Je cherche un collègue qui parle français.', en: 'I am looking for a colleague who speaks French.' }, 'die'),
      D('Er is een reden waarom ik hier ben.', { fr: 'Il y a une raison pour laquelle je suis ici.', en: 'There is a reason why I am here.' }, 'waarom')
    ]
  });

  P({
    id: 'g-zou', unit: 'huren', level: 'A2',
    title: { fr: 'Demander poliment', en: 'Asking politely' },
    rule: { fr: '« zou » prend la place du verbe, l’infinitif va à la fin.', en: '“zou” takes the verb’s place, the infinitive goes last.' },
    nl: 'Ik zou een studio huren.', fr: 'Je louerais un studio.', en: 'I would rent a studio.',
    explain: {
      fr: '<i class="nl">zou</i> (pluriel <i class="nl">zouden</i>, flamand <i class="nl">ge zoudt</i>) adoucit une demande, un souhait ou un conseil. Il prend la place du verbe conjugué (deuxième, ou premier dans une question), et l’infinitif part à la fin comme tout second verbe : <span class="ex">Zou je het slot kunnen herstellen?</span> Le français change la forme d’un seul verbe (pourriez-vous, nous voudrions) ; le néerlandais ajoute <i class="nl">zou</i> + infinitif. En Flandre on entend aussi <i class="nl">ik had graag</i>, qui exprime un souhait poli et n’est pas un passé, et <i class="nl">ik wou graag</i>. Pour un conseil : <span class="ex">Ge zoudt beter eerst het contract lezen.</span>',
      en: '<i class="nl">zou</i> (plural <i class="nl">zouden</i>, Flemish <i class="nl">ge zoudt</i>) softens a request, a wish or a piece of advice. It takes the place of the conjugated verb (second, or first in a question), and the infinitive goes to the end like any second verb: <span class="ex">Zou je het slot kunnen herstellen?</span> French changes the form of a single verb (pourriez-vous, nous voudrions); Dutch adds <i class="nl">zou</i> + an infinitive. In Flanders you also hear <i class="nl">ik had graag</i>, which is a polite wish and not a past, and <i class="nl">ik wou graag</i>. For advice: <span class="ex">Ge zoudt beter eerst het contract lezen.</span>'
    },
    drills: [
      D('Zou je het slot kunnen herstellen?', { fr: 'Pourrais-tu réparer la serrure ?', en: 'Could you repair the lock?' }, 'zou'),
      D('Wij zouden graag verhuizen.', { fr: 'Nous aimerions déménager.', en: 'We would like to move.' }, 'zouden'),
      D('Ge zoudt beter een makelaar bellen.', { fr: 'Tu ferais mieux d’appeler un agent immobilier.', en: 'You had better call an estate agent.' }, 'zoudt'),
      D('Dat zou leuk zijn.', { fr: 'Ce serait chouette.', en: 'That would be nice.' }, 'zou'),
      D('Jullie zouden de waarborg moeten betalen.', { fr: 'Vous devriez payer la garantie.', en: 'You (all) should pay the deposit.' }, 'zouden')
    ]
  });

  P({
    id: 'g-staan-liggen', unit: 'huren', level: 'A2',
    title: { fr: 'Où se trouve la chose', en: 'Where things are' },
    rule: { fr: '« staan », « liggen », « zitten », « hangen » disent la position.', en: '“staan”, “liggen”, “zitten”, “hangen” say the position.' },
    nl: 'Het appartement ligt op de derde verdieping.', fr: 'L’appartement se trouve au troisième étage.', en: 'The apartment is on the third floor.',
    explain: {
      fr: 'Le néerlandais dit la position de la chose : <i class="nl">staan</i> pour ce qui est debout, <i class="nl">liggen</i> pour ce qui est à plat (et pour l’endroit d’un lieu), <i class="nl">zitten</i> pour ce qui est dedans ou coincé, <i class="nl">hangen</i> pour ce qui est suspendu : <span class="ex">Er zit een lek in het dak.</span> Le français dit être ou il y a sans la position. Pour mettre quelque chose : <i class="nl">zetten</i> (debout), <i class="nl">leggen</i> (à plat). <i class="nl">staan</i> dit aussi ce qu’un texte dit : <span class="ex">Dat staat in het huurcontract.</span>',
      en: 'Dutch says the position of the thing: <i class="nl">staan</i> for what is upright, <i class="nl">liggen</i> for what is flat (and for where a place is), <i class="nl">zitten</i> for what is inside or stuck, <i class="nl">hangen</i> for what hangs: <span class="ex">Er zit een lek in het dak.</span> French says être or il y a without the position. To put something somewhere: <i class="nl">zetten</i> (upright), <i class="nl">leggen</i> (flat). <i class="nl">staan</i> also says what a text says: <span class="ex">Dat staat in het huurcontract.</span>'
    },
    drills: [
      D('De wasmachine staat in de hal.', { fr: 'La machine à laver est dans le hall.', en: 'The washing machine is in the hall.' }, 'staat'),
      D('Er zit een lek in het dak.', { fr: 'Il y a une fuite dans le toit.', en: 'There is a leak in the roof.' }, 'zit'),
      D('Boven de tafel hangt een lamp.', { fr: 'Une lampe est suspendue au-dessus de la table.', en: 'A lamp hangs above the table.' }, 'hangt'),
      D('Ik leg de sleutel op de tafel.', { fr: 'Je pose la clé sur la table.', en: 'I lay the key on the table.' }, 'leg'),
      D('Het huurcontract kan op de tafel liggen.', { fr: 'Le contrat de location peut être sur la table.', en: 'The rental contract can lie on the table.' }, 'liggen')
    ]
  });

  P({
    id: 'g-nadat-na', unit: 'verbinden', level: 'A2',
    title: { fr: '<span class="nl">Nadat</span>, <span class="nl">na</span>, <span class="nl">daarna</span>', en: '<span class="nl">Nadat</span>, <span class="nl">na</span>, <span class="nl">daarna</span>' },
    rule: { fr: '« Nadat » : verbe final ; « na » + nom ; « daarna » + verbe.', en: '“Nadat”: verb last; “na” + noun; “daarna” + verb.' },
    nl: 'Na het eten gaan we wandelen.', fr: 'Après le repas, nous allons nous promener.', en: 'After the meal, we go for a walk.',
    explain: {
      fr: 'Une même idée vient en trois sortes de mots. La conjonction <i class="nl">nadat</i> (après que) envoie le verbe à la <b>fin</b> : <span class="ex">Nadat ik klaar ben, eten we samen</span>. La préposition <i class="nl">na</i> (après) précède un nom et occupe la première place : le verbe suit aussitôt, <span class="ex">Na het eten gaan we wandelen</span>. L’adverbe <i class="nl">daarna</i> (après ça) fait de même : <span class="ex">Daarna gaan we wandelen</span>. Ainsi <i class="nl">hoewel</i> est une conjonction, <i class="nl">tijdens</i> une préposition, <i class="nl">daarom</i> et <i class="nl">uiteindelijk</i> des adverbes. Le français dit après que, après, après ça sans changer l’ordre des mots : <i class="nl">Na we gegeten hebben</i> en vient, et c’est faux.',
      en: 'One idea comes in three kinds of word. The conjunction <i class="nl">nadat</i> (French après que) sends the verb to the <b>end</b>: <span class="ex">Nadat ik klaar ben, eten we samen</span>. The preposition <i class="nl">na</i> (après) stands before a noun and takes first place: the verb follows at once, <span class="ex">Na het eten gaan we wandelen</span>. The adverb <i class="nl">daarna</i> (après ça) does the same: <span class="ex">Daarna gaan we wandelen</span>. So <i class="nl">hoewel</i> is a conjunction, <i class="nl">tijdens</i> a preposition, <i class="nl">daarom</i> and <i class="nl">uiteindelijk</i> adverbs. French says après que, après, après ça without changing the word order: <i class="nl">Na we gegeten hebben</i> comes from there, and it is wrong.'
    },
    drills: [
      D('Nadat ik klaar ben, eten we samen.', { fr: 'Après que j’ai fini, nous mangeons ensemble.', en: 'After I am finished, we eat together.' }, 'Nadat'),
      D('Tijdens de les mag je niet eten.', { fr: 'Pendant le cours, tu ne peux pas manger.', en: 'During the lesson, you may not eat.' }, 'Tijdens'),
      D('Hoewel het regent, fiets ik naar het werk.', { fr: 'Bien qu’il pleuve, je vais au travail à vélo.', en: 'Although it is raining, I cycle to work.' }, 'Hoewel'),
      D('Ik ben ziek, daarom blijf ik thuis.', { fr: 'Je suis malade, c’est pourquoi je reste à la maison.', en: 'I am ill, that is why I stay at home.' }, 'daarom'),
      D('Uiteindelijk nemen we de trein.', { fr: 'Finalement, nous prenons le train.', en: 'In the end, we take the train.' }, 'Uiteindelijk')
    ]
  });

  P({
    id: 'g-wederkerend', unit: 'gezond', level: 'A2',
    title: { fr: 'Verbes pronominaux : <span class="nl">ons</span>, <span class="nl">je</span>, <span class="nl">zich</span>', en: 'Reflexives: <span class="nl">ons</span>, <span class="nl">je</span>, <span class="nl">zich</span>' },
    rule: { fr: 'Avec « wij » : « ons » ; « jullie » : « je » ; « u » : « zich ».', en: 'With “wij”: “ons”; “jullie”: “je”; “u”: “zich”.' },
    nl: 'Voelen jullie je beter?', fr: 'Vous sentez-vous mieux ?', en: 'Do you feel better?',
    explain: {
      fr: 'Le pronom dépend du sujet : <i class="nl">wij</i> prend <i class="nl">ons</i>, <i class="nl">jullie</i> prend <i class="nl">je</i>, <i class="nl">u</i> prend <i class="nl">zich</i> ; en Flandre, <i class="nl">ge</i> prend <i class="nl">u</i> : <span class="ex">Voelt ge u beter?</span> En question il suit le sujet ; après <i class="nl">omdat</i>, il précède les verbes finaux : <span class="ex">omdat we ons zorgen maken</span>. Au passé composé, <i class="nl">hebben</i> et non être : <span class="ex">We hebben ons zorgen gemaakt</span>. Le français met se devant le verbe et à chaque verbe pronominal (se lever) ; le néerlandais n’en a pas partout : <span class="ex">Ik sta op</span>. L’un l’autre se dit <i class="nl">elkaar</i>, pas <i class="nl">zich</i>.',
      en: 'The pronoun depends on the subject: <i class="nl">wij</i> takes <i class="nl">ons</i>, <i class="nl">jullie</i> takes <i class="nl">je</i>, <i class="nl">u</i> takes <i class="nl">zich</i>; in Flanders, <i class="nl">ge</i> takes <i class="nl">u</i>: <span class="ex">Voelt ge u beter?</span> In a question it follows the subject; after <i class="nl">omdat</i> it comes before the final verbs: <span class="ex">omdat we ons zorgen maken</span>. In the perfect, <i class="nl">hebben</i>, where French takes être: <span class="ex">We hebben ons zorgen gemaakt</span>. French puts se before the verb and with every reflexive verb (se lever); Dutch does not have one everywhere: <span class="ex">Ik sta op</span>. Each other is <i class="nl">elkaar</i>, not <i class="nl">zich</i>.'
    },
    drills: [
      D('We maken ons zorgen over de operatie.', { fr: 'Nous nous inquiétons de l’opération.', en: 'We are worried about the operation.' }, 'ons'),
      D('Kunt u zich bewegen?', { fr: 'Pouvez-vous bouger ?', en: 'Can you move?' }, 'zich'),
      D('Herinneren jullie je zijn naam?', { fr: 'Vous souvenez-vous de son nom ?', en: 'Do you remember his name?' }, 'je'),
      D('We zijn gezond omdat we ons veel bewegen.', { fr: 'Nous sommes en bonne santé parce que nous bougeons beaucoup.', en: 'We are healthy because we exercise a lot.' }, 'ons'),
      D('Ge moet u niet excuseren.', { fr: 'Tu ne dois pas t’excuser.', en: 'You do not have to apologise. (informal, Flemish u)' }, 'u')
    ]
  });

  P({
    id: 'g-te-infinitief', unit: 'werkzoeken', level: 'A2',
    title: { fr: '<span class="nl">te</span> + infinitif', en: '<span class="nl">te</span> + infinitive' },
    rule: { fr: 'Beaucoup de verbes + infinitif : « te » + infinitif, à la fin.', en: 'Many verbs + infinitive: “te” + infinitive, at the end.' },
    nl: 'Wij proberen snel werk te vinden.', fr: 'Nous essayons de trouver rapidement du travail.', en: 'We are trying to find work quickly.',
    explain: {
      fr: 'Après <i class="nl">proberen</i>, <i class="nl">beginnen</i>, <i class="nl">vergeten</i>, <i class="nl">beloven</i> ou <i class="nl">hopen</i>, l’infinitif prend <i class="nl">te</i> et va à la fin, après son complément : <span class="ex">Wij proberen een job te vinden</span>. Le français relie souvent les deux verbes par une préposition, parfois par rien (espérer) ; le néerlandais met <i class="nl">te</i>. Un verbe à particule prend <i class="nl">te</i> au milieu : <i class="nl">mee te nemen</i>. Avec <i class="nl">hoeven</i>, <i class="nl">niet te</i> veut dire qu’il n’y a pas besoin. Les modaux (<i class="nl">kunnen</i>, <i class="nl">moeten</i>, <i class="nl">willen</i>) et <i class="nl">gaan</i> n’en prennent pas. Les Flamands ajoutent souvent <i class="nl">om</i> (<i class="nl">om te bellen</i>) : les deux sont corrects.',
      en: 'After <i class="nl">proberen</i>, <i class="nl">beginnen</i>, <i class="nl">vergeten</i>, <i class="nl">beloven</i> or <i class="nl">hopen</i>, the infinitive takes <i class="nl">te</i> and goes to the end, after its object: <span class="ex">Wij proberen een job te vinden</span>. French often links the two verbs with a preposition, sometimes with nothing (to hope); Dutch puts <i class="nl">te</i>. A separable verb takes <i class="nl">te</i> in the middle: <i class="nl">mee te nemen</i>. With <i class="nl">hoeven</i>, <i class="nl">niet te</i> means there is no need. The modals (<i class="nl">kunnen</i>, <i class="nl">moeten</i>, <i class="nl">willen</i>) and <i class="nl">gaan</i> take none. Flemings often add <i class="nl">om</i> (<i class="nl">om te bellen</i>): both are correct.'
    },
    drills: [
      D('Zij beloven ons te bellen.', { fr: 'Ils nous promettent de téléphoner.', en: 'They promise to call us.' }, 'te'),
      D('Zij vergeten hun cv mee te nemen.', { fr: 'Ils oublient d’emporter leur CV.', en: 'They forget to take their CV along.' }, 'te'),
      D('Wij hoeven geen sollicitatie te schrijven.', { fr: 'Nous n’avons pas besoin d’écrire une lettre de candidature.', en: 'We do not need to write an application.' }, 'hoeven'),
      D('Zij hopen een nieuw contract te krijgen.', { fr: 'Ils espèrent obtenir un nouveau contrat.', en: 'They hope to get a new contract.' }, 'te'),
      D('Wij beginnen een job te zoeken.', { fr: 'Nous commençons à chercher un emploi.', en: 'We are starting to look for a job.' }, 'te')
    ]
  });

  P({
    id: 'g-jaartal', unit: 'geld', level: 'A2',
    title: { fr: 'Les grands nombres et les années', en: 'Big numbers and years' },
    rule: { fr: 'Un nombre est un seul mot jusqu’à « duizend », sans « een ».', en: 'A number is one word up to “duizend”, with no “een”.' },
    nl: 'Het totaal is twaalfhonderd euro.', fr: 'Le total est de mille deux cents euros.', en: 'The total is twelve hundred euros.',
    explain: {
      fr: 'Jusqu’à <i class="nl">duizend</i>, un nombre s’écrit en <b>un seul mot</b>, les unités avant les dizaines ; <i class="nl">honderd</i> et <i class="nl">duizend</i> se disent sans <i class="nl">een</i> : <span class="ex">Het totaal is twaalfhonderd euro</span>. Avant 2000, une année se dit en centaines : <i class="nl">negentienhonderdnegentig</i> (le français belge passe par mille et nonante) ; dès 2000, un espace suit : <span class="ex">Het budget voor tweeduizend twintig is klein</span>. Un prix garde <i class="nl">euro</i> au singulier.',
      en: 'Up to <i class="nl">duizend</i>, a number is written as <b>one word</b>, the units before the tens; <i class="nl">honderd</i> and <i class="nl">duizend</i> take no <i class="nl">een</i>: <span class="ex">Het totaal is twaalfhonderd euro</span>. Before 2000, a year is said in hundreds: <i class="nl">negentienhonderdnegentig</i> (Belgian French goes through mille and nonante); from 2000 on, a space follows: <span class="ex">Het budget voor tweeduizend twintig is klein</span>. A price keeps <i class="nl">euro</i> in the singular.'
    },
    drills: [
      D('Dat kost duizend euro.', { fr: 'Cela coûte mille euros.', en: 'That costs a thousand euros.' }, 'duizend'),
      D('Negentienhonderdnegentig was een mooi jaar.', { fr: 'Mille neuf cent nonante était une belle année.', en: 'Nineteen ninety was a good year.' }, 'Negentienhonderdnegentig'),
      D('Dat was in tweeduizend twintig.', { fr: 'C’était en deux mille vingt.', en: 'That was in twenty twenty.' }, 'tweeduizend'),
      D('Ik heb nog honderd euro.', { fr: 'Il me reste cent euros.', en: 'I still have a hundred euros.' }, 'honderd'),
      D('Ik wil twaalfhonderd euro verdienen.', { fr: 'Je veux gagner mille deux cents euros.', en: 'I want to earn twelve hundred euros.' }, 'twaalfhonderd')
    ]
  });

  P({
    id: 'g-samenstelling', unit: 'geld', level: 'A2',
    title: { fr: 'Mots composés', en: 'Compound nouns' },
    rule: { fr: 'Le dernier mot décide : « de » ou « het ».', en: 'The last part decides: “de” or “het”.' },
    nl: 'Ik zoek mijn bankkaart.', fr: 'Je cherche ma carte bancaire.', en: 'I am looking for my bank card.',
    explain: {
      fr: 'Dans un mot composé, c’est le <b>dernier</b> élément qui donne l’article : <i class="nl">de pincode</i> (<i class="nl">de code</i>), <i class="nl">het wisselgeld</i> (<i class="nl">het geld</i>), <i class="nl">het fietspad</i> (<i class="nl">het pad</i>). Les parties se soudent en un seul mot : <span class="ex">Ik zoek mijn bankkaart</span>. Le français place le nom principal d’abord et relie par une préposition (la carte à puce) ; le néerlandais lit à l’envers.',
      en: 'In a compound, the <b>last</b> part gives the article: <i class="nl">de pincode</i> (<i class="nl">de code</i>), <i class="nl">het wisselgeld</i> (<i class="nl">het geld</i>), <i class="nl">het fietspad</i> (<i class="nl">het pad</i>). The parts are joined in one word: <span class="ex">Ik zoek mijn bankkaart</span>. French puts the main noun first and links with a preposition (card with a chip); Dutch reads the other way round.'
    },
    drills: [
      D('Mijn bankrekening is nog leeg.', { fr: 'Mon compte en banque est encore vide.', en: 'My bank account is still empty.' }, 'bankrekening'),
      D('Hier is de pincode van mijn bankkaart.', { fr: 'Voici le code pin de ma carte bancaire.', en: 'Here is the PIN of my bank card.' }, 'pincode'),
      D('Ik heb het kasticket niet meer.', { fr: 'Je n’ai plus le ticket de caisse.', en: 'I no longer have the receipt.' }, 'kasticket'),
      D('Waar ligt het wisselgeld?', { fr: 'Où est la monnaie ?', en: 'Where is the change?' }, 'wisselgeld'),
      D('Wij fietsen op het fietspad.', { fr: 'Nous roulons à vélo sur la piste cyclable.', en: 'We cycle on the cycle path.' }, 'fietspad')
    ]
  });

  P({
    id: 'g-zullen', unit: 'project', level: 'A2',
    title: { fr: 'Promesse, offre : <span class="nl">zullen</span>', en: 'Promise, offer: <span class="nl">zullen</span>' },
    rule: { fr: '« zullen » + infinitif final : promesse, offre, estimation.', en: '“zullen” + final infinitive: promise, offer, estimate.' },
    nl: 'Dat zal wel lukken.', fr: 'Ça marchera, je suppose.', en: 'That will work out, I guess.',
    explain: {
      fr: 'Un plan se dit surtout au présent, avec un mot de temps ou <i class="nl">gaan</i> : <span class="ex">We leveren vrijdag op</span>, <span class="ex">We gaan morgen uitrollen</span>. Avec <i class="nl">zullen</i> + infinitif à la fin, on ajoute quelque chose : une promesse (<span class="ex">Ik zal het nakijken</span>), une estimation, une offre (<i class="nl">Zal ik …?</i>) ou une proposition (<i class="nl">Zullen we …?</i>). Avec <i class="nl">wel</i>, c’est une supposition. Le futur français (nous livrerons vendredi) est donc souvent un présent ou <i class="nl">gaan</i> en néerlandais : tout traduire par <i class="nl">zullen</i> sonne comme une promesse.',
      en: 'A plan is mostly said in the present, with a time word or <i class="nl">gaan</i>: <span class="ex">We leveren vrijdag op</span>, <span class="ex">We gaan morgen uitrollen</span>. With <i class="nl">zullen</i> + an infinitive at the end, you add something: a promise (<span class="ex">Ik zal het nakijken</span>), an estimate, an offer (<i class="nl">Zal ik …?</i>) or a proposal (<i class="nl">Zullen we …?</i>). With <i class="nl">wel</i>, it is a guess. The French futur (nous livrerons vendredi) is therefore often a Dutch present or <i class="nl">gaan</i>: translating everything with <i class="nl">zullen</i> sounds like a promise.'
    },
    drills: [
      D('Ik zal het dossier nakijken.', { fr: 'Je vérifierai le dossier, promis.', en: 'I will check the file, I promise.' }, 'zal'),
      D('Zal ik de server herstarten?', { fr: 'Tu veux que je redémarre le serveur ?', en: 'Shall I restart the server?' }, 'Zal'),
      D('Zullen we morgen beginnen?', { fr: 'On commence demain ?', en: 'Shall we start tomorrow?' }, 'Zullen'),
      D('De storing zal niet lang duren.', { fr: 'La panne ne durera pas longtemps, à mon avis.', en: 'The outage will not last long, I think.' }, 'zal'),
      D('Ze zullen het wel redden.', { fr: 'Ils s’en sortiront, je suppose.', en: 'They will manage, I guess.' }, 'zullen')
    ]
  });

  P({
    id: 'g-om-te', unit: 'gemeente', level: 'A2',
    title: { fr: 'But : <span class="nl">om … te</span>', en: 'Purpose: <span class="nl">om … te</span>' },
    rule: { fr: 'But : « om » ouvre, « te » ferme ; devant un nom seul, « voor ».', en: 'Purpose: “om” opens, “te” closes; before a noun alone, “voor”.' },
    nl: 'Ik kom om mijn identiteitskaart te vernieuwen.', fr: 'Je viens pour renouveler ma carte d’identité.', en: 'I am coming to renew my identity card.',
    explain: {
      fr: 'Pour dire à quoi sert une action, <i class="nl">om</i> ouvre la proposition, <i class="nl">te</i> + l’infinitif la ferme, et tout le reste se range entre les deux : <span class="ex">Ik kom om mijn identiteitskaart te vernieuwen</span>. Le français place le verbe juste après pour et son complément derrière ; le néerlandais garde le verbe à la fin : pour remplir le formulaire devient <i class="nl">om het formulier in te vullen</i>. Un verbe à particule prend <i class="nl">te</i> en son milieu (<i class="nl">aan te vragen</i>). Devant un nom seul, pour se dit <i class="nl">voor</i> : <span class="ex">Dit formulier is voor mijn werk</span>.',
      en: 'To say what an action is for, <i class="nl">om</i> opens the clause, <i class="nl">te</i> + the infinitive closes it, and everything else stands between them: <span class="ex">Ik kom om mijn identiteitskaart te vernieuwen</span>. French puts the verb right after pour with its object behind it; Dutch keeps the verb at the end: pour remplir le formulaire becomes <i class="nl">om het formulier in te vullen</i>. A separable verb takes <i class="nl">te</i> in the middle (<i class="nl">aan te vragen</i>). Before a noun alone, pour is <i class="nl">voor</i>: <span class="ex">Dit formulier is voor mijn werk</span>.'
    },
    drills: [
      D('Wij wachten om een attest aan te vragen.', { fr: 'Nous attendons pour demander une attestation.', en: 'We are waiting to request a certificate.' }, 'te'),
      D('Ik ben hier om een afspraak te maken.', { fr: 'Je suis ici pour prendre rendez-vous.', en: 'I am here to make an appointment.' }, 'om'),
      D('Het is moeilijk om een afspraak te krijgen.', { fr: 'Il est difficile d’obtenir un rendez-vous.', en: 'It is hard to get an appointment.' }, 'te'),
      D('Ik heb geen tijd om te wachten.', { fr: 'Je n’ai pas le temps d’attendre.', en: 'I have no time to wait.' }, 'om'),
      D('Dit formulier is voor mijn werk.', { fr: 'Ce formulaire est pour mon travail.', en: 'This form is for my work.' }, 'voor')
    ]
  });

  P({
    id: 'g-aan-het', unit: 'koken', level: 'A2',
    title: { fr: 'Être en train de', en: 'Being in the middle of' },
    rule: { fr: '« zijn aan het » + infinitif : l’action est en cours.', en: '“zijn aan het” + infinitive: it is happening now.' },
    nl: 'Ik ben aan het koken.', fr: 'Je suis en train de cuisiner.', en: 'I am cooking right now.',
    explain: {
      fr: 'Pour dire qu’une action est <b>en cours</b>, le néerlandais met <i class="nl">zijn</i> + <i class="nl">aan het</i> + l’infinitif à la fin : <span class="ex">Wat ben je aan het doen?</span> L’objet vient <b>avant</b> <i class="nl">aan het</i> : <span class="ex">Ik ben de prei aan het snijden.</span> Le français garde l’objet après le verbe (être en train de couper le poireau). En Flandre, on dit aussi <i class="nl">bezig zijn met</i> : <span class="ex">Ik ben bezig met het avondmaal.</span>',
      en: 'To say that an action is <b>going on now</b>, Dutch puts <i class="nl">zijn</i> + <i class="nl">aan het</i> + the infinitive at the end: <span class="ex">Wat ben je aan het doen?</span> The object comes <b>before</b> <i class="nl">aan het</i>: <span class="ex">Ik ben de prei aan het snijden.</span> French keeps the object after the verb (to be in the middle of cutting the leek). In Flanders people also say <i class="nl">bezig zijn met</i>: <span class="ex">Ik ben bezig met het avondmaal.</span>'
    },
    drills: [
      D('Wat ben je aan het doen?', { fr: 'Qu’est-ce que tu es en train de faire ?', en: 'What are you doing?' }, 'het'),
      D('Is hij het deeg aan het mengen?', { fr: 'Est-ce qu’il est en train de mélanger la pâte ?', en: 'Is he mixing the dough?' }, 'aan'),
      D('Mijn vader is een taart aan het bakken.', { fr: 'Mon père est en train de faire cuire un gâteau.', en: 'My father is baking a cake.' }, 'bakken'),
      D('Waar ben je het stoofvlees aan het opwarmen?', { fr: 'Où est-ce que tu es en train de réchauffer le ragoût ?', en: 'Where are you warming up the stew?' }, 'opwarmen'),
      D('Wie is de room aan het proeven?', { fr: 'Qui est en train de goûter la crème ?', en: 'Who is tasting the cream?' }, 'proeven')
    ]
  });

  P({
    id: 'g-er-twee', unit: 'koken', level: 'A2',
    title: { fr: '<span class="nl">er</span> avec un nombre', en: '<span class="nl">er</span> with a number' },
    rule: { fr: 'Nombre ou quantité sans le nom déjà cité : « er » le précède.', en: 'A number or amount without the noun already named: “er” before it.' },
    nl: 'Ik heb er vier nodig.', fr: 'Il m’en faut quatre.', en: 'I need four of them.',
    explain: {
      fr: 'Quand un nombre ou une quantité reste sans son nom, le néerlandais ajoute <i class="nl">er</i>, qui remplace le nom déjà cité, là où le français met un petit mot devant le verbe : <span class="ex">Ik heb er geen meer.</span> (je n’en ai plus). <i class="nl">er</i> vient après le verbe conjugué, et le nombre reste à la place du nom. On ne peut pas l’omettre : <span class="ex">Neem er nog een.</span> Le français fait pareil, mais ce petit mot se place avant le verbe.',
      en: 'When a number or an amount stands without its noun, Dutch adds <i class="nl">er</i>, which stands for the noun already named, where French uses a small word before the verb: <span class="ex">Ik heb er geen meer.</span> (I have none left). <i class="nl">er</i> comes after the conjugated verb, and the number stays where the noun would be. It cannot be left out: <span class="ex">Neem er nog een.</span> French does the same, but its small word goes before the verb.'
    },
    drills: [
      D('Ik heb er geen meer.', { fr: 'Je n’en ai plus.', en: 'I have none left.' }, 'er'),
      D('Neem er nog een.', { fr: 'Prends-en encore un.', en: 'Take another one.' }, 'er'),
      D('Ik wil er twee proeven.', { fr: 'Je veux en goûter deux.', en: 'I want to taste two of them.' }, 'er'),
      D('Morgen bakken wij er twaalf.', { fr: 'Demain, nous en faisons cuire douze.', en: 'Tomorrow we are baking twelve.' }, 'er'),
      D('Hoeveel wilt u er?', { fr: 'Vous en voulez combien ?', en: 'How many would you like?' }, 'er')
    ]
  });

  P({
    id: 'g-er-voorzetsel', unit: 'overleg', level: 'A2',
    title: { fr: '<span class="nl">er</span>, <span class="nl">daar</span>, <span class="nl">waar</span> + préposition', en: '<span class="nl">er</span>, <span class="nl">daar</span>, <span class="nl">waar</span> + preposition' },
    rule: { fr: 'Pour une chose : « er », « daar » ou « waar » + préposition.', en: 'For a thing: “er”, “daar” or “waar” + a preposition.' },
    nl: 'Zij zijn er blij mee.', fr: 'Ils en sont contents.', en: 'They are happy with it.',
    explain: {
      fr: 'Après une préposition, une chose ou une idée ne se dit pas <i class="nl">het</i> ou <i class="nl">dat</i> : on la remplace par <i class="nl">er</i>, <i class="nl">daar</i> ou <i class="nl">waar</i> (<i class="nl">met</i> devient <i class="nl">mee</i>). Collés : <span class="ex">Ik ben het ermee eens</span>. Souvent ils se séparent et la préposition passe en fin de phrase : <span class="ex">Daar kan ik niets aan doen</span> ; <span class="ex">Waar gaat het over?</span> C’est la préposition du verbe qui décide. Le petit pronom français se place d’un bloc devant le verbe (j’y pense) et ne se scinde jamais ; le néerlandais, lui, sépare souvent les deux parties. Pour une personne, le pronom reste : <span class="ex">Ik ben het met haar eens</span>.',
      en: 'After a preposition, a thing or an idea is not said <i class="nl">het</i> or <i class="nl">dat</i>: it is replaced by <i class="nl">er</i>, <i class="nl">daar</i> or <i class="nl">waar</i> (<i class="nl">met</i> becomes <i class="nl">mee</i>). Joined: <span class="ex">Ik ben het ermee eens</span>. Often they split and the preposition goes to the end of the clause: <span class="ex">Daar kan ik niets aan doen</span>; <span class="ex">Waar gaat het over?</span> The verb’s own preposition decides. The small French pronoun stands in one piece before the verb (j’y pense) and never splits; Dutch often separates the two parts. For a person, the pronoun stays: <span class="ex">Ik ben het met haar eens</span>.'
    },
    drills: [
      D('Daarover praten wij morgen.', { fr: 'Nous en parlons demain.', en: 'We will talk about that tomorrow.' }, 'Daarover'),
      D('Waar gaat de vergadering over?', { fr: 'De quoi parle la réunion ?', en: 'What is the meeting about?' }, 'Waar'),
      D('Daar kan ik niets aan doen.', { fr: 'Je n’y peux rien.', en: 'I can’t do anything about that.' }, 'Daar'),
      D('Ik wacht erop.', { fr: 'Je l’attends.', en: 'I’m waiting for it.' }, 'erop'),
      D('Wat doen we ermee?', { fr: 'Qu’est-ce qu’on en fait ?', en: 'What do we do with it?' }, 'ermee')
    ]
  });

  P({
    id: 'g-mag-niet', unit: 'auto', level: 'A2',
    title: { fr: 'Interdit ou pas nécessaire', en: 'Forbidden or not needed' },
    rule: { fr: '« mag niet » interdit ; « moet niet » : pas besoin.', en: '“mag niet” forbids; “moet niet” means: no need.' },
    nl: 'Je mag hier niet parkeren.', fr: 'Tu ne peux pas te garer ici.', en: 'You may not park here.',
    explain: {
      fr: '<i class="nl">mogen</i> donne la permission, <i class="nl">moeten</i> l’obligation, et <i class="nl">niet</i> nie l’une ou l’autre. <i class="nl">niet mogen</i> interdit : <span class="ex">Je mag hier niet parkeren</span>. <i class="nl">niet moeten</i> lève seulement l’obligation : <span class="ex">Ge moet niet tanken</span>, pas besoin (à l’écrit <i class="nl">niet hoeven te</i>). Quand le français interdit avec devoir ou falloir à la forme négative, dites <i class="nl">mag niet</i>, jamais <i class="nl">moet niet</i> : un francophone entend <i class="nl">moet niet</i> comme une défense. Flamand : <i class="nl">ge</i> fait <i class="nl">moogt</i>, à reconnaître.',
      en: '<i class="nl">mogen</i> gives permission, <i class="nl">moeten</i> an obligation, and <i class="nl">niet</i> denies either. <i class="nl">niet mogen</i> forbids: <span class="ex">Je mag hier niet parkeren</span>. <i class="nl">niet moeten</i> only lifts the obligation: <span class="ex">Ge moet niet tanken</span>, no need (written <i class="nl">niet hoeven te</i>). When French forbids with devoir or falloir in the negative, say <i class="nl">mag niet</i>, never <i class="nl">moet niet</i>: a French speaker hears <i class="nl">moet niet</i> as a ban. Flemish: <i class="nl">ge</i> takes <i class="nl">moogt</i>, to recognise.'
    },
    drills: [
      D('Mijn vader mag niet inhalen.', { fr: 'Mon père n’a pas le droit de dépasser.', en: 'My father is not allowed to overtake.' }, 'mag'),
      D('Mag mijn zoon op de autosnelweg rijden?', { fr: 'Mon fils a-t-il le droit de rouler sur l’autoroute ?', en: 'Is my son allowed to drive on the motorway?' }, 'Mag'),
      D('Ge moet niet tanken.', { fr: 'Tu n’as pas besoin de faire le plein.', en: 'You don’t need to fill up.' }, 'moet'),
      D('Ze hoeven niet te betalen.', { fr: 'Ils n’ont pas besoin de payer.', en: 'They don’t need to pay.' }, 'hoeven'),
      D('Wij moeten voorrang geven.', { fr: 'Nous devons céder le passage.', en: 'We have to give way.' }, 'moeten')
    ]
  });

  P({
    id: 'g-laten', unit: 'auto', level: 'A2',
    title: { fr: 'Faire faire, laisser', en: 'Having it done, letting' },
    rule: { fr: '« laten » + infinitif à la fin : faire faire, ou laisser.', en: '“laten” + infinitive last: have it done, or let.' },
    nl: 'Ik laat mijn auto nakijken.', fr: 'Je fais vérifier ma voiture.', en: 'I’m having my car checked.',
    explain: {
      fr: '<i class="nl">laten</i> + infinitif en fin de phrase, sans <i class="nl">te</i> : on fait faire quelque chose par un autre, comme faire + infinitif : <span class="ex">Ik laat mijn auto nakijken</span>. Le même verbe veut dire laisser : <span class="ex">Laat me even kijken</span>. Phrases toutes faites : <i class="nl">Laat maar</i> (laisse tomber), <i class="nl">Laten we</i> (garons-nous : l’impératif en nous). Le français a deux verbes, faire réparer et laisser ; le néerlandais en a un seul, jamais <i class="nl">doen</i>.',
      en: '<i class="nl">laten</i> + infinitive at the end, without <i class="nl">te</i>: someone else does the job, like French faire + infinitive: <span class="ex">Ik laat mijn auto nakijken</span>. The same verb means letting: <span class="ex">Laat me even kijken</span>. Fixed uses: <i class="nl">Laat maar</i> (forget it), <i class="nl">Laten we</i> for let’s (garons-nous). French has two verbs, faire réparer and laisser; Dutch has one, never <i class="nl">doen</i>.'
    },
    drills: [
      D('We moeten de remmen laten herstellen.', { fr: 'Nous devons faire réparer les freins.', en: 'We have to have the brakes repaired.' }, 'laten'),
      D('Laat me even kijken.', { fr: 'Laisse-moi regarder un instant.', en: 'Let me have a quick look.' }, 'Laat'),
      D('Laten we hier parkeren.', { fr: 'Garons-nous ici.', en: 'Let’s park here.' }, 'Laten'),
      D('Mijn vader laat me niet alleen rijden.', { fr: 'Mon père ne me laisse pas rouler seul.', en: 'My father doesn’t let me drive alone.' }, 'laat'),
      D('Wanneer laat je het huis schilderen?', { fr: 'Quand fais-tu peindre la maison ?', en: 'When are you having the house painted?' }, 'laat')
    ]
  });

  P({
    id: 'g-overtreffend', unit: 'sport', level: 'A2',
    title: { fr: 'Le superlatif : <span class="nl">-st</span>', en: 'The superlative: <span class="nl">-st</span>' },
    rule: { fr: 'Adjectif + « -st » ; après un verbe : « het » + « -st ».', en: 'Adjective + “-st”; after a verb: “het” + “-st”.' },
    nl: 'Het beste team wil winnen.', fr: 'La meilleure équipe veut gagner.', en: 'The best team wants to win.',
    explain: {
      fr: 'On ajoute <b>-st</b> à l’adjectif, comme on ajoutait <i class="nl">-er</i> au comparatif : <i class="nl">snel</i>, <i class="nl">snelst</i>. Devant un nom : <i class="nl">de</i> ou <i class="nl">het</i>, et le <b>-e</b> : <span class="ex">Het beste team wil winnen</span>. Après un verbe : <i class="nl">het</i> + <i class="nl">-st</i> : <span class="ex">Wie rijdt het snelst?</span> Irréguliers : <i class="nl">goed</i>, <i class="nl">best</i> ; <i class="nl">graag</i>, <i class="nl">liefst</i>. Le français place un mot devant l’adjectif ; le néerlandais ajoute une terminaison.',
      en: 'Add <b>-st</b> to the adjective, as <i class="nl">-er</i> was added for the comparative: <i class="nl">snel</i>, <i class="nl">snelst</i>. Before a noun: <i class="nl">de</i> or <i class="nl">het</i>, and the <b>-e</b>: <span class="ex">Het beste team wil winnen</span>. After a verb: <i class="nl">het</i> + <i class="nl">-st</i>: <span class="ex">Wie rijdt het snelst?</span> Irregular: <i class="nl">goed</i>, <i class="nl">best</i>; <i class="nl">graag</i>, <i class="nl">liefst</i>. French places a word before the adjective; Dutch adds an ending.'
    },
    drills: [
      D('Wie rijdt het snelst?', { fr: 'Qui roule le plus vite ?', en: 'Who rides fastest?' }, 'snelst'),
      D('Dat is het grootste stadion.', { fr: 'C’est le plus grand stade.', en: 'That is the biggest stadium.' }, 'grootste'),
      D('Ik wil het liefst winnen.', { fr: 'Ce que je préfère, c’est gagner.', en: 'What I’d like best is to win.' }, 'liefst'),
      D('Wij hebben de beste coach.', { fr: 'Nous avons le meilleur entraîneur.', en: 'We have the best coach.' }, 'beste'),
      D('Mijn zus werkt het best.', { fr: 'C’est ma sœur qui travaille le mieux.', en: 'My sister works best.' }, 'best')
    ]
  });

  P({
    id: 'g-passief', unit: 'klachten', level: 'A2',
    title: { fr: 'Le passif : en cours ou fait', en: 'The passive: being done or done' },
    rule: { fr: '« wordt » + participe : en cours ; « is » + participe : fait.', en: '“wordt” + participle: being done; “is” + participle: done.' },
    nl: 'Mijn bril is gisteren vervangen.', fr: 'Ma paire de lunettes a été remplacée hier.', en: 'My glasses were replaced yesterday.',
    explain: {
      fr: 'Le passif dit ce qui arrive à une chose sans dire qui agit. <i class="nl">wordt</i> + participe, c’est ce qui se fait maintenant ou bientôt : <span class="ex">Het pakje wordt morgen gebracht</span>. <i class="nl">is</i> + participe, c’est ce qui est déjà fait : <span class="ex">Mijn bril is gisteren vervangen</span>. Avec un participe, <i class="nl">wordt</i> veut dire être en train d’être, non devenir. Celui qui agit vient avec <i class="nl">door</i>. Avec être + participe, le français ne distingue pas les deux (la maison est vendue : <i class="nl">het huis wordt verkocht</i> ou <i class="nl">is verkocht</i>) et dit souvent on (on m’a volé mon vélo) là où le néerlandais dit <span class="ex">Mijn fiets is gestolen</span>. À l’oral, on dit aussi <i class="nl">ze</i> : <span class="ex">Ze hebben mijn fiets gestolen</span>.',
      en: 'The passive says what happens to a thing without saying who does it. <i class="nl">wordt</i> + participle is what is being done now or soon: <span class="ex">Het pakje wordt morgen gebracht</span>. <i class="nl">is</i> + participle is what has already been done: <span class="ex">Mijn bril is gisteren vervangen</span>. With a participle, <i class="nl">wordt</i> means is being, not becomes. The doer comes with <i class="nl">door</i>. With être + participle, French does not tell the two apart (la maison est vendue: <i class="nl">het huis wordt verkocht</i> or <i class="nl">is verkocht</i>) and often says one (one stole my bike) where Dutch says <span class="ex">Mijn fiets is gestolen</span>. In speech people also say <i class="nl">ze</i>: <span class="ex">Ze hebben mijn fiets gestolen</span>.'
    },
    drills: [
      D('Het pakje wordt morgen gebracht.', { fr: 'Le colis est apporté demain.', en: 'The parcel is being brought tomorrow.' }, 'wordt'),
      D('De bestelling is nog niet ontvangen.', { fr: 'La commande n’a pas encore été reçue.', en: 'The order has not been received yet.' }, 'ontvangen'),
      D('Door wie is deze foto genomen?', { fr: 'Par qui cette photo a-t-elle été prise ?', en: 'Who was this photo taken by?' }, 'Door'),
      D('Waarom is mijn klacht vergeten?', { fr: 'Pourquoi ma plainte a-t-elle été oubliée ?', en: 'Why has my complaint been forgotten?' }, 'vergeten'),
      D('Alles is al gedaan.', { fr: 'Tout est déjà fait.', en: 'Everything has already been done.' }, 'gedaan')
    ]
  });

  P({
    id: 'g-hem-het', unit: 'klachten', level: 'A2',
    title: { fr: 'Il, elle, le : <span class="nl">hij</span>, <span class="nl">hem</span>, <span class="nl">het</span>', en: 'He, she, it: <span class="nl">hij</span>, <span class="nl">hem</span>, <span class="nl">het</span>' },
    rule: { fr: '« de » : « hij », « hem » ; « het » : « het » ; pluriel : « ze ».', en: '“de”: “hij”, “hem”; “het”: “het”; plural: “ze”.' },
    nl: 'Het pakje is klaar, ik neem het mee.', fr: 'Le colis est prêt, je le prends avec moi.', en: 'The parcel is ready, I am taking it with me.',
    explain: {
      fr: 'Le pronom suit l’article du mot néerlandais, non le genre du mot français. Un mot en <i class="nl">de</i> est <i class="nl">hij</i> comme sujet et <i class="nl">hem</i> comme objet, jamais <i class="nl">het</i> ; un mot en <i class="nl">het</i> est <i class="nl">het</i> ; un pluriel est <i class="nl">ze</i> : <span class="ex">Mijn printer is nieuw, maar hij werkt niet</span>. La voiture est elle en français, mais <i class="nl">de auto</i> est <i class="nl">hij</i> ; le livre est il, mais <i class="nl">het boek</i> est <i class="nl">het</i>. Le parler flamand et la langue standard de Belgique disent aussi <i class="nl">ze</i> pour les noms féminins (<i class="nl">de levering</i>, <i class="nl">de vergissing</i>) : les exercices les évitent.',
      en: 'The pronoun follows the article of the Dutch word, not the gender of the French one. A word with <i class="nl">de</i> is <i class="nl">hij</i> as subject and <i class="nl">hem</i> as object, never <i class="nl">het</i>; a word with <i class="nl">het</i> is <i class="nl">het</i>; a plural is <i class="nl">ze</i>: <span class="ex">Mijn printer is nieuw, maar hij werkt niet</span>. The car is feminine in French, but <i class="nl">de auto</i> is <i class="nl">hij</i>; the book is masculine, but <i class="nl">het boek</i> is <i class="nl">het</i>. Flemish speech and the Belgian standard also say <i class="nl">ze</i> for feminine nouns (<i class="nl">de levering</i>, <i class="nl">de vergissing</i>): the drills avoid them.'
    },
    drills: [
      D('Ik heb een printer, maar hij werkt niet.', { fr: 'J’ai une imprimante, mais elle ne marche pas.', en: 'I have a printer, but it does not work.' }, 'hij'),
      D('Mijn sleutel? Ik heb hem niet.', { fr: 'Ma clé ? Je ne l’ai pas.', en: 'My key? I do not have it.' }, 'hem'),
      D('Wij huren een appartement. Het is klein.', { fr: 'Nous louons un appartement. Il est petit.', en: 'We are renting a flat. It is small.' }, 'Het'),
      D('Mijn ouders wonen ver, ik wil ze bellen.', { fr: 'Mes parents habitent loin, je veux les appeler.', en: 'My parents live far away, I want to call them.' }, 'ze'),
      D('Is uw gsm kapot? Wij kunnen hem herstellen.', { fr: 'Votre GSM est cassé ? Nous pouvons le réparer.', en: 'Is your mobile broken? We can repair it.' }, 'hem')
    ]
  });

  P({
    id: 'g-men-je', unit: 'afval', level: 'A2',
    title: { fr: 'Le sujet indéfini : <span class="nl">je</span>, <span class="nl">ze</span>', en: 'The indefinite subject: <span class="nl">je</span>, <span class="nl">ze</span>' },
    rule: { fr: '« we », « je », « ge » ou « ze » ; « men » seulement à l’écrit.', en: '“we”, “je”, “ge” or “ze”; “men” only in writing.' },
    nl: 'Je moet het plastic sorteren.', fr: 'On doit trier le plastique.', en: 'You have to sort the plastic.',
    explain: {
      fr: 'Le français garde un seul pronom, au verbe singulier, pour quatre sens ; le néerlandais choisit. Toi inclus : <i class="nl">we</i>, au pluriel (<span class="ex">We moeten energie besparen</span>). N’importe qui : <i class="nl">je</i>, en Flandre aussi <i class="nl">ge</i> (<span class="ex">Ge weet maar nooit</span>). Les autres, les services : <i class="nl">ze</i> (<span class="ex">Ze halen het afval op</span>). <i class="nl">men</i> reste à l’écrit et aux avis officiels : le dire partout donne à la parole un air de lettre officielle.',
      en: 'French keeps one pronoun, with a singular verb, for four meanings; Dutch chooses. You included: <i class="nl">we</i>, with a plural verb (<span class="ex">We moeten energie besparen</span>). Anyone at all: <i class="nl">je</i>, in Flanders also <i class="nl">ge</i> (<span class="ex">Ge weet maar nooit</span>). The others, the services: <i class="nl">ze</i> (<span class="ex">Ze halen het afval op</span>). <i class="nl">men</i> stays in writing and official notices: saying it everywhere makes speech sound like an official letter.'
    },
    drills: [
      D('Thuis besparen we veel elektriciteit.', { fr: 'Chez nous, nous économisons beaucoup d’électricité.', en: 'At home we save a lot of electricity.' }, 'we'),
      D('Ze halen het karton op.', { fr: 'Ils viennent chercher le carton.', en: 'They collect the cardboard.' }, 'Ze'),
      D('Het gas kost je veel geld.', { fr: 'Le gaz te coûte beaucoup d’argent.', en: 'Gas costs you a lot of money.' }, 'je'),
      D('Wat doen we met het blik?', { fr: 'Que faisons-nous de la boîte de conserve ?', en: 'What do we do with the tin?' }, 'we'),
      D('Ze zeggen dat het gas duur is.', { fr: 'Ils disent que le gaz est cher.', en: 'They say that gas is expensive.' }, 'Ze')
    ]
  });

  [['g-deze-die', 'woordjes'], ['g-scheidbaar-ge', 'gaanworden'], ['g-mijn-hand', 'lichaam'], ['g-verleden-zwak', 'tijdstip'], ['g-geleden', 'tijdstip'], ['g-vergrotend', 'karakter'], ['g-verleden-sterk', 'praten'], ['g-indirecte-vraag', 'praten'], ['g-toen-als', 'liefde'], ['g-vast-voorzetsel', 'liefde'], ['g-betrekkelijk', 'dingen'], ['g-zou', 'huren'], ['g-staan-liggen', 'huren'], ['g-nadat-na', 'verbinden'], ['g-wederkerend', 'gezond'], ['g-te-infinitief', 'werkzoeken'], ['g-jaartal', 'geld'], ['g-samenstelling', 'geld'], ['g-zullen', 'project'], ['g-om-te', 'gemeente'], ['g-aan-het', 'koken'], ['g-er-twee', 'koken'], ['g-er-voorzetsel', 'overleg'], ['g-mag-niet', 'auto'], ['g-laten', 'auto'], ['g-overtreffend', 'sport'], ['g-passief', 'klachten'], ['g-hem-het', 'klachten'], ['g-men-je', 'afval']].forEach(r => {
    const u = NL.content.units.find(x => x.id === r[1]);
    if (!u) throw new Error('grammar.a2.js : la règle ' + r[0] + ' veut l’unité « ' + r[1] + ' », que le cours n’a pas (lexicon.a2.js se charge avant)');
    (u.grammar = u.grammar || []).push(r[0]);
  });
})();
