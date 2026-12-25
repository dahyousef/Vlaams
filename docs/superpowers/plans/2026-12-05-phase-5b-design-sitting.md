# Phase 5b design sitting — A2

The design sitting of 5 December 2026, with the maintainer. It settles what A2 holds, how it goes through the kit,
how the work splits into plans, and how the phase ends. It is not a plan. The plan-writing session that follows
reads this file, `CLAUDE.md`, and issue #12 as amended (below).

## Where things stood

- Phase 5a is closed. *Lezen* (one text per unit, D34–D41) is live: release PR #162 on 4 December 2026, then the
  closing fixes in PR #172 on 5 December (`main` at `74ba78b`). The learner's check (D41) passed on 5 December:
  « Fine ».
- D40 set phase 5b: A2 goes through the kit as phase 4 took A1, in themed units after 34, each with its words,
  rules, phrases, examples, Flemish forms, explanations and open tasks, and one text through the `texts` kind.
- #12 says « content to B1 » and names A2 twice. A tier rule for reading vocabulary is « a question for the A2
  content », and the phase order reads « After A1: the reading screen, then the A2 content ». The title stays, and
  so does « Content to B1 »: A2 is a step toward it. #12 changes only where this sitting's decisions touch it
  (below).
- #12 holds 100 sub-issues, GitHub's cap. A new ticket has no parent, and its body's first line is `Part of #12`.
  PR #173 writes that into `CLAUDE.md` and is waiting for the maintainer's merge. Tickets #170 and #171, from
  phase 5a's closing review, are `needs-triage` and not this phase's.

## The maintainer's decisions

D42–D56 were taken at this sitting on 5 December 2026. They were asked one at a time, each with a recommendation,
and each answer was « Yes ». So each row below is the recommendation as approved. They continue the numbering of
`2026-12-01-phase-5-design-sitting.md` (D34–D41). D55 and D56 came from checkers that read this file before it
was approved. Each closes a way that 5b1's Merge words would have left the suite red.

The design inputs they rest on are in the main checkout's git-ignored `.superpowers/sdd/phase-5b-design/`, where
the plan-writing session and each plan's worktree read them:
- `a2-units.md`: each unit's samples and its words from the 1,000 most frequent;
- `a2-gap-pools.md`: the frequency pools;
- `a2-grammar-panel.md`: each rule's brief, and the panel that chose them.

The Task column names the plan (5b1 to 5b4) and its likely task (hand-off below).

| D | Answer | Task |
|---|---|---|
| D42 | **A2 is one tranche the size of phase 4's**: about 600 new words in 22 themed units, 35 to 56. Themes come first and word frequency is a second opinion, as in D10. The unit list is approved before any drafting; D43 approves it. | — |
| D43 | **The 22 units** listed below, in an order that interleaves life, work and both tracks, each with its target size. | 5b1·1, 3 |
| D44 | **Words are drafted as phase 4 drafted A1's, into A2's own files.** The words go to `lexicon.a2.js` (level A2), and A2's rules, conversations and phrases likewise go to `grammar.a2.js`, `scenarios.a2.js` and `phrases.a2.js` (D46, D48, D49). No A1 file of those four kinds is rewritten. Each unit is one batch, its samples first, each word with its Wiktionary evidence, read by readers on Opus and sampled as D15 says. Each unit's brief also carries its share of the gaps in the 2,000 most frequent words, sorted in this sitting. The frequency pools stay out of the repository: FrequencyWords is CC-BY-SA-4.0. | 5b1·1, 3 |
| D45 | **Every word that ranks in the 1,000 most frequent and that the sort placed in a unit is taught in that unit** (106 words). The seven units short of room grow: 35 (30 → 44), 36 (30 → 36), 38 (25 → 27), 40 (25 → 28), 41 (30 → 33), 42 (30 → 37), 44 (25 → 26). *job* joins 46, and *oost* and *west* join 52 as samples, which grows it to 31. The targets total 637. The question said 636 because it missed unit 52's growth, and the maintainer was told. Below rank 1,000, the pool is the drafter's choice for the open places; units 37, 53 and 55 fill theirs from the theme. The critic's notes go into the briefs: homonyms, Flemish forms through the `flemish` kind rather than as words, and one unit per lemma. The words kind's Check gains a lemma check against the course and the other A2 rows. | 5b1·1, 3 |
| D46 | **28 grammar rules from the panel**, at units 35 to 55, at most two per unit and none at 56, with the checker's three fixes: *g-wederkerend* extends *g-hem-haar*; *g-te-infinitief* no longer cites a rule for *laten*; *g-mijn-hand* is held to what its drills ask. The words these rules need (*hetzelfde*, *ons*, *duizend*, *miljoen*, *men*) are taught by their rules' gaps, and take a word place where the unit has one. Before drafting, a test checks that the spelling guard accepts long numbers. Time–manner–place becomes one row on the reference sheet, not a rule. Left out as B1: the pluperfect, the double infinitive, the past conditional, *waarmee*/*waarvan*, *er … er*, and the order of two pronouns. *g-mij-me* is the first to add back. | 5b2·1, 3, 4 |
| D47 | **A 29th rule, *g-hem-het*, at unit 54** (complaints: « De printer? Ik heb hem vorige week gekocht en hij werkt niet »). A het-word takes *het* (*dat* at the head of a sentence), a plural takes *ze*, and a de-word takes *hij*/*hem*. The brief says that Flemish speech and the Belgian standard use *zij*/*ze* for feminine nouns (-ing, -heid, -tie, -schap). The drills keep to masculine de-words, het-words and plurals, so each has one right answer. | 5b2·4 |
| D48 | **Four conversations** through the `scenarios` kind, into `scenarios.a2.js` (D44). They are drafted and read as phase 4b's were (written for the course, read whole), and open from the start like the ten (D22). *s-huisbaas* (43, life): phoning the landlord about a broken heating or a leak, and fixing when the repairer comes. *s-garage* (52, life): leaving the car for a service or the *keuring*; what is wrong, when, how much. *s-klacht* (54, life): bringing back a broken purchase with the *kasticket*, for a repair, an exchange or a refund. *s-overleg* (51, work): telling the team lead a deadline will slip, proposing a date, agreeing who does what. | 5b2·2, 6 |
| D49 | **Phrases, examples, Flemish forms, explanations and open tasks for units 35–56, made as phases 4c and 4d made them for 13–34.** *Phrases:* five Tatoeba phrases a unit (110), in `phrases.a2.js`, with readers on Sonnet. *Examples:* Tatoeba first, a sentence with one translation kept and the other written (D17), and generated sentences only for the words the maintainer names (D14); readers on Sonnet, and on Opus for generated sentences (D27). *Flemish forms:* through `flemish`, readers on Sonnet, each form OpenTaal lacks with its reason line. *Explanations:* every A2 item gets its explanation in English and French, and every item with a Flemish form gets its decoys; readers on Opus. *Open tasks:* one per new rule (29), plus three of each unit's five phrases (66). The run controller picks the phrases by D33's test (a frame that holds for any learner, no token) once they exist; readers on Opus. The maintainer reads whole what D15 names. | 5b3·1–10, 5b4·1, 2, 4–9 |
| D50 | **One text per unit, 35 to 56 (22), through the `texts` kind.** D34–D36 are unchanged: written for the course in its Flemish register, both translations, at most 150 words, at most five words from outside units 1 to *n*, each glossed, readers on Opus, every text read whole by the maintainer. One exception, the floor: **at least 100 words from unit 35**, while 80 stays for units 7 to 34. Measured: A1's 34 texts run from 47 to 126 words, median 87.5; 28 of them carry no gloss of their own and 6 carry one. `textOpen` already handles the last unit with no code change: text 34 will open when unit 35 opens, and text 56 at its own gate. A2 teaches *welkom* and *hangen*, which A1's texts *thuis* and *kalender* gloss themselves. After Merge words, those two texts are redrafted, words only (as PR #161 did), to name the A2 items. | 5b1·4, 5b4·3, 10–12 |
| D51 | **No tier rule for reading vocabulary: tiers stay unpopulated through A2.** This answers #12's « a question for the A2 content ». Measured with `count()` in `test/lib/texts.js`: A1's 34 texts hold 31 words from outside units 1 to *n* in all. 17 texts hold none, none holds more than four, and none uses all five places. 25 of the 31 are course items that a later unit teaches, and 6 are glosses of their own. Every word A2 adds is taught to be produced (D45). #12's Out of Scope line on the tier mechanism records the answer. | — |
| D52 | **Budgets.** (1) `AHEAD_BUDGET` rises a third time, pinned both ways: at each A2 Merge that teaches (words, grammar, phrases), it rises to the count that Merge measures. No sentence changes. The kit's Check refuses any new row that borrows ahead, so only A1 sentences already written can add to the count. A prototype measured 136 → 150 from A2's words alone. #12 names this as the third exception. (2) `UNEXPLAINED_BUDGET` and `DECOY_BUDGET` come back for the phase, as in 4a and 4c. Each is pinned both ways at what each Merge leaves owing, and both are back to 0 through the explanations Merges, before the release PR. Instead of #12 naming them in each phase, #12 gains one sentence: a count of items still owed their notes or decoys may rise between two merges of one phase, and is back to zero before that phase ships. (3) `HOLLOW_BUDGET` stays 3 and may not rise. | 5b1·4, 6; 5b2·5; 5b3·6, 10; 5b4·5, 7 |
| D53 | **Four plans, in phase 4's order.** Each is about 15 tasks or fewer and runs as one session with its drafting lane (`one-session.md`). They run one after another, because their Merges write the same tables. The plans are 5b1 words; 5b2 rules and conversations; 5b3 phrases, examples and Flemish forms; 5b4 explanations, open tasks, texts and the release (their contents are in the hand-off). Each runs on its own branch, `phase-5b1` to `phase-5b4`, merged into an integration branch `phase-5b`, which is released once, at the end, into `main`; the maintainer merges it. Reader models per kind are the ones phases 4 and 5a used: Sonnet for examples, phrases and Flemish forms (D27), and Opus, the kit's default, for every other kind. Who rules on the maintainer's behalf is asked again for each plan. Measured: 4a cost 91.8M weighted over 16.9 h; 4b 49.4M over 15.1 h of sittings; 4c 28.0M over 8.6 h; 4d 36.2M over 16.3 h (205.4M and 56.9 h in all); 5a 74.5M. | all |
| D54 | **The learner's check is made on the release PR's Vercel preview, before the maintainer merges it.** The preview is another origin, so nothing done there touches the learner's real progress. A2 opens only after unit 34, and the app has no way to open a unit early. So plan 5b4 makes a preview backup with the app's own code: units 1 to 45 met and none due, nothing of 46 to 56, and no personal data. The backup is handed over on a private page and never committed. On the phone, in a private tab on the preview link: « Continue without an account », paste the backup, then do one session (unit 46's new items) and read three A2 texts from different units (35 to 45 are open). Judge whether the Dutch, the explanations and both translations read naturally. The run plays the same preview as a learner first. #12's list of learner checks gains that line. | 5b4·14 |
| D55 | **The units still owed their text are counted, pinned both ways, as the notes and decoys still owed are (D52).** 5b1's Merge words adds units 35 to 56, and `test/content.js` demands a text for every unit (D34). The count is 22 after Merge words and 0 after Merge texts, before the release PR. #12's sentence on counts still owed reads « owed their notes, decoys or text ». Holding the check to units 1 to 34 until 5b4 was simpler, but nothing would have shown the 22 still owed. | 5b1·4, 5b4·12 |
| D56 | **Every A1 text whose own gloss an A2 word comes to teach names that item instead, in 5b1's Merge words task.** This turns D50's list into a rule. `test/lib/texts.js` refuses a text's own gloss of a word that one of the course's word items teaches, and D50 missed one text: `onderweg` glosses « aan », a unit 35 sample. Only the text's word list changes, as in PR #161; the Dutch and both translations stay. Today it covers `thuis` (*welkom*) and `onderweg` (*aan*), which the check would refuse, and `kalender` (*hangen*), D50's better item. It also covers `kunnen`, `natuur` or `team` if a drafter adds « me », « langs » or « eraan », which no unit lists. | 5b1·4 |

### The A2 units (D43, D45)

| Unit | Theme | Track | Words |
|---|---|---|---|
| 35 | Nog meer kleine woorden (More small words) | both | 44 |
| 36 | Gaan, worden, houden (Go, become, keep) | both | 36 |
| 37 | Het lichaam (The body) | life | 25 |
| 38 | De tijd (Time) | both | 27 |
| 39 | Karakter en uiterlijk (Character and looks) | both | 30 |
| 40 | Praten en denken (Saying and thinking) | both | 28 |
| 41 | Liefde en levensloop (Love and life's events) | life | 33 |
| 42 | Dingen, manieren en redenen (Things, ways and reasons) | both | 37 |
| 43 | Wonen en huren (Renting a home) | life | 30 |
| 44 | Zinnen verbinden (Linking ideas) | both | 26 |
| 45 | Gezond blijven (Staying healthy) | life | 25 |
| 46 | Werk zoeken (Looking for a job) | work | 25 |
| 47 | Geld en de bank (Money and the bank) | life | 30 |
| 48 | Een project opleveren (Delivering a project) | work | 25 |
| 49 | Papieren en de gemeente (Paperwork and the town hall) | life | 25 |
| 50 | Koken (Cooking, and Flemish dishes) | life | 30 |
| 51 | Overleggen en beslissen (Discussing and deciding) | work | 25 |
| 52 | Met de auto (By car) | life | 31 |
| 53 | Sport (Sport and the match) | life | 25 |
| 54 | Klachten en problemen (Complaints and problems) | life | 30 |
| 55 | Afval en energie (Waste and energy) | life | 20 |
| 56 | Nieuws en media (News and media) | both | 30 |

The targets total 637. Each unit's samples and its words from the 1,000 most frequent are in `a2-units.md`.

### The A2 rules (D46, D47)

| Unit | Rules |
|---|---|
| 35 | *g-deze-die* |
| 36 | *g-scheidbaar-ge* |
| 37 | *g-mijn-hand* |
| 38 | *g-verleden-zwak*, *g-geleden* |
| 39 | *g-vergrotend* |
| 40 | *g-verleden-sterk*, *g-indirecte-vraag* |
| 41 | *g-toen-als*, *g-vast-voorzetsel* |
| 42 | *g-betrekkelijk* |
| 43 | *g-zou*, *g-staan-liggen* |
| 44 | *g-nadat-na* |
| 45 | *g-wederkerend* |
| 46 | *g-te-infinitief* |
| 47 | *g-jaartal*, *g-samenstelling* |
| 48 | *g-zullen* |
| 49 | *g-om-te* |
| 50 | *g-aan-het*, *g-er-twee* |
| 51 | *g-er-voorzetsel* |
| 52 | *g-mag-niet*, *g-laten* |
| 53 | *g-overtreffend* |
| 54 | *g-passief*, *g-hem-het* |
| 55 | *g-men-je* |
| 56 | — |

29 rules. Each rule's brief is in `a2-grammar-panel.md`.

## Hand-off to the plan-writing session

**The plans:** four, each written once the plan before it has run, as phase 4's were. That way each plan's briefs
are proved on the course as it then stands.

- `docs/superpowers/plans/<date>-phase-5b1-a2-words.md`
- `docs/superpowers/plans/<date>-phase-5b2-a2-rules-and-conversations.md`
- `docs/superpowers/plans/<date>-phase-5b3-a2-phrases-examples-and-flemish.md`
- `docs/superpowers/plans/<date>-phase-5b4-a2-explanations-open-tasks-texts-and-release.md`

How each plan is written and run:
- It runs with `docs/agents/plan-runs/run-controller.md`, `Mode: one session`, with its drafting lane (D53).
  D53 also asks the maintainer again, at each plan, who rules on disputed rows. If the answer is the maintainer,
  `one-session.md` sends that plan to sittings instead. It is written in the D-table form above, and its header
  cites the D rows it carries.
- Its branch is cut from `phase-5b` once the plan before it has merged there. It ends in a draft pull request
  into `phase-5b` that the maintainer merges, as each phase 4 plan's did into `phase-4`.
- The count of items without an explanation in both languages is `UNEXPLAINED_BUDGET` throughout phase 5b, as in
  4a. Phases 4c and 4d named the same count `NOTE_BUDGET`.
- Before writing it, read #12 as amended, ADR 0002, 0003 and 0005, `design-sitting.md` (the brief, fan-out and
  gate forms), and the phase 4 plan of the same place in the order: 4a for 5b1, 4b for 5b2, 4c for 5b3, and 4d
  and 5a for 5b4.
- Every brief is proved on a throwaway copy, then read by a checker that did not write it, as phase 4d's and
  5a's were.

**What 5b1 must cover (words):**

- **A2's lexicon.** The `words` kind writes A2's own file, `src/content/lexicon.a2.js` (level A2), from A2's
  units (D43, D45) and the accepted rows. It appends the new words' lines to `test/data/ids.tsv`. It never
  changes `lexicon.a1c.js` (D44). The plan proves how one kind holds two files (a level argument, or a sibling
  kind). `build.sh`'s `SRC` lists the new file after `lexicon.a1c.js`, and the file ships empty until the Merge.
- **The lemma check** in the words kind's Check (D45). It refuses a row whose lemma the course, or another A2
  row, already teaches.
- **Every place that assumes the course ends at unit 34**, found and listed in the ledger. Among them: the
  `grammar`, `phrases` and `open` kinds, which list their rules or units; `test/content.js`'s guards held to
  units 13–34; and the screens' tests. Each plan fixes the places its own kinds hold.
- **FAN words.** 22 batches, one per unit. Each unit's brief carries its samples, its words from the 1,000 most
  frequent (which must be taught), its share of the pool, and the critic's notes (D44, D45). Readers on Opus;
  rows sampled (D15).
- **The rules' words** (D46). The briefs of units 45, 47 and 55 carry *ons*, *duizend* and *men* as words to
  teach, each in one of its unit's open places; *miljoen* is already one of 47's words from the 1,000 most
  frequent. Unit 35 has had no open
  place since D45 grew it, so *hetzelfde* is taught by its rule's gaps alone.
- **Merge words.** It pins `AHEAD_BUDGET` both ways at the count it measures, `UNEXPLAINED_BUDGET` at what it
  leaves owing (D52), and the count of units owed their text at 22 (D55). In the same task, every A1 text whose
  own gloss an A2 word now teaches names that item instead, words only (D50, D56). Today that is `thuis`
  (*welkom*) and `onderweg` (*aan*), which the texts check would refuse, and `kalender` (*hangen*), the better
  item. It is also `kunnen`, `natuur` or `team` if a drafter adds « me », « langs » or « eraan ». So the suite
  stays green.
- **The new words' notes**, through FAN and Merge `explanations`, as 4a did. The Merge lowers
  `UNEXPLAINED_BUDGET` to what it leaves owing: 0 if every new word has its note, as in 4a (D49, D52).
- **The docs.** CLAUDE.md's list of Merge-written files gains `lexicon.a2.js`, and TESTING.md the lemma check.

**What 5b2 must cover (rules and conversations):**

- **A2's rules.** The `grammar` kind writes `src/content/grammar.a2.js`: the 29 rules above, each listed on its
  unit at load, as `grammar.a1c.js` is (D44, D46, D47). It is listed in `SRC` and ships empty until the Merge.
- **A2's conversations.** The `scenarios` kind writes `src/content/scenarios.a2.js`: the four conversations
  (D48), open from the start. It is listed in `SRC` and ships empty until the Merge.
- **The long-number test.** It shows that the spelling guard accepts *duizend*, *miljoen* and a year written
  out, before FAN grammar (D46).
- **The reference row.** Time–manner–place becomes one row on the reference sheet (`src/content/reference.js`),
  in both languages (D46). The panel suggested « Ik ga morgen met de trein naar Brussel » as its example.
- **The two fan-outs.** FAN and Merge grammar: every row is written for the course and read whole (D15), and the
  Merge pins `AHEAD_BUDGET` (D52). FAN and Merge conversations, read whole.
- **The learner pass** plays the four conversations and opens the 29 rule sheets.

**What 5b3 must cover (phrases, examples, Flemish forms):**

- **A2's phrases.** The `phrases` kind writes `src/content/phrases.a2.js`: five a unit, 110 in all, each pushed
  onto its unit at load. Their ids go into `test/data/ids.tsv`, and their Tatoeba credit lines are written
  (D49).
- **The Splits.** The `examples`, `examples-gen` and `flemish` Splits run on units 35–56 in their own task, and
  their counts go in the ledger (D19). None of them is bounded by unit today (the `grammar`, `phrases` and `open`
  kinds are), so code changes only where a count shows a gap.
- **The four fan-outs, each with its Merge:**
  - examples, Tatoeba first (D17);
  - phrases; its Merge pins `AHEAD_BUDGET`, and `UNEXPLAINED_BUDGET` rises (D52);
  - examples-gen, for the words the maintainer names (D14), read whole;
  - flemish: every form OpenTaal lacks comes with its reason line in `test/data/flemish.tsv`, and
    `DECOY_BUDGET` rises (D52).

**What 5b4 must cover (explanations, open tasks, texts, release):**

- **The explanations.** The explanations Splits run on A2's items in their own task, and their counts go in the
  ledger (D19). They select by what an item owes, not by unit. Then FAN and Merge `explanations-be`, then
  `explanations`. Both budgets go back to 0 and the demand for zero is restored (D52).
- **The open tasks.** The `open` kind takes the 29 rules and 66 phrases, three a unit. The run controller picks
  the phrases by D33's test once they exist. Then FAN and Merge open.
- **The texts.** `test/lib/texts.js` holds the floor of 100 words from unit 35 (D50), with a red check. The
  `texts` kind's Split already walks every unit and takes its limits from there; it runs on units 35–56 and its
  counts go in the ledger (D19). Then FAN texts (22 texts, readers on Opus), a gate where the maintainer
  reads the 22 whole, and Merge texts, which brings the count of units owed their text back to 0 (D55).
- **The docs.**
  - CLAUDE.md: A2's four files and the kinds that write them.
  - README's « À venir »: A2 done; *Missions* and long-form listening next (D39).
  - TESTING.md, and GLOSSARY.md if a term is new.
  - ATTRIBUTION.md for A2's Tatoeba credits.
- **The release.** The preview backup (D54), then the release PR `phase-5b` → `main`. The learner pass and the
  learner's check run on its preview, and then the maintainer merges.

Each plan ends with a gate: the learner pass in Edge, and the reading page, which shows whole the rows D15 reads.
Then comes the draft pull request into `phase-5b`.

**Likely tasks:**

5b1 — words

| # | Task | Class |
|---|---|---|
| 1 | The `words` kind writes `lexicon.a2.js` (A2's units, D43, D45); the empty file in `SRC`; the lemma check; `test/tools/fanout.js` | mechanical |
| 2 | Every place that assumes 34 units, listed in the ledger; this plan's own fixed | mechanical |
| 3 | FAN words: 22 batches, one per unit, readers on Opus | fan-out |
| 4 | Merge words; `AHEAD_BUDGET`, `UNEXPLAINED_BUDGET` and the units owed their text pinned; the A1 texts' own glosses that A2 now teaches name its items (`thuis`, `onderweg`, `kalender`) | mechanical |
| 5 | FAN explanations: the new words' notes | fan-out |
| 6 | Merge explanations: the new words' notes; `UNEXPLAINED_BUDGET` lowered to what it leaves owing | mechanical |
| 7 | Docs: CLAUDE.md, TESTING.md | mechanical |
| 8 | Gate: the learner pass in Edge and the reading page; the draft PR into `phase-5b` | gate |

5b2 — rules and conversations

| # | Task | Class |
|---|---|---|
| 1 | The `grammar` kind writes `grammar.a2.js`; the empty file in `SRC`; the long-number test | mechanical |
| 2 | The `scenarios` kind writes `scenarios.a2.js`; the empty file in `SRC` | mechanical |
| 3 | The reference row: time–manner–place, in both languages | mechanical |
| 4 | FAN grammar: 29 rules, read whole | fan-out |
| 5 | Merge grammar; `AHEAD_BUDGET` pinned | mechanical |
| 6 | FAN conversations: 4, read whole | fan-out |
| 7 | Merge conversations | mechanical |
| 8 | The learner pass plays the four conversations and opens the 29 rule sheets; docs | mechanical |
| 9 | Gate: the learner pass in Edge and the reading page; the draft PR into `phase-5b` | gate |

5b3 — phrases, examples, Flemish forms

| # | Task | Class |
|---|---|---|
| 1 | The `phrases` kind writes `phrases.a2.js`; the empty file in `SRC`; ids and credit lines | mechanical |
| 2 | The `examples`, `examples-gen` and `flemish` Splits run on units 35–56; counts in the ledger | mechanical |
| 3 | FAN examples | fan-out |
| 4 | Merge examples | mechanical |
| 5 | FAN phrases | fan-out |
| 6 | Merge phrases; `AHEAD_BUDGET` pinned, `UNEXPLAINED_BUDGET` raised | mechanical |
| 7 | FAN examples-gen: the words the maintainer names | fan-out |
| 8 | Merge examples-gen | mechanical |
| 9 | FAN flemish | fan-out |
| 10 | Merge flemish; `DECOY_BUDGET` raised | mechanical |
| 11 | Gate: the learner pass in Edge and the reading page; the draft PR into `phase-5b` | gate |

5b4 — explanations, open tasks, texts, release

| # | Task | Class |
|---|---|---|
| 1 | The explanations Splits run on A2's items; counts in the ledger | mechanical |
| 2 | The `open` kind: 29 rules and 66 phrases of units 35–56 | mechanical |
| 3 | `test/lib/texts.js`: the floor of 100 words from unit 35; the `texts` Split run on units 35–56, counts in the ledger | mechanical |
| 4 | FAN explanations-be | fan-out |
| 5 | Merge explanations-be; `DECOY_BUDGET` back to 0, `UNEXPLAINED_BUDGET` lowered to what it leaves owing | mechanical |
| 6 | FAN explanations | fan-out |
| 7 | Merge explanations; `UNEXPLAINED_BUDGET` back to 0 | mechanical |
| 8 | FAN open | fan-out |
| 9 | Merge open | mechanical |
| 10 | FAN texts: 22 texts, readers on Opus | fan-out |
| 11 | Gate: the maintainer reads the 22 texts whole | gate |
| 12 | Merge texts; the count of units owed their text back to 0 | mechanical |
| 13 | Docs: CLAUDE.md, README, TESTING.md, GLOSSARY.md, ATTRIBUTION.md; gate: the learner pass in Edge and the reading page; the draft PR into `phase-5b`, merged before task 14 | gate |
| 14 | Release: the preview backup; the release PR `phase-5b` → `main`; the learner pass and the learner's check on its preview (D54); the maintainer merges | gate |

**What the plans must not do:**

- Touch `compose()`, the scheduler, stored records, reset, `resetAt`, `base`, `ENGINE_EPOCH` or sync. No task is
  `engine`.
- Assign any tier (D51).
- Add, rename or drop a storage key or a stored field.
- Add a way to open a locked unit early. The check uses a backup (D54).
- Change `lexicon.a1.js`, `lexicon.a1b.js`, `lexicon.a1c.js`, `grammar.js`, `grammar.a1c.js`, `scenarios.js`,
  `scenarios.a1c.js` or `phrases.a1c.js` (D44).
- Change an A1 text beyond what D50 and D56 name: an own gloss of a word that A2 teaches becomes that A2 item,
  and nothing else in the text changes.
- Raise `HOLLOW_BUDGET`. Raise `AHEAD_BUDGET` anywhere but at an A2 Merge that teaches. Open the release PR with
  `UNEXPLAINED_BUDGET` or `DECOY_BUDGET` above 0 (D52), or with a unit still owed its text (D55).
- Add the grammar left out as B1 (D46).
- Add audio assets.
- Commit the frequency pools or the preview backup.
- Edit #12 beyond the approved amendment.

## The amendment to #12

The exact paragraphs that change, old text first. Nothing is applied to #12 until the maintainer says yes to that
action.

**Implementation Decisions** — a paragraph added after « Reading. … »:

> **A2.** Phase 5b takes the course to A2 in 22 themed units, 35 to 56, through the kit as phase 4 took A1. It
> brings words chosen by theme with frequency as a second opinion (a target of 637), 29 grammar rules and four
> conversations. Each unit also gets its phrases, examples, Flemish forms, explanations, open tasks and one text
> of 100 to 150 words. A2's words, rules, conversations and phrases live in files of their own, and A1's are not
> rewritten for them. The units open through the gate as A1's do. Nothing in the scheduler, stored records or
> sync changes, and tiers stay unpopulated. The decisions are D42–D56 of
> `docs/superpowers/plans/2026-12-05-phase-5b-design-sitting.md`.

**Testing Decisions** — « Where a budget replaces a demand for zero »: the count of exceptions, and a paragraph
end appended:

> − … the budget is stated and may only ever decrease. Two exceptions. The first: …
> + … the budget is stated and may only ever decrease. Three exceptions. The first: …
>
> (appended at the end of the paragraph)
> + A third, with A2’s units: at each of their merges that teaches (words, grammar rules, phrases), to the count
> + that merge measures. No sentence changes: A1’s sentences already use words that A2 teaches at a later unit,
> + and the kit refuses any new sentence that borrows ahead. A count of items or units still owed their notes,
> + decoys or text is not such a budget: it may rise between two merges of one phase, and is back to zero before
> + that phase ships.

**Testing Decisions** — « Four things only the learner can check » becomes five:

> − **Four things only the learner can check**, because no test can:
> + **Five things only the learner can check**, because no test can:
>
> (a bullet added at the end)
> + - after the A2 content, on the release's preview before it is merged: from a backup that has met units 1 to
> +   45, one session and three A2 texts from different units, on the phone, judging whether the Dutch, the
> +   explanations and both translations read naturally

**Out of Scope** — the tier line:

> − - **Removing the tier mechanism.** It becomes genuinely useful when reading material carries vocabulary
> −   worth understanding but not producing. Phase 5's texts hold at most five such words each and leave the
> −   scheduler alone; a tier rule for reading vocabulary is a question for the A2 content.
> + - **Removing the tier mechanism.** It becomes genuinely useful when reading material carries vocabulary
> +   worth understanding but not producing. Phase 5's texts hold at most five such words each and leave the
> +   scheduler alone. The A2 content needs no tier rule: its texts keep the limit of five, and every word it
> +   adds is taught to be produced. Tiers stay unpopulated through A2.

**Further Notes** — « Phase order. », one sentence appended:

> − … Each phase ends with a deployment and the learner's check before the next begins. After A1: the reading
> −   screen, then the A2 content.
> + … Each phase ends with a deployment and the learner's check before the next begins. After A1: the reading
> +   screen, then the A2 content. The A2 content runs as four plans released once, and its learner's check is
> +   made on the release's preview, before the merge.

## Proposed unasked: #12's last lines

Not a decision of this sitting, and not part of the amendment above: it needs its own yes. #12's body ends with a
rule and a footer line crediting the tool that drafted it. They would be removed, since nothing in this repository
carries AI attribution.
