/* Conversations de l’A2 (plan 5b2). Même forme que scenarios.js, dont les aides T, Y et C sont reprises.
   Écrit par la fusion du genre scenarios-a2 (tools/content/kinds/scenarios-a2.js) depuis ses lignes prises :
   une correction passe par ses lignes, jamais par ce fichier (CLAUDE.md). Elles s’ajoutent à celles de
   scenarios.js et de scenarios.a1c.js ; le fichier se charge après eux et avant content/index.js. */
NL.content = NL.content || {};
NL.content.scenarios = NL.content.scenarios || [];
(function () {
  'use strict';
  const T = (nl, g, be) => ({ them: { nl, ...NL.gloss.pair(g), be } });
  const Y = (ask, choices, hint) => ({ you: { ask, choices, hint } });
  const C = (nl, g, reply, note) => ({ nl, ...NL.gloss.pair(g), reply, note });
  const S = o => NL.content.scenarios.push(o);

  S({
    id: 's-huisbaas', track: 'leven', level: 'A2', icon: '\u{1F527}',
    title: { fr: 'Au téléphone avec le propriétaire', en: 'On the phone with the landlord' }, place: { fr: '{stad}, ton appartement, au téléphone, un soir de semaine', en: '{stad}, your flat, on the phone, a weekday evening' },
    blurb: { fr: 'Tu dis qui tu es et ce qui ne marche pas, depuis quand, puis tu fixes l’heure de la réparation. Trois échanges.', en: 'You say who you are and what is broken, since when, then you fix the time of the repair. Three exchanges.' },
    steps: [
      T('Goeienavond, met Peeters. Zegt u het maar.', { fr: 'Bonsoir, ici Peeters. Je vous écoute.', en: 'Good evening, this is Peeters. Go ahead.' }, 'Goeienavond, met Peeters. Zegt u het maar.'),
      Y({ fr: 'Dis qui tu es et ce qui ne va pas.', en: 'Say who you are and what is wrong.' }, [
        C('Goeienavond, met {naam}. De verwarming werkt niet.', { fr: 'Bonsoir, c’est {naam}. Le chauffage ne marche pas.', en: 'Good evening, this is {naam}. The heating is not working.' }),
        C('Goeienavond, met {naam}. Er is een lek in de badkamer.', { fr: 'Bonsoir, c’est {naam}. Il y a une fuite dans la salle de bains.', en: 'Good evening, this is {naam}. There is a leak in the bathroom.' })
      ], { fr: 'Au téléphone, présente-toi avec « met » et ton nom.', en: 'On the phone, introduce yourself with “met” and your name.' }),
      T('Sinds wanneer is dat zo? En is het erg?', { fr: 'C’est comme ça depuis quand ? Et c’est grave ?', en: 'Since when has it been like that? And is it bad?' }, 'Sinds wanneer is dat zo? En is het erg?'),
      Y({ fr: 'Dis depuis quand et si c’est grave, puis demande la réparation.', en: 'Say since when and how bad it is, then ask for the repair.' }, [
        C('Sinds gisteren. Het is niet zo erg, maar wilt u de loodgieter bellen voor de herstelling?', { fr: 'Depuis hier. Ce n’est pas très grave, mais voulez-vous appeler le plombier pour la réparation ?', en: 'Since yesterday. It is not that bad, but will you call the plumber for the repair? (formal)' }),
        C('Sinds drie dagen. Het is erg. Wanneer kan de loodgieter komen?', { fr: 'Depuis trois jours. C’est grave. Quand le plombier peut-il venir ?', en: 'For three days. It is bad. When can the plumber come?' })
      ]),
      T('Dat komt in orde. De loodgieter kan morgen om negen uur komen. Past dat?', { fr: 'Ce sera réglé. Le plombier peut venir demain à neuf heures. Cela vous convient ?', en: 'That will be sorted. The plumber can come tomorrow at nine o’clock. Does that suit you?' }, 'Dat komt in orde. De loodgieter kan morgen om negen uur komen. Past dat?'),
      Y({ fr: 'Accepte l’heure et remercie.', en: 'Accept the time and say thank you.' }, [
        C('Ja, dat past goed. Dank u wel.', { fr: 'Oui, cela me convient. Merci beaucoup.', en: 'Yes, that suits me. Thank you very much.' }),
        C('Ja, morgen om negen uur is goed. Bedankt, tot dan!', { fr: 'Oui, demain à neuf heures, ça me va. Merci, à demain !', en: 'Yes, tomorrow at nine o’clock is fine. Thanks, see you then!' })
      ])
    ],
    outro: { fr: 'Tu as signalé le problème, dit depuis quand et fixé l’heure : au téléphone, des phrases courtes et claires suffisent.', en: 'You reported the problem, said since when and fixed the time: on the phone, short, clear sentences are enough.' }
  });

  S({
    id: 's-garage', track: 'leven', level: 'A2', icon: '\u{1F697}',
    title: { fr: 'Chez le garagiste', en: 'At the garage' }, place: { fr: '{stad}, un garage, tôt un matin de semaine', en: '{stad}, a garage, early on a weekday morning' },
    blurb: { fr: 'Tu laisses ta voiture, tu dis ce qui ne va pas, tu demandes quand elle sera prête et combien ça coûte. Trois échanges.', en: 'You leave your car, say what is wrong, ask when it will be ready and how much it costs. Three exchanges.' },
    steps: [
      T('Goedemorgen, wat kan ik voor u doen?', { fr: 'Bonjour, que puis-je faire pour vous ?', en: 'Good morning, what can I do for you?' }, 'Goedemorgen, wat kan ik voor u doen?'),
      Y({ fr: 'Dis pourquoi tu laisses la voiture.', en: 'Say why you are leaving the car.' }, [
        C('Ik breng mijn auto voor het onderhoud.', { fr: 'J’amène ma voiture pour l’entretien.', en: 'I am bringing my car in for a service.' }),
        C('Mijn auto moet voor de keuring.', { fr: 'Ma voiture doit passer au contrôle technique.', en: 'My car has to go for the roadworthiness test.' })
      ]),
      T('Is er een probleem met de auto?', { fr: 'Y a-t-il un problème avec la voiture ?', en: 'Is something wrong with the car?' }, 'Is er een probleem met de auto?'),
      Y({ fr: 'Dis ce qui ne va pas, puis demande quand elle sera prête et combien ça coûte.', en: 'Say what is wrong, then ask when it will be ready and what it costs.' }, [
        C('De remmen maken lawaai. Wanneer is de auto klaar en wat kost het?', { fr: 'Les freins font du bruit. Quand la voiture sera-t-elle prête et combien cela coûte-t-il ?', en: 'The brakes make a noise. When will the car be ready and what does it cost?' }),
        C('Ik heb pech met de motor. Wanneer is de auto klaar en wat kost het?', { fr: 'J’ai une panne de moteur. Quand la voiture sera-t-elle prête et combien cela coûte-t-il ?', en: 'I have engine trouble. When will the car be ready and what does it cost?' })
      ], { fr: 'Commence par « De remmen » ou « Ik heb pech met » et finis par « wat kost het ? ».', en: 'Start with “De remmen” or “Ik heb pech met” and end with “wat kost het?”.' }),
      T('Tegen vier uur. Het kost ongeveer honderd euro. Ik bel u.', { fr: 'Pour quatre heures. Cela coûte environ cent euros. Je vous appelle.', en: 'By four o’clock. It costs about a hundred euros. I will call you.' }, 'Tegen vier uur. Het kost ongeveer honderd euro. Ik bel u.'),
      Y({ fr: 'Dis que tu es d’accord pour qu’il t’appelle.', en: 'Say you agree to be called.' }, [
        C('Goed, dank u wel. Belt u mij maar.', { fr: 'Très bien, merci. Appelez-moi.', en: 'Fine, thank you (formal). Do call me.' }),
        C('Prima, belt u mij maar. Tot straks!', { fr: 'Parfait, appelez-moi. À tout à l’heure !', en: 'Fine, do call me (formal). See you later!' })
      ])
    ],
    outro: { fr: 'Tu as dit ce qui ne va pas, demandé l’heure et le prix, et accepté qu’on t’appelle : chez le garagiste, c’est tout ce qu’il faut.', en: 'You said what is wrong, asked the time and the price, and agreed to be called: at the mechanic’s, that is all you need.' }
  });

  S({
    id: 's-klacht', track: 'leven', level: 'A2', icon: '\u{1F9FE}',
    title: { fr: 'Au service clientèle', en: 'At the customer desk' }, place: { fr: '{stad}, le service clientèle d’un magasin, un samedi matin', en: '{stad}, the customer desk of a shop, a Saturday morning' },
    blurb: { fr: 'Tu rapportes un appareil cassé : tu dis ce qui ne va pas et quand tu l’as acheté, tu montres le ticket de caisse, tu demandes une solution. Trois échanges.', en: 'You bring back a broken device: you say what is wrong and when you bought it, you show the receipt, you ask for a solution. Three exchanges.' },
    steps: [
      T('Goedemorgen, welkom bij de klantendienst. Kan ik u helpen?', { fr: 'Bonjour, bienvenue au service clientèle. Je peux vous aider ?', en: 'Good morning, welcome to the customer desk. Can I help you? (formal)' }, 'Goedemorgen, welkom bij de klantendienst. Kan ik u helpen?'),
      Y({ fr: 'Dis ce qui ne va pas et quand tu l’as acheté.', en: 'Say what is wrong and when you bought it.' }, [
        C('Ik heb een klacht: mijn printer is defect. Ik heb hem vorige week gekocht.', { fr: 'J’ai une réclamation : mon imprimante est défectueuse. Je l’ai achetée la semaine dernière.', en: 'I have a complaint: my printer is defective. I bought it last week.' }, null, { fr: 'Une imprimante est un mot en « de » : on dit « hij » pour le sujet et « hem » pour le complément.', en: 'A printer is a de-word: you say “hij” for the subject and “hem” for the object.' }),
        C('Ik breng mijn telefoon terug: hij is defect. Ik heb hem twee weken geleden gekocht.', { fr: 'Je rapporte mon téléphone : il est défectueux. Je l’ai acheté il y a deux semaines.', en: 'I am bringing my phone back: it is defective. I bought it two weeks ago.' })
      ]),
      T('Hebt u het kasticket bij u? Dan kijk ik de garantie na.', { fr: 'Avez-vous le ticket de caisse sur vous ? Je vérifie alors la garantie.', en: 'Do you have the receipt with you? Then I will check the guarantee. (formal)' }, 'Hebt u het kasticket bij u? Dan kijk ik de garantie na.'),
      Y({ fr: 'Montre le ticket et demande une solution pour l’appareil.', en: 'Show the receipt and ask for a solution for the device.' }, [
        C('Hier is het kasticket. Kunt u hem herstellen?', { fr: 'Voici le ticket de caisse. Pouvez-vous réparer l’appareil ?', en: 'Here is the receipt. Can you repair the device? (formal)' }),
        C('Hier is het kasticket. Kunt u hem vervangen?', { fr: 'Voici le ticket de caisse. Pouvez-vous remplacer l’appareil ?', en: 'Here is the receipt. Can you replace the device? (formal)' }),
        C('Hier is het kasticket. Ik wil graag mijn geld terug.', { fr: 'Voici le ticket de caisse. Je voudrais être remboursé.', en: 'Here is the receipt. I would like my money back.' })
      ], { fr: '« printer » et « telefoon » sont des mots en « de » : on dit « hem ». « kasticket » est un mot en « het » : ce serait « het ».', en: '“printer” and “telefoon” are de-words, hence “hem”. “kasticket” is a het-word: it would be “het”.' }),
      T('Hij is nog onder garantie. We houden hem hier en bellen u maandag.', { fr: 'L’appareil est encore sous garantie. Nous le gardons ici et nous vous appelons lundi.', en: 'It is still under guarantee. We will keep it here and call you on Monday. (formal)' }, 'Hij is nog onder garantie. We houden hem hier en bellen u maandag.'),
      Y({ fr: 'Accepte et remercie.', en: 'Accept and say thank you.' }, [
        C('Goed, dank u wel. Tot ziens!', { fr: 'Bien, merci beaucoup. Au revoir !', en: 'Fine, thank you very much. Goodbye!' }, { nl: 'Tot ziens en een fijn weekend!', fr: 'Au revoir et bon week-end !', en: 'Goodbye and have a nice weekend!', be: 'Tot ziens en een fijn weekend!' }),
        C('Prima, bedankt. Tot ziens!', { fr: 'Parfait, merci. Au revoir !', en: 'Great, thanks. Goodbye!' })
      ])
    ],
    outro: { fr: 'Tu as dit ce qui est cassé, montré le ticket et demandé une solution : au service clientèle, c’est tout ce qu’il faut.', en: 'You said what is broken, showed the receipt and asked for a solution: at the customer desk, that is all you need.' }
  });

  S({
    id: 's-overleg', track: 'werk', level: 'A2', icon: '\u{1F5D3}\u{FE0F}',
    title: { fr: 'Chez la cheffe d’équipe', en: 'At the team lead’s desk' }, place: { fr: '{bedrijf}, le bureau de la cheffe d’équipe, deux jours avant la date limite', en: '{bedrijf}, the team lead’s desk, two days before the deadline' },
    blurb: { fr: 'Tu dis que le travail ne sera pas prêt à temps, tu proposes une nouvelle date, puis tu résumes qui fait quoi. Trois échanges.', en: 'You say the work will not be ready in time, you propose a new date, then you sum up who does what. Three exchanges.' },
    steps: [
      T('Hoe staat het met het werk?', { fr: 'Où en est le travail ?', en: 'How is the work going?' }, 'Hoe staat het met het werk?'),
      Y({ fr: 'Dis que ce ne sera pas prêt à temps et pourquoi.', en: 'Say it will not be ready in time and why.' }, [
        C('We halen het niet. Het testen is nog niet klaar, want we hebben te weinig tijd.', { fr: 'On n’y arrivera pas. Les tests ne sont pas encore finis, car on manque de temps.', en: 'We will not make it. The testing is not finished yet, because we have too little time.' }),
        C('Het is niet op tijd klaar. Ik wacht nog op de informatie, dus ik ben niet klaar.', { fr: 'Ce ne sera pas prêt à temps. J’attends encore les informations, donc je ne suis pas prêt.', en: 'It will not be ready in time. I am still waiting for the information, so I am not ready.' })
      ]),
      T('Dat is jammer. Wat stel je voor?', { fr: 'C’est dommage. Que proposes-tu ?', en: 'That is a pity. What do you suggest?' }, 'Da’s jammer. Wat stelt ge voor?'),
      Y({ fr: 'Propose une nouvelle date et demande une chose.', en: 'Propose a new date and ask for one thing.' }, [
        C('Mijn voorstel is vrijdag. Kun je mij helpen met het testen?', { fr: 'Ma proposition, c’est vendredi. Tu peux m’aider avec les tests ?', en: 'My proposal is Friday. Can you help me with the testing?' }, null, { fr: '« voorstel » est un nom ; le verbe est « voorstellen ».', en: '“voorstel” is a noun; the verb is “voorstellen”.' }),
        C('Ik stel vrijdag voor. Kun je de beslissing snel nemen?', { fr: 'Je propose vendredi. Tu peux prendre la décision vite ?', en: 'I suggest Friday. Can you make the decision quickly?' })
      ], { fr: 'Avec « voorstellen », le petit mot « voor » va à la fin de la phrase.', en: 'With “voorstellen”, the little word “voor” goes at the end of the sentence.' }),
      T('Akkoord, vrijdag is goed. Kun je samenvatten wie wat regelt?', { fr: 'D’accord, vendredi, c’est bon. Tu peux résumer qui s’occupe de quoi ?', en: 'Agreed, Friday is fine. Can you sum up who arranges what?' }, 'Akkoord, vrijdag is goed. Kunde samenvatten wie wat regelt?'),
      Y({ fr: 'Résume qui fait quoi.', en: 'Sum up who does what.' }, [
        C('Ik werk het af en jij helpt met het testen. Dan is het vrijdag klaar.', { fr: 'Je termine le travail et toi, tu m’aides avec les tests. Alors c’est prêt vendredi.', en: 'I finish the work and you help with the testing. Then it is ready on Friday.' }),
        C('Ik werk het af en jij hebt de beslissing genomen. Vrijdag is het klaar.', { fr: 'Je termine le travail et toi, tu as pris la décision. Vendredi, c’est prêt.', en: 'I finish the work and you have made the decision. On Friday it is ready.' })
      ])
    ],
    outro: { fr: 'Tu as dit pourquoi le travail est en retard, tu as fait une proposition et tu as réglé qui fait quoi : un résumé clair suffit.', en: 'You said why the work is late, made a proposal and settled who does what: a clear summary is enough.' }
  });
})();
