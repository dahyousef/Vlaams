# Phase 6b — the whole course, recorded and checked — Implementation Plan

> **For agentic workers:** this plan runs as one session with `docs/agents/plan-runs/run-controller.md`, Mode: one
> session (`one-session.md`), no drafting lane. It has four tasks because its code was written, run and reviewed while
> the plan was: the commits are in a bundle this file pins by hash, and Task 1 lands them. Where « How this run differs
> from the kit » and the kit disagree, this file wins. The maintainer's decisions are D77–D99 of the earlier plans and
> D100–D104 below. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** the course is finished as the maintainer defined it on 30 December 2026: every fixed string it speaks has a
recording that two machine checks passed, or is held and spoken by the device's voice; the page says where its voice
and its content come from; and the release pull request #208 (`phase-6` → `main`) is ready for the maintainer to try on
the iPhone and merge.

**Architecture:** `tools/audio/` gains the reading check (every word's phonemes against the Wiktionary extract the kit
already pins, corrected by five ruled kinds or held) and the sound check (a recogniser writes down each finished MP3 of
two words or more, two tries, then a second voice). Two runs of `make.js`, the second for the 122 strings the sound check had held, made and checked all 3,842 strings; its packs
and tables are a commit of their own. The page gains a sources screen, a line that says the voice is synthetic, notices
that describe the device's voice as the net it now is, and speakers in *Lezen* wherever the recordings play. The suite
runs several suites at once. Then one pass as a learner in Edge, the fixes it asks for, and the release.

**Tech Stack:** plain browser JavaScript and `build.sh`, as before; no new dependency of the page. In `tools/audio/`
only: `playwright-core` 1.55.0 driving the desktop's Edge, `@huggingface/transformers` 4.3.2 and `onnxruntime-web`
1.31.0-dev.20260914-8d85527a0 as pinned files, Whisper large-v3-turbo in 16-bit floats on the graphics card (WebGPU),
Piper `nl_BE-rdh-medium` as the second voice, all in `.cache/`, none committed.

**Spec:** issue #12 as amended on 26 December 2026; `2026-12-26-phase-6-design-sitting.md` (D77–D92, « The two checks
of D84, as they run », « What 6b must cover », « What the plans must not do »); plan 6a,
`2026-12-26-phase-6a-hear-it-on-the-phone.md` (D93–D99). Where the decisions of 30 December differ from the design
file, they win.

## The maintainer's decisions

| D | Decision, 30 December 2026 | Where |
|---|---|---|
| D100 | « Finished » means every string recorded, which is 6b. B1 comes later and is not in this plan. | all |
| D101 | No phone check of 6a was made and none will be; 6b is written without phone results. The maintainer tests once, on the release. This replaces D89's check and leaves D92's. | 4 |
| D102 | Speed matters: the whole suite runs after about every third task, not after every task. Here: twice at most, at the end of Task 2 and, if anything was committed since, at the end of Task 3. Everything else runs only the suites of the files it touches. | 1–4 |
| D103 | One pass as a user with Playwright, in Edge, after 6b is built and before the release gate, not before the plan (« No do that after the 6b is done »). Every real fault it finds is fixed in the run before the release. | 3 |
| D104 | « Make sure that time is of the essence write an efficient plan & do things in parallel if need be the desktop is yours ». | how it runs |

## Calls made while writing, for the maintainer to know

None changes what the learner gets. Each departs from the design file's letter, or was left open by it.

| Call | What | Why |
|---|---|---|
| K1 | The recogniser runs on the graphics card, in Edge, instead of `sherpa-onnx` on the processor. Same family of model (Whisper large-v3-turbo), at higher precision (fp16, not int8). | About 0.7 s a clip against 7.7 to 12.8 s, so the whole course took 44 minutes and not a night. On the design's control set: 28 of 30 sentences given back within two tries, 1 held, 1 unconfirmed; 46 of 50 two-word strings given back, 3 held, 1 unconfirmed; all 30 sentences with one word replaced were flagged. |
| K2 | So no `Class: sitting`, no separate session for the making, and no docs for that class. | Its only reason was the night-long making. |
| K3 | 6a's 511 recordings, all `unchecked`, were made again and checked like the rest. | The design wants them checked; a checked string is one that was heard when it was made. |
| K4 | A new file, `tools/audio/corrections.tsv`: the clauses read otherwise than the front end wrote them. The design's row for each corrected word (word, line, corrected line, entry) is in `words.tsv`. | The suite can then compute every stamp with no sound tool (D90). |
| K5 | `pull.js` also takes `--again`: a held or an unconfirmed string goes back to the making. | D84 keeps a string held « until a later run clears it »; without this no later run could. |
| K6 | The code was written here and lands as commits. | D104: the run lands what is proved instead of typing it again. |
| K7 | `test/run-all.sh` runs several suites at once: the machine's cores, eight at most; `JOBS=1` as before. CI runs the same file. | The suite went from about sixty minutes to twenty-five on this desktop. |
| K8 | The learner pass opens the sources screen, and taps two sentences of a *Lezen* text. | D92's list names both, and no script played them. |
| K9 | One half of a reading rule is not built: a held word given the dictionary's reading by a ruling. | No ruling exists, so no word needs it; the tool has no input for it until the first one. |
| K10 | The sound check drops a hyphen and joins its two parts. The design's rule names case, punctuation and apostrophes only. | It is spelling, not sound. It decided at most two confirmed strings. |
| K11 | The run has no task controller: « How this run differs » says who does what. | Four tasks, two of them gates. |

## What was made, and what it shows

Counted on the output that Task 1 lands (`tools/audio/report.json`, `words.tsv`):

| | |
|---|---|
| Strings the course speaks | 3,842 |
| Recorded | 3,702, in 58 packs, 28,139,122 bytes (the bound is 40,000,000) |
| … confirmed by the check that applies | 3,453 |
| … unconfirmed (the bound is 600) | 249: 109 single words the dictionary does not pronounce, 140 strings neither voice was heard to say exactly |
| Held, spoken by the device's voice (the bound is 200) | 140: 51 single words, 27 of two words, 62 longer |
| … because | 60 the second voice was understood and the course's was not; 47 single words the dictionary speaks against; 18 neither voice understood and the dictionary speaks against a word; 15 hold one of six misread words (deadline, gamen, stagiair, job, 112, bug) |
| Strings with a corrected reading | 517 |
| Words read: agree / stress moved / sound rewritten / both / differ / misread / no pronunciation | 1,505 / 100 / 32 / 5 / 59 / 6 / 291, of 1,998 |

**Two makings, and why no third.** The voice never says a string the same way twice, so part of what the sound check
holds is chance. The whole course was made once: 184 held, 122 of them by the sound check. D84 keeps a string held
« until a later run clears it », so those 122 were made once more, under the same check: 44 passed (31 confirmed, 13
unconfirmed) and 78 are held again. It was done once and is not repeated until everything passes: enough tries would let
a bad recording through by luck.

## How this run differs from the kit

- **The run controller drives the four tasks itself,** with no task controller. It dispatches the closing lead, the fixer
  and the agent that checks the fixes, and runs `verify.sh` and `wait-suite.sh` as `task-controller.md` step 3 and
  « Waiting » say. Task 1 has no reviewer and no verifier of its own. Task 2 is the closing review: there is none after
  Task 4. The run's cost is measured once, at its end.
- **No implementer retypes code.** Task 1 is commands, no judgement. From Task 2 on, every change to a tracked file is made by a Sonnet subagent from a brief, and checked by an agent that did not write
  it.
- **Reviews and passes run side by side**, commits one at a time. Read-only agents may all run at once in the run's
  worktree. A reviewer that mutates code does it in a copy (`git archive HEAD` unpacked under the temp folder), never in
  the run's worktree. Agents that change files work one after the other there.
- **The verifier** (`verifier.md`) runs only where D102 says. A fix in between runs its own suites.
- **The machine.** The suite takes eight cores; do not run it beside a pass in Edge or a making: the passes wait three
  seconds for a sound, and `fanout.js` has a time limit.
- **Models** (D91): Haiku verifies, Sonnet fixes and plays, Opus leads the closing review.

## Set-up

On the maintainer's word to start, and not before:

1. Branch `phase-6b` from `phase-6b-plan` (which is `phase-6` at `1cdfd03` plus this plan), in a new worktree
   `.claude/worktrees/phase-6b`.
2. The workspace `<WS>` is `.superpowers/sdd/2026-12-30-phase-6b-the-whole-course/`, from `ledger-template.md`.
3. The ticket: `gh issue create --title "Phase 6b: the whole course, recorded and checked" --label ready-for-agent`,
   first line `Part of #12`, no parent (#12 is at GitHub's limit of 100 sub-issues, as for #206). Its number goes in
   `run.md`; the landed commits name #12 or no ticket. A ticket the closing review files is made the same way, not with
   `--parent`. The word to start covers these tickets.
4. The bundle and the pinned files stay where this plan put them: `<P>` below is
   `C:/Users/youss/Desktop/Projects/Vlaams/.claude/worktrees/phase-6b-plan/.superpowers/sdd/plan-6b`. That worktree is
   not removed before the run ends.
5. Pushing `phase-6b` (`git push origin HEAD:phase-6b`) is allowed by the word to start; nothing else is pushed.

## Global Constraints

- « What the plans must not do » in the design file binds every task, whole. Above all: no change to `compose()`, the
  scheduler, `needsVoice`, `said`, a stored record, a storage key, a reset, `ENGINE_EPOCH` or sync; no dependency of the
  page; no second voice in the app; no setting that turns the recordings off; no model or voice in the repository; no
  transcription of the dictionary in a tracked file.
- `audio/` and the tool's tables are written by the tool alone (one exception, named in Task 2's Step 2). A new kind of correction or spelling rule is a design
  question. A row of `respellings.tsv` or `left-as-read.tsv` needs the run controller's ruling on a written source.
- Nobody judges the Dutch by ear (D78), the maintainer included: no question asks it.
- User-facing text in `src/core/fr.js` and `en.js`, same keys. `const`/`let`, no optional chaining. Every fix leaves a
  test that fails on the old code.
- A test removes the temporary folders it makes, on a failure too (the disk filled up in 6a).
- `index.html` and `artifact.html` are rebuilt and committed with any change under `src/`.
- No attribution line in a commit, a PR or an issue. No personal data and no credential in a tracked file.
- Never put `rm`, `rmdir`, `del` or `Remove-Item` in a command. Never push to `main` or merge into it.

## Review Focus

What the spec implies and a learner could meet, most likely first; each has its test in the landed commits or its line
in Task 3.

1. A learner who already has 6a's packs opens the new version: old packs leave the device, new ones arrive, nothing
   plays a wrong sound meanwhile (`test/store.js`; Task 3, explorer B).
2. A held string is tapped offline: the device's voice speaks it, and the slow button too (`test/player.js`).
3. The first visit on a slow or cut connection with fifty-eight packs to fetch: the course speaks by the device's voice
   until a pack is there (`test/store.js`; Task 3, explorer A).
4. A device with no Dutch voice: the notices no longer say the course will sound wrong, and *Lezen* has its speakers
   (`test/player.js`, `test/screens.js`).
5. A learner who set their own name, town or company: those strings are spoken by the device's voice, never with « Tom »
   (`test/player.js`; Task 3, explorer B).

## Run order

```
1. Land the proved commits — mechanical — waits none
2. The closing review, its fixes, the whole suite — engine — waits 1
3. GATE: the pass as a learner in Edge, and its fixes, the whole suite again if anything changed — gate — waits 2
4. GATE: the pull request into phase-6, the release pull request #208, the learner's check — gate — waits 3
```

Expected length, my own estimate: Task 1 about 15 minutes, Task 2 about an hour, Task 3 about an hour and a half, Task 4
as long as CI and the maintainer take. If a review makes the tool judge strings differently, add a making of the whole
course (44 minutes, in the background, beside Task 3's fixes but not beside its passes).

---

### Task 1: Land the proved commits

Class: mechanical
Promises: none.

The commits, in order, on `1cdfd03`:

| Commit | What |
|---|---|
| `8c21b9e` | feat(audio): every word's reading is checked and every recording is heard by a recogniser before it is kept, a wrong one is remade or held, and a recording can be pulled (#12) |
| `8ad9436` | feat: the course's sources and their licences are one screen, reached from the settings, which name the synthetic voice |
| `136efae` | feat: where the recordings speak, the notices say the device's voice reads only what has none, and every sentence of Lezen has its speaker |
| `42f23de` | test(learner-pass): the sweep opens the sources, and the phone rows speak two sentences of a Lezen text (#12) |
| `0257fb2` | test: the suite runs several suites at once, and one failure still fails the whole and is named (#12) |
| `7deb47b` | test: CI gives the kit's suite the time it needs beside three others (#12) |
| `c355839` | docs: the recordings are checked by machines and nobody hears them: the tool's README, ADR 0010, the glossary's nine words, the ruled lists and pull.js, what the suites see and do not, and the suites run side by side (#12) |
| `8f74f0e` | feat: the sources screen says the recordings take how words are said from the Wiktionary (#12) |
| `a44aa87` | fix(audio): review of the two checks: één is not een, a dead recogniser is an error and not a verdict, a string judged under other rulings is judged again, --first keeps what it does not remake, and the reason names every word that differs (#12) |
| `1252a6f` | docs: the recordings tool's README says what the review changed (#12) |
| `44f655d` | fix: review of the page, the suite and the docs: the sources screen says what the recordings take from the Wiktionary, reads each link out with its source, the suite runs from one to eight at once and nothing writes in the repository (#12) |
| `ef11e9b` | feat(audio): the whole course is recorded and checked: 3,658 recordings in 58 packs, 184 strings held for the device's voice, none owed (#12) |
| `ffc241f` | docs: the durations measured with the suites running several at once: twenty-five minutes alone, seventy beside a making (#12) |
| `0b0e86c` | docs: the learner pass's pages count the sources screen and the Lezen sentences (#12) |
| `8adb369` | feat(audio): the 122 strings the sound check held are made once more: 44 of them pass, 3,702 recordings, 140 strings held, none owed (#12) |

**Files:** `<P>/plan-6b.bundle` (40452335 bytes, sha256 `a6d6d463f925e1fe99b03c2fb1f011d41f50b2e085d38bf6895619d631cd57f9`), branch `plan-6b`, tip `8adb3693de1260768fcafaa54a0857849b62d807`.

- [ ] **Step 1: Check and land.** From the run's worktree:

```sh
P="C:/Users/youss/Desktop/Projects/Vlaams/.claude/worktrees/phase-6b-plan/.superpowers/sdd/plan-6b"
sha256sum "$P/plan-6b.bundle"                       # a6d6d463f925e1fe99b03c2fb1f011d41f50b2e085d38bf6895619d631cd57f9
git fetch "$P/plan-6b.bundle" plan-6b
test "$(git rev-parse FETCH_HEAD)" = 8adb3693de1260768fcafaa54a0857849b62d807 && git cherry-pick 1cdfd03..FETCH_HEAD
git diff --stat 8adb3693de1260768fcafaa54a0857849b62d807 HEAD -- . ':!docs/superpowers/plans'   # prints nothing
```

A conflict or a line from the last command is a stop: something else moved.

- [ ] **Step 2: The tool's own files.** Hard links, so no second copy on the disk:

```sh
P="C:/Users/youss/Desktop/Projects/Vlaams/.claude/worktrees/phase-6b-plan/.superpowers/sdd/plan-6b"
mkdir -p .cache && cp -rl "$P/cache/." .cache/
(cd tools/audio && npm ci --ignore-scripts)
(cd tools/learner-pass && npm ci --ignore-scripts)
```

- [ ] **Step 3: The tool agrees with what it wrote.** `node tools/audio/make.js .` (about twenty seconds: it reads every
  word and makes nothing). Every pack line ends `0 owed, 0 made, up to date`, the last line starts
  `report: 3702 recorded, 140 held, 0 owed`, and `git diff --stat` prints nothing. (`git status` may still list
  `report.json`, for its line endings: the diff is what counts. If `versions.node` alone differs,
  `git checkout -- tools/audio/report.json`.)
- [ ] **Step 4: The build is current.** `sh build.sh`, then `git diff --stat` prints nothing.
- [ ] **Step 5: The tool's suites,** which read the files Step 2 put in place. Each prints its last line and 0:
  `for t in tools/audio tools/reading tools/hearing recordings hooks; do node test/$t.js . > "<WS>/tmp/t.txt" 2>&1; echo "$t $? $(tail -1 "<WS>/tmp/t.txt")"; done`.
  The others wait for Task 2: Step 1 showed the tree is the one they passed on.
- [ ] **Step 6:** push `phase-6b`.

Done when: every line above reads as printed. A suite that fails here is a finding for Task 2.

---

### Task 2: The closing review, its fixes, the whole suite

Class: engine
Promises: none.

The commits were reviewed once while the plan was written, by agents that had not written them (« How far to trust this
plan »). This is the second look, whole, at what will ship.

- [ ] **Step 1: The review.** `closing-review.md`, base `1cdfd03`, lead on Opus, with these areas in place of its own,
  all four at once, each told to read this file's Global Constraints and Review Focus and not to report K1–K11:
  1. `tools/audio/lib/reading.js`, `voice.js`, `test/tools/reading.js`: against « The two checks of D84, as they run »
     and the dictionary corrections; three mutations of its choice, in a copy under the temp folder
     (`git archive HEAD`) and never in the run's worktree, must turn a test red. **Opus.**
  2. `tools/audio/lib/{heard,ear,run,packs,pins,pool}.js`, `make.js`, `pull.js`, `worker.js`, `test/tools/hearing.js`,
     `audio.js`, `test/recordings.js`: what is stored when a run is cut, when Edge or a worker dies, when a string is
     pulled. **Opus.**
  3. `src/`, `styles.css`, `test/{player,screens,lang}.js`, `test/lib/screens.js`: the sources screen, the notices, both
     languages, `artifact.html` unchanged in what it says of its voice. **Sonnet.**
  4. `test/run-all.sh`, `test/hooks.js`, `.github/workflows/test.yml`, `tools/learner-pass/`, and every doc against the
     code: each command, count and file name in `tools/audio/README.md`,
     `tools/learner-pass/README.md`, `CLAUDE.md`, `TESTING.md`, `ATTRIBUTION.md`,
     `GLOSSARY.md`, ADR 0010. **Sonnet.**
- [ ] **Step 2: The fixes,** every Minor included, one brief, one Sonnet implementer, red then green, one commit for each
  subject. A fix that changes what the tool decides or stamps (`reading.js`, `heard.js`, a ruled list, a stamp) is
  followed by `node tools/audio/make.js .` in the background; with every string to be judged again, the making runs on
  a tree whose `records.tsv` and `held.tsv` hold their header alone (the one hand edit allowed: nothing else gives a
  confirmed string back), and the constants of `test/recordings.js` move to
  the new `report.json` in the same commit. The bounds of Step 4 then apply again.
- [ ] **Step 3: The whole suite, first time** (D102): the verifier on the tip, then push.
- [ ] **Step 4: The bounds of the design,** read off `report.json`: at most 40,000,000 bytes, 200 held, 600 unconfirmed.
  Past one of them: `needs design`, and the maintainer is asked before the release.

Done when: the review's findings are all fixed or ticketed, the verifier passed on the tip, the bounds hold.

---

### Task 3: GATE: the pass as a learner in Edge, and its fixes

Class: gate
Promises: none. The run controller judges it (as D93); the maintainer is not asked.

The pass D103 moved here. Two halves: the scripts, which find what does not work, and two agents who use the app and
look at it, which is how the faults no script knows are found.

- [ ] **Step 1: The scripts,** in the background, from this file saved as `<WS>/tmp/pass.sh`:

```sh
O="$(mktemp -d "${TMPDIR:-/tmp}/vlaams-pass-6b.XXXXXX")"; echo "O=$O"   # outside every repository: backup.js refuses otherwise
export LEARNER_PASS_CHANNEL=msedge
sh build.sh > "$O/build.txt" 2>&1
play() { f="$1"; shift; timeout 1200 node "tools/learner-pass/$f.js" "$@" > "$O/$f.txt" 2>&1; echo "$f exit $? | $(tail -1 "$O/$f.txt")"; }
play phone .                                  # alone: it waits three seconds for a sound
play backup . "$O/preview-backup.json"
play release . "$O/preview-backup.json" &
play days . & play rules . & play corners . & play sweep . &
wait
grep -H '^ *PROBLEM' "$O"/*.txt; echo end
```

  Expected: six lines `exit 0` ending `THE PHONE ROWS PLAY THROUGH`, `THE RELEASE CHECK PLAYS THROUGH`,
  `THE STUDY DAYS PLAY THROUGH`, `EVERY RULE SHEET OPENS`, `LISTENING, CONVERSATION AND CHALLENGE PLAY THROUGH`,
  `EVERY TAP DOES SOMETHING`, `backup exit 0` with its `BACKUP WRITTEN:` line, and no `PROBLEM`. A fault that disappears
  when its script is played again alone was the load's: say so in the ledger.
- [ ] **Step 2: Two explorers,** Sonnet, once the scripts have ended, side by side, each with `playwright-core` through
  `tools/learner-pass/common.js` (`open()`), 45 minutes at most, taking screenshots and **looking at each**. Each lists
  every fault with the steps that show it, the screenshot, and what a learner expects instead. They judge whether it
  works, reads well and looks right; never whether the Dutch is right.
  - **A, the first day,** English, phone width (390 px), light theme, no Dutch device voice (`page.context()
    .addInitScript` that makes `speechSynthesis.getVoices` return none of `nl`, then a reload: `open()` leaves the
    desktop's voices visible): first opening, a whole
    session with some wrong answers, one conversation, *Luisteren*, *Leerpad*, a *Lezen* text, the settings, the sources
    screen and each of its links, the doctor. Then the same first opening with the connection cut after the page has
    loaded, and restored.
  - **B, the learner who comes back,** French, phone width then 1,280 px, dark theme, from `preview-backup.json`: a
    session of unit 46, the slow button, a word they add, a name, a town and a company set in the settings and heard in
    a sentence that holds them, a held string (the first of `tools/audio/held.tsv` a screen shows), *Lezen*, then
    offline: the page reopened, a session, a conversation. Then a device that holds 6a's packs. `open()` alone cannot do it (its port is drawn at
    random), so: `git archive 1cdfd03` unpacked in a temp folder and built there; a small static server of the
    explorer's own, on one fixed port, whose folder can be switched, started on that `dist/`; `open()` with
    `LEARNER_PASS_URL=http://127.0.0.1:<port>/`, until the doctor says 511 of 511; the folder switched to this tip's
    `dist/`; a new page in the same context (the `fresh` that `open()` returns), so the same storage. Expected: the new packs
    arrive to the full count, 6a's are gone from the cache `vlaams-audio`, and no exercise is silent meanwhile.
- [ ] **Step 3: Judge.** A Sonnet subagent that did not find it plays each fault again by hand. What it cannot reproduce
  is written down and dropped. Every real fault, Minors included, is fixed: a test that fails, the fix, its suites, one
  commit each. A fault that asks for a new decision (a layout, a rule of the course) goes to the maintainer as one
  question with a recommendation, push-notified, and does not hold the others.
- [ ] **Step 4: Play again** what the fixes touched: the script or the explorer's steps, not the whole pass.
- [ ] **Step 5: The whole suite, second time** (D102), only if a commit was made since Task 2's; then push. The passes' folders (`O=…`) are
  the run's own temporary files.

Done when: the scripts end as expected on the tip or on a tip that differs only by fixes played again; the list of
faults, each fixed or dropped with its reason, is in the ledger; the verifier passed on the tip.

---

### Task 4: GATE: the pull request into `phase-6`, the release, the learner's check

Class: gate
Promises: none. The merge into `main` is the maintainer's.

- [ ] **Step 1: Ask,** push-notified, with the counts of « What was made » in two lines and the list of faults fixed:
  « Open the run's PR `phase-6b` → `phase-6`, and rewrite the text of the release PR #208? The merge into `phase-6` is
  then one tap of yours. » Recommended: yes to both; nothing reaches `main`. Answer to: Rulings.
- [ ] **Step 2: On yes,** `gh pr create --base phase-6 --head phase-6b --title "Phase 6b: the whole course, recorded and checked (#12)" --body-file <WS>/tmp/pr-body.md`
  (what changed for the learner, the counts, how it was checked; no attribution), and `gh pr edit 208` with a body that
  says the release is the whole course and not 511 strings, that it was not tried on a phone before this check, and
  `Closes #206` and `Closes #<the ticket>` (GitHub closes a ticket only from a PR into `main`). When `gh pr checks` reads
  `pass`, push-notify the link of the run's PR: **the maintainer merges it.** The shell guards refuse `gh pr merge` to a
  session, whatever the base, and the design gives this merge to the maintainer; no way round is looked for. Go on once
  `gh pr view <n> --json state` says `MERGED`, `git fetch origin phase-6` is done and `git diff --stat HEAD origin/phase-6`
  prints nothing. Every later PR of this task goes the same way.
- [ ] **Step 3: The preview.** Its domain is the Preview link of Vercel's comment on #208 (`gh pr view 208 --comments`),
  the branch's own, never a deployment's. `curl -s -o /dev/null -w '%{http_code}' https://<domain>/` prints `200`: go
  on to the next paragraph. Otherwise push-notify the maintainer these steps, saying that every deployment of that domain is public until the
  exception is removed: 1. https://vercel.com/dashboard, the project. 2. **Deployment Protection**. 3. In **Deployment
  Protection Exceptions**, **Add Domain**. 4. Enter the domain, **Continue**. 5. Enter it again, type
  `unprotect my domain`, **Confirm**. Try once a minute; notify again after 30 minutes.

  **Is it the new version?** #208's preview already serves 6a's 511 strings, and `200` does not tell them apart. Here and
  after every later merge into `phase-6`, wait until `curl -s https://<domain>/audio/index.json | sha256sum` equals
  `git show origin/phase-6:audio/index.json | sha256sum`, and `curl -s https://<domain>/ | grep -c creditsTitle` is not 0,
  and Vercel's check is green on the merged commit: in `gh pr view 208 --json headRefOid,statusCheckRollup`, `headRefOid`
  is `git rev-parse origin/phase-6` and Vercel's entry a success.
- [ ] **Step 4: The host and the pass on it,** online and offline (D92). `audio/index.json` answers with
  `cache-control` `no-store`; its first pack with `public`, `max-age=31536000`, `immutable` and
  `application/octet-stream`. Then `<WS>/tmp/pass.sh` again with `LEARNER_PASS_URL=https://<domain>`, without its build
  line and with a fresh `backup` made from `origin/phase-6`: the same closing lines. A fault is fixed as in Task 3, on
  `phase-6b`, with a second PR, and this step runs again.
- [ ] **Step 5: The learner's check** (D92, D101), the only one on a phone. A Sonnet subagent that did not make the
  backup checks it (units 1 to 45 met, none due, nothing of 46 to 56, no name, town, company, no `displayLang`, `custom`
  and `log` empty). The run publishes it on a private page with a copy button, never in the repository, with these steps
  and direct links, and push-notifies it. About fifteen minutes, on the iPhone, in an ordinary Safari tab and not a
  private one, which may keep no recording (6a's C22). The preview has an address of its own, so their real progress is not
  touched:
  1. Open the preview, « Continue without an account », Settings, « Paste a backup », paste.
  2. One session: does each card speak by itself, at once, clearly? Tap the slow button once.
  3. One conversation, then one clip of *Listen*.
  4. Two sentences of a *Lezen* text.
  5. Settings, « Test the sound and the microphone »: wait until the line reads
     « Recordings on this device: 3702 of 3702 » (the count of that day's `report.json`, if a fix or a pull changed it).
     Airplane mode, then a few more exercises.
  6. Settings, « Sources and credits »: it opens and reads well.

  They say what was silent, late or unclear, and nothing about whether the Dutch is right.
- [ ] **Step 6: What they say.** A recording heard wrong: `node tools/audio/pull.js . "<text>" "<their words>"`, the
  constants of `test/recordings.js` in the same commit, `node test/recordings.js .`. Anything else: Task 3's Step 3.
  Then a second PR into `phase-6`, and the preview again for that point alone.
- [ ] **Step 7: Hand over the merge.** When `gh pr checks 208` reads `pass`, push-notify: #208 is theirs to merge; after it, the exception's removal
  (**Deployment Protection**, **Unprotected Domains**, the domain's row, **Remove**, type `reprotect my domain`). After
  their merge the run waits for the live site to serve the new `audio/index.json` (the same comparison), opens it once in Edge, offline once, and says what it saw. Then the ledger's final
  report, the run's temporary files removed as the maintainer's rule allows, with the space that came free.

Done when: #208 is merged by the maintainer and the live page played one session with recordings, or the maintainer
says stop.

The run file's lines:

```
Mode: one session
Gate: task 3 — after 2 — show: sh <WS>/tmp/pass.sh > <WS>/tmp/gate-3.md 2>&1 — ask: none, the run controller judges — answer to: Rulings
Gate: task 4 — after 3 — show: none — ask: Open the run's PR phase-6b into phase-6, and rewrite the text of the release PR #208? The merge into phase-6 is then one tap of yours. — answer to: Rulings
Learner pass: gate 3 on the built folder, gate 4 on the preview of #208, both in Edge.
Push: git push origin HEAD:phase-6b
```

## How far to trust this plan

**Run on the finished code, on this desktop:**

- The making of the whole course, once from nothing with the final tool: 44 minutes, 0 owed; then the
  122 strings of the sound check once more, 6 minutes. A `make.js` after that finds every pack up to date.
- The whole suite, eight suites at once: 24 minutes 58 seconds, every suite green but one check of `test/hooks.js`, the
  sentence of `CLAUDE.md` that gives this very duration, not yet filled. Three commits came
  after that run: the durations, two lines of documents, and the second making with the counts of `test/recordings.js`.
  On the tip, the suites `recordings`, `spoken`, `store`, `player`, `tools/audio`, `tools/hearing` and `hooks` pass; the
  whole suite was **not** run again: Task 2's Step 3 is its first run on the tip.
- `tools/learner-pass/phone.js` in Edge on the built folder, once, to prove its new *Lezen* step: `THE PHONE ROWS PLAY
  THROUGH`, every recording of that day, 3,658 of 3,658, on the device.

**Reviewed by agents that had not written it:** the tool (Opus: 4 Important, 9 Minor) and the page, the suite runner and
the docs (Sonnet: 4 Important, 11 Minor). All were fixed or answered, one as K9. The fixes themselves were tested, and
not reviewed again: that is Task 2's review.

**This plan** was checked by an agent that had not written it (Opus: 1 Critical, 6 Important, 10 Minor, all fixed here), and
Task 1 was played in a throwaway clone.

**Not proved, and where it is:** the other scripts of the learner pass and any look at the new screens by eye (Task 3);
the suite on CI, where it runs four at a time (Task 4); any sound on an iPhone (Task 4). No person and no test hears
whether a recording sounds natural: the checks say it is understood as its text, and that is all they say.
