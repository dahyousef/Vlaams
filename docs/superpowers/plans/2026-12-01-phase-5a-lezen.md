# Phase 5a — Lezen, a text for each unit — Implementation Plan

> **For agentic workers:** this plan runs with `docs/agents/plan-runs/run-controller.md`, Mode: one session
> (`one-session.md`). A run controller hands one code-lane task at a time to a task controller, runs the drafting
> lane's fan-out task beside it, and runs gates 7 and 8; do not use a skill's controller loop. Implementers read
> `docs/agents/plan-runs/run-notes.md` before their brief; where the notes and a command here differ, the notes win.
> The maintainer's decisions are D34–D41 (`docs/superpowers/plans/2026-12-01-phase-5-design-sitting.md`).
> Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a reading screen, *Lezen*: one short text for each of the 34 units, written for the course through the
kit and read with every word's meaning a tap away (D34, D38). A text uses only the words of its unit and the units
before it, except at most five, each glossed (D35). It opens once the frontier has passed its unit (D36). Reading
stays outside the scheduler: it grades nothing, moves no rung, spends none of the day's budget and stores nothing
(D37). The maintainer reads every text whole before the release (gate 7, D15, D34) and answers the release (gate 8);
the learner then reads three texts on the phone (D41).

**Architecture:** the texts are the kit's eighth Merge-written table, `src/content/texts.js`, keyed by unit id and
listed in `build.sh`'s `SRC` before `src/content/index.js`, which reads it as `NL.content.unitTexts` and exposes
`NL.content.texts()` (the texts in course order, their tokens filled, each sentence cut into words and what lies
between them) and `NL.content.textOpen(uid)` (D36, read from `frontier()` and `unitComplete()`, no new state). Each
word of a sentence names the item it is (`overleven:w0`), carries its own gloss `{ fr, en }`, or is `null` for a
name, a number or a token: the screen never guesses an inflected form (D35). The rules of a text are written once, in
`test/lib/texts.js`: `test/content.js` holds every text of the table to them, and the new kind `texts`
(`tools/content/kinds/texts.js`) holds every drafted row to them before Merge. The screen is `src/ui/lezen.js`, route
`lezen` under « Meer » (D38). Task 1 lands the table empty, the guards and the build list; task 2 the kind and its
reading page; task 3 the screen; tasks 4 and 5 draft and merge the 34 texts; task 6 the docs; gates 7 and 8 are the
maintainer's. Nothing in `src/core/srs.js`, `src/core/state.js`, `src/core/sync.js` or a stored record changes.

**Tech Stack:**
- Plain browser JavaScript, concatenated by `build.sh`; no bundler, no runtime dependency.
- Node test suites in a `vm` sandbox (`test/lib/browser.js`), the tools' suites in `test/tools/`.
- The content kit, `tools/content/`: Split, Check, Merge over one module per kind. This plan reads no external data
  (no Tatoeba, no Wiktionary file): Check spells each word through `test/lib/spelling.js` and `test/data/`.
- The learner pass, `tools/learner-pass/`, through `playwright-core`, in Edge on this desktop
  (`LEARNER_PASS_CHANNEL=msedge`).
- `gh` for the release pull request.

**Spec:**
- GitHub issue #12, « New vocabulary every day, English by default, and content to B1 », as amended on 1 December
  2026 (the design sitting's « The amendment to #12 »): « A reading screen » (Solution), user stories 59–62,
  « Reading » and « Content strategy » (Implementation Decisions), the fourth learner check (Testing Decisions), and
  « Reading that feeds the scheduler » (Out of Scope).
- The maintainer's decisions D34–D41, stated below.
- ADR 0002 (counts, never percentages), ADR 0003, ADR 0005 (offline, no server); `GLOSSARY.md`. ADR 0006: no task
  touches a reset, `base`, `ENGINE_EPOCH` or sync.
- Every task carries #12: no sub-issue was filed (« Left out »).

## The maintainer's decisions

D34–D40 were each answered « Yes » on 1 December 2026; D41 was approved with the design file. The answers are
quoted from `docs/superpowers/plans/2026-12-01-phase-5-design-sitting.md`; the last column is this plan's tasks.

| D | Answer | Task |
|---|---|---|
| D34 | *Lezen* is **one text per unit**, 34 at launch, **written for the course** through the kit, in a new kind `texts` (the name `reading` is already taken by `tools/content/lib/reading.js`). Each text is at most 150 words; units 1 to 6 may go as short as 40. It is written in the course's own register: where the course teaches a Flemish form, the text uses it. Each sentence carries its translation in English and French, written together. A drafter writes a row and two readers check it (Reader model opus), as for explanations. The maintainer reads every text whole (D15: sentences written for the course are read whole). This is the one exception to #12's « source, then skip, and generate last »: no native-written text stays inside a 34-unit vocabulary, and grading is what a reading text is for. #12 is amended to say so. | 1, 2, 4, 5, 7 |
| D35 | **Every word of the text of unit *n* is an item of units 1 to *n*, except at most five per text.** Each of those five is glossed: by the course item if a later unit teaches it, otherwise by an English and a French gloss carried in the text. Names, numbers and the tokens `{naam}`, `{stad}` and `{bedrijf}` are not counted. Each token of a text names the item it is, or its own gloss, so the screen never guesses an inflected form. `test/content.js` holds the rule for every text, with no budget. | 1, 2 |
| D36 | **The text of unit *n* opens once the frontier has passed unit *n***: unit *n*'s gate is met and unit *n*+1 is open, so about three quarters of its items have been met. The text of unit 34, which has no unit after it, opens once unit 34's own gate is met. Both are read from `frontier()` and the gate already in `src/content/index.js`, with no new state. | 1, 3 |
| D37 | **Reading stays outside the SRS.** It grades nothing, moves no rung, spends none of the day's budget, writes no record and syncs nothing. The glossed words are not items. Tiers stay unpopulated (#12, « Tiers stay unpopulated »). No task of phase 5a is `engine`. | all |
| D38 | **The screen.** A route `lezen`, reached from « Meer » (`UNDER_MEER`). The tab bar keeps its five tabs. It lists the 34 texts by unit: an open text can be read, and a locked one says which unit opens it. Inside a text, every word can be tapped for its gloss in the display language (`NL.gloss` for a course item, the text's own gloss otherwise). Each sentence has its translation behind a tap, in the display language (`NL.lang`), and a read-aloud button that uses the existing synthesised speech (`NL.speech`). On a device with no Dutch voice the button is absent. The only count is **« N texts open »**: a count, never a percentage (ADR 0002). No comprehension questions and no « read » mark. It works offline with no server (ADR 0005). Every string lives in `src/core/fr.js` and `src/core/en.js` under the same key (`test/lang.js`). | 3 |
| D39 | **Missions, long-form listening and recorded audio stay deferred**, past the A2 content. README's « À venir » becomes: *Lezen*; then A2; then *Missions* and long-form listening; then B1 → B2. | 6 |
| D40 | **A2 is phase 5b**, designed in its own sitting once *Lezen* is deployed and the learner has checked it. It goes through the kit as phase 4 did for A1: themed units after 34, each with its words, rules, phrases, examples, Flemish forms, explanations and open tasks, **and one text through the `texts` kind**. | — |
| D41 | **Phase 5a is one plan, run as one session with its drafting lane** (`one-session.md`, D16), about ten tasks. Its run controller rules on the maintainer's behalf, except at its gates. It ends as phase 4 did: a release PR to `main` that the maintainer merges, then the learner's check, **reading three texts from different units on the phone and judging whether the Dutch and both translations read naturally**. #12's list of learner checks gains that line. | 7, 8 |

## How far to trust this plan

**What was proved.** Every code block of tasks 1, 2, 3 and 6 was applied, from this text, to a fresh clone of
`4064687` with `texts.js` empty, each task's failing step run and its lines measured before the code, then each
suite named in the task run alone and measured. Task 5 was replayed on that chain with one hand row standing in for
task 4's 34 (unit 1's text, written from a named Split, checked and reviewed `keep`): Merge, build, `test/content.js`,
`test/lang.js`, `test/smoke.js`, `test/screens.js`, `test/tools/fanout.js` and the sweep. Gate 7's Show ran whole on
that replay, gate 8's Show on the same chain with its refs set by hand. The whole suite, `sh test/run-all.sh`, ran
once on the replay's last commit (task 6): exit 0 in 37 minutes, last line `TOUTE LA SUITE EST PASSÉE`.

**What was not.**
- **The 34 texts.** No drafter or reader ran: the hand row proves the format, Check, Merge and the page, not whether
  a drafter on `sonnet` writes 34 texts that pass Check in a few rounds, nor how often the readers dispute. The
  34-row lines of task 5 are arithmetic from the one-row measure.
- **Edge.** The learner pass ran in Playwright's own Chromium on Linux, not in Edge on the maintainer's desktop:
  the `msedge` channel and the Windows paths (`$env:`, `.claude\worktrees`) were not run.
- **The `vm` suites tap through `B.tap`, the sweep in a desktop browser dressed as an iPhone.** A real tap on a
  phone, the speech button with a real Flemish voice, and the screen's reading comfort on a small screen are the
  learner's check (D41).
- **Gate 8's `gh pr create`** was not run (it opens a pull request); the body was not rendered on GitHub.

**Known limits, written into the tasks.**
- No script reads a text's translations for Dutch left bare: `test/lang.js`'s guard 6d reads only the fields it
  lists, and a text's sentences sit under a unit id (task 5's Why). The readers and gate 7 do.
- Check accepts `null` on any capital word inside a sentence that no unit up to the text's teaches, and an own gloss
  on a word only a phrase writes: the readers look for both (task 4's Format).
- The sweep's history does not open unit 1's text on the day it plays, so with real texts `lezen-text` may still
  tap the list, not a text. `test/screens.js`'s LEZEN block taps an open text (a word, a translation) in both
  languages; the sweep proves the list and that no tap is dead.
- Check sees that a word names an item, never that it names the right one: the readers (task 4's Reader focus) and
  the maintainer (gate 7) do.

**What the checkers found, and what changed.** Two checker agents, neither of which wrote the briefs, read the plan against the code at
`4064687`; one re-ran task 3's `test/lang.js` and `test/smoke.js` and reproduced their lines. What they found, and
what changed:
- **Check let through things a reader should not have to catch.** A noun the course teaches with its article
  (`de buurvrouw`) could carry an own gloss, since the guard matched only items whose Dutch is the bare word; a
  default name (`Tom`) passed when it was glossed; a straight quote or an angle bracket passed in any language.
  `test/lib/texts.js` now maps an articled noun to its item and refuses all three, with a failing case each in
  `test/content.js` § 7 (four checks that fail on the old guard) and an accepted case naming a phrase. The hand row
  now names `thuis:w4` for `buurvrouw`, and every number of tasks 1, 5, 6 and the gates was measured again on a
  fresh replay (16766, 16768, 26481, the byte counts, the docs' stat).
- **Task 5 claimed `test/lang.js`'s guard 6d reads the texts.** It reads only `QUOTED_FIELDS` and `HTML_FIELDS`; the
  claim and a `quoted.js` change that leaned on it are gone, and the bare-Dutch gap is a known limit above, left to
  the readers and gate 7.
- **Wrong or stale lines in the briefs:** task 1's red output (the crash comes before any `FAIL` line); task 5's
  « +2 per text » (the second check is the « hoe lang » line scan); task 2's Split path (the kit reads the kind from
  the directory's name, so `<WS>/tmp/split/texts`); a `styles.css` line number; the batch size (about 142 KB, 71 KB
  a row); the reader's verdict word (`dispute: <reason>`, not `fix`); and Review Focus 3, which now names
  `frontier()`'s `reached` write.
- **Gates 7 and 8.** The dropped count is read from the Rulings (the Batches table has no dropped column); a row is
  fixed in the file `settle()` takes it from (`change.json`, `retry.json` or `draft.json`); code fixes go through one
  task controller; both Shows run from a one-line `sh` file; the closing review runs before gate 7, not after gate 8;
  the release body is written by a plain subagent, not a task controller.
- **Dismissed:** the column padding of the « textes » line (the file already mixes widths); filled tokens in a
  unit's Split rows (harmless now that a default name is refused whatever its entry); one citation asked for that
  the brief already gave.

## Set-up decisions

- **Branches.** This plan's own commit is on `claude/phase-5a-plan`, cut from `claude/phase-5-lezen-design` at
  `4064687` (the design sitting's commit, on `main` at `266ee83` with the design file alone added). The set-up
  creates the run's branch `phase-5a` from `claude/phase-5a-plan`'s tip, so that `Base:` is the plan's commit. The
  run works in the worktree `.claude\worktrees\phase-5a` of the clone at `%USERPROFILE%\Desktop\Projects\Vlaams`
  (`run-notes.md`) and pushes with `git push origin HEAD:phase-5a`. There is no integration branch: one plan makes
  phase 5a, so its release is the pull request from `phase-5a` into `main`, which gate 8 asks for. No other pull
  request is opened.
- **Mode: one session** (D16, D41): 8 tasks, one of them fan-out, two gates.
- **The run's sitting is launched with `run-controller.md`'s launch line at `Base:`,** `<branch>` = `phase-5a`, so
  that the run's own pushes are allowed from its first task.
- **Who rules (D41).** The run controller, on the maintainer's behalf, everywhere but the two gates: a row still
  disputed after its second reader, a code-lane fault, a fault of gate 7's scripts (gate 7's « Then »). **Gates 7
  and 8 are the maintainer's.** Gate 7 asks the maintainer to read every text whole (D15, D34); gate 8 asks for the
  release, which only the maintainer's yes opens and only the maintainer merges (CLAUDE.md, « Ask me first »). The
  run controller never answers either, and a « go on » given for the run is not that answer. Gate 7's and gate 8's
  run controller reads the gate's Notes and « Then » in the plan: an exception to run-controller.md's « Never read a
  diff, a report, a brief or source code ». Before gate 8's Show it dispatches one plain subagent (`sonnet`,
  description `task 8`) to write `<WS>/tmp/release-pr.md` from the template in task 8.
- **The closing review** (run-controller.md, « After the last task ») runs once tasks 1 to 6 are `done`, before gate
  7's Show, not after gate 8: its fixes must be in what the maintainer reads (task 7's Notes).
- **Tickets.** Every task carries #12; no sub-issue was filed (« Left out »).
- **External data.** None. The `texts` kind's Split and Check read the course and `test/data/` only.
- **The learner pass** needs its package (`npm ci --ignore-scripts` in `tools/learner-pass/`) and Edge, which this
  desktop has. Task 3 runs the sweep once, gate 7 every script.
- **The set-up writes D34–D41, and any answer given after the plan, as the ledger's first Rulings lines.**

## Global Constraints

Code:
- `const`, or `let` where it changes; never `var`; no optional chaining (`test/smoke.js`). Arrows for short helpers
  and callbacks, `function` declarations for longer named functions. Existing code is not converted.
- Comments and test messages match the file: French in `src/`'s comments and in `test/`'s French suites
  (`content.js`, `lang.js`, `smoke.js`, `fanout.js`), English in `test/screens.js`'s messages, in
  `src/content/index.js`'s comments and in `tools/content/`'s printed lines.
- Every fix leaves a test that fails on the old code. A refactor's check is the suite staying green.
- A new source file goes in `build.sh`'s `SRC` and in `test/smoke.js`'s file list when smoke loads its neighbours.
  This plan adds two: `src/content/texts.js` (task 1, both lists) and `src/ui/lezen.js` (task 3, `SRC` only, as
  every screen). No new test file: the guards go into existing suites, already in `test/run-all.sh`.

Interface text and stored data:
- Every string the screen shows lives in `src/core/fr.js` and `src/core/en.js` under the same key (task 3);
  `test/lang.js` fails on a missing key or a mixed screen. The French says « tu ».
- No storage key and no stored field is added, renamed or written (D37). The screen keeps what is unfolded in its
  own closure, never in `NL.state`.
- Item ids are positions (`<unit>:w<i>`, `<unit>:p<i>`), pinned in `test/data/ids.tsv`; a text names them and changes
  none.

Content and its tables:
- From task 1 on, `src/content/texts.js` is written by the `texts` kind's Merge: no hand edit, as for the seven
  tables and the four files a Merge writes whole. Task 1 creates it empty; that is the only hand edit it gets.
- A text's sentence carries `nl`, `fr`, `en` and `words`, nothing else. Its tokens stay unfilled in the table and are
  filled at load (`NL.content.texts()`), each word filled on its own. No default name (`Tom`, `Gent`, …): the tokens
  `{naam}`, `{stad}`, `{bedrijf}`.
- Every Dutch word is a form OpenTaal knows or `test/data/flemish.tsv` lists; the typographic apostrophe « ’ »
  everywhere.

Behaviour:
- `NL.srs.compose()` alone decides what a session contains; no task touches it, the scheduler, a reset or sync (D37).
- Progress is reported as counts, never percentages: the screen's only count is « N texts open » (D38).
- No audio asset: the read-aloud button is `NL.speech`, present only with a Flemish or Dutch voice.

The build:
- After changing anything under `src/` or `styles.css`, run `sh build.sh` and commit `index.html` and
  `artifact.html` with it.

Public repository:
- No personal data in a tracked file; the person is « the maintainer ».

## Review Focus

1. **A text that leaves its units.**
   - Condition: a word of unit *n*'s text that is an item of a later unit, or glossed, beyond five; a word glossed
     that an item teaches; a word left `null` that is neither a token, a number nor a name.
   - Expected: `test/lib/texts.js` refuses it, once for Check and once for `test/content.js`, with the reason that
     names the word and its item.
   - Test: task 1's fifteen broken texts (`test/content.js` § 7) and task 2's Check through `check.js`.
2. **A text open too early, or one that never opens.**
   - Condition: unit *n* complete and unit *n*+1 not yet open; the last unit, which has no unit after it.
   - Expected: unit *n*'s text opens exactly when `frontier()` passes *n*; the last when its own gate is met (D36).
   - Test: task 3's `test/screens.js` LEZEN block (locked, one open, all open).
3. **Reading that writes.**
   - Condition: a tap on a word, a translation or the speaker.
   - Expected: nothing reaches `NL.state` or the outbox from a tap; the unfolded state lives in `src/ui/lezen.js`
     alone (D37). Opening the screen reads `textOpen()`, which reads `frontier()`: `frontier()` writes the meta's
     `reached` when the frontier moves (`src/content/index.js:152-153`), as it does for `unitOpen()` and the home
     screen already; this plan adds no write of its own.
   - Test: review of task 3's diff (no `NL.state` or `NL.srs` call in `lezen.js`); gate 8's Show greps the diff.
4. **A token filled into the table, or a two-word name split.**
   - Condition: a learner named « Anne Marie »; a text reloaded after a name change.
   - Expected: the table keeps `{naam}`; `texts()` fills each word on its own and keeps one tappable word per entry.
   - Test: task 1 (§ 7, « Anne Marie »), task 2 (the app reads the merged text, token filled).
5. **A mixed language on the screen.**
   - Condition: a glossed word's French on the English screen; a translation in the other language.
   - Expected: the gloss and the translation follow `displayLang`; the texts' own prose is in `test/lib/prose.js`'s
     collections, so `test/lang.js`'s language checks read it as course prose. Its guard 6d does not (task 5's Why): a
     Dutch word left bare in a translation is the readers' and gate 7's.
   - Test: task 3's `test/screens.js` (fr, then en) and `test/lang.js` step 9, then again after Merge (task 5).

## Run order

```
1. The table, NL.content.texts() and textOpen(), and the guards — mechanical — #12 — waits none
2. The texts kind, its reading page and its kit tests — mechanical — #12 — waits 1
3. The Lezen screen — mechanical — #12 — waits 1
4. FAN texts — fan-out — #12 — waits 1, 2
5. Merge texts — mechanical — #12 — waits 4, 3
6. Docs: CLAUDE.md, GLOSSARY.md, README, TESTING.md, ATTRIBUTION.md — mechanical — #12 — waits 5
7. GATE: the 34 texts read whole, and the learner pass in Edge — gate — #12 — waits 3, 5, 6
8. GATE: the release, phase-5a into main — gate — #12 — waits 7
```

The code lane runs 1, 2, 3 in plan order, then holds at 5 until FAN texts is `done`. FAN texts starts once task 2 is
done, beside task 3. No task between its `Drafting after` and its merge edits what its Split reads: task 3 touches no
content, and no task writes a `meaning` (the kind's stamp). Merge 5 runs after task 3, so that its `test/lang.js`
and `test/screens.js` read the merged texts on the screen.

## How this plan keeps cost down

- **Check catches what the suite would:** the rules are one file, `test/lib/texts.js`, which Check and
  `test/content.js` both run; a bad row fails in its batch, where its drafter fixes it, not at Merge.
- **Real data before drafting** (D19): Split was run on the course of `4064687` with `texts.js` empty, on a
  throwaway copy: 34 rows in 17 batches. Task 2 measures it again into `<WS>/tmp` and writes the counts in the ledger.
- **Two units a batch** (call 1): 17 batches, not 34. A batch's fixed cost (a drafter, two readers, a task
  controller) is paid half as often; each row carries the whole course's vocabulary once (1136 lines, about 71 KB),
  so a batch's input is about 142 KB, and the drafter and both readers read it whole.
- **The reading gate after Merge** (call 2): the maintainer reads the merged texts on the page and in the app at once,
  and one gate does what two would; a change is a row edit, Check and Merge again, which the stamp allows.
- **Merge is scripted**: Merge, build, the named suites and the counts; no design in it.
- **The expected size**: 5 code-lane tasks (1, 2, 3, 5, 6), 1 fan-out of 17 batches and 34 rows, 2 gates. About 31M
  weighted, an estimate, not a measure: 5 code tasks at 1.18M (plan 4c's measure, 5.9M) and 17 batches at about
  1.5M (plan 4a's 1.46M per `explanations` batch, with readers on opus, D34), 25.5M. The fan-outs' control and the
  gates are not counted. In time: the full suite takes about forty to fifty minutes, so the code lane's suites, one
  per task, take about four hours.
- **The measure after task 3**, as run-controller.md « Measuring » says, is compared with 1.32M per code task. Above
  it, the run controller tells the maintainer the figures (a push notification) and carries on: the maintainer said on
  2026-10-19 that token cost is not a reason to stop.

## The run file's lines

(The two `Gate:` lines carry task 7's and task 8's Show and Ask word for word. The readers' model is opus, D34.)

```
Mode: one session
Fan-out: task 4 — kind texts — after 1, 2 — Split: node tools/content/split.js . "<WS>/drafts/texts" — Check: node tools/content/check.js "<WS>/drafts/texts/<batch>" — merged by task 5 — reader model: opus
Gate: task 7 — after 3, 5, 6 — show: export LEARNER_PASS_CHANNEL=msedge; echo "## build"; sh build.sh 2>&1; git status --short index.html artifact.html 2>&1; echo "## days"; node tools/learner-pass/days.js . 2>&1; echo "## corners"; node tools/learner-pass/corners.js . 2>&1; echo "## sweep"; node tools/learner-pass/sweep.js . 2>&1; echo "## rules"; node tools/learner-pass/rules.js . 2>&1; echo "## reading"; node tools/content/texts-page.js . "<WS>" 2>&1; echo "## budgets"; node test/content.js . 2>&1 | grep -E "^  textes |contrôles|FAIL|CRASH" — ask: « For you, not the run controller: read the texts under `## reading` of <WS>/tmp/gate-7.md, each whole, with its English, its French and the words outside its units. Does any Dutch read unnaturally or outside the course's register, any translation say something the Dutch does not, or any word outside its units carry the wrong meaning? Answer « none », or each change as a unit and a sentence. » The run controller checks Show's other sections first (task 7's Notes) and never answers this gate. — answer to: Rulings
Gate: task 8 — after 7 — show: git fetch origin main phase-5a 2>&1; echo "## refs"; git rev-parse HEAD origin/phase-5a origin/main; git merge-base --is-ancestor origin/main HEAD && echo "main is in HEAD" || echo "MAIN MOVED: HEAD does not hold origin/main"; test "$(git rev-parse HEAD)" = "$(git rev-parse origin/phase-5a)" && echo "HEAD is phase-5a" || echo "NOT PUSHED: HEAD is not origin/phase-5a"; git status --short; echo "## commits"; git log --oneline origin/main..HEAD; echo "## counts"; git rev-list --count origin/main..HEAD; git diff --stat origin/main...HEAD | tail -1; echo "## outside the content"; git diff --stat=100 origin/main...HEAD -- src/content/index.js src/core src/ui src/ex build.sh styles.css; echo "## stored"; git diff origin/main...HEAD -- src/content/index.js src/core src/ui src/ex | grep -E '^\+' | grep -E 'localStorage|indexedDB|vlaams/|setMeta|\.from\(|resetAt|ENGINE_EPOCH|NL\.state|NL\.srs' || echo none; echo "## body"; cat "<WS>/tmp/release-pr.md" — ask: « For you, not the run controller: open the release PR, phase-5a into main? » Yes means: the run controller checks `main` and `phase-5a` again, then opens the pull request from `phase-5a` into `main` with `## body` as its description and tells you its link. You merge it; that deploys to production. Then the learner's check (D41): three texts from different units, read on the phone. No means nothing is opened. Read first: `<WS>/tmp/gate-7.md` (and the last `gate-7-closing*.md` if gate 7 ran again). — answer to: Rulings
Learner pass: gate 7 plays the branch's last commit. If a fix changes src/ or a text after the gate's show, run that show again into <WS>/tmp/gate-7-closing.md before gate 8, and give the maintainer both paths. Show needs tools/learner-pass/node_modules (npm ci --ignore-scripts there, in the set-up) and Edge; without them gate 7 stops, as task 7's « Then » says in its first branch.
```

## Calls made while writing, for the maintainer

1. **Two units a batch, 17 batches (task 2's `PER = 2`):** the design file's likely tasks said one batch per unit.
   Each row carries the whole course's vocabulary (about 71 KB), so a batch of two reads about 142 KB, twice one
   row's: the input is paid per row either way. 17 batches pay a
   batch's fixed cost half as often as 34, and two texts are still a small batch for two readers on opus.
2. **The reading gate after Merge, not before (tasks 5, 7):** the design file's likely tasks put it before. After
   Merge the maintainer reads each text on the page and can open it in the app, and the learner pass plays the
   screen with real texts in the same gate. A change the maintainer asks for is a row edit in `draft.json`, Check and
   Merge again: the kind stamps the unit's meaning only, so an edited row is not stale, and a rerun of Merge writes
   the same bytes (task 2's test).
3. **The learner pass in Edge is part of gate 7,** not a gate of its own: one gate, the maintainer's, before the
   release.
4. **The reading page is a new tool, `tools/content/texts-page.js`,** rather than `tools/content/reading.js`:
   `reading.js` samples rows and shows tables at `HEAD`; the maintainer reads all 34 texts whole, each with its
   translations and the words outside its units, which no other kind needs.
5. **The texts' rules are one file, `test/lib/texts.js`,** read by `test/content.js` and by the kind's Check, as
   `test/lib/spelling.js` is read by both: one copy of each rule.
6. **The sweep skips `<html>` (task 3):** with the Dark or Light theme, `<html>` carries `data-theme`, and the
   sweep's `data-sweep` mark set on it stayed there, so every later tap on the new `lezen-text` context aimed at it
   (7 false `nothing changed` lines, measured). `tools/learner-pass/sweep.js` adds `html` to its `SKIP`, pinned in
   `test/tools/learner-pass.js`.
7. **What the tests cannot see:** whether a text reads naturally and whether its translations say the same. The
   maintainer reads all 34 at gate 7 (D15, D34), and the learner three on the phone after the release (D41). A real
   tap on a phone is the learner's check too: the `vm` suites tap through `B.tap`, the sweep in Edge dressed as an
   iPhone.

Left out of this plan, for the maintainer:
- **Sub-issues of #12:** none filed. Phase 4's plans each had tickets filed on the maintainer's word; this plan asks
  for none, and every task carries #12.
- **A tier rule for reading vocabulary:** a question for the A2 content (#12, « Out of Scope »; D37).
- **Phase 5b (A2):** its own design sitting, after the learner's check (D40).

## The run


### Task 1: The table, NL.content.texts() and textOpen(), and the guards

Class: mechanical
Ticket: #12
Promises: none
Why: D34 makes the texts the kit's eighth Merge-written table, and D35 and D36 say what a text may hold and when it
opens. This task lands the table empty, so that everything after it reads one place: `src/content/texts.js`, listed
in `SRC` before `src/content/index.js`, which reads it as `NL.content.unitTexts` (as `open.js` is read as
`NL.content.openTasks`). The rules are written once, in `test/lib/texts.js`: `test/content.js` holds each text of the
table to them here, and task 2's Check holds each drafted row to the same file. Every rule is first shown a text
broken on purpose, because a guard that sees nothing guards nothing; the table being empty, these broken texts are
the only proof the guard works until task 5.
Files:
- Create: `src/content/texts.js` (the empty table, its header comment in French)
- Create: `test/lib/texts.js` (the rules: `LIMITS`, `TOKENS`, `facts`, `problems`, `count`)
- Modify: `src/content/index.js`: `NL.content.unitTexts` after `NL.content.openTasks` (`:8`); `textList` in the
  closure's `let` (`:11`) and in `refresh` (`:119`); `WORD`, `textWords`, `textParts`, `texts()` and `textOpen()`
  after `beVariants` (`:186-187`); the three names at the end of the `Object.assign` (`:205`)
- Modify: `build.sh`, `SRC`: `src/content/texts.js` after `src/content/open.phrases.js` (`:39`)
- Modify: `test/smoke.js`, its file list: `'src/content/texts.js'` after `'src/content/open.phrases.js'` (`:16`)
- Test: `test/content.js`, a block « 7. les textes de Lezen » before the closing count (`:560`)
- Build writes: `index.html`, `artifact.html`
Interfaces:
- Consumes: in `src/content/index.js`, `fill` (`:17`), `deepFill` (`:28`), `unitComplete` (`:137`), `frontier()`
  (`:146`), `NL.content.DEFAULTS`; `test/lib/spelling.js`'s `open` and `tokens`; `test/lib/text.js`'s `oneLine` and
  `sig`; `test/lib/dutch.js`'s `tokenFreeWords`.
- Produces: `NL.content.unitTexts` (the table object itself), `NL.content.textWords(s)`, `NL.content.texts()` (a list
  of `{ unit, n, words, sentences: [{ nl, fr, en, parts }] }`, `parts` alternating strings and `{ nl, ref }`),
  `NL.content.textOpen(uid)`; `test/lib/texts.js`'s `LIMITS { max: 150, shortUnits: 6, minShort: 40, min: 80,
  glossed: 5 }`, `facts(NL, root)`, `problems(sentences, ui, K)` (English reasons, `[]` for a sound text) and
  `count(sentences, ui, K)` (`{ words, outside }`). Task 2 reads `LIMITS`, `facts`, `problems` and `count`; task 3
  reads `texts()` and `textOpen()`.
Notes:
- Apply each block below by its content: the working tree is CRLF (`run-notes.md`), the blocks are LF, and `git
  diff` afterwards is the judge. A block shown as a diff is applied as that diff says; a block shown whole is the
  file, created as written.
- `src/content/texts.js` is the last hand edit the table gets: from task 5 on, the `texts` kind's Merge writes it
  (Global Constraints).
- Commit message: `feat(lezen): the texts table, NL.content.texts() and textOpen(), and their guards (#12)`.

**The proof.** The replay, a fresh clone of `4064687` on Linux (LF), `src/content/texts.js` empty: step 1 applied
from this text, step 2 measured, steps 3 to 5 applied and measured.

- [ ] **Step 1: Write the failing checks.** Create `test/lib/texts.js`:

```js
/* Les règles d'un texte de Lezen (D34, D35), écrites une fois : test/content.js les tient sur chaque
   texte de src/content/texts.js, et le genre texts du kit (tools/content/kinds/texts.js) sur chaque
   ligne écrite, avant Merge. Les raisons sont en anglais : le kit les imprime, et ses agents les lisent.

     const texts = require('./lib/texts');
     texts.LIMITS                 { max, shortUnits, minShort, min, glossed } : 150 mots au plus ; 40 au moins
                                  dans les unités 1 à 6, 80 ensuite ; cinq mots hors des unités 1 à n
     texts.facts(NL, root)        ce que les règles lisent du cours, une fois : à passer à problems
     texts.problems(sentences, ui, K)
                                  les raisons d'un texte, une par faute ; [] pour un texte juste.
                                  sentences : la valeur de la table, une liste de { nl, fr, en, words } ;
                                  ui : l'index de son unité dans le cours ; K : facts(…)
     texts.count(sentences, ui, K)
                                  { words, outside } : ses mots, et ceux qui comptent dans les cinq

   Un mot de nl est ce que NL.content.textWords y lit. words lui donne, dans le même ordre :
     - l'id d'un élément du cours, celui de sa première inscription (un mot fléchi nomme son mot :
       « werkt » nomme « werken ») ; une phrase ne couvre que les mots qu'elle écrit ;
     - sa propre glose { fr, en }, pour un mot qu'aucune unité n'enseigne ;
     - null, pour un jeton ({naam}, {stad}, {bedrijf}), un nombre, ou un nom propre qui n'ouvre pas la phrase.
   Un nom par défaut (Tom, Gent, Novatech) est refusé quoi que words lui donne : le texte écrit son jeton.
   Un mot qu'un élément d'un seul mot enseigne, article compris (« de buurvrouw »), ne prend pas de glose propre.
   Un élément d'une unité après n, et une glose propre, comptent dans les cinq (une fois par élément, une
   fois par forme). Les noms, les nombres et les jetons ne comptent pas. */
const spelling = require('./spelling');
const { oneLine, sig } = require('./text');
const { tokenFreeWords } = require('./dutch');

const LIMITS = { max: 150, shortUnits: 6, minShort: 40, min: 80, glossed: 5 };
const TOKENS = ['{naam}', '{stad}', '{bedrijf}'];
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const pair = v => !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).sort().join() === 'en,fr' &&
  oneLine(v.fr) && oneLine(v.en);

/* Ce que les règles lisent du cours : chaque élément (son unité, son genre, les mots qu'il écrit),
   les mots d'un seul mot par forme, la première unité de chaque forme, l'orthographe, les noms par défaut. */
const memo = new WeakMap();
function facts(NL, root) {
  if (memo.has(NL)) return memo.get(NL);
  const units = NL.content.units, index = new Map(units.map((u, ui) => [u.id, ui]));
  const items = new Map(), wordItem = new Map(), firstUnit = new Map();
  /* Les éléments comme build() les forme (src/content/index.js) : la première inscription d'un genre et
     d'un néerlandais est l'élément, une autre n'en est qu'une copie. */
  const firsts = new Set();
  units.forEach((u, ui) => ['word', 'phrase'].forEach(kind => (u[kind + 's'] || []).forEach((x, i) => {
    const key = kind + '|' + NL.util.norm(x.nl), ws = tokenFreeWords(x.nl);
    if (firsts.has(key)) return;
    firsts.add(key);
    const id = u.id + ':' + kind[0] + i;
    /* Les mots qu'un élément écrit, lus des deux façons : « collega’s » et « IT-bedrijf » restent entiers. */
    const all = [...new Set(ws.concat(NL.content.textWords(x.nl).map(w => w.toLowerCase())))];
    items.set(id, { ui, kind, words: all, nl: x.nl });
    /* Un mot d'un seul mot, ou un nom avec son article (« de buurvrouw ») : le mot qu'il enseigne. */
    const one = ws.length === 1 ? ws[0] : ws.length === 2 && (ws[0] === 'de' || ws[0] === 'het') ? ws[1] : null;
    if (kind === 'word' && one && !wordItem.has(one)) wordItem.set(one, id);
    ws.forEach(w => { if (!firstUnit.has(w)) firstUnit.set(w, ui); });
  })));
  const D = NL.content.DEFAULTS;
  const K = {
    units, items, wordItem, firstUnit, textWords: NL.content.textWords,
    S: spelling.open(root, NL), names: new Set(Object.keys(D).map(k => D[k].toLowerCase()))
  };
  memo.set(NL, K);
  return K;
}

/* Ce qu'un mot compte : '' (rien), 'item:<id>' ou 'gloss:<forme>' (dans les cinq), ou une raison. */
function weigh(w, ref, first, ui, K) {
  const low = w.toLowerCase();
  if (/^\p{Lu}/u.test(w) && K.names.has(low)) return { why: '« ' + w + ' » is a default name: write the token ({naam}, {stad}, {bedrijf}) instead' };
  if (ref === null) {
    if (TOKENS.indexOf(w) >= 0 || /^\p{N}+$/u.test(w)) return { count: '' };
    if (/^\{/.test(w)) return { why: '« ' + w + ' » is no token of the course: ' + TOKENS.join(', ') };
    if (first) return { why: '« ' + w + ' » opens its sentence, so it is no name: name its item, or gloss it' };
    if (!/^\p{Lu}/u.test(w)) return { why: '« ' + w + ' » is null, which is for a token, a number or a name: name its item, or gloss it' };
    if (K.firstUnit.has(low) && K.firstUnit.get(low) <= ui) return { why: '« ' + w + ' » is taught by unit ' + (K.firstUnit.get(low) + 1) + ': name its item' };
    return { count: '' };
  }
  if (TOKENS.indexOf(w) >= 0 || /^\p{N}+$/u.test(w)) return { why: '« ' + w + ' » is a token or a number: its word is null' };
  if (typeof ref === 'string') {
    const it = K.items.get(ref);
    if (!it) return { why: '« ' + w + ' » names ' + ref + ', which is no item of the course (a copy names its first listing)' };
    if (it.kind === 'phrase' && it.words.indexOf(low) < 0) return { why: '« ' + w + ' » names the phrase ' + ref + ' « ' + it.nl + ' », which does not write it' };
    return { count: it.ui > ui ? 'item:' + ref : '' };
  }
  if (!pair(ref)) return { why: '« ' + w + ' »: a word is an item id, a gloss { "fr": …, "en": … } (each one line), or null' };
  if (K.wordItem.has(low)) return { why: '« ' + w + ' » is taught by ' + K.wordItem.get(low) + ' (unit ' + (K.items.get(K.wordItem.get(low)).ui + 1) + '): name that item, not a gloss of its own' };
  return { count: 'gloss:' + low };
}

function count(sentences, ui, K) {
  let words = 0;
  const outside = new Set();
  (Array.isArray(sentences) ? sentences : []).forEach(s => {
    if (!s || typeof s.nl !== 'string' || !Array.isArray(s.words)) return;
    const ws = K.textWords(s.nl);
    words += ws.length;
    ws.forEach((w, i) => { const r = weigh(w, s.words[i] === undefined ? null : s.words[i], i === 0, ui, K); if (r.count) outside.add(r.count); });
  });
  return { words, outside: [...outside] };
}

function problems(sentences, ui, K) {
  const out = [];
  if (!Array.isArray(sentences) || !sentences.length) return ['a text is a list of sentences, at least one'];
  sentences.forEach((s, k) => {
    const at = 'sentence ' + (k + 1);
    if (!s || typeof s !== 'object' || Array.isArray(s)) { out.push(at + ' is an object'); return; }
    const keys = Object.keys(s).sort().join();
    if (keys !== 'en,fr,nl,words') { out.push(at + ' holds nl, fr, en and words, and nothing else: it holds ' + Object.keys(s).join(', ')); return; }
    ['nl', 'fr', 'en'].forEach(l => { if (!oneLine(s[l])) out.push(at + ': ' + l + ' is one line with no space at either end'); });
    if (out.length) return;
    ['nl', 'fr', 'en'].forEach(l => { if (/'/.test(s[l])) out.push(at + ': ' + l + ' writes a straight apostrophe « \' »: write « ’ »'); });
    ['nl', 'fr', 'en'].forEach(l => { if (/["<>]/.test(s[l])) out.push(at + ': ' + l + ' writes « ' + s[l].match(/["<>]/)[0] + ' »: no straight quote and no angle bracket'); });
    if (sig(s.fr) !== sig(s.nl) || sig(s.en) !== sig(s.nl)) out.push(at + ': nl, fr and en hold the same numbers and tokens: nl [' + sig(s.nl) + '], fr [' + sig(s.fr) + '], en [' + sig(s.en) + ']');
    const ws = K.textWords(s.nl);
    if (!Array.isArray(s.words) || s.words.length !== ws.length) { out.push(at + ': words gives one entry per word of nl, ' + ws.length + ' (' + ws.join(' ') + '), and gives ' + (Array.isArray(s.words) ? s.words.length : 'no list')); return; }
    ws.forEach((w, i) => {
      const r = weigh(w, s.words[i], i === 0, ui, K);
      if (r.why) out.push(at + ': ' + r.why);
      else if (r.count !== '' || s.words[i] !== null) spelling.tokens(w).filter(t => !K.S.known(t)).forEach(t => out.push(at + ': « ' + t + ' » is not a known Dutch form'));
    });
  });
  if (out.length) return out;
  const c = count(sentences, ui, K), min = ui < LIMITS.shortUnits ? LIMITS.minShort : LIMITS.min;
  if (c.words > LIMITS.max) out.push('the text has ' + c.words + ' words: at most ' + LIMITS.max);
  if (c.words < min) out.push('the text has ' + c.words + ' words: at least ' + min + ' in unit ' + (ui + 1));
  if (c.outside.length > LIMITS.glossed) out.push(c.outside.length + ' words are outside units 1 to ' + (ui + 1) + ' (' + c.outside.map(x => x.replace(/^\w+:/, '')).join(', ') + '): at most ' + LIMITS.glossed);
  return out;
}

module.exports = { LIMITS, TOKENS, facts, problems, count };
```

  In `test/content.js` and `test/smoke.js`:

```diff
--- a/test/content.js
+++ b/test/content.js
@@ -558,6 +558,78 @@ NL.state.open().then(() => {
     ok(seen > 0, 'aucun français de conversation adressé à l’apprenant : la garde du tutoiement est creuse'); }
   console.log('  gardes         ' + glossed.length + ' éléments glosés en anglais contrôlés');
 
+  /* ======================================================== 7. les textes de Lezen */
+  /* Un texte par unité, sous l'id de l'unité (src/content/texts.js, D34–D36) : chacun tenu aux règles
+     de test/lib/texts.js. Chaque règle voit d'abord son texte cassé exprès : une garde qui ne voit
+     rien ne garde rien. */
+  {
+    const TX = require('./lib/texts'), K = TX.facts(NL, ROOT), tb = NL.content.unitTexts || {};
+    ok(tb === (NL.content.byDutch || {}).texts, 'NL.content.unitTexts n’est pas la table src/content/texts.js : l’inscrire dans SRC (build.sh), avant src/content/index.js');
+    /* Un texte juste de l'unité 1, puis chaque règle cassée une fois. « Hallo » est un mot de l'unité 1
+       (overleven:w0) ; « ik » et « ben » s'y lisent dans la phrase overleven:p0. */
+    const S1 = { nl: 'Hallo, ik ben {naam}.', fr: 'Bonjour, je suis {naam}.', en: 'Hello, I am {naam}.', words: ['overleven:w0', 'overleven:p0', 'overleven:p0', null] };
+    const base = () => Array.from({ length: 10 }, () => JSON.parse(JSON.stringify(S1)));
+    ok(TX.problems(base(), 0, K).length === 0, 'texte témoin : ' + TX.problems(base(), 0, K).join(' ; '));
+    const broken = (what, patch, want, ui) => {
+      const t = base(); patch(t);
+      const got = TX.problems(t, ui || 0, K);
+      ok(got.some(r => r.indexOf(want) >= 0), 'garde des textes, ' + what + ' : attendu « ' + want + ' », obtenu ' + JSON.stringify(got));
+    };
+    broken('un id inconnu', t => { t[0].words[0] = 'overleven:w99'; }, 'which is no item of the course');
+    broken('une phrase qui n’écrit pas le mot', t => { t[0].words[0] = 'overleven:p0'; }, 'which does not write it');
+    broken('un mot sans entrée', t => { t[0].words.pop(); }, 'words gives one entry per word of nl');
+    broken('une traduction manquante', t => { delete t[0].en; }, 'holds nl, fr, en and words');
+    broken('une traduction vide', t => { t[0].fr = ''; }, 'fr is one line');
+    broken('un jeton perdu en traduction', t => { t[0].en = 'Hello, I am Tom.'; }, 'the same numbers and tokens');
+    broken('un nom par défaut', t => { t[0].nl = 'Hallo, ik ben Tom.'; t[0].fr = 'Bonjour, je suis Tom.'; t[0].en = 'Hello, I am Tom.'; }, 'is a default name');
+    broken('un mot nu sans glose', t => { t[0].nl = 'Hallo, ik ben moe.'; t[0].fr = 'Bonjour, je suis fatigué.'; t[0].en = 'Hello, I am tired.'; }, 'which is for a token, a number or a name');
+    broken('une glose pour un mot du cours', t => { t[0].words[0] = { fr: 'bonjour', en: 'hello' }; }, 'name that item, not a gloss of its own');
+    broken('une glose pour un nom du cours, écrit avec son article', t => { t[1].nl = 'Hallo, ik ben {naam}, buurvrouw.'; t[1].words.push({ fr: 'la voisine', en: 'the neighbour' }); }, 'is taught by thuis:w4');
+    broken('un nom par défaut glosé', t => { t[1].nl = 'Hallo, ik ben {naam}, Tom.'; t[1].words.push({ fr: 'Tom', en: 'Tom' }); }, 'is a default name');
+    broken('un guillemet droit', t => { t[0].en = 'Hello, I am "{naam}".'; }, 'no straight quote');
+    /* Une phrase couvre ses mots tels que le texte les lit : « collega’s » entier. */
+    { const t = base(), P = [...K.items.keys()].find(id => K.items.get(id).kind === 'phrase' && K.items.get(id).nl === 'Mijn collega’s spreken allemaal Nederlands.');
+      t[0] = { nl: K.items.get(P).nl, fr: 'Mes collègues parlent tous néerlandais.', en: 'My colleagues all speak Dutch.', words: [P, P, P, P, P] };
+      ok(TX.problems(t, K.items.get(P).ui, K).length === 0, 'garde des textes : une phrase couvre « collega’s » : ' + TX.problems(t, K.items.get(P).ui, K).join(' ; ')); }
+    broken('une apostrophe droite', t => { t[0].fr = 'Bonjour, c\'est {naam}.'; }, 'straight apostrophe');
+    broken('un mot inconnu de l’orthographe', t => { t[1].nl = 'Hallo, ik ben {naam} zqxw.'; t[1].words.push({ fr: 'zqxw', en: 'zqxw' }); }, 'is not a known Dutch form');
+    broken('trop court', t => { t.length = 9; }, 'at least 40 in unit 1');
+    broken('trop court après l’unité 6', t => { t.length = 10; }, 'at least 80 in unit 7', 6);
+    broken('trop long', t => { while (t.length < 38) t.push(JSON.parse(JSON.stringify(S1))); }, 'at most 150');
+    /* Six mots hors des unités 1 à n : cinq gloses propres et un élément d'une unité ultérieure. */
+    const later = [...K.items.keys()].find(id => K.items.get(id).ui > 0 && K.items.get(id).kind === 'word' && K.items.get(id).words.length === 1);
+    broken('six mots hors des unités 1 à n', t => {
+      ['kabouter', 'vuurtoren', 'kameel', 'walvis', 'tulp'].forEach((w, i) => { t[i].nl = 'Hallo, ik ben {naam}, ' + w + '.'; t[i].words.push({ fr: 'x' + i, en: 'y' + i }); });
+      t[5].nl = 'Hallo, ik ben {naam}, ' + K.items.get(later).nl + '.'; t[5].words.push(later);
+    }, 'outside units 1 to 1');
+    /* Les mots déjà glosés une fois ne comptent qu'une fois : cinq fois la même glose reste un mot. */
+    { const t = base(); t.forEach(s => { s.nl = 'Hallo, ik ben {naam}, kabouter.'; s.words.push({ fr: 'le lutin', en: 'the gnome' }); });
+      ok(TX.problems(t, 0, K).length === 0 && TX.count(t, 0, K).outside.length === 1, 'garde des textes : une glose répétée compte une fois : ' + TX.problems(t, 0, K).join(' ; ')); }
+    /* Les jetons restent dans la table, remplis au chargement : un prénom de deux mots reste un mot. */
+    tb.zq = base();
+    const uid = units[0].id, had = tb[uid];
+    tb[uid] = base();
+    NL.state.setMeta({ learnerName: 'Anne Marie' }); NL.content.refresh();
+    const t1 = NL.content.texts().find(x => x.unit === uid);
+    ok(!!t1 && t1.sentences[0].nl === 'Hallo, ik ben Anne Marie.' && t1.sentences[0].parts.filter(p => typeof p !== 'string').length === 4,
+      'texts() remplit {naam} et garde un mot par entrée de words : ' + JSON.stringify(t1 && t1.sentences[0]));
+    ok(tb[uid][0].nl === S1.nl, 'texts() a rempli la table elle-même : ' + tb[uid][0].nl);
+    ok(!NL.content.texts().some(x => x.unit === 'zq'), 'texts() rend un texte qui n’est l’id d’aucune unité');
+    delete tb.zq; if (had) tb[uid] = had; else delete tb[uid];
+    NL.state.setMeta({ learnerName: '' }); NL.content.refresh();
+
+    /* La table elle-même. */
+    const ids = new Set(units.map(u => u.id));
+    Object.keys(tb).forEach(k => ok(ids.has(k), 'src/content/texts.js : « ' + k + ' » n’est l’id d’aucune unité'));
+    let words = 0;
+    units.forEach((u, ui) => {
+      if (!Object.prototype.hasOwnProperty.call(tb, u.id)) return;
+      TX.problems(tb[u.id], ui, K).forEach(r => ok(false, 'texte de ' + u.id + ' (unité ' + (ui + 1) + ') : ' + r));
+      words += TX.count(tb[u.id], ui, K).words;
+    });
+    console.log('  textes          ' + Object.keys(tb).length + ' / ' + units.length + ' unités, ' + words + ' mots, ' + TX.LIMITS.glossed + ' mots hors cours au plus chacun');
+  }
+
   console.log('\n' + checks + ' contrôles, ' + (fails === 0 ? 'CONTENU CONFORME' : fails + ' ÉCHEC(S)'));
   process.exit(fails ? 1 : 0);
 }).catch(e => { console.log('CRASH ' + (e && e.stack || e)); process.exit(1); });
```

```diff
--- a/test/smoke.js
+++ b/test/smoke.js
@@ -13,7 +13,7 @@ const B = browser.open({
   files: ['src/core/util.js', 'src/core/gloss.js', 'src/core/fr.js', 'src/core/state.js', 'src/core/srs.js', 'src/core/speech.js',
     'src/core/audio.js', 'src/content/lexicon.a1.js', 'src/content/lexicon.a1b.js', 'src/content/lexicon.a1c.js', 'src/content/phrases.a1c.js', 'src/content/be.js', 'src/content/notes.js',
     'src/content/decoys.js', 'src/content/grammar.js', 'src/content/grammar.a1c.js',
-    'src/content/open.js', 'src/content/open.phrases.js', 'src/content/reference.js', 'src/content/scenarios.js', 'src/content/scenarios.a1c.js', 'src/content/index.js',
+    'src/content/open.js', 'src/content/open.phrases.js', 'src/content/texts.js', 'src/content/reference.js', 'src/content/scenarios.js', 'src/content/scenarios.a1c.js', 'src/content/index.js',
     'src/core/lang.js', 'src/ex/index.js']
 });
 const NL = B.NL;
```

- [ ] **Step 2: Run `node test/content.js .` and see it fail.** Measured, exit 1, after the summary lines of
  sections 1 to 6, with no `FAIL` line before it: `CRASH TypeError: NL.content.textWords is not a function`.
  `node test/smoke.js .` stops at once:
  `LOAD FAIL src/content/texts.js: ENOENT: no such file or directory, open 'src/content/texts.js'`.

- [ ] **Step 3: Write the table and what reads it.** Create `src/content/texts.js`:

```js
/* Les textes de Lezen : un texte par unité, sous l'id de l'unité (bakker…), une liste de phrases. Une
   phrase porte son néerlandais (nl), jetons non remplis, ses traductions française et anglaise (fr,
   en), écrites ensemble, et words : pour chaque mot de nl, dans l'ordre où NL.content.textWords les
   lit, l'id de l'élément du cours qu'il est, sa propre glose { fr, en }, ou null pour un nom, un
   nombre ou un jeton. src/content/index.js lit cette table comme NL.content.unitTexts, et
   NL.content.texts() la rend remplie. test/content.js tient chaque texte à ses règles
   (test/lib/texts.js : D34, D35). Merge du genre texts (tools/content/kinds/texts.js) la récrit :
   un texte change par sa ligne, jamais à la main. */
NL.content.byDutch = NL.content.byDutch || {};
NL.content.byDutch['texts'] = {
};
```

  In `src/content/index.js`:

```diff
--- a/src/content/index.js
+++ b/src/content/index.js
@@ -6,9 +6,12 @@ NL.content = NL.content || {};
 /* The tasks of the grammar rules are the open kind's table src/content/open.js, keyed by
    rule id; the app reads them as NL.content.openTasks, the same object. */
 NL.content.openTasks = (NL.content.byDutch || {}).open || {};
+/* The texts of Lezen are the texts kind's table src/content/texts.js, keyed by unit id; the app
+   reads them as NL.content.unitTexts, the same object, and NL.content.texts() fills them. */
+NL.content.unitTexts = (NL.content.byDutch || {}).texts || {};
 (function () {
   'use strict';
-  let flat = null, index = null, RAW = null;
+  let flat = null, index = null, RAW = null, textList = null;
 
   /* The course ships neutral so it can live in a public repository, and becomes
      yours through three settings. Content carries {naam}, {stad} and {bedrijf};
@@ -116,7 +119,7 @@ NL.content.openTasks = (NL.content.byDutch || {}).open || {};
   }
 
   const allItems = () => { if (!flat) build(); return flat; };
-  const refresh = () => { flat = null; index = null; };
+  const refresh = () => { flat = null; index = null; textList = null; };
   const byId = id => { if (!index) build(); return index.get(id) || null; };
   const unit = id => NL.content.units.find(u => u.id === id) || null;
   const itemsOf = uid => allItems().filter(it => it.unit === uid);
@@ -186,6 +189,42 @@ NL.content.openTasks = (NL.content.byDutch || {}).open || {};
   const beVariants = item => !item || !item.be ? []
     : item.kind === 'word' ? String(item.be).split(',').map(f => f.trim()).filter(Boolean) : [item.be];
 
+  /* The words of a text's sentence, as its `words` names them, one by one: a token ({naam}), or a
+     run of letters and digits joined by ’ or - (da’s, IT-bedrijf), with a leading ’ (’s morgens).
+     What lies between two words is not a word. test/lib/texts.js and the texts kind read the same. */
+  const WORD = /\{[a-z]+\}|’?[\p{L}\p{N}]+(?:[’-][\p{L}\p{N}]+)*/gu;
+  const textWords = s => String(s).match(WORD) || [];
+  /* A sentence cut into what lies between words (a string) and its words ({ nl, ref }), each filled
+     on its own, so a learner's two-word name stays one word with one gloss. */
+  function textParts(s, refs) {
+    const out = [], re = new RegExp(WORD.source, 'gu');
+    let at = 0, i = 0, m;
+    while ((m = re.exec(s))) {
+      if (m.index > at) out.push(s.slice(at, m.index));
+      out.push({ nl: fill(m[0]), ref: deepFill(refs[i++]) });
+      at = m.index + m[0].length;
+    }
+    if (at < s.length) out.push(s.slice(at));
+    return out;
+  }
+  /* The texts in course order, one per unit that has one: its unit, and its sentences filled. */
+  function texts() {
+    if (textList) return textList;
+    const tb = NL.content.unitTexts || {};
+    textList = NL.content.units.filter(u => Object.prototype.hasOwnProperty.call(tb, u.id)).map(u => ({
+      unit: u.id, n: u.n, words: tb[u.id].reduce((a, s) => a + textWords(s.nl).length, 0),
+      sentences: tb[u.id].map(s => ({ nl: fill(s.nl), fr: fill(s.fr), en: fill(s.en), parts: textParts(s.nl, s.words) }))
+    }));
+    return textList;
+  }
+  /* The text of unit n opens once the frontier has passed unit n: its gate met, unit n+1 open. The
+     last unit has no unit after it: its text opens once its own gate is met (D36). No new state. */
+  function textOpen(uid) {
+    const us = NL.content.units, i = us.findIndex(u => u.id === uid);
+    if (i < 0) return false;
+    return i < us.length - 1 ? frontier() > i : unitComplete(uid);
+  }
+
   const scenario = id => (NL.content.scenarios || []).find(s => s.id === id) || null;
 
   /* Listening material is generated from what the scenarios already say, so
@@ -202,5 +241,5 @@ NL.content.openTasks = (NL.content.byDutch || {}).open || {};
     return out;
   }
 
-  Object.assign(NL.content, { allItems, refresh, byId, unit, itemsOf, unitOpen, unitComplete, frontier, unitProgress, courseProgress, met: MET, produced: PRODUCED, scenario, listenClips, fill, DEFAULTS, TABLES, beVariants });
+  Object.assign(NL.content, { allItems, refresh, byId, unit, itemsOf, unitOpen, unitComplete, frontier, unitProgress, courseProgress, met: MET, produced: PRODUCED, scenario, listenClips, fill, DEFAULTS, TABLES, beVariants, textWords, texts, textOpen });
 })();
```

  In `build.sh`'s `SRC`, after the line `src/content/open.phrases.js`, add the line `src/content/texts.js`. Measured
  without it: `test/content.js` prints
  `  FAIL: NL.content.unitTexts n’est pas la table src/content/texts.js : l’inscrire dans SRC (build.sh), avant src/content/index.js`
  and `16766 contrôles, 1 ÉCHEC(S)`, since
  `test/content.js` loads the files `SRC` lists.

- [ ] **Step 4: Run the two suites and see them pass.** `node test/content.js .`: measured, among the output,
  `  textes          0 / 34 unités, 0 mots, 5 mots hors cours au plus chacun` and the last line
  `16766 contrôles, CONTENU CONFORME`. `node test/smoke.js .`: the last line `ALL CHECKS PASSED`.

- [ ] **Step 5: Build and commit.** `sh build.sh`, then
  `git add src/content/texts.js test/lib/texts.js src/content/index.js build.sh test/smoke.js test/content.js index.html artifact.html`
  and `git commit -m "feat(lezen): the texts table, NL.content.texts() and textOpen(), and their guards (#12)"`.

Done when: `node test/content.js .` prints `CONTENU CONFORME` with the `textes` line, and `node test/smoke.js .`
prints `ALL CHECKS PASSED`.


### Task 2: The texts kind, its reading page and its kit tests

Class: mechanical
Ticket: #12
Promises: none
Why: D34 writes the texts through the kit, in a new kind `texts` (`reading` is taken by
`tools/content/lib/reading.js`), with a drafter and two readers on opus, and has the maintainer read every text
whole. This task gives FAN texts (task 4) its Split and Check, task 5 its Merge, and gate 7 its reading page. Check
holds each row to `test/lib/texts.js`, the file task 1 wrote, so a row Check passes is a text `test/content.js`
passes after Merge. A row is a unit: its name, its theme (`blurb`), its bounds, and the whole course's items, split
into those of units 1 to *n* (`taught`) and those after (`later`), so that the drafter names an item and never
guesses one. Two units go in a batch (call 1).
Files:
- Create: `tools/content/kinds/texts.js` (Split, Check, Merge, `sourceOf`; `PER = 2`; stamp `['meaning']`)
- Create: `tools/content/texts-page.js` (the reading page: every text of a workspace, whole)
- Test: `test/tools/fanout.js`, a block « le genre texts » after the `open` kind's block, before « les genres
  d'explications » (`:1460`)
Interfaces:
- Consumes: `test/lib/texts.js` (task 1): `LIMITS`, `facts`, `problems`, `count`; `NL.content.byDutch.texts` and
  `NL.content.texts()` (task 1); the kit's `kit.readKind`, `kit.loadKind`, `kit.stamp`, `table.load` and
  `table.update`, and `course(repo)` (`tools/content/lib/course.js`, which gives `{ NL, RAW, sources, byId }`).
- Produces: `node tools/content/split.js . "<WS>/drafts/texts"` (17 batches `units-1-2` … `units-33-34`, 2 rows each),
  `check.js` on a batch, `merge.js` writing `src/content/texts.js`, and
  `node tools/content/texts-page.js . "<WS>"` (exit 0 and Markdown lines; exit 1 and `fail` lines when a batch is
  not settled). An input row: `id`, `stamp`, `copies`, `unit` (1-based), `name { fr, en }`, `nlName`, `blurb`,
  `words { min, max, outside }`, `taught`, `later`, each line « Dutch<TAB>id<TAB>English<TAB>French ». A drafted
  row: `id`, `stamp`, `sentences` (the table's value), and `unsure` when the drafter is unsure.
Notes:
- Apply each block by its content (task 1's Notes).
- The kit finds a kind by its file: nothing else registers it. `copyKit` in `test/tools/fanout.js` copies
  `tools/` whole (its `KIT` list), so the new page runs in the test's own repository.
- The test empties `texts.js` in its own copy, so its numbers do not move with the texts task 5 merges.
- `node test/tools/fanout.js .` prints `DÉLAI DÉPASSÉ` at its time limit (300 s): `run-notes.md` says what to do.
- Commit message: `feat(kit): the texts kind and its reading page (#12)`.

**The proof.** The replay, on task 1's commit: step 1 applied from this text, step 2 measured, steps 3 to 5 applied
and measured; Split was also run on the real course into a throwaway workspace (step 5).

- [ ] **Step 1: Write the failing checks.** In `test/tools/fanout.js`:

```diff
--- a/test/tools/fanout.js
+++ b/test/tools/fanout.js
@@ -1458,6 +1458,71 @@ module.exports = {
     same([CR.NL.ex.rubric(itemR.open, itemR.open.model).length, CR.NL.ex.rubric(itemR.open, RRIGHT[0]).length], [2, 2], 'la séance accepte l\'exemple et une bonne réponse de la règle');
     console.log('  genre open     36 phrases en 2 lots, ' + Object.keys(back).length + ' tâches écrites, rx en expression régulière ; ' + RL.length + ' règles, ' + (Object.keys(TEN).length - 9) + ' tâche écrite dans open.js');
   }
+  /* ==================================================== le genre texts */
+  {
+    /* tools/content/kinds/texts.js dans un dépôt à lui, avec test/data (Check épelle chaque mot par
+       test/lib/spelling.js). texts.js y est vidé : les nombres attendus ne bougent pas avec les textes
+       que Merge a pris dans le vrai cours. Le texte écrit ici est fait à la main. */
+    const TX = path.join(TMP, 'texts');
+    copyKit(ROOT, TX);
+    const runTx = (script, args) => runIn(TX, script, args);
+    const TEXTS = path.join(TX, 'src', 'content', 'texts.js'), drop = {};
+    Object.keys(table.load(TEXTS).entries).forEach(k => { drop[k] = null; });
+    table.update(TEXTS, drop);
+    const K = kit.loadKind(TX, 'texts'), CT = course(TX), units = CT.RAW.units;
+    const rowsOf = (dir, b) => { try { return JSON.parse(text(path.join(dir, b, 'input.json'))); } catch (e) { return []; } };
+
+    /* Split : chaque unité sans texte, deux par lot, dans l'ordre du cours. */
+    const LOTS = [];
+    for (let i = 0; i < units.length; i += 2) LOTS.push('units-' + (i + 1) + '-' + Math.min(i + 2, units.length) + ' ' + Math.min(2, units.length - i));
+    const HELD = path.join(TX, 'held', 'texts');
+    same(runTx('split.js', [TX, HELD]), { code: 0, lines: LOTS }, 'Split coupe les ' + units.length + ' unités, deux par lot');
+    const first = rowsOf(HELD, 'units-1-2')[0] || {}, u0 = units[0];
+    const index = new Map(units.map((u, i) => [u.id, i])), line = x => [x.nl, x.id, CT.NL.gloss.of(x, 'en'), CT.NL.gloss.of(x, 'fr')].join('\t');
+    same(Object.assign({}, first, { taught: null, later: null }), {
+      id: u0.id, stamp: kit.stamp(K, K.sourceOf(CT, u0.id), CT.NL), copies: [], unit: 1, name: { fr: u0.name.fr, en: u0.name.en },
+      nlName: u0.nlName, blurb: u0.blurb, words: { min: 40, max: 150, outside: 5 }, taught: null, later: null
+    }, 'une ligne d\'entrée : l\'unité, son nom, son thème, ses bornes');
+    same([first.taught, first.later], [CT.sources.filter(x => x.unit === u0.id).map(line), CT.sources.filter(x => x.unit !== u0.id).map(line)],
+      'taught tient les éléments de l\'unité 1, later tous les autres, « néerlandais<TAB>id<TAB>anglais<TAB>français »');
+    const seventh = rowsOf(HELD, 'units-7-8')[0] || { words: {} };
+    same([seventh.unit, seventh.words.min, seventh.taught.length + seventh.later.length],
+      [7, 80, CT.sources.length], 'après l\'unité 6, 80 mots au moins ; taught et later couvrent le cours');
+    ok(seventh.taught.every(l => index.get(CT.byId(l.split('\t')[1]).unit) <= 6), 'taught ne tient que les unités 1 à 7');
+
+    /* Check : un texte de dix phrases passe ; une raison de test/lib/texts.js arrive par check.js. */
+    const S1 = { nl: 'Hallo, ik ben {naam}.', fr: 'Bonjour, je suis {naam}.', en: 'Hello, I am {naam}.', words: [u0.id + ':w0', u0.id + ':p0', u0.id + ':p0', null] };
+    const KD = path.join(TX, 'drafts', 'texts'), LOT = path.join(KD, 'units-1-2');
+    same(runTx('split.js', [TX, KD, u0.id]), { code: 0, lines: ['units-1-2 1'] }, 'une unité nommée se coupe seule');
+    const stamp = rowsOf(KD, 'units-1-2')[0].stamp;
+    const TEXT = { id: u0.id, stamp, sentences: Array.from({ length: 10 }, () => S1) };
+    put(LOT, 'draft.json', [Object.assign({}, TEXT, { sentences: TEXT.sentences.slice(1) })]);
+    same(runTx('check.js', [LOT]), { code: 1, lines: ['ok input.json 1 rows', 'fail draft.json ' + u0.id + ': the text has 36 words: at least 40 in unit 1'] },
+      'check.js nomme le texte trop court');
+    put(LOT, 'draft.json', [TEXT]);
+    same(runTx('texts-page.js', [TX, TX]), { code: 1, lines: ['fail texts ' + u0.id + ': unsettled, no review'] }, 'la page des textes refuse un texte non relu');
+    put(LOT, 'review.json', [{ id: u0.id, verdict: 'keep' }]);
+    const PAGE = runTx('texts-page.js', [TX, TX]);
+    same(PAGE.lines.slice(0, 6).concat(PAGE.lines.length), ['# Texts', '1 texts: 1 taken, 0 dropped. Each in full, its Dutch with its tokens unfilled, then its English and its French, then the words outside its units.',
+      '## Unit 1: ' + u0.name.en + ' · ' + u0.name.fr + ' (' + u0.id + ')', 'Taken. 40 words, 0 outside units 1 to 1.', '1. ' + S1.nl, '   - ' + S1.en, 34],
+      'la page des textes montre le texte relu entier, sous son unité : dix phrases, chacune en trois lignes');
+    same(runTx('check.js', [LOT]), { code: 0, lines: ['ok input.json 1 rows', 'ok draft.json 1 rows', 'ok review.json 1 keep, 0 dispute'] }, 'le texte fait à la main passe Check');
+
+    /* Merge écrit le texte sous l'id de l'unité ; relancé, les mêmes octets ; l'app le lit, ses jetons remplis. */
+    const MERGED = { code: 0, lines: ['ok texts 1 taken, 0 dropped', 'ok texts.js 1 set, 0 removed'] };
+    same(runTx('merge.js', [TX, KD]), MERGED, 'Merge prend le texte');
+    const written = text(TEXTS);
+    same(Object.keys(table.load(TEXTS).entries), [u0.id], 'texts.js tient le texte, sous l\'id de son unité');
+    same(runTx('merge.js', [TX, KD]), MERGED, 'Merge se relance');
+    same(text(TEXTS), written, 'relancé, Merge redonne les mêmes octets');
+    const CM = course(TX), got = CM.NL.content.texts();
+    same([got.length, got[0].unit, got[0].words, got[0].sentences[0].parts.filter(x => typeof x !== 'string').length], [1, u0.id, 40, 4],
+      'l\'app lit le texte : une unité, 40 mots, quatre mots touchables par phrase');
+    ok(got[0].sentences[0].nl.indexOf('{naam}') < 0, 'le jeton est rempli au chargement');
+    same(runTx('split.js', [TX, path.join(TX, 'again', 'texts')]).lines.slice(0, 1), ['units-1-2 1'], 'Split ne recoupe pas une unité qui a son texte');
+    same(runTx('split.js', [TX, path.join(TX, 'zq', 'texts'), 'zq']), { code: 1, lines: ['fail texts zq: not a row the kind\'s split cuts'] }, 'un id qui n\'est pas une unité ne se coupe pas');
+    console.log('  genre texts    ' + units.length + ' unités en ' + LOTS.length + ' lots, un texte écrit, ' + got[0].words + ' mots');
+  }
 
   /* ==================================================== les genres d'explications */
   {
```

- [ ] **Step 2: Run `node test/tools/fanout.js .` and see it fail.** Measured, exit 1: `KIT DE RÉPARTITION` and the
  summary lines of the other kinds, then `CRASH Error: no kind module tools/content/kinds/texts.js`.

- [ ] **Step 3: Write the kind and the page.** Create `tools/content/kinds/texts.js`:

```js
/* Le genre texts : le texte de Lezen d'une unité (D34–D36), écrit dans src/content/texts.js sous l'id
   de l'unité. Une ligne d'entrée est une unité : son nom, son thème, ses bornes, et les éléments du
   cours, ceux des unités 1 à n (taught) et ceux d'après (later), chacun « néerlandais<TAB>id<TAB>
   anglais<TAB>français ». Une ligne écrite porte sentences : le texte, une liste de
   { nl, fr, en, words }, dont words nomme chaque mot de nl (test/lib/texts.js dit comment).

   Check tient la ligne aux règles de test/lib/texts.js, les mêmes que test/content.js tient sur la
   table : il n'y en a qu'une copie. Merge écrit sentences telle quelle. Le relecteur lit chaque texte
   entier (D15) : une phrase écrite pour le cours se lit entière. Les raisons sont en anglais : le kit
   les imprime, et les agents du kit les lisent. */
const path = require('path');

/* Deux unités par lot, dans l'ordre du cours : units-1-2 … units-33-34. */
const PER = 2;
const batchOf = (ui, n) => { const lo = PER * Math.floor(ui / PER); return 'units-' + (lo + 1) + '-' + Math.min(lo + PER, n); };
const rules = repo => require(path.join(path.resolve(repo), 'test', 'lib', 'texts'));

/* La source d'une ligne : l'unité, dont nl est l'id et dont fr et en sont le nom. */
function sourceOf(C, id) {
  const u = C.RAW.units.find(x => x.id === id);
  if (!u) return undefined;
  return { id, nl: id, fr: u.name.fr, en: u.name.en, unit: id, copies: [] };
}

/* Split : les unités sans texte, plus les ids nommés (ctx.ids), deux par lot. */
function split(C, ctx) {
  const T = rules(ctx.repo), units = C.RAW.units, have = C.NL.content.byDutch.texts || {};
  const named = new Set((ctx && ctx.ids) || []), batches = {};
  const G = C.NL.gloss, line = s => [s.nl, s.id, G.of(s, 'en'), G.of(s, 'fr')].join('\t');
  const index = new Map(units.map((x, i) => [x.id, i]));
  units.forEach((u, ui) => {
    if (Object.prototype.hasOwnProperty.call(have, u.id) && !named.has(u.id)) return;
    const b = batchOf(ui, units.length);
    (batches[b] = batches[b] || []).push({
      id: u.id, unit: ui + 1, name: { fr: u.name.fr, en: u.name.en }, nlName: u.nlName, blurb: u.blurb,
      words: { min: ui < T.LIMITS.shortUnits ? T.LIMITS.minShort : T.LIMITS.min, max: T.LIMITS.max, outside: T.LIMITS.glossed },
      taught: C.sources.filter(s => index.get(s.unit) <= ui).map(line),
      later: C.sources.filter(s => index.get(s.unit) > ui).map(line)
    });
  });
  return Object.keys(batches).map(b => ({ batch: b, rows: batches[b] }));
}

function check(row, input, ctx) {
  const C = ctx.course(), T = rules(ctx.repo);
  return T.problems(row.sentences, input.unit - 1, T.facts(C.NL, ctx.repo));
}

const merge = row => ({ texts: row.sentences.map(s => ({ nl: s.nl, fr: s.fr, en: s.en, words: s.words.slice() })) });

module.exports = {
  stamp: ['meaning'],
  fields: ['sentences'],
  tables: ['texts'],
  split, check, merge, sourceOf,
  readWhole: () => 'a text written for the course',
  PER
};
```

  Create `tools/content/texts-page.js`:

```js
/* La page des textes : chaque texte écrit d'un espace de travail, entier, pour la porte où le
   mainteneur les lit tous (D15, D34). Les textes ne sont pas encore dans texts.js : l'outil de
   lecture, qui montre les tables à HEAD, n'en montrerait rien.
     node tools/content/texts-page.js <dépôt> <espace de travail>
   Lit <espace de travail>/drafts/texts, unité par unité dans l'ordre du cours : chaque phrase en
   néerlandais (jetons non remplis), en anglais et en français ; puis les mots hors des unités 1 à n,
   chacun avec son sens. N'écrit rien. Sort avec 1, et ses lignes « fail », quand le genre n'est pas
   lisible (un lot qui ne passe pas Check, une ligne non réglée). Ses lignes sont du Markdown, en
   anglais, comme celles de l'outil de lecture. */
const path = require('path');
const kit = require('./lib/kit');
const { course } = require('./lib/course');

const USAGE = 'usage: node tools/content/texts-page.js <repo> <WS>';
const [repo, ws, more] = process.argv.slice(2);
if (!repo || !ws || more !== undefined) { console.log(USAGE); process.exit(1); }

function page() {
  const r = kit.readKind(repo, path.join(path.resolve(ws), 'drafts', 'texts'));
  const fails = r.lines.filter(l => /^fail /.test(l));
  r.rows.filter(x => x.why).forEach(x => fails.push('fail texts ' + x.input.id + ': unsettled, ' + x.why));
  if (fails.length) return { ok: false, lines: fails };
  const C = course(repo), G = C.NL.gloss, T = require(path.join(path.resolve(repo), 'test', 'lib', 'texts'));
  const K = T.facts(C.NL, path.resolve(repo));
  const pair = o => ['en', 'fr'].map(l => (typeof o === 'string' ? G.of(C.NL.content.byId(o), l) : o[l])).join(' · ');
  const rows = r.rows.slice().sort((a, b) => a.input.unit - b.input.unit);
  const lines = ['# Texts', '', rows.length + ' texts: ' + rows.filter(x => x.row).length + ' taken, ' + rows.filter(x => x.drop).length + ' dropped. Each in full, its Dutch with its tokens unfilled, then its English and its French, then the words outside its units.'];
  rows.forEach(x => {
    const i = x.input, s = (x.row || x.dropped || {}).sentences || [];
    lines.push('', '## Unit ' + i.unit + ': ' + i.name.en + ' · ' + i.name.fr + ' (' + i.id + ')', '');
    const c = T.count(s, i.unit - 1, K);
    lines.push((x.drop ? 'Dropped' : 'Taken') + (x.ruling ? ', ruled ' + x.ruling.ruling + ' on ' + x.ruling.date + (x.ruling.words ? ': ' + x.ruling.words : '') : '') +
      '. ' + c.words + ' words, ' + c.outside.length + ' outside units 1 to ' + i.unit + '.');
    if (x.row && x.row.unsure) lines.push('', 'Unsure: ' + x.row.unsure);
    lines.push('');
    s.forEach((e, k) => { lines.push((k + 1) + '. ' + e.nl, '   - ' + e.en, '   - ' + e.fr); });
    const glossed = [];
    s.forEach(e => K.textWords(e.nl).forEach((w, k) => {
      const ref = e.words[k];
      const key = typeof ref === 'string' ? 'item:' + ref : ref ? 'gloss:' + w.toLowerCase() : '';
      if (c.outside.indexOf(key) < 0 || glossed.some(g => g.key === key)) return;
      glossed.push({ key, line: '- `' + w + '`: ' + (typeof ref === 'string' ? ref + ', unit ' + (K.items.get(ref).ui + 1) + ', ' : 'own gloss, ') + pair(ref) });
    }));
    if (glossed.length) lines.push('', 'Outside its units:', '');
    glossed.forEach(g => lines.push(g.line));
  });
  return { ok: true, lines };
}

try {
  const out = page();
  out.lines.forEach(l => console.log(l));
  process.exit(out.ok ? 0 : 1);
} catch (e) { console.log('fail texts-page -: ' + e.message); process.exit(1); }
```

- [ ] **Step 4: Run `node test/tools/fanout.js .` and see it pass.** Measured (60 s), among the output,
  `  genre texts    34 unités en 17 lots, un texte écrit, 40 mots`, and the last line `783 contrôles, KIT CONFORME`.

- [ ] **Step 5: Split the real course once, and commit.** Run
  `node tools/content/split.js . "<WS>/tmp/split/texts"` (a throwaway directory, whose last name is the kind's, as
  the kit reads the kind from it: task 4 splits into
  `<WS>/drafts/texts` itself). Measured: 17 lines, `units-1-2 2` to `units-33-34 2`, exit 0; each `input.json` about
  142 KB; `units-1-2`'s rows are `overleven` (38 lines in `taught`, 1098 in `later`) and `ikengij` (74 and 1062).
  Write the 17 lines in your report. Then `git add tools/content/kinds/texts.js tools/content/texts-page.js test/tools/fanout.js`
  and `git commit -m "feat(kit): the texts kind and its reading page (#12)"`.

Done when: `node test/tools/fanout.js .` prints `KIT CONFORME` with the `genre texts` line, and Split cuts 17
batches of 2 on the real course.


### Task 3: The Lezen screen

Class: mechanical
Ticket: #12
Promises: none
Why: D38 sets the screen: a route `lezen` under « Meer », the 34 texts listed by unit, an open one read and a locked
one saying which unit opens it; inside a text, every word tapped for its gloss in the display language, each
sentence's translation behind a tap, a read-aloud button only with a Dutch or Flemish voice, and one count, « N texts
open ». D37 keeps it outside the scheduler: what is unfolded lives in the screen's closure and nowhere else. The
table is still empty here, so `test/screens.js` sets three texts into it for its own run and puts the table back.
`test/lang.js` reads every text of the table the same way, with every glossed word tapped; after task 5 that is the
34 texts. The sweep in Edge gains the screen and an open text, and skips `<html>` (call 6).
Files:
- Create: `src/ui/lezen.js`
- Modify: `build.sh`, `SRC`: `src/ui/lezen.js` after `src/ui/library.js` (`:51`)
- Modify: `src/core/fr.js` and `src/core/en.js`: twelve keys `read…` after `sheetsAll` (`:215`, `:214`)
- Modify: `src/ui/shell.js`, `UNDER_MEER` (`:25`); `src/ui/home.js`, a tile in « Meer » after the mistakes' (`:170`)
- Modify: `styles.css`, a block `lezen` before `spiekbriefjes` (`:413`)
- Modify: `tools/learner-pass/sweep.js`: `SKIP` (`:11-12`), `contexts` (`:21`), a context `lezen-text` (`:25`)
- Test: `test/screens.js`, a block `LEZEN` before the closing count (`:782`); `test/lib/screens.js`, `'lezen'` at the
  end of `SCREENS`; `test/tools/learner-pass.js`, a pin after the sweep's (`:118`); `test/lang.js`, a step 9 at the
  end of `views` (`:147`); `test/lib/prose.js`, `'unitTexts'` in `COLLECTIONS` (`:18`)
- Build writes: `index.html`, `artifact.html`
Interfaces:
- Consumes: `NL.content.texts()` and `NL.content.textOpen(uid)` (task 1); `NL.gloss.of`, `NL.gloss.attr`,
  `NL.gloss.langAttr`; `NL.speech.canSpeak()` and `NL.speech.voiceInfo().quality` (`'be'` or `'nl'` for a Dutch
  voice); `NL.ex.ICON.speaker`; `NL.ui.go`, `NL.ui.render`, `NL.ui.I.back`; the classes `card lead slim`,
  `eyebrow`, `cards`, `tile-card`, `tc-icon`, `tc-body`, `tc-cta`, `backlink`, `speaker tiny`.
- Produces: `NL.screens.lezen` (`render(id)`, `click(el, d)`; `data-unit`, `data-act="word"` with `data-s` and
  `data-w`, `data-act="tr"` with `data-s`), and the keys `readEyebrow`, `readTitle`, `readBody`, `readOpen(n)`,
  `readUnit(n)`, `readWords(n)`, `readLocked(n)`, `readLockedLast(n)`, `readAll`, `readHow`, `readShow`, `readHide`.
Notes:
- Apply each block by its content (task 1's Notes).
- `lezen.js` calls neither `NL.state` nor `NL.srs`: a review that finds one is a fault (Review Focus 3).
- `test/lang.js` takes about eight minutes; run it once, after step 4.
- The sweep needs `tools/learner-pass/node_modules` and Edge (`LEARNER_PASS_CHANNEL=msedge`), as the set-up says.
  Without them, report it and go on: gate 7 runs every script.
- Commit message: `feat(lezen): the reading screen, a text per unit under Meer (#12)`.

**The proof.** The replay, on task 2's commit: step 1 applied from this text, step 2 measured, steps 3 to 5 applied
and measured, the sweep in Playwright's Chromium on Linux (not Edge). Before the `html` in `SKIP`, the sweep on the
proving copy (Dark theme left on by an earlier context) printed seven
`PROBLEM: lezen-text: … nothing changed` lines, the first `HTML « Vlaams /* Vlaams — design system. Bottle »
{"theme":"dark"}: nothing changed`, and `7 PROBLEM(S)`.

- [ ] **Step 1: Write the failing checks.** In `test/screens.js`, `test/lib/screens.js` and
  `test/tools/learner-pass.js`:

```diff
--- a/test/screens.js
+++ b/test/screens.js
@@ -780,6 +780,70 @@ NL.state.open().then(async () => {
     console.log('  « meenemen » sous deux ids : ' + c.said + ' dit, ' + miss.length + ' raté, ' + rows + ' ligne « fragile » ; parcours : « ' + head + ' »');
   }
 
+  /* ------------------------------------------------------------------ */
+  console.log('\nLEZEN — un texte par unité, ouvert quand la frontière a passé son unité (D36, D38)');
+  {
+    /* Trois textes posés dans la table pour l'essai : celui de l'unité 1, de l'unité 2 et de la dernière.
+       La table du cours peut être vide (avant le genre texts) : l'écran se lit sur ceux-ci. */
+    const tb = NL.content.unitTexts, keep = Object.assign({}, tb), last = units[units.length - 1];
+    const S1 = { nl: 'Hallo, ik ben {naam}.', fr: 'Bonjour, je suis {naam}.', en: 'Hello, I am {naam}.', words: ['overleven:w0', 'overleven:p0', 'overleven:p0', null] };
+    Object.keys(tb).forEach(k => delete tb[k]);
+    [units[0], units[1], last].forEach(u => { tb[u.id] = [S1, { nl: 'Dank u wel!', fr: 'Merci beaucoup !', en: 'Thank you very much!', words: ['overleven:w5', 'overleven:w5', 'overleven:w5'] }]; });
+    const list = () => text(NL.screens.lezen.render());
+    fresh();
+    ok(list().indexOf(t.readOpen(0)) >= 0, 'a blank account does not say « ' + t.readOpen(0) + ' »: ' + list().slice(0, 120));
+    ok(list().indexOf(t.readLocked(2)) >= 0 && list().indexOf(t.readLockedLast(units.length)) >= 0, 'a locked text does not say which unit opens it: ' + list());
+    ok(NL.screens.lezen.render().indexOf('data-unit=') < 0, 'a locked text can be opened');
+    ok(text(NL.screens.lezen.render(units[0].id)).indexOf(t.readAll) < 0, 'the text of unit 1 opens on a blank account');
+    /* Unité 1 acquise : son texte s'ouvre, celui de l'unité 2 attend. */
+    NL.content.itemsOf(units[0].id).forEach(it => put(it, 6, T0 + 30 * DAY)); NL.content.refresh();
+    ok(NL.content.textOpen(units[0].id) && !NL.content.textOpen(units[1].id), 'with unit 1 done, the text of unit 1 is not alone open');
+    ok(list().indexOf(t.readOpen(1)) >= 0, 'with unit 1 done, the list does not say « ' + t.readOpen(1) + ' »');
+    read('lezen', NL.screens.lezen.render(), 'un texte ouvert');
+    NL.ui.go('lezen', units[0].id);
+    const view = () => B.app.innerHTML;
+    read('lezen/' + units[0].id, view(), 'texte');
+    ok(require('./lib/langs').joined(view()).indexOf(NL.content.texts()[0].sentences[0].nl) >= 0, 'the text does not show its Dutch, filled: ' + text(view()));
+    ok(/\{naam\}/.test(view()) === false, 'the text shows a token unfilled');
+    ok((view().match(/data-act="word"/g) || []).length === 7, 'the text does not offer each of its 7 words to tap');
+    ok(view().indexOf('data-say=') >= 0, 'with a Flemish voice, a sentence has no read-aloud button');
+    /* Sans voix néerlandaise, pas de bouton (D38) : la voix trouvée est française, ou il n'y en a pas. */
+    const vi = NL.speech.voiceInfo;
+    ['none', 'unknown'].forEach(q => {
+      NL.speech.voiceInfo = () => Object.assign({}, vi(), { quality: q });
+      ok(NL.screens.lezen.render(units[0].id).indexOf('data-say=') < 0, 'with voice quality « ' + q + ' », a sentence still has a read-aloud button');
+    });
+    NL.speech.voiceInfo = vi;
+    /* Un mot touché montre son sens dans la langue d'affichage ; touché encore, il se replie. */
+    const tap = d => { B.tap(d); return true; };
+    ok(view().indexOf('data-act="word" data-s="0" data-w="0"') >= 0, 'the first word has no button');
+    tap({ act: 'word', s: '0', w: '0' });
+    ok(text(view()).indexOf(NL.gloss.of(NL.content.byId('overleven:w0'))) >= 0, 'a tapped word does not show its meaning « ' + NL.gloss.of(NL.content.byId('overleven:w0')) + ' »');
+    tap({ act: 'word', s: '0', w: '0' });
+    ok(view().indexOf('lz-gloss') < 0, 'a word tapped twice keeps its meaning open');
+    const tr = NL.gloss.of(NL.content.texts()[0].sentences[0]);
+    ok(text(view()).indexOf(tr) < 0 && tap({ act: 'tr', s: '0' }) && text(view()).indexOf(tr) >= 0, 'the translation « ' + tr + ' » is not behind a tap');
+    ok(text(view()).indexOf(t.readHide) >= 0, 'an open translation does not offer to hide it');
+    /* La traduction et le mot touché suivent la langue d'affichage : en français, puis de retour en anglais. */
+    const s0 = NL.content.texts()[0].sentences[0];
+    tap({ act: 'word', s: '0', w: '0' });
+    ['fr', 'en'].forEach(l => {
+      NL.state.setMeta({ displayLang: l }); NL.lang.apply();
+      NL.ui.go('lezen', units[0].id);
+      const other = l === 'fr' ? 'en' : 'fr', w0 = NL.content.byId('overleven:w0');
+      ok(text(view()).indexOf(s0[l]) >= 0 && text(view()).indexOf(s0[other]) < 0, 'in ' + l + ', the open translation is not « ' + s0[l] + ' » alone: ' + text(view()));
+      ok(text(view()).indexOf(NL.gloss.of(w0, l)) >= 0 && text(view()).indexOf(NL.t.readHide) >= 0, 'in ' + l + ', the tapped word or the button is not in ' + l);
+    });
+    tap({ act: 'word', s: '0', w: '0' });
+    NL.ui.go('meer');
+    ok(text(B.app.innerHTML).indexOf(t.readOpen(1)) >= 0, 'Meer does not say « ' + t.readOpen(1) + ' » on its tile');
+    /* Le cours fini : tous ouverts, celui de la dernière unité aussi. */
+    fresh(); all.forEach(it => put(it, 6, T0 + 30 * DAY)); NL.content.refresh();
+    ok(list().indexOf(t.readOpen(3)) >= 0, 'with the course done, the list does not say « ' + t.readOpen(3) + ' »');
+    Object.keys(tb).forEach(k => delete tb[k]); Object.assign(tb, keep); NL.content.refresh();
+    console.log('  3 textes posés : fermés, un ouvert, tous ouverts ; un mot touché, une traduction dépliée');
+  }
+
   console.log('\n' + checks + ' checks, ' + (fails ? fails + ' FAILED' : 'SCREENS OK'));
   process.exit(fails ? 1 : 0);
 }).catch(e => { console.log('CRASH ' + (e && e.stack || e)); process.exit(1); });
```

```diff
--- a/test/lib/screens.js
+++ b/test/lib/screens.js
@@ -1,3 +1,3 @@
 /* Chaque écran de navigation, dans l'ordre où test/lang.js et test/screens.js les visitent ;
    un écran ajouté à l'app s'ajoute ici, une seule fois. */
-module.exports = { SCREENS: ['vandaag', 'leerpad', 'praten', 'luisteren', 'meer', 'woorden', 'spiek', 'register', 'klanken', 'dehet', 'doctor', 'fouten'] };
+module.exports = { SCREENS: ['vandaag', 'leerpad', 'praten', 'luisteren', 'meer', 'woorden', 'spiek', 'register', 'klanken', 'dehet', 'doctor', 'fouten', 'lezen'] };
```

```diff
--- a/test/tools/learner-pass.js
+++ b/test/tools/learner-pass.js
@@ -116,6 +116,8 @@ function fakeConversation(spec, stuck) {
   const sweep = fs.readFileSync(path.join(ROOT, 'tools', 'learner-pass', 'sweep.js'), 'utf8');
   ok(/const n = await p\.evaluate\([^\n]*\.length, \[CAND, SKIP\]\);/.test(sweep) && /for \(let i = 0; i < n; i\+\+\)/.test(sweep) && !/Math\.(min|max)\(/.test(sweep),
     'sweep.js must walk every tappable thing: the count is the whole list, the loop runs to it, and no Math.min caps it');
+  ok(/const SKIP = '[^'\n]*, html';/.test(sweep),
+    'sweep.js must skip <html>: with a Dark or Light theme it carries data-theme, and the data-sweep mark set on it stayed there');
 
   console.log('\n' + checks + ' checks, ' + (fails ? fails + ' FAILED' : 'LEARNER PASS TOOLS OK'));
   process.exit(fails ? 1 : 0);
```

- [ ] **Step 2: Run the two suites and see them fail.** `node test/screens.js .`, measured, exit 1: five lines
  `  FAIL: lezen (compte neuf) threw: Cannot read properties of undefined (reading 'render')` (then `mi-parcours`,
  `cours fini`, `budget épuisé`, and `  FAIL: lezen throws: …`), then
  `CRASH TypeError: Cannot read properties of undefined (reading 'render')`. `node test/tools/learner-pass.js .`:
  `  FAIL: sweep.js must skip <html>: with a Dark or Light theme it carries data-theme, and the data-sweep mark set on it stayed there`
  and `23 checks, 1 FAILED`.

- [ ] **Step 3: Write the screen.** Create `src/ui/lezen.js`:

```js
/* Lezen : le texte de chaque unité (D34–D38). La liste dit lequel est ouvert et lequel attend ; un
   texte se lit phrase à phrase, chaque mot se touche pour son sens, chaque phrase pour sa traduction,
   et se fait lire quand l'appareil a une voix néerlandaise. Rien n'est noté, rien n'est écrit (D37) :
   ce qui est déplié ne vit que dans cet écran. */
(function () {
  const U = NL.util, esc = U.esc, ICON = NL.ex.ICON;
  /* Le mot touché ('phrase.mot') et les phrases dont la traduction est montrée, pour le texte ouvert. */
  let open = null, word = null, shown = {};
  const voice = () => { const q = NL.speech.canSpeak() ? NL.speech.voiceInfo().quality : 'none'; return q === 'be' || q === 'nl'; };

  /* Le sens d'un mot : celui de l'élément du cours qu'il nomme, ou la glose du texte. */
  function sense(ref) {
    const x = typeof ref === 'string' ? NL.content.byId(ref) : ref;
    return x ? '<i' + NL.gloss.langAttr(x) + '>' + esc(NL.gloss.of(x)) + '</i>' : '';
  }

  function sentence(s, k, say) {
    let w = -1;
    const body = s.parts.map(p => {
      if (typeof p === 'string') return esc(p);
      w++;
      const on = word === k + '.' + w;
      return '<button class="lz-w' + (on ? ' on' : '') + '" data-act="word" data-s="' + k + '" data-w="' + w + '">' + esc(p.nl) + '</button>';
    }).join('');
    const tapped = word && word.split('.')[0] === String(k) ? s.parts.filter(p => typeof p !== 'string')[+word.split('.')[1]] : null;
    return '<div class="lz-s">' +
      '<p class="lz-nl"' + NL.gloss.attr('nl') + '>' + body + '</p>' +
      (tapped && tapped.ref ? '<p class="lz-gloss"><b' + NL.gloss.attr('nl') + '>' + esc(tapped.nl) + '</b> ' + sense(tapped.ref) + '</p>' : '') +
      (tapped && !tapped.ref ? '<p class="lz-gloss"><b' + NL.gloss.attr('nl') + '>' + esc(tapped.nl) + '</b></p>' : '') +
      '<div class="lz-tools">' +
      (say ? '<button class="speaker tiny" data-say="' + esc(s.nl) + '" aria-label="' + NL.t.listen + '">' + ICON.speaker(17) + '</button>' : '') +
      '<button class="lz-tr" data-act="tr" data-s="' + k + '">' + (shown[k] ? NL.t.readHide : NL.t.readShow) + '</button>' +
      '</div>' +
      (shown[k] ? '<p class="lz-trans"' + NL.gloss.langAttr(s) + '>' + esc(NL.gloss.of(s)) + '</p>' : '') +
      '</div>';
  }

  NL.screens.lezen = {
    render(id) {
      const all = NL.content.texts(), units = NL.content.units;
      const name = uid => NL.gloss.of(units.find(u => u.id === uid).name);
      if (id !== open) { open = id || null; word = null; shown = {}; }
      const t = id && NL.content.textOpen(id) ? all.find(x => x.unit === id) : null;
      if (t) {
        const say = voice();
        return '<div class="wrap">' +
          '<button class="backlink" data-go="lezen">' + NL.ui.I.back + ' ' + NL.t.readAll + '</button>' +
          '<section class="card lead slim"><span class="eyebrow">' + NL.t.readUnit(t.n) + '</span>' +
          '<h1>' + esc(name(t.unit)) + '</h1><p>' + NL.t.readHow + '</p></section>' +
          '<section class="card lz-text">' + t.sentences.map((s, k) => sentence(s, k, say)).join('') + '</section>' +
          '</div>';
      }
      const n = all.filter(x => NL.content.textOpen(x.unit)).length, last = units.length;
      return '<div class="wrap">' +
        '<section class="card lead slim"><span class="eyebrow">' + NL.t.readEyebrow + '</span>' +
        '<h1>' + NL.t.readTitle + '</h1>' +
        '<p>' + NL.t.readBody + '</p><p class="lz-count"><b>' + NL.t.readOpen(n) + '</b></p></section>' +
        '<div class="cards">' + all.map(x => {
          const on = NL.content.textOpen(x.unit);
          return '<button class="tile-card' + (on ? '' : ' lz-locked') + '"' + (on ? ' data-unit="' + x.unit + '"' : ' disabled') + '>' +
            '<span class="tc-icon">' + (on ? '\u{1F4D6}' : '\u{1F512}') + '</span>' +
            '<span class="tc-body"><b>' + NL.t.readUnit(x.n) + ' · ' + esc(name(x.unit)) + '</b><i>' +
            (on ? NL.t.readWords(x.words) : x.n < last ? NL.t.readLocked(x.n + 1) : NL.t.readLockedLast(x.n)) + '</i></span>' +
            (on ? '<span class="tc-cta">' + NL.t.open + '</span>' : '') + '</button>';
        }).join('') + '</div></div>';
    },
    click(el, d) {
      if (d.unit) { NL.ui.go('lezen', d.unit); return; }
      if (d.act === 'word') { const k = d.s + '.' + d.w; word = word === k ? null : k; NL.ui.render(); return; }
      if (d.act === 'tr') { shown[d.s] = !shown[d.s]; NL.ui.render(); }
    }
  };
})();
```

  In `build.sh`'s `SRC`, after the line `src/ui/library.js`, add the line `src/ui/lezen.js`. Then:

```diff
--- a/src/core/fr.js
+++ b/src/core/fr.js
@@ -213,6 +213,19 @@ NL.tables.fr = {
   sheetsTitle: 'Pour le couloir',
   sheetsBody: 'Huit fiches à ouvrir trente secondes avant d’en avoir besoin. Touche une ligne pour l’entendre.',
   sheetsAll: 'Toutes les antisèches',
+  /* Lezen (D38) : un texte par unité. Un compte, jamais un pourcentage. */
+  readEyebrow: 'Lecture',
+  readTitle: 'Un texte par unité',
+  readBody: 'Chaque texte n’emploie que ce que son unité et celles d’avant enseignent, à cinq mots près, glosés. Il s’ouvre quand le cours a dépassé son unité.',
+  readOpen: n => n + (n === 1 ? ' texte ouvert' : ' textes ouverts'),
+  readUnit: n => 'Unité ' + n,
+  readWords: n => n + ' mots',
+  readLocked: n => 'S’ouvre avec l’unité ' + n,
+  readLockedLast: n => 'S’ouvre une fois l’unité ' + n + ' acquise',
+  readAll: 'Tous les textes',
+  readHow: 'Touche un mot pour son sens, et le bouton sous une phrase pour sa traduction.',
+  readShow: 'Traduction',
+  readHide: 'Masquer la traduction',
 
   /* --- registre et sons --- */
   regEyebrow: 'Standard et flamand',
```

```diff
--- a/src/core/en.js
+++ b/src/core/en.js
@@ -212,6 +212,19 @@ NL.tables.en = {
   sheetsTitle: 'For the corridor',
   sheetsBody: 'Eight sheets to open thirty seconds before you need them. Tap a line to hear it.',
   sheetsAll: 'All the reference sheets',
+  /* Lezen (D38): one text per unit. A count, never a percentage. */
+  readEyebrow: 'Reading',
+  readTitle: 'One text per unit',
+  readBody: 'Each text uses only what its unit and the ones before it teach, give or take five glossed words. It opens once the course has passed its unit.',
+  readOpen: n => n + (n === 1 ? ' text open' : ' texts open'),
+  readUnit: n => 'Unit ' + n,
+  readWords: n => n + ' words',
+  readLocked: n => 'Opens with unit ' + n,
+  readLockedLast: n => 'Opens once unit ' + n + ' is done',
+  readAll: 'All the texts',
+  readHow: 'Tap a word for its meaning, and the button under a sentence for its translation.',
+  readShow: 'Translation',
+  readHide: 'Hide the translation',
 
   /* --- registre et sons --- */
   regEyebrow: 'Standard and Flemish',
```

```diff
--- a/src/ui/shell.js
+++ b/src/ui/shell.js
@@ -22,7 +22,7 @@ NL.ui = (function () {
     luisteren: '<path d="M4 13.5a8 8 0 0 1 16 0M4 13.5v3a2.5 2.5 0 0 0 5 0v-3M20 13.5v3a2.5 2.5 0 0 1-5 0v-3"/>',
     meer: '<circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/>'
   };
-  const UNDER_MEER = ['woorden', 'spiek', 'register', 'klanken', 'doctor', 'dehet', 'fouten'];
+  const UNDER_MEER = ['woorden', 'spiek', 'register', 'klanken', 'doctor', 'dehet', 'fouten', 'lezen'];
   const FULLSCREEN = { sessie: 1, scenario: 1, doctor: 1, compte: 1 };
   /* Les écrans où un changement de langue attend, et son avis avec lui. */
   const LANG_WAITS = { sessie: 1, scenario: 1 };
```

```diff
--- a/src/ui/home.js
+++ b/src/ui/home.js
@@ -168,6 +168,7 @@
         defiTile(m) +
         tile('\u{1F4D2}', t.wordsEyebrow, t.wordsTile(cp.met, cp.produce), 'go', 'woorden') +
         tile('\u{1F3AF}', t.missEyebrow, t.missTile(NL.srs.mistakes().length), 'go', 'fouten') +
+        tile('\u{1F4D6}', t.readEyebrow, t.readOpen(NL.content.texts().filter(x => NL.content.textOpen(x.unit)).length), 'go', 'lezen') +
         tile('\u{1F4CB}', t.sheetsEyebrow, t.sheetsTitle, 'go', 'spiek') +
         tile('\u{1F1E7}\u{1F1EA}', t.regEyebrow, t.regTitle, 'go', 'register') +
         tile('\u{1F444}', t.soundsEyebrow, t.soundsTitle, 'go', 'klanken') +
```

```diff
--- a/styles.css
+++ b/styles.css
@@ -410,6 +410,19 @@ h1,h2,h3,h4,h5{font-family:var(--display);font-weight:700;letter-spacing:-.02em;
 .add-form .textin{font-size:15px;padding:11px 13px}
 .row{display:flex;gap:9px}
 
+/* ---------- lezen ---------- */
+.lz-text{display:flex;flex-direction:column;gap:18px}
+.lz-nl{font-size:19px;line-height:1.7;margin:0}
+.lz-w{font:inherit;color:inherit;background:none;border:0;padding:0 1px;border-radius:4px;cursor:pointer}
+.lz-w.on{background:var(--groen);color:#fff}
+.lz-gloss{margin:6px 0 0;font-size:14.5px;color:var(--ink-2)}
+.lz-gloss i{margin-left:6px}
+.lz-tools{display:flex;align-items:center;gap:10px;margin-top:6px}
+.lz-tr{font-size:13px;color:var(--groen);background:none;border:0;padding:4px 0;cursor:pointer}
+.lz-trans{margin:4px 0 0;font-size:15px;color:var(--ink-2)}
+.lz-count{margin-top:6px}
+.tile-card.lz-locked{opacity:.6;cursor:default}
+
 /* ---------- spiekbriefjes ---------- */
 .backlink{display:inline-flex;align-items:center;gap:6px;font-size:13.5px;color:var(--ink-3);padding:4px 0 12px}
 .backlink:hover{color:var(--groen)}
```

```diff
--- a/tools/learner-pass/sweep.js
+++ b/tools/learner-pass/sweep.js
@@ -8,8 +8,10 @@ const { playSession } = require('./session');
 const DIR = path.join(SHOTS, 'sweep');
 fs.mkdirSync(DIR, { recursive: true });
 const CAND = 'button, a[href], select, input[type=checkbox], input[type=radio], [data-go], [data-act], [data-sheet], [data-unit], [data-scn], [data-clip], [data-sheetid], [data-say], [data-theme], [data-pace], [data-toggle], [data-display-lang], [data-step], [data-choice], [data-del], [data-add], [data-rec], [data-close]';
-/* Ce qui effacerait la base ou quitterait la page : pas touché. */
-const SKIP = '[data-reset-yes], [data-import], [data-quit-yes]';
+/* Ce qui effacerait la base ou quitterait la page : pas touché. Ni <html> : avec le thème Sombre ou
+   Clair il porte data-theme, et la marque data-sweep posée sur lui y restait, chaque toucher suivant
+   le visait lui. */
+const SKIP = '[data-reset-yes], [data-import], [data-quit-yes], html';
 
 (async () => {
   const A = await open();
@@ -18,11 +20,14 @@ const SKIP = '[data-reset-yes], [data-import], [data-quit-yes]';
   await playSession(p, 'sweep-history', { wrongEvery: 4 });
   await p.evaluate(() => { NL.screens.sessie.abandon(); NL.ui.go('vandaag'); });
 
-  const contexts = ['vandaag', 'leerpad', 'meer', 'praten', 'luisteren', 'woorden', 'spiek', 'register', 'dehet', 'klanken', 'fouten', 'doctor', 'compte']
+  const contexts = ['vandaag', 'leerpad', 'meer', 'praten', 'luisteren', 'woorden', 'spiek', 'register', 'dehet', 'klanken', 'fouten', 'doctor', 'compte', 'lezen']
     .map(r => ({ name: r, setup: 'NL.ui.go(' + JSON.stringify(r) + ')' }));
   contexts.push({ name: 'scenario', setup: "NL.ui.go('scenario', 's-bakker')" });
   contexts.push({ name: 'sheet-instellingen', setup: "NL.ui.go('vandaag'); NL.ui.openSheet('instellingen')" });
   contexts.push({ name: 'spiek-redden', setup: "NL.ui.go('spiek', 'redden')" });
+  /* Le premier texte ouvert de Lezen ; s'il n'y en a pas, la liste, dont les cartes fermées sont
+     désactivées et passées. */
+  contexts.push({ name: 'lezen-text', setup: "const x = NL.content.texts().find(t => NL.content.textOpen(t.unit)); NL.ui.go('lezen', x ? x.unit : null)" });
 
   /* L'empreinte de tout ce qu'un toucher peut changer : la page, l'adresse, la voix, le focus. */
   const sig = () => p.evaluate(() => {
```

  And the language guard, which reads every text of the table on the screen:

```diff
--- a/test/lib/prose.js
+++ b/test/lib/prose.js
@@ -15,7 +15,7 @@
 /* Les champs de texte libre du cours — ceux qui deviennent { fr, en } — et les
    collections où ils vivent. Une seule liste, pour toutes les suites. */
 const PROSE = ['name', 'blurb', 'note', 'title', 'rule', 'explain', 'ask', 'what', 'h', 'place', 'outro', 'hint'];
-const COLLECTIONS = ['units', 'patterns', 'openTasks', 'register', 'hetRules', 'deRules', 'sheets', 'scenarios'];
+const COLLECTIONS = ['units', 'patterns', 'openTasks', 'unitTexts', 'register', 'hetRules', 'deRules', 'sheets', 'scenarios'];
 
 /* Un anglais lu : une chaîne non vide, pas un trou. */
 const has = x => typeof x === 'string' && x.trim() !== '';
```

```diff
--- a/test/lang.js
+++ b/test/lang.js
@@ -145,6 +145,21 @@ function views(B, visit, whole) {
     }
     if (whole) ok(shown.size === all.length, 'les séances de l’échelon ' + r + ' montrent ' + shown.size + ' éléments sur ' + all.length);
   }
+
+  /* 9. Chaque texte de Lezen (D38), le cours fini : la liste, puis chaque texte, son premier mot touché
+     et la traduction de chaque phrase dépliée. Les gloses propres d'un texte et ses traductions sont de
+     la prose du cours (unitTexts, test/lib/prose.js). */
+  fresh();
+  builtIn().forEach(it => put(it, 6));
+  NL.content.refresh();
+  NL.ui.go('lezen'); visit('lezen/tous', html());
+  NL.content.texts().forEach(x => {
+    NL.ui.go('lezen', x.unit);
+    x.sentences.forEach((s, k) => B.tap({ act: 'tr', s: String(k) }));
+    x.sentences.forEach((s, k) => s.parts.forEach((p, w) => { if (typeof p !== 'string' && p.ref && typeof p.ref === 'object') { B.tap({ act: 'word', s: String(k), w: String(s.parts.slice(0, w).filter(q => typeof q !== 'string').length) }); visit('lezen/' + x.unit + '/' + k + '.' + w, html()); } }));
+    B.tap({ act: 'word', s: '0', w: '0' });
+    visit('lezen/' + x.unit, html());
+  });
 }
 
 /* 3. Toute l'interface vit dans la table de texte. Deux contrôles :
```

- [ ] **Step 4: Build and run the suites.** `sh build.sh`, then each alone:
  - `node test/screens.js .`: measured, the block's lines
    `LEZEN — un texte par unité, ouvert quand la frontière a passé son unité (D36, D38)` and
    `  3 textes posés : fermés, un ouvert, tous ouverts ; un mot touché, une traduction dépliée`, and the last line
    `1051 checks, SCREENS OK`.
  - `node test/tools/learner-pass.js .`: `23 checks, LEARNER PASS TOOLS OK`.
  - `node test/smoke.js .`: `ALL CHECKS PASSED`.
  - `node test/lang.js .`: the last line `26479 contrôles, LANGUE CONFORME` (measured in 8 min 44 s; with the table empty, step 9 reads no text yet).

- [ ] **Step 5: Sweep once, and commit.** `$env:LEARNER_PASS_CHANNEL='msedge'; node tools/learner-pass/sweep.js .`.
  Measured: `TAPPABLE PER SCREEN (311)`, with `"lezen":6` and `"lezen-text":6` among the counts (the table is empty:
  `lezen-text` falls back to the list), then `EVERY TAP DOES SOMETHING`, exit 0. Write those two lines in your
  report. Then
  `git add src/ui/lezen.js build.sh src/core/fr.js src/core/en.js src/ui/shell.js src/ui/home.js styles.css tools/learner-pass/sweep.js test/screens.js test/lib/screens.js test/tools/learner-pass.js test/lib/prose.js test/lang.js index.html artifact.html`
  and `git commit -m "feat(lezen): the reading screen, a text per unit under Meer (#12)"`.

Done when: `test/screens.js`, `test/tools/learner-pass.js`, `test/smoke.js` and `test/lang.js` pass alone, and the
sweep ends `EVERY TAP DOES SOMETHING`.


### Task 4: FAN texts

Class: fan-out
Ticket: #12
Kind: texts
Drafting after: 1, 2
Split: node tools/content/split.js . "<WS>/drafts/texts"
Check: node tools/content/check.js "<WS>/drafts/texts/<batch>"
Merged by: task 5
Why: D34 writes one text per unit for the course, at most 150 words (40 at least in units 1 to 6, 80 after), in the
course's register, each sentence with its English and French written together. D35 holds each text to its units:
every word an item of units 1 to *n*, except at most five, each glossed, and every word naming the item it is, so
the screen never guesses an inflected form. A drafter writes the two texts of a batch, and two readers on opus read
each whole (D34, D15). The maintainer reads all 34 again at gate 7.

Split, measured in the replay on task 2's commit, on the real course with `texts.js` empty:

```
units-1-2 2
units-3-4 2
units-5-6 2
units-7-8 2
units-9-10 2
units-11-12 2
units-13-14 2
units-15-16 2
units-17-18 2
units-19-20 2
units-21-22 2
units-23-24 2
units-25-26 2
units-27-28 2
units-29-30 2
units-31-32 2
units-33-34 2
```

34 rows, 17 batches, in course order; each `input.json` about 142 KB, about 71 KB a row, since every row carries the whole course's
1136 items once, split between `taught` and `later`. Unit 1 (`overleven`) has 38 lines in `taught`; unit 2
(`ikengij`) 74.

## Format

One row per input row, in `draft.json`, in the input's order:

```json
{"id": "overleven", "stamp": "fa95f000", "sentences": [
 {"nl": "Hallo, ik ben {naam}.", "fr": "Bonjour, je suis {naam}.", "en": "Hello, I am {naam}.",
  "words": ["overleven:w0", "overleven:p0", "overleven:p0", null]},
 {"nl": "Ik spreek nog niet goed Nederlands, maar ik leer graag.",
  "fr": "Je ne parle pas encore bien néerlandais, mais j’apprends volontiers.",
  "en": "I don’t speak Dutch well yet, but I like learning.",
  "words": ["overleven:p7", "overleven:p7", "overleven:p7", "overleven:w12", "overleven:w11", "overleven:p7",
            "vragen:w4", "overleven:p0", "overleven:w21", "overleven:w10"]},
 {"nl": "Mijn buurvrouw helpt mij.", "fr": "Ma voisine m’aide.", "en": "My neighbour helps me.",
  "words": ["ikengij:w21", "thuis:w4", "overleven:w23", "overleven:p9"]}]}
```

These three sentences, as unit 1's row, were checked in the replay on the real course with `texts.js` empty: Check
printed only `fail draft.json overleven: the text has 18 words: at least 40 in unit 1`, as it should for three
sentences. Three words lie outside unit 1: `maar` (`vragen:w4`, unit 13), `Mijn` (`ikengij:w21`, unit 2) and
`buurvrouw` (`thuis:w4`, « de buurvrouw », unit 5). Every refusal named below is a reason `test/lib/texts.js` prints, measured in task 1's broken
texts.

- `id` and `stamp` are copied from the input row, unchanged.
- `sentences`: the text, one sentence per entry, each `{ "nl", "fr", "en", "words" }` and no other key. `nl`, `fr`
  and `en` are each one line with no space at either end.
- Length: the words of `nl` (step below) of all sentences, between the row's `words.min` and `words.max` (40 to 150
  in units 1 to 6, 80 to 150 after). Check prints `the text has N words: at least …` or `… at most 150`.
- The text is a short connected piece on the unit's theme (`name`, `nlName`, `blurb`): a scene, a message, a short
  account, not a list of drill sentences. It speaks to or about `{naam}`, in `{stad}`, at `{bedrijf}` where that
  fits: never a default name (`Tom`, `Gent`, …; Check: `is a default name`, whatever its entry in `words`).
- The course's register (D34): where the course teaches a Flemish form (a line of `taught` with one), the text uses
  it. Check cannot see this; the readers do.
- `words`: one entry per word of `nl`, in order. A word is a token (`{naam}`), or a run of letters and digits joined
  by « ’ » or « - » (`da’s`, `IT-bedrijf`), with a leading « ’ » (`’s morgens`); punctuation and spaces are not
  words. Check prints `words gives one entry per word of nl, N (…)` with the words it reads when the counts differ.
  Each entry is one of:
  - **an item id from `taught` or `later`** (the second field of a line): the item the word is. An inflected form
    names its word (« werkt » names « werken »; « helpt » names « helpen »). A word of a phrase item may name that
    phrase only if the phrase writes it (Check: `which does not write it`). An id must be an item's first listing
    (Check: `which is no item of the course`).
  - **its own gloss `{ "fr": …, "en": … }`**, each one line, for a word no item teaches: « le lutin » / « the
    gnome » for `kabouter`, with the article for a noun, the infinitive for a verb. A word a one-word item teaches,
    alone or with its article (« de buurvrouw » teaches `buurvrouw`), cannot be glossed (Check: `name that item, not
    a gloss of its own`): name the item, even from `later`. Check lets a gloss through for a word only a phrase
    writes; name the phrase instead when it writes the word, and the readers look for it.
  - **`null`** for a token, a number, or a proper name that does not open its sentence. Check refuses `null` on a
    lowercase word (`which is for a token, a number or a name`), on the first word of a sentence, and on a capital
    word a unit up to this one teaches. It accepts `null` on any other capital word inside a sentence: a word that
    is no name but written with a capital passes Check, and the readers look for it.
- Outside the units: an item from `later`, or an own gloss, counts in the five, once per item and once per glossed
  form, however often it appears. At most `words.outside` (5). Check prints `N words are outside units 1 to n (…)`.
- Every Dutch word that is not `null` is a form OpenTaal or `test/data/flemish.tsv` knows (Check: `is not a known
  Dutch form`). If a Flemish form you need is refused, use another sentence: no task of this plan adds a form.
- `fr` and `en` are the same sentence as `nl`, natural in each language, written together; the French says « tu »
  to the learner. The same digits and tokens in all three (Check: `the same numbers and tokens`).
- The typographic apostrophe « ’ » in all three (Check: `straight apostrophe`). No straight quote `"`, no `<` or `>` (Check: `no straight quote and no angle bracket`).
- A Check failure names the sentence and the reason. Fix the row and run Check again until the batch reads `ok`.
- `"unsure": "<why, on one line>"` on a row you are not sure of (a Flemish form, a word whose item you could not
  find, a translation that drifts); the readers look there first. A verdict in `review.json` carries `id` and
  `verdict` only.

## Reader focus

Unsure rows first. Then, for every row, read the text whole:
- Does it read as natural Dutch, in the course's register, a connected piece on its unit's theme? A text of loose
  drill sentences is `dispute: <reason>`.
- Does each word's id name the item that word is? Check sees a phrase that does not write its word, never a word
  named by the wrong word item: « huis » named `…:w3` when `…:w3` is « werken » passes Check, and the screen would
  show the wrong meaning. Open `taught` and `later` and read every id.
- Is each own gloss the word's meaning in this sentence, in both languages, and is it a word no item teaches?
- Are `fr` and `en` the same sentence as `nl`, each natural, neither adding nor dropping a fact, and no Dutch word left
  bare in either (« in het café »; no script reads the texts' translations for it)? Does the French say « tu »?
- Where the course teaches a Flemish form, does the text use it, and no form a Fleming would not say?
- Is anything a learner of this unit could not yet follow beyond the five glossed words (a grammar point far ahead,
  a long subordinate clause in unit 2)? `dispute: <reason>`, with the sentence named.


### Task 5: Merge texts

Class: mechanical
Ticket: #12
Merges: texts (task 4)
Promises: none
Why: task 4's rows are the 34 texts D34 asks for, read whole by two readers each. Merged, `src/content/texts.js`
holds one text per unit, `NL.content.texts()` returns 34, and the screen of task 3 lists them, each opening as the
learner's frontier passes its unit (D36). `test/content.js` holds every merged text to the rules Check already
held its row to, so a FAIL here is a row Check let through. `test/lang.js` then reads every text on the screen, each
translation unfolded and each own gloss tapped (task 3's step 9): the texts' French and English are course prose
(`unitTexts` in `test/lib/prose.js`), and its language checks read them as they read every other prose. Its
guard 6d does not: it reads only the fields it lists (`QUOTED_FIELDS`, `HTML_FIELDS`, `test/lang.js:1106-1121`), and a
text's sentences sit under a unit id.
Files:
- Merge writes: `src/content/texts.js` (34 entries set, under each unit's id)
- Build writes: `index.html`, `artifact.html`
Interfaces:
- Consumes: the accepted rows of `<WS>/drafts/texts/units-1-2` … `units-33-34` (task 4's `draft.json` and
  `review.json`, and `retry.json` and `retry-review.json` where a row was disputed), merged as
  `node tools/content/merge.js . "<WS>/drafts/texts"`; task 2's `merge(row)`, which writes `sentences` as it is.
- Produces: `NL.content.unitTexts` with one entry per merged unit; no new export.
Notes:
- Merge runs once, over every accepted row of the 17 batches in one call. The stamp covers each unit's name
  (`stamp: ['meaning']`, task 2), so a unit renamed since Split makes Merge refuse its row as `stale`, and nothing is
  written. A row fixed after Merge is a new named Split and fan-out of that unit, not a rerun.
- Each merged text moves `test/content.js` by exactly two checks (one that its key is a unit's id, and one for
  the line it adds to `src/content/texts.js`, which the « hoe lang » scan reads line by line, `test/content.js:219-221`;
  a rule of `test/lib/texts.js` adds a check only when it fails) and adds its words to the « textes » line. Measured with one text: `16766` → `16768`.
- Nothing in `test/` pins the number of texts: the « textes » line is printed, not pinned. No document states it
  either, except task 6's, written after this task.
- What neither Check nor lang sees: a word of the course's Dutch left bare in a translation (« Ik drink een koffie in
  het café. » → « au café » is French, « in het café » is not). 6d does not read the texts (Why); the readers
  (task 4's Reader focus) and the maintainer (gate 7) do.
- Commit message: `feat(content): Merge texts: a text for each of the 34 units, in texts.js (#12)`.

**The proof.** The replay, on task 3's commit (`src/content/texts.js` empty), with one hand row standing in for task
4's 34: unit 1's text, written as a drafter would from a named Split
`node tools/content/split.js . "<…>/drafts/texts" overleven` (`units-1-2 1`), the three sentences of task 4's Format
and seven more, 45 words, three outside unit 1, with an all-`keep` `review.json`
(`[{"id": "overleven", "verdict": "keep"}]`). Check: `ok input.json 1 rows`, `ok draft.json 1 rows`,
`ok review.json 1 keep, 0 dispute`. The reading page on that workspace (gate 7's Show) printed `# Texts`,
`1 texts: 1 taken, 0 dropped. …`, `## Unit 1: Survival · Survivre (overleven)`, `Taken. 45 words, 3 outside units 1
to 1.`, the ten sentences each with its English and French, and `Outside its units:` with `maar`
(`vragen:w4, unit 13, but · mais`), `Mijn` (`ikengij:w21, unit 2, my · mon`) and `buurvrouw`
(`thuis:w4, unit 5, female neighbour · la voisine`), exit 0. The hand row proves Merge's lines, the shape of the table it
writes, the per-text amounts and every suite below; the 34-row lines are arithmetic.

- [ ] **Step 1: Keep the before numbers.** `node test/content.js .`, on the branch after task 4's batches are all
  settled and before Merge: exit 0,
  `  textes          0 / 34 unités, 0 mots, 5 mots hors cours au plus chacun` and `<S> contrôles, CONTENU CONFORME`;
  keep `S` for step 4 (16766 in the replay). And `node test/lang.js .`: keep its last line's count `L` (26479 in the
  replay, about nine minutes).

- [ ] **Step 2: Check again, then Merge.** Run `node tools/content/check.js "<WS>/drafts/texts/<batch>"` on each
  of the 17 batches and Merge only when all 17 read `ok` on every file present. A `fail` names a row of task 4:
  stop, `needs ruling` (the row goes back to its drafter; do not edit a row here). Then
  `node tools/content/merge.js . "<WS>/drafts/texts"`. Expected (arithmetic): `ok texts 34 taken, 0 dropped`, then
  `ok texts.js 34 set, 0 removed`. Measured with the hand row: `ok texts 1 taken, 0 dropped`,
  `ok texts.js 1 set, 0 removed`, exit 0, and `git diff --stat` reads `src/content/texts.js | 1 +`: one line per
  text, `  '<unit id>': [{ nl: …, fr: …, en: …, words: [ … ] }, …],`, under the table's header, which Merge keeps. A
  `fail … stale` or `fail … unsettled` line writes nothing: stop, `needs ruling`. A `dropped` above 0 is a unit whose
  row the readers disputed twice: it keeps no text, and the screen lists it as locked for good; say so in the return.

- [ ] **Step 3: Build.** `sh build.sh`: exit 0, last line `built (local only) index.html (<n> bytes), artifact.html
  (<n> bytes)`. Measured with the hand row: `1149680` and `1149066` bytes (`1147769` and `1147155` before it).

- [ ] **Step 4: Run `node test/content.js .`.** Exit 0, with
  `  textes          <t> / 34 unités, <W> mots, 5 mots hors cours au plus chacun` and
  `<S + 2t> contrôles, CONTENU CONFORME`, `t` the `taken` of step 2 (34 when none is dropped) and `W` the texts'
  words together (with 34 texts, at least 6 × 40 + 28 × 80 = 2480 and at most 34 × 150 = 5100). Measured
  with the hand row: `  textes          1 / 34 unités, 45 mots, 5 mots hors cours au plus chacun` and
  `16768 contrôles, CONTENU CONFORME`. A `  FAIL: texte de <unit> (unité <n>) : …` line is a row Check let through:
  stop and report the line.

- [ ] **Step 5: Run `node test/lang.js .`.** Exit 0, no `FAIL`, last line `<n> contrôles, LANGUE CONFORME`, with
  `n` above step 1's `L`: step 9 now reads each text's screen. Measured with the hand row: `26481 contrôles, LANGUE CONFORME` (26479 before; 8 min 53 s), and no `FAIL`. A `FAIL` names a
  screen, a sentence or a gloss in the wrong language: stop and report it (`needs ruling`: the row goes back to its
  drafter).

- [ ] **Step 6: Run the other suites the texts reach, each alone.** `node test/smoke.js .`: `ALL CHECKS PASSED`.
  `node test/screens.js .`: `1051 checks, SCREENS OK` (its `LEZEN` block sets its own three texts and puts the table
  back, so the merged texts move nothing). `node test/tools/fanout.js .`: `783 contrôles, KIT CONFORME` (its copy
  empties `texts.js`, and its relint of the real tables reads the merged one). Measured with the hand row: those
  three lines.

- [ ] **Step 7: Commit.** `git add src/content/texts.js index.html artifact.html`, then the commit message of Notes. `git show --stat HEAD` lists those files and no other.

Done when: Merge printed its two `ok` lines with 0 dropped (or the dropped units are reported); `sh build.sh`,
`node test/content.js .` (« textes » `<t> / 34 unités`), `node test/lang.js .`, `node test/smoke.js .`,
`node test/screens.js .` and `node test/tools/fanout.js .` exit 0; the commit holds the table and both html files.


### Task 6: Docs: the eighth table, Text, À venir, what the tests see and what they cannot

Class: mechanical
Ticket: #12
Promises: none
Why: the design sitting lists the docs this phase owes. CLAUDE.md's list of Merge-written tables gains `texts.js`,
keyed by unit id rather than by an item's Dutch, so that no agent edits a text by hand (D34). GLOSSARY.md gains
**Text**, in the sitting's words. README gains the screen in « Les écrans » and its « À venir » in D39's order.
TESTING.md says what `content.js`, `screens.js` and `tools/fanout.js` now check, and adds the texts to « Ce que les
tests ne voient pas »: Check sees that a word names an item, never that it names the right one, nor whether the
Dutch reads naturally (call 7). ATTRIBUTION.md says the texts are written for the course and carry no licence.
Files:
- Modify: `CLAUDE.md` (the list of Merge-written tables, `:82-89`), `GLOSSARY.md` (**Text** after
  **Conversation**, `:182`), `README.md` (« Les écrans », `:94`; « À venir », `:328-332`), `TESTING.md` (the rows of
  `content.js` `:18`, `screens.js` `:20` and `tools/fanout.js` `:26`; « Ce que les tests ne voient pas », `:156-161`),
  `ATTRIBUTION.md` (a last section)
Interfaces:
- Consumes: the numbers tasks 1 to 5 measured: the bounds (40 and 80 to 150, five outside, `LIMITS` in
  `test/lib/texts.js`), 34 units in 17 batches of two.
- Produces: no code.
Notes:
- Apply each block by its content (task 1's Notes). `TESTING.md`'s rows are one line each: the block adds a clause
  at the end of the line, before its closing ` |`.
- The docs are French except `CLAUDE.md` and `GLOSSARY.md`, which are English (CLAUDE.md: match the file).
- `test/hooks.js` reads `CLAUDE.md` for the suite's duration (`:247`); the block leaves that sentence alone.
- The spec (#12) gains the learner's check of D41 only through the maintainer: this task does not edit it.
- Commit message: `docs: the texts table, Text, Lezen in the README, and what the tests see of the texts (#12)`.

**The proof.** The blocks below were applied to the proving copy (`4064687` with tasks 1 to 3) and to the replay on
task 5's hand-row commit; `node test/hooks.js .` and `node test/smoke.js .` were run after them.

- [ ] **Step 1: Write the docs.**

```diff
--- a/CLAUDE.md
+++ b/CLAUDE.md
@@ -79,14 +79,16 @@ the maintainer answers, runs in sittings.
   exercise never moves the item's rung: a written one, later in the same session, decides.
   « Je ne peux pas parler » lives in the running session and is deliberately not a
   setting. Issue #12 says why, for all three.
-- Seven tables under `src/content/` are written by a kind's Merge (`tools/content/merge.js`)
+- Eight tables under `src/content/` are written by a kind's Merge (`tools/content/merge.js`)
   from accepted rows: `be.js` (kind `flemish`, whose Merge also adds a line to
   `test/data/flemish.tsv` for each new form OpenTaal lacks), `sourced.js` (`examples`, which
   also rewrites `docs/attribution/tatoeba.tsv`, and `examples-gen`), `open.phrases.js` and
   `open.js` (`open`), `notes.js` and `also.js` (`explanations-be`, `explanations`), and
-  `decoys.js` (`explanations-be`). Each is keyed by an item's Dutch as its first listing writes
-  it, tokens unfilled, except `open.js`: the tasks of the grammar rules, keyed by rule id
-  (`g-v2`), which the app reads as `NL.content.openTasks`. Change an entry through its kind's
+  `decoys.js` (`explanations-be`), and `texts.js` (`texts`). Each is keyed by an item's Dutch as
+  its first listing writes it, tokens unfilled, except `open.js`: the tasks of the grammar rules,
+  keyed by rule id (`g-v2`), which the app reads as `NL.content.openTasks`; and `texts.js`: the
+  texts of *Lezen*, one per unit, keyed by unit id (`overleven`), which the app reads as
+  `NL.content.unitTexts`. Change an entry through its kind's
   rows, not by hand: a hand edit leaves no row behind it, and the next Merge of that item
   writes over it. The nine tasks of units 1 to 12 in `open.js` have no rows and no path to
   change yet: the `open` kind's Split refuses them, even named (`test/tools/fanout.js`).
```

```diff
--- a/GLOSSARY.md
+++ b/GLOSSARY.md
@@ -181,6 +181,10 @@ _Avoid_: place, gap, vacancy
 A scripted exchange the learner plays through, one step at a time, in a setting of daily life: the other speaker's lines alternate with the learner's choices. It belongs to a track and to no unit, and the kit's `scenarios` kind drafts it. The code calls it a scenario.
 _Avoid_: dialogue, role-play, scene
 
+**Text**:
+A short passage written for the course, one per unit, read on *Lezen* and graded by nothing.
+_Avoid_: story, article, reading
+
 ### Who the learner is
 
 **Display language**:
```

```diff
--- a/README.md
+++ b/README.md
@@ -92,6 +92,7 @@ hébergé, et **copier/coller** qui marche partout.
 | **Parler** | Six jeux de rôle. Tu choisis ta réplique puis tu la dis. |
 | **Écouter** | Du flamand à vitesse réelle sans texte, plus du shadowing. |
 | **Plus** | Tes mots, les antisèches, standard/flamand, le français caché, les sons, les familles de de/het, le docteur audio. |
+| **Lezen** | Depuis **Plus**. Un texte court par unité, écrit pour le cours, qui s'ouvre quand le parcours a passé son unité. Chaque mot se touche pour son sens, chaque phrase pour sa traduction. Rien n'y est noté. |
 | **Ce qui résiste** | Depuis **Plus**. Les éléments le plus souvent répondus à tort sur les deux derniers mois, le plus raté d'abord, et une séance sur ces éléments seulement. |
 
 ## Le budget quotidien
@@ -327,6 +328,6 @@ Vlaams, réponse libre notée sur rubrique.
 
 **À venir** : les unités 13 à 34 ont tout ce qu'ont les douze premières : leurs mots,
 leurs règles de grammaire, leurs conversations, leurs phrases et leurs exemples,
-leurs formes flamandes, leurs explications et leurs tâches ouvertes (phase 4). La
-suite, dans l'ordre : les écrans *Lezen* et *Missions*, les textes gradués et
-l'écoute longue, puis A2 → B2.
+leurs formes flamandes, leurs explications et leurs tâches ouvertes (phase 4).
+L'écran *Lezen*, un texte par unité (phase 5a). La suite, dans l'ordre : A2, puis
+les *Missions* et l'écoute longue, puis B1 → B2.
```

```diff
--- a/TESTING.md
+++ b/TESTING.md
@@ -15,15 +15,15 @@ n'y a qu'une seule liste. Il faut Node et un `sh` (sous Windows, celui de Git).
 | `helpers.js` | Les aides de `test/lib` dont chaque suite dépend sans les voir : les minuteurs `'held'` du faux navigateur suivent les règles d'un vrai tour (rien ne part avant `B.tick()`, puis tout part dans l'ordre de pose ; `clearTimeout` retire un minuteur avant le tour ou pendant ; un minuteur posé pendant le tour attend le suivant), `B.waiting()` compte ceux qui attendent, une erreur dans l'un d'eux sort de `B.tick()` une fois les autres partis, et un mode de minuteurs inconnu échoue en se nommant ; `onTimerError` ne sert qu'aux minuteurs `'sync'`, dont il reçoit l'erreur que, sans lui, ils ignorent, et échoue en se nommant à côté d'un autre mode ; `prepare` part juste avant `src/app.js`, les autres sources chargées, et échoue sur une page qui ne charge pas `src/app.js` ; `joined()` ôte chaque balise sans rien à sa place, là où `text()` met une espace (`test/lib/langs.js`) |
 | `lang.js` | La langue d'affichage (contrôles 2 à 6) : le cours chargé tel quel puis « apparié » (un anglais factice par sens et par texte), aucune chaîne d'interface hors des deux tables, mêmes clés, même forme, mêmes chiffres et mêmes `{…}` dans `fr.js` et `en.js`, aucun écran qui mêle les langues (et là, les séances montrent tout le cours à chaque échelon, et le contrôle échoue si elles n'y arrivent plus), le réglage, le changement qui attend la fin de la séance et l'avis qui l'annonce (un écran ouvert dans le tour où l'avis s'est levé le montre encore, un écran d'un tour suivant ne le montre plus ; deux avis levés dans un même tour n'attendent qu'un minuteur, et chaque essai part d'un tour fini), ce que la restauration et la remise à zéro gardent, et le néerlandais du cours déclaré comme tel (`lang`), chaque balise prise dans la table de `gloss.js` (`fr`, `en-GB`, `nl-BE`), le sens montré dans l'autre langue marqué comme tel, à l'écran (jusqu'aux exemples d'une règle et aux lignes d'une fiche) et dans chaque exercice du registre, ce que le micro entend déclaré `nl-BE` (le texte provisoire, ce qu'il a entendu, les mots comparés : séance, nazeggen, conversation), la zone où l'on tape une réponse libre déclarée `nl-BE`, au verdict (une phrase du cours y est plantée), sans aucun texte de la page sous elle, attribut compris, et sa consigne à l'écran dans la langue de la page, à la question comme au verdict (#155), la langue où chaque exercice pose et répond (`asks`, `answers` : sur chacun, et lus par le pied, qui en tire la langue de la réponse et la ligne du sens), et ce que chacun dit avoir reçu de la personne (`given`, sur chacun), l'avis sur doctor et compte, la recherche par l'un ou l'autre sens, les mots transparents (2b, 5e : qu'une précision française ne change rien, qu'une précision anglaise garde un faux ami), `wordClass` et `gloss.option` sur des sens à parenthèses, et les guillemets (6d) : ce que la prose du cours et le piège d'un faux ami citent entre « » ou “ ” déclaré `nl-BE` sur chaque écran qui les montre, dans le pied d'une réponse fausse comme ailleurs, le néerlandais d'un titre (`title`, `h`), qui porte `class="nl"` sans guillemets, déclaré `nl-BE` sur chaque écran qui le montre, celui de la page de / het et de sa tuile, le texte de l'apprenant (`{naam}`, `{stad}`, `{bedrijf}`) échappé sur chaque écran qui le montre, et ce qui est cité, jusque dans les tables des sons et des faux amis, relu contre le néerlandais du cours, les exceptions de `QUOTE_OK` chacune avec sa raison, une note de mot ou de phrase relue comme le kit la vérifie (une citation qu'elle fait dans ses deux langues et dont l'orthographe connaît chaque forme est du néerlandais, même hors du cours), et rien d'autre, et le néerlandais du cours qu'une prose laisse nu quand le français et l'anglais l'écrivent tous deux hors de `nl-BE`, les exceptions de `SHARED_OK` chacune avec sa raison, et le gras de la table des sons, lu sur son écran : le néerlandais (l'orthographe du son enseigné, la syllabe accentuée d'un exemple) déclaré `nl-BE`, la lettre ou le mot auquel on compare le son (français, une fois le w anglais) laissé nu et nommé dans `SOUND_OK` avec sa raison (« le u de tu » est le u français, que le contrôle 6 ne prend pas pour du néerlandais), et la tête de chaque ligne, le nom du son, dont seule l'orthographe néerlandaise, celle qu'un exemple de la ligne écrit, est déclarée `nl-BE` (« accent tonique » et le « final » de « -en final » sont du français) ; elle ne voit pas le néerlandais nu qu'un seul côté écrit, ni celui d'une table écrite dans une seule langue (le texte des sons hors de son gras, les faux amis), ni celui que le cours n'enseigne pas, ni un mot anglais cité qui s'écrit comme un mot du cours (« slim », « door »), ni un mot anglais ou français que l'orthographe connaît aussi et qu'une note cite dans ses deux langues (« on », « has ») |
 | `dehet.js` | Chaque nom du cours confronté au Wiktionnaire : `de` ou `het`, sur la fiche **et** dans ses phrases d'exemple ; le cours chargé par `browser.open`, sans `src/app.js`, comme dans les autres suites |
-| `content.js` | L'orthographe contre 410 000 formes néerlandaises, que chaque exercice promis se construise vraiment, que l'exemple de chaque réponse libre coche chacun de ses besoins et que chaque besoin ait sa réponse manquée (`miss`), qui le manque, lui seul, qu'une phrase d'exemple n'emprunte pas de vocabulaire à une unité ultérieure, que la durée s'écrive « hoelang » et jamais « hoe lang » (#128), et qu'un mot ou une phrase listé dans deux unités dise la même chose et ne soit qu'un élément, dont le second listage est un alias ; les tables indexées par le néerlandais (`TABLES`, `src/content/index.js`) : chacune chargée, chaque clé le néerlandais d'un mot ou d'une phrase du cours, et ce qu'une table pose (`be`, `note`, `also`), qu'aucun lexique n'écrit plus ; les phrases sourcées (`src/content/sourced.js`, chargé juste avant `examples.js`) : chaque clé un mot du cours qui n'a pas de phrase écrite à la main, une ou deux phrases à cinq champs (`nl`, `fr`, `en`, `gap`, `src`) d'une ligne chacun, sans blanc autour, `src` le numéro d'une phrase de Tatoeba ou `gen`, un trou que le texte à trous sait cacher, ni jeton ni nom par défaut, chaque phrase de Tatoeba créditée dans `docs/attribution/tatoeba.tsv`, qui ne crédite qu'elles (une traduction écrite pour le cours y vaut « - » dans ses deux colonnes et sa langue dans `adapted`, D17) ; les phrases prises dans Tatoeba pour les unités 13 à 34 (`src/content/phrases.a1c.js`, leur `src` un numéro) : chacune créditée une fois dans `docs/attribution/tatoeba-phrases.tsv`, sous son unité, qui ne crédite qu'elles, dans les mêmes huit colonnes (le contrôle est d'abord essayé sur des crédits plantés) ; aucune forme que le cours n'a pas encore enseignée à l'unité de leur mot, ce mot et sa lacune exceptés, pas même la forme fléchie d'un mot vu (#12, récit 39), et une table d'une seule phrase qui donne à son mot le texte à trous ; le contrôle 5 : chaque id garde son néerlandais, le 6 : l'anglais qui reste dû ; un « u » ou « uw » néerlandais glosé « you » porte « (informal, Flemish u) » quand le français tutoie, « (formal) » sinon ; le français qu'une conversation adresse à l'apprenant (`blurb`, `outro`, la consigne et l'indice d'un tour, la note d'un choix) le tutoie, comme les six premières, et seule la traduction d'un u néerlandais garde « vous » (#135) ; une note de mot ou de phrase qui cite « kunde » à côté d'un « u » cite aussi « kunt ge », dont il est la contraction ; un `<i>` d'une explication de grammaire qui se lit pareil en français et en anglais est du néerlandais, et porte `class="nl"`, que `NL.gloss.prose` déclare `nl-BE` |
+| `content.js` | L'orthographe contre 410 000 formes néerlandaises, que chaque exercice promis se construise vraiment, que l'exemple de chaque réponse libre coche chacun de ses besoins et que chaque besoin ait sa réponse manquée (`miss`), qui le manque, lui seul, qu'une phrase d'exemple n'emprunte pas de vocabulaire à une unité ultérieure, que la durée s'écrive « hoelang » et jamais « hoe lang » (#128), et qu'un mot ou une phrase listé dans deux unités dise la même chose et ne soit qu'un élément, dont le second listage est un alias ; les tables indexées par le néerlandais (`TABLES`, `src/content/index.js`) : chacune chargée, chaque clé le néerlandais d'un mot ou d'une phrase du cours, et ce qu'une table pose (`be`, `note`, `also`), qu'aucun lexique n'écrit plus ; les phrases sourcées (`src/content/sourced.js`, chargé juste avant `examples.js`) : chaque clé un mot du cours qui n'a pas de phrase écrite à la main, une ou deux phrases à cinq champs (`nl`, `fr`, `en`, `gap`, `src`) d'une ligne chacun, sans blanc autour, `src` le numéro d'une phrase de Tatoeba ou `gen`, un trou que le texte à trous sait cacher, ni jeton ni nom par défaut, chaque phrase de Tatoeba créditée dans `docs/attribution/tatoeba.tsv`, qui ne crédite qu'elles (une traduction écrite pour le cours y vaut « - » dans ses deux colonnes et sa langue dans `adapted`, D17) ; les phrases prises dans Tatoeba pour les unités 13 à 34 (`src/content/phrases.a1c.js`, leur `src` un numéro) : chacune créditée une fois dans `docs/attribution/tatoeba-phrases.tsv`, sous son unité, qui ne crédite qu'elles, dans les mêmes huit colonnes (le contrôle est d'abord essayé sur des crédits plantés) ; aucune forme que le cours n'a pas encore enseignée à l'unité de leur mot, ce mot et sa lacune exceptés, pas même la forme fléchie d'un mot vu (#12, récit 39), et une table d'une seule phrase qui donne à son mot le texte à trous ; le contrôle 5 : chaque id garde son néerlandais, le 6 : l'anglais qui reste dû ; un « u » ou « uw » néerlandais glosé « you » porte « (informal, Flemish u) » quand le français tutoie, « (formal) » sinon ; le français qu'une conversation adresse à l'apprenant (`blurb`, `outro`, la consigne et l'indice d'un tour, la note d'un choix) le tutoie, comme les six premières, et seule la traduction d'un u néerlandais garde « vous » (#135) ; une note de mot ou de phrase qui cite « kunde » à côté d'un « u » cite aussi « kunt ge », dont il est la contraction ; un `<i>` d'une explication de grammaire qui se lit pareil en français et en anglais est du néerlandais, et porte `class="nl"`, que `NL.gloss.prose` déclare `nl-BE` ; les textes de *Lezen* (`src/content/texts.js`, lu comme `NL.content.unitTexts`, D34–D36) : chacun sous l'id d'une unité, de 40 à 150 mots dans les unités 1 à 6 et de 80 à 150 après, chaque phrase en `nl`, `fr` et `en` d'une ligne, sans apostrophe droite, guillemet droit ni chevron, aux mêmes chiffres et jetons, chaque mot de `nl` nommant l'élément du cours qu'il est (une phrase seulement si elle l'écrit), sa propre glose quand aucun élément d'un mot, article compris, ne l'enseigne, ou `null` pour un jeton, un nombre ou un nom, cinq mots au plus hors des unités 1 à *n*, chacun connu de l'orthographe, et aucun nom par défaut, même glosé ; chaque règle d'abord montrée sur un texte cassé exprès (`test/lib/texts.js`, que le Check du genre `texts` lit aussi) |
 | `engine.js` | Ce qu'une séance contient et quand un élément revient, horloge en marche : la panne d'octobre, deux jours de suite, ce qui revient le lendemain à la même heure, l'heure de la réponse à Bruxelles (minuit, 23 h 50, les deux nuits de changement d'heure), le renforcement dans la séance, la réserve de nouveautés, la séance qui suit l'arriéré (trente places de base, une de plus par quarante éléments dus, onze au plus, la réserve calculée sur les trente, lue sur une page à part), le seuil des unités, la première demande à voix haute et l'exercice écrit qui la suit, l'écrit de l'échelon 3 toujours tapé, « je ne peux pas parler », un mot listé dans deux unités servi une fois, et sa progression d'avant les alias repliée une fois ; « Comment le dit-on ici ? » à l'échelon 1 d'un mot qui a sa forme d'ici, jamais d'un mot dont la première forme flamande est son néerlandais (ja, de dokter) |
-| `screens.js` | Chaque écran dans quatre états, relu comme du texte : ni pourcentage, ni maîtrise ; les comptes, le nom de l'unité, ce qui résiste, le bouton « je ne peux pas parler », un nom (aria-label) à tout bouton sans texte, le micro compris, fermé et ouvert, au tour de parole et au nazeggen, en anglais aussi ; le journal d'erreurs ; `NL.ui.ifText` et `NL.ui.ifProse`, sur une page à eux : rien sans texte, ni pour un sens qui vaut `null` dans la langue lue, même quand l'autre langue en a un, en anglais comme en français, et sinon le texte échappé dans sa balise, avec sa classe, et pour `ifText` la langue qu'on lui donne, et pour `ifProse` chaque passage cité déclaré `nl-BE` ; la copie de la sauvegarde et celle du journal d'erreurs, toutes deux par `NL.ui.copy`, sur une page aux minuteurs retenus : le champ sélectionné avant toute copie, ce que chacune copie, par le presse-papiers s'il existe, sinon par l'ancienne commande du navigateur, et le toast qui dit « Copié » si l'un d'eux a copié, « copie-le à la main » s'il a refusé ou s'il n'y a ni l'un ni l'autre ; un mot listé dans deux unités, compté une fois : les comptes, les totaux des unités, ce qui résiste, la bibliothèque ; la semaine de Plus, sept jours de suite sur le calendrier local, chacun sous le nom de son jour et comptant les révisions de sa date locale, celles de 00:30 comme celles de 23:30, à Bruxelles autour des deux changements d'heure et à Montréal, à l'ouest de UTC, et les jours en arrière que la série de `journey.js` (§12) compte à ces instants ; la feuille des réglages qu'on a fait défiler garde sa place : le toast s'y pose et s'en va sans la redessiner, un interrupteur, le thème, le rythme ou la langue la redessinent au même endroit, et une autre feuille, ou la même rouverte, part du haut |
+| `screens.js` | Chaque écran dans quatre états, relu comme du texte : ni pourcentage, ni maîtrise ; les comptes, le nom de l'unité, ce qui résiste, le bouton « je ne peux pas parler », un nom (aria-label) à tout bouton sans texte, le micro compris, fermé et ouvert, au tour de parole et au nazeggen, en anglais aussi ; le journal d'erreurs ; `NL.ui.ifText` et `NL.ui.ifProse`, sur une page à eux : rien sans texte, ni pour un sens qui vaut `null` dans la langue lue, même quand l'autre langue en a un, en anglais comme en français, et sinon le texte échappé dans sa balise, avec sa classe, et pour `ifText` la langue qu'on lui donne, et pour `ifProse` chaque passage cité déclaré `nl-BE` ; la copie de la sauvegarde et celle du journal d'erreurs, toutes deux par `NL.ui.copy`, sur une page aux minuteurs retenus : le champ sélectionné avant toute copie, ce que chacune copie, par le presse-papiers s'il existe, sinon par l'ancienne commande du navigateur, et le toast qui dit « Copié » si l'un d'eux a copié, « copie-le à la main » s'il a refusé ou s'il n'y a ni l'un ni l'autre ; un mot listé dans deux unités, compté une fois : les comptes, les totaux des unités, ce qui résiste, la bibliothèque ; la semaine de Plus, sept jours de suite sur le calendrier local, chacun sous le nom de son jour et comptant les révisions de sa date locale, celles de 00:30 comme celles de 23:30, à Bruxelles autour des deux changements d'heure et à Montréal, à l'ouest de UTC, et les jours en arrière que la série de `journey.js` (§12) compte à ces instants ; la feuille des réglages qu'on a fait défiler garde sa place : le toast s'y pose et s'en va sans la redessiner, un interrupteur, le thème, le rythme ou la langue la redessinent au même endroit, et une autre feuille, ou la même rouverte, part du haut ; *Lezen*, trois textes posés pour l'essai : fermés sur un compte neuf, chacun disant quelle unité l'ouvre, le premier ouvert quand l'unité 1 est acquise, tous le cours fini, le compte « N textes ouverts » sur la liste et sur la tuile de Plus, chaque mot à toucher, son sens et la traduction d'une phrase dans la langue d'affichage, en français comme en anglais, et le bouton de lecture seulement avec une voix néerlandaise ou flamande |
 | `typed.js` | Ce qu'une réponse tapée accepte, tapée à l'écran : la cible, la variante flamande, les autres façons de dire (`also`), et la réponse d'un élément au même sens, mais pas celle d'un mot qu'un même mot français traduit sans dire la même chose (« negen » pour « nieuw »), la consigne française disant lequel : seules les cinq paires de #129 sont couvertes ; les quatre options de « recall », dans les deux langues, pour un mot et pour une phrase : la parenthèse qui termine un seul sens tombe et le pied la montre, celle qui dit lequel de deux sens reste, comme celle du milieu d'une phrase et celle sans laquelle l'option se lirait comme son néerlandais (« half »), et deux options ne disent jamais la même chose, précisions tombées, sauf dans une unité qui n'a rien d'autre à offrir, où la carte garde ses quatre options ; la note qu'elle laisse, « Presque » mesuré contre chaque réponse acceptée, la dictée qui garde sa seule cible, les leurres qui ne sont jamais une réponse juste, et le panneau : une bonne réponse qu'il ne redit pas (ni la ligne en gras, ni « Ici on dit », ni la variante choisie dans « Comment le dit-on ici ? », dont les autres formes restent, même sans la ligne flamande dans les réglages), « Ici on dit » sans répétition, la variante flamande telle que le cours l'écrit, chaque forme dans son propre passage en `nl-BE`, sa ponctuation collée au mot qu'elle suit, les mots flamands en gras, « On dit aussi », le sens de l'élément quand l'exercice pose et répond en néerlandais (dans la langue d'affichage, juste ou faux, avant l'explication ; celui du mot de trop dans l'intrus, celui du mot et non de sa phrase dans le texte à trou) ; la règle d'un motif, qui est son explication, sous la réponse du texte à trou et d'« Écris-le », et pas redite après « Remets dans l'ordre », qui la montre au-dessus de ses tuiles ; la réponse libre, dont chaque besoin se lit en mots entiers (« in » n'est pas dans « kind », « om half » mot à mot) et sur les lettres au-delà de l'ASCII (« geïnstalleerd », « één »), pour `\b`, `\B`, `\w`, `\W` et `\w` entre crochets, et une phrase qui la reçoit de `src/content/open.phrases.js`, servie à son échelon 6 ; et tout le cours : pour chaque élément, sa cible puis chaque forme que le panneau présente comme juste (« Ici on dit », `also`), tapées à l'écran, justes et notées comme la cible |
 | `sim.js` | Chaque écran, une séance, un scénario, une série d'écoute |
 | `firstrun.js` | Une base vide : premier écran, première séance, le défi, la sauvegarde |
 | `sync.js` | Deux appareils et le faux Supabase de `test/lib/supabase.js` : adoption, conflits, panne, comptes, la remise à zéro sur deux appareils (dont un hors ligne qui revient), la migration unique, un appareil resté sur l'ancienne version et un serveur qui garde la remise à zéro la plus récente, et une langue d'affichage changée sur un autre appareil, que l'avis nomme ; une connexion qui finit sur l'écran compte, par le code à six chiffres ou par un autre onglet, dont l'accueil dit d'où vient la langue ; et la progression d'un mot listé dans deux unités, apprise sous son second listage avant les alias : repliée sur un appareil neuf, un raté d'après qui tient, rien après une remise à zéro, une sauvegarde d'avant repliée quand on la rend, et des copies d'avant qui ne passent pas devant une progression plus récente faite sur un autre appareil ni ne cachent une fiche d'alias plus récente au serveur, sur un appareil connecté rouvert comme sur un appareil sans compte qui rejoint le compte (six pages chargent `app.js`, les seules de la suite : les deux connexions et les quatre appareils qui s'ouvrent sur leurs copies d'avant) |
 | `hooks.js` | Le rappel de reprise : `.claude/settings.json` le branche sur SessionStart (`compact\|resume`), il imprime où une exécution de plan garde son état, même sans `CLAUDE_PROJECT_DIR`, le crochet de démarrage imprime le chemin du transcript que Claude Code lui donne, et `run-controller.md` le nomme, `verifier.md` remet les sorties du build avant de vérifier l'arbre et laisse son retour dans `tmp/verifier.txt` sous le commit vérifié, que `task-controller.md` lit quand le retour n'a pas sa ligne, le kit dit comment un agent en attend un autre et `wait-suite.sh` attend la fin de la suite et dit si une suite tourne encore, `verify.sh` y laisse le numéro de la suite même quand son shell est tué, `tools/fanout.js` coupe son passage à sa limite de temps, les scripts `.sh` restent en LF, le garde-fou git reste branché, et chaque crochet, quand `CLAUDE_PROJECT_DIR` ne le porte pas, se rabat sur le sommet git du dossier courant, puis sur « . » (le garde-fou juge alors lui-même, et sans garde-fou nulle part tout reste bloqué, #154), chaque ligne `Fan-out:` de `run.md` nomme le modèle de ses lecteurs, sans défaut dans le kit, l'attente après une coupure (`run-controller.md`, répétée par `one-session.md`) dépasse la plus longue suite mesurée (#153), et `CLAUDE.md` donne cette durée mesurée, et la commande qui lance une séance (`run-controller.md`) prend `claude` dans le PATH, au lancement comme dans la fenêtre, passe `'--'` juste avant sa consigne, elle-même entre apostrophes, et un seul `--settings` : un JSON qui arrive entier, tel que PowerShell 5.1 le passe (`ps51Argv`, calé sur des cas mesurés), ne porte que `env` et `permissions`, et n'autorise que la commande Push de `run.md`, pour Bash et PowerShell, sans changer de mode ni ajouter d'autre règle ; `task-controller.md` lance cette commande seule et telle quelle, et revient en `needs ruling` si elle est refusée, en relecture de repli aussi |
-| `tools/fanout.js` | Le kit de répartition (`tools/content/`), dans une copie du dépôt et sans réseau : le cours tel que les outils le lisent, l'empreinte d'une source, Split, Check et Merge sur un genre d'essai (refus, reprise, ligne écartée, relance refusée comme périmée, un Split d'ids nommés qui ne coupe que leurs lignes et refuse, sans rien écrire, un id que le genre ne coupe pas ou, sur un dossier déjà coupé, des ids autres que les lignes de ses lots, ou un lot dont l'entrée manque ou ne se lit pas), le rédacteur des tables (littéraux, tri, en-tête, fins de ligne, et chaque table du cours relue dans sa forme), le cache épinglé (un dossier, un serveur local), l'outil de lecture ; puis chaque vrai genre, sur le cours tel qu'il est : son découpage, chacune de ses règles sur une ligne juste et une ligne fausse (tout texte d'une ligne refusé avec un blanc devant ou derrière, ou un `\r`), et un Merge de bout en bout (`flemish`, dont le Split se tient aux 22 unités de `UNITS`, en lots d'unités entières de 80 lignes au plus, ne recoupe rien des unités 1 à 12 sans id nommé et recoupe une ligne nommée, `be` ou non, et dont Check refuse une forme qui est un leurre écrit d'un autre élément, l'apostrophe droite, la preuve `none` d'une forme qu'une règle donne et, pour un mot, le néerlandais à l'article près ; `examples` et `examples-gen`, `open`, dont le Split coupe les phrases de `PHRASES` et les règles de `RULES` qui n'ont pas de tâche (sur une copie où les 66 phrases des unités 13 à 34 et les 13 règles de `grammar.a1c.js` n'en ont pas : quatre lots de six unités entières au plus, puis un lot `rules`, chaque règle avec son titre, sa règle, son explication, son exemple, ses cinq exercices et les mots enseignés jusqu'à son unité), coupe une phrase ou une règle nommée et refuse une des neuf règles écrites à la main, dont Check refuse « hoe lang » partout dans une tâche (chaque chaîne lue seule), un mot de l'exemple d'une autre ligne écrit nu dans une consigne, dont Merge ferait du néerlandais du cours, et, pour une règle, un exemple de tâche qui est celui de la règle ou l'un de ses exercices, ou qui emploie un mot que le cours enseigne plus tard, et dont le Merge écrit la tâche d'une règle dans `src/content/open.js`, sous son id : la table garde ses neuf tâches écrites à la main, l'app la lit comme `NL.content.openTasks`, et le vrai `open.js` se récrit à l'identique ; les deux genres d'explications, dont le Split ne coupe que les lignes dues, en lots d'unités entières de 40 lignes au plus, une unité plus longue faisant un lot à elle seule (pour `explanations-be`, une source sans ses leurres quand « Comment le dit-on ici ? » la pose, ou sans sa note dans les deux langues ; pour `explanations`, une source sans note dans les deux langues), et coupe aussi une source nommée qui ne doit rien, et dont Check refuse « hoe lang » dans une note, un leurre ou un « on dit aussi », l'apostrophe droite, un mot d'une lettre laissé nu, une note qui cite « kunde » à côté d'un « u » sans citer « kunt ge », un leurre qui est la réponse d'un élément, jetons remplis, un leurre ou un « on dit aussi » qui ferait du néerlandais du cours un mot que 6d.3 ou 6d.4 de `lang.js` refuserait alors, et un « on dit aussi » qui est le leurre d'un autre élément ; et `words`, dont la source est une unité à venir : ses 22 unités et leurs places, ses règles, son Merge qui récrit `src/content/lexicon.a1c.js` et ajoute à `test/data/ids.tsv`, relancée à l'identique, et un second Split qui ne recoupe pas une unité fondue ; `grammar`, dont la source est une règle à venir : ses 13 règles et leurs 9 unités, chaque garde de Check (cinq exercices, un trou d'une seule tuile qui n'est pas écrit deux fois, de 3 à 8 tuiles par exercice, rien que l'unité de la règle n'ait enseigné, l'orthographe, le néerlandais de l'explication dans `<i class="nl">` ou `<span class="ex">`, les citations et le néerlandais nu que 6d de `lang.js` refuserait, et un `{jeton}` dans le titre ou l'explication, que la feuille montre en HTML et que 6d.7 refuserait), la boucle de `src/content/grammar.a1c.js` qui range chaque règle dans la liste de son unité au chargement et lève une erreur nommant la règle quand l'unité manque, et son Merge de bout en bout ; `scenarios`, dont la source est une conversation à venir : ses 4 conversations, la forme d'un scénario et les bornes des six du cours, une réplique de l'autre sans `be`, un sens manquant, un `{jeton}` hors `{naam}` `{stad}` `{bedrijf}`, un jeton dans le titre, que l'écran montre en HTML (6d.7), les mêmes citations et le même néerlandais nu, et son Merge qui récrit `src/content/scenarios.a1c.js` ; `phrases`, dont la source est une unité : ses 22 unités en 4 lots, les candidates d'une unité classées (les deux traductions d'abord, D17, puis ses mots), les règles d'une candidate (de 3 à 8 tuiles, rien que l'unité n'ait enseigné, l'unité qui l'enseigne nommée, l'orthographe, ni nom ni jeton, « hoelang », pas le néerlandais d'un élément ni d'une phrase d'exemple, pas une forme qu'une prose écrit nue dans les deux langues), chaque garde de Check (une candidate de la ligne, telle que Tatoeba l'écrit, ses traductions liées ou l'une écrite, l'apostrophe « ’ » d'un côté écrit, l'étiquette d'un u glosé you, les mêmes chiffres, un anglais qu'un élément ou une autre ligne du lot dit déjà sans sens français commun), le chargement de `src/content/phrases.a1c.js` qui lève une erreur nommant l'unité absente, et son Merge de bout en bout, qui refuse deux unités au même anglais sans sens français commun, récrit le fichier, ajoute à `test/data/ids.tsv` et récrit `docs/attribution/tatoeba-phrases.tsv` ; et, pour les quatre fichiers qu'un Merge écrit entiers (`lexicon.a1c.js`, `grammar.a1c.js`, `scenarios.a1c.js`, `phrases.a1c.js`), que son en-tête est celui que son genre écrit (`HEADER`), puisque Merge ne lit pas l'ancien) ; et le fichier se relance en enfant sous une limite de temps (300 s ; `FANOUT_LIMIT=<s>` la change), passée laquelle il imprime `DÉLAI DÉPASSÉ` et sort en 1 ; chaque raison qui refuse une apostrophe droite la nomme, puis dit d'écrire « ’ », sous une seule forme (#152) |
+| `tools/fanout.js` | Le kit de répartition (`tools/content/`), dans une copie du dépôt et sans réseau : le cours tel que les outils le lisent, l'empreinte d'une source, Split, Check et Merge sur un genre d'essai (refus, reprise, ligne écartée, relance refusée comme périmée, un Split d'ids nommés qui ne coupe que leurs lignes et refuse, sans rien écrire, un id que le genre ne coupe pas ou, sur un dossier déjà coupé, des ids autres que les lignes de ses lots, ou un lot dont l'entrée manque ou ne se lit pas), le rédacteur des tables (littéraux, tri, en-tête, fins de ligne, et chaque table du cours relue dans sa forme), le cache épinglé (un dossier, un serveur local), l'outil de lecture ; puis chaque vrai genre, sur le cours tel qu'il est : son découpage, chacune de ses règles sur une ligne juste et une ligne fausse (tout texte d'une ligne refusé avec un blanc devant ou derrière, ou un `\r`), et un Merge de bout en bout (`flemish`, dont le Split se tient aux 22 unités de `UNITS`, en lots d'unités entières de 80 lignes au plus, ne recoupe rien des unités 1 à 12 sans id nommé et recoupe une ligne nommée, `be` ou non, et dont Check refuse une forme qui est un leurre écrit d'un autre élément, l'apostrophe droite, la preuve `none` d'une forme qu'une règle donne et, pour un mot, le néerlandais à l'article près ; `examples` et `examples-gen`, `open`, dont le Split coupe les phrases de `PHRASES` et les règles de `RULES` qui n'ont pas de tâche (sur une copie où les 66 phrases des unités 13 à 34 et les 13 règles de `grammar.a1c.js` n'en ont pas : quatre lots de six unités entières au plus, puis un lot `rules`, chaque règle avec son titre, sa règle, son explication, son exemple, ses cinq exercices et les mots enseignés jusqu'à son unité), coupe une phrase ou une règle nommée et refuse une des neuf règles écrites à la main, dont Check refuse « hoe lang » partout dans une tâche (chaque chaîne lue seule), un mot de l'exemple d'une autre ligne écrit nu dans une consigne, dont Merge ferait du néerlandais du cours, et, pour une règle, un exemple de tâche qui est celui de la règle ou l'un de ses exercices, ou qui emploie un mot que le cours enseigne plus tard, et dont le Merge écrit la tâche d'une règle dans `src/content/open.js`, sous son id : la table garde ses neuf tâches écrites à la main, l'app la lit comme `NL.content.openTasks`, et le vrai `open.js` se récrit à l'identique ; les deux genres d'explications, dont le Split ne coupe que les lignes dues, en lots d'unités entières de 40 lignes au plus, une unité plus longue faisant un lot à elle seule (pour `explanations-be`, une source sans ses leurres quand « Comment le dit-on ici ? » la pose, ou sans sa note dans les deux langues ; pour `explanations`, une source sans note dans les deux langues), et coupe aussi une source nommée qui ne doit rien, et dont Check refuse « hoe lang » dans une note, un leurre ou un « on dit aussi », l'apostrophe droite, un mot d'une lettre laissé nu, une note qui cite « kunde » à côté d'un « u » sans citer « kunt ge », un leurre qui est la réponse d'un élément, jetons remplis, un leurre ou un « on dit aussi » qui ferait du néerlandais du cours un mot que 6d.3 ou 6d.4 de `lang.js` refuserait alors, et un « on dit aussi » qui est le leurre d'un autre élément ; et `words`, dont la source est une unité à venir : ses 22 unités et leurs places, ses règles, son Merge qui récrit `src/content/lexicon.a1c.js` et ajoute à `test/data/ids.tsv`, relancée à l'identique, et un second Split qui ne recoupe pas une unité fondue ; `grammar`, dont la source est une règle à venir : ses 13 règles et leurs 9 unités, chaque garde de Check (cinq exercices, un trou d'une seule tuile qui n'est pas écrit deux fois, de 3 à 8 tuiles par exercice, rien que l'unité de la règle n'ait enseigné, l'orthographe, le néerlandais de l'explication dans `<i class="nl">` ou `<span class="ex">`, les citations et le néerlandais nu que 6d de `lang.js` refuserait, et un `{jeton}` dans le titre ou l'explication, que la feuille montre en HTML et que 6d.7 refuserait), la boucle de `src/content/grammar.a1c.js` qui range chaque règle dans la liste de son unité au chargement et lève une erreur nommant la règle quand l'unité manque, et son Merge de bout en bout ; `scenarios`, dont la source est une conversation à venir : ses 4 conversations, la forme d'un scénario et les bornes des six du cours, une réplique de l'autre sans `be`, un sens manquant, un `{jeton}` hors `{naam}` `{stad}` `{bedrijf}`, un jeton dans le titre, que l'écran montre en HTML (6d.7), les mêmes citations et le même néerlandais nu, et son Merge qui récrit `src/content/scenarios.a1c.js` ; `phrases`, dont la source est une unité : ses 22 unités en 4 lots, les candidates d'une unité classées (les deux traductions d'abord, D17, puis ses mots), les règles d'une candidate (de 3 à 8 tuiles, rien que l'unité n'ait enseigné, l'unité qui l'enseigne nommée, l'orthographe, ni nom ni jeton, « hoelang », pas le néerlandais d'un élément ni d'une phrase d'exemple, pas une forme qu'une prose écrit nue dans les deux langues), chaque garde de Check (une candidate de la ligne, telle que Tatoeba l'écrit, ses traductions liées ou l'une écrite, l'apostrophe « ’ » d'un côté écrit, l'étiquette d'un u glosé you, les mêmes chiffres, un anglais qu'un élément ou une autre ligne du lot dit déjà sans sens français commun), le chargement de `src/content/phrases.a1c.js` qui lève une erreur nommant l'unité absente, et son Merge de bout en bout, qui refuse deux unités au même anglais sans sens français commun, récrit le fichier, ajoute à `test/data/ids.tsv` et récrit `docs/attribution/tatoeba-phrases.tsv` ; et, pour les quatre fichiers qu'un Merge écrit entiers (`lexicon.a1c.js`, `grammar.a1c.js`, `scenarios.a1c.js`, `phrases.a1c.js`), que son en-tête est celui que son genre écrit (`HEADER`), puisque Merge ne lit pas l'ancien) ; et le fichier se relance en enfant sous une limite de temps (300 s ; `FANOUT_LIMIT=<s>` la change), passée laquelle il imprime `DÉLAI DÉPASSÉ` et sort en 1 ; chaque raison qui refuse une apostrophe droite la nomme, puis dit d'écrire « ’ », sous une seule forme (#152) ; `texts`, dont la source est une unité : ses 34 unités en 17 lots de deux, chaque ligne avec les éléments des unités 1 à *n* et ceux d'après, Check qui tient la ligne aux règles de `test/lib/texts.js`, son Merge qui écrit `src/content/texts.js`, et la page de lecture (`tools/content/texts-page.js`), qui refuse un lot non tranché |
 | `tools/learner-pass.js` | Les outils de la passe d'apprenant (`tools/learner-pass/`), sans navigateur : une séance qui ne finit pas est dite, une conversation est jouée une fois par position de choix et dite bloquée quand elle l'est, `sweep.js` ne s'arrête pas à un nombre fixe de touchers, et la feuille d'une règle est jugée (`judgeSheet` : titre, règle, explication, exemples, rien qui déborde de 390 px). |
 | `tools/sources.js` | Les sources externes du kit, sur des fichiers que la suite écrit avec leur épingle : les deux extraits du Wiktionnaire (`tools/content/kaikki.js` : les sens belges, et chaque entrée avec sa nature, son genre et ses gloses) et le classement des phrases de Tatoeba (`tools/content/tatoeba.js`) : une traduction, anglaise ou française, suffit, et les phrases qui ont les deux passent devant, D17, avec l'ordre du cours qu'il lit (`sequence.firstUnits`) ; rien n'est téléchargé, et les vrais fichiers épinglés (ceux du 7 novembre 2026) ne sont pas lus |
 | `journey.js` | Le parcours complet d'un utilisateur, pour une voix et un navigateur donnés |
@@ -153,12 +153,16 @@ refuse :
 
 ## Ce que les tests ne voient pas
 
-Ils tournent sans navigateur. Trois choses ne se vérifient qu'en vrai :
+Ils tournent sans navigateur. Quatre choses ne se vérifient qu'en vrai :
 
 - le **micro réel** et la reconnaissance vocale ;
 - une **vraie voix** néerlandaise, et ce qu'elle donne à l'oreille ;
 - **deux séances, deux jours de suite**, sur un vrai appareil : la simulation
-  avance son horloge, mais elle ne remplace pas ça.
+  avance son horloge, mais elle ne remplace pas ça ;
+- les **textes de *Lezen***, lus en entier : le contrôle voit qu'un mot nomme un
+  élément du cours, pas qu'il nomme le bon, ni que le néerlandais et ses deux
+  traductions se lisent naturellement. La porte de lecture de la phase 5a et la
+  vérification de l'apprenant (trois textes lus sur le téléphone, D41) le font.
 
 Le faux micro de `test/lib/browser.js` imite ce que Safari sur iPhone a fait en
 octobre 2026 : un résultat jamais marqué final, une écoute qui ne finit pas seule
```

```diff
--- a/ATTRIBUTION.md
+++ b/ATTRIBUTION.md
@@ -87,3 +87,10 @@ node test/tools/build-wordlist.js
 
 La liste est publiée sous licence [BSD révisée](https://opensource.org/license/bsd-3-clause) et [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), au choix ; le fichier de licence d’OpenTaal est [`LICENSE.txt`](https://github.com/OpenTaal/opentaal-wordlist/blob/master/LICENSE.txt). Le crédit
 est donné ici pour la même raison que ci-dessus.
+
+## Les textes de *Lezen*
+
+Les textes de `src/content/texts.js`, un par unité, et leurs traductions sont écrits
+pour le cours : ils ne viennent d'aucune source et n'imposent aucune licence. Chaque
+mot qui n'est pas un nom propre, un nombre ou un jeton y est relu contre l'orthographe
+d'OpenTaal, comme le reste du contenu.
```

- [ ] **Step 2: Run the two suites that read the docs.** `node test/hooks.js .`: measured, last line
  `ALL CHECKS PASSED` (29 s). `node test/smoke.js .`: `ALL CHECKS PASSED`.

- [ ] **Step 3: Commit.** `git add CLAUDE.md GLOSSARY.md README.md TESTING.md ATTRIBUTION.md` and the commit
  message of Notes. `git show --stat HEAD`: those five files, `5 files changed, 30 insertions(+), 12 deletions(-)`
  measured.

Done when: the five files say what the blocks say, and `test/hooks.js` and `test/smoke.js` pass.


### Task 7: GATE: the 34 texts read whole, and the learner pass in Edge

Class: gate
Ticket: #12
After: 3, 5, 6
Show: export LEARNER_PASS_CHANNEL=msedge; echo "## build"; sh build.sh 2>&1; git status --short index.html artifact.html 2>&1; echo "## days"; node tools/learner-pass/days.js . 2>&1; echo "## corners"; node tools/learner-pass/corners.js . 2>&1; echo "## sweep"; node tools/learner-pass/sweep.js . 2>&1; echo "## rules"; node tools/learner-pass/rules.js . 2>&1; echo "## reading"; node tools/content/texts-page.js . "<WS>" 2>&1; echo "## budgets"; node test/content.js . 2>&1 | grep -E "^  textes |contrôles|FAIL|CRASH"
Ask: « For you, not the run controller: read the texts under `## reading` of <WS>/tmp/gate-7.md, each whole, with its English, its French and the words outside its units. Does any Dutch read unnaturally or outside the course's register, any translation say something the Dutch does not, or any word outside its units carry the wrong meaning? Answer « none », or each change as a unit and a sentence. » The run controller checks Show's other sections first (task 7's Notes) and never answers this gate.
Answer to: Rulings

Why: D34 and D15 have the maintainer read every text written for the course, whole, before it reaches a learner:
the readers of task 4 saw each row, but whether 34 texts read naturally in the course's register, and whether each
translation says the same, no script sees (call 7). `## reading` is that reading list: every merged text, its Dutch
with its tokens unfilled, its English and French, and the words outside its units with their meanings
(`tools/content/texts-page.js`, task 2). It is read after Merge (call 2), so the maintainer can open any text in the
app at once, and a change is a row edit, Check and Merge again. The learner pass plays the built page in Edge
dressed as an iPhone, as before every release since plan 4a (D19, D23, D28): `## days`, `## corners`, `## sweep`
and `## rules`, one `PROBLEM:` line per fault, the closing line last. The sweep now taps the *Lezen* list and the
first open text (task 3). `## build` rebuilds first: task 5 committed both outputs and task 6 touches docs alone, so
a file `git status` lists means a task left them stale. The `grep` keeps the « textes » line, every `FAIL:` line and
a `CRASH` line.

Notes:
- **Not delegated, but checked first.** The maintainer answers this gate (header, « Who rules »); the run controller
  never does. Under the header's exception it reads these Notes and « Then ». Before it tells the maintainer, it
  reads `<WS>/tmp/gate-7.md` for the checks below, and a failed check goes through « Then » first, so that the
  maintainer reads 34 texts the run will not change under them. The checks: `## build` holds one `built …` line and
  nothing under it; no `PROBLEM:` line in `## days`, `## corners`, `## sweep` or `## rules`, and no line starting
  `fail ` under `## reading`; `## days` ends `THE STUDY DAYS PLAY THROUGH`, `## corners`
  `LISTENING, CONVERSATION AND CHALLENGE PLAY THROUGH`, `## sweep` `EVERY TAP DOES SOMETHING`, `## rules`
  `EVERY RULE SHEET OPENS`; `## corners` holds 10 `CONVERSATION <id>` blocks, each ending `finished after`, and
  `## rules` opens `RULES 22 (`; `## reading`'s count line, `<n> texts: <t> taken, <d> dropped. …`, has `<n>` = 34
  `<t>` the sum of the Batches table's `Kept` column and `<d>` the number of units the Rulings name as dropped (the
  Batches table has no dropped column; `34 texts: 34 taken, 0 dropped` when none was); `## budgets` holds
  `  textes          <t> / 34 unités, <W> mots, 5 mots hors cours au plus chacun` and ends
  `<n> contrôles, CONTENU CONFORME`. A dropped unit is named in the message to the maintainer: it has no text, and
  the screen lists it as locked for good.
- **The closing review comes first.** run-controller.md's « After the last task » would place it after gate 8, once
  the release is open. In this plan it runs when tasks 1 to 6 are `done`, before this gate's Show, so that what it
  fixes is in what the maintainer reads and the learner pass plays. The measure and the run's final report wait for
  gate 8.
- **Show is one `sh` line:** the run controller writes it to `<WS>/tmp/gate-7.sh` and runs
  `sh "<WS>/tmp/gate-7.sh" > "<WS>/tmp/gate-7.md" 2>&1` (`run-notes.md`, « The shell »); a Show again goes the same
  way into its own file.
- Show needs `tools/learner-pass/node_modules` (the set-up's `npm ci --ignore-scripts` there) and Edge; `<WS>` is the
  absolute path `run.md` gives.
- **What moves with the real rows.** Fixed: what the checks pin. Moving: the byte counts; the `DAY` lines, cards and
  days played (from the clock); the turns; the sweep's `<n>` and its `lezen` and `lezen-text` counts (one more
  tappable per open text on the list); `## reading`'s words per text; the « textes » line's `<W>`; the total, `S + 2t`
  (task 5 step 1's `S`).
- **The texts are read in `## reading`, not in the table.** `src/content/texts.js` is one line per text; the page
  prints each sentence on its own with both translations. The maintainer may also open *Lezen* in the built page: the
  sweep's history leaves every unit open only on the days it plays, so the screen is read on a device, not in Show.

**The proof.** The replay (`4064687` with tasks 1 to 3 committed and task 5's hand row merged and built, uncommitted),
Show whole on Linux with Playwright's own Chromium (no `msedge` channel there), `<WS>` the hand workspace of task
5's proof (one settled batch, `units-1-2`, holding unit 1's row): 9 min 8 s; no `PROBLEM:` or `fail ` line; the four closing lines; 10 `CONVERSATION` blocks, each ending
`finished after`; `RULES 22 (27 chips on the leerpad; the course lists 22 rules on 27 unit cards)`;
`TAPPABLE PER SCREEN (313)` with `"lezen":7` and `"lezen-text":7`; and:
```
built (local only) index.html (1149680 bytes), artifact.html (1149066 bytes)
1 texts: 1 taken, 0 dropped. Each in full, its Dutch with its tokens unfilled, then its English and its French, then the words outside its units.
## Unit 1: Survival · Survivre (overleven)
Taken. 45 words, 3 outside units 1 to 1.
  textes          1 / 34 unités, 45 mots, 5 mots hors cours au plus chacun
16768 contrôles, CONTENU CONFORME
```
`## build` also listed ` M index.html` and ` M artifact.html`: the hand row's Merge and build were not yet committed
when Show ran (the « `## build` lists a file » branch, as it should). With 34 texts: `34 texts: 34 taken, 0 dropped`,
`textes 34 / 34 unités`, and the total `S + 68`.

Then: a Rulings line for the gate (its question, the maintainer's answer word for word), and the gate `done`, except
in the first branch:
- **Show cannot start:** `Cannot find module 'playwright-core'`, or Playwright's error naming the `msedge` channel,
  under a script's heading. The set-up is incomplete, not a fault: no subagent, no Rulings line. The run stops, the
  run controller sends the maintainer the error lines (push notification), and the gate stays `in progress`.
- **Every check holds.** The run controller tells the maintainer, with the path `<WS>/tmp/gate-7.md` and the Ask. The
  answer « none » is the Rulings line; the gate is `done`.
- **The maintainer asks for changes to texts.** Each change is a unit and a sentence (a word, a gloss, a
  translation, a sentence rewritten or cut). One task controller (`sonnet`, description `task 7`) makes them all, one
  unit at a time, by the fix loop's row route (step 2, below), then steps 3 and 4. The Rulings line lists each unit
  and its change, and the commit. Show again, as the fix loop's step 4 says; the maintainer reads the changed units
  again and answers the same Ask.
- **`## build` lists a file.** One task controller (`sonnet`, description `task 7`) commits the two rebuilt files
  alone (`git add index.html artifact.html`), no red test (the build is the check), verified as the fix loop's step 3;
  the Rulings line names it; Show again into `<WS>/tmp/gate-7-closing.md`.
- **A script with no closing line, or a missing block** (fewer than 10 `CONVERSATION` blocks, one without `finished
  after`, no `RULES 22 (`); a crash prints only its error. A fault to confirm, as a `PROBLEM:` line, with its last
  lines.
- **A `fail ` line under `## reading`, or a count line off the Batches table.** The workspace changed after task 5's
  Merge; the Rulings line names the batch and the line. One task controller (`sonnet`, description `task 7`) has its
  implementer run
  `node tools/content/merge.js . "<WS>/drafts/texts"` in the run's worktree, then the fix loop's step 3 (verified and reviewed), and
  commits what Merge changed and both outputs, and pushes. If Merge changes nothing, the Batches row is wrong: no commit, and the Rulings
  line quotes Merge's `ok` line.
- **`## budgets` without its « textes » line, with a `FAIL:` line or `<k> ÉCHEC(S)`, or with no `contrôles` line.**
  The tree moved after task 5. A `FAIL: texte de <unit>` line goes by the row route, the unit's row; anything else
  (`CRASH`, a table no task of this plan writes) is a fault to confirm, quoted.
- **`PROBLEM:` lines and faults: the fix loop.** One background subagent (`sonnet`, description `task 7`) confirms
  each by hand as `tools/learner-pass/README.md` (« Reading a fault ») says, in at most 10 lines: `harness` or `app`
  and why. A `harness` verdict goes in the Rulings line with its reason. An `app` fault is fixed in this run, one at
  a time, before the maintainer is asked:
  1. A test that fails on the old code, first (`CLAUDE.md`), its line quoted; for a fault only a browser sees,
     `test/tools/learner-pass.js` when it is a judge, else the one script's `PROBLEM:` line on the old code.
  2. The fix by the file's owner. A text: its row in place in the file Merge takes it from, never in the table:
     `change.json` when the row's ruling is a confirmed `change`; else `retry.json` when the second review or a
     `keep` ruling kept the retry; else `draft.json` (`settle()`, `tools/content/lib/kit.js:349`), then `node tools/content/check.js "<WS>/drafts/texts/<batch>"` until it reads `ok`, then
     `node tools/content/merge.js . "<WS>/drafts/texts"` (the stamp is the unit's name alone, so an edited row is
     not stale; Check does not re-check a reader's `keep`: the Rulings line names the row and its edit). Code in
     `src/ui/lezen.js`, `src/content/index.js`, `test/lib/texts.js`, `tools/content/` or `tools/learner-pass/` by the
     implementer of one task controller (`sonnet`, description `task 7`), which also verifies, reviews, commits and
     pushes (step 3).
  3. `sh build.sh`; `node test/content.js .`, `node test/lang.js .` and `node test/screens.js .`, and the test files
     the fix touches or names, each alone, green; the one script again, alone: its closing line, no `PROBLEM:`.
     Verified and reviewed as any task (`task-controller.md`), then committed with what Merge changed and both
     outputs.
  4. Show again whole into `<WS>/tmp/gate-7-closing.md` (the run file's `Learner pass:` line), then
     `-closing-2.md`, each checked the same way, until one prints no `PROBLEM:` or `fail ` line and every closing
     line. A fault that survives its second fix needs a decision.
  The Rulings line lists each fault, its verdict and the commit that fixed it.
- **A decision no document holds** (a change to `src/core/`, a stored field, the scheduler; a text the maintainer
  wants gone or added; a rule of `test/lib/texts.js` to loosen): not guessed. The run controller writes the question
  in the Rulings line and tells the maintainer with a push notification; the gate stays `in progress` until the
  maintainer answers.


### Task 8: GATE: the release, phase-5a into main

Class: gate
Ticket: #12
After: 7
Show: git fetch origin main phase-5a 2>&1; echo "## refs"; git rev-parse HEAD origin/phase-5a origin/main; git merge-base --is-ancestor origin/main HEAD && echo "main is in HEAD" || echo "MAIN MOVED: HEAD does not hold origin/main"; test "$(git rev-parse HEAD)" = "$(git rev-parse origin/phase-5a)" && echo "HEAD is phase-5a" || echo "NOT PUSHED: HEAD is not origin/phase-5a"; git status --short; echo "## commits"; git log --oneline origin/main..HEAD; echo "## counts"; git rev-list --count origin/main..HEAD; git diff --stat origin/main...HEAD | tail -1; echo "## outside the content"; git diff --stat=100 origin/main...HEAD -- src/content/index.js src/core src/ui src/ex build.sh styles.css; echo "## stored"; git diff origin/main...HEAD -- src/content/index.js src/core src/ui src/ex | grep -E '^\+' | grep -E 'localStorage|indexedDB|vlaams/|setMeta|\.from\(|resetAt|ENGINE_EPOCH|NL\.state|NL\.srs' || echo none; echo "## body"; cat "<WS>/tmp/release-pr.md"
Ask: « For you, not the run controller: open the release PR, phase-5a into main? » Yes means: the run controller checks `main` and `phase-5a` again, then opens the pull request from `phase-5a` into `main` with `## body` as its description and tells you its link. You merge it; that deploys to production. Then the learner's check (D41): three texts from different units, read on the phone. No means nothing is opened. Read first: `<WS>/tmp/gate-7.md` (and the last `gate-7-closing*.md` if gate 7 ran again).
Answer to: Rulings

Why: phase 5a ends as phase 4 did (D41): one pull request into `main`, which only the maintainer's yes opens and only
the maintainer merges (CLAUDE.md, « Ask me first »; header, « Who rules »). There is no integration branch: the run's
branch `phase-5a` holds the design sitting's commit, this plan's commit and the run's, and it is the release.

Notes:
- **Never delegated.** The run controller never answers this gate, and a « go on » given for the run is not this yes.
  Under the header's exception it reads these Notes and « Then », shows `<WS>/tmp/gate-8.md` with a push
  notification and waits. The row stays `in progress` until `gh pr create` prints the release pull request's link.
- **The body.** Before Show, one plain subagent (`sonnet`, description `task 8`), not a task controller (a task
  controller would run the whole cycle of `task-controller.md`), writes `<WS>/tmp/release-pr.md` from the template
  below, each `<…>` filled word for word: from the slot's command, from the ledger for the suite's
  line, from `<WS>/tmp/gate-7.md` (the last `gate-7-closing*.md` if gate 7 ran again) for the rest. It writes no
  other file, commits, pushes and opens nothing, and returns the path and any slot left unfilled, which the run controller names with
  the Show.
- **What Show reads.** The range is `origin/main..HEAD`, `HEAD` the run's pushed tip. Three-dot diffs leave out
  what reached `main` meanwhile. The fetch writes only `origin/main` and `origin/phase-5a`. « Outside the content »
  is the code a learner's device runs besides the tables: `src/content/index.js` (task 1's `texts()` and
  `textOpen()`) with `src/core`, `src/ui`, `src/ex`, `build.sh` and `styles.css`. `## stored` greps the added lines
  of that code for a storage key, a stored field or a call into the state or the scheduler (Review Focus 3, D37):
  this plan adds none, so it prints `none`.
- **Show is one `sh` line:** the run controller writes it to `<WS>/tmp/gate-8.sh` and runs
  `sh "<WS>/tmp/gate-8.sh" > "<WS>/tmp/gate-8.md" 2>&1` (`run-notes.md`, « The shell »: PowerShell would mangle its
  quotes and pipes).
- **No attribution and no local path** in the body, the title or any commit: the repo is public.

The template, word for word (the `<…>` slots aside):

````markdown
## Summary

Phase 5a into `main`: *Lezen*, a reading screen under « Meer », with one short text for each of the 34 units,
written for the course. Plan: `docs/superpowers/plans/2026-12-01-phase-5a-lezen.md`; decisions D34–D41 in
`docs/superpowers/plans/2026-12-01-phase-5-design-sitting.md`. The learner's check follows this merge (D41).

```diff
 the course
   units 1 to 34: words, rules, conversations, phrases, examples, notes, open tasks
+  a text for each unit, at most 150 words, every word an item of its unit or     # D34, D35
+  the units before it but five at most, each glossed; English and French by
+  sentence (src/content/texts.js, through the kit's new kind `texts`)
```

Outside the content, the app changes in a few places:

```diff
 src/content/index.js  texts() fills each text's tokens word by word; textOpen(uid) reads frontier()   # D35, D36
 src/ui/lezen.js       the screen: the texts by unit, open or locked; a word tapped for its meaning,  # D38
                       a sentence for its translation, read aloud only with a Dutch voice
 src/ui/shell.js       lezen is reached from « Meer »                                                 # D38
 src/ui/home.js        a tile in « Meer »                                                             # D38
 src/core/fr.js        the screen's twelve texts                                                      # D38
 src/core/en.js        the same twelve in English                                                     # D38
 styles.css            the screen's block                                                             # D38
 build.sh              lists texts.js and lezen.js                                                    # D34, D38
```

Reading stays outside the scheduler (D37): it grades nothing, moves no rung, spends none of the day's budget,
stores nothing of its own and syncs nothing. The only count on the screen is « N texts open ».

## Evidence

**The texts were read whole, and the screen plays in a real browser.** The learner pass in Edge, on the built page
at <git log -1 --format=%h -- src/>:

- **Before:** `main` at <git log -1 --format=%h origin/main>: no *Lezen* screen.
- **After:** no `PROBLEM:` line in any section, no `fail ` line in the reading list.

```text
## build     <gate 7's `built …` line>
## days      THE STUDY DAYS PLAY THROUGH
## corners   10 CONVERSATION blocks, each ending "finished after N spoken turn(s)"
             LISTENING, CONVERSATION AND CHALLENGE PLAY THROUGH
## sweep     <gate 7's `TAPPABLE PER SCREEN (<n>)`, without what follows it>, EVERY TAP DOES SOMETHING
## rules     RULES 22 (27 chips on the leerpad; the course lists 22 rules on 27 unit cards)
             EVERY RULE SHEET OPENS
## reading   <gate 7's count line under `## reading`, up to its first full stop>
## budgets   <gate 7's two lines under `## budgets`, as printed>
```

The maintainer read the <t> texts whole at gate 7 and answered: <gate 7's Rulings answer, word for word, or
« none »>. The whole suite on the run's last commit: <the verifier's last line, from the ledger>.

## Merge Danger

**Door:** two-way

No storage key, stored field or schema changes: reading writes nothing of its own. A revert takes the screen and the texts away
and leaves every learner's records as they were.

**Blast Radius:** Production

`main` deploys to Vercel. Every learner sees a « Lezen » tile under « Meer »; sessions, the scheduler and sync are
unchanged. After the deploy, the learner's check (D41): read three texts from different units on the phone, and
judge whether the Dutch and both translations read naturally.
````

**The proof.** The replay (`4064687`, tasks 1, 2, 3, task 5's hand row and task 6 committed on top, 6 commits, no
plan commit), with `origin/main` set to `266ee83` and `origin/phase-5a` to `HEAD` by `git update-ref` (the replay is a
local clone: no fetch), and a stand-in body: `## refs` printed the same hash twice, then `266ee83…`; `main is in HEAD`, `HEAD is phase-5a`, `git status --short`
empty; `## commits` the six, the design sitting's `4064687` last; `## counts` `6` and
`29 files changed, 1158 insertions(+), 30 deletions(-)`;
```
 build.sh             |  2 ++
 src/content/index.js | 45 +++++++++++++++++++++++++++++++++++++++++---
 src/core/en.js       | 13 +++++++++++++
 src/core/fr.js       | 13 +++++++++++++
 src/ui/home.js       |  1 +
 src/ui/lezen.js      | 73 ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
 src/ui/shell.js      |  2 +-
 styles.css           | 13 +++++++++++++
 8 files changed, 158 insertions(+), 4 deletions(-)
```
and `## stored` `none`. With `origin/main` set to a commit off `266ee83` that `HEAD` lacks, and `origin/phase-5a` to
`HEAD~1`: `MAIN MOVED: HEAD does not hold origin/main` and `NOT PUSHED: HEAD is not origin/phase-5a`. The run's own
branch also holds the plan's commit and 33 more texts: 7 commits and more files and insertions; « outside the
content » moves only with a gate-7 fix. The template was not rendered on GitHub.

Then:
- **Show prints `MAIN MOVED` or `NOT PUSHED`, or `git status --short` lists a file.** Not asked: the range would hold
  commits gate 7 never played, or the tip is not what was pushed. The run controller sends the maintainer the lines
  (push notification) and the row stays `in progress`; what to bring in, and whether gate 7 runs again, is the
  maintainer's decision.
- **`## stored` prints a line.** Not asked: a line that touches storage, the state or the scheduler breaks D37. The
  run controller sends the maintainer the line (push notification), names the task whose diff added it, and the row
  stays `in progress`.
- **Yes.** A Rulings line: « For you, not the run controller: open the release PR, phase-5a into main? » — « yes »
  (the maintainer). Then `git fetch origin main phase-5a`; `git merge-base --is-ancestor origin/main HEAD` must hold
  and `git diff --stat HEAD origin/phase-5a` print nothing. Then
  `gh pr create --repo dahyousef/Vlaams --base main --head phase-5a --title "Phase 5a: Lezen, a text for each unit" --body-file "<WS>/tmp/release-pr.md"`,
  a push notification with its link, and the row `done`. The run controller never merges and never pushes to
  `main`.
- **After yes, a check fails.** Something besides this run reached `main` or `phase-5a` between the gate and the
  yes. Nothing is opened: the maintainer gets the line or the stat (push notification), and the row stays
  `in progress`.
- **No, or a change.** The Rulings line copies the answer word for word; nothing is opened. A change to the body: the
  same subagent's brief again rewrites `<WS>/tmp/release-pr.md`, and Show runs again into `<WS>/tmp/gate-8-2.md`, asked the same
  way. Anything else the answer asks for is a new instruction, outside this plan.
