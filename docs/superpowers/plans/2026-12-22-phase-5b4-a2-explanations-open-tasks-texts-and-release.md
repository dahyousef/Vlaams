# Phase 5b4 — A2's explanations, open tasks, texts and the release — Implementation Plan

> **For agentic workers:** this plan runs with `docs/agents/plan-runs/run-controller.md`, Mode: one session
> (`one-session.md`). A run controller hands one code-lane task at a time to a task controller, runs the drafting
> lane's fan-out tasks beside it, and runs gates 13 and 15; do not use a skill's controller loop. Implementers read
> `docs/agents/plan-runs/run-notes.md` before their brief; where the notes and a command here differ, the notes win.
> The maintainer's decisions are D42–D56 (`docs/superpowers/plans/2026-12-05-phase-5b-design-sitting.md`), plan
> 5b1's D57–D60, plan 5b2's D61–D65, plan 5b3's D66–D70 and this plan's D71–D76. Steps use checkbox (`- [ ]`)
> syntax for tracking.

**Goal:** the last of phase 5b's four plans, which take the course to A2 (D42, D53), and phase 5b's release. Units
35 to 56 get what units 13 to 34 got in plan 4d (D49): every explanation and decoy they owe, so that the counts of
items still owed them go back to 0 and the demand for zero comes back (D52); an open task for each of A2's 29 rules
and for three of each unit's five phrases, the 66 this plan names (D73); and one text each, 22 texts of at least 100
words, read whole by the maintainer (D50, D55). Every row is drafted in the kit's drafting lane and read by another
agent than its drafter. Then phase 5b ships once (D53, D54): the run's pull request into `phase-5b`, the release pull
request `phase-5b` → `main`, the run's own learner pass on its Vercel preview, and a backup for the maintainer's
learner check there, which the run makes and never commits. The merge into `main` is the maintainer's. A1's files
are not rewritten (D44).

**Architecture:** four short code-lane tasks first, each unlocking one fan-out. Task 1 runs the two explanations
Splits on today's course and changes only one comment of `tools/content/lib/explain.js` (#179); the format text and
the reader line of #179 are in the fan-outs, tasks 5 and 7. Task 2 gives the `open` kind
A2's 29 rules and 66 phrases, and cuts A2 two whole units a batch, phrases and rules together, so that no batch is
larger than a drafter can read (a gap measured, « Calls made while writing », 1). Task 3 puts the texts' floor of 100
words from unit 35 in one function of `test/lib/texts.js` that the suite and the `texts` kind's Check both call
(D50). Task 4 lets the learner pass play a URL instead of a local folder, and adds two scripts: `backup.js`, which
makes D54's backup with the app's own code, and `release.js`, which plays D54's check as the learner will. Four
fan-outs follow, each with its Merge: explanations-be (5, 6: `DECOY_BUDGET` back to 0 in `main`'s form,
`UNEXPLAINED_BUDGET` pinned at what it leaves owing), explanations (7, 8: `UNEXPLAINED_BUDGET` back to 0 in `main`'s
form), open (9, 10) and texts (11, 12: `TEXTLESS_BUDGET` back to 0 in `main`'s form). Gate 13 shows the maintainer
the 22 merged texts whole. The docs (task 14), the closing review, then gate 15: the learner pass in Edge, the
reading page, every budget at 0, and the release. Nothing in `compose()`, the scheduler, a stored record, a reset or
sync changes.

**Tech Stack:**
- Plain browser JavaScript, concatenated by `build.sh`; no bundler, no runtime dependency.
- Node test suites in a `vm` sandbox (`test/lib/browser.js`), the tools' suites in `test/tools/`, the kit's own pins
  in `test/hooks.js`.
- The content kit, `tools/content/`: Split, Check, Merge over one module per kind. The explanations kinds' Splits
  and Checks read Kaikki's `.cache/kaikki/belgian.tsv`; the set-up fills `.cache/` from the files plan 4c pinned,
  never from the network (ADR 0005). Every Check reads `test/data/nl-words.txt.gz` (OpenTaal) and
  `test/data/flemish.tsv` through `test/lib/spelling.js`.
- The learner pass, `tools/learner-pass/`, through `playwright-core`, in Edge on this desktop
  (`LEARNER_PASS_CHANNEL=msedge`).
- `gh` for the ticket and the two pull requests; Vercel builds the release pull request's preview.

**Spec:**
- GitHub issue #12, « New vocabulary every day, English by default, and content to B1 », as amended on 5 December
  2026: « A2 » (Implementation Decisions), « Where a budget replaces a demand for zero » and its sentence on counts
  still owed « their notes, decoys or text » (Testing Decisions), and the learner check on the release preview.
- The design sitting `docs/superpowers/plans/2026-12-05-phase-5b-design-sitting.md`: D42–D56, and « What 5b4 must
  cover (explanations, open tasks, texts, release) » and « What the plans must not do » in its hand-off.
- Plan 4d, `docs/superpowers/plans/2026-11-12-phase-4d-explanations-open-tasks-and-release.md`: the same work for
  units 13–34, D30–D33, and its release gate. Plan 5a, `docs/superpowers/plans/2026-12-01-phase-5a-lezen.md`: the
  `texts` kind, D34–D41, its texts gate and its release gate. Plans 5b1 to 5b3: the run's verify, review and closing
  as they ran.
- ADR 0002 (counts, never percentages), ADR 0003, ADR 0005 (the kit, offline); `GLOSSARY.md`. ADR 0006: no task
  touches a reset, `base`, `ENGINE_EPOCH` or sync.
- Decisions not reopened: D9–D20 (`docs/superpowers/plans/decisions-2026-10-25.md`), D21–D33 (plans 4b to 4d),
  D34–D41 (`docs/superpowers/plans/2026-12-01-phase-5-design-sitting.md`), D42–D70.
- The tickets: `{T-a2-release}` (every task), #179 (task 1), #193 (tasks 6 and 8, only « item » in the lines they
  rewrite). Each task names its own.

## The maintainer's decisions

D42–D56 were each answered « Yes » at the design sitting of 5 December 2026; each row below is a summary, and the
design file holds the full text. D15, D19, D33 and D34–D36 are older decisions D49 and D50 carry into A2; D39 sets
README's « À venir ». D71–D76 were asked while this plan was written, one at a time with a recommendation, on
22 December 2026; the answer is quoted. The last column is this plan's tasks.

| D | Answer | Task |
|---|---|---|
| D15 | Read whole by the maintainer: new Flemish forms, sentences written for the course, ruled rows; the rest sampled (`tools/content/lib/reading.js`). D17 adds every written translation. | 5, 7, 9, 11, 15 |
| D19 | What can be tested before drafting is tested first: each kind's Split runs on the real course and the real files in its own task, and its counts go in the ledger. | 1, 2, 3 |
| D33 | Plan 4d picked 3 of each new unit's 5 phrases for an open task, « a frame that holds for any learner, no token », 66 in all; the plan named them and the `open` kind's `PHRASES` took them. | 2 |
| D34–D36 | *Lezen*: one text per unit, written for the course in its Flemish register, at most 150 words, both translations written together, at most five words from outside units 1 to *n*, each glossed; readers on Opus; every text read whole by the maintainer. The text of unit *n* opens once the frontier has passed unit *n*. | 3, 11, 12, 13 |
| D39 | README's « À venir »: *Lezen*; then A2; then *Missions* and long-form listening; then B1 → B2. | 14 |
| D44 | A2's content goes to A2's own files where a kind writes a file whole. No A1 file is rewritten: `lexicon.a1.js`, `lexicon.a1b.js`, `lexicon.a1c.js`, `grammar.js`, `grammar.a1c.js`, `scenarios.js`, `scenarios.a1c.js`, `phrases.a1c.js`. | all |
| D49 | Explanations, decoys and open tasks for units 35–56, made as phase 4d made them for 13–34. *Explanations:* every A2 item gets its explanation in English and French, and every item with a Flemish form gets its decoys; readers on Opus. *Open tasks:* one per new rule (29), plus three of each unit's five phrases (66), picked by D33's test; readers on Opus. The maintainer reads whole what D15 names. | 1, 2, 5–10 |
| D50 | One text per unit, 35 to 56 (22), through the `texts` kind; D34–D36 unchanged, with one exception, the floor: at least 100 words from unit 35, while 80 stays for units 7 to 34. | 3, 11, 12, 13 |
| D52 | (2) `UNEXPLAINED_BUDGET` and `DECOY_BUDGET` came back for the phase, each pinned both ways at what each Merge leaves owing, and both are back to 0 through the explanations Merges, before the release pull request. (3) `HOLLOW_BUDGET` stays 3 and may not rise. (1) `AHEAD_BUDGET` rises only at an A2 Merge that teaches: none of this plan's teaches. | 6, 8, 10, 12, 15 |
| D53 | Four plans in phase 4's order, each one session with its drafting lane, on its own branch, merged into `phase-5b`, released once into `main` by the maintainer. Readers on Opus for every kind of this plan. Measured: plan 4d, the same work for units 13–34, cost 36.2M weighted over 16.3 h. Who rules is asked again at each plan (D71). | set-up, 5, 7, 9, 11, 15 |
| D54 | The learner's check is made on the release pull request's Vercel preview, before the maintainer merges it. Plan 5b4 makes a preview backup with the app's own code: units 1 to 45 met and none due, nothing of 46 to 56, no personal data; handed over on a private page, never committed. On the phone, in a private tab on the preview link: « Continue without an account », paste the backup, one session (unit 46's new items), three A2 texts from different units (35 to 45). The run plays the same preview as a learner first. | 4, 15 |
| D55 | The units still owed their text are counted (`TEXTLESS_BUDGET`, 22 after 5b1), pinned both ways, and back to 0 after Merge texts, before the release pull request. | 12, 15 |
| D71 | Question 1, who rules on rows still disputed after the second reader (recommended: the run controller, as D57, D61, D66, so one session): « Yes ». The run controller rules on the maintainer's behalf; the plan runs as one session (`one-session.md`), with its drafting lane; the maintainer reads every ruled row after the run on the reading page (D15). | set-up, 5, 7, 9, 11 |
| D72 | Question 2, who answers gate 15's closing check (recommended: the run controller, as D67): « Yes ». No `PROBLEM:` line means « nothing »; otherwise a Sonnet subagent confirms each line by hand (`tools/learner-pass/README.md`, « Reading a fault »), and every confirmed fault is fixed in the run before the release question. The 22 texts (gate 13) and the release question stay the maintainer's. | 15 |
| D73 | Question 3, who picks D49's 66 phrases (A: this plan names them now, by D33's test, one Opus agent picking and another checking; B: the run controller picks them in the run; recommended A): « A ». Task 2's brief names them: three of each unit 35–56's five phrases, each a frame that holds for any learner, no token. | 2, 9 |
| D74 | Question 4, the tickets (recommended: none besides #179, except #193's « item » for « élément » in the count lines of `test/content.js` this plan rewrites anyway): « Yes ». #179 goes in task 1; the decoy and explanation count lines say « item(s) » when tasks 6 and 8 put them back at 0. #170, #171, #184–#186, #191, #192, #194 and the rest of #193 stay out. | 1, 6, 8 |
| D75 | Question 5, how the run and the phone reach the release pull request's preview, which Vercel Authentication protects (a: a Deployment Protection Exception for `phase-5b`'s preview domain, which the maintainer adds when the release pull request opens and removes after the merge, no secret; b: a shareable link; c: Protection Bypass for Automation; d: the maintainer signs in on the phone, the run's own pass then cannot reach it; recommended a): « A ». Gate 15 gives the maintainer the numbered steps with direct links; the run's pass plays the preview through `LEARNER_PASS_URL` with no header and no secret; no credential is written anywhere. | 4, 15 |
| D76 | Question 6, the duration of the plan's writing (as planned: 9 suites in its replay, after each code-changing task and at the end; or faster, 5 suites; recommended as planned): « Go 9 ». | — |

## How far to trust this plan

**What was proved.** Tasks 1 to 15 were applied from this text, in plan order, by five Sonnet agents that wrote none of
it (tasks 1 to 4; 5 to 8; 9 and 10; 11 to 13; 14 and 15), on a throwaway clone, with a stand-in for the commit that will
carry this plan. Where a finding changed an earlier task's text, the main session made the change on that task's commit
and rebuilt the later ones over it. #197 was merged into `phase-5b` during the rehearsal: the chain was then rebased from
`2c662e8` onto `21d2d45`, today's base. Two commits conflicted, tasks 2 and 14, on `TESTING.md`'s `fanout.js` row and the
comment of the kit test's limit, and were settled as task 14's Notes say. Compared before and after: nine task commits
with the same messages and the same changed words, `src/`, `index.html` and `artifact.html` identical. The commits, in
order: task 1 `9de8bf9`, task 2 `a0e1acd`, task 3 `07d1196`, task 4 `145e3ce`, task 6 `14f848e`, task 8 `722e8b0`, task
10 `88121aa`, task 12 `7c8ec4b`, task 14 `e95c948`. Tasks 5, 7, 9 and 11 commit nothing (their drafts live in the run's
workspace), nor did gates 13 and 15. No commit carries a trailer. Over the chain, `git diff --numstat` on `src/content`
names five files, each with insertions only: `decoys.js` 29, `notes.js` 110, `open.js` 29, `open.phrases.js` 66 and
`texts.js` 22; so no A1 entry moved.

The nine suites (D76). Each ran `sh test/run-all.sh`, one at a time, on a fresh clone of the copy at its commit, with
`core.autocrlf=input` and no `.cache`, as CI has none. Each ended `TOUTE LA SUITE EST PASSÉE`, exit 0:

| After task | Base | Length | Beside |
|---|---|---|---|
| 1 | `2c662e8` | 8950 s (150 min) | test files and agents of this session |
| 2 | `2c662e8` | 6441 s (108 min) | the replay of tasks 14 and 15 and of task 4's Step 8, Edge included |
| 3 | `2c662e8` | 6304 s (106 min) | unknown: nothing of this session, another one open |
| 4 | `21d2d45` | 6217 s (104 min) | four runs of the kit's test, and the four kinds' Splits, Checks and Merges |
| 6 | `21d2d45` | 6209 s (104 min) | alone |
| 8 | `21d2d45` | 6175 s (103 min) | alone |
| 10 | `21d2d45` | 6227 s (104 min) | alone |
| 12 | `21d2d45` | 6266 s (105 min) | alone |
| 14 (the tip) | `21d2d45` | 6262 s (105 min) | alone |

Minutes are rounded up, as task 14 reads them. By its rule the rehearsal's `L` is 105 (task 12's suite), one above the 104
the kit states: the number moves in four files, while the 120-minute wait and CI's 150 stay. That was played on a fresh
clone of the tip, `node test/hooks.js .` ending `ALL CHECKS PASSED`, not in the tip itself, whose task 14 ran before those
suites. Expect the run's task 14 to move it too: a suite of more than 6240 s alone is enough. The longest silence of
`test/lang.js` was 81 to 87 s in all but the first (207 s in suite 1), under the 900 s `wait-suite.sh` allows.

The lines measured on that chain:
- The kit's suite, `node test/tools/fanout.js .`, on `21d2d45`: 1057 at the base and after task 1, 1071 after task 2 (14
  more), 1080 after task 3 (9 more) and unmoved after, each `KIT CONFORME`, in 150 to 162 s beside a suite
  (the 469 s the tasks quote were measured in an earlier proof; the replay already took 150 s before #197, so 469 is a
  ceiling, not what to expect). Before #197 the same trees printed 18 fewer.
- `node test/content.js .`, each `CONTENU CONFORME`: 28406 after task 2, 28415 after task 3, 28471 after task 6, 28552
  after task 8, 29138 after task 10, 29180 after task 12.
- The Splits on the real course: `explanations-be` 29 rows in 2 batches, `explanations` 82 in 3, `open` 95 in 11, `texts`
  22 in 11; the largest `input.json` 254 068 bytes, 8 076 under the size `Read` refuses. Run again on `21d2d45`, each kind's
  Split gave the same files, every Check passed, and each Merge wrote exactly what its commit holds.
- The budgets: decoys 29 then 0, explanations 110, 82, then 0, texts 22 then 0, each put back to its strict form, and the
  old budget seen refusing the merged course first; `séquence` 170 and `HOLLOW_BUDGET` 3 unmoved.
- Each red the tasks name was seen before its green; where the text's order or words did not give it, the text changed
  (F4 and F5).
- Gate 15's script, whole, in Edge: exit 0 in 783 s, every closing line as printed in the task, no `PROBLEM:` line, on the
  chain before #197. The backup held 1569 items of units 1 to 45, none of units 46 to 56 and no personal data; the first
  session took its new words from unit 46 only; three A2 texts opened. The pass was then played through
  `LEARNER_PASS_URL` on a sync-on build served locally. Gate 13's page listed the 22 texts, and its fix loop was played
  once, from the draft to a new Merge.

How the fan-outs were stood in for. No batch controller ran and no reader read a row: every `review.json` is a stand-in
`keep`. Of the 228 rows merged, 35 were written for the proof and 193 by a script, to pass Check and nothing more:
`explanations-be` 9 and 20, `explanations` 11 and 71, `open` 8 and 87, `texts` 7 and 15. The replay's agents wrote five of
the 35 from the Format alone and gave two others their answers. None of them is content, and none goes into the run.

**What was not.**
- **The rows themselves.** No drafter wrote one and no reader judged one: their Dutch, their French and English, the
  number of disputes and the reading list's length are the run's. The retry, a ruled row and `change.json` were not played,
  but for two disputes that Merge refused as it should, one of `open`, one of `texts`.
- **GitHub, Vercel and the phone.** No push, no ticket, no pull request, no CI run (this desktop has Node 24, CI runs
  26.15.1: the chain was never run on CI's version). The protection exception (D75), the
  real preview, the private pages and the phone's steps were written and scanned, not used: the preview was a local
  stand-in without its database.
- **Gate 15 after #197,** and on a real suite line: its script printed a stand-in one. #197 touches no file of the page
  or of the learner pass. `backup.js` loads `test/lib/browser.js`, which #197 did change, for a page that fails to load
  only; `test/tools/learner-pass.js` ran it green in the suites from task 4 on.
- **The run's own flow:** the ledger, the verifier and `wait-suite.sh` inside a task, the six batch controllers side by
  side, the closing review.
- **The suite's length with the run's rows.** Real notes and texts may be longer than the stand-ins.
- **Tasks 1 to 3 alone on `21d2d45`:** their suites ran on `2c662e8`; on the new base the kit's test ran after each, and
  the suite after task 4 holds all three.
- **The text as edited last.** The first Opus reading's edits went in after tasks 1 to 4 were replayed. The second
  reading's twelve, #197's figures and F19 went in after every task was. Of what all these changed, two things were
  played again: task 4's Step 8 and task 14's length of 105. The rest was read, not run.

**Known limits, written into the tasks.**
- Check sees that a row has its shape, uses words taught by its unit, is spelt as OpenTaal or `flemish.tsv` knows and
  trips no guard of the suite it can ask. It does not see that a note is true, that a decoy is wrong, that a task can be
  answered or that a text reads as Flemish: the readers do, then the maintainer, who reads the 22 texts whole (D50) and
  what D15 names.
- A word of `QUOTE_OK` in a new row is refused by every Check; one found stale after a Merge is `needs ruling`.
- Only a suite that ran alone counts for the limits task 14 may move.

**What the checkers found, and what changed.** Every check was made by a reader who wrote none of what it read.
- **Before the replay, Sonnet checkers, some for two tasks: 11 blocking findings and 44 minor.** They were fixed, but for
  one rejected, two taken in part and three parts left over their target length, with the reason logged. Other agents,
  Sonnet or Haiku, read the fixes again and found one more blocking (task 10 compared a kit count taken before task 3's
  checks) and two important, also fixed. A Haiku then checked the assembled plan: 4 faults, 8 doubts, each settled. Some
  fixes are the main session's own, read by the Opus readings only. The first blocking ones: a kit test too slow for its own
  limit (task 2), steps longer than the ten minutes D68 allows (6), a guard described as missing (7), an `input.json` read
  by its first page only (11), a fix loop without commands and a path where the maintainer needs a link (13), and in gate 15
  a line the suite never prints, a script left for the run to write, two orders that could not work and Vercel's steps
  unread. The second reading of tasks 4 and 15 also explained two checks that failed now and then: the page redraws itself
  700 ms after it opens, and again when the microphone answers. Both scripts now wait for it.
- **The replay's findings, F1 to F19.** Those that changed what a role runs: F7 (merged notes turned five checks of the
  kit's test red: task 2 now reads the place in the course), F8 (`content.js` makes an empty `.cache`, so the move back
  nested it: the header's rule), F10 (a count compared but never taken, task 12), F12 (the texts' Check let through a word
  `lang.js` refuses after the Merge: task 3, Step 5b, red first), F14 (a remedy F12 made wrong) and F16 (only a suite that
  ran alone measures the desktop). F2 to F5 corrected what a step expects or records; F18 is the move to `21d2d45`; F19 names the
  files task 14 may touch when the length moves; the rest are words and figures.
- **Two Opus readings of the whole plan:** the first, on the assembled plan while tasks 1 to 4 were replayed (its edits
  went in before task 5), 8 important findings and 13 minor; the second, after task 15, 3 and 9. None was blocking, and
  all 33 are in the text. The same reader then read what had changed since, and this section against the logs: 2
  important and 8 minor, all taken, and a Haiku checked that they landed.

## Set-up decisions

- **Branches.** This plan's own commit is on `phase-5b4-plan`, on `phase-5b` at `21d2d45` (plan 5b3's run, then #198,
  #199 and #197, merged by the maintainer). A figure measured « on `361cbb9` » or « on `2c662e8` » was taken before
  #197, which touches no file under `src/`; under `tools/content/` it changes how the tools end (no `process.exit`,
  which could hang under Node 24), no rule of any kind. The plan reaches `phase-5b` on the maintainer's word, before anything else: the set-up
  creates the run's branch `phase-5b4` from `phase-5b`'s tip, so that `Base:` is the plan's commit. The run works in
  the worktree `.claude\worktrees\phase-5b4` of the clone at `%USERPROFILE%\Desktop\Projects\Vlaams`
  (`run-notes.md`) and pushes with `git push origin HEAD:phase-5b4`. It opens two pull requests, both at gate 15 and
  only on the maintainer's yes: the run's, `phase-5b4` into `phase-5b`, which the maintainer merges; then the
  release's, `phase-5b` into `main`, which the maintainer merges after their learner check. The run never merges.
- **Mode: one session** (D53, D71): 15 tasks, four of them fan-out, two gates.
- **The run's sitting is launched with `run-controller.md`'s launch line at `Base:`,** `<branch>` = `phase-5b4`, so
  that the run's own pushes are allowed from its first task.
- **Who rules (D71).** The run controller, on the maintainer's behalf, logging each ruling in the ledger's Rulings:
  a row still disputed after its second reader, a code-lane fault. Wherever a brief or the kit says the maintainer
  rules a row, the run controller does (`one-session.md`'s « on their word » included). The reading list stays the
  maintainer's to read after the run (D15): every ruled row whole; the rest sampled.
- **Who answers the gates.** Gate 13 is the maintainer's: they read the 22 texts whole (D50, D34). Gate 15's closing
  check is the run controller's (D72); its release question is the maintainer's.
- **The drafting lane.** FAN explanations-be (task 5) and FAN explanations (task 7) start once task 1 is done; FAN
  open (task 9) once task 2 is; FAN texts (task 11) once task 3 is. Up to four kinds draft side by side;
  `one-session.md` keeps at most six batch controllers in flight across them.
- **Readers** (D49, D50, D53): `opus` for all four kinds. Each row is read whole by its batch's reader, never by its
  drafter.
- **External data.** The set-up fills the run worktree's `.cache/` from the files plan 4c pinned, in the main
  checkout's git-ignored `.superpowers\sdd\phase-4-design\`:
  `node tools/content/fetch.js . tatoeba --from "<that folder>/tatoeba-2026-11-07"`, then
  `node tools/content/tatoeba.js .`, then `node tools/content/fetch.js . kaikki --from "<that folder>/kaikki-2026-11-01"`,
  then `node tools/content/kaikki.js .`. Without Kaikki's file both explanations Splits stop on « .cache/kaikki/belgian.tsv
  is missing ». A `fail` line stops the set-up: the maintainer is told (push notification).
- **Tickets.** One new, filed on the maintainer's word: `{T-a2-release}` « A2's explanations, open tasks and texts,
  and phase 5b's release: four fan-outs drafted and merged, the budgets back at 0, the learner pass on the release
  preview ». #12 holds 100 sub-issues, GitHub's cap: the ticket has no parent, and its body's first line is
  `Part of #12`; its label is `needs-triage`. Task 1 also carries #179, tasks 6 and 8 #193 (in part, D74), both
  already filed.
- **The learner pass** needs its package (`npm ci --ignore-scripts` in `tools/learner-pass/`) and Edge, which this
  desktop has.
- **The suite's length.** `sh test/run-all.sh` takes about a hundred minutes on this desktop, and `CLAUDE.md` says so
  in a sentence `test/hooks.js` pins. 111 notes, the decoys of 29 items, 95 open tasks and 22 texts lengthen
  `test/content.js`, `test/lang.js`, `test/typed.js` and the journeys. **The run measures it:** after each verify of
  tasks 6, 8, 10 and 12, before anything else rewrites them, the task controller runs `stat -c %Y "<WS>/tmp/verify.sh"
  "<WS>/tmp/suite.txt"` and writes the difference in seconds as a ledger note `suite length task <N>: <s> s, alone`,
  or `…, beside <what>` when another full suite, a heavy test file (`smoke.js`, `lang.js`, `content.js`, `fanout.js`),
  a browser pass or another project's job ran during it: such a suite is slower and does not measure the desktop (150
  minutes in the replay, against 103 to 105 alone). The drafting lane's own agents and Checks do not count as company.
  A task controller does not read this section, so the set-up copies this measure, from « after each verify » to here,
  word for word into `run.md`, which every one of them reads. What runs outside the task (another project's job, a
  suite started elsewhere) the run controller says in its dispatch of tasks 6, 8, 10 and 12; in doubt the note is
  `beside unknown`. Task 14 reads the notes marked `alone` and rewrites the sentence only on a measured move (the
  replay's measures are in « How far to trust this plan »). CI stops its job at 150 minutes (`timeout-minutes` in
  `.github/workflows/test.yml`, #195), and `test/hooks.js` holds that limit ten minutes at least above the longest
  suite measured: where task 14 raises the measured length, it reads that pin first. After a cut-off, the next sitting
  starts only once `sh docs/agents/plan-runs/wait-suite.sh --running <WS>/tmp/suite.txt` says no suite runs.
- **The set-up writes D71–D76, the rulings above and any answer given after the plan as the ledger's first Rulings
  lines.**

## Global Constraints

Code:
- `const`, or `let` where it changes; never `var`; no optional chaining (`test/smoke.js`). Arrows for short helpers
  and callbacks, `function` declarations for longer named functions. Existing code is not converted.
- Comments and test messages match the file: French in `src/`'s comments, in `tools/content/kinds/` and
  `tools/content/lib/`'s comments and in `test/`'s French suites (`content.js`, `lang.js`, `smoke.js`, `fanout.js`,
  `hooks.js`); English in what the kit and the learner pass print and in `docs/agents/`.
- Every fix leaves a test that fails on the old code. A refactor's check is the suite staying green; a task says
  which of its steps are refactors.
- This plan adds no file to `build.sh`'s `SRC`.
- The committed `index.html` and `artifact.html` are the local-only build: a build step runs `sh build.sh` with no
  `SUPABASE_URL` and no `SUPABASE_ANON_KEY` in the shell, and its last line starts `built (local only)`. With the
  keys, the page gains the vendored client and differs by more than the task's change: never commit that build.

Running the suite (D68):
- An implementer or a reviewer runs only foreground commands that end within ten minutes: one test file at a time,
  never `sh test/run-all.sh`. The whole suite is the verifier's `verify.sh`, started by the task controller, in the
  background, and never two suites at once (`wait-suite.sh --running`).
- `test/tools/fanout.js` took 469 s alone once task 2 was in. An implementer or a reviewer runs it as
  `FANOUT_LIMIT=570 node test/tools/fanout.js .`, with no suite running beside it: it then ends, or prints
  `DÉLAI DÉPASSÉ`, inside the ten minutes. Task 2 raises the default limit to 1500 s for the verifier and CI.
- **`.cache` aside.** `test/content.js` makes an empty `.cache` when there is none, and `mv .cache.off .cache` then puts
  the folder inside it. So each move back is two moves: `if [ -d .cache ]; then mv .cache <WS>/tmp/cache-made-$(date +%s); fi`,
  then `mv .cache.off .cache`; `ls .cache` then lists what it listed before (`kaikki`, `tatoeba`).
- **The stale-exception command.** `test/lang.js` refuses a word of `QUOTE_OK` (`test/lib/quoted.js`) once the course
  has it in Dutch. The Check of each kind this plan merges refuses a row that would bring it, the texts' since task 3
  (seen while this plan was proved: a text with « ik merk » passed Check). A task that Merges still asks for it before
  the suite, in seconds, from the run's worktree:
  ```sh
  node -e "const {course}=require('./tools/content/lib/course'),{dutchWords}=require('./test/lib/dutch'),{QUOTE_OK}=require('./test/lib/quoted'),d=dutchWords(course('.').NL);console.log('stale:',Object.keys(QUOTE_OK).filter(w=>d.has(w)).join(' ')||'none')"
  ```

Interface text and stored data:
- Interface text lives in `src/core/fr.js` and `src/core/en.js`, under the same keys; `test/lang.js` fails on a
  missing key or a mixed screen. This plan adds no interface text.
- No storage key and no stored field is added, renamed or written. The backup of task 4 is written by the app's own
  `NL.state.exportAll()`, in a scratch folder, never in the repository.
- Item ids are pinned in `test/data/ids.tsv` and never change.

Content and its tables:
- **Reading a batch whole.** Every `input.json` is under the 262 144 bytes above which `Read` refuses a file, but `Read`
  still returns a file this size in pages. A drafter and a reader go on, each page from the line after the last one
  shown, to the file's last line (`wc -l`): a first page alone can hide a row's words, or whole rows. Where a
  part names a list that is looked up with a command it gives (task 9's `vocab`, task 11's `later`), that list alone
  is not read through.
- The tables Merges write keep their rule (`CLAUDE.md`): `notes.js` and `also.js` by the `explanations-be` and
  `explanations` Merges, `decoys.js` by `explanations-be`'s, `open.phrases.js` and `open.js` by `open`'s, `texts.js`
  by `texts`'. No hand edit of any of them. The nine tasks of units 1 to 12 in `open.js` stay as they are: the `open`
  Split refuses them.
- No task changes `lexicon.a1.js`, `lexicon.a1b.js`, `lexicon.a1c.js`, `lexicon.a2.js`, `grammar.js`,
  `grammar.a1c.js`, `grammar.a2.js`, `scenarios.js`, `scenarios.a1c.js`, `scenarios.a2.js`, `phrases.a1c.js`,
  `phrases.a2.js`, `sourced.js`, `be.js` or the credit files under `docs/attribution/` (D44). No A1 text changes.
- A row uses only forms the course teaches by its unit, the glossed words of a text apart (D35); a new row never
  borrows ahead (D52). Each kind's Check refuses one that does.
- Every token is a form OpenTaal knows, a number written in one word that `test/lib/spelling.js` reads, or a form
  `test/data/flemish.tsv` lists with a reason.
- Every row is written for the course: it quotes nothing from a grammar, a textbook or a website. The Dutch is
  Flemish and the Belgian standard, never the Netherlands'. No real person, town or employer by name; content
  personalises through `{naam}`, `{stad}` and `{bedrijf}`.
- No tier is assigned (D51). No way to open a locked unit early is added: the learner check uses a backup (D54).

Behaviour:
- `NL.srs.compose()` alone decides what a session contains; no task touches it, the scheduler, a reset, `resetAt`,
  `base`, `ENGINE_EPOCH` or sync. No task is `engine`.
- Progress is reported as counts, never percentages (ADR 0002).

Budgets and the build:
- `test/content.js`'s pinned budgets move only as a task says, with the measured number and its cause in a comment
  (D52, D55). Task 6 puts the decoys back to `main`'s demand for zero and pins `UNEXPLAINED_BUDGET` both ways at what
  it leaves owing; task 8 puts the explanations back to `main`'s demand for zero; task 12 puts the texts back to
  `main`'s demand for a text in every unit. `main`'s form is read with `git show origin/main:test/content.js`, never
  from memory. `AHEAD_BUDGET` stays 170 and `HOLLOW_BUDGET` 3: none of this plan's Merges teaches, and each Check
  refuses a row that borrows ahead, so a move of either at any task is a fault, `needs ruling`, never a re-pin.
- After changing anything under `src/`, run `sh build.sh` and commit `index.html` and `artifact.html` with it.

The repository, the remote and the release:
- No personal data in a tracked file; the person is « the maintainer ».
- No attribution line of any kind in a commit, a ticket or a pull request.
- Never copy a credential into a file, a commit, a ticket, a pull request or a ledger line. The preview is reached
  through the maintainer's Deployment Protection Exception (D75): no header, no token, no shareable link.
- The preview backup is never committed and never written inside the repository (D54).
- Nothing is pushed to `main` or `phase-5b`, and nothing is merged: the run pushes only `phase-5b4`; its pull
  request into `phase-5b` and the release pull request into `main` are opened at gate 15 on the maintainer's yes, and
  both merges are the maintainer's.

## Review Focus

1. **A budget back at 0 in another form than `main`'s, or a count a Merge should not move.**
   - Condition: Merge explanations-be (29 decoys written, the A2 phrases' notes); Merge explanations; Merge texts;
     Merge open.
   - Expected: at task 6, `DECOY_BUDGET` gone and `main`'s demand for zero back, `UNEXPLAINED_BUDGET` pinned both ways
     at the count it measures; at task 8, `UNEXPLAINED_BUDGET` gone and `main`'s demand back; at task 12,
     `TEXTLESS_BUDGET` gone and `main`'s demand back; `AHEAD_BUDGET` 170 and `HOLLOW_BUDGET` 3 at every task.
   - Test: tasks 6, 8, 10, 12 (each Merge's measured lines, `test/content.js` before and after); gate 15's
     `## budgets`.
2. **An open batch a drafter cannot read, or a mixed batch merged wrong.**
   - Condition: the `open` Split given no ids on the course after task 2; a batch holding a rule row and a phrase
     row; a row naming a task of units 1 to 12.
   - Expected: A2 cut two whole units a batch (`units-35-36` … `units-55-56`), each file within the read limit the
     brief measures; A1's batches unchanged and ending at unit 34; Merge routes each row by `RULES`; the Split
     refuses the nine tasks of units 1 to 12, even named.
   - Test: task 2 (`test/tools/fanout.js`, red first); task 10 (the Merge's lines).
3. **The texts' floor held in two places that drift.**
   - Condition: a text of 90 words for unit 35; a text of 85 words for unit 34; Check of the `texts` kind and
     `test/content.js` on both.
   - Expected: both refuse the first and accept the second, from one function of `test/lib/texts.js` that reads the
     unit's level.
   - Test: task 3 (red first).
4. **The learner pass on a URL, the backup, and a credential.**
   - Condition: `LEARNER_PASS_URL` set to a page with sync on; the account screen; `backup.js` run on a build;
     `release.js` on that backup.
   - Expected: `open()` serves nothing and taps « Continuer sans compte » once; the backup holds every item of units
     1–45 met and none due, nothing of 46–56, no name, town or company; `release.js` ends `THE RELEASE CHECK PLAYS THROUGH`;
     no credential and no backup in any tracked file.
   - Test: task 4 (`test/tools/learner-pass.js`, red first); gate 15 (`## release`, on the local build and on the
     preview).
5. **A1 moved by A2's rows.**
   - Condition: each Merge of this plan; task 2's new cut.
   - Expected: no A1 content file, no A1 text and no task of units 1 to 12 changes; `notes.js`, `also.js`,
     `decoys.js`, `open.phrases.js` and `open.js` gain only A2's entries.
   - Test: tasks 6, 8, 10, 12 (the diff's stat, each Merge's lines).

## Run order

```
1. The explanations Splits on units 35–56, counts in the ledger; an affix quoted with its hyphen (#179) — mechanical — {T-a2-release}, #179 — waits none
2. The open kind takes A2's 29 rules and 66 phrases, cut two whole units a batch — mechanical — {T-a2-release} — waits 1
3. The texts' floor of 100 words from unit 35, one rule for Check and the suite — mechanical — {T-a2-release} — waits 2
4. The learner pass plays a URL; backup.js and release.js play D54's check — mechanical — {T-a2-release} — waits 3
5. FAN explanations-be — fan-out — {T-a2-release} — waits 1
6. Merge explanations-be: DECOY_BUDGET back to 0, UNEXPLAINED_BUDGET pinned at what it leaves — mechanical — {T-a2-release}, #193 — waits 4, 5
7. FAN explanations — fan-out — {T-a2-release} — waits 1
8. Merge explanations: UNEXPLAINED_BUDGET back to 0 — mechanical — {T-a2-release}, #193 — waits 6, 7
9. FAN open — fan-out — {T-a2-release} — waits 2
10. Merge open — mechanical — {T-a2-release} — waits 8, 9
11. FAN texts — fan-out — {T-a2-release} — waits 3
12. Merge texts: TEXTLESS_BUDGET back to 0 — mechanical — {T-a2-release} — waits 10, 11
13. GATE: the maintainer reads the 22 texts whole — gate — {T-a2-release} — waits 12
14. The docs — mechanical — {T-a2-release} — waits 12
15. GATE: the learner pass in Edge, the reading page, the budgets, and the release — gate — {T-a2-release} — waits 13, 14, the closing review
```

The code lane runs 1 to 4 in plan order, then holds at 6 until FAN explanations-be is `done`, at 8 until FAN
explanations is `done`, at 10 until FAN open is `done`, and at 12 until FAN texts is `done`. FAN explanations-be and
FAN explanations start once task 1 is done, FAN open once task 2 is, FAN texts once task 3 is. Gate 13 opens once
task 12 is done; the code lane goes on to task 14 while the maintainer reads, as `one-session.md` holds no code task
on a gate. A change gate 13 asks for goes through the fix loop below; task 14 waits for none. The closing review runs
once task 14 is done and before gate 15 (plan 5a's order: the release gate is the run's last step).

**Why this order.** Tasks 1–3 each unlock a fan-out, so they come first. Tasks 6 and 8 both write `notes.js` and
`also.js`, and `UNEXPLAINED_BUDGET` falls in that order only. The two explanations kinds cut different items, so
task 6 moves no row of task 7. Texts take the longest to draft (22 rows of about 110
words with both translations, Opus), so their Merge comes last.

**Gate 13's fix loop:** a change the maintainer asks for is a ruling, entered in the Rulings as a unit and a sentence.
The row is changed in place in its batch's `draft.json`, for that change only, Checked, read by a reader who did not
redraft it, then a code-lane task Merges the kind again, verified and reviewed, and gate 13's page is published again
at the same link. Task 13's « Then » gives the commands: a workspace already split refuses a second Split of named
rows, and a ruling on a row its reader kept is not read by the kit.

## Places that assume A2 has no explanations, open tasks or texts

Read on `361cbb9`, and unmoved on `21d2d45` but for line numbers in `test/`, `TESTING.md` and `tools/content/`; each line re-read by the task that owns it.

| Place | What breaks | Fixed by |
|---|---|---|
| `tools/content/lib/explain.js`, the comment above the quote guard in `checkNote`; the format text and the reader line of tasks 5 and 7 (the kind files hold neither) | an affix quoted with its hyphen (« ge- ») is disputed by readers though Check allows it (#179) | tasks 1, 5, 7 |
| `tools/content/kinds/open.js` `PHRASES` (102), `RULES` (13), the Split's cut (six units a batch, one `rules` batch), the comments at the top and above the cut | A2's rules and phrases get no task; cut as today, A2's batches are 338–444 kB and the `rules` batch 702 kB, past the read limit | task 2 |
| `test/tools/fanout.js`, the open kind's pins (`PHRASES` count, the last batch, the held lines) | move with task 2 | task 2 |
| `test/tools/fanout.js`, the places it says a word is written bare at (`SERVICE`, the note of « de panne »; `sheets[4].title` for « teams »; an `ask` for « restaurant ») | the guard names the first prose that writes the word, so a merged note, task or text ahead of it moves the place (seen in the replay: five red checks after task 6's Merge) | task 2 (`bareAt`); run after each Merge, tasks 6, 8, 10 and 12 |
| `test/lib/texts.js` `LIMITS` and `problems()`; `tools/content/kinds/texts.js`, its floor and its header | 80 words is the floor for every unit after 6; and the texts kind alone adds Dutch to the course without asking `tools/content/lib/bare.js`, so a text with « merk » or « service » passes Check and `test/content.js`, and fails `test/lang.js` 6d after the Merge | task 3 |
| `tools/learner-pass/common.js` `open()` | serves a local folder only; no script reaches units 35–56 or plays D54's check | task 4 |
| `test/content.js` `DECOY_BUDGET` (29), `UNEXPLAINED_BUDGET` (110), `TEXTLESS_BUDGET` (22) | owed counts that must be 0 before the release (D52, D55) | tasks 6, 8, 12 |
| the counts of items, notes, tasks or texts in `test/smoke.js`, `test/tools/fanout.js`, `test/tools/learner-pass.js` and gate 15's Ask | move with the Merges | each Merge measures and fixes those that move |
| `CLAUDE.md` (the explanations, open and texts paragraphs), `README.md` (« À venir »), `TESTING.md` (the budgets, the floor, the learner pass) | describe phase 5b before its last plan | task 14 |

**What is owed after this plan:** nothing of A2. The release pull request opens only with `DECOY_BUDGET`,
`UNEXPLAINED_BUDGET` and `TEXTLESS_BUDGET` gone and `main`'s demands back (gate 15's `## budgets`).

## How this plan keeps cost down

- **Check catches what the suite would.** Each kind's Check already refuses what `test/content.js`, `test/lang.js`
  and `test/smoke.js` would refuse of a note, a decoy, a task or a text; task 3 makes the texts' floor one rule both
  read, and has the texts' Check ask what this plan's other kinds ask of a new word (6d), so a short text or a refused word
  fails in its batch, where its drafter fixes it, not at Merge, a full suite later.
- **Real data before drafting** (D19): every Split was run on a copy of `361cbb9` before any brief was written:
  `explanations-be` 29 rows in 2 batches, `explanations` 82 in 3, `texts` 22 in 11; `open`, with A2's rules and
  phrases added, 95.
- **The fan-outs draft beside the code lane**, up to four of them side by side.
- **Merge is scripted**: Merge, build, the named suites, the counts that move. No design in it.
- **The expected size**: 9 code-lane tasks (1, 2, 3, 4, 6, 8, 10, 12, 14), 4 fan-outs, 2 gates. Plan 4d, the same
  work for units 13–34, cost 36.2M weighted over 16.3 h (D53): an estimate, not a measure. In time, the code lane's
  suites, one per code task, take about fifteen hours at a hundred minutes each.
- **The measure after task 3**, as `run-controller.md` « Measuring » says. Above it, the run controller tells the
  maintainer the figures (a push notification) and carries on: the maintainer said on 2026-10-19 that token cost
  is not a reason to stop.

## The run file's lines

(Word for word the closing lines of tasks 5, 7, 9, 11, 13 and 15.)

```
Mode: one session
Fan-out: task 5 — kind explanations-be — after 1 — Split: node tools/content/split.js . "<WS>/drafts/explanations-be" — Check: node tools/content/check.js "<WS>/drafts/explanations-be/<batch>" — merged by task 6 — reader model: opus
Fan-out: task 7 — kind explanations — after 1 — Split: node tools/content/split.js . "<WS>/drafts/explanations" — Check: node tools/content/check.js "<WS>/drafts/explanations/<batch>" — merged by task 8 — reader model: opus
Fan-out: task 9 — kind open — after 2 — Split: node tools/content/split.js . "<WS>/drafts/open" — Check: node tools/content/check.js "<WS>/drafts/open/<batch>" — merged by task 10 — reader model: opus
Fan-out: task 11 — kind texts — after 3 — Split: node tools/content/split.js . "<WS>/drafts/texts" — Check: node tools/content/check.js "<WS>/drafts/texts/<batch>" — merged by task 12 — reader model: opus
Gate: task 13 — after 12 — show: node tools/content/texts-page.js . "<WS>" > "<WS>/tmp/gate-13.md" 2>&1 — ask: For you, not the run controller: read the 22 texts of the page linked in this message, each whole, with its English, its French and the words outside its units. Does any Dutch read unnaturally or outside the course's register, any translation say something the Dutch does not, or any word outside its units carry the wrong meaning? Answer « none », or each change as a unit and a sentence. — answer to: Rulings
Gate: task 15 — after 13, 14, closing review — show: sh <WS>/tmp/gate-15.sh > <WS>/tmp/gate-15.md 2>&1 — ask: Open the run's PR, phase-5b4 into phase-5b, and, once you have merged it, the release PR, phase-5b into main? — answer to: Rulings
Learner pass: gate 15 plays the branch's last commit. If a gate fix changes src/ after the gate's show, run that show again into <WS>/tmp/gate-15-closing.md before the release question, answer its closing sections as the gate's ask says, and send the maintainer a link to each of the two shows on its private page, never a path.
```

The Shows are `sh` lines: the run controller runs each from a `.sh` file, as `run-notes.md` says for anything
beyond a plain command.

## Calls made while writing, for the maintainer

1. **Open's A2 batches hold two whole units, phrases and rules together (task 2).** Cut as today, six units a batch
   and every rule in one batch, A2's phrase batches would be 338 to 444 kB and its rules batch 702 kB. Measured, the
   Read tool refuses a file over 256 kB and pages at 25 000 tokens (a 101 662 B batch is 44 719 tokens), so a
   drafter could not read its batch whole. The largest batch any run has drafted is 241 kB (plan 4d's open
   `units-25-30`). A1's cut does not change; its window ends at unit 34.
2. **The texts gate reads the merged texts (gate 13 after task 12),** as plan 5a's gate 7 did, where the hand-off
   listed it before Merge texts: `one-session.md` holds no code-lane task on a gate, and a change goes through the
   fix loop. The release pull request waits for gate 13's answer.
3. **The learner pass gains a URL, a backup maker and the release check (task 4),** which the hand-off did not list:
   no script of the learner pass reaches units 35–56 or the preview today, and D54 asks for the run's own pass on
   the preview first.
4. **One gate for the closing check and the release (gate 15)**, as plan 5a's last gate: the learner pass, the
   reading page and the budgets are the run controller's to check (D72), then the release question is the
   maintainer's. The hand-off's task 13 (a draft pull request into `phase-5b`, merged before the release) becomes
   the first of gate 15's two pull requests.
5. **A fault the maintainer finds on the phone** becomes a follow-up task (D69: its brief on Sonnet), in this
   session if it is still open, else in a new sitting: commits on `phase-5b4`, a second pull request into
   `phase-5b`, which the release pull request then carries.
6. **#170 is not in this plan** (D74): `build.sh` writing each output to a temporary file then moving it is a small
   fix proposed for after phase 5b.

## The run

Each task's **The proof.** note names the throwaway copy its writer or fixer proved it on, as `$T/proofs/<copy>` or
`$T/checks/<copy>`: `$T` is the drafting session's scratch folder, outside the repository, and the copies are not
kept. The hand rows (`hand\…`), stand-in scripts, notes and patches the proofs cite stay outside the repository too:
no step of the run needs any of them. Tasks 6, 8, 10 and 12 were proved with a few hand rows and script-written
stand-ins for the run's own rows: where a step gives a figure, it is a rule the run's own rows answer, unless the
step says otherwise.

### Task 1: The explanations Splits on units 35–56, counts in the ledger; an affix quoted with its hyphen (#179)

Class: mechanical
Ticket: #{T-a2-release}, #179
Promises: none
Why: D9 and #179. Plan 5b4 drafts A2's notes and decoys through the two explanations kinds. Before any row is drafted, the run measures what each Split cuts on the real course (D19), and the maintainer's ruling of #179 (an affix quoted with its hyphen, « ge- » included, in both formats) is written where the code says the opposite. Only a comment changes: the guard already accepts an affix whose letters are a known form and refuses « -teit » (`test/tools/fanout.js` pins both, « ge- » since #178).

**Files:**
- Modify: `tools/content/lib/explain.js` (the comment above `const own = new Set(` in `checkNote`).
- No other file. `kinds/explanations-be.js` and `kinds/explanations.js` are one line each (`require('../lib/explain').kind(…)`): the formats and the Reader focus are written in tasks 5 and 7, not in code. `index.html` and `artifact.html` do not change.

**Interfaces:**
- Consumes: nothing.
- Produces: the comment; the block `task 1 Split:` for the ledger (Step 3).

**Notes:**
- A comment changes no behaviour: no test can fail on the old code, and the suite staying green is the check (CLAUDE.md, refactor rule).
- The 33 existing notes and 17 « ge- » stand (#179). Check keeps its guard: an affix of two letters or more whose letters the spelling list does not know is refused.
- The comment is French, as the file's comments are. Anchor: the text `Un affixe cité avec son tiret se lit par ses lettres` (it is in the base and no earlier task of this plan touches it).
- D19: the Splits run in scratch folders `<WS>/tmp/<kind>-splits/<kind>/`, never under `<WS>/drafts/`; the folder is named after its kind.
- **The proof.** On `$T/proofs/E-expl1` (base `dd7c26e` = `git archive` of `361cbb9`, `.cache` filled from the pinned Tatoeba and Kaikki folders of the main checkout's git-ignored `.superpowers\sdd\phase-4-design\`), this commit `5eef4d7`. Splits: `node tools/content/split.js . <folder>` printed, for `explanations-be`, `be-words 1` and `be-phrases 28` (29 rows), and for `explanations`, `notes-1 37`, `notes-2 38` and `notes-3 7` (82 rows): the outline's counts. `node test/content.js .` on the base printed `  sans leurres    29 élément(s) de « Comment le dit-on ici ? » (budget 29)`, `  explications    110 / 1934 élément(s) sans explication dans les deux langues (budget 110)` and `28406 contrôles, CONTENU CONFORME`; 110 − 28 = 82. The claim of the new comment, measured by a one-row draft through `check.js` with a note quoting each affix: « -lijk », « on- » and « ge- » raise no quote refusal; « -teit » prints `« -teit » is quoted, but « teit » is not Dutch that OpenTaal, flemish.tsv or this row knows: quotes hold Dutch only, a translation goes in parentheses`. `FANOUT_LIMIT=1500 node test/tools/fanout.js .` ended `1038 contrôles, KIT CONFORME` (10 min 21 s while three other chains ran; with `FANOUT_LIMIT=570` the first run printed `DÉLAI DÉPASSÉ : test/tools/fanout.js n'a pas fini en 570 s ; à relancer`, which is load, no result). The patch is LF only and applies to the base with `git am -3`.

- [ ] **Step 1: Baseline.** `FANOUT_LIMIT=570 node test/tools/fanout.js .` (foreground, always with the prefix): keep the last line `<f0>`, which is a `KIT CONFORME` line, never anything else. On `DÉLAI DÉPASSÉ`, run it again once nothing else heavy is running; no background run.
- [ ] **Step 2: The comment.** In `tools/content/lib/explain.js`, replace the comment that begins `/* Un affixe cité avec son tiret se lit par ses lettres` (four lines, ending `et c'est au lecteur de le relire. */`) with:
  ```js
  /* Un affixe cité avec son tiret se lit par ses lettres, comme un mot : refusé quand l'orthographe ne les connaît
     pas (« -teit ») ; une seule lettre (« -e ») n'est pas lue. Un affixe dont les lettres sont une forme connue
     (« ge- », « -lijk », « on- ») se cite : le mainteneur l'a décidé (#178, #179), et il passe ici. Le lecteur ne
     relit que la justesse de la terminaison, pas le fait de la citer. */
  ```
  No other line of the file changes (`git diff --stat`: 1 file, 3 insertions, 3 deletions on the proof).
- [ ] **Step 3: The Splits on the real course (D19).** For each of `explanations-be` and `explanations`, `mkdir -p <WS>/tmp/<kind>-splits/<kind>` and run `node tools/content/split.js . <that folder>`. Do not edit the course. Report the rows and the batch lines. Proof's figures (re-measure; a different figure is reported, not forced): `explanations-be` 29 rows (`be-words 1`: `sport:w3`; `be-phrases 28`), `explanations` 82 rows (`notes-1 37`, `notes-2 38`, `notes-3 7`). Rule: every `explanations-be` row has `vlaams` true; every `explanations` row has `vlaams` false and no note.
- [ ] **Step 4: The report.** In `<WS>/reports/task-1-impl.md`, one block headed `task 1 Split:` with a line per kind (rows, batch lines as printed) and `fanout.js`'s last line before and after. The task controller quotes it in the Log entry (task-controller.md step 8); an implementer never writes the ledger.
- [ ] **Step 5: Run.** `sh build.sh` (last line `built (local only) index.html (…), artifact.html (…)`, then `git status --short` shows only `tools/content/lib/explain.js`), `FANOUT_LIMIT=570 node test/tools/fanout.js .` ends `<f0> contrôles, KIT CONFORME` (the same count: a comment adds no assertion; the proof's was 1038 after, and the base's first count was not kept, since the base was not run alone: the rule is « equal to Step 1's »).
- [ ] **Step 6: Commit.** `git add tools/content/lib/explain.js` and `git commit -m "docs(content): the comment above the quote guard says any affix whose letters are a known form is quoted, « ge- » included, and the reader only rereads the ending (#{T-a2-release}, #179)"`.

Done when: the comment says what Step 2 gives and nothing else changed; `fanout.js` ends `KIT CONFORME` with the count of Step 1; the block `task 1 Split:` with both Splits' counts is in the report file; one commit of one file.

### Task 2: The open kind takes A2's 29 rules and 66 phrases, cut two whole units a batch (#{T-a2-release})

Class: mechanical
Ticket: #{T-a2-release}
Promises: none
Why: D9, D73 and header Review Focus 2. The `open` kind holds 102 phrases (units 1 to 34) and the 13 rules of `grammar.a1c.js`. A2 adds the 29 rules of `grammar.a2.js` and 66 phrases, three of each unit 35 to 56, named in D73 (the block below is the list as D73 gives it: do not pick again). Cut as A1 is, six units a batch, the A2 batches would weigh 338 to 444 kB, and one batch of the 29 rules 702 kB, and the Read tool refuses a file over 256 kB (262 144 bytes). So A2 is cut two whole units a batch, phrases and rules together, and Merge already routes each row by `RULES.indexOf(row.id)`, to `open.js` or to `open.phrases.js`, so it needs no change. The Split still refuses the nine hand-written tasks of units 1 to 12. Two things ride along: Check refuses a straight apostrophe in an `ask` or a `what`, as #189 made `examples` do, and the kit test's time limit goes from 480 s to 1500 s, because this task adds batches to a run that already took most of 480 s.

**Files:**
- Modify: `tools/content/kinds/open.js` (the header comment, `PHRASES`, `RULES` and its comment, `batchOf` and its comment, `split`, and one guard in `check`).
- Test: `test/tools/fanout.js` (the open block, from the comment line that ends `le genre open */` to its `console.log('  genre open`; at the top, the watchdog's default and its comment; and the places of the bare words, Step 3 item 8).
- Modify: `TESTING.md` (line 26: « 480 s » becomes « 1500 s »), `docs/agents/plan-runs/run-notes.md` (line 33, the limit it names).
- No `src/` file changes, so `index.html` and `artifact.html` do not change; `kinds/open.js`'s `checkVerdict`, `merge` and `readWhole` are not touched.

**Interfaces:**
- Consumes: `grammar.a2.js` rules and `phrases.a2.js` phrases already in the course (plan 5b3); each unit's `level` (`'A1'` for units 1 to 34, `'A2'` for 35 to 56).
- Produces: `K.PHRASES` (168 ids), `K.RULES` (42 ids), the Split's 16 batches that task 9 drafts and task 10 merges.

**Notes:**
- The 22 lines D73 adds to `PHRASES`, word for word, after `'spoed:p2', 'spoed:p3', 'spoed:p4'` (which gains a comma):
  ```js
    'woordjes:p0', 'woordjes:p2', 'woordjes:p3',
    'gaanworden:p0', 'gaanworden:p1', 'gaanworden:p3',
    'lichaam:p0', 'lichaam:p2', 'lichaam:p4',
    'tijdstip:p0', 'tijdstip:p2', 'tijdstip:p4',
    'karakter:p0', 'karakter:p1', 'karakter:p4',
    'praten:p0', 'praten:p1', 'praten:p2',
    'liefde:p1', 'liefde:p2', 'liefde:p4',
    'dingen:p0', 'dingen:p1', 'dingen:p4',
    'huren:p0', 'huren:p2', 'huren:p4',
    'verbinden:p0', 'verbinden:p1', 'verbinden:p3',
    'gezond:p0', 'gezond:p1', 'gezond:p2',
    'werkzoeken:p2', 'werkzoeken:p3', 'werkzoeken:p4',
    'geld:p0', 'geld:p3', 'geld:p4',
    'project:p0', 'project:p3', 'project:p4',
    'gemeente:p2', 'gemeente:p3', 'gemeente:p4',
    'koken:p0', 'koken:p1', 'koken:p4',
    'overleg:p2', 'overleg:p3', 'overleg:p4',
    'auto:p0', 'auto:p1', 'auto:p4',
    'sport:p1', 'sport:p2', 'sport:p4',
    'klachten:p0', 'klachten:p1', 'klachten:p2',
    'afval:p0', 'afval:p3', 'afval:p4',
    'nieuws:p0', 'nieuws:p2', 'nieuws:p3'
  ```
  The last line has no comma: the array closes `];`.
- The cut. `batchOf(units, ui)` takes the unit's rank. A1 (`level === 'A1'`): six whole units a batch, the last ending at the last A1 unit (`units-13-18` … `units-31-34`; `units-1-6` and `units-7-12` for the 36 first phrases, named only). The last A1 batch was `units-31-36` before this task, a name that came from the course's 56 units; it is `units-31-34` now, with the same 12 rows, so a draft folder named `units-31-36` is the old name. A2: two whole units a batch, `units-35-36` … `units-55-56`. `split` puts a phrase in its unit's batch, an A2 rule in its unit's batch after the phrases, an A1 rule in the batch `rules`, last; batches are ordered by their first unit. On the maintainer's reading page a rule row is listed whole (`readWhole` answers `rule task` on a row with `drills`) and a phrase row is sampled; the batch's reader reads every row whole (task 9).
- D19, measured on the real course (Step 4): 11 A2 batches, 95 rows = 66 phrases + 29 rules, the largest `input.json` 91 % of the 262 144-byte limit. If a later task's Merge grows a batch past it, the test of Step 3 names the batch and size.
- The apostrophe. The kit's other Checks refuse a straight apostrophe in what they write (`examples`: `ca4e209`, `9fdbfed`; the phrases factory, words, grammar, scenarios, explain, flemish); no helper is shared, each writes `/'/.test(…)`, and `open` does the same on `ask.fr`, `ask.en` and every need's `what.fr` and `what.en` (a `model`, a `miss` and an `any` are Dutch, where `’` is not needed). The test's own fixture for a rule task (`ER`) wrote « qu\'il » in its fr `ask`; it now writes « qu’il ». Measured: the course's `open.js` and `open.phrases.js` hold no straight apostrophe in an `ask` or a `what` (0 of 22 and 0 of 102 entries before task 10), and task 10's Merge adds none (its rows passed this guard).
- The limit. `test/run-all.sh` and CI do not set `FANOUT_LIMIT`, so the default alone decides there: 480 s cut a loaded run (994 s before this task, 1 247 s after it, with other suites running; 469 s alone after it). The default becomes 1500 s. A number in a watchdog has no test that fails on the old code; the run itself is its check. The two `fanout.js` edits are anchored on `La limite est 480 s` and `|| 480;` only: the rest of that comment was rewrapped by #197 since the first proofs. In a step an implementer follows the command is `FANOUT_LIMIT=570 node test/tools/fanout.js .` in the foreground, with a tool timeout of 600 000 ms: 469 s alone fits, and a `DÉLAI DÉPASSÉ` is a busy machine, so run it once more.
- E27: the test reads the real course as it stands, so it empties its copy of the tables: `open.phrases.js` keeps the 36 tasks of units 1 to 12, `open.js` its nine hand-written tasks. A Merge of A2's rows (task 10) into the real course cannot move what the test counts. The mixed-batch test empties its own copy of `woordjes:p0` and `g-deze-die` for the same reason: Split cuts a named rule only when it has no task (E32).
- The bare words. Check names the first prose of the course that writes a word bare (`tools/content/lib/bare.js`), and the test pinned three such places by hand. A merged note that writes « service » and sorts before « de panne » turned five checks red in the replay. `bareAt(C, w)` reads the place in the course the section loads, with its own reading of the words, not the kit's. « machine », « conversation » and « date » keep their pins: a unit's `blurb` is read before every table, task and text, so no Merge of this plan can come ahead of them. The number of checks does not change.
- E26: nothing here reads `.cache`; the proof runs the suite with `.cache` moved aside.
- Guards the rows can trip: Check's other functions are unchanged and refuse what they refused (shape, rubric, taught-by-unit, spelling, tokens and names, « hoe lang », bare Dutch, quotes); the apostrophe is the one added. A guard no Check function covers: `test/content.js`'s prose ratio of the open tasks (lines 473 to 477) is not read here; task 10 measures it with the merged rows.
- **The proof** (counts only; the reports hold the rest). On a clean LF checkout of `origin/phase-5b` (`2c662e8`) with `task-1.patch` then `task-2.patch` applied by `git am -3`, no conflict (the Red lines and `content.js` were measured on `361cbb9`; the `fanout.js` counts are those of `21d2d45`, measured again after #197). Red: the new test on the old kit printed `FAIL: PHRASES tient 168 phrases, trois par unité : 102, attendu 168`, the Split pin and `les 132 phrases, dans l'ordre du cours`, and, on the kit without the guard, the four `FAIL: Check : … n'écrit pas l'apostrophe droite` lines. Green: `node test/tools/fanout.js .` ended `1071 contrôles, KIT CONFORME` (the base with task 1 prints 1057): 14 more, 9 for the cut (4 in the Split, 5 in the mixed Check and Merge) and 5 for the apostrophe (four refusals, one pass). 469 s alone for the cut; the run is longer with the apostrophe fixtures. `node test/content.js .` ended `28406 contrôles, CONTENU CONFORME`. The real Split printed the 11 A2 lines of Step 4, and `phrase-pick.md`'s 22 lines (9 to 30) are in `open.js` word for word.

- [ ] **Step 1: Baseline.** `FANOUT_LIMIT=570 node test/tools/fanout.js .`, in the foreground with a tool timeout of 600 000 ms: keep the last line `<f0>` (green). Then `node test/content.js .`: keep its last line `<c0>` (green). `git status --short` is empty.
- [ ] **Step 2: The test, red.** In `test/tools/fanout.js`, open block, make these edits, in this order, anchored by text:
  1. In the comment that begins `/* Le cours est entier : les 66 phrases des unités 13 à 34`, say the course holds the 66 phrases of units 13 to 34 and the 66 of units 35 to 56, and that the copy still keeps only the 36 tasks of units 1 to 12 (`drop` and `dropR` empty the rest, A2 included, by the same loops: `table.update` ignores a key the table lacks).
  2. Replace the two lines `/* Même règle que batchOf … */` and `const LAST = 'units-31-' + Math.min(36, CO.RAW.units.length);` with `const LAST = 'units-31-34';` and, after it, `const A2 = [['units-35-36', 8], ['units-37-38', 9], ['units-39-40', 9], ['units-41-42', 9], ['units-43-44', 9], ['units-45-46', 8], ['units-47-48', 9], ['units-49-50', 9], ['units-51-52', 9], ['units-53-54', 9], ['units-55-56', 7]];` (the counts Step 4 prints; re-measure, and if they differ, say so in the report and write the printed ones).
  3. `same(K.PHRASES.length, 102, …)` becomes `168`, message `'PHRASES tient 168 phrases, trois par unité'`.
  4. The Split pin becomes `lines: ['units-13-18 18', 'units-19-24 18', 'units-25-30 18', LAST + ' 12'].concat(A2.map(([b, n]) => b + ' ' + n), 'rules 13')`, message `'… six unités entières par lot de A1, deux par lot de A2 (phrases et règles ensemble), puis les 13 règles de A1'`.
  5. Replace the check `les 66, dans l'ordre du cours` with: `const heldRows = ['units-13-18', 'units-19-24', 'units-25-30', LAST].concat(A2.map(a => a[0])).map(b => rowsOf(HELD, b));`, then `same([].concat(...heldRows).filter(r => !r.drills).map(r => r.id), K.PHRASES.slice(36), 'les 132 phrases, dans l\'ordre du cours')`, `same([].concat(...heldRows).filter(r => r.drills).map(r => r.id), K.RULES.slice(13), 'les 29 règles de A2, chacune dans le lot de son unité, dans l\'ordre du cours')` and `same(heldRows.slice(4).map(rows => rows.every((r, i) => !r.drills || rows.slice(i).every(x => x.drills))), A2.map(() => true), 'dans un lot de A2, les phrases passent avant les règles')`.
  6. The size, as `const sizeOf = file => { try { return fs.statSync(file).size; } catch (e) { return -1; } };`, `const biggest = A2.map(a => sizeOf(path.join(HELD, a[0], 'input.json'))).reduce((m, n) => Math.max(m, n), 0);` and `ok(biggest > 0 && biggest < 262144, 'chaque lot de A2 reste lisible d\'un bloc (moins de 262 144 octets) : le plus gros fait ' + biggest);`.
  7. A named Split of one phrase and one rule of A2: `same(runOp('split.js', [OP, path.join(OP, 'named-mixed', 'open'), 'woordjes:p0', 'g-deze-die']), { code: 0, lines: ['units-35-36 2'] }, 'une phrase et une règle de A2 nommées tombent dans le même lot de deux unités');`.
  8. `RULE_IDS` keeps its 13 ids; add `const RULE_IDS_A2 = [` the 29 ids in the order of `RULES` in Step 3 `];`; `same(K.RULES, RULE_IDS.concat(RULE_IDS_A2), 'RULES tient les 42 règles, dans l\'ordre du cours')`; `same(RL.map(r => r.id), RULE_IDS, 'le lot « rules » tient les 13 règles de A1, dans l\'ordre du cours')`.
  9. Before the line `console.log('  genre open     36 phrases en 2 lots, `, add the mixed batch, in a copy of its own: `const OM = path.join(TMP, 'open-mixed'); copyKit(ROOT, OM);`, `runOm = (script, args) => runIn(OM, script, args)`, `CM0 = course(OM)`, `table.update` on `open.phrases.js` with `{ [CM0.byId('woordjes:p0').nl]: null }` and on `open.js` with `{ 'g-deze-die': null }`; `MD = path.join(OM, 'drafts', 'open')`, `MB = path.join(MD, 'units-35-36')`; `runOm('split.js', [OM, MD, 'woordjes:p0', 'g-deze-die'])` gives `units-35-36 2`; the input rows are `woordjes:p0` then `g-deze-die` (the phrase first); `put(MB, 'draft.json', …)` two rows, each with the input row's `stamp`, and `put(MB, 'review.json', …)` two `keep` with two right answers each, all written by hand and passing Check (the pair of rows is the two examples of task 9's Format, `woordjes:p0` and `g-deze-die`: the task controller quotes both in this task's brief; copy their text; the right answers of their `review.json` are yours to write); then `runOm('check.js', [MB])` gives `{ code: 0, lines: ['ok input.json 2 rows', 'ok draft.json 2 rows', 'ok review.json 2 keep, 0 dispute'] }`, `runOm('merge.js', [OM, MD])` gives `lines: ['ok open 2 taken, 0 dropped', 'ok open.phrases.js 1 set, 0 removed', 'ok open.js 1 set, 0 removed']`, and the two tables hold the phrase under its Dutch and the rule under `g-deze-die`.
  10. The apostrophe. In the rule task `ER` (the `const ER = {` of the Check tests), write `qu’il` in its fr `ask`, where it wrote `qu\'il`. After the list of `[patch, line, m]` triples that ends with `'une citation n\'est pas vide'` and its `.forEach(([patch, line, m]) => has(patch, line, m));`, add four triples through the same `has`, each appending a straight apostrophe to one field of the passing row: `r.ask.fr += ' C\'est simple.'` expects `'ask.fr writes a straight apostrophe « \' »: write « ’ »'`; `r.ask.en += ' It\'s simple.'` expects `'ask.en writes a straight apostrophe « \' »: write « ’ »'`; `r.need[0].what.fr += ' (c\'est simple)'` expects `'need 1: what.fr writes a straight apostrophe « \' »: write « ’ »'`; `r.need[0].what.en += ' (it\'s simple)'` expects `'need 1: what.en writes a straight apostrophe « \' »: write « ’ »'`; messages in French (`'l\'ask fr n\'écrit pas l\'apostrophe droite'`, and so on). Then one `same(why(r => { … }), [], 'l\'apostrophe typographique passe, dans un ask et dans un what, en français et en anglais')` that appends the same four texts with `’`.
  Run `FANOUT_LIMIT=570 node test/tools/fanout.js .` on the old `open.js`: it must print the `FAIL` lines of items 3 to 5 (`PHRASES tient 168 phrases … : 102, attendu 168`, the Split pin, `les 132 phrases`) and the four `FAIL: Check : … n'écrit pas l'apostrophe droite` lines of item 10. Quote them in the report. On the old kit the run then ends in a `CRASH Error: ENOENT … open-mixed…`, since its Split cuts no A2 batch: expected. This is the red.
- [ ] **Step 3: The kit.** In `tools/content/kinds/open.js`:
  1. The header comment: `Les 13 règles de grammar.a1c.js (RULES) ont la leur` becomes `Les 42 règles de grammar.a1c.js et de grammar.a2.js (RULES) ont la leur`, the paragraph reflowed.
  2. `PHRASES`: put a comma after `'spoed:p4'` and add the 22 lines of the Notes.
  3. `RULES`: after `'g-om-op-in'` add, in this order, `'g-deze-die', 'g-scheidbaar-ge', 'g-mijn-hand', 'g-verleden-zwak', 'g-geleden', 'g-vergrotend', 'g-verleden-sterk', 'g-indirecte-vraag', 'g-toen-als', 'g-vast-voorzetsel', 'g-betrekkelijk', 'g-zou', 'g-staan-liggen', 'g-nadat-na', 'g-wederkerend', 'g-te-infinitief', 'g-jaartal', 'g-samenstelling', 'g-zullen', 'g-om-te', 'g-aan-het', 'g-er-twee', 'g-er-voorzetsel', 'g-mag-niet', 'g-laten', 'g-overtreffend', 'g-passief', 'g-hem-het', 'g-men-je'`; its comment says « Les règles de grammar.a1c.js, puis celles de grammar.a2.js, dans l'ordre du cours ».
  4. Replace the comment and the arrow `const batchOf = (ui, n) => …` (`/* Six unités entières par lot, le dernier s'arrêtant à la dernière unité du cours (units-31-34). */`) with a comment saying A1 is six whole units a batch ending at unit 34, A2 two whole units a batch, phrases and rules together, and why (six units or one batch of rules would pass the 256 kB the Read tool refuses), and:
     ```js
     function batchOf(units, ui) {
       const a1 = units.filter(u => u.level === 'A1').length;
       if (ui < a1) { const lo = 6 * Math.floor(ui / 6); return 'units-' + (lo + 1) + '-' + Math.min(lo + 6, a1); }
       const lo = a1 + 2 * Math.floor((ui - a1) / 2);
       return 'units-' + (lo + 1) + '-' + Math.min(lo + 2, units.length);
     }
     ```
  5. `split`: its comment says a phrase goes to its unit's batch, an A2 rule to its unit's batch after the phrases, an A1 rule to `rules`, last. Add `first = {}` to `const F = facts(C, ctx.repo), batches = {}, …`; in the phrase loop `b = batchOf(C.RAW.units, ui)` and after it `first[b] = Math.min(ui, first[b] === undefined ? ui : first[b]);`; in `owed.forEach` build `const s = sourceOf(C, id), ui = F.index.get(s.unit);` and `const row = { …the same fields, vocab: F.taught[ui] };`, then `if (C.RAW.units[ui].level === 'A1') { rules.push(row); return; }`, `const b = batchOf(C.RAW.units, ui);`, the same `first[b]` line, and `(batches[b] = batches[b] || []).push(row);`; and `const out = Object.keys(batches).sort((a, b) => first[a] - first[b]).map(b => ({ batch: b, rows: batches[b] }));`. `if (rules.length) out.push({ batch: 'rules', rows: rules });` stays.
  6. The guard, in `check`, after the line `strings.forEach(s => tokenFreeWords(s)…` and before the « hoe lang » comment: a French comment (« L'apostrophe typographique « ’ » dans un ask et dans un what, jamais la droite, comme les exemples (#189). »), then `[['ask.fr', row.ask.fr], ['ask.en', row.ask.en]].concat(...row.need.map((n, i) => [['need ' + (i + 1) + ': what.fr', n.what.fr], ['need ' + (i + 1) + ': what.en', n.what.en]])).forEach(([at, s]) => { if (/'/.test(s)) out.push(at + ' writes a straight apostrophe « \' »: write « ’ »'); });` (the line breaks before `.forEach`).
  7. The limit, in `test/tools/fanout.js` (the top of the file), two edits anchored on these strings and nothing else: `La limite est 480 s` becomes `La limite est 1500 s (469 s seul après la tâche 2 du plan 5b4 ; 994 s avant elle et 1 247 s après, sous la charge d'autres suites)` (the comment goes on as it does: `, et` and `FANOUT_LIMIT=<secondes> la change`), and `|| 480;` becomes `|| 1500;`. Then `TESTING.md` line 26: `sous une limite de temps (480 s ; ` becomes `sous une limite de temps (1500 s ; `; and `docs/agents/plan-runs/run-notes.md` line 33: `is its time limit (480 s), not` becomes ``is its time limit (`FANOUT_LIMIT`, 570 s in the brief, or 1500 s by default), not``, the rest of the sentence unchanged.
  8. The bare words, in `test/tools/fanout.js` only, seven edits anchored on text:
     - after `const browser = require('../lib/browser');`, two lines: `const tree = require('../lib/tree');` and `const { QUOTED_FIELDS, HTML_FIELDS } = require('../lib/quoted');`;
     - in the comment « Ce que plusieurs genres attendent », `SERVICE, la note de « de panne », écrit « service » nu)` becomes `bareAt nomme la première prose du cours chargé qui l'écrit nu, car une ligne fondue avant elle la déplace)`, the line cut at the file's width;
     - `const SERVICE = 'byDutch.notes["de panne"]';` becomes:
       ```js
       const bareAt = (C, w) => {
         const out = s => s.toLowerCase().replace(/«[^»]*»|“[^”]*”/g, ' ').split(/[^\p{L}]+/u).indexOf(w) >= 0;
         let at = '';
         tree.visitCourse(C.NL.content, (x, key, where) => {
           if (at || !x || typeof x.fr !== 'string' || typeof x.en !== 'string' || QUOTED_FIELDS.concat(HTML_FIELDS).indexOf(key) < 0) return;
           if (out(x.fr) && out(x.en)) at = where;
         });
         return at;
       };
       ```
     - before `const SVC = D('Die service`, the line `const SERVICE = bareAt(CA, 'service');`;
     - before `const withS = f =>`, the line `const SERVICE = bareAt(CB, 'service');`;
     - in the « teams » check, `and sheets[4].title writes it bare` becomes `and ' + bareAt(CE, 'teams') + ' writes it bare`;
     - in the « restaurant » check, `(byDutch["open.phrases"]["De soep is te zout."].ask): test/lang.js` becomes `(' + bareAt(CF, 'restaurant') + '): test/lang.js`.
- [ ] **Step 4: The Split on the real course (D19).** `node tools/content/split.js . <WS>/tmp/open-split/open` (a scratch folder, never `<WS>/drafts/`). Quote its lines. Proof's figures: `units-35-36 8`, `units-37-38 9`, `units-39-40 9`, `units-41-42 9`, `units-43-44 9`, `units-45-46 8`, `units-47-48 9`, `units-49-50 9`, `units-51-52 9`, `units-53-54 9`, `units-55-56 7`: 11 batches, 95 rows (66 phrases + 29 rules, the header's count). Also report the largest `input.json` of the folder in bytes (proof: 239 143, `units-53-54`): it is below 262 144, or say so with the sizes and propose a cut. A different figure is reported, not forced.
- [ ] **Step 5: Green.** `FANOUT_LIMIT=570 node test/tools/fanout.js .`, in the foreground with a tool timeout of 600 000 ms, ends `<f0 + 14> contrôles, KIT CONFORME`. Then `mv .cache .cache.off`, run it again the same way, and put `.cache` back (header, « `.cache` aside »): the same last line. `node test/content.js .` ends with the count it printed in Step 1's tree (no `src/` file changed). Then the proof of item 8: in `src/content/notes.js`, just before the `'België'` line (the test also holds the table's order), add the line `'Anders nog iets?': { fr: 'La question de fin de service.', en: 'The closing question of a service.' },`, run the kit test once more: the same last line (with the old pins the same line gives 5 `FAIL`, each naming `byDutch.notes["Anders nog iets?"]`). Take the line out: `git diff --stat -- src` prints nothing.
- [ ] **Step 6: Commit.** `git add tools/content/kinds/open.js test/tools/fanout.js TESTING.md docs/agents/plan-runs/run-notes.md` and `git commit -m "feat(content): the open kind takes A2's 29 rules and 66 phrases, cut two whole units a batch, refuses a straight apostrophe, and the kit test's limit is 1500 s (#{T-a2-release})"`.

Done when: `K.PHRASES` has 168 ids with the 22 lines of the Notes word for word, `K.RULES` 42; the Split of the real course prints the 11 A2 lines of Step 4 (its A1 phrases and rules already hold their tasks, so no A1 line and no `rules`; the test's emptied copy prints them after the four A1 lines and before `rules 13`), and every A2 batch is below 262 144 bytes; the nine tasks of units 1 to 12 are still refused (`g-v2`: `not a row the kind's split cuts`); Check refuses a straight apostrophe in an `ask` and in a `what`, in both languages, and passes the typographic one; the default limit of `fanout.js` is 1500 s, in the file, in `TESTING.md` and in `run-notes.md`; the new test is red on the old kit and green on the new one, with and without `.cache`; one commit of four files.

### Task 3: The texts' floor of 100 words from unit 35, one rule for Check and the suite

Class: mechanical
Ticket: #{T-a2-release}
Promises: none
Why: D50. A2's 22 texts hold at least 100 words (units 1 to 6 keep 40, units 7 to 34 keep 80, and the 34 A1 texts are not touched). Today the floor is written twice: in `test/lib/texts.js` (`problems()`, which `test/content.js` and the kind's Check both call) and in `tools/content/kinds/texts.js` (the Split writes `words.min` into each input row, which the drafter reads). A single rule, `TX.floor(ui, units)`, now serves both, so a text of 90 words in unit 35 fails in its batch, where its drafter fixes it, not at Merge a full suite later. The rule reads the unit's `level` (`'A2'` from unit 35), not a number of unit: a unit added later at A2 is covered, and the suite pins that A2 is exactly units 35 to the last, with the floor following the place unit by unit.

The same task closes a gap of the texts' Check, found while this plan was proved. A word new to the course must not be one that the course's prose writes bare in both languages (`test/lang.js` 6d.4) nor one `QUOTE_OK` excuses (6d.3). Every other kind this plan merges asks `tools/content/lib/bare.js` for both at Check; `texts` does not. Measured on the merged proof copy: a text with « service » passes Check, and 6d.4 then names two notes; one with « machine », seven places; one with « merk », 6d.3. `test/content.js` sees none of it.

**Files:**
- Modify: `test/lib/texts.js` (`LIMITS`, the new `floor`, `problems()`, the export, the header comment).
- Modify: `tools/content/kinds/texts.js` (one line of `Split`: `words.min`; two `require` lines, three lines of `check` and the header comment: Step 5b).
- Modify: `test/content.js` (section 7, nine checks after the `trop court après l’unité 6` line).
- Modify: `test/tools/fanout.js` (texts section, nine `same` checks after the `le texte fait à la main passe Check` line).
- Build writes nothing that is committed here: `index.html` and `artifact.html` embed no test and no kit file, so `git status --short` after `sh build.sh` lists only the four files above.

**Interfaces:**
- Consumes: the base's `texts` kind and `test/lib/texts.js`; `units[ui].level` (`'A1'` for units 1 to 34, `'A2'` for 35 to 56).
- Produces: `TX.floor(ui, units)` and `LIMITS.minByLevel`; each texts input row's `words.min` is 100 from unit 35; Check prints `sentence <k>: « <word> » would become Dutch of the course, and …` (task 11 quotes both in its Format).

**Notes:**
- Counts are rules: the `content.js` count of Step 1 plus 9, the `fanout.js` count of Step 1 plus 9. No test of the course's real texts moves: the 34 A1 texts keep their floors, and their words are already the course's Dutch, which `bareRefusals` never refuses (a named unit recut with its `current` neither).
- D19, the Split on the real course, and the Read limit: the 11 batches are measured in Step 7.
- Comments are French, as the files' are. Anchors, all in the base and untouched by tasks 1 and 2: `const LIMITS = { max: 150, shortUnits: 6, minShort: 40, min: 80, glossed: 5 };`; `min = ui < LIMITS.shortUnits ? LIMITS.minShort : LIMITS.min;`; `module.exports = { LIMITS, TOKENS, facts, problems, refs, reasons, count, sample };`; `words: { min: ui < T.LIMITS.shortUnits` in `Split`; the line `broken('trop court après l’unité 6', …` in `test/content.js`.
- Tests never read `.cache` (E26): Step 6 runs them with it moved aside.
- **The proof.** On `$T/proofs/T-texts6` (a clone with `core.autocrlf=false`, the base with the patches of tasks 1 and 2 applied by `am -3`, then this commit; the line endings of a clone can change a fanout result, so use LF): Step 1 on the base, `28406 contrôles, CONTENU CONFORME`. Step 3 red on the old code (quoted there). Step 6 green, `.cache` aside: `28415 contrôles, CONTENU CONFORME` (28406 + 9) and, on tasks 1 to 3, `FANOUT_LIMIT=1500 node test/tools/fanout.js .` ended Step 1's count plus 6 before Step 5b was written. With Step 5b, on the replay copy: task 2 ends `1071 contrôles, KIT CONFORME` (1053 before #197); the nine checks on the old `check`, with the floor in, two `ÉCHEC(S)` (« merk » and « service », the lines of Step 3); with Step 5b, `1080 contrôles, KIT CONFORME`; the 22 texts of the replay all pass the new Check, and the tree of tasks 1 to 12 ends on the same count. The two new checks seen red: with `floor` forced to 80 at unit 40 (`ui === 39 ? 80 : …` in front of the rule), `FAIL: garde des textes : le plancher ne suit pas la place aux unités 40`, `28415 contrôles, 1 ÉCHEC(S)`; with unit 40's `level` changed to `'A1'` in `lexicon.a2.js` and the page built, `FAIL: garde des textes : A2 n’est pas exactement l’ensemble des unités 35 à 56` and the floor line above, `28415 contrôles, 2 ÉCHEC(S)`; both put back, green again. Step 7: 11 lines `units-35-36 2` … `units-55-56 2`, `input.json` between 253 963 and 254 068 bytes, margin 8 076 bytes below the limit; every row `"words":{"min":100,"max":150,"outside":5}`.

- [ ] **Step 1: Baseline.** `node test/content.js .` and `FANOUT_LIMIT=570 node test/tools/fanout.js .` (header, « Running the suite »; run again on `DÉLAI DÉPASSÉ`). Keep both last lines: `<c0>` and `<f0>`, both green.
- [ ] **Step 2: The checks, before the code.** In `test/content.js`, after the `broken('trop court après l’unité 6', …` line, add:
  ```js
  /* Le plancher d'A2 (D50) : 100 mots dès l'unité 35, 80 pour les unités 7 à 34, 40 pour les six premières. Un texte
     de n mots : des phrases de quatre mots, puis une phrase des premiers mots de la première (« Hallo ik ben. »). */
  const sized = n => {
    const t = Array.from({ length: Math.floor(n / 4) }, () => JSON.parse(JSON.stringify(S1))), r = n % 4;
    if (r) t.push({ nl: ['Hallo', 'ik', 'ben'].slice(0, r).join(' ') + '.', fr: ['Bonjour', 'je', 'suis'].slice(0, r).join(' ') + '.', en: ['Hello', 'I', 'am'].slice(0, r).join(' ') + '.', words: S1.words.slice(0, r) });
    return t;
  };
  const first35 = units.findIndex(u => u.level === 'A2'), floorAt = (n, ui) => TX.problems(sized(n), ui, K).filter(r => /^the text has \d+ words: at least/.test(r));
  ok(first35 === 34, 'la première unité d’A2 n’est pas la 35 : ' + (first35 + 1));
  ok(TX.count(sized(90), 34, K).words === 90 && TX.count(sized(85), 33, K).words === 85, 'garde des textes : sized(n) n’a pas n mots');
  ok(floorAt(90, first35).join() === 'the text has 90 words: at least 100 in unit 35', 'garde des textes, 90 mots en unité 35 : attendu « at least 100 in unit 35 », obtenu ' + JSON.stringify(floorAt(90, first35)));
  ok(floorAt(99, first35).length === 1 && floorAt(100, first35).length === 0, 'garde des textes : 99 mots refusés et 100 admis en unité 35 : ' + JSON.stringify([floorAt(99, first35), floorAt(100, first35)]));
  ok(floorAt(85, first35 - 1).length === 0 && floorAt(79, first35 - 1).join() === 'the text has 79 words: at least 80 in unit 34', 'garde des textes : 85 mots admis et 79 refusés en unité 34 : ' + JSON.stringify([floorAt(85, first35 - 1), floorAt(79, first35 - 1)]));
  ok(floorAt(100, units.length - 1).length === 0 && floorAt(99, units.length - 1).length === 1, 'garde des textes : le plancher de 100 tient jusqu’à la dernière unité : ' + JSON.stringify([floorAt(100, units.length - 1), floorAt(99, units.length - 1)]));
  ok([0, 5, 6, first35 - 1, first35, units.length - 1].map(ui => TX.floor(ui, units)).join() === '40,40,80,80,100,100', 'TX.floor(ui, units) : 40 jusqu’à l’unité 6, 80 jusqu’à la 34, 100 ensuite : ' + [0, 5, 6, first35 - 1, first35, units.length - 1].map(ui => TX.floor(ui, units)).join());
  /* Les unités 36 à 55 : A2 est exactement l’ensemble des unités de la 35 à la dernière, et le plancher suit la place,
     unité par unité (le niveau lu à l’exécution, aucun compte écrit). */
  ok(units.every((u, i) => (u.level === 'A2') === (i >= first35)), 'garde des textes : A2 n’est pas exactement l’ensemble des unités ' + (first35 + 1) + ' à ' + units.length);
  { const bad = units.map((u, i) => i).filter(i => TX.floor(i, units) !== (i < 6 ? 40 : i < first35 ? 80 : 100));
    ok(!bad.length, 'garde des textes : le plancher ne suit pas la place aux unités ' + bad.map(i => i + 1).join()); }
  ```
  In `test/tools/fanout.js`, after the `le texte fait à la main passe Check` line, add the nine checks below (`QO`, `PROSE_BARE` and `bareAt` are at the top of the file, `CT` is the section's; `runTx`, `put`, `rowsOf`, `HELD`, `TX` are the section's own). `sized(u, n)` builds a text of n words from the unit's first one-word item, four words a sentence and the remainder in a last sentence, each word named by its own item id, so Check asks nothing of a word but its id; the assertions decide it:
  ```js
  /* Le plancher d'A2 (D50) : le Split donne 100 mots à l'unité 35 et 80 à l'unité 33 ; Check refuse un texte de
     90 mots à l'unité 35 et admet un texte de 85 mots à l'unité 34 (la même fonction que test/content.js). */
  const A2 = units.findIndex(u => u.level === 'A2'), u35 = units[A2], u34 = units[A2 - 1];
  same([rowsOf(HELD, 'units-33-34')[0].words.min, rowsOf(HELD, 'units-35-36')[0].words.min, rowsOf(HELD, 'units-55-56')[1].words.min], [80, 100, 100],
    'le Split donne 80 mots au moins à l\'unité 33, et 100 aux unités 35 et 56');
  const FD = path.join(TX, 'floor', 'texts');
  same(runTx('split.js', [TX, FD, u34.id, u35.id]), { code: 0, lines: ['units-33-34 1', 'units-35-36 1'] }, 'deux unités nommées, de chaque côté du plancher');
  const sized = (u, n) => {
    const wi = u.words.findIndex(x => !/[ -]/.test(x.nl)), w = u.words[wi], one = k => ({ nl: Array(k).fill(w.nl).join(' ') + '.', fr: Array(k).fill(w.fr || w.nl).join(' ') + '.', en: Array(k).fill(w.en).join(' ') + '.', words: Array(k).fill(u.id + ':w' + wi) });
    const t = Array.from({ length: Math.floor(n / 4) }, () => one(4));
    if (n % 4) t.push(one(n % 4));
    return t;
  };
  const drafted = (batch, u, n) => { put(path.join(FD, batch), 'draft.json', [{ id: u.id, stamp: rowsOf(FD, batch)[0].stamp, sentences: sized(u, n) }]); return runTx('check.js', [path.join(FD, batch)]); };
  same(drafted('units-35-36', u35, 90), { code: 1, lines: ['ok input.json 1 rows', 'fail draft.json ' + u35.id + ': the text has 90 words: at least 100 in unit 35'] }, 'Check refuse 90 mots à l\'unité 35');
  same(drafted('units-35-36', u35, 100), { code: 0, lines: ['ok input.json 1 rows', 'ok draft.json 1 rows'] }, 'Check admet 100 mots à l\'unité 35');
  same(drafted('units-33-34', u34, 85), { code: 0, lines: ['ok input.json 1 rows', 'ok draft.json 1 rows'] }, 'Check admet 85 mots à l\'unité 34');
  same(drafted('units-33-34', u34, 79), { code: 1, lines: ['ok input.json 1 rows', 'fail draft.json ' + u34.id + ': the text has 79 words: at least 80 in unit 34'] }, 'Check refuse 79 mots à l\'unité 34');
  /* Le néerlandais qu'un texte ajoute au cours : un mot de QUOTE_OK et un mot que la prose du cours écrit nu sont
     refusés à Check (test/lang.js 6d.3 et 6d.4), un autre mot nouveau passe. La phrase est la 26e, après 100 mots. */
  const added = w => {
    const t = sized(u35, 100), one = t[0].words[0], nl = t[0].nl.split(' ')[0];
    t.push({ nl: nl + ' ' + w + '.', fr: 'Un mot.', en: 'A word.', words: [one, { fr: 'mot', en: 'word' }] });
    put(path.join(FD, 'units-35-36'), 'draft.json', [{ id: u35.id, stamp: rowsOf(FD, 'units-35-36')[0].stamp, sentences: t }]);
    return runTx('check.js', [path.join(FD, 'units-35-36')]);
  };
  const refusedAt = why => ({ code: 1, lines: ['ok input.json 1 rows', 'fail draft.json ' + u35.id + ': ' + why] });
  same(added('merk'), refusedAt(QO('sentence 26')), 'Check refuse un texte qui écrit « merk », un mot de QUOTE_OK');
  same(added('service'), refusedAt(PROSE_BARE('sentence 26', 'service', bareAt(CT, 'service'))), 'Check refuse un texte qui écrit « service », que la prose du cours écrit nu');
  same(added('egel'), { code: 0, lines: ['ok input.json 1 rows', 'ok draft.json 1 rows'] }, 'Check admet un texte qui ajoute au cours un mot que rien n\'écrit nu');
  ```
  If the section's `units` or `path` are named otherwise in the file, use its names: the text of the checks is what counts.
- [ ] **Step 3: Red, on the old code.** `node test/content.js .` fails with the four lines of the new checks that the old floor cannot meet: `FAIL: garde des textes, 90 mots en unité 35 : attendu « at least 100 in unit 35 », obtenu []`, `FAIL: garde des textes : 99 mots refusés et 100 admis en unité 35 : [[],[]]`, `FAIL: garde des textes : le plancher de 100 tient jusqu’à la dernière unité : [[],[]]`, and `CRASH TypeError: TX.floor is not a function` (the seventh check calls the new function; the two checks after it never run). `FANOUT_LIMIT=570 node test/tools/fanout.js .` fails with `FAIL: le Split donne 80 mots au moins à l'unité 33, et 100 aux unités 35 et 56 : [80,80,80], attendu [80,100,100]` and `FAIL: Check refuse 90 mots à l'unité 35 : {"code":0,"lines":["ok input.json 1 rows","ok draft.json 1 rows"]}, attendu {"code":1,…"fail draft.json woordjes: the text has 90 words: at least 100 in unit 35"…}`. Two more: `FAIL: Check refuse un texte qui écrit « merk », un mot de QUOTE_OK : …` and `FAIL: Check refuse un texte qui écrit « service », que la prose du cours écrit nu : …`; before Step 4 each shows `"code":0` where 1 is expected. The checks of 85 words admitted and 79 refused in unit 34 pass on the old code on purpose: they pin the A1 floor that does not move; so does « egel », a new word nothing writes bare: it pins that the guard refuses no more than 6d. Quote the failing lines in the report.
- [ ] **Step 4: The rule.** In `test/lib/texts.js`, replace the `LIMITS` line with the two blocks below, replace `min = ui < LIMITS.shortUnits ? LIMITS.minShort : LIMITS.min;` in `problems()` with `min = floor(ui, K.units);`, and add `floor` to the export (`module.exports = { LIMITS, TOKENS, floor, facts, … }`). In the header comment, the `texts.LIMITS` entry gains `minByLevel` and « 100 dans les unités d'A2 (D50) », and a new entry `texts.floor(ui, units)` says it is the only rule that `problems` and the texts kind's Split read.
  ```js
  const LIMITS = { max: 150, shortUnits: 6, minShort: 40, min: 80, minByLevel: { A2: 100 }, glossed: 5 };

  /* Le plancher de mots d'une unité (D50) : 40 dans les six premières, puis celui de son niveau (100 en A2, soit
     dès l'unité 35), 80 sinon. Une seule règle : problems() et le Split du genre texts l'appellent. */
  const floor = (ui, units) => ui < LIMITS.shortUnits ? LIMITS.minShort : LIMITS.minByLevel[units[ui].level] || LIMITS.min;
  ```
- [ ] **Step 5: The Split.** In `tools/content/kinds/texts.js`, `words: { min: T.floor(ui, units), max: T.LIMITS.max, outside: T.LIMITS.glossed },` replaces the `min:` that tested `ui < T.LIMITS.shortUnits`. `units` is the list the loop already walks.
- [ ] **Step 5b: The new words.** In the same file: after `const path = require('path');`, the lines `const { courseWords } = require('../../../test/lib/dutch');` and `const { bareOf, bareRefusals } = require('../lib/bare');`; in `check`, after `const out = T.reasons(row.sentences, ui, K);`:
  ```js
  (Array.isArray(row.sentences) ? row.sentences : []).forEach((s, k) => {
    if (s && typeof s.nl === 'string') bareRefusals(bareOf(C), courseWords(s.nl)).forEach(m => out.push('sentence ' + (k + 1) + ': ' + m));
  });
  ```
  and in the header comment, after « et tout nl, fr ou en changé. »: « Il refuse aussi un mot nouveau que test/lang.js refuserait une fois le texte fondu (tools/content/lib/bare.js) : un mot de QUOTE_OK (6d.3), un mot que la prose du cours écrit nu (6d.4). », the lines cut at the comment's width. Nothing else in the file changes.
- [ ] **Step 6: Green, `.cache` aside, and the two new checks red.** `mv .cache .cache.off`, then `node test/content.js .` ends `<c0 + 9> contrôles, CONTENU CONFORME` and `FANOUT_LIMIT=570 node test/tools/fanout.js .` ends `<f0 + 9> contrôles, KIT CONFORME`; `.cache` put back at the end (header, « `.cache` aside »: `content.js` has made an empty one). Then, one at a time and each put back: (a) in `test/lib/texts.js`, `const floor = (ui, units) => ui === 39 ? 80 : ui < …` makes `node test/content.js .` print `FAIL: garde des textes : le plancher ne suit pas la place aux unités 40`; (b) `level: 'A1'` for unit 40 (`praten`) in `src/content/lexicon.a2.js`, then `sh build.sh`, makes it print two lines, `FAIL: garde des textes : A2 n’est pas exactement l’ensemble des unités 35 à 56` and the floor line of (a); quote both, put both back, `sh build.sh` (last line `built (local only) index.html (…), artifact.html (…)`). `git status --short` lists the four files and no build output.
- [ ] **Step 7: The Split on the real course (D19, the Read margin).** `node tools/content/split.js . "<WS>/tmp/texts-splits/texts"` prints 11 lines, `units-35-36 2` to `units-55-56 2`, exit 0. `wc -c` the 11 `input.json`: report the largest and its margin below 262 144. Every row has `"words":{"min":100,"max":150,"outside":5}`. A margin under 4 000 bytes is a ruling for the run controller before task 11 starts (a batch of one unit), not a thing to fix here.
- [ ] **Step 8: Commit.** `git add test/lib/texts.js tools/content/kinds/texts.js test/content.js test/tools/fanout.js` and `git commit -m "feat(content): the texts' floor is 100 words from unit 35, one rule for Check and the suite, and Check refuses a new word lang.js would refuse (D50) (#{T-a2-release})"`.

Done when: `TX.floor` is the only place the floor is computed, and `problems()` and the Split both call it; each new check that Step 3 names as red is seen red on the old code (the two last of `content.js` under their mutation, Step 6), the others pass on both on purpose, and all are green on the new one; the A1 floors (40, 80) are pinned and unchanged; Check refuses a text with « merk » and one with « service »; `content.js` and `fanout.js` end with the counts of Step 6; the largest `input.json` is reported with its margin; one commit of four files.

### Task 4: The learner pass plays a URL; backup.js and release.js play D54's check

Class: mechanical
Ticket: #{T-a2-release}
Promises: none. It leaves: `release.js` fails with « only 0 open A2 text(s) of units 35 to 45, 3 wanted » until Merge texts (task 12) has written the A2 texts; gate 15 is where it must pass.

Why: D54 and D75 make the release check a learner's walk on the preview, in Edge, with a backup of units 1 to 45 pasted in. Today `tools/learner-pass/common.js` only serves a folder. This task gives it `LEARNER_PASS_URL` (no header, no secret: D75's exception is the only door), taps « Continuer sans compte » when the page has sync on, and adds the two scripts gate 15 runs: `backup.js` (makes the backup) and `release.js` (pastes it, plays the first day and three A2 texts). Nothing under `src/` changes, so no build.

Files:
- Modify: `tools/learner-pass/common.js` (header comment; `open()`; add `remoteUrl()` and `skipAccount()`; exports).
- Modify: `tools/learner-pass/sweep.js` (Step 5b).
- Create: `tools/learner-pass/backup.js`, `tools/learner-pass/release.js`.
- Modify: `tools/learner-pass/README.md` (two table rows after the `rules.js` row; a section `### A page already online` before `## Reading a fault`).
- Test: `test/tools/learner-pass.js` (two sections added before the final `console.log`, headed `LA PASSE JOUE UNE ADRESSE` and `LA SAUVEGARDE ET LA VÉRIFICATION DE LA SORTIE`). The file is already in `test/run-all.sh`.

Interfaces:
- Consumes: `NL.state.exportAll()/importAll()`, `NL.srs.seed()/fold()/compose()`, `NL.content.units()/itemsOf()/texts()/textOpen()`, `test/lib/browser.js`, `session.js`'s `playSession` and `STUCK`.
- Produces: `common.js` exports `{ open, verdict, sleep, skipAccount, ROOT, SHOTS }`; `backup.js` exports `{ insideRepo, makeBackup, MET_UNTIL }`; `release.js` exports `{ pickTexts, judgeHome }`. CLI: `node tools/learner-pass/backup.js <repo> <out.json>`, `node tools/learner-pass/release.js <folder> <backup.json>` (folder first, `.` for the repository).

Notes:
- The backup is the first-day state D54 asks for: a record at rung 3 for every item of units 1 to 45, due 56 days out, interval 56 days, nothing of 46 to 56, no learner name, town or company, empty `custom` and `log`. `backup.js` refuses an output inside any repository (it walks up looking for `.git`, a folder or a worktree's file) and prints the reason; the file goes to the system temp folder, never under the repository, never committed.
- `LEARNER_PASS_URL` must be a plain http(s) address. A login, a query or a fragment throws « LEARNER_PASS_URL must be a plain http(s) address: no login or token belongs in it »; the message never repeats the address. Without the variable the folder is served as before.
- The URL mode and the skip are tested without a browser: the test loads the real `common.js` with a fake `playwright-core` (a `Module._load` hook, undone afterwards).
- Tests never read `.cache` (E26). Proof: the suite is run with `.cache` moved aside, below.
- The three A2 texts: `pickTexts` takes the first, the middle and the last open text of units 35 to 45 (35, 40, 45 when all eleven exist). They come with task 12's Merge; this task cannot show them without stand-ins (Step 8).
- Anchors were read on a tree with the patches of tasks 1, 2 and 3 applied (none touches `tools/learner-pass/` or `test/tools/learner-pass.js`); this task is one commit on top of them.
- `insideRepo` takes the real path of the deepest existing folder of the output before it walks up, so a link or junction to a folder inside a repository is refused too. A token written into the path of `LEARNER_PASS_URL` cannot be detected: the README says so.
- `release.js` wraps the session and the texts in `guarded(problems, step, fn)`: a step that throws (a Playwright timeout) becomes one `PROBLEM: <step>: <first line>` and the run still ends on `verdict`.
- TESTING.md's line on this suite and CLAUDE.md's list of learner-pass scripts need the two new scripts: task 14 owns that update.
- **The proof.** Writer's copy `$T/proofs/L3` (the base plus the patches of tasks 1 to 3, then this commit); Edge with `LEARNER_PASS_CHANNEL=msedge`; the page served by a local Node `http` server on 127.0.0.1 from a sync-on build with a placeholder key (never committed). Figures below are that copy's.

- [ ] **Step 1: Write the tests, red.** Add the two sections to `test/tools/learner-pass.js` (English messages, French comments and headings). The first plays the real `common.js` through a fake Playwright: URL mode goes to the address and serves no folder; the skip is clicked once and the route reaches `vandaag`; nothing is clicked with sync off; an account screen that never opens is reported; local mode goes to `http://127.0.0.1:<port>/`; an address with a login or a token is refused. The second spawns `backup.js`: `insideRepo` true for a clone and a worktree, false outside; the refusal exits 1 and writes nothing; a write prints `BACKUP WRITTEN: <n> items`; every item of units 1 to 45 has a record and nothing else; none due within 28 days; no personal data; a fresh page that imports it has 0 due and only unit 46 new; a path reached through a link (a junction made with `fs.symlinkSync(…, 'junction')`, the case skipped with a printed line where links cannot be made) to a folder BELOW a repository's root is refused (a link to the root itself shows the root's own `.git` through the link, so the walk finds it even without `realpath` and the check cannot go red); `pickTexts` and `judgeHome` cases; `release.guarded` turns a thrown `TimeoutError` into the one problem `the session: page.click: Timeout 30000ms exceeded.`.

- [ ] **Step 2: See it fail on the old code.** Copy the test onto a tree at the base and run `node test/tools/learner-pass.js <tree>`. Expected, measured:
  ```
  LA PASSE JOUE UNE ADRESSE
    FAIL: with LEARNER_PASS_URL set, the pass goes to that address and serves no folder: went to ["http://127.0.0.1:64917/"]
    FAIL: a page with sync on opens on the account screen: the pass taps « Continuer sans compte » once and reaches the home: []
    FAIL: a page with sync on that never opens the account screen is reported: []
    FAIL: an address that carries a login or a token is refused: [null,null]
  LA SAUVEGARDE ET LA VÉRIFICATION DE LA SORTIE
  FAIL: Error: Cannot find module '…\tools\learner-pass\backup.js'
  ```
  The port varies. Leave the base tree as it is; nothing to undo in the repository. The link and `guarded` checks are seen red on the code that has `backup.js` and `release.js` but not those two changes (measured): `FAIL: a path reached through a link to a folder inside a repository is refused` and `FAIL: TypeError: release.guarded is not a function`.

- [ ] **Step 3: `common.js`.** Add `remoteUrl()` (reads `LEARNER_PASS_URL`; `null` if unset; the error above for a non-http(s) protocol, userinfo, query or hash) and `skipAccount(page, errors)` (returns at once if `window.NL.sync.enabled` is false; otherwise waits up to 10 s for `NL.ui.route === 'compte'`, pushing `error: the account screen did not open within 10 s` on a timeout; else clicks `[data-act="skip"]` and waits for `vandaag`). In `open()`: serve the folder only without a remote address (and check `index.html` only then), go to the address otherwise, call `skipAccount` after the page is ready when remote, close the server only if there is one. Export `skipAccount`.

- [ ] **Step 4: `backup.js`.** `makeBackup(root)` opens a page through `root/test/lib/browser.js` with the app skipped, seeds every item of units 1 to `MET_UNTIL` (45) at rung 3, sets `due` and `interval` to 56 days, and returns a JSON clone of `NL.state.exportAll()`. `insideRepo` takes `fs.realpathSync` of the deepest existing folder of the output before it walks up looking for `.git`. The CLI refuses an output for which it is true (PROBLEM line, exit 1, nothing written), else writes the file and prints `BACKUP WRITTEN: <n> items of units 1 to 45, none of units 46 to 56, no personal data`.

- [ ] **Step 5: `release.js`.** Open the page; inside `guarded(problems, 'the paste', …)`: gear `[data-sheet="instellingen"]`, `[data-act="paste-show"]`, then ONE `p.evaluate` that sets `#backup-in`'s value and clicks `[data-act="paste-backup"]` (`src/app.js` re-renders once 700 ms after boot, and a render between a `fill` and a `click` empties the field); wait up to 15 s for the sheet to close (else the problem « the pasted backup was not taken: the import sheet is still open »). Print `FIRST DAY: <due> to review, <n> new, from unit(s) …` and judge it (`judgeHome`: nothing due, something new, all of unit 46). Inside `guarded(problems, 'the session', …)` play one session with `playSession`, print `SESSION: <n> cards`, and report any `STUCK` card. Inside `guarded(problems, 'the texts', …)` open the three texts of `pickTexts` through `NL.ui.go('lezen', unit)`, print `TEXT unit <n>: <k> words`; a problem if the route is not `lezen`, there are no `.lz-w`, or the text shows `{` or `}`. Add the page's console errors; close; `verdict(problems, 'THE RELEASE CHECK PLAYS THROUGH')`.

- [ ] **Step 5b: `sweep.js`.** The audio doctor's mic test re-renders the screen when `getUserMedia` answers, and the sweep marked an element and hit-tested it in two `evaluate`s, so that render could land between them. Four changes: (1) at the end of `reset`, wait up to 10 s for `[data-act="recstop"]` to be gone (else the problem `<screen>: the mic test did not end within 10 s`); (2) the `evaluate` that sets `data-sweep` also does `scrollIntoView` and the `elementFromPoint` test, and returns `hit` with the rest; the second `evaluate` goes; (3) just before `const sheetBefore = await place();`, one `evaluate` checks `[data-sweep]` still exists, else `<what>: the screen re-rendered by itself, after the tap was placed` and `continue`; (4) after each screen's first `reset`, a `MutationObserver` on `#app` (`childList`) waits for 1.2 s without a change, at most 5 s, else `<screen>: the screen keeps re-rendering by itself`.

- [ ] **Step 6: README.** Add the two table rows (`release.js <folder> <backup.json>`, closing line `THE RELEASE CHECK PLAYS THROUGH`; `backup.js <repository> <out.json>`, closing line `BACKUP WRITTEN: …`) and the section `### A page already online`: `LEARNER_PASS_URL`, no header and no secret, D75's Deployment Protection Exception as the only way in, a URL with a login, token, query or fragment refused (a token written into the path is not caught: use an address without one), « Continuer sans compte » tapped when sync is on, the folder served as before without the variable.

- [ ] **Step 7: Green, with `.cache` aside.** Run `mv .cache .cache.off`, `node test/tools/learner-pass.js .`, and put `.cache` back (header, « `.cache` aside »). Expected last lines, measured both with and without `.cache`:
  ```
    1569 items ; première séance : unité(s) 46, 0 à revoir ; 34 textes ouverts
  48 checks, LEARNER PASS TOOLS OK
  ```
  The figures 1569 and 34 depend on the course and on the A2 texts the tree holds: write them as « every item of units 1 to 45 » and « every text that exists with n up to 45 » in the test, and read the count off the run.

- [ ] **Step 8: Prove the scripts in Edge on a URL.** Build a sync-on copy with a placeholder key, never in the worktree: `mkdir -p <WS>/tmp/sync-copy; git archive HEAD | (cd <WS>/tmp/sync-copy && tar -x)` (`tar -C` misreads a path with backslashes), then there (`SUPABASE_URL=http://127.0.0.1:9 SUPABASE_ANON_KEY=placeholder-not-a-credential sh build.sh`, last line `built (sync on) index.html (…), artifact.html (…)`), serve it with a Node `http` server on 127.0.0.1. The copy is only the page: `HEAD` holds none of this task's scripts yet, so every command below runs from the worktree. Make the backup, then run with `LEARNER_PASS_URL=http://127.0.0.1:<port>/ LEARNER_PASS_CHANNEL=msedge`:
  - `node tools/learner-pass/backup.js . <system temp>/lp-preview-backup.json` prints `BACKUP WRITTEN: 1569 items of units 1 to 45, none of units 46 to 56, no personal data`; with an output inside the repository it prints `  PROBLEM: tmp-backup.json would be written inside a repository: a backup is never committed. Choose a folder outside every repository, such as the system temp folder.` and exits 1, no file.
  - `rules.js` on the URL prints `RULES 51 (56 chips on the leerpad; the course lists 51 rules on 56 unit cards)` and `EVERY RULE SHEET OPENS`. With `LEARNER_PASS_URL=https://someone:…@preview.example.invalid/` or `…/?token=abc` it stops with the refusal message.
  - `release.js <folder> <backup.json>` takes about 6 minutes. On the writer's base (no A2 texts) it prints `FIRST DAY: 0 to review, 15 new, from unit(s) 46`, `SESSION: 31 cards`, `  PROBLEM: only 0 open A2 text(s) of units 35 to 45, 3 wanted`, `1 PROBLEM(S)`, exit 1: the expected state before Merge texts. With three stand-in texts copied into the sync copy's `src/content/texts.js` (units `woordjes`, `praten`, `gezond`; never committed) and that copy built again, it prints `TEXT unit 35: <k> words`, the same for units 40 and 45 (`<k>` is the length of the text copied in), `THE RELEASE CHECK PLAYS THROUGH`, exit 0. Counts depend on the tree: the rule is « 0 due, only unit 46 new, three texts open ». Cause of the first pass's flake: a fill and a click in two calls let the app's 700 ms render empty the field, and the sweep's two `evaluate`s let the mic test's render land between them; both were faults of the pass.

- [ ] **Step 8b: Force each fault, red then green** (about 2 minutes a command; one browser at a time). Nothing is committed yet, so work on copies beside the scripts, never on the scripts: `cd tools/learner-pass; cp release.js release-red.js; cp release.js release-green.js; cp sweep.js sweep-new.js; git show HEAD:./sweep.js > sweep-old.js; cd ../..` (`HEAD` still holds the old sweep). Release, with `<B>` a backup from Step 8:
  - Red, in `release-red.js`: replace the `p.evaluate(text => {…}, raw)` call by the old lines `await p.fill('#backup-in', raw);`, `await p.evaluate(() => NL.ui.render());`, `await p.click('[data-act="paste-backup"]');` and run `node tools/learner-pass/release-red.js . <B>`. Expect the old script's `PROBLEM: the pasted backup was not taken: the import sheet is still open`, then `new items come from unit(s) 1, not unit 46 only`, `the session: page.click: Timeout 30000ms exceeded.`, `4 PROBLEM(S)`.
  - Green, in `release-green.js`: add `await p.evaluate(() => NL.ui.render());` on the line before the `p.evaluate(text => {` and run it the same way: only `only 0 open A2 text(s) …`, `1 PROBLEM(S)` (none with the three stand-in texts).
  - Sweep, in `sweep-old.js` and `sweep-new.js`: in each add (1) after `const p = A.page;` the line `await p.evaluate(() => { const g = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia = c => new Promise((res, rej) => setTimeout(() => g(c).then(res, rej), 1500)); });`, (2) before the `/* L'empreinte` comment `contexts.splice(0, contexts.length, ...contexts.filter(c => c.name === 'doctor'));`, (3) `await sleep(2000);` on the line before `const hit = await p.evaluate(() => {` (old) or `const hit = info.hit;` (new). Red: `node tools/learner-pass/sweep-old.js .` prints `  PROBLEM: doctor: BUTTON « Check again » {"act":"recheck"} is covered, even centred, by gone: the screen re-rendered by itself`. Green: `node tools/learner-pass/sweep-new.js .` prints `EVERY TAP DOES SOMETHING`. Then move the four copies to `<WS>/tmp/`: `git status --short tools/` names only the files of Step 9.

- [ ] **Step 9: Commit.** `git add tools/learner-pass/common.js tools/learner-pass/backup.js tools/learner-pass/release.js tools/learner-pass/sweep.js tools/learner-pass/README.md test/tools/learner-pass.js` then
  `git commit -m "feat(learner-pass): the pass plays LEARNER_PASS_URL and taps « Continuer sans compte »; backup.js and release.js play D54's check (#{T-a2-release})"`.

Done when: `node test/tools/learner-pass.js .` ends `LEARNER PASS TOOLS OK` with `.cache` present and aside, the new checks fail on the base, `backup.js` refuses an output inside a repository, and the scripts have played in Edge on a local URL as Step 8 says.

### Task 5: FAN explanations-be

Class: fan-out
Ticket: #{T-a2-release}
Kind: explanations-be
Drafting after: 1
Split: node tools/content/split.js . "<WS>/drafts/explanations-be"
Check: node tools/content/check.js "<WS>/drafts/explanations-be/<batch>"
Merged by: task 6
Reader model: opus
Why: the 29 Flemish items of units 35–56 that « Comment le dit-on ici ? » asks have no written decoys (`DECOY_BUDGET` 29, plan 5b3), and 28 of them, all phrases, have no note either (28 of `UNEXPLAINED_BUDGET`'s 110). Without decoys the exercise draws its wrong options at random and the right one is guessed. This fan-out writes two decoys on each row and a note on each phrase, so that task 6 brings `DECOY_BUDGET` back to its strict 0 and `UNEXPLAINED_BUDGET` to 82.

Split, measured on the copy `E-m6` (base `361cbb9`, tasks 1 and 2 applied), on the real course and `.cache`:

```
be-words 1
be-phrases 28
```

29 rows, two batches, every one `vlaams: true`, none with an `also` or a token. The word (`sport:w3`, « de wedstrijd », Flemish « de match, de wedstrijd ») has a note and a sibling (« de match »): it owes decoys only. The 28 phrases, over 18 units, have `note: null` and no sibling. Every row's `right` equals its `be`. Nothing of units 1–34 is cut.

## Format

One row per input row, in `draft.json`, in the input's order:

```json
{"id": "woordjes:p4", "stamp": "1dfc32cd",
 "note": {"fr": "À l’oral, « dat » perd son « t » final : « da ».",
          "en": "In speech, “dat” loses its final “t”: “da”."},
 "also": [], "decoys": ["Da hadden ik nu net nodig.", "Da had ik nu net nodag."]}
```

This row and six others (`sport:w3`, `tijdstip:p4`, `karakter:p3`, `huren:p2`, `afval:p4`, `gemeente:p2`) passed Check on the copy; with the 22 other rows written by the stand-in script, both batches read `ok draft.json 1 rows` and `ok draft.json 28 rows`. Every refusal named below was measured by Check on that row altered, outside `drafts/`.

- `id` and `stamp` are copied from the input row, unchanged.
- `note` says what the meaning does not: how the Flemish form (`be`, `right`) differs from the Dutch (`nl`), or when and to whom it is said. Each side at most 160 characters (Check: `note.fr is 199 characters: at most 160`) and 2 sentences, no space at either end.
- A phrase's input has `note: null`: write one. The word's input holds its note: keep it when it is true and teaches something, or rewrite it to name the Flemish form; never repeat the meaning.
- fr in French, en in English, the same note. No French word outside quotes in en, no English word in fr.
- Quotes hold Dutch only, « » in fr and “ ” in en, and both sides quote the same Dutch (Check: `note.fr and note.en quote different Dutch: only en « di », « dit »; only fr « da », « dat »`). Every quote mark has its pair, no quote inside a quote, no empty quote. A translation goes in parentheses. Every quoted word is one OpenTaal or `test/data/flemish.tsv` knows, or one of the row's own forms (`nl`, `be`, `also`).
- **An affix is quoted with its hyphen (#179).** An affix whose letters are a known form (« ge- », « -lijk », « on- ») is quoted as it is written, in fr and in en: Check lets it through. An affix whose letters no spelling list knows is refused: `« -teit » is quoted, but « teit » is not Dutch that OpenTaal, flemish.tsv or this row knows: quotes hold Dutch only, a translation goes in parentheses`. A single letter (« -e ») is not read at all. The readers do not judge the quoting of an affix, only whether the ending it names is the right one.
- A word of the course left bare in both sides (outside quotes) is refused: quote it. `À l’oral, dat perd son t final : da.` fails with `« dat », « da » is Dutch of the course, outside quotes in fr and in en: quote it, or say it another way`.
- The typographic apostrophe « ’ » everywhere (`’t`, `l’oral`): Check refuses « ' » in a note (`note.fr writes a straight apostrophe « ' »: write « ’ », as notes.js does`) and in a decoy. No straight quote `"`, no `<`, no newline.
- Never « hoe lang » in two words, in a note, an `also` or a decoy: Check refuses it (`writes « hoe lang »: the course writes the duration « hoelang » (#128)`), as `test/content.js` does; a duration is « hoelang ».
- The same digits and `{…}` tokens on both sides. No name: `{naam}`, `{stad}`, `{bedrijf}`, never their defaults.
- « kunde » is « kunt ge » run together, never beside « u »: Check refuses a note that quotes « kunde » with « u ».
- `also`: the item's whole « on dit aussi » list. Merge writes it in place of the input's `also`, and `[]` removes the entry. No input of this task holds an `also`: write `[]`, or add one form a Fleming says that the course lacks. One Dutch form per entry, not the Dutch itself (Check: `also « Dat had ik nu net nodig. » is the Dutch itself`), not the Flemish form of `be.js`, a noun with its article, spelled as OpenTaal knows it, no form twice, no word that would become Dutch of the course that `test/lang.js` 6d.3/6d.4 then refuses, not the Dutch of another item of another sense, and not a decoy of another item in `decoys.js`.
- `decoys`: exactly two wrong answers (Check: `decoys is two wrong answers to « Comment le dit-on ici ? », each a text on one line with no space at either end`, for one, three or none), each a slip a learner could make that no Fleming says (a wrong conjugation, a word order, a vowel or an ending misheard). Check refuses, with the reason in the line:
  - the two decoys being one answer once normalized: `decoys « Da hadden ik nu net nodig. » and « Da hadden ik nu net nodig. » are one answer`;
  - a decoy the course accepts for any item, this one or another, tokens filled as the page shows them (its Dutch, its Flemish form, an `also`, an accepted spelling): `decoy « Da had ik nu net nodig. » is an answer the course accepts, for woordjes:p4` (the Flemish form itself), and the Dutch « Dat had ik nu net nodig. » the same;
  - a straight apostrophe `'`: `decoy « Da'd ik nu net nodig. » writes a straight apostrophe « ' »: write « ’ », as the answer does`;
  - a word that would become Dutch of the course, the `test/lang.js` 6d.3/6d.4 guards;
  - an end other than the answer's: `decoy « Da hadden ik nu net nodig? » ends with « ? », and the answer with « . »`;
  - a length outside the answer's, give or take 40 % or two letters, whichever is more: `decoy « Da had ik. » is 10 characters: 14 to 32, the length of the answer …`;
  - a decoy further from `nl` than `right` is: its likeness to the Dutch (0 to 1) may fall below the answer's by 0.15, or by one letter's share of the longer of the two (1 divided by its length) when that is more, which holds only for a form of six letters or fewer. `woordjes:p4`'s answer is 0.96 like the Dutch, so a decoy must reach 0.81: « Da had ik nu nu nodag. » (0.83) passes, « Da had ik nu juist nodig. » (0.79) is refused (`is further from the Dutch than the answer: 0.79, at least 0.81`), and so is « Zo hadden wij nu juist nodig. » (0.57). No row of this task is that short, so only the 0.15 applies to them. A decoy a letter or two off the answer passes; one that changes words does not.
  - Check does not see an `also` that another row of the batch adds: a decoy equal to it passes here and fails `test/content.js` after Merge. Never use as a decoy a form you add as an `also` elsewhere.
- A Check failure names the field and the reason. Fix the row and run Check again until the batch reads `ok`.
- `siblings` (same sense, other items) must agree with the note: do not call a form wrong that a sibling teaches. `sport:w3`'s sibling « de match » is a form of its own `be`: no decoy may be it or one that reads as it (`het match` was refused on the copy as an accepted answer of `sport:w3` and `weekend:w10`).
- `labelled` is the dictionary's labels for the Flemish form, when it has some; a note that contradicts them goes in `unsure`.
- `"unsure": "<why, on one line>"` on a row you are not sure of (a decoy a Fleming might say after all, a note you cannot source); the readers look there first. A verdict in `review.json` carries `id` and `verdict` only.

## Reader focus

Unsure rows first. Then, for every row:
- Is the note true of Flanders today, and does it teach beyond the meaning? A note that only restates the meaning, or calls a living Flemish form wrong, is `dispute`.
- Are fr and en the same note, each in its own language, quoting the same Dutch? An affix quoted with its hyphen is fine (#179): reread only whether the ending it names is the right one.
- Are the two decoys plausible slips of a French-speaking learner, and is neither said by any Fleming? A decoy that is real speech somewhere in Flanders (« vergete », « da’s », « wadde ») is `dispute`: the learner would be marked wrong for a right answer.
- Do the decoys look like the answer (length, ending, register), so that the right option is not guessed by elimination?
- The word's kept note: still right once the decoys sit beside it?
- A new `also`: read whole; is it said in Flanders, and is it the same sense?
- Siblings agree; `labelled` agrees.

```
Fan-out: task 5 — kind explanations-be — after 1 — Split: node tools/content/split.js . "<WS>/drafts/explanations-be" — Check: node tools/content/check.js "<WS>/drafts/explanations-be/<batch>" — merged by task 6 — reader model: opus
```

### Task 6: Merge explanations-be

Class: mechanical
Ticket: #{T-a2-release}, #193
Merges: explanations-be (task 5)
Promises: none
Why: task 5's rows give the 29 Flemish items of units 35–56 that « Comment le dit-on ici ? » asks their two written decoys, and the 28 phrases among them their note. Merged, `test/content.js`'s « sans leurres » count is 0 and its budget goes away (`DECOY_BUDGET` back to the strict `=== 0` of `main`, D52), and « explications » falls from 110 to 82, the 82 that task 8 writes (`UNEXPLAINED_BUDGET` 82, pinned both ways, D55; Merge 6 runs before Merge 8).

**Files:**
- Merge writes: `src/content/decoys.js` (29 entries set), `src/content/notes.js` (29 set: the 28 new phrase notes and `sport:w3`'s, kept or rewritten), `src/content/also.js` (none expected: no input of task 5 holds an `also`)
- Build writes: `index.html`, `artifact.html`
- Modify: `test/content.js`: the DECOY block (its comment, `const DECOY_BUDGET = 29;`, the two `ok` lines and the `console.log`) and the line `const UNEXPLAINED_BUDGET = 110;` with the comment above it
- Not `TESTING.md`: the header gives it, with `CLAUDE.md` and `README.md`, to task 14.

**Interfaces:**
- Consumes: the accepted rows of `<WS>/drafts/explanations-be/{be-words,be-phrases}` (task 5's `draft.json` and `review.json`), Merge as `node tools/content/merge.js . "<WS>/drafts/explanations-be"`.
- Produces: `UNEXPLAINED_BUDGET = 82` and the strict DECOY check, which task 8 reads: task 8 returns the UNEXPLAINED block to its strict form in the same commit. No new export.

**Notes:**
- Merge runs once. It writes every accepted row of both batches in one call. The stamp covers `be`, `meaning`, `note`, `also` (`explain.js`), so a second Merge refuses as `stale` every row whose note it changed, and nothing is written. A row fixed after Merge is a new Split and fan-out, not a rerun.
- What the old budgets say once the rows are in, before the edit, is the red: `content.js`'s second side refuses the gain (« baisser DECOY_BUDGET à 0 », « baisser UNEXPLAINED_BUDGET à 82 »). The edit is the green.
- `DECOY_BUDGET` disappears rather than being set to 0: the header wants each budget at 0 back in `main`'s form, quoted from `git show origin/main:test/content.js`, with « item(s) » (D74, task 14 does the rest of the docs). The lines of `main`, read as `item(s)`:
  ```js
  ok(undecoyed.length === 0, undecoyed.length + ' item(s) de « Comment le dit-on ici ? » sans leurres écrits : ' + undecoyed.slice(0, 6).join(', '));
  console.log('  sans leurres    ' + undecoyed.length + ' item(s) de « Comment le dit-on ici ? » (exigé : 0)');
  ```
  Both the `ok` message and the `console.log` of the rewritten lines say « item(s) »; `main` says « élément(s) » there (the proof's diff of those two lines against `main` is exactly that word and nothing else). The lines of `UNEXPLAINED_BUDGET` are not rewritten, so they keep « élément(s) » until task 8.
- A `dropped` above 0 at Merge, or a count above 0 after it, is `needs ruling`, never a re-pin: a dropped row leaves its item without decoys, and the strict 0 then fails on it.
- Rules for the counts: « sans leurres » 0 after Merge, from `<u0>` (= `be-words 1` + `be-phrases 28` of task 1's Split, 29 on the proof); « explications » `<e1>` = `<e0>` less the 28 rows of `be-phrases` (110 − 28 = 82 on the proof). Merge's `notes.js` count is the 28 notes plus the word's: 29. The budget is written as `<e1>` only when Step 3's guard holds; it is never read off the failing run alone. `node test/content.js .` takes about 90 s (one run measured on the proof, machine loaded).
- Commit message: `feat(content): Merge explanations-be: written decoys for the 29 Flemish items of A2 that had none, and notes for the 28 Flemish phrases that had none; DECOY_BUDGET back to its strict 0, UNEXPLAINED_BUDGET pinned at 82 (#{T-a2-release}, #193)`, no trailer.
- **The proof.** Copy `$T/proofs/E-m6` (a clone of `E-expl1`: base `dd7c26e` = `git archive` of `361cbb9`, task 1 at `5eef4d7`, task 2's `task-2.patch` applied as `ee5ad69`; tasks 3 and 4 had no patch yet), `core.autocrlf=false`. Workspace `$T/proofs/E-ws6/drafts/explanations-be`: 7 hand rows (`parts\hand\explanations-be\`, run through Check and an all-`keep` `review.json`) and 22 rows from `hand\standin-lib.js` (the same kit's Check passed each); `stand-ins 22, hand rows kept 7, problems 0`; both batches `ok`. Every line below is measured there, in the step's order. Not proved: the readers' work (no row of the proof was read). `fanout.js` was run by the replay: green once task 2 holds `bareAt`.

- [ ] **Step 1: Keep the before numbers.** `node test/content.js .` after task 5's rows are accepted and before Merge: exit 0, `  sans leurres    29 élément(s) de « Comment le dit-on ici ? » (budget 29)`, `  explications    110 / 1934 élément(s) sans explication dans les deux langues (budget 110)`, `  leurres         100 élément(s) avec leurs leurres, 0 faute(s)`, `  tables          be 152, open.phrases 102, notes 1773, decoys 100, also 47 ; be, note, also hors du lexique`, and a last line `<c0> contrôles, CONTENU CONFORME`. Keep `<c0>` and the two counts (`sans leurres` `<u0>`, `explications` `<e0>`): every figure below is a difference from them, since tasks 3 and 4 move the base. On the proof (task 2 applied only) `<c0>` was 28406, `<u0>` 29 and `<e0>` 110.
- [ ] **Step 2: Merge.** `node tools/content/merge.js . "<WS>/drafts/explanations-be"`. Expected: `ok explanations-be 29 taken, 0 dropped`, `ok notes.js 29 set, 0 removed`, `ok also.js 0 set, 0 removed`, `ok decoys.js 29 set, 0 removed` (measured on the proof with its 29 rows). `also.js` must say `<a> set`, `<a>` being the rows the readers kept an `also` on, counted before Merge: `cd <WS>/drafts/explanations-be && node -e "const fs=require('fs');let n=0;for(const d of process.argv.slice(1))for(const r of JSON.parse(fs.readFileSync(d+'/draft.json','utf8')))if(r.also.length)n++;console.log(n)" be-words be-phrases` (0 on the proof). Any line starting `fail` at Merge (exit 1), such as `fail explanations-be -: batch be-phrases does not pass Check`, a `dropped` above 0, or another `also.js` count: stop, `needs ruling`. Proved on a copy with one `also` kept (count 1, Merge `also.js 1 set`) and with it taken out after the count (Merge `also.js 0 set`: unequal).
- [ ] **Step 3: Build, then see the old budgets refuse the gain.** `sh build.sh`: exit 0, last line `built (local only) index.html (<n> bytes), artifact.html (<n> bytes)`. `node test/content.js .`: exit 1 with `  FAIL: seulement 0 élément(s) sans leurres écrits : baisser DECOY_BUDGET à 0 pour verrouiller le gain` and `  FAIL: seulement <e1> élément(s) sans explication : baisser UNEXPLAINED_BUDGET à <e1> pour verrouiller le gain`, and a last line `<c0> + 57 contrôles, 2 ÉCHEC(S)` (the 57 are the new items' checks; the proof: 28463).
  **Do not pin a gap.** `<e1>` must equal `<e0>` less the number of rows of the `be-phrases` batch (28, task 1's Split), and Merge's `taken` must equal the two batches' rows (29). If either differs, or `sans leurres` is not 0, stop: `needs ruling`; a note or decoys left out of the Merge would otherwise be written into the budget. Proved on a copy whose `be-phrases` batch lost the row `gemeente:p2` from `input.json`, `draft.json` and `review.json` (Check `ok` on 27 rows; Merge `ok explanations-be 28 taken, 0 dropped`): Step 3 printed `FAIL: seulement 1 élément(s) sans leurres écrits : baisser DECOY_BUDGET à 1 …` and `FAIL: seulement 83 élément(s) sans explication : baisser UNEXPLAINED_BUDGET à 83 …`, with `<e0>` 110: 83 is not 110 − 28 and 1 is not 0, so the step stops.
- [ ] **Step 4: `test/content.js`.**
  - The DECOY block: the comment ends at « …que le genre explanations-be écrit dans src/content/decoys.js. */ » (the four lines from « Les formes flamandes des unités 35 à 56 (Merge flemish du plan 5b3) » on go); `const DECOY_BUDGET = 29;` goes; the `ok` of `<=`, the `ok` of `>=` and the `console.log` after `const undecoyed = …` become the two lines of Notes above.
  - The UNEXPLAINED block: after the comment that ends « …(110 pour les 22 unités fondues). */ » add, before `const UNEXPLAINED_BUDGET`, the line `/* Merge explanations-be (plan 5b4) : les 28 phrases flamandes d'A2 ont leur note, d'où <e1> ; le Merge explanations du plan 5b4, qui écrit les <e1> autres, ramène le budget à 0 dans le même commit (D55). */` with `<e1>` written as the number (the proof's line says 82 twice), and `const UNEXPLAINED_BUDGET = 110;` becomes `const UNEXPLAINED_BUDGET = <e1>;` (82 on the proof: the figure Step 3 printed, which the guard of Step 3 checked). Its two `ok` lines and its `console.log` are unchanged.
  - Prove the new forms red before the green. `UNEXPLAINED_BUDGET` one too low (`<e1> − 1`) printed `  FAIL: 82 élément(s) sans explication en français et en anglais, budget 81 : woordjes:p0, woordjes:p1, woordjes:p2, woordjes:p3, gaanworden:p0, gaanworden:p1` and a last line `<c0> + 56 contrôles, 1 ÉCHEC(S)`; one too high (`<e1> + 1`) printed `  FAIL: seulement 82 élément(s) sans explication : baisser UNEXPLAINED_BUDGET à 82 pour verrouiller le gain` and the same last line (the proof's figures, at 81 and 83). Put `<e1>` back in the same step.
  - Prove the strict DECOY form red when one row is missing: delete the `'Dat had ik nu net nodig.'` entry of `src/content/decoys.js`, build, `node test/content.js .` printed `  FAIL: 1 item(s) de « Comment le dit-on ici ? » sans leurres écrits : woordjes:p4` and a last line `<green> − 1 contrôles, 1 ÉCHEC(S)` (`<green>` is Step 5's count). Restore the file (the proof copied it back and rebuilt: `cmp` equal) in the same step.
- [ ] **Step 5: Run `node test/content.js .` and see it pass.** Exit 0, with `  sans leurres    0 item(s) de « Comment le dit-on ici ? » (exigé : 0)`, `  explications    <e1> / 1934 élément(s) sans explication dans les deux langues (budget <e1>)`, `  leurres         <d1> élément(s) avec leurs leurres, 0 faute(s)` (`<d1>` is the Step 1 count of that line plus 29, since each of the 29 rows carries its decoys: 100 + 29 = 129 on the proof) and a last line `<c0> + 56 contrôles, CONTENU CONFORME` (the proof: 28462). With `.cache` moved aside (header, « `.cache` aside ») the same suite prints the same last line: it never reads `.cache`. A line `FAIL: … leurre(s) fautif(s) : <id> : « … » est une réponse que le cours accepte` is an `also` of task 5 equal to a decoy of task 5 (Check does not see it): stop, `needs ruling`; Merge has written and cannot run again.
- [ ] **Step 6: The stale exceptions, then no `lang.js` or `typed.js` here.** First, the header's stale-exception command (« Running the suite ») prints `stale: none`; a word it names is a row Check let through (the header says this plan's Checks refuse it, and task 3's checks and the kit test use `merk` as their exception): stop, `needs ruling`, and `QUOTE_OK` is not edited. The verifier's full-suite run covers both and must end green, with no « before » count asked. If a word of `SHARED_OK` (`test/lib/quoted.js`) goes stale, `test/lang.js` names it, and the fix is this task's own fix round; a `QUOTE_OK` word it names is `needs ruling`, as above.
- [ ] **Step 6b: The kit.** `FANOUT_LIMIT=570 node test/tools/fanout.js .`, in the foreground with a tool timeout of 600 000 ms, ends with a `KIT CONFORME` line (`1080 contrôles` on the rehearsal). The Merge moves none of it: another count goes in the report, and is no stop while the line says `KIT CONFORME`. A `FAIL` that names a place of the course is the merged row's: stop, `needs ruling`.
- [ ] **Step 7: Commit.** `git add src/content/decoys.js src/content/notes.js index.html artifact.html test/content.js` (and `src/content/also.js` if Merge's line for it printed a `set`), then the commit message of Notes. `git show --stat HEAD` lists those files; `grep -c DECOY_BUDGET test/content.js` prints `0`.

Done when: Merge printed `ok explanations-be 29 taken, 0 dropped` and `ok decoys.js 29 set, 0 removed`; `sh build.sh` exits 0; `node test/content.js .` exits 0 with `sans leurres    0 item(s) de « Comment le dit-on ici ? » (exigé : 0)`, `explications    <e1> / … élément(s) sans explication dans les deux langues (budget <e1>)` and `CONTENU CONFORME`, with `<e1>` the figure the Step 3 guard accepted; `grep -c DECOY_BUDGET test/content.js` prints `0`; the commit holds the files of Step 7, with no trailer. `FANOUT_LIMIT=570 node test/tools/fanout.js .` ends `KIT CONFORME` on the merged tree.

### Task 7: FAN explanations

Class: fan-out
Ticket: #{T-a2-release}
Kind: explanations
Drafting after: 1
Split: node tools/content/split.js . "<WS>/drafts/explanations"
Check: node tools/content/check.js "<WS>/drafts/explanations/<batch>"
Merged by: task 8
Reader model: opus
Why: after task 6, 82 items of units 35–56 have no explanation in French and in English (`UNEXPLAINED_BUDGET` 82): all phrases, none Flemish. An item that carries no note leaves the learner who misses it with the meaning alone. This fan-out writes one note on each, so that task 8 brings `UNEXPLAINED_BUDGET` back to its strict 0.

Split, measured on the copy `E-m6` (base `361cbb9`, tasks 1 and 2 applied) and measured again after task 6's Merge, on the real course and `.cache`:

```
notes-1 37
notes-2 38
notes-3 7
```

Split run again after task 6's Merge: the three `input.json` are byte-identical to the first run's (`cmp`), counts `notes-1 37`, `notes-2 38`, `notes-3 7`: the batches do not move (the 28 phrases Merge 6 notes are Flemish and were never in these rows).

82 rows, three batches, over 10, 10 and 2 units. Every row is `vlaams: false`, with `note: null`, no `also` and no token; one row (`werkzoeken:p3`, « Aangenaam kennis te maken. ») has a sibling (« Aangenaam. »). No row has a Flemish form: the notes are about the Dutch and what it does that the French does not.

## Format

One row per input row, in `draft.json`, in the input's order:

```json
{"id": "lichaam:p0", "stamp": "15f406c1",
 "note": {"fr": "« Was » est ici l’impératif de « wassen », pas le passé de « zijn ».",
          "en": "“Was” is here the imperative of “wassen”, not the past of “zijn”."},
 "also": []}
```

This row and eight others, over the three batches (`woordjes:p3`, `gaanworden:p3`, `verbinden:p3`, `project:p0`, `koken:p3`, `sport:p3`, `nieuws:p3`, `afval:p1`), passed Check on the copy; with the 73 other rows written by the stand-in script, the three batches read `ok draft.json 37 rows`, `ok draft.json 38 rows` and `ok draft.json 7 rows`. Every refusal named below was measured by Check on that row altered, outside `drafts/`.

- `id` and `stamp` are copied from the input row, unchanged (Check: `stamp 00000000, input has 15f406c1`). No `decoys` field: this kind writes no decoys, and Check refuses one (`unknown field decoys`).
- `note` says what the meaning does not: a rule the phrase shows, a form that looks like another, a word the French reads wrongly, a register. It teaches beyond the translation; it never repeats it. Each side at most 160 characters (Check: `note.fr is 188 characters: at most 160`) and 2 sentences, no space at either end.
- fr in French, en in English, the same note. A French word outside quotes in en is refused (`note.en uses French words outside quotes: « est »`), and an English word in fr (`note.fr uses English words outside quotes: « was »`).
- Quotes hold Dutch only, « » in fr and “ ” in en, and both sides quote the same Dutch. Every quote mark has its pair, no quote inside a quote, no empty quote (`note.fr has a quote mark without its pair, a quote inside a quote, or an empty quote`). A translation goes in parentheses. Every quoted word is one OpenTaal or `test/data/flemish.tsv` knows, or one of the row's own forms (`nl`, `also`).
- **An affix is quoted with its hyphen (#179).** An affix whose letters are a known form (« ge- », « -lijk », « on- ») is quoted as it is written, in fr and in en: Check lets it through. An affix whose letters no spelling list knows is refused: `« -teit » is quoted, but « teit » is not Dutch that OpenTaal, flemish.tsv or this row knows: quotes hold Dutch only, a translation goes in parentheses`. A single letter (« -e ») is not read at all. The readers do not judge the quoting of an affix, only whether the ending it names is the right one.
- A word of the course left bare in both sides is refused: `« was », « zijn » is Dutch of the course, outside quotes in fr and in en: quote it, or say it another way`. Quote every Dutch word, one letter long or not.
- The typographic apostrophe « ’ » everywhere: Check refuses « ' » (`note.fr writes a straight apostrophe « ' »: write « ’ », as notes.js does`). No straight quote `"`, no `<`, no newline.
- Never « hoe lang » in two words (`note.fr writes « hoe lang »: the course writes the duration « hoelang » (#128)`); a duration is « hoelang ».
- The same digits and `{…}` tokens on both sides. No name: `{naam}`, `{stad}`, `{bedrijf}`, never their defaults.
- « kunde » is « kunt ge » run together, never beside « u »: Check refuses a note that quotes « kunde » with « u ».
- `also`: the item's whole « on dit aussi » list; `[]` when there is none, which is the case of every input of this task. A new one is one Dutch form per entry, not the Dutch itself (Check: `also « Was je gezicht. » is the Dutch itself`), spelled as OpenTaal knows it (`also « Wasx je gezicht. »: « wasx » is not Dutch that OpenTaal or flemish.tsv knows: leave it out, and say why in unsure if it is Flemish`), no form twice (`also lists « Was je gezicht. » twice`), no word that would become Dutch of the course that `test/lang.js` 6d.3/6d.4 then refuses, the same sense, and not a decoy another item has in `decoys.js` (`also « Da hadden ik nu net nodig. » is a decoy of woordjes:p4 in decoys.js: the suite refuses a decoy the course accepts`) nor the Dutch of an item of another sense.
- A Check failure names the field and the reason. Fix the row and run Check again until the batch reads `ok`.
- `siblings` (same sense, other items) must agree with the note.
- `"unsure": "<why, on one line>"` on a row you are not sure of (a note you cannot source); the readers look there first. A verdict in `review.json` carries `id` and `verdict` only.

## Reader focus

Unsure rows first. Then, for every row:
- Is the note true, and does it teach beyond the meaning? A note that only restates the translation is `dispute`.
- Are fr and en the same note, each in its own language, quoting the same Dutch? An affix quoted with its hyphen is fine (#179): reread only whether the ending it names is the right one.
- Is the grammar claim right (a verb's form, the order of the words, a particle that separates)? A wrong rule is worse than no note: `dispute`.
- Does the note avoid calling a Flemish form wrong? These rows are standard Dutch; a note that says « in Flanders one says … » is a claim to source, or `dispute`.
- A new `also`: read whole; is it the same sense?
- Siblings agree.

```
Fan-out: task 7 — kind explanations — after 1 — Split: node tools/content/split.js . "<WS>/drafts/explanations" — Check: node tools/content/check.js "<WS>/drafts/explanations/<batch>" — merged by task 8 — reader model: opus
```

### Task 8: Merge explanations

Class: mechanical
Ticket: #{T-a2-release}, #193
Merges: explanations (task 7)
Promises: none
Why: task 7's rows give the 82 phrases of units 35–56 their note in French and in English. Merged, `test/content.js`'s « explications » count is 0 and `UNEXPLAINED_BUDGET` goes away (back to the strict `=== 0` of `main`, D52, D55): from here every item of the course carries an explanation in both languages, and a new one without it fails the suite.

**Files:**
- Merge writes: `src/content/notes.js` (82 entries set), `src/content/also.js` (none expected: no input of task 7 holds an `also`)
- Build writes: `index.html`, `artifact.html`
- Modify: `test/content.js`: the UNEXPLAINED block (its three comments, `const UNEXPLAINED_BUDGET = 82;`, the two `ok` lines and the `console.log`)
- Not `TESTING.md`, `CLAUDE.md`, `README.md`: the header gives them to task 14.

**Interfaces:**
- Consumes: the accepted rows of `<WS>/drafts/explanations/{notes-1,notes-2,notes-3}` (task 7's `draft.json` and `review.json`); Merge as `node tools/content/merge.js . "<WS>/drafts/explanations"`. Consumes task 6's block, which left `UNEXPLAINED_BUDGET = 82`.
- Produces: the strict explanation check. No budget of 5b3 is pinned any more except `AHEAD_BUDGET`, `HOLLOW_BUDGET` and `TEXTLESS_BUDGET`, which this task does not touch.

**Notes:**
- Merge runs once, for all three batches (the stamp covers `be`, `meaning`, `note`, `also`: a second Merge refuses as `stale` every row whose note it changed). A row fixed after Merge is a new Split and fan-out.
- The old budget is the red: once the rows are in, `content.js`'s second side refuses the gain (« baisser UNEXPLAINED_BUDGET à 0 »). The edit is the green.
- The block returns to `main`'s form, quoted from `git show origin/main:test/content.js`, read with « item(s) » (D74): both the `ok` message and the `console.log`, where `main` says « élément(s) »:
  ```js
  ok(unexplained.length === 0, unexplained.length + ' item(s) sans explication en français et en anglais : ' + unexplained.slice(0, 6).join(', '));
  console.log('  explications    ' + unexplained.length + ' / ' + items.length + ' item(s) sans explication dans les deux langues (exigé : 0)');
  ```
  The three comments above the budget (« Les éléments sans explication sont un compte dû… », « Merge explanations (plan 5b1)… », the one on `phrases.a2.js`) and the one task 6 added go with the constant; the `bilingual` and `unexplained` lines stay, and the comment above them (« L'explication d'un élément… ») stays.
- A `dropped` above 0 at Merge, or a count above 0 after it, is `needs ruling`, never a re-pin.
- Rules for the counts: « explications » after Merge is 0, from the Step 1 figure (82 on the proof); Merge's `notes.js` count is the number of rows task 7 delivered (37 + 38 + 7 = 82). If Step 1 prints another figure, stop: `needs ruling`. `node test/content.js .` takes about 90 s (one run measured on the proof, machine loaded).
- Commit message: `feat(content): Merge explanations: a note in French and in English for the 82 phrases of A2 that had none; UNEXPLAINED_BUDGET back to its strict 0 (#{T-a2-release}, #193)`, no trailer.
- **The proof.** Copy `$T/proofs/E-m8` (a clone of `E-m6`: tasks 1, 2 and 6 applied; tasks 3 and 4 had no patch yet), `core.autocrlf=false`. Workspace `$T/proofs/E-ws8/drafts/explanations`: 9 hand rows (`parts\hand\explanations\`) and 73 from the stand-in script (`stand-ins 73, hand rows kept 9, problems 0`); the three batches `ok`. Every figure below is measured there. Not proved: the readers' work (no row of the proof was read). `fanout.js` was run by the replay: green once task 2 holds `bareAt`.

- [ ] **Step 1: Keep the before numbers.** `node test/content.js .` after task 7's rows are accepted and before Merge: exit 0, `  sans leurres    0 item(s) de « Comment le dit-on ici ? » (exigé : 0)`, `  explications    82 / 1934 élément(s) sans explication dans les deux langues (budget 82)`, and a last line `<c0> contrôles, CONTENU CONFORME`. Keep `<c0>` and the count `<e0>` of `explications` (82 on the proof; `<c0>` 28462): every total below is a difference from `<c0>`, since other tasks move the base.
- [ ] **Step 2: Merge.** `node tools/content/merge.js . "<WS>/drafts/explanations"`. Expected: `ok explanations 82 taken, 0 dropped`, `ok notes.js 82 set, 0 removed`, `ok also.js <a> set, 0 removed`, with `<a>` the number of rows the readers kept an `also` on, counted before Merge in `<WS>/drafts/explanations`: `cd <WS>/drafts/explanations && node -e "const fs=require('fs');let n=0;for(const d of process.argv.slice(1))for(const r of JSON.parse(fs.readFileSync(d+'/draft.json','utf8')))if(r.also.length)n++;console.log(n)" notes-1 notes-2 notes-3` (0 on the proof). Any line starting `fail` at Merge (exit 1), such as `fail explanations -: batch notes-1 does not pass Check`, which writes nothing, a `dropped` above 0, or an `also.js` count other than `<a>`: stop, `needs ruling`. Proved on a copy with one `also` kept (the count 1, Merge `also.js 1 set`) and again with that `also` taken out after the count (Merge `also.js 0 set`: unequal, the step stops).
- [ ] **Step 3: Build, then see the old budget refuse the gain.** `sh build.sh`: exit 0, last line `built (local only) index.html (<n> bytes), artifact.html (<n> bytes)` (the proof: `1697748` and `1697134`). `node test/content.js .`: exit 1 with `  FAIL: seulement 0 élément(s) sans explication : baisser UNEXPLAINED_BUDGET à 0 pour verrouiller le gain`, `  explications    0 / 1934 élément(s) sans explication dans les deux langues (budget <e0>)` and a last line `<c0> + 82 contrôles, 1 ÉCHEC(S)` (82 is the number of rows Merge set; the proof: 28544). A count above 0 on that `explications` line is `needs ruling`: a row missing from the Merge must not be left to a re-pin, and the strict form below has no budget to pin it in.
- [ ] **Step 4: `test/content.js`.** Replace the block from the comment « Les éléments sans explication sont un compte dû… » to the `console.log` of `explications` by the two lines of Notes. Then prove the strict form red with one row missing: delete the `'Laten we stemmen.'` line of `src/content/notes.js`, `sh build.sh`, `node test/content.js .` printed `  FAIL: 1 item(s) sans explication en français et en anglais : nieuws:p3` and a last line `<green> − 1 contrôles, 1 ÉCHEC(S)` (`<green>` is Step 5's count; the proof: 28542). Restore the file (the proof copied it back and rebuilt) in the same step.
- [ ] **Step 5: Run `node test/content.js .` and see it pass.** Exit 0, with `  sans leurres    0 item(s) de « Comment le dit-on ici ? » (exigé : 0)`, `  explications    0 / 1934 item(s) sans explication dans les deux langues (exigé : 0)` and a last line `<c0> + 81 contrôles, CONTENU CONFORME` (the proof: 28543). With `.cache` moved aside (header, « `.cache` aside ») it prints the same last line: it never reads `.cache`. `grep -c UNEXPLAINED_BUDGET test/content.js` prints `0`.
- [ ] **Step 6: The stale exceptions, then no `lang.js` or `typed.js` here.** First, the header's stale-exception command (« Running the suite ») prints `stale: none`; a word it names is a row Check let through (the header says this plan's Checks refuse it, and task 3's checks and the kit test use `merk` as their exception): stop, `needs ruling`, and `QUOTE_OK` is not edited. The verifier's full-suite run covers both and must end green, with no « before » count asked. If a word of `SHARED_OK` (`test/lib/quoted.js`) goes stale, `test/lang.js` names it, and the fix is this task's own fix round; a `QUOTE_OK` word it names is `needs ruling`, as above.
- [ ] **Step 6b: The kit.** `FANOUT_LIMIT=570 node test/tools/fanout.js .`, in the foreground with a tool timeout of 600 000 ms, ends with a `KIT CONFORME` line (`1080 contrôles` on the rehearsal). The Merge moves none of it: another count goes in the report, and is no stop while the line says `KIT CONFORME`. A `FAIL` that names a place of the course is the merged row's: stop, `needs ruling`.
- [ ] **Step 7: Commit.** `git add src/content/notes.js index.html artifact.html test/content.js` (and `src/content/also.js` if its line printed a `set`), then the message of Notes. `git show --stat HEAD` lists those files.

Done when: Merge printed `ok explanations 82 taken, 0 dropped`; `sh build.sh` exits 0; `node test/content.js .` exits 0 with `explications    0 / 1934 item(s) sans explication dans les deux langues (exigé : 0)` and `CONTENU CONFORME`; `FANOUT_LIMIT=570 node test/tools/fanout.js .` ends `KIT CONFORME` on the merged tree; `grep -c UNEXPLAINED_BUDGET test/content.js` prints `0`; the commit holds the files of Step 7, with no trailer.

### Task 9: FAN open

Class: fan-out
Ticket: #{T-a2-release}
Kind: open
Drafting after: 2
Split: node tools/content/split.js . "<WS>/drafts/open"
Check: node tools/content/check.js "<WS>/drafts/open/<batch>"
Merged by: task 10
Reader model: opus
Why: D9 and D73. The 66 phrases of units 35 to 56 that D73 picked, three a unit, have no open task (« réponse libre », served at rung 6), and neither have the 29 grammar rules of those units. This fan-out writes one task on each of the 95 rows, so that task 10 takes « réponse libre » from 124 tasks to 219.

Split, measured at task 2's commit on the real course and `.cache`, prints 11 lines, one per batch: `units-35-36 8`, `units-37-38 9`, `units-39-40 9`, `units-41-42 9`, `units-43-44 9`, `units-45-46 8`, `units-47-48 9`, `units-49-50 9`, `units-51-52 9`, `units-53-54 9`, `units-55-56 7` (the 13 A1 rules have tasks, so no `rules` line).

95 rows, 11 batches, the largest `input.json` 239 143 bytes. `Read` returns a file this size in pages: read a batch whole by going on from the line after the last one shown to the file's last line (`wc -l`; the largest batch, `units-53-54`, is 14 291 lines, because `vocab` is one word a line in every row). To see the rows without `vocab`: `node -e 'const a=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));console.log(JSON.stringify(a.map(({vocab,...r})=>r),null,1))' "<WS>/drafts/open/<batch>/input.json"` (218 lines for `units-53-54`). `vocab` is what says which words a row may use: it is an alphabetical array of the words taught up to the row's unit, so look a word up with `node -e 'const a=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));console.log(a.find(r=>r.id===process.argv[2]).vocab.includes(process.argv[3]))' "<WS>/drafts/open/<batch>/input.json" <id> <word>`. Each batch holds two whole units: its phrases first, each with `id`, `stamp`, `nl`, `unit`, `meaning` and `vocab` (the words the course has taught up to its unit), then the rules of those two units, each with `id`, `stamp`, `unit`, `title`, `rule`, `example`, `explain`, five `drills` and `vocab` up to the rule's unit. A rule row is the one with `drills`. No row of units 1 to 34 is cut.

## Format

One row per input row, in `draft.json`, in the input's order (phrases, then rules). Copy every text from the input file, never retype it: the `id`, the `stamp` and every Dutch word of `nl`, `example` and `drills` are read from `input.json`. A phrase row:

```json
{"id": "woordjes:p0", "stamp": "e1dfa074",
 "ask": {"fr": "Un collègue veut commencer la réunion avant que tu sois prêt. Demande-lui d’attendre un instant et dis-lui pourquoi, avec « ik ben », « ik moet », « omdat » ou « want ». Commence par « Wacht ».",
         "en": "A colleague wants to start the meeting before you are ready. Ask them to wait a moment and say why, with “ik ben”, “ik moet”, “omdat” or “want”. Start with “Wacht”."},
 "need": [{"what": {"fr": "commence par « wacht »", "en": "starts with “wacht”"}, "rx": "^\\s*wacht\\b", "miss": "Ik ben bijna klaar, even geduld."},
          {"what": {"fr": "dit pourquoi : « ik ben », « ik moet », « omdat » ou « want »", "en": "says why: “ik ben”, “ik moet”, “omdat” or “want”"}, "any": ["ik ben", "ik moet", "omdat", "want"], "miss": "Wacht even, wacht nog heel even."},
          {"what": {"fr": "au moins 6 mots", "en": "at least 6 words"}, "min": 6, "miss": "Wacht, ik ben klaar."}],
 "model": "Wacht even, ik ben bijna klaar met mijn werk."}
```

A rule row has the same fields:

```json
{"id": "g-deze-die", "stamp": "5993ff31",
 "ask": {"fr": "Tu ranges le bureau et tu montres deux choses : une près de toi avec « deze » ou « dit », une plus loin avec « die » ou « dat ».",
         "en": "You are tidying the office and pointing out two things: one near you with “deze” or “dit”, one further away with “die” or “dat”."},
 "need": [{"what": {"fr": "montre ce qui est près avec « deze » ou « dit »", "en": "points out what is near with “deze” or “dit”"}, "rx": "\\b(deze|dit)\\b", "miss": "De stoel is van mij en die jas is van jou."},
          {"what": {"fr": "montre ce qui est loin avec « die » ou « dat »", "en": "points out what is further away with “die” or “dat”"}, "rx": "\\b(die|dat)\\b", "miss": "Deze stoel is van mij en de jas is van jou."},
          {"what": {"fr": "au moins 6 mots", "en": "at least 6 words"}, "min": 6, "miss": "Deze stoel en die jas."}],
 "model": "Deze stoel is van mij en die jas is van jou."}
```

Both rows passed Check on the real course at task 2's commit, with a keep (`ok draft.json … rows`, `ok review.json … keep, 0 dispute`). Use them as they are for `woordjes:p0` and `g-deze-die` if you wish, or write your own; the `stamp` of any row is the input's.

- `id` and `stamp` are copied from the input row, unchanged. `"unsure": "<why, on one line>"` is optional.
- The task does not ask for the phrase itself, nor for the rule's example or one of its drills: Check refuses a model equal to any of them. A phrase task is a situation the phrase answers or a frame the phrase uses; the learner's answer may use the phrase's frame with words of their own.
- A rule task is built on the rule: its needs check what the rule teaches, not a word of the topic. Its model is a new sentence, in `vocab` up to the rule's unit.
- `ask` is `{fr, en}`, one line each, the same task in both. It says what the answer must contain, never the wording. `ask` and every `what` hold the same digits in fr and in en.
- `need` holds 2 to 4 needs, each `{what, rx | any | min, miss}`. The `what`s of a task differ from each other in fr and in en.
  - `rx` is the source of a regular expression, a JSON string with its backslashes doubled; Merge adds flag `i`.
  - `any` lists whole words or runs of words: no inflection is implied (list `betalen` and `betaal`), accents are not folded, digits are listed as digits (the reader's to catch; Check does not test it).
  - `min` is a whole number from 3 to 12, on exactly one need, and its `what` names that number in fr and in en.
  - `miss` is an answer that fails its own need and meets every other: Check runs it through the session's rubric (`NL.ex.rubric`).
- `model` meets every need, has at least 3 words, uses only words taught by the row's unit (Check refuses a word a later unit teaches only when an `ask` or a `what` quotes it; in a model or an `any` it does not, so look each word up in `vocab`: `dagen`, `weken` and `maanden` are in no `vocab` of units 35 to 56, and `vanaf` only from unit 44). Every word is Dutch that OpenTaal or flemish.tsv knows. Merge makes it Dutch of the course, so it adds no word of `QUOTE_OK` (`test/lib/quoted.js`) and no word the course writes bare in fr and in en: Check refuses both. It is how a Brabant colleague says it (the reader's to catch; Check does not test it).
- Quotes: « » in fr, “ ” in en, the same Dutch on both sides in the same order, holding only Dutch the course has taught by the row's unit, or numbers. A quoted « ge » is refused before unit 43 and accepted from unit 43, where `ge` enters `vocab`; before that, say « le participe passé » or quote a whole word. Apostrophes are ’ only, in every `ask` and every `what`, in both languages: Check refuses a straight ' there (`ask.fr writes a straight apostrophe « ' »: write « ’ »`), so a row that holds one does not pass. A translation goes in parentheses (the reader's to catch). A word written bare in fr and in en must not be Dutch anywhere in the course, nor in another row's model: quote it, or reword.
- Never « hoe lang » in two words, anywhere in a row (ask, what, model, miss, rx, any): `test/content.js` refuses it, and so does Check; a duration is « hoelang ».
- No `{ }` token and no name of the learner, of their town or of their company: a task is the same for every learner. Check refuses a token and the course's default names (`Tom`, `Gent`, `Novatech`); any other such name is the reader's to catch. A place the situation needs is no such name.
- The weakest picks are listed under Reader focus: if no natural situation fits, write the best you can and say why in `unsure`.
- `review.json`: one verdict per row. `keep` carries `right`, two right answers of the reader's own, each at least 3 words, different from each other and from the model; Check refuses a keep whose right answer misses a need. Any other verdict is `dispute: <reason>` and carries no `right`.
- A Check failure names the field and the reason. Fix the row and run Check again until the batch reads `ok`.

## Reader focus

Read every row whole, rule and phrase: each takes its verdict and, when kept, two right answers of your own (D15's sampling is the maintainer's reading list, after the run). Unsure rows first. Then:

- Write your two answers from the `ask` alone, before reading the needs. If Check refuses one, do not rewrite it: that is a wrong rejection, and the row is `dispute`.
- A wrong rejection is the worst fault. Try ge, je and u; another word order; a synonym the course teaches; digits against a number word; « één »; a polite word added. A need that rejects any of them is `dispute`.
- A need checks only what the ask asks. A need on a word the ask never named is `dispute`.
- Can a learner answer at this unit, with `vocab`? Does the ask give the answer away word for word?
- Flemish register: the model is what a Brabant colleague says. Each `miss` is a real learner's mistake, not a random string. fr and en say the same task.
- A rule task that repeats one of its drills or its example, or whose needs never touch the rule, is `dispute`. A task repeating another task's ask is the reader's to catch, rule or phrase.
- An `any` that lists a number word and not its digits is `dispute`. A task that names a person, the learner's town or an employer is `dispute`. No task makes the learner claim something untrue about themselves: ask for a choice, not a fact.
- A model must not hold a word `vocab` lacks (Check does not see it outside a quote): `dagen`, `weken` and `maanden` are `dispute`. A word written bare in fr and in en must not be Dutch anywhere in the course, nor in another row's model: `tennis`, `tv` and `online` are course Dutch; quote it, or reword.
- A need that tests a rule's form (a separable participle, a comparative) must accept every form the course teaches for it, not the ones the model uses.

Shared frames (a task of units 1 to 34 already uses the frame, shown with its Dutch; each task is written to differ from its twin, and what is new is after « New: »):
- woordjes:p3: tijd:p4 « Ik kom om tien uur. » (answered with a time). New: aankomen, and a train or bus that arrives.
- gaanworden:p0: dedag:p1 « Ik vertrek om kwart voor acht. » (when the learner leaves). New: a trip, weggaan and terugkomen, when and for how long.
- gaanworden:p1: kalender:p1 « Zijn jullie klaar voor Kerstmis? » (friends' Christmas plans, which the learner asks about). New: the learner answers, with where to (heen, naartoe) and how long.
- gaanworden:p3: onderweg:p0 « Ik neem de trein naar Brussel. » (transport and a destination). New: buying the ticket, heen en terug or enkele reis.
- lichaam:p2: kleren:p2 « Mijn fiets is rood. » (« Mijn X is + adjective ») and dokter:p2 « Ik heb pijn aan mijn rug. » (a body part). New: a body part with « mijn », and how it feels, not pain.
- tijdstip:p0: hoeveel:p4 « Wie gaat er nog meer met ons mee? » if asked as the question; werkbasis:p4 « Ik werk vandaag van thuis. » for its answer (where). New: when the learner works, with vanavond, vanmorgen.
- tijdstip:p4: ikengij:p3 « Wij wonen hier al vijf jaar. » (how long) and onderweg:p4 « Hoelang duurt het? » (« Hoelang … ? »). New: geleden, a past start, not a duration.
- karakter:p1: thuis:p1 « De buren zijn heel vriendelijk. » (what people are like) and gevoel:p0 « Ik ben bang. » (« Ik ben + adjective »). New: the learner's own character, with this unit's adjectives.
- karakter:p4: beschrijven:p1 « Het is donker. » (« Het is + adjective ») and gevoel:p1 « Was het interessant? » (an opinion). New: a strong adjective, reacting to something shown.
- praten:p0: school:p1 « Ik moet studeren. » (« moeten + verb »). New: praten over, and the topic.
- praten:p1: vrijetijd:p1 « Ik kan zwemmen. » (« Ik kan + verb ») and overleven:p2 « Kunt u wat trager spreken, alstublieft? » (a request about speech). New: a bad line, horen.
- praten:p2: landen:p1 « Ik kan deze zin niet vertalen. » (saying what the learner doesn't understand). New: an indirect question after begrijpen.
- liefde:p2: team:p0 « Laten we samenwerken. ». New: a life event (afscheid, bruiloft) and what to do for it.
- liefde:p4: bakker:p9 « Dat is lekker. » (react and thank) and kalender:p0 « Ik ben jarig! » (the birthday). New: a surprise, and not a birthday.
- dingen:p0: winkel:p1 « Kan ik met de kaart betalen? » and doen:p3 « Kan ik beginnen? » (asking whether something can be done). New: mogelijk / onmogelijk, and any request.
- dingen:p1: familie:p0 « Dit is mijn vrouw. » (saying who someone is). New: a relative clause with die.
- dingen:p4: winkel:p5 « Ik ben op zoek naar brood. » (saying what the learner looks for). New: informatie over, at a desk.
- huren:p0: bakker:p5 « Ik zou graag een koffiekoek hebben. » (« Ik zou graag … »). New: zou in questions about a room (de huur, de waarborg).
- huren:p2: team:p4 « De printer werkt niet. ». New: at home, to the landlord, and asking for the repair.
- huren:p4: ikengij:p3 « Wij wonen hier al vijf jaar. » and stad:p3 « Woon je hier in de buurt? » (wonen). New: what kind of home.
- verbinden:p1: dedag:p8 « Wat doe je meestal in het weekend? » (routine). New: behalve, an exception.
- verbinden:p3: bakker:p1 « Mag ik twee pistolets? » (ordering at the bakery). New: the follow-up, adding one thing or closing.
- gezond:p1: spoed:p4 « Ik was bij de tandarts. » (explaining an absence) and dokter:p2 « Ik heb pijn aan mijn rug. » New: calling in sick, today, with griep or verkouden.
- gezond:p2: reis:p1 « Neem een taxi naar het hotel. » (« Neem … »). New: offering something of the learner's own.
- werkzoeken:p2: afspraak:p4 « Stuur me een bericht. » (how to reach the learner). New: formal, written to an employer.
- werkzoeken:p4: gevoel:p1 « Was het interessant? ». New: the answer, with succes and a reason.
- geld:p0: winkel:p0 « Hoeveel kost dat? » (a price). New: stating a big amount (duizend).
- geld:p3: cafe:p4 « Hebben jullie een mes? » (« … jullie + noun? » to a shop). New: verkopen, a product.
- project:p0: spoed:p4 « Ik was bij de tandarts. » (explaining an absence). New: lateness, panne.
- project:p4: team:p0's model « Zullen we samen aan dat project werken? » (a model, not a frame). New: « Zal ik … ? », one person's offer.
- gemeente:p2: vragen:p3 « Ik heb nu geen tijd. » (« Ik heb nu geen / … niet »). New: a document missing at a counter.
- koken:p0: winkel:p0 « Hoeveel kost dat? ». New: a quantity (een kilo, een liter).
- koken:p1: spoed:p3 « Ze heeft hulp nodig. » (« X heeft Y nodig ») and eten:p1 « De soep is te zout. » (a dish not right). New: meer + an ingredient, said while cooking.
- overleg:p2: gevoel:p3 « Frans is moeilijk. » (an opinion, « X is + adjective »). New: logisch, and a reason.
- auto:p0: waar:p3 « Over een uur kom ik bij je. ». New: onderweg, and the reason for the delay.
- auto:p1: cafe:p3 « Er is geen lepel. » (what is missing). New: geen … meer, and what to do about it.
- auto:p4: kunnen:p4 « Jullie kunnen me geloven. » (reassuring). New: onder controle, and what the learner will have done (laten).
- sport:p1: vrijetijd:p3 « Ik wil dansen. » (what the learner feels like doing). New: a club, and why.
- sport:p2: gevoel:p3 « Frans is moeilijk. ». New: an activity as a verb, and a comparison.
- klachten:p0: spoed:p3 « Ze heeft hulp nodig. ». New: a paper, for the insurance or a guarantee.
- klachten:p1: school:p3 « Waar is mijn potlood? » and natuur:p1 « Waar is mijn hond? » (a lost thing). New: kwijt, reported with where and when.
- afval:p4: weekend:p4 « We hebben gewandeld. » (the perfect). New: a question to a housemate about a chore.
- nieuws:p0: cafe:p3 « Er is geen lepel. » (« Er is … »). New: news, and what it is.
- nieuws:p2: kleren:p0 « Doe uw schoenen uit, alstublieft. » (« Doe … aan / uit ») and wonen:p0 « Open het raam! » (a polite request to a colleague, in the office). New: a device, and a housemate at home, with a reason.
- nieuws:p3: team:p0 « Laten we samenwerken. ». New: a vote between options.
- Within units 35–56: liefde:p2 and nieuws:p3 share « Laten we … »; project:p3 and sport:p4 share the promise with zal; koken:p1 and klachten:p0 share « … nodig »; auto:p0, project:p0 and gezond:p1 are each a call to work saying the learner is late or away (spoed:p4 is their twin for the absence), and differ by reason and medium: on the way, and when the learner arrives (auto:p0); a breakdown, explained on arriving (project:p0); a sick call, staying home today (gezond:p1). Each pair's tasks should differ as their twins do.

Built as its answer (the task is the question the phrase answers, or the phrase is the question and the learner answers it): woordjes:p3, gaanworden:p1, gaanworden:p3, tijdstip:p0, tijdstip:p4, dingen:p1, verbinden:p3, koken:p4, sport:p1.
Built as its reply (the learner reacts to what someone else says or shows): liefde:p1 (a colleague's news), huren:p0 (a sign for a room).
Turned toward the learner (the task needs no « hij », « ze » or « wij »): karakter:p0, karakter:p1, praten:p2, huren:p4, verbinden:p1, geld:p4, project:p3, overleg:p3, klachten:p2.
The frame kept, the sense dropped: praten:p1 (the opposite sense, « Ik kan je niet goed horen »), dingen:p0 (a slogan), gezond:p0 (habits, not health), geld:p0 (a saying), project:p4 (an offer, not « will I make it? »), gemeente:p3 (asked, never answered).

What each picked phrase needs (the frame, in the order of the course; a task that leaves its frame is `dispute`):
- woordjes:p0 « Wacht (gewoon) even, + reason »; p2 « Deze / Die X is (niet) van mij » (g-deze-die, mij); p3 an answer with aankomen.
- gaanworden:p0 « (time) ga ik / gaan we weg (en komen … terug) », never where to; p1 where to and how long, with gaan, heen, naartoe; p3 « heen en terug naar … ».
- lichaam:p0 « Was / Open / Doe je + body part » with a reason; p2 « Mijn X is / was + adjective » (g-mijn-hand: koud, moe, droog), nothing that singles a learner out; p4 a question with a slot: a smell, ruiken, and what it is.
- tijdstip:p0 whether the learner works vanavond, else when; p2 « X is voorbij (+ how it feels) » (jammer, eindelijk); p4 geleden, the simple past allowed (g-verleden-zwak).
- karakter:p0 a comparative and dan (g-vergrotend); the comparatives taught are grappiger, liever, beter, none of luier, ouder, groter, aardiger; p1 « Ik ben + character adjective », two adjectives (eerlijk, geduldig); p4 « Het is + strong adjective » (geweldig, prachtig, fantastisch).
- praten:p0 « We moeten (eens) praten over … »; p1 « Ik kan je (niet goed) horen » and asking to speak louder or call back; p2 « Ik begrijp (niet) waarom / wat / hoe … » (g-indirecte-vraag).
- liefde:p1 congratulate (proficiat, feliciteren) and ask one question, the learner never the one who is pregnant; p2 « Laten we + verb » for a leaving colleague or a wedding (een cadeau, een feest); p4 « Wat een + noun! + thanks », not a birthday.
- dingen:p0 « Is X mogelijk? / X is (niet) mogelijk »; p1 who those people are, with die (g-betrekkelijk); p4 « informatie over X », not « Ik zoek … ».
- huren:p0 two polite questions about a room (the rent, the deposit, a visit) with zou (g-zou); p2 what doesn't work and when it can be repaired (herstellen); p4 what kind of home and one thing about it, never the town.
- verbinden:p0 « Niet + verb + tijdens X »; p1 « Ik … elke dag, behalve … »; p3 add one thing or say that's all, at the bakery.
- gezond:p0 two things the learner does to stay healthy, never whether they are healthy; p1 « Ik heb griep / Ik ben verkouden » and staying home today; p2 « Neem mijn X (+ reason) ».
- werkzoeken:p2 how and when to reach the learner, formal (u); p3 the formula and the job the learner comes for (de vacature, de functie); p4 « X was een (groot) succes (+ why) ».
- geld:p0 « X kost (veel) geld: + amount », a big number (g-jaartal); p3 « Verkopen jullie X? »; p4 « Ik ben je X euro schuldig » and when it is paid back (terugbetalen), no debt worry.
- project:p0 « Ik had panne (met …) »; p3 « Ik zal (u) … + when » (g-zullen); p4 « Zal ik + verb? », an offer.
- gemeente:p2 « Ik heb nu X niet (bij me) » and when it will be brought, or what to do; p3 two things a form asks (nationaliteit, geboortedatum, adres): the need accepts any two items a form asks, not the nationality only; p4 « Het is jouw / mijn beurt om … te + verb » (g-om-te).
- koken:p0 « Wat kost een + measure + X? » (kilo, liter, pak); p1 « X heeft (nog) meer Y nodig »; p4 a Flemish dish (stoemp, waterzooi, stoofvlees) and what is in it.
- overleg:p2 « Het is (niet) logisch, want … »; p3 « We hebben een beslissing genomen: … »; p4 « Ik ben het (niet) eens met … / ermee eens, want … » (g-er-voorzetsel).
- auto:p0 « Ik ben onderweg (naar …), maar … » with the reason or when the learner arrives; p1 « We hebben (bijna) geen X meer » and stopping to refuel; p4 « Ik heb alles onder controle: + what I'll do » (g-laten).
- sport:p1 which club or activity, and why; p2 « X (doen) is gemakkelijk / moeilijk / gezond » (g-overtreffend; the superlatives taught are best, beste, liefst; none of leukst, mooiste, gemakkelijkst); p4 « Met plezier (+ what or when) ».
- klachten:p0 « Ik heb een bewijs van X nodig (voor Y) », paperwork, never an accusation; p1 « Ik ben mijn X kwijt », where and when; p2 « X klaagt altijd over Y », or the complaint itself.
- afval:p0 « Dat is X, dat moet bij / in Y »; p3 « Dat doe je / doet men niet: je moet … » (g-men-je); p4 « Heb je … + participle? » to a housemate.
- nieuws:p0 « Er is nieuws: … »; p2 « Doe de X aan / uit (+ reason) »; p3 « Laten we stemmen: X of Y? », a vote among colleagues, never an election.

Weakest picks (read in full, kept only if the task is natural): liefde:p1 (the weakest of the 66: it reads as an ordinary congratulation or it is `dispute`), liefde:p4, huren:p0 (a two-word sign; the task supplies the slots; the recorded alternative is huren:p3 « Op welke verdieping woont ge? », which assumes a flat), gemeente:p3 (kept only as the question; the alternative is gemeente:p1 « Het is volledig nieuw. »), woordjes:p0 (the reason is its only slot), gezond:p0 (habits, never the learner's health), lichaam:p0 (the body part is the slot), tijdstip:p2 (what is over is its main slot; the alternative is tijdstip:p3 « Kom onmiddellijk terug. », a call to a colleague who left with the keys, with a reason), werkzoeken:p3 (the job is its only slot), auto:p4 (a fixed reassurance). A reader who finds a weak pick unnatural says so in `dispute`; the alternative is proposed, not written.

Fan-out line (copy it into `run.md`):

```
Fan-out: task 9 — kind open — after 2 — Split: node tools/content/split.js . "<WS>/drafts/open" — Check: node tools/content/check.js "<WS>/drafts/open/<batch>" — merged by task 10 — reader model: opus
```

### Task 10: Merge open

Class: mechanical
Ticket: #{T-a2-release}
Merges: open (task 9)
Promises: none
Why: D9 and D73. Task 9's rows give the 66 phrases of units 35 to 56 that D73 picked their open task (« réponse libre », served at rung 6), and the 29 grammar rules of those units theirs (served on the rule at rungs 4 and 6). Merged, the course asks for an answer of the learner's own up to unit 56, and `test/content.js` counts 95 more open tasks.

**Files:**
- Merge writes: `src/content/open.phrases.js` (the phrase rows, set under each phrase's Dutch) and `src/content/open.js` (the rule rows, set under each rule id).
- Build writes: `index.html`, `artifact.html`.
- Modify, only if a test names it (Step 5): `test/lib/quoted.js` (`SHARED_OK` only).

**Interfaces:**
- Consumes: the accepted rows of the 11 batches of `<WS>/drafts/open` (`units-35-36` … `units-55-56`; task 9's `draft.json` and `review.json`), merged as `node tools/content/merge.js . "<WS>/drafts/open"`; task 2's `merge` routing, which sends a rule row to `open.js` and a phrase row to `open.phrases.js`.
- Produces: rule tasks in `NL.content.openTasks` (set on each rule as `g.open`) and phrase tasks in `open.phrases.js` (set on each phrase as `it.open`). No new export.

**Notes:**
- Merge runs once, writing every accepted row of the 11 batches in one call. The stamp covers a phrase's meaning and a rule's `rule`, `example` and drills' Dutch, so a source edited since Split makes Merge refuse the row as `stale`, and nothing is written. A row fixed after Merge is a new Split and fan-out, not a rerun: a named Split cuts a merged phrase or rule again, and the new Merge writes over its task.
- Merge keeps the rows Check accepts; a dropped row lowers every count below by its share. Write the counts as rules: with `t` the `taken` of the `ok open` line of Merge, `tp` the `set` of `ok open.phrases.js`, `tr` the `set` of `ok open.js` (`t = tp + tr`), and `n` the needs of all the taken rows together:
  - « tâches » of `node test/content.js .`: its Step 1 figure `+ t`; « exemples qui cochent tout »: `+ t`; « besoins manqués un à un »: `+ n`.
  - checks: `+ 2 * t + 2 * n`: that is, per merged row one check that the model meets every need and one « hoe lang » check for the table line it adds, plus two per need for its miss (the proof: a stand-in row with 2 needs adds 6, a hand row with 3 needs adds 8).
  - The task's status line quotes the measured numbers next to the rule.
- No budget pins the open count: « réponse libre » is printed, not pinned. A budget of `test/content.js` that moves (HOLLOW is 3 and AHEAD 170 before this task) is `needs ruling`, not a fix.
- `test/lang.js` reads every new `ask` and `what` (6d). Check already refuses what 6d refuses in one row; what it does not read is whether a `SHARED_OK` exception still serves (`lang.js` refuses one that no prose needs any more). `lang.js` and `typed.js` are the verifier's: its full-suite run covers both and must end green, and no « before » count of either is asked. If `lang.js` names a stale `SHARED_OK` word, that word out of `test/lib/quoted.js` is this task's own fix round; a stale `QUOTE_OK` word is `needs ruling`.
- E27: `test/tools/fanout.js` empties its own copies of the tables and reads the places of the bare words in the course it loads (task 2), so this Merge does not move its count; Step 1 and Step 6 run it, before and after, to prove that.
- E26: no test here reads `.cache`; run `test/content.js` with `.cache` aside once, as the proof did (header, « `.cache` aside »).
- Only foreground commands that end within ten minutes: `smoke.js` (about five minutes) runs in Step 5, one at a time.
- Commit message: `feat(content): Merge open: an open task for the 66 phrases of units 35 to 56 that D73 picked, and for the 29 grammar rules of those units, in open.phrases.js and open.js (#{T-a2-release})`, no trailer.
- **The proof.** On `$T/proofs/O-open2` (a clone of `$T/proofs/O-open1` at task 2's commit `c261dd5`), with a workspace whose 11 batches hold the real Split of the course: 8 hand rows written as a drafter would (`hand\open\`: `woordjes:p0`, `woordjes:p2`, `woordjes:p3`, `g-deze-die`, `g-scheidbaar-ge` in `units-35-36`; `lichaam:p0`, `tijdstip:p0`, `g-geleden` in `units-37-38`, each with a keep carrying two right answers) and 87 stand-ins for the other rows (`hand\open-standins.js`: an answer that starts with « ja » and repeats a sentence of the course, two needs, never course content; run as `node hand\open-standins.js <repo> <WS>/drafts/open`, it printed `standins: 87 written, 8 hand rows kept`). All 11 batches pass Check (`ok input.json`, `ok draft.json`, `ok review.json` with 8, 9, 9, 9, 9, 8, 9, 9, 9, 9, 7 rows). `hand\open-refused\` holds one refused row and Check's refusal (`fail draft.json woordjes:p0: the model is the phrase itself: a task asks for an answer of the learner's own`, and the two needs it misses). Before: `réponse libre   124 tâches, 124 exemples qui cochent tout, 359 besoins manqués un à un` and `28406 contrôles, CONTENU CONFORME`. Merge printed `ok open 95 taken, 0 dropped`, `ok open.phrases.js 66 set, 0 removed`, `ok open.js 29 set, 0 removed`. `sh build.sh` printed `built (local only) index.html (…), artifact.html (…)`. After: `réponse libre   219 tâches, 219 exemples qui cochent tout, 557 besoins manqués un à un` and `28992 contrôles, CONTENU CONFORME`: the rules above give 124 + 95, 124 + 95 and 359 + 198 (87 × 2 + 8 × 3), 28406 + 586 (87 × 6 + 8 × 8). The run's figures differ: its rows are the drafted ones, and the rules, not these numbers, are what Step 4 checks. The last lines and times of `lang` and `typed` on the merged tree are in `parts\notes-O.md`, not in a step.

- [ ] **Step 1: Before.** `node test/content.js .` and keep three numbers of the « réponse libre » line and the check count (`<c0>`). `FANOUT_LIMIT=570 node test/tools/fanout.js .`, in the foreground with a tool timeout of 600 000 ms: keep its last line (`<f0> contrôles, KIT CONFORME`). Count the accepted rows: `<WS>/drafts/open/*/review.json` verdicts `keep`, and say how many are `dispute`; a `dispute` with no settled retry or ruling makes Merge refuse the whole call and write nothing: stop, the batch goes back to task 9.
- [ ] **Step 2: Check, then Merge.** `node tools/content/check.js "<WS>/drafts/open/<batch>"` for each of the 11 batches: every one ends `ok review.json … keep`. Then `node tools/content/merge.js . "<WS>/drafts/open"`: `ok open <t> taken, <d> dropped`, `ok open.phrases.js <tp> set, 0 removed`, `ok open.js <tr> set, 0 removed`. A `fail … stale` writes nothing: stop and report, do not edit rows.
- [ ] **Step 3: Build.** `sh build.sh`: the last line is `built (local only) index.html (…), artifact.html (…)`.
- [ ] **Step 4: Content.** `node test/content.js .` ends `CONTENU CONFORME`; the « réponse libre » line and the check count moved by the rules of the Notes, with `<t>`, `<tp>`, `<tr>` and `n` read from Merge's output and the merged rows. A budget that moved, or `HOLLOW` and `AHEAD`, is handled as the Notes say. Quote the line.
- [ ] **Step 5: The suite that reads the new text.** `node test/smoke.js .`, in the foreground with a tool timeout of 600 000 ms (about five minutes): quote its last line. Then the header's stale-exception command (« Running the suite ») prints `stale: none`; a word it names is a row Check let through (the header says this plan's Checks refuse it, and task 3's checks and the kit test use `merk` as their exception): stop, `needs ruling`, and `QUOTE_OK` is not edited. `lang.js` and `typed.js` are not run here: the verifier's full-suite run covers both. A failure that is not about the new tasks is reported as it is.
- [ ] **Step 6: The kit.** `FANOUT_LIMIT=570 node test/tools/fanout.js .`, in the foreground with a tool timeout of 600 000 ms (the same prefix as task 2's steps), ends `<f0> contrôles, KIT CONFORME`: Step 1's count, unmoved by this Merge.
- [ ] **Step 7: Commit.** `git add src/content/open.js src/content/open.phrases.js index.html artifact.html`, adding `test/lib/quoted.js` only if Step 5 or the fix round changed it, and `git commit -m "feat(content): Merge open: an open task for the 66 phrases of units 35 to 56 that D73 picked, and for the 29 grammar rules of those units, in open.phrases.js and open.js (#{T-a2-release})"`. `git show --stat HEAD` lists those files and no other, and `git show HEAD -- src/content/open.js src/content/open.phrases.js` removes no line of an A1 task.

Done when: every accepted row of the 11 batches is merged (`dropped` is 0 or each dropped row is named); `test/content.js` moved by the rules of the Notes and ends `CONTENU CONFORME`; `smoke` ends green here, and the verifier's full-suite run, `lang` and `typed` included, ends green; the build outputs are committed with the two tables.

### Task 11: FAN texts

Class: fan-out
Ticket: #{T-a2-release}
Kind: texts
Drafting after: 3
Split: node tools/content/split.js . "<WS>/drafts/texts"
Check: node tools/content/check.js "<WS>/drafts/texts/<batch>"
Merged by: task 12
Reader model: opus
Why: each of the 22 units 35 to 56 gets a text of 100 to 150 words (D34, D35; the floor of 100 is task 3's, D50), a short piece in the course's register, each sentence with its English and French written together. A drafter writes the two texts of a batch, and a reader on opus who did not write them reads each whole (D34); a text redrafted after a dispute goes to a second reader. Task 12 merges the 22 rows; the maintainer reads all 22 again at gate 13.

Split, measured on the real course on a copy of `361cbb9` with tasks 1 to 3 applied (`texts.js` holds the 34 A1 texts; the Split cuts only the 22 units it lacks):

```
units-35-36 2
units-37-38 2
units-39-40 2
units-41-42 2
units-43-44 2
units-45-46 2
units-47-48 2
units-49-50 2
units-51-52 2
units-53-54 2
units-55-56 2
```

22 rows, 11 batches, in course order. Every row's `words` is `{"min":100,"max":150,"outside":5}`.

**Reading `input.json`.** Each file is about 254 kB (253 963 to 254 068 bytes measured) and about 3 816 lines, and one `Read` returns only a part of it: measured, about 600 lines a page, seven pages, about 133 000 tokens a full reading. Read it in pages, each next page starting at the line after the last one shown, and do not stop until you have read what the next paragraph names, to the last line of it (`wc -l` gives the file's last line, `Grep -n '"taught"\|"later"'` the lines where each row's lists start). A row is a header (`id`, `stamp`, `unit`, `name`, `blurb`, `words`), then `taught` (about 1 190 item lines, units 1 to *n*) and `later` (about 700 lines, units after *n*; none for unit 56). Measured on the real file: a row's header and its whole `taught` are what the drafter and the readers must read, since every id is picked from there, and an id outside what was read is no reason to gloss the word. `later` is looked up, not read: `Grep` the Dutch word in the file before glossing a word `taught` lacks, because an item of `later` that teaches it by itself must be named, not glossed (Check: `name that item, not a gloss of its own`). Cost to state in the run: a drafter and two readers a batch, 11 batches, each reading `taught` of two rows (about 160 kB of the 254 kB, so about 85 000 of the 133 000 tokens, by the measured ratio); look an id up with `Grep` rather than reading a page again.

## Format

One row per input row, in `draft.json`, in the input's order. `id` and `stamp` are copied from the input file, never retyped:

```json
{"id": "woordjes", "stamp": "04404f51", "sentences": [
 {"nl": "Goeiedag, {naam}, welkom bij ons thuis.", "fr": "Bonjour, {naam}, bienvenue chez nous.",
  "en": "Hello, {naam}, welcome to our home.",
  "words": ["overleven:w1", null, "woordjes:w33", "waar:w14", "hoeveel:p4", "woordjes:w24"]},
 {"nl": "Wacht gewoon even, ik kom zo.", "fr": "Attends simplement un instant, j’arrive tout de suite.",
  "en": "Just wait a moment, I’m coming right away.",
  "words": ["woordjes:p0", "woordjes:w8", "woordjes:w7", "ikengij:w0", "ikengij:w10", "woordjes:w6"]},
 {"nl": "Jullie zijn vandaag eerder dan wij.", "fr": "Vous êtes plus tôt que nous aujourd’hui.",
  "en": "You are earlier than us today.",
  "words": ["woordjes:w4", "ikengij:w6", "tijd:w27", "woordjes:w12", "vragen:w19", "ikengij:w5"]}]}
```

These three sentences, as unit 35's row, were checked on the real course (the batch `units-35-36` with only this row drafted): Check printed

```
ok input.json 2 rows
fail draft.json gaanworden: missing
fail draft.json woordjes: the text has 18 words: at least 100 in unit 35
```

as it should: the other row is not drafted, and three sentences are 18 words. One word lies outside unit 35 in a real text of this kind (the item `dingen:w4`, unit 42, counted in the five; the id is written without any prefix). Every refusal named below is a reason `test/lib/texts.js` prints.

- `id` and `stamp`: copied, unchanged. Each batch's `draft.json` holds both rows (Check refuses a batch with a row `missing`).
- `sentences`: one sentence per entry, each `{ "nl", "fr", "en", "words" }` and no other key; each of the three one line with no space at either end.
- Length: the words of `nl` of all sentences, **100 to 150 for every row of this batch**. A text of 90 words is `the text has 90 words: at least 100 in unit 35`; of 151, `… at most 150`. Do not pad to the ceiling.
- The text is a short connected piece on the unit's theme (`name`, `nlName`, `blurb`): a scene, a message, a short account, not a list of drill sentences. It speaks to or about `{naam}`, in `{stad}`, at `{bedrijf}` where that fits: never a default name (`Tom`, `Gent`, …; Check: `is a default name`).
- The course's register (D34): where `taught` has a Flemish form, the text uses it. Check cannot see this; the readers do.
- `words`: one entry per word of `nl`, in order. A word is a token (`{naam}`), or a run of letters and digits joined by « ’ » or « - » (`da’s`, `IT-bedrijf`), with a leading « ’ » (`’s morgens`). Check prints `words gives one entry per word of nl, N (…)` when the counts differ. Each entry is one of:
  - **an item id** (the second field of a `taught` or `later` line): the item the word is. An inflected form names its word (« werkt » names « werken »). A word of a phrase item may name that phrase only if the phrase writes it (Check: `which does not write it`). An id must be an item's first listing (`which is no item of the course`). Where a unit up to this one teaches the word by itself, the id is that item's, not a phrase that writes it (`name that item, not the phrase …`); an article before a noun names that noun's item, whether it is taught as « de X », « het X » or alone (« het café » names the noun's item, not a phrase that also writes « het »). With an adjective between them it still names the noun's item: in « het kleine café », « het » names « het café ». Check's `is no noun with « het »: name a phrase that writes it` means that the id given is no noun, or a noun that takes the other article: look for the noun's item first, and name a phrase only when no noun of the course fits.
  - **its own gloss `{ "fr": …, "en": … }`**, each one line, for a word no item teaches: « le sac » / « the bag » for `tas`, with the article for a noun, the infinitive for a verb. A word a one-word item teaches cannot be glossed (`name that item, not a gloss of its own`), even from `later`.
  - **`null`** for a token, a number, or a proper name that does not open its sentence. Check refuses `null` on a lowercase word, on the first word of a sentence, and on a capital word a unit up to this one teaches; it accepts it on any other capital word, so the readers look.
- Outside the units: an item from `later` or an own gloss counts in the five, once per item and per glossed form. At most `words.outside` (5): `N words are outside units 1 to n (…)`.
- Every Dutch word that is not `null` is a form OpenTaal or `test/data/flemish.tsv` knows (`is not a known Dutch form`). If a form you need is refused, use another sentence: no task of this plan adds one.
- A word new to the course (an own gloss, or a form no item writes) may not be one the course's own prose already writes bare in French and in English, nor one of the quote exceptions. Check prints `sentence <k>: « service » would become Dutch of the course, and byDutch.notes["de panne"] writes it bare in French and in English (test/lang.js 6d.4)`, or `… test/lang.js 6d.3 then refuses its QUOTE_OK exception (test/lib/quoted.js)`. Use another word; the prose and the exceptions are not yours to change. The ones a text is likely to want, on task 3's tree: `accident`, `barbecue`, `cake`, `compliment`, `correct`, `exact`, `incident`, `machine`, `occasion`, `pizzeria`, `restaurant`, `salon`, `sandwich`, `service`, `sprint`, `terminal`, `transport`, `urgent`; and the ten exceptions `aanraden`, `bijgevoegd`, `jam`, `kroket`, `lope`, `merk`, `plattegrond`, `vrachtwagen`, `werke`, `zeldzaam`. Check decides, not this list.
- `fr` and `en` are the same sentence as `nl`, natural in each language, written together; the French says « tu ». The same digits and tokens in all three (`the same numbers and tokens`). The French follows the app's typography: a no-break space (U+00A0) before every `?`, `!`, `:`, `;` and `»`, and after every `«`; Check does not read it, the readers do.
- The typographic apostrophe « ’ » in all three (`straight apostrophe`). No straight quote `"`, no `<` or `>`.
- `"unsure": "<why, on one line>"` on a row you are not sure of; the readers look there first. A verdict in `review.json` carries `id` and `verdict` only.

## Reader focus

Read the header and `taught` of each row in pages as above (the lines of `later` are looked up with `Grep`). Unsure rows first. Then, for every row, read the text whole:
- Natural Dutch, in the course's register, a connected piece on its unit's theme? A text of loose drill sentences is `dispute: <reason>`.
- 100 words or more, followable at A2, or padded with a sentence that says nothing? `dispute: <reason>`, with the sentence named.
- Does each word's id name the item that word is? Check sees a phrase that does not write its word, never a word named by the wrong word item: « huis » named `…:w3` when `…:w3` is « werken » passes Check, and the screen would show the wrong meaning. Read every id against `taught`.
- Is each own gloss the word's meaning in this sentence, in both languages, and a word no item teaches?
- Is a capital word given `null` really a name, and is a word only a phrase writes named by that phrase, not glossed? Check cannot tell: `dispute: <reason>`.
- `fr` and `en` the same sentence as `nl`, each natural, neither adding nor dropping a fact, no Dutch word left bare in either? The French says « tu »?
- Where the course teaches a Flemish form, does the text use it, and no form a Fleming would not say?
- Anything a learner of this unit could not yet follow beyond the five glossed words (a grammar point far ahead, a long subordinate clause)? `dispute: <reason>`, with the sentence named.

Notes:
- Task 3 is the only task this one waits for, so the drafting starts beside tasks 4 to 10. Task 12 holds at this task's `done`.
- The batches are drafted from the text of the Split, never from the hand rows of the plan's proof: those are placeholder texts that only prove task 12, never merged outside a proof copy.
- **The proof.** On `$T/proofs/T-texts2` (tasks 1 to 3 applied): the Split above (exit 0, 11 lines); three hand batches and stand-in rows for the other 16 passed Check, every batch `ok`; the example row passed its own rules (the refusal quoted is its only one); a row cut to 68 words was refused with `fail draft.json woordjes: the text has 68 words: at least 100 in unit 35` (`hand\texts-refused\`). The paging figures are the checker's reading of the same file with `Read`.

```
Fan-out: task 11 — kind texts — after 3 — Split: node tools/content/split.js . "<WS>/drafts/texts" — Check: node tools/content/check.js "<WS>/drafts/texts/<batch>" — merged by task 12 — reader model: opus
```

### Task 12: Merge texts: TEXTLESS_BUDGET back to 0

Class: mechanical
Ticket: #{T-a2-release}
Merges: texts (task 11)
Promises: none
Why: task 11's rows are the 22 texts of units 35 to 56, each read whole by a reader who did not write it (D34). Merged, `src/content/texts.js` holds a text for every unit (56), and `NL.content.texts()` returns 56. `test/content.js` held the 22 missing as a budget pinned both ways (`TEXTLESS_BUDGET = 22`, D52, D55): the Merge of this task makes the second pin fail (`seulement 0 unité(s) sans texte : baisser TEXTLESS_BUDGET à 0`), and the task takes the budget out, back to `main`'s demand, where a unit without a text fails by itself (D34, one text per unit). The suite then holds every merged text to the rules Check already held its row to, so a FAIL after the Merge is a row Check let through.

**Files:**
- Merge writes: `src/content/texts.js` (22 entries set, 0 removed, each under its unit's id).
- Modify: `test/content.js` (section 7, the block after the `Chaque unité a son texte (D34)` comment).
- Build writes: `index.html`, `artifact.html`.
- No other file: no `ids.tsv`, no credit file, no `flemish.tsv` (the texts kind writes one table).

**Interfaces:**
- Consumes: the accepted rows of task 11 in `<WS>/drafts/texts`; task 3's floor.
- Produces: `NL.content.texts()` of 56; the strict text demand; the file `src/content/texts.js` that task 14's docs and gate 13 read.

**Notes:**
- Expected counts are rules, never typed ahead: the Merge prints `ok texts 22 taken, 0 dropped` and `ok texts.js 22 set, 0 removed` (a unit the Rulings drop is named in `0 dropped` and the task stops: a dropped unit has no text and the strict demand would fail it). The `content.js` count of Step 3 is the count of Step 1 plus the checks the 22 texts add (two per text on the proof, 44); the count of Step 5 is that minus the two checks of the budget Step 4 deletes.
- **Which tests move with this Merge (E27).** `test/content.js` (the real texts: its `textes` line, its rules per text, and the budget); `test/lang.js` and `test/screens.js` read every text on the screen and the *Lezen* list, so their counts grow with the 22 texts. `test/tools/fanout.js` does not move: its texts section runs on an emptied copy of `texts.js`, and task 2's `bareAt` follows a text that writes one of its words bare; Step 6b runs it to prove that.
- The text of the demand is `main`'s: `git show origin/main:test/content.js` has, after the `const lacking` line, the guard block and the `lacking(tb).forEach(…)` line given in Step 4. Anchors present in the run's tree at this task: the comment `/* Les unités sans texte sont un compte dû, un budget épinglé dans les deux sens`, `const TEXTLESS_BUDGET = 22, textless = lacking(tb);` and `    let words = 0;`.
- D74: what the tools print says « item(s) », and the comments here are French.
- Stand-ins, in the proof only: a 22-row batch needs 22 texts, and the proof has fewer rows of its own. `hand\texts\` holds three accepted batches (`units-35-36`, `-37-38`, `-39-40`: six texts of 104 to 128 words, Check `ok`, all-`keep` reviews), and `node hand\texts-standins.js <repo> <WS>/drafts/texts`, run after the Split and after those batches are copied in, writes the other 16 rows from sentences of the A1 texts and an all-`keep` `review.json` for each, and prints `16 stand-in rows written, 6 hand rows kept`. Stand-in text is placeholder text and never merged outside a proof copy. In the real run the accepted rows of task 11 are Merged and neither the hand rows nor the script is used.
- **The proof.** On `$T/proofs/T-texts3` (tasks 1 to 3 applied, before task 3 gained its last two checks: its base was 28413 and is now 28415, so the run's totals are not these; the differences are): Split `units-35-36 2` … `units-55-56 2`; the hand batches copied in; the stand-ins script ended `16 stand-in rows written, 6 hand rows kept` with every batch `ok input.json 2 rows`, `ok draft.json 2 rows`, `ok review.json 2 keep, 0 dispute`; Merge printed `ok texts 22 taken, 0 dropped` and `ok texts.js 22 set, 0 removed`; `sh build.sh`; `node test/content.js .` with the old budget ended `FAIL: seulement 0 unité(s) sans texte : baisser TEXTLESS_BUDGET à 0 pour verrouiller le gain`, `textes          56 / 56 unités, 5312 mots, 5 mots hors cours au plus chacun`, `28457 contrôles, 1 ÉCHEC(S)` (the base of Step 1 was 28413, so +44); after Step 4, `28455 contrôles, CONTENU CONFORME`. With the text of `woordjes` taken out of `texts.js` (the line removed, built, the file put back after): `FAIL: src/content/texts.js : l’unité woordjes n’a pas de texte (D34 : un texte par unité)`, and with it the guard line `FAIL: garde des textes, une unité sans texte : attendu « overleven », obtenu ["overleven","woordjes"]`: `main`'s guard assumes a whole table, so two failures are the strict form's red, `28454 contrôles, 2 ÉCHEC(S)`.

- [ ] **Step 1: Baseline.** `node test/content.js .`: keep the last line `<c0>` (green) and its `textes` line (`34 / 56`). Then `FANOUT_LIMIT=570 node test/tools/fanout.js .` (foreground, tool timeout 600 000 ms): keep its last line `<f0>` (green), the count Step 6b compares with.
- [ ] **Step 2: Merge.** `node tools/content/merge.js . "<WS>/drafts/texts"` prints `ok texts <t> taken, <d> dropped` and `ok texts.js <t> set, 0 removed` with `<t>` = 22 and `<d>` = 0 (the Batches table's `Kept` column sums to `<t>`). Merge runs Check again on the course as it stands now: a note or a task merged since the drafting (tasks 6, 8, 10) can write bare a word a text brings, and Merge then prints that row's `… would become Dutch of the course …` and writes nothing. That row goes back to its drafter for another word, then to a reader, and Merge is run again; the prose already merged is not touched. Then `sh build.sh` (last line `built (local only) index.html (…), artifact.html (…)`); `git status --short` lists `src/content/texts.js`, `index.html` and `artifact.html` only.
- [ ] **Step 3: The old budget refuses the gain.** `node test/content.js .` prints, among its lines, exactly one `FAIL:`, `seulement 0 unité(s) sans texte : baisser TEXTLESS_BUDGET à 0 pour verrouiller le gain`, the line `  textes          56 / 56 unités, <W> mots, 5 mots hors cours au plus chacun`, and ends `<c1> contrôles, 1 ÉCHEC(S)`, with `<c1>` = `<c0>` + the checks of the 22 texts (44 on the proof). Any other `FAIL:` is a text Check let through: it goes back to its row (a task of its own), not fixed here.
- [ ] **Step 4: The strict demand.** In `test/content.js`, replace the block from the comment `/* Les unités sans texte sont un compte dû` to the line before `    let words = 0;` (the comment, the `const TEXTLESS_BUDGET = 22, textless = lacking(tb);` line, the guard block, and the two `ok(textless.length …)` lines) with:
  ```js
  /* Le Merge des textes de A2 (plan 5b4, D55) a rempli les 22 derniers : la table est entière, et la demande
     redevient celle de `main`, sans budget. Une unité sans texte échoue, une par une. */
  { const t = Object.assign({}, tb); delete t[units[0].id];
    ok(lacking(t).join() === units[0].id, 'garde des textes, une unité sans texte : attendu « ' + units[0].id + ' », obtenu ' + JSON.stringify(lacking(t))); }
  lacking(tb).forEach(id => ok(false, 'src/content/texts.js : l’unité ' + id + ' n’a pas de texte (D34 : un texte par unité)'));
  ```
  with the block's own indentation (four spaces). No other line of the file changes (`git diff --stat -- test/content.js`: 4 insertions, 7 deletions on the proof).
- [ ] **Step 5: Red, then green.** Red: take one text out of the table (a copy of `src/content/texts.js` aside with `cp`, then the file rewritten without the line of `woordjes`, `sh build.sh`): `node test/content.js .` prints `FAIL: src/content/texts.js : l’unité woordjes n’a pas de texte (D34 : un texte par unité)` among two `FAIL:` lines (the guard's too: it assumes a whole table). Quote them in the report. Put the file back with `cp`, `sh build.sh`, and `git status --short` is as after Step 2. Green: `node test/content.js .` ends `<c2> contrôles, CONTENU CONFORME` with `<c2>` = `<c1>` − 2 (the two lines of the budget) and `textes          56 / 56 unités`.
- [ ] **Step 6: The stale exceptions, then the suites that read the texts: the verifier's, not yours.** First, the header's stale-exception command (« Running the suite ») prints `stale: none`. Check has refused such a word since task 3, so any other answer is a fault of that guard: stop, `needs ruling`. `QUOTE_OK` is not edited here. No implementer or reviewer runs `node test/lang.js .` or `node test/screens.js .` in the foreground (header, « Running the suite »): `lang.js` takes well over ten minutes (on the proof copy, beside other jobs, it was still in its first « parcours » after 40 minutes), and its section 9 taps every word of every text, so it grows with the 22 texts. The verifier's full-suite run covers both and must end green. No « before » count is asked for: a count of `lang.js` that moves is the 22 texts', and `screens.js` empties and refills `unitTexts` for its own *Lezen* section. `.cache` is not read by any of the three (E26).
- [ ] **Step 6b: The kit.** `FANOUT_LIMIT=570 node test/tools/fanout.js .`, in the foreground with a tool timeout of 600 000 ms, ends `<f0> contrôles, KIT CONFORME`, `<f0>` being Step 1's count: the Merge moves none of it. A `FAIL` that names a place of the course is the merged row's: stop, `needs ruling`.
- [ ] **Step 7: Commit.** `git add src/content/texts.js test/content.js index.html artifact.html`, and `git commit -m "feat(content): Merge texts, A2's 22 texts, and the text demand is main's again, no budget (D55) (#{T-a2-release})"`.

Done when: `texts.js` holds 56 texts; the old budget was seen refusing the gain, the strict form was seen red with one text missing, and `test/content.js` ends `CONTENU CONFORME` with `56 / 56 unités` and no `TEXTLESS_BUDGET` left in the tree (`git grep TEXTLESS_BUDGET` finds only the plan's own files); the verifier's full-suite run, which covers `lang.js` and `screens.js`, ends green; one commit of four files.

### Task 13: GATE: the maintainer reads the 22 texts whole

Class: gate
Ticket: #{T-a2-release}
After: 12
Show: node tools/content/texts-page.js . "<WS>" > "<WS>/tmp/gate-13.md" 2>&1
Ask: « For you, not the run controller: read the 22 texts of the page linked in this message, each whole, with its English, its French and the words outside its units. Does any Dutch read unnaturally or outside the course's register, any translation say something the Dutch does not, or any word outside its units carry the wrong meaning? Answer « none », or each change as a unit and a sentence. » The run controller checks the page's count line first (Notes) and never answers this gate.
Answer to: Rulings

Why: D34 and D15 have the maintainer read every text written for the course, whole, before it reaches a learner. The readers of task 11 saw each row, but whether 22 texts of 100 words or more read naturally in the course's register, and whether each translation says the same, no script sees. The page is that reading list: every merged text, its Dutch with its tokens unfilled, its English and French, and the words outside its units with their meanings (`tools/content/texts-page.js`, plan 5a task 2). It is read after Merge (task 12), so the maintainer can open any text in the app at once. Task 14 does not wait for this gate; the release pull request does (gate 15).

**Notes:**
- **Not delegated, but checked first.** The maintainer answers this gate (header, « Who rules »); the run controller never does. It reads these Notes and « Then », and before it tells the maintainer it reads `<WS>/tmp/gate-13.md` for the checks below; a failed check goes through « Then » first, so that the maintainer reads 22 texts the run will not change under them.
- **The checks.** The file has no line starting `fail `. Its count line is `22 texts: 22 taken, 0 dropped. Each in full, its Dutch with its tokens unfilled, then its English and its French, then the words outside its units.` where `22` is the number of units 35 to 56 (the Batches table's `Kept` column sums to 22 and the Rulings name no unit as dropped; a dropped text stops task 12, so none reaches this gate). It holds 22 headings `## Unit <n>: …` in course order, from `## Unit 35: More small words · Encore des petits mots (woordjes)` to `## Unit 56`, each followed by a line `Taken. <w> words, <o> outside units 1 to <n>.` with `<w>` between 100 and 150 and `<o>` at most 5.
- **What the page printed on the proof copy** (`$T/proofs/T-texts3`: tasks 1 to 3 applied, the hand rows for units 35 to 40 and stand-in rows for the other 16, Merged, so the words are placeholders and the figures are the proof's; 47 495 bytes). Its first lines:
  ```
  # Texts

  22 texts: 22 taken, 0 dropped. Each in full, its Dutch with its tokens unfilled, then its English and its French, then the words outside its units.

  ## Unit 35: More small words · Encore des petits mots (woordjes)

  Taken. 104 words, 1 outside units 1 to 35.

  1. Goeiedag, {naam}, welkom bij ons thuis.
     - Hello, {naam}, welcome to our home.
     - Bonjour, {naam}, bienvenue chez nous.
  ```
  and the headings of the next units, `## Unit 36: Go, become, keep · Aller, devenir, garder (gaanworden)` with `Taken. 104 words, 3 outside units 1 to 36.` and `## Unit 37: The body · Le corps (lichaam)` with `Taken. 119 words, 5 outside units 1 to 37.` The lowest word count on the proof was `Taken. 100 words` (units 47 and 55). Moving with the real rows: the words per text, the outside counts, the sentences, the file's size. Fixed: the count line, the 22 headings and their order, the `Taken.` form.
- **Show.** The run controller runs the Show line (the tool writes nothing else and exits 1, with `fail texts <id>: unsettled, …` lines, if a batch is unsettled or fails Check: then Merge was not clean, and task 12 is reopened before the maintainer is told anything). A later Show goes into `<WS>/tmp/gate-13-<n>.md` (`<n>` = 2, 3, …). The Show prints all 22 texts every time; it does not name the ones that changed (it lists « moved words » only under a row with a `current`, which these rows do not have), so the run controller names the changed units in its message.
- **The page the maintainer is sent.** The file is the source; the link is what the maintainer receives, because they read on a phone and a path opens nothing there. The run controller publishes `<WS>/tmp/gate-13.md` as a private Artifact page (HTML built from the Markdown: one text per heading, each sentence with its English and French under it, no table, readable at phone width), puts its link in the push notification and in the message, and republishes the next Show to the same link as a new version. Nobody outside is given the link.

Then: if a check of the Notes fails, the run controller does not tell the maintainer: a failed Merge or a row that does not read is a task, handled as a failure of task 12 or task 11. If the maintainer answers « none », the gate is `done`. Otherwise **Gate 13's fix loop**: each change the maintainer asks for is a ruling, entered in the Rulings as a unit and a sentence, and the loop runs per changed text, for that change only, never reopening a text they did not name. The row is the only place a change lives: a hand edit of `src/content/texts.js` is overwritten by the next Merge of that unit. There is no ruling file and no named Split here: a `rulings.json` with `change.json` is not read for a row whose verdict is `keep` (Check prints `fail rulings.json -: disputes.md missing or failing`, Merge refuses the batch), and a named Split is refused once the workspace is split (`already split with other rows`).
1. A drafter (Sonnet) edits only that row's `sentences` in `<WS>/drafts/texts/<batch>/draft.json` (the sentence and what its `words` need, and nothing else of the text), keeping `id` and `stamp`.
2. `node tools/content/check.js "<WS>/drafts/texts/<batch>"` ends with every line `ok`.
3. An opus reader, who did not redraft it, reads the new row and rewrites that row's verdict in `<batch>/review.json`: `keep` or `dispute: <reason>`. Nothing in the kit makes this step happen: the old verdict stays `keep` until a reader rewrites it, and Merge never looks at the text. A `dispute: …` goes back to the drafter (step 1) and, if it stands, to the maintainer.
4. A code-lane task, verified and reviewed, runs `node tools/content/merge.js . "<WS>/drafts/texts"`, then `sh build.sh`, then `node test/content.js .` (it must end `CONTENU CONFORME` with `textes          56 / 56 unités`), then the header's stale-exception command (« Running the suite ») prints `stale: none` (Check, step 2, refuses a word that would make it say anything else: such an answer is `needs ruling`).
5. `node tools/content/texts-page.js . "<WS>" > "<WS>/tmp/gate-13-<n>.md" 2>&1`, published to the same link, with the changed units named in the message.
The gate is `done` when the maintainer's next answer is « none ».

**The proof of the loop**, on a fresh copy of the Merged proof (`$T/proofs/T-texts4`, workspace `$T/proofs/WS-T6`): the first sentence of `woordjes` changed in `units-35-36/draft.json` (French and English only). Step 2 printed `ok input.json 2 rows`, `ok draft.json 2 rows`, `ok review.json 2 keep, 0 dispute`. With the verdict rewritten to `dispute: the French drops « chez nous »`, Check printed `ok review.json 1 keep, 1 dispute` and Merge printed `fail texts woordjes: unsettled, disputed, no retry`, exit 1, and wrote nothing (`git status --short` empty). With the verdict back to `keep` (a reader who read the new row): Merge printed `ok texts 22 taken, 0 dropped` and `ok texts.js 22 set, 0 removed`; `git status --short` showed `src/content/texts.js` alone and `git diff --stat` `1 insertion(+), 1 deletion(-)`; `sh build.sh` ended `built (local only) index.html (…), artifact.html (…)`; `node test/content.js .` ended `28455 contrôles, CONTENU CONFORME` with `textes          56 / 56 unités, 5312 mots, 5 mots hors cours au plus chacun`; the second Show exited 0, 47 511 bytes, and differed from the first at two lines only, the new English and French of that sentence (`diff`: `10,11c10,11`).

Done when: the maintainer has answered « none » to the page of the last Show, every change they asked for is a Merged row, and `test/content.js` still ends `CONTENU CONFORME` with `textes          56 / 56 unités` after the last Merge.

```
Gate: task 13 — after 12 — show: node tools/content/texts-page.js . "<WS>" > "<WS>/tmp/gate-13.md" 2>&1 — ask: For you, not the run controller: read the 22 texts of the page linked in this message, each whole, with its English, its French and the words outside its units. Does any Dutch read unnaturally or outside the course's register, any translation say something the Dutch does not, or any word outside its units carry the wrong meaning? Answer « none », or each change as a unit and a sentence. — answer to: Rulings
```

### Task 14: The docs

Class: mechanical
Ticket: #{T-a2-release}
Promises: none
Why: once tasks 1 to 12 are merged, four docs say what is no longer true: budgets still named as pinned, a floor of 80 words everywhere, `open` and `texts` Splits that stop at unit 34, a learner pass with 16 screens and no word of `backup.js`, `release.js` or `LEARNER_PASS_URL`, a README that lists A2 as to come. This task corrects them, in the language of each doc, with no figure the run's rows can move.

**Files:**
- Modify: `TESTING.md`, `CLAUDE.md`, `README.md`, `tools/learner-pass/README.md`
- Only if Step 3 moves the suite's length: `test/hooks.js` and, under `docs/agents/plan-runs/`, `run-controller.md`, `task-controller.md` and `verifier.md` (with `one-session.md` and `.github/workflows/test.yml` above the lengths Step 3 gives).
- Not `GLOSSARY.md`, `ATTRIBUTION.md`, anything else of `docs/agents/` (no other line is wrong after the run), any decided plan, or issue #12.
- Not corrected twice: the `fanout.js` row's `1500 s` and `run-notes.md` (task 2), the learner-pass README's two rows and « A page already online » section (task 4).

**Interfaces:**
- Consumes: tasks 1 to 12 merged. Produces: docs true of the run's tree. Only `test/hooks.js` reads one of them (`CLAUDE.md`'s suite-length sentence, line 275); no suite reads the other three.

**Notes:**
- Each edit below is exact old text (found once in the file, in the run's tree at this task) and exact new text; `⏎` is a line break of the file. Apply them with a small script that refuses an old text found other than once. TESTING.md's rows are one long line each.
- Counts the rows can move are written as rules; the figures fixed by the course (56 units, 1934 items, 14 scenarios, 8 sheets, 51 rules, 132 phrases and 42 rules for the `open` cut, 18 sweep screens) were counted on the page.
- The `fanout.js` row is one long line that #197 also edited: a merge of `phase-5b` during the run conflicts there. Take `phase-5b`'s row and make task 2's edit and these again by their old text; the rehearsal did exactly that when #197 merged.
- This task runs no full suite itself. The verifier's `verify.sh` does, started by the task controller; its line `TOUTE LA SUITE EST PASSÉE` goes in this task's own ledger block, which is where gate 15 reads it. A docs-only commit still costs that one suite.
- Commit message: `docs: the docs say what plan 5b4 added: A2's explanations, open tasks and texts, the 100-word floor from unit 35, the budgets back at 0, backup.js, release.js and LEARNER_PASS_URL, and A2 delivered (#{T-a2-release})`, no trailer.
- **The proof** (copy of `origin/phase-5b` with patches 1, 2, 3, 4, 6, 8 applied cleanly): every old text found once; `node test/hooks.js .` ends `ALL CHECKS PASSED`. The replay then ran it on the full chain: `content.js` 29180, `CONTENU CONFORME`. Not proved: the suite's length with the run's rows.

- [ ] **Step 1: Find any hit left.** Search the four docs and `docs/agents/` for the budgets' names, `34 unités`, `80 à`, `480`, `seize écrans`, `1158`: each is an edit below or a history sentence left as it is; any other is fixed here and named in the commit body.
- [ ] **Step 2: Apply the edits.** Then `git diff --stat`: four files. `node test/hooks.js .` ends `ALL CHECKS PASSED`; `node test/content.js .` ends `CONTENU CONFORME` (it does not read these docs: it shows nothing else moved).
- [ ] **Step 3: The suite's length.** The notes `suite length task <N>: <s> s, alone` (or `…, beside <what>`) are the task controller's, taken after the verify of tasks 6, 8, 10 and 12 on this desktop. `grep "suite length task" "<WS>/progress.md"` prints them. The longest of those marked `alone`, in seconds divided by 60 and rounded up, is `L`; a note marked `beside` is not read. With none marked `alone`, nothing moves, and the task's report says that the length was not measured. CI's figure (« about ninety on CI ») is not measured by the run: it stays unless the maintainer gives a new one. If `L` is 104 or less, nothing moves and `CLAUDE.md`'s sentence stays. If `L` is above 104 (the rehearsal's was 105), these places move together and no other: `LONGEST_SUITE_MIN` in `test/hooks.js` (and its comment, lines 256-258); `runs on for up to <L> minutes` in `docs/agents/plan-runs/run-controller.md`; `background suite for up to <L> minutes` in `task-controller.md` (the number starts the second line of the sentence); `a suite of up to <L>` in `verifier.md`; `After a cut-off, wait <W> minutes` in `run-controller.md` and the same `<W>` in `one-session.md`'s « (<W> minutes' wait », `W` at least `L` + 10 (120 now: it stays while `L` is 110 or less); `timeout-minutes` in `.github/workflows/test.yml`, at least `L` + 10 (150 now: it stays while `L` is 140 or less). `CLAUDE.md`'s sentence moves only if the desktop figure no longer rounds to « a hundred »: `test/hooks.js` line 275 accepts only the exact words `The suite takes about a hundred minutes on the maintainer's desktop and about ninety on CI.` (whitespace folded), so the new sentence and that pattern change together. Proof on a copy of the rehearsal's tip with its `L` of 105: `LONGEST_SUITE_MIN` alone prints one `FAIL: run-controller.md (104), task-controller.md (104) et verifier.md (104) donnent la plus longue suite mesurée, 105 min` and `1 CHECK(S) FAILED`; with the number moved in those three files too, `ALL CHECKS PASSED`, both waits unmoved. And with an invented `L` of 112: `LONGEST_SUITE_MIN` alone prints `FAIL: run-controller.md garde dix minutes de marge sur la plus longue suite mesurée`, `FAIL: run-controller.md (104), task-controller.md (104) et verifier.md (104) donnent la plus longue suite mesurée, 112 min` and `2 CHECK(S) FAILED`; with the other places moved (`W` 125) it prints `cut-off wait    125 min (run-controller.md), 125 min (one-session.md)`, `node            26.15.1, limit 150 min` and `ALL CHECKS PASSED`.
- [ ] **Step 4: Commit.** `git add CLAUDE.md README.md TESTING.md tools/learner-pass/README.md` (and the files Step 3 names, if it moved a place). `git show --stat HEAD` lists those files, no `index.html`.

Done when: every old text below was found once and replaced; `node test/hooks.js .` ends `ALL CHECKS PASSED`; `node test/content.js .` ends `CONTENU CONFORME`; none of `quatre budgets`, `seize écrans`, `34 unités en 17 lots` is left in `TESTING.md`; the commit holds the files of Step 4, no trailer.

**The edits** (exact old text, exact new text):

**TESTING.md, budgets named by the content row.**
old: `que les quatre budgets d'un plan (`UNEXPLAINED_BUDGET`, `TEXTLESS_BUDGET`, `AHEAD_BUDGET`, `DECOY_BUDGET`) valent le compte qu'ils épinglent dans les deux sens,`
new: `que les deux budgets qui restent (`AHEAD_BUDGET`, `HOLLOW_BUDGET`) valent le compte qu'ils épinglent dans les deux sens, que les leurres, les explications et les textes n'aient plus de budget : aucun item ni aucune unité n'en manque (la forme stricte de `main`),`

**TESTING.md, the texts floor.**
old: `de 40 à 150 mots dans les unités 1 à 6 et de 80 à 150 après,`
new: `de 40 à 150 mots dans les unités 1 à 6, de 80 à 150 dans les unités 7 à 34 et de 100 à 150 dès l'unité 35 (`floor` de `test/lib/texts.js`, que le Check du genre `texts` lit aussi, D50),`

**TESTING.md, the open Split on the whole course.**
old: `(sur une copie où les 66 phrases des unités 13 à 34 et les 13 règles de `grammar.a1c.js` n'en ont pas : quatre lots de six unités entières au plus, puis un lot `rules`, chaque règle`
new: `(sur une copie où les 132 phrases des unités 13 à 56 et les 42 règles de `grammar.a1c.js` et de `grammar.a2.js` n'en ont pas : quatre lots de six unités entières au plus pour A1, jusqu'à l'unité 34, onze lots de deux unités entières pour A2, de 35-36 à 55-56, les phrases et les règles d'une unité ensemble, puis un lot `rules` des règles de A1, chaque règle`

**TESTING.md, the open Check refuses a straight apostrophe.**
old: `(chaque chaîne lue seule), un mot de l'exemple d'une autre ligne`
new: `(chaque chaîne lue seule), une apostrophe droite dans un `ask` ou un `what`, un mot de l'exemple d'une autre ligne`

**TESTING.md, the watchdog number.**
old: `(1500 s ; `FANOUT_LIMIT=<s>` la change), passée laquelle`
new: `(1500 s ; `FANOUT_LIMIT=<s>` la change ; aucun test n'échoue sur l'ancien nombre, les durées mesurées du plan 5b4 le fixent), passée laquelle`

**TESTING.md, the texts kind cuts the whole course.**
old: `ses 34 unités en 17 lots de deux,`
new: `ses 56 unités en 28 lots de deux,`

**TESTING.md, the guard on a new word.**
old: `le Check des genres `grammar` et `scenarios` sur une⏎ligne avant Merge.`
new: `le Check de chaque genre qui ajoute du néerlandais au cours sur une⏎ligne avant Merge (`tools/content/lib/bare.js` ; `words` et `words-a2` n'y lisent que 6d.4, pour un lieu libre).`

**TESTING.md, who strips the numbers.**
old: `des mots qu'ajoutent `dutchWords` et les deux genres. Et`
new: `des mots qu'ajoutent `dutchWords` et ces genres. Et`

**TESTING.md, the learner-pass tools row.**
old: `ouverte ou non, sans nommer de règle. |`
new: `ouverte ou non, sans nommer de règle ; `LEARNER_PASS_URL` joue une page en ligne, sans en-tête ni secret, et refuse une adresse qui porte un identifiant ou un jeton, `backup.js` écrit la sauvegarde d'un cours : les unités 1 à 45 vues, aucune due, rien de 46 à 56, et refuse une sortie dans un dépôt, `release.js` joue la première séance sur elle et lit trois textes d'A2 (leurs fins, `BACKUP WRITTEN` et `THE RELEASE CHECK PLAYS THROUGH`, sont dans le README de `tools/learner-pass/`). |`

**TESTING.md, the learner-pass paragraph.**
old: `puis chaque bouton de seize écrans. Elle a besoin de`
new: `puis chaque bouton de dix-huit écrans. Elle a besoin de`

**TESTING.md, the learner-pass paragraph, the page online.**
old: `ni dans la CI. On la⏎lance avant`
new: `ni dans la CI. Avec `LEARNER_PASS_URL`⏎elle joue une page déjà en ligne au lieu du dossier, sans en-tête ni secret ; `release.js` joue⏎sur elle le contrôle de la sortie, avec la sauvegarde que `backup.js` écrit hors de tout dépôt.⏎On la⏎lance avant`

**TESTING.md, the budgets paragraph.**
old: `Les leurres n'en ont plus qu'un le temps d'un plan : `content.js` exige que chaque item de « Comment le dit-on ici ? » ait ses leurres, mais le Merge flemish du plan 5b3 a doté de leur forme flamande 29 items qui n'en ont pas encore, et `DECOY_BUDGET` les compte, épinglé dans les deux sens, jusqu'au Merge explanations-be du plan 5b4, qui écrit leurs leurres (D52). Les explications et les textes n'en ont un que le temps d'un plan : `content.js` exige l'explication de chaque item en français et en anglais et son texte de chaque unité, mais le Merge qui enseigne les mots d'A2 les laisse dus jusqu'au Merge de leurs explications (`UNEXPLAINED_BUDGET`, 637 au Merge des mots, 0 après, puis 5 de plus par unité fusionnée dont les phrases n'ont pas de note : 110 aux 22 unités d'A2 du plan 5b3, la ligne `explications <k> / <i> (budget <k>)` de `content.js` dit le compte) et jusqu'à celui des textes du plan 5b4 (`TEXTLESS_BUDGET`, 22 unités). Ces trois-là et `AHEAD_BUDGET` sont épinglés dans les deux sens ; `AHEAD_BUDGET` reste à 170 pendant les Merges du plan 5b3 (une hausse serait une faute, D52).`
new: `Les leurres, les explications et les textes n'ont plus de budget : `content.js` exige que chaque item de « Comment le dit-on ici ? » ait ses leurres, que chaque item ait son explication en français et en anglais et que chaque unité ait son texte, sans en manquer un (0, la forme stricte de `main`), depuis les Merges explanations-be, explanations et texts du plan 5b4 (D52, D55) ; un compte au-dessus de 0 est une faute, jamais un budget à relever. `AHEAD_BUDGET` reste à 170, et `HOLLOW_BUDGET` à 3 (une hausse serait une faute, D52).`

**TESTING.md, the maintainer-read list.**
old: `les 13 tâches de⏎règle du genre `open` et chaque`
new: `les 42 tâches de⏎règle du genre `open` (celles de A1 et de A2) et chaque`

**TESTING.md, Encore ouvert.**
old: `, mais ni tâches libres, ni texte, ni leurres écrits avant le plan 5b4 (Merges open, texts et explanations-be) ;`
new: `, leurs tâches libres (trois phrases par unité et chacune des 29 règles, Merge open du plan 5b4), leur texte de *Lezen* (Merge texts du plan 5b4), leurs leurres (Merge explanations-be du plan 5b4) et la note de chacune de leurs phrases (Merge explanations du plan 5b4) ;`

**CLAUDE.md, open.js and texts.js cover A2.**
old: `its first listing writes it, tokens unfilled, except `open.js`: the tasks of the grammar rules,⏎  keyed by rule id (`g-v2`), which the app reads as `NL.content.openTasks`; and `texts.js`: the⏎  texts of *Lezen*, one per unit, keyed by unit id (`overleven`), which the app reads as⏎  `NL.content.unitTexts`.`
new: `its first listing writes it, tokens unfilled, except `open.js`: the tasks of the grammar rules,⏎  A1's and A2's, keyed by rule id (`g-v2`), which the app reads as `NL.content.openTasks`; and `texts.js`:⏎  the texts of *Lezen*, one per unit, A1's and A2's, keyed by unit id (`overleven`), which the app reads as⏎  `NL.content.unitTexts`, at least 100 words from unit 35, 80 from unit 7, 40 before (`test/lib/texts.js`).`

**CLAUDE.md, the learner pass.**
old: `the suite cannot see.⏎`
new: `the suite cannot see. The learner pass (`tools/learner-pass/`) is not in that list: it plays the⏎built folder in a real browser, or, with `LEARNER_PASS_URL`, a page already online.⏎`

**README.md, Livré.**
old: `(34 unités, 1158⏎éléments, 10 scénarios, 8 antisèches, 22 règles)`
new: `(56 unités, 1934⏎éléments, 14 scénarios, 8 antisèches, 51 règles)`

**README.md, Parcours.**
old: `Trente-quatre unités A1 : les douze premières avec leurs explications de grammaire, les vingt-deux suivantes avec leurs mots d'abord.`
new: `Cinquante-six unités, d'A1 à A2, chacune avec ses mots, et la plupart avec une règle de grammaire.`

**README.md, Parler.** The screen lists every conversation of `NL.content.scenarios` (`src/ui/scenario.js`), 14 of them.
old: `Six jeux de rôle.`
new: `Quatorze jeux de rôle.`

**README.md, À venir.**
old: `**À venir** : les unités 13 à 34 ont tout ce qu'ont les douze premières : leurs mots,⏎leurs règles de grammaire, leurs conversations, leurs phrases et leurs exemples,⏎leurs formes flamandes, leurs explications et leurs tâches ouvertes (phase 4).⏎L'écran *Lezen*, un texte par unité (phase 5a). La suite, dans l'ordre : A2, puis⏎les *Missions* et l'écoute longue, puis B1 → B2.`
new: `**À venir** : A2 est livré : les unités 35 à 56 ont tout ce qu'ont les trente-quatre premières, leurs⏎mots, leurs règles de grammaire, leurs conversations, leurs phrases et leurs exemples,⏎leurs formes flamandes, leurs explications, leurs tâches ouvertes et leur texte de *Lezen*⏎(phases 5a et 5b). La suite, dans l'ordre : les *Missions* et l'écoute longue, puis B1 → B2.`

**tools/learner-pass/README.md, sweep screens.**
old: `every tappable thing on 16 screens:`
new: `every tappable thing on 18 screens:`

### Task 15: GATE: the learner pass in Edge, the reading page, the budgets, and the release

Class: gate
Ticket: #{T-a2-release}
Promises: none. It leaves: nothing; the merge into `main` is the maintainer's after their check on the phone.
After: 13, 14, closing review (Opus).

Why: the run's last gate, and the only one that opens pull requests. D52 and D55 put the three owed budgets back to 0 before the release; D54 makes the check a backup of units 1 to 45 pasted on a private tab; D75 opens the preview by a Deployment Protection Exception and nothing else; D72 has the run controller judge the closing sections. No `gh pr create` runs before the maintainer's yes. The run may push `phase-5b4` (`git push origin HEAD:phase-5b4`, the header's Set-up allows it), never pushes to `phase-5b` or `main`, and never merges.

Show: write the script below to `<WS>/tmp/gate-15.sh`, with `<WS>` replaced by the workspace's real path (the one line `WS=…`), run it from the run's worktree in the background, and read `<WS>/tmp/gate-15.md` when it ends. `<WS>/tmp/release-pr.md` (the PR body: what the phase added in counts, never percentages, no attribution line; its last lines are `Closes #{T-a2-release}` and `Closes #179`; #193 is done in part and stays open) is written first by a plain Sonnet subagent. `$TMP` is a new folder under the system temp folder for each run, outside every repository (`backup.js` refuses otherwise); the script prints it (`TMP=…`) and spells no home folder. The release steps of Then use that same folder: set `TMP` to the path the show printed.

```
WS="<WS>"
TMP="$(mktemp -d "${TMPDIR:-/tmp}/vlaams-gate-15.XXXXXX")"; echo "TMP=$TMP"
export LEARNER_PASS_CHANNEL=msedge
git fetch -q origin phase-5b phase-5b4
echo "## build"
sh build.sh 2>&1 | tail -1
git status --short -- index.html artifact.html
echo "## days"; node tools/learner-pass/days.js . 2>&1 | tail -4
echo "## corners"; node tools/learner-pass/corners.js . 2>&1 | tail -4
echo "## sweep"; node tools/learner-pass/sweep.js . 2>&1 | tail -4
echo "## rules"; node tools/learner-pass/rules.js . 2>&1 | tail -4
echo "## release"
node tools/learner-pass/backup.js . "$TMP/preview-backup.json" 2>&1 | tail -2
node tools/learner-pass/release.js . "$TMP/preview-backup.json" 2>&1 | tail -6
echo "## reading"
node tools/content/reading.js . "$WS" > "$TMP/reading.txt" 2>&1; echo "exit $?"
grep -E '^## |^[0-9]+ rows|^fail ' "$TMP/reading.txt"
echo "fail lines: $(grep -c '^fail ' "$TMP/reading.txt")"
echo "## budgets"
node test/content.js . 2>&1 | grep -E "^CONTENU |^  (exercices|explications|séquence|sans leurres|sourcées|phrases|textes) |contrôles|FAIL|CRASH"
echo "## suite"
awk '/^### /{b=$0} /TOUTE LA SUITE EST PASSÉE/{l=b" | "NR": "$0} END{print (l?l:"NOT IN THE LEDGER")}' "$WS/progress.md"; git log -1 --oneline
echo "## refs"
git rev-parse HEAD origin/phase-5b4 origin/phase-5b
git merge-base --is-ancestor origin/phase-5b HEAD && echo "phase-5b is in HEAD" || echo "PHASE-5B MOVED: HEAD does not hold origin/phase-5b"
test "$(git rev-parse HEAD)" = "$(git rev-parse origin/phase-5b4)" && echo "HEAD is phase-5b4" || echo "NOT PUSHED: HEAD is not origin/phase-5b4"
git status --short
echo "## commits"; git log --oneline origin/phase-5b..HEAD
echo "## outside the content"
git diff --stat=100 origin/phase-5b...HEAD -- . ':!src/content' ':!test/data' ':!docs/attribution' ':!index.html' ':!artifact.html'
echo "## stored"
git diff origin/phase-5b...HEAD -- src ':!src/content' | grep -E '^\+' | grep -E 'localStorage|indexedDB|vlaams/|setMeta|\.from\(|resetAt|ENGINE_EPOCH|NL\.state|NL\.srs' && echo "STORED CODE TOUCHED" || echo none
echo "## body"; cat "$WS/tmp/release-pr.md"
```

What each section must print, read as printed:
- `## build`: `built (local only) index.html (…), artifact.html (…)`, then nothing (the committed outputs are current).
- `## days`: `THE STUDY DAYS PLAY THROUGH`. `## corners`: `LISTENING, CONVERSATION AND CHALLENGE PLAY THROUGH`. `## sweep`: `EVERY TAP DOES SOMETHING`. `## rules`: `EVERY RULE SHEET OPENS`. `## release`: `BACKUP WRITTEN: <n> items of units 1 to 45, none of units 46 to 56, no personal data` (read the count, never pin it) and `THE RELEASE CHECK PLAYS THROUGH`.
- `## reading`: `exit 0`, the four kinds in this order, `explanations`, `explanations-be`, `open`, `texts`, each with its `<n> rows: <n> taken, 0 dropped.` line, and `fail lines: 0`. A kind missing from the output is a fault.
- `## budgets`: once tasks 6, 8 and 12 are in, `sans leurres` and `explications` end `(exigé : 0)` as on `main`, `textes` reads `56 / 56 unités`; a line still ending `(budget N)` for one of these three is a fault. `séquence` still ends `(budget 170)` and the `exercices` line still says `3 échelon(s) de secours` (`HOLLOW_BUDGET` 3). The last line ends `CONTENU CONFORME`; no `FAIL`, no `CRASH`.
- `## suite`: the heading of the ledger's last block that holds `TOUTE LA SUITE EST PASSÉE`, with that line, then HEAD's commit. The block must be that of the task that made HEAD (task 14, or a later one: `closing`, a Merge asked at gate 13, a gate fix); it is read there, not rerun. On another block, or `NOT IN THE LEDGER`, read that task's own block: a `verifier: pass` on HEAD's commit written in other words is no fault, anything else is one.
- `## refs`: three hashes, `phase-5b is in HEAD`, `HEAD is phase-5b4`, nothing from `git status --short`. `## commits`: the run's commits. `## outside the content`: only `tools/`, `test/`, `docs/` and the like, no `src/` outside `src/content`. `## stored`: `none`; `STORED CODE TOUCHED` is a fault (D37, ADR 0006). `## body`: the PR body.

Ask (the maintainer's, not the run controller's): « Open the run's PR, `phase-5b4` into `phase-5b`, and, once you have merged it, the release PR, `phase-5b` into `main`? » Answer to: Rulings.

Notes:
- The run controller reads `## budgets`, `## stored`, `## outside the content`, `## commits` and `## refs` first; a fault goes through the fix loop and the script runs again. A fix to `src/` after the show means the show runs again into `<WS>/tmp/gate-15-closing.md` before the question; the maintainer gets a link to each show on the run's private page, never a path.
- Time: `release.js` alone about 6 minutes in Edge, `days.js` about 2, `test/content.js` under a minute, the whole script well under an hour. Output unchanged for 15 minutes is a stalled browser: kill it, run that section again, note it in the ledger.
- Never delegated: the gate stays `in progress` until `gh pr create` prints the first link.
- The three budgets are at 0 when `## budgets` says so and `origin/phase-5b` holds the run's tip (Then, 2). That is the proof the release PR waits for.
- Counts are read off the run; only the demands (0, 170, 3) are fixed.
- No attribution in either PR body or any commit. Never copy a credential into a file or a message; write [credential] if one is ever needed.
- **The proof.** The whole script ran once on a copy of the base with the patches of tasks 1 to 4, against a local bare repository standing in for `origin`, a stand-in ledger and a stand-in PR body, one browser at a time, exit 0 in 1226 s. `## build` `built (local only) …`; `## days` `THE STUDY DAYS PLAY THROUGH`; `## corners` `LISTENING, CONVERSATION AND CHALLENGE PLAY THROUGH`; `## sweep` `EVERY TAP DOES SOMETHING`; `## rules` `EVERY RULE SHEET OPENS`; `## release` `1 PROBLEM(S)`, the expected `only 0 open A2 text(s) of units 35 to 45, 3 wanted` (with three stand-in texts on a sync-on copy, `THE RELEASE CHECK PLAYS THROUGH`); `## reading` `exit 0`, the four kinds, `fail lines: 0`; `## budgets` the pre-run figures (`sans leurres … (budget 29)`, `explications 110 / 1934 … (budget 110)`, `séquence 170 / 2466 … (budget 170)`, `textes 34 / 56 unités`) and `28415 contrôles, CONTENU CONFORME`, so the three demands are the run's to see at 0; `## refs` `phase-5b is in HEAD`, `HEAD is phase-5b4`; `## stored` `none`. A PROBLEM in `## sweep` or `## release` is a real one and goes through the fix loop: the two passes' earlier flakes were faults of the passes (task 4, Step 8b), fixed.

Then:
- No: nothing is opened; the answer goes to Rulings and the run waits.
- Yes, in this order:
  1. `git push origin HEAD:phase-5b4`; `gh pr create --base phase-5b --head phase-5b4 --title "Phase 5b4: A2's explanations, open tasks and texts (#12)" --body-file <WS>/tmp/release-pr.md` (ready, not draft). Push its link. The merge is the maintainer's.
  2. On their word that it is merged: `gh pr view` says `MERGED`; `git fetch origin phase-5b`; `git merge-base --is-ancestor HEAD origin/phase-5b`; `git diff --stat HEAD origin/phase-5b` is empty. That, with `## budgets` at 0, lets the release PR open.
  3. `gh pr create --base main --head phase-5b --title "Phase 5b: A2, units 35 to 56 (#12)" --body-file <WS>/tmp/release-pr.md`. Push its link with the exception steps (the run finds the domain first and writes it in the push: the `phase-5b` branch's own, `<project>-git-phase-5b-<team>.vercel.app`, which is the Preview link of Vercel's comment, `gh pr view <n> --comments`; never a deployment's own URL. `<preview URL>` below is `https://<that domain>/`. No comment after 10 minutes: the push asks the maintainer to open the PR's Vercel link and send the domain back): 1. https://vercel.com/dashboard, select the project. 2. In the sidebar, **Deployment Protection**. 3. In **Deployment Protection Exceptions**, **Add Domain**. 4. In the **Unprotect Domain** modal enter <the domain, written out>, **Continue**. 5. Enter it again in the first box, type `unprotect my domain` in the second, **Confirm**. Say in the push that every existing and future deployment of that domain becomes public until it is removed. No secret, no header (D75).
  4. The run knows the exception is in when `curl -s -o /dev/null -w '%{http_code}' <preview URL>` prints `200` (a redirect to vercel.com or a 401 means not yet); it tries once a minute and pushes again after 30 minutes.
  5. Backup from the release's tip (the PR's tip can differ from the run's): `node tools/learner-pass/backup.js . "$TMP/release-backup.json"`. A Sonnet subagent that did not make it checks it: units 1 to 45 met, none due, nothing of 46 to 56, `learnerName`, `town`, `company` empty, `custom` and `log` empty, no `displayLang`.
  6. With `LEARNER_PASS_URL=<preview URL>` and `LEARNER_PASS_CHANNEL=msedge`: `days.js`, `corners.js`, `sweep.js`, `rules.js`, then `release.js` with that backup, each ending on its closing line. One that does not is confirmed by hand (D72). A confirmed fault is fixed on `phase-5b4`, with its suite; a second PR into `phase-5b` goes to the maintainer; once it is merged, 5 and 6 are done again. 7 and 8 wait until then.
  7. The run controller publishes the backup on a private page with a copy button (never committed, never in the repository), and `$TMP/reading.txt`, whole, on a second private page.
  8. Last push: the backup page's link, the reading page's link (every ruled row to read whole, D15, D71), D54's phone steps (a private tab, « Continuer sans compte », paste the backup, one session of unit 46's new items, three A2 texts from 35 to 45), and the exception's removal after the merge into `main`: **Deployment Protection**, **Unprotected Domains**, the domain's row, its menu, **Remove**; in **Reprotect Domain** enter the domain, type `reprotect my domain`, **Confirm**. The gate is `done`; the run measures, writes its final report and ends. The merge into `main` is the maintainer's.
- A fault found on the phone becomes a follow-up task (D69, brief on Sonnet), in this session if it is still open, else in a new sitting, its commits on `phase-5b4` and a second PR into `phase-5b`.

- [ ] **Step 1: Write `<WS>/tmp/gate-15.sh`** from the block above and run it in the background into `<WS>/tmp/gate-15.md`.
- [ ] **Step 2: Read the closing sections first**, then the rest; a fault goes through the fix loop and Step 1 runs again.
- [ ] **Step 3: Ask the question above and do the branch of Then that matches.**

Done when: every closing line above is read as printed, the answer is in Rulings, the PRs it asked for are open with their links pushed, and the last push is sent.

The run file's line for this gate, the same word for word in the header:

```
Gate: task 15 — after 13, 14, closing review — show: sh <WS>/tmp/gate-15.sh > <WS>/tmp/gate-15.md 2>&1 — ask: Open the run's PR, phase-5b4 into phase-5b, and, once you have merged it, the release PR, phase-5b into main? — answer to: Rulings
```
