/* Phrases des unités 35 à 56, prises dans Tatoeba (docs/attribution/tatoeba-phrases.a2.tsv les crédite).
   Même forme que les phrases de lexicon.a1.js, plus src, le numéro de la phrase de Tatoeba.
   Écrit par la fusion du genre phrases-a2 (tools/content/kinds/phrases-a2.js) depuis ses lignes prises :
   une correction passe par ses lignes, jamais par ce fichier (CLAUDE.md). Les unités de
   lexicon.a2.js gardent phrases: [] dans leur fichier ; U range les phrases de chaque unité dans sa
   liste au chargement, et lève une erreur, avec l’id de l’unité, quand l’unité manque. */
NL.content = NL.content || {};
NL.content.units = NL.content.units || [];
(function () {
  'use strict';
  const P = (nl, g, src) => ({ kind: 'phrase', nl, ...NL.gloss.pair(g), src });
  const U = (id, phrases) => {
    const u = NL.content.units.find(x => x.id === id);
    if (!u) throw new Error('phrases.a2.js : les phrases de l’unité « ' + id + ' » n’ont pas leur unité dans le cours (lexicon.a2.js se charge avant)');
    (u.phrases = u.phrases || []).push(...phrases);
  };

  U('woordjes', [
    P('Wacht gewoon even.', { fr: 'Attends une minute.', en: 'Just wait a little while.' }, 4722699),
    P('Kennen jullie hen?', { fr: 'Les connaissez-vous ?', en: 'Do you guys know them?' }, 7918776),
    P('Deze zijn van mij.', { fr: 'Ce sont les miens.', en: 'These are mine.' }, 3218834),
    P('Wanneer komt die aan?', { fr: 'Quand arrive-t-il ?', en: 'When does it arrive?' }, 8591550),
    P('Dat had ik nu net nodig.', { fr: 'C\'est précisément ce qu\'il me fallait.', en: 'That\'s just what I needed.' }, 13147100)
  ]);

  U('gaanworden', [
    P('Morgen gaan we weg.', { fr: 'Demain on part.', en: 'We\'re off tomorrow.' }, 9022239),
    P('Waar gaan jullie heen voor Kerstmis?', { fr: 'Où allez-vous pour Noël ?', en: 'Where do you go for Christmas?' }, 9491035),
    P('Het was tijd om terug te gaan.', { fr: 'Il était temps de rentrer.', en: 'It was time to go back.' }, 12126651),
    P('Heen en terug of enkele reis?', { fr: 'Aller-retour ou aller simple ?', en: 'Round trip or one-way?' }, 3627116),
    P('Dat kan gebeuren.', { fr: 'Cela peut arriver.', en: 'That happens.' }, 6909372)
  ]);

  U('lichaam', [
    P('Was je gezicht.', { fr: 'Lave-toi le visage.', en: 'Wash your face.' }, 1539664),
    P('Open je hart.', { fr: 'Ouvre ton cœur.', en: 'Open your heart.' }, 1017048),
    P('Mijn mond was droog.', { fr: 'J\'avais la bouche sèche.', en: 'My mouth was dry.' }, 7491636),
    P('Je bloed is rood.', { fr: 'Ton sang est rouge.', en: 'Your blood is red.' }, 2654957),
    P('Ruiken jullie iets?', { fr: 'Sentez-vous quelque chose ?', en: 'Do you guys smell something?' }, 7918680)
  ]);

  U('tijdstip', [
    P('Wie werkt vanavond?', { fr: 'Qui travaille ce soir ?', en: 'Who\'s working tonight?' }, 676991),
    P('Het was nacht.', { fr: 'Il faisait nuit.', en: 'It was night.' }, 707316),
    P('Het is voorbij.', { fr: 'C\'est fini.', en: 'It\'s over.' }, 7699336),
    P('Kom onmiddellijk terug.', { fr: 'Reviens immédiatement !', en: 'Return immediately.' }, 7349263),
    P('Hoelang geleden was dat?', { fr: 'C\'était il y a combien de temps ?', en: 'How long ago was that?' }, 650045)
  ]);

  U('karakter', [
    P('Hij is lui.', { fr: 'Il est fainéant.', en: 'He\'s lazy.' }, 663021),
    P('Ze is aardig.', { fr: 'Elle est sympa.', en: 'She\'s nice.' }, 8572943),
    P('Ze is koppig.', { fr: 'Elle est entêtée.', en: 'She\'s stubborn.' }, 7900586),
    P('Wat een grap!', { fr: 'Quelle blague !', en: 'What a joke!' }, 8775761),
    P('Het is geweldig.', { fr: 'C\'est merveilleux.', en: 'It\'s awesome.' }, 8234191)
  ]);

  U('praten', [
    P('We moeten praten.', { fr: 'Nous devons discuter.', en: 'We have to talk.' }, 4850718),
    P('Ik kan het horen.', { fr: 'Je l\'entends.', en: 'I can hear it.' }, 7350098),
    P('Wij begrijpen waarom.', { fr: 'Nous comprenons pourquoi.', en: 'We understand why.' }, 7804192),
    P('Laat me raden.', { fr: 'Laisse-moi deviner.', en: 'Let me guess.' }, 9167527),
    P('Waarom zou ze liegen?', { fr: 'Pourquoi mentirait-elle ?', en: 'Why would she lie?' }, 7804333)
  ]);

  U('liefde', [
    P('Jouw dood is mijn leven.', { fr: 'Ta mort est ma vie.', en: 'Your death is my life.' }, 7978042),
    P('Ik ben zwanger.', { fr: 'Je suis enceinte.', en: 'I am pregnant.' }, 392878),
    P('Laten we trouwen!', { fr: 'Marions-nous !', en: 'Let\'s get married!' }, 4740082),
    P('Laten we scheiden.', { fr: 'Divorçons.', en: 'Let\'s get divorced.' }, 7524220),
    P('Wat een verrassing!', { fr: 'Quelle surprise !', en: 'What a surprise!' }, 377887)
  ]);

  U('dingen', [
    P('Een andere wereld is mogelijk.', { fr: 'Un autre monde est possible.', en: 'Another world is possible.' }, 3396760),
    P('Wie zijn die mensen?', { fr: 'Qui sont ces gens ?', en: 'Who are these people?' }, 1223539),
    P('Spreek de waarheid.', { fr: 'Dis la vérité.', en: 'Tell the truth.' }, 5019523),
    P('Wat een idee!', { fr: 'Quelle idée !', en: 'What an idea!' }, 8775756),
    P('Ik heb informatie.', { fr: 'J\'ai des informations.', en: 'I have information.' }, 12982603)
  ]);

  U('huren', [
    P('Kamer te huur.', { fr: 'Chambre à louer.', en: 'Room for rent.' }, 605352),
    P('Ik ben elektricien.', { fr: 'Je suis électricien.', en: 'I am an electrician.' }, 5971193),
    P('De lift werkt vandaag niet.', { fr: 'L\'ascenseur ne fonctionne pas aujourd\'hui.', en: 'The lift is out of order today.' }, 3270148),
    P('Op welke verdieping woont ge?', { fr: 'À quel étage habitez-vous ?', en: 'What floor do you live on?' }, 674484),
    P('Hij woont in een appartement.', { fr: 'Il vit dans un appartement.', en: 'He lives in a flat.' }, 378725)
  ]);

  U('verbinden', [
    P('Niet tijdens de les eten.', { fr: 'Ne mangez pas pendant le cours.', en: 'Do not eat during class.' }, 10732895),
    P('Hij werkt elke dag, behalve op zondag.', { fr: 'Il travaille tous les jours sauf le dimanche.', en: 'He works every day except Sunday.' }, 13460526),
    P('Zoals je wilt.', { fr: 'Comme tu veux.', en: 'As you wish.' }, 8230419),
    P('Anders nog iets?', { fr: 'Et avec ça ?', en: 'Anything else?' }, 2309953),
    P('Ze zien elkaar een keer per week.', { fr: 'Ils se voient une fois par semaine.', en: 'They see each other once a week.' }, 1074586)
  ]);

  U('gezond', [
    P('Ik ben gezond.', { fr: 'Je suis en bonne santé.', en: 'I\'m healthy.' }, 439281),
    P('Ik heb griep.', { fr: 'J\'ai la grippe.', en: 'I have the flu.' }, 10371251),
    P('Neem mijn bril.', { fr: 'Prends mes lunettes.', en: 'Take my glasses.' }, 8959434),
    P('Hij is wakker.', { fr: 'Il est réveillé.', en: 'He is awake.' }, 8541649),
    P('Dat is ons huis.', { fr: 'C\'est notre maison.', en: 'That\'s our house.' }, 6622929)
  ]);

  U('werkzoeken', [
    P('Ik neem ontslag.', { fr: 'Je démissionne.', en: 'I resign.' }, 731469),
    P('Ik ben werkloos.', { fr: 'Je suis au chômage.', en: 'I\'m unemployed.' }, 763336),
    P('Neem contact met me op.', { fr: 'Contactez-moi.', en: 'Get in touch with me.' }, 8663204),
    P('Aangenaam kennis te maken.', { fr: 'Enchanté.', en: 'Nice to meet you.' }, 384963),
    P('Het feest was een groot succes.', { fr: 'La fête fut un succès complet.', en: 'The party was a great success.' }, 847952)
  ]);

  U('geld', [
    P('Geld lenen kost geld!', { fr: 'Ça coûte de l\'argent d\'emprunter de l\'argent !', en: 'It costs money to borrow money!' }, 859189),
    P('Zij verdienen minder.', { fr: 'Ils gagnent moins.', en: 'They earn less.' }, 8568686),
    P('Ze heeft een geheim.', { fr: 'Elle a un secret.', en: 'She has a secret.' }, 9328753),
    P('Verkopen jullie wijn?', { fr: 'Vendez-vous du vin ?', en: 'Do you sell wine?' }, 7459818),
    P('Hij is veel geld schuldig.', { fr: 'Il doit beaucoup d\'argent.', en: 'He owes a lot of money.' }, 5001743)
  ]);

  U('project', [
    P('Ik had panne.', { fr: 'J\'avais une panne.', en: 'I had a breakdown.' }, 9842594),
    P('De toegang was gratis.', { fr: 'L\'entrée était gratuite.', en: 'Admission was free.' }, 7800786),
    P('Ze veranderen vaak hun wachtwoord.', { fr: 'Ils changent souvent leurs mots de passe.', en: 'They change their passwords often.' }, 13667079),
    P('Ze zullen me een schatting geven.', { fr: 'Ils vont me donner un devis.', en: 'They\'re going to give me an estimate.' }, 7053033),
    P('Zal ik het redden?', { fr: 'Est-ce que je vais réussir ?', en: 'Will I succeed?' }, 8641088)
  ]);

  U('gemeente', [
    P('Hij was burgemeester.', { fr: 'Il a été bourgmestre.', en: 'He was mayor.' }, 8572936),
    P('Het is volledig nieuw.', { fr: 'Il est tout neuf.', en: 'It\'s brand new.' }, 8269742),
    P('Ik heb nu het adres niet.', { fr: 'Je n\'ai pas l\'adresse, là.', en: 'I don\'t have the address now.' }, 473319),
    P('Wat is jouw nationaliteit?', { fr: 'De quelle nationalité es-tu ?', en: 'What is your nationality?' }, 7814212),
    P('Het is jouw beurt om te zingen.', { fr: 'C\'est à toi de chanter.', en: 'It\'s your turn to sing.' }, 439291)
  ]);

  U('koken', [
    P('Wat kost een liter melk?', { fr: 'Combien coûte un litre de lait ?', en: 'How much does a litre of milk cost?' }, 5993017),
    P('De soep heeft meer knoflook nodig.', { fr: 'La soupe a besoin de plus d’ail.', en: 'The soup needs more garlic.' }, 7800971),
    P('Ik kan niets proeven.', { fr: 'Je ne peux rien goûter.', en: 'I can\'t taste anything.' }, 10325892),
    P('Ik heb geen trek meer.', { fr: 'Je n’ai plus faim.', en: 'I\'ve lost my appetite.' }, 13855472),
    P('Hoe heet dit gerecht?', { fr: 'Comment s’appelle ce plat ?', en: 'What is this dish called?' }, 4869366)
  ]);

  U('overleg', [
    P('Ik heb gelijk.', { fr: 'J\'ai raison.', en: 'I\'m right.' }, 1473278),
    P('Dat is prima!', { fr: 'Super !', en: 'That\'s great!' }, 8469120),
    P('Het is heel logisch.', { fr: 'C\'est tout à fait logique.', en: 'That\'s quite logical.' }, 6945141),
    P('Hij heeft een beslissing genomen.', { fr: 'Il a décidé.', en: 'He decided.' }, 9051608),
    P('Ik ben het ermee eens.', { fr: 'Je suis d\'accord.', en: 'I agree.' }, 821259)
  ]);

  U('auto', [
    P('Ik ben onderweg.', { fr: 'Je suis en route.', en: 'I\'m on my way.' }, 8435467),
    P('We hebben geen benzine meer.', { fr: 'Nous n\'avons plus d\'essence.', en: 'We\'re running out of gas.' }, 7154109),
    P('Ik ben veilig.', { fr: 'Je suis en sécurité.', en: 'I\'m safe.' }, 13049906),
    P('Hij is in gevaar.', { fr: 'Il est en danger.', en: 'He\'s in danger.' }, 7699068),
    P('Ik heb alles onder controle.', { fr: 'J\'ai tout sous contrôle.', en: 'I have everything under control.' }, 11046428)
  ]);

  U('sport', [
    P('Welk team zal de wedstrijd winnen?', { fr: 'Quelle équipe gagnera la partie ?', en: 'Which team will win the game?' }, 387164),
    P('Van welke club wil je lid worden?', { fr: 'De quel club veux-tu devenir membre ?', en: 'Which club do you want to join?' }, 385396),
    P('Tennis spelen is gemakkelijk.', { fr: 'Jouer au tennis est facile.', en: 'It is easy to play tennis.' }, 674384),
    P('Komaan, sta op!', { fr: 'Allez, debout !', en: 'Come on, get up!' }, 9130201),
    P('Met plezier zal ik je helpen.', { fr: 'Je t\'aiderai avec plaisir.', en: 'I will gladly help you.' }, 5168899)
  ]);

  U('klachten', [
    P('Ik heb bewijs nodig.', { fr: 'J\'ai besoin de preuves.', en: 'I need proof.' }, 9358744),
    P('Ik ben mijn paspoort kwijt!', { fr: 'J\'ai perdu mon passeport !', en: 'I\'ve lost my passport!' }, 823212),
    P('Ze klagen altijd.', { fr: 'Ils se plaignent constamment.', en: 'They always complain.' }, 847449),
    P('Dat was vreselijk.', { fr: 'C\'était horrible.', en: 'It was horrible.' }, 8855210),
    P('Dat was geen ongeluk.', { fr: 'Ce n\'était pas un accident.', en: 'That was no accident.' }, 8351467)
  ]);

  U('afval', [
    P('Dat is plastic.', { fr: 'C\'est du plastique.', en: 'That\'s plastic.' }, 9711984),
    P('Hij heeft geen energie meer.', { fr: 'Il n\'a plus d\'énergie.', en: 'He has run out of energy.' }, 7154114),
    P('De muur is drie meter lang.', { fr: 'Le mur fait trois mètres de long.', en: 'The wall is three meters long.' }, 6945449),
    P('Dat doet men niet!', { fr: 'Il ne faut pas faire ça !', en: 'You shouldn\'t do that!' }, 11596479),
    P('Heb je het papier gesneden?', { fr: 'As-tu coupé le papier ?', en: 'Did you cut the paper?' }, 3127536)
  ]);

  U('nieuws', [
    P('Er is nieuws.', { fr: 'Il y a des nouvelles.', en: 'There is news.' }, 7045567),
    P('Hoe werkt internet?', { fr: 'Comment fonctionne l\'Internet ?', en: 'How does the Internet work?' }, 6592040),
    P('Doe de radio aan.', { fr: 'Allume la radio.', en: 'Turn on the radio.' }, 813816),
    P('Laten we stemmen.', { fr: 'Votons.', en: 'Let\'s vote.' }, 8175741),
    P('Het publiek lacht.', { fr: 'Les spectateurs rient.', en: 'The audience laughs.' }, 8704154)
  ]);
})();
