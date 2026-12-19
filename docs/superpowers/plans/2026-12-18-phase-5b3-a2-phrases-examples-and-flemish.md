# Phase 5b3 — A2's phrases, examples and Flemish forms — Implementation Plan

> **For agentic workers:** this plan runs with `docs/agents/plan-runs/run-controller.md`, Mode: one session
> (`one-session.md`). A run controller hands one code-lane task at a time to a task controller, runs the drafting
> lane's fan-out tasks beside it, and runs gate 13; do not use a skill's controller loop. Implementers read
> `docs/agents/plan-runs/run-notes.md` before their brief; where the notes and a command here differ, the notes win.
> The maintainer's decisions are D42–D56 (`docs/superpowers/plans/2026-12-05-phase-5b-design-sitting.md`), plan
> 5b1's D57–D60, plan 5b2's D61–D65 and this plan's D66–D70. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** the third of phase 5b's four plans, which take the course to A2 (D42, D53). Units 35 to 56 get what
units 13 to 34 got in plan 4c (D49): five Tatoeba phrases a unit (110) in A2's own file, `src/content/phrases.a2.js`,
credited in their own file, `docs/attribution/tatoeba-phrases.a2.tsv`; a Tatoeba sentence for each A2 word that has
a candidate, Tatoeba first (D17); a sentence written for the course for each of the 96 A2 words that have none, all
named by the maintainer (D14, D70); and the Flemish forms of A2's words and phrases, each form OpenTaal lacks with
its reason line in `test/data/flemish.tsv`. Every row is drafted in the kit's drafting lane and read by another agent
than its drafter, so that the suite is green at the plan's end. First, the plan-run kit stops losing a task's suite
when its verifier hands back (#188), and a follow-up task's brief is written on Sonnet (#183). A1's files are not
rewritten (D44). No explanations, decoys, open tasks or texts for units 35–56: plan 5b4. Phase 5b is released once,
after 5b4, into `main` (D53, D54).

**Architecture:** the kit first moves the suite's long wait from the verifier, an agent another agent started, to
the task controller, which can wait: the verifier writes `verify.sh` and returns, the task controller runs it in the
background, and a fresh verifier reads the finished result (D68, task 1); the same task writes #183's rule (D69). The
`phrases` kind then becomes a factory, `tools/content/lib/phrases.js`, from which two sibling kinds are made, as plans
5b1 and 5b2 made the words, grammar and scenarios kinds: `kinds/phrases.js` (A1's units 13–34, `phrases.a1c.js` and
`tatoeba-phrases.tsv`, byte for byte as today) and the new `kinds/phrases-a2.js` (units 35–56, `phrases.a2.js` and
`tatoeba-phrases.a2.tsv`); the new file ships empty in `build.sh`'s `SRC`, and `test/content.js` checks the credits
of units 35–56 against the new credit file (task 2). The `examples` Split, given no ids, then cuts only the words of
units 35–56, and the `flemish` Split's own units become 35–56 (task 3), so that neither recuts what plan 4c left
waiting. Four fan-outs follow, each with its Merge: examples (tasks 4, 5), phrases-a2 (6, 7: `AHEAD_BUDGET` pinned
at the count it measures, `UNEXPLAINED_BUDGET` raised to what it leaves owing, D52), examples-gen (8, 9) and flemish
(10, 11: `DECOY_BUDGET` comes back, pinned both ways, D52). The learner pass is shown to follow the merged course,
with the docs (task 12), and a learner pass in Edge closes the plan before the draft pull request into `phase-5b`
(gate 13). Nothing in `compose()`, the scheduler, a stored record, a reset or sync changes.

**Tech Stack:**
- Plain browser JavaScript, concatenated by `build.sh`; no bundler, no runtime dependency.
- Node test suites in a `vm` sandbox (`test/lib/browser.js`), the tools' suites in `test/tools/`, the kit's own pins
  in `test/hooks.js`.
- The content kit, `tools/content/`: Split, Check, Merge over one module per kind. The `examples`, `examples-gen`
  and `phrases` kinds read Tatoeba's extract, `.cache/tatoeba/extract.tsv`; the `flemish` kind's Check reads
  Kaikki's `.cache/kaikki/belgian.tsv`. Both come from the files plan 4c pinned (Tatoeba of 7 November 2026, Kaikki
  of 1 November 2026), never from the network (ADR 0005). Every Check reads `test/data/nl-words.txt.gz` (OpenTaal)
  and `test/data/flemish.tsv` through `test/lib/spelling.js`.
- The learner pass, `tools/learner-pass/`, through `playwright-core`, in Edge on this desktop
  (`LEARNER_PASS_CHANNEL=msedge`).
- `gh` for tickets and the draft pull request.

**Spec:**
- GitHub issue #12, « New vocabulary every day, English by default, and content to B1 », as amended on 5 December
  2026: « A2 » (Implementation Decisions), « Where a budget replaces a demand for zero » with its third exception
  and its sentence on counts still owed (Testing Decisions).
- The design sitting `docs/superpowers/plans/2026-12-05-phase-5b-design-sitting.md`: D42–D56, and « What 5b3 must
  cover (phrases, examples, Flemish forms) » and « What the plans must not do » in its hand-off.
- Plan 4c, `docs/superpowers/plans/2026-11-07-phase-4c-sentences-phrases-and-flemish.md`: the four kinds as phase
  4 made them (its tasks 3 to 13) and D25–D30. Plans 5b1 and 5b2,
  `docs/superpowers/plans/2026-12-05-phase-5b1-a2-words.md` and
  `docs/superpowers/plans/2026-12-11-phase-5b2-a2-rules-and-conversations.md`: the sibling-kind pattern and the
  run's verify, review and closing as they ran.
- ADR 0002 (counts, never percentages), ADR 0003, ADR 0005 (the kit, offline); `GLOSSARY.md`. ADR 0006: no task
  touches a reset, `base`, `ENGINE_EPOCH` or sync.
- Decisions not reopened: D9–D20 (`docs/superpowers/plans/decisions-2026-10-25.md`), D21–D33 (plans 4b to 4d),
  D34–D41 (`docs/superpowers/plans/2026-12-01-phase-5-design-sitting.md`), D42–D65.
- The tickets #188 and #183 (task 1), `{T-a2-sentences}` (tasks 2 to 12) and #187 (task 12). Each task names its own.

## The maintainer's decisions

D42–D56 were each answered « Yes » at the design sitting of 5 December 2026; each row below is a summary, and the
design file holds the full text. D14, D15, D17, D19 and D27 are older decisions D49 carries into A2. D66–D70 were
asked while this plan was written, one at a time with a recommendation, on 18 December 2026; the answer is quoted.
The last column is this plan's tasks.

| D | Answer | Task |
|---|---|---|
| D14 | Source, then skip; generate only for the words the maintainer names. A word with a candidate that fits none of its sentences waits. | 4, 8 |
| D15 | Read whole by the maintainer: new Flemish forms, sentences written for the course, ruled rows; the rest sampled (`tools/content/lib/reading.js`). D17 adds every written translation. | 4, 6, 8, 10, 13 |
| D17 | A Tatoeba sentence with one translation is kept; the drafter writes the other, and each written translation is read whole. Ranking: both translations first, then English only, then French only. | 4, 6 |
| D19 | What can be tested before drafting is tested first: each kind's Split runs on the real course and the real files in its own task, and its counts go in the ledger. | 3 |
| D27 | Readers on Sonnet for examples, phrases and flemish; readers on Opus, the kit's default, for generated sentences. | 4, 6, 8, 10 |
| D44 | A2's content goes to A2's own files where a kind writes a file whole. No A1 file is rewritten: `lexicon.a1.js`, `lexicon.a1b.js`, `lexicon.a1c.js`, `grammar.js`, `grammar.a1c.js`, `scenarios.js`, `scenarios.a1c.js`, `phrases.a1c.js`. | 2, 7 |
| D49 | Phrases, examples and Flemish forms for units 35–56, made as phase 4c made them for 13–34. *Phrases:* five Tatoeba phrases a unit (110), in `phrases.a2.js`, readers on Sonnet. *Examples:* Tatoeba first, a sentence with one translation kept and the other written (D17), generated sentences only for the words the maintainer names (D14); readers on Sonnet, on Opus for generated sentences (D27). *Flemish forms:* through `flemish`, readers on Sonnet, each form OpenTaal lacks with its reason line. Explanations, decoys and open tasks: plan 5b4. | 2–11 |
| D52 | (1) `AHEAD_BUDGET` rises only at an A2 Merge that teaches (words, grammar, phrases), to the count that Merge measures, pinned both ways; no sentence changes; the kit's Check refuses any new row that borrows ahead. (2) `UNEXPLAINED_BUDGET` and `DECOY_BUDGET` come back for the phase, each pinned both ways at what each Merge leaves owing, both back to 0 through 5b4's explanations Merges, before the release pull request. (3) `HOLLOW_BUDGET` stays 3 and may not rise. | 5, 7, 9, 11 |
| D53 | Four plans in phase 4's order, each one session with its drafting lane, on its own branch `phase-5b1`…`phase-5b4`, merged into `phase-5b`, released once into `main` by the maintainer. Reader models: Sonnet for examples, phrases and Flemish forms (D27), Opus for every other kind. Measured: plan 4c, the same work for units 13–34, cost 28.0M weighted over 8.6 h. Who rules is asked again at each plan (D66). | set-up, 4, 6, 8, 10 |
| D54 | The learner's check is made on the release pull request's preview, with a backup plan 5b4 makes: no script of this plan reaches units 35–56 in a browser. | 12, 13 |
| D55 | The units still owed their text are counted (`TEXTLESS_BUDGET`, 22), which this plan does not move. | — |
| D66 | Question 1, who rules on disputed rows (recommended: the run controller, as D61, so one session): « Yes ». The run controller rules on the maintainer's behalf; the plan runs as one session (`one-session.md`), with its drafting lane; the maintainer reads every ruled row after the run on the reading page (D15). | set-up, 4, 6, 8, 10 |
| D67 | Question 2, who answers gate 13 (recommended: the run controller, as D62): « Yes ». No `PROBLEM:` line means « nothing »; otherwise a Sonnet subagent confirms each line by hand (`tools/learner-pass/README.md`, « Reading a fault »), and every confirmed fault is fixed in the run, not only filed. No script reaches A2's units: A2 in a browser is 5b4's (D54). | 13 |
| D68 | Question 3, how the whole suite runs (#188; A: the verifier writes `verify.sh` and returns, the task controller runs it in the background with `wait-suite.sh`, then dispatches a fresh verifier for step 4 on the finished `suite.txt`; B: the run controller starts every suite; recommended: A): « A ». Task 1 changes `verifier.md`, `task-controller.md` and their pins in `test/hooks.js`; task 1's own task controller follows the new flow by a set-up ruling. | set-up, 1 |
| D69 | Question 4, #183 in this plan (recommended: yes, in task 1): « Yes ». One rule in `run-controller.md`, « After the last task »: a follow-up task's brief is written by an agent on `sonnet`; the closing review stays on `opus`; a brief that needs design goes to a design sitting. Pinned in `test/hooks.js`. | 1 |
| D70 | Question 5, the words that get a sentence written for the course (D14; recommended: all 96 A2 words with no Tatoeba candidate, as D25 named all 63 of plan 4c): « As recommended ». Task 8's `named.txt` lists the 96 by unit; each sentence is read by Opus, then whole by the maintainer after the run (D15). A word with candidates that fit none of its sentences waits (D14). | 8, 9 |

Measured for D70, on a throwaway copy of `c44cdae` with `.cache/` filled from the pinned files: 637 word places in
units 35–56; the `examples` Split cuts 541 of their words, the ones with at least one Tatoeba candidate; the 96 others
have none, by unit: woordjes 1, tijdstip 2, liefde 2, huren 10, verbinden 5, gezond 3, werkzoeken 8, geld 10,
project 10, gemeente 4, koken 9, auto 11, sport 5, klachten 6, afval 6, nieuws 4, and none in gaanworden, lichaam,
karakter, praten, dingen and overleg.

## How far to trust this plan

**What was proved.** Tasks 1 to 13 were applied from this text, in plan order, by Sonnet agents that wrote none of
it, in six segments (tasks 1 to 3; 4 and 5; 6 and 7; 8 and 9; 10 and 11; 12 and 13), on a throwaway clone of
`c44cdae`. The clone's branch `phase-5b` sits at `95d34d7`, a stand-in for the commit that will carry this plan. That
first chain (task 2 `9358b67`, two fixes `56f00de` and `d62529a` for F20 and F21, task 12 `3258e17`) failed its first
suite on a fresh clone of task 2 without `.cache`, as CI has none: task 2's real-course tests read the Tatoeba extract
(F33). Task 2's text changed, and a seventh Sonnet applied it from task 1's commit, F20 and F21 folded in, then
carried every later commit over it, none with a conflict. The commits, in order: task 1 `7e30bbe`, task 2 `e831efb`,
task 3 `b4d98dc`, task 5 `0882976`, task 7 `5c5f409`, task 9 `e1ec161`, task 11 `c09b619` and task 12 `0a342e1`.
They differ from the first chain's only in `test/tools/fanout.js` and `tools/content/lib/phrases.js`: the course, the
page and every figure below but the kit's counts are the first chain's. Tasks 4, 6, 8 and 10 commit nothing: their
drafts live in the run's workspace. Gate 13 found nothing, so it commits nothing. No commit carries a trailer. After
the last commit, `git diff --numstat c44cdae 0a342e1` over `src/content`,
`docs/attribution` and `test/data` names seven files, each with insertions only: `phrases.a2.js` 41, `sourced.js` 22,
`be.js` 6, `tatoeba-phrases.a2.tsv` 23, `tatoeba.tsv` 15, `ids.tsv` 15 and `flemish.tsv` 1. A1's `phrases.a1c.js`
and `tatoeba-phrases.tsv` are byte for byte what they were.

Each red the tasks name was seen before its green, on the chain: task 1 (17 `FAIL` lines; the proof printed 15, F1);
task 2 (Step 5, on the whole kit's suite: the old `split()` `1016 contrôles, 3 ÉCHEC(S)`, those of `kunnen`, of (b)
and of 908; the extract read first, `1 ÉCHEC(S)`, (b) alone; claims made before the cut, `1 ÉCHEC(S)`, the
forty-sentence test; on the first chain, Steps 6(b) and 7(d) `1 ÉCHEC(S)` each, run on a scratch runner of the new
section, and 5(a) and 5(b) red on the old kind (F3); Step 4's red prints its `FAIL` lines, then a `CRASH`
once a row of the missing kind is read, F4); task 3 (`1028 contrôles, 13 ÉCHEC(S)` on the first chain, the thirteenth
a named Split the kit refuses, F12; `1028 contrôles, 12 ÉCHEC(S)` by the text now); task 7 (one `FAIL`, 15 phrases with no note,
then each of its two pins set one below and one above, 14 and 16, 169 and 171, `1 ÉCHEC(S)` each); task 11 (one `FAIL`,
6 items with no written decoys, `20723 contrôles, 1 ÉCHEC(S)`, then `DECOY_BUDGET` set to 5 and to 7, `20724 contrôles,
1 ÉCHEC(S)` each); task
12 (on a scratch branch, never merged: 1, 2, 3 and 4 `FAIL` lines for a longest suite of 100, 102, 108 and 117
minutes, then `ALL CHECKS PASSED` at waits of 110, 120, 120 and 130).

The lines measured on that chain:
- The kit's suite, `node test/tools/fanout.js .`: `KIT CONFORME` at 1016 after task 2 and 1028 after tasks 3 and 12,
  on the copy and on fresh clones of tasks 2 and 12 without `.cache`. The proof printed 1013 and 1026: the tasks give
  the count by rule, the one task 3 recorded.
- `node test/content.js .`, each `CONTENU CONFORME`: 20436 after tasks 2 and 3, 20559 after task 5, 20628 after task
  7, 20716 after task 9 and 20724 after task 11.
- Task 3, the Splits on the real course: `examples` 541 rows in 14 batches, `phrases-a2` 22 rows in 4 batches (6, 6,
  6, 4), `flemish` 637 rows in 10 batches, `examples-gen` 96 rows in 3 batches (31, 33, 32), none outside units 35 to
  56: the plan's figures. Step 6's line for `phrases-a2` is `22 880 880 0`: 880 candidates, as many distinct ids, no
  Dutch in two rows; 812 have both translations and 68 English only (810 and 70 on the first chain before F20,
  whose `split()` claimed every sentence a unit ranks). With three units of phrases merged, `flemish` cuts 652 rows in 10 batches, none over 80,
  as task 10's rule says.
- Task 5: `ok examples 12 taken, 0 dropped`, `ok sourced.js 11 set, 0 removed`, `ok tatoeba.tsv 1031 rows` (1016 +
  15), a second Merge byte for byte the same; `séquence 170 / 1518` to `170 / 1533`; `sourcées` 1104 / 695 / 1016 to
  1119 / 706 / 1031; `dehet.js` `articles en phrase 265`, unchanged.
- Task 7: `3 taken, 0 dropped`, 15 phrases in 3 units, 15 ids and 15 credit lines; a second Merge changes nothing, and
  A1's two files `cmp` equal. `UNEXPLAINED_BUDGET` 15 (5 × the units merged); `AHEAD_BUDGET` 170, unchanged.
- Task 9: `ok examples-gen 11 taken, 0 dropped`, `ok sourced.js 11 set, 0 removed`, a second Merge the same;
  `séquence` to `170 / 1544`, `sourcées` to 1130 / 717 / 1031, `exercices` 29807 to 29829; `dehet.js` 265 to 270; the
  ahead helper `0 en avant`.
- Task 11: `ok flemish 12 taken, 0 dropped`, `ok be.js 6 set, 0 removed`, `ok flemish.tsv 1 added: gulder`; a second
  Merge printed six `stale` lines, exit 1, and changed nothing; the cut-off recovery gave the same bytes; `be 123` to
  `be 129`; `DECOY_BUDGET` 6; `HOLLOW_BUDGET` 3 and `TEXTLESS_BUDGET` 22 unmoved.
- Task 12: `<T>` 1963, `<n>` 632, `<items>` 1839; `node test/hooks.js .` `ALL CHECKS PASSED`;
  `24 checks, LEARNER PASS TOOLS OK`. The learner pass, in Edge at the first chain's task 11, `2096985`, whose page `c09b619` builds the same: no `PROBLEM:` line in its four scripts;
  14 `CONVERSATION` blocks with 32 `  pass ` and 32 `  finished after` lines; `TAPPABLE PER SCREEN (412)`.
- Task 1's flow (D68), on task 1's commit: the verifier wrote `verify.sh` and did not run it; it was compared with the
  queue's script, which ran the suite; `wait-suite.sh` printed `FINISHED` once the suite ended; step 4 of the new `verifier.md`, played on
  the finished file, gives `VERIFIER: pass — TOUTE LA SUITE EST PASSÉE`.
- Gate 13's Show, once, in Edge: exit 0 in 684 s, beside a queued suite; one `built (local only)` line; no `PROBLEM:`
  and no `fail ` line; the four closing lines; 14 `CONVERSATION` blocks; `RULES 51 (56 chips on the leerpad; …)` and
  51 `RULE` lines, each ending ` ok`; the four reading lines equal to the Batches table; `632 words have no example
  sentence.`; `CONTENU — 1839 éléments`, `sans leurres 6 … (budget 6)`, `explications 15 / 1839 … (budget 15)`,
  `séquence 170 / 1544 … (budget 170)`, `phrases 125 … (A1 110, A2 15)` and `20724 contrôles, CONTENU CONFORME`. The
  answer was « nothing ». The pull request's body was written; `gh` was never run.
- Check refused, exit 1, a bad row with the line its Format quotes: both sides written (`phrases-a2`), two sentences
  in one (`examples-gen`), a `be` that is the Dutch itself (`flemish`). For `examples`, the lines of its Format's
  refusals were printed on variants of the replay's rows (F17). It also refused a
  French side retyped with a plain space where Tatoeba writes a no-break one, two strings that look the same (F16,
  F19): the Formats now say to copy, never retype.

The suites. Each ran `sh test/run-all.sh` as CI runs it, one at a time, on a fresh clone of the copy at its commit,
with `core.autocrlf=input` and no `.cache`. On the first chain, task 1's suite passed in 5677 s (95 minutes) and task
2's ended red, F33: task 2's tests read the Tatoeba extract, which a fresh clone and CI lack. The queue was stopped
there, the suites of tasks 3 and 5 killed early. On the chain replayed after F33, each ended `TOUTE LA SUITE EST
PASSÉE`: task 2 in 5341 s (90 minutes), task 3 in 5536 s (93), task 5 in 7524 s (126), task 7 in 5981 s (100), task 9
in 5824 s (98), task 11 in 8391 s (140) and task 12 in 5490 s (92). Task 11's first run was cut after 2871 s by the
kit's own limit, `DÉLAI DÉPASSÉ : test/tools/fanout.js n'a pas fini en 480 s`; run once more, as `task-controller.md`
step 3 says for that line, it passed. Other work kept the machine loaded through both queues. The lengths of tasks 5
and 11 are that load, not their lines: their `silence` lines rose where the other five suites' held (task 5's
journeys up to 75 s and its first `pace.js` section 183 s, task 11's journeys up to 78 s and three `pace.js` sections
57 to 64 s, against 16 to 25 s, 27 to 30 s and 13 to 16 s in the others), and task 12, which holds every line both
add, took 92 minutes. Read as the run's notes, these lengths would take task 12's Step 4 to its ruling (120 or more),
the run controller's; without those two, to its re-pin branch (`<L>` 100 to 104, task 7's 100). Run alone, in turn
at `phase-5b` and at the tip, the kit's suite took 669 s, 558 s and 100 s; the fourth run, at the tip, stopped in the
words section's end-to-end Merge, where `fanout.js`'s own comment records a stall in plan 4b, cause unknown. The plan
adds one header check to that section and changes none of its Split, Check or Merge calls.

How the fan-outs were stood in for. No batch controller ran, so none sent a drafter, and no reader read a row: every
`review.json` is a stand-in `keep`. Each batch was cut by a named Split; `phrases-a2`'s `input.json` files `cmp` equal
the hand batches', and every row the replay did not write is a hand row this plan's writers drafted to prove their
parts. `examples`: 12 words in 3 batches, two written by the replay
from the Format alone (`karakter:w5` *lui*, `karakter:w19` *de baard*, with three written sides between them).
`phrases-a2`: 3 units in 3 batches, one written by the replay (`sport`, one written French side). `examples-gen`: 11
words in 4 batches, two written by the replay (`sport:w7`, `afval:w2`). `flemish`: 12 rows in 5 batches, two written
by the replay (`sport:w8` null, `sport:p3` by `rule:nie`), and one ruled row, a hand row with its hand ruling
(`liefde:p3`). Each row the replay wrote passed Check at its first run, except the `sport` phrase whose French it had
retyped (F19). So the replay proves the factory, the Splits, the guards, the four Merges, the budgets' mechanics and
the page on 38 rows, in a course of 1839 items. It does not prove what drafters will write for 541 words, 22 units, 96 words and
the Flemish sources.

After the replay, an Opus self-review read the whole plan. Of its eight findings, six changed the text and two were
not faults; none alters what a role runs. The six: three pronouns; four proof bases named by a local commit, now named
`c44cdae`, whose tree they share; line numbers in tasks 9 and 10, now text anchors; a count of task 10's batches that
no one had counted, replaced by the replay's 652 rows in 10 batches; and where task 12 Step 4's two sentences break
across lines, read on the first chain's `2096985`. The proof copies' notation was made one (`$T/proofs/`, as « The run »
says). A Haiku then checked each edit and F30 to F32: nine held, and its two failures were its own misreads, measured.
None of these edits was replayed.

**What was not.**
- **Most rows were never drafted:** 529 of the 541 example words, 19 of the 22 units of phrases, 85 of the 96 named
  words, and every Flemish source past the replay's 12. Their sense, their written translations, the Flemish forms the
  run will find and the reading list's real length are the run's.
- **The readers and the batch controllers.** No reader read a row, so no dispute but the hand one, no retry, no
  `retry.json` or `change.json`, and no Check after a reader. The limit of batch controllers at once was not
  exercised.
- **The run's own figures.** `UNEXPLAINED_BUDGET` 15, `DECOY_BUDGET` 6, the items, `séquence`, `sourcées` and
  `exercices` hold for the replay's course; with the run's rows they are what the steps print, and the tasks quote them
  by rule. `AHEAD_BUDGET` stayed 170 with three units of phrases, not with 22.
- **The suite's length with the run's content,** and the task controller's own `stat` note: the replay's notes were
  read from the queue's log.
- **Task 1's flow end to end.** The suites ran in the replay's queue, not in a task controller's background shell; no
  task controller dispatched a start verifier, waited, then dispatched a fresh one.
- **Paths no replay took.** A dropped row (every Merge printed `0 dropped`). A sentence shared across batches: tasks 5
  and 9's Step 1 printed nothing, and task 9's guards were shown to print only on a scratch pair. Merge's
  `one phrase, one unit` refusal. A rise of `AHEAD_BUDGET`. Task 12 Step 4's branch of 120 minutes or more, and a
  missing note, each `needs ruling`. Gate 13's branches other than « every check holds »: a `PROBLEM:` line and
  « Reading a fault », the fix loop, the closing show. The whole-suite totals of task 2's Steps 6(b) and 7(d) reds (F8;
  Step 5's were measured with F33's).
- **`gh` and the remote.** Nothing was run on GitHub: no ticket, no push, no draft pull request; the clone has no
  remote.
- **A checkout with CRLF line ends.** The replay's clones are `core.autocrlf=input`, as the maintainer's clone is.
- **A2 in a browser.** No script reaches units 35 to 56 (D54): the learner pass and the gate played A1.

**Known limits, written into the tasks.**
- Check sees that a sentence, a phrase or a form is well formed, taught by then, spelt as OpenTaal or `flemish.tsv`
  knows, and trips no guard of `content.js`, `dehet.js` or `lang.js` 6d.3 and 6d.4. It does not see that a sentence
  fits its word, that a written translation is right, or that a form is said in Flanders: the readers do, then the
  maintainer, who reads every new Flemish form, every written sentence, every written translation and every ruled row
  whole (D15, D17).
- A sentence taken by two words passes Check, Merge and every suite (the course already holds 19 such Tatoeba
  sentences). The in-batch `uniq -d` and the grep against the merged course are the only guards; across batches, tasks
  5 and 9 count a repeat and do not stop.
- A written side's typography (a straight apostrophe, a plain space before `?`) passes Check (F17, F22): the readers'.
- The phrases Split gives each Tatoeba sentence to one row (call 2). Merge still refuses a phrase under two units
  (`one phrase, one unit`): a run that meets it has met a kit fault, `needs ruling`.
- Each A2 phrase owes a note and each A2 item with a Flemish form two written decoys: `UNEXPLAINED_BUDGET` and
  `DECOY_BUDGET` count them until 5b4's explanations Merges (D52).
- A rise of `AHEAD_BUDGET` at any Merge is `needs ruling`, never a re-pin (call 7).
- The kit's count of checks follows how the tests are written: the pass is `KIT CONFORME` and no `FAIL`.
- A suite of 120 minutes or more is the run controller's to rule, not task 12's.

**What the checkers found, and what changed.** Every check was made by a reader who wrote none of what it read.
- **Before the replay, one Sonnet checker per part: 8 blocking findings and 59 minor, all fixed,** each fix read again
  by a Haiku. Among the blocking ones: no test ran the A1 kind's Split on the real course, and an A2 phrase credited
  in A1's file passed (task 2); the Split counts had no way into the ledger (task 3); the phrases Split offered six
  sentences to two rows each, and a stop across batches had no way out (tasks 6 and 7: call 2's
  one-row rule, in task 2); the Format's grep against the merged sentences matched nothing (task 8); the flemish Check
  called neither `bareRefusals` nor `hoeLangRefusal`, so a form the prose writes bare passed Check and failed `lang.js`
  6d.4 (task 10; task 3 now holds it, and every sentence kind's Check gained 6d.3); a sentence of `verifier.md` the
  step quoted as one line breaks across two (task 12). Then a chain sweep applied the patches in order on one copy and
  compared 38 of the plan's figures with what it measured: every count matched, and its two differences were one
  verdict word, the CRLF fault below.
- **The replay's findings, F1 to F24 and F30 to F33 (no F25 to F29), none a design question.** The text changed for
  F11 and F12 (a fixture line that does not exist; a named Split the kit refuses), F16 and F19 (the Formats: copy,
  never retype), F21 (the real-course tests read a course task 7 has begun to fill), F24 (a baseline the run does not
  have), F30 (anchors task 1 rewrote), F31 (`head -n 3` showed the heading first, not the count), F32 (a written translation is read
  whole) and F33 (task 2's real-course tests read the Tatoeba extract, which a fresh clone and CI lack: the suites found
  it, and the second chain replays the changed text). F1 became a rule: the kit's red is checked per group, not by its
  count. F20 and F21 were also commits on the first chain, folded into task 2's on the second. The rest are counts and
  readings logged.
- **The self-review's eight findings: six changed the plan, two were not faults.** Above.
- **Found beside the plan, not fixed by it.** On a checkout with CRLF line ends, `test/tools/fanout.js:2472` fails
  « une forme ôtée est remise »: `.` does not match `\r`, so the `stoemp` line is never removed. Plan 5b2 found it at
  line 2450. The fix is `\r?\n` in its pattern. The chain sweep's copy, cloned with `autocrlf=true`, met it at each of
  the eight commits it measured, from `c44cdae` on. No task here needs such a checkout, and CI is Linux.

## Set-up decisions

- **Branches.** This plan's own commit is on `phase-5b3-plan`, cut from `phase-5b` at `c44cdae` (plan 5b2's run,
  merged by the maintainer). The plan reaches `phase-5b` on the maintainer's word, before anything else: the set-up
  creates the run's branch `phase-5b3` from `phase-5b`'s tip, so that `Base:` is the plan's commit. The run works
  in the worktree `.claude\worktrees\phase-5b3` of the clone at `%USERPROFILE%\Desktop\Projects\Vlaams`
  (`run-notes.md`), pushes with `git push origin HEAD:phase-5b3`, and ends with a draft pull request from `phase-5b3`
  into `phase-5b`, never into `main`: the run prepares it, and creates it only on the maintainer's yes (gate 13).
  Plan 5b4's branch is cut from `phase-5b` once the maintainer has merged that pull request.
- **Mode: one session** (D53, D66): 13 tasks, four of them fan-out, one gate.
- **The run's sitting is launched with `run-controller.md`'s launch line at `Base:`,** `<branch>` = `phase-5b3`, so
  that the run's own pushes are allowed from its first task.
- **Who rules (D66).** The run controller, on the maintainer's behalf, logging each ruling in the ledger's Rulings:
  a row still disputed after its second reader, a code-lane fault. Wherever a brief or the kit says the maintainer
  rules a row or answers a gate, the run controller does (`one-session.md`'s « on their word » included). The
  reading list stays the maintainer's to read after the run (D15): every new Flemish form, every sentence written
  for the course, every written translation and every ruled row, whole; the rest sampled.
- **Gate 13 (D67).** Answered by the run controller; every fault the gate confirms is fixed in the run.
- **Task 1 verifies by the flow it writes (D68).** Task 1 changes `verifier.md` and `task-controller.md`, and its
  own task controller starts before that commit exists. The set-up writes this Rulings line, and the run controller
  passes it in task 1's dispatch: « Ruling (set-up, D68): in this task, verify as task 1's commit writes
  `task-controller.md`'s « Waiting » and step 3, not as you read them when you started: re-read both in the worktree
  once the commit is in. (1) Dispatch the verifier with this line: `start: steps 1 to 3 of verifier.md for <commit>;
  write <WS>/tmp/verify.sh, do not run it; write ready <commit> to <WS>/tmp/verifier.txt and return that line. Run
  file: <WS>/run.md.` A `VERIFIER: fail` here is a result, as today. (2) On `ready <commit>`, run
  `sh "<WS>/tmp/verify.sh"` with `run_in_background`, then `sh docs/agents/plan-runs/wait-suite.sh
  "<WS>/tmp/suite.txt"` with `run_in_background`, and end your turn. Run both from the worktree. (3) On the first
  notice of either (the script's exit, or `FINISHED`; a `STALE` line goes by « Waiting »), dispatch a fresh verifier
  with this line: `read: step 4 of verifier.md on the finished <WS>/tmp/suite.txt, for <commit>. Run file:
  <WS>/run.md.` Its `VERIFIER:` line is the result. » The two quoted lines are each one line in the dispatch. From
  task 2 on, the kit's own text says the same, and no ruling is needed.
- **The drafting lane.** FAN examples (task 4) starts once task 3 is done and drafts alone. Once task 5 is done,
  FAN phrases-a2 (task 6, 4 batches) and FAN examples-gen (task 8) draft side by side; `one-session.md` keeps at
  most six batch controllers in flight across both. FAN flemish (task 10) starts once task 7 is done, because its
  rows are every A2 source with no Flemish form yet, the merged phrases included.
- **Readers** (D27, D49, D53): `sonnet` for `examples`, `phrases-a2` and `flemish`; `opus` for `examples-gen`. Each
  row is read whole by its batch's reader, never by its drafter.
- **The words the maintainer named (D70).** The set-up writes `<WS>/drafts/examples-gen/named.txt` beside that
  kind's `format.md`, with the 96 lines task 8's brief lists, one Dutch word per line, before task 1: task 3's
  Split of `examples-gen` reads it, and so does task 8's.
- **External data.** The set-up fills the run worktree's `.cache/` from the files plan 4c pinned, in the main
  checkout's git-ignored `.superpowers\sdd\phase-4-design\`:
  `node tools/content/fetch.js . tatoeba --from "<that folder>/tatoeba-2026-11-07"`, then
  `node tools/content/tatoeba.js .`, then `node tools/content/fetch.js . kaikki --from "<that folder>/kaikki-2026-11-01"`,
  then `node tools/content/kaikki.js .`. Measured on a copy of `c44cdae`: ten `ok` lines in about 16 s, among them
  `ok .cache/tatoeba/extract.tsv 162245 Dutch sentences, 144103 English, 54891 French` and
  `ok .cache/kaikki/belgian.tsv 953 senses, 849 lemmas`. A `fail` line stops the set-up: the maintainer is told
  (push notification). No committed test reads `.cache/`: a fresh checkout and CI have none. A test that needs
  Tatoeba or Kaikki writes its own extract in its copy, as the kit's sections do; a figure of the real files is
  measured in a task's step and goes in the ledger (D19).
- **Tickets.** One new, filed on the maintainer's word: `{T-a2-sentences}` « A2's phrases, examples and Flemish
  forms: the phrases-a2 kind, the Splits held to units 35–56, four fan-outs drafted and merged ». #12 holds 100
  sub-issues, GitHub's cap: the ticket has no parent, and its body's first line is `Part of #12`. Task 1 carries
  #188 and #183, task 12 also #187, all three already filed. Gate 13 carries no ticket.
- **The learner pass** needs its package (`npm ci --ignore-scripts` in `tools/learner-pass/`) and Edge, which this
  desktop has.
- **The suite's length.** `sh test/run-all.sh` takes about a hundred minutes on this desktop, and `CLAUDE.md` says
  so in a sentence `test/hooks.js` pins. About a thousand sentences, 110 phrases and the new Flemish forms lengthen
  `test/content.js`, `test/lang.js` and the journeys. **The run measures it:** after each verify of tasks 5, 7, 9
  and 11, before anything else rewrites them, the task controller runs
  `stat -c %Y "<WS>/tmp/verify.sh" "<WS>/tmp/suite.txt"` and writes the difference in seconds as a ledger note
  `suite length task <N>: <s> s` (a few seconds more than the suite itself: the verifier writes `verify.sh` before the
  task controller starts it); task 12 reads those notes and rewrites the sentence only on a measured move (the
  replay's measures are in « How far to trust this plan »). After a cut-off, the next sitting starts only once
  `sh docs/agents/plan-runs/wait-suite.sh --running <WS>/tmp/suite.txt` says no suite runs.
- **The places that assume A1's phrases or units 13–34** (below), and « What is owed after this plan », go into the
  ledger as its first note, so that plan 5b4 finds them.
- **The set-up writes D66–D70, the rulings above and any answer given after the plan as the ledger's first Rulings
  lines.**

## Global Constraints

Code:
- `const`, or `let` where it changes; never `var`; no optional chaining (`test/smoke.js`). Arrows for short helpers
  and callbacks, `function` declarations for longer named functions. Existing code is not converted.
- Comments and test messages match the file: French in `src/`'s comments, in `tools/content/kinds/` and
  `tools/content/lib/`'s comments and in `test/`'s French suites (`content.js`, `lang.js`, `smoke.js`,
  `fanout.js`, `hooks.js`); English in what the kit prints (Check's refusals, Merge's lines) and in `docs/agents/`.
- Every fix leaves a test that fails on the old code. A refactor's check is the suite staying green; a task says
  which of its steps are refactors. Task 2 holds one: the factory, with A1's `phrases.a1c.js` and
  `tatoeba-phrases.tsv` byte for byte, and a test that says so.
- A new source file goes in `build.sh`'s `SRC` and in `test/smoke.js`'s file list. This plan adds one,
  `src/content/phrases.a2.js` (task 2), right after `src/content/lexicon.a2.js`, whose units it fills.
- The committed `index.html` and `artifact.html` are the local-only build: a build step runs `sh build.sh` with no
  `SUPABASE_URL` and no `SUPABASE_ANON_KEY` in the shell, and its last line starts `built (local only)`. With the
  keys, the page gains the vendored client and differs by more than the task's change: never commit that build.

Running the suite (D68):
- An implementer or a reviewer runs only foreground commands that end within ten minutes: one test file at a time,
  never `sh test/run-all.sh`. The whole suite is the verifier's `verify.sh`, started by the task controller, in the
  background, and never two suites at once (`wait-suite.sh --running`).

Interface text and stored data:
- Interface text lives in `src/core/fr.js` and `src/core/en.js`, under the same keys; `test/lang.js` fails on a
  missing key or a mixed screen. This plan adds no interface text.
- No storage key and no stored field is added, renamed or written.
- Item ids are pinned in `test/data/ids.tsv`; a phrase's id is `<unit>:p<n>` and never changes once merged.

Content and its tables:
- From task 2 on, `src/content/phrases.a2.js` and `docs/attribution/tatoeba-phrases.a2.tsv` are written by the
  `phrases-a2` kind's Merge only. Task 2 creates them as the kind's writer writes them with no row. The other tables
  and files Merges write keep their rule (`CLAUDE.md`): `sourced.js` and `docs/attribution/tatoeba.tsv` by the
  `examples` and `examples-gen` Merges, `be.js` and the lines of `test/data/flemish.tsv` by the `flemish` Merge, the
  lines of `test/data/ids.tsv` by the phrases Merge. No hand edit of any of them.
- No task changes `lexicon.a1.js`, `lexicon.a1b.js`, `lexicon.a1c.js`, `lexicon.a2.js`, `grammar.js`,
  `grammar.a1c.js`, `grammar.a2.js`, `scenarios.js`, `scenarios.a1c.js`, `scenarios.a2.js`, `phrases.a1c.js` or
  `docs/attribution/tatoeba-phrases.tsv` (D44). The factory leaves `phrases.a1c.js` and `tatoeba-phrases.tsv` byte
  for byte as they are.
- A sentence or a phrase uses only forms the course teaches by its unit, the word it shows apart; a new row never
  borrows ahead (D52). Each kind's Check refuses one that does.
- Every token is a form OpenTaal knows, a number written in one word that `test/lib/spelling.js` reads, or a form
  `test/data/flemish.tsv` lists with a reason.
- A Tatoeba sentence keeps its Dutch, its number and its credit line (CC BY 2.0 FR, `ATTRIBUTION.md`); a translation
  the drafter writes is marked as written and read whole (D17). A sentence written for the course quotes nothing from
  a grammar, a textbook or a website. The Dutch is Flemish and the Belgian standard, never the Netherlands'.
- No tier is assigned (D51). No way to open a locked unit early is added.

Behaviour:
- `NL.srs.compose()` alone decides what a session contains; no task touches it, the scheduler, a reset, `resetAt`,
  `base`, `ENGINE_EPOCH` or sync. No task is `engine`.
- Progress is reported as counts, never percentages (ADR 0002).

Budgets and the build:
- `test/content.js`'s pinned budgets move only as a task says, with the measured number and its cause in a comment
  (D52). `AHEAD_BUDGET` is pinned at task 7, to the count it measures: 170 in the proof, unchanged. Merge phrases-a2
  teaches, but no phrase can move what `test/lib/sequence.js`'s `firstUnits` reads: its Check keeps only a phrase
  whose every form a unit up to its own already teaches. So a rise at any task, 7 included, is a fault,
  `needs ruling`, never a budget raised (D52). `UNEXPLAINED_BUDGET` rises at task
  7 to what that Merge leaves owing, pinned both ways, and moves again at task 11 only on a measured move.
  `DECOY_BUDGET` comes back at task 11, pinned both ways. `HOLLOW_BUDGET` stays 3, `TEXTLESS_BUDGET` 22. No other
  budget moves.
- After changing anything under `src/`, run `sh build.sh` and commit `index.html` and `artifact.html` with it.

The repository and the remote:
- No personal data in a tracked file; the person is « the maintainer ». Content personalises through `{naam}`,
  `{stad}` and `{bedrijf}`.
- No attribution line of any kind in a commit, a ticket or a pull request.
- Nothing is pushed to `main` or `phase-5b`, and nothing is merged: the run pushes only `phase-5b3`, and its draft
  pull request into `phase-5b` waits for the maintainer's yes.

## Review Focus

1. **A1's phrases moved by A2's kind.**
   - Condition: the factory refactor; a Merge of `phrases-a2`; a second Merge of the same rows; a row of
     `phrases-a2` for a unit of 13–34.
   - Expected: `phrases.a1c.js` and `docs/attribution/tatoeba-phrases.tsv` keep their bytes; Split of `phrases`
     cuts nothing; the second Merge changes nothing; Split of `phrases-a2` cuts no unit before 35.
   - Test: task 2 (`test/tools/fanout.js`, the bytes pinned); task 7 (the Merge's measured lines).
2. **An A2 phrase credited nowhere, or in A1's file.**
   - Condition: a phrase of unit 35–56 whose Tatoeba number no line of `tatoeba-phrases.a2.tsv` holds; a line of
     that file naming a unit of 13–34; an A1 phrase's credit moved to the A2 file.
   - Expected: `test/content.js` fails, naming the phrase and the file.
   - Test: task 2 (red first, a phrase of unit 35 credited nowhere).
3. **A Split that cuts again what plan 4c left waiting.**
   - Condition: the `examples` Split with no ids on today's course (17 words of units before 35 have candidates
     plan 4c's readers found no fit among); the `flemish` Split with no ids (units 13–34's null answers are not
     stored); a run controller naming one of those ids.
   - Expected: with no ids, each Split cuts only the sources of units 35–56; a named id still cuts its row.
   - Test: task 3 (`test/tools/fanout.js`, one case per kind and per way).
4. **A Merge that moves a count it should not.**
   - Condition: Merge examples, examples-gen or flemish over rows that pass Check; Merge phrases-a2 revealing ahead
     sentences no row of its own wrote; Merge flemish giving A2 words forms with no written decoys yet.
   - Expected: `AHEAD_BUDGET` unchanged at tasks 5, 9 and 11 (a rise there is `needs ruling`); at task 7 pinned at the
     count measured, 170 in the proof, a rise there `needs ruling` too; `DECOY_BUDGET` pinned both ways at what task 11
     leaves owing; `fanout.js`'s « the empty file changes nothing » counted from the real files, never a literal.
   - Test: tasks 5, 7, 9, 11 (each Merge's measured lines, `test/content.js` both ways).
5. **A task's suite outliving its verifier (#188).**
   - Condition: a verifier dispatched by a task controller; the suite takes past half an hour; the start verifier
     hands back as soon as it has written `verify.sh`.
   - Expected: the suite runs to its end in the task controller's background shell; the result comes from a fresh
     verifier reading the finished `suite.txt`; no `VERIFIER:` line before then.
   - Test: task 1 (`test/hooks.js`, each pin red first); task 1's own verify, by the set-up ruling, is the flow's first
     use in the run.

## Run order

```
1. The kit: the suite's long wait moves to the task controller; a follow-up task's brief on Sonnet — mechanical — #188, #183 — waits none
2. The phrases factory, and A2's phrases in the kind phrases-a2; an empty phrases.a2.js and its own credit file — mechanical — {T-a2-sentences} — waits 1
3. The examples and flemish Splits held to units 35–56; every Split's counts in the ledger — mechanical — {T-a2-sentences} — waits 2
4. FAN examples — fan-out — {T-a2-sentences} — waits 3
5. Merge examples — mechanical — {T-a2-sentences} — waits 3, 4
6. FAN phrases-a2 — fan-out — {T-a2-sentences} — waits 2, 5
7. Merge phrases-a2: AHEAD_BUDGET pinned, UNEXPLAINED_BUDGET raised — mechanical — {T-a2-sentences} — waits 5, 6
8. FAN examples-gen: the 96 words the maintainer named — fan-out — {T-a2-sentences} — waits 5
9. Merge examples-gen — mechanical — {T-a2-sentences} — waits 7, 8
10. FAN flemish — fan-out — {T-a2-sentences} — waits 3, 7
11. Merge flemish: DECOY_BUDGET back, pinned both ways — mechanical — {T-a2-sentences} — waits 9, 10
12. The learner pass over the merged course; the docs — mechanical — {T-a2-sentences}, #187 — waits 11
13. GATE: the learner pass in Edge, the reading page, the budgets — gate — none — waits 1, 2, 3, 5, 7, 9, 11, 12
```

The code lane runs 1 to 3 in plan order, then holds at 5 until FAN examples is `done`, at 7 until FAN phrases-a2
is `done`, at 9 until FAN examples-gen is `done`, and at 11 until FAN flemish is `done`. FAN examples starts once
task 3 is done. FAN phrases-a2 and FAN examples-gen start once task 5 is done: phrases' Check refuses a phrase that
repeats a sentence the course holds, and examples-gen's Format has its drafter and reader `grep` a generated sentence
against the merged ones (no Check sees that), so the examples must be merged first. FAN flemish starts once task 7 is done: its rows are every A2 source with no Flemish form, the
merged phrases among them. Tasks 2 and 3 both edit `test/tools/fanout.js`: 3 waits for 2 so that no two tasks hold
the same lines.

## Places that assume A1's phrases or units 13–34

Read on `c44cdae`; each line re-read by the task that owns it.

| Place | What breaks | Fixed by |
|---|---|---|
| `tools/content/kinds/phrases.js` `UNITS` (from `./words`), `FILE`, `CREDIT`, `HEADER`, two messages naming `phrases.a1c.js` and `tatoeba-phrases.tsv` | the kind is A1's only | task 2 (the factory; A1's kind unchanged) |
| `build.sh` `SRC`, `test/smoke.js` file list | lack `phrases.a2.js` | task 2 |
| `test/content.js`, the credits of Tatoeba phrases | reads one file and units 13–34: an A2 phrase credited nowhere passes | task 2 |
| `test/tools/fanout.js` fixture `beforeA2` (called by `beforeGrammar` and `beforePhrases`), the list of emptied files, the wiring checks | do not empty `phrases.a2.js`, its ids or its credit file | task 2 |
| `tools/content/kinds/examples.js` Split | given no ids, cuts every word with a candidate and no drills, 17 of units before 35 among them | task 3 |
| `tools/content/kinds/flemish.js` `OWN` (from `./words`) | given no ids, cuts no A2 source | task 3 |
| `test/tools/fanout.js`, the `flemish` Split on the whole course | reads `words`' units | task 3 |
| `test/content.js` `AHEAD_BUDGET` | pinned at Merge phrases-a2, at the count it measures (170 in the proof) | task 7 (D52) |
| `test/content.js` `UNEXPLAINED_BUDGET` | rises at Merge phrases-a2: a phrase has no note until 5b4 | task 7; task 11 on a measured move |
| `test/content.js`, the decoys' demand for zero | fails once A2 words have Flemish forms | task 11 (`DECOY_BUDGET` back) |
| `test/content.js` `HOLLOW_BUDGET`, `TEXTLESS_BUDGET` | must not move | each Merge measures |
| the counts of items or sentences in `test/smoke.js`, `test/tools/fanout.js`, `test/tools/learner-pass.js` and the gate's Ask | 110 more items, about a thousand more sentences | each Merge measures and fixes those that move |
| `tools/learner-pass/` scripts | follow the course | task 12 proves |
| `CLAUDE.md` (the phrases paragraph, the Merges' files), `ATTRIBUTION.md` (the Tatoeba phrases' credit file), `TESTING.md` | name A1's file only | task 12 |
| `tools/content/kinds/explanations-be.js`, `explanations.js`, `open.js`, `texts.js` | as plan 5b2's table says | 5b4 |

**What is owed after this plan.** Explanations: the notes of the A2 phrases, counted in `UNEXPLAINED_BUDGET` (task 7
measures it), and of any item a Flemish form leaves owing one (task 11). Decoys: every A2 item with a Flemish form,
counted in `DECOY_BUDGET` (task 11). Both go back to 0 at 5b4's explanations Merges (D52). Open tasks: the 29 rules
and three phrases of each A2 unit, 5b4's. Texts: `TEXTLESS_BUDGET` stays 22 until 5b4.

## How this plan keeps cost down

- **Check catches what the suite would.** Each kind's Check already refuses what `test/content.js`, `test/lang.js`
  and `test/smoke.js` would refuse of a sentence, a phrase or a form; task 2 makes the A2 kind's Check refuse what
  A1's does, so a bad row fails in its batch, where its drafter fixes it, not at Merge, a full suite later.
- **Real data before drafting** (D19): every Split was run on a copy of `c44cdae` with the pinned files before any
  brief was written. `examples` cut 541 rows of A2's words once held to units 35–56; `phrases-a2` 22 rows in 4
  batches, every unit with 40 candidates; `flemish`, its own units moved to 35–56, 637 rows in 10 batches before the
  phrases are merged; `examples-gen`'s pool is the 96 words D70 names. An empty `phrases.a2.js` built the page and
  `test/smoke.js` passed; a Merge of five phrases left `phrases.a1c.js` and `tatoeba-phrases.tsv` untouched.
- **The fan-outs draft beside the code lane**, two of them side by side.
- **Merge is scripted**: Merge, build, the named suites, the counts that move. No design in it.
- **The expected size**: 8 code-lane tasks (1, 2, 3, 5, 7, 9, 11, 12), 4 fan-outs, 1 gate. Plan 4c, the same work
  for units 13–34, cost 28.0M weighted over 8.6 hours (D53); this plan drafts for 637 word places and 22 units of
  phrases, so about as much or more is expected, an estimate, not a measure. In time, the code lane's suites, one per
  code task, take about thirteen hours at a hundred minutes each.
- **The measure after task 3**, as `run-controller.md` « Measuring » says. Above it, the run controller tells the
  maintainer the figures (a push notification) and carries on: the maintainer said on 2026-10-19 that token cost
  is not a reason to stop.

## The run file's lines

(Word for word the closing lines of tasks 4, 6, 8, 10 and 13.)

```
Mode: one session
Fan-out: task 4 — kind examples — after 3 — Split: node tools/content/split.js . "<WS>/drafts/examples" — Check: node tools/content/check.js "<WS>/drafts/examples/<batch>" — merged by task 5 — reader model: sonnet
Fan-out: task 6 — kind phrases-a2 — after 2, 5 — Split: node tools/content/split.js . "<WS>/drafts/phrases-a2" — Check: node tools/content/check.js "<WS>/drafts/phrases-a2/<batch>" — merged by task 7 — reader model: sonnet
Fan-out: task 8 — kind examples-gen — after 5 — Split: node tools/content/split.js . "<WS>/drafts/examples-gen" — Check: node tools/content/check.js "<WS>/drafts/examples-gen/<batch>" — merged by task 9 — reader model: opus
Fan-out: task 10 — kind flemish — after 3, 7 — Split: node tools/content/split.js . "<WS>/drafts/flemish" — Check: node tools/content/check.js "<WS>/drafts/flemish/<batch>" — merged by task 11 — reader model: sonnet
Gate: task 13 — after 1, 2, 3, 5, 7, 9, 11, 12 — show: export LEARNER_PASS_CHANNEL=msedge; echo "## build"; sh build.sh 2>&1; git status --short -- index.html artifact.html 2>&1; echo "## days"; node tools/learner-pass/days.js . 2>&1; echo "## corners"; node tools/learner-pass/corners.js . 2>&1; echo "## sweep"; node tools/learner-pass/sweep.js . 2>&1; echo "## rules"; node tools/learner-pass/rules.js . 2>&1; echo "## reading"; node tools/content/reading.js . "<WS>" 2>&1; echo "## unsentenced"; node tools/content/reading.js . "<WS>" --unsentenced > "<WS>/tmp/gate-13-unsentenced.md" 2>&1; sed -n 1,5p "<WS>/tmp/gate-13-unsentenced.md"; echo "## budgets"; node test/content.js . 2>&1 | grep -E "^CONTENU |^  (exercices|explications|séquence|sans leurres|sourcées|phrases|textes) |contrôles|FAIL|CRASH" — ask: « Does `## build` of <WS>/tmp/gate-13.md hold one `built (local only) …` line and nothing under it? Is there a `PROBLEM:` line in `## days`, `## corners`, `## sweep` or `## rules`, or a line starting `fail ` under `## reading`? Does `## days` end with `THE STUDY DAYS PLAY THROUGH`, `## corners` with `LISTENING, CONVERSATION AND CHALLENGE PLAY THROUGH`, `## sweep` with `EVERY TAP DOES SOMETHING` and `## rules` with `EVERY RULE SHEET OPENS`? Does `## corners` hold 14 `CONVERSATION <id>` blocks, with as many `  pass ` lines as `  finished after` lines, and does `## rules` open with `RULES <r> (<c> chips on the leerpad; the course lists <r> rules on <c> unit cards)` and hold <r> `  RULE <id>` lines, each ending ` ok` (<r> = 51, the course's rules, which no task of this plan changes)? Under `## reading` (up to `## unsentenced`), are four kinds listed, `## examples`, `## examples-gen`, `## flemish` and `## phrases-a2`, each with a count line `<n> rows: <t> taken, <d> dropped. Listed: <k> ruled, <w> read whole, <s> sampled of <o> others.` where `<n>`, `<t>` and `<d>` = `<n>` − `<t>` match that kind's rows in the ledger (the Batches table: `<n>` the sum of the kind's `Rows`, `<t>` the sum of its `Kept`), `<k>` + `<w>` + `<o>` = `<t>`, and `<s>` = the smaller of `<o>` and the larger of 10 and `<o>` ÷ 10 rounded up (`lib/reading.js`: 1 in 10, at least 10 a kind), with `## examples-gen` holding `<s>` = 0 (every generated sentence is read whole or ruled) and `## flemish` holding `<k>` + `<w>` at least the forms task 11 reported as `<set>`, and `## phrases-a2` holding `<w>` = the rows with a written translation (`lib/phrases.js` `readWhole`; the others are sampled)? Does `## unsentenced`, after its heading line and a blank line, carry `<u> words have no example sentence`, with `<u>` the figure `TESTING.md` gives under « Encore ouvert » (task 12)? Does `## budgets` hold a `CONTENU` line that ends `<i> éléments`, with `<i>` the digits `TESTING.md` gives for the course's items (task 12), written there with a space (`1 834`) and printed here without (`1834`), `exercices       <e> construits, 0 échec(s), 3 échelon(s) de secours`, `sans leurres    <N> élément(s) de « Comment le dit-on ici ? » (budget <N>)` with `<N>` the figure task 11 reported, `explications    <k> / <i> …` ending `(budget <k>)` with `<k>` the figure task 7 reported, `séquence        170 / <s> …` ending `(budget 170)`, a `sourcées` line, `phrases         <p> phrase(s) de Tatoeba dans les unités, <p> créditée(s) (A1 110, A2 <a>)` with `<a>` = 5 × the `<t>` of `## phrases-a2` and `<p>` = 110 + `<a>`, `textes          34 / 56 unités, 2958 mots, 5 mots hors cours au plus chacun`, no `FAIL:` line, and end with a line `<v> contrôles, CONTENU CONFORME`? The `budget` figures are not read against the file: `test/content.js` pins them both ways. No script of the Show reaches units 35 to 56 in a browser (D54): a clean answer says the A1 course and every sheet and chip play, not that A2's phrases, sentences or Flemish forms were seen. » — answer to: Rulings
Learner pass: gate 13 plays the branch's last commit. If a closing task or a gate fix changes src/ after the gate's show, run that show again into <WS>/tmp/gate-13-closing.md before the final report, answer it as the gate's ask says, and give the maintainer both paths.
```

The Show is an `sh` line: the run controller runs it from a `.sh` file, as `run-notes.md` says for anything beyond a
plain command.

## Calls made while writing, for the maintainer

1. **A2's phrases have their own credit file (task 2).** The phrases kind's writer rewrites its credit file whole,
   keeping only its `#` lines: an A2 kind sharing `tatoeba-phrases.tsv` would drop A1's 110 credits at its first
   Merge. With `tatoeba-phrases.a2.tsv`, A1's file keeps its bytes, and a test says so. `ATTRIBUTION.md` names both
   (task 12).
2. **One factory, two kinds (task 2)**, as plans 5b1 and 5b2 did for words, grammar and scenarios, so that
   `phrases-a2` refuses what `phrases` refuses with the same code. The factory's Split gives each Tatoeba sentence
   to one row only, the first unit in the course that offers it (keeps it among its first `MAX`). Without that, the Split offered six sentences to two
   rows each, all in different batches. Two drafters taking one of them pass Check apart, and Merge then refuses
   the whole kind (`one phrase, one unit`) with every batch already accepted, where no ruling can reach a row. The
   course takes no phrase twice: it would be an alias, the same item counted twice. Merge's refusal stays as the
   guard; a run that meets it has met a kit fault, `needs ruling`.
3. **The examples Split, given no ids, cuts only A2's words (task 3).** Today it would cut again 17 words of units
   before 35 that plan 4c's readers found no fitting sentence for, which wait (D14). A run controller can still name
   any id. The flemish Split's own units become 35–56 only, never 13–56, as plan 4c's call said (« the plan that runs
   it stores them or narrows OWN first »). The same task makes the flemish Check refuse what the full suite would
   refuse of a form, as the `open`, `grammar` and `scenarios` kinds' Checks already do through `lib/bare.js`:
   - a word the course's prose writes bare, or a word of `QUOTE_OK` (`lang.js` 6d.4 and 6d.3);
   - « hoe lang » in two words (`content.js`'s line scan);
   - and a Wiktionary lemma that is not a whole word of `be`.

   The `RULES` that the `examples` and `examples-gen` Checks share, and the phrases factory's bare-word filter
   (task 2's, moved unchanged), gain the 6d.3 half they lack (they refuse 6d.4 alone). Without it, a sentence of
   task 4, 6 or 8 holding `aanraden` or `plattegrond` would pass Check and fail `lang.js` at Merge, where no ruling
   can reach a row. Plan 4c's forms and sentences never met these, but no
   drafter can know the prose's bare words or `QUOTE_OK`.
4. **#184, #185 and #186 are not in this plan.** They are refactors (a refusal, a header and an id scan written more
   than once; names; the silence writer copied into three suites), and their tickets suggest 5b3 because its kinds
   touch the same files. Only one place is touched here: `kinds/phrases.js`'s bare-word filter, which task 2 moves
   into the factory unchanged. Folding them in would put refactors in the commits of A2's content; proposed: a task
   of their own after this plan, or in 5b4.
5. **#187 in task 12.** `TESTING.md` says « item » where it says « élément », as `GLOSSARY.md` already rules
   (« Avoid: … élément »); the glossary does not change. The suites' French messages keep « élément », which the
   ticket does not name.
6. **The run controller passes a set-up ruling to task 1 (D68).** Task 1 changes the kit its own task controller
   follows, so that task controller is told the new flow by a Rulings line, as plan 5b2's closing-6 was.
7. **A rise of `AHEAD_BUDGET` is a fault (D52).** Only a Merge that teaches may raise it. Examples, examples-gen
   and flemish teach no form. Phrases-a2 teaches, but its Check keeps only phrases whose every form is already taught
   by their unit, so `firstUnits` does not move. Each Check refuses a row that borrows ahead, so a rise at any task
   means a Check let one through: `needs ruling`, never a re-pin.

## The run

Each task's **The proof.** note names the throwaway copy its writer or fixer proved it on, as `$T/proofs/<copy>`
or `$T/checks/<copy>`: `$T` is the drafting session's scratch folder, outside the repository, and the copies
are not kept. The writers' and checkers' notes, hand rows and patches the proofs cite stay outside the repository
too. Tasks 5, 7, 9 and 11 were proved with hand rows standing in for the run's own (ten words of examples, two
units of phrases, nine written sentences, ten Flemish rows): where a step gives a figure, it is a rule the run's
rows satisfy, and a figure marked as the proof's is the stand-in's.

### Task 1: The kit: the suite's long wait moves to the task controller; a follow-up task's brief on Sonnet

Class: mechanical
Ticket: #188, #183
Promises: none
Why: Since Claude Code 2.1.271 an agent a controller dispatched is made to hand back when it ends its turn, and a
command it started stops with it (#188). The verifier ended its turn to wait for a suite of up to ninety-nine minutes
that it had started in the background, so the suite died with it. Only the task controller can wait. After this task
the verifier is dispatched twice, `start` (it prepares `verify.sh`) and `read` (it reads the finished `suite.txt`), the
task controller runs `verify.sh` and `wait-suite.sh` itself in the background between them, and an implementer or a
reviewer runs only commands that end within ten minutes. The same task writes #183's rule (D69). It leaves `src/` and
the build outputs as they are, and `CLAUDE.md` too (it says only that a plan runs with `plan-runs/`).

Files:
- Modify `docs/agents/plan-runs/verifier.md` (rewritten: two dispatches).
- Modify `docs/agents/plan-runs/task-controller.md`: « Waiting » (from `The verifier needs one thing more.` to
  `keep the IDs of the verifier and its script until the verifier's line has come.`) and step 3 (from
  `3. Dispatch the verifier with the run file and the commit hash.` to just before `4. Write the review diff`), and the
  roles-table row `| Verifier |`.
- Modify `docs/agents/plan-runs/run-notes.md` (« Tests », the bullet `Do not run the whole`), `reviewer.md` (« Tests »,
  the sentence `Never run the whole suite.`), `run-controller.md` (« After the last task »; « After a cut-off »),
  `wait-suite.sh` (two comment lines only).
- Test `test/hooks.js`. Modify `TESTING.md`: the `hooks.js` row gains `, le vérificateur est envoyé deux fois, start puis
  read, le contrôleur de tâche lançant verify.sh (#188)` after `le kit dit comment un agent en attend un autre`.
- Not touched, and why: `one-session.md`, `closing-review.md` and `ledger-template.md` name the verifier only generically
  (grep of `verifier`, `verify.sh`, `suite.txt` over `docs/agents/plan-runs/`).

Interfaces:
- Consumes: the files `<WS>/tmp/verifier.txt` (`verifying <c>`, `ready <c>`, `verified <c>` + `VERIFIER:` line),
  `<WS>/tmp/verify.sh`, `<WS>/tmp/suite.txt`, `<WS>/tmp/suite.txt.pid`, and `wait-suite.sh`'s `FINISHED` / `STALE: …`
  lines, all unchanged.
- Produces: two dispatch lines and one return word, copied letter for letter by the header's « Task 1 verifies by the
  flow it writes (D68) »: `start`, `read`, `ready <commit>`.

Notes: Keep the French of `test/hooks.js` (messages and comments) and the English of the kit's docs. Each new or
rewritten pin is seen red on the old docs, then green.

- The two dispatch lines, as the task controller sends them (one line each, `<commit>` the commit to verify):
  `start: steps 1 to 3 of verifier.md for <commit>; write <WS>/tmp/verify.sh, do not run it; write ready <commit> to <WS>/tmp/verifier.txt and return that line. Run file: <WS>/run.md.`
  `read: step 4 of verifier.md on the finished <WS>/tmp/suite.txt, for <commit>. Run file: <WS>/run.md.`
- `verifier.md`: the intro says `You never run the suite`, `You never wait for anything`, names #188 and
  `Your dispatch begins with \`start:\` or \`read:\``. Section `start`: steps 1 and 2 unchanged (a failure there is
  still returned as a `VERIFIER: fail — …` line through `verifier.txt`); step 3 writes the same `verify.sh` block, then
  `Do not run it`, writes `ready <commit>` to `<WS>/tmp/verifier.txt` over the `verifying` line and returns that one
  line (not a `VERIFIER:` line). Section `read`: step 4 starts with the guard
  `[ "<WS>/tmp/suite.txt" -nt "<WS>/tmp/verify.sh" ]`: when false, no suite ran since this `start` (the file is an
  earlier task's) and the return is `VERIFIER: fail — suite cut off`; the Pass / cut-off / anything-else bullets stay.
  The intro must not hold `--running`, `git update-index` or `git status --short` before step 1 (older pins read the
  text above step 1).
- `task-controller.md`: « Waiting » now says the suite is the one wait past the ten minutes a foreground command may
  run, that the task controller runs `verify.sh` and `wait-suite.sh` (both with `run_in_background`), and keeps the
  old cases: `ready <commit>` is the answer to `start`, never a verdict (and is read back from `verifier.txt` when its
  first line is `ready <the commit you gave it>`); `no suite runs` stops its shell and the wait with `TaskStop`
  (no `.` before `dispatch a new verifier with a new wait`: the pin reads `[^.]*`), then a new `start`;
  `a suite still runs` returns `needs ruling`; `VERIFIER: fail — a suite still runs` returns `needs ruling` with the
  line and `start no \`verify.sh\``. Step 3 is the two-dispatch flow: on `ready <commit>` run
  `sh "<WS>/tmp/verify.sh"` with `run_in_background`, then
  `sh docs/agents/plan-runs/wait-suite.sh "<WS>/tmp/suite.txt"` with `run_in_background`, and end the turn; on the first
  notice of either (the script's exit, or `FINISHED`; a `STALE` line goes by « Waiting »), dispatch a fresh `read`; its
  `VERIFIER:` line is the result. Both run from the worktree (`Run both from the worktree.`). The `fail` paragraph of the
  old step 3 stays after it (fix round unless `suite cut off`, `a suite still runs` or `DÉLAI DÉPASSÉ`), with
  `dispatch a new \`start\` and a new wait, once` for the last case; its old pin (`DÉLAI DÉPASSÉ`) is rewritten to that.
- `run-notes.md` and `reviewer.md` carry the same sentence: `Run only foreground commands that end within ten
  minutes, one test file at a time; the whole suite is the verifier's \`verify.sh\`, started by the task controller.`
- `run-controller.md`, after the paragraph of « After the last task » ending `lags puts main's own commits in the diff.`:
  `A follow-up task's brief is written by an agent on \`sonnet\`. The closing review stays on \`opus\`; a brief that
  needs design goes to a design sitting (\`design-sitting.md\`).` And in « After a cut-off », `a suite its verifier
  started` becomes `a suite its task controller started` (the 110 minutes and `ninety-nine minutes` stay: pinned).
- `wait-suite.sh`: line 2 `right after dispatching its verifier` becomes `right after it starts verify.sh`; line 5
  `before it starts one.` becomes `before it writes verify.sh.`. Nothing else: the grace, the silence and the file name
  are unchanged.

**The proof.** Copy `$T/proofs/w1-longwait`, base commit `c44cdae`, one task commit (amended once after the check). Run: `node test/hooks.js .` on the copy; last line `ALL CHECKS PASSED`, exit 0. The red was run in a clone (`$T/proofs/w1-red`) with the new `test/hooks.js` over the base docs: 15 `FAIL:` lines (counted), then a Node `ENOENT` crash on `left.pid` (the old `verifier.md` has no matching `verify.sh` block), which leaves a `verify-sh-*` folder in the OS temp dir, harmless. The pins after the crash did not print; the pin (e) was tested apart (Step 2) and printed `false`. The `-nt` check on the fake `verify.sh` is green from the start (it pins unchanged behaviour); the `-nt` pin on `verifier.md` is red on the old text. The negative pin `verifier.md ne lance rien en arrière-plan` is green on the old text, and was seen red by a mutation: `Run it with run_in_background.` appended to `verifier.md` printed `FAIL: verifier.md ne lance rien en arrière-plan`. No build step (no `src/`); `sh test/run-all.sh` is not run.

- [ ] **Step 1: Save the base.** Run `git rev-parse HEAD`; note it as BASE. Run `node test/hooks.js .` and keep its
  last line (it must be `ALL CHECKS PASSED`): the pins are green before any change.
- [ ] **Step 2: Write the pins and see them red.** In `test/hooks.js`: (a) rewrite the pin
  `task-controller.md relance un vérificateur après STALE` to `/\`no suite runs\`: [^.]*dispatch a new verifier with a new wait/`;
  (b) drop `'verifier.md'` from the list of the loop `for (const f of ['task-controller.md', 'batch-controller.md',
  'closing-review.md', …])` that requires a controller to wait; (c) add after that loop, in French, one pin for each quoted sentence of Notes (the `start:` and `read:` lines and the
  `On \`ready <commit>\`, run …, and end your turn` sentence in `task-controller.md`; `ready <commit>` is no verdict and
  its read-back; in `verifier.md`, as `const vl = oneLine('verifier.md')`, `You never run the suite`, `You never wait for
  anything`, `Your dispatch begins with …`, `Do not run it`, the `ready <commit>` return and the `-nt` guard; the
  ten-minute sentence in `run-notes.md` and `reviewer.md`; in `run-controller.md`, as `const rcl = oneLine('run-controller.md')`,
  the #183 rule and `a suite its task controller started` with no `its verifier started`). (d) End the `verifyBlock` regex at
  `\n\s*\n\s*Do not run it` instead of `and run`, and add `ok(verifyBlock.includes('exec sh test/run-all.sh'), …)`
  and, after the pid-removal check, `waitFor(\`cd "${verifyDir}" && [ tmp/suite.txt -nt tmp/verify.sh ] && echo newer\`) === 'newer'`.
  (e) Rewrite the `a suite still runs` pin of `task-controller.md` to require `` `VERIFIER: fail — a suite still runs`: return `needs ruling` with the line, and start no `verify.sh` ``.
  (f) Add `ok(!/run_in_background/.test(vl), 'verifier.md ne lance rien en arrière-plan')` among the `vl` pins, and
  rewrite the `DÉLAI DÉPASSÉ` pin to `dispatch a new \`start\` and a new wait, once`.
  Run `node test/hooks.js .`: it must print one `FAIL:` line for each new or rewritten pin of (a) to (f) except
  those named next (15 on the proof's copy; the count follows how the pins of (c) are grouped, so check that (a),
  (c), (d) and (f) each print at least one `FAIL:` line, not the figure: (b) only drops a check, and (e) comes after
  the crash, which is why Step 2b checks it apart), then end in the `ENOENT` crash on `left.pid` (expected: the old docs have
  no `verify.sh` block to run; it leaves a harmless `verify-sh-*` folder in the OS temp dir). Two pins do not print
  red there: the `-nt` check on the fake `verify.sh` is green from the start (a regression pin, not a fix), and the
  `-nt` pin on the `verifier.md` text is the red one; the negative pin (f) is green on the old text, so make it red
  once: append `Run it with run_in_background.` to `verifier.md`, run `node test/hooks.js .`, see
  `FAIL: verifier.md ne lance rien en arrière-plan`, then undo the line.
- [ ] **Step 2b: Check pin (e) apart.** Run
  `node -e "const t=require('fs').readFileSync('docs/agents/plan-runs/task-controller.md','utf8').replace(/\s+/g,' ');console.log(/\`VERIFIER: fail — a suite still runs\`: return \`needs ruling\` with the line, and start no \`verify\.sh\`/.test(t))"`:
  it prints `false` on the old file. If a pin's line is missing, the pin is wrong: fix the pin, not the docs.
- [ ] **Step 3: Rewrite `verifier.md`** as Notes says. Check: `grep -c "never wait for anything" docs/agents/plan-runs/verifier.md`
  prints `1`, and `grep -n "run_in_background" docs/agents/plan-runs/verifier.md` prints no line that has the verifier
  start the suite.
- [ ] **Step 4: Rewrite « Waiting » and step 3 of `task-controller.md`** as Notes says, and the table row to
  ``| Verifier | `haiku` | `docs/agents/plan-runs/verifier.md`, dispatched twice (step 3) |``. Check with
  `grep -n "verifier\|verify.sh\|suite.txt" docs/agents/plan-runs/*.md`: no line of the other files says the verifier runs or
  waits for the suite, or that a controller waits on « its verifier's » suite (the generic mentions in `closing-review.md`,
  `ledger-template.md`, `one-session.md`, `reviewer.md` and `run-notes.md` stay).
- [ ] **Step 5: Edit `run-notes.md`, `reviewer.md`, `run-controller.md`, the two comments of `wait-suite.sh` and the
  `TESTING.md` row** as Files says. Each old text occurs once: an edit whose old text is not found exactly once stops the step.
- [ ] **Step 6: Run `node test/hooks.js .`.** Expected: no `FAIL:` line, and the last line is exactly
  `ALL CHECKS PASSED` (exit 0). The `FAIL:` lines of Step 2 are gone.
- [ ] **Step 7: Commit.** `git add docs/agents/plan-runs/reviewer.md docs/agents/plan-runs/run-controller.md
  docs/agents/plan-runs/run-notes.md docs/agents/plan-runs/task-controller.md docs/agents/plan-runs/verifier.md
  docs/agents/plan-runs/wait-suite.sh test/hooks.js TESTING.md`, then commit with the message
  `docs(plan-runs): the task controller runs the suite and the verifier is dispatched twice, start then read, so the long wait is no longer an agent's; the implementer and reviewer run only ten-minute commands; a follow-up task's brief is written on sonnet (#188, #183)`.

Done when: `node test/hooks.js .` ends with `ALL CHECKS PASSED`; the pins of Step 2 failed on the old docs; the
`start` / `read` / `ready <commit>` words match the header's D68 bullet letter for letter; no kit file has a verifier
run or wait for the suite; one commit holds exactly the eight files.

### Task 2: The phrases factory, and A2's phrases in the kind phrases-a2; an empty phrases.a2.js and its own credit file

Class: mechanical
Ticket: {T-a2-sentences}
Promises: none
Why: A2's 22 units (35 to 56) need five Tatoeba phrases each, and `kinds/phrases.js` is written for units 13 to 34 alone. This task makes it a factory, as 5b1 and 5b2 did for other kinds, and adds the sibling kind `phrases-a2` with its own file and credit, so that A2's Merge never rewrites A1's. It is a refactor, an empty file, one Check rule and one change to `split()`. It leaves: no phrase written, `UNEXPLAINED_BUDGET` and `AHEAD_BUDGET` untouched.

**Files:**
- Create: `tools/content/lib/phrases.js` (`kind(o)`, the body of `kinds/phrases.js` below its requires), `tools/content/kinds/phrases-a2.js`, `src/content/phrases.a2.js`, `docs/attribution/tatoeba-phrases.a2.tsv`.
- Modify: `tools/content/kinds/phrases.js` (its French head comment kept, then one call of the factory), `build.sh` and `test/smoke.js` (after `lexicon.a2.js`), `index.html` and `artifact.html` (rebuilt).
- Test: `test/content.js` (the block that starts `/* Les phrases prises dans Tatoeba, src/content/phrases.a1c.js`), `test/tools/fanout.js` (`beforeA2`; the emptied-files list; a new section before `le genre scenarios`).

**Interfaces:**
- Consumes: `kinds/words.js` and `kinds/words-a2.js` `UNITS`; `lib/kit.js`'s kind contract; `kinds/examples.js` (`cut`, `MAX`, `RULES`).
- Produces: `require('tools/content/lib/phrases').kind({ units, file, lexicon, credit, head })` returns the module the old `kinds/phrases.js` exported (plus `UNITS`). `file` is under `src/content/`, `lexicon` the file of the units it fills (loaded before `file`), `credit` under `docs/attribution/`, `head` the six French comment lines. Tasks 6 and 7 consume it.

**Notes:**
- Each kind has its credit file: `write` rewrites its credit whole.
- `kinds/phrases.js` keeps its six `head` lines word for word: `phrases.a1c.js` must not change by a byte. Step 5's test pins the file; the existing `phrases` section pins A1's credit file.
- `beforeA2` (fanout.js) already drops every `ids.tsv` line of a `words-a2` unit, `:p` lines included. `emptyPhrasesA2(dir)` is for the sections that do not call it: it resets the file, the credit and the `<unit>:p<n>` lines.
- The new Check rule (Step 6) makes true what the header says, that each kind's Check refuses what `test/smoke.js` would refuse of a phrase: `U.bare` (Dutch) and `U.bareFr` (the French the page shows, written or linked) strip a leading article unless the text ends in `. ! ? …`. It is in the factory, so A1's kind has it too; A1's Merge bytes do not move.
- Trap: LF working files (`git config core.autocrlf input` before the checkout: CRLF makes `fanout.js` fail on `flemish.tsv`).
- **The proof.** On `$T/proofs/w23-j` (a clone of `c44cdae`, task 1, then this commit; `.cache` filled). On `c44cdae`: `fanout.js` `975 contrôles, KIT CONFORME`; `content.js` `20416 contrôles, CONTENU CONFORME`, its `phrases` line `110 phrase(s) de Tatoeba dans les unités, 110 créditée(s)`. After: `fanout.js` `1013 contrôles, KIT CONFORME`, with an earlier form of Step 5's tests (the replay of this text: `1016 contrôles, KIT CONFORME`, on its copy and on a fresh clone without `.cache`), `content.js` `20436 contrôles, CONTENU CONFORME`, its line ending `(A1 110, A2 0)`; `smoke.js` `ALL CHECKS PASSED` (measured before Step 5(c), which touches no page file). The real Split of `phrases-a2` offers 880 candidates, all distinct (812 with both translations, 68 English only), 40 a row; the Check rules refuse none. Reds: Steps 4 to 7.

- [ ] **Step 1: Baselines.** `node test/tools/fanout.js .` and `node test/content.js .`: keep the last lines `<f0>`, `<c0>` and the `phrases` line.
- [ ] **Step 2: The factory.** Create `tools/content/lib/phrases.js`: a French head saying what `kind(o)` takes; the old file's requires (paths `./table`, `./bare`, `../kinds/examples`, `../../../test/lib/…`) and constants; then `function kind(o)` holding the old body, with `UNITS`, `FILE`, `CREDIT`, `HEADER` and the two messages naming the file taken from `o`; `module.exports = { kind };`. Replace the body of `kinds/phrases.js` after its comment by `const { UNITS } = require('./words');` and `module.exports = require('../lib/phrases').kind({ units: UNITS, file: 'phrases.a1c.js', lexicon: 'lexicon.a1c.js', credit: 'tatoeba-phrases.tsv', head: [<the six comment lines of the old HEADER, verbatim>] })`. A refactor: Steps 5 and 8 are its check.
- [ ] **Step 3: The sibling kind and its files.** `tools/content/kinds/phrases-a2.js`: a French comment of five lines (Merge rewrites `phrases.a2.js`, the `ids.tsv` lines `<unit>:p<i>` and `tatoeba-phrases.a2.tsv` whole; A1's do not move), `const { UNITS } = require('./words-a2');` and the call, with a six-line `head` naming `units 35 à 56`, the credit, the kind and `lexicon.a2.js`. Write `src/content/phrases.a2.js` from the kind, never by hand: `node -e "const K=require('./tools/content/kinds/phrases-a2');process.stdout.write(K.file([]).map(l=>l+'\n').join(''))" > src/content/phrases.a2.js`. `docs/attribution/tatoeba-phrases.a2.tsv`: the seven `#` lines of `tatoeba-phrases.tsv` with its name, `units 35 à 56` and the kind `phrases-a2`, then `CREDITS`. LF endings.
- [ ] **Step 4: Wire the page.** `build.sh`: `src/content/phrases.a2.js` right after `src/content/lexicon.a2.js`; `test/smoke.js`: `'src/content/phrases.a2.js'` right after `'src/content/lexicon.a2.js'`. `sh build.sh`. The Step 7 section tests both lines; red: delete the `build.sh` line, expect `FAIL: le SRC de build.sh charge phrases.a2.js juste après lexicon.a2.js`, restore it.
- [ ] **Step 5: A1 stays as it was, tests first.** In the new section (Step 7), once `K1` (kind `phrases`) and `CA` (the course) are loaded: (a) rebuild each unit of `K1.UNITS` from `CA` as `{ unit, phrases: [{ nl, fr, en, src }] }` and assert `K1.file(units)` joined with `\n` equals `src/content/phrases.a1c.js`, 22 units; red: a space after each `  ]);` of `file()` gives `1 ÉCHEC(S)`. (b) On a copy of the repo's kit **without `.cache`**, as a fresh checkout and CI have none (`copyKit(ROOT, REALP)`), `runIn(REALP, 'split.js', [REALP, <REALP>/drafts/phrases])` is `{ code: 0, lines: [] }`: `sur le cours du dépôt, Split phrases ne coupe rien …`. So `split()` reads the extract only once it has a unit to cut: with none, it returns no batch before `tl.extract()`. Reds: the extract read first gives `{ code: 1, lines: ["fail phrases -: the kind's split threw: .cache/tatoeba/extract.tsv is missing: run node tools/content/tatoeba.js ."] }`, `<n> contrôles, 1 ÉCHEC(S)`, this test alone (the replay's `<n>`: 1016; (c)'s forty-sentence test writes its extract first, so it passes); `kinds/phrases.js` requiring `./words-a2`. The whole suite cannot show it: measured, it stops after 188 s in the older `phrases` section (`FAIL: Split coupe les 22 unités en 4 lots`, then `CRASH … ENOENT`), before this test. Show it with `node tools/content/split.js . <dir>/phrases` on a copy of the tree: it prints `woordjes-praten 6`, `liefde-werkzoeken 6`, `geld-auto 6`, `sport-nieuws 4` instead of nothing. Undo each red. (c) **One sentence, one row.** `split()` gives each candidate to the first unit of `UNITS` that offers it, keyed by its id and by its Dutch as `write()` compares it (`U.norm`): a unit claims only the candidates it keeps (its first `MAX`, after the filter), so a sentence an earlier unit ranks below its first `MAX` stays free for a later unit; the old `split()` offered 6 sentences to two rows, and two accepted batches taking one passed Check apart, then Merge refused both (`one phrase, one unit`) with no way out. Tests: fixture sentence 908 (`Kunnen mensen veranderen?`, a word of `gaanworden` and one of `dingen`) stays with `gaanworden` alone; the existing fixture row `kunnen`, which repeated 510 of `vragen`, now has none (`[0, 0, 0, 0, 0]`). Both are red on the old `split()`, which also fails (b): `<n> contrôles, 3 ÉCHEC(S)`, the `FAIL`s of `kunnen`, of (b) and of 908 (the replay's `<n>`: 1016). And on the copy of (b), after `emptyPhrasesA2(REALP)` (the helper of Step 7(a): task 7's Merge fuses some units' phrases, and Split cuts no unit that holds any) and with an extract of its own in `<REALP>/.cache/tatoeba/`, written as `AEXTRACT` is: forty sentences that `gaanworden` alone offers and ranks first (one Dutch text, e.g. `Wij veranderen niet.`, ids 1001 to 1040, both translations: `tatoeba.load` keeps each id), and 908 with English only, so that `gaanworden` ranks it 41st. Split gives `gaanworden` those forty and not 908, and gives 908 to `dingen`: a unit claims only the candidates it keeps, its first `MAX`. This test passes on the old `split()`, where each unit offers on its own. Its red is claiming every sentence a unit ranks, before the cut, which leaves 908 in no row: `<n> contrôles, 1 ÉCHEC(S)`, `dingen` given `[]` where `[908]` is expected (the replay's `<n>`: 1016). The real course's figures (880 candidates, no id and no Dutch in two rows, where the old `split()` repeated 6 ids) are task 3's Step 6, measured where `.cache` is filled. A1's real Split still cuts nothing (every A1 unit has its phrases).
- [ ] **Step 6: content.js and the Check rule, tests first.** (a) Turn the block into `const phraseCredits = (credit, lo, hi, where) => { … }` (the old statements, `credit` in every message, units `n >= lo && n <= hi`, returning `{ credited, cells }`), called for `('tatoeba-phrases.tsv', 13, 34, 'src/content/phrases.a1c.js')` and `('tatoeba-phrases.a2.tsv', 35, 56, 'src/content/phrases.a2.js')`; print `  phrases         <n> phrase(s) de Tatoeba dans les unités, <n> créditée(s) (A1 <a>, A2 <b>)`. It refuses a phrase credited nowhere, an A2 phrase credited in A1's file, a credit for a phrase the file lacks, each naming phrase and file; the red is Step 7's credits test. (b) In `lib/phrases.js` `check()`, after the digits rule, for `[nl, U.bare]` and `[fr, U.bareFr]` of each phrase: when the function changes the text, push `phrase <j>: test/smoke.js ARTICLES would cut <nl|fr> « <text> » to « <cut> » (…): end the phrase with . ! ? or …`. Test (Step 7): a written French `La maison est là` (905) gives exactly that one message, `La maison est là.` gives `[]`; red: the rule's two lines deleted gives `<n> contrôles, 1 ÉCHEC(S)` (the proof's `<n>`: 1013, with an earlier form of Step 5's tests). Restore.
- [ ] **Step 7: fanout.js.** (a) `emptyPhrasesA2(dir)` before `beforeA2`'s comment: write `K.file([])` of `kinds/phrases-a2` to `phrases.a2.js`; if they exist, keep from the A2 credit its `#` lines then `K.CREDITS`, and drop from `ids.tsv` the lines `/^[^:\t]+:p\d+\t/` of `K.UNITS` (line endings kept, as `beforeA2` does); `beforeA2` calls it after `emptyScenariosA2(dir)`. (b) Add `phrases.a2.js` (`require(…'phrases-a2')).file([])`) to the emptied-files list. (c) The section `/* … le genre phrases-a2 */`, modelled on `le genre phrases` (same fixture and helpers, A2 names), with these differences: the build.sh and smoke.js wiring; `UNITS` equal `words-a2`'s 22 and the head naming `phrases.a2.js`, never `phrases.a1c.js`; the empty file and the credit holding only its column line; Step 5's two tests; an extract of eight sentences (901 to 908; 905 has no French, 907 borrows `ding` from `dingen`, 908 is Step 5(c)'s); Split `['woordjes-praten 6', 'liefde-werkzoeken 6', 'geld-auto 6', 'sport-nieuws 4']` (22 rows; naming `vragen` refused); `woordjes`'s candidates `[903, 901, 904, 906, 902, 905]`, 908 in `gaanworden` only; `rules` refusing 907 with `s borrows from a later unit: ding (dingen)`; Check (five phrases, one French written, one English changed with `edited`: `[]`; four: `['phrases is a list of 5 phrases, not 4']`; the Step 6 pair); a Merge of `woordjes` printing `ok phrases-a2 1 taken, 0 dropped`, `ok phrases.a2.js 5 phrases in 1 units`, `ok ids.tsv 5 added`, `ok tatoeba-phrases.a2.tsv 5 rows`, with `woordjes:p0` to `p4`, five credit rows, A1's two files unchanged; a Merge of the A1 unit `vragen` writing 0 phrases and changing none of the five files (`phrases.a2.js`, `ids.tsv`, `tatoeba-phrases.a2.tsv`, and A1's `phrases.a1c.js` and `tatoeba-phrases.tsv`); Merge again `ids.tsv 0 added`, and none of the five files changed (each compared with its bytes before); the second Split `['gaanworden-liefde 6', 'dingen-geld 6', 'project-sport 6', 'klachten-nieuws 3']`. (d) The credits test: `copyKit(ROOT, CC, KIT.concat('docs/attribution', 'test/content.js'))`, `emptyPhrasesA2(CC)`, a phrase `U('woordjes', [P('Dat is gewoon zo.', …, 901)])` inserted before the last line of `CC`'s `phrases.a2.js` and its credit line (`woordjes<TAB>901<TAB>anna<TAB>1901<TAB>bob<TAB>2901<TAB>dora<TAB>-`) appended to A1's credit only; `spawnSync(process.execPath, [CC/test/content.js, CC])`'s stdout holds `n’est pas créditée dans docs/attribution/tatoeba-phrases.a2.tsv` and `docs/attribution/tatoeba-phrases.tsv crédite la phrase 901 de l’unité « woordjes », qui n’est pas dans src/content/phrases.a1c.js` (its `UNEXPLAINED_BUDGET` FAIL is another guard; task 7 pins it). Red: the A2 call of `phraseCredits` given `56, 35` leaves only the A1 line: `FAIL: content.js refuse une phrase d’A2 créditée dans le fichier d’A1 seulement … : [false,true], attendu [true,true]`, `<n> contrôles, 1 ÉCHEC(S)` (the proof's `<n>`: 1013, with an earlier form of Step 5's tests); undone. Each test is written before its code.
- [ ] **Step 8: Run.** `FANOUT_LIMIT=570 node test/tools/fanout.js .` (2 to 8 minutes; 570 s lifts its own 480 s limit, which load can reach, and stays under the ten minutes; a `DÉLAI DÉPASSÉ` is load, no result: run it again): `<n> contrôles, KIT CONFORME`, `<n>` larger than `<f0>`, no ÉCHEC. `node test/content.js .`: `CONTENU CONFORME`, its `phrases` line ending `(A1 <c0's count>, A2 0)`. `sh build.sh`, then `node test/smoke.js .` (4 to 5 minutes, one command): `ALL CHECKS PASSED`.
- [ ] **Step 9: Commit.** `git add` the files listed above and `git commit -m "feat(content): the phrases factory and A2's phrases kind, phrases-a2, with an empty phrases.a2.js and its own credit file (#{T-a2-sentences})"`.

**Done when:** `phrases.a1c.js` is pinned byte for byte and A1's Split cuts nothing; `phrases-a2` Splits the 22 units into 4 batches and Merges into its own file and credit; `content.js` fails an A2 phrase credited nowhere or in A1's file, naming phrase and file (tested); Check refuses a phrase `smoke.js` ARTICLES would cut; `split()` offers a Tatoeba sentence to one row only; the three suites are green; one commit.

### Task 3: The examples and flemish Splits held to units 35–56; every Split's counts in the ledger

Class: mechanical
Ticket: {T-a2-sentences}
Promises: none
Why: the `examples` Split cuts every word with no sentence, whatever its unit, and the `flemish` Split takes as its own the 22 units of phase 4 (13 to 34). This task holds both to the 22 units of `words-a2` (35 to 56) when given no ids, and keeps the ids named: a named id still cuts its row, which is how a later sitting reworks one word. It also closes a gap in the Checks of `flemish`, `examples` (which `examples-gen` calls) and the phrases factory (`phrases`, `phrases-a2`): they passed text that Merge then fails (a QUOTE_OK word, a word the prose writes bare, « hoe lang »), and `flemish`'s passed a lemma that is only the start of a word. Then it reports the four Splits' counts on the real course for the ledger. It leaves the Merges and `examples-gen`'s Split (it reads `named.txt`) untouched.

**Files:**
- Modify: `tools/content/kinds/examples.js` (after `const sequence = require(…)`; the `split` of the kind, where it skips a source), `tools/content/kinds/flemish.js` (the `UNITS` require, the comment of `OWN`, and `check()`), in `examples.js` the line of `RULES` that reads `B.bare`, and in `tools/content/lib/phrases.js` the like line of the factory's rules (the `phrases` and `phrases-a2` kinds both).
- Test: `test/tools/fanout.js` (the examples fixture that contains `const KD = path.join(EX, 'drafts', 'examples')`; the flemish whole-course fixture that begins `Split sur le cours entier, be.js vidé des formes`).
- No `src/` change: `index.html` and `artifact.html` do not move. `sh build.sh` must leave `git status` clean of them.

**Interfaces:**
- Consumes: Task 2's tree (`fanout.js` at the count task 2 recorded; the proof's: 1013 assertions; the replay's: 1016); `kinds/words-a2.js` `UNITS`; the kit's `split(repo, kindDir, ids)`, which gives `ctx.ids` (`null` with no id).
- Produces: `examples` `split` with no ids cuts only `words-a2`'s units' words; `flemish` `OWN` is those units. FAN tasks 4, 8 and 10 read them.

**Notes:**
- In `examples.js`: `const { UNITS } = require('./words-a2');` after the `sequence` require; before `split`, `const OWN = new Set(UNITS.map(u => u.id));`; in `split`, `const named = new Set(ctx.ids || []);` and the skip becomes `s.kind !== 'word' || (s.drills && s.drills.length) || !(named.has(s.id) || OWN.has(s.unit))`. Nothing else in the Split changes: the candidates, the lots (`MAX`) and the batches are the kind's.
- In `flemish.js`: `const { UNITS } = require('./words-a2');` in place of the `words` require, and the comment above `OWN` says the 22 A2 units (35 to 56), never a union with phase 4's. `flemish`'s Merge is not touched.
- In `check()` of `flemish.js`, in `RULES` of `examples.js` and in the factory's rules of `lib/phrases.js` (task 2 moved its filter there unchanged): `const { bareOf, bareRefusals, hoeLang, hoeLangRefusal } = require('../lib/bare')`, `const B = bareOf(ctx.course())` (`bareOf(C)` in `RULES`, `T.bare` in the factory), and `bareRefusals(B, courseWords(x))` in place of a filter on `B.bare`, each refusal prefixed `be: ` (`flemish`) or `at + ': '` (`examples`, and `phrases` and `phrases-a2` through the factory; `examples-gen` calls `examples.RULES`, so it gets it too); `flemish` adds `hoeLang(be)` pushing `hoeLangRefusal('be')`, and the lemma test is whole-word: `spelling.tokens(be).some(t => spelling.stem(t) === l)` in place of `t.indexOf(l) === 0` (`reasonOf`, which Merge reads, keeps its prefix match). The refusals print exactly (the CLI prefixes `fail draft.json <id>: `): `be: « <w> » would become Dutch of the course, and <where> writes it bare in French and in English (test/lang.js 6d.4)` (`<where>` is the first field that writes it, e.g. `units[11].blurb` for `machine`); `<prefix>: « <w> » would become Dutch of the course, and test/lang.js 6d.3 then refuses its QUOTE_OK exception (test/lib/quoted.js)` (`<w>` in QUOTE_OK: `jam`, `merk`, `kroket`…); `be writes « hoe lang »: the course writes the duration « hoelang » (#128)`; `be does not use the lemma « <lemma> »`.
- A named id that already holds sentences makes the kit print `fail … not a row the kind's split cuts`: the tests name only ids that have none (`overleven:w9`, `ikengij:w24`, `tijd:w3`).
- `examples-gen` reads `named.txt` (96 words, one per line) from the set-up at `<WS>/drafts/examples-gen/named.txt`: copy it as it is into Step 6's folder; absent or not one word per line, return BLOCKED naming the file; never rewrite it.
- D19: the real-course Splits run in scratch folders `<WS>/tmp/<kind>-splits/<kind>/` (`split.js` derives the kind from the folder name), never under `<WS>/drafts/`.
- Counts below are rules or the proof's figures, marked so; the implementer measures its own (Step 7). `fanout.js` takes 2 to 8 minutes under load.
- **The proof.** On `$T/proofs/w23-j` (a clone of `c44cdae`, then task 1's patch, task 2's commit, then this commit; `.cache` filled). Before: `fanout.js` ends `1013 contrôles, KIT CONFORME` (task 2's state, with an earlier form of its Step 5 tests). After: `1026 contrôles, KIT CONFORME` (13 assertions added: the proof's figure; the replay of this text counts 1016 before and 1028 after). Red (Step 3c): with the new tests over task 2's sources, `1026 contrôles, 12 ÉCHEC(S)`, the 12 named there. The named-A1c flemish assertion passes both ways (it pins the kit's `ids`). `content.js` is unaffected (`20436 contrôles, CONTENU CONFORME`). The patch applies with `git am -3` after tasks 1 and 2, and `sh build.sh` then leaves no diff. The `examples` Split's 3218 real candidates (541 rows) hold no QUOTE_OK word, so no row loses a candidate to the new refusal; none of the 96 named words of `examples-gen` is one; the 880 candidates of the 22 `phrases-a2` rows hold none, so every row keeps its 40. Real-course counts: Step 6.

- [ ] **Step 1: Baseline.** `node test/tools/fanout.js .`: keep the last line `<f0>` (green).
- [ ] **Step 2: Tests first, the flemish fixture.** In the whole-course fixture of `flemish`: the `OWN` it builds is `require(…'kinds', 'words-a2')`'s `UNITS` (comment and message say `words-a2.js` and `(35 à 56)`). Then, before the line `/* Une unité de plus de 80 lignes fait un lot à elle seule. */`: clear `be.js` of the forms of the A1c units too (`table.update(…be.js, clearA1)` with `null` for each `nl` of `C.sources` whose `unit` is in `words`' `UNITS`); Split on a new folder `<FS>/sans-a1/flemish` (a folder is named after its kind); assert its `[code, lines]` equal the Split already measured on `cutS` (`sans id nommé, Split ne coupe rien des unités 13 à 34, même sans leurs formes dans be.js`); then name the first source of an A1c unit (`named34`) on `<FS>/nomme/flemish`: expected `{ code: 0, lines: [<the lot's name read from the printed line> + ' 1'] }`, the lot name being the one the Split printed (it is `<unit>` or `<unit>-<next>`, never assume), and that lot's `input.json` ids equal `[named34.id]` (`et ne coupe qu'elle`). Run: the moved fixture and the first new assertion fail on the old kind; the named one passes.
- [ ] **Step 3: Tests first, the examples fixture.** In the examples fixture, after `const KD = path.join(EX, 'drafts', 'examples');`: `const NAMED = ['overleven:w9', 'ikengij:w24', 'tijd:w3'];` and three assertions: Split with no ids on `<EX>/sans-id/examples` gives `{ code: 0, lines: [] }` (`sans id nommé, Split ne coupe aucun mot des unités d'avant la 35`); the old assertion `Split coupe un lot des mots qui ont une candidate` now names `NAMED` and keeps its `['overleven-tijd 3']`; a block that replaces `tatoeba.rank` by `() => [{ id: 1 }]` (restored in `finally`, so every word has a candidate) and calls `K.split(CE, { repo: EX, ids })` directly: with `ids: null`, the ids of all the batches' rows equal the `CE.sources` of kind `word`, without drills, of a unit of `words-a2` (`sans id nommé, Split coupe les mots sans phrase des unités 35 à 56, dans l'ordre du cours, et eux seuls`); with `ids: ['ikengij:w24']`, the ids not among those equal `['ikengij:w24']` (`nommé, un mot d'une unité d'avant s'y ajoute, et un seul`). The `encore` Split (`Split ne propose plus un mot qui a ses phrases`) names `tijd:w3` only (naming `overleven:w9` or `ikengij:w24`, which hold sentences by then, makes the kit print `fail … not a row the kind's split cuts`) and still prints `['tijd 1']`. The five assertions of Steps 2 and 3 (the moved flemish whole-course one, its `sans-a1` one, the three `examples` ones) are red on the old kinds; Step 3c runs them.
- [ ] **Step 3b: Tests first, Check.** `flemish` fixture, before `same(why('weekend:p1', PICK['weekend:p1'].be, 'rule:t'), [`: four assertions on `why(…)` for `'onderweg:w0'`: `'de machine, de fiets'`, `'none'` gives the 6d.4 string (`machine`, `units[11].blurb`); `'de jam, de fiets'`, `'none'` gives the 6d.3 one (`jam`); `'de velo hoe lang, de fiets'`, `'wiktionary:velo'` gives « hoe lang »; `'het velootje, de fiets'`, `'wiktionary:velo'` gives the lemma one. `une forme tirée du lemme a sa raison` becomes `'de velo, het velootje'`, still `[]`. In the `examples` fixture, beside the `hoe lang` assertion: `rules({ nl: 'Ze spreekt goed Engels, merk.', gap: 'Engels' })` filtered on `/6d.3/` gives the `s: …6d.3…` string; in the `examples-gen` block, `gwhy({ nl: 'Ik heb dorst, gij ook, merk?', … })` filtered the same gives the `sentence: …` one; in the `phrases-a2` fixture, beside the `rulesA` assertion that refuses 907 (`s borrows from a later unit: ding (dingen)`, task 2's Step 7(c)), `rulesA('Dat is gewoon zo, merk.')` filtered the same gives the `s: …` one.
- [ ] **Step 3c: The red.** With every new test in and the sources untouched, run `FANOUT_LIMIT=570 node test/tools/fanout.js .` (the limit raised from 480 s, as twelve failures run longer under load, and kept under the ten minutes; a `DÉLAI DÉPASSÉ` is load, no result: run it again). Exactly the assertions named in Steps 2, 3 and 3b fail, each getting `[]` or its old lines: the five of Steps 2 and 3, and seven of Step 3b (flemish `machine`, `hoe lang`, lemma `velo`/`velootje` refused, `jam`; examples `merk`; examples-gen `merk`; phrases-a2 `merk`); `une forme tirée du lemme a sa raison` (`velo, velootje`) and the named-A1c pin pass both ways. Last line `1026 contrôles, 12 ÉCHEC(S)` (the proof's figure; the replay's: `1028 contrôles, 12 ÉCHEC(S)`).
- [ ] **Step 4: The Splits and Check.** Make the source edits of the Notes. Run `node test/tools/fanout.js .`: last line `<n> contrôles, KIT CONFORME`, `<n>` larger than `<f0>`, no ÉCHEC (the proof's copy: 1013 to 1026; the replay's: 1016 to 1028).
- [ ] **Step 5: Red undone.** Nothing to undo. If Step 3c was skipped: revert the three sources, run, see the 12, put them back, run again: green.
- [ ] **Step 6: The Splits on the real course.** For each of `examples`, `phrases-a2`, `flemish`, `examples-gen`, make `<WS>/tmp/<kind>-splits/<kind>/` and run `node tools/content/split.js . <that folder>` (for `examples-gen`, first `cp <WS>/drafts/examples-gen/named.txt` into its folder; copy it as it is, Notes). Do not edit the course. Report, per kind, the rows, the batches, and the batch names with sizes. Rules: `examples` holds only A2 units' words (so a count at most the number of A2 words with no sentence); `phrases-a2` has 22 rows, one per unit, and no candidate id and no Dutch text in two rows (task 2's `split()`): `node -e "const fs=require('fs'),p=require('path'),d=process.argv[1];const r=[].concat(...fs.readdirSync(d).filter(b=>fs.existsSync(p.join(d,b,'input.json'))).map(b=>JSON.parse(fs.readFileSync(p.join(d,b,'input.json'),'utf8'))));const c=[].concat(...r.map(x=>x.candidates));const all=[].concat(...r.map(x=>[...new Set(x.candidates.map(y=>y.nl))]));console.log(r.length,c.length,new Set(c.map(y=>y.id)).size,all.length-new Set(all).size)" <WS>/tmp/phrases-a2-splits/phrases-a2` prints the rows, the candidates, their distinct ids and the Dutch texts in two rows: the first is 22, the third equals the second, the fourth is 0; `flemish` has no row of a unit before 35; `examples-gen` has 96 rows. Proof's figures on `c44cdae` (re-measure; a different figure is reported, not forced): `examples` before this task 558 rows in 14 batches, after 541 rows in 14 batches (`woordjes` 43 to `afval-nieuws` 40); `phrases-a2` 22 rows in 4 batches (6, 6, 6, 4), the line `22 880 880 0` (the replay's); `flemish` before 681 rows in 11 batches (A1c's units as `OWN`), after 637 rows in 10 batches (`woordjes-gaanworden 80` to `nieuws 30`, none of units 1 to 34); `examples-gen` 96 rows in 3 batches (31, 33, 32).
- [ ] **Step 7: The report.** The implementer writes, in its report file `<WS>/reports/task-3-impl.md`, one block headed `task 3 Split:` with one line per kind (`examples`, `phrases-a2`, `flemish`, `examples-gen`): rows, batches, as measured in Step 6 (for `phrases-a2`, also the line its `node -e` printed), then the last lines of `fanout.js` before and after, and any figure that differs from the proof's, with its reason if found. The task controller quotes that block in the Log entry's « Scope and decisions » line (task-controller.md step 8, in the form of ledger-template.md); an implementer never writes the ledger.
- [ ] **Step 8: Run.** `sh build.sh` (last line `built (local only) index.html (…), artifact.html (…)`), then `git status --short`: only the two kinds, `tools/content/lib/phrases.js` and `test/tools/fanout.js` appear, `index.html` and `artifact.html` unchanged. `node test/tools/fanout.js .`: `KIT CONFORME`. `node test/content.js .` (about 16 s): `CONTENU CONFORME`. Not `run-all.sh`.
- [ ] **Step 9: Commit.** `git add tools/content/kinds/examples.js tools/content/kinds/flemish.js tools/content/lib/phrases.js test/tools/fanout.js` and `git commit -m "fix(content): the examples and flemish Splits cut units 35–56 when given no ids, the ids named still cut their rows, and the Checks of flemish, examples and the phrases factory refuse what Merge would, QUOTE_OK words included (#{T-a2-sentences})"`.

**Done when:** the Checks of `flemish`, `examples` (so `examples-gen`) and the phrases factory refuse what the strings of the Notes say; with no ids, `examples` and `flemish` cut nothing of units 1 to 34 and everything of 35 to 56 they cut before; a named id still cuts; the block `task 3 Split:` with the counts of the four Splits is in the report file; `fanout.js` and `content.js` are green; one commit of four files.

### Task 4: FAN examples
Class: fan-out
Ticket: {T-a2-sentences}
Kind: examples
Drafting after: 3
Split: node tools/content/split.js . "<WS>/drafts/examples"
Check: node tools/content/check.js "<WS>/drafts/examples/<batch>"
Merged by: task 5
Reader model: sonnet
Why: D14 (source, then skip), D15 and D17 (a Tatoeba sentence with one translation is kept, the drafter writes the other, and every written translation is read whole), D27 and D49 (readers on Sonnet: the Dutch is Tatoeba's, and the written sides go to the maintainer's reading list anyway) and D28 (a row still disputed after its second reader is ruled by the run controller, in the ledger's Rulings). The A2 words that have a Tatoeba candidate have no example sentence, so no cloze, no tiles to order and no dictation (the 96 that have none are task 8's, D70). Given no ids, Split cuts only A2's words (task 3), in whole units, about 40 rows a batch. **Rule:** the lines Split prints are the ones task 3's return recorded in the ledger's Log, and their rows sum to that task's count. **The proof's figure:** 541 rows in 14 batches, `woordjes 43, gaanworden 36, lichaam-tijdstip 50, karakter 30, praten 28, liefde 31, dingen 37, huren-verbinden 41, gezond-werkzoeken 39, geld-project 35, gemeente-koken 42, overleg-auto 45, sport-klachten 44, afval-nieuws 40`, 3 218 candidates, 56 of them offered to two rows (18 to rows of two batches). A word skipped here **waits** (D14); task 13 lists it. If Split prints `fail examples -: the kind's split threw: .cache/tatoeba/extract.tsv is missing: run node tools/content/tatoeba.js .`, run `node tools/content/fetch.js . tatoeba --from "<TD>"` and `node tools/content/tatoeba.js .`, then Split again.

**The guards.** Check refuses every guard of `content.js`, `dehet.js` and `lang.js` 6d.3 and 6d.4 that a sentence can trip, in the batch and with its own reason (the kit's `RULES`: gap, 4 to 8 tiles, nothing borrowed or never taught, forms OpenTaal knows, « hoe lang », names and tokens, digits, register tag, article, bare plural, a word of QUOTE_OK), so a bad row fails there and never at Merge (Call 7). Measured on the proof copy over all 3 218 candidates with the gap guessed: 11 fail, and 0 hold a QUOTE_OK word (task 3's count) (gap 6, article 1, bare plural 4), and every one of the 541 rows keeps a passing one. Three things no Check sees:

| Left to | What |
|---|---|
| the Format's `uniq -d` line (a batch) and task 5 Step 1 (across batches) | a sentence taken by two words: it passes Check, Merge and every suite (the course already holds 19 such Tatoeba sentences) |
| the readers and the maintainer's reading list | what a written side says, its sense and its typography (a straight apostrophe or quote passes Check) |
| nothing: covered | the full `exercices` build: a word's rungs read its sentence only through `cloze`, which `RULES` calls itself, and its 4 to 8 tiles (measured on 1 024 mechanical sentences: `0 échec(s)`) |

## Format

```json
{"id": "woordjes:w3", "stamp": "0f2233bb", "sentences": [{"src": 739989, "nl": "Laat mij niet alleen!", "gap": "mij", "en": "Don't leave me alone.", "enSrc": 2208389, "fr": "Ne me laisse pas seul !", "frSrc": 477390}, {"src": 5459145, "nl": "Had u mij nodig?", "gap": "mij", "en": "Did you need me?", "enSrc": 3333961, "fr": "Aviez-vous besoin de moi ?", "frSrc": 5442260}]}
```

- One row per input row, in its order. Copy `id` and `stamp` unchanged, then give `sentences`, and no other field except `skip` and `unsure`.
- The input row is `{ id, stamp, copies, nl, unit, art, meaning: { fr, en }, candidates }`; a candidate `{ id, nl, owner, en: [{ id, text, owner }], fr: [{ id, text, owner }], tiles }`, where `en` or `fr` may be `[]` (D17: Tatoeba links no translation in that language). Candidates come in rank order: both translations first, then English only, then French only.
- `sentences` holds one or two sentences, the better first. Take two when two good candidates show the word in different places or forms; one good sentence is better than two where one is weak. The two are never one sentence (same `src`, or same Dutch once case and punctuation are ignored).
- **One sentence, one word.** A candidate may be offered to more than one row. Take it for one word only, the word it shows best. Before Check, `grep -o '"src": *[0-9]*' "<WS>/drafts/examples/<batch>/draft.json" | tr -d ' ' | sort | uniq -d` prints nothing. Across batches no one can see it while drafting: task 5's Step 1 runs the same command on every `draft.json` and reports each hit; a hit is not a stop.
- A sentence is `{ src, nl, gap, en, enSrc, fr, frSrc }`:
  - `src` is a candidate's `id`, and `nl` is that candidate's `nl` character for character: a sentence is taken as Tatoeba writes it, `je` stays `je`, and a candidate that would need a change is not taken. **Copy every text you take from the input file, never retype it** (a side you write is the only text you type): the French keeps a no-break space before `?`, `!`, `:` and `;`, and Check's refusal then prints two strings that look the same.
  - `gap` is the one tile the cloze hides: the word as `nl` writes it (with its capital at the start of the sentence), or the form the sentence uses (`noem` for `noemen`). For a word with an article, the noun without it. For a word of several tiles, one of them.
  - `enSrc` is the `id` of one of the candidate's `en` and `en` its `text`; `frSrc` and `fr` the same. Take the translation that renders the sentence best, in the same register: `u` is « you » and « vous », `je` and `jij` are « tu ».
- **A translation Tatoeba lacks is yours to write (D17).** When the candidate's `en` (or `fr`) is `[]`, give `"enSrc": null` (`"frSrc": null`) and write `en` (`fr`) yourself: what the Dutch says, no more and no less (its tense, its negation, its number, `u` as « vous »/« you », `je` as « tu »), in Belgian French (« septante », « nonante », « le GSM ») or plain English, with the typographic apostrophe « ’ », the same digits as the other side, no name and no `{…}` token. Never write a side Tatoeba links: Check refuses it. A written translation puts the row on the maintainer's reading list, whole (D15): prefer a candidate with both translations, and take an English-only or French-only one only when none with both fits the word. A sentence never has both sides written.
  ```json
  {"id": "woordjes:w13", "stamp": "a74a1cca", "sentences": [{"src": 13602506, "nl": "Ik heb vooral honger en niet veel dorst.", "gap": "vooral", "en": "I'm mainly hungry and not very thirsty.", "enSrc": 13602507, "fr": "Surtout, j’ai faim et pas très soif.", "frSrc": null}]}
  ```
- Change a linked translation only when none of the linked ones fits. Then `edited` gives the reason, on one line, and `enSrc` (`frSrc`) stays the id of the translation you changed; the credit file marks it adapted. Reasons: a different sense, a register that does not match the Dutch, a mistake, a tense no learner says, digits that `en` and `fr` do not share. American spelling is not. `edited` is not for a written side.
- With no sentence to take, give `"sentences": []` and `"skip": "<why, in one line>"` (D14). Read every candidate first: a word is skipped when none shows it in the sense `meaning` gives, or none a Flemish colleague would say. The word then waits.
- A row you doubt carries `"unsure": "<why, in one line>"`: the reader reads it first.
- Check names each refusing row and sentence, for: a `src`, `enSrc` or `frSrc` that is not the row's or its candidate's; a field missing or added; a side with a space at either end; `skip` beside a sentence, or a row with neither; a third sentence; a changed `nl`; a written side Tatoeba links, or both sides written; a changed translation with no `edited`, or `edited` with nothing changed; a gap that is not the word; 4 to 8 tiles; a form borrowed from a later unit or never taught, or one OpenTaal does not know; « hoe lang »; a contradicted article; a bare plural a prose already writes; a word of QUOTE_OK (« <w> » would become Dutch of the course, and 6d.3 refuses its exception); a name or `{…}` token; digits that differ; a register tag in `en`; two sentences that are one. A refused draft also leaves `review.json` unread: fix the draft first. Every candidate's Dutch already keeps most of these through `rank`; « hoe lang », the article, a bare plural and the gap are Check's alone, so a candidate can still be refused for its Dutch (11 of the 3 218 are): take another; what else is left to you is the gap, the translations and the digits.
- A verdict carries `id` and `verdict`, and no other field. No row goes to the maintainer by rule: a written or edited translation reaches their list through `readWhole`, not through a verdict.

## Reader focus

- **A written translation, read whole against the Dutch.** Where `enSrc` or `frSrc` is `null`, read the written side as the maintainer will: does it say exactly what `nl` says? Dispute a tense, a negation, a number, « tu » for `u` or « vous » for `je`, a word added or dropped, a name, French that is not Belgian, a straight apostrophe or quote. Read these rows first, with the `edited` ones.
- **Tatoeba's text, told truthfully (D49).** `nl` and each linked side are Tatoeba's, unchanged; an `edited` reason is true and the edit the smallest that fixes it. Dispute a kept linked side that says something else than the Dutch.
- **The sense.** The word has the sense `meaning` gives, not a homograph or a fixed turn that teaches something else: « de brand » the fire, not « branden » to burn.
- **Flanders, content, A2.** A Flemish colleague would find it natural: dispute what only the Netherlands says (« hartstikke », « doei », « pinnen »); `je` and `jij` as Tatoeba wrote them are not a reason. It suits an adult learning at work (no violence, politics, religion), and it is short and plain enough for a learner at the word's unit.
- **The gap.** Hiding it leaves a sentence the learner can complete from the meaning: it is the word, not a neighbour.
- **One sentence, one word.** Two rows of the batch do not share a `src` (the `uniq -d` line prints nothing); dispute the row that could take another candidate. Two sentences of a row are not near-copies.
- **A `skip`.** Is there really no candidate to take? A both-translation candidate that fits is not skipped for a written one, nor the reverse.
- `unsure` rows first, then rows with a `null` side or `edited`.

```
Fan-out: task 4 — kind examples — after 3 — Split: node tools/content/split.js . "<WS>/drafts/examples" — Check: node tools/content/check.js "<WS>/drafts/examples/<batch>" — merged by task 5 — reader model: sonnet
```

### Task 5: Merge examples: the Tatoeba sentences of units 35–56

Class: mechanical
Ticket: {T-a2-sentences}
Promises: none
Why: task 4's drafts hold one or two Tatoeba sentences for each A2 word that has a candidate, each row read by a reader that is not its drafter. This task writes them into the course: `src/content/sourced.js` takes them under their words, and `docs/attribution/tatoeba.tsv` takes one credit line a sentence. The course then teaches an A2 word with a cloze, tiles and a dictation, which A1c's words have had since plan 4c. **`AHEAD_BUDGET` stays 170.** Check refused every row that borrowed a later unit's word or a form the course never teaches, so the sentences add to the denominator of `séquence` and to nothing else (D52 lets a Merge that teaches raise a budget; this one teaches nothing, and a rise is a fault of Check: Step 4). `UNEXPLAINED_BUDGET`, `HOLLOW_BUDGET` and `TEXTLESS_BUDGET` stay as they are (0, 3, 22): the measured figures are in the proof. The merged sentences are unreachable by a learner until unit 34 is done (A2's units open after it), so a check here shows what the files and the built exercises hold, not what the page shows; the learner pass of gate 13 shows a sentence on the page.

**Files:**
- Modify: `src/content/sourced.js`, `docs/attribution/tatoeba.tsv` (both written by Merge), `index.html`, `artifact.html` (both written by `sh build.sh`).
- No `test/` file, no `TESTING.md` line, no comment above `AHEAD_BUDGET` changes: plan 4c's steps 5 and 6 are not repeated. The comment above the budget is task 9's and task 11's to extend, and says today that A2's words and rules raised it; the « Encore ouvert » line of `TESTING.md` counts A1's words without a sentence (17 of 912), which A2's rows do not move. **The docs are task 12's** (`TESTING.md` still says A2 has « ni phrases, ni exemples » until it).

**Interfaces:**
- Consumes: task 4's batches under `<WS>/drafts/examples` (Split's `split.txt` and one folder a batch, each with `draft.json` and `review.json`; every row `keep` or settled by a second reader); task 3's `OWN` units.
- Produces: the sentences under their words, one credit line each. Task 9 (`examples-gen`) Merges after this one and finds those words with a sentence; task 12 counts them.

**Notes:**
- Every figure below marked **rule** is a rule the run holds to; **the proof's** is what the proof copy printed for ten hand rows (11 sentences). The real run Merges 541 rows, hundreds of sentences: its figures are measured by the implementer and written in its return, never taken from the proof.
- The rows are Merged whole: `<taken>` counts the rows of `split.txt`, `<set>` the rows that hold a sentence (a `skip` row is taken and sets nothing).
- **Foreground commands only, each under ten minutes, one test file at a time. Never `run-all.sh`.** Measured on the proof copy (this desktop): `content.js` 20 s, `dehet.js` under 1 s, the build 2 s; `smoke.js` **557 s to 926 s depending on load** (both ends `ALL CHECKS PASSED`, the output unchanged by the Merge), too near the ten-minute limit, so the implementer does not run it; `lang.js` 1750 s on *bulk*'s 1 024 sentences when the desktop is quiet (`34793 contrôles, LANGUE CONFORME`, silence 85 s of the 900 `wait-suite.sh` allows; not run on the ten hand rows); on a loaded desktop the base took 5708 s with a silence of 368 s of the 450 s lang.js allows, and the Merge does not change the count (34793 before and after). They, `pace.js`, `journey.js` and every other suite are the verify's full suite, which reads their lines: this task's own check is `content.js` and `dehet.js`, the two that read `sourced.js` and `tatoeba.tsv`. The verifier says in its verdict which suites it saw in the finished `suite.txt`.
- A sentence two words share passes Check, Merge and every suite (measured: `3396760` under `wereld` and `mogelijk`, both written, `content.js` and `dehet.js` conform; the course already holds 19 Tatoeba sentences under two words), and the kit refuses a ruling on an accepted batch's row: Step 1's `uniq -d` across batches counts such sentences and reports them, and is not a stop.

- **The proof.** A proof copy (LF, `core.autocrlf` false, 0 carriage returns in the changed files; base `c44cdae`, tasks 1 to 3 applied, then this task). The hand rows, ten in two batches (`woordjes`, `praten`): 10 taken, 9 set, 11 sentences. A mechanical draft of all 541 rows (`e-examples-bulk`, not committed) took 1 024 sentences for 539 words, and measured the real run's scale; its figures are marked *bulk*.

- [ ] **Step 1: Before.** From the worktree, with task 4's drafts in `<WS>/drafts/examples`:
  ```
  mkdir -p "<WS>/tmp"
  cat "<WS>"/drafts/examples/*/draft.json | grep -o '"src": *[0-9]*' | tr -d ' ' | sort | uniq -d
  for f in "<WS>"/drafts/examples/*/draft.json; do echo "$f"; grep -o '"id": *"[^"]*"\|"src": *<src>' "$f"; done
  sh build.sh | tail -n 1 > "<WS>/tmp/build-5-before.txt"
  node test/content.js . > "<WS>/tmp/content-5-before.txt"
  node test/dehet.js . > "<WS>/tmp/dehet-5-before.txt"
  ```
  Expected: the first command prints the sentences two rows took, one `"src":<n>` a line, or nothing (**rule**: this is not a stop: no draft is edited and Merge goes on). For each line the second command, with `<n>` for `<src>`, prints in each batch the ids and the `src` in order, and the row is the last `id` before the `src`. The implementer's report carries a block `task 5 cross-batch:` with the count and each `src` with its two rows (`<src>: <batch>/<row>, <batch>/<row>`), or `task 5 cross-batch: 0`; the task controller quotes it in its Log. The proof's hand rows share none (a `src` made shared on a scratch copy printed `4695735` with its two rows, and Merge passed with `2 taken, 0 dropped`). Then the build prints `built (local only) index.html (<n> bytes), artifact.html (<m> bytes)` (the proof's: `1522909` and `1522295`), `content-5-before.txt` ends `CONTENU CONFORME` and holds the lines `  séquence        170 / <s0> phrases empruntent en avant (budget 170)` and `  sourcées        <a0> phrase(s) sur <b0> mot(s), <c0> de Tatoeba créditée(s)` (the proof's: `170 / 1518`, `1104 / 695 / 1016`, `20436 contrôles`, `exercices 29530`, `orthographe 12697 formes`), and dehet ends `DE/HET : TOUT EST CONFORME` with `  articles en phrase  <p0>` (the proof's: `265`). Keep `<s0>`, `<a0>`, `<b0>`, `<c0>`, `<p0>`. The tree is clean after task 4: `git status --short` prints nothing.

- [ ] **Step 2: Run Merge.**
  ```
  node tools/content/merge.js . "<WS>/drafts/examples"
  ```
  Expected: exit 0 and exactly three lines:
  ```
  ok examples <taken> taken, <dropped> dropped
  ok sourced.js <set> set, 0 removed
  ok tatoeba.tsv <n> rows
  ```
  **Rules:** `<taken>` + `<dropped>` is the number of rows task 4's Split printed (the sum of the lines in task 3's ledger entry); `<n>` is `<c0>` plus the sentences Merge took from Tatoeba (a sentence with a written side is one of them); `git diff --stat` then shows `docs/attribution/tatoeba.tsv` and `src/content/sourced.js` only, insertions only (the proof's: `ok examples 10 taken, 0 dropped`, `ok sourced.js 9 set, 0 removed`, `ok tatoeba.tsv 1027 rows`; 11 and 9 lines added; *bulk*: `541 taken`, `539 set`, `2040 rows`). A row `dropped` is one the second reader disputed and the run controller ruled to drop: it sets nothing. Run the Merge a second time: the same three lines, and the two files byte for byte as after the first run (`cmp` them against copies, `git diff --stat` is the same). A `fail` line: stop, and return its text with `needs ruling`; never edit a draft, a stamp or a review (the usual `fail … stale` means a stamp moved: a word's meaning, article or hand drill changed since Split, which tasks 5 to 11 do not do).

- [ ] **Step 3: Build.**
  ```
  sh build.sh | tail -n 1
  ```
  Expected: `built (local only) index.html (<n> bytes), artifact.html (<m> bytes)`, both larger than `build-5-before.txt`'s (the proof's, for 11 sentences: `1524461` and `1523847`).

- [ ] **Step 4: The content check.**
  ```
  node test/content.js . > "<WS>/tmp/content-5-after.txt"
  diff "<WS>/tmp/content-5-before.txt" "<WS>/tmp/content-5-after.txt"
  ```
  Expected: it ends `CONTENU CONFORME`; and the diff names **exactly these lines**, and no other:
  - `orthographe`: more forms (**rule**: the forms the new sentences add that no sentence had; the proof's 12697 → 12747);
  - `exercices`: more built, still `0 échec(s)` and `3 échelon(s) de secours` (**rule**; the proof's 29530 → 29548);
  - `séquence`: `170 / <s0 + sentences set>` and the budget `170`: **the first figure is 170, or the task stops** (**rule**: Check refuses a borrowed form; the proof's `170 / 1529`, *bulk* `170 / 2542`);
  - `sourcées`: `<a0 + sentences>` phrases, `<b0 + set>` words, `<c0 + Tatoeba sentences>` credited (**rule**; the proof's `1115 / 704 / 1027`);
  - the check count, which grows with the sentences (the proof's `20436` → `20529`; *bulk* `28197`).
  `explications`, `leurres`, `phrases` (A2 stays 0 until task 7), `textes` and `ids` do not move (**rule**: `UNEXPLAINED_BUDGET` stays 0 because every A2 word already has its note, `HOLLOW_BUDGET` stays 3 and `TEXTLESS_BUDGET` 22: the proof's lines and *bulk*'s are the same as before). A `FAIL` line: stop and return it with `needs ruling`. When `séquence`'s first figure is not 170 (**rule**: a rise is a fault, header Call 7), name the sentences with the Write tool: write `<WS>/tmp/ahead-5.js`
  ```js
  /* Les phrases sourcées des unités 35 à 56 qui empruntent en avant : pour nommer, tâche 5, celles qui feraient monter la ligne « séquence » de test/content.js. Attendu : aucune ligne, puis « 0 phrase(s) sourcée(s) en avant ». */
  const path = require('path');
  const ROOT = path.resolve(process.argv[2]);
  const browser = require(path.join(ROOT, 'test', 'lib', 'browser'));
  const sequence = require(path.join(ROOT, 'test', 'lib', 'sequence'));
  const NL = browser.open({ root: ROOT, seed: browser.SEED, skip: [browser.APP] }).NL;
  NL.state.open().then(() => {
    NL.content.refresh();
    const first = sequence.firstUnits(NL.content);
    let n = 0;
    NL.content.units.forEach((u, ui) => (u.words || []).forEach(w => (w.drills || []).forEach(d => {
      const miss = sequence.ahead(d.nl, ui, first);
      if (ui >= 34 && d.src !== undefined && miss.length) { n++; console.log(u.id + ' ' + w.nl + ' ' + d.src + ' « ' + d.nl + ' » : ' + miss.join(', ')); }
    })));
    console.log(n + ' phrase(s) sourcée(s) en avant');
  });
  ```
  and run `node "<WS>/tmp/ahead-5.js" .`: its last line prints `0 phrase(s) sourcée(s) en avant` in the proof, on the hand rows and on *bulk*'s 1 024 sentences (without the `ui >= 34` filter it names four sentences of A1c, `bedoelen`, `zitten`, `leggen`, `bloeden`, which are among the 170: plan 5b2's comment lists three of them). The implementer returns `needs ruling` with the lines it printed, and neither lowers nor raises the budget, nor re-pins it (D52, header Call 7).

- [ ] **Step 5: Dehet.**
  ```
  node test/dehet.js . > "<WS>/tmp/dehet-5-after.txt"
  ```
  Expected: ends `DE/HET : TOUT EST CONFORME`; `  articles en phrase  <p>` is **at least** `<p0>` (**rule**: Merge adds sentences, and one that writes an article before its noun adds to the count; the proof's 265 → 265, *bulk* 371). A `FAIL:` line names a sentence whose article Check accepted: stop and return it with `needs ruling`, a fault of the kit.

- [ ] **Step 6: What this task leaves to the verify.** Write nothing and run nothing: `smoke.js` (557 to 926 s on the proof copy, ending `ALL CHECKS PASSED`, its output unchanged by the Merge: a sentence is not an item, `items 1824 (words 1549, phrases 224, patterns 51)`), `lang.js` (1750 s quiet to 5708 s loaded on *bulk*: its 6d.4 check is what Check's `proseBare` mirrors), `pace.js`, `journey.js`, `sync.js`, `engine.js` and the rest are the verify's `suite.txt`. The verifier names them in its verdict by the line it read.

- [ ] **Step 7: Commit.**
  ```
  git add artifact.html docs/attribution/tatoeba.tsv index.html src/content/sourced.js
  git commit -m "feat(content): Merge examples: one or two Tatoeba sentences for the words of units 35–56, the translation Tatoeba lacks written for the course; AHEAD_BUDGET stays 170 (D52) (#{T-a2-sentences})"
  ```
  `git diff --stat HEAD~1` shows these four files and nothing else; no `.cache`, no `<WS>` file, no `draft.json` is staged.

Done when: Merge printed its three `ok` lines with `<taken>` + `<dropped>` the sum of task 4's Split, and a second run changed nothing; `node test/content.js .` ends `CONTENU CONFORME` with `séquence 170 / … (budget 170)` and a `sourcées` line that counts the merged sentences, no other line moved but those of Step 4; `node test/dehet.js .` ends `DE/HET : TOUT EST CONFORME`; the commit holds the four files of Step 7; the return lists what was left to the verify (Step 6), and a `needs ruling` is its whole return when `séquence`'s first figure is not 170.

### Task 6: FAN phrases-a2
Class: fan-out
Ticket: {T-a2-sentences}
Kind: phrases-a2
Drafting after: 2, 5
Split: node tools/content/split.js . "<WS>/drafts/phrases-a2"
Check: node tools/content/check.js "<WS>/drafts/phrases-a2/<batch>"
Merged by: task 7
Reader model: sonnet
Why: D17 (a Tatoeba phrase keeps the translations Tatoeba links; the drafter writes the one it lacks, and a written translation is read whole), D27 and D49 (readers on Sonnet: the Dutch is Tatoeba's, and written sides go to the maintainer's list anyway), D28 (a row still disputed after its second reader is ruled by the run controller, in the ledger's Rulings). It waits for task 2 (the kind, its ARTICLES rule, and a Split that offers each sentence to one row only) and for task 5 (the examples Merge: Check refuses a phrase that repeats the Dutch the course holds). **Rule:** the lines Split prints sum to 22 rows, one per unit of `words-a2`. The proof's lines: `woordjes-praten 6`, `liefde-werkzoeken 6`, `geld-auto 6`, `sport-nieuws 4`; its candidate figures: 22 rows, 880 candidates (40 a row), all 880 distinct (812 with both translations, 68 with English only, none with French only). A drafter takes five phrases a row, never fewer: a row with no five passing candidates is a fault of Split, returned with `unsure`. If Split prints `fail phrases-a2 -: …extract.tsv is missing…`, run `node tools/content/fetch.js . tatoeba --from "<TD>"` and `node tools/content/tatoeba.js .`, then Split again.

Guards no Check holds (everything else a row can trip is refused by Check, in the batch):
- The same sentence in two rows: it cannot happen, because Split offers each sentence to one row (task 2). Within a row, five different sentences, and Merge refuses a repeat (`one phrase, one unit`).
- A phrase without a note (`UNEXPLAINED_BUDGET`): by design until plan 5b4; task 7 raises the budget by what it Merges.
- The sense, Flanders, the register: the readers (D15) and the maintainer's reading list (`readWhole`).

## Format

```json
{"id": "woordjes", "stamp": "dce2053d", "phrases": [{"src": 4722699, "nl": "Wacht gewoon even.", "en": "Just wait a little while.", "enSrc": 4719524, "fr": "Attends une minute.", "frSrc": 810281}, {"src": 7800957, "nl": "Hoeveel kost de kilo prei?", "en": "How much is the kilo of leek?", "enSrc": 436219, "fr": "Combien coûte le kilo de poireaux ?", "frSrc": null}]}
```

(Two phrases shown; a row holds five. `stamp` is the one Split wrote in the row's input. The second phrase writes its French: `frSrc` null.)

- One row per input row, in its order. Copy `id` and `stamp` unchanged, then give `phrases`, and no other field except `edited` and `unsure`. There is no `skip`.
- The input row is `{ id, stamp, copies, unit, n, name, words, candidates }`: one row is one unit. A candidate is `{ id, nl, owner, en: [{ id, text, owner }], fr: [...], tiles, words }`; `en` or `fr` may be `[]` (Tatoeba links no translation in that language). Candidates come in rank order, both translations first.
- **Five phrases, five different sentences** (Check refuses a repeat inside the row). They show as many of the unit's words as the candidates allow, in the simplest sentences (the reader holds this). Prefer a candidate with both translations (the reader holds it).
- A phrase is exactly `{ src, nl, en, enSrc, fr, frSrc }`:
  - `src` is a candidate's `id`; `nl` is that candidate's `nl`, character for character. A candidate that would need a change is not taken. **Copy every text you take from the input file, never retype it** (a side you write is the only text you type): the French keeps a no-break space before `?`, `!`, `:` and `;`, and Check's refusal then prints two strings that look the same.
  - `enSrc` is the `id` of one of the candidate's `en`, and `en` its `text`; `frSrc` and `fr` the same. Choose the linked translation that fits the Dutch's register, `u` as « you » and « vous », `je` and `jij` as « tu » (the reader holds it).
  - **End every phrase with `.`, `!`, `?` or `…`**, in `nl` and in `fr`. Check refuses it only when a leading article would be cut (the page strips « de », « het », « een », « le », « la », « un »… from a text not so ended: `test/smoke.js` ARTICLES); the reader holds the rest. A candidate whose Dutch has no final punctuation is not taken.
  - A `u` in `nl` glossed « you » in `en` carries the tag `(informal, Flemish u)` when `fr` says « tu », `(formal)` otherwise. Appended to a linked English it is a change: the row's `edited` says `en: the register tag of u`.
- **A translation Tatoeba lacks is yours to write (D17).** When the candidate's `en` (or `fr`) is `[]`, give `"enSrc": null` (`"frSrc": null`) and write the side: what the Dutch says, no more and no less (tense, negation, number, `u` as « vous »/« you »), in Belgian French (« septante », « nonante ») or plain English, with the typographic apostrophe « ’ » (never « ' »), the same digits as the other side, no name and no `{…}` token (a token in one side also trips the digits rule), and the final punctuation above. Never write a side Tatoeba links; never write both sides. A written side puts the row on the maintainer's list, whole.
- Change a linked translation only when none fits. Then the row's `edited` gives the reason, on one line with no space at either end, and `enSrc` (`frSrc`) stays the id of the translation you changed. Reasons: a different sense, a register that does not match, a mistake, a tense no learner says, digits the two sides do not share, the register tag. American spelling is not. `edited` is the row's, not a phrase's, and never for a written side.
- A row you doubt carries `"unsure": "<why, one line>"`: the reader reads it first.
- **Check names the refusing phrase and says what to fix.** Beyond the rules above it holds: 3 to 8 tiles; nothing from a later unit and no form no unit teaches; a form OpenTaal or `flemish.tsv` knows; no default name or `{…}` token; no « hoe lang » (the course writes « hoelang »); a Dutch that is not already the course's; a word of QUOTE_OK or one the prose writes bare (`lang.js` 6d.3, 6d.4); the same digits in `en` and `fr`; the `u` tag; no English another item says with no sense in common. The `rank` rules fire only if the course moved since Split. A refused draft leaves `review.json` unread: fix the draft first. A batch with an undrafted row prints `fail draft.json <row>: missing`.
- A verdict carries `id` and `verdict`, and no other field. No row goes to the maintainer by verdict: a written or edited translation reaches the reading list through `readWhole`.

## Reader focus

- **A written translation, read whole against the Dutch.** Where `enSrc` or `frSrc` is `null`: does it say exactly what `nl` says? Dispute a tense, a negation, a number, « tu » for `u`, a word added or dropped, French that is not Belgian, a missing final stop. Read these rows, and the `edited` ones, first.
- **Tatoeba's text, told truthfully (D49).** `nl` and each linked side are Tatoeba's, unchanged; an `edited` reason is true and the edit the smallest that fixes it.
- **A phrase for the unit.** Each of the five shows a word of the unit in the sense `meaning` gives; the five show several of the unit's words. Dispute a row that shows one word five times when the candidates offered more.
- **Flanders, content, level.** A Flemish colleague finds it natural (dispute what only the Netherlands says); it suits an adult learner at work; it is short and plain enough for the unit. None of this is pinned by a test: the readers' alone.
- `unsure` rows first, then rows with a `null` side or `edited`.

```
Fan-out: task 6 — kind phrases-a2 — after 2, 5 — Split: node tools/content/split.js . "<WS>/drafts/phrases-a2" — Check: node tools/content/check.js "<WS>/drafts/phrases-a2/<batch>" — merged by task 7 — reader model: sonnet
```

### Task 7: Merge phrases-a2: AHEAD_BUDGET pinned, UNEXPLAINED_BUDGET raised

Class: mechanical
Ticket: {T-a2-sentences}
Merges: phrases-a2
Promises: none
Why: task 6's drafts hold five Tatoeba phrases for each unit of 35–56, each row read by a reader that is not its drafter. This task writes them into the course: `src/content/phrases.a2.js` takes them under their units, `docs/attribution/tatoeba-phrases.a2.tsv` one credit line a phrase, and `test/data/ids.tsv` one line a phrase. **`AHEAD_BUDGET` stays 170 (D52).** The count reads the example sentences of words (`w.drills`), not phrases, and Check refused every phrase that borrows a later unit or a form the course never teaches, so no phrase can move it; the pin is already in both directions, and a comment says why. **`UNEXPLAINED_BUDGET` rises** (D52 lets a Merge that teaches raise a budget): a phrase of Tatoeba has no bilingual note until plan 5b4, so every merged phrase is one item with no explanation, five a unit. `HOLLOW_BUDGET` stays 3, `TEXTLESS_BUDGET` 22, and A1c's phrase files keep their bytes. The docs are task 12's.

**Files:**
- Modify: `src/content/phrases.a2.js`, `docs/attribution/tatoeba-phrases.a2.tsv`, `test/data/ids.tsv` (all three written by Merge), `index.html`, `artifact.html` (both written by `sh build.sh`), and `test/content.js` (two comments and the value of `UNEXPLAINED_BUDGET`: Step 5).
- No other `test/` file, no fixture: `test/tools/fanout.js` empties the A2 files in its fixtures (`emptyPhrasesA2`, `beforePhrases`), so the merged file breaks none of its counts; `smoke.js` and `learner-pass.js` hold no literal item or phrase count.

**Interfaces:**
- Consumes: task 6's batches under `<WS>/drafts/phrases-a2` (Split's `split.txt` and one folder a batch, each with `draft.json` and `review.json`; every row `keep` or settled by a second reader); task 5's Merge, whose examples are already in `sourced.js`.
- Produces: five phrases a unit, one credit line each, ids pinned. Task 9 and task 11 Merge after this one; task 12 counts the phrases.

**Notes:**
- **Rule** figures are held by the run; **the proof's** are what the proof copy printed for ten hand rows (units `woordjes`, `liefde`). The real run Merges 22 rows, 110 phrases: its figures are measured and returned, never taken from the proof.
- **Foreground commands only, each under ten minutes, one test file at a time. Never `run-all.sh`.** Measured on the proof copy: `content.js` 20 s, `dehet.js` under 1 s, the build 2 s, `fanout.js` about two minutes alone, 246 s with `FANOUT_LIMIT=1500` beside other jobs. `smoke.js` (557 to 652 s) and `lang.js` (1750 s) are over or too near the limit: the implementer does not run them; the verify's full suite does.
- **The count of `UNEXPLAINED_BUDGET` is the rule** `5 × <units Merged>` (the proof's: 2 units, 10). The implementer reads it from `content.js` (Step 4's `FAIL: <k> élément(s) sans explication`), checks that it is five times `<u>`, the units Merge reports taking (a dropped row is legitimate and has no phrases), and writes `<k>`: a `<k>` that is not 5 × `<u>` means a unit holds fewer than five phrases or a phrase has a note, and the task stops with `needs ruling`.
- **The proof.** Proof copy `$T/proofs/p-phrases` (LF, `core.autocrlf` false; base `c44cdae`, tasks 1, 2, 3 and 5 applied, then this task). Hand rows, ten in two batches (`woordjes-praten`, `liefde-werkzoeken`; `hand\phrases-a2\`): Merge taken 2 units, 10 phrases; the built files grow by 16 lines each.

- [ ] **Step 1: Before.** From the worktree, with task 6's drafts in `<WS>/drafts/phrases-a2`:
  ```
  mkdir -p "<WS>/tmp"
  cp src/content/phrases.a1c.js "<WS>/tmp/a1c-before.js"
  cp docs/attribution/tatoeba-phrases.tsv "<WS>/tmp/a1c-before.tsv"
  sh build.sh | tail -n 1 > "<WS>/tmp/build-7-before.txt"
  node test/content.js . > "<WS>/tmp/content-7-before.txt"
  node test/dehet.js . > "<WS>/tmp/dehet-7-before.txt"
  ```
  Expected: the build prints `built (local only) index.html (<n> bytes), artifact.html (<m> bytes)` (the proof's: `1524461` and `1523847`), `content-7-before.txt` ends `CONTENU CONFORME` and holds `  explications    0 / <i0> …` (`UNEXPLAINED_BUDGET` 0 at this point), `  séquence        170 / <s0> …` and `  phrases` with `A2 0` (the proof's: `20529 contrôles`, `explications 0 / 1824`, `séquence 170 / 1529`), and dehet ends `DE/HET : TOUT EST CONFORME`. Keep `<i0>`, `<s0>` and the others: Step 4 compares them.

- [ ] **Step 2: Run Merge.**
  ```
  node tools/content/merge.js . "<WS>/drafts/phrases-a2"
  ```
  Expected: exit 0 and exactly four lines:
  ```
  ok phrases-a2 <taken> taken, <dropped> dropped
  ok phrases.a2.js <n> phrases in <u> units
  ok ids.tsv <n> added
  ok tatoeba-phrases.a2.tsv <n> rows
  ```
  **Rules:** `<taken>` + `<dropped>` is the number of rows task 6's Split printed (22); `<n>` is five a unit taken, `<u>` the units taken (the proof's: `2 taken, 0 dropped`, `10 phrases in 2 units`, `10 added`, `10 rows`). `git diff --stat` then shows exactly `docs/attribution/tatoeba-phrases.a2.tsv`, `src/content/phrases.a2.js` and `test/data/ids.tsv`, insertions only. Run it a second time: the same lines but `ok ids.tsv 0 added`, the three files `cmp`-identical to copies taken after the first run. A `fail` line (a sense clash, a unit that already holds phrases no taken row writes, an id pinned to another Dutch): stop, return its text with `needs ruling`, and never edit a draft, a stamp or a review. **`one phrase, one unit` is the guard against a sentence two rows share** (task 2's Split offers each sentence to one row, so it cannot happen): if Merge prints it, return `needs ruling` with that line, because a kit fault let two rows share a sentence.

- [ ] **Step 3: A1 keeps its bytes.**
  ```
  cmp src/content/phrases.a1c.js "<WS>/tmp/a1c-before.js" && cmp docs/attribution/tatoeba-phrases.tsv "<WS>/tmp/a1c-before.tsv" && echo same
  ```
  Expected: `same` (**rule**: the Merge of A2 writes the A2 files only; the proof's `cmp` printed nothing and `same`).

- [ ] **Step 4: The content check, before the budget.**
  ```
  sh build.sh | tail -n 1
  node test/content.js . > "<WS>/tmp/content-7-merged.txt"
  ```
  Expected: the build line, both sizes larger than `build-7-before.txt`'s (the proof's: `1525542` and `1524928`). `content-7-merged.txt` holds **one** `FAIL`, the unexplained one: `FAIL: <k> élément(s) sans explication en français et en anglais, budget 0 : …` followed by the first six items (`woordjes:p0 …`), and the line `<checks> contrôles, 1 ÉCHEC(S)`. **Rule:** `<k>` is 5 × `<u>`, the units Merge took (the proof's: `10`); any other `FAIL` line is a fault: stop, return it with `needs ruling`. Compared with `content-7-before.txt`, the other lines moved only as these **rules** say, and none else: `exercices` more built, still `0 échec(s)` and `3 échelon(s) de secours`; `orthographe` more forms; `phrases` `<110 + n> … (A1 110, A2 <n>)` (the proof's `120`, `A2 10`); `gardes`, `ids` and the check count grow (the proof's: `20575 contrôles`, `exercices 29718`, `orthographe 12781`, `ids 1801/1801`, `gardes 1783`); **`séquence` stays `170 / <s0>`** (the proof's `170 / 1529`), with `HOLLOW_BUDGET` 3 and `TEXTLESS_BUDGET` 22 unchanged: `AHEAD_BUDGET` stays 170 and has no rise path here: no phrase moves `sequence.firstUnits`, since Check keeps a phrase's every form to one its unit or an earlier one already teaches, so a red `séquence` at this task is `needs ruling`; a `séquence` that is not 170, or a changed `HOLLOW` or `TEXTLESS`, is a fault of Check: stop with `needs ruling` and neither lower nor raise a budget but the one of Step 5.

- [ ] **Step 5: The budgets (red, then green).** Edit `test/content.js` by text, not by line number: find the line `const UNEXPLAINED_BUDGET = 0;`, with its comment block above it, and the line `const AHEAD_BUDGET = 170;`, with its comment block above it (the two lines are on the same page: `grep -n "UNEXPLAINED_BUDGET =\|AHEAD_BUDGET =" test/content.js`).
  1. Above `const UNEXPLAINED_BUDGET`, after the comment lines already there, add (French, as the file):
     ```
     // Les phrases de phrases.a2.js (plan 5b3) le montent : une phrase de Tatoeba n’a pas de note avant le plan 5b4, et chaque unité fondue en ajoute cinq (<k> pour les <u> unités fondues).
     ```
     and set `const UNEXPLAINED_BUDGET = <k>;` (the proof's: 10, for 2 units; **rule**: 5 per unit Merged).
  2. Above `const AHEAD_BUDGET = 170;`, after the comment lines already there, add:
     ```
     // Les phrases de phrases.a2.js (plan 5b3) ne le bougent pas : ce compte lit les phrases d’exemple des mots (drills), et Check refuse avant Merge une phrase qui emprunte en avant ou qu’aucune unité n’enseigne.
     ```
     and leave the value `170`.
  3. Green: `node test/content.js . | tail -n 1` ends `<checks> contrôles, CONTENU CONFORME` with `  explications    <k> / <i0 + phrases> … (budget <k>)` and `  séquence        170 / <s0> … (budget 170)` (the proof's: `10 / 1834`, `20575 contrôles`).
  4. Red, both ways, each mutation undone at once. Keep a copy first (`cp test/content.js "<WS>/tmp/content.good"`), then for each of these four, edit the value, run `node test/content.js . | grep -E "FAIL|contrôles"`, and restore with `cp "<WS>/tmp/content.good" test/content.js`:

     | Mutation | Expected, the first line |
     |---|---|
     | `UNEXPLAINED_BUDGET` = `<k - 1>` | `FAIL: <k> élément(s) sans explication … budget <k - 1> : …` |
     | `UNEXPLAINED_BUDGET` = `<k + 1>` | `FAIL: seulement <k> élément(s) sans explication : baisser UNEXPLAINED_BUDGET à <k> pour verrouiller le gain` |
     | `AHEAD_BUDGET` = `169` | `FAIL: 170 phrases d’exemple empruntent … budget 169 — baisser le budget …` |
     | `AHEAD_BUDGET` = `171` | `FAIL: seulement 170 phrases empruntent en avant : baisser AHEAD_BUDGET à 170 pour verrouiller le gain` |

     Each run ends `<checks> contrôles, 1 ÉCHEC(S)` (the proof's, all four printed these lines). After the fourth, `cmp test/content.js "<WS>/tmp/content.good"` prints nothing, and `node test/content.js . | tail -n 1` is green again. Never leave a mutation in the file.
  5. `node test/dehet.js .` ends `DE/HET : TOUT EST CONFORME` and `  articles en phrase  <p>` is at least the `before` figure (**rule**: a phrase that writes an article before its noun adds to it; the proof's 265 → 265).

- [ ] **Step 6: The kit's suite.**
  ```
  node test/tools/fanout.js .
  ```
  Expected: it ends `<n> contrôles, KIT CONFORME`, exit 0, in under ten minutes; **rule:** `<n>` is the count task 3's return recorded in the Log, tasks 5 and 7 add none (the proof's: 1026 at task 3 on the proof chain, 246 s; the replay's: 1028 at task 3 and at task 12). It loads the merged `phrases.a2.js`; its «le fichier vide ne change rien» tests use fixtures that empty the A2 files, so none moves. A `FAIL`: stop and return it with `needs ruling`; the fix is task 2's fixture, never a count written here.

- [ ] **Step 7: What this task leaves to the verify.** Write nothing and run nothing: `smoke.js` (557 to 652 s on a quiet desktop, 1 448 s under load, `ALL CHECKS PASSED` on the proof copy with the ten hand rows Merged; it prints `items … phrases …` and holds no literal count), `lang.js` (about 1750 s), `pace.js`, `journey.js`, `sync.js`, `engine.js` and the rest are the verify's `suite.txt`.

- [ ] **Step 8: Commit.**
  ```
  git add artifact.html docs/attribution/tatoeba-phrases.a2.tsv index.html src/content/phrases.a2.js test/content.js test/data/ids.tsv
  git commit -m "feat(content): Merge phrases-a2: five Tatoeba phrases for each unit of 35–56 taken; UNEXPLAINED_BUDGET raised to the phrases that have no note until plan 5b4, AHEAD_BUDGET pinned at 170 (D52) (#{T-a2-sentences})"
  ```
  `git diff --stat HEAD~1` shows these six files and nothing else; no `.cache`, no `<WS>` file, no `draft.json` is staged. No attribution line ends the message.

Done when: Merge printed its four `ok` lines with `<taken>` + `<dropped>` the sum of task 6's Split, and a second run changed nothing and added no id; `phrases.a1c.js` and `tatoeba-phrases.tsv` are byte for byte what they were; `node test/content.js .` ends `CONTENU CONFORME` with `explications <k> / … (budget <k>)`, `séquence 170 / … (budget 170)`, `HOLLOW` 3 and `TEXTLESS` 22, the four mutations of Step 5 red as its table says, undone; `node test/dehet.js .` and `node test/tools/fanout.js .` end conform; the commit holds the six files of Step 8; the return lists `<k>`, `<u>` and what was left to the verify (Step 7), and `needs ruling` is the whole return when a line of Step 4 or 6 breaks its rule.

### Task 8: FAN examples-gen: the 96 words the maintainer named
Class: fan-out
Ticket: {T-a2-sentences}
Kind: examples-gen
Drafting after: 5
Split: node tools/content/split.js . "<WS>/drafts/examples-gen"
Check: node tools/content/check.js "<WS>/drafts/examples-gen/<batch>"
Merged by: task 9
Reader model: opus
Why: D14 (a word with no sentence to take gets one written, and a word whose sentences fit none waits), D70 (the words are the maintainer’s list, 96 of A2’s) and D27 (the sentence is invented and the reader’s own translation checks it, so the reader is Opus). Split cuts the words named in `named.txt` in whole units, about 40 rows a batch (`examples.MAX`); a word of the list that is not of the course, is twice in it, or already holds sentences is refused by Split.

**The list.** The set-up writes this block to `<WS>/drafts/examples-gen/named.txt`, beside `format.md`, before task 3's Split reads it. It has **96 lines** (counted), one Dutch word as the course's first listing writes it, article included, ordered by unit as `named-a2.txt` orders them. They are the maintainer's list (D70). A line beginning `#` or a blank line is ignored.

```
zover
plots
ineens
feliciteren
verlieven
de huurder
de verhuurder
de studio
de waarborg
het huurcontract
de makelaar
de notaris
de herstelling
de elektricien
de plaatsbeschrijving
nadat
tenzij
via
namelijk
dankzij
de allergie
de mutualiteit
de stress
de sollicitatie
solliciteren
het cv
het interimkantoor
het uurrooster
de functie
de proefperiode
de carrière
de overschrijving
overschrijven
de bankkaart
het salaris
de munt
het kasticket
de betaling
het miljoen
duizend
de interest
opleveren
de aanpassing
de wijziging
goedkeuren
uitrollen
de gebruiker
de beveiliging
de storing
de panne
het dossier
aanvragen
de aanvraag
het attest
het uittreksel
de pan
het witloof
de spruitjes
het stoofvlees
de waterzooi
de stoemp
de garnalen
de speculoos
het deeg
de snelheid
de flitspaal
de autosnelweg
de afrit
de oprit
de wegenwerken
de omleiding
de rem
inhalen
noord
zuid
de supporter
het wielrennen
de renner
de speler
turnen
de garantie
de levering
terugsturen
de webshop
de klantendienst
de inbraak
de vuilniszak
de vuilbak
de ophaling
het karton
het plastic
het gas
het journaal
de minister
de pers
de zender
```

**The Split.** Measured on the proof copy at this task's state (after task 5): **96 rows in 3 batches**, printing

```
woordjes-werkzoeken 31
geld-koken 33
auto-nieuws 32
```

(`woordjes-werkzoeken` holds woordjes, tijdstip, liefde, huren, verbinden, gezond and werkzoeken: 1, 2, 2, 10, 5, 3, 8 words; `geld-koken` holds geld, project, gemeente, koken: 10, 10, 4, 9; `auto-nieuws` holds auto, sport, klachten, afval, nieuws: 11, 5, 6, 6, 4.) **Rule:** the rows still sum to the lines of `named.txt`; the figures are the proof's. A row is `{ id, stamp, nl, unit, art, meaning: { fr, en } }`, with no candidates.

**The guards.** Merge writes `{ nl, fr, en, gap, src: 'gen' }` into `src/content/sourced.js` under the word's Dutch. Every guard a sentence can trip is refused in the batch by a Check function the Format's refusal list names, never at Merge, except these, which no Check sees:

| Guard | Refused by |
|---|---|
| the same sentence under two words, or twice in a batch | none: measured, a sentence merged under one word and drafted for another passes Check, Merge and `content.js`, and so does one Dutch twice in a batch; the in-batch `uniq -d` and the grep against the merged course are the Format's and the readers' rule; a repeat across batches stops nothing (ruling) and task 9 counts it |
| the full `exercices` build; the sense, in Flanders | none: the readers (D15) and the reading list; measured, `content.js` after a Merge of 9 sentences ended CONTENU CONFORME |

Every other guard is refused by a Check function named in the Format's refusal list.

**The proof.** Proof copy `$T/proofs/g-gen` (patches 1, 2, 3 and 5). Nine of the words, over three smaller Splits, gave three real batches in `hand\examples-gen\` (`tijdstip-werkzoeken` 4 rows, `geld-koken` 3, `auto-nieuws` 2); the nine hand rows passed Check and merged: `ok examples-gen 9 taken, 0 dropped`, then `node test/content.js .` ended `CONTENU CONFORME`. Check reads the kind from the parent folder's name: the refused row in `hand\examples-gen-refused\auto-nieuws\` is checked in a folder named `examples-gen`, and prints `fail draft.json auto:w17: sentence: « je » is not how the course says you: ge or gij`.

## Format

```json
{"id": "auto:w17", "stamp": "62e88ea9", "sentence": {"nl": "De rem van mijn fiets werkt niet goed.", "gap": "rem", "en": "The brake of my bike does not work well.", "fr": "Le frein de mon vélo ne fonctionne pas bien."}}
```

- One row per input row, in its order. Copy `id` and `stamp` unchanged, then give `sentence`, and no other field except `unsure`. There is no `skip` in this kind: a row without a sentence is refused (`missing field sentence`, `unknown field skip`).
- The input row is `{ id, stamp, copies, nl, unit, art, meaning: { fr, en } }`: write one sentence that shows the word in the sense `meaning` gives, at the word's unit.
- A sentence is `{ nl, gap, en, fr }` and nothing else: Check refuses an added or missing field.
  - `nl`: one sentence in Flemish Dutch, one line, no space at either end, 4 to 8 tiles (words, counted as the cloze counts them), ending as a sentence does. It holds only forms the course teaches at or before the word's unit and forms OpenTaal knows. Say « ge » or « gij ». The article is the word's (`de rem`). Write the word's own form.
  - `gap`: the one tile the cloze hides, the word as `nl` writes it, with its capital at the start of the sentence (`Plots` in « Plots komt hij binnen… »), the article left out (`studio` for `de studio`), and no other word. A separable verb stands as its infinitive (`Ge moet een attest aanvragen.`): its finite split form is refused (measured: « Ik vraag een attest aan. » gives `sentence: gap « aanvragen » is not the word, one tile as nl writes it, that the cloze can hide`).
  - `en`: plain English. `fr`: Belgian French (« septante », « le GSM »), with the typographic apostrophe « ’ » and no straight quote. They say what `nl` says, no more and no less (tense, negation, number; « ge » as « you » and « tu »), with the same digits on both sides and no register tag in `en` (« (formal) »).
- **Forms the course never teaches** are the commonest refusal: measured while drafting, `stond`, `kleine`, `betaalt`, `vuur` and `remt` were refused. Use the infinitive and the forms the unit's words and rules teach (`kunt … betalen`, `komt … binnen`), and count the tiles: a nine-tile sentence was refused.
- **One sentence, one word.** Two rows of a batch share no sentence: before Check, `grep -o '"nl": *"[^"]*"' "<WS>/drafts/examples-gen/<batch>/draft.json" | sort | uniq -d` prints nothing. Before writing a sentence, grep it against the merged ones: for each new `nl`, `grep -cF -- "'<nl>'" src/content/sourced.js src/content/examples.js` prints 0 for both (a Dutch with an apostrophe is written escaped there: also try it with `\'`), and do not repeat a sentence the course holds. Two batches may end on one sentence: nothing stops it (ruling), and task 9 counts those lines. No Check sees any of this, so this line and the readers keep the rule.
- **A word that waits (D14, D25).** There is no `skip`: `draft.json` holds a legal sentence for every row. Write your best sentence and add `"unsure": "<why>"`: a reason on one line with no space at either end, and nothing more (`"unsure": ""` is refused); the reader reads it first. When the reader disputes, the drafter writes a retry (`retry.json`: a full row `{ id, stamp, sentence }` of the draft's shape, which passes Check like any), and a second reader disputes again, the row is in `disputes.md` and the run controller rules it `{ "ruling": "drop", "words": null, "confirmed": true, "date": "<YYYY-MM-DD>" }` (D28); without the date Check refuses `fail rulings.json auto:w17: date is YYYY-MM-DD`. Merge then writes nothing for the word (`0 taken, 1 dropped`), the word keeps no generated sentence and task 13 lists it; a `change` ruling carries the sentence in `change.json` and merges. A word that cannot have a sentence at all goes out of `named.txt` before Split, not out of a draft.
- Check refuses, naming the row: a stamp that is not the input's; a row twice (`twice`) or left out (`missing`); a field missing or added; a side with a space at either end, an empty one, or two lines; a gap that is not the word; 3 or 9 tiles; a later unit's form (`borrows from a later unit: pers`); a form never taught (`uses forms the course never teaches: stond`); a form OpenTaal lacks (`not a form OpenTaal knows`); « hoe lang » (`writes « hoe lang »: the course writes the duration « hoelang »`); an article that contradicts the word's (`« het rem » contradicts the article « de » of the word (test/dehet.js)`); a bare plural (6d.4: `would become Dutch of the course…`) or a word of QUOTE_OK such as `merk` (6d.3: `« merk » would become Dutch of the course, and test/lang.js 6d.3 then refuses its QUOTE_OK exception (test/lib/quoted.js)`); a name or a `{…}` token (`names no one by default and holds no {…} token`); different digits; a register tag; « je », « jij », « jou » or « jouw » (`« je » is not how the course says you: ge or gij`); a straight quote in `fr` (write « ’ »); two sentences in `nl`, a full stop, `!`, `?` or `…` followed by more text (`nl is one sentence, not two`). Check names every refusing row, and a refused draft leaves `review.json` unread (`fail review.json -: draft.json missing or failing`): fix the draft first.
- A verdict is `{ id, verdict, en, fr }`: `verdict` is `keep` or `dispute: <why, one line>`, and `en` and `fr` are **the reader's own translation of `nl`**, each on one line with no space at either end, with a `dispute` too (Check refuses a verdict without them). Merge keeps the sentence's own sides; a difference of sense is a dispute. No row goes to the maintainer by verdict (`for maintainer` is refused here): every sentence reaches the reading list through `readWhole` (`generated sentence`, D15).

```json
{"id": "auto:w17", "verdict": "keep", "en": "The brake on my bike does not work properly.", "fr": "Le frein de mon vélo ne fonctionne pas bien."}
```

## Reader focus

- **Translate first** (the verdict's `en` and `fr`), before reading the row's own; French that is not Belgian, or `ge` as « vous », is a dispute too.
- **Every word of `nl` is a claim**: a word that does not exist, a Dutch of the Netherlands (« hartstikke », « doei », « pinnen »), a construction the learner has not met. A Flemish colleague would say it, with « ge » and « gij ».
- **The sense and the gap.** The word has the sense `meaning` gives (`de rem` the brake, not `remmen`), the sentence shows what it means rather than a fixed turn, and hiding it leaves a sentence the learner completes from the meaning: the word, not a neighbour.
- **The content** suits an adult learning at work: no violence, politics or religion, nothing odd, nothing that reads as a test of the word, no template (« Dit is een X. »), not two rows with the same shape.
- **One sentence, one word.** No sentence shared with another row of the batch (`uniq -d`) or with the merged course (the grep above); dispute the row that repeats.
- **A word that waits.** `unsure` rows first; dispute a sentence that does not show the word, and say why it cannot, so the drafter's retry and the ruling have what they need.

```
Fan-out: task 8 — kind examples-gen — after 5 — Split: node tools/content/split.js . "<WS>/drafts/examples-gen" — Check: node tools/content/check.js "<WS>/drafts/examples-gen/<batch>" — merged by task 9 — reader model: opus
```

### Task 9: Merge examples-gen: the sentences written for the 96 words

Class: mechanical
Ticket: {T-a2-sentences}
Promises: none
Why: task 8's drafts hold one sentence written for each of the 96 words the maintainer named (D70), each read by Opus with its own translations (D27, D49). This task writes them into the course: `src/content/sourced.js` takes each under its word, `{ nl, fr, en, gap, src: 'gen' }`, and nothing else changes: a generated sentence has no credit line (`docs/attribution/` is untouched). The 96 words then have a cloze, tiles and a dictation, which task 5 gave the rest of A2's words that have a Tatoeba candidate. **`AHEAD_BUDGET` stays 170** (D52: this Merge teaches nothing). What holds it: `RULES` in `kinds/examples.js` calls `sequence.ahead(nl, unit index, first units)`, the function `test/content.js` counts `séquence` with, and refuses `borrows from a later unit` in task 8's batch; so the sentences add to the denominator of `séquence` and to nothing else. A rise would be a fault of Check, never a re-pin: Step 4. `UNEXPLAINED_BUDGET` stays at what task 7 left it, `HOLLOW_BUDGET` 3 and `TEXTLESS_BUDGET` 22. The sentences are unreachable by a learner until unit 34 is done, so a check here shows what the files and the built exercises hold, not what the page shows (gate 13's learner pass does).

**Files:**
- Modify: `src/content/sourced.js` (written by Merge), `index.html`, `artifact.html` (written by `sh build.sh`).
- No `test/` file, no `TESTING.md` line and no comment above `AHEAD_BUDGET` changes: the docs are task 12's. **No count in `test/smoke.js`, `test/tools/fanout.js` or `test/tools/learner-pass.js` moves**: they count items, sources and fixtures, never a sentence (measured: `smoke.js` on the Merge ends `ALL CHECKS PASSED` with the `items <i>` line of the run before Step 2, unchanged by the Merge (the proof's: `items 1834`); `learner-pass.js` `24 checks, LEARNER PASS TOOLS OK` before the Merge, and it reads no course file; `fanout.js`: see Step 6).

**Interfaces:**
- Consumes: task 8's batches under `<WS>/drafts/examples-gen` (Split's `split.txt` and one folder a batch, each with `input.json`, `draft.json` and `review.json`; every row `keep`, or settled in `disputes.md` and `rulings.json`); tasks 5 and 7 merged (their commits are in the tree).
- Produces: a sentence under each named word, except a word ruled `drop`, which keeps none and which task 13 lists. Task 12 counts them.

**Notes:**
- Every figure marked **rule** is a rule the run holds to; **the proof's** is what the proof copy printed for nine hand rows (9 sentences). The real run Merges 96 rows: its figures are measured by the implementer and written in its return, never taken from the proof.
- `<taken>` counts the rows that hold a sentence, `<dropped>` the rows ruled `drop`; `<set>` equals `<taken>`.
- **Foreground commands only, each under ten minutes, one test file at a time. Never `run-all.sh`.** Measured on the proof copy: `content.js` about 20 s, `dehet.js` under 1 s, the build 2 s, Merge and Check under 3 s. This task runs these four and `learner-pass.js` (1 s) and no other suite: `smoke.js` (557 to 652 s quiet), `lang.js` and `fanout.js` (its own 480 s ceiling, `DÉLAI DÉPASSÉ` when the desktop is loaded) are the verify's.
- A sentence shared by two words passes Check, Merge and every suite (measured). The in-batch `uniq -d` and the `grep` against the merged course, Step 1, are the only guards. **A sentence shared across batches does not stop this task** (ruling): it trips no suite guard, the kit refuses a ruling on a row `disputes.md` does not hold, and the maintainer reads every sentence whole. The implementer counts those lines, and writes the count in its return.
- **The proof.** Proof copy `$T/proofs/g9m` (LF, `core.autocrlf` false; base `c44cdae`, patches 1, 2, 3, 5 and 7 applied, then this task). Hand rows, nine in three batches (`tijdstip-werkzoeken` 4, `geld-koken` 3, `auto-nieuws` 2; `hand\examples-gen\` in the sitting's folder): 9 taken, 0 dropped, 9 set.

- [ ] **Step 1: Before.** From the worktree, with task 8's drafts in `<WS>/drafts/examples-gen`:
  ```
  mkdir -p "<WS>/tmp"
  cat "<WS>"/drafts/examples-gen/*/draft.json | grep -o '"nl": *"[^"]*"' | sed 's/^"nl": *"//; s/"$//' | sort | uniq -d
  cat "<WS>"/drafts/examples-gen/*/draft.json | grep -o '"nl": *"[^"]*"' | sed 's/^"nl": *"//; s/"$//' | while IFS= read -r s; do e=$(printf '%s' "$s" | sed "s/'/\\\\'/g"); n=$(grep -cF -e "'$s'" -e "'$e'" src/content/sourced.js src/content/examples.js | awk -F: '{t+=$NF} END{print t}'); [ "$n" -gt 0 ] && echo "$n $s"; done; true
  sh build.sh | tail -n 1 > "<WS>/tmp/build-9-before.txt"
  node test/content.js . > "<WS>/tmp/content-9-before.txt"
  node test/dehet.js . > "<WS>/tmp/dehet-9-before.txt"
  ```
  Expected: the first two commands print **nothing** (**rule**: a sentence is written for one word, and none repeats a sentence the course holds). A line from the first is a sentence two rows of one `draft.json` or of two batches share, and a line from the second a sentence the course already holds: **count them and go on** (ruling: they stop nothing), and write both counts in the return, with the lines. (Per sentence, task 8's `grep -cF -- "'<nl>'" src/content/sourced.js src/content/examples.js`, and the escaped `'` form; proved on the merged copy: `examples.js` 1, `sourced.js` 1, a made-up one 0, `She's going to Brussels.` 1 where `She's …` gives 0.) Then the build prints `built (local only) index.html (<n> bytes), artifact.html (<m> bytes)` (the proof's: `1525542` and `1524928`), `content-9-before.txt` ends `CONTENU CONFORME` and holds `  séquence        170 / <s0> phrases empruntent en avant (budget 170)` and `  sourcées        <a0> phrase(s) sur <b0> mot(s), <c0> de Tatoeba créditée(s)` (the proof's: `170 / 1529`, `1115 / 704 / 1027`, `20575 contrôles`, `exercices 29718`, `orthographe 12781 formes`), and dehet ends `DE/HET : TOUT EST CONFORME` with `  articles en phrase  <p0>` (the proof's: `265`). Keep `<s0>`, `<a0>`, `<b0>`, `<c0>`, `<p0>`. `git status --short` prints nothing.

- [ ] **Step 2: Run Merge.**
  ```
  node tools/content/merge.js . "<WS>/drafts/examples-gen"
  ```
  Expected: exit 0 and exactly two lines:
  ```
  ok examples-gen <taken> taken, <dropped> dropped
  ok sourced.js <set> set, 0 removed
  ```
  **Rules:** `<taken>` + `<dropped>` is the number of rows task 8's Split printed, 96 (the sum of its three lines); `<set>` is `<taken>` (with one `drop`: `8 taken, 1 dropped`, `8 set, 0 removed`); `git diff --stat` shows `src/content/sourced.js` only, insertions only, one line a word (the proof's: `ok examples-gen 9 taken, 0 dropped`, `ok sourced.js 9 set, 0 removed`, 9 lines added). There is no `tatoeba.tsv` line: a generated sentence has no credit. Run the Merge a second time: the same two lines, and `sourced.js` byte for byte as after the first run (`cp` it before, `cmp` after). A `fail` line: stop, and return its text with `needs ruling`; never edit a draft, a stamp or a review (`fail … stale` means a stamp moved, which tasks 5 to 11 do not do).

- [ ] **Step 3: Build.**
  ```
  sh build.sh | tail -n 1
  ```
  Expected: `built (local only) index.html (<n> bytes), artifact.html (<m> bytes)`, both larger than `build-9-before.txt`'s (the proof's, for 9 sentences: `1527156` and `1526542`).

- [ ] **Step 4: The content check.**
  ```
  node test/content.js . > "<WS>/tmp/content-9-after.txt"
  diff "<WS>/tmp/content-9-before.txt" "<WS>/tmp/content-9-after.txt"
  ```
  Expected: it ends `CONTENU CONFORME`, and the diff names **exactly these lines**, and no other:
  - `orthographe`: more forms (the forms the new sentences add that no sentence had; the proof's 12781 → 12843);
  - `exercices`: more built, still `0 échec(s)` and `3 échelon(s) de secours`;
  - `séquence`: `170 / <s0 + sentences set>` and the budget `170`: **the first figure is 170, or the task stops** (the proof's `170 / 1529` → `170 / 1538`);
  - `sourcées`: `<a0 + set>` phrases, `<b0 + set>` words, and `<c0>` credited, **unchanged** (the proof's `1115 / 704 / 1027` → `1124 / 713 / 1027`; a generated sentence has no credit);
  - the check count, **+ 8 × `<set>`** (the proof's `20575` → `20647`); and `exercices` **+ 2 × `<set>`** (29718 → 29736);
  `explications`, `leurres`, `phrases`, `textes` and `ids` do not move (**rule**: every A2 word already has its note). A `FAIL` line: stop and return it with `needs ruling`. When `séquence`'s first figure is not 170 (a rise is a fault, header Call 7), name the sentences with the Write tool: write `<WS>/tmp/ahead-9.js`
  ```js
  /* Les phrases écrites (src « gen ») qui empruntent en avant : pour nommer, tâche 9, celles qui feraient monter la ligne « séquence » de test/content.js. Attendu : aucune ligne, puis « <n> phrase(s) écrite(s), 0 en avant ». */
  const path = require('path');
  const ROOT = path.resolve(process.argv[2]);
  const browser = require(path.join(ROOT, 'test', 'lib', 'browser'));
  const sequence = require(path.join(ROOT, 'test', 'lib', 'sequence'));
  const NL = browser.open({ root: ROOT, seed: browser.SEED, skip: [browser.APP] }).NL;
  NL.state.open().then(() => {
    NL.content.refresh();
    const first = sequence.firstUnits(NL.content);
    let n = 0, seen = 0;
    NL.content.units.forEach((u, ui) => (u.words || []).forEach(w => (w.drills || []).forEach(d => {
      if (d.src !== 'gen') return;
      seen++;
      const miss = sequence.ahead(d.nl, ui, first);
      if (miss.length) { n++; console.log(u.id + ' ' + w.nl + ' « ' + d.nl + ' » : ' + miss.join(', ')); }
    })));
    console.log(seen + ' phrase(s) écrite(s), ' + n + ' en avant');
  });
  ```
  and run `node "<WS>/tmp/ahead-9.js" .`: it prints `0 en avant` in the proof (88 sentences of plan 4c's examples-gen before the Merge, 97 after). The implementer returns `needs ruling` with the lines it printed, and neither lowers nor raises the budget, nor re-pins it (D52, header Call 7).

- [ ] **Step 5: Dehet.**
  ```
  node test/dehet.js . > "<WS>/tmp/dehet-9-after.txt"
  ```
  Expected: ends `DE/HET : TOUT EST CONFORME`; `  articles en phrase  <p>` is **at least** `<p0>` (**rule**; the proof's 265 → 268). A `FAIL:` line names a sentence whose article Check accepted: stop and return it with `needs ruling`, a fault of the kit.

- [ ] **Step 6: What this task leaves to the verify.** Write nothing and run nothing: `smoke.js` (557 to 652 s quiet; ends `ALL CHECKS PASSED`, its `items <i>` line unchanged by the Merge), `lang.js`, `tools/fanout.js` (its lines `cours 1783 sources, 9 avec des copies`, `examples 2 lots sur le cours mesuré…`, `examples-gen sur 2 mots nommés` count sources and fixtures, not the merged sentences; **rule** from `test/tools/fanout.js`: the `examples` fixture's `const CE = course(EX)` reads a copy whose `sourced.js` it empties first (`table.update(SOURCED, emptied)`), so the real sentences move nothing), `pace.js`, `journey.js`, `sync.js`, `engine.js` and the rest are the verify's `suite.txt`. The verifier names in its verdict the suites it saw in the finished `suite.txt`.

- [ ] **Step 7: Commit.**
  ```
  git add artifact.html index.html src/content/sourced.js
  git commit -m "feat(content): Merge examples-gen: a sentence written for each of the 96 words of units 35–56 that Tatoeba has none for, read by Opus; AHEAD_BUDGET stays 170 (D52) (#{T-a2-sentences})"
  ```
  `git diff --stat HEAD~1` shows these three files and nothing else (the proof's: 9 insertions in each); no `.cache`, no `<WS>` file, no `draft.json` is staged.

Done when: Merge printed its two `ok` lines with `<taken>` + `<dropped>` the sum of task 8's Split (96), and a second run changed nothing; `node test/content.js .` ends `CONTENU CONFORME` with `séquence 170 / … (budget 170)`, `sourcées` counting the merged sentences with its credited figure unchanged, and no other line moved but those of Step 4; `node test/dehet.js .` ends `DE/HET : TOUT EST CONFORME`; the commit holds the three files of Step 7; the return lists the cross-batch and merged-course lines of Step 1 (counted, none stopping), and what was left to the verify (Step 6); a `needs ruling` is its whole return when `séquence`'s first figure is not 170.

### Task 10: FAN flemish
Class: fan-out
Ticket: {T-a2-sentences}
Kind: flemish
Drafting after: 3, 7
Split: node tools/content/split.js . "<WS>/drafts/flemish"
Check: node tools/content/check.js "<WS>/drafts/flemish/<batch>"
Merged by: task 11
Reader model: sonnet
Why: D49 (Flemish forms for units 35-56, as plan 4c made them for 13-34). Split cuts every A2 item with no `be` (task 3 holds it to units 35-56): the words, and the phrases task 7 merged.

**Split**, on the proof copy (tasks 1, 2, 3, 5, 7 applied, the 10 phrases of two units hand-merged): 647 rows, 637 words and 10 phrases, 10 batches, `woordjes 49`, `gaanworden-lichaam 61`, `tijdstip-karakter 57`, `praten-liefde 66`, `dingen-huren 67`, `verbinden-werkzoeken 76`, `geld-gemeente 80`, `koken-overleg 55`, `auto-sport 56`, `klachten-nieuws 80`. **Rule:** a batch is whole units, 80 rows at most, 5 rows per unit of merged phrases ; the run's Split holds 637 + 5 per unit task 7 Merged (747 for 22 units; the replay's three merged units gave 652 rows in 10 batches, none over 80), and it reports its own batches to the ledger. On the copy: 3 rows offer a rule (`da` twice, `is` once), 104 list siblings (8 of them with a `be`).

**The guards.** What a form can trip, and what refuses it in the batch. The rest of the table, with the measures, is in the notes.

| Guard | Refused in the batch by |
|---|---|
| every token a form OpenTaal or `flemish.tsv` knows (`content.js` `orthographe`) | `check`: `« t » is not a form OpenTaal knows, and <evidence> does not account for it` |
| not a written wrong option of another item (`content.js` decoys) | `check`: `« d » is a written wrong option of « nl » (src/content/decoys.js)` |
| an A2 item with a form owes two written decoys (`content.js` `sans leurres`) | **none, by design: task 11's `DECOY_BUDGET`.** A true Flemish form is never avoided to spare a decoy. |
| the course accepts only what is not the Dutch itself (`srs.supports`) | `check`: `be is the Dutch itself` |
| « hoe lang » in two words (`content.js` line scan of `be.js`) | `check`: `be writes « hoe lang »: the course writes the duration « hoelang » (#128)` |
| a form whose word the prose writes bare, or a `QUOTE_OK` word (`lang.js` 6d.3, 6d.4) | `check`: `be: « w » would become Dutch of the course, and test/lang.js 6d.3 then refuses its QUOTE_OK exception (test/lib/quoted.js)`, or `… and <where> writes it bare in French and in English (test/lang.js 6d.4)` |

No `be` form can trip the lang attribute (read from rendered views by `langAttrFind`, covered by `lang.js`), the QCM and `ARTICLES` (`smoke.js`: green on the hand rows), or `AHEAD_BUDGET` (it counts the example sentences of words, `w.drills`, never `be`).

**Decoys.** An A2 item with a form owes two written decoys (`sans leurres`): task 11's `DECOY_BUDGET` absorbs it (5 items on the copy), not a reason to write no form.

## Format

```json
{"id": "liefde:p0", "stamp": "7f353a09", "be": "Wa een verrassing!", "evidence": "rule:da"}
{"id": "woordjes:p0", "stamp": "e1dfa074", "be": null, "evidence": null}
```

- Write the forms as Merge will keep them: lower case, `, ` between forms, the lemma as a whole word of `be`.
- One row per input row, in its order. Copy `id` and `stamp` unchanged, then `be` and `evidence`, and no other field except `unsure`. An input row is `{ id, stamp, copies, nl, kind, unit, meaning: { fr, en }, siblings, rules }`; `siblings` are the items of the same sense (`{ nl, be }`); `rules` holds the forms the six rules of spoken Flemish give for this `nl`, under their key (`"rule:da": "Wa een verrassing!"`), empty when none applies. Most rows are `null`: no quota.
- `be` is what a Flemish colleague from Brabant says for `nl` at work, one line, no space at either end. `null` when they say `nl` as it stands, or when `nl` already is the Flemish word; then `evidence` is `null` too. A word whose only change is `het` to `’t` is `null`; in a phrase `’t` stays a rule.
- `"evidence": "rule:<rules>"`: `be` is exactly what the rules, in the order `kunde, ge, da, nie, t, is`, each once, make of `nl`. A rule changes every occurrence of its words: a form that changes only some is not that rule's, cite `none`. After `ge` an inverted verb takes its `-t`: `doet ge`, never `doe ge`.
- `"evidence": "wiktionary:<lemma>"`: a lemma of `.cache/kaikki/belgian.tsv` (the header's set-up fills it) that `be` uses; its gloss must be the row's meaning, and Check does not compare them.
- `"evidence": "none"`: no rule and no lemma give it. The row goes `for maintainer`, no retry; your reason says what you found, who says it and where.
- A word may give several forms, comma separated, the Flemish one first; the standard form may follow, never lead. A phrase's `be` keeps at least 3 tiles, or all of `nl`'s if it has fewer.
- Write the typographic apostrophe: `da’s`, `’t`. Every word of `be` is spelled as OpenTaal spells it, or is accounted for by its evidence; Merge adds each accounted form to `test/data/flemish.tsv`.
- `be` is never a written wrong option of another item, never contains `hoe lang` in two words, and agrees with its siblings' form for the same sense. A row you doubt carries `"unsure": "<why, one line>"`. A verdict has `id` and `verdict`, nothing else.
- Check refuses, naming the row (strings printed on variants of the hand rows): `evidence is null when be is null`; `evidence is rule:<rule>[+<rule>…], wiktionary:<lemma> or none`; `be is a form on one line with no space at either end, or null`; `be is the Dutch itself: with nothing Flemish to teach, be is null`; `only the article changes, « ’t » for « het »: everyone says that, so be is null`; `be has 2 tiles: a phrase's be has at least 3`; `a word's forms are separated by commas, none empty, none twice`; `a word's first form is the Flemish one, and here it is the Dutch itself`; `be keeps the Dutch's {…} tokens`; the straight apostrophe; `« d » is a written wrong option of « nl » (src/content/decoys.js): the course would then accept it`; `rule:da gives be: cite rule:da, not none`; `no rule « wa »: the rules are kunde, ge, da, nie, t, is`; `rules are cited once each, in the order kunde, ge, da, nie, t, is`; `rule <r> changes nothing here`; `rule:da gives « Wa een verrassing! », not be`; `« jullie » has no Belgian or Flemish sense in the pinned Wiktionary extract`; `be does not use the lemma « gulder »` (a whole word: `het velootje` does not use `velo`); `« Gazet » has no Belgian or Flemish sense in the pinned Wiktionary extract` (a capitalised lemma); `be writes « hoe lang »: the course writes the duration « hoelang » (#128)`; `be: « w » would become Dutch of the course, and test/lang.js 6d.3 then refuses its QUOTE_OK exception (test/lib/quoted.js)` and its 6d.4 twin; `unknown field <f>`, `missing field <f>`, `stamp <s>, input has <s>`, a row missing, twice or out of order, and `unsure` on one line with no space at either end; `disputes.md -: review.json missing or failing`, `rulings.json -: disputes.md missing or failing`; `« gullie » is not a form OpenTaal knows, and wiktionary:gulder does not account for it: correct it, or cite evidence none`; without the extract, `.cache/kaikki/belgian.tsv is missing`; on a review, `the format sends this row to the maintainer (evidence none): its verdict is « for maintainer: <reason> »` and `« for maintainer » on a row the format does not send to the maintainer`.

## Reader focus

- Would a Flemish colleague from Brabant say it at work? Dispute West Flemish or Limburg forms, the Netherlands' Dutch passed off as Flemish, and a standard word made Flemish for the sake of it: `null` is right far more often than a form.
- Does `be` mean what `meaning` says, in the same register? A Wiktionary lemma's gloss must be the row's sense, not a part of it (`gulder` is « you » as a subject, not « your »: `woordjes:w4` is null by that sense, not by Check). A `u` row with a `ge` must suit the scene.
- `ge` replaces only the subject: an object `u` or `je` turned `ge` is wrong, and `wat` that means « a bit » is not `wa`. `rule:is` is « eens » as « once, just » (`kom is kijken`), not « eens » as « in agreement ».
- Is a Wiktionary lemma current at work today, and is it this meaning? A form that only one city says, or a dated one, is disputed.
- Check does not catch `gulder,jullie` (no space), a capital or a wrong article: the Format line and you hold those.
- Siblings agree: the same sense gets the same Flemish form.
- `unsure` rows first, then `none` rows: for a `none` row say what you found, who says it and where.

```
Fan-out: task 10 — kind flemish — after 3, 7 — Split: node tools/content/split.js . "<WS>/drafts/flemish" — Check: node tools/content/check.js "<WS>/drafts/flemish/<batch>" — merged by task 11 — reader model: sonnet
```

### Task 11: Merge flemish: DECOY_BUDGET back, pinned both ways

Class: mechanical
Ticket: {T-a2-sentences}
Merges: flemish
Promises: none
Why: task 10's drafts hold, for the words and phrases of units 35–56, a Flemish form or `null`, each row read by a reader that is not its drafter; the maintainer reads every new form whole (D15). This task writes them into the course: `src/content/be.js` takes the forms, and `test/data/flemish.tsv` one line for each form OpenTaal lacks. **`DECOY_BUDGET` comes back** (D52, as plan 4c's D29): an A2 item with a Flemish form owes two written decoys until plan 5b4's `explanations-be` Merge writes them, so `test/content.js`'s `undecoyed.length === 0` goes red at this Merge, and the line is replaced by a budget pinned in both directions at the count the Merge leaves. **`AHEAD_BUDGET` stays 170** (a rise means a Check let something through: `needs ruling`, never a silent re-pin), `UNEXPLAINED_BUDGET` stays at its value, `HOLLOW_BUDGET` stays 3 and `TEXTLESS_BUDGET` stays 22. The docs (`TESTING.md`, `GLOSSARY.md`) are task 12's.

**Files:**
- Modify: `src/content/be.js`, `test/data/flemish.tsv` (both written by Merge), `index.html`, `artifact.html` (both written by `sh build.sh`), and `test/content.js` (the `sans leurres` block: Step 4).
- No other `test/` file, no fixture. `test/tools/fanout.js` builds its own `be.js` fixtures, `smoke.js` counts `flemish variants` from the items and `lang.js` reads `be` as a Dutch table: none holds a literal count a Merge moves (Step 5 runs them).

**Interfaces:**
- Consumes: task 10's batches under `<WS>/drafts/flemish` (`split.txt`, one folder a batch with `draft.json` and `review.json`, and `disputes.md` and `rulings.json` in a batch holding a `none` row; every row `keep`, or settled by a second reader, or ruled by the run controller, D28 and D66); tasks 5, 7 and 9, whose Merges are already in the tree.
- Produces: the Flemish forms, one `flemish.tsv` line per accounted form, `DECOY_BUDGET` at `<N>`. Task 12 counts the forms and writes the docs.

**Notes:**
- Every figure marked **rule** is a rule the run holds to; **the proof's** is what the proof copy printed for ten hand rows of task 10 (four batches, `hand\flemish\`: 5 forms, 1 accounted). The real run's figures are measured by the implementer and written in its return, never taken from the proof.
- **Foreground commands only, each under ten minutes, one test file at a time. Never `run-all.sh`.** Measured on the proof copy (LF, `core.autocrlf` false: base `c44cdae`, tasks 1, 2, 3, 5, 7 and 9 applied with `git am -3`, `.cache` filled): `content.js` 16 s, `dehet.js` under 1 s, the build 2 s. `fanout.js` runs in Step 5 with `FANOUT_LIMIT=570`, which keeps it under the ten minutes; `smoke.js` and `lang.js` are the verify's `suite.txt`, and the implementer runs neither.
- **`<N>` is the rule** « the count the run's Merge leaves »: the items of « Comment le dit-on ici ? » (`NL.srs.supports(x, 'vlaams')`) with no written decoys. It is read from Step 3's `FAIL`, and it must equal the `<set>` of Merge's `ok be.js <set> set` (the proof's: 5 and 5): each new form makes one item undecoyed, and no A1 item is (the line read `0` before). A different `<N>` (Check or the course moved), or a `FAIL` that is not the `sans leurres` one, stops the task with `needs ruling`.
- The decoys are not written here: a true Flemish form is never avoided to spare a decoy.

- [ ] **Step 1: Before.**
  ```
  mkdir -p "<WS>/tmp"
  sh build.sh | tail -n 1 > "<WS>/tmp/build-11-before.txt"
  node test/content.js . > "<WS>/tmp/content-11-before.txt"
  node test/dehet.js . > "<WS>/tmp/dehet-11-before.txt"
  ```
  Expected: the build prints `built (local only) index.html (<n> bytes), artifact.html (<m> bytes)` (the proof's: `1527156` and `1526542`); `content-11-before.txt` ends `CONTENU CONFORME`, holds `  sans leurres    0 élément(s) de « Comment le dit-on ici ? » (exigé : 0)`, `  explications    <k0> / <i0> …` and `  séquence        170 / <s0> …` (the proof's: `20647 contrôles`, `10 / 1834`, `170 / 1538`); dehet ends `DE/HET : TOUT EST CONFORME`. Keep `<k0>`, `<i0>`, `<s0>`.

- [ ] **Step 2: Run Merge.**
  ```
  node tools/content/merge.js . "<WS>/drafts/flemish"
  ```
  Expected: exit 0 and the lines
  ```
  ok flemish <taken> taken, <dropped> dropped
  ok be.js <set> set, <removed> removed
  ok flemish.tsv <a> added: <forms>
  ```
  (the proof's: `ok flemish 10 taken, 0 dropped`, `ok be.js 5 set, 0 removed`, `ok flemish.tsv 1 added: gulder`). **Rules:** `<taken>` + `<dropped>` is the number of rows task 10's Split printed; `<set>` is the rows with a form; `<removed>` is 0, since no A2 row had one. A `none` row without its `disputes.md` and `rulings.json` fails here: stop and return the text with `needs ruling`, and never edit a draft, a stamp or a review. `git diff --stat` shows `src/content/be.js` and `test/data/flemish.tsv` only, insertions only (the proof's: 2 files, 6 insertions). Run it a second time: it refuses every row it wrote, `fail flemish <id>: stale, stamped <old> at Split, the source now stamps <new>` and changes nothing: a Merge is run once. **Rule:** one `stale` line per row with a form, `<set>` lines and exit 1, because a stamp reads `be` (the proof's five: `woordjes:p4`, `liefde:p0`, `liefde:p1`, `liefde:p3`, `nieuws:w1`). **A Merge cut off between its two writes** (`be.js` written, `flemish.tsv` not) refuses every written row as `stale` and cannot finish by running again: both files are uncommitted here, so `git -c core.autocrlf=false checkout -- src/content/be.js test/data/flemish.tsv` (LF, whatever the desktop's `core.autocrlf`: a CRLF checkout breaks the byte-identity), then the Merge above again, which writes both files byte-identical to a first run (proved on the copy). Never edit a stamp or a draft.

- [ ] **Step 3: The content check, before the budget.**
  ```
  sh build.sh | tail -n 1
  node test/content.js . > "<WS>/tmp/content-11-merged.txt"
  ```
  Expected: **one** `FAIL`, the old line: `FAIL: <N> élément(s) de « Comment le dit-on ici ? » sans leurres écrits : <first six ids>` and `<checks> contrôles, 1 ÉCHEC(S)` (the proof's: `5 élément(s) … woordjes:p4, liefde:p0, liefde:p1, liefde:p3, nieuws:w1`, `20653 contrôles, 1 ÉCHEC(S)`). That is the red. Compared with `content-11-before.txt`, the other lines moved only as these **rules** say: `orthographe` more forms, with `<f>` more `flamandes assumées` (**rule**: `<a>` of Step 2; the proof's 12860 and `13`, from 12843 and `12`); `tables` shows `be` risen by `<set>` (the proof's `be 123` → `be 128`); `exercices` more built, still `0 échec(s)` and `3 échelon(s) de secours` (the proof's 29736 → 29741); **`explications` stays `<k0> / <i0>`** (the proof's `10 / 1834`: `NL.ex.explanation` reads `note` and `rule` only, `src/ex/index.js` line 771, never `be`) **and `séquence` stays `170 / <s0>`** (the proof's `170 / 1538`: it counts example sentences, `test/lib/sequence.js` reads no `be`). `HOLLOW_BUDGET` (3) and `TEXTLESS_BUDGET` (22) cannot move either: a form adds no item and only the `vlaams` rung, and the three hollow rungs are A1 phrases, which Split never offers; a unit's text has no `be`. A move of any of these, or any other `FAIL`, is a Check or Merge fault: stop with `needs ruling` (D52: a rise of `AHEAD_BUDGET` means a Check let a form through).

- [ ] **Step 4: `DECOY_BUDGET`, pinned both ways (red, then green).** In `test/content.js`, find by text (`grep -n "sans leurres écrits\|exigé : 0" test/content.js`) the comment whose second line begins `     bonne se devine.`, its `const undecoyed` line, its `ok(undecoyed.length === 0 …)` line and its `console.log('  sans leurres …(exigé : 0)')` line, and replace those four lines (the comment's first line is kept) with these, `<N>` from Step 3:
  ```js
       bonne se devine. Chacun a les siens, que le genre explanations-be écrit dans src/content/decoys.js.
       Les formes flamandes des unités 35 à 56 (Merge flemish du plan 5b3) attendent les leurs du plan 5b4 :
       DECOY_BUDGET les compte, épinglé dans les deux sens comme AHEAD_BUDGET, et le Merge explanations-be
       du plan 5b4, qui écrit leurs leurres, le ramène à 0 dans le même commit (D52). Sa hausse (de 0 à <N>) compte
       les éléments de ces unités que le Merge flemish a dotés d’une forme : ils existaient, c’est lui qui les a révélés. */
    const DECOY_BUDGET = <N>;
    const undecoyed = items.filter(x => NL.srs.supports(x, 'vlaams') && !x.decoys).map(x => x.id);
    ok(undecoyed.length <= DECOY_BUDGET, undecoyed.length + ' élément(s) de « Comment le dit-on ici ? » sans leurres écrits, budget ' + DECOY_BUDGET + ' — baisser le budget quand on en écrit, jamais le lever (sa seule hausse, de 0 à <N>, compte les formes flamandes que le Merge flemish du plan 5b3 a ajoutées) : ' + undecoyed.slice(0, 6).join(', '));
    ok(undecoyed.length >= DECOY_BUDGET, 'seulement ' + undecoyed.length + ' élément(s) sans leurres écrits : baisser DECOY_BUDGET à ' + undecoyed.length + ' pour verrouiller le gain');
    console.log('  sans leurres    ' + undecoyed.length + ' élément(s) de « Comment le dit-on ici ? » (budget ' + DECOY_BUDGET + ')');
  ```
  Write `<N>` as a number in the three places it appears. Green: `node test/content.js . | tail -n 1` ends `<checks> contrôles, CONTENU CONFORME` with `  sans leurres    <N> … (budget <N>)` (the proof's: `5 … (budget 5)`, `20654 contrôles`: the merged count plus the new `ok`). The `diff` of its output against `content-11-before.txt` shows the `orthographe`, `tables`, `exercices` and `sans leurres` lines and the count, nothing else. **Both ways**, each mutation undone at once: `cp test/content.js "<WS>/tmp/content.good"`, then set `const DECOY_BUDGET = <N - 1>;` and run `node test/content.js . | grep -E "FAIL|contrôles"`, restore with `cp`, then `<N + 1>`, restore:

  | Mutation | Expected, the first line |
  |---|---|
  | `DECOY_BUDGET` = `<N - 1>` | `FAIL: <N> élément(s) de « Comment le dit-on ici ? » sans leurres écrits, budget <N - 1> — baisser le budget quand on en écrit, jamais le lever (…) : <ids>` |
  | `DECOY_BUDGET` = `<N + 1>` | `FAIL: seulement <N> élément(s) sans leurres écrits : baisser DECOY_BUDGET à <N> pour verrouiller le gain` |

  Each run ends `<checks> contrôles, 1 ÉCHEC(S)` (the proof's: 4 and 6, both printed these lines, `20654 contrôles, 1 ÉCHEC(S)`). After the second, `cmp test/content.js "<WS>/tmp/content.good"` prints nothing and the file is green again. Never leave a mutation in the file.

- [ ] **Step 5: The other suites.** `node test/dehet.js .` ends `DE/HET : TOUT EST CONFORME`. Then `FANOUT_LIMIT=570 node test/tools/fanout.js .`, in the foreground (570 s lifts its own 480 s limit, which load can reach, and stays under the ten minutes; a `DÉLAI DÉPASSÉ` is load, no result: run it again): it ends `<f> contrôles, KIT CONFORME`, exit 0; **rule:** `<f>` is the count task 3's Log entry recorded, tasks 5 to 11 add none (the proof's: 1026 on the current chain, 137 s; the replay's: 1028 at task 3 and at task 12). It builds its own `be.js` fixtures: no fix is needed. A `FAIL`: stop and return it with `needs ruling`.
  `smoke.js` and `lang.js` are the verify's `suite.txt`, and the implementer runs neither. The verifier looks for `ALL CHECKS PASSED` with `  flemish variants 128` from `smoke.js` (**rule**: the items with a form, 123 before plus `<set>`; the proof's 123 + 5; a `standaard/Vlaams` FAIL stops the run), and for `<n> contrôles, LANGUE CONFORME` from `lang.js` (the proof's: 34803). `be` is a Dutch table to `lang.js`: a 6d.3 or 6d.4 FAIL, or a `hoe lang` one, after task 3's bare refusals means Check missed a form: `needs ruling`, never an edit of a draft.

- [ ] **Step 6: Build and commit.**
  ```
  sh build.sh | tail -n 1
  git add artifact.html index.html src/content/be.js test/content.js test/data/flemish.tsv
  git commit -m "feat(content): Merge flemish: a Flemish form for <set> items of units 35–56 taken, <a> new form accounted; DECOY_BUDGET back at <N>, pinned both ways until plan 5b4's explanations-be Merge writes their decoys (D52) (#{T-a2-sentences})"
  ```
  The built files grow by the `be` lines (the proof's: `1527374` and `1526760`, 5 lines each). `git diff --stat HEAD~1` shows these five files and nothing else (the proof's: 25 insertions, 3 deletions); no `.cache`, no `<WS>` file, no `draft.json` is staged. No attribution line ends the message.

Done when: Merge printed its `ok` lines with `<taken>` + `<dropped>` the sum of task 10's Split; `node test/content.js .` ends `CONTENU CONFORME` with `sans leurres <N> … (budget <N>)`, `explications <k0> / …`, `séquence 170 / … (budget 170)`, `HOLLOW` 3 and `TEXTLESS` 22, the two mutations of Step 4 red with the lines of its table and undone; `node test/dehet.js .` ends conform and `fanout.js` prints the last line Step 5 names; the commit holds the five files of Step 6; the return lists `<N>`, `<set>`, `<a>` and what was left to the verify, and a `needs ruling` is its whole return when a line of Steps 2 or 3 is not as its rule says.

### Task 12: The learner pass over the merged course; the docs

Class: mechanical
Ticket: {T-a2-sentences}, #187
Promises: none
Why: D54, D67, calls 4 and 5. The learner pass reads the course from its content: the task runs it in Edge and fixes with a red test whatever it finds (no script reaches A2's units in a browser: 5b4's backup plan does, D54). The docs still name A1's phrases file alone, say « élément » (#187), omit the Splits' new guards and the fourth budget, and quote counts the Merges moved; the suite-length sentence changes only on a measured move.

**Files:**
- Modify: `CLAUDE.md` (the phrases paragraph, Step 5), `ATTRIBUTION.md` (one sentence, Step 5), `TESTING.md` (Step 6).
- Modify only if the measured suite moved (Step 4): `test/hooks.js`, `docs/agents/plan-runs/run-controller.md`, `one-session.md`, `task-controller.md`, `verifier.md`, `CLAUDE.md`.
- Modify only on a red of Step 1: `tools/learner-pass/<script>.js`, with `test/tools/learner-pass.js`.
- Not changed: `GLOSSARY.md` (it already rules « item », `Avoid: … élément`), the suites' French messages (they keep « élément », which #187 does not name), `README.md`.

**Interfaces:**
- Consumes: the course after tasks 1 to 11; the ledger's notes `suite length task 5: <s> s`, `… 7`, `… 9` and `… 11`; `test/pace.js`'s count; `<WS>/drafts/` of tasks 4, 6, 8 and 10 (for `reading.js --unsentenced`).
- Produces: nothing a later task reads but gate 13, which runs the same four scripts once more.

**Notes:**
- A figure marked **rule** is held to by the run; **the proof's** is what the proof copy printed (ten hand rows per kind, base `c44cdae`, tasks 1, 2, 3, 5, 7, 9 and 11 applied, 19 December 2026). The run measures its own; `patches/task-12.patch` is a record of wording, never applied blindly.
- **Edge and its package.** If `tools/learner-pass/node_modules` is missing, run `npm ci --ignore-scripts` in `tools/learner-pass/`. `LEARNER_PASS_CHANNEL=msedge` goes on the command line or in a `.sh` file (an `export` does not carry over a tool call).
- **One script at a time, never two together** (each opens a browser; two make each other slow). `rules.js` and `days.js` may run in the foreground; `corners.js` and `sweep.js` run in the background and are read when they end. No command runs more than ten minutes in the foreground.
- **Durations** (Edge, a quiet desktop): the proof's were `rules` 36 s, `days` 96 s, `corners` 228 s, `sweep` 332 s; a second quiet desktop measured 33, 97, 402 and 460 s. A script past twice the larger figure (`rules` 72 s, `days` 194 s, `corners` 804 s, `sweep` 920 s) is load, not a result: run it again once the machine is quiet.
- **None of the four reaches units 35 to 56 in a browser** (D54): `rules` and `sweep` read A2's sheets and cards where the chips lead, `days` and `corners` play A1. The report says so; « all four pass » does not say A2's phrases and sentences were seen.
- **The suite's length is a measure, not a guess** (D22): see Step 4. A figure above 99 is written in digits (`110`), below as a word.

- [ ] **Step 1: The learner pass, in Edge.** After `sh build.sh | tail -n 1` and `git status --short -- index.html artifact.html` printing nothing (a built file that differs from its commit is a task before this one's fault: `needs ruling`), run, in this order, each to its own file (`corners` and `sweep` in the background), reading the file when it ends:
  ```
  LEARNER_PASS_CHANNEL=msedge node tools/learner-pass/rules.js   . > "<WS>/tmp/lp-rules.txt"   2>&1
  LEARNER_PASS_CHANNEL=msedge node tools/learner-pass/corners.js . > "<WS>/tmp/lp-corners.txt" 2>&1
  LEARNER_PASS_CHANNEL=msedge node tools/learner-pass/days.js    . > "<WS>/tmp/lp-days.txt"    2>&1
  LEARNER_PASS_CHANNEL=msedge node tools/learner-pass/sweep.js   . > "<WS>/tmp/lp-sweep.txt"   2>&1
  ```
  Write each duration (the clock's difference, in seconds) in the return. Expected, for each file, `grep -c "PROBLEM:"` prints `0` and the exit is 0:
  - `rules`: the last line `EVERY RULE SHEET OPENS`; `RULES <r> (<c> chips on the leerpad; the course lists <r> rules on <c> unit cards)` with `<r>` = the rules the course lists (**rule**: 22 + 29 = 51 when none is dropped), `grep -c "^  RULE "` prints `<r>` and `grep "^  RULE " | grep -vc " ok$"` prints `0`.
  - `corners`: the last line `LISTENING, CONVERSATION AND CHALLENGE PLAY THROUGH`; `grep -c "^CONVERSATION "` prints 14 (the proof's); `grep -c "^  pass "` and `grep -c "^  finished after"` print one number (the proof's: 32).
  - `days`: the last line `THE STUDY DAYS PLAY THROUGH`.
  - `sweep`: the last line `EVERY TAP DOES SOMETHING`; `TAPPABLE PER SCREEN (<n>)` printed (the proof's: 412).
  A `PROBLEM:` line is read as `tools/learner-pass/README.md` says (« Reading a fault »). A `harness` fault is the tool's: red first in `test/tools/learner-pass.js`, then the tool, then green, and that fix is committed with the docs. An `app` fault is gate 13's: return `needs ruling` with the line.
- [ ] **Step 2: What the pass cannot see, counted.** `node tools/content/reading.js . "<WS>" --unsentenced | sed -n 1,5p` prints the heading `# Words without a sentence`, a blank line, then `<n> words have no example sentence` (**rule**: a count the Merges leave, not a literal; the proof's: 636, of 1 549 words, 912 of A1 and 637 of A2) and two example lines. Write `<n>` in `TESTING.md` (Step 6). If `reading.js` says a kind's drafts are missing from `<WS>/drafts`, the run is not in the workspace that drafted them: write the count from `node -e` over `src/content/sourced.js` instead (the words of `NL.content` with no `examples`), and say so.
- [ ] **Step 3: Nothing to pin.** `node test/tools/learner-pass.js .` ends `<c> checks, LEARNER PASS TOOLS OK` (24 today); it pins no count and no id, so no assertion moves. Only a Step 1 `harness` fault changes it.
- [ ] **Step 4: The suite's length.** `grep "suite length task" "<WS>/progress.md"` prints the four notes (tasks 5, 7, 9, 11); one missing: return `needs ruling`, never guess. `<L>` = the longest of the four, in seconds divided by 60, rounded up. `grep -n "LONGEST_SUITE_MIN = " test/hooks.js` shows today's pin, 99.

  **The rule: a measured move is `<L>` above 99.** `<L>` of 100 gives `<W>` 110, so only the `<L>` pins move (`<W>` stays 110). The four outcomes:
  - `<L>` of 99 or less: edit nothing; the report says « suite length: tasks 5, 7, 9, 11 `<s>`, `<s>`, `<s>`, `<s>` s, longest `<L>` min, within the 99 pinned ».
  - `<L>` of 120 or more: return `needs ruling`. The run controller is given the four notes, `<L>`, the `<W>` and `<S>` below, and the question « is a suite twenty minutes longer than measured a growth to pin or a fault to diagnose first? »; it rules (D61, D66) and logs the ruling.
  - `<L>` from 100 to 104: `<W>` = the next multiple of ten that is at least `<L>` + 10; `<S>` = `a hundred`. The files below change except `CLAUDE.md`.
  - `<L>` from 105 to 119: `<W>` as above; `<S>` = `a hundred and ten` (105 to 114) or `a hundred and twenty` (115 to 119). `CLAUDE.md` changes too.

  **Red first, in `test/hooks.js`** (find by text, `grep -n "LONGEST_SUITE_MIN\|rcLongest\|tcLongest\|about a hundred minutes" test/hooks.js`):
  1. `const LONGEST_SUITE_MIN = <L>;`, and a line `plan 5b3 : <m> min <s> s (the longest note)` added to the comment above it.
  2. The regexps `([a-z-]+)` of `rcLongest` and `tcLongest` become `([\w-]+)` (a wait above 99 is written in digits). Write it with `node -e`, not a shell heredoc: a heredoc through Bash turns `\w` into `w` and the pin then matches nothing.
  3. **A pin `verifier.md` lacks today** (task 1 rewrote it: its lines 5 and 6 say « a suite of up to ninety-nine minutes cannot live in your shell » and no check reads it): add `const vfLongest = waitOf(oneLine('verifier.md'), /a suite of up to ([\w-]+) minutes cannot live/);` beside the two others, fold it into the `ok` that compares them with `LONGEST_SUITE_MIN`, and name it in the FAIL message. The sentence breaks after « ninety-nine » (line 5 to 6); `oneLine` joins it.
  4. Only when `<S>` is not `a hundred`: the regexp on `CLAUDE.md` reads `about <S> minutes on the maintainer's desktop and about ninety on CI`.
  `node test/hooks.js .` then prints, each when it applies, `FAIL: run-controller.md garde dix minutes de marge…` (`<L>` above 100), `FAIL: run-controller.md (99), task-controller.md (99) et verifier.md (99) donnent la plus longue suite mesurée, <L> min`, `FAIL: run-controller.md attend après une coupure plus longtemps…` (`<L>` 110 or more) and `FAIL: CLAUDE.md donne la durée…` (`<S>` changed), then `<k> CHECK(S) FAILED`, exit 1.

  **Green:** `run-controller.md`: `wait 110 minutes first` becomes `wait <W> minutes first` and `up to ninety-nine minutes` becomes `up to <L> minutes`; `one-session.md`: `(110 minutes' wait` becomes `(<W> minutes' wait`; `task-controller.md`: `background suite for up to ninety-nine minutes` (it breaks after « up to », lines 71 and 72: the word is on line 72) becomes `… up to <L> minutes`; `verifier.md`: `a suite of up to ninety-nine minutes cannot live in your shell` (it breaks after « ninety-nine », lines 5 and 6: the word ends line 5) becomes `a suite of up to <L> minutes cannot live in your shell`; `CLAUDE.md` (only when `<S>` changed): `The suite takes about a hundred minutes` becomes `The suite takes about <S> minutes`. Find each old text with `grep -n` first; after the edits, `grep -rn "ninety-nine" docs/agents/plan-runs` prints nothing. `node test/hooks.js .` prints `cut-off wait    <W> min (run-controller.md), <W> min (one-session.md)`, no `FAIL`, `ALL CHECKS PASSED`.
- [ ] **Step 5: `CLAUDE.md` and `ATTRIBUTION.md`.** In `CLAUDE.md`, replace the paragraph that starts `The `phrases` kind's Merge (` (after the `scenarios` paragraph) with, at the two-space indent of its neighbours:
  ```
  The Merges of the `phrases` and `phrases-a2` kinds (`tools/content/kinds/phrases.js`, `phrases-a2.js`, both built by
  `tools/content/lib/phrases.js`) each write a file whole: `src/content/phrases.a1c.js`, the five Tatoeba phrases of each
  unit 13 to 34, and `src/content/phrases.a2.js`, those of units 35 to 56, which the page pushes onto its unit at load; each
  appends the ids of its phrases to `test/data/ids.tsv` and rewrites its credit file whole, one line per phrase:
  `docs/attribution/tatoeba-phrases.tsv` for A1 and `docs/attribution/tatoeba-phrases.a2.tsv` for A2 (a phrase of A2
  credited only in A1's file is refused by `test/content.js`). A phrase changes through its unit's row, never by hand.
  ```
  (About 120 columns; the proof's wording is in `patches/task-12.patch`.) In `ATTRIBUTION.md`, the sentence that starts `Les phrases des unités 13 à 34` becomes the one naming both files and both credit files, `unités 13 à 56`, each credit file « que la fusion du genre `phrases` ou `phrases-a2` réécrit en entier ». `grep -c "phrases.a2.js" CLAUDE.md` prints `1` or more, `grep -c "tatoeba-phrases.a2.tsv" CLAUDE.md ATTRIBUTION.md` prints one or more for each.
- [ ] **Step 6: `TESTING.md`, and #187.** The file is LF. Each old text occurs where `grep -n` says. `<items>` = the number in `node test/content.js . | grep "^CONTENU"` (written `1 834` when a space precedes the last three digits; **rule**: the course's items after the Merges, never a literal; the proof's 1 834); `<T>` = what `NL.srs` counts for the pace paragraph (`grow(NL, 1950)` as `test/pace.js` calls it; the proof's: 1 958 = 1 834 + 124 copies); `<n>` is Step 2's.
  - **#187:** every « élément(s) » of `TESTING.md` that speaks of the course's items becomes « item(s) » (`grep -c "élément" TESTING.md` prints `0` after). A line of a suite's own French output quoted between guillemets keeps its word. `GLOSSARY.md` and the suites are not touched.
  - `content.js` row: the phrases of units 13 to 56, each credited in its level's file, and a phrase of A2 credited only in A1's file is refused; « trois budgets » becomes « quatre budgets » (`DECOY_BUDGET` joins `UNEXPLAINED_BUDGET`, `TEXTLESS_BUDGET` and `AHEAD_BUDGET`; `HOLLOW_BUDGET` stays out).
  - `fanout.js` row: « sept fichiers » becomes « huit » (`phrases.a2.js` joins the files a Merge writes whole), a `phrases-a2` clause (the factory shared with `phrases`, its own credit file, the Split giving each Tatoeba sentence to one row only), and `examples` and `examples-gen` written « (dont le Split, sans id nommé, ne coupe que les mots des unités 35 à 56, et coupe encore un mot d'une unité d'avant quand on le nomme) » (the row already says the Splits keep to the 22 units of `UNITS`).
  - The budgets paragraph (hard-wrapped: the old text runs over four physical lines, from « Les leurres et les guillemets n'en ont plus » through « (une traduction va entre parenthèses). », so edit it as one span with `node`, not line by line): `AHEAD_BUDGET` stays 170 through 5b3's Merges (a rise would be a fault, D52); `UNEXPLAINED_BUDGET` rises by 5 for each merged unit's items (the rule: read the line `explications <k> / <i> (budget <k>)` of `content.js`); `DECOY_BUDGET` is back, pinned both ways at the count of items Merge flemish endowed with a form until 5b4's `explanations-be` Merge writes their decoys (D52).
  - The pace paragraph: `<T>` items, `<items>` of the course and `<T − items>` copies, with its date.
  - « Encore ouvert »: `<items>` items; A2 now has its phrases, its examples and its Flemish forms; `<n>` words have no example sentence (Step 2); still owed, to 5b4: A2's open tasks, texts and decoys (`explanations-be`).
  Then `grep -n "1 795\|1 824\|sept fichiers\|trois budgets\|ni phrases, ni exemples" TESTING.md` prints nothing.
- [ ] **Step 7: Run and commit.** `node test/hooks.js .` ends `ALL CHECKS PASSED`: it is the only suite that reads `CLAUDE.md`, and none pins `ATTRIBUTION.md` or `TESTING.md`. `node test/tools/learner-pass.js .` ends `LEARNER PASS TOOLS OK`. `lang.js` reads no doc and no key moves: not run. `fanout.js` pins nothing this task changes: not run (and, if a `harness` fix changed what it pins, `FANOUT_LIMIT=570 node test/tools/fanout.js .`, in the foreground: 570 s lifts the file's own 480 s limit and stays under ten minutes; a `DÉLAI DÉPASSÉ` is load, run it again). `git add CLAUDE.md ATTRIBUTION.md TESTING.md`, plus, only if Step 4 or Step 1 changed them, `test/hooks.js docs/agents/plan-runs/run-controller.md docs/agents/plan-runs/one-session.md docs/agents/plan-runs/task-controller.md docs/agents/plan-runs/verifier.md` or the tool and its test; never `git add -A`. Message, one line, no attribution line:
  ```
  git commit -m "docs: CLAUDE.md, ATTRIBUTION.md and TESTING.md say what plan 5b3 added (phrases-a2 and its credit file, the Splits held to units 35–56, the four budgets, the counts), and TESTING.md says item where it said élément (#{T-a2-sentences}, #187)"
  ```
  `git diff --stat HEAD~1` shows only the files named above. Check the files and the diff hold no CR: `git diff HEAD~1 | grep -c "$(printf '\r')"` prints `0`.

Done when: the four scripts ended with their last lines and `grep -c PROBLEM` `0`, each with its duration in the return, or a fix with its red test; the suite-length outcome of Step 4 written (« within the 99 pinned » or the edit with its red and green); `grep -c "élément" TESTING.md` prints `0`; the commit holds the files of Step 7; the return gives `<n>`, `<items>`, `<T>`, `<L>` with the four notes, and says the scripts do not reach A2's units (D54).

### Task 13: GATE: the learner pass in Edge, the reading page, the budgets

Class: gate
Ticket: none
After: 1, 2, 3, 5, 7, 9, 11, 12
Show: the lines below, which the run controller writes to `<WS>/tmp/gate-13.sh` and runs with `sh "<WS>/tmp/gate-13.sh" > "<WS>/tmp/gate-13.md" 2>&1` in the run's worktree (`run-notes.md`, « The shell »), in the background, reading the file when it ends:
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
echo "## unsentenced"
node tools/content/reading.js . "<WS>" --unsentenced > "<WS>/tmp/gate-13-unsentenced.md" 2>&1
sed -n 1,5p "<WS>/tmp/gate-13-unsentenced.md"
echo "## budgets"
node test/content.js . 2>&1 | grep -E "^CONTENU |^  (exercices|explications|séquence|sans leurres|sourcées|phrases|textes) |contrôles|FAIL|CRASH"
```
Ask: the question of the `Gate:` line below, word for word (<WS> is the workspace). The run controller answers it, on the maintainer's behalf (D66, D67), as « Then » says.
Answer to: Rulings

Why: D58: a hands-on learner pass in a real browser before every learner's check; this is the last task of plan 5b3 before its draft pull request into `phase-5b`. `## build` rebuilds first (a file `git status` lists means a task left a page stale). The four scripts play A1 and open every rule sheet and chip but reach no unit 35 to 56 (D54): they show that nothing the plan added broke a screen. Whether an A2 sentence, Flemish form or phrase is right is read on `## reading`, the maintainer's list (D15; `reading.js` writes nothing and runs each batch's Check again). `## budgets` is the counts pinned both ways.

Notes:
- A figure marked rule is held to by the run; the proof's is what the proof copy printed (base `c44cdae`, tasks 1, 2, 3, 5, 7, 9, 11 and 12, ten hand rows for each of four kinds). None of the proof's counts is a literal of the Ask.
- `## reading` prints one block for each kind with batches in `<WS>/drafts`: a missing one is a fault to report. It lists every ruled row, every row the kind marks to read whole (`examples`: a written or edited translation; `examples-gen`: all; `flemish`: a row with a form; `phrases-a2`: a row with a written translation) and `min(<o>, max(10, ceil(<o> ÷ 10)))` of the others. `## unsentenced` is written to a file, then cut with `head`, not piped; the whole list is in `<WS>/tmp/gate-13-unsentenced.md`.
- Fixed: 14 `CONVERSATION` blocks, `RULES <r> (`, `3 échelon(s) de secours`, `séquence … (budget 170)`, `34 / 56`, `2958`. Moving: byte counts, `DAY` lines, `TAPPABLE PER SCREEN`, `<v> contrôles`, `exercices <e>`, `sourcées`, the four `reading` count lines.
- Time: the proof's whole Show took 1 040 s in Edge on a cleared desktop (a second one, 1 029 s). Never beside the suite: `wait-suite.sh` first; a Show again costs the same, the fix loop runs it up to twice.
- **A stalled Show.** The file gains no line for 300 s, or the run passes 2 100 s (about twice the proof): stop only the Show's own shell (`gate-13.sh`), its `node` and its Edge, read the file's last lines, and run once more. A second stall is a ruling for the maintainer (push notification), not a fault of the course.

Then: a Rulings line for the gate (its question, the answer, « (on the maintainer's behalf) »), and the gate `done`, except in the first branch:
- **Show cannot start** (`Cannot find module 'playwright-core'`, or an error naming the `msedge` channel). No subagent, no Rulings line; the run stops, the maintainer gets the error lines (push notification), the gate stays `in progress`.
- **Every check holds.** The answer is « nothing ». The Rulings line copies the `RULES` line, the four `reading` count lines, the `## unsentenced` first line and the `CONTENU`, `exercices`, `sans leurres`, `explications`, `séquence`, `phrases`, `textes` and `contrôles` lines, and says the listed rows stay on the maintainer's list (D15), `<WS>/tmp/gate-13.md` `## reading`, and that no script reaches units 35 to 56 (D54).
- **`## build` lists a file.** One task controller (`sonnet`, `task 13`) commits `index.html artifact.html` alone, no red test; Show again into `<WS>/tmp/gate-13-closing.md`.
- **A closing line or block missing, a kind missing from `## reading`.** A fault to confirm, as a `PROBLEM:` line is, with the script's last lines.
- **A `fail ` line under `## reading`, or a count line off the ledger.** A workspace changed after its Merge: the Rulings line names kind, batch and line. One task controller (`sonnet`, `task 13`) has its implementer run `node tools/content/merge.js . "<WS>/drafts/<kind>"`, then `test/content.js`, `test/lang.js` and `test/tools/fanout.js` (`FANOUT_LIMIT=570` under load), each alone, and `sh build.sh`, and commits what Merge changed with both pages; Show again into the closing file. If Merge changes nothing, the Batches row is wrong: no commit, and the Rulings line quotes Merge's `ok` line.
- **`## budgets` with a `FAIL:` line, a pinned line off the Ask, or no `contrôles` line.** A fault to confirm, quoted, never a budget raised (D52): `AHEAD_BUDGET` and `UNEXPLAINED_BUDGET` go to task 7, `DECOY_BUDGET` to task 11, `HOLLOW_BUDGET` or `TEXTLESS_BUDGET` to the task that moved it.
- **`PROBLEM:` lines and faults: the fix loop.** One background subagent (`sonnet`, `task 13`) confirms each by hand as `tools/learner-pass/README.md` (« Reading a fault ») says, in at most 10 lines: `harness` or `app` and why. A `harness` verdict goes in the Rulings line; nothing is fixed. An `app` fault is fixed in this run, one at a time:
  1. A test that fails on the old code, first (`CLAUDE.md`), its line quoted: `test/tools/learner-pass.js` for a judge's fault, `test/content.js`, `test/lang.js` or `test/tools/fanout.js` for the course's, else the script's `PROBLEM:` line on the old code, said to be the red.
  2. The fix by the file's owner. A row of a kind is fixed in place in `<WS>/drafts/<kind>/<batch>/draft.json` (or `retry.json`, `change.json`), then `node tools/content/check.js "<WS>/drafts/<kind>/<batch>"` and the kind's Merge again (Check does not re-check a reader's `keep`: the Rulings line names the row and its edit); never a hand edit of a Merge-written file, never an item changed to another Dutch word. Code in `src/` or `tools/learner-pass/`: an implementer on `sonnet`.
  3. `sh build.sh`; the test files touched, each alone, green; the script that printed the fault, alone: its closing line, no `PROBLEM:`. Verified and reviewed as any task (`task-controller.md`), then committed with what Merge changed and both pages.
  4. A fix that changes `src/`: Show again whole into `<WS>/tmp/gate-13-closing.md`, then `-closing-2.md`, until one prints no `PROBLEM:` or `fail ` line and every closing line. A fault that survives its second fix needs a decision.
  The Rulings line lists each fault, its verdict and its commit.
- **A decision no document holds** (`src/core/`, a stored field, the scheduler, an A1 item the plan did not add): not guessed. The question goes in the Rulings line, the maintainer is told (push notification), the gate is `done`, the fault named in the Rulings line, the final report and the pull request body.
- **The draft pull request, last,** once the gate is `done` and the closing review has run (and the Show again, if a closing task or a fix changed `src/`). The run controller checks `git status --short` is empty and `git push origin HEAD:phase-5b3` is up to date; one plain subagent (`sonnet`, `task 13`) writes `<WS>/tmp/pr-5b3.md` from the ledger and the last Show: four lines on what the plan did (the `phrases-a2` kind with its own credit file; the Splits held to units 35 to 56; four fan-outs merged; `DECOY_BUDGET` back, pinned both ways), the counts as printed, the Rulings it holds, and that the listed rows are the maintainer's to read, kept outside the repository; the last line `Closes <ticket>, #188, #183, #187` (`<ticket>` is `{T-a2-sentences}`'s number). No local path, no attribution line. **No `gh pr create` before the maintainer's yes** for this one draft pull request, into `phase-5b`, never `main`: a push notification (« gate 13 done; draft pull request `phase-5b3` into `phase-5b` waits for your yes »), the gate stays `done`. The final report names `<WS>/tmp/gate-13.md` (its `## reading` is the reading list), `gate-13-unsentenced.md`, `pr-5b3.md`, the closing files, and every ruling that touched a row on the list. After the yes: `gh pr create --draft --base phase-5b --head phase-5b3 --title "<title>" --body-file "<WS>/tmp/pr-5b3.md"`.

**The proof.** The Show ran whole in Edge, in the background from a `.sh`: exit 0, 1 040 s, no `PROBLEM:`, no `fail `; headings `## build`, `## days`, `## corners`, `## sweep`, `## rules`, `## reading` (four kinds), `## unsentenced`, `## budgets`; `RULES 51 (56 chips …)`, 14 conversations, `20654 contrôles, CONTENU CONFORME`. Not proved: the fix loop, the Sonnet confirmation and the pull request (no fault occurred), the `gh` lines, the ledger comparison (no ledger), any A2 unit in a browser (D54).

```
Gate: task 13 — after 1, 2, 3, 5, 7, 9, 11, 12 — show: export LEARNER_PASS_CHANNEL=msedge; echo "## build"; sh build.sh 2>&1; git status --short -- index.html artifact.html 2>&1; echo "## days"; node tools/learner-pass/days.js . 2>&1; echo "## corners"; node tools/learner-pass/corners.js . 2>&1; echo "## sweep"; node tools/learner-pass/sweep.js . 2>&1; echo "## rules"; node tools/learner-pass/rules.js . 2>&1; echo "## reading"; node tools/content/reading.js . "<WS>" 2>&1; echo "## unsentenced"; node tools/content/reading.js . "<WS>" --unsentenced > "<WS>/tmp/gate-13-unsentenced.md" 2>&1; sed -n 1,5p "<WS>/tmp/gate-13-unsentenced.md"; echo "## budgets"; node test/content.js . 2>&1 | grep -E "^CONTENU |^  (exercices|explications|séquence|sans leurres|sourcées|phrases|textes) |contrôles|FAIL|CRASH" — ask: « Does `## build` of <WS>/tmp/gate-13.md hold one `built (local only) …` line and nothing under it? Is there a `PROBLEM:` line in `## days`, `## corners`, `## sweep` or `## rules`, or a line starting `fail ` under `## reading`? Does `## days` end with `THE STUDY DAYS PLAY THROUGH`, `## corners` with `LISTENING, CONVERSATION AND CHALLENGE PLAY THROUGH`, `## sweep` with `EVERY TAP DOES SOMETHING` and `## rules` with `EVERY RULE SHEET OPENS`? Does `## corners` hold 14 `CONVERSATION <id>` blocks, with as many `  pass ` lines as `  finished after` lines, and does `## rules` open with `RULES <r> (<c> chips on the leerpad; the course lists <r> rules on <c> unit cards)` and hold <r> `  RULE <id>` lines, each ending ` ok` (<r> = 51, the course's rules, which no task of this plan changes)? Under `## reading` (up to `## unsentenced`), are four kinds listed, `## examples`, `## examples-gen`, `## flemish` and `## phrases-a2`, each with a count line `<n> rows: <t> taken, <d> dropped. Listed: <k> ruled, <w> read whole, <s> sampled of <o> others.` where `<n>`, `<t>` and `<d>` = `<n>` − `<t>` match that kind's rows in the ledger (the Batches table: `<n>` the sum of the kind's `Rows`, `<t>` the sum of its `Kept`), `<k>` + `<w>` + `<o>` = `<t>`, and `<s>` = the smaller of `<o>` and the larger of 10 and `<o>` ÷ 10 rounded up (`lib/reading.js`: 1 in 10, at least 10 a kind), with `## examples-gen` holding `<s>` = 0 (every generated sentence is read whole or ruled) and `## flemish` holding `<k>` + `<w>` at least the forms task 11 reported as `<set>`, and `## phrases-a2` holding `<w>` = the rows with a written translation (`lib/phrases.js` `readWhole`; the others are sampled)? Does `## unsentenced`, after its heading line and a blank line, carry `<u> words have no example sentence`, with `<u>` the figure `TESTING.md` gives under « Encore ouvert » (task 12)? Does `## budgets` hold a `CONTENU` line that ends `<i> éléments`, with `<i>` the digits `TESTING.md` gives for the course's items (task 12), written there with a space (`1 834`) and printed here without (`1834`), `exercices       <e> construits, 0 échec(s), 3 échelon(s) de secours`, `sans leurres    <N> élément(s) de « Comment le dit-on ici ? » (budget <N>)` with `<N>` the figure task 11 reported, `explications    <k> / <i> …` ending `(budget <k>)` with `<k>` the figure task 7 reported, `séquence        170 / <s> …` ending `(budget 170)`, a `sourcées` line, `phrases         <p> phrase(s) de Tatoeba dans les unités, <p> créditée(s) (A1 110, A2 <a>)` with `<a>` = 5 × the `<t>` of `## phrases-a2` and `<p>` = 110 + `<a>`, `textes          34 / 56 unités, 2958 mots, 5 mots hors cours au plus chacun`, no `FAIL:` line, and end with a line `<v> contrôles, CONTENU CONFORME`? The `budget` figures are not read against the file: `test/content.js` pins them both ways. No script of the Show reaches units 35 to 56 in a browser (D54): a clean answer says the A1 course and every sheet and chip play, not that A2's phrases, sentences or Flemish forms were seen. » — answer to: Rulings
```
