# Phase 5b1 — A2's words — Implementation Plan

> **For agentic workers:** this plan runs with `docs/agents/plan-runs/run-controller.md`, Mode: one session
> (`one-session.md`). A run controller hands one code-lane task at a time to a task controller, runs the drafting
> lane's fan-out tasks beside it, and runs gate 11; do not use a skill's controller loop. Implementers read
> `docs/agents/plan-runs/run-notes.md` before their brief; where the notes and a command here differ, the notes win.
> The maintainer's decisions are D42–D56 (`docs/superpowers/plans/2026-12-05-phase-5b-design-sitting.md`) and this
> plan's D57–D60. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** the first of phase 5b's four plans, which take the course to A2 (D42, D53). It teaches A2's words: 22 themed
units, 35 to 56, with 637 word places (D43, D45), drafted in the kit's drafting lane, read by readers on Opus, merged
into A2's own lexicon file, `src/content/lexicon.a2.js`, each word with its explanation in both languages, so that
the suite is green at the plan's end. A1's files are not rewritten (D44). No rules, conversations, phrases, example
sentences, Flemish forms, open tasks or texts for units 35–56: plans 5b2 to 5b4. Phase 5b is released once, after
5b4, into `main` (D53, D54).

**Architecture:** the `words` kind becomes a factory, `tools/content/lib/words.js`, from which two sibling kinds
are made: `kinds/words.js` (A1's units 13–34, `lexicon.a1c.js`, byte for byte as today) and the new
`kinds/words-a2.js` (A2's 22 units, `lexicon.a2.js`, level A2). The new file ships empty in `build.sh`'s `SRC` until
its Merge (task 1). The words Check gains a lemma check: a row whose lemma the course or another A2 batch already
teaches is refused (D45, task 2). It also learns eleven nouns the gender table lacks and two Flemish dishes OpenTaal
lacks (task 3). Then two places that break once the course passes 34 units are fixed before the Merge: the pace
check past 1,580 items (D60, task 4), and the path title, the counts still owed, and open's batch name (D59, D55,
task 5). FAN and Merge words-a2 follow (tasks 6, 7), in the same commit as the A1 texts whose own gloss an A2 word
now teaches (D56). Then FAN and Merge `explanations`, the new words' notes (tasks 8, 9); the docs (task 10); and a
learner pass in Edge before the draft pull request into `phase-5b` (gate 11). Nothing in `compose()`, the scheduler,
a stored record, a reset or sync changes.

**Tech Stack:**
- Plain browser JavaScript, concatenated by `build.sh`; no bundler, no runtime dependency.
- Node test suites in a `vm` sandbox (`test/lib/browser.js`), the tools' suites in `test/tools/`.
- The content kit, `tools/content/`: Split, Check, Merge over one module per kind. Its pinned external data in the
  git-ignored `.cache/` (`tools/content/lib/cache.js`): the kaikki.org Wiktionary extract (`kaikki/nl.jsonl`,
  pinned 2026-11-01), from which `kaikki.js` writes `senses.tsv` and `belgian.tsv`. No Tatoeba file is read.
- The learner pass, `tools/learner-pass/`, through `playwright-core`, in Edge on this desktop
  (`LEARNER_PASS_CHANNEL=msedge`).
- `gh` for tickets and the draft pull request.

**Spec:**
- GitHub issue #12, « New vocabulary every day, English by default, and content to B1 », as amended on 5 December
  2026: « A2 » (Implementation Decisions), « Where a budget replaces a demand for zero » with its third exception and
  the counts still owed (Testing Decisions), and the tier line (Out of Scope).
- The design sitting `docs/superpowers/plans/2026-12-05-phase-5b-design-sitting.md`: D42–D56, the 22 units, and
  « What 5b1 must cover (words) » and « What the plans must not do » in its hand-off.
- The design inputs, in the main checkout's git-ignored `.superpowers/sdd/phase-5b-design/`: `a2-units.md` (each
  unit's samples and its words from the 1,000 most frequent) and `a2-gap-pools.md` (the frequency pools,
  CC-BY-SA-4.0, never committed or copied into a tracked file, D44).
- ADR 0002 (counts, never percentages), ADR 0003, ADR 0005 (the kit, offline); ADR 0007 (the session follows the
  backlog) for task 4; `GLOSSARY.md`. ADR 0006: no task touches a reset, `base`, `ENGINE_EPOCH` or sync.
- Decisions not reopened: D9–D20 (`docs/superpowers/plans/decisions-2026-10-25.md`), D34–D41
  (`docs/superpowers/plans/2026-12-01-phase-5-design-sitting.md`).
- The tickets `{T-a2-words}` (tasks 1–3, 6–10) and `{T-past-34}` (tasks 4, 5). Each task names its own.

## The maintainer's decisions

D42–D56 were each answered « Yes » at the design sitting of 5 December 2026; each row below is a summary, and the
design file holds the full text. D57–D60 were asked while this plan was written, one at a time with a
recommendation, on 5 December 2026; the answer is quoted. The last column is this plan's tasks.

| D | Answer | Task |
|---|---|---|
| D42 | A2 is one tranche the size of phase 4's: about 600 new words in 22 themed units, 35 to 56; themes first, frequency a second opinion. | 1, 6 |
| D43 | The 22 units, in the design file's order, each with its target. | 1 |
| D44 | Words are drafted as phase 4 drafted A1's, into A2's own file `lexicon.a2.js` (level A2); no A1 file is rewritten. One batch per unit, samples first, each word with its Wiktionary evidence, readers on Opus, rows sampled (D15). The frequency pools stay out of the repository. | 1, 6, 7 |
| D45 | Every word of the 1,000 most frequent that the sort placed in a unit is taught there (106 words); seven units grew; the targets total 637. Below rank 1,000, the pool is the drafter's choice for the open places. Homonyms, Flemish forms through `flemish` (not as words), one unit per lemma. The words Check gains a lemma check against the course and the other A2 rows. | 1, 2, 6 |
| D46 | 28 grammar rules, plan 5b2's. The words they need are taught by their rules' gaps and take a word place where the unit has one: *ons* (45), *duizend* (47), *men* (55); *miljoen* is already a word of 47; *hetzelfde* has no place at 35. | 1 |
| D47–D48 | A 29th rule; four conversations. Plan 5b2's. | — |
| D49 | Phrases, examples, Flemish forms, explanations and open tasks for units 35–56. This plan writes the new words' explanations in English and French, readers on Opus; the rest is 5b3's and 5b4's. | 8, 9 |
| D50 | One text per unit 35–56, plan 5b4's. A2 teaches *welkom* and *hangen*, which A1's texts *thuis* and *kalender* gloss themselves: after Merge words, those texts are redrafted, words only. | 7 |
| D51 | No tier rule; tiers stay unpopulated through A2. | — |
| D52 | `AHEAD_BUDGET` rises at each A2 Merge that teaches, to the count it measures, pinned both ways. `UNEXPLAINED_BUDGET` comes back for the phase, pinned both ways at what each Merge leaves owing, and is 0 again before the release. `HOLLOW_BUDGET` stays 3. | 5, 7, 9 |
| D53 | Four plans in phase 4's order, each one session with its drafting lane, on its own branch `phase-5b1`…`phase-5b4`, merged into `phase-5b`, released once into `main` by the maintainer. Reader models: Opus for every kind but examples, phrases and Flemish forms. Who rules is asked again at each plan (D57). | set-up |
| D54 | The learner's check is made on the release PR's preview, from a backup; plan 5b4's. | — |
| D55 | The units still owed their text are counted, pinned both ways: 22 after Merge words, 0 after Merge texts (5b4). | 5, 7 |
| D56 | Every A1 text whose own gloss an A2 word comes to teach names that item instead, in Merge words, words only: today `thuis` (*welkom*) and `onderweg` (*aan*), which the check would refuse, and `kalender` (*hangen*), the better item; `kunnen`, `natuur` or `team` too if a drafter adds « me », « langs » or « eraan ». | 7 |
| D57 | Question 1, who rules on disputed rows (recommended: the run controller, so one session): « Go as recommended ». The run controller rules on the maintainer's behalf; the plan runs as one session (`one-session.md`), with its drafting lane. | set-up |
| D58 | Question 2, who answers gate 11 (recommended: the run controller, as D19): « Go as recommended ». No `PROBLEM:` line means « nothing »; otherwise a Sonnet subagent confirms each line by hand (`tools/learner-pass/README.md`, « Reading a fault »), and every confirmed fault is fixed in the run, not only filed. | 11 |
| D59 | Question 3, the path title after A2 (recommended: from the units' levels): « Go as recommended ». `pathTitle(n, levels)` in `src/core/en.js` and `src/core/fr.js`, `levels` the distinct levels of the course's units in course order: one level gives « Level A1, in 34 units » / « Le niveau A1, en 34 unités » (today's words); more give « From A1 to A2, in 56 units » / « De A1 à A2, en 56 unités ». `test/screens.js`'s title check gains the levels. | 5 |
| D60 | Question 4, the pace check after A2 (A: only `one groot` at 300 days; B: all four one-a-day runs at 300 days, about 25 minutes more per full suite, an estimate): « A ». `test/pace.js`'s exhaustion bound follows the run, `exhausted <= DAYS − 45`, and judges `one groot` alone; `GROOT_ITEMS` rises from 1,160 to 1,950; `test/run-all.sh` runs `one groot` over 300 days; `one`, `one quiet` and `one drift` keep 200 days and the backlog ceiling, without the bound. | 4 |

Measured for D60, on throwaway copies of `17b7ad0` (`one groot`, one session a day; the old session is the
22-fixed-places one, `BASE_SIZE = 22`, `BACKLOG_STEP = 40`, `EXTRA_MAX = 0`):

| Session | Items | Days | Peak backlog | ¾ ceiling | All met on day | Today's check | With D60 |
|---|---|---|---|---|---|---|---|
| today's | 1,783 | 200 | 1,159 | 1,337 | 197 | fails (`<= 155`) | passes |
| old | 1,813 | 300 | 1,536 | 1,359 | 258 | fails | fails (ceiling, and 258 > 255) |
| old | 1,988 | 300 | 1,729 | 1,491 | 283 | fails | fails (ceiling, and 283 > 255) |
| today's | 1,988 | 300 | 1,349 | 1,491 | 220 | fails (`<= 155`) | passes |

## How far to trust this plan

**What was proved.** Tasks 1 to 9 were applied from this text, in plan order, by Sonnet agents who wrote none of it, on
a throwaway clone of `17b7ad0`. The clone's branch `phase-5b` sits at `047750f`, a stand-in for the commit that will
carry this plan. The commits, in order: task 1 `95ec157`, task 2 `00c957a`, task 3 `5f94d1f`, task 4 `e25144e`, task 5
`d2ec146`, task 7 `1a6830d`, task 9 `f6df50c`. Tasks 6 and 8 commit nothing: their drafts live in the run's workspace.
Six more commits carry what the plan gained after those tasks ran. Four were applied from its text by an agent who had
not written it: `e00c4b0`, the case the self-review wrote into task 5; `7428a13` and `84050c8`, task 2's round f;
`78c9a86`, its round g (rounds f and g below). The writing session made the other two: `0130fb1`, the two test files
task 5 now names, and `a8a12be`, a word in its comment (F18, below); a fresh replay of task 5's Steps 1 and 2 on a clone
of `e25144e` then found the plan's two test hunks equal to `0130fb1`'s, and a Haiku check found its `langs.js` hunk
equal to `git diff e00c4b0 a8a12be`. Tasks 10 and 11 ran from `78c9a86`: task 10 `41f1eef`, then `83cef53`, the two
places of its Step 5 that changed after it ran (round g's row, and F29 below); gate 11 found nothing, so it commits
nothing.

Reds were run for tasks 1, 3, 4, 5 and 9, those of tasks 1, 3 and 4 on scratch copies of the chain; task 4's was made
with `sed` on a scratch copy, not on the chain's tree. Task 2's red was first measured after the second review, in
round a, on `95ec157` plus `00c957a`'s test hunks (14 `FAIL`, no `CRASH`, where the plan had expected a `CRASH`).
Rounds f and g each ran theirs on the chain, on the code before them: 6 `FAIL`, then 1 (case q). Task 7
has no red; its budgets were pinned both ways. Then each suite the task names was run, some alone and some beside the
queue's suite and other runs.

The lines measured on that chain (the plan now quotes `1080` and `1102` where a line below says `1075` or `1097`):
- Task 1, `node test/tools/fanout.js .`: `823 contrôles`. On the chain's own commits, task 2 printed `839` and task 3
  `859 contrôles, KIT CONFORME`. With rounds f and g, copies of those two commits print `846` and `866`,
  and the chain's tip `866`: the plan quotes these. The writer's proof printed 841 and 860: the count follows how
  an implementer writes the cases, so the tasks say to read the pass as `KIT CONFORME` and no `FAIL`. Task 3 also:
  `node test/content.js .` at `16885 contrôles, CONTENU CONFORME` and `node test/dehet.js .` at
  `DE/HET : TOUT EST CONFORME`.
- Task 4, `node test/pace.js`, measured on a scratch copy of the chain, the red made with `sed` on `src/core/srs.js`
  instead of the plan's edit and `git checkout`, beside the queue's suite: red `arriéré maximum 1729` and
  `12 vérifications, 2 PROBLÈME(S)`; green `12 vérifications, AUCUN PROBLÈME` for `one groot` over 300 days; `one`
  over 200 days `11 vérifications, AUCUN PROBLÈME`.
- Task 5, `node test/screens.js .`, as first measured, before the self-review's case: red `1075 checks, 2 FAILED`,
  then `1075 checks, SCREENS OK` (`1080` once the case is in, below); `node test/content.js .`
  `16888 contrôles, CONTENU CONFORME`; `node test/lang.js .` `32323 contrôles, LANGUE CONFORME`; the kit's suite on a
  filled copy fails with the old test (`2 ÉCHEC(S)`) and passes with the new (`KIT CONFORME`). Once task 5 named its
  two test files (F18), `node test/tools/check-files.js .` printed `TROU : interface.tsv pathTitle` and exit 1 without
  them, and exit 0 with no `TROU` with them, on the chain's tip and again in a fresh replay of task 5's Steps 1 and 2
  on a clone of `e25144e`.
- Task 7: `ok words-a2 637 taken, 0 dropped`, `ok lexicon.a2.js 637 words in 22 units`, `ok ids.tsv 637 added`,
  `ok flemish.tsv 2 added`, then `0 added` on a second Merge; the three budgets (637, 150, 22) each pinned both ways;
  `18813 contrôles, CONTENU CONFORME`; `1097 checks, SCREENS OK` (as first measured; `1102` once the case is in);
  `33046 contrôles, LANGUE CONFORME`; `node test/pace.js . 300 one groot` `12 vérifications, AUCUN PROBLÈME`,
  measured in a copy, beside the queue's suite.
- Task 9: `ok explanations 637 taken, 0 dropped`; `UNEXPLAINED_BUDGET` from 637 to 0, pinned both ways;
  `19452 contrôles, CONTENU CONFORME`; `node test/typed.js .` `66359 contrôles, 0 en échec`;
  `34320 contrôles, LANGUE CONFORME`.
- Task 10, `node test/hooks.js .`: red, the cut-off wait at 60 minutes, two `FAIL` lines and `2 CHECK(S) FAILED`;
  green, the wait at 80 minutes and `ALL CHECKS PASSED`. Task 11, gate 11's Show: below, under « Edge ».
- Check refused the two bad rows the Formats quote (a comma between two senses; a course word written bare in a note),
  exit 1, with the line as written. With round g's code, the 22 batches of task 6 pass Check again: 22 exit 0,
  74 `ok`, no `fail`.

The whole suite, `sh test/run-all.sh`, ran in a queue beside the replay's other runs. On the first four code commits
each ended `TOUTE LA SUITE EST PASSÉE`, exit 0: task 1 in 13,192 s, task 2 in 10,657 s, task 3 in 8,304 s, task 4 in
11,824 s. Suite 5, on `d2ec146`, ended `exit=1` after 4,792 s: `node test/tools/check-files.js`, which `test/run-all.sh`
runs under `set -e`, printed `TROU : interface.tsv pathTitle`, so the suites after it did not run. Task 5 gives
`pathTitle` a second argument, `levels`, and `test/lib/langs.js` fed it a number. Task 5 now edits `argsOf` there and
the comment over `NUMS` in `test/tools/check-files.js` (F18). Suite 7 was stopped and suite 9 never started: suite 5b,
on `0130fb1` (tasks 1 to 9 and that fix), stood for the three and ended `TOUTE LA SUITE EST PASSÉE`, exit 0, in 19,291
s. The end suite, on the chain's tip `83cef53`, ended `TOUTE LA SUITE EST PASSÉE`, exit 0, in 7,566 s. Every one shared
the machine (a stray `find` from another project's session, the session's own runs, another project's full test runs,
the replay's kit runs beside suite 5b; beside the end suite, in its first hour, another project's test run and the
session's checks), so none is a clean measure. Even the end suite, the shortest that passed, took 126 minutes, and suite
3, before task 7 brought A2's words, 138, against the « about fifty » of `CLAUDE.md` and the 54 minutes that
`test/hooks.js` requires the cut-off wait to exceed; `lang.js` alone took 6,396 s (task 7) and 5,382 s (task 9). So task
10's `<L>` was not measured: its two notes stood at 19,291 s, 90 minutes or more, which stops the task, and a ruling,
standing in for the run controller's, set `<L>` at 75; the plan's rules gave `<W>` 80, which the docs and
`test/hooks.js` now say.

How the fan-outs were stood in for. No drafter and no Opus reader ran. Task 6's 22 batches (637 rows) hold 12 rows the
replay wrote (`lichaam`, `auto`, `afval`) and 625 reused from an earlier proof of this plan's rows (`F1fix7-ws`);
every verdict is `keep`, and the five `evidence: course` rows are ruled `keep` by name, as the set-up rules. Task 8's
22 batches (637 rows) hold 10 rows the replay wrote, 31 hand notes and 11 notes reused from earlier proofs, and 585
placeholders in the form `Se dit « <nl> ».`. The three redrafted A1 texts of task 7 are the earlier proof's rows,
which `redraft.js` writes identically (`cmp`), with `keep` written by the replay. So the replay proves the kit, the
budgets and the page on 637 words. It does not prove what drafters would write.

After the replay, an Opus self-review and a second, independent review changed the plan again. The self-review's four
edits marked `UNREPLAYED` (task 5's new case, the two scratch scripts' place, task 9's four-file commit) were
re-proved on scratch copies of the chain: the new case fails when the last A1 unit is left out of its seeding (it does
not fail when the units are seeded at rung 1 instead of 6, nor when a stored `reached: 5` replaces `k`, so it pins
that every A1 unit is at its gate and the frontier then moves, not the seeded rung nor the stored `reached`), and
prints `1080 checks, SCREENS OK` at task 5 and `1102 checks, SCREENS OK` at tasks 7 and 9; both scripts print the same
lines in the old place and the new. The second review's edit to task 2's red was re-proved on the chain's first
commit: with task 2's test hunks it prints 14 `FAIL`, no `CRASH`, `839 contrôles, 14 ÉCHEC(S)`; the facts behind items
B, C and K and the kept proof numbers were read in the replay's code.

**What was not.**
- **Tasks 10 and 11.** Task 10 ran whole (the red, then `ALL CHECKS PASSED`, each Done-when `grep` as the plan says,
  every value equal to the writer's own counts), but on a ruled `<L>`, not a measured one, and its
  `suite length task 10` note was not played: the end suite, standing for task 10's, took 126 minutes, more than `<W>`
  80, which calls for a fix round raising `<L>` and `<W>`; a ruling standing in for the run controller's kept `<L>` at
  75, the end suite having shared the machine in its first hour, so the round did not run. Gate 11's Show ran once on
  the chain and found nothing, so its fix loop, its `## build` commit, the closing review and the draft pull request did
  not run.
- **The 22 units' real drafting and reading.** Whether a drafter on `sonnet` writes 637 words that pass Check in a few
  rounds, how often the Opus readers dispute, what the 637 real notes say, and the real `lang.js` result on drafters'
  English are open. `AHEAD_BUDGET` 150 and the budgets' pins are the earlier proof's rows; a drafter's open words may
  raise the first. The readers will rule the five `course` rows by name and read a sample of the rest. On the
  replay no reader ran: `reading.js` listed 5 ruled and 64 sampled of 632 others, the five rulings were copied from
  the earlier proof, and `keep` stood in for the rest.
- **The one reader of task 7.** The three redrafted A1 texts need a reader on Opus before their Merge (the
  self-review's DESIGN entry, below). The replay wrote `keep` itself; the dispatch from inside an implementer ran
  nowhere in it. A small test showed that a subagent can dispatch one two levels down.
- **Paths no replay took.** A row dropped by a ruling (the `<t>` and `1158 + t` of task 7's Notes), the recovery when
  Step 4 finds a fifth bare word (`git checkout`, then `NEEDS_RULING`), a batch reopened for a row and sent back after
  its Merge was held (the set-up's bullet « A word or a lemma written in two batches »: round f's check drove the
  kit's Check and Merge through it on scratch batches, but no batch controller ran again on a changed verdict), a
  re-dispatch of task 10 as a fix round, and the `stat` line that call 19 has the task controller run after each
  verifier. The replay's suite lengths come from its own queue, not from that line.
- **Edge, and gate 11.** The writer proved gate 11's Show on a separate copy. `## days` ran in Edge on the tree with
  no A2 word. `## rules`, `## corners` and `## sweep` ran in Edge, one at a time, on it with four hand-written A2
  words, before the text was redrafted. `## reading` listed 4 words and 1 redrafted text. `## budgets` passed only
  with the three budgets pinned to 4, 137 and 2 by a scratch edit (reverted); with the real ones it printed 3 `FAIL`
  lines; `## explanations` was not listed there. On the chain, at `41f1eef`, the whole Show ran once in Edge (932 s):
  no `PROBLEM:` or `fail ` line, every closing line, 10 `CONVERSATION` blocks, `RULES 22 (`, the three count lines
  (637, 637 and 3 taken, none dropped), the three budget lines as the Ask pins them and `19452 contrôles, CONTENU
  CONFORME`; the run controller's answer was « nothing ». No reader read its list. A real phone and a real Flemish
  voice are the learner's check after the release (D54, plan 5b4), not this plan's.
- **`gh`.** Nothing was run on GitHub: no ticket, no draft pull request. The body of that pull request was not
  rendered.
- **The edits that followed.** The self-review's wording edits to tasks 2, 3, 7, 9 and 10 were applied without a replay.
  Of the second review's items only A (its red, re-proved afterwards) and B (checked against the replay's own test) were
  proved; the others were applied from the fixer's text and read, not replayed. The log marks as not replayed: I (task 7
  Step 4's recovery path), H's `<t>` rule, K's added parenthesis, C's copy description and V's changed expected line
  (`<k> contrôles`, not prose). Rounds b to e (the set-up's bullet for a reopened batch, task 7 Step 1, task 9's restore
  lists and its stops) were read by checkers, not replayed. Of rounds f and g, task 2's code and tests were replayed on
  the chain; the rest was read, not replayed: task 6's Format and proof line, task 7's Steps 1 and 3, the header's
  calls, Review Focus 1, task 2's Why, and task 3's rows a to n, which a Sonnet agent checked against the copy before
  the last wording fixes to rows f, m and n. The two edits that the check of this section brought were read, not
  replayed, too: task 1 Step 1's diff gained its file header (F1, below), and task 8's Reader focus the cases Check lets
  through (below). A Haiku check read that every self-review edit landed (27 of 27), and one of round b's edits passed 4
  of 4, its longest line 120 characters.

**Known limits, written into the tasks.**
- Check sees that a row is well formed and that a word is not already taught; it does not see that a word is the one
  a Flemish colleague uses, that the gloss is the common sense, that the article is the one Flanders says where
  `test/data/dehet.tsv` holds two, or that a word is A2. The readers do (task 6's Reader focus).
- For the notes, Check cannot see a reworded meaning, a wrong plural or participle, an unbacked claim about Flanders,
  a sibling's note that disagrees, or a note that writes bare a word of its own new `also` (task 8). The reader does.
  Neither Check nor a suite guard refuses `&` or `&amp;` in a note, two spaces or a tab, a quoted digit, a `{naam}`
  token in an `also` form, one new `also` form on two rows that are no siblings, or an affix whose letters OpenTaal
  knows as a word (`-lijk`, `on-`); only the reader can catch these, and task 8's Reader focus lists them.
- Two batches drafted at once can write the same word, lemma or English sense: Check sees only drafts already on
  disk, and holds a row to the other batches' rows only while its reader has not read it. Two read rows meet only in
  Merge (a word or a lemma, task 7 Step 1) or in `test/content.js` §6 (a sense, task 7 Step 3); the set-up lets the
  run controller send such a row back.
- An open place is refused every fixed word of its kind's units and any word that shares a fixed word's lemma. A
  fixed word's lemmas are those of its senses with a gloss of their own, so `de rede` is refused through `reden`,
  which it need not be, and a fixed word written under a part of speech whose entry is only an inflection is left to
  the lemma lines between rows and to Merge (task 2's Notes).
- Every 637 in task 7, and `1795`, hold when no row is dropped; with `<d>` rows dropped the numbers are `<t>` and
  `<1158 + t>`, and a dropped place moves the later ids of its unit. The budgets are what Step 3 prints.
- The kit's count of checks (`866` on the replay with rounds f and g, 860 on the writer's proof before them) and
  `typed.js`'s (66359 and 63963) follow how the cases are written; the pass is `KIT CONFORME` and `0 en échec`.
- Only `one groot` over 300 days has the exhaustion bound (D60); `one`, `one quiet` and `one drift` keep 200 days
  without it. Task 4's lines hold at 1,988 items (arrears `1349`, items `1988`, all met on day `220`).
- Gate 11's `séquence <A> / 1518` holds only while no A2 word brings an example sentence; task 7 adds none. The gate's
  fixed pins (`1518`, `34 / 56`, `2958`, `RULES 22`, 10 `CONVERSATION` blocks) were proved with four A2 words, not 637.
- After this plan the 22 A2 units still have no text: `TEXTLESS_BUDGET` is 22 and counts them until plan 5b4's Split
  cuts them (D56: a named Split of `texts` cuts only the named rows). The three redrafted A1 texts are the only texts
  it touches.
- Task 5's new case pins that every A1 unit is at its gate when A2 lands. It does not pin the rung the units are
  seeded at nor the stored `reached`: rung 1, or `reached: 5`, still passes.
- Task 10 moves the suite's length to the longest the run measured. A length of 60 minutes or less, or of 90 or more,
  is the run controller's to rule, not the task's. The CI figure stays « about forty » with its date: no CI run of
  this course exists yet (call 20).
- A change to a unit's `name.en` makes that unit's rows stale; if 6d trips on a unit name and only `name.en` can mend
  it, the task stops with `NEEDS_RULING` (task 7, Step 8).
- No script says whether a word's French is right or a text natural. The reading list (the words' sample, the notes'
  sample, the redrafted texts) is the maintainer's to read after the run, and the pull request body says it exists,
  without a path (task 11).

**What the checkers found, and what changed.** Every check was made by readers who wrote none of what they read: one
Sonnet checker per part before the replay, the replay itself, an Opus self-review, a second review by finders per lens
with three skeptics per finding, and then a check of each round of fixes that followed. What they found, and what
changed:
- **Before the replay, five blocking findings and the minors, each fixed or accepted by a written record.** Task 4's
  list for task 10 left out `test/hooks.js`, which pins the suite's length and the waits, so the suite would have
  stayed red. Task 7's patch did not apply on the fixed tasks 1 to 5, and its Step 7 left two kit fixtures red (the
  `slank` decoy, task 3's `club` case); the plan now moves four. No one measured the suite at tasks 7 and 9 (call 19:
  the task controller writes each length). Task 11's pull request body named a local path in a public repo. Each fix
  but task 11's was re-proved on a fresh copy (task 11's was text only, read and not run), except two figures: task
  9's fanout count (860) was written, not measured (the replay later measured 859), and task 10's patch with
  stand-ins was never replayed. Three Haiku re-verifies read the fixes (25, 27 and 9 findings: 20, 23 and 7 fixed, 5,
  4 and 2 accepted by a record, none missing).
- **Check let through, or the Format stated, less than it was thought to.** The `pakken` example row broke the
  Format's own rule on commas; a word written twice in one batch, one English sense in two A2 rows, a comma between
  two senses and a bare word in an open place were seen only by Merge or by the suite, or by nothing. Check now
  refuses them (calls 12, 13, 14, 18, 21), and the Format of task 6 quotes what Check prints. Two calls were accepted
  by a record rather than fixed: four fixed words (club, moment, agent, plan) are excused by `SHARED_OK` in task 7,
  because `lang.js` refuses an entry for a word the course does not hold yet (call 14), which the maintainer can veto;
  and the eight verbs that share a noun's lemma are typed `verb` by task 6's Format, since `a2-units.md` marks no part
  of speech (call 15), so the typing is a judgement from the word list that the readers check. The five
  `evidence: course` nouns are accepted by name. Task 8's affix bullet over-stated Check, and its Format never said
  `draft.json` is an array.
- **Counts and limits that were stale or the writer's own.** The kit's suite was killed at 300 s three times under
  load: the limit is 480 s in task 1 (call 11). Stale kit counts (854 in tasks 5, 7 and 9) were mended; the replay
  measured its own, and the tasks say how to read them. Unit 50's French name and unit 43's blurb were mended.
- **The replay's own thirty-one findings (F1 to F31), none a DESIGN entry; twenty-one changed the plan.** Steps that
  could not be run as worded: task 2's batch order and the order of a pair's check, task 3's last paragraph (it would
  have broken a passing case) and the place of a block in `check`, task 7's anchor for a `+ 2` that no check named, task
  9's CRLF line (the clone's files are LF). The kit's counts were measured again. One was a red suite (F18): task 5
  changed `pathTitle`'s arguments and named neither test file that feeds it in `check-files.js`; the plan now names
  both. Four were wording in task 2 that the replay of round f read one way (F19 to F22), and five wording in round g's
  (F24 to F28, among them case q's six senses lines, which the plan named and now writes out). In task 10, one sentence
  its Step 5 would have made false (F29: « deux exceptions » left beside a third), and two wording in its Notes (F30,
  F31). F1 changed it after the replay: task 1 Step 1's diff had no file header, so `git apply` refused it; it now has
  the two lines the replay added before applying it. The others held: measures and notes, and F23 a base artifact (task
  2 Step 1's two red Checks are red from task 1's tree, which the copy, already holding round f, could not show).
- **The self-review's eighteen findings, none left unfixed, one DESIGN.** Every item and every D42 to D60 decision
  that concerns the words has a task; each has a test except D51 (nothing to build; check 5 confirms no task adds a
  tier) and D53 and D57 (process rulings, covered by the run file). One gap was found and closed, Review Focus 4.
  Fixes: two scratch scripts and a command that could not run from where the step said; task 2 and task 3 wording the
  replay had made obsolete; the gate's numbers (texts redrafted, the three budgets) were read in Rulings but nobody
  wrote them there; and Review Focus 4, which no test pinned: a learner at unit 34 the day A2 lands. A case of 19 lines
  was added to task 5's `test/screens.js` hunk (frontier moves, later units shut, text 34 open; the seeded rung and the
  stored `reached` are not pinned). **DESIGN 2.7, task 7 Step 6 item 4.** The `texts` Check needs a `review.json`
  before Merge, and the reviewer Call 8 names comes after the commit. Chosen: task 7's implementer dispatches one Opus
  reader for the three rows, recorded as the one exception to `task-controller.md`'s « nothing below these four » (the
  set-up bullet « Task 7's one reader », Call 8 reworded to match). The other way, a one-batch reading the run
  controller dispatches between Step 6.3 and the Merge, was not taken. The maintainer can veto it before the run.
- **The second review's 24 confirmed findings (10 major, 14 minor), none changing a decision; 9 more were dropped.**
  The skeptics dropped nine (none had more than one vote of three). Every confirmed one is applied to the plan's text
  (items A to V, then b1 to b8). Items D and P quote `run-notes.md` and `run-controller.md`, which the fixer did not
  open, so they rest on the finding's own claim:
  - *Steps silent about how or where* (7): task 5's scratch copy and its commit body (`run-notes.md` adds the ticket
    line), task 7's recovery at Step 4, its missing file in « Files » and its refusal-line forms, the Wiktionary
    extract fetched only before task 6 though tasks 1 to 3 read it, and ticket placeholders no step replaced.
  - *Numbers true only if nothing is dropped, or by the proof* (3): task 7's 637, task 9's `1795`, the kit's count in
    tasks 5 and 7.
  - *What a role cannot reach* (9): the frequency pools never reached a drafter (the paragraph sat outside the
    Format), task 8's `siblings` sentence sat in a preamble the drafter does not read, task 6's proof note sat inside
    Reader focus, the run controller that answers gate 11 could not read task 11, the draft pull request came before
    the closing review, the suite's length had no command in the tasks, and « done again » had no role to act on it.
  - *Sentences that said more than the code does* (5): task 2's red, task 3's case j (its slots), task 4's two
    comments, and Check's blind spot for a row's own `also`.
  The re-check of round a confirmed six more problems, two of them major: task 10's re-dispatch would only re-verify
  (it now runs as a fix round), and a reopened batch held no merge task. Round b's check confirmed one more (3
  skeptics of 3, major): a reopened batch's Batches row stayed `accepted` while its Status row turned `done`, so a
  merge task could have run mid-redraft. The run controller now sets `drafting`, and sets `done` only when every batch
  is settled again.
- **Rounds c to g: each round of fixes was checked in turn (three skeptics per finding), and every check found more,
  all fixed.** The check of this section's first draft confirmed five problems in the plan (round c: which
  file a reopened row's verdict is changed in, who sends a row back, what task 9's restore lists name). Read against
  the kit, round c's own words were wrong (a row disputed in `review.json` gets a retry and a second reader first):
  round d. Its check confirmed two, both on reopening a batch: a batch already ruled whose second reader keeps the
  redraft asked for nothing, and the redraft let the drafter rewrite retry rows already read or ruled (round e: the
  `Reopened for` line, and a settled return). Round e's check confirmed a fault in task 2's design, played in a
  scratch run: Check compared every row with the other batches' rows, read or not, so a reopened row's old draft kept
  failing and no batch could settle. Round f: Check holds a row to the other rows only while its reader has not read
  it, and two read rows are left to Merge and to `test/content.js` §6. Its check (the play lens drove the real Split,
  Check and Merge through six cases) confirmed one more: an open place could write another unit's fixed word, and once
  that row was read the fixed row failed Check for good (`afval`'s « tanken » against `auto`'s). Round g: an open
  place is refused every fixed word of its kind's units and any word sharing a fixed word's lemma (task 2's case q);
  a first form of the rule refused `de zak` and `de stem` beside the verbs `zakken` and `stemmen`, so a fixed word's
  lemmas are those of its senses with a gloss of their own. Two of plan 4a's kit cases had written a fixed word in an
  open place and now write another (`toch` became `evengoed`, `de stoel` became `de kruk`). Round g's check confirmed
  six, one major: task 3's cases h and l now also got the fixed-word line, so each reads only its own lines. The rest
  were wording (case q's glosses, where the samples « pass », task 10's `TESTING.md` row, task 6's proof). Two checks
  of those fixes found task 3's rows silent on which place takes a `sample`; they now say.

## Set-up decisions

- **Branches.** This plan's own commit is on `phase-5b1-plan`, cut from `phase-5b-design` at `17b7ad0` (`main` at
  `74ba78b` with the design file added). Phase 5b integrates on `phase-5b`, created on GitHub from this plan's
  published commit, so that it holds `main`, the design file and this plan, as `phase-4` held phase 4's. The set-up
  creates the run's branch `phase-5b1` from `phase-5b`'s tip, so that `Base:` is the plan's commit. The run works in
  the worktree `.claude\worktrees\phase-5b1` of the clone at `%USERPROFILE%\Desktop\Projects\Vlaams`
  (`run-notes.md`), pushes with `git push origin HEAD:phase-5b1`, and ends in a draft pull request from `phase-5b1`
  into `phase-5b`, never into `main`. Plan 5b2's branch is cut from `phase-5b` once the maintainer has merged that
  pull request.
- **Mode: one session** (D53, D57): 11 tasks, two of them fan-out, one gate.
- **The run's sitting is launched with `run-controller.md`'s launch line at `Base:`,** `<branch>` = `phase-5b1`, so
  that the run's own pushes are allowed from its first task.
- **Who rules (D57).** The run controller, on the maintainer's behalf, logging each ruling in the ledger's Rulings:
  a row still disputed after its second reader, an `evidence: course` row, a code-lane fault. Wherever a brief or
  the kit says the maintainer rules a row or answers a gate, the run controller does (`one-session.md`'s « on their
  word » included). The reading list stays the maintainer's to read after the run (D15). Five rows are known to
  take `evidence: course` (task 3): « de verhuurder », « de mutualiteit », « de fitness », « de stoemp » and « de
  speculoos », which the extract lacks; the set-up's Rulings line accepts these five by name, and any other `course`
  row is ruled as it comes.
- **Gate 11 (D58).** Answered by the run controller; every fault the gate confirms is fixed in the run. Gate 11's run
  controller reads that gate's Notes, Ask and « Then » in the plan, and the Show's output (`<WS>/tmp/gate-11.md`, and
  `gate-11-closing.md` and `gate-11-closing-2.md` when they exist) that they name: an exception to `run-controller.md`'s
  « Never read a diff, a report, a brief or source code ». The dispatches its « Then » names, each with description
  `task 11`, are its own.
- **A word or a lemma written in two batches.** Task 2's Check reads a row against the kind's other rows, its own
  batch's included, only while its reader has not read it (a `change.json` row is never read): the row written second
  is refused, and its drafter writes another word; two unread rows refuse each other. Two rows read before either saw
  the other (a file read while it was being written, a hand edit) pass Check: task 7's Merge refuses a word or a lemma
  they share (Step 1), and `test/content.js` an English sense (Step 3). The set-up writes a Rulings line allowing the
  run controller, for this reason, for a row task 7's Step 1, Step 3 or Step 4 names and for a row task 9's Step 7
  names, to reopen that row, one row of a pair. A row with no ruling: it changes the row's one verdict to `dispute:
  <why>` (the kit's form, on one line) and dispatches that batch's controller again, as plan 4a's did: in `review.json`
  when the row has no `retry.json` entry, in `retry-review.json` when it has one. That dispatch adds two lines, since
  the batch's other rows were read, and perhaps ruled, as they stand:
  `Reopened for <id>: in steps 4 and 5, write that row only; copy the other rows of retry.json and retry-review.json.`
  `Pass the line above unchanged in the drafter's and the second reader's prompts; copied rows keep input order.`
  From `review.json` the batch redrafts the row (its steps 4 and 5); from `retry-review.json`, or if the second reader
  disputes the redraft, it returns `for maintainer`, and the run controller rules the row (`change`, with the corrected
  word), logs it, and dispatches again with `Rulings:` carrying the batch's earlier rulings again with the new one. A
  row it has already ruled (each `evidence: course` row; a `change`) it rules again, `change` with the corrected word,
  logs it, and dispatches with `Rulings:` the same way; the batch writes `change.json` and returns `to confirm`. A
  `for maintainer` return in which every section of `disputes.md` already has its entry in `rulings.json` (the second
  reader kept the redraft) asks for nothing: the batch is settled, and the run controller writes `ruled` in its Batches
  row. When it dispatches the batch again, it sets that batch's Batches row to `drafting` and that fan-out's Status row
  (task 6 or task 8) back to `in progress`; only once every batch of the kind is `accepted` or `ruled` again does it set
  that Status row to `done` and dispatch the merge task (7 or 9) again (`one-session.md`, « The two lanes »).
- **Readers on Opus for both fan-outs** (D44, D49, D53): `words-a2` and `explanations`. D20's Sonnet readers were
  plan 4a's call and are not carried over.
- **Task 7's one reader (call 8).** The three redrafted A1 rows need their `review.json` before their Merge, and that
  Merge comes before the commit any reviewer sees. So task 7's implementer dispatches one reader on Opus for them (task
  7, Step 6, item 4). It is the one dispatch below an implementer that this run allows: an exception to
  `task-controller.md`'s « nothing below these four », for that step only. The task controller's four dispatches are
  unchanged.
- **Tickets.** Two, filed on the maintainer's word: `{T-a2-words}` « A2's words: the words-a2 kind, the lemma check, 22
  units drafted and merged with their notes » and `{T-past-34}` « The course past unit 34: the pace check, the path
  title, the counts still owed ». #12 holds 100 sub-issues, GitHub's cap (design file, « Where things stood »): each
  ticket has no parent, and its body's first line is `Part of #12`. Task 11 carries no ticket. Once both are filed, the
  set-up replaces every `{T-a2-words}` and `{T-past-34}` in the briefs under `<WS>/briefs/` (their `Ticket:` lines and
  commit subjects) and in the ticket column of `<WS>/progress.md`'s Status rows, never in the plan file, with the filed
  issue's number, and writes the same numbers in `run.md`'s `Tickets:` line.
- **The Wiktionary extract.** The words Check (tasks 1–3) and the explanations Split (task 8) read `.cache/kaikki/`,
  which is git-ignored. The pin is still the 2026-11-01 file, kept in the clone's
  `.superpowers/sdd/phase-4-design/kaikki-2026-11-01/`. At set-up, before task 1 is dispatched, the run controller runs,
  once, in the run's worktree: `node tools/content/fetch.js . kaikki/nl.jsonl --from
  ../../../.superpowers/sdd/phase-4-design/kaikki-2026-11-01` then `node tools/content/kaikki.js .`. Both lines are
  idempotent.
- **The frequency pools.** FAN words-a2's drafters read `a2-units.md` and their unit's share of `a2-gap-pools.md`
  in place, from the run's worktree at `../../../.superpowers/sdd/phase-5b-design/`. Neither file is copied into
  the repository; the rows cite each word's Wiktionary lemma, never a pool's rank or count (D44).
- **The learner pass** needs its package (`npm ci --ignore-scripts` in `tools/learner-pass/`) and Edge, which this
  desktop has.
- **The suite's length.** Task 4 runs `one groot` for 300 days, and task 7 adds about 637 items: the full suite will
  take longer than the fifty-four minutes that `run-controller.md`'s sixty minutes' wait after a cut-off is sized
  for; `test/hooks.js` pins both, and task 10 moves them to the longest suite the run measured (the replay's
  measures are in « How far to trust this plan »). After a cut-off, the next sitting starts only once
  `sh docs/agents/plan-runs/wait-suite.sh --running <WS>/tmp/suite.txt` says no suite runs. **The run measures it
  (call 19):** after the verifier's pass at tasks 7, 9 and 10, before anything else rewrites them, the task controller
  runs `stat -c %Y "<WS>/tmp/verify.sh" "<WS>/tmp/suite.txt"` and writes the difference in seconds as a ledger note
  `suite length task <N>: <s> s`; task 10 reads the notes of tasks 7 and 9.
- **The places that assume 34 units** (below) go into the ledger as its first note, so that plans 5b2 to 5b4 find
  them.
- **The gate's numbers.** Gate 11's Ask reads in Rulings the texts task 7 redrafted, the `AHEAD_BUDGET` task 7 set and
  the `UNEXPLAINED_BUDGET` task 9 left. Tasks 7 and 9 return them on their `OPEN:` line, starting `for Rulings:`; the run
  controller copies the rest of that line into Rulings as its own line (date — commit — task — `record` — the line),
  before the next dispatch.
- **The set-up writes D57–D60, the rulings above and any answer given after the plan as the ledger's first Rulings
  lines.**

## Global Constraints

Code:
- `const`, or `let` where it changes; never `var`; no optional chaining (`test/smoke.js`). Arrows for short helpers
  and callbacks, `function` declarations for longer named functions. Existing code is not converted.
- Comments and test messages match the file: French in `src/`'s comments and in `test/`'s French suites
  (`content.js`, `lang.js`, `smoke.js`, `pace.js`, `fanout.js`), English in `test/screens.js`'s messages, in
  `src/content/index.js`'s comments and in `tools/content/`'s printed lines.
- Every fix leaves a test that fails on the old code. A refactor's check is the suite staying green; a task says
  which of its steps are refactors.
- A new source file goes in `build.sh`'s `SRC` and in `test/smoke.js`'s file list. This plan adds one,
  `src/content/lexicon.a2.js` (task 1), after `src/content/phrases.a1c.js` in both.

Interface text and stored data:
- Interface text lives in `src/core/fr.js` and `src/core/en.js`, under the same keys; `test/lang.js` fails on a
  missing key or a mixed screen. The French says « tu ».
- No storage key and no stored field is added, renamed or written. `reached` (the frontier's index) is read as it
  is: appending units never moves it back.
- Item ids are positions (`<unit>:w<i>`), pinned in `test/data/ids.tsv`; a Merge appends the new ones and changes
  none.

Content and its tables:
- From task 1 on, `src/content/lexicon.a2.js` and its lines of `test/data/ids.tsv` are written by the `words-a2`
  kind's Merge: no hand edit. Task 1 creates it empty; that is the only hand edit it gets. The eight tables and the
  four files other Merges write keep their rule (`CLAUDE.md`).
- No task changes `lexicon.a1.js`, `lexicon.a1b.js`, `lexicon.a1c.js`, `grammar.js`, `grammar.a1c.js`,
  `scenarios.js`, `scenarios.a1c.js` or `phrases.a1c.js` (D44). Task 1's refactor leaves `lexicon.a1c.js` byte for
  byte as it is.
- The 34 existing units keep their order and their items. A new word never repeats an existing item's Dutch, nor a
  lemma the course teaches (task 2).
- An A1 text changes only as D56 names: an own gloss of a word that an A2 item now teaches names that item; its
  sentences, its Dutch and both translations stay (task 7).
- Every new word carries `fr` and `en`; a noun carries its article, checked against `test/data/dehet.tsv` or
  `VERIFIED` (task 3); every token is a form OpenTaal knows or `test/data/flemish.tsv` lists with a reason.
- Content comes from openly licensed sources. External data stays in `.cache/`; nothing from the Wiktionary extract
  enters a tracked file except the lemma a row cites. The frequency pools never enter the repository (D44).
- No tier is assigned (D51). No way to open a locked unit early is added.

Behaviour:
- `NL.srs.compose()` alone decides what a session contains; no task touches it, the scheduler, a reset, `resetAt`,
  `base`, `ENGINE_EPOCH` or sync. No task is `engine`.
- Progress is reported as counts, never percentages (ADR 0002).

Budgets and the build:
- `test/content.js`'s pinned budgets move only as a task says, with the measured number and the cause in a comment:
  `AHEAD_BUDGET` at task 7 only, to the count it measures (D52); `UNEXPLAINED_BUDGET` and `TEXTLESS_BUDGET` set at 0
  by task 5, raised to the measured counts by task 7, `UNEXPLAINED_BUDGET` lowered by task 9 to what it leaves owing.
  `HOLLOW_BUDGET` stays 3. No other budget moves.
- After changing anything under `src/`, run `sh build.sh` and commit `index.html` and `artifact.html` with it.
- `sh test/run-all.sh` takes about fifty minutes today, and longer from tasks 4 and 7 on: run it in the background,
  into a file, and wait with `docs/agents/plan-runs/wait-suite.sh`; never two suites at once.

Public repository:
- No personal data in a tracked file; the person is « the maintainer ». Content personalises through `{naam}`,
  `{stad}` and `{bedrijf}`.

## Review Focus

1. **A word the course already teaches under another form.**
   - Condition: a drafted inflection whose extract entry names a course word as its lemma (« grote », when the
     course teaches « groot »); a noun in one A2 batch and its plural in another; a compound whose last part the
     course teaches (« de klantendienst » beside « de klant »); a sample the course teaches under an inflected form
     (« enkel » beside the course's « enkele », « elk » beside « elke », « de mens » beside « de mensen »).
   - Expected: Check refuses the first two, naming the item or the batch and row that teaches the lemma; Merge refuses
     two taken rows of one lemma before writing anything; the compound passes; the three samples pass, since the
     check reads a row's lemmas against the course's words as written (D43 chose them, D45). All four pass the lemma
     check; each is a fixed word of its unit, so at an open place the fixed-word line of call 12 refuses it.
   - Test: task 2 (`test/tools/fanout.js`).
2. **A1's lexicon moved by A2's kind.**
   - Condition: the words factory refactor; a Merge of `words-a2`; a second Merge of the same rows.
   - Expected: `lexicon.a1c.js` keeps its bytes; Split of `words` cuts nothing; `ids.tsv` gains A2's lines once, and
     nothing on the second Merge; an A2 unit id the course already has is refused by a test, not skipped by Split.
   - Test: task 1 (`test/tools/fanout.js`), task 7 (the Merge's measured lines).
3. **The path title with two levels.**
   - Condition: the course of today; the course with A2's units after 34.
   - Expected: « Level A1, in 34 units » / « Le niveau A1, en 34 unités »; then « From A1 to A2, in 56 units » /
     « De A1 à A2, en 56 unités » (D59), in the display language.
   - Test: task 5 (`test/screens.js`, the title check with the levels, on a course with an A2 unit pushed in).
4. **A learner at unit 34 the day A2 lands.**
   - Condition: every unit 1–34 at its gate, a stored `reached` of 33.
   - Expected: unit 35 open and current, units 36–56 locked with their gate's line, text 34 open (D36: the frontier
     has passed 34), no item's record changed, `reached` moved to 34 by the frontier's ordinary ratchet.
   - Test: task 5's `test/screens.js` case « Le jour où A2 arrive », on the course with an A2 unit pushed in: units 1–34
     at their gate and `reached` 33, the first A2 unit open and the frontier on it, `reached` 34, every later unit shut
     (none at task 5; units 36–56 from task 7, whose screens run reads it), text 34 open, no record changed. A shut unit's
     card prints its gate's line from `unitOpen` (`home.js`); `test/engine.js` « LE SEUIL » (unchanged) pins the gate.
5. **A text whose own gloss an A2 word now teaches.**
   - Condition: after Merge words-a2, `thuis` glosses « welkom » and `onderweg` « aan » themselves; `kalender`
     glosses « hang ».
   - Expected: in the same commit, each names the A2 item instead; its sentences, Dutch and translations unchanged;
     the texts kind's Check refuses any other change; `test/content.js`'s texts checks pass (D56).
   - Test: task 7 (the texts kind's Check on the redraft, and `test/content.js`).

## Run order

```
1. The words factory, and A2's units in the kind words-a2; an empty lexicon.a2.js — mechanical — {T-a2-words} — waits none
2. The lemma check — mechanical — {T-a2-words} — waits 1
3. Eleven nouns the gender table lacks, two Flemish dishes, and the prose's bare words — mechanical — {T-a2-words} — waits 2
4. Pace past 1,580 items — mechanical — {T-past-34} — waits none
5. The places that assume 34 units: the path title, the counts still owed, open's batch name — mechanical — {T-past-34} — waits 3
6. FAN words-a2 — fan-out — {T-a2-words} — waits 1, 2, 3
7. Merge words-a2, the budgets, and the A1 texts' own glosses — mechanical — {T-a2-words} — waits 4, 5, 6
8. FAN explanations, the new words — fan-out — {T-a2-words} — waits 7
9. Merge explanations — mechanical — {T-a2-words} — waits 8
10. Docs: CLAUDE.md, TESTING.md — mechanical — {T-a2-words} — waits 9
11. GATE: the learner pass in Edge, the reading page, the budgets — gate — none — waits 1, 2, 3, 4, 5, 7, 9, 10
```

The code lane runs 1 to 5 in plan order, then holds at 7 until FAN words-a2 is `done`, and at 9 until FAN
explanations is `done`. FAN words-a2 starts once task 3 is done, beside tasks 4 and 5, which touch nothing its Split
cuts or its Check reads (`test/pace.js`, `test/run-all.sh`, `src/core/en.js`, `src/core/fr.js`, `src/ui/home.js`,
`test/content.js`, `test/screens.js`, `test/tools/fanout.js`'s open case). FAN explanations starts only after task
7's commit, since its Split reads the merged lexicon at HEAD; nothing between its start and task 9 edits a note.

## Places that assume the course ends at unit 34

Swept on `17b7ad0` (every file under `src/`, `tools/content/`, `test/` and `build.sh`); each line re-read. Each plan
fixes the places its own kinds hold (design file, hand-off).

| Place | What breaks | Fixed by |
|---|---|---|
| `tools/content/kinds/words.js` `UNITS`, `LEXICON`, header, `level: 'A1'` | the kind is A1's only | 5b1, task 1 (the factory; A1's kind unchanged) |
| `build.sh` `SRC`, `test/smoke.js` file list | lack `lexicon.a2.js` | 5b1, task 1 |
| `test/tools/fanout.js` fixtures `beforeWords`, `beforeGrammar`, `beforePhrases`; the cases wanting 14 units, or every unit from 13 without grammar or phrases | break once `lexicon.a2.js` is filled | 5b1, task 1 (the fixtures blank it) |
| `test/tools/fanout.js` open's batch `units-31-34` (`kinds/open.js` `batchOf`) | named `units-31-36` once the course has 36 units | 5b1, task 5 |
| `test/pace.js` exhaustion bound, `GROOT_ITEMS`; `test/run-all.sh`'s pace runs | fail past about 1,580 items | 5b1, task 4 (D60) |
| `src/core/en.js`, `src/core/fr.js` `pathTitle` | says « Level A1 » over 56 units | 5b1, task 5 (D59) |
| `test/content.js`, the demand for an explanation for every item | fails at Merge words | 5b1, tasks 5, 7, 9 (`UNEXPLAINED_BUDGET`) |
| `test/content.js`, the demand for a text for every unit | fails at Merge words | 5b1, tasks 5, 7 (`TEXTLESS_BUDGET`, D55); 0 again in 5b4 |
| `test/content.js` `AHEAD_BUDGET` | moves at each Merge that teaches | 5b1, task 7 (D52); 5b2, 5b3 |
| `src/content/texts.js` `thuis`, `onderweg`, `kalender` (and `kunnen`, `natuur`, `team`) | an own gloss an A2 word teaches | 5b1, task 7 (D56) |
| `tools/content/kinds/grammar.js` `RULES`, `grammar.a1c.js` | units 13–25 only | 5b2 |
| `tools/content/kinds/scenarios.js` `level: 'A1'`, `scenarios.a1c.js` | A1 only | 5b2 |
| `tools/content/kinds/phrases.js` units from `words`' `UNITS`, `phrases.a1c.js`, the credit file; `test/content.js`'s phrase credits for `n` 13–34 | A1's units only | 5b3 |
| `tools/content/kinds/flemish.js` `OWN` (`words`' `UNITS`) | its Split, given no ids, skips A2's words | 5b3 (its Splits task) |
| `test/tools/fanout.js` `beSplit`'s counts on the real course | may move once A2's words exist | measured at task 7; 5b3, 5b4 own the kinds |
| `tools/content/kinds/open.js` `PHRASES`, `RULES` | units 1–34 | 5b4 |
| `tools/content/kinds/texts.js` batches `units-35-36` … | none | 5b4 |
| `src/content/index.js`, the last unit's text gate (D36); `src/ui/home.js`, the last unit's countdown | move to unit 56 | intended |

## How this plan keeps cost down

- **Check catches what the suite would.** The words Check already refuses what `test/content.js`, `test/dehet.js`
  and `test/smoke.js` would refuse of a word; task 2 adds the lemma, the same word and the same English sense in two
  batches, and task 3 the eleven nouns, the two dishes and a word the course's prose already writes bare in both
  languages (`test/lang.js` 6d.4), so a bad row fails in its batch, where its drafter fixes it, not at Merge.
- **Real data before drafting** (D19): the 573 sample and must words were run through today's Check on a copy with
  the real extract (11 nouns refused, 2 of them forms unknown to OpenTaal: task 3 is why), and the lemma check was
  measured against the course (three samples share a lemma with a course item's form, enkel, elk and mens; the check
  as designed refuses none of them). Task 1 runs Split on the real
  course and the A2 units: 22 batches, 637 rows. After tasks 2 and 3 the 576 fixed words (with the three rule words)
  pass Check, once the eight verbs that share a noun's lemma are typed `verb` (task 6's Format says so), the six
  compounds cite their lemma and the five nouns above say `course`.
- **The places that would turn the suite red at Merge are fixed first** (tasks 4, 5), each with its own red check,
  while the drafting lane drafts.
- **Merge is scripted**: Merge, build, the named suites, the counts that move. No design in it.
- **The expected size**: 8 code-lane tasks (1, 2, 3, 4, 5, 7, 9 and the docs, 10), 2 fan-outs (22 batches of
  words; the explanations batches task 8's Split cuts), 1 gate. Plan 4a, the same work for A1's 22 units, cost
  91.8M weighted over 16.9 hours (D53): about the same is expected, an estimate, not a measure. In time, the code
  lane's suites, one per code task, take about nine to ten hours, an estimate from the replay's measures.
- **The measure after task 3**, as `run-controller.md` « Measuring » says. Above it, the run controller tells the
  maintainer the figures (a push notification) and carries on: the maintainer said on 2026-10-19 that token cost is
  not a reason to stop.

## The run file's lines

Word for word from tasks 6, 8 and 11.

```
Mode: one session
Fan-out: task 6 — kind words-a2 — after 1, 2, 3 — Split: node tools/content/split.js . "<WS>/drafts/words-a2" — Check: node tools/content/check.js "<WS>/drafts/words-a2/<batch>" — merged by task 7 — reader model: opus
Fan-out: task 8 — kind explanations — after 7 — Split: node tools/content/split.js . "<WS>/drafts/explanations" — Check: node tools/content/check.js "<WS>/drafts/explanations/<batch>" — merged by task 9 — reader model: opus
Gate: task 11 — after 1, 2, 3, 4, 5, 7, 9, 10 — show: export LEARNER_PASS_CHANNEL=msedge; echo "## build"; sh build.sh 2>&1; git status --short index.html artifact.html 2>&1; echo "## days"; node tools/learner-pass/days.js . 2>&1; echo "## corners"; node tools/learner-pass/corners.js . 2>&1; echo "## sweep"; node tools/learner-pass/sweep.js . 2>&1; echo "## rules"; node tools/learner-pass/rules.js . 2>&1; echo "## reading"; node tools/content/reading.js . "<WS>" 2>&1; node tools/content/texts-page.js . "<WS>" 2>&1; echo "## budgets"; node test/content.js . 2>&1 | grep -E "^  (explications|séquence|textes) |contrôles|FAIL|CRASH" — ask: « Does `## build` of <WS>/tmp/gate-11.md hold one `built …` line and nothing under it? Is there a `PROBLEM:` line in `## days`, `## corners`, `## sweep` or `## rules`, or a line starting `fail ` under `## reading`? Does `## days` end with `THE STUDY DAYS PLAY THROUGH`, `## corners` with `LISTENING, CONVERSATION AND CHALLENGE PLAY THROUGH`, `## sweep` with `EVERY TAP DOES SOMETHING` and `## rules` with `EVERY RULE SHEET OPENS`? Does `## corners` hold 10 `CONVERSATION <id>` blocks, each ending `finished after`, and does `## rules` open with `RULES 22 (`? Under `## reading`, are three kinds listed (`## words-a2`, `## explanations`, `## texts`), and does each count line, `<n> rows: <t> taken, <d> dropped.`, match that kind's rows in the ledger (the Batches table; for `texts`, the units task 7's Rulings name), `<n>` the sum of their `Rows`, `<t>` the sum of their `Kept`, `<d>` = `<n>` − `<t>`; and does `texts-page.js`'s count line read `<k> texts: <k> taken, 0 dropped.` with its `<k>` the same? Does `## budgets` hold `explications    <U> / <1158 + t> ` ending `(budget <U>)`, `séquence        <A> / 1518 ` ending `(budget <A>)`, `textes          34 / 56 unités, 2958 mots, 5 mots hors cours au plus chacun`, no `FAIL:` line, and end with a line `<n> contrôles, CONTENU CONFORME`, where `t` is the `taken` of `## words-a2`'s count line (637 when nothing is dropped), `U` the `UNEXPLAINED_BUDGET` task 9 left and `A` the `AHEAD_BUDGET` task 7 set, each as the Rulings record? » The run controller answers it, on the maintainer's behalf (D58), as task 11's « Then » says. — answer to: Rulings
Learner pass: gate 11 plays the branch's last commit. If a closing task or a gate fix changes src/ after the gate's show, run that show again into <WS>/tmp/gate-11-closing.md before the final report, answer it as the gate's ask says, and give the maintainer both paths.
```

The Show is an `sh` line: the run controller runs it from a `.sh` file, as `run-notes.md` says for anything beyond a
plain command.

## Calls made while writing, for the maintainer

1. **One factory, two kinds (task 1).** D44 left open « a level argument, or a sibling kind ». A sibling kind,
   `words-a2`, made by the same factory as `words`: the kit loads a kind by its folder's name and a Merge writes one
   file, so two kinds keep A1's Merge able to run again on A1's rows alone, and A2's rows in their own folder. Proved
   on a copy: A1's file unchanged byte for byte, Split of `words` cuts nothing, the kit's suite passes.
2. **`lexicon.a2.js` after `phrases.a1c.js` in `SRC` (task 1).** The hand-off says « after `lexicon.a1c.js` »; the
   kit's suite wants `phrases.a1c.js` right after `lexicon.a1c.js`, so the new file goes one line further, still after
   A1's lexicon.
3. **Three code tasks for the kit, not one (tasks 1–3).** The hand-off's task 1 held the kind, the empty file, the
   lemma check and the kit's tests. Each Check change carries its own red test, and the eleven nouns and two dishes
   came from measuring the samples against today's Check.
4. **The lemma check reads form-of glosses only (task 2).** A row's lemmas are its bare form and the X of every
   « plural of X » or « inflection of X » gloss on the extract's entries of the same part of speech. Reading the cited
   lemma alone would refuse compounds (« wegenwerken » → « weg », « klantendienst » → « klant »).
5. **The eleven nouns' articles (task 3)**, from nl.wiktionary (read 2026-12-05) or, where it gives none, by rule:
   de verhuurder, de mutualiteit, het interimkantoor, de proefperiode, de fitness, de webshop, de kleren (plural),
   de klantendienst (de dienst), de wegenwerken (plural), de stoemp (uncountable, no genus given; a mass noun of
   food), de speculoos (nl.wiktionary lists the masculine first, and the neuter; the reason says « het » is heard
   too). `test/dehet.js`'s `VERIFIED` moves to `test/lib/dehet.js` so the words Check reads the same list.
6. **Two Flemish dishes as words (task 3).** « stoemp » and « speculoos » are samples of unit 50 that OpenTaal
   lacks. They are words to teach, not Flemish forms of a word (D45's « through `flemish` » is for those), so unit
   50 lists them with a reason, and Merge words-a2 adds their lines to `test/data/flemish.tsv`.
7. **The units still owed their text are `TEXTLESS_BUDGET` (task 5)**, beside `UNEXPLAINED_BUDGET`, both at 0 until
   task 7 raises them; the name is this plan's (D55 names the count, not the constant).
8. **The A1 texts' words (task 7)** go through the `texts` kind's redraft, as #161 did: a named Split, the rows
   written from each text's `current` by the brief's script, Check refusing any change but words, Merge texts. A
   named Split cuts the named rows alone (`tools/content/lib/kit.js` `split` keeps only the named ids): the 22 A2
   units still owed a text get no batch here, plan 5b4's Split cuts them, and until then `TEXTLESS_BUDGET` counts
   them. The three
   to six changed words are read before their Merge by one reader on Opus, who wrote none of them, dispatched by task
   7's implementer (set-up, « Task 7's one reader »); task 7's reviewer sees them again in the commit, and they are on
   the maintainer's reading list after the run.
9. **The reading sample is 1 in 10, not D15's 1 in 20 (tasks 6, 8).** `tools/content/lib/reading.js` samples 1 in
   10, at least 10 per kind: twice what D15 asked, the safer error, as in plan 4a.
10. **The rule words (task 1).** *ons*, *duizend* and *men* are fixed places of units 45, 47 and 55, taken from
    their open places; *miljoen* is one of 47's words from the 1,000 most frequent; *hetzelfde* is taught by its
    rule's gaps alone (5b2), since unit 35 has no open place (D46).
11. **The kit's suite gets more time (task 1).** `test/tools/fanout.js` ran in 241 s and 281 s after task 1, 290 s
    after task 2 and 276 s and 281 s after task 3, and its 300 s limit killed it three times under the load of other
    suites; task 7 grows the course it reads, and the run's drafting lane runs beside its verifiers. Task 1, the first
    to change the file and to run it, raises `LIMIT` in
    `test/tools/fanout.js` to 480 s, with these measures in its comment, and `TESTING.md` and `run-notes.md` say
    480 s. A passage that hangs, as plan 4b's did for over ten minutes, is still cut.
12. **The same word in two batches (task 2).** The lemma check alone left a word written twice to Merge. Check also
    refuses a word that another batch's row already writes, so the run pays a Check line, not a dispute and a
    dispatch again. It does so only while the row's reader has not read it: a read row is settled, and a verdict
    changed later (a row reopened, set-up) never turns it red, so the row flipped back to its batch passes and only
    its redraft is checked (the second review found the first form, which read every row against every other,
    kept a reopened row's old draft red for good). Two rows read before either saw the other are left to Merge,
    whose own refusal stays as the belt. So the kit's case where Merge refuses two slots with one word keeps 4a's
    expected line, both batches drafted and read, and gains one Check of `wonen` before its reader. The same word
    twice in one batch is refused by Check too (the task 6/7 check: an open place that repeats its unit's fixed
    word passed Check and cost a Merge of two to three minutes to find). An open place is held, read or not, to
    every fixed word of the kind's units and to its lemma, as to the course: a fixed word never changes, so a read
    open row holding one would refuse its fixed row for good (the second review found it: `afval:s18` « tanken »,
    read, against `auto:s00`'s fixed `tanken`). That case's two rows write `evengoed`, since `toch` is `hoeveel`'s.
13. **One English sense in two A2 rows (task 2).** `test/content.js` refuses two items with the same English sense;
    the words Check held a row to the course's items only, and now to the kind's other unread rows as well. The
    kit's case where a relaunched Merge leaves its own folded words out of the English guard (two rows « who » in
    two batches, both read) keeps 4a's expected lines; with `wonen`'s reader set aside, Check names the pair. Two
    read rows that share a sense pass Merge: `test/content.js` sees them at task 7's Step 3.
14. **The prose's bare words (tasks 3 and 7).** A word the course gains turns red any prose that writes it bare in
    both French and English (`test/lang.js` 6d.4). Check refuses such a word in an open place, through
    `test/lib/quoted.js`'s `bareDutch`. A fixed word cannot be refused: the four measured, *club* (53), *moment*
    (38), *agent* (54) and *plan* (42), get `SHARED_OK` entries in task 7, with the words themselves, since
    `test/lang.js` refuses an entry for a word the course does not hold.
15. **The eight verbs that share a noun's lemma (task 6).** pakken, delen, trekken, schatten, regelen, aanvragen,
    voorstellen and remmen: the extract lists each as « plural of » its noun first, so typed as a noun each refuses
    its pair through the lemma check. `a2-units.md` marks no part of speech; task 6's Format says a verb is typed
    `verb`.
16. **Three words leave `QUOTE_OK` (task 7).** *pardon*, *uiteindelijk* and *slank* are fixed A2 words; once merged,
    `test/lang.js` 6d.3 refuses a `QUOTE_OK` entry for a word the course teaches (measured: six FAIL lines, two per
    word). Task 7 removes the three entries; its Step 4 script lists the `QUOTE_OK` words the course teaches: none.
17. **Four kit fixtures Merge turns red (task 7).** `test/tools/fanout.js`'s words-a2 « noms » case copies the real
    `flemish.tsv`, which Merge gives *stoemp* and *speculoos*; an examples case used *club*, now a course word; the
    decoys case used *slank* as a `QUOTE_OK` word the course lacks, and task 3's bare-word case used *club*, which
    task 7 gives `SHARED_OK`. Task 7's Step 7 changes all four (measured by its checker: two left red by the first
    two alone).
18. **No parenthesis in a near-cognate's French (tasks 3 and 6).** `test/lang.js` 2b read `de interest` with
    `l’intérêt (d’un compte)` as no longer transparent: a `fr` with a parenthesis must read as no cognate, by the
    test's own formula on the French without it. « Nearly the Dutch spelling » is no rule a drafter can apply, and the
    miss costs a `lang.js` run of nearly two hours: task 3's Check refuses the row with 2b's formula, and task 6's
    Format quotes the line.
19. **Who measures the suite (tasks 7, 9, 10).** Task 10 moves the suite's length to the longest the run measured, but
    by task 10 task 9's verifier has rewritten `verify.sh` and `suite.txt`, and task 7's length is gone. The task
    controller writes each length in the ledger right after the pass (set-up « The suite's length »). `<L>` is the
    longer of tasks 7 and 9, rounded up to the minute; the wait is the next multiple of ten above it, in words, and task
    10 adds `eighty: 80` to `test/hooks.js`'s `WORDS` so that every wait from sixty to ninety reads as a word. Task 10's
    own length is noted too: longer than its wait, and the task controller returns `needs ruling` with it for a new
    dispatch of task 10, run as a fix round that raises `<L>` and `<W>` (D57); longer than `<L>` only, it stays a note.
    A missing note, or an `<L>` of 60 or less or of 90 or more, is ruled by the run controller (D57).
20. **The CI figure (task 10).** `CLAUDE.md` says the suite takes « about forty on CI », measured once (#153) and
    pinned by `test/hooks.js`. Nobody measures CI before the draft pull request, and a step after it would push a
    second commit to a branch the maintainer has said yes to once. So task 10 keeps the measure with its date:
    `The suite takes about <L to the nearest ten, half up, in words> minutes on the maintainer's desktop; it took about
    forty on CI before plan 5b1.`, and the regexp says the same. The draft pull request's first CI run gives the new
    figure, for the maintainer to write in.
21. **No comma between two senses (tasks 2 and 6).** The app splits senses on « / » alone (`src/core/gloss.js`
    `senses`), and A1's lexicon never writes a comma between them; F1's hand rows, after the Format's own `pakken`
    example, wrote commas in 209 French and 174 English glosses. A comma-joined gloss is one sense: the learner's
    « prendre » no longer matches it, and Check's English-sense guard cannot see a clash (60 of F1's rows clash once
    the commas are slashes, measured). Task 2's Check refuses a comma outside parentheses in `fr` and `en`; task 6's
    example writes « / ».

Left out of this plan, for the maintainer:
- **`DECOY_BUDGET`.** A2's words carry no Flemish form (D45), so no decoy is owed in this plan; it comes back in
  5b3 with the `flemish` kind.
- **The places other plans fix** (the table above): `grammar`, `scenarios` (5b2), `phrases`, `flemish` (5b3),
  `open`, `texts` (5b4).
- **PR #173**, which writes « Part of #12 » into `CLAUDE.md`, is still open; the tickets follow it either way.

## The run

Each task's **The proof.** note names the throwaway copy its writer or fixer proved it on, as `$T/proofs/<copy>`
or `$T/checks/<copy>`: `$T` is the drafting session's scratch folder, outside the repository, and the copies
are not kept. The writers' and checkers' notes and patches the proofs cite stay outside the repository too.

### Task 1: The words factory, and A2's units in the kind words-a2; an empty lexicon.a2.js

Class: mechanical
Ticket: {T-a2-words}
Promises: none
Why: D44 (A2's words go into their own file, `lexicon.a2.js`, level A2; no A1 file is rewritten), D43 and D45 (the 22 units, 35
to 56, 637 places), D46 (three rule words), and the header's call 1: one factory, two kinds. The kit loads a kind by its folder's
name and a Merge writes one file, so `kinds/words.js` (A1's 13 to 34, `lexicon.a1c.js`) and the new `kinds/words-a2.js`
(`lexicon.a2.js`) are made by `tools/content/lib/words.js`. **The factory step is a refactor**: no test can fail on the old
code; `lexicon.a1c.js` keeping its bytes and the suite staying green are its check. What fails on the old code is new:
`words-a2`, its units, its level, and the fixtures that blank `lexicon.a2.js` once Merge fills it. The new file ships empty in
`build.sh`'s `SRC` right after `phrases.a1c.js` (call 2) and in `test/smoke.js`'s list. The blurbs and French names are this
brief's own text. This is the first task to change `test/tools/fanout.js` and run it, so it raises the file's limit to 480 s (call 11).

Files:
- Create: `tools/content/lib/words.js`, `tools/content/kinds/words-a2.js`, `src/content/lexicon.a2.js`
- Modify: `tools/content/kinds/words.js`, `build.sh` (`SRC`), `test/smoke.js` (the `files` list), `index.html` and
  `artifact.html` (built), `TESTING.md` and `docs/agents/plan-runs/run-notes.md` (the limit)
- Test: `test/tools/fanout.js` (the fixtures near `beforeGrammar`, `headOf`'s list in « le genre words », a level line in the
  words Merge case, a new block « le genre words-a2 » before « le genre grammar », and `LIMIT`)

Interfaces:
- Consumes: `kinds/words.js`'s code as it stands (`UNITS`, `OWN`, `tools`, `check`, `lexicon`, `write`, `split`,
  `sourceOf`), `tools/content/lib/{table,kit}.js`, `test/lib/{spelling,dehet,text}.js`.
- Produces: `require('../lib/words').kind(o)` with `o = { units, file, level, head }` (`file` a name under `src/content/`,
  `level` `'A1'` or `'A2'`, `head` the lexicon's opening comment as an array of lines). It returns an object with the names
  `kinds/words.js` exports today, `stamp, fields, tables, sourceOf, split, check, forMaintainer, merge, write, UNITS,
  lexicon`, so that `kinds/flemish.js` and `kinds/phrases.js` (`require('./words')`, `.UNITS`) are untouched.
  `kinds/words-a2.js` exports the same names, `UNITS` of 22 units (`n` 35 to 56), and `lexicon([])` is the exact text of
  `src/content/lexicon.a2.js`. A unit may carry `samples`, `must` and `rules`; its fixed words are `fixed(u) =
  (u.samples || []).concat(u.must || [], u.rules || [])`, and slot `k` of a batch carries `fixed(u)[k] || null` as its
  `sample`. Merge prints `ok <kind> N taken, 0 dropped`, `ok <file> N words in M units`, `ok ids.tsv K added`.

Notes:
- `must` holds the unit's words of the 1,000 most frequent in their slot form (paar, eigen, grond, gelijk, baan, vast, never the
  lemmatiser's paren, eigenen, …): 106 in all. `rules` (D46): `ons` at 45, `duizend` at 47, `men` at 55. A batch's slots are the
  samples, the must words, the rule words, then the open places; `gezond:s22` is `ons`, `geld:s23` `duizend`, `afval:s17` `men`.
- The words Split ignores `ctx.ids` and skips, silently, a unit id the course has: a test says the ids are new and distinct. A
  level left `'A1'` in the factory is silent too: the test pins `level` for both kinds. The fixtures blank `lexicon.a2.js`
  because the 14-units case reads 16 once A2 is filled.
- Two open-kind lines (`units-31-34`, « les 66, dans l'ordre du cours ») fail once `lexicon.a2.js` holds any unit: `open.js`'s
  `batchOf` renames the batch. Task 5's; this task fills nothing, so nothing is red.
- **French names and blurbs.** No blurb quotes Dutch (so 6d.4 of `test/lang.js` stays quiet at Merge); the English names are the
  design table's and four hold a Dutch word (« Sport and the match », « Looking for a job », « Money and the bank », « Delivering a
  project »): the checker filled the lexicon with one word per unit and `node test/lang.js .` passed (`LANGUE CONFORME`). Unit 50
  is « Cuisiner, plats flamands » (its English half names the dishes); unit 43's blurb does not repeat its name.
- **The proof.** Copy `K3-lemma-dishes` (`$T/proofs/`), commit `e155a3c` over base
  `01a9a6e` (a `git archive` of `17b7ad0`, the junction to the main checkout's `.cache`). Red: on a copy of the base with only
  the test diff, `node test/tools/fanout.js .` prints the kit's first eight lines, then `CRASH Error: Cannot find module
  '…\flamand\tools\content\kinds\words-a2'` (the earlier proof; the same test text). Counted by `node -e` on `words-a2.js`:
  22 units, `n` 35 to 56, targets 637, 467 samples + 106 must = 573, 3 rule words, 576 distinct fixed words, none already a
  course item; `lexicon.a1c.js` md5 `cf8ad7f9a5b8fe5df91a95379fd58286` before and after; Split on the real course 22 batches,
  637 rows, Split of `words` nothing (Step 4). The Merge case and the fixtures were proved on the earlier copy. The full `node test/tools/fanout.js .` ran once, on the chain's last commit (task 3): `858 contrôles, KIT CONFORME`, 267 s with other jobs beside it (notes-K3). Task 1's own count, 823, is the earlier proof's and the checker's (281 s beside two other suites), and agrees with the harness: 78 checks here, 95 after task 2, 113 after task 3 (823, 840, 858 on that chain; tasks 2 and 3 have since gained a check each, and print 841 and 860; on the replay, with the cases added since, 846 and 866). `node test/smoke.js .` was not rerun after the name, blurb and limit edits: it reads none of them (the checker's run on the tree before them: `ALL CHECKS PASSED`).

- [ ] **Step 1: The tests, first (red).** Apply this diff to `test/tools/fanout.js` (the fixtures, `headOf`'s list, the level
  line, the new block). It reads `kinds/words-a2.js`, which does not exist yet. The Merge end to end of the new block is a
  marker: write it after the existing words Merge case (`E2W`, `SENS`, the hand rows), as follows. Four hand rows,
  `woordjes:s08 gewoon`, `woordjes:s09 precies` (adv), `gaanworden:s10 gooien`, `gaanworden:s12 hangen` (verbs, `to throw`, `to
  hang`), each with `evidence: 'wiktionary:<nl>'`, a senses file of those four lines under the real pin in `WA`'s `.cache`;
  Split named on the four ids prints `woordjes 2`, `gaanworden 2`; each batch drafted, reviewed `keep` and Checked (code 0);
  `merge.js` prints `ok words-a2 4 taken, 0 dropped`, `ok lexicon.a2.js 4 words in 2 units`, `ok ids.tsv 4 added`;
  `lexicon.a1c.js` is byte for byte unchanged, `lexicon.a2.js` holds `level: 'A2'`, `ids.tsv` gains `woordjes:w0\tgewoon`,
  `woordjes:w1\tprecies`, `gaanworden:w0\tgooien`, `gaanworden:w1\thangen`; the course read after Merge has 14 units, the two
  A2 ones `35:gewoon,precies` and `36:gooien,hangen`, of level A2; a second Merge prints `ids.tsv 0 added` and rewrites the same
  bytes. Run: `node test/tools/fanout.js .` Expected: the kit's first eight lines (`KIT DE RÉPARTITION` to `source du genre
  sourceOf, ctx.ids…`), then `CRASH Error: Cannot find module '…\flamand\tools\content\kinds\words-a2'` and exit 1.

```diff
--- a/test/tools/fanout.js
+++ b/test/tools/fanout.js
@@ -60,9 +60,21 @@ const runIn = (dir, script, args) => {
   const r = spawnSync(process.execPath, [path.join(dir, 'tools', 'content', script)].concat(args), { encoding: 'utf8' });
   return { code: r.status, lines: (r.stdout || '').split(/\r?\n/).filter(Boolean) };
 };
+/* Le lexique A2 (lexicon.a2.js) vidé par l'écrivain du genre words-a2, et les lignes de ses unités ôtées de ids.tsv :
+   les cas qui veulent le cours d'avant la tranche (14 unités, ou chaque unité dès la 13 sans règle ni phrase) gardent
+   leur sens une fois que Merge a rempli ce lexique. Chaque fichier garde ses fins de ligne. */
+const beforeA2 = dir => {
+  const K = require(path.join(dir, 'tools', 'content', 'kinds', 'words-a2')), ids = path.join(dir, 'test', 'data', 'ids.tsv');
+  const own = new Set(K.UNITS.map(u => u.id)), was = text(ids), eol = /\r\n/.test(was) ? '\r\n' : '\n';
+  fs.writeFileSync(path.join(dir, 'src', 'content', 'lexicon.a2.js'), K.lexicon([]).map(l => l + '\n').join(''));
+  fs.writeFileSync(ids, was.split(/\r?\n/).filter(l => l && !own.has(l.split(':')[0])).map(l => l + eol).join(''));
+};
 /* Et grammar.a1c.js vidé par l'écrivain du genre grammar : ses règles veulent des unités du lexique, que le lexique vidé n'a plus. */
-const beforeGrammar = dir => fs.writeFileSync(path.join(dir, 'src', 'content', 'grammar.a1c.js'),
-  require(path.join(dir, 'tools', 'content', 'kinds', 'grammar')).patterns([]).map(l => l + '\n').join(''));
+const beforeGrammar = dir => {
+  fs.writeFileSync(path.join(dir, 'src', 'content', 'grammar.a1c.js'),
+    require(path.join(dir, 'tools', 'content', 'kinds', 'grammar')).patterns([]).map(l => l + '\n').join(''));
+  beforeA2(dir);
+};
 /* Et phrases.a1c.js vidé par l'écrivain du genre phrases : ses phrases veulent leurs unités, de même ; les
    lignes <unité>:p<n> de ces unités ôtées de ids.tsv ; et son crédit (docs/attribution/tatoeba-phrases.tsv,
    quand la copie l'a) remis à ses lignes « # » et ses colonnes, comme Merge le récrit pour un fichier sans
@@ -71,6 +83,7 @@ const beforePhrases = dir => {
   const K = require(path.join(dir, 'tools', 'content', 'kinds', 'phrases'));
   const own = new Set(require(path.join(dir, 'tools', 'content', 'kinds', 'words')).UNITS.map(u => u.id));
   fs.writeFileSync(path.join(dir, 'src', 'content', 'phrases.a1c.js'), K.file([]).map(l => l + '\n').join(''));
+  beforeA2(dir);
   const rewrite = (f, keep, tail) => {
     if (!fs.existsSync(f)) return;
     const was = text(f), eol = /\r\n/.test(was) ? '\r\n' : '\n';
@@ -85,6 +98,7 @@ const beforePhrases = dir => {
 const beforeWords = dir => {
   beforeGrammar(dir);
   beforePhrases(dir);
+  beforeA2(dir);
   const K = require(path.join(dir, 'tools', 'content', 'kinds', 'words'));
   const own = new Set(K.UNITS.map(u => u.id)), ids = path.join(dir, 'test', 'data', 'ids.tsv');
   fs.writeFileSync(path.join(dir, 'src', 'content', 'lexicon.a1c.js'), K.lexicon([]).map(l => l + '\n').join(''));
@@ -1942,7 +1956,7 @@ module.exports = {
        récrit le fichier depuis HEADER, sans lire l'ancien : un en-tête changé d'un seul côté serait écrasé, ou
        écraserait l'autre, à la prochaine fusion, et aucune autre vérification ne le voit. */
     const headOf = lines => lines.slice(0, lines.indexOf('') >= 0 ? lines.indexOf('') : lines.length - 1).join('\n') + '\n';
-    [['lexicon.a1c.js', K.lexicon([])], ['grammar.a1c.js', require(path.join(WD, 'tools', 'content', 'kinds', 'grammar')).patterns([])],
+    [['lexicon.a1c.js', K.lexicon([])], ['lexicon.a2.js', require(path.join(WD, 'tools', 'content', 'kinds', 'words-a2')).lexicon([])], ['grammar.a1c.js', require(path.join(WD, 'tools', 'content', 'kinds', 'grammar')).patterns([])],
       ['scenarios.a1c.js', require(path.join(WD, 'tools', 'content', 'kinds', 'scenarios')).scenarios([])],
       ['phrases.a1c.js', require(path.join(WD, 'tools', 'content', 'kinds', 'phrases')).file([])]].forEach(([file, empty]) => {
       const real = text(path.join(ROOT, 'src', 'content', file)).replace(/\r\n/g, '\n');
@@ -2049,6 +2063,7 @@ module.exports = {
     const unitM = id => CM.units.find(u => u.id === id);
     same([CM.units.length, unitM('wonen').words.map(w => w.nl), unitM('vragen').n, unitM('wonen').phrases, unitM('wonen').grammar],
       [14, ['de tafel', 'de douche'], 13, [], []], 'le cours relu a ses deux unités nouvelles, leurs mots, sans phrase ni grammaire');
+    same([unitM('vragen').level, unitM('wonen').level], ['A1', 'A1'], 'les unités que le genre words fond sont de niveau A1');
     same(runWd('merge.js', [WD, E2W]), { code: 0, lines: ['ok words 4 taken, 0 dropped', 'ok lexicon.a1c.js 4 words in 2 units', 'ok ids.tsv 0 added'] },
       'relancée, Merge récrit le même lexique et n\'ajoute rien à ids.tsv');
     same([text(LEX), text(IDS)], [lexAfter, idsAfter], 'le lexique et ids.tsv sont les mêmes octet pour octet');
@@ -2091,6 +2106,55 @@ module.exports = {
     console.log('  words          ' + K.UNITS.length + ' unités, ' + K.UNITS.reduce((s, u) => s + u.target, 0) + ' slots ; chaque règle, Merge de bout en bout, relancée, second Split');
   }
 
+  /* ==================================================== le genre words-a2 */
+  {
+    /* tools/content/kinds/words-a2.js : les 22 unités A2 (35 à 56), faites par la même usine que le genre words
+       (tools/content/lib/words.js). Le Split du genre words ignore ctx.ids et saute en silence une unité que le
+       cours a déjà : un id d'unité A2 égal à celui d'une unité du cours ne couperait rien, d'où le test des ids. */
+    const { oneLine } = require('../lib/text');
+    const K1 = require(path.join(ROOT, 'tools', 'content', 'kinds', 'words')), K2 = require(path.join(ROOT, 'tools', 'content', 'kinds', 'words-a2'));
+    const fixed = u => u.samples.concat(u.must || [], u.rules || []), U = C.NL.util;
+    const own2 = new Set(K2.UNITS.map(u => u.id));
+    same(Object.keys(K2).sort(), Object.keys(K1).sort(), 'les deux genres sortent de la même usine : mêmes noms exportés');
+    same([K2.UNITS.length, K2.UNITS.map(u => u.n).join(' '), K2.UNITS.reduce((s, u) => s + u.target, 0), own2.size],
+      [22, Array.from({ length: 22 }, (x, k) => 35 + k).join(' '), 637, 22], '22 unités A2, numérotées de 35 à 56, 637 slots, chacune son id');
+    same([K2.UNITS.reduce((s, u) => s + u.samples.length + (u.must || []).length, 0), K2.UNITS.reduce((s, u) => s + (u.rules || []).length, 0), new Set([].concat(...K2.UNITS.map(fixed))).size],
+      [573, 3, 576], '573 mots témoins ou des 1 000 plus fréquents, 3 mots de règle, 576 mots fixés distincts');
+    same(K2.UNITS.filter(u => u.rules).map(u => u.n + ':' + u.rules.join()), ['45:ons', '47:duizend', '55:men'], 'les mots de règle : ons (45), duizend (47), men (55)');
+    ok(K2.UNITS.every(u => ['fr', 'en'].every(l => oneLine(u.name[l]) && oneLine(u.blurb[l])) && oneLine(u.nlName) && u.icon && ['beide', 'leven', 'werk'].indexOf(u.track) >= 0 && fixed(u).length <= u.target),
+      'chaque unité A2 a ses noms, ses présentations, son icône, sa voie, et au plus autant de mots fixés que de slots');
+    same([K1.UNITS.filter(u => own2.has(u.id)).length, C.units.filter(u => own2.has(u.id) && !K2.UNITS.some(x => x.id === u.id && x.n === u.n)).length], [0, 0],
+      'aucun id d\'unité A2 n\'est celui d\'une unité du cours ou du genre words : Split ne sauterait pas une unité A2 en silence');
+    const course2 = new Set(C.sources.filter(s => !own2.has(s.unit)).map(s => (s.kind === 'word' ? U.norm(U.bare(s.nl)) : U.norm(s.nl))));
+    same([].concat(...K2.UNITS.map(fixed)).filter(w => course2.has(U.norm(U.bare(w)))), [], 'aucun mot fixé d\'une unité A2 n\'est déjà un élément du cours');
+
+    /* Split : sur le cours d'avant la tranche (les lexiques A1c et A2 vidés), 22 lots et 637 lignes ; le mot fixé d'un slot
+       est le témoin, puis le mot des 1 000, puis le mot de règle ; au-delà, le slot est libre. Sur le cours du dépôt, le
+       genre words, lui, ne coupe rien. */
+    const WA = path.join(TMP, 'mots-a2');
+    copyKit(ROOT, WA);
+    beforeWords(WA);
+    const runWa = (script, args) => runIn(WA, script, args);
+    const DA = path.join(WA, 'drafts', 'words-a2'), sa = runWa('split.js', [WA, DA]);
+    same(sa, { code: 0, lines: K2.UNITS.map(u => u.id + ' ' + u.target) }, 'Split words-a2 coupe un lot par unité A2, une ligne par slot');
+    same(sa.lines.length + ' ' + sa.lines.reduce((s, l) => s + Number(l.split(' ')[1]), 0), '22 637', '22 lots, 637 lignes');
+    const rowA = id => JSON.parse(text(path.join(DA, id.split(':')[0], 'input.json'))).find(r => r.id === id).sample;
+    same(['woordjes:s00', 'woordjes:s25', 'gezond:s21', 'gezond:s22', 'gezond:s23', 'geld:s23', 'afval:s17'].map(rowA), ['deze', 'nodig', 'wakker', 'ons', null, 'duizend', 'men'],
+      'un slot porte le témoin, puis le mot des 1 000, puis le mot de règle, puis rien');
+    const REAL = path.join(TMP, 'cours-reel');
+    copyKit(ROOT, REAL);
+    same(runIn(REAL, 'split.js', [REAL, path.join(REAL, 'drafts', 'words')]), { code: 0, lines: [] }, 'sur le cours du dépôt, Split words ne coupe rien : les 22 unités A1 y sont');
+
+    /* Merge de bout en bout, sur quatre mots à la main : à écrire d'après la liste de l'étape 1. Il laisse WA fondu (A1C, A2F, IDA, a1Before, idsBefore, CA) pour le cas qui suit. */
+    const WB = path.join(TMP, 'mots-a2-remplis');
+    copyKit(WA, WB);
+    same(course(WB).units.length, 14, 'une copie dont lexicon.a2.js est rempli a 14 unités : un cas qui en veut 14 casserait');
+    beforeWords(WB);
+    same([course(WB).units.length, text(path.join(WB, 'src', 'content', 'lexicon.a2.js')) === K2.lexicon([]).map(l => l + '\n').join(''), /^(woordjes|gaanworden):/m.test(text(path.join(WB, 'test', 'data', 'ids.tsv')))],
+      [12, true, false], 'beforeWords vide lexicon.a2.js et ôte ses lignes de ids.tsv : le cours d\'avant la tranche, 12 unités');
+    console.log('  words-a2       ' + K2.UNITS.length + ' unités, ' + K2.UNITS.reduce((s, u) => s + u.target, 0) + ' slots ; Split sur le cours d\'avant, Merge de bout en bout, relancée, fixtures vidées');
+  }
+
   /* ==================================================== le genre grammar */
   {
     /* tools/content/kinds/grammar.js dans un dépôt à lui sous la copie, avec test/data (l'orthographe) : le
```

- [ ] **Step 2: The factory (a refactor).** Create `tools/content/lib/words.js` by moving code, not rewriting it. Its head is
  a French comment of four lines saying what `kind` takes and that `kinds/words.js` and `kinds/words-a2.js` call it; then the
  requires `fs`, `path`, `kaikki` (`require('../kaikki')`), `spelling`, `dehetTable` (both under `test/lib`, by
  `path.join(__dirname, '..', '..', '..', 'test', 'lib', …)`), `{ literal: lit }` (`require('./table')`), `{ oneLine, sig }`
  (`test/lib/text`); then `function kind(o) { … }` holding, in their order, everything of today's `kinds/words.js` from
  `const OWN = …` to the end of `write` (comments included), indented two spaces, and ending `return { stamp: [u => u.n, u =>
  u.name.en, u => u.target], fields: ['nl', 'fr', 'en', 'art', 'pos', 'evidence'], tables: [], sourceOf, split, check,
  forMaintainer: row => (row.evidence === 'course' ? 'evidence course' : ''), merge: () => ({}), write, UNITS, lexicon };` and
  `module.exports = { kind };`. Exactly these changes inside the moved code:
  1. `const OWN = new Set(UNITS.map(u => u.id));` becomes `const UNITS = o.units, OWN = new Set(UNITS.map(u => u.id));`, and
     the line `const fixed = u => (u.samples || []).concat(u.must || [], u.rules || []);` follows it.
  2. `LEXICON = path.join('src', 'content', 'lexicon.a1c.js')` becomes `… , o.file)`.
  3. In `HEADER` the five comment lines (`'/* Lexique A1, unités 13 à 34…` to `…prises dans Tatoeba). */'`) become the one
     line `...o.head,`; the lines from `'NL.content = NL.content || {};'` on stay.
  4. In `lexicon`, `', level: \'A1\', track: '` becomes `', level: ' + lit(o.level) + ', track: '`.
  5. In `split`, `sample: u.samples[k] || null` becomes `sample: fixed(u)[k] || null`.
  6. In `write`, `'lexicon.a1c.js holds the unit '` becomes `o.file + ' holds the unit '`, and `'ok lexicon.a1c.js '` becomes
     `'ok ' + o.file + ' '`.
  Then `tools/content/kinds/words.js`: keep its head comment and its `UNITS` (with the comment above it); delete the requires
  between the two and everything after the `];` that closes `UNITS`; append (the five `head` lines are today's `HEADER`'s first
  five, byte for byte; `headOf` compares them with `lexicon.a1c.js`):

```js
module.exports = require('../lib/words').kind({ units: UNITS, file: 'lexicon.a1c.js', level: 'A1', head: [
  '/* Lexique A1, unités 13 à 34. Même forme que lexicon.a1.js.',
  '   Écrit par la fusion du genre words (tools/content/kinds/words.js) depuis ses lignes prises : une',
  '   correction passe par ses lignes, jamais par ce fichier (CLAUDE.md). Les unités gardent grammar: [] ici ;',
  '   leurs règles viennent de grammar.a1c.js (une boucle au chargement les range dans leur unité), leurs phrases de',
  '   phrases.a1c.js (qui les range de même, cinq par unité, prises dans Tatoeba). */'
] });
```

  Check: `node -e "const k=require('./tools/content/kinds/words');console.log(Object.keys(k).join(), k.UNITS.length)"` prints
  `stamp,fields,tables,sourceOf,split,check,forMaintainer,merge,write,UNITS,lexicon 22`; `md5sum src/content/lexicon.a1c.js`
  prints `cf8ad7f9a5b8fe5df91a95379fd58286` (the file is not touched).

- [ ] **Step 3: A2's kind, the empty lexicon, the wiring.** Create `tools/content/kinds/words-a2.js` with exactly this text (a
  French head comment, the 22 units, the factory call; the blurbs and the French names are this task's text):

```js
/* Le genre words-a2 : les mots des 22 unités A2 (35 à 56, UNITS), dans leur propre lexique,
   src/content/lexicon.a2.js (niveau A2). Même module que le genre words : tools/content/lib/words.js.
   Un slot porte d'abord les mots fixés d'une unité, dans l'ordre : samples (les mots du mainteneur), must
   (les mots des 1 000 plus fréquents que le tri a placés là, sous leur forme de slot : paar, eigen,
   grond, gelijk, baan, vast), rules (les mots que les règles du plan 5b2 demandent : ons, duizend, men) ;
   les slots qui restent sont au choix du rédacteur. target est le nombre de slots, pas un compte. */
const UNITS = [
  { id: 'woordjes', n: 35, nlName: 'Nog meer kleine woorden', name: { fr: 'Encore des petits mots', en: 'More small words' }, track: 'beide', icon: '🧩', target: 44,
    blurb: { fr: 'Les petits mots qui rendent une phrase naturelle : simplement, surtout, d’ailleurs, hélas.', en: 'The small words that make a sentence sound natural: simply, mostly, anyway, alas.' },
    samples: ['deze', 'die', 'aan', 'mij', 'jullie', 'jouw', 'zo', 'even', 'gewoon', 'precies', 'juist', 'zelfs', 'eerder', 'vooral', 'inderdaad', 'trouwens', 'waarschijnlijk', 'enkel', 'zoiets', 'dezelfde', 'ander', 'elk', 'allebei', 'opnieuw', 'thuis'],
    must: ['nodig', 'net', 'paar', 'enig', 'best', 'hen', 'eigen', 'zoveel', 'welkom', 'zomaar', 'perfect', 'meest', 'jawel', 'absoluut', 'omhoog', 'blijkbaar', 'beide', 'zover', 'helaas'] },
  { id: 'gaanworden', n: 36, nlName: 'Gaan, worden, houden', name: { fr: 'Aller, devenir, garder', en: 'Go, become, keep' }, track: 'beide', icon: '🔁', target: 36,
    blurb: { fr: 'Aller, devenir, garder, tomber : les verbes qui bougent, et leurs petits mots de direction.', en: 'Going, becoming, keeping, falling: the verbs that move, and their small words of direction.' },
    samples: ['gaan', 'worden', 'houden', 'lijken', 'gebeuren', 'bestaan', 'blijken', 'veranderen', 'pakken', 'vallen', 'gooien', 'breken', 'hangen', 'bewegen', 'volgen', 'delen', 'ontmoeten', 'zorgen', 'ophouden', 'doorgaan', 'terugkomen', 'weggaan', 'ophalen'],
    must: ['weg', 'terug', 'af', 'heen', 'vooruit', 'vandaan', 'naartoe', 'trekken', 'aflopen', 'slaan', 'zakken', 'raken', 'geraken'] },
  { id: 'lichaam', n: 37, nlName: 'Het lichaam', name: { fr: 'Le corps', en: 'The body' }, track: 'leven', icon: '🦶', target: 25,
    blurb: { fr: 'Du visage aux pieds : dire où tu as mal, et décrire ce que tu vois sur quelqu’un.', en: 'From the face to the feet: saying where it hurts, and describing what you see on someone.' },
    samples: ['lichaam', 'gezicht', 'oog', 'oor', 'neus', 'mond', 'lip', 'tong', 'nek', 'schouder', 'arm', 'vinger', 'duim', 'been', 'knie', 'borst', 'hart', 'bloed', 'huid', 'ademen'] },
  { id: 'tijdstip', n: 38, nlName: 'De tijd', name: { fr: 'Le temps', en: 'Time' }, track: 'beide', icon: '⏳', target: 27,
    blurb: { fr: 'Hier, bientôt, tout de suite, autrefois : situer ce qui se passe dans le temps.', en: 'Yesterday, soon, right away, in the old days: placing what happens in time.' },
    samples: ['tijd', 'moment', 'seconde', 'nacht', 'ochtend', 'middag', 'vanavond', 'vanmorgen', 'vannacht', 'eeuw', 'verleden', 'toekomst', 'geleden', 'vroeger', 'tegenwoordig', 'binnenkort', 'eindelijk', 'plots', 'ineens', 'ondertussen', 'onmiddellijk', 'vlug'],
    must: ['laatst', 'voorbij', 'gisterenavond', 'goedemorgen', 'direct'] },
  { id: 'karakter', n: 39, nlName: 'Karakter en uiterlijk', name: { fr: 'Caractère et physique', en: 'Character and looks' }, track: 'beide', icon: '🎭', target: 30,
    blurb: { fr: 'Gentil, têtu, drôle, bavard : dire comment est quelqu’un, de caractère comme d’allure.', en: 'Kind, stubborn, funny, talkative: saying what someone is like, in character and in looks.' },
    samples: ['eerlijk', 'aardig', 'grappig', 'slim', 'dom', 'lui', 'gek', 'vreemd', 'serieus', 'normaal', 'sympathiek', 'beleefd', 'geduldig', 'koppig', 'braaf', 'gierig', 'gemeen', 'knap', 'blond', 'baard', 'mager', 'slank', 'nerveus', 'kwaad'],
    must: ['geweldig', 'fijn', 'prachtig', 'fantastisch', 'grap'] },
  { id: 'praten', n: 40, nlName: 'Praten en denken', name: { fr: 'Parler et penser', en: 'Saying and thinking' }, track: 'beide', icon: '💭', target: 28,
    blurb: { fr: 'Dire, entendre, comprendre, se souvenir, et répondre quand on n’est pas d’accord.', en: 'Saying, hearing, understanding, remembering, and answering back when you disagree.' },
    samples: ['praten', 'horen', 'begrijpen', 'noemen', 'bedanken', 'herinneren', 'klinken', 'nadenken', 'bedenken', 'uitzoeken', 'raden', 'liegen', 'roepen', 'excuseren', 'schelen', 'letten', 'merken', 'vergeven', 'beslissen', 'dromen', 'wensen', 'storen'],
    must: ['spijten', 'vertrouwen', 'hoezo', 'pardon', 'onzin', 'vertaling'] },
  { id: 'liefde', n: 41, nlName: 'Liefde en levensloop', name: { fr: 'Amour et grandes étapes', en: 'Love and life\'s events' }, track: 'leven', icon: '💞', target: 33,
    blurb: { fr: 'Tomber amoureux, se marier, naître, partir à la retraite : les grands moments d’une vie.', en: 'Falling in love, marrying, being born, retiring: the big moments of a life.' },
    samples: ['familie', 'leven', 'liefde', 'relatie', 'partner', 'echtgenoot', 'verliefd', 'trouwen', 'huwelijk', 'bruiloft', 'scheiden', 'ruzie', 'zwanger', 'geboren', 'geboorte', 'leeftijd', 'volwassen', 'pensioen', 'sterven', 'overlijden', 'dood', 'begrafenis', 'afscheid', 'feliciteren', 'proficiat', 'cadeau', 'verrassing'],
    must: ['geluk', 'haten', 'schat', 'peter', 'verlieven', 'gezin'] },
  { id: 'dingen', n: 42, nlName: 'Dingen, manieren en redenen', name: { fr: 'Choses, façons et raisons', en: 'Things, ways and reasons' }, track: 'beide', icon: '📦', target: 37,
    blurb: { fr: 'Chose, idée, manière, raison, différence : les mots abstraits qui servent à tout.', en: 'Thing, idea, way, reason, difference: the abstract words that serve for everything.' },
    samples: ['mens', 'wereld', 'persoon', 'ding', 'idee', 'manier', 'kans', 'plaats', 'plek', 'soort', 'deel', 'stuk', 'geval', 'reden', 'keuze', 'situatie', 'plan', 'rest', 'einde', 'punt', 'kant', 'regel', 'lijst', 'aantal', 'groep', 'gedachte', 'feit', 'verschil', 'voorbeeld', 'informatie', 'waarheid'],
    must: ['orde', 'zaak', 'mogelijk', 'verkeerd', 'moeite', 'onmogelijk'] },
  { id: 'huren', n: 43, nlName: 'Wonen en huren', name: { fr: 'Louer un logement', en: 'Renting a home' }, track: 'leven', icon: '🔑', target: 30,
    blurb: { fr: 'Le bail, la garantie, le propriétaire, la fuite à réparer : tout ce qu’il faut pour s’installer.', en: 'The lease, the deposit, the landlord, the leak to fix: renting a home.' },
    samples: ['huren', 'huur', 'huurder', 'verhuurder', 'eigenaar', 'appartement', 'studio', 'kot', 'waarborg', 'huurcontract', 'makelaar', 'lening', 'notaris', 'lek', 'herstelling', 'herstellen', 'loodgieter', 'elektricien', 'verdieping', 'lift'],
    must: ['grond', 'spul', 'ruimte', 'gat', 'hal'] },
  { id: 'verbinden', n: 44, nlName: 'Zinnen verbinden', name: { fr: 'Relier les idées', en: 'Linking ideas' }, track: 'beide', icon: '🔗', target: 26,
    blurb: { fr: 'Avant que, bien que, sauf si, grâce à : les mots qui lient deux phrases entre elles.', en: 'Before, although, unless, thanks to: the words that link two sentences.' },
    samples: ['zoals', 'volgens', 'tijdens', 'voordat', 'nadat', 'totdat', 'zodra', 'zolang', 'hoewel', 'behalve', 'ondanks', 'vanwege', 'tenzij', 'alsof', 'vanaf', 'via', 'per', 'bijvoorbeeld', 'uiteindelijk', 'anders', 'namelijk', 'bovendien', 'dankzij'],
    must: ['tenminste', 'daarvoor', 'vanuit'] },
  { id: 'gezond', n: 45, nlName: 'Gezond blijven', name: { fr: 'Rester en bonne santé', en: 'Staying healthy' }, track: 'leven', icon: '🩺', target: 25,
    blurb: { fr: 'La mutuelle, le spécialiste, la grippe, la fièvre : parler de ta santé tous les jours.', en: 'The health fund, the specialist, the flu, the fever: talking about your health day to day.' },
    samples: ['gezondheid', 'ziekte', 'gezond', 'griep', 'verkouden', 'allergie', 'bril', 'mutualiteit', 'specialist', 'onderzoek', 'operatie', 'behandelen', 'genezen', 'misselijk', 'duizelig', 'stress', 'gewicht', 'patiënt', 'arts', 'ernstig', 'voorzichtig'],
    must: ['wakker'],
    rules: ['ons'] },
  { id: 'werkzoeken', n: 46, nlName: 'Werk zoeken', name: { fr: 'Chercher du travail', en: 'Looking for a job' }, track: 'werk', icon: '💼', target: 25,
    blurb: { fr: 'L’offre d’emploi, la candidature, la lettre, la période d’essai : décrocher un poste.', en: 'The vacancy, the application, the letter, the trial period: landing a job.' },
    samples: ['vacature', 'sollicitatie', 'solliciteren', 'cv', 'ervaring', 'kandidaat', 'werkloos', 'interimkantoor', 'uurrooster', 'voltijds', 'deeltijds', 'ontslag', 'ontslaan', 'aannemen', 'functie', 'kennis', 'proefperiode', 'opzeggen', 'job'],
    must: ['vast', 'contact', 'succes'] },
  { id: 'geld', n: 47, nlName: 'Geld en de bank', name: { fr: 'L’argent et la banque', en: 'Money and the bank' }, track: 'leven', icon: '💶', target: 30,
    blurb: { fr: 'Le compte, le virement, les impôts, l’épargne : ce que tu dis à ta banque.', en: 'The account, the transfer, the taxes, the savings: what you say to your bank.' },
    samples: ['bankrekening', 'overschrijving', 'overschrijven', 'bankkaart', 'pincode', 'sparen', 'lenen', 'uitgeven', 'prijs', 'budget', 'schuld', 'belasting', 'salaris', 'verdienen', 'rijk', 'terugbetalen', 'munt', 'wisselgeld', 'kasticket', 'betaling'],
    must: ['miljoen', 'geheim', 'schuldig'],
    rules: ['duizend'] },
  { id: 'project', n: 48, nlName: 'Een project opleveren', name: { fr: 'Livrer un projet', en: 'Delivering a project' }, track: 'werk', icon: '🚀', target: 25,
    blurb: { fr: 'La version, la modification, l’accès, la panne : suivre un projet jusqu’à sa livraison.', en: 'The version, the change, the access, the outage: following a project through to delivery.' },
    samples: ['opleveren', 'versie', 'aanpassing', 'aanpassen', 'wijziging', 'goedkeuren', 'nakijken', 'uitrollen', 'gebruiker', 'toegang', 'beveiliging', 'wachtwoord', 'storing', 'panne', 'herstarten', 'prioriteit', 'risico', 'schatting'],
    must: ['schatten', 'redden'] },
  { id: 'gemeente', n: 49, nlName: 'Papieren en de gemeente', name: { fr: 'Papiers et commune', en: 'Paperwork and the town hall' }, track: 'leven', icon: '🪪', target: 25,
    blurb: { fr: 'La carte d’identité, le formulaire, la signature, l’attestation : les papiers de la commune.', en: 'The identity card, the form, the signature, the certificate: the paperwork at the town hall.' },
    samples: ['identiteitskaart', 'formulier', 'invullen', 'aanvragen', 'aanvraag', 'handtekening', 'adres', 'geboortedatum', 'nationaliteit', 'attest', 'document', 'kopie', 'inschrijven', 'rijbewijs', 'geldig', 'verlopen', 'vernieuwen', 'uittreksel'],
    must: ['nummer', 'dienst'] },
  { id: 'koken', n: 50, nlName: 'Koken', name: { fr: 'Cuisiner, plats flamands', en: 'Cooking, and Flemish dishes' }, track: 'leven', icon: '🍳', target: 30,
    blurb: { fr: 'La recette, la poêle, éplucher, mélanger, et quelques plats flamands.', en: 'The recipe, the pan, peeling, mixing, and a few Flemish dishes.' },
    samples: ['recept', 'pan', 'pot', 'snijden', 'bakken', 'mengen', 'schillen', 'opwarmen', 'fornuis', 'gram', 'kilo', 'liter', 'witloof', 'prei', 'spruitjes', 'stoofvlees', 'waterzooi', 'stoemp', 'mosselen', 'garnalen', 'wafel', 'speculoos', 'mayonaise'],
    must: ['pak', 'trek'] },
  { id: 'overleg', n: 51, nlName: 'Overleggen en beslissen', name: { fr: 'Discuter et décider', en: 'Discussing and deciding' }, track: 'werk', icon: '🧮', target: 25,
    blurb: { fr: 'La proposition, l’accord, l’avantage, le compromis : discuter à plusieurs et trancher.', en: 'The proposal, the agreement, the advantage, the compromise: discussing together and deciding.' },
    samples: ['voorstel', 'voorstellen', 'beslissing', 'akkoord', 'eens', 'argument', 'voordeel', 'nadeel', 'overtuigen', 'compromis', 'besluit', 'conclusie', 'samenvatten', 'vergelijken', 'advies', 'aandacht', 'doel', 'resultaat'],
    must: ['gelijk', 'prima', 'duidelijk', 'regelen'] },
  { id: 'auto', n: 52, nlName: 'Met de auto', name: { fr: 'En voiture', en: 'By car' }, track: 'leven', icon: '🚗', target: 31,
    blurb: { fr: 'Faire le plein, se garer, la bretelle, les travaux, l’amende : rouler en Flandre.', en: 'Filling up, parking, the slip road, the roadworks, the fine: driving in Flanders.' },
    samples: ['tanken', 'benzine', 'diesel', 'tankstation', 'parkeren', 'snelheid', 'flitspaal', 'boete', 'autosnelweg', 'afrit', 'oprit', 'wegenwerken', 'omleiding', 'verkeer', 'pech', 'motor', 'stuur', 'rem', 'remmen', 'inhalen', 'voorrang', 'oost', 'west'],
    must: ['noord', 'zuid', 'veilig', 'baan', 'controle', 'gevaar', 'onderweg', 'band'] },
  { id: 'sport', n: 53, nlName: 'Sport', name: { fr: 'Bouger, jouer, gagner', en: 'Sport and the match' }, track: 'leven', icon: '⚽', target: 25,
    blurb: { fr: 'L’entraînement, la rencontre, le tour de Flandre : jouer, gagner et encourager.', en: 'The workouts, the game, the Tour of Flanders: playing, winning and cheering.' },
    samples: ['fitness', 'training', 'trainen', 'wedstrijd', 'winnen', 'scoren', 'supporter', 'wielrennen', 'koers', 'renner', 'doelpunt', 'scheidsrechter', 'speler', 'club', 'lid', 'tennis', 'turnen'],
    must: ['schieten', 'plezier'] },
  { id: 'klachten', n: 54, nlName: 'Klachten en problemen', name: { fr: 'Réclamations et problèmes', en: 'Complaints and problems' }, track: 'leven', icon: '📣', target: 30,
    blurb: { fr: 'La commande, l’assurance, le cambriolage, le remboursement : dire ce qui ne va pas, et le faire réparer.', en: 'The order, the insurance, the burglary, the refund: saying what went wrong, and getting it put right.' },
    samples: ['klacht', 'klagen', 'defect', 'terugbrengen', 'garantie', 'bestelling', 'levering', 'leveren', 'terugsturen', 'webshop', 'klantendienst', 'schade', 'verzekering', 'diefstal', 'stelen', 'inbraak', 'kwijt', 'aangifte', 'dief'],
    must: ['agent', 'advocaat', 'ongeluk', 'bewijs', 'slachtoffer', 'vreselijk', 'kleren'] },
  { id: 'afval', n: 55, nlName: 'Afval en energie', name: { fr: 'Déchets et énergie', en: 'Waste and energy' }, track: 'leven', icon: '🔋', target: 20,
    blurb: { fr: 'Trier, recycler, la collecte, le gaz et l’électricité : prendre soin de la planète à la maison.', en: 'Sorting, recycling, the collection, gas and electricity: looking after the planet at home.' },
    samples: ['afval', 'vuilniszak', 'vuilbak', 'sorteren', 'recycleren', 'ophaling', 'papier', 'karton', 'plastic', 'blik', 'milieu', 'klimaat', 'energie', 'elektriciteit', 'gas', 'besparen', 'meter'],
    rules: ['men'] },
  { id: 'nieuws', n: 56, nlName: 'Nieuws en media', name: { fr: 'Actualités et médias', en: 'News and media' }, track: 'beide', icon: '📰', target: 30,
    blurb: { fr: 'Le journal, les élections, le gouvernement, les débats : suivre l’actualité en néerlandais.', en: 'The newspaper, the elections, the government, the debates: following the news in Dutch.' },
    samples: ['nieuws', 'krant', 'journaal', 'artikel', 'programma', 'radio', 'reclame', 'internet', 'website', 'app', 'verkiezingen', 'stemmen', 'politiek', 'regering', 'minister', 'koning', 'wet'],
    must: ['oorlog', 'president', 'camera', 'macht'] }
];
module.exports = require('../lib/words').kind({ units: UNITS, file: 'lexicon.a2.js', level: 'A2', head: [
  '/* Lexique A2, unités 35 à 56. Même forme que lexicon.a1c.js.',
  '   Écrit par la fusion du genre words-a2 (tools/content/kinds/words-a2.js) depuis ses lignes prises : une',
  '   correction passe par ses lignes, jamais par ce fichier (CLAUDE.md). Les unités gardent grammar: [] ici ;',
  '   leurs règles et leurs phrases viendront de leurs genres (plans 5b2 et 5b3). */'
] });
```

  Create `src/content/lexicon.a2.js` from the kind itself, so that the file and the kind's `HEADER` cannot differ:
  `node -e "const k=require('./tools/content/kinds/words-a2');require('fs').writeFileSync('src/content/lexicon.a2.js',k.lexicon([]).map(l=>l+'\n').join(''))"`
  (11 lines). In `build.sh`, add `src/content/lexicon.a2.js` right after `src/content/phrases.a1c.js` in `SRC`; in
  `test/smoke.js`'s `files` list, add `'src/content/lexicon.a2.js', ` right after `'src/content/phrases.a1c.js', `. Then
  `sh build.sh` (`built (local only) index.html (1255524 bytes), artifact.html (1254910 bytes)`).

- [ ] **Step 4: Real data.** On a copy of the repo with its real `.cache` (nothing is written there), the drafts folder outside
  the repo: `node tools/content/split.js . /tmp/d/words-a2` prints 22 lines, `woordjes 44`, `gaanworden 36`, … `nieuws 30`, and
  exit 0; `… | awk '{s+=$2} END {print NR, s}'` prints `22 637`; `node tools/content/split.js . /tmp/d/words` prints nothing and
  exits 0.

- [ ] **Step 5: The fixtures, proved with a filled `lexicon.a2.js`** (a check, not a commit). In two scratch copies of the
  commit fill `lexicon.a2.js` by hand (`lexicon([{ u, rows }])` of `kinds/words-a2.js` for `woordjes`: gewoon, precies and
  `gaanworden`: gooien, hangen) and append their four `<unit>:w<i>\t<nl>` lines to `test/data/ids.tsv`. With the three
  `beforeA2(dir);` calls deleted, `fanout.js` fails `le cours relu … [16,…], attendu [14,…]`; with them, only the two open
  lines of Notes fail.

- [ ] **Step 6: The time limit (call 11).** In `test/tools/fanout.js` `const LIMIT = Number(process.env.FANOUT_LIMIT) || 300;`
  becomes `|| 480`, and the comment above it, which says « la limite est 300 s », says 480 s and gives the measures: 241 s and
  281 s after task 1, 290 s after task 2, 276 s and 281 s after task 3, and three runs cut at 300 s under the load of other
  suites; task 7 grows the course the file reads. In `TESTING.md` (the `tools/fanout.js` row, « 300 s ; `FANOUT_LIMIT=<s>` la
  change ») and `docs/agents/plan-runs/run-notes.md` (« is its time limit (300 s) ») the figure becomes 480 s.
  `grep -rn "300 s" test/hooks.js TESTING.md docs/agents` then shows no fanout limit left; `test/hooks.js` pins none of them
  (it runs the file under `FANOUT_LIMIT=0.001`).

- [ ] **Step 7: Verify, then commit.** Run alone, in the background, into a file (`run-notes.md`): `node test/tools/fanout.js .`
  Expected: `823 contrôles, KIT CONFORME`, with the lines `  words          22 unités, 605 slots ; chaque règle, Merge de bout en bout,
  relancée, second Split` and `  words-a2       22 unités, 637 slots ; Split sur le cours d'avant, Merge de bout en bout,
  relancée, fixtures vidées`, `exit 0` within 480 s (it has measured 234 s, and 281 s beside other suites: run it alone). Then
  `node test/smoke.js .` (`ALL CHECKS PASSED`), and `sh build.sh` leaves `git status` with only this task's files. Commit:
  `git add tools/content/lib/words.js tools/content/kinds/words.js tools/content/kinds/words-a2.js src/content/lexicon.a2.js build.sh test/smoke.js test/tools/fanout.js TESTING.md docs/agents/plan-runs/run-notes.md index.html artifact.html`
  `git commit -m "refactor(content): the words kind becomes a factory; A2's 22 units in the kind words-a2, and an empty lexicon.a2.js; fanout's time limit is 480 s (#{T-a2-words})"`

Done when: `node test/tools/fanout.js .` prints `823 contrôles, KIT CONFORME` within 480 s; `md5sum src/content/lexicon.a1c.js` is
`cf8ad7f9a5b8fe5df91a95379fd58286`; Split of `words-a2` on the real course prints 22 batches and 637 rows, Split of `words`
nothing; `node test/smoke.js .` prints `ALL CHECKS PASSED`; one commit, with the built `index.html` and `artifact.html`.


### Task 2: The lemma check

Class: mechanical
Ticket: {T-a2-words}
Promises: none
Why: D45 (« one unit per lemma »), the header's Review Focus 1 and calls 12, 13 and 21. A drafted inflection of a word the
course teaches (« grote » beside `groot`), a noun in one A2 batch and its plural in another, the same word in two
rows, and one English sense in two rows each teach a thing twice; a comma between two senses teaches them as one. Task 1's factory makes each check one change for both
kinds. The lemma check is **asymmetric on purpose**: a row's lemmas (its bare form, and the X of every « plural of X »
or « inflection of X » gloss the extract gives that bare form, for a part of speech that agrees with the row's `pos`) are
read against the course's words *as written*, never against the course's own lemmas. So the samples `enkel`, `elk` and
`mens` pass the lemma check although the course teaches `enkele`, `elke` and `de mensen` (D43 chose them), and a
compound passes it (« de klantendienst » beside `de klant`: reading the evidence lemma would refuse it, reading form-of
glosses does not).
An open place is held, read or not, to every fixed word of the kind's units and to its lemma, as to the course: a
fixed word never changes, so an open row that took one would, once read, refuse its fixed row for good (call 12).

Files:
- Modify: `tools/content/lib/words.js` (`tools()` gains `wordOf`; new `FORM_OF`, `lemmasOf`, `LEMMA_SENSE`,
  `fixedLemmas`, `shared`, `siblings` after `agrees`; `check`: the lemma block after the `sample` line, the fixed-word
  block after it, one sense block after the course's; `write`: the lemma lines before the `twice` throw, which now
  throws both)
- Modify: `tools/content/lib/kit.js` (`checkRow` passes its `file` to `kind.check` as a fourth argument)
- Test: `test/tools/fanout.js`: a new block « la garde du lemme » right after the « le genre words-a2 » block, before
  « le genre grammar »; and three cases of « le genre words », with that block's senses file (below)

Interfaces:
- Consumes: `T.senses()` (the extract as `{ map }` or `{ error }`), `agrees(want, got)`, `T.others` (the course outside the
  kind's own units), `ctx.kindDir` and `ctx.batchDir` (the drafts folder and the row's batch, set by `kit.readBatch`;
  absent on a direct call and in Merge's `write`), `file` (the fourth argument of `check`: `'draft.json'`,
  `'retry.json'` or `'change.json'`, the file `checkRow` read the row from), `G.sameMeaning`, `G.sameSense`.
- Produces: `check(row, input, ctx, file)`. `lemmasOf(row, T)` → `{ bare, set }` (`bare` = `U.norm(U.bare(row.nl))`;
  `set` holds `bare` and every X, normalised); `shared(a, b)` → the lemma two rows share, or `null` (also `null` when
  both write the same bare form); `fixedLemmas(w, T)` → `{ bare, set }` of a fixed word `w`: the union of
  `lemmasOf({ nl: w, pos: p }, T)` over the `pos` p of each of the extract's entries of `U.bare(w)` that has at least one
  gloss of its own (a gloss without « plural of » or « inflection of »: `LEMMA_SENSE`), or of `lemmasOf({ nl: w, pos: 'other' }, T)` when none has
  one or with no extract; `unread(ctx, id, file)` → `true` unless the row's reader has read it: `false`
  only for a `draft.json` row whose id has an entry, whatever its verdict, in `<ctx.batchDir>/review.json`, or a
  `retry.json` row whose id has one in `retry-review.json` (a reader file that does not parse counts as no entry;
  `true` with no `file` or no `ctx.batchDir`, and for `change.json`); `siblings(ctx, id)` → `Map id → row` of every
  id other than `id` in a `draft.json` of a batch folder of `ctx.kindDir`, folders in name order, the row's own batch
  included, each id mapped to the row Merge would take today, as `kit.settle` reads the batch's files (the first
  entry of an id in each file counts): the `draft.json` row if `review.json` keeps it; the `retry.json` row if
  `retry-review.json` keeps it; for a ruling `keep`, the `retry.json` row, else the draft; for a ruling `drop`, none;
  for a ruling `change`, the `change.json` row, confirmed or not, or none; with no ruling, the `retry.json` row if
  there is one; none if its `review.json` verdict is `dispute: …`; the `draft.json` row otherwise (a verdict
  `for maintainer: …` included). The sibling lines below are checked only when `unread(ctx, row.id, file)`; the
  course lines and the fixed-word lines always. Check lines, exactly:
  - the course: `« <nl> » is a form of « <X> », which <item id> « <nl of the item> » already teaches: one unit per lemma`
  - an open row (`!input.sample`), against each fixed word `w` of each unit of `UNITS`, in `UNITS` order (`fixed(u)`),
    with `f = fixedLemmas(w, T)`: when `f.bare` is the row's bare form, `« <nl> » is « <w> », a fixed word of unit <id>: an open place never takes a fixed word, so choose another word`;
    else, when `shared(lemmasOf(row, T), f)` gives X, `« <nl> » shares the lemma « <X> » with « <w> », a fixed word of unit <id>: an open place never takes the lemma of a fixed word, so choose another word`
  - a sibling row, this row the form: `« <nl> » is a form of « <X> », which row <id> (« <its nl> ») already teaches: one unit per lemma`
  - a sibling row, this row the lemma: `« <nl> » is the lemma of « <its nl> », which row <id> already teaches: one unit per lemma`
  - the same bare word in **any other row** of the folder, its own batch included (`siblings` drops the row's own id, so a
    row is never compared with itself; Merge's `twice` stays as the belt): `« <nl> » is already written by row <id>: one word, one slot`
  - a comma outside parentheses in `fr` or in `en` (call 21; the app splits senses on « / » only): `fr holds a comma between two senses: the app splits senses on « / » only, so write « / » (a comma inside parentheses is fine)`, and the same line with `en`
  - the same English sense in any sibling row, as the course's line does (`G.sameMeaning` and not `G.sameSense`; a sibling
    without a string `fr` and `en` is skipped): `en shares a sense with row <id> « <its nl> » (<its en>), which shares no French sense and no Dutch: give one of them another English, or the French they share`
  - Merge (`write`), nothing written, `merge.js` prints it as `fail words-a2 -: <this>`: `<id> « <nl> » and <id> « <nl> »
    share the lemma « <X> »` and `<id> « <nl> » is a form of « <X> », which <item id> « <nl> » already teaches`, every pair
    and every form joined by `; `, then `: one unit per lemma`; after the existing `…: one word, one slot` text when both occur.

Notes:
- **Guards a `words-a2` row can trip, and who refuses it** (from `test/content.js`, `lang.js`, `dehet.js`, `smoke.js`,
  `test/lib/*.js`). Orthography, `content.js` §1: Check's `bad` line (`T.S.known`). Article, `dehet.js` §1: the noun branch
  (`T.dehet.get`; task 3 adds `VERIFIED`). One Dutch per item and the ids, `content.js` §5: `T.itemOf`, Merge's `pinned`.
  English, `content.js` §6: a verb's `to`, a noun without article, fr/en digits (`sig`), one sense against the course
  (`T.others`, `G.sameMeaning`/`G.sameSense`) and, new here, against the other rows. `hasU`/`uTag`: no fixed word has `u`
  or `uw` (counted with `hasU` on the 576), so only an open place could. **Lemma: no suite guard exists** (`grep -i lemm`
  over those files finds nothing): this check stands for D45 alone. `lang.js` 6d.4 (a word the prose writes bare): task 3.
- **Part of speech decides.** A verb is not a noun's plural: `pakken` typed `verb` beside `het pak` passes, typed `noun`
  it is refused. The eight pairs, and why the drafters must type the second `verb`, are call 15 and task 6's Format. The
  check reads `plural|inflection` only: `comparative degree of` and the like are not lemma links (four fixed words,
  `best`, `meest`, `vroeger`, `laatst`, would be refused otherwise).
- **What a pair means.** « de bal » and « de ballen », both unread, refuse each other in both batches; the drafter who
  comes second fixes it. Rows of the same batch count for the lemma, the sense and the same word alike (Merge's `twice`
  is the belt). A row is held to the rows Merge would take today, so a row a ruling dropped, or one its reader
  disputed and no retry replaced, blocks no one.
- **Why a read row is not checked against the others.** The kind's batch controller runs Check after its drafter and
  again after its second drafter (`batch-controller.md`), and Merge runs it on every batch. If every row were held to
  every other, a row reopened under the set-up's bullet would stay red after its redraft: its old draft row still
  holds the word (`kit.settle` takes the retry, but a reader file is an audit and stays), or the row it clashed with,
  read and kept, refuses the redraft forever if both are checked. A read row has passed the check that counted when it
  was drafted; only a row still in its drafter's hands is asked to give way. The reader file is read as written: a
  file that does not parse counts as unread (the row is checked), a file the kit's own Check would refuse in any case.
- **Merge's own refusal** is the belt for rows Check no longer sees: two rows read before either saw the other (a file
  read while another batch was writing it, a hand edit), and a course that moved since Split (`T.others` is the
  course of the moment, so the course lines still apply). `merge.js` runs Check on every batch first, then `write`
  refuses a word or a lemma two taken rows share. An English sense two read rows share passes both: `test/content.js`
  §6 refuses it at task 7's Step 3. The test calls `write` directly, as the « one word, one slot » test does.
- **An open place never takes a fixed word, nor its lemma.** The fixed words are the maintainer's (D43) and no row
  changes them, so « one word, one slot » cannot settle an open row against a fixed one: an open row that took a fixed
  word would, once read, refuse its fixed row in every Check after (`afval:s18` « tanken », read, then `auto:s00`
  drafted: `fail draft.json auto:s00: « tanken » is already written by row afval:s18: one word, one slot`). So an open
  row is held to every fixed word of every unit of the kind, read or not, drafted or not, as to the course. A fixed
  word's lemmas come from its entries with a sense of their own: `mosselen` (only « plural of mossel ») holds « de
  mossel »; `stemmen` (the verb « to vote », and « plural of stem ») leaves « de stem » free, and `zakken` « de zak ».
  What it gets wrong, knowingly: « de rede » is refused through `reden`, one of whose noun entries is « plural of
  rede » (the line asks for another word: one redraft); a fixed row drafted under a part of speech that has no sense
  of its own (`zakken` as the noun « de zakken ») leaves its singular to an open place, where the sibling lemma lines
  and Merge still refuse the pair. An unread open row that repeats the fixed word of a drafted batch gets the sibling
  « one word, one slot » line too: both stand. The factory makes it one change for `words` and `words-a2`; two of 4a's
  cases wrote a fixed word in an open place (below).
- **The kit's old cases, in « le genre words ».** `Merge refuse deux slots qui écrivent le même mot` ran `merge.js`
  over two batches that both wrote « toch », each drafted and read. `toch` is a fixed word of `hoeveel`, so both rows
  now write `evengoed` (`evidence: 'wiktionary:evengoed'`, `fr` and `en` unchanged; the case's senses file gains
  `'evengoed\tadv\t\tall the same | anyway | still'` before `toch`'s line), and so do its expected lines, the `K.write`
  case after it and its `ids.tsv` line `vragen:w1\tevengoed`. Check passed the two read rows, and passes them still,
  so the case keeps 4a's expected line, with « evengoed ». It gains one Check of `wonen` while its reader has not read
  it, which refuses `wonen:s10` naming `vragen:s10`. The case after it (`relancée, Merge ne prend pas ses propres mots
  fondus…`, two rows « who » in two batches, both read) keeps 4a's expected lines too; with `wonen`'s `review.json`
  set aside, Check of `wonen` names the pair. In `Merge refuse un autre mot sous un id épinglé`, `wonen:s10` wrote
  `de stoel`, a fixed word of `wonen` that Check now refuses before Merge reaches the pin: it writes `de kruk` (`le
  tabouret`, `stool`, `evidence: 'wiktionary:kruk'`), in its row and its expected line, and the senses file's `stoel`
  line becomes `'kruk\tnoun\tde\tstool'`.
- **The pair « de mens » / « de mensen » cannot be drafted** (`de mensen` is an item of the course, refused first); the test
  uses « de bal » / « de ballen » (`ballen`: noun « plural of bal », and a verb).
- **Cost.** Each `ctx` makes `tools()` read and unzip OpenTaal (94,000 forms): the block builds one context per drafts
  folder (`ctxFor`), 17 s of a loaded machine before, 2 s after. The time limit is task 1's.
- **The proof.** Copy `$T/proofs/K4-comma-twice`: commit `011d647` over task 1's `6f00f06` over base
  `d9f1e74` (`git archive` of `17b7ad0`; junction to the main checkout's `.cache`). The tests, edited in the commit as the steps
  say, are the patch's (cases I wrote from the table, not typed from this brief). **Red** (call 21 and the same-batch word, on
  the K3 tree of this task, in `mini-fanout.js`: the preamble, « le genre words », « le genre words-a2 » and this block, 38 s):
  2 `FAIL`: `FAIL: une virgule hors parenthèse entre deux sens est refusée, en fr comme en en ; « / » et une virgule entre parenthèses passent : [[],[],[],[]], attendu [["fr holds a comma between two senses: …"],["en holds a comma …"],[],[]]`
  and `FAIL: le mot d'un autre lot ou du même lot est refusé, avec la ligne qui l'écrit ; un mot libre passe ; le retry remplace le brouillon ; une ligne ne se compare pas à elle-même : [["« de bal » is already written by row a:s00: one word, one slot"],[],["« de dag » … row b:s00 …"],[],[]], attendu [[… a:s00 …],[… a:s00 …],[… b:s00 …],[],[]]`. K3's red (5 `FAIL`: the merge.js cases, `le mot d'un autre lot…`,
  `un sens anglais déjà écrit…`; and for the lemma cases 9 `FAIL`, then `CRASH … test/data/ids.tsv pins geld:w0 to « de bal », and Merge writes « enkel » there`) stands; the cases that must *pass*
  (`enkel`, `elk`, `mens`, the compound) pass on the old code too. **Green**: the same harness, `87 contrôles, KIT CONFORME`
  (86 before this change), so the writer's full run printed `841 contrôles` (840 + 1), and after task 3 `860` (below); the replay's, with the cases added since, `846` and `866` (Step 3). **Real data**: Step 4, its counts unchanged by calls 12 and 21
  (the script's rows hold neither a comma nor a repeated word).

- [ ] **Step 1: The tests, first (red).** In `test/tools/fanout.js`, after the line printing `  words-a2       ` and its
      closing `  }`, before `/* ==================================================== le genre grammar */`, add the
      block; and edit the three cases of « le genre words » named in Notes, with their senses file. Run `node
      test/tools/fanout.js .` (background, into a file): every case of the new block that tests new code fails, and so
      do the two new Checks of « le genre words » (its new words, `evengoed` and `de kruk`, pass on the old code too);
      `b`, `c` and `l` pass and nothing crashes (case l writes at `woordjes` and `dingen`, where no pin conflicts).
      Cases n, o, p and q are each one `same` over the list of their results, so each fails on the old code.
      **The proof.**'s `FAIL` lines ran on the K3 tree and are a guide only; their number follows how the block is
      written. The block writes its own small senses file under the real pin (`bal`, `ballen` noun and verb, `elk`,
      `elke`, `enkel`, `enkele`, `groot`, `grote`, `klant`, `mens`, `mensen`, `mossel`, `mosselen`, `stem`, `stemmen`
      noun and verb, `tanken`, with `plural of` / `inflection of` glosses as the extract writes them; case q's six lines are
      `'mossel\tnoun\tde\tmussel'`, `'mosselen\tnoun\t\tplural of mossel'`, `'stem\tnoun\tde\tvoice | vote'`,
      `'stemmen\tnoun\t\tplural of stem'`, `'stemmen\tverb\t\tto vote'`, `'tanken\tverb\t\tto refuel'`), on a copy
      of the repo whose course is the real one with `lexicon.a2.js` blanked (`beforeA2`), and builds one context per
      drafts folder. Helpers: `WORD(nl, pos, art, lemma)` (a row with `fr` « le <nl> », `en` « <nl> (en) », `evidence:
      'wiktionary:<lemma>'`), `ctxFor(kindDir)`, `atL(id, row, kindDir, re)` (Check of one row as an open place, the
      lines `re` matches, by default those holding « one unit per lemma »), `atR(id, row, b, file)` (Check of one row
      in the folder `read-rows`, with `ctx.batchDir` the folder of batch `b` when `b` is given and `file` as `check`'s
      fourth argument; the lines holding « one word, one slot »). Batches are written with `put`, `fs.mkdirSync` first;
      a reader file is `[{ id, verdict }]`, `rulings.json` `[{ id, ruling, confirmed }]`. The cases, each with its
      expected value, in the table's order:

  | # | Input | Expected |
  |---|---|---|
  | a | `grote` (adj, lemma `groot`) at `geld:s24`, no `kindDir` | the course line, naming `GROOT.id` |
  | b | `enkel` (adj), `elk` (other), `de mens` (noun) | `[]` each: the check reads the course as written |
  | c | `de klantendienst` (lemma `klant`) | `[]` |
  | d | `kit.split` of `geld:s24, koken:s25, koken:s26`; drafts `de bal`, `de ballen`, `grote`, `geld`'s `review.json` keeping its row, `koken`'s not yet written; Check of `geld:s24` | the « is the lemma of » line |
  | e | `kit.check` of batch `koken` (no `review.json` yet); then `koken`'s `review.json` written, keeping both rows, `kit.check` of `koken` again | the two `fail draft.json` lines (`de ballen` a form of `bal`, `grote` a form of `groot`); then the `grote` line alone (a read row is held to the course only) |
  | f | a folder `sibling-rows`: batch a (`a:s00 de bal`, `a:s01 de ballen`), b (`b:s00 de bal`, its `retry.json` row `de dag`); Check of `a:s01` | the form line naming `a:s00` |
  | g | the same folder; `c:s00 de ballen` | one lemma line (`b:s00`'s draft is replaced by its retry); `c:s00 de bal` → one line, and the verb `ballen` → `[]` |
  | h | the same folder, « one word, one slot » lines only: `c:s00 de bal` / `a:s02 de bal` (same batch) / `c:s00 de dag` (the retry) / `c:s00 de hond` / `a:s00 de bal` (the row itself) | `[« de bal » … row a:s00 …]`, the same line, `[« de dag » … row b:s00 …]`, `[]`, `[]` |
  | i | add batch `e` (`e:s00 de hond`, `fr` chien, `en` zorp); Check of `f:s00 de teef` (fr chienne, en zorp), of `e:s01` the same, of `f:s00` with fr `chien / chienne`, and with en `zork` | the sense line, the sense line, `[]`, `[]` |
  | n | a folder `read-rows`: batch p (`p:s00 de bal`, its `review.json` keeping it), q (`q:s00 de bal`, no `review.json`); with `atR`: `q:s00` from `draft.json` / `p:s00` from `draft.json` / `p:s00` from `change.json` / `p:s00` with no `b` and no file | `[« de bal » … row p:s00 …]`, `[]`, `[« de bal » … row q:s00 …]`, the same |
  | o | q's `review.json` disputes `q:s00`: `q:s00` from `draft.json` / `x:s00 de bal` (a row of no batch: no `b`, no file); then q's `retry.json` writes `q:s00 de bal`: `q:s00` from `retry.json` / `x:s00 de bal`; then it writes `de kwast`: `q:s00 de kwast` from `retry.json` / `x:s00 de bal` | `[]` (a disputed row with no retry holds no word), `[… row p:s00 …]`; `[… row p:s00 …]`, `[… row p:s00 …, … row q:s00 …]` (folders in name order); `[]`, `[… row p:s00 …]` |
  | p | batch r: `r:s00 de dag`, disputed, its `retry.json` row `de dag`, disputed in `retry-review.json`; `x:s00 de dag` with r's `rulings.json` ruling `r:s00` `drop` / `keep` / `change`, unconfirmed, with r's `change.json` row `de dag` / the same with `de vos` | `[]`, `[« de dag » … row r:s00 …]`, the same, `[]` |
  | q | the lines holding « fixed word », no `kindDir`: with `atL`, `afval:s18` `tanken` (verb) / `afval:s18` `de mossel` / `lichaam:s20` `de stem`; then `auto:s00` `tanken` through the kind's `check` itself, with `ctxFor()` and `input.sample` `tanken` (its fixed place; `atL` sets `sample` null) | `[« tanken » is « tanken », a fixed word of unit auto: …]`, `[« de mossel » shares the lemma « mossel » with « mosselen », a fixed word of unit koken: …]`, `[]` (`stemmen`'s own sense is the verb), `[]`; each line in full, as Interfaces writes it |
  | j | `write` of three taken rows (`de bal`, `de ballen`, `grote`) | throws `geld:s24 « de bal » and koken:s25 « de ballen » share the lemma « bal »; koken:s26 « grote » is a form of « groot », which <GROOT.id> « groot » already teaches: one unit per lemma`; `lexicon.a2.js` and `ids.tsv` unchanged |
  | k | `write` of `de bal` twice and `de ballen` | the `one word, one slot` text, then the two lemma pairs, joined by `; ` |
  | l | `write` of `enkel`, `elk` (unit `woordjes`) and `de mens` (unit `dingen`) | `['ok lexicon.a2.js 3 words in 2 units', 'ok ids.tsv 3 added']` |
  | m | `de mens` with `fr` `l’homme, la personne`; with `en` `human, person`; with `fr`/`en` `l’homme / la personne`, `human / person`; with `l’homme (au sens large, ici)`, `human (broadly, here)` (no `kindDir`; the lines holding « holds a comma ») | the `fr` line of Interfaces, the `en` line, `[]`, `[]` |

  « Le genre words », in the loop over `vragen` and `wonen` before `Merge refuse deux slots qui écrivent le même mot`:
  for `wonen` only, between writing its `draft.json` and its `review.json`, `check.js` of that batch gives code 1 and,
  among its lines, those holding « one word, one slot » are exactly
  `['fail draft.json wonen:s10: « evengoed » is already written by row vragen:s10: one word, one slot']` (`vragen` is
  drafted and read by then, `wonen` drafted only). The loop's `check.js` after each `review.json` keeps its code 0, and
  the `merge.js` case after the loop keeps 4a's expected value. In the case
  `relancée, Merge ne prend pas ses propres mots fondus…` (`wonen:s00` writing « who »), the `merge.js` case keeps 4a's
  expected value; after it, while that draft still holds « who », rename `wonen`'s `review.json` to `review.json.old`:
  `check.js` of `wonen` gives code 1 and, among its lines, those holding « shares a sense with row » are exactly
  `['fail draft.json wonen:s00: en shares a sense with row vragen:s00 « wie » (who), which shares no French sense and no Dutch: give one of them another English, or the French they share']`;
  rename it back, then restore the draft and `LEX` as 4a's case does. The case's comment gains one sentence: without
  its reader, the row is unread, and Check holds it to the other rows.

- [ ] **Step 2: The check and Merge.** In `tools/content/lib/words.js` (comments in French, as the file's). Pinned, and
  the rest follows from Interfaces:
  0. `check`, after the line that reads `const bare = U.bare(row.nl), key = U.norm(bare);` and before the apostrophe comment (so that task 3's
     spelling change does not touch its neighbours): `['fr', 'en'].forEach(f => …)` pushes the comma line when `row[f]` without its
     parentheses (`replace(/\([^)]*\)/g, '')`) holds a `,`.
  1. `wordOf`: a `Map` of the course's words outside `UNITS` by `keyOf` (bare, normalised), the first item wins; in `tools()`.
  2. `FORM_OF = /\b(?:plural|inflection) of ([^\s:,;|()]+)/g`; `lemmasOf` reads the extract's entries of the bare form whose
     `pos` `agrees` with the row's, every gloss joined by ` | `; with no extract (`E.error`) the set is the bare form alone.
  3. `shared(a, b)`: `null` when `a.bare === b.bare`, else the first of `a.set` that `b.set` holds.
  4. `check(row, input, ctx, file)`, after the `sample` line: for each lemma X of the row other than its own bare form,
     a course word of that bare form gives the course line. Then
     `const sib = ctx.kindDir && unread(ctx, row.id, file) ? siblings(ctx, row.id) : new Map()`; for each sibling the
     lemma lines (`shared`) and the `one word, one slot` line when `lemmasOf(o).bare === mine.bare` (no test on the batches: `siblings`
     leaves the row's own id out). After the course's sense block (it needs `item`): for each sibling the sense line.
  5. `write`: `lem` = the taken rows with their lemmas; for each taken row in order, its course forms first, then its pairs with the rows after it (`lem.slice(i + 1)`), so that the table's case j reads the pair, then the form; throw
     `[twice…: one word, one slot, forms…: one unit per lemma]` joined by `; ` when either exists, before anything is written.
  6. `unread` and `siblings` read each file with one helper that returns `[]` for a file absent or that does not parse
     (the kit's own Check refuses such a file in any case). `unread` reads the reader file from disk: `checkRow` checks
     a batch's `draft.json` before `readBatch` reads its `review.json`. `siblings` takes `fs.readdirSync(ctx.kindDir)`'s
     folders sorted by name, so its lines come in one order on every machine.
  7. In `tools/content/lib/kit.js`, `checkRow`: `reasons = kind.check(row, input, ctx, file);`, the one change; every
     other kind's `check` ignores the argument.
  8. `LEMMA_SENSE = g => !/\b(?:plural|inflection) of /.test(g)` and `fixedLemmas` after `lemmasOf`; in `check`, after
     item 4's sibling lemma loop and before the comment `/* La preuve : … */`, with a French comment of its own: when
     `!input.sample`, for each unit of `UNITS` and each `w` of `fixed(u)`, with `f = fixedLemmas(w, T)`, the
     first fixed-word line when `f.bare === mine.bare`, else the second when `shared(mine, f)` is not `null`: at most
     one line for each `w`.

- [ ] **Step 3: Green.** The harness of **The proof.** (optional, to iterate fast: a trimmed copy of `test/tools/fanout.js`
  outside the repo, with its preamble, « le genre words », « le genre words-a2 » and this block; `mini-fanout.js` is the
  writer's and is not in the repo), then once, at the end of this task, `node test/tools/fanout.js .` (background,
  into a file; run it alone, it has measured 267 s to 281 s). Expected `846 contrôles, KIT CONFORME` (task 3 then makes it `866`), within 480 s. (The count is `823` plus the checks the cases of this task make, which depends on how the table's cases are written: the replay's first block made 16 and the cases added to the table since 7, then task 3's 20. The writer's proof, made before those, printed 841 and 860. Read the pass as `KIT CONFORME` and no `FAIL`; if your count differs, the plan's later counts differ by the same amount.) No `src/` file changes: no `sh build.sh`.

- [ ] **Step 4: Real data (D19).** With the repo's real `.cache` (only read): write the script below to
  `<WS>/tmp/real-words-a2.js` (outside the repo; it is never committed), make a scratch workspace `<WS>/tmp/real-a2` (never
  the run's own `drafts/`), and run `node "<WS>/tmp/real-words-a2.js" . "<WS>/tmp/real-a2"` from the run's worktree. It Splits words-a2 (22 batches, 637 rows), writes a draft row for each of the 576
  fixed words with its real part of speech (a noun, with its article, when the gender table knows it; else the first the extract
  gives; `VERBS` and `NOUNS` override), a distinct placeholder (`zzqxaa`, `zzqxab`, …) for each of the 61 open places, `fr`
  and `en` `x`, and runs Check on the 22 batches, counting the refusals by cause. Run
  `VERBS=pakken,delen,trekken,schatten,regelen,aanvragen,voorstellen,remmen NOUNS=verhuurder,mutualiteit,interimkantoor,proefperiode,fitness,webshop,kleren,klantendienst,wegenwerken,stoemp,speculoos node "<WS>/tmp/real-words-a2.js" . "<WS>/tmp/real-a2"`:
  `fixed words 576`, no `LEMMA` line, no `already written` and no `shares a sense` line (the lemma check refuses none of the
  576, `enkel`, `elk` and `mens` included), and the script's own `95 a verb's en (placeholder)`, `61 an open place (zzqx)`, `2`
  « is not Dutch… » (`stoemp`, `speculoos`) and `11` « is not in test/data/dehet.tsv » (the eleven nouns), which task 3
  removes. Without `VERBS` the same command prints `16 LEMMA` lines, the eight pairs, each side refused by the other. The
  script's rows share one `en` and `fr`, so it cannot show the sense check: the table's case i does.

  ```js
  // node <this file> <repo> <ws>  : the 576 fixed words of words-a2 as draft rows, Check on the 22 batches, the refusals counted by kind.
  // Written to <WS>/tmp, never into the repo; tasks 2 and 3 run it. Env: VERBS=a,b  words typed verb; NOUNS=a,b  words typed noun (art de, het for interimkantoor); EVID=word=lemma|course,...
  const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
  const [W, WS] = [path.resolve(process.argv[2]), path.resolve(process.argv[3])], KD = path.join(WS, 'drafts', 'words-a2');
  const tool = (s, a) => spawnSync(process.execPath, [path.join(W, 'tools/content', s)].concat(a), { encoding: 'utf8' }).stdout.split(/\r?\n/).filter(Boolean);
  const E = require(path.join(W, 'tools/content/kaikki')).senses(W), DH = require(path.join(W, 'test/lib/dehet')).load(W);
  const K = require(path.join(W, 'tools/content/kinds/words-a2'));
  const env = n => new Set((process.env[n] || '').split(',').filter(Boolean)), VERBS = env('VERBS'), NOUNS = env('NOUNS');
  const EVID = new Map((process.env.EVID || '').split(',').filter(Boolean).map(x => x.split('=')));
  const KIT = ['noun', 'name', 'verb', 'adj', 'adv', 'pron', 'prep', 'conj', 'num'];
  console.log('split', tool('split.js', [W, KD]).join(' | ').slice(0, 60) + ' ...');
  let n = 0, free = 0;
  const zz = k => 'zzqx' + String.fromCharCode(97 + Math.floor(k / 26), 97 + (k % 26)); // one distinct placeholder per open place (a word written twice is refused)
  K.UNITS.forEach(u => {
    const draft = JSON.parse(fs.readFileSync(path.join(KD, u.id, 'input.json'), 'utf8')).map(r => {
      const w = r.sample, es = E.get(w) || [];
      const noun = NOUNS.has(w) || (!VERBS.has(w) && es.some(e => e.pos === 'noun') && DH.has(w));
      const pos = VERBS.has(w) ? 'verb' : noun ? 'noun' : es.length && KIT.indexOf(es[0].pos) >= 0 ? es[0].pos : 'other';
      const art = noun ? (DH.get(w) === 'het' || w === 'interimkantoor' ? 'het' : 'de') : null;
      const ev = EVID.has(w) ? EVID.get(w) : es.length ? w : 'course';
      return w ? { id: r.id, stamp: r.stamp, nl: art ? art + ' ' + w : w, fr: 'x', en: 'x', art, pos, evidence: ev === 'course' ? ev : 'wiktionary:' + ev }
        : { id: r.id, stamp: r.stamp, nl: zz(free++), fr: 'x', en: 'x', art: null, pos: 'other', evidence: 'course' };   // an open place
    });
    n += draft.filter(d => !/^zzqx/.test(d.nl)).length;
    fs.writeFileSync(path.join(KD, u.id, 'draft.json'), JSON.stringify(draft));
  });
  const count = {};
  K.UNITS.forEach(u => tool('check.js', [path.join(KD, u.id)]).filter(l => /^fail /.test(l)).forEach(l => {
    const why = (/^fail draft\.json \S+: (.*)$/.exec(l) || [])[1] || l, open = /« zzqx[a-z]{2} »/.test(why);
    const k = /one unit per lemma/.test(why) ? 'LEMMA' : open ? 'an open place (zzqx)' : /^a verb's en/.test(why) ? 'a verb\'s en (placeholder)' : why.replace(/« [^»]* »/g, '« … »').slice(0, 70);
    (count[k] = count[k] || []).push(open ? '' : l);
  }));
  console.log('fixed words', n);
  Object.keys(count).sort().forEach(k => console.log(String(count[k].length).padStart(4), k));
  (count.LEMMA || []).forEach(l => console.log('  ' + l));
  ```

- [ ] **Step 5: Commit.** `git add tools/content/lib/words.js tools/content/lib/kit.js test/tools/fanout.js` and
  `git commit -m "feat(content): the words Check teaches a lemma once, and refuses a word or an English sense that another row already holds, and a comma between two senses (#{T-a2-words})"`

Done when: `node test/tools/fanout.js .` prints `846 contrôles, KIT CONFORME` within 480 s; Step 4 prints no `LEMMA`
line with `VERBS` set and 16 without; one commit, `tools/content/lib/words.js`, `tools/content/lib/kit.js` and
`test/tools/fanout.js` only.


### Task 3: Eleven nouns the gender table lacks, two Flemish dishes, and the prose's bare words

Class: mechanical
Ticket: {T-a2-words}
Promises: none
Why: D45, and the header's calls 5, 6, 14 and 18. Run on the real course and the real extract, today's Check refuses eleven
fixed words of the A2 units, all nouns that `test/data/dehet.tsv` lacks (so `test/dehet.js` would refuse them after
Merge); two of them, the Flemish dishes `stoemp` and `speculoos`, OpenTaal lacks too (so `test/content.js` would refuse
them as well). `VERIFIED`, the list of nouns checked by hand, moves from `test/dehet.js` to `test/lib/dehet.js` so that the
words Check reads the same list, and gains the eleven. Unit 50 (`koken`) assumes its two dishes with a reason (`flemish`
in `UNITS`): Check accepts those forms in that unit only, and Merge appends their lines to `test/data/flemish.tsv` when a
taken row uses them. They are words to teach, not Flemish forms of another word (D45's « through `flemish` » is for
those). Last, Check refuses an **open** word that the course's prose already writes bare in French and in English (call
14): `test/lang.js` 6d.4 reads every Dutch word of the course, so a word added to it turns that prose red at Merge. And Check refuses a row whose `fr` holds a parenthesis while the French
without it looks like the Dutch (call 18): `test/lang.js` 2b would read the word as transparent, and a `lang.js` run of nearly two hours finds it.

Files:
- Modify: `test/lib/dehet.js` (`VERIFIED`, exported beside `load`), `test/dehet.js` (reads it from there),
  `tools/content/lib/words.js` (`hand`, `has`, `FLEMISH`, `bareOf`; `check`'s spelling and article lines and a new bare
  block; `write`'s `fnew` and last lines), `tools/content/kinds/words-a2.js` (unit `koken`'s `flemish`)
- Test: `test/tools/fanout.js` (a new block « les noms vérifiés à la main et les deux plats » right after task 2's block;
  task 2's cases are not changed)

Interfaces:
- Consumes: `spelling.stem`, `T.S.known`, `T.dehet`, `input.unit`, `input.sample`, `ctx.repo`, and from `test/lib`:
  `tree.visitCourse`, `dutch.dutchWords`/`courseWords`, `quoted.QUOTED_FIELDS`/`HTML_FIELDS`/`names`/`bareDutch`.
- Produces: `require('test/lib/dehet').VERIFIED`: `{ <word, lower case>: [<'de' | 'het'>, <French reason>] }`, 16 entries (the
  five of `test/dehet.js` and the eleven below). A `UNITS` entry may carry `flemish: { <form>: <French reason, one line, no
  tab> }`, each form a fixed word of that unit. Check lines, exactly:
  - `« <art> <word> »: test/lib/dehet.js VERIFIED says « <art> » (<reason>)` for an article `VERIFIED` contradicts;
  - `« <w> » is written bare in French and in English by the course's prose (<where>): test/lang.js 6d.4 would fail once the word is in the course; choose another word`,
    for each word `w` of an **open** place's `nl` (`input.sample` null; numbers excluded) that the course does not hold yet
    (`dutchWords`) and that some prose field writes bare in both languages (`bareDutch`, `SHARED_OK` excused); `<where>` is the
    first field's path. A fixed word (a sample, a must word, a rule word) is never refused by it;
  - a form of its unit's `flemish` counts as known spelling in that unit only;
  - `fr has a parenthesis, but « <fr without it> » without it still reads as the Dutch (more than 0.62 alike): test/lang.js 2b would fail once the word is in the course; write fr with no parenthesis, or choose another word`, for any row (fixed or open) whose `fr` holds « ( » and for which `U.ratio(U.bare(nl), U.bareFr(<fr minus its parentheses>)) > 0.62`, the formula of `test/lang.js:1249` (2b), `U` being `T.NL.util`, the course's own (`test/lang.js` reads it as `plain.NL.util`): Check reaches the same functions without copying them.
  `write` appends `<form>\t<reason>` lines to `test/data/flemish.tsv` (sorted by code unit, one per form, the file's end of
  line kept) for each such form a taken row of that unit uses, and, when a taken unit carries `flemish` at all, prints a third
  line `ok flemish.tsv <N> added` (N is 0 on a second Merge).

Notes:
- **Measured first: `test/dehet.js` with the eleven added and unused by the course:** `DE/HET : TOUT EST CONFORME`, exit 0,
  eleven `(note) VERIFIED contient « … », absent des mots du cours` lines, `articles vérifiés 441 (dont 16 à double genre, 5
  vérifiés à la main)`. A `(note)` cannot fail `run-all.sh` or the CI workflow (neither greps the output). `dehet.js` §3
  fails an entry only when the course uses it and the table knows it; none of the eleven is in `dehet.tsv`. After task 7's
  Merge, §1 judges each used entry. `speculoos` (nl.wiktionary lists [m] and [o]): `VERIFIED` holds `de`, the reason says
  « het s’entend aussi »; Check refuses `het speculoos`, as §1 does.
- **Evidence, measured** on `.cache/kaikki/senses.tsv`: `interimkantoor` (no entry; `interim` noun) cites `interim`,
  `proefperiode` `proef`, `webshop` `web`, `klantendienst` `klant`, `wegenwerken` `weg`, `kleren` has its own entry. **Five**
  take `evidence: course`: `verhuurder` (its lemma `verhuur` is a verb in the extract: « inflection of verhuren »),
  `mutualiteit`, `fitness` (only `fit`, an adjective), `stoemp`, `speculoos` (no entry, no lemma). A drafter cites the lemma
  that really is the word's base (`stoe`, `klere` are entries too: not citations).
- **Guards a `words-a2` row can trip, after this task, and who refuses it** (task 2's list, plus): `dehet.js` §1: the noun
  branch, `T.dehet.get` then `hand(bare)`, in that order, multi-word nouns skipped by both; `dehet.js` §2 (article in
  sentences): none, words carry no drill; `dehet.js` §3: the new test (`!dtable.has(w)` for each entry); `content.js` §1
  with the unused-flemish guard at `content.js:68` (a listed form the course does not use fails): Check's `bad` line with
  `has(here, stem(t))`, and Merge's `fnew` (a line only when a taken row of the unit uses the form, never twice);
  `lang.js` 6d.4: Check, for **open** places only. A fixed word cannot be refused, and four trip: *club* (unit 53,
  `patterns[2].explain`), *moment* (38, `patterns[21].explain`, and the note of « Tot maandag. »), *agent* (54,
  `openTasks.g-verkleinwoord.ask`), *plan* (42, the note of « tonen »). They are the header's call 14: task 7 gives each a
  `SHARED_OK` entry in `test/lib/quoted.js`, with the word itself, since `test/lang.js:1136` refuses an entry for a word the
  course does not hold; nothing here.
- **For task 6's writer** (the drafters' Format): the article column is `de`, except `het interimkantoor`; `kleren` and
  `wegenwerken` are plurals (`de kleren`, `de wegenwerken`), `pos: noun`; `stoemp` and `speculoos` are `de stoemp` and `de
  speculoos`, accepted in unit `koken` only; the six nouns above cite their lemmas; the five `evidence: course` rows are
  accepted by name in the set-up's Rulings (header, « Who rules »), the drafter saying why in `unsure` as for any `course` row,
  and any other `course` row is ruled as it comes. An open place whose word Check refuses with the 6d.4 line takes another word.
- **The proof.** Copy `$T/proofs/K4-comma-twice` (as task 2), commit `d88b74b` over task 2's `011d647`. The earlier patch applied but for
  unit 50's line (its context changed with the French name): that hunk is Step 4 by hand. **Red** (`mini-fanout.js`: the preamble, « le genre words », « words-a2 » and the two blocks): the final test file on task
  2's tree gives 14 `FAIL`, no crash: the first `FAIL: Merge prend enkel, elk et mens : … attendu […,"ok flemish.tsv 0 added"]`, then
  `FAIL: VERIFIED : les cinq noms de test/dehet.js et les onze du plan 5b1 : [], attendu ["containerpark","fitness",…]`, `FAIL:
  test/dehet.js lit VERIFIED dans test/lib/dehet.js : une seule liste`, the nine nouns refused with `« verhuurder » is not in
  test/data/dehet.tsv, so test/dehet.js would refuse it after Merge: …`, the Merge lines without `ok flemish.tsv`, and last
  `FAIL: un mot libre que la prose écrit nu en deux langues est refusé (club) ; … : [[],[],[],[]], attendu [["« club » is written bare … (patterns[2].explain): …"],[],[],[]]`.
  That first `FAIL` came from a change to task 2's last case that Step 1 no longer makes (it passes unchanged); the replay's
  red, from its own block, was 13 `FAIL` and no `CRASH`. Read the red as: every case of the new block that tests new code
  fails, and nothing crashes; the number of `FAIL` lines follows how the block is written.
  **Red, call 18** (the new case alone on the tree without its code): 1 `FAIL: un français à parenthèse qui, sans elle, ressemble au néerlandais est refusé (de interest) ; … : [[],[],[]], attendu [["fr has a parenthesis, but « l’intérêt » without it still reads as the Dutch (more than 0.62 alike): test/lang.js 2b would fail …"],[],[]]`.
  **Green**: `106 contrôles, KIT CONFORME` in the harness (87 on task 2's tree), so the writer's full run printed `860` (the replay's, from its own blocks, `866`: Step 6 says how to read it); it ran once on the patch chain through task 5, copy `K4-comma-twice`:
  `860 contrôles, KIT CONFORME`, 238 s, exit 0 (K3's copy: 858, 267 s before calls 12, 18 and 21). **Real data**: Step 5, and the 576 fixed words as open places
  (Step 5): exactly `moment` (38), `plan` (42), `club` (53), `agent` (54); as fixed places, none.

- [ ] **Step 1: The tests, first (red).** In `test/tools/fanout.js`, after task 2's block « la garde du lemme » (through
  its closing `  }`; task 2 does not fix the line it prints), before `/* ==================================================== le genre grammar */`, add a block on a
  copy `WF` (`copyKit`, `beforeA2`, `course(WF)`, a context `{ repo: WF, course }` with no `kindDir`), with a helper
  `atF(id, unit, row, sample)` (Check of one row, `sample` null by default) and `NOUN(nl, art)` (a noun row, `evidence:
  'course'`). Its cases, each with its expected value; a case that names lines reads only those, since an open place
  that writes a fixed word (`de club` at `sport:s20`, `de stoemp` at `geld:s24`) also gets task 2's fixed-word line,
  and a place given a `sample` is fixed and gets none:

  | # | Case | Expected |
  |---|---|---|
  | a | `VERIFIED` keys, sorted | the five of `test/dehet.js` (`containerpark`, `frans`, `koffiekoek`, `match`, `nederlands`) and the eleven |
  | b | each entry: lower-case letters, `de` or `het`, a one-line reason, and `!load(ROOT).has(w)` | all |
  | c | `test/dehet.js` text | no `const VERIFIED =`, and it requires `./lib/dehet` |
  | d | `UNITS` with `flemish`; the forms of `koken`; each a sample of `koken`, its reason one line without tab | `['koken:stoemp,speculoos']` |
  | e | the nine nouns other than the dishes, with their article (`het interimkantoor`, the rest `de`), each at `geld:s24` with itself as `sample` | `[]` each |
  | f | `het verhuurder` and `de interimkantoor` at `geld:s24`, `het speculoos` at `koken:s21`, each with itself as `sample` | of the lines holding `VERIFIED says`: exactly that line, with the entry's reason |
  | g | `de zqzq` | exactly one line holding `dehet.tsv` |
  | h | `de stoemp` at `koken:s17`, `de speculoos` at `koken:s21`, `de stoemp` at the open place `geld:s24`, `de stoempje` at `koken:s17` (`koken:s17`'s two rows with `sample` `stoemp`, `koken:s21`'s with `speculoos`) | of the lines holding `is not Dutch`: `[]`, `[]`, then the « is not Dutch that OpenTaal or flemish.tsv knows: pick another word, or say in unsure why the course needs this one » line for each of the last two |
  | i | `write` of `koken:s00 de wafel` | `['ok lexicon.a2.js 1 words in 1 units', 'ok ids.tsv 1 added', 'ok flemish.tsv 0 added']`, `flemish.tsv` unchanged |
  | j | `write` of `koken:s17 de stoemp`, `koken:s21 de speculoos` and case i's `koken:s00 de wafel` | `…3 words in 1 units`, `ids.tsv 2 added`, `ok flemish.tsv 2 added`; the file sorted by code unit, 2 lines longer, each with its reason; a second `write`: `ok flemish.tsv 0 added`, byte for byte the same |
  | k | the `stoemp` line removed, the file made `\r\n`, `write` again | `ok flemish.tsv 1 added`, and the file `\r\n` throughout |
  | l | open place `sport:s20`, `de club` | of the lines holding `6d.4`, exactly `« club » is written bare in French and in English by the course's prose (patterns[2].explain): test/lang.js 6d.4 would fail once the word is in the course; choose another word` |
  | m | `de club` as the fixed place `sport:s13` (sample `club`); `de wafel` and `de dag` at the open place `sport:s20` (no `sample`) | `[]` each (lines holding `6d.4`) |
  | n | `de interest` (`NOUN`, `evidence course`) at `geld:s24` (no `sample`) with `fr` `l’intérêt (d’un compte)`, then `l’intérêt`, then `la curiosité (d’un compte)` (the lines holding `test/lang.js 2b`) | the 2b line above with `l’intérêt` for `<fr without it>`, `[]`, `[]` |

  Task 2's last case, `Merge prend enkel, elk et mens`, writes into `woordjes` and `dingen`, units that assume no form:
  its lines do not change (measured: it passes as task 2 left it). Run `node test/tools/fanout.js .` (background, into a
  file): the cases above fail on the old code, with no crash (each line guards against an absent `VERIFIED` or `flemish`,
  the expected `VERIFIED says` line of case f included: read the entry as `(VERIFIED[w] || [])[0]`, not `VERIFIED[w][0]`).

- [ ] **Step 2: `VERIFIED` moves (a refactor, then the eleven).** In `test/dehet.js` replace the constant and its comment by
  `const { VERIFIED } = require('./lib/dehet');` and the comment « Noms absents du Wiktionnaire, vérifiés à la main :
  test/lib/dehet.js, que le genre words du kit lit aussi. » Its three sections and its note on an unused entry stay. In
  `test/lib/dehet.js` the five entries as they are, then the eleven, exported `{ load, VERIFIED }`, the head comment saying so:

```js
  'verhuurder':     ['de',  'nom d’agent en -der ; de verhuurder (nl.wiktionary, [m])'],
  'mutualiteit':    ['de',  'nom en -iteit, toujours de ; de mutualiteit (nl.wiktionary, [v])'],
  'interimkantoor': ['het', 'composé de het kantoor, qui impose le genre ; het interimkantoor (nl.wiktionary, [o])'],
  'proefperiode':   ['de',  'composé de de periode, qui impose le genre ; de proefperiode (nl.wiktionary, [v])'],
  'fitness':        ['de',  'anglicisme ; de fitness (nl.wiktionary donne [v] et [m], jamais het)'],
  'webshop':        ['de',  'composé de de shop, qui impose le genre ; de webshop (nl.wiktionary, [m])'],
  'kleren':         ['de',  'pluriel, qui prend de ; le singulier est het kleed'],
  'klantendienst':  ['de',  'composé de de dienst, qui impose le genre ; la klantendienst, le service clientèle'],
  'wegenwerken':    ['de',  'pluriel, qui prend de ; les wegenwerken, les travaux de voirie'],
  'stoemp':         ['de',  'plat belge ; nom de matière sans genre au Wiktionnaire, de comme de puree'],
  'speculoos':      ['de',  'nl.wiktionary donne le masculin puis le neutre ; le cours prend de, et het s’entend aussi']
```

  After this step alone `node test/dehet.js .` prints `DE/HET : TOUT EST CONFORME` and the eleven `(note)` lines.

- [ ] **Step 3: Check and Merge.** In `tools/content/lib/words.js`, three pinned behaviours and one block (comments in French):
  1. `hand(w)`: `VERIFIED[w.toLowerCase()]` or `null` (`hasOwnProperty`); in the noun branch, `const g = T.dehet.get(bare.toLowerCase()), v = hand(bare)`;
     when `g === undefined && v`, only the article is judged (the `VERIFIED says` line); `g === undefined` alone keeps today's
     « not in test/data/dehet.tsv » line; a `g` keeps today's lines.
  2. Spelling: `here = (UNITS.find(u => u.id === input.unit) || {}).flemish || {}`, and `bad` drops a token whose `spelling.stem`
     is a key of `here`.
  3. `write`: after `units` is built, `fnew` = the `<form>\t<reason>` of each `flemish` form of a taken unit that `flemish.tsv`
     does not list and that a taken row's `spelling.tokens(nl)` stems to; the file is rewritten only when `fnew` is not empty
     (the `#` lines first, then the entries sorted by code unit, the file's end of line kept); the return gets
     `'ok flemish.tsv ' + fnew.length + ' added'` only when a taken unit carries `flemish`.
  4. `bareOf(T)` (memoised on `T`, read once per context at the first open place): `visitCourse` over `NL.content`, for every
     `QUOTED_FIELDS`/`HTML_FIELDS` object with string `fr` and `en`, `bareDutch(NL, { has: () => true }, names(NL), key,
     fill(fr), fill(en)).bare` into a `Map` word → first path (the helper of `kinds/examples.js`'s `bareOf`, which it
     copies in shape), plus `dutch = dutchWords(NL)`. In `check`, after the sense blocks (the evidence block comes before them), at the end, before `return why`:
     `if (!input.sample)` push the 6d.4 line for each `courseWords(row.nl)` word that `dutch` lacks and the map holds. Right after
     that block, outside `if (!input.sample)`: when `/\(/.test(row.fr)`, `plain` = `row.fr` without `\s*\([^)]*\)`, trimmed; push the 2b
     line when `U.ratio(bare, U.bareFr(plain)) > 0.62` (`bare` is `U.bare(row.nl)`, already in `check`).

- [ ] **Step 4: Unit 50.** In `tools/content/kinds/words-a2.js`, after `must: ['pak', 'trek']` of `koken`:

```js
    must: ['pak', 'trek'],
    flemish: { stoemp: 'plat belge, purée de pommes de terre et de légumes ; absent d’OpenTaal, un mot à enseigner', speculoos: 'biscuit belge épicé ; absent d’OpenTaal, un mot à enseigner' } },
```

- [ ] **Step 5: Real data (D19).** With task 2's script (`<WS>/tmp/real-words-a2.js`, its Step 4) on a fresh scratch workspace `<WS>/tmp/real-a2-3`, from the run's worktree:
  `VERBS=pakken,delen,trekken,schatten,regelen,aanvragen,voorstellen,remmen NOUNS=verhuurder,mutualiteit,interimkantoor,proefperiode,fitness,webshop,kleren,klantendienst,wegenwerken,stoemp,speculoos EVID=interimkantoor=interim,proefperiode=proef,webshop=web,klantendienst=klant,wegenwerken=weg,kleren=kleren,verhuurder=course,mutualiteit=course,fitness=course,stoemp=course,speculoos=course node "<WS>/tmp/real-words-a2.js" . "<WS>/tmp/real-a2-3"`
  prints `fixed words 576`, `95 a verb's en (placeholder)`, `61 an open place (zzqx)`, and nothing else: no `LEMMA`, no gender
  table, no OpenTaal, no 6d.4 line. With `EVID=verhuurder=verhuur,fitness=fit,…` for those two it also prints `2 « … » is « … »
  in the extract, not noun` (`verhuur` is « verb », `fit` « adj »: why they take `course`). The 6d.4 guard on the real course:
  `node "<WS>/tmp/fixed-as-open.js" .` (the script below, written there, never committed) checks each of the 576 fixed words as an open place and prints
  `fixed words 576 refused as open places 4`, the four lines `moment`, `plan`, `club`, `agent`, and `refused as fixed places 0`.

  ```js
  // node <WS>/tmp/fixed-as-open.js <repo> : the 576 fixed words of words-a2 checked as if they were open places (sample null): which would 6d.4 refuse?
  const path = require('path'); const W = path.resolve(process.argv[2]);
  const K = require(path.join(W, 'tools/content/kinds/words-a2')); const { course } = require(path.join(W, 'tools/content/lib/course'));
  const C = course(W), ctx = { repo: W, course: () => C };
  const seen = new Set(); let n = 0; const trips = [];
  K.UNITS.forEach(u => (u.samples || []).concat(u.must || [], u.rules || []).forEach(w => {
    if (seen.has(w)) return; seen.add(w); n++;
    const r = K.check({ id: u.id + ':s99', nl: w, fr: 'x', en: 'x', art: null, pos: 'other', evidence: 'course' }, { unit: u.id, sample: null }, ctx).filter(l => /6d\.4/.test(l));
    r.forEach(l => trips.push(u.n + ' ' + l));
  }));
  console.log('fixed words', n, 'refused as open places', trips.length); trips.forEach(l => console.log(' ', l));
  // and as fixed (sample set): none
  let fx = 0; K.UNITS.forEach(u => (u.samples || []).concat(u.must || [], u.rules || []).forEach(w => { fx += K.check({ id: u.id + ':s98', nl: w, fr: 'x', en: 'x', art: null, pos: 'other', evidence: 'course' }, { unit: u.id, sample: w }, ctx).filter(l => /6d\.4/.test(l)).length; }));
  console.log('refused as fixed places', fx);
  ```

- [ ] **Step 6: Verify, then commit.** The harness (optional, as in task 2 Step 3: a trimmed copy of `test/tools/fanout.js`
  outside the repo, now with this block too), then `node test/tools/fanout.js .` (once, alone, background, into a file):
  `866 contrôles, KIT CONFORME`, exit 0 within 480 s (measured 238 s to 344 s; the writer's proof printed 860: the count follows
  the blocks, as task 2 Step 3 says, so read the pass as `KIT CONFORME` and no `FAIL`). `node test/dehet.js .`: `DE/HET : TOUT EST CONFORME`. `node test/content.js .`:
  `CONTENU CONFORME`. No `src/` file changes: no `sh build.sh`. Commit:
  `git add test/lib/dehet.js test/dehet.js tools/content/lib/words.js tools/content/kinds/words-a2.js test/tools/fanout.js`
  `git commit -m "feat(content): the words Check knows eleven nouns' articles and the two Flemish dishes of unit 50, and refuses an open word the prose writes bare in both languages, and a parenthesis in a near-cognate's French (#{T-a2-words})"`

Done when: `node test/tools/fanout.js .` prints `866 contrôles, KIT CONFORME` within 480 s; `node test/dehet.js .` and `node test/content.js .`
pass; Step 5 prints nothing from the gender table, OpenTaal or 6d.4 for the open places; one commit, the five files.


### Task 4: Pace past 1,580 items
Class: mechanical
Ticket: {T-past-34}
Promises: none
Why: D60. Once Merge words adds about 637 items the real course counts about 1,800, and one session a day meets
everything on day 197 (measured at 1,783), so today's `exhausted <= 155` fails every one-a-day run at 200 days. The
backlog ceiling (ADR 0007) is still the check that catches the old 22-fixed-places session, but only at 300 days and
on a course past the real one. After this task `one groot` alone judges the exhaustion day, on a bound that follows
the run (`DAYS - 45`), learns a course grown to 1,950 items (1,988 counted), and runs 300 days; `one`, `one quiet`
and `one drift` keep 200 days and the ceiling, without the bound. Nothing under `src/` changes, so no build output
changes.

Files:
- Modify: `test/pace.js` (the comment and constant `GROOT_ITEMS` after `if (DRIFT) process.env.TZ`, near the top;
  the comment above and the line `if (ONE_A_DAY && DAYS >= 200) ok(exhausted && exhausted <= 155, …)`, near the
  end of the checks, after `if (ONE_A_DAY) ok(maxBacklog <= …)`)
- Modify: `test/run-all.sh` (the usage line 5, the comment « Cinq apprenants » and the last of the five pace lines, `one groot`)
- Modify: `test/lib/grow.js` (the usage comment, line 10)
- Test: `test/pace.js`, in `groot` mode

Interfaces:
- Consumes: `grow(NL, target)` from `test/lib/grow.js` (unchanged; asked for 1,950 it returns 1,988, whole units
  being pushed); `exhausted`, the first day on which `NL.srs.counts().seen >= total`.
- Produces: `GROOT_ITEMS = 1950`; the exhaustion check judging `GROOT` alone: it fails when `exhausted` is null or
  above `DAYS - 45`; the pace line `node test/pace.js "$ROOT" 300 one groot`.

Notes:
- **Comments in French**, as the two files' are; test messages keep the typographic apostrophe `’`, comments the
  straight one `'`, as each does today.
- **The guard `DAYS >= 200` stays**, with `GROOT &&` replacing `ONE_A_DAY &&`: a short run (`node test/pace.js . 30
  one groot`) still judges no exhaustion day. At 200 days the bound would be 155, today's number, so the rule is
  the old one, now relative; at 300 it is 255.
- **No new environment variable.** The `groot` line is a literal `300`; `PACE_DAYS` still sets the other four
  (`PACE_DAYS=400 sh test/run-all.sh` also leaves `groot` at 300, which is what D60 asks).
- **The red is the old session at the new size.** `BASE_SIZE = 22` and `EXTRA_MAX = 0` (`BACKLOG_STEP` stays 40) in
  `src/core/srs.js`, rebuilt, then the new `one groot`. Two lines fail (1,163 s), the ceiling and the day bound; the
  day bound's line names 255, not 155. The restore is `git checkout -- src/core/srs.js index.html artifact.html`
  then `sh build.sh`.
- **The green** is today's session on the same run: peak 1,349 under 1,491, all met on day 220, 12 checks, no
  problem (2,318 s, with neighbours). `one` at 200 days on the real course (1,158 items today) still passes, with no
  bound: peak 733, all met on day 128, 11 checks (1,298 s, with neighbours).
- **Time.** About 25 to 40 minutes per `groot` run; do not run two pace runs at once. This task's own check is these
  three runs, in the background, into files; the full suite is the replay's.
- **TESTING.md and CLAUDE.md are task 10's** (`TESTING.md`: the `pace.js` row, « cinq apprenants » and `1 160`; the
  paragraph on what `groot` sees, `993 sur 1 192`, `731 sur 1 172`; « Si tout n'est plus rencontré au jour 155 »;
  « ses 1 172 éléments (…) `node test/pace.js . 200 one groot` ». `CLAUDE.md:24`, the suite's length).
- **The proof.** The red, green and 200-day lines quoted below are from `red-groot.txt`, `green-groot.txt` and
  `one-200.txt` in `$T/proofs/P-task4-pace` (the first copy; the 1,988, 1,729 /
  1,491, 283 and 220 agree with the header's D60 table). After the check, the part was fixed (comment of `pace.js`, usage
  line of `run-all.sh`, `grow.js`'s example) and re-proved on `$T/proofs/P4fix-r1`:
  `17b7ad0`'s tree, then `task-1`, `task-2` and `task-3` patches by `git am -3`, then this task as one commit from the
  text above (three files). Run there: `node --check test/pace.js`, `sh build.sh`, `node test/smoke.js .` (ALL CHECKS PASSED); no pace run, since
  the changes after the first copy are comments only (`git diff` against the old patch's commit shows only the pace.js
  comment, the run-all.sh usage line and grow.js's comment).

- [ ] **Step 1: Raise the grown course and its comment.** In `test/pace.js`, replace the comment and the line
  `const GROOT = MODE.indexOf('groot') >= 0, GROOT_ITEMS = 1160;` so that the comment says: the fifth learner, one
  session a day, learns a course grown to at least 1 950 items (1 988 counted) by `test/lib/grow.js`, pushed before
  the first `build()`; the real course counts about 1 800 once A2 is merged, this one looks a little beyond; it
  alone judges the day on which everything is met, and runs 300 days (`test/run-all.sh`). The line becomes
  `const GROOT = MODE.indexOf('groot') >= 0, GROOT_ITEMS = 1950;`. In `test/lib/grow.js`, the usage comment's
  `grow(NL, 1160)` (line 10) becomes `grow(NL, 1950)`.

- [ ] **Step 2: Make the bound follow the run, for `groot` alone.** In `test/pace.js`, replace the line
  ```js
  if (ONE_A_DAY && DAYS >= 200) ok(exhausted && exhausted <= 155, (exhausted ? 'tout n’est rencontré que le jour ' + exhausted + ', après le jour 155' : 'tout n’est pas encore rencontré au jour ' + DAYS) + ' : ' + DAYS + ' jours ne suffisent plus pour que le plafond de l’arriéré juge ce cours, il faut allonger la simulation');
  ```
  with
  ```js
  if (GROOT && DAYS >= 200) ok(exhausted && exhausted <= DAYS - 45, (exhausted ? 'tout n’est rencontré que le jour ' + exhausted + ', après le jour ' + (DAYS - 45) : 'tout n’est pas encore rencontré au jour ' + DAYS) + ' : ' + DAYS + ' jours ne suffisent plus pour que le plafond de l’arriéré juge ce cours, il faut allonger la simulation');
  ```
  In the comment above it, keep the measures for 1,398 and 1,580 items, say in its second sentence (« Mesuré sur 200
  jours … »), right after « 731 sur 1 172 (plafond 879) », that this figure is `groot`'s earlier size, its measure today
  being « 1 349 sur 1 988 (plafond 1 491) à 300 jours, avec la séance qui suit l'arriéré » (the green of step 5), and
  replace its last sentence (« Passé le jour 155, c'est donc la simulation qu'il faut allonger. ») with text saying:
  past that point it is the simulation that must be lengthened, and the fifth learner carries it, 300 days on 1 988
  items, where 22 fixed places peak at 1 729 (ceiling 1 491) and meet everything only on day 283; so it also judges that
  everything is met 45 days before the end, never later, because the ceiling sees nothing of a course met too late; the
  other three one-a-day learners keep 200 days and the ceiling, without this bound.

- [ ] **Step 3: Run `groot` 300 days in `run-all.sh`, and say so.** In `test/run-all.sh`, replace the last line `node
      test/pace.js "$ROOT" "${PACE_DAYS:-200}" one groot` with `node test/pace.js "$ROOT" 300 one groot`. In the comment
      above the five lines (« Cinq apprenants »), replace `1 160 éléments` with `1 950 éléments` and the last sentence
      (« Le cinquième voit l'arriéré que la séance doit suivre (ADR 0007) : son pic tombe avant le jour 200. ») with:
      the fifth sees the backlog the session must follow (ADR 0007), and alone judges that everything is met 45 days
      before the end: it runs 300 days, because on a course of this size 200 days leave the backlog ceiling nothing to
      judge; the four others keep `PACE_DAYS` (200 by default), and the three at one session a day the backlog ceiling,
      without that bound. The usage line 5 of the file, `#   PACE_DAYS=400 sh test/run-all.sh   simulation de charge
      plus longue`, becomes `#   PACE_DAYS=400 sh test/run-all.sh   simulation de charge plus longue (sauf groot, fixé à
      300 jours)`.

- [ ] **Step 4: Red.** In `src/core/srs.js` set `const BASE_SIZE = 22;` (from 30) and
  `const BACKLOG_STEP = 40, EXTRA_MAX = 0;` (from `EXTRA_MAX = 11`); `sh build.sh`; then in the background, into a
  file, `node test/pace.js . 300 one groot`. Expected, and measured (1,163 s):
  ```
    arriéré maximum                       1729
     ✗ l’arriéré monte à 1729 éléments sur 1988 : la séance ne suit pas l’arriéré (ADR 0007)
     ✗ tout n’est rencontré que le jour 283, après le jour 255 : 300 jours ne suffisent plus pour que le plafond de l’arriéré juge ce cours, il faut allonger la simulation
  12 vérifications, 2 PROBLÈME(S)
  ```
  The second line must name 255, not 155. Then `git checkout -- src/core/srs.js index.html artifact.html` and
  `sh build.sh`; `git status --short` shows only `test/pace.js`, `test/run-all.sh` and `test/lib/grow.js`.

- [ ] **Step 5: Green.** Same command on today's session. Expected, and measured (2,318 s, with neighbours):
  ```
    arriéré maximum                       1349
    éléments au catalogue                 1988
    tout rencontré le jour                220
    produits au jour 300                  1706 / 1988
  12 vérifications, AUCUN PROBLÈME
  ```
  Then `node test/pace.js . 200 one` on the real course, with no bound. Expected, and measured (1,298 s, with
  neighbours): `arriéré maximum 733`, `éléments au catalogue 1158`, `tout rencontré le jour 128`,
  `11 vérifications, AUCUN PROBLÈME`. (After Merge words these two figures move with the course; the checks stay.)

- [ ] **Step 6: Commit.** `git add test/pace.js test/run-all.sh test/lib/grow.js` and commit with the message
  `test(pace): the exhaustion bound follows the run, and groot meets a course of 1,950 items over 300 days (#{T-past-34})`
  (no attribution). `git show --stat HEAD` lists only those three files.

Done when: the red prints the two ✗ lines (255 in the second) and `12 vérifications, 2 PROBLÈME(S)`; the green and
`one` at 200 days print `AUCUN PROBLÈME`; no comment in the three files says 1 160, 1 580 as a limit still met, or
day 155 as the bound; the commit holds only the three files.


### Task 5: The places that assume 34 units: the path title, the counts still owed, open's batch name

Class: mechanical
Ticket: {T-past-34}
Promises: none
Why: Three places say something false, or stop the suite, once the course passes 34 units; each is fixed before Merge
words-a2 (task 7). (1) D59: `pathTitle(n, levels)` reads « Level A1, in 34 units » / « Le niveau A1, en 34 unités »
over one level and « From A1 to A2, in 56 units » / « De A1 à A2, en 56 unités » over more. (2) D55, D52: « an explanation
for every item » and « a text for every unit » become counts owed, `UNEXPLAINED_BUDGET` and `TEXTLESS_BUDGET`, pinned both
ways at 0; task 7 raises them, tasks 9 and 5b4 lower them. **The budgets are a refactor** at today's course: no test can
fail on the old code, the suite staying green is the check. (3) With A2 units in `lexicon.a2.js`, two open-kind lines of
`test/tools/fanout.js` fail: `kinds/open.js`'s `batchOf` names the last batch `units-31-36` from 36 units on. `open.js`
is not changed (5b4's).

Files:
- Modify: `src/core/en.js`, `src/core/fr.js` (`pathTitle`), `src/ui/home.js` (`NL.screens.leerpad.render`), `index.html`
  and `artifact.html` (built)
- Test: `test/screens.js` (« LE TITRE DU PARCOURS »), `test/content.js` (the explanations check after `bilingual`;
  the texts check, `lacking`), `test/tools/fanout.js` (the open case, after `KD`), `test/lib/langs.js` (`argsOf`, what
  `test/lang.js` and `test/tools/check-files.js` hand `pathTitle`), `test/tools/check-files.js` (the comment over
  `NUMS`)

Interfaces:
- Consumes: `NL.content.units[].level`.
- Produces: `t.pathTitle(n, levels)` (same key, both languages); `UNEXPLAINED_BUDGET`, `TEXTLESS_BUDGET` (both 0) in
  `test/content.js`; `LAST` in the fanout open case; `argsOf('pathTitle', f, nums)` = `[nums[0], ['A1', 'A2'].slice(0,
  nums[0])]` in `test/lib/langs.js`.

Notes:
- Place every edit by the text shown: tasks 2 to 4 edit `test/tools/fanout.js` elsewhere.
- The screens test pushes its A2 unit in `prepare` (run just before `src/app.js`) and derives its other levels from the
  course, so it needs no edit at task 7. `levels` is computed in `home.js` only; `pathTitle` is called once.
- `LAST` restates `batchOf`, which `open.js` does not export; the comment says so. 5b4 may export it and read it.
- `test/lang.js` and `test/tools/check-files.js` (which `run-all.sh` runs after `hooks.js`) call every function of the
  tables with `argsOf`'s arguments, a number each unless `argsOf` names the key. Handed a number for `levels`, the new
  `pathTitle` reads « Le niveau undefined »: `lang.js` stays green (both languages say it), check-files does not. The
  replay's suite after this task found it (`TROU : interface.tsv pathTitle`); step 2 pins it.
- The texts check's self-test (a table missing one unit) counts only the unit it removes: with units owed their text
  it would otherwise list them too (`obtenu ["overleven","woordjes","gaanworden"]`).
- **The proof.** Copy `$T/proofs/P5fix-a`: base `17b7ad0`, tasks 1 to 4's patches, then this commit;
  the step 4 fill is a scratch change, never committed. Quoted lines are from its runs. `fanout.js` takes 228 to 236 s, alone here.

- [ ] **Step 1: The screens test, red.** In `test/screens.js`, in the block « LE TITRE DU PARCOURS », after the line
  `console.log('  ' + titles.join(' ; '));` and before the block's closing `}`, add the code of the diff below (its
  `test/screens.js` hunk). Run `node test/screens.js .`: it must print, and fail with, exactly these two lines
  (and `1080 checks, 2 FAILED`; the case « Le jour où A2 arrive » already passes, the frontier is not this task's code):

      FAIL: in fr, the Path title of a course that reaches A2 should read « De A1 à A2, en 35 unités », it reads « Le niveau A1, en 35 unités »
      FAIL: in en, the Path title of a course that reaches A2 should read « From A1 to A2, in 35 units », it reads « Level A1, in 35 units »

- [ ] **Step 2: The path title.** Apply the `src/` hunks of the diff below: `pathTitle: (n, levels) => …` in `en.js` and
  `fr.js`; in `home.js`, `const levels = …` after `const cp = …` in `NL.screens.leerpad.render`, and
  `t.pathTitle(NL.content.units.length, levels)`. Run `sh build.sh`, then `node test/tools/check-files.js .` (seconds):
  its last line must be `TROU : interface.tsv pathTitle`, exit 1, `argsOf` handing `levels` a number. Apply the
  `test/lib/langs.js` and `test/tools/check-files.js` hunks and run it again: it ends
  `glosses + sentences + prose = 5424 ; owed() liste 5433 endroits (1158 de gloses, 9 d’alias)`, with no `TROU` line,
  exit 0. Then run `node test/screens.js .` (about 65 s) and `node test/lang.js .`. Expected: screens prints
  `  avec une unité A2 poussée : « De A1 à A2, en 35 unités » ; « From A1 to A2, in 35 units »`,
  `  le jour où une unité A2 arrive : frontière 34, reached 34, le texte de l’unité 34 ouvert` and
  `1080 checks, SCREENS OK`; lang prints `32323 contrôles, LANGUE CONFORME` (about 15 CPU-minutes, 74 min under load).

- [ ] **Step 3: The two budgets (a refactor).** In `test/content.js`, two edits, each with a French comment saying the
  count owed is a budget pinned both ways, 0 outside the window of a Merge, and who moves it (D52, D55):
  - After `const unexplained = …`: `const UNEXPLAINED_BUDGET = 0;` replaces the `=== 0` demand, with two `ok` calls,
    `unexplained.length <= UNEXPLAINED_BUDGET` (message `<n> élément(s) sans explication en français et en anglais,
    budget <B> : <the first 6 ids, joined by ', '>`) and `>=` (message `seulement <n> élément(s) sans explication :
    baisser UNEXPLAINED_BUDGET à <n> pour verrouiller le gain`); the `explications` line ends `(budget <B>)` where it
    ended `(exigé : 0)`.
  - After `const lacking = …`: `const TEXTLESS_BUDGET = 0, owed = lacking(tb);`. The self-test (the table missing
    `units[0]`) keeps only the ids of `lacking(t)` that are not in `owed`, and reports that list as `obtenu`. The loop
    that failed once per unit lacking a text becomes two `ok` calls, `owed.length <= TEXTLESS_BUDGET` (message
    `<n> unité(s) sans texte, budget <B> (D34 : un texte par unité) : <the first 6 ids, joined by ', '>`) and `>=`
    (message `seulement <n> unité(s) sans texte : baisser TEXTLESS_BUDGET à <n> pour verrouiller le gain`).

  Run `node test/content.js .` (about 50 s). Expected, among its lines:
  `  explications    0 / 1158 élément(s) sans explication dans les deux langues (budget 0)`,
  `  textes          34 / 34 unités, 2958 mots, 5 mots hors cours au plus chacun`, and
  `16888 contrôles, CONTENU CONFORME`. The suite staying green is this step's check.

- [ ] **Step 4: open's batch name, red then green.** On a scratch copy of the working tree as steps 1 to 3 left it,
  uncommitted changes and dotfiles included (fanout reads `.gitignore`; step 5 reads step 3's `test/content.js` from the
  same copy), made under `<WS>/tmp/` and leaving out `.git` and `.superpowers` (never the working tree itself), make
  `src/content/lexicon.a2.js` end with these two blocks inside its closing `})();` (after `const U = …`), then
  `sh build.sh`. Run the **old** `node test/tools/fanout.js .` there (about 4 minutes): it must end
  `<k> contrôles, 2 ÉCHEC(S)` (`<k>` is the count task 3 ended with, 866 on the replay), with these failing lines (the
  second lists the 54 ids it got, without `team:p0 … spoed:p4`):

      FAIL: Split ne coupe que les phrases et les règles sans tâche : six unités entières par lot de phrases, puis les règles : {"code":0,"lines":["units-13-18 18","units-19-24 18","units-25-30 18","units-31-36 12","rules 13"]}, attendu {…"units-31-34 12"…}
      FAIL: les 66, dans l'ordre du cours : ["vragen:p2", … "afspraak:p4"], attendu ["vragen:p2", … "spoed:p4"]

  The second fails for the same cause: it reads the batch `units-31-34`, which Split now names `units-31-36`. Then apply
  the `test/tools/fanout.js` hunks of the diff in the working tree (step 6 commits them) and on the copy, and run it
  again on the copy: `<k> contrôles, KIT CONFORME`. In the working tree (no hand fill) it passes too, with `LAST` =
  `units-31-34`.

  The two blocks:

      
        U({
          id: 'woordjes', n: 35, name: { fr: 'Encore des petits mots', en: 'More small words' }, nlName: 'Nog meer kleine woorden', level: 'A2', track: 'beide', icon: '\u{1F9E9}',
          blurb: { fr: 'Les petits mots qui rendent une phrase naturelle : zelfs, vooral, trouwens, helaas.', en: 'The small words that make a sentence sound natural: even, above all, by the way, unfortunately.' },
          grammar: [],
          words: [
            W('gewoon', { fr: 'simplement', en: 'simply' }),
            W('precies', { fr: 'précisément', en: 'exactly' })
          ],
          phrases: []
        });
      
        U({
          id: 'gaanworden', n: 36, name: { fr: 'Aller, devenir, garder', en: 'Go, become, keep' }, nlName: 'Gaan, worden, houden', level: 'A2', track: 'beide', icon: '\u{1F501}',
          blurb: { fr: 'Aller, devenir, garder, tomber : les verbes qui bougent, et leurs petits mots de direction.', en: 'Going, becoming, keeping, falling: the verbs that move, and their small words of direction.' },
          grammar: [],
          words: [
            W('gooien', { fr: 'lancer', en: 'to throw' }),
            W('hangen', { fr: 'pendre', en: 'to hang' })
          ],
          phrases: []
        });

- [ ] **Step 5: What each budget prints when its count moves** (task 7 and task 9 quote these). On the filled copy,
  `node test/content.js .` prints, besides the AHEAD line task 7 owns:

      FAIL: 4 élément(s) sans explication en français et en anglais, budget 0 : woordjes:w0, woordjes:w1, gaanworden:w0, gaanworden:w1
      explications    4 / 1162 élément(s) sans explication dans les deux langues (budget 0)
      FAIL: 2 unité(s) sans texte, budget 0 (D34 : un texte par unité) : woordjes, gaanworden
      textes          34 / 36 unités, 2958 mots, 5 mots hors cours au plus chacun

  Raised past the count (to 7 and 5) it prints the other way:

      FAIL: seulement 4 élément(s) sans explication : baisser UNEXPLAINED_BUDGET à 4 pour verrouiller le gain
      FAIL: seulement 2 unité(s) sans texte : baisser TEXTLESS_BUDGET à 2 pour verrouiller le gain

  Restore the scratch copy (`lexicon.a2.js` back to its header alone). Nothing of this step is committed.

- [ ] **Step 6: Commit.** `git add src test index.html artifact.html`, then
  `git commit -m "fix: the path title names its levels, the counts a new level owes are budgets, and open's batch is named from the course (#{T-past-34})"`
  (no body line of your own: `run-notes.md` adds `Refs #<ticket>`; no attribution).

Done when: step 1 prints its two FAIL lines on the old title; after step 2, check-files exits 0 with no `TROU` line and
`1080 checks, SCREENS OK`; after step 3,
`16888 contrôles, CONTENU CONFORME` with both budgets at 0; step 4's old run prints `<k> contrôles, 2 ÉCHEC(S)` on a
filled copy and the new run `<k> contrôles, KIT CONFORME` on both the filled copy and the real course; `node
test/lang.js .` is green; the tree holds one new commit.

The diff of the `src/` and `test/` files (`git show -U1`; the built pages and `test/content.js`, step 3, are not
shown):

    --- a/src/core/en.js
    +++ b/src/core/en.js
    @@ -43,3 +43,3 @@ NL.tables.en = {
       pathEyebrow: 'Path',
    -  pathTitle: n => 'Level A1, in ' + n + ' units',
    +  pathTitle: (n, levels) => (levels.length > 1 ? 'From ' + levels[0] + ' to ' + levels[levels.length - 1] : 'Level ' + levels[0]) + ', in ' + n + ' units',
       pathBody: 'The units feed the scheduler with new material. You do not have to finish one unit to open the next: it opens by itself once most of the previous one has been seen.',
    --- a/src/core/fr.js
    +++ b/src/core/fr.js
    @@ -44,3 +44,3 @@ NL.tables.fr = {
       pathEyebrow: 'Parcours',
    -  pathTitle: n => 'Le niveau A1, en ' + n + ' unités',
    +  pathTitle: (n, levels) => (levels.length > 1 ? 'De ' + levels[0] + ' à ' + levels[levels.length - 1] : 'Le niveau ' + levels[0]) + ', en ' + n + ' unités',
       pathBody: 'Les unités alimentent le planificateur en nouvelles matières. Tu ne dois pas finir une unité pour ouvrir la suivante : elle s’ouvre d’elle-même quand l’essentiel de la précédente a été vu.',
    --- a/src/ui/home.js
    +++ b/src/ui/home.js
    @@ -93,2 +93,3 @@
           const cp = NL.content.courseProgress();
    +      const levels = NL.content.units.reduce((acc, u) => (acc.indexOf(u.level) < 0 ? acc.concat(u.level) : acc), []);
           let html = '<div class="wrap">' +
    @@ -96,3 +97,3 @@
             '<span class="eyebrow">' + t.pathEyebrow + '</span>' +
    -        '<h1>' + t.pathTitle(NL.content.units.length) + '</h1>' +
    +        '<h1>' + t.pathTitle(NL.content.units.length, levels) + '</h1>' +
             '<p>' + t.pathBody + '</p>' +
    --- a/test/lib/langs.js
    +++ b/test/lib/langs.js
    @@ -49,4 +49,7 @@ const count = (s, sub) => s.split(sub).length - 1;
     /* Ce qu'une fonction des tables fr et en reçoit dans un test : un nombre par argument, pris
    -   dans `nums` ; paceNote, comme à l'écran, un rythme fait du premier et du dernier. */
    -const argsOf = (k, f, nums) => k === 'paceNote' ? [{ mins: nums[0], cap: nums[nums.length - 1] }] : nums.slice(0, f.length);
    +   dans `nums` ; paceNote, comme à l'écran, un rythme fait du premier et du dernier ; pathTitle,
    +   le premier pour le nombre d'unités et les niveaux du cours, A1 seul s'il vaut 1, A1 et A2 au-delà (D59). */
    +const argsOf = (k, f, nums) => k === 'paceNote' ? [{ mins: nums[0], cap: nums[nums.length - 1] }]
    +  : k === 'pathTitle' ? [nums[0], ['A1', 'A2'].slice(0, nums[0])]
    +  : nums.slice(0, f.length);
     
    --- a/test/screens.js
    +++ b/test/screens.js
    @@ -150,2 +150,50 @@ NL.state.open().then(async () => {
         console.log('  ' + titles.join(' ; '));
    +
    +    /* Il dit aussi les niveaux (D59) : un seul, « Level A1 » ; plusieurs, du premier au dernier, « From A1 to A2 ». */
    +    const levelsOf = N => N.content.units.reduce((acc, u) => acc.indexOf(u.level) < 0 ? acc.concat(u.level) : acc, []);
    +    const said = (lv, n) => ({
    +      fr: lv.length === 1 ? 'Le niveau ' + lv[0] + ', en ' + n + ' unités' : 'De ' + lv[0] + ' à ' + lv[lv.length - 1] + ', en ' + n + ' unités',
    +      en: lv.length === 1 ? 'Level ' + lv[0] + ', in ' + n + ' units' : 'From ' + lv[0] + ' to ' + lv[lv.length - 1] + ', in ' + n + ' units'
    +    });
    +    const titleOf = (N, l) => {
    +      N.state.setMeta({ displayLang: l }); N.lang.apply();
    +      return text((N.screens.leerpad.render().match(/<h1>[\s\S]*?<\/h1>/) || [''])[0]);
    +    };
    +    ['fr', 'en'].forEach(l => {
    +      const want = said(levelsOf(NL), NL.content.units.length)[l], got = titleOf(NL, l);
    +      ok(got === want, 'in ' + l + ', the Path title of the course as it is should read « ' + want + ' », it reads « ' + got + ' »');
    +    });
    +    /* Un cours à qui l'on pousse une unité A2 avant le rendu : le titre nomme les deux niveaux. */
    +    const A2 = browser.open({
    +      root: ROOT, seed: browser.SEED, now: T0, ua: browser.UA.EDG, byId: 'stub', media: true,
    +      prepare: N => N.content.units.push({
    +        id: 'proef', n: N.content.units.length + 1, name: { fr: 'Essai', en: 'Trial' }, nlName: 'Proef', level: 'A2', track: 'beide', icon: '\u{1F9E9}',
    +        blurb: { fr: 'Essai.', en: 'Trial.' }, grammar: [], words: [{ kind: 'word', nl: 'proefwoord', ...N.gloss.pair({ fr: 'essai', en: 'trial' }) }], phrases: []
    +      })
    +    });
    +    ok(levelsOf(A2.NL).join() === 'A1,A2', 'the course with an A2 unit pushed in should hold the levels A1, A2, it holds ' + levelsOf(A2.NL).join());
    +    ['fr', 'en'].forEach(l => {
    +      const want = said(['A1', 'A2'], A2.NL.content.units.length)[l], got = titleOf(A2.NL, l);
    +      ok(got === want, 'in ' + l + ', the Path title of a course that reaches A2 should read « ' + want + ' », it reads « ' + got + ' »');
    +    });
    +    console.log('  avec une unité A2 poussée : « ' + titleOf(A2.NL, 'fr') + ' » ; « ' + titleOf(A2.NL, 'en') + ' »');
    +
    +    /* Le jour où A2 arrive (Review Focus 4) : chaque unité A1 à sa porte, et le reached qu'elle a laissé, l'index de la
    +       dernière. La frontière passe à la première unité A2 par son cliquet ordinaire ; les suivantes restent fermées. */
    +    {
    +      const N = A2.NL, us = N.content.units, k = us.filter(u => u.level === 'A1').length - 1;
    +      N.state.clearAll(); N.content.refresh();
    +      us.slice(0, k + 1).forEach(u => N.content.itemsOf(u.id).forEach(it => {
    +        N.srs.seed(it, 6); const r = N.state.rec(it.id); r.due = T0 + 30 * DAY; N.state.setRec(r);
    +      }));
    +      N.content.refresh(); N.state.setMeta({ reached: k });
    +      const recs = () => JSON.stringify(us.slice(0, k + 1).map(u => N.content.itemsOf(u.id).map(it => N.state.rec(it.id))));
    +      const before = recs();
    +      ok(N.content.unitOpen(us[k + 1].id) && N.content.frontier() === k + 1, 'with units 1 to ' + (k + 1) + ' at their gate and a stored reached of ' + k + ', the first A2 unit is not the one open: frontier ' + N.content.frontier());
    +      ok(N.state.meta().reached === k + 1, 'the frontier did not move reached from ' + k + ' to ' + (k + 1) + ': it reads ' + N.state.meta().reached);
    +      ok(us.slice(k + 2).every(u => !N.content.unitOpen(u.id)), 'the day A2 arrives, a unit after the first A2 one opens too: ' + us.slice(k + 2).filter(u => N.content.unitOpen(u.id)).map(u => u.id).join(', '));
    +      ok(N.content.textOpen(us[k].id), 'the text of unit ' + (k + 1) + ' is still shut once the frontier has passed it');
    +      ok(recs() === before, 'opening the first A2 unit changed a record of units 1 to ' + (k + 1));
    +      console.log('  le jour où une unité A2 arrive : frontière ' + N.content.frontier() + ', reached ' + N.state.meta().reached + ', le texte de l’unité ' + (k + 1) + (N.content.textOpen(us[k].id) ? ' ouvert' : ' fermé'));
    +    }
       }
    --- a/test/tools/check-files.js
    +++ b/test/tools/check-files.js
    @@ -75,3 +75,3 @@ NL.state.open().then(() => {
       const T = NL.tables;
    -  /* Ce que chaque fonction reçoit, test/lib/langs.js le dit : un nombre par argument, paceNote un rythme. */
    +  /* Ce que chaque fonction reçoit, test/lib/langs.js le dit : un nombre par argument, paceNote un rythme, pathTitle des niveaux. */
       const NUMS = [3, 7, 12];
    --- a/test/tools/fanout.js
    +++ b/test/tools/fanout.js
    @@ -1210,2 +1210,4 @@ module.exports = {
         const KD = path.join(OP, 'drafts', 'open'), LOTS = ['units-1-6', 'units-7-12'];
    +    /* Même règle que batchOf de kinds/open.js (non exportée) : le dernier lot finit à la dernière unité, units-31-36 dès 36 unités. */
    +    const LAST = 'units-31-' + Math.min(36, CO.RAW.units.length);
         /* Les lignes d'entrée d'un lot, ou aucune quand Split ne l'a pas écrit : un ÉCHEC, pas un plantage. */
    @@ -1216,5 +1218,5 @@ module.exports = {
         const HELD = path.join(OP, 'held', 'open');
    -    same(runOp('split.js', [OP, HELD]), { code: 0, lines: ['units-13-18 18', 'units-19-24 18', 'units-25-30 18', 'units-31-34 12', 'rules 13'] },
    +    same(runOp('split.js', [OP, HELD]), { code: 0, lines: ['units-13-18 18', 'units-19-24 18', 'units-25-30 18', LAST + ' 12', 'rules 13'] },
           'Split ne coupe que les phrases et les règles sans tâche : six unités entières par lot de phrases, puis les règles');
    -    same([].concat(...['units-13-18', 'units-19-24', 'units-25-30', 'units-31-34'].map(b => rowsOf(HELD, b))).map(r => r.id),
    +    same([].concat(...['units-13-18', 'units-19-24', 'units-25-30', LAST].map(b => rowsOf(HELD, b))).map(r => r.id),
           K.PHRASES.slice(36), 'les 66, dans l\'ordre du cours');


### Task 6: FAN words-a2

Class: fan-out
Ticket: {T-a2-words}
Kind: words-a2
Drafting after: 1, 2, 3
Split: node tools/content/split.js . "<WS>/drafts/words-a2"
Check: node tools/content/check.js "<WS>/drafts/words-a2/<batch>"
Merged by: task 7
Reader model: opus
Why: D42–D45 (A2 is 22 units, 35 to 56; words drafted as phase 4 drafted A1's, into `lexicon.a2.js`, each with its Wiktionary
evidence, readers on Opus, the frequency pools never in the repository; one unit per lemma) and D57 (the run controller rules).
Split cuts one batch per unit, one row per place: 22 batches, 637 rows, 576 fixed (467 samples, 106 words of the 1,000 most
frequent, 3 rule words: `ons`, `duizend`, `men`), 61 open (`sample: null`). A row carries its unit (id, `n`, names, `target`),
its `slot` and its `sample`. Fixed places come first: samples, frequent words, rule words.

**The proof.** Copy `$T/proofs/F1fix6-a` (`17b7ad0`, then `am -3` of `task-1.patch` to `task-5.patch`, no commit of its
own). Run on it: Split, the four Format rows, and one refused row per line quoted; counts and printed lines are in
`notes-F1.md`, « F1fix6 ». The line « … shares the lemma … with …, a fixed word of unit … » came later: it is task 2's
case q, run on the replay, not on this copy.

## Format

```json
{"id": "lichaam:s00", "stamp": "734529e8", "nl": "het lichaam", "fr": "le corps", "en": "body", "art": "het", "pos": "noun", "evidence": "wiktionary:lichaam"}
{"id": "gaanworden:s08", "stamp": "0497bd08", "nl": "pakken", "fr": "prendre / attraper", "en": "to grab / to take hold of", "art": null, "pos": "verb", "evidence": "wiktionary:pakken"}
{"id": "klachten:s10", "stamp": "7e1f8a5b", "nl": "de klantendienst", "fr": "le service clientèle", "en": "customer service", "art": "de", "pos": "noun", "evidence": "wiktionary:klant"}
{"id": "koken:s17", "stamp": "933f6f20", "nl": "de stoemp", "fr": "la stoemp", "en": "stoemp", "art": "de", "pos": "noun", "evidence": "course"}
```

- One row per input row, in its order. Copy `id` and `stamp`, then give `nl`, `fr`, `en`, `art`, `pos`, `evidence`, and no
  other field except `unsure` (`"unsure": "<why, one line>"`: Check still checks it, the reader reads it first). A place with a
  `sample` gets that word, in the form the sample gives (`paar`, not `paren`); a noun takes its article.
- Open places: words of the unit's theme that a French speaker needs first in Flanders at A2, in the form Flemish
  colleagues use. Read, in place from the run's worktree, `../../../.superpowers/sdd/phase-5b-design/a2-units.md` (the
  unit's line) and the unit's share of `a2-gap-pools.md` beside it: never copy them into the repository, the workspace
  or a row, and **no rank, no count and no pool line goes into a row, `unsure` included** (D44: CC-BY-SA-4.0). The pool
  lists candidates; you may go outside it. A Flemish form of a word the course teaches goes through the `flemish` kind
  (plan 5b3), never as a word (stoemp and speculoos are dishes, no forms). An open place never takes a word
  `test/lib/quoted.js` lists in `QUOTE_OK` (the prose cites it as foreign Dutch; the draftable ones: `jam`,
  `vrachtwagen`, `bijgevoegd`, `zeldzaam`, `merk`, `plattegrond`, `aanraden`, `kroket`): pick another.
- `nl`: a noun with its article, a verb in the infinitive, an adjective or adverb bare, a plural when the plural is what is said
  (`de kleren`). Spelled as OpenTaal or `test/data/flemish.tsv` spells it; Check refuses a form neither knows.
- `art` is `de` or `het` for a noun, exactly the article `nl` begins with, else `null`. Check holds it to
  `test/data/dehet.tsv` (where it says both, your article is the course's) and, for eleven nouns it lacks, to `VERIFIED` in
  `test/lib/dehet.js`. A noun neither knows is refused: pick another word.
- `pos`: `noun`, `name`, `verb`, `adj`, `adv`, `pron`, `prep`, `conj`, `num`, `other` (any part of speech: determiners, interjections). **A verb is typed `verb`.** Eight verbs share their stem with a
  fixed noun: `pakken` / `pak`, `delen` / `deel`, `trekken` / `trek`, `schatten` / `schat`, `regelen` / `regel`,
  `aanvragen` / `aanvraag`, `voorstellen` / `voorstel`, `remmen` / `rem`. Typed as a plural noun, the verb is refused, and so
  is the noun: never retype a verb to dodge a refusal.
- `fr` is Belgian French (septante, la farde), one line, with its article for a noun. `en` is plain English, one line,
  with no article for a noun and « to » for a verb. Several senses are separated by « / », the common one first; **a comma
  never separates two senses** (a comma inside a parenthesis is fine). A word with two unrelated senses is one row with both,
  never two rows. `fr` and `en` hold the same digits and `{…}` tokens. Write the typographic apostrophe « ’ », and no straight
  `'` or `"` in `nl` or `fr`.
- **A parenthesis in `fr` must not leave the French looking like the Dutch.** `test/lang.js` 2b compares `nl` with `fr` stripped of
  its parenthesis (more than 0.62 alike fails). `de interest` / `l’intérêt (d’un compte)` is refused; `de interest` / `l’intérêt`
  passes, and so does `de interest` / `la curiosité (d’un compte)`. Put the precision in `en`, or choose another word.
- `evidence` is `wiktionary:<lemma>`: an entry of `.cache/kaikki/senses.tsv`, spelled as the extract spells it
  (`grep -P '^<lemma>\t' .cache/kaikki/senses.tsv`), of the part of speech `pos` names, and a prefix of a word of `nl`; the
  gloss you write is the course's. **Six compounds cite their lemma:** `interimkantoor` cites `interim`, `proefperiode`
  `proef`, `webshop` `web`, `klantendienst` `klant`, `wegenwerken` `weg`, `kleren` `kleren`. **Five nouns write
  `evidence: course`:** `verhuurder`, `mutualiteit`, `fitness`, `stoemp`, `speculoos`; the Rulings accept these five by
  name (set-up, « Who rules »), their reader's verdict is `for maintainer: <reason>`; any other `course` row is ruled as it comes.
- What Check refuses in every row, so that no drafter learns it from a refusal: an `nl` that is already an item of the
  course; a word that is a form of a word the course teaches (`grote` for `groot`, `de ballen` beside `de bal`) or of a word
  another row, of this batch or another, teaches (**one unit per lemma**); **the same word as any other row, of this batch or
  another** (an open place never repeats a fixed word of its unit, nor another open place); **in an open place, a fixed
  word of any A2 unit, or a form that shares its lemma** (`de mossel` beside `koken`'s `mosselen`; the batches' `input.json`
  list them all: `grep -ho '"sample": *"[^"]*"' "<batch>"/../*/input.json`); **an `en` with the same sense as
  another row's, or as an item of the course unless the two share a French sense** (the line names the item or the row); a verb whose
  `en` does not begin with « to »; a noun whose `en` begins with an article; and, **in an open place, a word that the course's own
  prose already writes bare, the same in French and in English** (`restaurant` is one: pick another word; the fixed words are not
  held to that). Before you finish, read what other batches have drafted: `grep -ho '"nl": *"[^"]*"' "<batch>"/../*/draft.json`.
- A verdict carries `id` and `verdict` (`keep`, `dispute: <reason>`, or `for maintainer: <reason>` on a `course` row), and no
  other field.

Lines Check prints (`…` is the rest of the line; `en` likewise starts `en holds a comma …`):

```
fr holds a comma between two senses: the app splits senses on « / » only, so write « / » (a comma inside parentheses is fine)
« de schouder » is already written by row lichaam:s09: one word, one slot
en shares a sense with row <id> « <its nl> » (<its en>), which shares no French sense and no Dutch: give one of them another English, or the French they share
fr has a parenthesis, but « l’intérêt » without it still reads as the Dutch (more than 0.62 alike): test/lang.js 2b would fail …
« de mossel » shares the lemma « mossel » with « mosselen », a fixed word of unit koken: an open place never takes the lemma of a fixed word, so choose another word
« de pakken » is a form of « pak », which row koken:s23 (« het pak ») already teaches: one unit per lemma
```

The last is `pakken` typed as the plural noun of `pak`, `koken`'s `het pak` beside it. The third is the commonest: on the proof's glosses it met 60 rows of 637, each mended by an English that
names the word's own sense (a precision in parentheses is read apart).

## Reader focus

- Is `nl` the word a Flemish colleague uses at work, today? Dispute the northern word where Flanders says another, and a
  regional word passed off as general; not a word both regions say.
- Is the gloss the common sense, matching a sense of the cited lemma? Read the extract's line
  (`grep -P '^<lemma>	' .cache/kaikki/senses.tsv`) and quote it in a dispute.
- Is the article right where `test/data/dehet.tsv` says both? You decide what Flanders says.
- Is it A2 (units 35 to 56), and worth thirty reviews? Dispute a technical or literary word, and a plural or a diminutive.
- **No verb retyped to dodge a lemma refusal,** and no `en` bent (« order » for two words) to dodge the sense check.
- Register: a `u` word in a `je` unit, a word only polite or only rude; the English natural, the French Belgian. A good word
  in the wrong unit is a dispute.
- The fixed words are the maintainer's: dispute only their gloss, article or evidence, never the word. An open place's
  word is yours to dispute.
- `evidence: course` rows go to the maintainer (by rule, no retry), the five named in the Format first: your reason says
  who says the word and where. `unsure` rows first.


### Task 7: Merge words-a2, the budgets, and the A1 texts' own glosses

Class: mechanical
Ticket: {T-a2-words}
Merges: words-a2
Promises: none
Why: D44, D45 (A2's 637 places merge into `lexicon.a2.js`), D52 (`AHEAD_BUDGET` and `UNEXPLAINED_BUDGET` move at the Merge
that teaches, pinned both ways), D55 (`TEXTLESS_BUDGET` 22), D56 (an A1 text whose own gloss an A2 word now teaches names
that item, words only, through the `texts` kind as #161 did), D59 (the path title at 56 units, already in code: task 5),
the header's calls 14, 16, 17. No design in it: Merge, build, the counts that move, a scripted redraft of three words.

Files:
- Modify: `src/content/lexicon.a2.js`, `test/data/ids.tsv`, `test/data/flemish.tsv`, `src/content/texts.js` (all written by
  Merges, never by hand), `test/content.js` (the three budgets), `test/lib/quoted.js` (`SHARED_OK`, `QUOTE_OK`), `index.html`,
  `artifact.html` (built)
- Modify (fixtures, Step 7): `test/tools/fanout.js`
- Modify (only if Step 8's 6d fix is needed): `tools/content/kinds/words-a2.js` (a unit's `name.fr`); Step 9 then adds
  it too
- Test: `test/content.js`, `test/dehet.js`, `test/screens.js`, `test/lang.js`, `test/pace.js`, `test/tools/fanout.js`

Interfaces:
- Consumes: the 22 settled batches of `<WS>/drafts/words-a2` (task 6); the kinds `words-a2` and `texts`.
- Produces: 637 items (`<unit>:w<i>`), 1,795 items in all; the three budgets at the counts Step 3 prints.

Notes:
- Merge words-a2 needs all 22 batches taken (it refuses an own unit with no taken row: `Merge rewrites the file whole`) and
  runs Check on each first: allow three minutes. This task edits no row (a refused batch goes back to its controller, `batch-controller.md`).
- **The counts are the run's own.** Every 637 in this task (Steps 1, 3, 5 and 9, Interfaces) is the proof's, true when
  no row is dropped. When the Rulings dropped `<d>` rows, Merge prints `ok words-a2 <t> taken, <d> dropped` with `<t>` +
  `<d>` = 637, and `<t>` replaces 637 in Step 1's lines, Step 5's ids.tsv lines, the commit body and Interfaces; Step
  8's `/ 1795` and Interfaces' `1,795` are `<1158 + t>`. A dropped place moves the later ids of its unit, so Step 3's
  ids are the proof's too. The budgets are what Step 3 prints (the proof's: 637, 150, 22; drafters' open words may add
  to AHEAD).
- **D56.** A named Split of `texts` cuts the named rows alone (`kit.js` `split` keeps only the named ids): the 22 A2 units owed a text
  get no batch here, plan 5b4's Split cuts them, and `TEXTLESS_BUDGET` counts them until then.
- **The proof.** Copy `$T/proofs/F1fix7-merge-a2`: tasks 1 to 5 by `am -3`, then this task's commit (its patch, kept with the notes, which
  holds the hand rows' lexicon: a proof of the steps, never applied by the run). Hand rows: 637 glosses of mine (576 fixed words, 61
  open places), each batch through the new Check. Not proved: Merge on drafted rows; the AHEAD count with drafters' open words;
  `lang.js` on drafters' English.

- [ ] **Step 1: Merge words-a2.** In the run's worktree, with every batch of `<WS>/drafts/words-a2` taken: `node
      tools/content/merge.js . "<WS>/drafts/words-a2"`. Expected, exit 0, in this order (the proof's counts; Notes, «
      The counts are the run's own », when the Rulings dropped rows): `ok words-a2 637 taken, 0 dropped`, `ok
      lexicon.a2.js 637 words in 22 units`, `ok ids.tsv 637 added`, `ok flemish.tsv 2 added`. A `fail` line names the
      rows: `fail <file> <id>: …` for a row Check refuses (every row is read by now but a `change.json` row: a ruled
      row whose word, lemma or English sense another row holds; Merge then adds
      `fail words-a2 -: batch <b> does not pass Check`), `fail words-a2 <id>: stale, …` for a stale stamp,
      `fail words-a2 -: … one word, one slot` or `… one unit per lemma` from Merge's own check, for two read rows that
      share a word or a lemma (set-up). Nothing was written: report `NEEDS_RULING` with those rows (the run controller
      sends them back to their batches, set-up). Otherwise, run it a second time: `ok ids.tsv 0 added` and
      `ok flemish.tsv 0 added`, and `git diff --stat` unchanged.
- [ ] **Step 2: Build.** `sh build.sh`: `built (local only) index.html (…), artifact.html (…)` (or `built` with the
  keys, on the maintainer's machine). Expect about 1.3 MB each.
- [ ] **Step 3: The budgets (D52, D55).** Run `node test/content.js .`; it ends with five FAIL lines, the three budgets and
  `thuis` and `onderweg`, which Step 6 mends:
  ```
    FAIL: 637 élément(s) sans explication en français et en anglais, budget 0 : woordjes:w0, …
    FAIL: 150 phrases d’exemple empruntent du vocabulaire à une unité ultérieure, budget 136 — baisser le budget …
    FAIL: 22 unité(s) sans texte, budget 0 (D34 : un texte par unité) : woordjes, gaanworden, …
    FAIL: texte de thuis (unité 5) : sentence 2: « Welkom » is taught by woordjes:w33 (unit 35) …
    FAIL: texte de onderweg (unité 7) : sentence 9: « aan » is taught by woordjes:w2 (unit 35) …
  ```
  Set in `test/content.js`, each to the count its line prints: `UNEXPLAINED_BUDGET = 0` → the count (proof: 637), with the
  comment line « Merge words-a2 (plan 5b1) : ses N mots attendent leur note jusqu'au Merge des explications. » above it;
  `AHEAD_BUDGET = 136` → the count (proof: 150), its comment gaining « Les mots de words-a2 (plan 5b1) l'ont fait monter de 136 à N :
  des phrases écrites à la main dans les unités 1 à 34 employaient déjà des mots que les unités 35 à 56 enseignent. Rien n'a été
  emprunté en avant. », and the `ok(... budget …)` message's `de 61 à 129 puis à 136, comptaient` becoming
  `de 61 à 129 puis à 136 puis à N, comptaient`; `TEXTLESS_BUDGET = 0` → 22 (`const TEXTLESS_BUDGET = 22, owed`). Pinned both ways:
  set each budget one above its count, run, and see `FAIL: seulement 637 élément(s) sans explication : baisser UNEXPLAINED_BUDGET à 637
  pour verrouiller le gain`, the same with `seulement 150 phrases empruntent en avant : baisser AHEAD_BUDGET à 150 …` and
  `seulement 22 unité(s) sans texte : baisser TEXTLESS_BUDGET à 22 …`; one below, and see the three `FAIL: <count> … budget <count − 1>`
  lines (80 s a run). Restore the counts: the run now ends with the two `texte de …` FAIL lines alone. A further line
  `FAIL: même anglais « <sense> » pour deux éléments sans sens français ni néerlandais commun : <id> « <nl> » et <id> « <nl> »`
  naming two A2 items is two read rows that share an English sense, which Check leaves to this test (set-up): restore
  what Steps 1 to 3 wrote (the `git checkout --` of Step 4's fifth word), report `NEEDS_RULING` with those two rows (the
  run controller sends them back to their batches, set-up), and start again at Step 1 once the batch is settled.
- [ ] **Step 4: The fixed words the prose writes bare (call 14).** Scratch script `<WS>/tmp/bare6d4.js`, **outside the repo**,
  run from the worktree as `node "<WS>/tmp/bare6d4.js" .` (it is `test/lang.js` 6d.4 alone, which takes seconds, not the suite's hour):
  ```js
  const path = require('path'), R = path.resolve(process.argv[2]);
  const browser = require(path.join(R, 'test/lib/browser')), tree = require(path.join(R, 'test/lib/tree'));
  const { dutchWords } = require(path.join(R, 'test/lib/dutch')), Q = require(path.join(R, 'test/lib/quoted'));
  const B = browser.open({ root: R, seed: browser.SEED, now: Date.parse('2026-10-05T08:00:00Z'), byId: 'stub', media: true });
  B.NL.state.open().then(() => {
    const NL = B.NL, dutch = dutchWords(NL), named = Q.names(NL), nu = {};
    tree.visitCourse(NL.content, (v, key, where) => {
      if (!v || typeof v !== 'object' || typeof v.fr !== 'string' || typeof v.en !== 'string') return;
      if (Q.QUOTED_FIELDS.indexOf(key) < 0 && Q.HTML_FIELDS.indexOf(key) < 0) return;
      Q.bareDutch(NL, dutch, named, key, NL.content.fill(v.fr), NL.content.fill(v.en)).bare.forEach(w => (nu[w] = nu[w] || []).push(where));
    });
    Object.keys(nu).forEach(w => console.log(w + ' (' + nu[w].length + ') ' + nu[w].join(' ; ')));
    console.log('QUOTE_OK words the course teaches: ' + Object.keys(Q.QUOTE_OK).filter(w => dutch.has(w)).join(', '));
    process.exit(0);
  });
  ```
  On the proof copy it prints `club (1) patterns[2].explain`, `moment (3) patterns[21].explain ; byDutch.notes["Tot
  maandag."] ; …`, `agent (1) openTasks.g-verkleinwoord.ask`, `plan (1) byDutch.notes["tonen"]`, and nothing else, then
  `QUOTE_OK words the course teaches: pardon, uiteindelijk, slank`. Those three fixed words (unit 40, 44, 39) were
  quoted as non-course Dutch, and `test/lang.js` 6d.3 refuses an exception for a word the course teaches: **delete each
  such entry from `QUOTE_OK`** in `test/lib/quoted.js` (the proof: those three lines). For each word of the first list,
  add one entry to `SHARED_OK` in `test/lib/quoted.js`, after the line `film: …` (put a comma after it), with a free
  French reason, one line, that names the sense and the places the script printed, as the entries around it do. On the
  proof: `club`, `moment`, `agent`, `plan`. A fifth word, from a drafter's open place, means Check missed it: never
  excuse it. Restore what Steps 1 to 4 wrote (`git checkout -- src/content/lexicon.a2.js test/data/ids.tsv
  test/data/flemish.tsv test/content.js test/lib/quoted.js index.html artifact.html`: ids.tsv now pins every id, so a
  second Merge of a changed row would be refused), report `NEEDS_RULING` with that row (the run controller sends it back
  to its batch, set-up), and start again at Step 1 once the batch is settled. Otherwise, run the script again: no line,
  and an empty `QUOTE_OK` list.
- [ ] **Step 5: The tables Merge wrote.** `node test/dehet.js .` → `DE/HET : TOUT EST CONFORME`, and no `(note) VERIFIED …` line
  (`node test/dehet.js . | grep -c "(note)"` prints `0`; proof, 1 s). `git diff test/data/flemish.tsv` adds the lines `stoemp` and
  `speculoos` and nothing else; `git diff test/data/ids.tsv` adds 637 lines.
- [ ] **Step 6: The A1 texts' own glosses (D56).** From the run's worktree, with `<WS>` the run's workspace and the script
  below saved as `<WS>/tmp/redraft.js` (outside the repo, never committed):
  1. `node "<WS>/tmp/redraft.js" . "<WS>"` (script below; with no pair it lists every own gloss of `src/content/texts.js`); proof: six lines,
     `thuis sentence 2 « Welkom » = welcome / bienvenue`, `onderweg sentence 9 « aan » = to / à`, `kunnen sentence 11 « me »…`,
     `kalender sentence 2 « hang » = to hang / accrocher`, `team sentence 7 « eraan »…`, `natuur sentence 8 « langs »…`. Each text whose
     one gloss a word of the merged lexicon teaches (the `test/content.js` failures name `thuis` and `onderweg`; add `kalender`, and any
     other the six lines show a drafter taught) goes on, as `<text>=<the item's Dutch>`.
  2. `node tools/content/split.js . "<WS>/drafts/texts" thuis onderweg kalender`: one line per batch, a row each (proof:
     `units-5-6 1`, `units-7-8 1`, `units-23-24 1`).
  3. `node "<WS>/tmp/redraft.js" . "<WS>" thuis=welkom onderweg=aan kalender=hangen`: writes each batch's `draft.json` from the text's
     `current`, its one own gloss replaced by the item's id (proof: `woordjes:w33`, `woordjes:w2`, `gaanworden:w12`; yours follow the
     drafts' slots). It refuses a text with no own gloss or with two, and a Dutch no word, or two words, write.
  4. One reader on Opus, who wrote nothing of it, reads the three rows (`reader.md`) and writes each `review.json`
     (`keep`, or `dispute: <reason>`; a changed word that makes the sentence worse is disputed). You, the implementer,
     dispatch it: model `opus`, description `task 7`, told to follow `docs/agents/plan-runs/reader.md`, and given, for each
     batch, its folder, `draft.json` to read, `review.json` to write and the Check command of item 5; as its format page,
     this rule in place of `<WS>/drafts/<kind>/format.md` (none is written for `texts`): « the row is the text's `current`
     with its one own gloss replaced by the item that now teaches that word (D56); keep it unless the item's sense is not
     the sentence's ». This is the reader call 8 names; the task's own reviewer sees the same three rows again in the
     commit's `texts.js` diff. It is the run's one dispatch below an implementer (set-up, « Task 7's one reader »): name it
     in your report. A `dispute` stops the task: report
     `NEEDS_RULING` with the row and the reason (the run controller rules, D57); never redraft past it.
  5. `node tools/content/check.js "<WS>/drafts/texts/<batch>"` for each: the output ends with `ok draft.json 1 rows`, `ok review.json 1 keep, 0 dispute`. Check
     refuses any change but `words` (`a redraft changes only words`).
  6. `node tools/content/merge.js . "<WS>/drafts/texts"`: `ok texts 3 taken, 0 dropped`, `ok texts.js 3 set, 0 removed`; then `sh build.sh`.
     **No undrafted `texts` batch exists after this step** (the named Split cut only the named rows, all three now taken), which gate 11
     needs: on an undrafted batch `texts-page.js` and `reading.js` print `fail … unsettled, no draft`. `git diff src/content/texts.js` changes the three lines' one word each. Run `node tools/content/texts-page.js . "<WS>"`
     for the reading page of gate 11 (its D56 lines list each word's old gloss and new item).

  ```js
  // redraft.js — node redraft.js <repo> <ws> [<text>=<Dutch of its item> ...]
  const fs = require('fs'), path = require('path');
  const [repo, ws, ...pairs] = process.argv.slice(2), R = path.resolve(repo);
  const C = require(path.join(R, 'tools/content/lib/course')).course(R), U = C.NL.util;
  const K = require(path.join(R, 'test/lib/texts')).facts(C.NL, R);
  const own = ss => { const o = []; ss.forEach((s, k) => K.textWords(s.nl).forEach((w, i) => { if (s.words[i] && typeof s.words[i] === 'object') o.push({ k, i, w, g: s.words[i] }); })); return o; };
  if (!pairs.length) { C.units.forEach(u => own(C.NL.content.byDutch.texts[u.id] || []).forEach(x => console.log(u.id + ' sentence ' + (x.k + 1) + ' « ' + x.w + ' » = ' + x.g.en + ' / ' + x.g.fr))); process.exit(0); }
  let bad = 0;
  pairs.forEach(p => {
    const [id, dutch] = p.split('='), root = path.join(ws, 'drafts', 'texts');
    const dirs = fs.readdirSync(root, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => path.join(root, e.name));
    const batch = dirs.find(d => JSON.parse(fs.readFileSync(path.join(d, 'input.json'), 'utf8')).some(r => r.id === id));
    const items = C.sources.filter(s => s.kind === 'word' && U.norm(U.bare(s.nl)) === U.norm(dutch));
    if (!batch || items.length !== 1) { console.log('fail ' + p + ': ' + (!batch ? 'no batch holds the text' : items.length + ' words write « ' + dutch + ' »')); bad++; return; }
    const input = JSON.parse(fs.readFileSync(path.join(batch, 'input.json'), 'utf8')), row = input.find(r => r.id === id);
    const sentences = JSON.parse(JSON.stringify(row.current)), o = own(sentences);
    if (o.length !== 1) { console.log('fail ' + p + ': the text has ' + o.length + ' own glosses'); bad++; return; }
    sentences[o[0].k].words[o[0].i] = items[0].id;
    const file = path.join(batch, 'draft.json'), have = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
    fs.writeFileSync(file, JSON.stringify(have.filter(r => r.id !== id).concat([{ id, stamp: row.stamp, sentences }]), null, 1));
    console.log('ok ' + id + ': « ' + o[0].w + ' » now names ' + items[0].id + ' « ' + items[0].nl + ' » (was « ' + o[0].g.en + ' »)');
  });
  process.exit(bad ? 1 : 0);
  ```
- [ ] **Step 7: Four fixtures of the kit's suite that Merge turns red** (`test/tools/fanout.js`; header call 17). All are fixtures, so
  they are refactors: the suite staying green is their check.
  - The words-a2 case « noms » copies the real `flemish.tsv`, which now lists *stoemp* and *speculoos*, so `ok flemish.tsv 2 added`, the
    `stoempje`/`geld` refusal and the file's size all fail. After `beforeA2(WF);` in that case add `const FT0 = path.join(WF, 'test', 'data', 'flemish.tsv');`,
    `const NLC = String.fromCharCode(10);` and `fs.writeFileSync(FT0, text(FT0).split(NLC).filter(l => !/^(stoemp|speculoos)\t/.test(l)).join(NLC));`
    (comment: « Merge words-a2 a écrit stoemp et speculoos dans le vrai flemish.tsv : la copie les retire, pour que son Merge les ajoute. »), and, if
    a check of that case counts the entries of the real `test/data/flemish.tsv` (as `SP.readFlemish(path.join(ROOT, 'test', 'data', 'flemish.tsv')).size + 2` does), drop its `+ 2`; a check that counts from the copy's own file, read after those lines (`flBefore + 2`), keeps it.
  - The examples case that wants « club » refused (`Mag ik twee pistolets voor de club?`, the line `'ni un mot que le cours écrit nu en français et en anglais'`)
    now meets a course word. Use *date*, as the grammar case does: model `Mag ik twee pistolets voor de date?`, expected `the model: « date » would become Dutch of the course, and units[23].blurb writes it bare in French and in English (test/lang.js 6d.4)`.
  - The decoys case `rule('overleven:w0', { decoys: ['slank', 'hai'] })` takes *slank* as a `QUOTE_OK` word the course lacks; Merge teaches it
    and Step 4 deletes its entry. Write `'zeldzaam'` for `'slank'` there and in the expected line (`decoy « zeldzaam »: « zeldzaam » would become Dutch of the course, and test/lang.js 6d.3 then refuses its QUOTE_OK exception (test/lib/quoted.js)`);
    *zeldzaam* is a `QUOTE_OK` key no A2 unit teaches (if a drafter's open place takes it, pick another key the Step 4 script's last line does not list).
  - Task 3's cases l and m (`de club` at the open place `sport:s20`, and `de club` at the fixed place `sport:s13`,
    sample `club`, built with task 3's helpers `atF` and `NOUN`, or whatever names your task 3 block gave them) take
    *club* as a free word the prose writes bare; `SHARED_OK` now excuses it. Replace `de club` / `'club'` by `de
    restaurant` / `'restaurant'` in both calls, `club` by `restaurant` in any name the block gives them, the expected
    line by `« restaurant » is written bare in French and in English by the course's prose (byDutch["open.phrases"]["De
    soep is te zout."].ask): test/lang.js 6d.4 would fail once the word is in the course; choose another word` and
    `(club)` by `(restaurant)` in the case's name (no A2 unit teaches it and `SHARED_OK` has no entry for it). Run `node
    test/tools/fanout.js .` (about 5 minutes under the default 480 s limit, task 1's): `KIT CONFORME`, at the count task
    3 ended with (866 on the replay, 860 on the writer's proof).
- [ ] **Step 8: Run what the task touches, one at a time, each in the background into a file** (`run-notes.md`; other suites share
  the machine, so the times are upper bounds): `node test/content.js .` → `CONTENU CONFORME` with the three budget lines at the counts
  (`explications    <U> / 1795 …(budget <U>)`, `séquence        <A> / 1518 …(budget <A>)`, `textes          34 / 56 unités …`);
  `node test/screens.js .` → `1102 checks, SCREENS OK`, its title line `« De A1 à A2, en 56 unités » sur 56 cartes ; …` (D59: task 5 derives it),
  and task 5's line `  le jour où une unité A2 arrive : frontière 34, reached 34, le texte de l’unité 34 ouvert` unchanged (units 36 to 56 now
  stay shut in it);
  `node test/lang.js .` → `LANGUE CONFORME` (one run, an hour or more under load; it is the first to read the new units' English names, and the four
  fixed words' `SHARED_OK` reasons; if 6d trips on a unit name, the fix is the unit's `name.fr` in `tools/content/kinds/words-a2.js`
  (6d.4 needs the word bare in both languages), then Merge again, and never an entry in `SHARED_OK`; `name.en` is in the rows'
  stamp (`stamp` in `tools/content/lib/words.js`, task 1), so changing it makes that unit's rows stale and Merge refuses them:
  a trip only `name.en` can mend is `NEEDS_RULING`; after the fixes, rerun the suite alone); `node test/pace.js . 300 one groot` and `node test/pace.js . 200 one` →
  `AUCUN PROBLÈME` (task 4's bound judges groot alone). The full suite is the verifier's.
- [ ] **Step 9: Commit.** `git add` the files of « Files » only (no scratch file); message, no attribution line:
  `feat(content): Merge words-a2, the budgets it moves and the A1 texts' own glosses (#{T-a2-words})`, with the measured counts in its
  body (637 words in 22 units; `AHEAD_BUDGET` 136 to N, `UNEXPLAINED_BUDGET` 0 to 637, `TEXTLESS_BUDGET` 0 to 22; the texts redrafted).
  The set-up has already replaced the ticket placeholder with the issue's number (set-up, « Tickets »). Add
  `tools/content/kinds/words-a2.js` too if Step 8 changed it.

Done when: `node test/content.js .` prints `CONTENU CONFORME` with the three budget lines, and no undrafted `texts`
batch exists; `node test/dehet.js .` has no `(note)` line; `test/screens.js`, `test/lang.js`, `test/pace.js` and the
kit's suite (`KIT CONFORME`, at the count task 3 ended with) pass; the second Merge adds nothing; and `git status` shows
only the files of « Files ». The implementer's report names the texts redrafted and the three budgets, and the task
controller's return carries them on its `OPEN:` line as `for Rulings: texts redrafted (task 7): <ids>; AHEAD_BUDGET <A>;
UNEXPLAINED_BUDGET <U>; TEXTLESS_BUDGET <T>` (the gate's Ask reads them in Rulings: set-up, « The gate's numbers »).
After the verifier's pass, the task controller writes `suite length task 7: <s> s` in its ledger entry: the difference
in seconds of `stat -c %Y "<WS>/tmp/verify.sh" "<WS>/tmp/suite.txt"`, run right after that pass, before any later
verifier rewrites them.


### Task 8: FAN explanations, the new words

Class: fan-out
Ticket: {T-a2-words}
Kind: explanations
Drafting after: 7
Split: node tools/content/split.js . "<WS>/drafts/explanations"
Check: node tools/content/check.js "<WS>/drafts/explanations/<batch>"
Merged by: task 9
Reader model: opus
Why: D44 (every word has its explanation in both languages), D49 (this plan writes the notes of the 637 new words; the
rest of A2 is 5b3's and 5b4's), D52 (`UNEXPLAINED_BUDGET` stands at task 7's count until task 9 merges these rows) and D53
(readers on Opus).
Split reads the course at HEAD, after task 7's commit, and `.cache/kaikki/belgian.tsv`, which the set-up wrote (without it:
`fail explanations -: the kind's split threw: .cache/kaikki/belgian.tsv is missing: run node tools/content/kaikki.js .`; exit 1).
It cuts the sources that lack a note in both languages and only those: the 637 words of units 35–56. No A2 word has a
Flemish form yet (`be.js` is 5b3's), so every row is of this kind and none of `explanations-be`: a row writes no decoys, and
`labelled` is the only lead on Flanders. Batches are numbered, whole units of at most 40 rows (a longer unit is a batch
alone), and a batch is never cut inside a unit. Counted on the proof copy's real course (`<batch> <rows>`, then the unit):

```
notes-1 44 woordjes    notes-2 36 gaanworden  notes-3 25 lichaam     notes-4 27 tijdstip    notes-5 30 karakter
notes-6 28 praten      notes-7 33 liefde      notes-8 37 dingen      notes-9 30 huren       notes-10 26 verbinden
notes-11 25 gezond     notes-12 25 werkzoeken notes-13 30 geld       notes-14 25 project    notes-15 25 gemeente
notes-16 30 koken      notes-17 25 overleg    notes-18 31 auto       notes-19 25 sport      notes-20 30 klachten
notes-21 20 afval      notes-22 30 nieuws
```

22 batches, 637 rows, each unit one batch, in the course's order. The run's own Split prints these same 22 lines: the
units' sizes are fixed by the targets (task 6). Every row has `be: null`, `note: null`, `also: []`, `vlaams: false`,
`right: null`; `siblings` (same sense, A1 items included) and `labelled` vary with the drafted glosses (on the proof's hand
glosses: 26 rows with a sibling, 14 `labelled`). A drafter reads the course's notes for its siblings in `src/content/notes.js`.
No task between this one and task 9 changes a word's `meaning`, `note` or `also`, which the stamp covers.

**The proof.** Copy `$T/proofs/F2-copy`: F1's copy cloned (`17b7ad0`, plan 5b1's tasks 1–5 as first written, task 7), because
`task-7.patch` does not apply over the fixed 1–5 with `am -3`; the fixed 1–5 change nothing the kind reads. It holds F1's 637 hand rows, so the rows with a sibling or
`labelled` are the proof's. Run there: the Split above (14 s), the four rows, 28 probe rows, one fault each (the rules below): 27 refused
with the rule's reason, one good row accepted; and the 637 notes through Check (task 9).

## Format

```json
[
  {"id": "lichaam:w1", "stamp": "e6ba599f", "note": {"fr": "Un nom neutre : « het gezicht ». Le pluriel est « gezichten ».", "en": "A neuter noun: “het gezicht”. The plural is “gezichten”."}, "also": []},
  {"id": "huren:w7", "stamp": "c80563f7", "note": {"fr": "Le mot des étudiants flamands pour leur chambre louée près de l’école : « op kot zitten ».", "en": "The Flemish students’ word for a rented room near school: “op kot zitten”."}, "also": []},
  {"id": "karakter:w22", "stamp": "bd43622b", "note": {"fr": "« Zenuwachtig » est son proche synonyme : les deux se disent d’une personne tendue.", "en": "“Zenuwachtig” is its close synonym: both describe a tense person."}, "also": ["zenuwachtig"]},
  {"id": "woordjes:w9", "stamp": "043a9fc7", "note": {"fr": "S’emploie seul comme réponse : « Precies ! » (exactement).", "en": "Works alone as an answer: “Precies!” (exactly)."}, "also": [], "unsure": "the extract also gives a Belgian sense, seemingly: left out of the note, is that right?"}
]
```

(These four rows, as this array, passed Check on the proof copy with an all-keep review: `ok draft.json 4 rows`, `ok review.json 4 keep, 0 dispute`.
Their stamps are the proof copy's; copy your own input row's.)

- One row per input row, in `draft.json` (a JSON array), in its order. Copy `id` and `stamp`, then give `note` and
  `also`; no other field except `unsure` (a row you doubt: one line, why; Check still checks it and the reader reads it
  first). `note` is `null` and `also` is `[]` on every input row: these words were merged without either. `siblings`
  lists the other items of the same sense, A1's included: read their notes in `src/content/notes.js` and their `also` in
  `src/content/also.js`, and agree with them.
- `note` says what `meaning` does not: the article a French speaker would guess wrong, a plural, a separable verb, the past
  participle of a verb that has no `ge-`, a false friend, the register (`u` or `je`), or how Flanders says it **only** when
  `labelled` or the row's own forms back it: no Flemish form is invented (5b3 writes them). Check refuses a note that only
  repeats the meaning, not one that rewords it: the reader does.
- `note` is `{"fr": …, "en": …}`: the same note in two languages, each one line of at most 160 characters and two
  sentences outside quotes, with no `<` and no straight `"`. The apostrophe is `’`, never `'`. Digits and `{naam}`,
  `{stad}`, `{bedrijf}` are the same on both sides; a default name is written as its token, never itself.
- **Quotes hold whole Dutch words, nothing else:** « … » in `fr`, “…” in `en`, every mark paired, no quote inside a
  quote, no empty one, and both sides quote the same Dutch. Each quoted word is one that OpenTaal or `test/data/flemish.tsv`
  knows, or one of the row's own forms (`nl`, `also`). A translation goes in parentheses, unquoted. **An ending is not a word:** Check refuses an affix whose letters OpenTaal does not know as a word (« -teit », « -tje », « -ieën ») and lets through one whose letters it does (« -ie », « -eren », « -lijk »); `test/lang.js` lets all of them pass. When in doubt, quote a whole word of the family.
- **The course's own Dutch is never left bare.** A word the course teaches, A2's included (« lichaam »), written outside
  quotes in `fr` and in `en` alike is refused: quote it, or say it another way. The same holds for a word that would
  become course Dutch through an `also` form. Check sees this only for a form already in another row or in the course; a
  word that only this row's own `also` would add is not seen, so quote it.
- Outside quotes, no French function word in `en` (le, la, et, est, avec…), no English one in `fr` (the, and, is, with…).
  « Kunde » is « kunt ge » run together: a note that quotes « kunde » beside « u » also quotes « kunt ge ». « Hoe lang » is
  never written in two words, even as an error: the duration is « hoelang ».
- `also` lists the other Dutch forms the typed exercise should accept for this word in this sense, `[]` for none: one form
  per entry (no `/`, no `;`, no comma in a word), a noun with its article, each token spelled as OpenTaal or `flemish.tsv`
  spells it. Check refuses the Dutch itself, a form twice, a form that is another item's Dutch unless that item is a
  sibling, a decoy of `decoys.js`, and a form that would become course Dutch which `test/lang.js` then refuses (a `QUOTE_OK`
  word, or one the prose writes bare in both languages). A new `also` is read whole.
- A verdict carries `id` and `verdict` (`keep` or `dispute: <reason>`), and no other field.

Check cannot see, and the reader reads: a reworded meaning, a wrong plural or participle, an unbacked claim about Flanders, a
sibling's note that disagrees, and a note that writes bare, in `fr` and in `en` alike, a word of its own new `also`.

## Reader focus

- `unsure` rows first.
- Does the note teach what `meaning` does not? A paraphrase passes Check: dispute it.
- Is the grammar right: article, plural, past participle (`ge-` or not), separable prefix? A wrong form in a note teaches the
  error to every learner. The article is the one `nl` carries.
- Does the quoted Dutch hold up: grammatical, and used as the note says?
- A claim about Flanders needs `labelled` or the row's own forms behind it; no invented Flemish. The `evidence: course` words
  of unit 50 (« de stoemp », « de speculoos ») take a note like any word.
- Are `fr` and `en` the same note, each natural in its own language, Belgian French?
- Every `also` is read whole: is it right for this word in this sense, and not a Flemish form or a near word? It becomes a
  right answer.
- Siblings agree: the same sense, the same note and `also`, A1's items included (`src/content/notes.js`,
  `src/content/also.js`).
- Check lets these through; dispute each: `&` or `&amp;` in a note, two spaces or a tab, a quoted digit, a `{naam}`
  token in an `also` form, the same new `also` form on two rows that are no siblings, and a quoted ending whose letters
  OpenTaal knows as a word (« -lijk », « on- »).


### Task 9: Merge explanations

Class: mechanical
Ticket: {T-a2-words}
Merges: explanations
Promises: none
Why: D44, D49 (the notes of the 637 new words, written by task 8's drafters and settled by their readers), D52 (the count of
items still owed a note, `UNEXPLAINED_BUDGET`, which task 7 raised to the words it merged, goes down to what this Merge leaves
owing, pinned both ways). No design in it: Check, Merge, build, the budget, the named suites. `tools/content/merge.js` writes
each row's note into `src/content/notes.js` and its « on dit aussi » forms into `src/content/also.js`.

Files:
- Merge writes: `src/content/notes.js` (one entry per taken row), `src/content/also.js` (one per row with an `also`)
- Build writes: `index.html`, `artifact.html`
- Modify: `test/content.js` (the two lines of the « explications » block after its comment « Un Merge qui enseigne de nouveaux
  mots… »: the one-line comment and `const UNEXPLAINED_BUDGET = <N>;`, as task 7 left them)
- Test: `test/content.js`, `test/lang.js`, `test/typed.js`, `test/tools/fanout.js`

Interfaces:
- Consumes: the 22 settled batches of `<WS>/drafts/explanations` (`notes-1` … `notes-22`, task 8), `tools/content/merge.js`.
- Produces: `UNEXPLAINED_BUDGET` at the count Merge leaves owing: 0 if every row is taken. No new export.

Notes:
- **Merge needs every batch settled.** It reads all 22 batches of `split.txt`, and a row with no draft, no review, or no
  ruling is `unsettled`: it prints one `fail explanations <id>: unsettled, no draft` line per such row, exits 1 and writes
  nothing (measured: with 1 of 22 batches drafted, 617 such lines, `git status` clean). A row the maintainer ruled `drop` is
  settled and leaves its word without a note: that word is what the budget then counts.
- **Run Merge once.** The kind stamps `be`, `meaning`, `note` and `also`, and Merge writes the note: a second run prints
  `fail explanations <id>: stale, stamped <a> at Split, the source now stamps <b>` for every row it wrote, exits 1, writes
  nothing. To start over: `git checkout -- src/content/notes.js src/content/also.js test/content.js index.html
  artifact.html`.
- **The budget's arithmetic.** Merge words-a2 left N items owed (`UNEXPLAINED_BUDGET = N`, task 7: the words it merged, 637 if
  every place was filled). This Merge takes T rows and drops D (`ok explanations T taken, D dropped`), so it leaves
  `N − T`, and the budget goes to what `test/content.js` prints (0 if T = N). Both ways: one above fails with « seulement … baisser
  UNEXPLAINED_BUDGET à N−T », one below with « budget … ». At 0 the one below is `-1`.
- **The proof.** Copy `$T/proofs/F2-copy` (task 8 says how it was made), its commit over F1's task 7: `patches/task-9.patch`.
  **It holds 31 hand notes and 606 placeholder notes (`Se dit « <nl> ».`) standing for the drafters' 637, and F1's hand
  rows' built pages: the run never applies it.** Hand rows: all 20 of `afval` (`notes-21`) and 11 from other units (precies,
  beide, trekken, nerveus with an `also`, het kot, de arts, de pot, het witloof, eens, de baan, pardon), in 10 batches of a
  named Split, merged first (`ok explanations 31 taken`, 606 left owing: the budget pinned both ways at 606); the 606 others
  by a plain Split, placeholder notes, Check on each batch, then Merge (`606 taken`: the budget pinned both ways at 0).
  Not proved: real drafted rows; the rows' `lang.js` result beyond what placeholders and hand rows say.

- [ ] **Step 1: Check each batch again.** `for b in notes-1 … notes-22: node tools/content/check.js "<WS>/drafts/explanations/$b"`
  (the list is `<WS>/drafts/explanations/split.txt`): every line `ok`, exit 0 each. Any `fail` line: stop,
  `NEEDS_RULING`.
- [ ] **Step 2: Keep the numbers from before.** `node test/content.js . > "<WS>/tmp/content-9-before.txt"`: exit 0, with
      `  tables          be 123, open.phrases 102, notes 1136, decoys 100, also 42 ; be, note, also hors du lexique` and
      `  explications    637 / 1795 élément(s) sans explication dans les deux langues (budget 637)` (proof: also `18763
      contrôles, CONTENU CONFORME`; the run's counts are its own, and both `637` are task 7's N, and `1795` is 1158 +
      N). Any `FAIL`: stop, it is not this task's.
- [ ] **Step 3: Merge.** `node tools/content/merge.js . "<WS>/drafts/explanations"`. Expected, exit 0:
  `ok explanations <T> taken, <D> dropped`, `ok notes.js <T> set, 0 removed`, `ok also.js <a> set, 0 removed` (`<a>` the rows with
  a kept `also`). Proof, by Merge of the 31 hand rows then of the 606 placeholders: `ok explanations 31 taken, 0 dropped`,
  `ok notes.js 31 set, 0 removed`, `ok also.js 1 set, 0 removed`, then `ok explanations 606 taken, 0 dropped`,
  `ok notes.js 606 set, 0 removed`, `ok also.js 0 set, 0 removed`. A `fail … unsettled` or `stale` line writes nothing: stop,
  `NEEDS_RULING`.
- [ ] **Step 4: Build, and see the old budget refuse the gain.** `sh build.sh`: last line `built (local only) index.html
      (<n> bytes), artifact.html (<n> bytes)`. `node test/content.js .`: exit 1, with `  FAIL: seulement <N−T>
      élément(s) sans explication : baisser UNEXPLAINED_BUDGET à <N−T> pour verrouiller le gain` and `  explications   
      <N−T> / <1158 + N> … (budget <N>)`. Proof (606 left): `seulement 606 … à 606` and, after the 606 placeholders,
      `seulement 0 … à 0`, `tables … notes 1773, decoys 100, also 43`, `19401 contrôles, 1 ÉCHEC(S)`. That is the red.
- [ ] **Step 5: Set the budget.** In `test/content.js`, the two lines (match on content, and keep the line ends the file has: LF in a clone with `core.autocrlf` `input`, CRLF in the proof copies)
  ```js
    /* Merge words-a2 (plan 5b1) : ses <N> mots attendent leur note jusqu'au Merge des explications. */
    const UNEXPLAINED_BUDGET = <N>;
  ```
  become, with `<n>` the count Step 4 printed (proof: 0)
  ```js
    /* Merge explanations (plan 5b1) : il reste <n> élément(s) sans note. */
    const UNEXPLAINED_BUDGET = <n>;
  ```
  The block's first comment (« Un Merge qui enseigne… redescend à 0 au Merge des explications ») and the two `ok(` lines stay.
  `node test/content.js .`: exit 0, `  explications    <n> / <1158 + N> … (budget <n>)`, `CONTENU CONFORME`.
- [ ] **Step 6: Pin it both ways.** Set `<n> + 1`, run `node test/content.js .`: exit 1, one line
  `  FAIL: seulement <n> élément(s) sans explication : baisser UNEXPLAINED_BUDGET à <n> pour verrouiller le gain`. Set `<n> − 1`
  (`-1` when `<n>` is 0), run: exit 1, one line `  FAIL: <n> élément(s) sans explication en français et en anglais, budget <n−1> : …`.
  Restore `<n>`. (Proof, 60 s a run, at 606 and at 0: those lines, `18795` and `19401 contrôles`.)
- [ ] **Step 7: The notes' quotes and bare Dutch, alone (seconds).** Scratch script `<WS>/tmp/six-d.js`, **outside the repo** (save the block without its two-space indent), run from any folder as
  `node "<WS>/tmp/six-d.js" "<repo>"` (`<repo>` the worktree's path; it reads its first argument as the repo root): it is `test/lang.js` 6d.3 on the notes and 6d.4 on the whole course, which the suite
  takes an hour to reach:
  ```js
  const path = require('path'), R = path.resolve(process.argv[2]);
  const browser = require(path.join(R, 'test/lib/browser')), tree = require(path.join(R, 'test/lib/tree'));
  const { dutchWords } = require(path.join(R, 'test/lib/dutch')), Q = require(path.join(R, 'test/lib/quoted')), spelling = require(path.join(R, 'test/lib/spelling'));
  const B = browser.open({ root: R, seed: browser.SEED, now: Date.parse('2026-10-05T08:00:00Z'), byId: 'stub', media: true });
  B.NL.state.open().then(() => {
    const NL = B.NL, dutch = dutchWords(NL), named = Q.names(NL), S = spelling.open(R, NL), notes = NL.content.byDutch.notes;
    const foreign = [], unpaired = [], nu = [], shared = new Set();
    let n = 0, fields = 0;
    Object.keys(notes).forEach(nl => ['fr', 'en'].forEach(l => {
      const t = notes[nl][l]; if (typeof t !== 'string') return; n++;
      const side = notes[nl][l === 'fr' ? 'en' : 'fr'];
      const other = typeof side === 'string' ? Q.quotedSegments(NL, side).map(q => NL.util.norm(q)) : [];
      const r = Q.foreignQuotes(NL, t, dutch, q => other.indexOf(NL.util.norm(q)) >= 0 && spelling.tokens(q).every(w => S.known(w) || dutch.has(w)));
      if (!r.paired) unpaired.push(nl + ' ' + l);
      r.foreign.forEach(q => foreign.push(nl + ' ' + l + ' « ' + q + ' »'));
    }));
    tree.visitCourse(NL.content, (v, key, where) => {
      if (!v || typeof v !== 'object' || typeof v.fr !== 'string' || typeof v.en !== 'string') return;
      if (Q.QUOTED_FIELDS.indexOf(key) < 0 && Q.HTML_FIELDS.indexOf(key) < 0) return;
      fields++;
      const r = Q.bareDutch(NL, dutch, named, key, NL.content.fill(v.fr), NL.content.fill(v.en));
      r.shared.forEach(w => shared.add(w));
      if (r.bare.length) nu.push(where + ' [' + r.bare.join(', ') + ']');
    });
    console.log('6d.3 notes read ' + n + ', foreign quotes ' + foreign.length + ', unpaired ' + unpaired.length);
    foreign.slice(0, 8).concat(unpaired.slice(0, 8)).forEach(x => console.log('  ' + x));
    console.log('QUOTE_OK words the course teaches: ' + (Object.keys(Q.QUOTE_OK).filter(w => dutch.has(w)).join(', ') || 'none'));
    console.log('6d.4 fields read ' + fields + ', bare ' + nu.length);
    nu.slice(0, 8).forEach(x => console.log('  ' + x));
    console.log('SHARED_OK entries now too many: ' + (Object.keys(Q.SHARED_OK).filter(w => !shared.has(w)).join(', ') || 'none'));
    process.exit(0);
  });
  ```
  Expected: `6d.3 notes read <2 × notes>, foreign quotes 0, unpaired 0`, `QUOTE_OK words the course teaches: none`, `6d.4 fields
  read <f>, bare 0`, `SHARED_OK entries now too many: none` (proof, 1 s: `3546`, `2563`). A foreign quote or a bare word is a row Check
  let through: `git checkout -- src/content/notes.js src/content/also.js test/content.js index.html artifact.html`,
  report `NEEDS_RULING` with that row (the run controller sends it back to its batch, set-up), and start again at
  Step 1 once the batch is settled.
- [ ] **Step 8: The suites, one at a time.** In the background, into `<WS>/tmp/`, each alone: `node test/tools/fanout.js .` (limit
  480 s since task 1; the writer's proof printed `860 contrôles, KIT CONFORME`, about 260 to 310 s: expect the count task 7
  ended with, 866 on the replay, and read the pass as `KIT CONFORME`); `node test/typed.js .` (an `also` was set; the
  writer's proof printed `63963 contrôles, 0 en échec`, 634 s beside a lang run, the replay `66359`, 423 s: the count follows
  the notes, read the pass as `0 en échec`); and last `node test/lang.js . >
  "<WS>/tmp/lang-9.txt"` (about two hours; 116 and 122 minutes measured; wait with `docs/agents/plan-runs/wait-suite.sh`; proof: `34320 contrôles, LANGUE CONFORME`, `guillemets      0 citations hors du néerlandais du cours (exigé : 0), 10 exceptions`, `néerlandais nu  2563 champs lus en deux langues, 17 exceptions`, 116 minutes beside another lang run). Each: exit 0,
  no `FAIL`. `sh build.sh` again leaves `git status` unchanged. Not `sh test/run-all.sh`: the gate's and task 10's runs cover it.
  `fanout.js` reads the course. If it prints a FAIL that names `slank` (the decoy case) or `club` (task 3's bare-word case), or one that is not this
  task's, that is a fixture task 7 should have moved, not this task's: stop, `NEEDS_RULING`.
- [ ] **Step 9: Commit.** `git add src/content/notes.js src/content/also.js index.html artifact.html test/content.js`, then the commit
  message `feat(content): Merge explanations: the notes of A2's words; UNEXPLAINED_BUDGET at the count it leaves owing, <n> (#{T-a2-words})`,
  no trailer. `git show --numstat HEAD`: five files (four when Step 3 printed `ok also.js 0 set`: `src/content/also.js` is then
  unchanged and `git add` stages nothing for it), its last line `2	2	test/content.js` (the stat graph would print `4 +-`).

Done when: Step 1 printed only `ok` lines; Merge printed `ok explanations <T> taken, <D> dropped` and `ok notes.js <T>
set, 0 removed`; `node test/content.js .` exits 0 with `  explications    <n> / <1158 + N> … (budget <n>)` and `CONTENU
CONFORME`, and refuses `<n> + 1` and `<n> − 1`; Step 7 prints no foreign quote and no bare word; `fanout.js`, `typed.js`
and `lang.js` exit 0 with no `FAIL`; the commit holds the five files (four when no `also` was set) with no trailer.
`<n>` is 0 when no row was dropped. The task controller's return carries `for Rulings: UNEXPLAINED_BUDGET <n> (task 9)`
on its `OPEN:` line (set-up, « The gate's numbers »); after the verifier's pass, it writes `suite length task 9: <s> s`
in its ledger entry: the difference in seconds of `stat -c %Y "<WS>/tmp/verify.sh" "<WS>/tmp/suite.txt"`, run right
after that pass, before any later verifier rewrites them.


### Task 10: Docs: CLAUDE.md, TESTING.md
Class: mechanical
Ticket: {T-a2-words}
Promises: none
Why: D45, D52, D55, D60, calls 19 and 20. The plan changed what the docs say (A2's words by a second kind, the grand
cours of 1,950 items over 300 days, three budgets, the Path title's levels, `lexicon.a2`) and made the suite longer than
the sixty minutes `test/hooks.js` pins the cut-off wait to. Docs only, plus pinned numbers in `hooks.js` and two comments
of `pace.js`; nothing under `src/`, so no build output. Tasks 1 and 4 already did the fanout limit and `run-all.sh`'s comment.

Files:
- Modify: `test/hooks.js` (the comment before `LONGEST_SUITE_MIN`, the constant, `WORDS`, the regexp on `CLAUDE.md`'s sentence)
- Modify: `docs/agents/plan-runs/run-controller.md` (« After a cut-off, wait … minutes first », and « up to … minutes on the
  maintainer's desktop »), `one-session.md` (« (… minutes' wait »), `task-controller.md` (« for up to an hour »)
- Modify: `CLAUDE.md` (« The suite takes about … », and « The `words` kind's Merge … » in Conventions)
- Modify: `TESTING.md` (five rows, four paragraphs and the first « Encore ouvert » bullet: Steps 4 and 5)
- Modify: `README.md` (the file list, `src/content/` line), `test/pace.js` (two comments of task 4)
- Test: `test/hooks.js` (red, then green)

Interfaces:
- Consumes: the ledger's notes `suite length task 7: <s> s` and `suite length task 9: <s> s` (the task controller writes
  them after the verifier's pass, call 19); `test/content.js`'s three budgets as tasks 7 and 9 leave them; the groot and
  `one` pace lines of task 9's verifier suite.
- Produces: `<L>`, the longest suite in minutes (rounded up), and a wait `<W>` in minutes, the same everywhere.

Notes:
- **The suite's length (call 19).** `<L>` = the longer of the two ledger notes, in minutes, rounded up. `<W>` = the next
  multiple of ten above `<L>`, written in words in the docs (`seventy`, `eighty`, `ninety`); `<L in words>` is `<L>`
  itself (`seventy-five`). A note missing, or `<L>` of 60 or less (the red of Step 1 cannot happen), or `<L>` of 90 or
  more: stop and hand it to the run controller (D57); do not guess. After task 10's verifier passes, the task controller
  notes `suite length task 10`: longer than `<W>` minutes, the task controller returns `needs ruling` with the note, and
  the run controller dispatches task 10 again with it as the ruling; given that ruling, the task controller opens a fix
  round (`task-controller.md` step 6) whose implementer raises `<L>` and `<W>` in the files « Files » names, in one new
  commit, instead of carrying on from step 3; longer than `<L>` only, it stays a note.
- **The CI figure (call 20).** `CLAUDE.md` says: `The suite takes about <L to the nearest ten, half up, in words> minutes on
  the maintainer's desktop; it took about forty on CI before plan 5b1.` and `hooks.js`'s regexp says exactly that. Nobody
  measures CI here: the draft pull request's first CI run gives the new figure, and the maintainer writes it in.
- **`hooks.js` reads a wait as one of its `WORDS` or as digits.** `WORDS` stops at `ninety` with no `eighty` (an absent
  word reads 0 and fails): Step 1 adds `eighty: 80`.
- **Edit across line ends.** `TESTING.md` wraps near 90 columns and the checkout may be CRLF: some anchors span a line end
  (`les` / `guillemets`, `la suite` / `échoue`, `sont` / `les 1 048`). Match across it and keep each file's line endings.
- **Counts come from the run, not from this part.** `<N>` = `éléments au catalogue` of the groot block, `<A>` = `arriéré
  maximum`, from task 9's verifier suite with
  `awk '/CHARGE SUR 300 JOURS/{f=1} f&&/arriéré maximum|éléments au catalogue|tout rencontré le jour/{print} /vérifications/{if(f)exit}' "<WS>/tmp/suite.txt"`;
  `<M>` = the `éléments au catalogue` the same awk prints with `200 JOURS` (any non-groot block gives the course's size:
  read one only), which is also the course's size in the last bullet of Step 5. The three budgets:
  `grep -n "UNEXPLAINED_BUDGET =\|TEXTLESS_BUDGET =\|AHEAD_BUDGET =" test/content.js`; `<U7>` is what task 7 left in
  `UNEXPLAINED_BUDGET`, `<U9>` what task 9 left. The word count of A2 (`<637>` below) is the `<n>` of task 7's Merge line
  `ok words-a2 <n> taken`. `<date>` is the day task 9's verifier suite ended (`date -r "<WS>/tmp/suite.txt" +%F`, read
  before task 10's own verifier rewrites the file), written in French as the paragraph's old date is (`3 novembre 2026`).
  `TESTING.md` writes a number of four digits or more with a space before its last three (`1 952`).
- **The order is the proof**: `hooks.js` first (red), then the docs (green).

- [ ] **Step 1: Pin the new length, red.** In `test/hooks.js`: `const LONGEST_SUITE_MIN = <L>;`; the comment above it adds
  the new measure (« plan 5b1 : <m> min <s> s ») beside the #153 ones; add `eighty: 80` to `WORDS`; the regexp on
  `CLAUDE.md` says `The suite takes about <L in words, nearest ten, half up> minutes on the maintainer's desktop; it took about forty on CI before plan 5b1\.`.
  Run `node test/hooks.js .`: `<L>` is above 60, so the old wait of 60 fails and exactly two checks do:
  `cut-off wait    60 min (run-controller.md), 60 min (one-session.md)`, then
  `FAIL: run-controller.md attend après une coupure plus longtemps que la plus longue suite mesurée` and
  `FAIL: CLAUDE.md donne la durée mesurée de la suite`, `2 CHECK(S) FAILED`, exit 1.
- [ ] **Step 2: Move the waits, green.** `run-controller.md`: `wait <W in words> minutes first` and `for up to <L in
  words> minutes on the maintainer's desktop (#153)`; `one-session.md`: `(<W in words> minutes' wait`; `task-controller.md`:
  `up to an hour, and in phase` becomes `up to <L in words> minutes, and in phase`; `CLAUDE.md`: the sentence, as the
  CI note says. `node test/hooks.js .` prints `cut-off wait    <W> min (run-controller.md), <W> min (one-session.md)`, no
  `FAIL`, `ALL CHECKS PASSED`, exit 0.
- [ ] **Step 3: `CLAUDE.md`, Conventions.** Replace the three lines of « The `words` kind's Merge … » (from that
  sentence to `test/data/ids.tsv`.) with: « The Merges of the `words` and `words-a2` kinds
  (`tools/content/kinds/words.js`, `words-a2.js`, both built by `tools/content/lib/words.js`) each write another file
  whole: `src/content/lexicon.a1c.js`, the units 13 to 34, and `src/content/lexicon.a2.js`, the units 35 to 56, with
  their words, from the kind's `UNITS` and the accepted rows. Each appends the new words' lines to `test/data/ids.tsv`;
  `words-a2`'s also adds a line to `test/data/flemish.tsv` for each Flemish form its units assume (`stoemp`,
  `speculoos`). » The two sentences after it (« The same rule … », « With that workspace gone … ») stay.
- [ ] **Step 4: `TESTING.md`, pace.** `pace.js` row: `200 jours simulés` becomes `200 jours simulés (300 pour le grand
  cours)`; `une seule séance, sur un cours grossi à au moins 1 160 éléments` becomes `une seule séance, 300 jours, sur un
  cours grossi à au moins 1 950 éléments`; `et tout est rencontré assez tôt pour que ce plafond juge quelque chose` becomes
  `et, chez le grand cours seul, tout est rencontré au plus tard 45 jours avant la fin (le jour 255 sur 300), assez tôt
  pour que ce plafond juge quelque chose`. « L'arriéré d'un cours de phase 4 »: before `993 sur 1 192 éléments` put
  `sur 200 jours, `, and after `731 sur 1 172 (plafond 879) avec la séance qui suit l'arriéré` add `; sur 300 jours, 1 729
  sur 1 988 avec 22 places fixes (plafond 1 491, tout rencontré le jour 283, la suite échoue : le rouge de la tâche 4,
  compté alors, avant les mots d'A2) et <A> sur <N> (plafond <⌊0,75·N⌋>) avec la séance qui suit l'arriéré`. « Ce plafond a
  une limite »: `Si tout n'est plus rencontré au jour 155, la suite échoue : c'est la simulation qu'il faut allonger.` becomes
  `Le grand cours tourne donc 300 jours, et lui seul juge que tout est rencontré 45 jours avant la fin : s'il ne l'est
  qu'après le jour 255, la suite échoue (les trois autres gardent 200 jours, sans cette borne).` (`Sur 1 580 éléments, 200
  jours ne suffisent plus` stays.) « L'apprenant du grand cours apprend en partie des copies »: `ses 1 172 éléments (comptés
  le 3 novembre 2026 par `node test/pace.js . 200 one groot`) sont les 1 048 du cours, et 124 repris` becomes `ses <N>
  éléments (comptés le <date> par `node test/pace.js . 300 one groot`) sont les <M> du cours, et <N − M> repris`. Check
  `grep -n "200 one groot\|1 160 éléments\|au jour 155" TESTING.md` prints nothing.
- [ ] **Step 5: `TESTING.md`, the guards and the counts owed.**
  - `tools/fanout.js` row, after `un second Split qui ne recoupe pas une unité fondue ;`: ` `words-a2`, bâti par la même usine
    (`tools/content/lib/words.js`) sur les 22 unités de 35 à 56, son Split sur le cours d'avant et son Merge (qui récrit
    `lexicon.a2.js`, ajoute à `ids.tsv` et à `flemish.tsv`) ; la garde du lemme des deux genres (un lemme n'est enseigné
    qu'une fois : la forme d'un mot du cours ou d'une autre ligne est refusée, comme un mot écrit par deux lignes ou un même
    sens anglais dans deux lots ; une place libre ne prend ni un mot fixé d'une unité du genre, ni un mot qui en
    partage le lemme, lu dans les seules natures où le mot fixé a un sens propre (« de stem » reste libre à côté de
    « stemmen », dont le nom n'est que « plural of stem », mais « de rede » est refusé par « reden », nom qui a un
    sens propre et dont une entrée dit « plural of rede ») ; et Merge refuse ce que Check n'a pas vu), les noms de
    `VERIFIED` et les deux plats de l'unité 50, et un mot ouvert que la prose du cours écrit nu dans les deux langues
    (6d.4 de `lang.js`) ;`; and `les quatre
    fichiers qu'un Merge écrit entiers (`lexicon.a1c.js`, ` becomes `les cinq fichiers … (`lexicon.a1c.js`, `lexicon.a2.js`, `.
  - `dehet.js` row, after `sur la fiche **et** dans ses phrases d'exemple`: ` (les noms que le Wiktionnaire ignore,
    vérifiés à la main, sont dans `VERIFIED` de `test/lib/dehet.js`, avec leur raison : le Check des genres `words` et
    `words-a2` le lit aussi)`.
  - `content.js` row, after `qui le manque, lui seul, `: `que les trois budgets d'un plan (`UNEXPLAINED_BUDGET`,
    `TEXTLESS_BUDGET`, `AHEAD_BUDGET`) valent le compte qu'ils épinglent dans les deux sens, `.
  - `screens.js` row, before its closing ` |`: `; le titre du parcours, qui nomme le niveau du cours (« Level A1 ») ou, dès
    qu'une unité d'A2 s'y trouve, du premier au dernier (« From A1 to A2 »), avec le nombre d'unités, en français et en anglais`.
  - « Certains de ces contrôles portent un budget »: `136 phrases d'exemple` becomes `<AHEAD> phrases d'exemple
    (`AHEAD_BUDGET`)`, `<AHEAD>` being what task 7 set. Only if `<AHEAD>` is above 136, after `l'ont révélé.` add `Il est
    monté une troisième fois, de 136 à <AHEAD>, avec les mots d'A2 (plan 5b1, D52), qui en empruntent d'autres.`, and
    `Le premier a fait deux exceptions` becomes `Le premier a fait trois exceptions`; at 136 or below, add nothing.
    `Les leurres, les explications et les guillemets n'en ont plus` becomes
    `Les leurres et les guillemets n'en ont plus` and, after the `lang.js` sentence
    (`(une traduction va entre parenthèses).`), add `Les explications et les textes n'en ont un que le temps
    d'un plan : `content.js` exige l'explication de chaque élément en français et en
    anglais et son texte de chaque unité, mais le Merge qui enseigne les mots d'A2 les laisse dus jusqu'au Merge de leurs
    explications (`UNEXPLAINED_BUDGET`, <U7> au Merge des mots, <U9> après) et jusqu'à celui des textes du plan 5b4
    (`TEXTLESS_BUDGET`, <T> unités). Ces deux-là, et `AHEAD_BUDGET`, sont épinglés dans les deux sens.` (`<T>` is
    `TEXTLESS_BUDGET`'s value in `test/content.js`.)
  - First « Encore ouvert » bullet: `1158 éléments, tous de niveau A1 ; les unités 13 à 34 ont leurs mots` becomes `<M>
    éléments, de niveau A1 et A2 ; les 22 unités d'A2 (35 à 56) ont leurs <637> mots (Merge words-a2 du plan 5b1) et leurs
    explications (Merge explanations du plan 5b1), mais ni grammaire, ni conversations, ni phrases, ni exemples, ni formes
    flamandes, ni tâches libres, ni texte avant les plans 5b2 à 5b4 ; les unités 13 à 34 ont leurs mots`. If task 9 leaves a
    count owing (`<U9>` is not 0), write `et, sauf <U9> éléments, leurs explications (`UNEXPLAINED_BUDGET`)` instead of
    `et leurs explications (Merge explanations du plan 5b1)`.
- [ ] **Step 6: `README.md` and `test/pace.js`'s comments.** `README.md`, the `src/content/` line: after `lexicon.a1c (écrit par
  le kit)` add `  lexicon.a2 (écrit par le kit)`. `test/pace.js`, the two comments task 4 wrote, which state measures taken on the
  A1 course (it now holds about 1 800 items and `grow` copies units until 1 950, so groot's size is no longer 1 988):
  `éléments (1 988 comptés) :` becomes `éléments (1 988 comptés avant les mots d'A2) :`; in the block « La séance suit
  l'arriéré », `aujourd'hui groot, sur 1 988 éléments et 300 jours, monte à 1 349 (plafond` / `1 491)` becomes `avant les mots
  d'A2, groot, sur 1 988 éléments et 300 jours, montait à 1 349 (plafond` / `1 491)`, and `300 jours sur 1 988 éléments, où
  les` / `22 places fixes montent à 1 729 (plafond 1 491) et ne rencontrent tout que le jour 283.` becomes `300 jours sur
  1 988 éléments (comptés avant les mots d'A2), où les` / `22 places fixes montaient à 1 729 (plafond 1 491) et ne
  rencontraient tout que le jour 283.` (comments only; no code line changes). Those quoted fragments are the wording of the
  writer's copy: task 4 pinned what the two comments say, not their words, so match them by their measures (`1 988`, `1 349`,
  `1 729`, `283`) in the comment above `GROOT_ITEMS` and in the one above the exhaustion check, and make the same change
  (counted before A2's words; present tense to past) in the words task 4's commit wrote. `node --check test/pace.js` prints nothing.
- [ ] **Step 7: Commit.** `git add CLAUDE.md README.md TESTING.md test/hooks.js test/pace.js docs/agents/plan-runs`; message:
  `docs: the Merge-written files, TESTING.md's pace, budgets, A2 guards and screens row, README's file list, and the suite's new length (#{T-a2-words})`,
  its body giving the two measured lengths, `<L>` and `<W>`, and that the CI figure is dated « before plan 5b1 » because
  no CI run of this course exists yet.

Done when: `node test/hooks.js .` ends `ALL CHECKS PASSED`; `grep -n "sixty minutes\|fifty-four\|an hour" docs/agents/plan-runs/run-controller.md docs/agents/plan-runs/one-session.md docs/agents/plan-runs/task-controller.md` finds nothing of the old waits; `grep -n "200 one groot\|1 160 éléments\|au jour 155" TESTING.md` prints nothing; `grep -n "lexicon.a2" README.md` prints the file-list line; `node --check test/pace.js` prints nothing; the verifier's suite is green and its `suite length task 10` note is no longer than `<W>` minutes.

**The proof.** `notes-G10.md` (« G10fix »): the copy, the stand-ins, the quoted lines. `hooks.js` alone reads `CLAUDE.md`, `TESTING.md`, `README.md` or `docs/agents/`. Not proved: the `awk` on a real suite, the ledger notes.


### Task 11: GATE: the learner pass in Edge, the reading page, the budgets

Class: gate
Ticket: none
After: 1, 2, 3, 4, 5, 7, 9, 10
Show: export LEARNER_PASS_CHANNEL=msedge; echo "## build"; sh build.sh 2>&1; git status --short index.html artifact.html 2>&1; echo "## days"; node tools/learner-pass/days.js . 2>&1; echo "## corners"; node tools/learner-pass/corners.js . 2>&1; echo "## sweep"; node tools/learner-pass/sweep.js . 2>&1; echo "## rules"; node tools/learner-pass/rules.js . 2>&1; echo "## reading"; node tools/content/reading.js . "<WS>" 2>&1; node tools/content/texts-page.js . "<WS>" 2>&1; echo "## budgets"; node test/content.js . 2>&1 | grep -E "^  (explications|séquence|textes) |contrôles|FAIL|CRASH"
Ask: « Does `## build` of <WS>/tmp/gate-11.md hold one `built …` line and nothing under it? Is there a `PROBLEM:` line in `## days`, `## corners`, `## sweep` or `## rules`, or a line starting `fail ` under `## reading`? Does `## days` end with `THE STUDY DAYS PLAY THROUGH`, `## corners` with `LISTENING, CONVERSATION AND CHALLENGE PLAY THROUGH`, `## sweep` with `EVERY TAP DOES SOMETHING` and `## rules` with `EVERY RULE SHEET OPENS`? Does `## corners` hold 10 `CONVERSATION <id>` blocks, each ending `finished after`, and does `## rules` open with `RULES 22 (`? Under `## reading`, are three kinds listed (`## words-a2`, `## explanations`, `## texts`), and does each count line, `<n> rows: <t> taken, <d> dropped.`, match that kind's rows in the ledger (the Batches table; for `texts`, the units task 7's Rulings name), `<n>` the sum of their `Rows`, `<t>` the sum of their `Kept`, `<d>` = `<n>` − `<t>`; and does `texts-page.js`'s count line read `<k> texts: <k> taken, 0 dropped.` with its `<k>` the same? Does `## budgets` hold `explications    <U> / <1158 + t> ` ending `(budget <U>)`, `séquence        <A> / 1518 ` ending `(budget <A>)`, `textes          34 / 56 unités, 2958 mots, 5 mots hors cours au plus chacun`, no `FAIL:` line, and end with a line `<n> contrôles, CONTENU CONFORME`, where `t` is the `taken` of `## words-a2`'s count line (637 when nothing is dropped), `U` the `UNEXPLAINED_BUDGET` task 9 left and `A` the `AHEAD_BUDGET` task 7 set, each as the Rulings record? » The run controller answers it, on the maintainer's behalf (D58), as task 11's « Then » says.
Answer to: Rulings

Why: the maintainer asked on 25 October 2026 for a hands-on learner pass in a real browser before every learner's check (D58). This is the last of plan 5b1 before its draft pull request into `phase-5b`. `## build` rebuilds first: tasks 7 and 9 committed both outputs and task 10 touches docs alone, so a file `git status` lists means a task left them stale. The four scripts play `index.html` in Edge dressed as an iPhone (`tools/learner-pass/README.md`), one `PROBLEM:` line per fault, the closing line last. They play from day 1, so units 35 to 56 are 22 more cards on the path behind unit 34, and what they check is that every screen still works with them; A2's words are read on `## reading`, and played in a browser only from 5b4's backup (D54). `reading.js` is the maintainer's reading list (D15): per kind a count line, every row its kind marks to read whole, every row ruled, and 1 in 10 of the others, at least 10 per kind (header, call 9); it runs each batch's Check again, so a `fail` line means a kind changed after its Merge. `texts-page.js` prints the A1 texts task 7 redrafted (D56), each whole, with a line per word whose item changed. `## budgets` is the counts that stand owed: pinned both ways, so a moved count prints a `FAIL:` line.

Notes:
- **`--kind` is not in Show.** `reading.js --kind words-a2` and `--kind explanations` print every row (637 words, and their notes), not a sample; the list is the sample D15 asks for. Add them to Show only if the maintainer asks for the whole.
- Show needs `tools/learner-pass/node_modules` (the set-up's `npm ci --ignore-scripts` there) and Edge; `<WS>` is the absolute path `run.md` gives. Show is one `sh` line: the run controller writes it to `<WS>/tmp/gate-11.sh` and runs `sh "<WS>/tmp/gate-11.sh" > "<WS>/tmp/gate-11.md" 2>&1` (`run-notes.md`, « The shell »). It takes about 25 minutes (under load on the copy: `## days` 240 s, `## corners` 289 s, `## sweep` 430 s, `## rules` 95 s, build 13 s, `test/content.js` 53 s; reading 2 s): never run beside the suite, `wait-suite.sh` first.
- **What moves, and what does not.** Fixed (proved with four A2 words, not 637): the Ask's pins, `1518` (it holds while no A2 word brings an example sentence: task 7 adds none),
  `34 / 56` (once task 7 sets `TEXTLESS_BUDGET` to 22), `2958` (the redraft changes words, never sentences), `RULES 22 (27 chips …)` and 10 `CONVERSATION` blocks (23 `finished after` lines on the copy). Moving: the byte counts; the `DAY` lines, cards and days played; the turns; the sweep's `TAPPABLE PER SCREEN (<n>)` and its `leerpad`, `lezen` and `lezen-text` counts; `<n> contrôles`.
- The reading list is the maintainer's to read after the run (D15, header « Who rules »): the final report gives `<WS>/tmp/gate-11.md`'s `## reading` and `## texts` as its path; the PR body says the list exists, without a path.

**The proof.** Copy `$T/proofs/G11-gate`: base `237192f` (= `17b7ad0`'s archive), patches 1 to 5 by `am -3` (all apply; `1dc537d` last), playwright-core by `npm ci --ignore-scripts`, Edge. The A2 words are not merged, so: `## days` ran on that tree, as it is (no hand row), exit 0, no `PROBLEM:`, last line `THE STUDY DAYS PLAY THROUGH`. Then four hand rows merged and built, in a workspace `G11-ws2` made by `node tools/content/split.js . "<WS>/drafts/words-a2" woordjes:s08 woordjes:s09 gaanworden:s10 gaanworden:s12` (the named Split cuts only its ids: `woordjes 2`, `gaanworden 2`), rows *gewoon*, *precies*, *gooien*, *hangen* written as a drafter would (evidence `wiktionary:<word>`), `review.json` keep, `check.js` `ok` on both batches, `merge.js` `ok words-a2 4 taken, 0 dropped` / `ok lexicon.a2.js 4 words in 2 units` / `ok ids.tsv 4 added`. On that tree, one at a time: `## rules`, `RULES 22 (27 chips on the leerpad; the course lists 22 rules on 27 unit cards)`, closing line, no `PROBLEM:`; `## corners`, 10 `CONVERSATION` blocks, 23 `finished after`, closing line; `## sweep`, `TAPPABLE PER SCREEN (379)`, closing line. The D56 redraft by hand: `node tools/content/split.js . "<WS>/drafts/texts" kalender` cut `units-23-24 1` (a named Split cuts only its named rows: the outline's « it also cuts the 22 A2 units » is not so, see notes-G11), the row written from `current` with sentence 2's own gloss `{"fr":"accrocher","en":"to hang"}` replaced by `gaanworden:w1`, `check.js` `ok`, `merge.js` `ok texts 1 taken, 0 dropped` / `ok texts.js 1 set, 0 removed`. `## reading` on that workspace, exit 0: `reading.js` listed `## texts` `1 rows: 1 taken, 0 dropped. Listed: 0 ruled, 1 read whole, 0 sampled of 0 others.` and `## words-a2` `4 rows: 4 taken, 0 dropped. Listed: 0 ruled, 0 read whole, 4 sampled of 4 others.`; `texts-page.js` printed `1 texts: 1 taken, 0 dropped. …`, `Taken. 107 words, 1 outside units 1 to 24.` and under `Words whose item changed from the course's text:` the line ``- sentence 2, `hang`: was its own gloss, now gaanworden:w1 « hangen » (to hang · pendre)``. `## budgets` on the same tree with the budgets at 0 and 136 (task 5's): `FAIL: 4 élément(s) sans explication … budget 0`, `FAIL: 137 phrases d’exemple empruntent …, budget 136`, `FAIL: 2 unité(s) sans texte, budget 0` and `16916 contrôles, 3 ÉCHEC(S)`; with the three pinned to 4, 137 and 2 (a scratch edit, reverted): `  explications    4 / 1162 élément(s) sans explication dans les deux langues (budget 4)`, `  séquence        137 / 1518 phrases empruntent en avant (budget 137)`, `  textes          34 / 36 unités, 2958 mots, 5 mots hors cours au plus chacun`, `16916 contrôles, CONTENU CONFORME`. Not proved: the real 637 rows, `explanations` and its reading (task 8's rows do not exist yet), `textes 34 / 56`, `1158 + t`, and `UNEXPLAINED_BUDGET`, `AHEAD_BUDGET` at their real values; the `gh pr create` line (nothing on GitHub).

Then: a Rulings line for the gate (its question, the answer, « (on the maintainer's behalf) »), and the gate `done`, except in the first branch:
- **Show cannot start:** `Cannot find module 'playwright-core'`, or Playwright's error naming the `msedge` channel, under a script's heading. The set-up is incomplete, not a fault: no subagent, no Rulings line. The run stops, the run controller sends the maintainer the error lines (push notification), and the gate stays `in progress`.
- **Every check holds.** The answer is « nothing ». The Rulings line copies the three count lines, the three budget lines and the `contrôles` line, and says that the reading list (the words' sample, the notes' sample, the redrafted texts) stays on the maintainer's reading list (D15): `<WS>/tmp/gate-11.md`. No script says whether a word's French is right or a text natural. Then the draft pull request (below).
- **`## build` lists a file.** One task controller (`sonnet`, description `task 11`) commits the two rebuilt files alone (`git add index.html artifact.html`), no red test (the build is the check), verified as the fix loop's step 3; the Rulings line names it; Show again into `<WS>/tmp/gate-11-closing.md`.
- **A script with no closing line, or a missing block** (fewer than 10 `CONVERSATION` blocks, one without `finished after`, no `RULES 22 (`); a crash prints only its error. A fault to confirm, as a `PROBLEM:` line, with its last lines.
- **A `fail ` line under `## reading`, or a count line off the ledger.** The workspace changed after its Merge: the Rulings line names kind, batch and line. One task controller (`sonnet`, description `task 11`) has its implementer run `node tools/content/merge.js . "<WS>/drafts/<kind>"` in the run's worktree, then `test/content.js`, `test/lang.js` and `test/tools/fanout.js`, each alone, and `sh build.sh`, and commits what Merge changed and both outputs; Show again into `<WS>/tmp/gate-11-closing.md`. If Merge changes nothing, the Batches row is wrong: no commit, and the Rulings line quotes Merge's `ok` line.
- **`## budgets` with a `FAIL:` line, `<k> ÉCHEC(S)`, a pinned line off the Ask, or no `contrôles` line.** The tree moved after task 9. A `FAIL:` naming `UNEXPLAINED_BUDGET` goes to task 9's notes (a note lost), `TEXTLESS_BUDGET` to task 7's texts, `AHEAD_BUDGET` to task 7's words (a changed row): a fault to confirm, quoted, never a budget raised (`test/content.js` says « jamais le lever »).
- **`PROBLEM:` lines and faults: the fix loop (D58).** One background subagent (`sonnet`, description `task 11`) confirms each by hand as `tools/learner-pass/README.md` (« Reading a fault ») says, in at most 10 lines: `harness` or `app` and why. A `harness` verdict goes in the Rulings line with its reason. An `app` fault is fixed in this run, one at a time, not only filed:
  1. A test that fails on the old code, first (`CLAUDE.md`), its line quoted; for a fault only a browser sees, `test/tools/learner-pass.js` when it is a judge, else the one script's `PROBLEM:` line on the old code.
  2. The fix by the file's owner. A word or a note: its row in place in `<WS>/drafts/<kind>/<batch>/draft.json` (or `retry.json`, `change.json`, as the row's ruling says), then `node tools/content/check.js "<WS>/drafts/<kind>/<batch>"` and the kind's Merge again (Check does not re-check a reader's `keep`: the Rulings line names the row and its edit); a word changes through its row, never to another Dutch word. Code in `src/` or `tools/learner-pass/` by an implementer on `sonnet`.
  3. `sh build.sh`; the test files the fix touches or names, each alone, green; the one script again, alone: its closing line, no `PROBLEM:`. Verified and reviewed as any task (`task-controller.md`), then committed with what Merge changed and both outputs.
  4. Show again whole into `<WS>/tmp/gate-11-closing.md` (the run file's `Learner pass:` line), then `-closing-2.md`, each answered the same way, until one prints no `PROBLEM:` or `fail ` line and every closing line. A fault that survives its second fix needs a decision.
  The Rulings line lists each fault, its verdict and the commit that fixed it.
- **A decision no document holds** (a note whose claim is in doubt, a change to `src/core/`, a stored field, the scheduler): not guessed. The run controller writes the question in the Rulings line, tells the maintainer with a push notification and carries on: the gate is `done`, the fault named in the Rulings line, the final report and the pull request.
- **The draft pull request, last: once the gate is `done` and the closing review (`run-controller.md`, « After the last
  task ») has run, with its `closing` task, if any, `done` (and, if it changed `src/`, the Show again into
  `<WS>/tmp/gate-11-closing.md` that the run file's `Learner pass:` line asks for).** The run controller checks `git
  status --short` is empty and `git push origin HEAD:phase-5b1` is up to date; one plain subagent (`sonnet`, description
  `task 11`) writes `<WS>/tmp/pr-5b1.md` from the ledger and the last closing Show: what the plan did in four lines (the
  kind `words-a2`, the lemma check, 22 units with their words and notes, the places past unit 34), the counts as
  printed, the Rulings it holds, and that the reading list (the words' sample, the notes' sample, the redrafted texts)
  is the maintainer's to read, kept outside the repository. No local path in the body, the title or any commit, and no
  attribution line of any kind: no `Co-Authored-By`, no « Generated with » line. Then `gh pr create --repo
  dahyousef/Vlaams --draft --base phase-5b --head phase-5b1 --title "Phase 5b1: A2's words (#12)" --body-file
  "<WS>/tmp/pr-5b1.md"`, and `gh pr view --json baseRefName,isDraft` must say `phase-5b` and `true`: never into `main`.
  The maintainer's yes for this one push and this one draft pull request is the set-up decision « Branches »; it is not
  a yes to mark it ready or to merge, which the maintainer does.
