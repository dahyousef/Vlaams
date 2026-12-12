# Phase 5b2 — A2's rules and conversations — Implementation Plan

> **For agentic workers:** this plan runs with `docs/agents/plan-runs/run-controller.md`, Mode: one session
> (`one-session.md`). A run controller hands one code-lane task at a time to a task controller, runs the drafting
> lane's fan-out tasks beside it, and runs gate 11; do not use a skill's controller loop. Implementers read
> `docs/agents/plan-runs/run-notes.md` before their brief; where the notes and a command here differ, the notes win.
> The maintainer's decisions are D42–D56 (`docs/superpowers/plans/2026-12-05-phase-5b-design-sitting.md`), plan
> 5b1's D57–D60 and this plan's D61–D65. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** the second of phase 5b's four plans, which take the course to A2 (D42, D53). It teaches A2's grammar and
adds A2's conversations: 29 rules at units 35 to 55 (D46, D47) and four conversations (D48), drafted in the kit's
drafting lane, every row read whole by a reader on Opus, merged into A2's own files, `src/content/grammar.a2.js` and
`src/content/scenarios.a2.js`, so that the suite is green at the plan's end. A1's files are not rewritten (D44). No
phrases, example sentences, Flemish forms, explanations, open tasks or texts for units 35–56: plans 5b3 and 5b4.
Phase 5b is released once, after 5b4, into `main` (D53, D54).

**Architecture:** the spelling guard first learns to read a number written in one word, which D46 asks to be tested
before the rules are drafted and which fails today (D64, task 1). The `grammar` kind then becomes a factory,
`tools/content/lib/grammar.js`, from which two sibling kinds are made, as plan 5b1 made the words kinds:
`kinds/grammar.js` (A1's 13 rules, `grammar.a1c.js`, byte for byte as today) and the new `kinds/grammar-a2.js` (the
29 rules, `grammar.a2.js`) (task 2). The `scenarios` kind becomes a factory the same way,
`tools/content/lib/scenarios.js`, with `kinds/scenarios.js` (A1's four, `scenarios.a1c.js`, byte for byte) and the
new `kinds/scenarios-a2.js` (D48's four, `scenarios.a2.js`, level A2) (task 3); the conversations' Check gains the
two guards of `test/content.js` it lacked, the tutoiement and the register label of a line that says *u*. Both new
files ship empty in `build.sh`'s `SRC` until their Merge. Both Checks then learn to refuse a Dutch word that the
course's older prose writes bare, which `test/lang.js` would refuse only after Merge, and « hoe lang » in two
words, which `test/content.js` would (task 4). The reference sheet's word-order row gains
the manner (D46, D63, task 5). FAN grammar-a2 and FAN scenarios-a2 draft side by side (tasks 6, 7); Merge
grammar-a2 pins `AHEAD_BUDGET` both ways at the count it measures (D52, task 8); Merge scenarios-a2 follows (task
9); then the learner pass's tools are shown to follow 51 rules and 14 conversations, with the docs (task 10), and a
learner pass in Edge closes the plan before the draft pull request into `phase-5b` (gate 11). Nothing in
`compose()`, the scheduler, a stored record, a reset or sync changes.

**Tech Stack:**
- Plain browser JavaScript, concatenated by `build.sh`; no bundler, no runtime dependency.
- Node test suites in a `vm` sandbox (`test/lib/browser.js`), the tools' suites in `test/tools/`.
- The content kit, `tools/content/`: Split, Check, Merge over one module per kind. Neither A2 kind reads external
  data: their Checks read the course, `test/data/nl-words.txt.gz` (OpenTaal) and `test/data/flemish.tsv` through
  `test/lib/spelling.js`.
- The learner pass, `tools/learner-pass/`, through `playwright-core`, in Edge on this desktop
  (`LEARNER_PASS_CHANNEL=msedge`).
- `gh` for tickets and the draft pull request.

**Spec:**
- GitHub issue #12, « New vocabulary every day, English by default, and content to B1 », as amended on 5 December
  2026: « A2 » (Implementation Decisions), « Where a budget replaces a demand for zero » with its third exception
  (Testing Decisions).
- The design sitting `docs/superpowers/plans/2026-12-05-phase-5b-design-sitting.md`: D42–D56, « The A2 rules (D46,
  D47) », and « What 5b2 must cover (rules and conversations) » and « What the plans must not do » in its hand-off.
- The design input, in the main checkout's git-ignored `.superpowers/sdd/phase-5b-design/`: `a2-grammar-panel.md`,
  the panel's 28 rule briefs and its notes. The briefs are carried word for word in task 2 (`teach`), so no agent
  of the run needs the file.
- Plan 5b1, `docs/superpowers/plans/2026-12-05-phase-5b1-a2-words.md`: the sibling-kind pattern (its task 1) and
  its D57–D60. Plan 4b, `docs/superpowers/plans/2026-11-03-phase-4b-grammar-and-conversations.md`: the two kinds as
  phase 4 made them (its tasks 1, 2, 4–7) and D21–D24.
- ADR 0002 (counts, never percentages), ADR 0003, ADR 0005 (the kit, offline); `GLOSSARY.md`. ADR 0006: no task
  touches a reset, `base`, `ENGINE_EPOCH` or sync.
- Decisions not reopened: D9–D20 (`docs/superpowers/plans/decisions-2026-10-25.md`), D21–D33 (plans 4b to 4d),
  D34–D41 (`docs/superpowers/plans/2026-12-01-phase-5-design-sitting.md`).
- The tickets `{T-a2-rules}` (tasks 2, 3, 5–10) and `{T-kit-guards}` (tasks 1, 4). Each task names its own.

## The maintainer's decisions

D42–D56 were each answered « Yes » at the design sitting of 5 December 2026; each row below is a summary, and the
design file holds the full text. D15 and D22 are older decisions this plan leans on. D61–D65 were asked while this
plan was written, one at a time with a recommendation, on 11 December 2026; the answer is quoted. The last column
is this plan's tasks.

| D | Answer | Task |
|---|---|---|
| D15 | Read whole by the maintainer: new Flemish forms, rows written for the course, ruled rows; the rest sampled. Every row of this plan is written for the course, as plan 4b's were: both kinds mark every row `course-written`, so the reading page shows all 33 whole. | 6, 7, 11 |
| D22 | Conversations are open from the start: no `unit` field on a scenario, no filter in praten, the home suggestion, `listenClips()` or `test/journey.js`. | 3, 7, 9 |
| D42–D43, D45 | A2 is 22 themed units, 35 to 56, with 637 word places. Plan 5b1 merged them. | — |
| D44 | A2's rules and conversations go to A2's own files, `grammar.a2.js` and `scenarios.a2.js`. No A1 file of those kinds is rewritten. | 2, 3, 8, 9 |
| D46 | 28 grammar rules from the panel, at units 35 to 55, at most two per unit and none at 56, with the checker's three fixes. The words these rules need (*hetzelfde*, *ons*, *duizend*, *miljoen*, *men*) are taught by their rules' gaps, and take a word place where the unit has one. Before drafting, a test checks that the spelling guard accepts long numbers. Time–manner–place becomes one row on the reference sheet, not a rule. Left out as B1: the pluperfect, the double infinitive, the past conditional, *waarmee*/*waarvan*, *er … er*, and the order of two pronouns. *g-mij-me* is the first to add back. | 1, 2, 5, 6, 8 |
| D47 | A 29th rule, *g-hem-het*, at unit 54. A het-word takes *het* (*dat* at the head of a sentence), a plural takes *ze*, and a de-word takes *hij*/*hem*. The brief says that Flemish speech and the Belgian standard use *zij*/*ze* for feminine nouns (-ing, -heid, -tie, -schap). The drills keep to masculine de-words, het-words and plurals, so each has one right answer. | 2, 6 |
| D48 | Four conversations, into `scenarios.a2.js`, drafted and read as phase 4b's were (written for the course, read whole), open from the start like the ten (D22): *s-huisbaas* (43, life), *s-garage* (52, life), *s-klacht* (54, life), *s-overleg* (51, work). | 3, 7, 9 |
| D49–D50 | Phrases, examples, Flemish forms, explanations, open tasks and texts for units 35–56: plans 5b3 and 5b4. The 29 rules' open tasks are 5b4's. | — |
| D51 | No tier rule; tiers stay unpopulated through A2. | — |
| D52 | `AHEAD_BUDGET` rises at each A2 Merge that teaches, to the count it measures, pinned both ways; no sentence changes; the kit's Check refuses any new row that borrows ahead. `UNEXPLAINED_BUDGET` is back at 0 since 5b1 and this plan does not move it. `HOLLOW_BUDGET` stays 3 and may not rise. | 8 |
| D53 | Four plans in phase 4's order, each one session with its drafting lane, on its own branch `phase-5b1`…`phase-5b4`, merged into `phase-5b`, released once into `main` by the maintainer. Reader models: Opus for every kind but examples, phrases and Flemish forms. Who rules is asked again at each plan (D61). | set-up, 6, 7 |
| D54–D56 | The learner's check on the release PR's preview; the units still owed their text (`TEXTLESS_BUDGET`, 22, which this plan does not move); the A1 texts' own glosses (5b1). | — |
| D57–D60 | Plan 5b1's own: who ruled and answered its gate; the path title from the units' levels; the pace check past 1,580 items. D61 and D62 ask the first two again for this plan. | — |
| D61 | Question 1, who rules on disputed rows (recommended: the run controller, so one session): « As recommended ». The run controller rules on the maintainer's behalf; the plan runs as one session (`one-session.md`), with its drafting lane. | set-up, 6, 7 |
| D62 | Question 2, who answers gate 11 (recommended: the run controller, as D58): « Run controller ». No `PROBLEM:` line means « nothing »; otherwise a Sonnet subagent confirms each line by hand (`tools/learner-pass/README.md`, « Reading a fault »), and every confirmed fault is fixed in the run, not only filed. | 11 |
| D63 | Question 3, the reference row (A: the word-order group's first row changes in place; B: a fifth row is added under it; recommended: A): « A ». The first row becomes `S('Ik ga morgen met de trein naar Brussel.', { fr: 'sujet - verbe - temps - manière - lieu', en: 'subject - verb - time - manner - place' })`; the group stays four rows. | 5 |
| D64 | Question 4, the long numbers (A: the spelling guard learns to read a number written in one word; B: the rule's drills keep to the numbers OpenTaal lists and the years live in the explanation only; recommended: A): « A ». `test/lib/spelling.js` gains `numeral(t)`, and `known` accepts a form it reads. The sequence guard is not changed: a drill of *g-jaartal* holds one number, its gap. | 1, 6 |
| D65 | Question 5, the panel's seven register points left « for the maintainer to confirm » (A: judged in the drafted rules, on the reading page, after the run; B: confirmed now, before drafting; recommended: A): « A ». The briefs go to the drafters as the panel wrote them; the readers on Opus dispute a row that states one of the seven wrongly; a point the maintainer rejects after the run is fixed through its row. | 6, 11 |

The seven register points (D65), as the panel's notes list them: *Ik had graag* / *ik wou graag* and *ge zoudt
beter* (g-zou); *niet moeten* and *moogt* (g-mag-niet); *waar dat hij woont* (g-indirecte-vraag); *groter als* /
*dan* (g-vergrotend); *binnen een week* (g-geleden); *ge* with *u* as its reflexive (g-wederkerend); *pijn aan de
knie* (g-mijn-hand).

Measured for D64, on a throwaway copy of `2742045` (`spelling.open(repo, NL).known`): today's guard refuses
*negentienhonderdnegentig*, *negentienhonderdvierentachtig*, *achthonderdvijfenzestig* (the panel's own example),
*driehonderdtwintig*, *achttienhonderddertig*, *negenhonderdnegenennegentig* and *honderdeen*, and knows
*tweehonderdvijftig*, *twaalfhonderd*, *vijftienhonderd*, *negentienhonderd*, *tweeduizend*, *tienduizend*,
*honderdduizend*, *vijfhonderdduizend*, *duizend*, *miljoen*, *vijfentwintig* and *tweeëntwintig*: OpenTaal lists
the common ones and not the rest.

## How far to trust this plan

**What was proved.** Tasks 1 to 11 were applied from this text, in plan order, by Sonnet agents who wrote none of it,
in five segments (tasks 1 to 3; 4 and 5; 6 and 8; 7 and 9; 10 and 11), on a throwaway clone of `2742045`. The clone's
branch `phase-5b` sits at `55ea176`, a stand-in for the commit that will carry this plan. The commits, in order: task 1
`34c4ad0`, task 2 `739ff3b`, task 3 `2f139cc`, task 4 `2f589ba`, task 5 `0404592`, task 8 `7eb701f`, task 9 `cebadca`,
task 10 `4de18b1`. Tasks 6 and 7 commit nothing: their drafts live in the run's workspace. Gate 11 found nothing, so it
commits nothing. No commit carries a trailer. After the last commit, `git diff 2742045 HEAD --stat -- src/content` names
`grammar.a2.js`, `scenarios.a2.js` and one row of `reference.js` (D63), nothing else: A1's rules and conversations are
byte for byte what they were.

Each red the tasks name was seen before its green, on the chain: task 1 (9 `FAIL` lines, `19487 contrôles, 9 ÉCHEC(S)`),
task 2 (`909 contrôles, 3 ÉCHEC(S)` and `1 ÉCHEC(S)` on its two mutations), task 3 (`941 contrôles` with 3, 1, 5 and 2
`ÉCHEC(S)`), task 4 (`963 contrôles, 14 ÉCHEC(S)`), task 5 (three `FAIL` lines, `19525 contrôles, 3 ÉCHEC(S)`), task 8
(`AHEAD_BUDGET` pinned both ways, each `19768 contrôles, 1 ÉCHEC(S)`), task 9 (`1125 checks, 12 FAILED`, then
`965 contrôles, 4 ÉCHEC(S)`), task 10 (`24 checks, 1 FAILED` on the mutated tool).

The lines measured on that chain:
- The kit's suite, `node test/tools/fanout.js .`: `873 contrôles, KIT CONFORME` after task 1, then 909 (task 2), 941
  (task 3), 963 (tasks 4, 5 and 8) and 965 (task 9). The writers' proofs printed 912, 950, 972 and 974: the count
  follows how an implementer writes the tests, so the tasks give it by rule (`<k2>`, `<k3>`, `<k4>`, `<k0 + 2>`).
- `node test/content.js .`: 19487, 19506 and 19520 after tasks 1 to 3, 19520 after task 4, 19525 after task 5, 19768
  after task 8 and 19898 after task 9, each `CONTENU CONFORME`.
- Task 8: `ok grammar-a2 9 taken, 0 dropped`, `ok grammar.a2.js 9 rules in 7 units`, a second Merge byte for byte the
  same; `CONTENU — 1804 éléments`; `AHEAD_BUDGET` 152 (one drill makes *gevonden* a taught form, and two older sentences
  join the count: the step's « above 150 » case ran as written); `362 checks, ENGINE OK`; `1102 checks, SCREENS OK`;
  `34402 contrôles, LANGUE CONFORME`; `pace` at `12 vérifications, AUCUN PROBLÈME` (`groot`) and, plain, at
  `10 vérifications, AUCUN PROBLÈME`.
- Task 9: `ok scenarios-a2 4 taken, 0 dropped`, `ok scenarios.a2.js 4 scenarios`, a second Merge the same;
  `1125 checks, SCREENS OK`; smoke `scenarios 14, steps 95` and `listen clips 47`; `journey` at 2936 checks;
  `34618 contrôles, LANGUE CONFORME`.
- Task 10, in Edge: `RULES 31 (36 chips on the leerpad; the course lists 31 rules on 36 unit cards)`, 31 `RULE` lines,
  each ending ` ok`, `EVERY RULE SHEET OPENS`; 14 `CONVERSATION` blocks and 32 passes, each `finished after`;
  `A2 with rules 7 A2 closed 7`; `24 checks, LEARNER PASS TOOLS OK`; `node test/hooks.js .` `ALL CHECKS PASSED`.
- Task 10's suite-length step, its three branches. With stand-in notes of 3,231 s and 3,290 s, `<L>` is 55: no edit.
  On a scratch worktree, never merged, with made-up notes: 112 minutes gives the step's four `FAIL` lines and
  `4 CHECK(S) FAILED`, then `ALL CHECKS PASSED` at a wait of 130; 125 minutes, and a missing note, each give
  `needs ruling`.
- Gate 11's Show, once, in Edge: exit 0 in 630 s, no `PROBLEM:` and no `fail ` line, the four closing lines, 14
  `CONVERSATION` blocks, `RULES 31 (`, the reading page at `9 rows: 9 taken, 0 dropped` and `4 rows: 4 taken, 0 dropped`,
  `séquence 152 / 1518` with `(budget 152)`, `19898 contrôles, CONTENU CONFORME`. The answer was « nothing ». The pull
  request's body was written and searched for a local path and an attribution line (none); `gh` was never run.
- Check refused, exit 1, the two bad rows the Formats quote, with the line as written: a wrong register label (task 6)
  and a « vous » to the learner (task 7). After task 8's Merge it also refused a conversation that writes *hetzelfde*
  bare: the case task 7's Format names, in Check's own words, which the Format does not quote.

The whole suite, `sh test/run-all.sh`, ran eight times in a queue, one at a time, each on a fresh clone at a task's
commit: tasks 1, 2, 3, 4, 5, 8, 9 and the chain's tip (task 10's commit). Each ended `TOUTE LA SUITE EST PASSÉE`,
exit 0: 3,231 s, 3,290 s, 3,069 s, 2,721 s, 2,708 s, 2,790 s, 2,848 s and 2,722 s. The first three ran beside the
replay's own runs. The queue took each length as the tasks do, from `stat -c %Y` of the verifier's script and of its
output. With the real lengths of tasks 8 and 9, task 10's `<L>` is 48: the same branch as the stand-in's 55, no edit.
These 45 to 55 minutes are about half the 99 that `test/hooks.js` pins from plan 5b1's run; why was not looked into, so
they are no measure of the run's suite.

How the fan-outs were stood in for. No batch controller ran, so none sent a drafter, and no Opus reader read a row.
Task 6: nine of the 29 rules, in seven batches. The replay wrote two from the Format alone, before reading any other row
(`g-wederkerend`, `g-te-infinitief`: eight refusals at the first Check, each one the Format tells); the other seven
are the rows this plan's writers drafted by hand to prove their parts, with the replacement lines their checker gave.
Three of those replacement lines failed this plan's own guards and were rewritten. Task 7: the four conversations, one
written by the replay from the Format alone (`s-overleg`: one refusal, which the Format tells) and three hand rows.
Every `review.json` is a stand-in `keep`. So the replay proves the factories, the guards, the two Merges, the budgets'
mechanics and the page on nine rules and four conversations (1,804 items, 31 rules, 14 conversations). It does not
prove what drafters will write for 29 rules.

After the replay, an Opus self-review read the whole plan against the design, the plan-run kit and the kit's code. Of
its 23 findings, 21 changed the text and two are left to the maintainer (calls 14 and 15). None of its edits was
replayed.
One alters what a role runs: tasks 8, 9 and 10 now each say that the task controller writes the `suite length` note,
in the words plan 5b1's tasks used in its run. The others are wording, placeholders with one meaning each, and
`Promises: none` in tasks 1 to 5, whose old lines would each have been filed as a ticket. After the last edit a script
compared « The run file's lines » with the closing lines of tasks 6, 7 and 11 (equal, byte for byte) and « Run order »
with the task headings.

**What was not.**
- **Twenty of the 29 rules were never drafted.** Their sheets at 390 px, the 51 `RULE` lines, the real reading list of
  33 rows and the seven register points in drafted rules (D65) are the run's. Three of the seven points sit in the
  replay's rows (`g-vergrotend`, `g-wederkerend`, `g-mijn-hand`); no ruling touched one.
- **The readers and the batch controllers.** No reader read a row, so no dispute, no retry, no ruled row, no
  `retry.json` or `change.json`, no Check after a reader, and the reading page's `ruled` and `sampled` lines never
  printed anything but 0. The limit of six batch controllers at once was not exercised.
- **The run's own figures.** `AHEAD_BUDGET` (152 with nine rules), `lang.js`, `pace.js` and the item count hold for the
  replay's course; with 29 rules they are what the run's steps print, and the tasks quote them by rule (`1,795 + t`,
  `22 + g`). `UNEXPLAINED_BUDGET` 0 and `HOLLOW_BUDGET` 3 held with nine rules, not with 29.
- **The suite's length with 29 rules,** and the task controller's own `stat` line: the replay's notes were written by
  hand from the queue's log.
- **Paths no replay took.** A dropped row (`t` below 29). A batch the course refuses at merge time: tasks 8 and 9
  return `needs ruling`, the run controller rules, and the ruled change is made in the batch's `draft.json`; the
  self-review read in the kit's code that no other path exists, and nothing played it. Task 10's branch for an
  `AHEAD_BUDGET` below 150, and its `<L>` from 100 to 104. Gate 11's branches other than « every check holds »: a
  `PROBLEM:` line and « Reading a fault », the fix loop, the closing show, a file listed under `## build`. Task 4
  Step 1's measuring command, which no later step reads, was skipped by its segment.
- **`gh` and the remote.** Nothing was run on GitHub: no ticket, no push, no draft pull request; the clone has no
  remote.
- **A checkout with CRLF line ends.** The replay's clones are `core.autocrlf=input`, as the maintainer's clone is.

**Known limits, written into the tasks.**
- Check sees that a rule or a conversation is well formed, that its Dutch is taught by then, that no Dutch word of the
  course is written bare and that the register labels and digits agree. It does not see that a rule is true, that a
  drill is natural, or that one of the seven register points is stated as Flanders says it: the readers do, then the
  maintainer, who reads all 33 rows (D15, D65).
- For a conversation, Check refuses neither a *u* in a character's turn, nor a row that ends on a character's step, nor
  a `be` line whose register differs from its `nl` (call 11, confirmed on the code by the replay): the reader's.
- A number misspelt with a space (« negentien honderd negentig ») passes the spelling guard, which reads word by word:
  the Format says a year below 2000 is one word, and the reader checks it.
- Check's message for a bare Dutch word in a rule's `title` names a tag a title cannot hold (call 14); task 6's Format
  says which tag to use.
- Every 29, 51 and 1,824 holds when no rule is dropped; otherwise the figures are `t`, `22 + g` and `1,795 + t`. The
  four conversations are fixed (D48): a dropped one stops task 9.
- The kit's count of checks follows how the tests are written: the pass is `KIT CONFORME` and no `FAIL`.
- A suite of 120 minutes or more is the run controller's to rule, not task 10's (call 12).
- After this plan A2's rules have no open task and the 22 A2 units no text: both are plan 5b4's.

**What the checkers found, and what changed.** Every check was made by a reader who wrote none of what it read.
- **Before the replay, one Sonnet checker per part: 16 blocking findings and 79 minor, all fixed,** each fix re-proved
  on a fresh copy by its fixer and then read by a verifier (three sentences of task 6 came after its verifier's pass).
  Among the blocking ones: nothing pinned A1's `grammar.a1c.js` byte for byte once the factory writes it (task 2);
  Check let « hoe lang » through, which the content suite refuses at Merge (task 3, so task 4 refuses it in both
  Checks); the grammar Check refused neither a wrong register label nor digits that differ between French and
  English (task 4); task 6's Format left out three refusals Check prints, and
  its Reader focus said any number above 99 is one word, which is false from 2000; task 7's Format stated none of the
  file rules the kit enforces on a `draft.json`; the stand-in course's totals stood as expected lines (tasks 8 and 9);
  no baseline was saved before a Merge (task 9); a sentence written into `TESTING.md` was false (task 10). Then the
  eight patches were applied in order on one copy, where the content, kit, screens, engine, hooks and learner-pass
  suites passed.
- **The replay's fifteen findings (F1 to F15), none a design question; fourteen changed the plan.** Counts that were
  the writers' own or the 29-rule run's became rules (the kit's count, the items, `RULES 51`). Steps that could not be
  run as worded were mended: a `git checkout` of a file not yet committed, two anchors that named a line of the
  writer's own test section, a `git status` that named a file a step early, a pass line `check-files.js` does not
  print. Task 6's Format gained two things a drafter met before Check could: the examples a brief quotes often use
  forms the course does not teach, and where a rule's own point is a small word, that word is the gap. F8 is call 14.
- **The self-review's 23 findings: 21 changed the plan, two are calls 14 and 15.** Above.
- **Found beside the plan, not fixed by it.** On a checkout with CRLF line ends, `test/tools/fanout.js:2450`
  (plan 5b1's line) fails one case of the kit's suite; the fix is `\r?\n` in its pattern. No task here needs such a
  checkout, and CI is Linux.

## Set-up decisions

- **Branches.** This plan's own commit is on `phase-5b2-plan`, cut from `phase-5b` at `2742045` (plan 5b1's run,
  merged by the maintainer). The plan reaches `phase-5b` on the maintainer's word, before anything else: the set-up
  creates the run's branch `phase-5b2` from `phase-5b`'s tip, so that `Base:` is the plan's commit. The run works
  in the worktree `.claude\worktrees\phase-5b2` of the clone at `%USERPROFILE%\Desktop\Projects\Vlaams`
  (`run-notes.md`), pushes with `git push origin HEAD:phase-5b2`, and ends with a draft pull request from `phase-5b2`
  into `phase-5b`, never into `main`: the run prepares it, and creates it only on the maintainer's yes (gate 11). Plan 5b3's branch is cut from `phase-5b` once the maintainer has merged that
  pull request.
- **Mode: one session** (D53, D61): 11 tasks, two of them fan-out, one gate.
- **The run's sitting is launched with `run-controller.md`'s launch line at `Base:`,** `<branch>` = `phase-5b2`, so
  that the run's own pushes are allowed from its first task.
- **Who rules (D61).** The run controller, on the maintainer's behalf, logging each ruling in the ledger's Rulings:
  a row still disputed after its second reader, a code-lane fault. Wherever a brief or the kit says the maintainer
  rules a row or answers a gate, the run controller does (`one-session.md`'s « on their word » included). The
  reading list stays the maintainer's to read after the run (D15): all 33 rows.
- **The seven register points (D65).** A dispute over one of them is ruled like any other, and the run controller's
  final report lists every ruling that touched one, with the rule's id, so that the maintainer finds it on the
  reading page.
- **Gate 11 (D62).** Answered by the run controller; every fault the gate confirms is fixed in the run.
- **The two fan-outs draft side by side.** FAN grammar-a2 (21 batches) starts once task 4 is done, and so does FAN
  scenarios-a2 (4 batches); `one-session.md` keeps at most six batch controllers in flight across both.
- **Readers on Opus for both fan-outs** (D53): `grammar-a2` and `scenarios-a2`. Each row is read whole by its
  batch's reader, never by its drafter.
- **Tickets.** Two, filed on the maintainer's word: `{T-a2-rules}` « A2's rules and conversations: the grammar-a2
  and scenarios-a2 kinds, 29 rules and 4 conversations drafted and merged » and `{T-kit-guards}` « Guards before
  A2's rules are drafted: a number written in one word, a Dutch word the course's prose writes bare, « hoe lang »
  in two words, a rule's register label and its digits in both languages ». #12
  holds 100 sub-issues, GitHub's cap: each ticket has no parent, and its body's first line is `Part of #12`. Task
  11 carries no ticket.
- **No external data.** Neither A2 kind's Split, Check or Merge reads `.cache/`, and the suites that test the
  kit's sources build their own files: the set-up fetches nothing.
- **The learner pass** needs its package (`npm ci --ignore-scripts` in `tools/learner-pass/`) and Edge, which this
  desktop has.
- **The suite's length.** `sh test/run-all.sh` takes about a hundred minutes on this desktop, and `CLAUDE.md` says
  so in a sentence `test/hooks.js` pins. 29 rules and 4 conversations lengthen `test/journey.js` and `test/lang.js`.
  **The run measures it:** after the verifier's pass at tasks 8, 9 and 10, before anything else rewrites them, the
  task controller runs `stat -c %Y "<WS>/tmp/verify.sh" "<WS>/tmp/suite.txt"` and writes the difference in seconds
  as a ledger note `suite length task <N>: <s> s`; task 10 reads the notes of tasks 8 and 9 and rewrites the
  sentence only on a measured move (the replay's measures are in « How far to trust this plan »). After a cut-off,
  the next sitting starts only once `sh docs/agents/plan-runs/wait-suite.sh --running <WS>/tmp/suite.txt` says no
  suite runs.
- **The places that assume 22 rules or 10 conversations** (below), and « What is owed after this plan », go into
  the ledger as its first note, so that plans 5b3 and 5b4 find them.
- **The set-up writes D61–D65, the rulings above and any answer given after the plan as the ledger's first Rulings
  lines.**

## Global Constraints

Code:
- `const`, or `let` where it changes; never `var`; no optional chaining (`test/smoke.js`). Arrows for short helpers
  and callbacks, `function` declarations for longer named functions. Existing code is not converted.
- Comments and test messages match the file: French in `src/`'s comments, in `tools/content/kinds/` and
  `tools/content/lib/`'s comments and in `test/`'s French suites (`content.js`, `lang.js`, `smoke.js`,
  `fanout.js`); English in what the kit prints (Check's refusals, Merge's lines), in `test/screens.js`'s messages
  and in `docs/agents/`.
- Every fix leaves a test that fails on the old code. A refactor's check is the suite staying green; a task says
  which of its steps are refactors. Tasks 2 and 3 each hold one, the factory, with A1's file byte for byte; task 3
  also moves `vouvoie`, and task 4 `hoeLang`, into `test/lib/text.js`.
- A new source file goes in `build.sh`'s `SRC` and in `test/smoke.js`'s file list. This plan adds two:
  `src/content/grammar.a2.js` (task 2) and `src/content/scenarios.a2.js` (task 3), each where its task says.
- The committed `index.html` and `artifact.html` are the local-only build: a build step runs `sh build.sh` with no
  `SUPABASE_URL` and no `SUPABASE_ANON_KEY` in the shell, and its last line starts `built (local only)`. With the
  keys, the page gains the vendored client and differs by more than the task's change: never commit that build.

Interface text and stored data:
- Interface text lives in `src/core/fr.js` and `src/core/en.js`, under the same keys; `test/lang.js` fails on a
  missing key or a mixed screen. The French says « tu », in the interface and in a conversation's French prose
  (`test/content.js`'s tutoiement guard).
- No storage key and no stored field is added, renamed or written. `scenariosDone` is read as it is: four more
  conversations add nothing to it until the learner plays one.
- Item ids are pinned in `test/data/ids.tsv`; a rule's id is its item's id and never changes once merged.

Content and its tables:
- From task 2 on, `src/content/grammar.a2.js` is written by the `grammar-a2` kind's Merge, and from task 3 on,
  `src/content/scenarios.a2.js` by the `scenarios-a2` kind's: no hand edit. Tasks 2 and 3 create them empty, as
  their kind's `write([])` writes them (a Merge needs rows: with no draft it refuses, `unsettled, no draft`). The other tables and files Merges write keep their rule (`CLAUDE.md`).
- No task changes `lexicon.a1.js`, `lexicon.a1b.js`, `lexicon.a1c.js`, `lexicon.a2.js`, `grammar.js`,
  `grammar.a1c.js`, `scenarios.js`, `scenarios.a1c.js` or `phrases.a1c.js` (D44). The two refactors leave
  `grammar.a1c.js` and `scenarios.a1c.js` byte for byte as they are.
- A rule's Dutch (its example and its drills) uses only forms the course teaches by the rule's unit, the drill's
  gap apart; a new row never borrows ahead (D52). A conversation has no sequence filter (D22); its words fit its
  unit.
- Every token is a form OpenTaal knows, a number written in one word that task 1's reader reads, or a form
  `test/data/flemish.tsv` lists with a reason.
- Every row is written for the course: nothing is quoted from a grammar, a textbook or a website. The Dutch is
  Flemish and the Belgian standard, never the Netherlands'.
- No tier is assigned (D51). No way to open a locked unit early is added. None of the grammar D46 leaves out as B1
  is taught, in a rule's explanation or in its drills.

Behaviour:
- `NL.srs.compose()` alone decides what a session contains; no task touches it, the scheduler, a reset, `resetAt`,
  `base`, `ENGINE_EPOCH` or sync. No task is `engine`.
- Progress is reported as counts, never percentages (ADR 0002).

Budgets and the build:
- `test/content.js`'s pinned budgets move only as a task says, with the measured number and the cause in a
  comment: `AHEAD_BUDGET` at task 8 only, to the count it measures (D52). `HOLLOW_BUDGET` stays 3,
  `UNEXPLAINED_BUDGET` 0, `TEXTLESS_BUDGET` 22. No other budget moves.
- After changing anything under `src/`, run `sh build.sh` and commit `index.html` and `artifact.html` with it.
- `sh test/run-all.sh` takes about a hundred minutes: run it in the background, into a file, and wait with
  `docs/agents/plan-runs/wait-suite.sh`; never two suites at once.

Public repository:
- No personal data in a tracked file; the person is « the maintainer ». Content personalises through `{naam}`,
  `{stad}` and `{bedrijf}`.
- No attribution line anywhere: a commit message is the task's subject (and `Refs #<ticket>`, `run-notes.md`) with
  no trailer, and the draft pull request's body carries no attribution line either (the maintainer's rule). The run pushes
  `phase-5b2` only: nothing is pushed to `phase-5b` or `main`, and no pull request goes into `main`.

## Review Focus

1. **A1's rules and conversations moved by A2's kinds.**
   - Condition: the two factory refactors; a Merge of `grammar-a2` or of `scenarios-a2`; a second Merge of the same
     rows; a row of `grammar-a2` whose id `grammar.js` or `grammar.a1c.js` already writes; a conversation of
     `scenarios-a2` whose id the course already has.
   - Expected: `grammar.a1c.js` and `scenarios.a1c.js` keep their bytes; Split of `grammar` and of `scenarios` cuts
     nothing; the second Merge changes nothing; the reused id is refused, naming the file that holds it: a rule's
     by Split, Check and Merge, a conversation's by Split and Merge.
   - Test: tasks 2 and 3 (`test/tools/fanout.js`); tasks 8 and 9 (the Merges' measured lines).
2. **A number written in one word.**
   - Condition: a year or a large number in a drill or an explanation (*negentienhonderdvierentachtig*,
     *achthonderdvijfenzestig*); a wrong one (*tweeentwintig* without its diaeresis, *eenhonderd*,
     *tweeduizendvijfentwintig* in one word, *negentiennegentig*).
   - Expected: the guard reads the first and refuses the second, so that a drafter's slip is refused in its batch.
   - Test: task 1 (`test/content.js`, the list both ways).
3. **A learner who has played the ten conversations, the day the four land.**
   - Condition: `scenariosDone` holds the ten; the frontier is at unit 34, so units 43, 51, 52 and 54 are locked.
   - Expected: praten lists the four under their tracks, open (D22); the home suggestion proposes one of them;
     `scenariosDone` is unchanged until one is played; no record changes.
   - Test: task 9 (the case its brief names, on the merged course).
4. **A rule of a locked unit.**
   - Condition: a learner at unit 34 or 35 opens the path; units 36 to 56 are locked.
   - Expected: each A2 unit's card shows its rules' chips, and a chip opens its sheet, as an A1 unit's does; no
     drill of a rule enters a session before its unit opens, which `compose()` already decides and no task changes.
   - Test: task 10 (`tools/learner-pass/rules.js`, every rule sheet, 51 when no rule is dropped, and `test/tools/learner-pass.js`); `test/engine.js`
     « LE SEUIL », unchanged.
5. **A Dutch word the course's older prose writes bare.**
   - Condition: a drill or a reply that is right but for a word that French or English prose already writes
     unmarked (*service*, *sprint*, *correct*, *urgent*, *restaurant*); a drill or a line that asks « Hoe lang … »
     in two words.
   - Expected: Check refuses the row in its batch, naming the word and the first field that writes it bare; nothing
     reaches `test/lang.js` 6d.4 at Merge. « hoe lang » is refused in its batch too (the course writes *hoelang*,
     #128), not by `test/content.js` at Merge. So is a word of `QUOTE_OK` (`test/lib/quoted.js`) that a row would
     make Dutch of the course (*merk*, *kroket*, *jam*…), which `test/lang.js` 6d.3 refuses at Merge.
   - Test: task 4 (`test/tools/fanout.js`, one case per kind and per guard).

## Run order

```
1. The spelling guard reads a number written in one word — mechanical — {T-kit-guards} — waits none
2. The grammar factory, and A2's rules in the kind grammar-a2; an empty grammar.a2.js — mechanical — {T-a2-rules} — waits 1
3. The scenarios factory, and A2's conversations in the kind scenarios-a2; an empty scenarios.a2.js — mechanical — {T-a2-rules} — waits 2
4. Both Checks refuse a Dutch word that older prose writes bare, and « hoe lang » in two words — mechanical — {T-kit-guards} — waits 3
5. The reference row: time, manner, place — mechanical — {T-a2-rules} — waits none
6. FAN grammar-a2 — fan-out — {T-a2-rules} — waits 1, 2, 4
7. FAN scenarios-a2 — fan-out — {T-a2-rules} — waits 3, 4
8. Merge grammar-a2, and AHEAD_BUDGET pinned — mechanical — {T-a2-rules} — waits 5, 6
9. Merge scenarios-a2 — mechanical — {T-a2-rules} — waits 7, 8
10. The learner pass over 51 rules and 14 conversations; the docs — mechanical — {T-a2-rules} — waits 9
11. GATE: the learner pass in Edge, the reading page, the budgets — gate — none — waits 1, 2, 3, 4, 5, 8, 9, 10
```

The code lane runs 1 to 5 in plan order, then holds at 8 until FAN grammar-a2 is `done`, and at 9 until FAN
scenarios-a2 is `done`. Both fan-outs start once task 4 is done and draft beside task 5, which touches nothing
their Splits cut or their Checks read (`src/content/reference.js`, `test/content.js`'s reference checks). Tasks 2
and 3 both edit `build.sh`, `test/smoke.js` and `test/tools/fanout.js`: 3 waits for 2 so that no two tasks hold
the same lines.

## Places that assume 22 rules or 10 conversations

Read on `2742045`; each line re-read by the task that owns it.

| Place | What breaks | Fixed by |
|---|---|---|
| `tools/content/kinds/grammar.js` `RULES`, its file name, header, throw text | the kind is A1's only | task 2 (the factory; A1's kind unchanged) |
| `tools/content/kinds/scenarios.js` `CONVERSATIONS`, its file name, header, `level: 'A1'` | the kind is A1's only | task 3 |
| `build.sh` `SRC`, `test/smoke.js` file list | lack `grammar.a2.js` and `scenarios.a2.js` | tasks 2, 3 |
| `test/tools/fanout.js` fixtures `beforeA2`, `beforeGrammar`, `beforeWords` | break once `grammar.a2.js` is filled: a fixture that empties `lexicon.a2.js` and leaves the rules throws at load; once `scenarios.a2.js` is, a conversation's words change what the grammar cases refuse | task 2 (the fixtures blank `grammar.a2.js`); task 9 (`beforeA2` and the `grammar-a2` section blank `scenarios.a2.js`) |
| the pins task 9 writes: `test/screens.js`'s case « LES CONVERSATIONS D’A2 » (`ten.length === 10` beside the four), `test/tools/fanout.js`'s two `RAW.scenarios.length` of 10 | assume A1's ten beside A2's four | written by task 9; a later plan that adds a conversation moves them |
| `test/tools/fanout.js`, the list of emptied files | lacks the two files | tasks 2, 3 |
| `test/content.js` `AHEAD_BUDGET` | may move at Merge grammar-a2 | task 8 (D52); 5b3 |
| `test/content.js` `UNEXPLAINED_BUDGET`, `HOLLOW_BUDGET`, `TEXTLESS_BUDGET` | must not move | task 8 measures |
| the counts of items in `test/engine.js`, `test/pace.js`, `test/screens.js`, `test/smoke.js`, `test/tools/fanout.js`, `test/tools/learner-pass.js` | 29 more items | task 8 measures each and fixes those that move |
| `test/smoke.js`'s scenario count, `test/journey.js`, `test/lang.js` | four more conversations | task 9 measures |
| `tools/learner-pass/rules.js`, `corners.js` | follow the course | task 10 proves |
| `tools/content/kinds/open.js` `RULES` (the rules' open tasks) | units 1–34 | 5b4 |
| `tools/content/kinds/phrases.js`, `flemish.js`, `texts.js` | as plan 5b1's table says | 5b3, 5b4 |

**What is owed after this plan.** Explanations: nothing, since a rule's own `rule` and `explain` are its
explanation and a conversation is not an item (task 8 measures `UNEXPLAINED_BUDGET` at 0). Open tasks for the 29
rules: 5b4's. Texts: `TEXTLESS_BUDGET` stays 22 until 5b4.

## How this plan keeps cost down

- **Check catches what the suite would.** The two Checks refuse most of what `test/content.js`, `test/lang.js` and
  `test/smoke.js` would refuse of a rule or a conversation, and the tasks close what was read as missing: task 1
  teaches the spelling guard the numbers the rules will write, task 2 adds the rule that must drill a given form
  (`gaps`), task 3 the tutoiement and the register label of a conversation, and task 4 the word older prose writes
  bare, « hoe lang » in two words and, for a rule, the register label and the digits its French and English must
  share, so a bad row fails in its batch, where its drafter fixes it, not at Merge, a
  full suite later.
- **Real data before drafting** (D19): the two A2 kinds were prototyped on a copy of `2742045` before any brief was
  written. Split cut 21 batches and 29 rows for `grammar-a2` and 4 batches of one row for `scenarios-a2`; the page
  built and `test/smoke.js` passed with the two empty files; the prototype's numeral reader read its 22 forms and
  refused its 16 (task 1's test keeps 21 and 12); the spelling guard knows every key word of the four situations.
- **The two fan-outs draft side by side**, while the code lane runs task 5.
- **Merge is scripted**: Merge, build, the named suites, the counts that move. No design in it.
- **The expected size**: 8 code-lane tasks (1 to 5, 8, 9, 10), 2 fan-outs (21 batches of rules, 4 of
  conversations), 1 gate. Plan 4b, the same work for 13 rules and 4 conversations, cost 49.4M weighted over 15.1
  hours of sittings (D53); this plan drafts 29 rules, so more is expected, an estimate, not a measure. In time, the
  code lane's suites, one per code task, take about thirteen hours at a hundred minutes each.
- **The measure after task 3**, as `run-controller.md` « Measuring » says. Above it, the run controller tells the
  maintainer the figures (a push notification) and carries on: the maintainer said on 2026-10-19 that token cost
  is not a reason to stop.

## The run file's lines

(Word for word the closing lines of tasks 6, 7 and 11.)

```
Mode: one session
Fan-out: task 6 — kind grammar-a2 — after 1, 2, 4 — Split: node tools/content/split.js . "<WS>/drafts/grammar-a2" — Check: node tools/content/check.js "<WS>/drafts/grammar-a2/<batch>" — merged by task 8 — reader model: opus
Fan-out: task 7 — kind scenarios-a2 — after 3, 4 — Split: node tools/content/split.js . "<WS>/drafts/scenarios-a2" — Check: node tools/content/check.js "<WS>/drafts/scenarios-a2/<batch>" — merged by task 9 — reader model: opus
Gate: task 11 — after 1, 2, 3, 4, 5, 8, 9, 10 — show: export LEARNER_PASS_CHANNEL=msedge; echo "## build"; sh build.sh 2>&1; git status --short -- index.html artifact.html 2>&1; echo "## days"; node tools/learner-pass/days.js . 2>&1; echo "## corners"; node tools/learner-pass/corners.js . 2>&1; echo "## sweep"; node tools/learner-pass/sweep.js . 2>&1; echo "## rules"; node tools/learner-pass/rules.js . 2>&1; echo "## reading"; node tools/content/reading.js . "<WS>" 2>&1; echo "## budgets"; node test/content.js . 2>&1 | grep -E "^CONTENU |^  (exercices|explications|séquence|textes) |contrôles|FAIL|CRASH" — ask: « Does `## build` of <WS>/tmp/gate-11.md hold one `built (local only) …` line and nothing under it? Is there a `PROBLEM:` line in `## days`, `## corners`, `## sweep` or `## rules`, or a line starting `fail ` under `## reading`? Does `## days` end with `THE STUDY DAYS PLAY THROUGH`, `## corners` with `LISTENING, CONVERSATION AND CHALLENGE PLAY THROUGH`, `## sweep` with `EVERY TAP DOES SOMETHING` and `## rules` with `EVERY RULE SHEET OPENS`? Does `## corners` hold 14 `CONVERSATION <id>` blocks, with as many `  pass ` lines as `  finished after` lines, and does `## rules` open with `RULES <r> (<c> chips on the leerpad; the course lists <r> rules on <c> unit cards)` and hold <r> `  RULE <id>` lines, each ending ` ok`? Under `## reading` (up to `## budgets`), are two kinds listed, `## grammar-a2` with a count line `<n> rows: <t> taken, <d> dropped.` and `## scenarios-a2` with one, each followed by `Listed: <k> ruled, <w> read whole, 0 sampled of 0 others.` where `<k>` + `<w>` = `<t>`, and does each match that kind's rows in the ledger (the Batches table: `<n>` the sum of their `Rows`, `<t>` the sum of their `Kept`, `<d>` = `<n>` − `<t>`; 29 and 4 rows when nothing is dropped, so 33 rows read whole or ruled, none sampled)? Does `## budgets` hold a `CONTENU` line that ends `<1795 + g> éléments`, `exercices       <e> construits, 0 échec(s), 3 échelon(s) de secours`, `explications    0 / <1795 + g> …` ending `(budget 0)`, `séquence        <A> / 1518 …` ending `(budget <A>)`, `textes          34 / 56 unités, 2958 mots, 5 mots hors cours au plus chacun`, no `FAIL:` line, and end with a line `<v> contrôles, CONTENU CONFORME`, where `g` is the `taken` of `## grammar-a2`'s count line (29 when nothing is dropped), `r` is 22 + `g` (51 when nothing is dropped) and `A` the number after `const AHEAD_BUDGET =` in `test/content.js` (the figure task 8 wrote there), `1518` being the count the course has had since plan 5b1, which no rule changes? » The run controller answers it, on the maintainer's behalf (D62), as « Then » says. — answer to: Rulings
Learner pass: gate 11 plays the branch's last commit. If a closing task or a gate fix changes src/ after the gate's show, run that show again into <WS>/tmp/gate-11-closing.md before the final report, answer it as the gate's ask says, and give the maintainer both paths.
```

The Show is an `sh` line: the run controller runs it from a `.sh` file, as `run-notes.md` says for anything beyond a
plain command.

## Calls made while writing, for the maintainer

1. **One factory per kind, two kinds each (tasks 2, 3).** D44 says A2's rules and conversations go to A2's own
   files; plan 5b1 made `words-a2` beside `words` from one factory, and this plan does the same: `grammar-a2`
   beside `grammar`, `scenarios-a2` beside `scenarios`. A1's kinds keep their names, their rows and their files,
   byte for byte, and a test holds each file's bytes. Each factory takes the list of the files whose ids are
   shipped (`fixed`), so that an A2 row that reuses one is refused naming its file. The alternative was a copy of
   each kind's module.
2. **The long-number test is its own task (task 1).** The hand-off put it in the grammar kind's task. It changes
   `test/lib/spelling.js`, which every kind's Check reads, and a reviewer can refuse it without refusing the kind.
3. **The sequence guard is not taught numerals (D64, task 6).** It has no unit for *vijfentwintig*, *tachtig* or
   *tweehonderd*: each is « never taught » unless it is the drill's gap. So a drill of *g-jaartal* carries one
   number, its gap, and a year from 2000 is drilled only when its second word is taught (*tweeduizend twintig*).
   Teaching the guard to build numerals would move a budget: not this plan's.
4. **`gaps` on *g-deze-die* (task 2).** D46: the words the rules need are « taught by their rules' gaps ». *ons*,
   *duizend*, *miljoen* and *men* are words since plan 5b1 (measured: their first units are 6, 47, 47 and 55).
   *hetzelfde* is in no lexicon, so *g-deze-die*'s entry names it and Check refuses the rule's row unless a drill
   has it as its gap. Without `gaps`, nothing would hold a drafter to drill it.
5. **A guard the hand-off did not name (task 4).** `test/lang.js` 6d.4 fails when a word the course now holds as
   Dutch is written bare in older French or English prose. The words, examples, phrases and open Checks refuse
   such a word in its batch; the grammar and scenarios Checks did not. Measured on `2742045`: 182 such words, 65 of
   them forms the spelling guard knows (*service*, *sprint*, *correct*, *urgent*, *restaurant*…), which A2's
   situations invite. Three more guards of the suite were found missing while the briefs were written and checked:
   the conversations' Check refused neither a vouvoiement nor a wrong register label (task 3 adds both), and
   neither Check refused « hoe lang » in two words (task 4 adds it to both). Task 4's writer found a fourth: a row
   that makes Dutch of the course one of the eight `QUOTE_OK` words the spelling guard knows (*aanraden*,
   *bijgevoegd*, *jam*, *kroket*, *merk*, *plattegrond*, *vrachtwagen*, *zeldzaam*) fails `test/lang.js` 6d.3
   after Merge (measured with *merk*: `34330 contrôles, 2 ÉCHEC(S)`), so both Checks refuse it too. Task 4's checker
   found two more for a rule's row, each measured (merged, `node test/content.js .` ends
   `19544 contrôles, 1 ÉCHEC(S)`): a wrong register label on a sentence that says *u*, and digits or `{tokens}`
   that differ between the French and the English of `title`, `rule` or `explain`. Task 4 adds both to the grammar
   Check, with the conversations' own texts.
6. ***g-hem-het*'s brief (task 2).** D47 gave the rule and the panel wrote no brief for it: its `teach` line was
   written for this plan, from D47's words.
7. **The four conversations' places and situations (task 3).** D48 gave one line each; each was written out as
   plan 4b's were (the place, who speaks, what the learner must do, the order of the turns, the unit's words, the
   register).
8. **The sheet's limits stay (task 6).** A2's briefs are longer than a sheet holds (`explain` 876 signs, `rule` 70):
   the drafter keeps the rule, the contrast with French and the Flemish point, in that order, and leaves the rest
   to the drills.
9. **Nothing is owed an explanation (task 8).** A rule carries its own, and a conversation is not an item: no
   `explanations` fan-out in this plan, unlike 5b1.
10. **The learner pass's task (task 10)** proves that the two tools follow the course to 51 rules and 14
    conversations, and carries the docs; it changes a tool only on a red test.
11. **What the conversations' Check leaves to the reader (task 7).** Check refuses neither a conversation in the
    wrong register (D48 fixes it for two of the four: *s-huisbaas* says *u*, *s-overleg* never does) nor steps
    that do not alternate or do not end on the learner's. A guard was costed (a `register` on each entry of
    `CONVERSATIONS`, about ten lines in the factory, two tests) and left out: each of the four is read whole by a
    reader on Opus, whose Reader focus names both, and then by the maintainer (D15). Measured: a merged
    conversation of either shape fails no suite and stays playable.
12. **The suite's length (task 10).** `test/hooks.js` already pins 99 minutes with a wait of 110, so plan 5b1's
    rule could not be reused. Task 10's rule, with L the longer of the notes of tasks 8 and 9: up to 99 minutes no
    edit; from 100 to 119 the wait becomes the next ten at least L + 10, and `CLAUDE.md`'s sentence changes only
    from 105; at 120 or more the run controller rules (a growth to pin, or a fault to diagnose first).
13. **The pull request waits for the maintainer's yes (gate 11).** In plan 5b1's run the draft pull request was
    opened only after the maintainer answered « Yes » to the run's question, though that plan's text read as a
    standing yes. This plan writes what happened: the run prepares the body and notifies, and runs
    `gh pr create --draft` only on the yes.
14. **A message of Check left as it is (task 4).** For a Dutch word written bare in a rule's `title`, Check's
    refusal says « put it in `<i class="nl">` or `<span class="ex">` », and a title can hold neither: a drafter
    who follows it draws a second refusal, then finds the tag in the Format, which names `<span class="nl">` for a
    title. The message is older code that task 2 moves into the factory; no task writes it and no test pins it.
    Left alone: correcting it is one branch on one line of `tools/content/lib/grammar.js` and one new test in task
    4, and A1's kind would print the new text too. The alternative is that correction, in task 4.
15. **A brief kept as the panel wrote it (task 2, D65).** `g-vergrotend`'s brief says « never *meer* + adjective »,
    which overstates (*meer ontspannen*, a participle used as an adjective). Not changed: the brief is the panel's,
    and the Format and the Reader focus keep « never » out of the row the learner reads. The alternative is to
    soften the brief, which is the maintainer's to say.

**Left out of this plan:** the 29 rules' open tasks, and everything else D49 and D50 name (5b3, 5b4); teaching the
sequence guard to read numerals (call 3); the grammar D46 leaves out as B1, and *g-mij-me*; any change to an A1
rule or conversation.

## The run

Each task's **The proof.** note names the throwaway copy its writer or fixer proved it on, as `$T/proofs/<copy>`
or `$T/checks/<copy>`: `$T` is the drafting session's scratch folder, outside the repository, and the copies
are not kept. The writers' and checkers' notes and patches the proofs cite stay outside the repository too.
Tasks 8 and 9 were proved with hand rows standing in for the run's own (seven rules, four conversations): where
a step gives a figure, it is a rule the run's rows satisfy, and a figure marked as the proof's is the stand-in's.

### Task 1: The spelling guard reads a number written in one word

Class: mechanical
Ticket: {T-kit-guards}
Promises: none
Why: D46 asks for a test, before the rules are drafted, that the guard accepts long numbers; D64 (A) chooses to teach the guard rather than keep the drills to the numbers OpenTaal lists. Today `known` refuses *negentienhonderdvierentachtig*, *achthonderdvijfenzestig* (the panel's own example) and five more, so a drafter's good year would be refused in its batch and, in the end, by the suite. The refusals that matter are the misspelt forms: the reader must not turn the guard into one that accepts a slip. It leaves: `test/lib/spelling.js` exports `numeral(t)`, which reads a Dutch number written in one word (1 to 999 000), and `S.known(t)` accepts a form it reads; `test/content.js` tests the guard both ways, on 21 forms it must read and 12 it must refuse, and fails on today's guard; `TESTING.md` says it; the sequence guard and `src/` are untouched.

Files:
- Modify: `test/lib/spelling.js`: the header's list of exports (after the `S.flemishOf` line); a block of constants and `numeral`, before `function readFlemish(file) {`; `known` inside `open`; `module.exports`.
- Test: `test/content.js`: section 1, after the `console.log('  orthographe …` line that ends `S.flemish.size + ' flamandes assumées');`.
- Modify: `TESTING.md`: the `content.js` row.

Interfaces:
- Consumes: `spelling.open(root, NL).known` as `test/content.js` section 1 already uses it; OpenTaal's list (`S.forms`).
- Produces: `spelling.numeral(t) -> boolean`, exported, pure, on a lower-cased token. `S.known(t)` is `forms.has(t) || names.has(t) || numeral(t) || …` (the rest unchanged). Task 6's Check reaches it through `known`; nothing else changes.

Notes:
- **The grammar** (what the prototype `numeral.js` read, with one fix found by measuring: *eenduizend* was read, and is not Dutch):
  - under 100: `een`…`negen`, `tien`…`negentien`, a ten (`twintig`…`negentig`), or a unit joined to a ten by `en`, by `ën` after `twee` and `drie`;
  - under 10 000: `[N]honderd[M]`: N nothing, `twee`…`negen`, `elf`…`negentien`, or a joined number (*vijfentwintighonderd*); M nothing or a number under 100 (bare `een` allowed: *honderdeen*). N is never `een`, `tien` or a bare ten (*eenhonderd*, *tienhonderd*, *twintighonderd* are refused);
  - thousands: `duizend`, or `K duizend` with K either `[twee…negen]honderd[M]` or one number under 100 **other than bare `een`**, and nothing after `duizend` (a space follows it: *tweeduizendvijfentwintig* is refused); no K above 999.
  - `miljoen` is not read; OpenTaal lists it.
- **Write it as regular expressions built from named strings** (`NUM_TENS`, `NUM_TEEN`, `NUM_SMALL`, `NUM_JOIN`, `NUM_UNDER100`, `NUM_HEAD`, then two anchored `RegExp`s); `numeral = t => ONE.test(t) || THOUSANDS.test(t)`. No optional chaining, `const`. Comments in French, like the file.
- **Not moved (measured on the copy).** (1) The sequence guard: `test/lib/sequence.js` is not edited; `firstUnits` still has no unit for *vijfentwintig*, *tachtig*, *tweehonderd* (D64: a drill of *g-jaartal* holds one number, its gap). (2) The course: `node test/content.js .` prints the same `orthographe     11869 formes vérifiées contre 409487, 0 inconnue(s), 12 flamandes assumées` before and after, and the « exception qui ne sert plus » check passes, so `flemish.tsv` loses no use. (3) `tools/content/tatoeba.js` uses `named` and `tokens` only; it is not run.
- **Measured on the reader** (counted on the copy, with an independent generator that writes every number of the grammar from 1 to 999 000 by the spelling rules, 10 098 forms): 10 098 read, 0 missed; of those OpenTaal lists 193, and the reader reads all 193 (the reader removes nothing from `known`). Every one-letter edit (delete, insert, substitute, over `a-z` and `ë`) of the 10 098 forms was tried: 0 is read that is not itself one of the 10 098. The generator is a throwaway in the proof; the implementer does not repeat it.
- The test uses `S.known`, not `numeral` alone, for both lists: the 12 refused forms are all refused by today's `known`, so each is a real regression guard on the reader (a reader that accepts one makes it red), and the 21 forms to read are red today for 8 of them (the 13 others are in OpenTaal and stay green, as a floor).
- **The proof.** The copy: `$T/proofs/fix1-numeral` (base `8acb3a4` = `2742045`'s archive; one commit on it, `9a45c97`). Ran: `node test/content.js .` red then green; `node test/hooks.js .` (34 s, `ALL CHECKS PASSED`); `node test/tools/fanout.js .` (169 s, see the step). Quoted lines come from those runs. The throwaway measurements (prototype `$T/numeral.js`, the generator `gen.js`, `m2.js`) are not in the repo.

- [ ] **Step 1: Write the test, and see it red.** In `test/content.js`, after the `orthographe` `console.log`, add two arrays and the checks. `NUM_READ` (21): `negentienhonderdnegentig`, `negentienhonderdvierentachtig`, `achthonderdvijfenzestig`, `driehonderdtwintig`, `achttienhonderddertig`, `negenhonderdnegenennegentig`, `honderdeen`, `tweehonderdvijftig`, `twaalfhonderd`, `vijftienhonderd`, `tweeduizend`, `tienduizend`, `honderdduizend`, `vijfhonderdduizend`, `duizend`, `vijfentwintig`, `tweeëntwintig`, `drieëndertig`, `vijfentwintighonderd`, `tweehonderdvijftigduizend`, `vijfentwintigduizend`. `NUM_REFUSED` (12): `tweeduizendvijfentwintig`, `duizendnegenhonderd`, `tweeentwintig`, `vierëntwintig`, `eenhonderd`, `tienhonderd`, `twintighonderd`, `negentiennegentig`, `elfhonderdduizend`, `eenduizend`, `honderdhonderd`, `negentienhonderdnegentigen`. Assertions, in the file's French:
  - `ok(typeof spelling.numeral === 'function', 'test/lib/spelling.js n’exporte pas numeral : un nombre écrit en un mot n’y est pas lu')`;
  - for each of `NUM_READ`: `ok(S.known(t), '« ' + t + ' » est un nombre écrit en un mot : l’orthographe doit le connaître')`;
  - for each of `NUM_REFUSED`: `ok(!S.known(t), '« ' + t + ' » n’est pas un nombre bien écrit : l’orthographe ne doit pas le connaître')`;
  - `ok(S.known('miljoen'), '« miljoen » est listé par OpenTaal : le lecteur de nombres ne le lui retire pas')`.
  Run `node test/content.js .`. **Red, as measured:** 9 `FAIL` lines and last line `19487 contrôles, 9 ÉCHEC(S)`: the first is `  FAIL: test/lib/spelling.js n’exporte pas numeral : un nombre écrit en un mot n’y est pas lu`, then eight `  FAIL: « <form> » est un nombre écrit en un mot : l’orthographe doit le connaître` for the seven forms of the panel's list (*negentienhonderdnegentig*, *negentienhonderdvierentachtig*, *achthonderdvijfenzestig*, *driehonderdtwintig*, *achttienhonderddertig*, *negenhonderdnegenennegentig*, *honderdeen*) and for *tweehonderdvijftigduizend*. No refused form fails: they are the floor.
- [ ] **Step 2: Write `numeral`.** In `test/lib/spelling.js`: the constants and `numeral` from the Notes, placed before `function readFlemish(file) {`, with a French comment saying what OpenTaal lists and what the reader refuses; add `numeral(t)` to the header's list after `S.flemishOf(t)`; add `numeral(t) ||` to `known` after `names.has(t) ||`; export `numeral` (`module.exports = { tokens, stem, named, numeral, readFlemish, open };`).
- [ ] **Step 3: See it green.** `node test/content.js .` prints no `FAIL` line, its `orthographe` line is `  orthographe     11869 formes vérifiées contre 409487, 0 inconnue(s), 12 flamandes assumées` and its last line is `19487 contrôles, CONTENU CONFORME`. If the `orthographe` line moves, stop: the reader read a form of the course that OpenTaal refused.
- [ ] **Step 4: Run the suites that load the guard.** `node test/tools/fanout.js .` (about three minutes: 169 s measured, with `hooks.js` and other jobs running beside it; background, into a file): last line `873 contrôles, KIT CONFORME`. `node test/hooks.js .`: last line `ALL CHECKS PASSED`. `node test/lang.js .` also requires the guard; it calls `tokens`, `named` and `open`, none of which changed in behaviour: the verifier's full suite runs it, not this step.
- [ ] **Step 5: `TESTING.md`.** In the `content.js` row, right after `L'orthographe contre 410 000 formes néerlandaises, `, insert `qu'elle lise un nombre écrit en un seul mot (`numeral`, `test/lib/spelling.js` : de 1 à 999 000, des formes lues et des formes refusées ; le garde de séquence ne le lit pas : il ne connaît un nombre que si une unité l'écrit ou si c'est le trou de l'exercice), `, so that the row stays one list (« …, qu'elle lise …, que chaque exercice promis … »). Background, not part of the inserted text: checked against `sequence.firstUnits` (`test/lib/sequence.js`): a form is known when a word or a phrase of a unit writes it, or when it is the gap of a drill of a rule the unit lists.
- [ ] **Step 6: Commit.** `git add test/content.js test/lib/spelling.js TESTING.md` and commit with the message `test(kit): the spelling guard reads a number written in one word, and refuses a misspelt one; numeral(t) in test/lib/spelling.js, tested both ways (#{T-kit-guards})`, and nothing else.

Done when: step 3 and step 4's lines are as quoted, `git diff --stat` of the commit names `test/content.js`, `test/lib/spelling.js` and `TESTING.md` and nothing else (no file under `src/`, no `index.html`, `build.sh` unchanged: no build is needed), and the sequence guard's file is not in the diff.

### Task 2: The grammar factory, and A2's rules in the kind grammar-a2; an empty grammar.a2.js

Class: mechanical
Ticket: {T-a2-rules}
Promises: none
Why: D44 and D46 put A2's rules through the same kit as A1's, which means a second kind, not a copy of `grammar.js`'s 350 lines. D47 fixes the 29 rules and their instructions (`teach`). `g-deze-die` drills `hetzelfde`, which no lexicon teaches, so the kind needs `gaps`: a drafter who leaves it out is refused in its batch, not by the suite. Before it exists, task 6 has nothing to Split. It leaves: `tools/content/lib/grammar.js` is the grammar factory, `kind({ rules, file, fixed, lexicon, head })`; `kinds/grammar.js` is a thin refactor of it that writes `src/content/grammar.a1c.js` byte for byte as before; the new kind `grammar-a2` carries A2's 29 rules (21 units), refuses a row whose id `grammar.js` or `grammar.a1c.js` already writes, naming the file, and honours `gaps` (`g-deze-die`: `hetzelfde`); `src/content/grammar.a2.js` ships empty (what the kind's `write([])` writes) and is loaded after `grammar.a1c.js`; `test/tools/fanout.js` tests all of it, each test seen red first.

Files:
- Create: `tools/content/lib/grammar.js` (the factory; everything `kinds/grammar.js` held except `RULES`, with the kind's constants threaded as a parameter `K`).
- Modify: `tools/content/kinds/grammar.js`: after the 13 `RULES`, everything becomes `module.exports = require('../lib/grammar').kind({ … })`. This is a refactor.
- Create: `tools/content/kinds/grammar-a2.js` (the block of Step 2, then `kind({ … })`).
- Create: `src/content/grammar.a2.js` (what the kind's `write([])` writes, which is `patterns([])`: no rule).
- Modify: `build.sh`: the `SRC` line `src/content/grammar.a1c.js`, and `test/smoke.js` line 15 (the same list): the entry goes after it, a new line in `build.sh`, on the same line in `test/smoke.js`.
- Modify: `index.html`, `artifact.html`: rebuilt, committed (committed build outputs).
- Test: `test/tools/fanout.js`: `beforeA2` (after the `lexicon.a2.js` write); a helper `emptyGrammarA2` before it; the emptied-files list that starts `[['lexicon.a1c.js', K.lexicon([])]` (`headOf` check); a new section `le genre grammar-a2` before `le genre phrases`.

Interfaces:
- Consumes: `kit.loadKind`, the kind contract of `lib/words.js` (`stamp, fields, tables, sourceOf, split, check, forMaintainer, readWhole, merge, write`), `test/lib/quoted.js` (`foreignQuotes`, `bareDutch`, `htmlTokens`), `kit.stamp`.
- Produces: `require('tools/content/lib/grammar').kind(o)` returns `{ stamp, fields, tables, sourceOf, split, check, forMaintainer, readWhole, merge, write, RULES, TILES, patterns }`, the exports `kinds/grammar.js` always had; `o.rules` is an array of `{ id, unit, n, teach[, gaps] }`, `o.file` the file Merge writes, `o.fixed` the files whose pattern ids are refused, `o.lexicon` the file the load loop's error cites, `o.head` the French header lines. The kind `grammar-a2` exports the same, with `RULES` of 29. Tasks 3, 4, 6, 8 rely on the refusal and Split texts quoted in Step 4.

Notes:
- **The factory takes the kind as a parameter, not as module state.** Every function that used a constant of `kinds/grammar.js` (`RULES`, the file name, the fixed files, the lexicon file, the header) now receives `K`. `kind(o)` closes over it; two kinds loaded in one process (the fan-out suite loads both) cannot collide.
- **`gaps` joins the stamp only for a kind whose rules name it** (`rules.some(r => r.gaps)`): `grammar`'s stamp stays `unit, n, teach`, and the stamp of a shipped row does not move (`g-niet-geen` is `7183ea6d` before and after). `grammar-a2`'s stamp is `unit, n, teach, gaps`.
- **The cost lever.** Check keeps every guard `grammar.js` had (spelling, tiles, sequence, quotes, bare Dutch, HTML tokens, English owed); the only new one is `gaps`. The aggregate budgets (`AHEAD_BUDGET`, `HOLLOW_BUDGET`, `UNEXPLAINED_BUDGET`) fire once rows are merged: task 8's. `smoke.js`, near line 511: every unit's grammar ids must resolve (the load loop).
- **The proof.** On `$T/proofs/fix2-gramfix` (base `2742045` plus task 1 applied with `git am -3`, then this task, commit `49fa791`): `node test/tools/fanout.js .` ends `912 contrôles, KIT CONFORME` (73 s); red with the one-space mutation of the Step 4 A1 test: `912 contrôles, 1 ÉCHEC(S)`, the line `FAIL: grammar écrit grammar.a1c.js à l'octet…` only; `sh build.sh` last line `built (local only) …`, and `git diff --stat -- index.html artifact.html` before the commit shows 20 lines added to each; `node test/content.js .` ends `19506 contrôles, CONTENU CONFORME` (measured with task 1 applied; on the plain base it is lower); `node test/smoke.js .` ends `ALL CHECKS PASSED` (4 min 13 s). The `gaps` and `fixed` reds are the three lines of Step 4, measured on the first copy.

- [ ] **Step 1: Write the factory, and make `kinds/grammar.js` call it (a refactor: no test can fail on the old code; the suite staying green is its check).**
  Move `kinds/grammar.js` to `lib/grammar.js` and thread `K`; keep the 13 `RULES` and a short French comment in `kinds/grammar.js`, then `module.exports = require('../lib/grammar').kind({ rules: RULES, file: 'grammar.a1c.js', fixed: ['grammar.js'], lexicon: 'lexicon.a1c.js', head: [ …the five header lines of `grammar.a1c.js`… ] })`. In the factory: `split` adds `gaps` to a row only when the rule has it; `check` adds, for each `g` of the rule's `gaps`, `'the rule must drill « ' + g + ' »: none of the ' + DRILLS + ' drills has it as its gap'` when no drill's `gap` equals `g` once normalised; `against` names `K.fixed`'s file in `rule <id> is already the id of a pattern of src/content/<file>: an id is fixed once shipped`; `patterns(K, rules)` prints `K.head`, the six fixed lines and the load loop whose error reads `<K.file> : la règle <id> veut l’unité « <unit> », que le cours n’a pas (<K.lexicon> se charge avant)`; `write` refuses with `<K.file> holds the rule <id>, and no taken row writes it: Merge rewrites the file whole`.
  Run `sh build.sh` and `node test/tools/fanout.js .`: the build's last line starts `built (local only)`, `git diff --stat -- index.html artifact.html` prints nothing, and the suite ends `KIT CONFORME`.

- [ ] **Step 2: Write `kinds/grammar-a2.js` with exactly this `RULES` block.**
  The block is the plan's rules, word for word; write it as the whole top of the file, under a French comment that says the kind is `grammar`'s brother, then the call below it.

```js
const RULES = [
  { id: 'g-deze-die', unit: 'woordjes', n: 35, gaps: ['hetzelfde'],
    teach: 'Demonstratives. Before a de-word or any plural, deze points to what is near and die to what is further away (deze stoel, die collega, deze schoenen); before a het-word in the singular, dit and dat (dit huis, dat probleem). An adjective after any of them takes -e, even before a het-word (dit grote huis). They often stand alone (Welke wil je? Deze. Die is te duur). Before zijn, dit and dat introduce anything, and the verb follows the noun (Dit is mijn collega; Dit zijn mijn kinderen), and dat stands for a whole idea (Dat klopt). Flemish speech picks up a person or thing just named with die at the head of the next sentence (Ken je mijn buurman? Die werkt ook bij {bedrijf}). Likewise dezelfde before a de-word, hetzelfde before a het-word (dezelfde fout, hetzelfde probleem). Contrast with French ce, cet, cette, ces: they follow French gender, not de or het, and need -ci or -la to say near or far, where Dutch builds it into the word.' },
  { id: 'g-scheidbaar-ge', unit: 'gaanworden', n: 36,
    teach: 'Separable verbs beyond the present. In the participle, ge- goes between the prefix and the verb, and the word stays whole: ophalen opgehaald, terugkomen teruggekomen, weggaan weggegaan, doorgaan doorgegaan, ophouden opgehouden (Ik heb de kinderen opgehaald; Hij is gisteren teruggekomen). Wherever the verb goes to the end, it joins up again: after a modal or gaan (Ik moet de kinderen ophalen) and in a clause with omdat, als or dat (omdat de vergadering niet doorgaat). The stress tells the two kinds apart: a separable prefix is stressed (OPhalen, TERUGkomen); an unstressed be-, ge-, her-, ont- or ver- never splits and takes no extra ge- (ontmoeten ontmoet, gebeuren gebeurd, veranderen veranderd, betalen betaald: Wat is er gebeurd?). Contrast with g-scheidbaar, where the main clause splits the verb, and with French, which has no verb that breaks apart: listen for the prefix at the end, and for ge- in the middle of the word. te in the middle (mee te nemen) is left to g-te-infinitief.' },
  { id: 'g-mijn-hand', unit: 'lichaam', n: 37,
    teach: 'With a verb whose object is the subject\'s own body part, Dutch puts a possessive where French puts the definite article, and adds no reflexive pronoun: Hij heeft zijn arm gebroken (il s\'est casse le bras); Ze poetst haar tanden (elle se brosse les dents); Open je mond (ouvre la bouche). For pain: Ik heb pijn aan mijn knie, or Mijn knie doet pijn (j\'ai mal au genou). Hij heeft zich de arm gebroken is wrong: French se + le does not carry over. Describing someone\'s looks uses hebben, as in French (Ze heeft blauwe ogen). de or het before a body part is also normal Dutch in some phrases, above all after op or aan when someone touches another person (Hij tikt me op de schouder), and in some pain phrases (pijn aan de knie): recognise them. The drills ask only for the possessive in the patterns above (a verb + one\'s own body part, pijn aan mijn ..., mijn ... doet pijn), so each keeps one right answer. Contrast with French se + le, la, les for one\'s own body, the habit to unlearn. Drills keep to course words: the unit\'s own arm, knie, mond, oog, schouder and been, hand, rug and tand from unit 11, gebroken (unit 34), pijn (unit 11), poetsen (unit 23); wassen is not taught.' },
  { id: 'g-verleden-zwak', unit: 'tijdstip', n: 38,
    teach: 'The simple past of regular verbs: the stem + -te or -de, plural -ten or -den (ik werkte, wij werkten; ik woonde, wij woonden). -te comes after a stem ending in t, k, f, s, ch or p, the consonants of \'t kofschip (werkte, maakte, fietste, stopte); -de after anything else (woonde, speelde, belde, wandelde, antwoordde). Judge from the infinitive, not from the written stem: a v or z there gives -de (leven leefde, verhuizen verhuisde). The same test chooses the -t or -d of the participle (gewerkt, gewoond). It says how things used to be and sets the scene, often with vroeger or toen (Vroeger woonde ik in Luik; tegenwoordig woon ik in {stad}), and written stories and the news are told in it. Flemish speech keeps the perfect for a single finished event (Gisteren heb ik gewerkt). Contrast with French: it does the work of the imparfait, and it is a spoken tense, unlike the passe simple; the passe compose stays the Dutch perfect.' },
  { id: 'g-geleden', unit: 'tijdstip', n: 38,
    teach: 'Placing an event by its distance from now. geleden follows the length of time, with a past tense (Ik ben twee jaar geleden verhuisd: il y a deux ans). over + a length points forward, with the present (Over een week begint mijn nieuwe job: dans une semaine); Flemings also say binnen een week. in een week means within a week (Ik heb het in een week gedaan: en une semaine), never dans. For something still going on, Dutch uses the present, with al + a length or sinds + a starting point (Ik woon hier al drie jaar; Ik woon hier sinds januari). Contrast with French: il y a comes before the length, geleden after it; dans tempts a French speaker into in; and j\'habite ici depuis trois ans is Ik woon hier al drie jaar, not Ik heb hier drie jaar gewoond, which says it is over.' },
  { id: 'g-vergrotend', unit: 'karakter', n: 39,
    teach: 'The comparative: adjective + -er, then dan (Mijn broer is grappiger dan ik; Zij is slimmer dan haar baas). Spelling follows the -e ending (dik dikker, groot groter). After an r the ending is -der (duur duurder, zwaar zwaarder, ver verder). Long adjectives take -er too (interessanter, sympathieker), never meer + adjective; meer goes before a noun (meer geduld). Four are irregular: goed beter, veel meer, weinig minder, and graag liever, the Dutch way to prefer (Ik drink liever thee: je prefere le the). Before a noun the -e of g-dehet comes on top (een slimmere collega, de oudere collega). For equals, even ... als or zo ... als (Hij is even oud als ik; Het is niet zo duur als vroeger). Speech often says groter als; write dan. Contrast with French plus ... que, which never changes the adjective, and with preferer, which learners translate word for word.' },
  { id: 'g-verleden-sterk', unit: 'praten', n: 40,
    teach: 'The commonest irregular verbs in the simple past, which Flemings use even in speech beside the perfect. The vowel changes, the singular has no ending and the plural adds -en: gaan ging gingen, komen kwam kwamen, zien zag, doen deed, zeggen zei zeiden, krijgen kreeg, nemen nam, geven gaf, vinden vond, blijven bleef, worden werd, begrijpen begreep. A small family ends in -cht: denken dacht, brengen bracht, kopen kocht, zoeken zocht; weten gives wist, vragen vroeg. Speech uses them most to report what was said and thought (Hij zei dat hij ziek was; Ik dacht dat de vergadering morgen was; Ik wist het niet; Hoe vond je het?) and to tell what happened next (Toen kwam de baas binnen). Learn each with its participle (gaan, ging, gegaan). Contrast with French il a dit, je pensais, je ne savais pas, two tenses where Dutch uses one past, and with the passe simple, which is only written.' },
  { id: 'g-indirecte-vraag', unit: 'praten', n: 40,
    teach: 'A question inside a sentence keeps its question word and sends the verb to the end, with no inversion: Waar is het station? becomes Weet u waar het station is?; Ik weet niet wat hij bedoelt; Ik begrijp niet waarom hij boos is. A yes/no question opens with of (Komt hij? becomes Ik weet niet of hij komt). It is also the polite way to ask anything (Kunt u me zeggen hoe laat het is?). Flemish speech often adds dat after the question word (Ik weet niet waar dat hij woont; of dat hij komt): recognise it, write the plain form. Contrast with French: savez-vous ou est la gare keeps the question order, and French si is of when it means whether (Ik weet niet of hij komt), never als, which is if only in a condition.' },
  { id: 'g-toen-als', unit: 'liefde', n: 41,
    teach: 'French quand is three Dutch words. toen is for one moment or one stretch in the past, with a past tense and the verb at the end (Toen ik klein was, woonden we in Luik; Toen we trouwden, waren we twintig). als is for the present, the future, or something that happened again and again, even in the past (Als ik moe ben, ga ik slapen; Als het regende, bleven we binnen). wanneer asks the question (Wanneer zijn jullie getrouwd?). After a toen or als clause, the main clause starts with its verb, as g-bijzin says. toen at the head of a main clause means then (alors), and the verb follows straight after it (Toen zijn we verhuisd). Contrast with French quand and lorsque, where the tense changes but the word does not: Als ik klein was, for toen, is the classic error of a French speaker. Drills avoid years, which g-jaartal teaches only at unit 47.' },
  { id: 'g-vast-voorzetsel', unit: 'liefde', n: 41,
    teach: 'Many verbs take a fixed preposition before their object, learnt with the verb, and it rarely matches French: wachten op (attendre, no preposition: Ik wacht op de bus), luisteren naar and kijken naar (ecouter, regarder), houden van (aimer: Ik hou van haar), verliefd zijn op (amoureux de), zorgen voor (s\'occuper de), praten over (parler de), denken aan (penser a), dromen van (rever de), letten op (faire attention a), lijken op (ressembler a: Ze lijkt op haar moeder). The preposition stays with its object (Ik denk vaak aan mijn familie); a person after it is hem, haar or mij (Ik denk aan hem); in a question it can come first (Op wie wacht je?). Contrast with French, where the verb often takes no preposition at all (attendre le bus, ecouter la musique) or a different one (parler de, ressembler a). g-er-voorzetsel (unit 51) builds on these pairs.' },
  { id: 'g-betrekkelijk', unit: 'dingen', n: 42,
    teach: 'A relative clause describes a noun with a whole clause, and its verb goes to the end. die follows a de-word or any plural, dat a het-word in the singular (de collega die naast mij zit; het plan dat we bespreken; de mensen die hier wonen). The same word serves as subject and object (de man die mij helpt; de man die ik help). waar is for a place (de plek waar ik werk), waarom follows reden (de reden waarom ik bel), and wat follows alles, iets and niets (alles wat ik weet). It is also how to talk around a missing word: een ding dat ..., iemand die .... Speech sometimes says het boek wat ik lees; write dat. Contrast with French qui and que, which choose by the noun\'s role in the clause, where Dutch chooses die or dat by the noun\'s article, whatever its role. A preposition before the relative (met wie, waarmee) stays out: B1.' },
  { id: 'g-zou', unit: 'huren', n: 43,
    teach: 'zou (plural zouden, Flemish ge zoudt) stays second and an infinitive goes to the end, to soften a request, a wish or a piece of advice: Zou u de loodgieter kunnen bellen?; Ik zou het appartement graag bezoeken; Dat zou leuk zijn. Flanders has two more polite forms, heard at every counter: Ik had graag, which means je voudrais and is not a past (Ik had graag een afspraak), and wou graag (Ik wou graag informatie over de studio). Advice runs je zou beter, Flemish ge zoudt beter + infinitive (Je zou beter eerst het contract lezen), where the north says kunt beter. Contrast with the French conditionnel (je voudrais, pourriez-vous, tu ferais mieux de), a single verb form, where Dutch builds it from zou + an infinitive at the end, like any second verb. The hypothetical (Als ik rijk was, zou ik ...) stays out: B1.' },
  { id: 'g-staan-liggen', unit: 'huren', n: 43,
    teach: 'Dutch says where a thing is through its position. staan is for something upright (De wasmachine staat in de kelder), liggen for something flat, and for where a place is (Het boek ligt op de tafel; Het appartement ligt op de derde verdieping), zitten for something inside, or stuck in, something else (De sleutel zit in mijn jas; Er zit een lek in het dak), hangen for something hanging (De lamp hangt boven de tafel). The same verbs follow er (Er staat een kast in de gang). staan also says what a text says (Dat staat in het huurcontract; Het staat in de mail). To put something somewhere: zetten for upright, leggen for flat (Zet de stoel in de gang; Leg de sleutel op de tafel). Contrast with French etre, il y a and mettre, which never say the position.' },
  { id: 'g-nadat-na', unit: 'verbinden', n: 44,
    teach: 'The same idea often comes in three kinds of word, each with its own word order. A conjunction sends the verb to the end (Nadat we gegeten hebben, gaan we wandelen); a preposition stands before a noun and changes nothing (Na het eten gaan we wandelen); an adverb takes first place like any other word, so the verb comes straight after it (Daarna gaan we wandelen). The sets: voordat / voor / daarvoor; nadat / na / daarna; terwijl / tijdens / ondertussen; hoewel / ondanks / toch (Hoewel het koud is, fiets ik; Ondanks het weer fiets ik; Het is koud, toch fiets ik); omdat / vanwege / daarom (Daarom blijf ik thuis, not Daarom ik blijf thuis). voor alone also works as a conjunction (voor ik vertrek). bovendien, anders and uiteindelijk invert like daarom; namelijk never comes first (Ik kom niet, ik ben namelijk ziek). The unit\'s other conjunctions (zodra, totdat, zolang, tenzij, alsof) send the verb to the end too. Contrast with French apres que / apres / apres ca and pendant que / pendant, which change no word order: Tijdens ik werk and Na we gegeten hebben come from there.' },
  { id: 'g-wederkerend', unit: 'gezond', n: 45,
    teach: 'Reflexive verbs. This rule extends g-hem-haar, which taught zich for hij, zij and ze, me for ik and je for jij; it does not restate them. It adds the rest of the set: wij ons, jullie je, u with u or zich (Voelt u zich beter?), and Flemish ge with u (Voelt ge u beter?): We maken ons zorgen; Voelen jullie je beter?; We herinneren ons zijn naam niet. Word order: in a question the pronoun follows the subject (Voel je je beter?); in a clause with omdat it comes before the verbs at the end (omdat we ons zorgen maken). In the perfect they take hebben, where French takes etre (We hebben ons zorgen gemaakt: nous nous sommes inquietes). The list is not the French one: opstaan, rusten, douchen, wandelen and trouwen are not reflexive (Ik sta op: je me leve), and doing something to each other is elkaar, not zich (We zien elkaar morgen). Contrast with French se, which goes before the verb, comes with every verb French makes reflexive, and always takes etre. Drills keep to verbs the course has taught: voelen (unit 11), bewegen and zorgen (unit 36), herinneren and excuseren (unit 40); never wassen or vergissen, which g-hem-haar\'s examples use but the course does not teach.' },
  { id: 'g-te-infinitief', unit: 'werkzoeken', n: 46,
    teach: 'Most verbs that take a second verb put te before it, and te + the infinitive go to the end of the clause, after the object: proberen, beginnen, vergeten, beloven, hopen, besluiten, durven (Ik probeer werk te vinden; Ik hoop snel van u te horen; Hij begon te lachen). A separable verb takes te in the middle, as it takes ge- (mee te nemen, op te bellen: Vergeet niet uw cv mee te nemen). hoeven, with niet or geen, takes te and means need not (U hoeft niet te bellen). The modals kunnen, moeten, willen, mogen and zullen, and gaan, take no te (g-twee-werkwoorden); neither does laten, a unit 14 word, whose uses g-laten teaches at unit 52. Flemings often add om after a verb (Ik heb geprobeerd om te bellen); both are right. Contrast with French essayer de, commencer a, oublier de: the preposition before the verb becomes te, and the infinitive moves to the end, after its object.' },
  { id: 'g-jaartal', unit: 'geld', n: 47,
    teach: 'Numbers above a hundred. honderd and duizend take no een (honderd euro, duizend euro), and a number is one word up to duizend, the units still before the tens (tweehonderdvijftig, achthonderdvijfenzestig); after duizend comes a space (tweeduizend vierhonderd). Between 1100 and 1999 speech counts in hundreds (twaalfhonderd euro), and so does a year before 2000: 1990 is negentienhonderdnegentig, said negentien negentig, never duizend negenhonderd. From 2000 on a year is a plain number (tweeduizend vijfentwintig). A price keeps euro in the singular and says no word for the comma (12,50 euro is twaalf euro vijftig); a full stop separates the thousands (1.500). Contrast with Belgian French mille neuf cent nonante and douze euros cinquante.' },
  { id: 'g-samenstelling', unit: 'geld', n: 47,
    teach: 'Compound nouns. The last part decides what the thing is and whether it takes de or het: de bankkaart (a kaart), het kasticket (a ticket), het wisselgeld (geld), het huurcontract (de huur + het contract), het fietspad (de fiets + het pad), de bankrekening (a rekening). The parts are written as one word, sometimes joined by -s- or -en- (het verkeerslicht, het woordenboek). Contrast with French, which puts the main noun first and links the parts with de or a (le contrat de location, la piste cyclable): Dutch reads the other way round, so the word that decides is the last one.' },
  { id: 'g-zullen', unit: 'project', n: 48,
    teach: 'Dutch states a plan in the present, with a time word (We leveren vrijdag op), or with gaan (We gaan morgen uitrollen). zullen + an infinitive at the end adds something more: a promise (Ik zal het nakijken), an estimate or a prediction (Het zal ongeveer drie dagen duren), an offer with Zal ik ...? (Zal ik de server herstarten?) and a proposal with Zullen we ...? (Zullen we morgen beginnen?). With wel it guesses (Dat zal wel lukken), and Dat zal wel, said flatly, is doubt. Contrast with the French futur: nous livrerons vendredi is usually the Dutch present, and translating every futur with zullen makes each plan sound like a promise or a guess.' },
  { id: 'g-om-te', unit: 'gemeente', n: 49,
    teach: 'To say what something is for, om opens the clause, te + the infinitive close it, and everything else stands between them (Ik kom om mijn identiteitskaart te vernieuwen; Wat heb ik nodig om een rijbewijs aan te vragen?). A separable verb takes te in the middle, as in g-te-infinitief (aan te vragen, in te vullen, in te schrijven: Ik heb een pen nodig om het formulier in te vullen). om ... te also follows an adjective after het is, or a noun (Het is moeilijk om een afspraak te krijgen; Ik heb geen tijd om te koken). Before a noun alone, French pour is voor (voor mijn werk). Contrast with French pour + infinitive, where the verb comes first and its object after it: pour remplir le formulaire is om het formulier in te vullen.' },
  { id: 'g-aan-het', unit: 'koken', n: 50,
    teach: 'zijn + aan het + an infinitive at the end says that something is going on right now (Ik ben aan het koken; Wat ben je aan het doen?). An object goes before aan het, not after (Ik ben de prei aan het snijden, not Ik ben aan het snijden de prei). Flemish speech also says it with staan, zitten or liggen + te + an infinitive, which adds the position of g-staan-liggen (Ik sta te koken; Hij zit te eten; De baby ligt te slapen), and with bezig zijn met (Ik ben bezig met het avondmaal). The plain present does the job too (Ik kook). Contrast with French etre en train de, which keeps the object after the verb (je suis en train de couper le poireau).' },
  { id: 'g-er-twee', unit: 'koken', n: 50,
    teach: 'When a number or an amount stands without its noun, Dutch adds er, which stands for the noun already named, where French says en: Hoeveel eieren heb je nodig? Ik heb er vier nodig (il m\'en faut quatre); Ik heb er geen meer (je n\'en ai plus); Neem er nog een. er comes after the conjugated verb, and the number stays where the noun would be. Dutch cannot leave er out (Ik heb er drie, not Ik heb drie). Contrast with French en, which works the same way but goes before the verb. Drills keep one er per sentence: Er zijn er drie, with two different er, stays out.' },
  { id: 'g-er-voorzetsel', unit: 'overleg', n: 51,
    teach: 'With a thing or an idea, a preposition does not take het or dat: it joins er, daar or waar (ermee, daarover, waarop), with met becoming mee and tot becoming toe. In a sentence the two parts often split, and the preposition goes to the end of the clause (Daar ben ik het niet mee eens; Waar gaat het over?; Daar heb ik niet aan gedacht). Kept together, they ask an opinion (Wat vind je ervan?; Ik ben het ermee eens). The verb\'s own preposition from g-vast-voorzetsel decides which one (wachten op: Ik wacht erop; denken aan: Ik denk eraan). With a person, the pronoun stays (Ik ben het met haar eens; Ik denk aan hem). Contrast with French y and en, which do the same job before the verb (j\'y pense: Ik denk eraan; qu\'en penses-tu: Wat vind je ervan), but never split.' },
  { id: 'g-mag-niet', unit: 'auto', n: 52,
    teach: 'Modals with niet. niet mogen forbids (Je mag hier niet parkeren; Je mag niet inhalen). To say something is not needed, the written form is niet hoeven te (Je hoeft niet te tanken), and Flemings mostly say niet moeten (Ge moet niet tanken). Without niet, mogen allows (Hier mag je 70 rijden) and moeten obliges (Je moet voorrang geven). Flemish gij says moogt (Moogt ge hier stoppen?): recognise it. Contrast with French: tu ne dois pas and il ne faut pas forbid, so they become mag niet, never moet niet; tu n\'es pas oblige becomes moet niet or hoeft niet te. A French speaker hears Ge moet niet as a ban, when it only says there is no need.' },
  { id: 'g-laten', unit: 'auto', n: 52,
    teach: 'laten + an infinitive at the end means having someone else do something, like French faire + infinitive: Ik laat mijn auto nakijken; We moeten de remmen laten herstellen. Like the modals, laten takes no te. The same verb means letting (Laat me even kijken), and gives fixed uses: Laat het me weten (tiens-moi au courant), Laat maar (laisse tomber), and Laten we ... for let\'s (Laten we hier parkeren). Contrast with French, which splits this into faire reparer and laisser, and which learners translate with doen: Dutch has one verb for both, never doen, and puts the infinitive at the end. The perfect with two infinitives (Ik heb mijn auto laten herstellen) stays out: B1.' },
  { id: 'g-overtreffend', unit: 'sport', n: 53,
    teach: 'The superlative is adjective + -st (snel snelst, groot grootst). Before a noun it takes de or het and the -e of g-dehet (de snelste renner, het grootste team, de beste speler); after a verb, or as an adverb, it is het + -st (Wie rijdt het snelst?; Deze trui vind ik het mooist). The irregular ones carry over from g-vergrotend: goed beter best, veel meer meest, weinig minder minst, graag liever liefst (Ik kijk het liefst naar de koers). Long adjectives take -st too (de interessantste); meest is for participles and a few long words, which the learner can leave aside. Contrast with French le plus + adjective and le meilleur, le mieux: Dutch adds an ending instead of a word, says de duurste, not de meest dure, and het snelst whatever the noun.' },
  { id: 'g-passief', unit: 'klachten', n: 54,
    teach: 'The passive says what happens to something without saying who does it. worden + participle is for what is being done, now or soon (Het pakje wordt morgen geleverd; De schade wordt door de verzekering betaald); zijn + participle is for what has been done (Mijn fiets is gestolen; De bestelling is nog niet geleverd). The doer, when there is one, comes with door. With a participle after it, wordt means is being, not becomes. werd is its past, to recognise (Het pakje werd gisteren geleverd), and Er is bij ons ingebroken is the fixed way to report a break-in. Speech often says ze instead (Ze hebben mijn fiets gestolen). Contrast with French: est vole matches the zijn passive, French often says on (on m\'a vole mon velo) where Dutch says Mijn fiets is gestolen, and French etre + participle does not tell being done from done (la maison est vendue: het huis wordt verkocht, or het huis is verkocht).' },
  { id: 'g-hem-het', unit: 'klachten', n: 54,
    teach: 'Hij, hem, het, ze for things: the pronoun follows the article. A de-word is hij as subject and hem as object (De printer? Hij werkt niet. Ik heb hem vorige week gekocht), never het; a het-word is het (Het toestel? Het werkt niet, ik breng het terug), and dat at the head of a sentence when it points (Dat werkt niet); a plural is ze (De schoenen? Ze zijn te klein, ik breng ze terug). Flemish speech and the Belgian standard also say zij/ze for a feminine noun (words in -ing, -heid, -tie, -schap): the explanation says so in one line, and the drills keep to masculine de-words, het-words and plurals, where every speaker agrees. Contrast with French, where il/elle and le/la follow the gender of the French noun: la voiture is elle, but de auto is hij; le livre is il, but het boek is het.' },
  { id: 'g-men-je', unit: 'afval', n: 55,
    teach: 'French on has no single Dutch word. When it includes the speaker, it is we (We moeten energie besparen: on doit economiser l\'energie). For anyone at all, it is je, ge in Flanders (Je moet het afval sorteren; Ge weet maar nooit). For the people out there, the authorities, it is ze (Ze halen het afval elke dinsdag op; Ze zeggen dat het gas duurder wordt). men belongs only in writing and formal notices (Men verwacht ...). A passive also does the work of on (Het afval wordt op dinsdag opgehaald, g-passief). Contrast with French, where on covers all four and always takes a singular verb, while we takes a plural (we gaan): translating on as men everywhere makes speech sound like an official letter.' }
];
module.exports = require('../lib/grammar').kind({
  rules: RULES,
  file: 'grammar.a2.js',
  fixed: ['grammar.js', 'grammar.a1c.js'],
  lexicon: 'lexicon.a2.js',
  head: [
    '/* Règles de grammaire des unités 35 à 55 (A2). Même forme que grammar.js.',
    '   Écrit par la fusion du genre grammar-a2 (tools/content/kinds/grammar-a2.js) depuis ses lignes prises :',
    '   une correction passe par ses lignes, jamais par ce fichier (CLAUDE.md). Les unités de',
    '   lexicon.a2.js gardent grammar: [] dans leur fichier ; la boucle en bas range chaque règle dans la',
    '   liste de son unité au chargement, et lève une erreur, avec l’id de la règle, quand l’unité manque. */'
  ]
});
```

  Check: `node -e "const r=require('./tools/content/kinds/grammar-a2').RULES;console.log(r.length,new Set(r.map(x=>x.unit)).size,r.filter(x=>x.gaps).length)"` prints `29 21 1`.

- [ ] **Step 3: Write the empty file and wire it.**
  Create `src/content/grammar.a2.js` with exactly the text the kind's `write([])` writes, which is `require('./tools/content/kinds/grammar-a2').patterns([]).map(l => l + '\n').join('')` (`write([])` itself cannot create the file: it reads the old one). In `build.sh`'s `SRC`, add `src/content/grammar.a2.js` after `src/content/grammar.a1c.js`; in `test/smoke.js`, add `'src/content/grammar.a2.js',` after `'src/content/grammar.a1c.js',` on the same line. Run `sh build.sh`: the last line starts `built (local only)`, and `git diff --stat -- index.html artifact.html` shows 20 lines added to each. A file not listed loads nothing, and nothing says so.

- [ ] **Step 4: Write the tests, and watch each fail.**
  In `test/tools/fanout.js` add the section `le genre grammar-a2` before `le genre phrases`: a copy `GA` of the repo with `emptyGrammarA2(GA)` run on it (so the real lexicon stays), `K` = the kind, `K1` = `grammar`, `CA = course(GA)`. It holds:
  - the wiring: `build.sh` and `smoke.js` list `grammar.a2.js` after `lexicon.a2.js` and `grammar.a1c.js`, before `index.js`;
  - **A1's file byte for byte**, placed in this section, just before the comment you write above its check of the 29 ids (`/* Les 29 règles : leurs ids dans l'ordre du plan, …`):
    ```js
    /* Le fichier livré à l'octet : les 13 règles du cours, relues puis réécrites par l'usine, redonnent grammar.a1c.js. */
    const CR = course(ROOT), shippedA1 = text(path.join(ROOT, 'src', 'content', 'grammar.a1c.js')).replace(/\r\n/g, '\n');
    const rowsA1 = K1.RULES.map(r => { const p = CR.RAW.patterns.find(x => x.id === r.id); return { rule: r, level: p.level, row: { title: p.title, rule: p.rule, nl: p.nl, fr: p.fr, en: p.en, explain: p.explain, drills: p.drills.map(d => ({ nl: d.nl, fr: d.fr, en: d.en, gap: d.gap })) } }; });
    ok(K1.patterns(rowsA1).map(l => l + '\n').join('') === shippedA1, 'grammar écrit grammar.a1c.js à l\'octet : les 13 règles livrées, réécrites, redonnent le fichier');
    ```
    The 13 shipped rules, rewritten by `K1.patterns`, give `grammar.a1c.js` exactly;
  - the 29 ids in order, 21 units, two per unit at most, units 35 to 55, only `g-deze-die` with `gaps`; the stamp of the `grammar` rule `g-niet-geen` pinned to `7183ea6d`;
  - Split of `grammar-a2` printing 21 lines (29 rows): `woordjes 1`, `gaanworden 1`, `lichaam 1`, `tijdstip 2`, `karakter 1`, `praten 2`, `liefde 2`, `dingen 1`, `huren 2`, `verbinden 1`, `gezond 1`, `werkzoeken 1`, `geld 2`, `project 1`, `gemeente 1`, `koken 2`, `overleg 1`, `auto 2`, `sport 1`, `klachten 2`, `afval 1`; Split of `grammar` printing nothing; the row of `g-deze-die` carrying `gaps: ['hetzelfde']` and the others no `gaps` key;
  - Check, with `GOOD` (`D = (nl, fr, en, gap) => ({ nl, fr, en, gap })`), which passes (`[]`): rule `fr` of at most 70 signs, `class="nl"` on each `<i>`, « het » quoted, `hetzelfde` the gap of a drill.
    ```js
    const GOOD = {
      id: 'g-deze-die',
      title: { fr: '<span class="nl">deze</span> et <span class="nl">die</span>', en: '<span class="nl">deze</span> and <span class="nl">die</span>' },
      rule: { fr: 'Proche : « deze » ; loin : « die » ; pour « het » : « dit », « dat ».', en: 'Near: “deze”; far: “die”; for “het”: “dit”, “dat”.' },
      nl: 'Deze stoel is te duur.', fr: 'Cette chaise est trop chère.', en: 'This chair is too expensive.',
      explain: {
        fr: 'Devant un mot en <i class="nl">de</i> ou un pluriel, <i class="nl">deze</i> montre ce qui est proche et <i class="nl">die</i> ce qui est loin : <span class="ex">Deze stoel is te duur</span>. Pour une chose, on dit <i class="nl">hetzelfde</i> devant un mot en <i class="nl">het</i>.',
        en: 'Before a <i class="nl">de</i>-word or a plural, <i class="nl">deze</i> points to what is near and <i class="nl">die</i> to what is far: <span class="ex">Deze stoel is te duur</span>. Before a <i class="nl">het</i>-word, say <i class="nl">hetzelfde</i>.'
      },
      drills: [D('Dit is hetzelfde huis.', 'C’est la même maison.', 'This is the same house.', 'hetzelfde'), D('Deze stoel is mooi.', 'Cette chaise est belle.', 'This chair is beautiful.', 'Deze'),
        D('Die tafel is te groot.', 'Cette table est trop grande.', 'That table is too big.', 'Die'), D('Deze mensen werken hier.', 'Ces gens travaillent ici.', 'These people work here.', 'Deze'),
        D('Die man is mijn collega.', 'Cet homme est mon collègue.', 'That man is my colleague.', 'Die')]
    };
    ```
    `K.check(Object.assign({}, GOOD, more), INA, ctxA)`, `INA` being the Split row of `g-deze-die`, refuses drill 1 replaced by `Dit is mijn huis.` / `C’est ma maison.` / `This is my house.` / gap `Dit` with exactly `the rule must drill « hetzelfde »: none of the 5 drills has it as its gap`; accepts drill 1 `Hetzelfde is mooi.` with gap `Hetzelfde`; and refuses drill 1 whose Dutch is `Dit is hetzelfde huis.` with gap `Dit` with exactly the two lines `drill 1 « Dit is hetzelfde huis. » uses forms the course never teaches: hetzelfde`, then `the rule must drill « hetzelfde »: none of the 5 drills has it as its gap`. `K1.check` of the same row under the id `g-niet-geen` gives no « must drill » line;
  - Split refusing a reused id: on a copy of `GA` whose `kinds/grammar-a2.js` has `id: 'g-deze-die', unit: 'woordjes'` rewritten, `split.js` exits 1 with the single line `fail grammar-a2 -: the kind's split threw: rule g-niet-geen is already the id of a pattern of src/content/grammar.a1c.js: an id is fixed once shipped` (id `g-niet-geen`); the same with `g-v2` gives `… rule g-v2 is already the id of a pattern of src/content/grammar.js: an id is fixed once shipped`; with the unit `zzz` it gives `… rule g-deze-die is listed on the unit « zzz », which is not a unit of the course`;
  - the load loop: the text `K.patterns([{ rule: { id: 'g-deze-die', unit }, row: GOOD, level: 'A2' }])` run as `new Function('NL', code)` on `NL = { content: { units, patterns: [] }, gloss: { pair: g => ({ fr: g.fr, en: g.en }) } }` throws, for `unit` `zzz` and `units` `[{ id: 'woordjes' }]`, `grammar.a2.js : la règle g-deze-die veut l’unité « zzz », que le cours n’a pas (lexicon.a2.js se charge avant)`; for `woordjes` and `[{ id: 'woordjes', grammar: [] }]` it leaves one pattern `g-deze-die`, level `A2`, and the unit's `grammar` `['g-deze-die']`;
  - Merge of one rule end to end: `write([])` gives `ok grammar.a2.js 0 rules in 0 units` and leaves the file as shipped; Split of `g-deze-die`, a draft of `GOOD` and a review `keep`, `check.js` code 0, Merge prints `ok grammar-a2 1 taken, 0 dropped`, `ok grammar.a2.js 1 rules in 1 units` (level `A2`, the unit's list, run again identical, a second Split without the rule); `write` of a taken row for another rule refuses with `grammar.a2.js holds the rule g-deze-die, and no taken row writes it: Merge rewrites the file whole`; the file is restored at the end, and the section prints a console line starting `  grammar-a2     29 règles, 21 unités ; l'usine de grammar à l'octet, …`.
  Then make `beforeA2` call a new `emptyGrammarA2(dir)` (the file `grammar.a2.js` written as `patterns([])`), and add `['grammar.a2.js', …patterns([])]` to the emptied-files list that starts `[['lexicon.a1c.js', K.lexicon([])]` (`headOf` check).
  Red: write the section before Step 1 and 3 and it crashes on the missing kind; with the `gaps` loop of `check` emptied and `fixed` cut to `['grammar.js']`, three lines fail (the `gaps : aucun exercice…` line, the `ne suffit pas` line, `Split refuse un id que grammar.a1c.js écrit déjà…`); and for the A1 test, change one space in the `explain` lines of `patterns` in `tools/content/lib/grammar.js` (`'    },'` after the `en` line becomes `'    }, '`): this line alone fails, ``FAIL: grammar écrit grammar.a1c.js à l'octet : les 13 règles livrées, réécrites, redonnent le fichier``, and the suite ends `<k2> contrôles, 1 ÉCHEC(S)`. Undo each change before the green run.
  Green: run `node test/tools/fanout.js .` (73 s on the proof's copy, with other jobs perhaps beside it; allow up to three minutes; in the background, into a file): `<k2> contrôles, KIT CONFORME`, `k2` being the 873 of task 1 plus the checks of the section you wrote (912 on the proof's, whose section is the writer's). Keep `k2`: task 3 and the tasks after it read it.

- [ ] **Step 5: Run the rest, and commit.**
  `sh build.sh` (last line starts `built (local only)`; `git status --short` lists only this task's files), `node test/content.js .` (ends `contrôles, CONTENU CONFORME`, no `ÉCHEC`), `node test/smoke.js .` (four to eleven minutes; ends `ALL CHECKS PASSED`). Then:
  `git add tools/content/lib/grammar.js tools/content/kinds/grammar.js tools/content/kinds/grammar-a2.js src/content/grammar.a2.js build.sh test/smoke.js test/tools/fanout.js index.html artifact.html`, and `git commit -m "feat(kit): the grammar factory, and A2's 29 rules in the kind grammar-a2, with an empty grammar.a2.js (#{T-a2-rules})"`.

Done when: the kind `grammar-a2` Splits 21 batches of 29 rows and `grammar` none; a row for `g-deze-die` without a drill whose gap is `hetzelfde` is refused with `the rule must drill « hetzelfde »: none of the 5 drills has it as its gap`; a row reusing an id of `grammar.js` or `grammar.a1c.js` is refused naming the file (`… is already the id of a pattern of src/content/<file>: an id is fixed once shipped`); `grammar.a1c.js` is written exactly as before (the byte-for-byte test is green); `fanout.js`, `smoke.js` and `content.js` are green and the commit exists.

### Task 3: The scenarios factory, and A2's conversations in the kind scenarios-a2; an empty scenarios.a2.js

Class: mechanical
Ticket: {T-a2-rules}
Promises: none
Why: D44 and D48 put A2's conversations through the kit A1's went through, which means a second kind, not a copy of a 270-line module. Task 7 drafts the four rows against this kind's Split and Check, and task 9 merges them. It leaves: `scenarios.a1c.js` is written byte for byte as before (a test holds it); `scenarios-a2` carries D48's four at level `A2`; Split and Merge refuse a reused id naming the file; Check refuses a vouvoiement and a wrong register label; `scenarios.a2.js` ships empty after `scenarios.a1c.js`.

Files:
- Create: `tools/content/lib/scenarios.js` (everything `kinds/scenarios.js` held except `CONVERSATIONS`, the kind's constants threaded as a parameter `K`); `tools/content/kinds/scenarios-a2.js`; `src/content/scenarios.a2.js` (what `scenarios([])` writes).
- Modify: `tools/content/kinds/scenarios.js` (after its four `CONVERSATIONS`, `module.exports = require('../lib/scenarios').kind({ … })`: a refactor); `build.sh` (`SRC`: `src/content/scenarios.a2.js` after `src/content/scenarios.a1c.js`); `test/smoke.js` (line 16, the same list); `test/lib/text.js` (gains `vouvoie(fr)`, moved out of `test/content.js`, which imports it: a refactor); `index.html`, `artifact.html` (rebuilt).
- Test: `test/tools/fanout.js`: a helper `emptyScenariosA2` before `beforeA2`; the A1 section `le genre scenarios` (its wiring regex, a call of the helper, two guard cases); the emptied-files list that starts `[['lexicon.a1c.js', K.lexicon([])]` (one entry); a new section `le genre scenarios-a2` before section 9, `l'outil de lecture`.

Interfaces:
- Consumes: `kit.loadKind`, the kind contract of `lib/words.js` and `lib/grammar.js`, `test/lib/text.js` (`oneLine`, `sig`, `quotes`, `strayQuotes`, `hasU`, `uTag`), `test/lib/quoted.js` (`foreignQuotes`, `bareDutch`, `htmlTokens`).
- Produces: `kind(o)` returns `{ stamp, fields, tables, sourceOf, split, check, forMaintainer, readWhole, merge, write, CONVERSATIONS, scenarios }`, the exports `kinds/scenarios.js` always had. `o.conversations`: `{ id, unit, n, track, place, situation }[]`; `o.file`: the file Merge writes whole; `o.level`: the level written on each scenario; `o.head`: its header lines; `o.fixed` (optional, default `[]`): the files of `src/content/` a refusal may name. `kinds/scenarios-a2.js` exports the same, `CONVERSATIONS` of 4. `test/lib/text.js` also exports `vouvoie(fr)`.

Notes:
- **The factory takes the kind as a parameter** (as task 2's does): `sourceOf`, `own`, `refuseRepeats`, `split`, `scenarios`, `write` receive `K`; `check` needs none and is shared.
- **`fixed`** (optional) lets a refusal name the file that holds the id. `scenarios-a2` gives `fixed: ['scenarios.js', 'scenarios.a1c.js']`, `scenarios` gives none and its refusal is unchanged (`fanout.js` pins its wording). The file is found by its `id: '…'` lines, as task 2's `fixed` does.
- **The cost lever: guards a merged conversation can trip.** `content.js` §6 `owed` (Check's `pair`, `line`); §6 tutoiement and register label (Step 4); `content.js` §3's tail refuses « hoe lang » in two words on every line of a content file (#128): Check does not refuse it yet; task 4 adds the refusal to both factories; `lang.js` §7 and `journey.js` §5, `smoke.js` « Scenario shape » (Check's structure rules); `lang.js` 6d.1-3 and 6d.7 (`foreignQuotes`, `strayQuotes`, `htmlTokens`); 6d.4 (`bareDutch` for the row's own Dutch and the course's; the words older prose writes bare are task 4's). No guard reads `unit` or `n`.
- **What holds A1's bytes.** Before this task nothing did: the A1 section's Merge test checks a few `indexOf` and the level, not the file. Step 3 adds one test that rebuilds the four conversations from the loaded course and compares the factory's text with the real file.
- **The fixture.** `scenarios.a2.js` filled gives the A1 section's copy a seventh conversation: Step 5 shows two older lines fail, and adds `emptyScenariosA2(SD)` there. It is not in `beforeA2`.
- **No load error.** A scenario has no unit (D22): the file has no load loop and throws nothing at load. `write` refuses a conversation the file holds that no taken row writes.
- **`HUIS`** is a test row for `s-huisbaas`; task 7 drafts the real four. **Suites not run:** `test/lang.js`, `test/journey.js`, `test/pace.js`: the page gains an empty IIFE and no conversation, item or text (`smoke.js` still prints `scenarios       10, steps 71`).
- **Real data (D19).** On the copy's course, `node tools/content/split.js . ws/drafts/scenarios-a2` prints `s-huisbaas 1`, `s-garage 1`, `s-klacht 1`, `s-overleg 1` (4 batches, 4 rows); `… ws/drafts/scenarios` prints nothing, code 0.
- **The proof.** Copy `$T/proofs/w3-conv`: base `2742045`, tasks 1 and 2 applied with `git am -3`, then this commit; its counts are the run's. Before: `node test/content.js .` `19506 contrôles, CONTENU CONFORME`, `node test/tools/fanout.js .` `912 contrôles, KIT CONFORME` (tasks 1 and 2 only). After: `19520 contrôles, CONTENU CONFORME` in 9 s (the 14 more: the `hoe lang` check runs once per line of the new 13-line file, and once on the empty piece after its last newline), `950 contrôles, KIT CONFORME` in 78 s, `node test/smoke.js .` `ALL CHECKS PASSED` in 255 s, `sh build.sh` last line `built (local only) …` and a second build unchanged. The writer's copy held task 2 before its fix: the counts `912` and `950` were re-measured by the part's checker on a copy holding tasks 1 and 2 as they now stand, and the patch applies there with `git am -3`. Every other line quoted was printed on the writer's copy.

- [ ] **Step 1: Write the factory, and make `kinds/scenarios.js` call it (a refactor: no test can fail on the old code; the suite staying green is its check).**
  Move `kinds/scenarios.js` to `lib/scenarios.js` (`require('./table')`) and thread `K`: `sourceOf` reads `K.conversations`; `own` reads `src/content/<K.file>`; `scenarios(K, list)` starts from `K.head` and writes `level: '<K.level>'`; `write` writes `K.file`, prints `ok <K.file> <n> scenarios` and refuses with `<K.file> holds the conversation <id>, and no taken row writes it: Merge rewrites the file whole`. `refuseRepeats` names a file only when `K.fixed` finds the id in one; with no `fixed` it is today's text. In `kinds/scenarios.js` keep the four `CONVERSATIONS`, a short French head comment, then `kind({ conversations: CONVERSATIONS, file: 'scenarios.a1c.js', level: 'A1', head: [ …the twelve header lines of scenarios.a1c.js, down to its line « const S = o => … » ] })`.
  Run `node test/tools/fanout.js .`: `<k2> contrôles, KIT CONFORME`, the count task 2 ended with.

- [ ] **Step 2: Write `kinds/scenarios-a2.js`, the empty file, the wiring.**
  The block is D48's four, exactly: the whole top of the file under a French comment saying the kind is `scenarios`' brother, then the call.

```js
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
```

  Create `src/content/scenarios.a2.js` from `require('./tools/content/kinds/scenarios-a2').scenarios([]).map(l => l + '\n').join('')`. Add `src/content/scenarios.a2.js` to `build.sh`'s `SRC` after `src/content/scenarios.a1c.js`, and `'src/content/scenarios.a2.js',` after `'src/content/scenarios.a1c.js',` in `test/smoke.js`. A file not listed loads nothing, and nothing says so. Run `sh build.sh`: last line `built (local only) index.html (…), artifact.html (…)`; each page grows by 15 lines.

- [ ] **Step 3: Write the tests, and watch them fail.**
  (a) Move `vouvoie` (the function in `test/content.js`'s tutoiement block, with its `EZ_OK`) word for word into `test/lib/text.js`, export it and list it in the header comment; import it in `test/content.js` and delete the local copy. A refactor: after Step 2, `node test/content.js .` prints `19520 contrôles, CONTENU CONFORME` (`19506` before the empty file).
  (b) In `test/tools/fanout.js`: the helper `emptyScenariosA2(dir)`, written as `emptyGrammarA2` is, from `scenarios-a2`'s `scenarios([])` into `scenarios.a2.js`, **not yet called** in the A1 section; the emptied-files list gains `['scenarios.a2.js', require(path.join(WD, 'tools', 'content', 'kinds', 'scenarios-a2')).scenarios([])]` after the `scenarios.a1c.js` entry; the A1 section's wiring regex becomes `/'src\/content\/scenarios\.js',\s*'src\/content\/scenarios\.a1c\.js',/` (message `… juste après scenarios.js`), because `scenarios.a2.js` now follows `scenarios.a1c.js`.
  (c) In the A1 section, after the case `une clé en trop dans une étape est refusée`, with `wrongS` (its own helper on `CAFE`) and `VOUS(w)` = `w + ': vouvoie the learner (« vous », « votre », « vos », « dites », « faites » or an imperative in -ez): the conversations say « tu » (#135)'`: blurb fr `Commandez et payez, du début à la fin. Six échanges.` → `[VOUS('blurb.fr')]`; outro fr `Vous avez commandé et payé. Sur une terrasse, la politesse tient en un mot.` → `[VOUS('outro.fr')]`; `steps[1].you.ask` fr `Commande un café et demandez ce qu’on conseille à manger.` → `[VOUS('steps[1].you.ask.fr')]`; the note of `steps[1].you.choices[1]` fr `Votre « alstublieft » ouvre toute commande.` → `[VOUS('steps[1].you.choices[1].note.fr')]`, and fr `« Alstublieft » (s’il vous plaît) ouvre toute commande.` (en `“Alstublieft” (please) opens any order.`) → `[]`. Then `steps[0].them` with nl and be `Goeiemiddag! Wat kunt u doen?`: fr `Bonjour ! Que peux-tu faire ?` and en `Good afternoon! What can you do? (formal)` → `steps[0].them.en: « Goeiemiddag! Wat kunt u doen? » says u and its English carries a register label: the label must be « (informal, Flemish u) »`; fr `Bonjour ! Que pouvez-vous faire ?` and en `… (informal, Flemish u)` → the same line ending `« (formal) »`; each fr with its matching label, and fr `pouvez-vous` with en `Good afternoon! What can you do?` (no label), → `[]`.
  (d) The section `le genre scenarios-a2`, on a copy (`copyKit(ROOT, GS)`, `emptyScenariosA2(GS)`), each assertion with a French message:
  - the byte test first: `K1.scenarios(K1.CONVERSATIONS.map(c => ({ c, row: rowOfS(C.RAW.scenarios.find(s => s.id === c.id)) }))).map(l => l + '\n').join('')` equals `text(src/content/scenarios.a1c.js)` with `\r\n` made `\n`; `rowOfS(s)` is `{ icon, title, place, blurb, outro, steps }`, a step of yours with `hint` and each choice's `reply` and `note` made `null` when `undefined`;
  - wiring: `SRC` has `scenarios.a2.js` one line after `scenarios.a1c.js` and before `index.js`; `test/smoke.js` has `'src/content/scenarios.a1c.js', 'src/content/scenarios.a2.js', 'src/content/index.js'` in that order;
  - `KA.CONVERSATIONS.map(c => [c.id, c.unit, c.n, c.track].join(' '))` is `['s-huisbaas huren 43 leven', 's-garage auto 52 leven', 's-klacht klachten 54 leven', 's-overleg overleg 51 werk']`; each has a one-line `place`, a one-line `situation` over 200 signs and a unit of the course with its `n`; none has the id of a scenario of the course;
  - the empty file changes nothing: `[CB.RAW.scenarios.length, K1.CONVERSATIONS.length]` is `[10, 4]`, all ten `A1`;
  - Split prints `['s-huisbaas 1', 's-garage 1', 's-klacht 1', 's-overleg 1']` (code 0); Split of `scenarios` prints `[]`; the input row of `s-overleg` is `{ id, stamp: kit.stamp(KA, KA.sourceOf(CB, 's-overleg'), CB.NL), copies: [], unit: 'overleg', n: 51, track: 'werk', setting, situation }`;
  - Check: `HUIS` (below) gives `[]`; with the blurb `Commandez et payez. Trois échanges.` / `Order and pay. Three exchanges.` it gives `[VOUS('blurb.fr')]`;
  - on a copy whose `kinds/scenarios-a2.js` has `id: 's-huisbaas'` replaced by `id: 's-cafe'`, Split prints `fail scenarios-a2 -: the kind's split threw: CONVERSATIONS id « s-cafe » is the id of the course's scenario « s-cafe » (Having a drink), written by src/content/scenarios.a1c.js: a conversation never repeats an existing scenario's id`, code 1; with `s-trein` the line ends `(The train to Brussels), written by src/content/scenarios.js: …` and no folder is written; with `id: 's-garage'` replaced by `id: 's-huisbaas'`: `… the kind's split threw: CONVERSATIONS names « s-huisbaas » twice`;
  - Merge end to end: `write([], ctx)` is `['ok scenarios.a2.js 0 scenarios']` and leaves the file as shipped; Split named `s-huisbaas` prints `s-huisbaas 1`; `HUIS` as `draft.json` with a `keep` review passes `check.js` (code 0); `merge.js` prints `['ok scenarios-a2 1 taken, 0 dropped', 'ok scenarios.a2.js 1 scenarios']`; the file holds `  S({\n    id: 's-huisbaas', track: 'leven', level: 'A2', icon: '\u{1F527}',` and no `unit:`; `scenarios.a1c.js` unchanged; reloaded course 11 conversations, `s-huisbaas` last, `A2`; Merge again byte for byte; `KA.write([], …)` throws `scenarios.a2.js holds the conversation s-huisbaas, and no taken row writes it: Merge rewrites the file whole`; then the file is put back empty.

```js
const p = (fr, en) => ({ fr, en });
const HUIS = {
  icon: '\u{1F527}', title: p('Le chauffage est en panne', 'The heating is broken'), place: p('{stad}, au téléphone, un soir de semaine', '{stad}, on the phone, a weekday evening'),
  blurb: p('Signaler une panne au propriétaire et convenir du jour de la réparation. Trois échanges.', 'Report a breakdown to the landlord and agree the day of the repair. Three exchanges.'),
  steps: [
    { them: { nl: 'Goedenavond, met de verhuurder. Wat kan ik voor u doen?', fr: 'Bonsoir, ici le propriétaire. Que puis-je faire pour vous ?', en: 'Good evening, this is the landlord. What can I do for you?', be: 'Goedenavond, met de verhuurder. Wat kan ik voor u doen?' } },
    { you: { ask: p('Dis ton nom et signale ce qui ne va pas.', 'Give your name and say what is wrong.'), choices: [
      { nl: 'Goedenavond, met {naam}. De verwarming werkt niet meer.', fr: 'Bonsoir, ici {naam}. Le chauffage ne marche plus.', en: 'Good evening, this is {naam}. The heating no longer works.', reply: null, note: null },
      { nl: 'Goedenavond, met {naam}. Er zit een lek in de badkamer.', fr: 'Bonsoir, ici {naam}. Il y a une fuite dans la salle de bains.', en: 'Good evening, this is {naam}. There is a leak in the bathroom.', reply: null,
        note: p('Un lek « zit » dans quelque chose : le verbe dit la position.', 'A leak “zit” in something: the verb says the position.') }
    ], hint: p('Commence par ton nom, puis dis le problème en une phrase.', 'Start with your name, then say the problem in one sentence.') } },
    { them: { nl: 'Dat is vervelend. Sinds wanneer is dat, en is het erg?', fr: 'C’est ennuyeux. Depuis quand, et est-ce grave ?', en: 'That is annoying. Since when is that, and is it bad?', be: 'Dat is vervelend. Sinds wanneer is dat, en is het erg?' } },
    { you: { ask: p('Dis depuis quand et demande la réparation.', 'Say since when and ask for the repair.'), choices: [
      { nl: 'Sinds gisteren, en het is erg koud. Kunt u een herstelling regelen?', fr: 'Depuis hier, et il fait très froid. Pouvez-vous organiser une réparation ?', en: 'Since yesterday, and it is very cold. Can you arrange a repair?', reply: null, note: null },
      { nl: 'Sinds twee dagen. Kunt u de loodgieter sturen?', fr: 'Depuis deux jours. Pouvez-vous envoyer le plombier ?', en: 'Since two days. Can you send the plumber?', reply: null, note: null }
    ], hint: null } },
    { them: { nl: 'Ik bel de loodgieter. Past donderdag om acht uur?', fr: 'J’appelle le plombier. Jeudi à huit heures, ça vous va ?', en: 'I will call the plumber. Does Thursday at eight o’clock suit you?', be: 'Ik bel de loodgieter. Past donderdag om acht uur?' } },
    { you: { ask: p('Accepte, ou propose un autre jour.', 'Accept, or suggest another day.'), choices: [
      { nl: 'Ja, donderdag om acht uur past goed. Dank u wel.', fr: 'Oui, jeudi à huit heures me convient. Merci beaucoup.', en: 'Yes, Thursday at eight o’clock suits me. Thank you.',
        reply: { nl: 'Goed, tot donderdag dan.', fr: 'Bien, à jeudi alors.', en: 'Good, see you Thursday then.', be: 'Goed, tot donderdag dan.' }, note: null },
      { nl: 'Nee, ik werk dan. Kan het vrijdag?', fr: 'Non, je travaille à ce moment-là. Ça peut être vendredi ?', en: 'No, I am working then. Could it be Friday?', reply: null, note: null }
    ], hint: null } }
  ],
  outro: p('Tu as signalé la panne et fixé le jour. Au téléphone, des phrases courtes suffisent.', 'You reported the breakdown and fixed the day. On the phone, short sentences are enough.')
};
```

  Run `node test/tools/fanout.js .` (background, into a file): three lines fail, starting `le tutoiement : un « vous »…`, `l'étiquette de registre : un « you » étiqueté…` and `les gardes de l'usine valent pour scenarios-a2 : un « vous » dans le français est refusé : [], attendu […]`, and it ends `<k3> contrôles, 3 ÉCHEC(S)`, `k3` being `k2` plus the checks of the section and of the cases you wrote in this step (950 on the proof's). Keep `k3`.

- [ ] **Step 4: Make Check refuse them (the cost lever).**
  In `lib/scenarios.js` import `hasU`, `uTag`, `vouvoie` beside `oneLine`; add `const TUTOIE = ['blurb', 'outro', 'ask', 'hint', 'note']`. First in `prose.forEach(({ where, f, v }) => …` (`prose` holds each `{ fr, en }` pair by field name `f`): `if (TUTOIE.indexOf(f) >= 0 && vouvoie(v.fr)) say(where + '.fr', <the VOUS text of Step 3 without its `w + ': '`>)`. At the end of `line(where, v, extra)`, before `return a`: when `a && b && c && hasU(v.nl) && /\((formal|informal)/.test(v.en) && v.en.indexOf(uTag(v.fr)) < 0`, `say(where + '.en', '« ' + v.nl + ' » says u and its English carries a register label: the label must be « ' + uTag(v.fr) + ' »')`. Replies and choices go through `line`; `title` and `place` stay out of the tutoiement list, as in `test/content.js`.
  Run `node test/tools/fanout.js .`: `<k3> contrôles, KIT CONFORME`.

- [ ] **Step 5: Show the two tests with no failing old code, and the fixture's need.**
  (a) In `lib/scenarios.js`, make the last `lines.push` of `scenarios(K, list)` end `'  } );'` instead of `'  });'`: `node test/tools/fanout.js .` prints one failing line, `l'usine écrit scenarios.a1c.js à l'octet, depuis les quatre conversations du cours : …`, and `<k3> contrôles, 1 ÉCHEC(S)`: no older test saw it. (With `level: '` + `K.level` + `'` made `A1x`, five lines fail.) Restore the file.
  (b) Fill `src/content/scenarios.a2.js` by hand: with node, take the text of `scenarios.a1c.js` from its first `\n  S({` to the next `\n  });`, replace `id: 's-cafe'` by `id: 's-huisbaas'`, insert it before the file's last `})();`. `node test/tools/fanout.js .` prints two failing lines, `le fichier vide ne pousse rien : le cours de la copie a ses six conversations : […,"s-huisbaas"], attendu […]` and `le cours relu a sept conversations, la nouvelle en dernier, …`, and `<k3> contrôles, 2 ÉCHEC(S)`. Add `emptyScenariosA2(SD);` after `fs.writeFileSync(A1C, emptyFile);` in the A1 section: `<k3> contrôles, KIT CONFORME`, the file still filled. Put the file back empty: write it again with the command of Step 2 (it is not tracked yet, so `git checkout` cannot restore it).

- [ ] **Step 6: Run the rest, show a fresh learner the conversation, and commit.**
  `sh build.sh` (last line `built (local only) index.html (…), artifact.html (…)`; a second `sh build.sh` changes neither page), `node test/content.js .` (`19520 contrôles, CONTENU CONFORME`), `node test/smoke.js .` (`ALL CHECKS PASSED`; about four minutes, background, into a file). Then, on a copy of the worktree under `<WS>/tmp` (never the worktree itself, whose `scenarios.a2.js` ships empty) with `HUIS` merged by the real tools, open the page with `browser.open` (stub voices, claude.ai location), play `s-huisbaas` with the taps `{ step: 'next' }`, `{ choice: '0' }`, `{ self: '1' }`, `{ act: 'accept' }` to `scn-done`; it prints `praten lists it true ; lists 11 conversations`, `played to the end true`, `scenariosDone after ["s-huisbaas"]`: D22 and D48's « open from the start ».
  Commit only the eleven files (`git add artifact.html index.html build.sh src/content/scenarios.a2.js test/content.js test/lib/text.js test/smoke.js test/tools/fanout.js tools/content/kinds/scenarios.js tools/content/kinds/scenarios-a2.js tools/content/lib/scenarios.js`), with the message `feat(kit): the scenarios factory, and A2's 4 conversations in the kind scenarios-a2, with an empty scenarios.a2.js (#{T-a2-rules})`.

Done when: the kind `scenarios-a2` Splits 4 batches of one row and `scenarios` none; a conversation reusing an id of `scenarios.js` or `scenarios.a1c.js` is refused naming the file; Check refuses a « vous » in a conversation's French and a wrong register label; `scenarios.a1c.js` is written exactly as before, and a test says so; `fanout.js` (`<k3> contrôles, KIT CONFORME`), `content.js` (`19520 contrôles, CONTENU CONFORME`) and `smoke.js` are green, the build is `built (local only) …` and stable, and the commit exists.

### Task 4: Both Checks refuse a Dutch word that older prose writes bare, and « hoe lang » in two words

Class: mechanical
Ticket: {T-kit-guards}
Promises: none
Why: `test/lang.js` 6d.4 fails when a word the course holds as Dutch is written bare in French and in English elsewhere; 6d.3 fails when a `QUOTE_OK` word becomes Dutch; `test/content.js` (the loop that reads every line of `src/content/*.js`) fails on « hoe lang ». The words, examples, phrases and open Checks refuse these before Merge; the two factories did not, so a bad row is found a full suite after its batch. Task 3 gave the scenarios factory the register and digit guards; the grammar factory (task 2) lacks them. Measured on the copy (tasks 1 to 3 applied), each merged by the kind's `write` into a clone: *service* (rule drill 3, conversation choice) fails `node test/lang.js .` on 6d.4 (`34331` and `34374 contrôles, 1 ÉCHEC(S)`), *merk* on 6d.3 (`34330 contrôles, 2 ÉCHEC(S)`), `Hoe lang is dat al zo?` fails `node test/content.js .` (`19543 contrôles, 1 ÉCHEC(S)`). The two grammar faults, drill 3 `Hebt u tijd?` with English `Do you have time? (formal)` and `title.fr` with ` 2` added, each give Check `[]` and, merged, `node test/content.js .` prints `FAIL: patterns[22].drills[2] « Hebt u tijd? » : « Do you have time? (formal) » doit porter « (informal, Flemish u) »` and `FAIL: les chiffres ou les {jetons} diffèrent entre fr et en : patterns[22].title …`, each ending `19544 contrôles, 1 ÉCHEC(S)`. It leaves: a row of `grammar-a2` or of `scenarios-a2` that is right but for one of two things is refused by Check in its batch, with the field named; and a rule of `grammar-a2` is also refused for two things `test/content.js` §6 refuses and its Check did not: a register label that does not match its « u » (in the rule's own sentence and in each drill), and digits or `{tokens}` that differ between fr and en in `title`, `rule` or `explain`. (1) A Dutch word that the course's older French or English prose writes unmarked (*service*, *sprint*, *correct*, *urgent*, *restaurant*…), or a word of `QUOTE_OK` that the row would make Dutch of the course; the refusal names the word and the prose that writes it bare. (2) « hoe lang » written in two words in any text the row's Merge writes into the file, in any language (the course writes the duration « hoelang », #128). No row of A1 and no word the course teaches is refused; no file under `src/` changes.

Files:
- Modify: `test/lib/text.js`: `const hoeLang = s => /\bhoe\s+lang\b/i.test(s);` before `const untoken`, exported, with one French line in the header's list (`hoeLang(s)      vrai quand un texte écrit « hoe lang » en deux mots…`) and in its `require` example.
- Modify: `test/content.js`: its `require('./lib/text')` gains `hoeLang`; the line `ok(!/\bhoe\s+lang\b/i.test(line), …)` becomes `ok(!hoeLang(line), …)`, same message. A refactor: `node test/content.js .` keeps its count.
- Modify: `tools/content/lib/grammar.js`: `require` of `test/lib/text` (also `hasU`, `uTag`, `hoeLang`), of `test/lib/quoted` (also `QUOTE_OK`), and `const { bareOf } = require('../kinds/examples');`; in `check`, after the `['rule', 'explain', 'title'].forEach(f => { const r = bareDutch(…` block and before `const other = iTags(row.explain.en)…` (the two new refusals come last, right before that line).
- Modify: `tools/content/lib/scenarios.js`: the same `require`s; `tools(ctx)`; the `if (l === 'nl')` line of `text` inside `check`; the line before `const stray = …` in `text`.
- Test: `test/tools/fanout.js`: section `le genre grammar-a2`, after the section's last test of the rule's `check` (the one that has `grammar` check a rule of its own, `g-niet-geen`, and finds no « must drill » line; its helper `inputOf1` may stand after it), and before the section's test of a reused id (the register and digit tests after the « hoelang » test of Step 2); section `le genre scenarios-a2`, after the line ending `'les gardes de l\'usine valent pour scenarios-a2 : un « vous » dans le français est refusé');`.

Interfaces:
- Consumes: `bareOf(C, repo)` of `kinds/examples.js` → `{ dutch: Set, bare: Map word → where }` (`dutch` the course's Dutch; `bare` each word 6d.4 would read as Dutch left bare once it is Dutch, with the first field that writes it; memoised on `C`); `courseWords(s)` of `test/lib/dutch.js`; `QUOTE_OK` of `test/lib/quoted.js`; in `grammar.js` `T.C`, `ctx.repo`, `U.uniq`, `sentences` (`'nl'`, then `'drill 1'` to `'drill 5'`), `LANGS`, `DRILL_FIELDS`; in `scenarios.js` `T = tools(ctx)`, `why`, `say(where, m)`, `text(where, s, l)`.
- Consumes also: `hasU`, `uTag`, `sig` of `test/lib/text.js`, as `scenarios.js` uses them (its register text and its digit text are reused word for word; nothing is moved out of `scenarios.js`).
- Produces: `hoeLang(s)` in `test/lib/text.js` (the other kinds keep their own tests of « hoe lang » and do not call it: not this task's), and five refusal texts. The first two are the ones `examples`, `phrases` and `open` print; the third is `kinds/examples.js`'s; the last two are the scenarios factory's, for a rule.
  - `<field>: « <word> » would become Dutch of the course, and <where> writes it bare in French and in English (test/lang.js 6d.4)`
  - `<field>: « <word> » would become Dutch of the course, and test/lang.js 6d.3 then refuses its QUOTE_OK exception (test/lib/quoted.js)`
  - `<field> writes « hoe lang »: the course writes the duration « hoelang » (#128)`
  - `<at>.en: « <nl> » says u and its English carries a register label: the label must be « <tag> »` (`<at>` `nl` or `drill N`; `<tag>` `(informal, Flemish u)` when the French tutoies, else `(formal)`)
  - `<f>: fr and en hold different digits or {…} tokens` (`<f>` `title`, `rule` or `explain`)

  `<field>`: for a rule `nl`, `drill N` (the two Dutch refusals), `title.fr`, `rule.en`, `explain.fr`, `fr`, `en`, `drill N.nl`, `drill N.fr`, `drill N.en`, `drill N.gap` (the third); for a conversation a path (`steps[1].you.choices[0].nl`, `steps[0].them.be`, `steps[5].you.choices[0].reply.be`, `blurb.fr`).

Notes:
- **The cost lever.** From `test/lang.js`: 6d.4 for the row's own prose: already refused (`bareDutch`, both factories). 6d.4 for the row's Dutch against the course's older prose: this task. 6d.3 foreign quotes: already (`foreignQuotes`); 6d.3's check that no `QUOTE_OK` word is Dutch of the course (`« merk » est du néerlandais du cours, son exception est de trop`): this task, one line more than the outline. 6d.7 learner's text in HTML: already (`htmlTokens`). The interface walk reads a row's Dutch through keys `dutchWords` holds: no way to trip it found, and the runs above failed nowhere else. From `test/content.js`: the « hoe lang » loop: this task.
- **What is not refused.** A word the course teaches (`B.dutch.has(w)`; 6d.4 already reads it in the course); `SHARED_OK` words (all 17 are Dutch of the course, and `bareOf` leaves them out); a name (`Tom`, `Gent`, `Novatech` and *naam*, *stad*, *bedrijf* are in `dutchWords`); a number (`courseWords` drops it); « hoelang » in one word. A gap is a tile of its drill's `nl`, so `nl` and the drills' `nl` cover the Dutch of a rule; a rule's `explain` and `title` Dutch does not become Dutch of the course. A turn's `nl` and `be` are two fields: a word in both gives two lines.
- **Real data (D19).** `bareOf` holds **182** words, the spelling guard knows **65**, **64** a row can write (`8` is a number). Step 1 prints the 64. `QUOTE_OK` holds 10 words, **8** known to the spelling guard and not taught (`aanraden bijgevoegd jam kroket merk plattegrond vrachtwagen zeldzaam`).
- **A1's kinds share the factories.** Their rows are in the course, so their words are Dutch of the course and nothing is refused, and none writes « hoe lang » in two words. Measured by re-Checking the 13 rules and the 4 conversations rebuilt from the course, before and after: 0 lines. The two pin tests below keep it, and the rules' pin also filters the register and digit refusals. Cost: 0.2 s per `check.js` run.
- **The proof.** Measured on a copy of the worktree at `2742045` with `task-1.patch` to `task-3.patch` applied by `git am -3`, one commit for this task. `node test/tools/fanout.js .`: `950 contrôles, KIT CONFORME` before; `972 contrôles, 14 ÉCHEC(S)` with the new tests on the old code (Step 4); `972 contrôles, KIT CONFORME` after (60 to 110 s); `node test/content.js .` `19520 contrôles, CONTENU CONFORME` (10 s) before and after. With `task-5.patch` on top: `972` and `19525`. No `src/` file changes: no build, no `smoke.js`; the gate and the full suite run `test/lang.js`.

- [ ] **Step 1: Measure the words.** In the worktree: `node -e "const p=require('path'),r=p.resolve('.'),{course}=require('./tools/content/lib/course'),{bareOf}=require('./tools/content/kinds/examples'),{courseWords}=require('./test/lib/dutch'),S=require('./test/lib/spelling');const C=course(r),B=bareOf(C,r),K=S.open(r,C.NL);const L=[...B.bare.keys()].filter(w=>courseWords(w).length&&K.known(w)).sort();console.log(L.join(' '));console.log(L.length);console.log(B.bare.size)"` prints the words on one line starting `absence accent accident action air barbecue base brabant but cake`, then `64`, then `182`.

- [ ] **Step 2: Write the red tests of the rule (`le genre grammar-a2`).** In scope: `GOOD`, `chkA(more)`, `drillA(k, d)`, `rowsA1`, `K1`, `ctxA`. Helpers: `BARE(at, w, where)` builds the first text above (`at`, word, where), `SERVICE = 'byDutch.notes["de panne"]'`, `HOE(where)` the third. Drill 3 is replaced through `drillA(2, { nl, fr, en, gap })`; each test is one `same(chkA(…), expected, message)`:
  - `service` as gap: drill 3 `{ nl: 'Die service is mooi.', fr: 'Ce service est beau.', en: 'That service is beautiful.', gap: 'service' }` → `[BARE('drill 3', 'service', SERVICE)]`.
  - the same word in the rule's `nl` too (`nl: 'Die service is mooi.', fr: 'Ce service est beau.', en: 'That service is beautiful.'`, same drill 3) → `[BARE('nl', …), BARE('drill 3', …)]`.
  - `merk` (`nl: 'Die merk is mooi.'`, gap `merk`, `fr: 'Cette marque est belle.'`, `en: 'That brand is beautiful.'`) → `['drill 3: « merk » would become Dutch of the course, and test/lang.js 6d.3 then refuses its QUOTE_OK exception (test/lib/quoted.js)']`.
  - `film` (SHARED_OK) and `tafel` (a course word that older prose writes bare), same shape → `[]` each.
  - the pin: `rowsA1.map(x => K1.check(x.row, { id: x.rule.id, unit: x.rule.unit, n: x.rule.n }, ctxA).filter(w => /6d\.[34]|hoe lang/.test(w)))` equals `rowsA1.map(() => [])`.
  - « hoe lang »: drill 3 `{ nl: 'Hoe lang is dat al zo?', fr: 'Depuis quand est-ce ainsi ?', en: 'How long has that been so?', gap: 'lang' }` → `[HOE('drill 3.nl')]`; with `fr: 'Depuis combien de temps (hoe lang) ?'` → `[HOE('drill 3.nl'), HOE('drill 3.fr')]`; drill 3 `nl: 'Hoelang is dat al zo?'`, same `fr` and `en`, `gap: 'Hoelang'` → `[]`.
  - the register and the digits, with `REG(at, nl, tag)` = `at + '.en: « ' + nl + ' » says u and its English carries a register label: the label must be « ' + tag + ' »'` and `dU = { nl: 'Hebt u tijd?', fr: 'Tu as le temps ?', en: 'Do you have time? (formal)', gap: 'tijd' }`: drill 3 = `dU` → `[REG('drill 3', 'Hebt u tijd?', '(informal, Flemish u)')]`; the rule's own `nl`, `fr`, `en` = those of `dU` → `[REG('nl', 'Hebt u tijd?', '(informal, Flemish u)')]`; drill 3 = `dU` with `en: 'Do you have time? (informal, Flemish u)'` → `[]`; `title: { fr: GOOD.title.fr + ' 2', en: GOOD.title.en }` → `['title: fr and en hold different digits or {…} tokens']`. The pin's filter regex becomes `/6d\.[34]|hoe lang|register label|different digits/`.

- [ ] **Step 3: Write the red tests of the conversation (`le genre scenarios-a2`).** In scope: `HUIS`, `KA`, `K1`, `rowB`, `rowOfS`, `CB`, `ctxB`. Add `withS(f)` (a clone of `HUIS` with `id: 's-huisbaas'`, changed by `f`), `chkS(row)` (`KA.check(row, rowB('s-huisbaas'), ctxB)`), `BARES(where, w, at)` and `HOES(where)` (the texts above), `SVC = 'byDutch.notes["de panne"]'`. Tests, each `same(chkS(withS(…)), expected, message)`:
  - `steps[1].you.choices[0]` becomes `{ nl: 'Goedenavond, met {naam}. De service werkt niet meer.', fr: 'Bonsoir, ici {naam}. Le service ne marche plus.', en: 'Good evening, this is {naam}. The service no longer works.' }` → `[BARES('steps[1].you.choices[0].nl', 'service', SVC)]`.
  - `steps[0].them.nl` and `.be` = `'Goedenavond, met de service. Wat kan ik voor u doen?'` → the same text for `steps[0].them.nl`, then `steps[0].them.be`.
  - `steps[5].you.choices[0].reply` `nl` and `be` = `'Goed, tot de service dan.'` → `steps[5].you.choices[0].reply.nl`, then `.be`.
  - `steps[1].you.choices[0].nl = 'Goedenavond, met {naam}. Het merk werkt niet meer.'` → `['steps[1].you.choices[0].nl: « merk » would become Dutch of the course, and test/lang.js 6d.3 then refuses its QUOTE_OK exception (test/lib/quoted.js)']`.
  - `steps[1].you.choices[0].nl = 'Goedenavond, met Tom. De film werkt niet meer.'` (a name and a SHARED_OK word) → `[]`.
  - the pin: `K1.CONVERSATIONS.map(c => K1.check(Object.assign({ id: c.id }, rowOfS(CB.RAW.scenarios.find(s => s.id === c.id))), { id: c.id }, ctxB).filter(w => /6d\.[34]|hoe lang/.test(w)))` equals `[[], [], [], []]`.
  - « hoe lang »: `steps[2].them.nl` and `.be` = `'Hoe lang is dat al zo, en is het erg?'` → `[HOES('steps[2].them.nl'), HOES('steps[2].them.be')]`; `steps[1].you.choices[0].en = 'Good evening, this is {naam}. The heating no longer works (hoe lang).'` → `[HOES('steps[1].you.choices[0].en')]`; `steps[2].them.nl` and `.be` = `'Hoelang is dat al zo, en is het erg?'` → `[]`.

- [ ] **Step 4: Run them red.** `node test/tools/fanout.js .` (60 to 110 s): fourteen lines fail (3 rule and 4 conversation for the words, 2 and 2 for « hoe lang », 3 for the register and the digits), each `…: [], attendu [...]`; the first starts `FAIL: un trou que la prose écrit nu (service) : refusé, le mot et le champ nommés : [], attendu ["drill 3: « service » would become Dutch of the course, and byDutch.notes[\"de panne\"] writes it bare in French and in English (test/lang.js 6d.4)"]`; the register ones read `FAIL: un u tutoyé dont l'anglais dit « (formal) » : refusé, le champ nommé : [], attendu ["drill 3.en: « Hebt u tijd? » says u and its English carries a register label: the label must be « (informal, Flemish u) »"]` and, for the title, `attendu ["title: fr and en hold different digits or {…} tokens"]`; the last line is `<k4> contrôles, 14 ÉCHEC(S)`, `k4` being `k3` plus the checks of the tests Steps 2 and 3 list (one `same` or `ok` each: 13 for the rule, 9 for the conversation, 22 in all; 972 on the proof's). Keep `k4`: the tasks after this one read it. The eight tests that must pass today are green (the SHARED_OK, course-word, name, « Hoelang », right-label and pin tests).

- [ ] **Step 5: `hoeLang`, a refactor.** Edit `test/lib/text.js` and `test/content.js` as Files says. `node test/content.js .` ends `19520 contrôles, CONTENU CONFORME`, the same count as before.

- [ ] **Step 6: Make the rule's Check refuse.** In `grammar.js`, with French comments that say what 6d.4, 6d.3 and the « hoe lang » loop refuse at Merge: (a) over `sentences`, for each `[at, nl]`, each word of `U.uniq(courseWords(nl))` that is not in `B.dutch` (`B = bareOf(T.C, ctx.repo)`): if `QUOTE_OK[w]`, push the second text, else if `B.bare.has(w)` the first, with `B.bare.get(w)` as `<where>`; (b) a list of `[field, text]` for `nl`, `fr`, `en`, `title.fr`, `title.en`, `rule.fr`, `rule.en`, `explain.fr`, `explain.en` and, for each drill, `drill N.nl|fr|en|gap`, and for each one with `hoeLang(text)` the third text. Put both before the example's order checks, so that the new lines come before « uses forms the course never teaches ». Then, last, right before `const other = iTags(row.explain.en)…`, with `hasU`, `uTag` and `sig` of `test/lib/text` and the scenarios factory's texts: (c) over `sentences`, for each `[at, nl, fr, en]`, `hasU(nl) && /\((formal|informal)/.test(en) && en.indexOf(uTag(fr)) < 0` pushes `at + '.en: « ' + nl + ' » says u and its English carries a register label: the label must be « ' + uTag(fr) + ' »'`; (d) for `title`, `rule`, `explain`, `sig(row[f].fr) !== sig(row[f].en)` pushes `f + ': fr and en hold different digits or {…} tokens'`. The rule's seven lines and the three register and digit lines of Step 4 now pass.

- [ ] **Step 7: Make the conversation's Check refuse.** In `scenarios.js`, `tools(ctx)` takes `const C = ctx.course(), NL = C.NL;` and holds `bare: bareOf(C, ctx.repo)`. In `text(where, s, l)`, right after the `oneLine` guard and before `const stray`, `if (hoeLang(s)) why.push(where + ' writes « hoe lang »: …')` (every language). The `if (l === 'nl') { … }` line becomes a block that keeps its two statements and adds, for each word of `new Set(courseWords(s))` not in `T.bare.dutch`: `say(where, …)` the second text if `QUOTE_OK[w]`, else the first if `T.bare.bare.has(w)`.

- [ ] **Step 8: Run green.** `node test/tools/fanout.js .` ends `<k4> contrôles, KIT CONFORME`, `k4` the count Step 4 kept (Steps 6 and 7 add no check: the same `k3` plus the 22 checks of Steps 2 and 3); `node test/content.js .` ends `19520 contrôles, CONTENU CONFORME`. If a line you did not write fails, an older test writes a word of `bareOf`: do not weaken the guard; change that row's word and say so in the commit message.

- [ ] **Step 9: Commit.** `git add tools/content/lib/grammar.js tools/content/lib/scenarios.js test/lib/text.js test/content.js test/tools/fanout.js`; `git commit -m "feat(kit): both Checks refuse a Dutch word that older prose writes bare, or that QUOTE_OK excuses, and « hoe lang » in two words; the grammar factory's Check (A1's kind and grammar-a2 alike) refuses a wrong register label and fr/en digit drift, before Merge (#{T-kit-guards})"` with no other line.

Done when: `node test/tools/fanout.js .` ends `<k4> contrôles, KIT CONFORME`, `node test/content.js .` ends `19520 contrôles, CONTENU CONFORME`, the fourteen new refusals were seen failing before Steps 6 and 7, and `git status` is clean after the commit.

### Task 5: The reference row: time, manner, place

Class: mechanical
Ticket: {T-a2-rules}
Promises: none
Why: D46 turns time–manner–place into one row of the reference sheet, not a rule. The panel's example is this sentence; the three words it adds (`met`, `de`, `trein`) are taught in units 6, 1 and 7, long before the sheet is read. It leaves: the grammar sheet's word-order group says where the manner goes (D46, D63, reading A): its first row becomes `Ik ga morgen met de trein naar Brussel.`, glossed `sujet - verbe - temps - manière - lieu` / `subject - verb - time - manner - place`, and the group stays four rows. No rule is added for it.

Files:
- Modify: `src/content/reference.js`, card `grammatica` (`id: 'grammatica'`, about :370), the group `h: { fr: 'L’ordre des mots', … }` (about :389), its first row: the line `S('Ik ga morgen naar Brussel.', { fr: 'sujet - verbe - temps - lieu', en: 'subject - verb - time - place' }),`.
- Modify: `index.html`, `artifact.html` (committed build outputs: `sh build.sh`, one line each).
- Test: `test/content.js`, a block right after the line `console.log('  anglais dû     ' + left.length + …` (end of section 6, where the reference sheets' own English is checked). Not in section 1.

Interfaces:
- Consumes: `NL.content.sheets` (array of cards `{ id, groups: [{ h: { fr, en }, rows }] }`), whose rows `S(nl, { fr, en }, note)` read as `{ nl, fr, en, note }` (`NL.gloss.pair`).
- Produces: nothing a later task reads. Task 10's learner pass may see the new row on the sheet.

Notes:
- **Reading A, the header's D63.** The old sentence is the new one without its manner: nothing else on the sheet or in the course quotes it.
- **Guards the row can trip, measured on the copy** (none of them reads the row's Dutch in a way that can fail on it):
  - spelling guard (`test/content.js` section 1): reads the words, phrases and patterns' drills only, not `sheets`. Not reached. (Every form is a word of the course anyway.)
  - sequence guard (section 3, `AHEAD_BUDGET`, `test/lib/sequence.js`): reads example sentences and drills, not sheets. The budget does not move.
  - Readers of `NL.content.sheets`: `test/content.js` section 6 (`owed(RAW.sheets)`, :423: the row carries both `fr` and `en`, so `anglais dû 0` holds); `test/lib/prose.js:18` (`COLLECTIONS`, so `tree.visitCourse` walks the sheets in every suite that uses it); `test/smoke.js` :186-187 (counts cards and rows: unchanged, four rows) and :198-202 (no `{naam}`, `{stad}` or `{bedrijf}` left: the row has none); `test/journey.js:89` (draws each sheet by id); `test/screens.js:77` (renders every sheet); `test/lang.js` :74, :713 and :860-872 (see next).
  - `test/lang.js` (the task does not run it: the plan's gate and the full suite do): the bare-word guard (6d.4) cannot see the row, because `visitCourse` visits it under the key `rows`, which is in neither `QUOTED_FIELDS` nor `HTML_FIELDS`; only a row `note` would be tested (this row has none). The mixed-language walk (:713, `expect('fiche ' + id, shown('spiek', id), ['sheets'])`) is satisfied: each display language shows its own gloss, `fr` and `en`, with no Dutch word in either. :860-872 deletes the `en` of `sheets[0].groups[0].rows[0]` (not this group): unaffected.
- **Grep of the whole repo** for `Ik ga morgen naar Brussel` and for `sujet - verbe - temps - lieu` (tests and docs included; `.git` and `node_modules` excluded): `src/content/reference.js:391` (changed by this task), and its two copies in `index.html` and `artifact.html` (rebuilt by this task). No test, no doc quotes it. The other `Ik ga morgen …` hits are other sentences (`… naar de dokter` in `examples.js`, `… naar de tandarts` in `sourced.js`, `… weg` in `notes.js`, `g-v2` and `g-twee-werkwoorden` asks in `open.js`) and stay. `docs/superpowers/plans/2026-10-22-phase-3-content-to-b1.md` already holds `Ik ga morgen met de trein naar Brussel.` as a `miss`: an old plan, untouched. `time - place` / `time - manner` appear nowhere else.
- **Counts.** In the run this task comes after tasks 1 to 4, which move the counts: Step 1 measures N and M before any change, and the later steps expect N + 5 and M. The new block adds 5 checks (1 for the group, 4 inside) and touches no screen. Examples, on the base only: N = 19452 → 19457; M = 1102.
- The new test's fourth check (four rows) is green before the change: it pins that the fix did not add a row (reading B). The other three are red.
- **The proof.** Copy `$T/proofs/fix5-ref` (base `e62ad67` = the worktree's `2742045`; no earlier patch applied), commit `f1365df`, identical in tree to the exported `parts\patches\task-5.patch`. Steps run as written: Step 1 gave N = 19452, M = 1102; Step 2 red: three `FAIL: ordre des mots, 1re ligne …` lines (nl, fr, en) and `19457 contrôles, 3 ÉCHEC(S)`; Step 4 `sh build.sh` (no keys) printed `built (local only) …` (on the base, with the change: `index.html (1431222 bytes), artifact.html (1430608 bytes)`) and `git diff --stat` showed one changed line in each of `index.html`, `artifact.html`, `src/content/reference.js` and 12 added lines in `test/content.js`; Step 5 green: `19457 contrôles, CONTENU CONFORME` with no `FAIL`, `ALL CHECKS PASSED`, `1102 checks, SCREENS OK`. `test/lang.js` was not run for this task.

- [ ] **Step 1: Measure.** Before any change: `node test/content.js .` ends `N contrôles, CONTENU CONFORME`; note N. `node test/screens.js .` ends `M checks, SCREENS OK`; note M. (On the base: N = 19452, M = 1102.)
- [ ] **Step 2: Write the test, and watch it fail.** In `test/content.js`, after the `console.log('  anglais dû     ' …)` line, add a block (French comment and messages) that takes the card `grammatica` of `NL.content.sheets`, its group whose `h.en` is `Word order`, and checks: the group exists; `rows[0].nl === 'Ik ga morgen met de trein naar Brussel.'`; `rows[0].fr === 'sujet - verbe - temps - manière - lieu'`; `rows[0].en === 'subject - verb - time - manner - place'`; `rows.length === 4`. Each message says expected and got. Run `node test/content.js .`. Expected: three `FAIL: ordre des mots, 1re ligne …` lines (nl, fr, en) and the last line `N+5 contrôles, 3 ÉCHEC(S)` (on the base: `19457 contrôles, 3 ÉCHEC(S)`).
- [ ] **Step 3: Change the row.** In `src/content/reference.js`, replace the first row of the word-order group with `S('Ik ga morgen met de trein naar Brussel.', { fr: 'sujet - verbe - temps - manière - lieu', en: 'subject - verb - time - manner - place' }),`. The other three rows stay as they are.
- [ ] **Step 4: Build.** `sh build.sh`, with no `SUPABASE_URL` and no `SUPABASE_ANON_KEY` in the shell. Expected: the last line starts `built (local only)`. `git diff --stat` shows `index.html | 2 +-`, `artifact.html | 2 +-`, `src/content/reference.js | 2 +-` and `test/content.js` with added lines only (12 on the proof's copy).
- [ ] **Step 5: Run the suites.** `node test/content.js .` prints no `FAIL` line and ends `N+5 contrôles, CONTENU CONFORME` (on the base: `19457 contrôles, CONTENU CONFORME`); `node test/smoke.js .` ends `ALL CHECKS PASSED`; `node test/screens.js .` ends `M checks, SCREENS OK` (M unchanged; on the base: `1102 checks, SCREENS OK`). Do not run `test/lang.js` here.
- [ ] **Step 6: Commit** `src/content/reference.js`, `test/content.js`, `index.html` and `artifact.html` with `feat(content): the word-order row of the grammar sheet names the manner between the time and the place (#{T-a2-rules})`, and nothing else.

Done when: `node test/content.js .` is green with the new block, red without the `reference.js` change; the three suites above end with their lines; `index.html` and `artifact.html` are committed with the change; the group has four rows.

### Task 6: FAN grammar-a2

Class: fan-out
Ticket: {T-a2-rules}
Kind: grammar-a2
Drafting after: 1, 2, 4
Split: node tools/content/split.js . "<WS>/drafts/grammar-a2"
Check: node tools/content/check.js "<WS>/drafts/grammar-a2/<batch>"
Merged by: task 8
Reader model: opus
Why: D46 and D47 fix A2's 29 rules; D15 and D53: every row is written for the course and read whole by a reader on Opus. Split cuts 21 batches named by unit id (`woordjes 1` … `afval 1`), 29 rows. A row's input adds `teach`, `words` (the unit's own words), and `gaps` on `g-deze-die` only (`["hetzelfde"]`). Every row is `course-written`: the reading page shows all 29 whole. A retry is read afresh by a second reader, and a row still disputed goes to the run controller (D61); one that states a register point wrongly is logged with its rule id.

**The proof.** Measured on the base plus `task-1.patch` to `task-5.patch` (copy `fix6-onyx`): Split prints the 21 lines above, code 0, twice; Split of `grammar` prints nothing; the kit suite ends `972 contrôles, KIT CONFORME`, the content suite `19525 contrôles, CONTENU CONFORME`. Seven hand rows (`g-deze-die`, `g-jaartal`, `g-samenstelling`, `g-passief`, `g-hem-het`, `g-vergrotend`, `g-mijn-hand`), written from this Format alone, pass Check, the register-label and fr/en-digit refusals included. They are stand-ins, never rows to merge. `node tools/content/reading.js . "<WS>" --kind grammar-a2` prints `course-written; kept by the first reader` on each of the seven (`7 read whole, 0 sampled`). The example is the row of `geld` that passes; every refusal quoted below was run on the copy.

## Format

```json
{"id":"g-samenstelling","stamp":"4c40f4c7","title":{"fr":"Mots composés","en":"Compound nouns"},"rule":{"fr":"Le dernier mot décide : « de » ou « het ».","en":"The last part decides: “de” or “het”."},"nl":"Dit is mijn bankkaart.","fr":"Voici ma carte bancaire.","en":"This is my bank card.","explain":{"fr":"Dans un mot composé, c’est le <b>dernier</b> mot qui dit ce qu’est la chose et quel article elle prend : <i class=\"nl\">de bankkaart</i> (une <i class=\"nl\">kaart</i>), <i class=\"nl\">het kasticket</i> (un <i class=\"nl\">ticket</i>), <i class=\"nl\">het wisselgeld</i> (du <i class=\"nl\">geld</i>). Les parties se soudent en un seul mot : <span class=\"ex\">Ik heb geen wisselgeld</span>. Le français met le nom principal en premier et relie les parties (le contrat de location) ; le néerlandais lit à l’envers : <i class=\"nl\">het huurcontract</i>.","en":"In a compound, the <b>last</b> part says what the thing is and which article it takes: <i class=\"nl\">de bankkaart</i> (a <i class=\"nl\">kaart</i>), <i class=\"nl\">het kasticket</i> (a <i class=\"nl\">ticket</i>), <i class=\"nl\">het wisselgeld</i> (<i class=\"nl\">geld</i>). The parts are written as one word: <span class=\"ex\">Ik heb geen wisselgeld</span>. French puts the main noun first and links the parts with a small word (a contract of rental); Dutch reads the other way round: <i class=\"nl\">het huurcontract</i>."},"drills":[{"nl":"Ik heb geen wisselgeld.","fr":"Je n’ai pas de monnaie.","en":"I have no change.","gap":"wisselgeld"},{"nl":"Mijn bankkaart ligt thuis.","fr":"Ma carte bancaire est à la maison.","en":"My bank card is at home.","gap":"bankkaart"},{"nl":"Hier is het kasticket.","fr":"Voici le ticket de caisse.","en":"Here is the receipt.","gap":"kasticket"},{"nl":"Het huurcontract ligt op tafel.","fr":"Le contrat de location est sur la table.","en":"The rental contract is on the table.","gap":"huurcontract"},{"nl":"Dit fietspad is nieuw.","fr":"Cette piste cyclable est nouvelle.","en":"This cycle path is new.","gap":"fietspad"}]}
```

The example is a model of form, for *g-samenstelling*; write your own sentences.

- One row per input row, in its order. Copy `id` and `stamp`, then give `title`, `rule`, `nl`, `fr`, `en`, `explain`, `drills` (`title`, `rule` and `explain` are each `{ "fr": …, "en": … }` and nothing else; each drill has the fields `nl`, `fr`, `en`, `gap` and no other), and no other field except `unsure` (`"unsure": "<why, one line>"`: Check still checks it, the reader reads it first). `draft.json` is UTF-8 JSON, an array of objects each with its `id`, with no byte-order mark and no U+FFFD (a lost character); otherwise Check prints `fail draft.json -: starts with a byte-order mark`, `not UTF-8`, `holds U+FFFD, a character lost in a conversion`, `not JSON (…)`, `not a JSON array` or `an entry is not an object with an id`.
- **Texts.** Every text (`title`, `rule`, `explain`, each sentence field) is one line with no space at either end (`title.fr is a text on one line with no space at either end`). French quotes with « … » only and English with “ … ” only (`rule.en quotes with “ ” only`); a quote mark opens and closes, never alone or empty (`rule.fr has a quote mark with no partner, or an empty quote`). Typographic apostrophe `’`, no straight `'` or `"`. `fr` Belgian French, `en` plain English. Digits and `{…}` tokens: `fr` and `en` hold the same in every sentence, and in `title`, `rule`, `explain` (`title: fr and en hold different digits or {…} tokens`); `nl` and `fr` hold the same `{…}` tokens (`nl: nl and fr hold different {…} tokens`: a `{stad}` in one and not the other). `{naam}`, `{stad}`, `{bedrijf}` only in `nl`, `fr`, `en` and the drills, never in `title` or `explain`; a default name (*Tom*, *Gent*, *Novatech*) is refused (`drill 2 names no one by default`): the tokens stand for them.
- **Markup, by field.** Every tag opened is closed, in order, in `title` as in `explain`. `title`: only `<span class="nl">`. `rule`: plain text, its Dutch quoted « … ». `explain`: only `<b>`, `<i>`, `<i class="nl">`, `<span class="ex">`, on one line, nested; each Dutch word in `<i class="nl">`, each Dutch sentence in `<span class="ex">`, at least one. Sentences: plain text. A word that `explain.fr` and `explain.en` both put in a plain `<i>` is refused (`is Dutch in <i>: give it class="nl"`): French and English words take no `<i>`.
- **`teach` is your brief, not your text, and it is longer than the sheet**. `explain` holds 876 signs at most per language, tags counted, and `rule` 70 (71 is refused). Keep, in this order: the rule, the contrast with French, the Flemish point; leave the rest to the drills. Say the contrast in the Belgian French the learner speaks (*nonante*, *septante*), true of Flemish and the Belgian standard, never the Netherlands'. `rule` and the contrast never overstate (« tout », « toujours », « jamais »): say what French really does. `explain` gives, in a clause, the reason for what `rule` states. `explain.fr` and `explain.en` say the same thing, with the same examples, in the same order.
- **Registers, as the panel wrote them.** Write the register points that `teach` gives as it gives them (D65; the Reader focus lists the seven). Drills write the standard form unless `teach` says otherwise. A sentence whose `nl` says *u* or *uw*: either no label in its `en`, or the label that the French calls for, « (informal, Flemish u) » when the `fr` says *tu* (*te*, *toi*, *ton*, *ta*, *tes*, *t’*), « (formal) » otherwise (`drill 3.en: « Hebt u tijd? » says u and its English carries a register label: the label must be « (informal, Flemish u) »`; the field is `nl` or `drill N`).
- **Every word of `nl` and of each drill is a form the course has already taught, as written.** Allowed: a word or phrase of a unit up to the rule's, a function word (*ik*, *je*, *het*, *de*, *een*, *is*, *niet*, *en*, *dat*…), or the drill's gap. The course does not form words: *betaal* is not taught by *betalen*, nor a plural, a participle or a comparative by its stem; and the examples `teach` quotes often write a form the course does not teach (*probeer*, *hoop*, *begon*, *voelt*, *maakt*, *hoeft*): do not copy them, write the plural, the infinitive or a modal. Test a sentence from the repository root, once per sentence, with `<n>` the rule's unit number: `node -e "const p=require('path'),{course}=require('./tools/content/lib/course'),q=require('./test/lib/sequence'),C=course(p.resolve('.')),f=q.firstUnits(C.RAW),n=+process.argv[1],ui=C.units.findIndex(u=>u.n===n);require('./test/lib/spelling').tokens(process.argv.slice(2).join(' ')).forEach(t=>console.log(t,q.GRAMMAR.has(t)?'function word':f.has(t)?(f.get(t)<=ui?'taught':'AHEAD, unit '+C.units[f.get(t)].n):'never taught'))" <n> "<sentence>"`. The gap itself may print `never taught` or `AHEAD`: that is allowed; any other word that does is refused. Check says `drill 3 « … » borrows from a later unit: x` or `uses forms the course never teaches: x`; the example `nl` follows the same rule but may also use the gap of any of its own drills.
- **One new form per drill, and it is the gap** (comparative, simple past, participle, number, compound, *wordt*…). The gap is the point `rule` states: a form `teach` asks only to recognise (*werd*) is never a gap, and a gap is never an easy word (unless the rule's own point is a small word, such as *te*, a pronoun, *er* or a preposition: that word is the gap, and two drills of the rule may share it). A drill never leans on another A2 rule's form, which no one has merged yet, nor on another gap of its own rule (*g-toen-als* drills use *was*, *had*, the perfect, not *woonde*). `gap` is exactly one tile of `nl` (case apart, no punctuation) and occurs once in it. Where two words fit the gap, the glosses must decide it: *dat* at the head of a sentence fits *het* too, so it is never the gap there. Five different drills of 3 to 8 tiles (tiles: words split on spaces, punctuation dropped), whole natural sentences, in five different frames (never the participle of one verb twice, nor the example's frame). A sentence another rule already writes (the course's, or an earlier rule's in another batch: `grep -ho '"nl": *"[^"]*"' "<batch>"/../*/draft.json`) is refused: `is also written by g-x`.
- **`g-jaartal`**: one number per drill, and it is the gap. The numbers the course teaches by unit 47, measured: *een*, *twee*, *drie*, *vier*, *vijf*, *zes*, *zeven*, *acht*, *negen*, *tien*, *elf*, *twaalf*, *twintig*, *dertig*, *veertig*, *vijftig*, *zeventig*, *negentig*, *honderd*, *eenentwintig*, *tweeënveertig*, *vijfenzestig*, *duizend*, *miljoen* (47); *zestig*, *tachtig*, *dertien* to *negentien* are not taught. Write a number below *duizend* and a **year below 2000 in one word** (*negentienhonderdnegentig*, never *negentien honderd negentig*). From *duizend* on a space follows it: a year from 2000 is *tweeduizend* then a second word that is taught (*tweeduizend twintig*, gap *tweeduizend*); *tweeduizendvijfentwintig* in one word is refused. The Belgian French contrast is *nonante* and *septante*, nothing wider.
- **`g-deze-die`**: one drill has *hetzelfde* as its gap (no lexicon teaches it; Check: `the rule must drill « hetzelfde »: none of the 5 drills has it as its gap`). **`g-hem-het`**: drills only *de*-words whose masculine gender no Flemish speaker would question (in doubt, take another noun: the reader disputes a doubtful one), *het*-words and plurals, never a noun in *-ing*, *-heid*, *-tie*, *-schap*; the explanation says in one line that Flemish speech and the Belgian standard also say *zij*/*ze* for those (D47).
- **Also refused:** a word OpenTaal and `test/data/flemish.tsv` do not know (`is not Dutch that OpenTaal or flemish.tsv knows: pick another word`); a French or English word between « » or “ ” (only Dutch of the course is quoted; a translation goes in parentheses: `quotes « devient », which is not Dutch of the course`).
- **A Dutch word of the course written bare in both `fr` and `en` of `title`, `rule` or `explain`** is refused (`rule: « de », « het » is Dutch of the course, written bare in fr and in en: quote it « … »`). It catches single letters (*k*, *t* of *’t kofschip*), suffixes (*-te*, *-de*), a French word that is also Dutch of the course (*je*, *on*, *de*, *cent*, *vélo*), and a Dutch word you name in `rule` (*geleden*). Write it in `rule` between « … », in `title` in `<span class="nl">`, in `explain` in `<i class="nl">`, or in one language only. (In `title`, whatever the message says, use `<span class="nl">`.)
- **A Dutch word that the course's older prose writes bare** is refused in `nl` and the drills (the suite would refuse it at Merge): `drill 3: « service » would become Dutch of the course, and byDutch.notes["de panne"] writes it bare in French and in English (test/lang.js 6d.4)`. The 64 include *service*, *sprint*, *correct*, *urgent*, *machine*, *date*, *plus* and single letters; the list: `node -e "const p=require('path'),r=p.resolve('.'),{course}=require('./tools/content/lib/course'),{bareOf}=require('./tools/content/kinds/examples'),{courseWords}=require('./test/lib/dutch'),S=require('./test/lib/spelling');const C=course(r),B=bareOf(C,r),K=S.open(r,C.NL);console.log([...B.bare.keys()].filter(w=>courseWords(w).length&&K.known(w)).sort().join(' '))"`. So are eight words the prose cites as foreign Dutch (`… test/lang.js 6d.3 then refuses its QUOTE_OK exception`): *aanraden bijgevoegd jam kroket merk plattegrond vrachtwagen zeldzaam*. Replace the word.
- **« hoe lang » in two words** is refused in every field and language (`drill 3.nl writes « hoe lang »: the course writes the duration « hoelang » (#128)`): write *hoelang*, or ask the question another way.
- A verdict carries `id` and `verdict` (`keep`, or `dispute: <reason>`), no other field. No row goes to the maintainer by rule.

## Reader focus

- **Is the rule true, of Flemish and of the Belgian standard, and never of the Netherlands' Dutch?** Dispute an overstated rule or contrast (« always », « never », a `rule` line wider than the facts) where Dutch has an exception a learner will meet, a northern form given for Flanders, and a rule `teach` does not ask for. What the sheet dropped from `teach` is not the rule itself: dispute a row that kept a flourish and lost the rule, the contrast with French, or the Flemish point, or whose `rule` line states what `explain` gives no reason for.
- **The seven register points** are in the rows as the panel wrote them: *ik had graag*, *ik wou graag*, *ge zoudt beter* (g-zou); *niet moeten*, *moogt* (g-mag-niet); *waar dat hij woont* (g-indirecte-vraag); *groter als* heard, *dan* written (g-vergrotend); *binnen een week* (g-geleden); *ge* with *u* as its reflexive (g-wederkerend); *pijn aan de knie*, *op de schouder* beside the possessive (g-mijn-hand). A reader who doubts one disputes the row, naming the point (D65); the run controller's report lists every ruling that touched one, by rule id.
- **Is the contrast with French right in Belgian French** (*nonante*, *septante*, *GSM*), and the one that trips a French speaker? Dispute a Parisian or false rendering.
- **A number from 100 to 999, and a year below 2000, is one word** in an explanation and in a drill (*negentienhonderdnegentig*); from *duizend* on a space follows it (*tweeduizend vijfentwintig*). A spaced form (« negentien honderd negentig », « tweehonderd vijftig ») passes Check, so read every number of `g-jaartal` and of any row that writes one.
- Is the gap what `rule` teaches, with one right answer? A cloze another word fits as well (*deze*/*die*, *hem*/*het*, *Dat*/*Het* at the head of a sentence) is a dispute unless the French and English decide it, as is an easy-word gap (but not the small word that is the rule's own point, such as *te*, a pronoun, *er* or a preposition) or a form `teach` asks only to recognise; where the point is an article, a compound gap is acceptable. Does each drill work as a reorder (one word order)? Do the five drills test the rule in five different frames, in whole natural sentences a colleague says, `je` or `ge`, never *u* beside *je* unless `teach` says so? A *de*-word in `g-hem-het` whose gender you are not sure every Flemish speaker makes masculine is a dispute.
- Do `fr` and `en` mean what `nl` says, and do `explain.fr` and `explain.en` say the same thing with the same examples, read on a phone? Is every Dutch passage marked, and every marked passage Dutch?
- **No grammar D46 leaves out as B1** (the pluperfect, the double infinitive, the past conditional, *waarmee*, *waarvan*, *er … er*, the order of two pronouns), in an explanation or in a drill: dispute it.
- Does a sentence repeat another rule's? `unsure` rows first.

```
Fan-out: task 6 — kind grammar-a2 — after 1, 2, 4 — Split: node tools/content/split.js . "<WS>/drafts/grammar-a2" — Check: node tools/content/check.js "<WS>/drafts/grammar-a2/<batch>" — merged by task 8 — reader model: opus
```

### Task 7: FAN scenarios-a2

Class: fan-out
Ticket: {T-a2-rules}
Kind: scenarios-a2
Drafting after: 3, 4
Split: node tools/content/split.js . "<WS>/drafts/scenarios-a2"
Check: node tools/content/check.js "<WS>/drafts/scenarios-a2/<batch>"
Merged by: task 9
Reader model: opus
Why: D48 (four conversations, drafted and read as plan 4b's were, written for the course), D22 (open from the start: the Format gives a row no `unit` and no lock; task 9 holds Review Focus 3, a learner who has played the ten), D53 (readers on Opus), D61 (the run controller rules a row still disputed after its second reader), D15. Split cuts one batch per conversation, one row each, named by id. A batch holds `input.json` (Split), `draft.json` (its drafter), `review.json` (its reader: `[{ "id", "verdict" }]`, `keep` or `dispute: <reason>`, no other field; nothing goes to the maintainer by rule); a retry adds `retry.json` and `retry-review.json`. Merge refuses a row without a `keep` as unsettled. Each conversation is read whole by its batch's reader on Opus, never by its drafter; a retry by a second reader; a dispute to the run controller. The kind's `readWhole` is `course-written`: `node tools/content/reading.js . "<WS>"` puts the four rows whole on the reading page (`4 rows: 4 taken, 0 dropped. Listed: 0 ruled, 4 read whole, 0 sampled of 0 others.`).

**The proof.** Copy `$T/proofs/fix7-a1`: the worktree's `2742045`, then `task-1.patch` to `task-5.patch` by `git am -3` (commits `223e335`, `95cfee0`, `374c629`, `2923cda`, `d522c6b`). Before: `node test/tools/fanout.js .` ends `972 contrôles, KIT CONFORME`; `sh build.sh` last line `built (local only) …`, tree clean. Split on the real course printed the four lines below; Check takes about 0.5 s a batch. The Format's example, with its id and stamp replaced by `s-huisbaas`'s, passes Check (`ok input.json 1 rows`, `ok draft.json 1 rows`). **Hand rows** (stand-ins, not content to merge): four conversations in `hand\scenarios-a2\`, each `ok … ok review.json 1 keep, 0 dispute`; one refused row in `hand\scenarios-a2-refused\`. Every refusal line below was printed by Check.

Split prints, on the real course (code 0):

```
s-huisbaas 1
s-garage 1
s-klacht 1
s-overleg 1
```

## Format

You write `draft.json`: an array of one row, UTF-8 JSON with no byte-order mark (write it with a tool that adds none) and no U+FFFD (a character lost in a conversion). The input row is `{ id, stamp, copies, unit, n, track, setting, situation }`: `setting` is the place as a brief to you (English), `situation` says who speaks, what the learner must get done and the turns in order, `unit` and `n` the unit whose words to draw on. Copy `id` and `stamp`; add `icon`, `title`, `place`, `blurb`, `steps`, `outro`, nothing else except `unsure`. The example is not one of the four:

```json
[
  {
    "id": "s-apotheek",
    "stamp": "copied from input.json",
    "icon": "💊",
    "title": { "fr": "À la pharmacie", "en": "At the pharmacy" },
    "place": { "fr": "{stad}, une pharmacie, un matin de semaine", "en": "{stad}, a pharmacy, a weekday morning" },
    "blurb": { "fr": "Tu dis ce qui te fait mal et depuis quand, puis tu remercies. Trois échanges.", "en": "You say what hurts and since when, then you say thank you. Three exchanges." },
    "steps": [
      { "them": { "nl": "Goeiedag, kan ik u helpen?", "fr": "Bonjour, je peux vous aider ?", "en": "Hello, can I help you?", "be": "Goeiedag, kan ik u helpen?" } },
      { "you": {
          "ask": { "fr": "Dis ce qui te fait mal.", "en": "Say what hurts." },
          "choices": [
            { "nl": "Ik heb pijn aan mijn knie.", "fr": "J’ai mal au genou.", "en": "My knee hurts.", "reply": null, "note": null },
            { "nl": "Mijn nek doet pijn.", "fr": "J’ai mal à la nuque.", "en": "My neck hurts.", "reply": null,
              "note": { "fr": "Le verbe « doet » reste en deuxième place, même quand le sujet est long.", "en": "The verb “doet” stays in second place, even when the subject is long." } }
          ],
          "hint": { "fr": "Commence par « Ik heb pijn aan » (j’ai mal à).", "en": "Start with “Ik heb pijn aan” (I have a pain in)." } } },
      { "them": { "nl": "Sinds wanneer hebt u dat?", "fr": "Depuis quand avez-vous cela ?", "en": "Since when have you had that?", "be": "Sinds wanneer hebt u dat?" } },
      { "you": {
          "ask": { "fr": "Dis depuis quand.", "en": "Say since when." },
          "choices": [
            { "nl": "Sinds gisteren.", "fr": "Depuis hier.", "en": "Since yesterday.", "reply": null, "note": null },
            { "nl": "Sinds drie dagen.", "fr": "Depuis trois jours.", "en": "For three days.", "reply": null, "note": null }
          ],
          "hint": null } },
      { "them": { "nl": "Neem dit twee keer per dag. Het kost acht euro.", "fr": "Prenez ceci deux fois par jour. Cela coûte huit euros.", "en": "Take this twice a day. It costs eight euros.", "be": "Neem dit twee keer per dag. Het kost acht euro." } },
      { "you": {
          "ask": { "fr": "Remercie et dis au revoir.", "en": "Say thank you and goodbye." },
          "choices": [
            { "nl": "Dank u wel. Tot ziens!", "fr": "Merci beaucoup. Au revoir !", "en": "Thank you very much. Goodbye!",
              "reply": { "nl": "Tot ziens en beterschap!", "fr": "Au revoir et bon rétablissement !", "en": "Goodbye, and get well soon!", "be": "Tot ziens en beterschap!" }, "note": null },
            { "nl": "Bedankt, tot ziens!", "fr": "Merci, au revoir !", "en": "Thanks, goodbye!", "reply": null, "note": null }
          ],
          "hint": null } }
    ],
    "outro": { "fr": "Tu as dit où tu as mal et depuis quand : à la pharmacie, des phrases courtes suffisent.", "en": "You said where it hurts and since when: at the pharmacy, short sentences are enough." }
  }
]
```

The rules, one per line. Each is also what Check refuses; the lines it prints are quoted where they are not obvious (`<where>` is a path such as `steps[1].you.choices[0].nl`, `blurb.fr`):
- **Shape.** A step is `{ "them": { nl, fr, en, be } }` or `{ "you": { ask, choices, hint } }`; `ask` is `{ fr, en }`; a choice is `{ nl, fr, en, reply, note }`; `reply` is `null` or `{ nl, fr, en, be }`; `note` and `hint` are `null` or `{ fr, en }`; `title`, `place`, `blurb`, `outro` are `{ fr, en }`; `icon` is one or two non-ASCII characters. No other key, no missing key (`<where>: is { … } and nothing else`, `missing field X`, `unknown field X`, a stamp that is not the input's). `unsure` is one line with no space at either end. File level, the lines `fail draft.json -: …`: `starts with a byte-order mark`, `not UTF-8`, `holds U+FFFD, a character lost in a conversion`, `not JSON (…)`, `not a JSON array`, `an entry is not an object with an id`.
- **Counts.** 2 to 4 steps of theirs and 3 to 4 of yours (a reply is not a step); the first is theirs; two of theirs never follow each other; 2 or 3 choices a step, none saying what another says. Alternate, and end on a step of yours: Check does not refuse this, the reader does. Cover the situation's turns in order, no more: the learner has done the thing by the last step.
- **`be`.** On every step of theirs and every reply: the Flemish way of saying it (`allee`, `da’s`, `ge` for *je*), the same as `nl` where nothing differs, in the same register as `nl`, never the Netherlands'. A greeting that passes: `goeiedag`, `goeiemiddag`, `goedemorgen`, `goedenavond`, `goeienavond`, `dag`; that fails: `goeiemorgen`, `allez`.
- **One register.** *s-huisbaas*: *u*. *s-overleg*: *je* in `nl`, *ge* in `be`, never *u*. *s-garage*, *s-klacht*: nothing is fixed: pick *u* or *je*, keep it in `nl`, `be` and every French line; the reader checks that it fits Flanders. **The label:** a line whose `nl` says *u* or *uw* may carry « (formal) » or « (informal… » in its `en`; if it does, it is « (formal) » when its French says *vous*, « (informal, Flemish u) » when its French says *tu*, *te*, *toi*, *ton*, *ta*, *tes* or *t’*, else `<where>.en: « <nl> » says u and its English carries a register label: the label must be « (formal) »`. No label is not refused; a *je*/*ge* line takes none. Check refuses no wrong register in `nl`, `be` or the French: the register above is the reader's to catch, each slip a dispute.
- **The French prose says *tu*:** `blurb`, `outro`, `ask`, `hint`, `note` (not `title`, `place`; the `fr` of a turn, a choice or a reply is never read for *vous* and follows its `nl`'s register: *vous* for *u*, *tu* for *je*/*ge*). Refused: *vous*, *votre*, *vos*, *dites*, *faites*, an imperative in *-ez* (not *chez*, *assez*, *nez*, *rendez-vous*; a quoted *u* sentence followed by its translation in parentheses passes): `<where>.fr: vouvoie the learner (…): the conversations say « tu » (#135)`. Write « Dis », « Commande », « Demande ».
- **Typography.** Every text is one line with no space at either end. Dutch (`nl`, `be`) and French use `’`, never `'`; no quotation mark in `nl`/`be`; `fr` quotes with « » only, `en` with “ ” only, never `"`, each opened and closed, none empty or inside another; `title` and `place` carry no quotation mark. `fr` and `en` hold the same digits and the same `{…}` tokens: only `{naam}`, `{stad}`, `{bedrijf}`, and none in `title` (the screen shows it as HTML). No personal data: the learner is `{naam}`.
- **Quoting Dutch in French and English prose.** What you put in « » or “ ” in `blurb`, `outro`, `ask`, `hint`, `note` must be Dutch of the course or of your own `nl`/`be` lines; a translation goes in parentheses without quotes (`quotes « x », which is not Dutch of the course: a translation goes in parentheses, with no quotes`). A Dutch word of the course that French and English write the same way is never left bare in `title`, `blurb`, `outro`, `ask`, `hint`, `note`: quote it or use another word (measured: *garage*, *deadline*, *koffie*; so « Chez le garagiste », « la date limite »).
- **Dutch spelling.** Every Dutch word is one OpenTaal or `test/data/flemish.tsv` knows: `« x » is not Dutch that OpenTaal or flemish.tsv knows: pick another word` (the line names no field). `unsure` does not let it through.
- **Words that older prose writes bare.** Check refuses in `nl` and `be`, naming the field: `<where>: « service » would become Dutch of the course, and <where it is written bare> writes it bare in French and in English (test/lang.js 6d.4)`. 64 words a row can write, among them *service, machine, date, urgent, correct, second, secret, sprint, train, restaurant, accident, action, condition, important, incident, minimum, plus, routine, source, terminal, transport*; and eight that `QUOTE_OK` excuses (`<where>: « merk » would become Dutch of the course, and test/lang.js 6d.3 then refuses its QUOTE_OK exception`): *aanraden, bijgevoegd, jam, kroket, merk, plattegrond, vrachtwagen, zeldzaam*. Say the thing another way (*het onderhoud*, not *de service*).
- **« hoe lang ».** In any text, any language: `<where> writes « hoe lang »: the course writes the duration « hoelang » (#128)`. Write *hoelang*.
- **Vocabulary, no sequence filter (D22).** Draw on the words the situation names, the unit `n` and the units before it teach, plus the words the situation itself demands (*keuring*, *kasticket*). Nothing checks it but the reader; to see where you stand, run on your draft (`<n>` is the input's `n`): `node -e "const p=require('path'),r=p.resolve('.'),{course}=require('./tools/content/lib/course'),q=require('./test/lib/sequence'),S=require('./test/lib/spelling'),f=q.firstUnits(course(r).RAW),n=+process.argv[1],t=[],add=l=>l&&t.push(l.nl,l.be),late=[],none=[];JSON.parse(require('fs').readFileSync(process.argv[2],'utf8'))[0].steps.forEach(s=>s.them?add(s.them):s.you.choices.forEach(c=>{add(c);add(c.reply)}));new Set(S.tokens(t.join(' '))).forEach(w=>{if(q.GRAMMAR.has(w))return;if(!f.has(w))none.push(w);else if(f.get(w)>=n)late.push(w+' '+(f.get(w)+1))});console.log('taught later:',late.join(', '));console.log('taught by no unit:',none.join(', '))" <n> "<batch>/draft.json"`. Replace what « taught later » lists (it gives the unit). « Taught by no unit » lists inflections (*past*, *bel*, *dagen*), separated verbs (*stel … voor*), thanks and Flemish forms (*bedankt*, *da’s*, *allee*, *kunde*), greetings and the situation's own words (*keuring*); keep those, and no other.
- **No invented fact about Belgium.** State no deposit, guarantee length, what the *keuring* checks or how often, no legal right or custom; a time or a price inside the story is fine.
- **`ask` is an imperative** telling the learner what to get done; a `reply` answers only its own choice; every choice is something a learner may acceptably say, none a trap. A `note` or `hint` says one short true thing about the Dutch; `null` rather than pad. *s-klacht* (rule `g-hem-het`, same unit): a de-word is *hij*/*hem*, a het-word *het*, a plural *ze*; keep to those.
- Mark a row you doubt with `"unsure": "why"`.

## Reader focus

You read the conversation whole, as the learner would play it and as a speaker from Flanders would hear it.
1. Flanders, not the Netherlands: `be` says it the Flemish way; the place and its habits (*huisbaas*/*verhuurder*, *keuring*, *kasticket*, *klantendienst*) are Belgian. Dispute a northern word where Flanders says another.
2. One register, and the right one: *s-huisbaas* *u*; *s-overleg* *je*/*ge*, never *u*; for *s-garage* and *s-klacht*, the drafter's pick must be kept in `nl`, `be` and the French, and be what a Fleming would use there. Check refuses none of this: read every line of `nl`, `be` and the French for it.
3. The situation's turns are covered in the input's order; the steps alternate and the last is the learner's (Check does not refuse it); the learner has done the thing by the last step; a `reply` fits its own choice only.
4. Vocabulary fits unit `n`: run the Format's command on the draft; a word it lists as taught later, or a form no unit teaches that is none of the kinds the Format allows, is a dispute.
5. The choices of a step differ in meaning, each is sayable aloud and acceptable; `ask` and its choices agree; none is the only right one.
6. No invented fact about Belgium (deposit, guarantee, what the *keuring* checks, rights): the learner may act on it.
7. Every `note` and `hint` is true, short, about the Dutch, and does not repeat its line; in *s-klacht* *hij*/*hem*/*het* are right for each thing.
8. `fr` and `en` are natural and say the same; the French of `blurb`, `outro`, `ask`, `hint` and `note` says *tu* (Check refuses *vous* and *-ez* forms there, « Veuillez » too); the French of a turn, a choice or a reply follows its `nl`'s register: *vous* for *u*, *tu* for *je*/*ge*; Belgian French; the tokens still make sense once filled in.
9. Read the rows marked `unsure` first. Every row is read again whole by the maintainer after the run (D15): say in your reason anything they should look at.

The line the run file copies:

```
Fan-out: task 7 — kind scenarios-a2 — after 3, 4 — Split: node tools/content/split.js . "<WS>/drafts/scenarios-a2" — Check: node tools/content/check.js "<WS>/drafts/scenarios-a2/<batch>" — merged by task 9 — reader model: opus
```

### Task 8: Merge grammar-a2, and AHEAD_BUDGET pinned

Class: mechanical
Ticket: {T-a2-rules}
Merges: grammar-a2
Promises: none
Why: D44 and D46 (the 29 rules go to `src/content/grammar.a2.js`), D52 (`AHEAD_BUDGET` moves at the Merge that teaches, to the count it measures, pinned both ways; `UNEXPLAINED_BUDGET` stays 0, `HOLLOW_BUDGET` 3, `TEXTLESS_BUDGET` 22). No design in it: Merge, build, the counts that move, the suites, one commit.

Files:
- Modify (Merge writes it): `src/content/grammar.a2.js`. Modify (built): `index.html`, `artifact.html`.
- Modify: `test/content.js` (the comment above `const AHEAD_BUDGET` and the constant); `test/pace.js` (one comment, Step 6).
- Create, outside the repository: `<WS>/tmp/ahead.js`.
- Test: `test/content.js`, `test/engine.js`, `test/screens.js`, `test/smoke.js`, `test/tools/fanout.js`, `test/tools/learner-pass.js`, `test/lang.js`, `test/pace.js`.

Interfaces:
- Consumes: the 21 settled batches of `<WS>/drafts/grammar-a2` (task 6) and the kind `grammar-a2` (task 2).
- Produces: `grammar.a2.js` with 29 rules (`P({…})`) listed on 21 units; the course at `1,795 + t` items (`t` the rules taken: 1,824 when all 29 are; 22 rules become `22 + t`); `AHEAD_BUDGET` at the count Step 3 prints.

Notes:
- **The figures are measured on a stand-in.** Seven hand rows (`g-deze-die`, `g-jaartal`, `g-samenstelling`, `g-passief`, `g-hem-het`, `g-vergrotend`, `g-mijn-hand`) were merged on `$T/proofs/fg-ember` (tasks 1 to 5 by `am -3`, then this task's commit): `7 taken`, 5 units, 1,802 items. The run merges 29 rules, so every expected line below is a rule (« items + 29 », « the count Step 4 prints »); a figure marked « with the seven hand rules » is the proof's, shown only to give the shape, and the run measures its own. `task-8.patch` is the stand-in's commit: its `grammar.a2.js`, both pages and the `AHEAD_BUDGET` comment hold the hand rows' values and the real run writes them differently; only `test/pace.js`'s comment and the shape of the `test/content.js` hunk are the task's.
- **Merge needs every batch settled**: with 22 of the 29 rows undrafted it printed 22 lines `fail grammar-a2 <id>: unsettled, no draft` and wrote nothing (the proof merged a Split named with the seven ids: `node tools/content/split.js . "<dir>" <ids>` cuts only their batches). If Check refuses a batch or Merge prints a `fail` line, return `needs ruling` with the first `fail` line; this task merges nothing and edits no row. Once its reader has kept a row, the kit has no path back to its drafter (Merge takes a kept draft before any ruling, and Check accepts `rulings.json` and `change.json`, `drafter.md`'s « A change », only for rows of `disputes.md`, which a kept row never reaches), so the run controller rules (D61), and a change it rules is made in place in the batch's `draft.json`, then Check and Merge again, with a Rulings line naming the row and its edit, which no reader reads again. The grammar Merge writes one file and no id: `test/data/ids.tsv` (which pins nine hand rules only), `flemish.tsv` and the tables stay as they are (`git status` shows `grammar.a2.js` alone after Merge).
- **`hetzelfde`** is in no lexicon; Check made its rule drill it, so Merge gives it unit 35, the first A2 unit (the rules sit on units 35 to 55, so no rule can give it an earlier one).
- **`TESTING.md`**: its lines that quote 1 795 and 1 952 items (about lines 253 and 320) are pinned by no test and go stale at this Merge; they are task 10's, not this task's.
- **The proof.** Copy built from tasks 1 to 5 as they stand, then this task's commit with seven hand rows. Measured there: the kit suite ends `972 contrôles, KIT CONFORME` (before and after the Merge); `content` ends `19525 contrôles, CONTENU CONFORME` before the Merge and `19707` after it (seven rules); `screens` ends `1102 checks, SCREENS OK` before and after; `engine` ends `362 checks, ENGINE OK` before and after. Not run: `test/journey.js` (its counts are computed from the course, no literal moves) and the full suite (the task controller's verifier runs it).

- [ ] **Step 1: Keep the sentences that borrow ahead.** Write `<WS>/tmp/ahead.js` with the Write tool, then run `node "<WS>/tmp/ahead.js" . > "<WS>/tmp/ahead-8-before.txt"` and `node test/content.js . | tail -n 1` (before any Merge): the file ends `150 phrases` and content ends `<c0> contrôles, CONTENU CONFORME` (`19525` with tasks 1 to 5 as they stand).
  ```js
  /* Les phrases d'exemple qui empruntent en avant : « unité | phrase | formes (unité qui les enseigne) ». */
  const path = require('path');
  const ROOT = path.resolve(process.argv[2]);
  const browser = require(path.join(ROOT, 'test', 'lib', 'browser'));
  const sequence = require(path.join(ROOT, 'test', 'lib', 'sequence'));
  const NL = browser.open({ root: ROOT, seed: browser.SEED, skip: [browser.APP] }).NL;
  NL.state.open().then(() => {
    const units = NL.content.units, first = sequence.firstUnits(NL.content);
    let n = 0;
    units.forEach((u, ui) => (u.words || []).forEach(w => (w.drills || []).forEach(d => {
      const a = sequence.ahead(d.nl, ui, first);
      if (a.length) { n++; console.log(u.id + ' | ' + d.nl + ' | ' + a.map(t => t + ' (' + units[first.get(t)].id + ')').join(', ')); }
    })));
    console.log(n + ' phrases');
    process.exit(0);
  });
  ```
- [ ] **Step 2: Merge, twice, then build.** `node tools/content/merge.js . "<WS>/drafts/grammar-a2"`: exit 0, `ok grammar-a2 <t> taken, <d> dropped` then `ok grammar.a2.js <t> rules in <u> units`: with no dropped row `t` is 29 and `u` is 21 (the Split's rows and batches; 22 + 29 = 51 rules in the course), otherwise `<29 − d> taken, <d> dropped`. (With the seven hand rules: `7 taken, 0 dropped`, `7 rules in 5 units`.) Run it again: the same two lines, and `md5sum src/content/grammar.a2.js` before and after the second run is the same (Review Focus 1). Then `sh build.sh`: last line starts `built (local only)`.
- [ ] **Step 3: Pin `AHEAD_BUDGET` both ways (D52).** `node "<WS>/tmp/ahead.js" . > "<WS>/tmp/ahead-8-after.txt"` and `diff "<WS>/tmp/ahead-8-before.txt" "<WS>/tmp/ahead-8-after.txt"`: the `>` lines are the sentences that joined, and a `<`/`>` pair on one sentence is a sentence already counted that gained a form; the count `<N>` is the last line of the after file, and the line `séquence        <N> / <s> phrases empruntent en avant (budget 150)` of `node test/content.js .` prints the same `<N>`.
  *Why it moves.* A rule's gap becomes a taught form at the rule's unit (`firstUnits` in `test/lib/sequence.js`), so an older word drill that writes that form before that unit joins the count (`ahead`); Check cannot see it in a single row, and this pin is where it is caught (D52). Every sentence counted before the Merge is in a unit before 35 and the rules sit on units 35 to 55, so a Merge only adds to the count or leaves it: `<N>` is 150 or more.
  In `test/content.js`, after the comment ending `Rien n'a été emprunté en avant. */` (that line occurs once: `grep -c` says 1), add a comment in the file's French and set `const AHEAD_BUDGET = <N>;`. On the stand-in `<N>` is 150, and the one changed line is the pair `tijd | Het wordt laat vanavond. | vanavond (tijdstip)` → `… | wordt (klachten), vanavond (tijdstip)`: no sentence joined, because it was already counted. The comment then read:
  ```js
  /* Les règles de grammar.a2.js (plan 5b2) l'ont laissé à 150 : le trou d'une règle enseigne sa forme à l'unité qui la
     liste, et la seule phrase qui l'écrivait déjà en avant, « Het wordt laat vanavond. » (« wordt », g-passief, à
     klachten), comptait déjà pour « vanavond ». Aucune règle n'a rien emprunté. */
  ```
  Three cases. **`<N>` above 150:** write `de 150 à <N>` for « laissé à 150 », name the joined sentences and the rules whose forms they write, and add `puis à <N>` to the `ok(…)` message's `de 61 à 129 puis à 136 puis à 150` list. **`<N>` = 150 and the diff is empty:** the suite passes with no sign of it; write « l'ont laissé à 150 » and « aucune phrase n'écrivait en avant la forme d'une règle ». **`<N>` = 150 and the diff holds `<`/`>` pairs:** the suite prints `séquence … (budget 150)` and passes, so only the diff shows it; keep the comment's shape and rewrite the sentence that names the rules (the stand-in's « g-passief » and « wordt » are its own): name each changed sentence, the form it gained and the rule that teaches it, as above. In both `= 150` cases the task's report says which of the two it was, with the pairs. Pinned both ways: set the constant to `<N> + 1`, run `node test/content.js .` and see `FAIL: seulement <N> phrases empruntent en avant : baisser AHEAD_BUDGET à <N> pour verrouiller le gain`; set `<N> − 1` and see `FAIL: <N> phrases d’exemple empruntent du vocabulaire à une unité ultérieure, budget <N − 1> — baisser le budget quand on en corrige…`; each run ends `<c> contrôles, 1 ÉCHEC(S)` with `<c>` the count Step 4 prints (`19707` with the seven hand rules). Restore `<N>`.
- [ ] **Step 4: What must not move.** `node test/content.js . | grep -E "CONTENU —|exercices|explications|séquence|textes"` prints `CONTENU — <1795 + t> éléments` and `explications    0 / <1795 + t> élément(s) sans explication dans les deux langues (budget 0)` (`t` the rules taken, Step 2: 1824 when all 29 are), `exercices       <n> construits, 0 échec(s), 3 échelon(s) de secours`, `séquence        <N> / <s> phrases empruntent en avant (budget <N>)`, `textes          34 / 56 unités, <w> mots, 5 mots hors cours au plus chacun` (`textes` reads `texts.js`, which this task leaves alone). With the seven hand rules: `1802 éléments`, `29332 construits`, `150 / 1518`, `2958 mots`. `UNEXPLAINED_BUDGET` stays 0 (a rule's own `rule` and `explain` are its explanation), `HOLLOW_BUDGET` stays 3 (`3 échelon(s) de secours`), `TEXTLESS_BUDGET` stays 22 (34 of 56). A rule that adds a hollow rung or an unexplained item is a fault of its row: it goes back through its batch, and no budget is raised. The last line is `<c> contrôles, CONTENU CONFORME`; `<c>` grows with the file (the `hoe lang` scan reads each line of each content file): quote it as measured (with the seven hand rules it went from 19525 to 19707).
- [ ] **Step 5: `hetzelfde`.** `node -e "const p=require('path'),{course}=require('./tools/content/lib/course'),q=require('./test/lib/sequence'),C=course(p.resolve('.')),f=q.firstUnits(C.RAW);console.log('hetzelfde',C.units[f.get('hetzelfde')].n)"` prints `hetzelfde 35`.
- [ ] **Step 6: Counts that 29 more items move.** Run each, one at a time, long ones in the background into a file in `<WS>/tmp`, and wait for each. No assertion holds a literal item count, so the suites pass unchanged; `<items>` is the `CONTENU — <items> éléments` of Step 4 (1,795 + t, 1,824 when all 29 rules are taken). The lines below are what changes:
  - `test/engine.js` → `362 checks, ENGINE OK`. Its « LA SÉANCE SUIT L’ARRIÉRÉ » block prints `22 dus, <items − 22> à rencontrer` and, for the later lines, `<d> dus, <items − d> à rencontrer` (`200 dus` is the last; with the seven hand rules `1780` … `1602`), and `arriéré profond : 1000 dus, 13 à rencontrer dans « school »` as before (computed from an A1 unit: no edit).
  - `test/screens.js` → `1102 checks, SCREENS OK`; `parcours : « 1 met out of <items>, of which 0 you can produce. »`. The other counted lines (`« a » : … lignes`) are search matches in rule text: they are not assertions, and nothing is expected of them.
  - `test/smoke.js` → `ALL CHECKS PASSED`; `items           <items>  (words 1549, phrases 224, patterns <22 + t>)` (51 when all 29 are taken); `<items> éléments : aucune phrase tronquée…`; `course          <items> met, <p> produced` (`<p>` is the run's own); `counts` `"seen":<items>`.
  - `node test/tools/fanout.js .` → the line it ended with before the Merge: `<k4> contrôles, KIT CONFORME` (task 4's count; task 5 adds none; 972 on the proof's) with tasks 1 to 5 as they stand, before and after. Its sections that read the real course build their copies with `emptyGrammarA2` (task 2), so a filled `grammar.a2.js` breaks none; no line of it counts the real course's rules.
  - `node test/tools/learner-pass.js .` → `24 checks, LEARNER PASS TOOLS OK` (no count of the course in it).
  - `test/pace.js`: `GROOT_ITEMS = 1950` stays; the grown course is 1950 or more (`1,795 + t` plus copies up to one unit's items), the comment lines 19 to 23 (« environ 1 800 ») stay true. Run `node test/pace.js . 300 one groot`: it ends `12 vérifications, AUCUN PROBLÈME`, with `arriéré maximum <M>` at most `floor(0.75 × <T>)` and `tout rencontré le jour` at most 255, `<T>` the second number of `produits au jour 300 … / <T>` (with the seven hand rules: `1321`, `217`, `1689 / 1959`, cap 1 469). Then `node test/pace.js .`: `10 vérifications, AUCUN PROBLÈME`. **Insert text** in the comment « Mesuré sur 200 jours … » of `test/pace.js` (the anchor line `d'A2, compté au commit f5dd19d,` occurs once: `grep -c` says 1): right after that text, before `et montait à 1 349`, insert `puis à <M> sur <T> (plafond <floor(0.75 × T)>) avec les règles d'A2 du plan 5b2,`. That anchor line is the one that carries the grown total (with the seven hand rules: `puis à 1 321 sur 1 959 (plafond 1 469) avec les règles d'A2 du plan 5b2,`). Nothing else of the comment changes.
  - `node test/lang.js .` once, in the background into a file: it ends `… contrôles, LANGUE CONFORME` (its count measured; the walk grows with the rules on units 35 to 55, and with the seven hand rules it ended `34384`); it took about 12 minutes with the seven hand rules.
  - `test/data/ids.tsv`: unchanged (the Merge wrote no id).
- [ ] **Step 7: Commit.** `git add src/content/grammar.a2.js index.html artifact.html test/content.js test/pace.js`, never `git add -A`; message `feat(content): Merge grammar-a2, and AHEAD_BUDGET pinned both ways (#{T-a2-rules})`, the body naming `AHEAD_BUDGET <N>` and the sentences that joined. `git status` then shows no tracked change.

Done when: `node test/content.js .` ends `CONTENU CONFORME` with the four budget lines of Step 4; the second Merge changed nothing; `hetzelfde 35`; `engine`, `screens`, `smoke`, `lang`, both `pace` runs and `learner-pass` pass, `fanout` ends `KIT CONFORME` at the count it ended with before; and the full suite, which the task controller's verifier runs before the commit, is green. The report lists the sentences that joined `AHEAD_BUDGET` (or says none joined, with the pairs), and the task controller's `OPEN:` line carries `AHEAD_BUDGET <N>`. After the verifier's pass, the task controller writes `suite length task 8: <s> s` in its ledger entry: the difference in seconds of `stat -c %Y "<WS>/tmp/verify.sh" "<WS>/tmp/suite.txt"`, run right after that pass, before any later verifier rewrites them (task 10 reads it).

### Task 9: Merge scenarios-a2

Class: mechanical
Ticket: {T-a2-rules}
Merges: scenarios-a2
Promises: none
Why: D44 and D48 (the four conversations go to `src/content/scenarios.a2.js`), D22 (open from the start: no `unit`, no filter; Review Focus 3, a learner who has played the ten the day the four land), D52 and call 9 (a conversation is not an item: `UNEXPLAINED_BUDGET` 0, `HOLLOW_BUDGET` 3, `AHEAD_BUDGET` and `TEXTLESS_BUDGET` do not move).

Files:
- Modify (Merge writes it): `src/content/scenarios.a2.js`. Modify (built): `index.html`, `artifact.html`.
- Modify: `test/screens.js` (a block before the separator line that precedes `console.log('\nLE MICRO A UN NOM — fermé et ouvert');`); `test/tools/fanout.js` (Step 5: two assertions after the lines `const CG = course(GR), …;` and `const CA = course(GA), …;`, and the fix after `emptyGrammarA2(dir);` in `beforeA2` and after `emptyGrammarA2(GA);` in the grammar-a2 section).
- Test (run, not edited): `test/content.js`, `test/smoke.js`, `test/journey.js`, `test/lang.js`, `test/engine.js`, `test/tools/learner-pass.js`, `test/tools/check-files.js`, `test/dehet.js`, `test/sim.js`.

Interfaces:
- Consumes: the four settled batches of `<WS>/drafts/scenarios-a2` (task 7: each `input.json`, `draft.json`, `review.json` of `keep`) and the kind `scenarios-a2` (task 3).
- Produces: `NL.content.scenarios` of 14, the last four `s-huisbaas`, `s-garage`, `s-klacht`, `s-overleg` in `CONVERSATIONS` order, `level: 'A2'`, no `unit`; `scenarios.a2.js` at `ok scenarios.a2.js 4 scenarios`.

Notes:
- **Every expected line is a rule.** Step 1 saves the lines that later steps compare with (`<x>-before.txt` in `<WS>/tmp`); a step says « above the saved count », « equal to the saved line » or « the saved count + k ». A figure marked « stand-in » is the proof's (four hand conversations, `hand\scenarios-a2\`, merged on task 8's seven hand rules: 1,802 items), shown for the shape only. `task-9.patch` is a stand-in too: its `scenarios.a2.js` and both pages hold the hand rows; its other three files are the task's.
- **Open from the start needs no code** (`praten`, the home suggestion and `listenClips()` read no unit and no `frontier()`); no test pins the listing, so Step 1 writes the case.
- **Merge needs every batch settled.** A batch with `input.json` only printed `fail scenarios-a2 <batch>: unsettled, no draft`; with a draft and no review, `… unsettled, no review`; with a review and no draft, `fail review.json -: draft.json missing or failing`; exit 1 each time and nothing written. The drafts folder must be named `scenarios-a2`. **A batch the course now refuses** is the same case: Step 2 reports `needs ruling` and this task edits no row. Once its reader has kept a row, the kit has no path back to its drafter (Merge takes a kept draft before any ruling, and Check accepts `rulings.json` and `change.json`, `drafter.md`'s « A change », only for rows of `disputes.md`, which a kept row never reaches), so the run controller rules (D61), and a change it rules is made in place in the batch's `draft.json`, then Check and Merge again, with a Rulings line naming the row and its edit, which no reader reads again.
- **The kit suite reads the real conversations.** Its `grammar` and `grammar-a2` sections read « the course before the slice »: once `scenarios.a2.js` is filled, a conversation's words change what their cases refuse, and which cases fail depends on the rows (stand-in: three, on `pas de` and `service`). Step 5 pins the fixture with two assertions that fail whatever the rows say, then fixes it. Any other `FAIL` of that file afterwards: name its field in the report; the fix is `emptyScenariosA2` in that section's setup, never an edit of a row.
- **Stale text is task 10's** (no test pins it): `TESTING.md`'s counts of conversations and items, its `screens.js` and `fanout.js` rows (this task's case; `beforeA2` also empties `scenarios.a2.js`), and `CLAUDE.md`'s list of the files Merge writes, which lacks `grammar.a2.js` and `scenarios.a2.js`.
- **The proof.** Copy `$T/proofs/fix9-lynx` (base `2742045`, tasks 1 to 5 and 8 by `am -3`, the hand rows through Split and Check, then these steps one suite at a time). Stand-in figures not in the steps: `screens` 1102, then 1125 (red `12 FAILED`, green); kit suite 972, red 974 (`5 ÉCHEC(S)`: the two assertions and three of the rows'), green 974; `lang` 34599 (the writer's run on the first stand-in; not re-run).

- [ ] **Step 1: Save the baselines, write the Review Focus 3 test, and see it fail.** Before any Merge, one at a time (`smoke` and `journey` in the background), save each output to `<WS>/tmp/<x>-before.txt`: `node test/content.js .` (`content`), `node test/engine.js .` (`engine`), `node test/tools/check-files.js .` (`files`), `node test/journey.js .` (`journey`), `node test/tools/fanout.js .` (`fanout`), `node test/smoke.js .` (`smoke`); each ends on its pass line (`CONTENU CONFORME`, `ENGINE OK`, `NO PROBLEMS` for `journey`, `KIT CONFORME`, `ALL CHECKS PASSED`), except `files`, which ends on its `glosses + sentences + prose = …` line and exits 0. Then `node test/screens.js . | tail -n 1` gives `<s0> checks, SCREENS OK`: write `<s0>` down. In `test/screens.js`, insert the block below, with its separator line above and a blank line below, between the blank line and the separator line `  /* ---… */` that precede `console.log('\nLE MICRO A UN NOM — fermé et ouvert');` (that separator then serves the micro block; the block keeps its two-space indent). Run `node test/screens.js .` before any Merge: exit 1 and 12 `FAIL` lines, the first three `FAIL: s-huisbaas is not a conversation of the course without a unit`, `FAIL: praten does not list « s-huisbaas » for a learner at unit 34, who has played the ten`, `FAIL: s-garage is not a conversation of the course without a unit`, the last `<s0 + 23> checks, 12 FAILED` (the block holds 23 checks; stand-in `<s0>` 1102). The count of checks is the same after Merge.
  ```js
  console.log('\nLES CONVERSATIONS D’A2 — ouvertes dès le départ (D22)');
  {
    /* Une apprenante qui a joué les dix conversations d'A1, frontière à l'unité 34 : les unités 43, 51, 52 et 54 sont
       fermées, et leurs conversations n'ont pas d'unité. Praten les liste sous leur voie, l'accueil en propose une, et
       rien ne change dans ses dossiers avant qu'elle en joue une. */
    const FOUR = { 's-huisbaas': ['leven', 43], 's-garage': ['leven', 52], 's-klacht': ['leven', 54], 's-overleg': ['werk', 51] };
    fresh();
    const ten = NL.content.scenarios.map(s => s.id).filter(id => !FOUR[id]);
    NL.state.setMeta({ reached: 33, scenariosDone: ten }); NL.content.refresh();
    ok(ten.length === 10, 'the course holds ' + ten.length + ' conversations beside the four of A2, not ten');
    ok(NL.content.frontier() === 33, 'the frontier is at unit ' + (NL.content.frontier() + 1) + ', not 34');
    const records = () => JSON.stringify(NL.content.allItems().map(it => NL.state.rec(it.id)));
    const before = records();
    const list = NL.screens.praten.render(), work = list.indexOf('<h3 class="sec">' + t.talkWork);
    Object.keys(FOUR).forEach(id => {
      const [track, n] = FOUR[id], at = list.indexOf('class="scn-card" data-scn="' + id + '"');
      ok(!NL.content.unitOpen(NL.content.units[n - 1].id), 'unit ' + n + ' is open at the frontier of unit 34, the check is hollow');
      ok(NL.content.scenario(id) && !('unit' in NL.content.scenario(id)), id + ' is not a conversation of the course without a unit');
      ok(at >= 0, 'praten does not list « ' + id + ' » for a learner at unit 34, who has played the ten');
      ok(at < 0 || (track === 'werk') === (at > work), id + ' is listed under the wrong track');
    });
    const home = NL.screens.vandaag.render(), suggested = (home.match(/data-scn="([^"]+)"/) || [])[1];
    ok(FOUR[suggested], 'the home suggestion is « ' + suggested + ' », not one of the four conversations');
    ok(NL.content.listenClips().some(c => c.id.indexOf('s-huisbaas:') === 0), 'the listening clips hold no line of « s-huisbaas »');
    ok(JSON.stringify(NL.state.meta().scenariosDone) === JSON.stringify(ten) && records() === before, 'listing the four changed scenariosDone or a record');
    let g = 0;
    NL.ui.go('scenario', 's-garage');
    while (NL.content.scenario('s-garage') && NL.screens.scenario.render('s-garage').indexOf('scn-done') < 0 && g++ < 60) {
      const h = NL.screens.scenario.render('s-garage');
      NL.screens.scenario.click({ dataset: {} }, h.indexOf('data-step="next"') >= 0 ? { step: 'next' } : h.indexOf('data-choice=') >= 0 ? { choice: '0' } : { self: '1' });
    }
    ok(NL.screens.scenario.render('s-garage').indexOf('scn-done') >= 0, '« s-garage » does not play to its end for a learner at unit 34');
    ok(JSON.stringify(NL.state.meta().scenariosDone) === JSON.stringify(ten.concat('s-garage')) && records() === before, 'playing « s-garage » did more than add its id to scenariosDone');
    console.log('  dix jouées, frontière 34 : ' + Object.keys(FOUR).length + ' conversations d’A2 listées sous leur voie, « ' + suggested + ' » proposée à l’accueil, « s-garage » jouée jusqu’au bout');
    fresh();
  }
  ```
- [ ] **Step 2: Check the batches, then Merge, twice.** Each of `node tools/content/check.js "<WS>/drafts/scenarios-a2/<batch>"` for `s-huisbaas`, `s-garage`, `s-klacht`, `s-overleg` ends `ok review.json 1 keep, 0 dispute`, exit 0: Check reads the course as task 8's Merge left it, so it refuses a conversation whose prose writes bare a word the 29 rules made Dutch of the course. If a batch is refused, or Merge prints a `fail` line (Notes), stop and return `needs ruling` with Check's or Merge's first `fail` line, as the task controller's step 2 gives for a question the brief does not answer: this task merges nothing and edits no row, and the run controller rules (Notes, « A batch the course now refuses »). Otherwise `node tools/content/merge.js . "<WS>/drafts/scenarios-a2"`: exit 0, `ok scenarios-a2 4 taken, 0 dropped`, `ok scenarios.a2.js 4 scenarios`. Run it again: the same two lines, and `md5sum src/content/scenarios.a2.js` is the same before and after (Review Focus 1). `git status` shows `src/content/scenarios.a2.js` and `test/screens.js` only (`test/tools/fanout.js` joins them at Step 5).
- [ ] **Step 3: Build, and see the test pass.** `sh build.sh`: last line starts `built (local only)`. `node test/screens.js .` ends `<s0 + 23> checks, SCREENS OK` and prints `  dix jouées, frontière 34 : 4 conversations d’A2 listées sous leur voie, « s-huisbaas » proposée à l’accueil, « s-garage » jouée jusqu’au bout` (`s-huisbaas` is the first of the four in `CONVERSATIONS` order, so it is the first one not played).
- [ ] **Step 4: `test/content.js`.** `node test/content.js . > "<WS>/tmp/content-after.txt"`; `diff "<WS>/tmp/content-before.txt" "<WS>/tmp/content-after.txt"` prints the last line only: `<c0> contrôles, CONTENU CONFORME` becomes `<c1> contrôles, CONTENU CONFORME` with `<c1>` above `<c0>` (the count grows with the file's lines and the conversations' own checks: quote it as measured, never as arithmetic; stand-in 19707 → 19837). Every other line is equal (`CONTENU — <items> éléments`, `exercices`, `explications`, `séquence`, `textes`): a conversation is not an item, no budget moves, no line of the file is edited. The tutoiement and register-label guards read `RAW.scenarios` and print no line: a *vous* fails by name.
- [ ] **Step 5: The kit suite: pin the fixture, see it fail, fix it.** The saved `fanout-before.txt` ends `<k0> contrôles, KIT CONFORME` (stand-in 972). In `test/tools/fanout.js` add, after `const CG = course(GR), ctxG = { repo: GR, course: () => CG };`, the line below, and after `const CA = course(GA), ctxA = { repo: GA, course: () => CA };` the same with `CA`:
  ```js
    same(CG.RAW.scenarios.length, 10, 'le cours de cette section est celui d’avant les conversations d’A2');
  ```
  `node test/tools/fanout.js .` now ends `<k0 + 2> contrôles, <f> ÉCHEC(S)` with `f` of 2 or more: two lines `FAIL: le cours de cette section est celui d’avant les conversations d’A2 : 14, attendu 10` (the course's 10 conversations and the four Merged; one per section) are there whatever the rows say. The other `FAIL` lines come from the rows' words and may be others or none (stand-in: three, the case `une citation qui n'est pas du néerlandais du cours est refusée dans explain` and two on « service », `scenarios[12].title`; `f` was 5). Then the fix: add `emptyScenariosA2(dir);` to `beforeA2` after `emptyGrammarA2(dir);` and `emptyScenariosA2(GA);` after `emptyGrammarA2(GA);`, each with a French comment above it saying that the cases read the course before the conversations. Run again: it ends `<k0 + 2> contrôles, KIT CONFORME` (stand-in 974; about 70 s). No other section of the file reads the real conversations.
- [ ] **Step 6: Smoke, journey, engine, learner pass, three small suites.** One at a time; `smoke` and `journey` in the background into a file in `<WS>/tmp`.
  - `node test/smoke.js . > "<WS>/tmp/smoke-after.txt"` ends `ALL CHECKS PASSED` (about 4 min), and `diff` with `smoke-before.txt` prints two lines only: `scenarios       <n>, steps <s>` becomes `scenarios       <n + 4>, steps <s'>` and `listen clips    <l>` becomes `<l'>`, with `<s'>` above `<s>` and `<l'>` above `<l>` (the rows' own; stand-in `10, 71` → `14, 95` and `35` → `47`). No literal to edit.
  - `node test/journey.js .` ends `<j1> checks, NO PROBLEMS`, `<j1>` above `<j0>`, the count in the last line of `<WS>/tmp/journey-before.txt` (stand-in 2908 → 2937; about 100 s): section 5 prints 14 lines `   s-… <n> steps, <m> spoken turns` (10 + 4), the last four `s-huisbaas`, `s-garage`, `s-klacht`, `s-overleg`, and no line contains `never reached the end` or `not every scenario`.
  - `node test/engine.js .` ends `362 checks, ENGINE OK` and `diff` of its output with `engine-before.txt` is empty: a conversation is not an item.
  - `node test/tools/learner-pass.js .` ends `24 checks, LEARNER PASS TOOLS OK`. `node test/dehet.js .` ends `DE/HET : TOUT EST CONFORME`; `node test/sim.js .` ends `ALL FLOWS OK`.
  - `node test/tools/check-files.js .`: `diff` of its output with `files-before.txt` shows the `sentences.tsv` and `prose.tsv` lines and the last line only: `glosses + sentences + prose = <n1> ; owed() liste <n1 + 9> endroits (<gl> de gloses, 9 d’alias)`, `<gl>` and the `9` equal to the saved line, `<n1>` above the saved `<n0>` (stand-in 6802 → 6884).
- [ ] **Step 7: The reading page.** `node tools/content/reading.js . "<WS>"` (writes nothing, exit 0) prints, for the kind, `## scenarios-a2`, `4 rows: 4 taken, 0 dropped. Listed: 0 ruled, 4 read whole, 0 sampled of 0 others.`, and under each of the four `course-written; kept by the first reader` and a `row:` line.
- [ ] **Step 8: `test/lang.js`, once, in the background.** `node test/lang.js . > "<WS>/tmp/lang-9.txt" 2>&1`, nothing else running (about 12 minutes). Expected last line `<c> contrôles, LANGUE CONFORME`, `<c>` above the count task 8's run printed (section 7 walks the 14 conversations to `scn-done` in both languages, and 6d reads their prose; the writer's stand-in run printed 34599 after 34384). A `FAIL` line names a row: stop and return `needs ruling` with the line and the row's `id`; this task edits no row.
- [ ] **Step 9: Commit.** `git add src/content/scenarios.a2.js index.html artifact.html test/screens.js test/tools/fanout.js`, never `git add -A`; message `feat(content): Merge scenarios-a2, open from the start; the kit suite's fixtures read the course before A2's conversations (#{T-a2-rules})`, no other line. `git status` then shows no tracked change, and a second `sh build.sh` leaves both pages unchanged.

Done when: `node test/screens.js .` ends `SCREENS OK` with the Review Focus 3 case seen red before Merge; the second Merge changed no byte; `content` ends `CONTENU CONFORME` with every other line of its output equal to the saved one; `smoke` prints `scenarios       <n + 4>` and passes; `journey` plays 14 conversations; `fanout` ends `<k0 + 2> contrôles, KIT CONFORME` after its two assertions were seen red on the old code; `engine`, `learner-pass`, `lang` pass; and the full suite, which the task controller's verifier runs before the commit, is green. The report gives the measured `steps` and `listen clips`. After the verifier's pass, the task controller writes `suite length task 9: <s> s` in its ledger entry: the difference in seconds of `stat -c %Y "<WS>/tmp/verify.sh" "<WS>/tmp/suite.txt"`, run right after that pass, before any later verifier rewrites them (task 10 reads it).

### Task 10: The learner pass over 51 rules and 14 conversations; the docs

Class: mechanical
Ticket: {T-a2-rules}
Promises: none
Why: D44, D46, D48, calls 5 and 10. The learner pass reads the chips and the conversations from the course, so 29 more rules and four more conversations should need nothing: the task shows it, and fixes with a red test whatever it finds. The docs still quote the course as 1 795 items with no A2 grammar and no A2 conversation, and omit the guards both Checks gained; the suite-length sentence changes only on a measured move.

Files:
- Modify: `CLAUDE.md` (the two paragraphs on the `grammar` and `scenarios` Merges, Step 5), `TESTING.md` (eleven places, Step 6), `test/tools/learner-pass.js` (one assertion, Step 3).
- Modify only if the measured suite moved (Step 4): `test/hooks.js`, `docs/agents/plan-runs/run-controller.md`, `one-session.md`, `task-controller.md`, `CLAUDE.md`.
- Modify only on a red of Step 1: `tools/learner-pass/rules.js` or `corners.js`, with `test/tools/learner-pass.js`.

Interfaces:
- Consumes: the course after tasks 8 and 9; the ledger's notes `suite length task 8: <s> s` and `suite length task 9: <s> s`; the `test/pace.js` comment line with « avec les règles d'A2 du plan 5b2 ».
- Produces: nothing a later task reads. The note `suite length task 10: <s> s` is the task controller's, written after the verifier's pass at task 10 (Done when); nothing in this task reads it, and the run's final report gives the three notes.

Notes:
- **The tools need no change, and the pins hold.** `test/tools/learner-pass.js` pins no count and no id; its count (24 checks) does not move: Step 3 extends one assertion.
- **A closed unit's chip** (Review Focus 4). `rules.js` opens the page as a new learner, so every A2 card is closed when its chip is tapped, and `src/ui/home.js` shows the chip on a closed card: the `RULES` line's two `<c>` are equal. Step 2 shows the cards closed, Step 3 pins the tool.
- **Left alone:** `README.md` « État » (the release's, after 5b4), `GLOSSARY.md`, `ATTRIBUTION.md`, `tools/learner-pass/README.md`, `docs/agents/` but Step 4's waits. `TESTING.md`'s numeral-reader sentence is task 1's.

- [ ] **Step 1: Show the tools follow the course.** If `tools/learner-pass/node_modules` is missing, `npm ci --ignore-scripts` in `tools/learner-pass/` first. One pass at a time, in Edge, the variable on the command line (an `export` does not carry over): `LEARNER_PASS_CHANNEL=msedge node tools/learner-pass/rules.js . > "<WS>/tmp/rules-10.txt" 2>&1` (about 20 s), then `LEARNER_PASS_CHANNEL=msedge node tools/learner-pass/corners.js . > "<WS>/tmp/corners-10.txt" 2>&1` (about four minutes: in the background, reading the file when it ends). Expected, with `<g>` = `grep -c "id: '" src/content/grammar.a2.js` (the rules taken: 29 when none is dropped) and `<r>` = 22 + `<g>` (51 then):
  - `grep -cE "^RULES <r> \(([0-9]+) chips on the leerpad; the course lists <r> rules on \1 unit cards\)$" "<WS>/tmp/rules-10.txt"` (with `<r>` written as its number) prints `1`; `grep -c "^  RULE " …` prints `<r>`; `grep "^  RULE " … | grep -vc " ok$"` prints `0`; the last line is `EVERY RULE SHEET OPENS`; `grep -c PROBLEM` prints `0`.
  - The `<g>` A2 sheets are among them: `node -e "const f=require('fs'),s=f.readFileSync('src/content/grammar.a2.js','utf8'),t=f.readFileSync(process.argv[1],'utf8');const ids=[...s.matchAll(/id: '([^']+)'/g)].map(m=>m[1]);console.log(ids.length,ids.filter(i=>t.indexOf('  RULE '+i+' «')<0).join(' ')||'all sheets listed')" "<WS>/tmp/rules-10.txt"` prints `<g> all sheets listed`.
  - `grep -c "^CONVERSATION " "<WS>/tmp/corners-10.txt"` prints `14`; `grep -c "^  pass "` and `grep -c "^  finished after"` print the same number; `grep -c "NOT FINISHED\|NO STEP"` prints `0`; the last line is `LISTENING, CONVERSATION AND CHALLENGE PLAY THROUGH`; `grep -c PROBLEM` prints `0`; the same `node -e` with `scenarios.a2.js`, the test `t.indexOf('CONVERSATION '+i+'\n')<0` and the fallback `'all four played'` prints `4 all four played`.
  A `PROBLEM:` line is read as `tools/learner-pass/README.md` says (« Reading a fault »). A `harness` fault is the tool's: red first in `test/tools/learner-pass.js`, then the tool, then green. An `app` fault is gate 11's: return `needs ruling` with the line.
- [ ] **Step 2: Show the A2 cards are closed when their sheets open.** `node -e "const b=require('./test/lib/browser');const B=b.open({root:process.cwd(),seed:b.SEED,now:Date.UTC(2026,11,1,9)});const N=B.NL;const g=N.content.units.filter(u=>(u.grammar||[]).length);console.log('A2 with rules',g.filter(u=>u.n>=35).length,'A2 closed',g.filter(u=>u.n>=35&&!N.content.unitOpen(u.id)).length)"` prints `A2 with rules <c> A2 closed <c>`, the two equal and not `0`: every A2 unit with a rule is closed for a new learner, and Step 1 opened all their sheets (21 each, for the plan's 29 rules).
- [ ] **Step 3: Pin that the tool reads closed units too (test first).** In `test/tools/learner-pass.js`, the assertion with `/NL\.content\.units\.forEach/.test(src)` gains `&& !/unitOpen/.test(src)`, and its message reads `rules.js reads the chips from the page and the expected count from every unit of the content, open or not, and names no rule`. Red: make `rules.js` skip a closed unit (`NL.content.units.forEach(u => NL.content.unitOpen(u.id) && (u.grammar || []).forEach(id => {`): `node test/tools/learner-pass.js .` prints `  FAIL: ` and that message, then `24 checks, 1 FAILED`. Undo it (`git checkout -- tools/learner-pass/rules.js`): `node test/tools/learner-pass.js .` ends `24 checks, LEARNER PASS TOOLS OK`.
- [ ] **Step 4: The suite's length.** `grep "suite length task" "<WS>/progress.md"` prints the notes of tasks 8 and 9; one missing: return `needs ruling`, never guess. `<L>` = the longer of the two, in seconds divided by 60, rounded up. `grep -n "LONGEST_SUITE_MIN = \|After a cut-off, wait" test/hooks.js docs/agents/plan-runs/run-controller.md` shows today's pin, 99 min, and wait, 110.
  - `<L>` of 99 or less: edit nothing; the report says « suite length: tasks 8 and 9 `<s>` and `<s>` s, longest `<L>` min, within the 99 pinned ».
  - `<L>` of 120 or more: return `needs ruling`. The run controller is given both notes, `<L>`, the `<W>` and `<S>` the rule below would give (`<S>`: the nearest ten in words) and the question « is a suite twenty minutes longer than measured a growth to pin or a fault to diagnose first? »; it rules (D61) and logs the ruling.
  - `<L>` from 100 to 119: `<W>` = the next multiple of ten that is at least `<L>` + 10; `<S>` = `<L>` to the nearest ten, half up, in words: `a hundred` (100 to 104), `a hundred and ten` (105 to 114), `a hundred and twenty` (115 to 119). The `CLAUDE.md` sentence changes only from 105.
    Red first, in `test/hooks.js`: `const LONGEST_SUITE_MIN = <L>;`; add `plan 5b2 : <m> min <s> s` (the longer note) to the comment above it; in the `rcLongest` and `tcLongest` regexps `([a-z-]+)` becomes `([\w-]+)` (a wait above 99 is written in digits); only when `<S>` is not `a hundred`, the regexp on `CLAUDE.md` reads `about <S> minutes on the maintainer's desktop and about ninety on CI`. `node test/hooks.js .` prints `FAIL: run-controller.md (99) et task-controller.md (99) donnent la plus longue suite mesurée, <L> min`, with, each when it applies, `FAIL: run-controller.md garde dix minutes de marge…` (`<L>` above 100), `FAIL: run-controller.md attend après une coupure plus longtemps…` (`<L>` 110 or more) and `FAIL: CLAUDE.md donne la durée mesurée de la suite` (`<S>` changed); then `<k> CHECK(S) FAILED` (`<k>` = those lines), exit 1.
    Green: `run-controller.md`: `wait 110 minutes first` becomes `wait <W> minutes first`, `up to ninety-nine minutes on the maintainer's desktop` becomes `up to <L> minutes on the maintainer's desktop`; `one-session.md`: `(110 minutes' wait` becomes `(<W> minutes' wait`; `task-controller.md`: `background suite for up to ninety-nine minutes` becomes `background suite for up to <L> minutes`; `CLAUDE.md`: `The suite takes about a hundred minutes` becomes `The suite takes about <S> minutes` (only when `<S>` changed). `node test/hooks.js .` prints `cut-off wait    <W> min (run-controller.md), <W> min (one-session.md)`, no `FAIL`, `ALL CHECKS PASSED`.
- [ ] **Step 5: `CLAUDE.md`, the Merge-written files.** Replace the two paragraphs that start `The `grammar` kind's Merge (` and `The `scenarios` kind's Merge (` (they sit between « The same rule: a word changes … » and « The `phrases` kind's Merge ») with, written with the two-space indent of the paragraphs around them:
  ```
  The Merges of the `grammar` and `grammar-a2` kinds (`tools/content/kinds/grammar.js`, `grammar-a2.js`, both built
  by `tools/content/lib/grammar.js`) also each write a file whole: `src/content/grammar.a1c.js`, the 13 rules
  that `src/content/grammar.js` lacks, and `src/content/grammar.a2.js`, the 29 rules of units 35 to 55, from the
  kind's `RULES` and the accepted rows; the page lists each on its unit at load. A rule changes through its row,
  and its id never changes.
  The Merges of the `scenarios` and `scenarios-a2` kinds (`tools/content/kinds/scenarios.js`, `scenarios-a2.js`,
  both built by `tools/content/lib/scenarios.js`) likewise write `src/content/scenarios.a1c.js` and
  `src/content/scenarios.a2.js` whole, from the kind's `CONVERSATIONS` and the accepted rows: A2's four
  conversations, open from the start like the rest. A conversation changes through its rows, never by hand.
  ```
  `29` is `grep -c "id: '" src/content/grammar.a2.js`; a different number there is the number to write.
- [ ] **Step 6: `TESTING.md`.** Each old text below occurs once (`grep -c` says 1); the file is LF. `<items>` = the number in `node test/content.js . | grep "^CONTENU"` (1 795 + `<g>`, written `1 824` when all 29 are taken, a space before the last three digits); `<peak> sur <T> (plafond <cap>)` = the figures in `grep -n "avec les règles d'A2 du plan 5b2" test/pace.js`; `<date>` = `git log -1 --format=%cs --grep="Merge grammar-a2"`, written in French (`11 décembre 2026`).
  - `fanout.js` row, the old text `et son Merge de bout en bout ; `scenarios`` (the bare phrase occurs twice on that line) becomes `et son Merge de bout en bout ; `grammar-a2`, bâti par la même usine (`tools/content/lib/grammar.js`) sur les 29 règles des unités 35 à 55 : l'usine rend `grammar.a1c.js` à l'octet, les ids de `grammar.js` et de `grammar.a1c.js` sont fixés (un id repris est refusé par Split, Check et Merge, en nommant son fichier), une règle qui nomme `gaps` (*g-deze-die* : *hetzelfde*, qu'aucun lexique n'enseigne) refuse la ligne dont aucun exercice n'a ce mot pour trou, et son Merge récrit `grammar.a2.js` ; son Check, celui de l'usine, refuse aussi un mot néerlandais que la ligne ajoute au cours et que la prose plus ancienne écrit nu (*service*, *correct*…) ou qu'une exception de `QUOTE_OK` (`test/lib/quoted.js`) excuse (6d.4 et 6d.3 de `lang.js`), « hoe lang » en deux mots, une étiquette de registre de l'anglais (« (formal) » ou « (informal… ») qui n'est pas celle que le français d'un « u » appelle (dans l'exemple et dans chaque exercice) et des chiffres ou des `{jetons}` qui diffèrent entre le français et l'anglais du titre, de la règle ou de l'explication (`content.js`) ; `scenarios``.
  - Same row, the old text `son Merge qui récrit `src/content/scenarios.a1c.js` ; `phrases`` becomes `son Merge qui récrit `src/content/scenarios.a1c.js` ; `scenarios-a2`, bâti par la même usine (`tools/content/lib/scenarios.js`) sur les 4 conversations d'A2 (D48), au niveau A2 et sans unité (D22) : l'usine rend `scenarios.a1c.js` à l'octet, les ids de `scenarios.js` et de `scenarios.a1c.js` sont fixés (Split et Merge refusent un id repris en nommant son fichier), son Merge récrit `scenarios.a2.js`, et son Check, celui de l'usine, refuse aussi un français adressé à l'apprenant (le blurb, l'outro, la consigne, l'indice, la note d'un choix) qui vouvoie (les conversations disent « tu », #135 ; les répliques des personnages ne sont pas lues), une étiquette de registre de l'anglais qui n'est pas celle que le français d'un « u » appelle, « hoe lang » en deux mots et un mot néerlandais que la ligne ajoute au cours et que la prose plus ancienne écrit nu ou qu'une exception de `QUOTE_OK` excuse ; `phrases``.
  - Same row: `les cinq fichiers qu'un Merge écrit entiers (`lexicon.a1c.js`, `lexicon.a2.js`, `grammar.a1c.js`, `scenarios.a1c.js`, `phrases.a1c.js`)` becomes `les sept fichiers qu'un Merge écrit entiers (`lexicon.a1c.js`, `lexicon.a2.js`, `grammar.a1c.js`, `grammar.a2.js`, `scenarios.a1c.js`, `scenarios.a2.js`, `phrases.a1c.js`)`.
  - Passe d'apprenant paragraph: `plusieurs unités a plusieurs pastilles et une seule feuille ; une fin` becomes `plusieurs unités a plusieurs pastilles et une seule feuille, et celles d'une unité encore fermée, comme les unités d'A2 le premier jour, s'ouvrent aussi ; une fin`.
  - Pace paragraph: `et 1 317 sur 1 952 (plafond 1 464) avec la séance qui suit l'arriéré. Ces pics` becomes `et <peak> sur <T> (plafond <cap>) avec la séance qui suit l'arriéré, une fois les règles d'A2 du plan 5b2 fusionnées (1 317 sur 1 952, plafond 1 464, avant elles). Ces pics`.
  - `ses 1 952 éléments (comptés le 8 décembre 2026 par` becomes `ses <T> éléments (comptés le <date> par`, and `sont les 1 795 du cours, et 157 repris avec un suffixe` becomes `sont les <items> du cours, et <T − items> repris avec un suffixe`.
  - `antisèches ne passent pas par le contrôle d'orthographe ; les quatre conversations du` / `genre `scenarios` y passent, par son Check.` (two lines) becomes `…; les huit conversations des` / `genres `scenarios` et `scenarios-a2` y passent, par leur Check.`; and `ce sont les 17 lignes du genre `grammar` et du genre `scenarios`, les 13 tâches de` becomes `ce sont les 50 lignes des genres `grammar`, `grammar-a2`, `scenarios` et `scenarios-a2` (13, 29, 4 et 4), les 13 tâches de` (50 = 13 + 29 + 4 + 4: `node -e "const k=n=>require('./tools/content/kinds/'+n);console.log(k('grammar').RULES.length,k('grammar-a2').RULES.length,k('scenarios').CONVERSATIONS.length,k('scenarios-a2').CONVERSATIONS.length)"` prints `13 29 4 4`).
  - First « Encore ouvert » bullet: `Le contenu reste le plafond : 1 795 éléments, de niveau A1 et A2` becomes `… : <items> éléments, …`; `(Merge words-a2 du plan 5b1) et leurs explications (Merge explanations du plan 5b1), mais ni grammaire, ni conversations, ni phrases, ni exemples, ni formes flamandes, ni tâches libres, ni texte avant les plans 5b2 à 5b4 ;` becomes `(Merge words-a2 du plan 5b1), leurs explications (Merge explanations du plan 5b1), leurs <g> règles de grammaire (unités 35 à 55, Merge grammar-a2 du plan 5b2) et quatre conversations (Merge scenarios-a2 du plan 5b2), mais ni phrases, ni exemples, ni formes flamandes, ni tâches libres, ni texte avant les plans 5b3 et 5b4 ;`.
  - The sentence that gives the third exception of `AHEAD_BUDGET` (`de 136 à 150, avec les mots d'A2 (plan 5b1, D52)`): `grep -n "AHEAD_BUDGET = " test/content.js` gives `<A>`. At 150, nothing. Above 150: `150 phrases d'exemple (`AHEAD_BUDGET`)` becomes `<A> phrases d'exemple (`AHEAD_BUDGET`)`, `Le premier a fait trois exceptions` becomes `Le premier a fait quatre exceptions`, and after `avec les mots d'A2 (plan 5b1, D52), qui en empruntent d'autres.` add ` Il est monté une quatrième fois, de 150 à <A>, avec les règles d'A2 (plan 5b2, D52), dont les exercices en empruntent aussi.` Below 150: return `needs ruling`.
  - Check, not edit: `grep -c "qu'elle lise un nombre écrit en un seul mot (`numeral`" TESTING.md` prints `1` (task 1).
  Then `grep -n "1 795\|les quatre conversations du\|17 lignes\|ni grammaire" TESTING.md` prints nothing, and `grep -c "1 952" TESTING.md` prints `1` (the pace paragraph's « avant elles »).
- [ ] **Step 7: Run and commit.** `node test/hooks.js .` ends `ALL CHECKS PASSED`; `node test/tools/learner-pass.js .` ends `24 checks, LEARNER PASS TOOLS OK`. `test/lang.js` reads neither doc and `test/content.js` names them in one comment (`grep -l "TESTING.md\|CLAUDE.md" test/*.js` also lists `test/hooks.js`, which reads `CLAUDE.md` and is run above): neither of the two is run. `git add CLAUDE.md TESTING.md test/tools/learner-pass.js`, plus, only if Step 4 or Step 1 changed them, `test/hooks.js docs/agents/plan-runs/run-controller.md docs/agents/plan-runs/one-session.md docs/agents/plan-runs/task-controller.md` or `tools/learner-pass/rules.js tools/learner-pass/corners.js`; never `git add -A`. Message, one line: `docs: the Merge-written files gain grammar.a2.js and scenarios.a2.js, TESTING.md counts A2's rules and conversations and the guards both Checks gained, and its stale item counts (#{T-a2-rules})`.

Done when: every check of Step 1 holds; Step 2 prints two equal non-zero numbers; `node test/hooks.js .` ends `ALL CHECKS PASSED` and `node test/tools/learner-pass.js .` `24 checks, LEARNER PASS TOOLS OK`; the `grep` of Step 6 prints nothing; the report names the suite length (`<L>`, and whether the sentence moved) and `<items>`, `<T>`, `<A>`. After the verifier's pass, the task controller writes `suite length task 10: <s> s` in its ledger entry: the difference in seconds of `stat -c %Y "<WS>/tmp/verify.sh" "<WS>/tmp/suite.txt"`, run right after that pass, before any later verifier rewrites them.

**The proof.** Copy `$T/proofs/fix10-ember`: `task-1` to `task-5`, `task-8`, `task-9` by `am -3` (stand-ins: seven hand rules, four hand conversations; 29 rules, 14 conversations, 1,802 items), then this commit, exported as `parts\patches\task-10.patch` (applies by `am -3` on that base, empty diff). Edge: `rules.js` exit 0 in 19 s, `RULES 29 (34 chips on the leerpad; the course lists 29 rules on 34 unit cards)`; `corners.js` measured on the same course: 223 s, 14 blocks, 32 passes, 32 `finished after`. Step 2 printed `A2 with rules 5 A2 closed 5`; Step 3 red `24 checks, 1 FAILED`, green `24 checks, LEARNER PASS TOOLS OK`. Step 4 on a scratch branch (made-up 6 700 s and 6 720 s: `<L>` 112, `<W>` 130, `<S>` `a hundred and ten`): four `FAIL` lines, `4 CHECK(S) FAILED`; green `cut-off wait    130 min (run-controller.md), 130 min (one-session.md)`, `ALL CHECKS PASSED`. Step 6's figures (1 802, 1 959, 1 321, 1 469, 12 décembre 2026) are the stand-in's. Not proved: a real suite length, `progress.md`, `<A>` above 150.

### Task 11: GATE: the learner pass in Edge, the reading page, the budgets

Class: gate
Ticket: none
After: 1, 2, 3, 4, 5, 8, 9, 10
Show: the lines below, which the run controller writes to `<WS>/tmp/gate-11.sh` and runs with `sh "<WS>/tmp/gate-11.sh" > "<WS>/tmp/gate-11.md" 2>&1` in the run's worktree (`run-notes.md`, « The shell »):
```
export LEARNER_PASS_CHANNEL=msedge
echo "## build"
sh build.sh 2>&1
git status --short -- index.html artifact.html 2>&1
echo "## days"
node tools/learner-pass/days.js . 2>&1
echo "## corners"
node tools/learner-pass/corners.js . 2>&1
echo "## sweep"
node tools/learner-pass/sweep.js . 2>&1
echo "## rules"
node tools/learner-pass/rules.js . 2>&1
echo "## reading"
node tools/content/reading.js . "<WS>" 2>&1
echo "## budgets"
node test/content.js . 2>&1 | grep -E "^CONTENU |^  (exercices|explications|séquence|textes) |contrôles|FAIL|CRASH"
```
Ask: « Does `## build` of <WS>/tmp/gate-11.md hold one `built (local only) …` line and nothing under it? Is there a `PROBLEM:` line in `## days`, `## corners`, `## sweep` or `## rules`, or a line starting `fail ` under `## reading`? Does `## days` end with `THE STUDY DAYS PLAY THROUGH`, `## corners` with `LISTENING, CONVERSATION AND CHALLENGE PLAY THROUGH`, `## sweep` with `EVERY TAP DOES SOMETHING` and `## rules` with `EVERY RULE SHEET OPENS`? Does `## corners` hold 14 `CONVERSATION <id>` blocks, with as many `  pass ` lines as `  finished after` lines, and does `## rules` open with `RULES <r> (<c> chips on the leerpad; the course lists <r> rules on <c> unit cards)` and hold <r> `  RULE <id>` lines, each ending ` ok`? Under `## reading` (up to `## budgets`), are two kinds listed, `## grammar-a2` with a count line `<n> rows: <t> taken, <d> dropped.` and `## scenarios-a2` with one, each followed by `Listed: <k> ruled, <w> read whole, 0 sampled of 0 others.` where `<k>` + `<w>` = `<t>`, and does each match that kind's rows in the ledger (the Batches table: `<n>` the sum of their `Rows`, `<t>` the sum of their `Kept`, `<d>` = `<n>` − `<t>`; 29 and 4 rows when nothing is dropped, so 33 rows read whole or ruled, none sampled)? Does `## budgets` hold a `CONTENU` line that ends `<1795 + g> éléments`, `exercices       <e> construits, 0 échec(s), 3 échelon(s) de secours`, `explications    0 / <1795 + g> …` ending `(budget 0)`, `séquence        <A> / 1518 …` ending `(budget <A>)`, `textes          34 / 56 unités, 2958 mots, 5 mots hors cours au plus chacun`, no `FAIL:` line, and end with a line `<v> contrôles, CONTENU CONFORME`, where `g` is the `taken` of `## grammar-a2`'s count line (29 when nothing is dropped), `r` is 22 + `g` (51 when nothing is dropped) and `A` the number after `const AHEAD_BUDGET =` in `test/content.js` (the figure task 8 wrote there), `1518` being the count the course has had since plan 5b1, which no rule changes? » The run controller answers it, on the maintainer's behalf (D62), as « Then » says.
Answer to: Rulings

Why: the maintainer asked on 25 October 2026 for a hands-on learner pass in a real browser before every learner's check (D58); this is the last task of plan 5b2 before its draft pull request into `phase-5b`. `## build` rebuilds first: tasks 8 and 9 committed both pages and task 10 touches docs alone, so a file `git status` lists means a task left them stale. The scripts play from day 1, so units 35 to 55 are 21 more units with rule chips behind unit 34 and the four conversations are open (D22): what they check is that every sheet and every conversation works on the page. Whether a rule is true, a drill natural or a conversation Flemish is read on `## reading`, the maintainer's reading list (D15): every row of both kinds is `course-written`, so all 33 are on it whole. `reading.js` prints the page (it writes nothing) and runs each batch's Check again, so a `fail` line means a kind changed after its Merge. `## budgets` is the counts pinned both ways: a moved count prints a `FAIL:` line.

Notes:
- **`## reading`.** Both kinds have `readWhole: 'course-written'`: no row is sampled, so `0 sampled of 0 others`. A row ruled by the run controller is listed as `ruled` instead of `read whole`: `<k>` + `<w>` stays `<t>`. The page is the list: the seven register points (D65: *ik had graag*, *ik wou graag* and *ge zoudt beter* in `g-zou`, *niet moeten* and *moogt* in `g-mag-niet`, *waar dat hij woont* in `g-indirecte-vraag`, *groter als* in `g-vergrotend`, *binnen een week* in `g-geleden`, *ge* with *u* in `g-wederkerend`, *pijn aan de knie* in `g-mijn-hand`) are judged there, by the maintainer, after the run.
- **What moves, and what does not.** Fixed: the Ask's pins (`RULES <r> (`, 14 blocks, `3 échelon(s) de secours`, `budget 0`, `34 / 56`, `2958`: no task of this plan touches `texts.js`). Moving: the byte counts, the `DAY` lines, the turns of each conversation, `TAPPABLE PER SCREEN (<n>)` and its `leerpad` count (51 rules put more chips on the path), `<v> contrôles`, `exercices <e>`.
- **Time.** About ten minutes: 622 s and 626 s measured on the copy, the second beside another pass. A Show again costs the same; the fix loop runs it up to twice. Never beside the suite or another long test, `wait-suite.sh` first.

Then: a Rulings line for the gate (its question, the answer, « (on the maintainer's behalf) »), and the gate `done`, except in the first branch:
- **Show cannot start** (`Cannot find module 'playwright-core'`, or Playwright's error naming the `msedge` channel, under a script's heading). The set-up is incomplete, not a fault: no subagent, no Rulings line; the run stops, the run controller sends the maintainer the error lines (push notification), the gate stays `in progress`.
- **Every check holds.** The answer is « nothing ». The Rulings line copies the `RULES` line, the `CONTENU`, `exercices`, `explications`, `séquence` and `textes` lines and the `contrôles` line, and says that the 33 rows stay on the maintainer's reading list (D15), `<WS>/tmp/gate-11.md` `## reading`, the seven register points among them.
- **`## build` lists a file.** One task controller (`sonnet`, description `task 11`) commits the two rebuilt files alone (`git add index.html artifact.html`); no red test (the build is the check); Show again into `<WS>/tmp/gate-11-closing.md`.
- **A script with no closing line, or a block missing** (fewer than 14 `CONVERSATION` blocks, fewer than <r> `RULE` lines, a pass without `finished after`, no `RULES <r> (`). A crash prints only its error. A fault to confirm, as a `PROBLEM:` line is, with the script's last lines.
- **A `fail ` line under `## reading`, or a count line off the ledger.** A workspace changed after its Merge: the Rulings line names kind, batch and line. One task controller (`sonnet`, description `task 11`) has its implementer run `node tools/content/merge.js . "<WS>/drafts/<kind>"` in the worktree, then `test/content.js`, `test/lang.js` and `test/tools/fanout.js`, each alone, and `sh build.sh`, and commits what Merge changed with both pages; Show again into `<WS>/tmp/gate-11-closing.md`. If Merge changes nothing, the Batches row is wrong: no commit, and the Rulings line quotes Merge's `ok` line.
- **`## budgets` with a `FAIL:` line, an `ÉCHEC(S)` count, a pinned line off the Ask, or no `contrôles` line.** The tree moved after tasks 8 and 9. A `FAIL:` naming `AHEAD_BUDGET` goes to task 8's rows (a rule changed), `UNEXPLAINED_BUDGET`, `HOLLOW_BUDGET` or `TEXTLESS_BUDGET` to the task that moved it: a fault to confirm, quoted, never a budget raised.
- **`PROBLEM:` lines and faults: the fix loop.** One background subagent (`sonnet`, description `task 11`) confirms each by hand as `tools/learner-pass/README.md` (« Reading a fault ») says, in at most 10 lines: `harness` or `app` and why. A `harness` verdict goes in the Rulings line with its reason; nothing is fixed. An `app` fault is fixed in this run, one at a time:
  1. A test that fails on the old code, first (`CLAUDE.md`), its line quoted: `test/tools/learner-pass.js` when the fault is a judge's, `test/content.js`, `test/lang.js` or `test/tools/fanout.js` when it is the course's, else the one script's `PROBLEM:` line on the old code, said to be the red.
  2. The fix by the file's owner. A rule or a conversation is fixed through its row, in place in `<WS>/drafts/<kind>/<batch>/draft.json` (or `retry.json`, `change.json`, as the row's ruling says), then `node tools/content/check.js "<WS>/drafts/<kind>/<batch>"` and the kind's Merge again (Check does not re-check a reader's `keep`: the Rulings line names the row and its edit); never a hand edit of `grammar.a2.js` or `scenarios.a2.js`, and a rule or a conversation is never changed to another id. Code in `src/` or `tools/learner-pass/`: an implementer on `sonnet`.
  3. `sh build.sh`; the test files the fix touches or names, each alone, green; the one script that printed the fault, alone: its closing line, no `PROBLEM:`. Verified and reviewed as any task (`task-controller.md`), then committed with what Merge changed and both pages.
  4. A fix that changes `src/` (the Merge-written files are `src/`): Show again whole into `<WS>/tmp/gate-11-closing.md` (the run file's `Learner pass:` line), then `-closing-2.md`, each answered the same way, until one prints no `PROBLEM:` or `fail ` line and every closing line. A fault that survives its second fix needs a decision.
  The Rulings line lists each fault, its verdict and the commit that fixed it.
- **A decision no document holds** (a register point whose wording is in doubt, a change to `src/core/`, a stored field, the scheduler, a change to an A1 rule or conversation, whose files D44 keeps): not guessed. The run controller writes the question in the Rulings line, tells the maintainer with a push notification and carries on: the gate is `done`, the fault named in the Rulings line and in the final report, and in the pull request body (written, not created, as below).
- **The draft pull request, last,** once the gate is `done` and the closing review has run (and the Show again into `<WS>/tmp/gate-11-closing.md`, if a closing task or a fix changed `src/`). The run controller checks `git status --short` is empty and `git push origin HEAD:phase-5b2` is up to date; one plain subagent (`sonnet`, description `task 11`) writes `<WS>/tmp/pr-5b2.md` from the ledger and the last Show: four lines on what the plan did (the spelling guard that reads a number in one word; the two kinds `grammar-a2` and `scenarios-a2` from their factories, with the guards both Checks gained; 29 rules on units 35 to 55; four conversations, open from the start), the counts as printed, the Rulings it holds, and that the 33 rows are the maintainer's to read, with the seven register points, kept outside the repository; the last line `Closes {T-a2-rules}, {T-kit-guards}`. No local path, no attribution line of any kind. **The run controller does not run `gh pr create` before the maintainer's yes** for this one draft pull request. The header's « Branches » is not a standing yes: in plan 5b1's run the draft pull request was opened only after the maintainer answered « Yes » to « Shall I open the draft pull request now? ». The run controller sends a push notification (« gate 11 done; draft pull request `phase-5b2` into `phase-5b` waits for your yes ») and keeps the gate `done`. Its final report names the paths `<WS>/tmp/gate-11.md` (its `## reading` is the reading list: the 33 rows are read there, D15) and `<WS>/tmp/pr-5b2.md`, and `<WS>/tmp/gate-11-closing.md` (and `-closing-2.md`) when a Show ran again after a fix that changed `src/`; it lists, from the ledger's Rulings, every ruling that touched one of the seven register points, each with its rule's id. Only after the yes: `gh pr create --repo dahyousef/Vlaams --draft --base phase-5b --head phase-5b2 --title "Phase 5b2: A2's rules and conversations (#12)" --body-file "<WS>/tmp/pr-5b2.md"`, then `gh pr view --json baseRefName,isDraft` must say `phase-5b` and `true`. It never opens a pull request into `main`, never marks one ready, never merges, and never pushes to `phase-5b` or `main`: those are the maintainer's.

**The proof.** On a copy of `2742045` with `task-1` to `task-5`, `task-8`, `task-9` and `task-10` applied by `am -3` (stand-ins: seven hand rules, four hand conversations, so 29 rules, 14 conversations, 1,802 items; the run has 51, 14 and 1,824), the Show above ran whole in Edge, in the background into a file: exit 0, 622 s and 626 s (the second beside another pass), no `PROBLEM:` line, no `fail ` line. `## build`: one `built (local only) …` line, nothing under it. The four closing lines printed. `## corners`: 14 `CONVERSATION <id>` blocks, 32 `  pass ` lines and 32 `  finished after` lines. `## sweep`: `TAPPABLE PER SCREEN (390) {"vandaag":12,"leerpad":41,…}`. `## rules`: `RULES 29 (34 chips on the leerpad; the course lists 29 rules on 34 unit cards)` and 29 `  RULE <id>` lines, all ending ` ok`. `## reading`: `7 rows: 7 taken, 0 dropped. Listed: 0 ruled, 7 read whole, 0 sampled of 0 others.` and `4 rows: 4 taken, 0 dropped.` with the same `Listed:` form. `## budgets`: `CONTENU — 1802 éléments`, `explications 0 / 1802`, `séquence 150 / 1518 (budget 150)`, `exercices … 3 échelon(s) de secours`, `textes 34 / 56 unités, 2958 mots` and `19837 contrôles, CONTENU CONFORME`. Not proved: the real 29 rules and their sheets at 390 px, a `PROBLEM:` line or a `fail ` line (none occurred, so the fix loop and the pull request were not run), the `gh` lines (nothing on GitHub), the ledger's Batches comparison.

```
Gate: task 11 — after 1, 2, 3, 4, 5, 8, 9, 10 — show: export LEARNER_PASS_CHANNEL=msedge; echo "## build"; sh build.sh 2>&1; git status --short -- index.html artifact.html 2>&1; echo "## days"; node tools/learner-pass/days.js . 2>&1; echo "## corners"; node tools/learner-pass/corners.js . 2>&1; echo "## sweep"; node tools/learner-pass/sweep.js . 2>&1; echo "## rules"; node tools/learner-pass/rules.js . 2>&1; echo "## reading"; node tools/content/reading.js . "<WS>" 2>&1; echo "## budgets"; node test/content.js . 2>&1 | grep -E "^CONTENU |^  (exercices|explications|séquence|textes) |contrôles|FAIL|CRASH" — ask: « Does `## build` of <WS>/tmp/gate-11.md hold one `built (local only) …` line and nothing under it? Is there a `PROBLEM:` line in `## days`, `## corners`, `## sweep` or `## rules`, or a line starting `fail ` under `## reading`? Does `## days` end with `THE STUDY DAYS PLAY THROUGH`, `## corners` with `LISTENING, CONVERSATION AND CHALLENGE PLAY THROUGH`, `## sweep` with `EVERY TAP DOES SOMETHING` and `## rules` with `EVERY RULE SHEET OPENS`? Does `## corners` hold 14 `CONVERSATION <id>` blocks, with as many `  pass ` lines as `  finished after` lines, and does `## rules` open with `RULES <r> (<c> chips on the leerpad; the course lists <r> rules on <c> unit cards)` and hold <r> `  RULE <id>` lines, each ending ` ok`? Under `## reading` (up to `## budgets`), are two kinds listed, `## grammar-a2` with a count line `<n> rows: <t> taken, <d> dropped.` and `## scenarios-a2` with one, each followed by `Listed: <k> ruled, <w> read whole, 0 sampled of 0 others.` where `<k>` + `<w>` = `<t>`, and does each match that kind's rows in the ledger (the Batches table: `<n>` the sum of their `Rows`, `<t>` the sum of their `Kept`, `<d>` = `<n>` − `<t>`; 29 and 4 rows when nothing is dropped, so 33 rows read whole or ruled, none sampled)? Does `## budgets` hold a `CONTENU` line that ends `<1795 + g> éléments`, `exercices       <e> construits, 0 échec(s), 3 échelon(s) de secours`, `explications    0 / <1795 + g> …` ending `(budget 0)`, `séquence        <A> / 1518 …` ending `(budget <A>)`, `textes          34 / 56 unités, 2958 mots, 5 mots hors cours au plus chacun`, no `FAIL:` line, and end with a line `<v> contrôles, CONTENU CONFORME`, where `g` is the `taken` of `## grammar-a2`'s count line (29 when nothing is dropped), `r` is 22 + `g` (51 when nothing is dropped) and `A` the number after `const AHEAD_BUDGET =` in `test/content.js` (the figure task 8 wrote there), `1518` being the count the course has had since plan 5b1, which no rule changes? » The run controller answers it, on the maintainer's behalf (D62), as « Then » says. — answer to: Rulings
```
