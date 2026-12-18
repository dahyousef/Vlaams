/* Le genre grammar : les règles de grammaire des unités 13 à 34 que le cours n'a pas encore (RULES,
   les 13 règles du plan 4b). Tout le travail est dans l'usine, tools/content/lib/grammar.js : ce fichier
   ne garde que les règles et ce qui distingue le genre (son fichier, les fichiers dont les ids sont fixés, son
   lexique, son en-tête). Merge récrit src/content/grammar.a1c.js entier. */
/* Les 13 règles, dans l'ordre du plan : à l'intérieur d'une unité, la liste grammar se lit dans cet
   ordre. Les ids sont fixés : une fois livrés, ils sont dans les enregistrements des apprenants.
   n est le numéro de l'unité (Split le confronte au cours) ; teach est la consigne du rédacteur,
   en anglais : ce que la règle enseigne, et ce à quoi elle s'oppose. */
const RULES = [
  { id: 'g-niet-geen', unit: 'vragen', n: 13,
    teach: 'Negation with niet and geen. geen replaces een + noun and stands before a noun with no article (Ik heb geen tijd, Ik heb geen kinderen); niet negates everything else: a verb, an adjective, a place, a noun with de or het (Ik ken de man niet, Het is niet groot). niet sits late in the sentence, before a second verb, a place or an adjective (Ik kan niet komen), not right after the verb. Contrast with French ne ... pas, which does not tell the two apart.' },
  { id: 'g-bijzin', unit: 'vragen', n: 13,
    teach: 'After omdat, als and dat the conjugated verb goes to the very end of its clause (Ik blijf thuis omdat ik ziek ben; Als het regent, blijf ik thuis; Ik denk dat hij werkt). Contrast with want and maar, which keep the normal order (Ik blijf thuis want ik ben ziek), and with the main clause, where the verb is second. When the clause with als comes first, the main clause that follows starts with its verb.' },
  { id: 'g-vraag', unit: 'vragen', n: 13,
    teach: 'Questions. A yes/no question puts the verb first (Werk je vandaag?); a question with a question word puts the verb straight after it (Waar woon je? Wanneer kom je?). When je or jij follows the verb, the verb drops its -t (Werk je? Kom je? not Werkt je?), whereas Flemish ge keeps it (Werkt ge? Hebt ge?). Contrast with the French est-ce que and with inversion.' },
  { id: 'g-twee-werkwoorden', unit: 'kunnen', n: 14,
    teach: 'Two verbs in one clause. The conjugated verb (kunnen, moeten, willen, mogen, zullen, or gaan for the near future) stays second and the other verb goes to the end of the clause as an infinitive (Ik kan morgen komen; Ik moet vandaag werken; Ik ga morgen werken). Contrast with French, where the two verbs stay side by side (je peux venir demain).' },
  { id: 'g-perfect-zijn', unit: 'doen', n: 15,
    teach: 'The perfect with zijn. Verbs of movement and of change of state take zijn + participle (Ik ben naar huis gegaan; Hij is gisteren gekomen; Wij zijn lang gebleven), where most verbs take hebben (the earlier pattern g-perfect-intro). Contrast with the French list of verbs that take être, which is close but not identical.' },
  { id: 'g-was-had', unit: 'doen', n: 15,
    teach: 'Five verbs whose simple past is spoken all the time, not the whole simple past: zijn (was, waren), hebben (had, hadden), kunnen (kon, konden), moeten (moest, moesten) and willen (wou in Flemish speech, wilde in the standard language). They say how things were or what one could, had to or wanted (Ik was ziek; We hadden geen tijd; Hij kon niet komen). Contrast with the perfect, which the course already teaches for actions.' },
  { id: 'g-deelwoord', unit: 'doen', n: 15,
    teach: 'Irregular participles of everyday verbs, beside the regular ge- + stem + -t/-d (gewerkt, gemaakt): doen gedaan, nemen genomen, geven gegeven, krijgen gekregen, brengen gebracht, schrijven geschreven, zitten gezeten, staan gestaan. The participle goes to the end of the clause (Ik heb het boek genomen). Contrast with the French participles, which end in -é, -i or -u.' },
  { id: 'g-hem-haar', unit: 'mensen', n: 16,
    teach: 'Pronouns that are not the subject: hem (him) and haar (her) after a verb or a preposition (Ik zie hem; Ik bel haar; Met hem), and zich for hij, zij and ze doing something to themselves (Hij wast zich; Ze vergist zich), where ik says me and jij says je. Contrast with the French le, la, lui, elle and se.' },
  { id: 'g-er-is', unit: 'waar', n: 18,
    teach: 'Er is and er zijn say that something exists or is somewhere. The verb agrees with the thing, not with er: er is + one thing (Er is een bank in de straat), er zijn + several (Er zijn twee banken). Contrast with the French il y a, which never changes.' },
  { id: 'g-meervoud', unit: 'eten', n: 20,
    teach: 'Plurals. Nouns ending in unstressed -el, -er, -em, -en and the diminutive -je take -s (de appel, de appels; de kamer, de kamers); most others take -en, with a doubled consonant after a short vowel and one vowel less after a long one (de man, de mannen; de maaltijd, de maaltijden; het ei, de eieren); words from other languages in a vowel take an apostrophe + s (de auto, de auto\'s). Contrast with French, which mostly adds a silent -s.' },
  { id: 'g-gebiedend', unit: 'cafe', n: 21,
    teach: 'The imperative. For jij and je it is the bare stem (Kom binnen! Neem een biertje!); with u it is the stem + t and u follows (Neemt u plaats! Komt u binnen!). In a Flemish café the order is softened with maar, eens or even (Zeg het maar; Wacht even). Contrast with the French -ez / -e.' },
  { id: 'g-verkleinwoord', unit: 'wonen', n: 23,
    teach: 'A word in -je is always het. The diminutive is the noun + -je (het huis, het huisje), + -tje after l, n, r, m or a vowel (de lamp, het lampje; de stoel, het stoeltje), + -etje after a short vowel and l, n, r, m or ng (de man, het mannetje), with the plural in -s (de huisjes). Flemish uses it far more than Dutch, even for a koffie or a biertje. Contrast with French, where a diminutive never changes the gender.' },
  { id: 'g-om-op-in', unit: 'kalender', n: 24,
    teach: 'Three prepositions for time. om + a clock time (om acht uur), op + a day or a date (op maandag, op 5 mei), in + a month, a season or a year (in mei, in de zomer, in 2026). Contrast with French, which uses à for the hour, nothing for the day and en or au for the month.' }
];
module.exports = require('../lib/grammar').kind({
  rules: RULES,
  file: 'grammar.a1c.js',
  fixed: ['grammar.js'],
  lexicon: 'lexicon.a1c.js',
  head: [
    '/* Règles de grammaire des unités 13 à 34. Même forme que grammar.js.',
    '   Écrit par la fusion du genre grammar (tools/content/kinds/grammar.js) depuis ses lignes prises :',
    '   une correction passe par ses lignes, jamais par ce fichier (CLAUDE.md). Les unités de',
    '   lexicon.a1c.js gardent grammar: [] dans leur fichier ; la boucle en bas range chaque règle dans la',
    '   liste de son unité au chargement, et lève une erreur, avec l’id de la règle, quand l’unité manque. */'
  ]
});
