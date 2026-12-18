/* Le genre scenarios : les conversations que le cours n'avait pas encore (CONVERSATIONS, les 4 de la phase 4b).
   Il passe par l'usine tools/content/lib/scenarios.js, qui coupe, vérifie et fond les conversations d'un genre
   (voir son en-tête) ; son frère scenarios-a2 est celui des conversations de l'A2. Merge récrit
   src/content/scenarios.a1c.js entier, depuis CONVERSATIONS et les lignes prises. Les lignes imprimées sont en
   anglais, comme celles du kit. */

/* Les 4 conversations (phase 4b, approuvées le 28 octobre 2026), dans l'ordre où le fichier les écrit.
   Leurs ids se rangent dans scenariosDone de chaque apprenant : ils ne changent plus. s-afspraak est
   rangée sous leven (D21) : praten ne liste que leven et werk, et son unité est beide. place est la
   consigne en anglais du rédacteur (la ligne la reçoit sous setting : son propre place est le lieu
   de l'écran). */
const CONVERSATIONS = [
  { id: 's-cafe', unit: 'cafe', n: 21, track: 'leven', place: 'a Flemish café, a table on the terrace on a Saturday afternoon',
    situation: 'The waiter (de ober) and the learner, who is with a friend. The learner must get a drink and something to eat, ask what the waiter recommends or whether a dish is vegetarian, and pay: say that the bill is wanted, pay by card or in cash, and decide about the tip (de fooi). Cover, in order: the waiter comes for the order; the learner orders; the waiter checks or offers something; the learner asks for the bill and pays. Use the café words of unit 21 and the Flemish forms a waiter really says.' },
  { id: 's-afspraak', unit: 'afspraak', n: 30, track: 'leven', place: 'on the phone with a doctor’s or hairdresser’s reception, a weekday morning',
    situation: 'A receptionist and the learner, on the phone. The learner must move an appointment: give their name ({naam}), say that the appointment of the day does not suit, ask for another day, accept a new time, and have it confirmed. There is no face to read, so each turn is short and clear. Cover, in order: the receptionist answers; the learner says why they call; the receptionist offers a slot; the learner accepts or asks for another and closes. Use the phone and appointment words of unit 30 (bellen, verplaatsen, afzeggen, de agenda, beschikbaar).' },
  { id: 's-school', unit: 'school', n: 29, track: 'leven', place: 'the school gate, the end of a school day, with the child’s teacher (de juf)',
    situation: 'The juf (the child’s teacher) and the learner, a parent, at the gate when the children come out. The learner must greet the juf, ask how the child did today, and say one practical thing: the child is ill tomorrow, or someone else will fetch the child, or a note about homework. Cover, in order: the juf greets the parent; the parent asks how it went; the juf answers with one concrete thing about the day; the parent says the practical thing and the juf acknowledges it. Use the school words of unit 29 (de juf, de klas, het huiswerk, de opvang).' },
  { id: 's-gemeente', unit: 'stad', n: 25, track: 'leven', place: 'the town hall counter in {stad}, a weekday morning',
    situation: 'A clerk at the counter of the town hall (het gemeentehuis) of {stad} and the learner. The learner must get one administrative thing done, for example ask for a document and be told what to bring, or hand in a form and hear when it will be ready. Cover, in order: the clerk asks what the learner needs; the learner says it; the clerk asks for a paper or an extra detail; the learner answers and asks when it will be ready. Use the town words of unit 25 (de post, de bank, het plein) and polite counter Dutch with u.' }
];

module.exports = require('../lib/scenarios').kind({
  conversations: CONVERSATIONS,
  file: 'scenarios.a1c.js',
  level: 'A1',
  head: [
    '/* Conversations de la phase 4b. Même forme que scenarios.js, dont les aides T, Y et C sont reprises.',
    '   Écrit par la fusion du genre scenarios (tools/content/kinds/scenarios.js) depuis ses lignes prises :',
    '   une correction passe par ses lignes, jamais par ce fichier (CLAUDE.md). Elles s’ajoutent à celles de',
    '   scenarios.js ; le fichier se charge après lui et avant content/index.js. */',
    'NL.content = NL.content || {};',
    'NL.content.scenarios = NL.content.scenarios || [];',
    '(function () {',
    '  \'use strict\';',
    '  const T = (nl, g, be) => ({ them: { nl, ...NL.gloss.pair(g), be } });',
    '  const Y = (ask, choices, hint) => ({ you: { ask, choices, hint } });',
    '  const C = (nl, g, reply, note) => ({ nl, ...NL.gloss.pair(g), reply, note });',
    '  const S = o => NL.content.scenarios.push(o);'
  ]
});
