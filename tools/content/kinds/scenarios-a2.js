/* Le genre scenarios-a2 : les conversations de l'A2 (CONVERSATIONS, les 4 de D48), frère du genre scenarios, par la
   même usine (tools/content/lib/scenarios.js, voir son en-tête). Merge récrit src/content/scenarios.a2.js entier,
   depuis CONVERSATIONS et les lignes prises ; un id que scenarios.js ou scenarios.a1c.js écrit déjà est refusé, et
   le refus nomme le fichier. Les lignes imprimées sont en anglais, comme celles du kit. */
const CONVERSATIONS = [
  { id: 's-huisbaas', unit: 'huren', n: 43, track: 'leven', place: 'on the phone with the landlord of the learner’s flat in {stad}, a weekday evening',
    situation: 'The landlord (de verhuurder; tenants also say de huisbaas) and the learner, the tenant (de huurder), on the phone. The learner must report one thing that is broken, the heating that does not work or a leak (het lek), say since when and how bad it is, and fix when the repairer comes. There is no face to read, so each turn is short and clear. Cover, in order: the landlord answers; the learner gives their name ({naam}) and says what is wrong; the landlord asks since when or how bad; the learner answers and asks for the repair (de herstelling); the two agree on a day and a time. Use the housing words of unit 43 (de verhuurder, de huurder, het lek, de herstelling, herstellen, de loodgieter) and polite Dutch with u.' },
  { id: 's-garage', unit: 'auto', n: 52, track: 'leven', place: 'the counter of a garage in {stad}, early on a weekday morning',
    situation: 'The mechanic (de garagist) and the learner, who leaves the car for a service (het onderhoud) or before the roadworthiness test (de keuring). The learner must say what the car is in for and one thing that is wrong (the brakes make a noise; a warning light is on), ask when the car will be ready and how much it will cost, and agree to be called. Cover, in order: the mechanic asks what he can do; the learner says why the car is there; the mechanic asks what is wrong or since when; the learner answers and asks when and how much; the mechanic gives a time and a price, or says he will call. Use the car words of unit 52 (de motor, de rem, remmen, de band, de pech, de controle).' },
  { id: 's-klacht', unit: 'klachten', n: 54, track: 'leven', place: 'the customer desk (de klantendienst) of a shop in {stad}, a Saturday morning',
    situation: 'A shop assistant and the learner, who brings back something bought there that broke under guarantee (a printer, a coffee machine, a phone), with the receipt (het kasticket). The learner must say what they bought and when, what is wrong, show the receipt, and ask for a repair, an exchange or the money back; then accept what the shop offers. Cover, in order: the assistant asks what the matter is; the learner says what is broken (defect) and since when; the assistant asks for the receipt or checks the guarantee; the learner asks for one of the three; the assistant says what the shop will do and when. Use the complaint words of unit 54 (de klacht, defect, terugbrengen, de garantie, vervangen, de klantendienst); a thing is hij or hem, or het (the rule g-hem-het, taught in the same unit).' },
  { id: 's-overleg', unit: 'overleg', n: 51, track: 'werk', place: 'the team lead’s desk at {bedrijf}, two days before a deadline',
    situation: 'The team lead (de teamleider) and the learner, who is on the team. The learner must say that a deadline will slip, what is late and why in one sentence, propose a new date (het voorstel), and agree who does what so that the new date holds. Cover, in order: the team lead asks how the work stands; the learner says the deadline will not be met and why; the team lead asks what the learner proposes; the learner proposes a date and asks for one thing (help, a decision, less to deliver); the two agree and sum up who does what. Use the meeting words of unit 51 (het voorstel, voorstellen, de beslissing, het akkoord, het voordeel, het nadeel, samenvatten, regelen). Colleagues’ Dutch, with je or ge, never u.' }
];

module.exports = require('../lib/scenarios').kind({
  conversations: CONVERSATIONS,
  file: 'scenarios.a2.js',
  level: 'A2',
  fixed: ['scenarios.js', 'scenarios.a1c.js'],
  head: [
    '/* Conversations de l’A2 (plan 5b2). Même forme que scenarios.js, dont les aides T, Y et C sont reprises.',
    '   Écrit par la fusion du genre scenarios-a2 (tools/content/kinds/scenarios-a2.js) depuis ses lignes prises :',
    '   une correction passe par ses lignes, jamais par ce fichier (CLAUDE.md). Elles s’ajoutent à celles de',
    '   scenarios.js et de scenarios.a1c.js ; le fichier se charge après eux et avant content/index.js. */',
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
