/* Le genre words : les mots des unités que le cours n'a pas encore (UNITS, les 22 unités de la
   phase 4). La tâche « FAN words » du plan en écrit les lignes ; ce module les coupe, les vérifie et
   les fond (tools/content/lib/kit.js). Sa source n'est pas un élément du cours mais une unité à
   venir (sourceOf) ; un Split nommé coupe aussi un mot fondu (unité) avec current, le mot tel que le cours le tient, et sa Merge ne
   récrit que cette entrée et laisse ids.tsv tel qu'il est. Une ligne est un slot, « <unité>:s<k> », que le rédacteur remplit d'un mot.
   Une ligne écrite porte six champs :
     nl        le mot tel que le cours l'écrit : un nom avec son article (« de tafel »), un verbe à
               l'infinitif, le reste nu
     fr        son sens en français de Belgique ; en, son sens en anglais courant
     art       'de' ou 'het' pour un nom, null pour tout autre mot
     pos       noun, name (un nom sans article : België, Pasen, januari), verb, adj, adv, pron, prep,
               conj, num ou other
     evidence  wiktionary:<lemme>  un lemme de .cache/kaikki/senses.tsv dont la nature s'accorde et que
                                   nl emploie (D12)
               course              une forme que l'extrait n'a pas et qu'un collègue flamand dit : la
                                   ligne va au mainteneur
   Merge n'écrit aucune table : son write récrit src/content/lexicon.a1c.js entier, depuis UNITS et
   les lignes prises dans l'ordre des slots (les slots écartés ne laissent pas de trou), et ajoute
   à test/data/ids.tsv une ligne par mot. L'empreinte ne couvre rien que Merge écrive : relancée, elle
   récrit le même fichier. Les lignes imprimées sont en anglais, comme celles du kit. */

/* Les 22 unités (phase 4, D10, approuvées les 28 et 31 octobre 2026), dans l'ordre du cours. target
   est le nombre de slots, pas un compte ; samples, les mots du mainteneur, qui prennent les
   premiers slots. */
const UNITS = [
  { id: 'vragen', n: 13, nlName: 'Vragen', name: { fr: 'Questions et petits mots', en: 'Questions and small words' }, track: 'beide', icon: '❓', target: 30,
    blurb: { fr: 'Les mots qui posent une question, et ceux qui lient deux idées : parce que, mais, quand.', en: 'The words that ask a question, and those that join two ideas: because, but, when.' },
    samples: ['wie', 'waarom', 'wanneer', 'welke', 'maar', 'want', 'omdat', 'als', 'toen', 'nu'] },
  { id: 'kunnen', n: 14, nlName: 'Kunnen, moeten, willen', name: { fr: 'Pouvoir, devoir, vouloir', en: 'Can, must, want' }, track: 'beide', icon: '🗝️', target: 25,
    blurb: { fr: 'Pouvoir, devoir, vouloir : les verbes qui changent le sens de tous les autres.', en: 'Can, must, want: the verbs that change the meaning of every other verb.' },
    samples: ['kunnen', 'moeten', 'willen', 'mogen', 'zullen', 'laten', 'weten', 'kennen', 'denken', 'hopen', 'geloven'] },
  { id: 'doen', n: 15, nlName: 'Doen en maken', name: { fr: 'Les verbes de tous les jours', en: 'Everyday verbs' }, track: 'beide', icon: '🔧', target: 30,
    blurb: { fr: 'Faire, prendre, donner, attendre : les verbes de chaque journée, au présent.', en: 'Doing, taking, giving, waiting: the verbs of every single day, in the present tense.' },
    samples: ['doen', 'maken', 'nemen', 'geven', 'krijgen', 'brengen', 'halen', 'zitten', 'staan', 'liggen', 'lopen', 'wachten', 'beginnen', 'stoppen', 'vragen', 'antwoorden', 'schrijven', 'gebruiken'] },
  { id: 'mensen', n: 16, nlName: 'Mensen', name: { fr: 'Les gens et les pronoms', en: 'People and pronouns' }, track: 'leven', icon: '👥', target: 30,
    blurb: { fr: 'Lui, elle, quelqu’un, personne, et la famille au-delà des parents.', en: 'Him, her, someone, no one, and the family beyond your parents.' },
    samples: ['hem', 'haar', 'zich', 'iemand', 'iets', 'niets', 'elkaar', 'zelf', 'de vader', 'de moeder', 'de jongen', 'het meisje', 'de oom', 'de tante'] },
  { id: 'hoeveel', n: 17, nlName: 'Hoeveel en hoe vaak', name: { fr: 'Combien, à quelle fréquence', en: 'How much, how often' }, track: 'beide', icon: '📊', target: 30,
    blurb: { fr: 'Plus, souvent, presque, trop : doser ce que tu dis.', en: 'More, often, almost, too much: how to measure what you say.' },
    samples: ['meer', 'erg', 'echt', 'vaak', 'ooit', 'steeds', 'bijna', 'toch', 'dus', 'weinig', 'alle'] },
  { id: 'waar', n: 18, nlName: 'Waar en waarmee', name: { fr: 'Où et avec quoi', en: 'Where and with what' }, track: 'beide', icon: '📍', target: 20,
    blurb: { fr: 'Les petits mots de lieu et de moyen : dans, sur, avec, sans, entre.', en: 'The small words of place and means: in, on, with, without, between.' },
    samples: ['in', 'op', 'met', 'van', 'uit', 'over', 'door', 'zonder', 'onder', 'achter', 'tussen', 'naast', 'voor', 'na'] },
  { id: 'landen', n: 19, nlName: 'Landen en talen', name: { fr: 'Pays et langues', en: 'Countries and languages' }, track: 'leven', icon: '🌍', target: 25,
    blurb: { fr: 'Les pays voisins, les langues qu’on y parle, et les mots pour parler des mots.', en: 'The neighbouring countries, the languages spoken there, and the words for talking about words.' },
    samples: ['het land', 'de taal', 'België', 'Nederland', 'Frankrijk', 'Duitsland', 'het woord', 'de zin', 'de vraag', 'het antwoord', 'het woordenboek'] },
  { id: 'eten', n: 20, nlName: 'Eten en drinken', name: { fr: 'Manger et boire', en: 'Food and drink' }, track: 'leven', icon: '🥗', target: 35,
    blurb: { fr: 'Ce qu’il y a dans ton frigo et sur ta table, du petit-déjeuner au souper.', en: 'What is in your fridge and on your table, from breakfast to supper.' },
    samples: ['de groenten', 'het fruit', 'het vlees', 'de vis', 'de melk', 'de eieren', 'de appel', 'de thee', 'de wijn', 'het bier', 'de suiker', 'het zout', 'de soep', 'de rijst'] },
  { id: 'cafe', n: 21, nlName: 'Op café', name: { fr: 'Au café et au restaurant', en: 'At the café and restaurant' }, track: 'leven', icon: '☕', target: 20,
    blurb: { fr: 'Commander, demander l’addition et laisser un pourboire, en terrasse comme à table.', en: 'Ordering, asking for the bill and leaving a tip, on the terrace and at the table.' },
    samples: ['de ober', 'bestellen', 'de rekening', 'het dessert', 'vegetarisch', 'het menu', 'de fooi'] },
  { id: 'kleren', n: 22, nlName: 'Kleren en kleuren', name: { fr: 'Vêtements et couleurs', en: 'Clothes and colours' }, track: 'leven', icon: '👕', target: 30,
    blurb: { fr: 'Ce que tu portes, de quelle couleur, et ce que tu cherches dans le magasin.', en: 'What you wear, in which colour, and what you are looking for in the shop.' },
    samples: ['de schoenen', 'de broek', 'de jas', 'de trui', 'het hemd', 'rood', 'blauw', 'groen', 'zwart', 'geel', 'dragen'] },
  { id: 'wonen', n: 23, nlName: 'Het huis inrichten', name: { fr: 'Aménager la maison', en: 'Furnishing the house' }, track: 'leven', icon: '🛋️', target: 30,
    blurb: { fr: 'La table, le lit, l’armoire, le fauteuil, et le ménage du samedi.', en: 'The table, the bed, the wardrobe, the sofa, and the Saturday cleaning.' },
    samples: ['de tafel', 'de stoel', 'het bed', 'de kast', 'het raam', 'de lamp', 'de zetel', 'de frigo', 'poetsen', 'opruimen'] },
  { id: 'kalender', n: 24, nlName: 'De kalender', name: { fr: 'Le calendrier', en: 'The calendar' }, track: 'beide', icon: '📅', target: 35,
    blurb: { fr: 'Les mois, les saisons, les fêtes, et la date de ton anniversaire.', en: 'The months, the seasons, the holidays, and the date of your birthday.' },
    samples: ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december', 'de zomer', 'de winter', 'de lente', 'de herfst', 'de verjaardag', 'Kerstmis', 'Nieuwjaar', 'Pasen', 'eerste', 'tweede'] },
  { id: 'stad', n: 25, nlName: 'De stad en haar diensten', name: { fr: 'La ville et ses services', en: 'The town and its services' }, track: 'leven', icon: '🏛️', target: 30,
    blurb: { fr: 'La poste, la banque, la bibliothèque, la police : où aller en ville, et comment y arriver.', en: 'The post office, the bank, the library, the police: where to go in town, and how to get there.' },
    samples: ['de post', 'de bank', 'de bibliotheek', 'de politie', 'het plein', 'de markt', 'het museum', 'oversteken', 'de hoek'] },
  { id: 'vrijetijd', n: 26, nlName: 'Vrije tijd', name: { fr: 'Les loisirs', en: 'Free time' }, track: 'leven', icon: '🎵', target: 30,
    blurb: { fr: 'Ce que tu fais le soir et le week-end : lire, nager, danser, écouter de la musique.', en: 'What you do in the evening and at the weekend: reading, swimming, dancing, listening to music.' },
    samples: ['de muziek', 'de film', 'het boek', 'lezen', 'zwemmen', 'spelen', 'dansen', 'zingen', 'de sport', 'de hobby', 'het concert'] },
  { id: 'gevoel', n: 27, nlName: 'Gevoelens en meningen', name: { fr: 'Sentiments et avis', en: 'Feelings and opinions' }, track: 'beide', icon: '💬', target: 30,
    blurb: { fr: 'Content, fâché, inquiet, fier, et dire ce que tu trouves beau, difficile ou important.', en: 'Happy, angry, worried, proud, and saying what you find beautiful, difficult or important.' },
    samples: ['blij', 'boos', 'bang', 'trots', 'gelukkig', 'triestig', 'leuk', 'mooi', 'interessant', 'moeilijk', 'gemakkelijk', 'belangrijk'] },
  { id: 'beschrijven', n: 28, nlName: 'Beschrijven', name: { fr: 'Décrire', en: 'Describing things' }, track: 'beide', icon: '🔍', target: 30,
    blurb: { fr: 'Grand, petit, lourd, vide, propre : décrire une chose en un mot.', en: 'Big, small, heavy, empty, clean: describing a thing in one word.' },
    samples: ['groot', 'klein', 'kort', 'snel', 'langzaam', 'zwaar', 'licht', 'vol', 'leeg', 'sterk', 'proper'] },
  { id: 'school', n: 29, nlName: 'School en kinderen', name: { fr: 'L’école et les enfants', en: 'School and children' }, track: 'leven', icon: '🎒', target: 25,
    blurb: { fr: 'L’école de tes enfants : la classe, l’instit, les devoirs, la garderie.', en: 'Your children’s school: the class, the teacher, the homework, the after-school care.' },
    samples: ['de juf', 'de meester', 'de klas', 'de les', 'het huiswerk', 'de opvang', 'de crèche', 'studeren'] },
  { id: 'afspraak', n: 30, nlName: 'Afspraken en de telefoon', name: { fr: 'Rendez-vous et téléphone', en: 'Appointments and the phone' }, track: 'beide', icon: '📱', target: 25,
    blurb: { fr: 'Appeler, envoyer un message, annuler ou déplacer un rendez-vous.', en: 'Calling, sending a message, cancelling or moving an appointment.' },
    samples: ['bellen', 'de gsm', 'het bericht', 'afzeggen', 'verplaatsen', 'de agenda', 'beschikbaar'] },
  { id: 'team', n: 31, nlName: 'Op het werk: het team', name: { fr: 'Au travail : l’équipe', en: 'At work: the team' }, track: 'werk', icon: '🤝', target: 25,
    blurb: { fr: 'Tes collègues chez {bedrijf} : la pause, le contrat, la formation, et ce qu’on te dit de ton travail.', en: 'Your colleagues at {bedrijf}: the break, the contract, the training, and what people tell you about your work.' },
    samples: ['het team', 'de feedback', 'de pauze', 'het contract', 'het loon', 'de opleiding'] },
  { id: 'reis', n: 32, nlName: 'Op reis', name: { fr: 'En voyage', en: 'Travel' }, track: 'leven', icon: '✈️', target: 30,
    blurb: { fr: 'La valise, l’aéroport, l’hôtel, et la mer du Nord à une heure de train.', en: 'The suitcase, the airport, the hotel, and the North Sea an hour away by train.' },
    samples: ['de reis', 'het hotel', 'de koffer', 'het vliegtuig', 'de luchthaven', 'het paspoort', 'de zee', 'de kust', 'reserveren'] },
  { id: 'natuur', n: 33, nlName: 'Natuur en dieren', name: { fr: 'La nature et les animaux', en: 'Nature and animals' }, track: 'leven', icon: '🌳', target: 25,
    blurb: { fr: 'Le chien, le chat, les oiseaux, les arbres et la forêt où tu te promènes.', en: 'The dog, the cat, the birds, the trees and the forest where you go walking.' },
    samples: ['de hond', 'de kat', 'het paard', 'de vogel', 'de boom', 'de bloem', 'het bos', 'de rivier'] },
  { id: 'spoed', n: 34, nlName: 'Gezondheid en noodgevallen', name: { fr: 'Santé et urgences', en: 'Health and emergencies' }, track: 'leven', icon: '🚑', target: 15,
    blurb: { fr: 'Les mots qu’on espère ne jamais dire, aux urgences ou au téléphone avec le 112.', en: 'The words you hope never to say, at the emergency room or on the phone with 112.' },
    samples: ['de spoed', 'de ambulance', 'de brandweer', 'het ongeval', 'gebroken', 'de verpleger'] }
];
module.exports = require('../lib/words').kind({ units: UNITS, file: 'lexicon.a1c.js', level: 'A1', head: [
  '/* Lexique A1, unités 13 à 34. Même forme que lexicon.a1.js.',
  '   Écrit par la fusion du genre words (tools/content/kinds/words.js) depuis ses lignes prises : une',
  '   correction passe par ses lignes, jamais par ce fichier (CLAUDE.md). Les unités gardent grammar: [] ici ;',
  '   leurs règles viennent de grammar.a1c.js (une boucle au chargement les range dans leur unité), leurs phrases de',
  '   phrases.a1c.js (qui les range de même, cinq par unité, prises dans Tatoeba). */'
] });
