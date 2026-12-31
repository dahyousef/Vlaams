# Phase 6a — hear it on the phone — Implementation Plan

> **For agentic workers:** this plan runs with `docs/agents/plan-runs/run-controller.md`, Mode: one session
> (`one-session.md`), with no drafting lane: no task is a `fan-out`. A run controller hands one code-lane task at a
> time to a task controller and runs gate 11 itself; do not use a skill's controller loop. Implementers read
> `docs/agents/plan-runs/run-notes.md` before their brief; where the notes and a command here differ, the notes win.
> The maintainer's decisions are D77–D92 (`docs/superpowers/plans/2026-12-26-phase-6-design-sitting.md`) and this
> plan's D93–D99. Steps use checkbox (`- [ ]`) syntax for tracking. « How far to trust this plan » is a record of
> what was proved and what was not: nothing in it, up to « Set-up decisions », is for the run to do.

**Goal:** the first of phase 6's two plans (D91). The course starts speaking from recordings made ahead of time by one
synthetic Flemish voice (D77, D79, D81), for the first units only: units 1 to 3, the conversations and Luisteren, and
the reference pages, 511 strings, which is what a new learner meets first. A tool of its own lists every string the
course speaks and makes, trims, encodes and packs the recordings (D85), with no check yet: every recording's state is
« unchecked », and D84's two checks are 6b's. The page plays a recording wherever there is one, falls back to the
device's voice wherever there is none or it fails, downloads the whole set in the background (D82) and plays it
offline. It ends with the check of D89: the learner pass in Edge, the run's pull request into `phase-6`, and the
maintainer's ten minutes on the iPhone on its preview, whose findings plan 6b is written from.

**Architecture:** four tasks build the tool and its first output. Task 1 is the lister, `tools/audio/lib/spoken.js`,
with two guards: every place in `src/` that hands text to `say` is declared, and every text that reaches `say` on a
played screen is listed. Task 2 makes one recording: the pinned voice through `onnxruntime-web` and `espeak-ng`'s
WebAssembly, the trim, and MP3 through the desktop's ffmpeg; it also makes `test/tools/fanout.js` leave the tool's
packages out of its copies (C31). Task 3 packs them: the pack rule, `audio/index.json`, the tool's records (among them
`spoken-forms.tsv`, written from task 2's function) and stamps, and a resumable run command limited by pack, time and
count. Task 4 runs it: the five packs committed, `.gitattributes`, and `test/recordings.js`, which pins the counts and
the size with no sound tool and counts the 3,331 strings still owed; in the same commit, the voice's credit, a section
of `ATTRIBUTION.md`, and its card in `docs/attribution/` (D95). Then the page: task 5's player, `NL.recordings`, sits
inside `NL.speech.say` behind a flag that only `index.html` sets, so `artifact.html` and every existing suite keep the
device's voice; task 6's store, `NL.packs`, downloads the packs into Cache Storage `vlaams-audio` in the order
`compose()` gives, and `sw.js` leaves `audio/` alone. Task 7 adds the doctor's block and its four test buttons, which
give the phone check its measured half, and for them `opts.range` and `listen(fn)` to the player
(`src/core/recordings.js`) and `canKeep()` to `NL.packs` (`src/core/packs.js`, call C41); task 8 the build (`audio/`
into `dist/`, the flag, the two `vercel.json` rules); task 9 the learner pass's recordings lines, byte ranges, offline
switch and `phone.js`. Task 10 writes the docs. Gate 11 runs the closing check, opens the pull request on the
maintainer's word, plays the preview in Edge, and hands the maintainer D89's list. Task 12 runs only if the phone
check's first row fails. Nothing in `compose()`, the scheduler, a stored record, a storage key, a reset or sync
changes.

**Tech Stack:**
- Plain browser JavaScript, concatenated by `build.sh`; no bundler, no runtime dependency. Recordings play through one
  `Audio` element from blob URLs (from a data: URL written in code, if task 12 runs); packs are stored in Cache
  Storage; the service worker is `sw.js`.
- The recordings tool, `tools/audio/`: Node, with its own `package.json` pinning `onnxruntime-web` `1.22.0` and
  `espeak-ng` `1.0.2` exactly, installed with `npm ci --ignore-scripts`, WebAssembly only; the voice Piper
  `nl_BE-nathalie-medium` in the git-ignored `.cache/`, its two files and its card fetched by pin and sha256 through
  the kit's `tools/content/lib/cache.js` (`node tools/audio/fetch.js`); ffmpeg from the desktop's PATH, never vendored.
  Run on this desktop by a session, never by CI, never on the host (D85, ADR 0005).
- Node test suites in a `vm` sandbox (`test/lib/browser.js`), with opt-in doubles for `fetch`, `Audio`, Cache
  Storage, `navigator.storage`, `crypto.subtle` and the worker's `self`; the tool's suites in `test/tools/`, on plain
  Node, with no package, no voice, no ffmpeg and no `.cache/`.
- The learner pass, `tools/learner-pass/`, through `playwright-core`, in Edge on this desktop
  (`LEARNER_PASS_CHANNEL=msedge`), locally and on the pull request's Vercel preview (`LEARNER_PASS_URL`).
- `gh` for the ticket and the pull request; Vercel builds the pull request's preview.

**Spec:**
- GitHub issue #12, « New vocabulary every day, English by default, and content to B1 », as amended on 26 December
  2026: stories 63 to 67, the audio paragraph, and the sixth learner check.
- The design sitting `docs/superpowers/plans/2026-12-26-phase-6-design-sitting.md`: D77–D92; « The design, part by
  part »; and, in its hand-off, « What 6a must cover (hear it on the phone) », « The check that ends 6a (D89) », « What
  nobody has measured » and « What the plans must not do ». D95 adds one thing to « What 6a must cover »: the voice's
  credit in `ATTRIBUTION.md` and its card, which the design file put in 6b's docs.
- Plan 5b4, `docs/superpowers/plans/2026-12-22-phase-5b4-a2-explanations-open-tasks-texts-and-release.md`: its gate 15
  and its learner pass on a preview (its D72 and D75). Plan 5a, `docs/superpowers/plans/2026-12-01-phase-5a-lezen.md`:
  the latest plan that builds a screen.
- ADR 0002 (counts, never percentages), ADR 0005 (no server; the factory is run), ADR 0006 (no task touches a reset,
  `base`, `ENGINE_EPOCH` or sync); `GLOSSARY.md` and the design file's « Words the plans and the code use »
  (recording, the course's voice, the device's voice, pack, the recordings table; GLOSSARY.md gains them in 6b), with
  « unchecked », the state « What 6a must cover » gives every string 6a records.
- Decisions not reopened: D9–D76, of the earlier plans, and D77–D92, of the design file.
- The tickets: #206 (every task), and #170 (task 8: its second box only, D94).

## The maintainer's decisions

D77–D92 were taken at the design sitting of 25 and 26 December 2026; each row below is a summary of what 6a does with
it, and the design file holds the full text. D93–D97 were asked while this plan was written, one at a time with a
recommendation: D93–D96 on 26 December 2026, D97 on the 27th. D98 and D99 were asked on the 28th, when the plan was
handed over. The answer is quoted. The last column is this plan's tasks.

| D | What 6a does with it | Task |
|---|---|---|
| D77 | The course is spoken from recordings made ahead of time. | all |
| D78 | Nobody listens. A recording is checked by its bytes, never by ear; the phone check judges whether the voice is clear and the app behaves, never whether the Dutch is right. | 2, 4, 11 |
| D79 | The course's voice is Piper `nl_BE-nathalie-medium`, 63,221,984 bytes, sha256 `2f12aea027806c24a0e9fb00080d2ee4cb0954604cc74e2fcdfe40b5d1015a09`; its config 6,251 bytes, sha256 `eb3acc456a61317d72c34a5ca97a047e60a6e7b8b31a9b9cb9318d5217374034`. | 2 |
| D80 | A paid app stays possible: every audio source allows commercial use. The voice's credit in `ATTRIBUTION.md` and its card are in task 4's commit, with the first recordings (D95). The credits screen is 6b's (D87). | 2, 4 |
| D81 | One voice. The device's voice speaks the words a learner adds, the 118 strings that hold a name, town or company (recorded with the default names only), and any string held back (D84), as the design file words it. 6a records the first units only: a string outside them has no recording yet and keeps the device's voice. Whether this list stands for the words a learner adds was put to the maintainer, and the plan's reading stands (D98, call C36). | 1, 3, 5 |
| D82 | The whole set downloads in the background the first time, and plays offline. | 6 |
| D83 | The recordings live in the repository, served by the page's host: MP3, 48 kbit/s, mono, trimmed. The suite pins the total size. | 2, 3, 4, 8 |
| D84 | Two machine checks: 6b's. In 6a every recording is `unchecked` and no string is held. | 3, 4 |
| D85 | A tool of its own lists, makes and packs the recordings, run on this desktop by a session; the suite checks the files with no sound tool; a change makes only what changed. | 1, 2, 3, 4 |
| D86 | The slow button plays the same recording, slowed by the device. | 5 |
| D87 | No setting turns the recordings off. The credits screen is 6b's. | 5, 6 |
| D88 | The points nobody has cleared are accepted while the app is free. | — |
| D89 | The iPhone in Safari, as a tab and from the Home Screen, and Edge on the desktop; the phone check on the preview of 6a's pull request before 6b is written. | 7, 9, 11, 12 |
| D90 | The suite checks everything that needs no sound tool, and so does CI; the learner pass plays the real recordings in a real browser, online and offline. | 4, 5, 6, 8, 9 |
| D91 | Two plans, each one session, the rulings left to the run controller. Sonnet builds, Haiku verifies, Opus reviews the player and the storing. Plan 6b is the other one, and « it is written after the phone check, so what the phone showed goes into it » (the design file's D91). | set-up, 5, 6, 12 |
| D92 | The release check: 6b's. | — |
| D93 | Question 1, who judges gate 11's closing check, the `PROBLEM:` lines of the pass in Edge, on the built folder and on the pull request's preview (recommended: the run controller, as plan 5b4's D72): « Yes ». No `PROBLEM:` line means « nothing »; otherwise a Sonnet subagent confirms each line by hand (`tools/learner-pass/README.md`, « Reading a fault »), and every confirmed fault is fixed in the run before the maintainer is asked about the pull request. Opening the pull request, the phone check (D89) and the merge stay the maintainer's. | 11 |
| D94 | Question 2, the open tickets (recommended: #170's second box in task 8, and no other): « Yes ». Task 8, which edits `build.sh`, also makes it write each built page to a temporary file and then move it into place, so that a reader sees the old page or the new one, never half of one. #170 stays open: its two other boxes, finding what else was running in the worktree and having the verifier record the size and the time when it fails on `build outputs not committed`, are not this plan's. The 18 other open tickets stay out (#130, #151, #161, #163–#169, #171, #184–#186, #191–#194): none is about audio, the recordings, speech, the service worker, the doctor, the learner pass or the build. | 8 |
| D95 | Question 3, proposed unasked: the voice's credit in the repository already in 6a, in the commit that adds the first recordings (recommended: yes, a paragraph in `ATTRIBUTION.md` and the voice's card beside the other credit files, in task 4; the credits screen stays 6b's): « Yes ». The public repository never holds a recording without its credit; task 2 pins the card, task 4 commits it with the section, and 6b's docs then add only what 6b makes true. | 2, 4 |
| D96 | Question 4, how this plan is written (recommended: as planned, the whole suite after every code task, 11 runs, about 25–30 hours, against 5 runs and about 15–20; both estimates): « 1 ». So the plan's replay runs the whole suite eleven times: after each of tasks 1 to 9, at the end on the tip with task 10, and on task 12's branch; « How far to trust this plan » gives each run. | — |
| D97 | Question 5, asked on 27 December after the plan's self-review changed committed files of four tasks: how many full suites run again on the rebuilt chain (recommended: stop after the suite then running; the other answer, one on each of the ten new commits, is D96 read by the letter): « 1 ». The question was put while the suite on task 4's new commit ran; when the answer came, three minutes later, that suite had passed and the next, on task 5's, had run for 71 seconds. The maintainer was told that it would run to its end, and how to stop it; it ran to its end. So the suites stop after task 5's. Seven of the ten new commits have a suite of their own, those of tasks 2 to 6, the new tip and task 12's; for tasks 7, 8 and 9 the suites are those of the first chain. « How far to trust this plan » gives each run, and the lines by which those three commits differ. | — |
| D98 | Question at the hand-over, on 28 December 2026: call C36, where the plan departs from D81's list for two kinds of text. A recording is looked up by the exact text `say` receives, so a word a learner adds that is letter for letter a recorded text plays that recording, and the 118 strings that hold a name, town or company play theirs while the names are the default ones: « Yes to all ». The question was put in one line, « one call in the plan, C36, departs from your decision D81 and needs your yes », beside the other hand-over questions, and the one answer covered them. C36 holds the two readings; the other, D81's list read by the letter, would have been a task of its own after task 10. So the lookup of task 5 stands as written, and no task changes. | 5 |
| D99 | Question at the hand-over, on 28 December 2026, put in one line beside the other hand-over questions (D98): « the run's launch line on this branch still sets a 200k window. The fix was merged on `phase-5b` only ». The one answer covered them: « Yes to all ». The line named no action. The plan's author read the answer as leave to bring the fix onto this branch before `phase-6` is cut; the maintainer is told so when the plan is handed over, and can have it reverted. The fix is the one commit of pull request #205 (`3527047` on `phase-5b`, merged there on 26 December 2026). It is brought alone, with its message, and sits directly under the commit that records this row. With the fix, a sitting launched with `run-controller.md`'s launch line takes the compaction window of the user settings. Nothing else of `phase-5b` is brought. Its two other pull requests that `main` does not hold yet are #203, new versions of the CI workflow's actions, which nobody asked to bring, and #204, which changes the sentence of `CLAUDE.md` on the suite's length that task 10 quotes word for word. The commit changes `docs/agents/plan-runs/run-controller.md`, `test/hooks.js` and `TESTING.md`, and no text that a task of this plan quotes or searches for. That was checked on 28 December 2026, before the commit was brought, on scratch clones of this branch, on which `node test/hooks.js .` passes with it. The suites of this plan's replay (« How far to trust this plan ») ran without it, and the whole suite has not run on it: the verify of task 1, which runs the whole suite, is the first. | set-up |

## How far to trust this plan

**What was proved.** Tasks 1 to 10 and 12 were applied from the plan's text as it stood before its self-review (the
block « After the plan's self-review », below, tells what changed after and what was played again), in run order, each
replay by one Sonnet agent that wrote none of the plan, on a throwaway clone with no remote: a `git archive` of this
plan's parent commit `c25b166`, with one `base` commit, `332348b`, on top. Task 11 is a gate and commits nothing; its
Show is below. Task 12 was applied on a branch cut from task 10's commit, since in the run it starts only if the phone
check fails on row 1. The commits, in order: task 1 `94026c8`, task 2 `369007f`, task 3 `9ad27df`, task 4 `68404af`,
task 5 `a0adb86`, task 6 `ddf7619`, task 7 `1c6c742`, task 8 `c5bc25b`, task 9 `ba7e5df`, task 10 `5f51b7b`, and task
12 `17ceebf`. No commit carries a trailer. The commits of tasks 9 and 10 have the same `git patch-id` as the change
their tasks' texts were written from, and so does task 12's, compared on the three files of its patch (its two built
pages aside). For tasks 1, 2 and 3 the text gives decisions and rules and not the code: the replay wrote the lister and
the suite's driver, the eight bodies task 2 gives by rules (`formsTsv`, `mp3Header`, `inspect`, `need`,
`ffmpegEncoder`, `openVoice`, `fetch.js` and `one.js`) and the rule-given code of task 3 itself, so those commits
are not the patch's bytes; what was proved is that the text is enough for the suites' 44, 82 and 129 checks, their
mutations and the recordings. In task 4 the replay set the constants of the table (`RECORDED`, `UNCHECKED`, `OWED`,
`BYTES`) by the text's rules for 25 recordings; the run sets its own for 511.

Four tasks were replayed more than once:
- **Task 7, three times.** Its code changed after the first replay (call C44: the doctor's four buttons wrap). The
  second replay then showed that the check of the block's place held on one side only: the block moved to another place
  than the row's still passed, and so did the block moved right before the voices section, as the fix round reproduced.
  The check gained the other side, and the third replay's commit is the chain's.
- **Task 8, twice.** It sits on task 7, so it was replayed again on the third replay of task 7.
- **Task 9, three times**, for the reasons given under « What was not ».
- **Task 12, three times.** The first replay gave the patch's bytes but had to settle two things the text did not say:
  the indentation of four added blocks and the exact old lines of one replacement (the loop of `silentWav()`). The
  re-check of the first round of words, which applied the text alone by script, found a third: an empty line after one
  added block. The words were made exact in two rounds, each proved by a script that applied the text and nothing else,
  and the task was replayed again by script from the words alone: the second commit has the first one's tree. Two more
  places of words were then made exact, one of them inside Step 6, and a third replay from the text as it stood before
  the self-review gave the same tree again.

Task 1 was also started twice: the first attempt returned before its commit and its clone was dropped; the chain's
commit is the second attempt's.

For tasks 9 and 12 the commit in the chain is the second replay's, and the last replay, made from the text as it stood
before the self-review, gives the tree the suites ran on.

The eleven suites (D96). Each ran `sh test/run-all.sh`, one at a time, on a fresh clone of the chain at its commit
(`core.autocrlf` false, no `.cache`, as CI has none), and each ended `TOUTE LA SUITE EST PASSÉE`, exit 0. Every suite
ran beside other work of this writing; the last column says which, as far as the record of this writing gives it:

| After task | Base | Length | Beside |
|---|---|---|---|
| 1 (`94026c8`) | `332348b` | 12,693 s (211 min 33 s) | not pinned but for its last 305 s; work on tasks 2 and 3 |
| 2 (`369007f`) | `332348b` | 2,464 s (41 min 4 s) | work on tasks 3 and 4, another session's job |
| 3 (`9ad27df`) | `332348b` | 2,382 s (39 min 42 s) | work on tasks 4 and 5, another session's job |
| 4 (`68404af`) | `332348b` | 2,632 s (43 min 52 s) | work on tasks 5 and 6, another session's job |
| 5 (`a0adb86`) | `332348b` | 2,605 s (43 min 25 s) | work on tasks 6 and 7 |
| 6 (`ddf7619`) | `332348b` | 2,597 s (43 min 17 s) | work on tasks 7 and 8, with a `smoke.js` run |
| 7 (`1c6c742`) | `332348b` | 2,719 s (45 min 19 s) | fix rounds of 7, 9, 11, 12; re-check of 10; replay of 9, in Edge |
| 8 (`c5bc25b`) | `332348b` | 2,527 s (42 min 7 s) | task 9's fix round, which plays the pass in Edge |
| 9 (`ba7e5df`) | `332348b` | 2,477 s (41 min 17 s) | gate re-checks and fix, rounds of 12, in Edge; round of 10 |
| 10 (`5f51b7b`) | `332348b` | 2,393 s (39 min 53 s) | the gate's re-checks and 120 runs of row 1, in Edge |
| 12 (`17ceebf`) | `332348b` | 2,309 s (38 min 29 s) | readers of files and word rounds; nothing in Edge |

Two more runs do not count among the eleven, because they ran on replays that were superseded: task 7's first
replay (`99add9f`, 2,912 s) and its second (`da24220`, 2,851 s). Each also ended `TOUTE LA SUITE EST PASSÉE`, exit
0. That makes thirteen runs before the plan's self-review; the suites run after it are in the block « After the
plan's self-review », below. The suite after task 12 ran on the branch cut from task 10, on the second replay's
commit, whose tree the third replay's commit has.

Where the suites ran, as measured and no further. On the night of 2026-12-26 to 27, Windows ran this writing's
processes on the desktop's four efficiency cores, with the performance threads almost idle (1 to 14 % in the reading
made); a loop that takes 0.33 s pinned to the performance threads took about 3 s there, and `test/smoke.js` took 944 s
before this writing's processes were pinned to them and 381 s after. The first suite ran unpinned for all but its last
305 s: the efficiency cores were read only in the ten minutes before it was pinned, and where it ran before that nobody
read, so its 12,693 s measure no suite. Once pinned, the processes ran on the twelve performance threads: each
later suite's processes were set to them at its start (the mask `FFF`). Why Windows chose those cores, and since
when, was not established.

Against `CLAUDE.md`'s « about a hundred and ten minutes »: the ten suites after the first took 2,309 to 2,719 s (38 to
45 minutes). None of them replaces that sentence, because every suite of the replay ran beside other work and none
measures the desktop alone. Task 10's Step 5, which moves the sentence by the ledger's notes marked `alone`, therefore
edited nothing in the chain: the eight notes the replay wrote, one for each suite from task 1 to task 8, each read
`beside other work`. Its move was played once on a scratch branch with a made-up note (`suite length task 8: 2700 s,
alone`), and its path above 8,460 s was read in the replay and played, on ledgers written for the proof, by the task's
re-check.

The lines measured on that chain, each with the task after which it holds:
- **The tests the tasks grow.** `test/spoken.js`, `TOUT PASSE : 44 vérifications` (task 1). `test/tools/audio.js`,
  82 checks (2) and `129 contrôles, OUTIL AUDIO CONFORME` (3). `test/recordings.js`, `26 contrôles, ENREGISTREMENTS
  CONFORMES` (4) and 60 (8). `test/player.js`, 118 checks (5), 233 (7), 237 (8) and 248 (12, on its branch).
  `test/store.js`, 107 (6). `test/tools/learner-pass.js`, 54 at the base and 85 after task 9, `LEARNER PASS TOOLS
  OK` again after task 12. `test/tools/fanout.js`, `1082 contrôles, KIT CONFORME`, after task 2 (its first run
  ended on its own limit of 1,500 s; the second took 926 s, before the pinning, beside a full suite) and after task
  8 (186 s).
- **The learner pass in Edge, on the replays' table of 25.** `days.js` 72 to 94 s, `rules.js` 33 to 38 s,
  `corners.js` 225 to 233 s, `phone.js` whole 22 to 25 s; each exit 0 with its last line and no `PROBLEM:` line.
- **The gate's Show, whole.** Before it played the learner pass it took 405 s on the table of 511 and 425 s on 25 (408
  s in the first check). With its `## pass` section: 739 s on 511 and 768 s on 25, then 771, 770, 755 and 758 s on 511
  in the later fix rounds and re-checks, and about 735 s on 25 on the chain's tip. After the plan's self-review: about
  13 minutes on 25 on the rebuilt tip, beside a suite, and about 821 s on 511 with the final patches, beside a suite.
  Each ended exit 0. The layout sweep, in a fix round of the gate on proof copies, took 374 s on the table of 511 and
  376 s on 25.

How the run's own making was stood in for:
- **The recordings.** The replay made the first five strings of each pack, 25 recordings (152,498 bytes, 8 s); the run
  makes all 511. Task 2 was proved on six strings (six clips made by `one.js`, 170 s in all to make them), task 3 on
  153 recordings of the real voice (25, then 48 and 80 of two packs), task 4 on the 25. The 511 were made outside the
  replay, twice, on the real voice: when task 4 was written (5,226,036 bytes: the making task 4's patch holds, and so
  the proof copies of the 511 built from it) and when it was first checked (5,227,768 bytes). « What was measured
  before writing », below, gives an earlier making, of 5,232,608 bytes. Task 3 proves the stop of a making with a
  fake clock and a fake voice; a real making was stopped and taken up in both of those makings: once when task 4 was
  written (`--minutes 1`, the next run leaving nothing over) and, when it was first checked, at a pack's boundary and,
  on a second copy, inside a pack (`--workers 1 --minutes 1`). The voice is not deterministic, as « What was measured
  before writing », below, measures, so the run's bytes, and the size task 4 pins, are its own. Every pack of the
  replay's table of 25 was partial (five strings each), so `test/recordings.js` was not played there on a pack that
  holds all its strings, nor on an empty `partial`; the proof copies of the 511 played it, and in the run task 4's Step
  4 makes the 511.
- **The ledger's suite-length notes for task 10:** eight notes written for the proof, none marked `alone`.
- **The preview.** A small local server serving the built `dist/`, once answering a byte range with 206 and once,
  as a host that ignores ranges, with 200 and the whole file.
- **The run's controllers, ledger and Rulings** did not exist. The gate's `## suite` section read a block written for
  the replay, and the pull request's body was written by the replay agent itself, where the task has another agent
  write it.

**After the plan's self-review.** The replay and its eleven suites came first. The plan's self-review then read the
whole text: seven reviewers that wrote none of it, one lens each, and a second agent for each finding to judge it.
They raised 95 findings; 92 were judged real and 3 were not. Each was ruled and went through one fix round per task:
an agent fixed, then an agent that had fixed nothing read the fix again. Four tasks' committed files changed:
- **Task 2:** the tool's npm package is named `vlaams-recordings-tool`, no longer `vlaams-audio`, which is the Cache
  Storage cache's name (one line of `tools/audio/package.json`, two of its lock file); one comment line of
  `tools/audio/lib/forms.js`.
- **Task 4:** the four comment lines of `.gitattributes`, from French to English; no rule changes.
- **Task 6, the one change of behaviour:** `fetchPack` in `src/core/packs.js` fetches a pack with
  `{ cache: 'no-store' }`, which the design file asks (lines 385 to 387: « Fetches bypass the browser's own HTTP
  cache, so nothing is kept twice »); `test/store.js` expects it for the pack fetches, and the two built pages follow.
- **Task 9:** two sentences of `tools/learner-pass/README.md`: the scripts' times, and the last bullet of « Reading a
  fault », which now ends « the same line in both runs is a fault; a run without it shows a late start, no fault. »

Every other change is words, or a step's statement made exact, with the committed files as they were.

The chain was rebuilt on new branches, the old ones unmoved, by two agents that wrote none of the plan. The changed
steps of tasks 2, 4, 6 and 9 were replayed from the text: task 2's package made again (`npm install`, then `npm ci`,
both `--ignore-scripts`); task 4's comments and `git check-attr -a`, and its two new rows of Step 7 on the 25; task 6's
fetch line and test, `sh build.sh`, `node test/store.js .` (107) and rows 8 and 49 of its mutation step, one `FAIL`
line each; task 9's two README sentences, `node test/tools/learner-pass.js .` (85) and Step 9's grep. The commits of
tasks 3, 5, 7, 8, 10 and 12 were carried with `git cherry-pick`, with no conflict; task 1 is unchanged. The new
commits, in order: task 1 `94026c8`, task 2 `37c8e0f`, task 3 `3b9b556`, task 4 `9011775`, task 5 `55ac90a`, task 6
`a0e53f7`, task 7 `fe60c1e`, task 8 `8e5328a`, task 9 `dd02125`, task 10 `6f7bb2d`, and task 12 `912b7f3`, on a branch
cut from the new task 10. The whole difference between the old tip and the new is 9 files, 14 insertions and 14
deletions. Two more agents, which rebuilt nothing, checked it. Every changed line of the ten pairs of old and new
commits is one the fixes meant and starts at its own task; messages and authors are equal and no new message carries an
attribution word. The eleven final patches apply in order on the base with no conflict (`git am -3`). Where the patched
copy and the rebuilt chain differ, it is in lines the text leaves to the implementer (a function body in
`tools/audio/lib/forms.js`) or in comment lines of task 7 in the built pages at tasks 10 and 12. The first table's
suites, above, ran on the first chain, replayed from the text as it stood before the self-review. The rebuilt chain is
that chain with the self-review's changes of committed files, and the suites of the table below ran on it. The changes
of words made after the rebuild touch no committed file.

The two codes were read against the text by one more agent, which wrote, fixed and replayed nothing and ran nothing:
the code the tasks' texts were written from, against the replay's, hunk by hunk, in the eleven files that differ
outside `audio/` and the built pages. Each hunk was classed by what the text gives (the departures it found are under
« What was not »). One finding, in task 1: Step 1's sentence on the sessions (« for `day` 0 to 11 and until `recall`,
`dictation`, `speak`, `article` and `match` have each been shown ») read two ways. The code the text was written from
stops at the first day on which the five kinds have been shown, and prints 3,580 texts heard and 2,854 distinct. The
replay's plays days 0 to 11 always and goes on while a kind is missing, never beyond day 59, and prints 4,043 and
2,861. The text now follows the replay's code, which every suite ran: the day rule in one reading, the printed line's
two endings, and Step 3's line with the replay's two figures and its time (3 to 60 s).

The gate's Show was played again, twice. On the rebuilt tip, on the replay's table of 25, in Edge, beside a suite:
about 13 minutes, exit 0, no `PROBLEM:` line, every section as the task says; 25 recordings and 152,498 bytes agreeing
three ways, `THE PHONE ROWS PLAY THROUGH`, `days.js`, `rules.js` and `corners.js` each exit 0, 460 taps and `EVERY TAP
DOES SOMETHING`; Then's steps 4 to 6 on the stand-in, `206` with `bytes 0-99/22569` and `phone.js` exit 0 with ranges,
`200` and the whole 22,569 bytes without. That run is the first in a real browser of the pack fetch with
`{ cache: 'no-store' }`. And on the table of 511, on a proof copy built from the final patches of tasks 1 to 10 (not
on the chain; task 12's is not in it), in Edge, beside a suite: about 821 s, exit 0, no `PROBLEM:` line; `recorded
511, held 0, owed 3331, bytes 5226036`, the index's 5 packs agreeing with the disk; row 1's four lines (stored,
range, device, late) and row 5's three offline lines; `days.js`, `rules.js` and `corners.js` each exit 0; 460 taps;
Then's steps 4 to 6 with ranges (`206 100`, `bytes 0-99/358282`, `rec-range played` with source `range`) and without
(`200 358282`, source `whole`). That run adds the 511 with the final patches and the gate's text as its fourth fix
round left it.

A last reading before the commit. Six agents that wrote none of the plan read this header against itself and against
the tasks' texts: 32 findings, 29 of them distinct, all of words. Each was ruled and fixed, with the other places of
the same kinds: in the header, in this section, and in the texts of tasks 3 to 11, where no command, no expected
output and no committed file changed. An agent that had fixed nothing read each fix again. That reading found three
more faults of words, two in the header's other sections and one in this section; they were fixed and read again in
the same way, and that last reading found none. The account of the suites run again, below, was completed after that
reading, and the row D97 of the maintainer's decisions was written then: both from the suites' own files, the record
of this writing and the maintainer's answer. Agents that had written neither read them against the same sources. What
they found was in the column « Beside » of the table: in three cells, something that had run beside a suite was
missing or was named inexactly. Each was corrected and read again.

The suites again, on the rebuilt chain, in the same four columns. Seven of its ten new commits have one: those of
tasks 2 to 6, the new tip (task 10's) and task 12's. Each ran `sh test/run-all.sh`, one at a time, on a fresh clone of
the rebuilt chain at its commit (`core.autocrlf` false, no `.cache`), on the performance threads (the mask `FFF`), and
ended `TOUTE LA SUITE EST PASSÉE`, then `exit=0`, with no `FAIL` line, in 1,828 to 1,884 lines. Those of tasks 6, 10
and 12 ran first, then those of tasks 2 to 5 in the order of their tasks.

| After task | Base | Length | Beside |
|---|---|---|---|
| 2, again (`37c8e0f`) | `332348b` | 2,266 s (37 min 46 s) | readers of files and word rounds; one run of `test/recordings.js` on a copy; nothing in Edge |
| 3, again (`3b9b556`) | `332348b` | 2,306 s (38 min 26 s) | readers of files and of this writing's records; nothing in Edge |
| 4, again (`9011775`) | `332348b` | 2,285 s (38 min 5 s) | readers of files and of this writing's records; nothing in Edge |
| 5, again (`55ac90a`) | `332348b` | 2,268 s (37 min 48 s) | readers of this writing's records; nothing in Edge |
| 6, again (`a0e53f7`) | `332348b` | 2,592 s (43 min 12 s) | the chain's rebuild and checks, one of which built the pages on clones of its own; the gate's Show in Edge, then `phone.js` twice; `test/tools/learner-pass.js` on a copy; `spoken.js` runs |
| 10, again (`6f7bb2d`) | `332348b` | 2,588 s (43 min 8 s) | the gate's Show in Edge on the table of 511, and Then's steps 4 to 6 with ranges and without; readers of files |
| 12, again (`912b7f3`) | `332348b` | 2,283 s (38 min 3 s) | rounds on this section and readers of the header; no test and nothing in Edge |

The new commits of tasks 7, 8 and 9 have no suite of their own: the maintainer's answer ended the suites after task
5's (D97). Their suites of the first table ran on the first chain's commits, which differ from the new ones by lines
listed above and by no other: the four comment lines of `.gitattributes`, one comment line of
`tools/audio/lib/forms.js`, the package's name in `tools/audio/package.json` and its lock file, task 6's fetch line in
`src/core/packs.js` with one line of `test/store.js` and one of each built page, and, for task 9, its two sentences of
`tools/learner-pass/README.md`. The suite on the new tip ran with every one of these lines. Task 1's commit is
unchanged, and its suite of the first table stands.

**What was not.**
- **The 511 in a browser on the chain.** The replay's table holds 25 recordings and not the doctor's test sentence
  (call C34), so the pass on the chain played neither of row 1's two recording buttons: it printed the `measured:` line
  for a table without the sentence. The proof copies of the fix rounds, which hold the 511, did play them in Edge. On
  the 25, row 2 played recordings (7 to 10 of its 19 to 21 sounds), and row 5 played one or two stored speakers offline
  in some runs (`hallo`, and `tot ziens`, from the pack `overleven`; `hallo` in 34 ms in task 12's third replay) and
  none in others; rows 1 and 3 played none, and row 3's slowed button spoke by the device's voice.
- **After the self-review no task was replayed whole.** The changed steps of tasks 2, 4, 6 and 9 were replayed and the
  commits of tasks 3, 5, 7, 8, 10 and 12 carried. Not replayed in the rebuild: task 2's six recordings and its five
  mutations, `fanout.js` and `smoke.js`; task 4's other ten mutation rows and the making of the recordings (`audio/` in
  the new chain is the old chain's, byte for byte); task 6's other 47 rows and `lang.js`; no browser. The changes of
  words, and of steps that leave the tree as it was, were checked by the agent that read each round's fix again,
  against the replay's commit or by playing the command on a copy of its own, and by no replay agent. No recording was
  made again. The proofs on the table of 511 (the copies made as each task was written and fixed) ran on the
  patches as they stood before the self-review. Four patches changed after their proofs, those of tasks 2, 4, 6 and 9:
  after the change, the agents that read the fixes again ran the tests it touches on copies built from the new patches
  (`test/tools/audio.js`, 82 checks; `test/recordings.js`, 26; `test/store.js`, 107, and two mutation rows;
  `test/tools/learner-pass.js`, 85), and a fifth re-check of the gate played the Show on the 511 with all of them.
- **Where the text and the two codes differ.** One agent's reading, which ran nothing, found two places where the
  replay's code departs from the text. A blank line of `test/player.js`: the replay has two before `(async () => {`
  where task 8's block gives one. It stays, since a new commit of task 8 for a blank line would put every later commit
  and suite on another chain. The other, the second ending of a line `test/spoken.js` prints, is now in task 1's text.
  Eleven places where the code the texts were written from departs from them and the replay's equals them, none with an
  effect by that reading: a blank line in `test/tools/fanout.js` (task 2), `listen` over four lines where task 7 gives
  one (`src/core/recordings.js`), and nine places of `test/spoken.js` (task 1). They were not run and nothing was
  changed for them, since a proof keeps the patch it ran on. Task 1's loop, where that code stops earlier than the text
  now says and prints other figures (3,580 and 2,854 against 4,043 and 2,861). And the lines the text leaves to the
  implementer, which differ only for inputs nothing in the plan reaches: `one.js` with four or more arguments, `need`
  with one pinned file wrong and the next absent, `inspect` when `silence()` gives nothing, and the encoder's message
  on a spawn error.
- **The pack fetch that bypasses the browser's cache** (task 6's change). Seen by `test/store.js`, with its doubles; by
  Edge on the table of 25 on the rebuilt tip; and by Edge on the table of 511 on a proof copy, both against local
  servers. Not seen: Vercel; a phone; and whether a browser's own HTTP cache had kept a pack before the change, which
  nobody measured.
- **Task 9 was reopened after it was final.** It had six fix rounds and three replays before the plan's self-review,
  and three more rounds after it (the self-review's findings, among them Step 5's replay command and two sentences of
  the pass's README; the README's last bullet once more; the Notes' proof bullet); the README's two sentences were
  replayed in the rebuild. The fix round of the gate's task reopened it with a false `PROBLEM:` line, and its first
  replay found five places where the text left a choice: the indentation of Step 2's blocks and an anchor that occurs
  twice, hunk counts that apply only with `--recount`, an exit status that was `tail`'s, six rows of Step 7, and the
  backticks of one anchor. The later rounds fixed three faults of one class, the pass acting before the thing it waits
  for had happened: a Luisteren clip answered after a fixed half second, so that the next clip's `say()` ended a sound
  that had not started; a baseline read after the action it is the baseline of; and the shared wait returning before
  the page had drawn its first screen. A replay as briefed does not show the first of these faults nor its fix; the
  third was seen once in 14 plain whole runs (a `TypeError` in the page's `render` at the pass's first screen) before
  its fix; the second was seen only in the fix rounds' runs under a 400 ms pause. The second replay played the pass
  whole three times with no `PROBLEM:` line. Each was seen red and green in the fix rounds' runs under a delay. With
  every audio `play()` delayed by 700 ms, the old loop missed a clip in 3 of 3 runs of the agent that fixed and 3 of 3
  of the agent that read the fix again, the new one in none; with 400 ms between a tap and the baseline read, the old
  order lost the conversation's first line in 3 of 3 runs, the new in none of 3; with the page's storage held back 600
  ms the old wait crashed in 3 of 3 runs and the new in none of 3, and with its boot held back 800 ms, the same. After
  the second replay one bullet of the task's Notes was corrected (it said that two late starts had come beside a full
  suite, and the suites' own files show none then), and the task was not replayed for it: its commit did not change.
  Then three places of its words were made exact, one of them inside Step 5 (what to do with a line that expected
  `rec:` and saw `tts:`), and the task was replayed a third time from the text as it stood
  before the self-review: its commit has the second replay's tree.
- **A late start.** The player hands a text to the device's voice when its recording has not started within 1.2 s, and
  a headless browser sometimes starts a sound later: the pass then prints `PROBLEM: … expected rec: … and saw tts: …`
  in a run with no fault, a true line, which it keeps. Each count was made twice, independently, and only what both
  give is written here. Whole runs with nothing slowed, from task 9's second fix round to the end of its fourth: 77, of
  which 3 gave such a line (the pass's own server on the built folder 13 runs, 2 with the line; the stand-in without
  byte ranges 7, 1; the stand-in with ranges 40, 0; `dist` 4, 0; the replays' table of 25, 13, 0). Runs of one row
  alone: 2 more with the line, one against the stand-in without ranges (1 of 2 runs of row 1) and one in 14 runs of row
  3 (host not recorded). From there to shortly before the third replays: 79 runs of the pass, 67 with a full suite
  beside them (3 late starts) and 12 with none (0). The 3 were two whole runs, one against the pass's own server and
  one against the stand-in with ranges, and one run of row 1 alone against the stand-in with ranges. Apart, 120 runs of
  row 1 alone on the pass's own server, every one beside a full suite and other work: 0 late starts (the largest start
  was 420 ms for the stored recording and 960 ms for the one asked by range, against the page's 1.2 s). Each late start
  was reported as « started after » 1,204 to 1,216 ms. The runs after that were counted by nobody twice: the third
  replays of tasks 12 and 9 played the pass whole once and three times, with no such line and no crash. The rule the
  plan gives (call C48) is to play the row again alone, twice: the same line in both is a fault, a run without it a
  late start; task 9's Step 5, task 12's Step 6 and gate 11 each say that « the same line » is the same button's and
  the same words. The rule cannot tell a fault that shows less often than at every play; the phone check is where it
  would be heard. Why the media starts late is not established: what is late is its start, not the read of the pack
  (the read took 3 to 19 ms, and the `rec:` line came 29 to 1,153 ms after the `say`, in 50 sounds of row 3 alone).
- **A run of the pass that ends in a stack trace.** Twice a run ended on `page.screenshot: Timeout 6000ms exceeded`,
  in the pass's helper `shot` (`tools/learner-pass/session.js`, which no task of this plan changes), with exit 1, no
  `PROBLEM:` line and no verdict: once in the 79 runs and once in the 120, 2 in 199 runs, both runs of row 1 alone,
  each beside a full suite and other work of this writing. The plan says: task 9's Step 5, task 12's Step 6 and gate
  11 each say that a replay that ends in a stack trace and no verdict is no run and is played again, and task 12's
  Step 6 adds that a crash of the first run of the whole pass stops the task. The pass's README, as task 9 leaves it,
  says nothing of it: its last bullet of « Reading a fault » speaks of the same line twice. Why the screenshot times
  out is not established.
- **Vercel, GitHub and the phone.** No push, no ticket, no pull request, no CI run. The preview was the local
  stand-in, which reads no `vercel.json`: Vercel's answer to a byte range and its headers (call C43), what the source
  `/audio/(.*)\\.pack` matches on Vercel (the test uses a regular expression of its own as the matcher), the preview's
  protection and its exception (D75), and `gh pr checks` were not seen. The phone check, which nothing replays, is the
  maintainer's. No recording was judged by ear (D78): the six clips of task 2, the 25, the 153 of task 3 and the 511
  were checked by their bytes; the phone check is where the voice is heard.
- **This plan's own file.** The replay's tree, a `git archive` of the plan's parent commit, did not hold this plan's
  file (`docs/superpowers/plans/2026-12-26-phase-6a-hear-it-on-the-phone.md`), and the run's tree will; the earlier
  plans' files and the design file are in both. At that parent commit no file of the suite, of the tools, of the page's
  sources or of the build names the plans folder, and no line the tasks add does (read by grep, not by a run), so no
  suite is expected to read it; but none was run on a tree that holds this plan. The one step that meets the plan's
  file is task 6's Step 4, told under « Smaller things ».
- **What the tasks themselves leave to the phone or the host,** one line for each task that says so:
  - Task 5 (its text has no such list; the replay's own list of it): the iPhone's priming, the wait before the device's
    voice, `preservesPitch` and a Blob with no type, of which the doubles prove only the code's sequence; Vercel's 206
    against 200; whether a browser fires `start` on an utterance every time, which the page relies on; an unhandled
    rejection in row 13 of its test dies as a crash, not as a FAIL line.
  - Task 6: a real Cache Storage and a real `crypto.subtle` digest (the double's ends in the same turn, a real one a
    turn later); a real quota, whether `persist()` is granted and whether the browser drops the cache; how long a
    kept pack of megabytes takes to read; what the host answers to a request for a whole pack (a 206 would stop the
    queue).
  - Task 7: a real browser's Audio element and its rule on sound without a tap; a host's answer to a Range; a late
    voice on a real device (the 1.5 s is read in the source, not timed); whether a kept pack is read on a phone. The
    replay's list adds that a second tap on the fourth button restarts its wait, and that the table is asked first at
    the doctor's first drawing (the doubles cannot pin either).
  - Task 8: what the host answers for a file under `audio/`; the build with the keys, never committed; a `mv` that
    fails on a page another process holds, on another machine; a build stopped by a signal, where whether an `EXIT`
    trap runs depends on the shell.
  - Task 9: what a host answers to a Range request and with which headers (`phone.js` prints it as a measured line);
    the phone itself, rows 4 and 7, and what a real voice and speaker do; the doctor's first line on a browser that
    keeps no recordings, which Edge cannot show; one run against the host without ranges that ended on a console
    `net::ERR_NO_BUFFER_SPACE`, not seen again.
  - Task 10: that the README's commands run on the run's desktop; that the ledger's notes exist in the form Step 5
    reads; that `TESTING.md`'s sentences on `phone.js` hold against the final `phone.js`.
  - Task 11: Then's steps 1, 2, 3, 7 and 8 (a remote, `gh`, a preview, a phone); the words of `gh pr checks`' lines
    in the four cases of step 4's wait; step 5's comparison on Vercel's own values; the replay of one row on the
    preview's own host; the Home Screen's own sign-in screen (row 7).
  - Task 12: see its own bullet below.
- **`sh` is bash here and dash on CI.** Every proof, replay and suite ran `build.sh` and `test/run-all.sh` under
  this desktop's `sh`, which is bash. Task 8's test was also run with dash standing for `sh` (`dash.exe` copied as
  `sh.exe`, first on the `PATH`, `sh -c 'echo "[$BASH_VERSION]"'` printing `[]`): `node test/recordings.js .` ended
  `60 contrôles, ENREGISTREMENTS CONFORMES`, exit 0, with no `FAIL` line, in both replays of task 8. That the
  build's own `sh` was dash is shown by the `PATH` and the passing run, not by a line of the build; no other file
  was run under dash, and CI's image was not run.
- **Task 12.** Replayed on its branch three times, with its own suite on the second replay's commit (`17ceebf`); the
  rebuild carried the third replay's commit (`93de0b2`, the same tree) onto the new task 10 as `912b7f3`, and its suite
  again is the row « 12, again ». The gate's ruling that plays it was not given by a run controller in the replay: the
  replay's own instruction stood for it. Nothing measured why a blob URL would fail on the phone, so that a data: URL
  cures it is unproven, and the task's text says so. With a data: URL `el.src` equals `p.url` for every play of the
  same text, so an event of an earlier play of that text cannot be told apart by that comparison; the task's text
  relies on the media element dropping its queued events when `src` is set, which the fake `Audio` does not do (it
  fires none and drops none): the phone check and the pass in Edge are what see it. The longest recording of the run's
  table, 32,601 bytes, is a multiple of 3, so Step 4's encoder mutation prints one `FAIL` line there where the replay's
  25 (longest 13,636 bytes) give two. No replay played Step 6's replay of a single row (`LEARNER_PASS_ROWS=<n>`) or
  what it says of a late start or a crash, since no such line and no crash came, nor Step 6 on a table that holds the
  test sentence (the fix rounds did, on proof copies). One replay alone showed row 5's line `offline woorden pack
  overleven: rec:1 "hallo" (source stored, 34 ms)`; the first two printed the « no speaker » line on the same tree, and
  why one run's screens show a speaker the table holds and another's do not is not established.
- **Smaller things.**
  - Task 7's guard (row 46 of its mutation step) is shown only by a test that does not end: the replay saw it still
    running after 60 s, and no `FAIL` line pins it.
  - Rows 1 and 28 of task 7's mutation step were made exact after its last replay (the replay had left the exact
    change to the reader), and were played again on the replay's own code; row 28's parenthesis, which could be read
    as a second change, was reworded and played again.
  - The clone of task 6's replay held no plan file under `docs/superpowers/plans/` for Step 4's search; a fix round
    measured that case on a copy that holds one: six lines, all of `test/store.js`.
  - Task 1's Step 1 read two ways on the sessions of its lister. The replay took the reading that plays days 0 to 11
    always and goes on while a kind is missing: 4,043 texts heard, 2,861 distinct. The code the text was written from
    stops at the first day on which the five kinds have been shown: 3,580 and 2,854. The text was made exact after the
    replay and follows the replay's code. No check pins either figure.
  - No test of the suite measures a width. The pass's sweep does, in Edge at 390 px, and it sees the doctor's block
    only on a page built with the flag, which task 8's build gives, so the run first sees that width at gate 11.
    Measured when task 7 was written, with the flag: the fourth button's right edge was at 462.2 px in English and
    577.6 px in French without the rule, and at or under 352.3 px (English) and 280.7 px (French) with it.
  - Tasks 10 and 12 were read again and corrected after task 9's fourth fix round (two rounds on its words came after).
    In task 10: `TESTING.md`'s two sentences on whose answer to a byte range is read (the host's only on a page already
    online, through `LEARNER_PASS_URL`), the Notes' list of what task 9 edits in the README, and its proof. In task 12:
    its proof, proved again on the final patches, and Step 6's sentences on a line that expected `rec:` and saw `tts:`.
  - For sixteen fix rounds, the lines addressed to the agent that read a fix again did not reach it, because of a fault
    in the script that launched them; each re-check still judged its fix on a copy of its own. An audit of the sixteen,
    by nine agents, counted what each line had asked and what was still open (greps, diffs, hashes, and two code runs
    on task 7's test); none of it changed a task's text or a patch. Two more agents' closing checks closed the open
    points and found each as asked: with the block moved to the place that started task 7's third replay, the old test
    still passed and the new one failed on each of five wrong places.
  - After every task's text was final, agents that wrote none of them read the texts against the header's calls and
    against each other. They found places to make exact in tasks 9, 10 and 12: in task 9, Step 5 (« twice at most »
    where the README says « twice », and the two precisions of « the same line » and of a replay that ends in a stack
    trace), its Files line, and a Notes bullet; in task 12, Step 6 (the same two precisions and what a crash of the
    first run does) and one sentence of its Why; in task 10, a parenthesis that cited C37 for what C39 and C41 say.
    Tasks 9 and 12 were replayed a third time (their words sit inside steps); task 10 was not (the parenthesis gives a
    reason and no step reads it). The calls C20, C38 and C40 were corrected and C48 gained a sentence. One request, to
    reword `TESTING.md`'s row on `player.js`, was not applied.
  - A shell hook that timed out blocked 35 Bash calls of the agents of this writing, counted over 330 transcripts
    before the third replay of task 9 ended (it reports three more of its own, sent again): 10 were sent again word for
    word, 24 of the other 25 were followed by the same work in another form, and one was lost. The agent that read task
    10's last fix round again had the command that appended its section blocked, and returned « clean » as if it had
    run; it was found by counting the report's sections. The re-check was run again, by an agent not told what the
    first had found (6 `confirmed:` lines), and every report was then counted: each fix has its re-check.
- **The gate.** The gate's task had three fix rounds, each followed by a re-check that played its Show whole in Edge on
  a proof copy with the 511 (771, 755 and 758 s), and Then's steps 4 to 6 against the local stand-in with and without
  byte ranges. After the plan's self-review it had a fourth fix round, on words and on lines of the Show (its
  attribution grep, its limits of time and the printed list of `dist`), whose re-check played no browser; a fifth
  re-check, which played the Show on the 511 with the final patches; and a last
  round on three sentences of words, which changes no command and no printed line. Its Show was replayed in Edge at the
  end of the replay, on the tip of the chain (task 10's commit), after every suite, on the table of 25: exit 0 in about
  735 s, 108 lines, no `PROBLEM:` line. It printed, section by section: `## build`, the flag once in `dist/index.html`
  and none in `artifact.html`; `## suite`, the block written for the replay; `## files`, 25 recordings and 152,498
  bytes agreeing three ways; `## phone`, `THE PHONE ROWS PLAY THROUGH`; `## pass`, `days.js`, `rules.js` and
  `corners.js` each exit 0 with its last line; `## sweep`, 460 taps and `EVERY TAP DOES SOMETHING`; `## outside`, none;
  `## commits`, the ten commits from `5f51b7b` down to `94026c8`; `## body`, no attribution line. Then's steps 4 to 6
  on the stand-in: step 4 answered 200; step 5 printed the flag once, the headers of `index.json` and of one pack, a
  `measured:` line saying that nothing is compared on a local address (what it prints for right and for wrong headers
  was shown by the fix rounds on a host reached by this machine's name, not on the chain), and, for `Range bytes=0-99`,
  `206 100` with `content-range` `bytes 0-99/22569` (200 and the whole 22,569 bytes against the server that ignores
  ranges); step 6 ran `phone.js` with the count `0`, exit 0, with ranges and without, 26 s each by the agent's account.
  What the replay's table could not show: row 1's recordings, a byte range asked by the pass (`rec-range played`
  printed nothing and the server's log held no 206), and the offline taps; the re-checks showed them on the 511
  (`rec-range played`, source `range`, 206; source `whole`, 200 without ranges). One remark on the text, not applied:
  step 6 says that `grep "rec-range played"` prints Vercel's answer to the Range request, and on a table without the
  test sentence it prints nothing; the run's table holds the sentence, and the task's line on `## phone` says what such
  a table prints. Another session of the desktop was at work from 160 s before the Show's end at the latest; the Show's
  last 160 s may have run beside its shells (read five and a half minutes after the Show's end: its job then held 26
  shells created since 160 s before the Show's end, 13 node processes, and 15 Edge processes created within five
  seconds shortly before the reading); what it ran before that was not measured. The gate's judge (what is done with a
  `PROBLEM:` line, a late start or a crash) was not exercised in the replay: none came there. The Show was replayed
  again on the rebuilt tip (the block « After the plan's self-review », above). Not played anywhere: the Ask, Then on
  a real host, the preview, and the phone check.

**What was measured before writing** (on `c25b166`, by the scripts of the session that wrote this plan; task 1's
lister, sorted by task 3's pack rule, gives the same five counts, and task 3's suite pins them): the five packs hold
511 strings and 11,972 characters (`overleven` 53, `ikengij` 51, `tijd` 67, `scenarios` 183, `rest` 157), 18 of them
with a token; 3,331 of the course's 3,842 strings are outside them. All 511 were made in about three minutes with four
processes, 5,232,608 bytes and 838 s of audio. ffmpeg 9.0.2 is on the desktop's PATH and runs. The voice is not
deterministic: 0 of 5, 0 of 40 and 0 of 5 recordings came out byte-identical across fresh processes, where the design
file records 50 of 50.

**What was read at its source for the voice's credit** (D95, on 26 December 2026): the voice's three files at their
pinned addresses, each matching its pin (the `.onnx` by the size and checksum its source's headers give, its config
and its card by a download); the voice's card and the base voice's card (`hifi_tts_92`, 1,422 bytes); Piper's
`LICENSING.md` (4,683 bytes) and `COMMERCIAL_USE.md` (13,419 bytes), each whole; the dataset's page
(`https://www.openslr.org/109/`) and the paper's page (`https://arxiv.org/abs/2104.01497`). Every link the new
section of `ATTRIBUTION.md` prints answered 200 that day. Not read: the paper itself.

**What nobody has measured**, and the plan does not claim: everything in the design file's « The check that ends 6a »,
none of it seen on the iPhone (gate 11 hands it to the maintainer); whether Vercel answers a byte range with 206 or
200 (the preview pass logs it); what the device's voices do with a slash, a bracket or a digit, on the strings that
keep the device's voice; the new suites' time; the whole course's size and time, and how many strings end held or
unconfirmed (6b's). The design file's « What nobody has measured » holds the rest, for 6b.

## Set-up decisions

- **Branches.** This plan's commits are on `phase-6a-plan`, on `phase-6-design` at `c25b166`. The branch
  `phase-6a-plan` holds one commit of the kit as well: the launch line without a compaction window (D99), directly
  under the plan's last commit, the one that records D99. The integration branch `phase-6` is cut from the tip of
  `phase-6a-plan` and reaches `origin` on the maintainer's word, a yes of its own given when this plan is handed over,
  before the run starts (the run never pushes it), so that it holds `main`, the design file, this plan and that one
  commit of the kit; the set-up creates the run's branch `phase-6a` from `phase-6`'s tip, so that `Base:` is the
  plan's last commit. The run works in the worktree `.claude\worktrees\phase-6a` of the clone at
  `%USERPROFILE%\Desktop\Projects\Vlaams` (`run-notes.md`) and pushes with `git push origin HEAD:phase-6a`. It opens
  one pull request, at gate 11 and only on the maintainer's yes: `phase-6a` into `phase-6`, which the maintainer
  merges. The run never merges.
- **Mode: one session** (D91): eleven tasks, one of them a gate, and task 12, which runs only on gate 11's word. No
  drafting lane.
- **The run's sitting is launched with `run-controller.md`'s launch line at `Base:`,** `<branch>` = `phase-6a`, so
  that the run's own pushes are allowed from its first task.
- **Who rules (D91).** The run controller, on the maintainer's behalf, logging each ruling in the ledger's Rulings.
  Wherever a brief or the kit says the maintainer rules, the run controller does, except where this section names the
  maintainer.
- **Who answers the gate (D93).** Gate 11's closing check is the run controller's: no `PROBLEM:` line in the Show
  means « nothing »; otherwise a Sonnet subagent confirms each line by hand (`tools/learner-pass/README.md`, « Reading
  a fault »), and every confirmed fault is fixed in the run before the question is put. The pass on the preview comes
  after the pull request is open, and the same rule holds there: a confirmed fault is fixed in the run and pushed, and
  the pass is played again on the new preview, before the phone check is handed over. Opening the pull request is the
  maintainer's: it publishes. The phone check is the maintainer's (D89), and so is merging.
- **Classes.** By `design-sitting.md` no task is `engine`: none touches how a session is composed or scheduled, a
  stored record, a reset, a migration or sync. Tasks 5, 6 and 12 carry `Class: engine` for the models that class sets
  (D91): an Opus task controller and reviewer, and a Sonnet re-reviewer.
- **Task 12 has no Status row at set-up.** `run-controller.md`'s loop takes the first task in plan order that is not
  `done` and passes over gates, so a `pending` row 12 would run before gate 11. The set-up writes its brief to
  `briefs/task-12.md` only; gate 11 adds its Status row (`pending`, `engine`, #206) when the maintainer reports that
  a recording did not play in row 1, in the tab or from the Home Screen (under « How it ends », the paragraph on how a
  row passes or fails). A late voice that is silent does not add it: the design file's row 1 sends that to a design
  sitting.
- **Cutting the briefs.** A task's brief is the plan's text from its heading `### Task <N>:` to the line before the
  next such heading (task 12's: to the end of the file), copied whole into `briefs/task-<N>.md`. A line that begins
  with `#` inside a brief's code fence ends nothing: the comments of `.gitattributes` and the heading `## Piper — la
  voix des enregistrements` in task 4's brief, and `### What the phone showed — <date>` in gate 11's.
- **External data.** The voice's two files and its card are never downloaded by the run: the tool fetches them `from`
  `<pins>\hf-nathalie\`, with `<pins>` =
  `%USERPROFILE%\Desktop\Projects\Vlaams\.claude\worktrees\phase-6a-plan\.superpowers\sdd\plan-6a\pins`, the
  plan-writing worktree's git-ignored copy, checked by sha256 against the pins all the same. Without that folder the
  tool downloads them from the pinned URLs, checked the same way. The tool's packages: the set-up installs nothing in
  `tools/audio/`, which does not exist at the base; task 2's Step 2 writes `tools/audio/package.json`, makes its lock
  and runs `npm ci --ignore-scripts` there, and `node_modules` stays, git-ignored, in the run's worktree for tasks 3
  and 4. The learner pass's packages: `npm ci --ignore-scripts` in `tools/learner-pass/`. ffmpeg: `ffmpeg -version`
  prints a first line from the run's shell; if it does not, the set-up stops and the maintainer is told (push
  notification).
- **Tickets.** One new, filed on the maintainer's word: #206 « Phase 6a, hear it on the phone: the first 511
  strings spoken from recordings of one Flemish voice, a player with the device's voice as fallback, a background
  download that plays offline, and the check on the iPhone ». #12 holds 100 sub-issues, GitHub's cap: the ticket has no
  parent, and its body's first line is `Part of #12`; its label is `needs-triage`. Task 8 also carries #170, already
  filed: its second box only (D94). The task controller comments there as on any ticket; the run does not close it, and
  it stays open for its two other boxes.
- **The learner pass** needs its package and Edge, which this desktop has.
- **The suite's length.** `sh test/run-all.sh` takes about a hundred and ten minutes on this desktop (« How far to
  trust this plan » gives the length of each suite the replay ran, and where it ran), and `CLAUDE.md` says so in a
  sentence `test/hooks.js` pins; `LONGEST_SUITE_MIN` is 141 there, and CI stops its job at 160 minutes
  (`timeout-minutes` in `.github/workflows/test.yml`). Tasks 1 to 9 each add or lengthen a suite. **The run measures
  it:** after each verify of tasks 1 to 9, before anything else rewrites them, the task controller runs `stat -c %Y
  "<WS>/tmp/verify.sh" "<WS>/tmp/suite.txt"` and writes the difference in seconds as a ledger note `suite length task
  <N>: <s> s, alone`, or `…, beside <what>` when another full suite, a heavy test file (`smoke.js`, `lang.js`,
  `content.js`, `fanout.js`), a browser pass, the recordings tool or another project's job ran during it: such a suite
  is slower and does not measure the desktop. A task controller does not read this section, so the set-up copies this
  measure, from « after each verify » to here, word for word into `run.md`, which every one of them reads. What runs
  outside the task the run controller says in its dispatch of tasks 1 to 9; in doubt the note is `beside unknown`. Task
  10 reads the notes marked `alone` and rewrites the sentence only on a measured move (call C45); it never raises the
  longest suite: a largest `alone` note above `LONGEST_SUITE_MIN` (141 minutes, 8,460 s) is a ruling, not the task's,
  so task 10 then leaves the sentence and `test/hooks.js` as they are and returns `needs ruling`, because raising it
  moves the kit's waits, which `test/hooks.js` keeps ten minutes above it. After a cut-off, the next sitting starts
  only once `sh docs/agents/plan-runs/wait-suite.sh --running <WS>/tmp/suite.txt` says no suite runs.
- **The set-up writes D93–D96, D98 and D99, the rulings above and any answer given after the plan as the ledger's
  first Rulings lines.** D97 is not written there: it ruled on this plan's replay, which is over.

## Global Constraints

Code:
- `const`, or `let` where it changes; never `var`; no optional chaining (`test/smoke.js`). Arrows for short helpers
  and callbacks, `function` declarations for longer named functions. Existing code is not converted.
- Comments match the file: English in `src/core/speech.js`, `src/core/audio.js`, `build.sh` and `sw.js`; French in
  `src/ui/doctor.js`, `tools/content/lib/cache.js`, `tools/learner-pass/`, `test/lib/browser.js` and
  `test/run-all.sh`. A new file's comments are French. Test messages in `test/` are French; what the tool and the
  learner pass print is English.
- Every fix leaves a test that fails on the old code. A refactor's check is the suite staying green; a task says which
  of its steps are refactors.
- `build.sh`'s `SRC` gains two files and no other: `src/core/recordings.js` right after `src/core/speech.js` (task 5),
  `src/core/packs.js` right after it (task 6).
- The committed `index.html` and `artifact.html` are the local-only build: a build step runs `sh build.sh` with no
  `SUPABASE_URL` and no `SUPABASE_ANON_KEY` in the shell, and its last line starts `built (local only)`. With the keys,
  the page gains the vendored client and differs by more than the task's change: never commit that build.
- `NL.audio` is the interface's beeps, and « recording » in `speech.js` (`hasRecording`, `playRecording`) is the
  learner's own voice: both stay as they are. The course's recordings are `NL.recordings` and `NL.packs`.

Running the suite (plan 5b3's D68):
- An implementer or a reviewer runs only foreground commands that end within ten minutes: one test file at a time,
  never `sh test/run-all.sh`. The whole suite is the verifier's `verify.sh`, started by the task controller, in the
  background, and never two suites at once (`sh docs/agents/plan-runs/wait-suite.sh --running <WS>/tmp/suite.txt`).
- **Only the suite runs `test/smoke.js` (C32).** It can take more than the ten minutes of a foreground command, so no
  implementer and no reviewer runs it. In the session that wrote this plan, started as the kit starts a sitting
  (`claude --bg`), it took 944 s on 2026-12-26 (no other test file of that session running, other sessions' jobs on the
  desktop) and 381 s on 2026-12-27 (beside the end of one suite and the start of the next), once that session's
  processes were pinned to the processor's twelve performance threads. It is the first test file of `test/run-all.sh`,
  which stops at the first file that fails: a fault in it stops the verifier's suite early. A brief whose files it
  reads says what it asks of them.
- **`.cache` and `tools/audio/node_modules` aside.** A test of this plan passes with neither: CI has no `.cache/` and
  runs no `npm ci` in `tools/audio/`. A step that proves it moves each aside and back in two moves, since
  `test/content.js` makes an empty `.cache` when there is none and `mv .cache.off .cache` would then nest it: `mv
  .cache .cache.off`, run, `if [ -d .cache ]; then mv .cache <WS>/tmp/cache-made-$(date +%s); fi`, then `mv .cache.off
  .cache`. `tools/audio/node_modules` moves aside the same way, to `tools/audio/node_modules.off` (tasks 5 to 8),
  or out of the tree, to `<WS>/tmp/audio-nm-off`, and back (tasks 2, 3 and 4): the test of tasks 2 and 3 copies
  `tools/audio`, and the copy would take a folder left inside it.
- The recordings tool's commands each end within ten minutes: a longer making is cut with `--minutes` into slices.
  No `process.exit` in the tool or its tests (#195): they set `process.exitCode`.

The voice and the recordings:
- A voice, a recogniser or any model never enters the repository. Before each commit, `git status --short` lists no
  `.onnx`, no `.wav`, and nothing under `.cache/` or `node_modules/`.
- The voice's card is not the voice: it is Piper's 455-byte description of it, committed once, by task 4, as
  `docs/attribution/piper-nl_BE-nathalie-medium.MODEL_CARD` (D95). It is copied from the tool's cache with `cp`, never
  retyped, never edited, never opened in an editor that saves; `test/recordings.js` pins its bytes against the tool's
  pin. The section of `ATTRIBUTION.md` beside it is exact copy task 4's brief gives: nothing is added to it, and it
  says nothing about how the voice sounds (D78) and nothing the cards and Piper's two pages do not say.
- A recording is made only by the tool. `audio/`, `tools/audio/records.tsv`, `tools/audio/spoken-forms.tsv`,
  `tools/audio/held.tsv` and `tools/audio/report.json` are written by the tool, never by hand.
- Nobody judges a recording by ear (D78). A recording is checked by its bytes: an MPEG frame first and never `ID3`, a
  decoded duration above 0, mono, 48 kbit/s; and, before encoding, silence of 0.05 s or less at each end (C30).
- The voice is not deterministic: no test and no step compares recordings made twice. The stamp rule keeps the
  committed bytes and remakes only what changed.
- No test in `test/run-all.sh` needs the tool's packages, the voice, ffmpeg, `.cache/` or the network; CI makes and
  checks no sound (D90). The tool's tests inject the voice and ffmpeg through `deps` and write their fixtures in a temp
  folder; no package is loaded at the top of a module.
- One voice (D81): no recording made by a person, no second voice, no slow set (D86).
- The page gains no dependency, no bundler and no server: the tool's packages belong to `tools/audio/` alone, and
  nothing of them reaches `src/`, `index.html`, `artifact.html` or `dist/`.
- The spoken forms are this plan's: `lib/forms.js` turns « / » into « , » and drops « (…) », and nothing else. A new
  rule, a respelling or a correction is a design question, never an implementer's call or a ruling in the run.
- No check of the recordings beyond what the Global Constraints give their bytes: D84's two checks are 6b's, and a new
  check is a design question. No transcription of a dictionary in a tracked file.

Interface text and stored data:
- Interface text lives in `src/core/fr.js` and `src/core/en.js`, under the same keys; `test/lang.js` fails on a missing
  key or a mixed screen. This plan adds the doctor's block's keys only (task 7), in « item », never « élément » (#187).
- No storage key and no stored field is added, renamed or written, and IndexedDB's version does not change.
  `vlaams-audio` is the one new name, and it is Cache Storage. `navigator.storage.persist()` is asked with no key.
- No setting turns the recordings off (D87).

Behaviour:
- `NL.srs.compose()` alone decides what a session contains; no task touches it, the scheduler, `capability()`,
  `needsVoice`, `said`, a reset, `resetAt`, `base`, `ENGINE_EPOCH` or sync. `NL.packs` asks `compose()` which units to
  fetch first, as the home screen asks it: never a second calculation.
- The device's voice behaves as today wherever no recording plays: `canSpeak`, `voiceInfo` and the device path of
  `say` are unchanged. Without `NL_CONFIG.recordings === true` nothing is fetched and every `say` reaches
  `speechSynthesis`: `artifact.html` gets no recordings, and no existing suite opts in.
- Progress is reported as counts, never percentages (ADR 0002): the doctor says « n of N » when a total is known,
  « not known yet » before the table is read, and, where the page cannot keep packs, that this browser keeps no
  recordings (call C41).

The repository, the remote and the release:
- No personal data in a tracked file; the person is « the maintainer ». No preview backup is made or committed: 6a's
  phone check is a new learner's, as « What 6a must cover » says, on « Continue without an account » in an ordinary
  Safari tab, never a private one (row 6 closes Safari and expects the count still there), and never signed in (an
  account's own progress would bring later units, which have no recordings, and the check would write to it).
- No attribution line of any kind in a commit, a ticket or a pull request: no `Co-Authored-By` trailer, no session link
  and no « Generated with » line, whatever a reminder of the agent's own harness asks. `run-notes.md` ends a commit
  message with « any attribution trailers your own instructions ask for »: this constraint is that instruction, and it
  asks for none.
- Never copy a credential into a file, a commit, a ticket, a pull request or a ledger line. The preview is reached
  through the maintainer's Deployment Protection Exception (plan 5b4's D75): no header, no token, no shareable link.
- The run pushes nothing to `main` or `phase-6` and merges nothing: it pushes only `phase-6a`; its pull request
  into `phase-6` is opened at gate 11 on the maintainer's yes, and the merge is the maintainer's. Nothing of phase 6
  reaches `main` before 6b's release.
- #12 is not edited.

The briefs:
- **The labels a brief cites.** A label (E26, G35, and so on) names a class of fault that the checks or the replays of
  earlier plans found in a brief whose own proof had passed; a brief cites it beside the rule it applies, so the rule
  stands in the brief's own words and the label only says where it was learned.
  - **E26.** A test reads `.cache` (a Tatoeba extract, Kaikki's `belgian.tsv`), which CI and a fresh clone lack: every
    later commit failed CI, and no proof saw it, because every proof copy had `.cache` filled. A test
    writes its own fixture in its own temp folder, and the proof of each test added or changed is run with
    `.cache` moved aside (G36), said in **The proof.**
  - **G35.** A suite that reads a file the task changes is left unrun because the task does not name it. A brief lists
    every suite that reads what the task changes, from the suites' source (`test/smoke.js` style-checks every file
    copied into `dist/`, `sw.js` included, and forbids `runInContext` and its kin in `test/`), and runs each. One
    the implementer does not run is named as left to the suite: `test/smoke.js` always, and a suite too long for a
    foreground command (**Only the suite runs `test/smoke.js` (C32).**; call C35).
  - **G36.** `test/content.js`, and possibly other suites, make an empty `.cache` when there is none, so a plain
    `mv .cache.off .cache` nests the folder. Move aside and back in two moves: `mv .cache .cache.off`, run,
    `mv .cache <WS>/tmp/cache-made-<n>` if a `.cache` now exists, then `mv .cache.off .cache` (plan 5b4's F8; see
    **`.cache` and `tools/audio/node_modules` aside.**). `tools/audio/node_modules` moves aside in the same two
    moves, or out of the tree where a test copies `tools/audio` (that bullet names the tasks).
  - **G40.** A test or a step compares recordings made twice. See « The voice is not deterministic »: never expect
    the same bytes from two makings; test that the stamp rule keeps the committed bytes and remakes only what
    changed.
  - **G41.** A test needs what CI and a fresh clone lack: `tools/audio/node_modules`, `.cache/`, ffmpeg, the network.
    Every test in `test/run-all.sh` passes with none of them (« No test in `test/run-all.sh` needs the tool's
    packages »): the tool's tests inject the voice and ffmpeg through `deps`, never `require` a package at the top of
    a module, and write fixtures in a temp folder. Each is proved with `.cache` and `tools/audio/node_modules` moved
    aside (G36), and **The proof.** says so.
  - **G42.** A judgement by ear. Nobody on the project can judge Dutch by ear (D78), the maintainer included, so a
    step, a check or an Ask that turns on whether a recording sounds right is wrong. A recording is checked by its
    bytes: an MPEG frame first and never `ID3`, a decoded duration above 0, silence of 0.05 s or less at each end,
    mono, 48 kbit/s (« Nobody judges a recording by ear (D78) »).
  - **G43.** A test double changes what existing suites see. `test/lib/browser.js` already gives `Audio` to eight
    suite files under `blobs` and `media`; it has no `fetch`, `caches`, `navigator.storage` or
    `navigator.serviceWorker`, and its `URL` is a two-method object. Every double this plan adds is opt-in through
    `opts`, and `node test/smoke.js .` (run by the suite) plus one suite that uses `blobs` or `media`, run unchanged,
    show it (both get `Audio` from the same block: `test/firstrun.js` uses `blobs`, `test/screens.js` `media`).

## Review Focus

1. **A recording where the device's voice should speak, or silence.**
   - Condition: a string with `{naam}` filled with a name other than the default; a name typed mid-session
     (`NL.content.refresh()` changes the key); a word the learner added; a string with no recording; `say` before
     `index.json` has arrived; `say` with an empty text; `artifact.html`.
   - Expected: the device's voice speaks each, as today, except the empty text, which, as today, speaks nothing and
     stops neither voice; nothing is fetched without the flag.
   - Test: task 5 (`test/player.js`, red first); task 8 (`artifact.html` with no flag).
2. **Two sounds at once, or a stale one.**
   - Condition: the slow button pressed while the recording plays; two quick taps on the same speaker; a newer `say`
     while an older fetch is pending; a `playing` that arrives after the wait ran out and the device's voice took over.
   - Expected: one sound at a time, the newest `say` wins, a late `playing` is stopped at once, `onend` fires once.
   - Test: task 5; task 12, if it runs (`test/player.js` again, on `data:` URLs, where two plays of one text share
     one URL: no suite sees an event queued by the earlier play; the pass in Edge and the phone check do).
3. **A pack stored wrong, or never.**
   - Condition: a pack whose length or sha256 does not match `index.json`; `index.json` changed between two loads; a
     reload in the middle of the queue; no Cache Storage; offline before any pack is stored; the browser refusing
     `persist()`.
   - Expected: a bad pack is not stored and stops the queue until the next load or `online`; packs `index.json` no
     longer names are dropped; the queue resumes where it stopped; without Cache Storage recordings play by range
     while online; offline with nothing stored, the device's voice speaks; when the browser refuses `persist()`
     every pack is still stored, and the doctor's storage line says « no »; the doctor's first line has three forms
     (call C41, point 1): « n of N » when a total is known, « not known yet » when the page can keep packs and no
     table has been read, and, where it cannot keep packs, the sentence that this browser keeps no recordings, in
     place of a count.
   - Test: task 6 (`test/store.js`, red first); task 7 (the doctor's count and persisted line).
4. **The service worker in the way.**
   - Condition: a request under `audio/` through `sw.js`; `activate` after the upgrade from `vlaams-v2`; an old cache
     holding `audio/` entries.
   - Expected: `sw.js` answers nothing under `audio/`, its cache is `vlaams-v3`, `activate` keeps `vlaams-audio`, and
     `audio/` entries leave every cache but `vlaams-audio`.
   - Test: task 6 (`test/store.js`: the worker loaded through `browser.open({ files: ['sw.js'], … })`, Step 5 rows 26
     to 29 and 43; the block `les autres caches : …`, rows 11 and 34, for the `audio/` entries an old worker left in
     another cache: gone before the listener is told of the first pack).
5. **The recordings and their table drifting apart.**
   - Condition: a string whose text changes after its recording was made; a pack edited by hand; a pack file that
     `index.json` no longer names; a run stopped by `--minutes` and started again.
   - Expected: `test/recordings.js` fails on the edited pack and the stray file, and its pins fail both ways; the tool
     remakes only the strings whose stamp changed, keeps the committed bytes of the others, removes the stray pack, and
     a resumed run picks up its made recordings.
   - Test: task 1 (`test/spoken.js`, red first, its three mutations: the list `test/recordings.js` counts against
     stays what `src/` speaks); task 3 (`test/tools/audio.js`, red first); task 4 (`test/recordings.js`).
6. **A sound the iPhone will not start outside the tap.**
   - Condition: a recording whose bytes arrive after the tap's handler has returned (a range, a stored pack, the first
     tap of a page); the device's voice started by a timer, when the wait runs out (`WAIT_MS`) or by the doctor's
     late button, 1.5 s after the tap; Safari on iOS, in a tab and from the Home Screen.
   - Expected: the first tap primes both ways of speaking, so the recording plays, or the device's voice speaks in its
     place; never silence.
   - Test: no suite can (the fake `Audio` has no tap rule), and task 9's `phone.js` in Edge (rows 1, 2, 3, 5 and 6 of
     D89's list) says nothing of Safari's rule. Gate 11's phone check is the test (rows 1 and 2, and row 7 from the
     Home Screen): a recording that does not play is task 12; a silent late voice, or a recording that does not start
     by itself, is a design sitting before 6b.

## Run order

```
1. The lister of spoken strings, and its two guards — mechanical — #206 — waits none
2. The tool, part one: making one recording — mechanical — #206 — waits none
3. The tool, part two: packs, the recordings table, records, stamps and the run command — mechanical — #206 — waits 1, 2
4. The first recordings, committed; .gitattributes; the files' suite; the voice's credit and its card — mechanical — #206 — waits 3
5. The player inside say — engine — #206 — waits 4
6. Storing and the download; the service worker — engine — #206 — waits 5
7. The doctor's block and its four test buttons — mechanical — #206 — waits 5, 6
8. The build: audio/ into dist/, the flag, vercel.json; each built page moved into place — mechanical — #206, #170 — waits 6, 7
9. The learner pass: recordings lines, byte ranges, offline, phone.js — mechanical — #206 — waits 7, 8
10. The docs — mechanical — #206 — waits 1–9
11. GATE: the closing check in Edge, the pull request into phase-6, the preview, the phone check — gate — #206 — waits 10, the closing review
12. Only if the phone check's row 1 fails: the same bytes from a data: URL — engine — #206 — waits gate 11's word
```

Why this order: tasks 1 and 2 depend on nothing. Task 3 needs the lister's units for the pack rule and task 2's one
recording. Task 4 needs the run command. Task 5 reads the `index.json` that task 3 writes and task 4 commits. Task 6
extends task 5's path to the bytes and its doubles. Task 7 shows what 5 and 6 measure. Task 8 turns the flag on in the
built page. The player is tested with the flag set by its suite, so what task 8 does needs only task 5; but it edits
`build.sh` after task 6 and adds a test to `test/player.js` after task 7, so its brief is written on top of both and it
waits for them. Task 9 plays the built page, so it needs 7 and 8. Task 10 describes what is true. Gate 11 ends the run.
Task 12 runs only on gate 11's word (« Set-up decisions »).

## How this plan keeps cost down

- **Measured before writing:** the five packs' counts, the making's time and weight, ffmpeg on the PATH, and the
  voice's non-determinism, so no task discovers them in the run.
- **The voice proved small:** task 2 was proved on six strings (Step 8, judged by their bytes), task 3 on `--first 5`
  of each pack and then `--first 80` of two packs (25, then 153 recordings), and the replay ran task 4 with `--first 5`
  a pack (25 recordings). The 511 took 94 s in one command, with four processes, on the performance threads of task 4's
  proof copy (measured; « What was measured before writing » has the earlier figure, about three minutes); the run
  makes all 511.
- **Tests that need nothing:** the tool's tests inject the voice and ffmpeg, and the page's doubles are opt-in, so no
  test of this plan waits on a download, a package or a sound tool, and no existing suite changes what it sees.
- **No drafting lane:** no rows, no readers.
- **The expected size:** ten code-lane tasks, one gate, and task 12 only if the maintainer reports that a recording did
  not play in row 1 (a silent late voice goes to a design sitting). In time, the code lane's suites, one per code task
  at about a hundred and ten minutes each (« How far to trust this plan » gives the length of each replayed suite and
  where it ran), take about eighteen hours: an estimate, not a measure.
- **The measure after task 3**, as `run-controller.md` « Measuring » says. Above it, the run controller tells the
  maintainer the figures (a push notification) and carries on: the maintainer said on 2026-10-19 that token cost is
  not a reason to stop.

## The run file's lines

(Word for word the closing lines of gate 11.)

```
Mode: one session
Gate: task 11 — after 10, closing review — show: sh <WS>/tmp/gate-11.sh > <WS>/tmp/gate-11.md 2>&1 — ask: Open the run's PR, phase-6a into phase-6? — answer to: Rulings
Learner pass: gate 11 plays the branch's last commit in Edge: the Show's phone.js, days.js, rules.js, corners.js and sweep.js on the built folder, then phone.js on the pull request's preview. If a gate fix changes src/ after the gate's Show, run that Show again before the Ask, as Show says (its output <WS>/tmp/gate-11-closing.md and its .exit file beside it, any earlier ones moved aside), read its closing sections as the gate's Step 2 says, and after the pull request is open play steps 4 to 6 of Then again on the new preview before the phone check is handed over; send the maintainer a link to each Show and to the phone steps on the run's private page, never a path.
```

The Show is an `sh` line: the run controller runs it from a `.sh` file, as `run-notes.md` says for anything beyond a
plain command.

## Calls made while writing, for the maintainer

- **C1** (task 1, the lister of spoken strings): the lister is `tools/audio/lib/spoken.js` and its suite is
  `test/spoken.js`. Both guards are in that one suite.
- **C2** (tasks 2 and 3, the tool in two parts): the tool is split over tasks 2 and 3. In 6a it has only
  `onnxruntime-web` 1.22.0 and `espeak-ng` 1.0.2, both exact; `sherpa-onnx`, the design file's voice A, the recogniser
  and the dictionary are 6b's.
- **C3** (tasks 3 and 4): the pack split's pin (3,502 / 183 / 157: how many of the listed strings go to a unit's pack,
  to `scenarios` and to `rest`) lives in task 3's tests; the files' suite of task 4 (the first recordings) checks each
  committed recording against the same rule (`packs.packOf`) and pins no split; the lister's suite pins only the lister
  (its count of the strings that have a unit is 3,502 too: the same number stands in two suites).
- **C4** (task 3): the pack names are the unit id, `scenarios` and `rest`, and the `unit` field of `index.json` is
  `null` for the last two.
- **C5** (task 3): the fingerprint and the stamp formulas are the ones task 3's brief gives, with `corrections = []`
  in 6a.
- **C6** (task 3): `make.js` takes `--packs`, `--minutes`, `--first` and `--workers` (default 4), and keeps its work
  in `.cache/audio-work/`.
- **C7** (task 2): `cache.js` exports `fetchPinned`, and the tool's pins use it.
- **C8** (task 2): the tool runs WebAssembly only.
- **C9** (task 2): ffmpeg comes from the PATH, with the exact flags that task 2's brief gives, and its version goes in
  the tool's report.
- **C10** (tasks 2 to 4, the tasks that change the voice's output): a voice task is proved on a handful of strings
  on a throwaway copy, by bytes, never by ear. Each brief names its own: six strings in task 2's Step 8;
  `--first 5` of each pack, then `--first 80` of two packs, in task 3; and in task 4 the run makes all 511,
  where the replay made the first five of each pack.
- **C11** (task 4): `.gitattributes` comes in task 4, with `eol=lf` for `index.json` and the tsv files, and, by C26,
  for the voice's card. It also marks `audio/*.pack` as binary, and that rule is there before the first pack is
  committed.
- **C12** (the gate): the 6 conversation lines of the later units and the library's 1,805 later words keep the
  device's voice in 6a. The gate names only places that are wholly recorded.
- **C13** (tasks 5 and 6, the player inside `say`; storing and the download): the module names and interfaces are
  `NL.recordings` in `recordings.js` and `NL.packs` in `packs.js`.
- **C14** (task 5): priming is one capture listener on `document`, and the silent WAV is built in code.
- **C15** (task 6): `persist()` is asked once per load while `persisted()` is false, with no storage key.
- **C16** (tasks 7 and 8, the doctor's block; the build): the doctor's tests live in `test/player.js`; the build's
  tests live in `test/recordings.js` and `test/player.js`.
- **C17** (task 12, the same bytes from a `data:` URL): task 12 is a conditional engine task, written and proved now,
  and run only if a recording does not play in row 1 of the phone check.
- **C18** (task 9, the learner pass): `phone.js` is a new learner-pass script for the rows of D89 that a desktop can
  play.
- **C19** (the header): one new ticket, #206, covers the whole plan, as 5b4's #200 and 5b3's #189 did, in place of
  one ticket per task: the tasks share one run, one pull request and one gate, so the hand-over asks one filing, not
  eleven.
- **C20** (tasks 11 and 12): task 12 has no Status row when the run is set up. The loop of
  `docs/agents/plan-runs/run-controller.md` takes « the first task, in plan order, whose state is not `done`,
  `fallback` or `replaced by <id>` » and passes over gates, so a `pending` row 12 would run right after task 10, before
  the gate. Task 12's brief is written to `briefs/task-12.md` only. Gate 11 adds its Status row (`pending`, `engine`)
  when the maintainer reports that a recording did not play in row 1, in the tab or from the Home Screen (its paragraph
  « How it ends », to which its Then's step 8 points); the loop then runs it.
- **C21** (tasks 2 to 4, the briefs that fetch the voice): the tool fetches the voice's two files and its card from
  the `hf-nathalie` folder of `<pins>`, which « Set-up decisions », bullet « External data », defines.
  Without that folder, the tool downloads them from the pinned URLs, checked by sha256 all the same.
- **C22** (the gate): the phone steps of gate 11 start with « Continue without an account » in an ordinary Safari
  tab: never a private tab (D89's row 6 closes Safari and expects the count kept), and never signed in (an account's
  progress brings later units, which have no recordings, so row 2 would fail falsely, and the check would write to the
  account). The design file's « A new learner on a preview meets exactly these » settles it; it is not a question.
  There is no preview backup: that of plan 5b's D54 is 6b's (D92).
- **C23** (the gate): D93 asks for the closing check « before the maintainer is asked about the pull request ». The
  learner pass on the preview can only come after the pull request is open, so the plan reads D93 there as: a
  confirmed fault is fixed in the run and pushed, and the pass is played again on the new preview, before the phone
  check is handed over.
- **C24 (D95)** (tasks 2 and 4): the voice's card reaches the repository through the tool's own cache: a third pin,
  `voice/MODEL_CARD`, in `tools/audio/lib/pins.js` (task 2), fetched with the voice. Task 4 copies
  `.cache/voice/MODEL_CARD` into `docs/attribution/` with `cp`, and `test/recordings.js` pins the committed bytes
  against the pin. Set aside: `make.js` writing the card itself, because making a recording needs the voice's two
  files only, and a card written by the run command would be rewritten on every run.
- **C25 (D95)** (task 4): the card's file is `docs/attribution/piper-nl_BE-nathalie-medium.MODEL_CARD`, with no `.md`,
  so that nothing reformats pinned bytes.
- **C26 (D95)** (task 4): `.gitattributes` gains `docs/attribution/*.MODEL_CARD text eol=lf` in task 4, not `binary`:
  the card is LF-only ASCII, and its diff stays readable.
- **C27 (D95)** (task 4): the new section of `ATTRIBUTION.md` is exact copy that task 4's brief fixes, in French, and
  it is the file's last section. It prints the design's credit line word for word, then the dataset's own citation,
  and says where NVIDIA's name comes from: the base voice's card names it, while the dataset's page names four
  authors. It does not call the credit a condition of the licence, and it does not repeat the design file's sentence
  that Piper asks for the card of whoever ships a voice's output: Piper asks it of whoever redistributes a voice.
- **C28** (task 2): the tool has its own fetch command, `node tools/audio/fetch.js <repo> [<name>…] [--from
  <folder>]`, in the form of `tools/content/fetch.js`, and task 2 owns it. Every later place names this one command.
- **C29** (task 8): task 8 waits for tasks 6 and 7, not only for 5. What task 8 does needs only the player of task 5,
  but it edits `build.sh`, which task 6 edits, and it adds a test to `test/player.js`, which task 7 extends: its brief
  is written and proved on top of both, so it could not be applied on a branch that lacks them. The header's « Run
  order » says the same.
- **C30** (task 2): the 0.05 s of silence is the trim's rule, and it is checked before encoding, on the clip handed to
  the encoder (`makeOne`'s `edges`, 1,103 samples at each end). No check pins a figure on a real decoded recording;
  the suite pins only the arithmetic of `inspect`, on a decoder it fakes. The reason: six decoded recordings measured
  0.100 s before the first sound and 0.052 to 0.074 s after it; the same six strings measured again gave 0.098 to
  0.101 s and 0.053 to 0.074 s; and a clip built with 0.050 s at each end decoded to 0.1001 s and 0.0664 s (1.1755 s
  for 1.100 s given). The encoder and the decoder add the rest: the files carry no Xing header (`-write_xing 0`), so a
  decoder does not take the encoder's delay off. The design's « silence trimmed to 0.05 s at each end » and D83
  stand as written: they are the trim's. For 6b: a decoded recording starts about 0.10 s before its first sound.
- **C31** (task 2): task 2 also changes `test/tools/fanout.js`, so that its copies of `tools/` skip any `node_modules`.
  That suite copies `tools/` at 31 call sites, with no filter, and from task 2 on the run's worktree holds the
  recording tool's packages (117 MB in 1,084 files on one copy), which no kit script reads. Measured on that copy, both
  beside other work: 636 s with the packages, 183 s with them moved aside; a second measure with them aside gave 193 s.
  The suite's own limit is 1,500 s. The change is to the suite's own copies, with two checks, the first of which fails
  without it (the suite counts 1,080 checks before it and 1,082 after). Five open tickets mention that file (#130,
  #151, #185, #191, #192) and the plan takes none of them: D94 stands as answered.
- **C32** (every task): **For the maintainer:** the time `test/smoke.js` takes on this desktop is reported when the
  plan is handed over. No brief has an implementer or a reviewer run `node test/smoke.js .`; only the suite runs it.
  Plan 5b4 had its implementers run it (« about five minutes »). The kit allows an implementer only foreground
  commands that end within ten minutes, and an implementer cannot wait for a background one. `test/run-all.sh` runs
  `smoke.js` first among its test files and stops at the first file that fails, so a fault in it stops the verifier's
  suite early. A brief whose files `smoke.js` reads says what it asks of them: no `var` and no `?.` in a file of `SRC`
  or one copied to `dist/`, and its rules for a suite under `test/`. The two measurements, 944 s and 381 s, are under
  « Global Constraints ».
- **C33** (task 2): the tool refuses a text that holds a phoneme the voice's map lacks, instead of recording it with
  that sound left out. Task 2's port skipped such a phoneme without a word, and nobody listens to a recording (D78).
  None of the 3,842 strings has such a phoneme, counted with task 2's own front end, so the refusal changes nothing
  today and stops the making loudly the day a new string has one. 6b's corrections and respellings are where such a
  string would be dealt with.
- **C34** (tasks 7 and 9, the doctor's block; the learner pass): the doctor's sentence, « Goeiemorgen, alles goed met
  u? », is the last string of the pack `rest` (the 157th of 157): the run's table holds its recording, but a run of
  the tool with `--first 5`, the first five strings of each pack, does not. So task 7 says what each of the four test
  buttons does, and what the block shows when the table holds no recording of the sentence, with a test, and its tests
  serve a folder they build. Task 9's `phone.js` reads the table for row 1 as for the other rows, and where the
  sentence is not recorded it prints a measured line, never a `PROBLEM:`. A run on the first five strings of each pack
  therefore does not prove row 1's two recording buttons in a real browser: the Edge runs of task 9 on the 511
  recordings do. The header's « How far to trust this plan » says so.
- **C35** (every task): a foreground command that takes more than four minutes on the machine where the brief was
  written is not asked of the run's implementer: its step can stop and start again, or the command is left to the
  suite and the brief names it. Four minutes is the kit's ten divided by the one ratio measured for a test file on the
  desktop before and after its processes were pinned to the processor's twelve performance threads (`test/smoke.js`,
  944 s against 381 s; the two runs did not have the same work beside them). A time is never the reason a brief gives
  for a step, and every time in a brief says where it was measured. This holds for every brief from task 3 on; tasks
  1 and 2 have one sentence each saying when their times were measured.
- **C36** (task 5): **Ruled by the maintainer on 28 December 2026: the plan's reading stands (D98).** It is a
  departure from D81 for two kinds of text, and it was put to the maintainer when the plan was handed over. A
  recording is looked up by the exact text `say` receives, and by nothing else. So a word a learner adds that is,
  letter for letter, a text the course has recorded plays that recording: the same words in the course's voice. Every
  other added word has no recording and keeps the device's voice. D81 says the device's voice « stays for text that
  cannot be recorded ahead: the words a learner adds, the 118 strings that hold their name, town or company (recorded
  with the default names only), and any string held back »; the header's row says it « speaks the words a learner adds
  ». Read by its list, every added word is on the device's voice, even one whose text has a recording. The plan reads
  D81 by its reason (« cannot be recorded ahead »): such a text was recorded. The same lookup decides the 118 strings,
  which D81's list also gives to the device's voice, with the parenthesis « recorded with the default names only »:
  the plan plays that recording while the names are the default ones, and the device speaks once a name is the
  learner's own. That the recording plays is the plan's reading of the parenthesis, which says only that it is made.
  The other reading of the learner's words would need the places that speak an item to tell `say` whether the learner
  added it, where the plan changes `say` alone; how many such places there are has not been counted. Had the
  maintainer chosen it, it would have been a task of its own after task 10 (the docs), with tasks 5 to 12 unchanged:
  those places would have passed `opts.device`, which the player honours already (the doctor's third button uses it).
- **C37** (task 5): three points of the player that are settled here. (1) `say` of an empty text does nothing at all,
  as today: it stops neither voice. « As today » holds for the empty text only: with the flag on, a `say` of a text
  that has no recording stops a recording that plays and notes the device's voice, even on a device that cannot speak,
  where today's `say` does nothing there. (2) `NL.recordings.note(text, source, ms, since)` is part of the interface:
  it is how `say` tells `last()` that the device's voice spoke. With `ms` `null` it returns the function that
  `speech.js` sets as the utterance's `onstart`, else `null`, and `null` too without the flag; `since`, by default
  now, is where the count starts. (3) `last().ms` is how long the sound took to start, for the device's voice as for a
  recording: to the utterance's `start` event, and `null` until it has started. It is counted from the `say` call; for
  a fallback, from the `say` that asked for the recording, so the figure holds the wait. The design file's doctor
  shows, for the last sound played, « how long it took to start » (its lines 403 and 404), and it says of the phone
  check that « the doctor's block gives the measured half » (lines 490 and 491). That the late device's voice of row
  1 (design line 495) is read on the doctor's last-sound line is the plan's reading of those two sentences; the design
  file does not say where it is read.
- **C38** (task 11, the gate): **For the maintainer:** your report of the phone check is recorded verbatim in the run's
  ledger, under Rulings, in an entry headed « What the phone showed », and not in the plan file, so the run's worktree
  must stay until plan 6b is written. If task 12 runs, you do the whole check again on the new preview, and that report
  is a second entry, headed « What the phone showed, again », which is the one the run judges. The design file's row 1
  says only « the check is made again »: the plan reads it as the whole list, the seven rows, because task 12 changes
  how every recording is played, so a row that passed before it says nothing of the page after it; and it reads row 7's
  « As above » as each repeated row's own cell, so a recording that does not play from the Home Screen is row 1's
  failure too. The shorter reading, row 1 alone, was not taken. The plan file has no section named « What the phone
  showed »: those words head an entry of the run's ledger, and gate 11's brief gives the heading in a code fence.
  Earlier plan files (4a, 5a and 5b4) hold a plan's writing, a ticket named, a decision and a section reworded, and no
  commit records what a run found; the repository is public and the report is your free text; and D91 has « what the
  phone showed » go into plan 6b (design file line 125; lines 503 and 504: « a point that passes is written into 6b as
  measured »), whose writing reads the run's ledger. The cost: the ledger lasts as long as the run's worktree does.
  Nothing in the kit removes a worktree; the gate's last message repeats the entry row by row and tells you that plan
  6b's writing reads it there.
- **C39** (tasks 7 and 9): `NL.recordings.listen(fn)` is added by task 7, with `opts.range`, in
  `src/core/recordings.js`: it is called whenever `last()` changes (a recording's `playing`, the device's voice asked,
  its start), in the shape task 6 gives `NL.packs.listen(fn)`. The doctor's block re-renders after each test button's
  sound starts, and task 5's interface has no listener to learn it from; with C37 the device's line changes twice
  (asked, then started). No timer polls. Task 9's `rec:` lines may be written from the listener, or from a read of
  `last()` after the event: a listener of the pass's own that runs before the page's (a capture listener on `document`
  or `window`) reads the previous sound's text.
- **C40** (task 9): the learner pass has no real voice, and task 9 keeps the pass's existing scripts true once
  recordings play. In `tools/learner-pass/common.js` the browser is headless, and the init script replaces
  `speechSynthesis.speak` with a stub that logs `tts:<text>` and fires the utterance's end; it fires no start. (1) Task
  9 makes the stub fire the utterance's start before its end: without it `last().ms` stays `null` for every device
  sound under the pass, and row 1's last two buttons could never show a delay there. What the pass proves is the page's
  own path from an utterance's start to the doctor's line. Whether a phone fires that start is row 1 of the phone
  check, read from what the maintainer heard and from the doctor's line together: a late voice that is heard while the
  line reads « has not started » fails no row and is recorded as measured (in the entry of C38); that case is the
  plan's reading, and the design file does not give it. A late voice that is not heard is row 1's failure as the design
  file's line 495 gives it (a design sitting on the fallback), whatever the line reads. (2) After task 8 the built page
  plays recordings, so a recorded text gives a `rec:` line and no `tts:` line. `corners.js` reads the last `tts:` line,
  `sweep.js` counts the log's length in the state it compares after a tap, and the prime's silent utterance reaches the
  stub at a page's first tap. Task 9 plays `days.js`, `corners.js` and `rules.js` in Edge and changes `corners.js`
  alone (its `lastTts` and its two uses), with its pin in `test/tools/learner-pass.js`; the other scripts played
  through unchanged when the plan was written. `sweep.js`, which takes more than four minutes and has no slice, is left
  to gate 11's Show. Beyond `common.js`, `phone.js` and the test, task 9 changes `corners.js` and the pass's README.
- **C41** (tasks 6 and 7): **For the maintainer:** four things task 6's storing leaves as they are, accepted for 6a,
  and where the page says so. (1) Where the browser has no Cache Storage `NL.packs.start()` asks nothing, so `count()`
  stays `{ stored: 0, total: 0 }` and the doctor has no total: « 0 of 0 » would say nothing on the one screen that says
  what a device is doing. Task 7 adds to `NL.packs` one function, `NL.packs.canKeep()`, that says whether this page can
  keep packs (the module's own condition, the one `start()` uses, so true only with the flag on and Cache Storage
  there: the doctor never tests `window.caches` itself), as it adds `listen` and `opts.range` to the player (C39): a
  function comes with its first reader. The block's first line then has three forms: « n of N » when a total is known;
  « not known yet » when the page can keep packs and no table has been read; and, where it cannot, a sentence saying
  that this browser keeps no recordings and that they play while online. Review Focus 3 gives the same three forms: the
  line never shows a number it does not have. Without the flag the doctor shows neither the block nor its four buttons,
  and what it had before stays; the design file gives the block without a condition, so this is the plan's reading for
  the page built without recordings. (2) A page with Cache Storage asks for `audio/index.json` twice at a load, once by
  the player's `load()` and once by the queue: accepted for 6a, since one request would need a new join between modules
  in task 5's module, which is final. (3) `NL.packs.stored(text)` reads the whole kept pack at each call, with no memo:
  accepted for 6a; how long a stored recording takes to start is what the doctor's third line measures, and row 1's
  first button shows it on the phone. (4) The `crypto.subtle` double of `test/lib/browser.js` is Node's `createHash`,
  because a suite that waits by loop turns cannot wait for a digest that ends on another thread; the real digest is met
  in Edge by task 9's pass and on the phone.
- **C42** (task 8): the build's two temporary pages, `index.html.new` and `artifact.html.new`, are named in
  `.gitignore`, and a check of `test/recordings.js` pins the two lines. A build that is killed runs no trap, so the
  two files can stay beside the pages; ignored, they leave the tree clean for the run's verifier, no step has to take
  a file away, and the next build writes over them. **For the maintainer:** `.gitignore` is a file no decision
  named; no open ticket is about it.
- **C43** (task 11, the gate): on the preview the gate also reads, with `curl`, that the page carries `recordings:true`
  and that `audio/index.json` and one pack come with the headers `vercel.json` gives them, and it prints what a request
  for a byte range answers. No test of the repository sees what the host answers, and the replay's stand-in reads no
  `vercel.json`. A flag that is missing or a header that differs becomes a follow-up task (plan 5b3's D69), like a
  `PROBLEM:` line of the pass.
- **C44** (task 7): the row of the doctor's four test buttons wraps. `styles.css` gains one rule, scoped to the block,
  `.doc-block[data-doc="recordings"] .row{flex-wrap:wrap}`, and `test/player.js` a block of two checks that fails
  without it; no markup changes, and `styles.css` is a tenth path of the task's commit. The fault was found by the
  learner pass's layout sweep in Edge, on a page built with the flag (`doctor: wider than 390 px`), and by no test of
  the suite: a row of the stylesheet does not wrap, and the four buttons are one row. Measured in Edge twice, at 390 by
  844 px, in French and in English: without the rule the fourth button's right edge is at 462.2 px in English and 577.6
  px in French; with it every right edge is at or under 352.3 px in English and 280.7 px in French, and the page is 390
  px wide. No test of the suite measures a width: the sweep, which the gate plays, is where such a fault is seen.
- **C45** (task 10): what counts as a move of the suite's length, for which « The suite's length » gives no figure. A
  move is the last ledger note marked `alone` outside 99 to 121 minutes, a tenth either side of the hundred and ten
  `CLAUDE.md` says; the sentence then takes the measure rounded to five minutes, and the one pin of `test/hooks.js` on
  that sentence follows it in the same commit. A largest note marked `alone` above 8,460 s (`LONGEST_SUITE_MIN`, 141
  minutes) is a ruling and not the task's: the sentence and its pin are not edited, and the task returns `needs
  ruling`. With no note marked `alone`, they are not edited either: that is the path the replay played.
- **C46** (task 11): the gate's Show plays the whole learner pass. Beside `phone.js` and the layout sweep, a
  section of its own plays `days.js`, `rules.js` and `corners.js` in Edge on the built folder: the learner pass is
  played in a real browser before the maintainer is asked to check, and a gate fix that changes `src/` is covered
  by the Show's second run. Task 9's steps still run the three on its own commit.
- **C47** (task 11): the class of a gate fix, which neither the kit nor a decision gives. A follow-up task born at
  the gate is `engine` when the Files of its brief name a file under `src/`, or `sw.js`, and `mechanical`
  otherwise (the build, `vercel.json`, the pass's scripts, a test, a doc), so that an unplanned change of the
  app's code gets the stronger model.
- **C48** (tasks 9, 11 and 12): how a late start is told from a fault in the learner pass. The player hands a text to
  the device's voice when its recording has not started within its own wait of 1.2 s, and a headless browser sometimes
  starts a sound later than that: `phone.js` then prints `PROBLEM: … expected rec: … and saw tts: …` in a run with no
  fault. The line is true (a learner would have heard the device's voice), so the pass keeps it. In row 1 a late start
  of `rec-stored` or `rec-range` prints two more lines for that button (`… the recording started at rate null,
  expected 1` and `… the last line names source « device » …`): the three are one late start. The rule, in
  `tools/learner-pass/README.md` (« Reading a fault »): the row is played again alone, twice
  (`LEARNER_PASS_ROWS=<row>`); the same line in both runs is a fault; a run without it shows a late start, no fault.
  Each step that plays the pass (task 9's Step 5, task 12's Step 6, and the gate for the agent that judges a `PROBLEM:`
  line under D93) says what is then done: the late start is written down with its line and stops nothing. Each of the
  three also says that « the same line » means the same button's and the same words, and that a replay that ends in a
  stack trace and no verdict is no run and is played again. A fault that shows less often than at every play can pass
  it: the phone check is where it would be heard.
- **C49** (task 1): the lister's first guard counts `playBoth(` beside `say(` and `data-say=`, because a new caller of
  `playBoth` hands a text to `say` with no `say(` of its own; and it compares the counts both ways, so a declared call
  that has gone fails as a new one does, where the design asks only that a new one fail until it is declared.
- **C50** (tasks 2 and 3): points of the tool's commands and files that the design leaves open. `make.js` takes an
  optional leading `<repo>`, like `fetch.js` and `one.js`; the header of `held.tsv` is `text<TAB>reason<TAB>date`, the
  design giving « a reason and a date per string » and no columns; `report.json`'s `versions.node` is
  `process.version`, so the file changes with the machine that makes a recording, and task 4's suite reads its keys,
  never the file whole. And `tools/audio/one.js` (task 2: `node tools/audio/one.js <repo> <out.mp3> <text>`) is a
  second command beside the design's « One run command »: it makes one recording into the file it is given, outside the
  table and the packs, and is how task 2's Step 8 proves the making on six strings.
- **C51** (task 9): the learner pass's `open()`, and the new `fresh()`, wait for the page's first screen (an element
  under `#app`), not for `NL.ui.route` alone: the page sets its route before its storage opens and binds its root
  after, and with the page's storage held back by 600 ms `phone.js` crashed on a null root in 3 of 3 runs with the old
  wait and in none of 3 with the new; in plain whole runs the crash was seen once in 14 (« How far to trust this
  plan »). Every script that calls `open()` waits so from task 9 on; task 9's pin M35 fails on the old wait.
- **C52** (tasks 2, 3 and 4): the checks of a recording's bytes (an MPEG frame first and never `ID3`, a decoded
  duration above 0, mono, 48 kbit/s; before encoding, silence of 0.05 s or less at each end) are read as checks of
  D83's format and of D90's « each recording is still the file the tool made »: they hold no string back and judge no
  Dutch, so they are not « a check of the recordings beyond the two of D84 », which « What the plans must not do »
  forbids. D84's two checks stay 6b's.

**Told as facts, with the questions:** the five packs hold 511 strings, against the design file's « about 520 » (the
three unit packs hold 171, where the design estimated about 180 by A1's average). The voice is not deterministic: 0 of
5, 0 of 40 and 0 of 5 recordings came out byte-identical across fresh processes, where the design file records 50 of
50. The 6 conversation lines of the later units and the library's 1,805 later words (the words of units 4 to 56 on the
library's word list, and the same 1,805 on the mistakes page) keep the device's voice in 6a.

**For plan 6b's writer** (the first three points, D95):

- The voice's credit and its card are in the repository from 6a: a section of `ATTRIBUTION.md` and
  `docs/attribution/piper-nl_BE-nathalie-medium.MODEL_CARD`, pinned by `test/recordings.js`. 6b's docs add only what
  6b makes true: the credits screen (D87), which shows the same credit line, and the facts the corrections take from
  the dictionary. Whether the screen also carries the dataset's own citation is 6b's to settle.
- The design file says, under « The screens of 6b », that the card is committed « as Piper asks of whoever ships a
  voice's output ». Piper's pages ask for the card of whoever redistributes **a voice** (`LICENSING.md`, « If you
  redistribute voices »; `COMMERCIAL_USE.md`: « When you ship a voice, ship its `MODEL_CARD` with it »), which neither
  plan does. The card is in the repository for provenance. The design file is decided and is not edited: 6b's docs
  and its credits screen should not repeat that sentence. The maintainer was told on 26 December 2026.
- The design's credit line names NVIDIA. The dataset's page and the paper's page name the four authors and never
  NVIDIA; the base voice's card does (« CC BY 4.0 (Hi-Fi Multi-Speaker English TTS Dataset, NVIDIA Corporation) »).
  So the line is printed as designed, and `ATTRIBUTION.md` gives the dataset's own citation beside it and says where
  NVIDIA's name comes from.
- `WAIT_MS` (`src/core/recordings.js`, 1,200 ms) is the wait the design sets « from the delay the phone check
  measures » (its line 367). 6a starts it there and changes it nowhere: the delays row 1 measured are in the ledger's
  entry « What the phone showed » (C38; in the second entry too, if task 12 ran), and 6b sets the constant from them.

## The run

Each task's **The proof.** note names the throwaway copy it was proved on, as `$T/proofs/<copy>` or `$T/checks/<copy>`:
`$T` is the scratch folder of the session that wrote this plan, outside the repository, and the copies are not kept.
The notes and patches the proofs cite stay outside the repository too: no step of the run needs any of them. The tasks
that make recordings (2, 3, 4) were proved on a handful of strings (task 2 on six; task 3 on the first 5 of each pack,
then the first 80 of two packs; task 4's replay on the first 5 of each pack, where the run makes all 511): where a step
gives a figure that the run's own making sets (the bytes, the sha256s), it is a rule the run's making answers, unless
the step says otherwise.

### Task 1: The lister of spoken strings, and its two guards

Class: mechanical
Ticket: #206
Promises: none
Why: D77, D81, D85 and Review Focus 5. A recording is found by the exact text handed to `NL.speech.say`: one list of every text the course can speak, and two guards that keep it true (every `say(`, `playBoth(` and `data-say=` of `src/` is declared, both ways; every text a played screen speaks is in the list). It leaves the exports of Interfaces (task 3 reads `unit` and `sites`; the 118 `token` strings hold the default name, town and company and are recorded so (call C36: the page plays such a recording only while the names are the default ones); task 4's `test/recordings.js` counts against `strings()`; task 7 raises `doctor.test`'s `where`, `'src/ui/doctor.js': 1` today) and the `run-all.sh` line.

**Files:**
- Create: `tools/audio/lib/spoken.js` (CommonJS, comments in French, requires only `fs` and `path`).
- Create: `test/spoken.js` (messages in French; the lister's `unaccounted` messages are French too, because only this suite prints them).
- Modify: `test/run-all.sh` (one line, placed by text).
- No `src/` file and no `build.sh`: no step builds.

**Interfaces:**
- Consumes: `test/lib/browser.js` (`open` with `root`, `now`, `byId: 'stub'`, `media`, `voices`, `ua`, `seed`; `B.spoken`, `B.tap`, `B.app`, `B.clock`), `test/lib/answer.js`, `NL.content` (`allItems`, `texts`, `units`, `sheets`, `register`, `loans`, `faux`, `fauxEn`, `hetRules`, `deRules`, `scenarios`, `listenClips`, `patterns`), `NL.util.bare`.
- Produces, the exports of `tools/audio/lib/spoken.js`:
  - `SITES`: 22 entries `{ id, where, list(NL) }` in the order of the table in Notes. `where` is `{ 'src/…js': n }`; `list(NL)` returns `[{ text, unit }]`, `unit` a unit id or `null`.
  - `strings(root, sites?) → [{ text, sites: [id…], unit, token }]`: distinct by exact text, in the order of `SITES` then of each `list`; `unit` the first unit of the course (`NL.content.units` order) among the rows that carry one, else `null`; `token` true when a name, town or company is in the text.
  - `rows(NL, sites?) → [{ site, text, unit }]`, `page(root, meta?) → NL`, `count(root) → { file: n }`, `declared(sites?) → { file: n }`, `unaccounted(root, sites?, found?) → [message]`, `ROUTER`, `DOCTOR_TEST`, `CALL`, `BOTH`, `ATTR`.

**Notes:**
- A port of the design sitting's lister, which wrote into its own folder; this one writes nothing. `page(root, meta)` is `browser.open({ root: path.resolve(root), now: Date.parse('2026-10-05T08:00:00Z'), byId: 'stub' }).NL`, and with `meta`, then `NL.state.setMeta(meta); NL.content.refresh()`. `strings` loads the page twice, with no setting (the page then fills `Tom`, `Gent`, `Novatech` itself) and with `{ learnerName: '«NAAM»', town: '«STAD»', company: '«BEDRIJF»' }`; the two row lists have the same length and order, and a row whose sentinel text holds one of the three sentinels makes its string `token`. `rows` drops a row whose text is empty or not a string. A `unit` that `NL.content.units` does not hold throws.
- **The entries.** `items` is `NL.content.allItems()`, `plain` its items of kind `word` or `phrase`, `bare` is `NL.util.bare`. A code that several entries share is declared once, on the first that uses it. `where` keys are under `src/`:

  | id | where | texts (unit) |
  |---|---|---|
  | `ex.recall` | `ex/index.js` 2 (`speakerRow`'s two buttons, also `ex.dictation`'s and `ex.speak`'s), `ui/session.js` 1 (the autoplay `say`) | `plain` → `bare(i.nl)` (`i.unit`) |
  | `ex.dictation` | none | `plain` → `bare(i.nl)` for a word, `i.nl` for a phrase (`i.unit`) |
  | `ex.speak` | `ex/index.js` 1 (`micPanel`'s model button, also `listen.shadow-model`'s), `core/speech.js` 1 (`playBoth`'s `say`), `ui/session.js` 1 (its `playBoth(`) | as `ex.dictation`, then each `pattern` item → `i.nl` (`i.unit`) |
  | `session.match` | `ui/session.js` 1 | `plain` → `bare(i.nl)` (`i.unit`) |
  | `ex.article` | `ex/index.js` 1 | words with `i.art` → `i.art + ' ' + bare(i.nl)` (`i.unit`) |
  | `home.grammar-sheet` | `ui/home.js` 1 | each `pattern` item, `(i.drills \|\| []).slice(0, 3)` → `d.nl` (`i.unit`) |
  | `lezen.sentence` | `ui/lezen.js` 1 | each of `NL.content.texts()`, each sentence → `s.nl` (`t.unit`) |
  | `library.words` | `ui/library.js` 1 | every item → `bare(i.nl)` (null) |
  | `library.sheets` | `ui/library.js` 1 | each row of each group of each of `NL.content.sheets` → `r.nl` (null) |
  | `library.register.std`, `.be` | `ui/library.js` 1 each | `NL.content.register` → `r.std`, `r.be` (null) |
  | `library.loans`, `.faux`, `.fauxEn` | `ui/library.js` 1 each | `loans`, `faux`, `fauxEn` → `r.nl` (null) |
  | `mistakes.list` | `ui/mistakes.js` 1 | every item → `bare(i.nl)` (null) |
  | `dehet.rule-example` | `ui/library.js` 1 | `hetRules` then `deRules` → `r.ex` (null) |
  | `scenario.them-line` | `ui/scenario.js` 3 (the call at the them line, the helper's `NL.speech.say`, the bubble's replay `data-say`) | each step with a `them` → `them.be \|\| them.nl` (null) |
  | `scenario.your-choice` | `ui/scenario.js` 2 (the slow button's `data-say`, the `playBoth(`) | each choice of each step with a `you` → `ch.nl` (null) |
  | `scenario.reply-line` | `ui/scenario.js` 1 | each choice with a `reply` → `reply.be \|\| reply.nl` (null) |
  | `listen.clip` | `ui/listen.js` 1 | `NL.content.listenClips()` → `c.be \|\| c.nl` (null) |
  | `listen.shadow-model` | none | the same clips → `c.nl` (null) |
  | `doctor.test` | `ui/doctor.js` 1 | `DOCTOR_TEST = 'Goeiemorgen, alles goed met u?'` (null): `doctor.js` keeps its sentence in a closure, so guard 2 plays the screen to see it is the same |
- **Guard 1.** `CALL = /(?<!function )\bsay\(/g`, `BOTH = /(?<!function )\bplayBoth\(/g`, `ATTR = /\bdata-say=/g`: a call or an attribute, never a definition and never the selector `[data-say]`. `count(root)` walks every `.js` of `src/` (depth-first, sorted), adds the three counts per file and keeps the files above 0. `ROUTER = { 'src/ui/shell.js': 1 }` is the touch router, which hands every `data-say` to `say` in one call: counted, declared apart from the entries. `unaccounted` compares `count` with `declared` (the entries' `where` plus `ROUTER`) both ways, one message per file: `<file> : <a> appel(s) ou data-say, <b> déclaré(s) : <n> de plus que les SITES de tools/audio/lib/spoken.js` when a > b, `… : <a> … <b> … les SITES en déclarent <n> de trop` when a < b. Two choices here are this part's own: `playBoth(` is counted, because a new caller hands a text to `say` with no `say(` of its own; and the counts must be equal, so a declared call that has gone fails too.
- **The shadow model has no screen.** `listen.shadow-model`'s button (the model button of `micPanel`'s `recState === 'done'`, `src/ex/index.js`) shows only in the graded panel, and Luisteren's panel is the ungraded one, so the button appears nowhere today. The 19 strings that only it speaks stay on the list, as the design counts them. The suite plays `NL.ex.micPanel` with `recState: 'done'` and each clip's `nl`, and pins in `src/ui/listen.js` the text `NL.ex.micPanel(sp, c.nl, SHADOW)`: the most a suite can pin.
- **The proof.** `$T/proofs/t1-lister`, `git archive` of `c25b166`, no `.cache`, no `tools/audio/node_modules`; the commit applied on a second copy with `git am -3` ended the same. `test/spoken.js` 8 s quiet, 26 s busy; `test/hooks.js` 29 s; `test/smoke.js` about 11 min when the first check ran it alone, up to about 24 min beside other work, 944 s with no other test file running (measured on 2026-12-26, while this plan was written). Every time in this brief was measured before this writing's processes were pinned to the processor's performance threads (on 2026-12-27 at 01:30); pinned, `test/smoke.js` took 381 s. No later task changes `src/content/`, so the counts hold. Every quoted line was printed by the copy, except the 4043 and 2861 of Step 3: the patch the proof ran on stops its sessions' loop at the first day on which the five kinds have been shown and printed 3580 and 2854; the loop as now written is the replay's.

- [ ] **Step 1: The suite, red first.** Create `test/spoken.js`. Head, in code (the first line of each block then prints its title: `LA LISTE`, `GARDE 1 : TOUT APPEL EST DÉCLARÉ`, `GARDE 2 : TOUT TEXTE ENTENDU EST DANS LA LISTE`):
  ```js
  const fs = require('fs'), path = require('path');
  const browser = require('./lib/browser');
  const ROOT = process.argv[2];
  const spoken = require(path.resolve(ROOT, 'tools/audio/lib/spoken'));
  let fails = 0, checks = 0;
  const ok = (c, m) => { checks++; if (!c) { console.log('  FAIL: ' + m); fails++; } };
  const same = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ' : attendu ' + JSON.stringify(b) + ', obtenu ' + JSON.stringify(a));
  const ALL = spoken.strings(ROOT);
  ```
  Block 1 asserts: the 22 ids equal `IDS` (the table's, in its order); `ALL.length` 3842; the sum of the texts' lengths 66413; `ALL.filter(s => s.token).length` 118; `spoken.rows(spoken.page(ROOT)).length` 13591; `ALL.filter(s => s.unit).length` 3502; no text twice; every `sites` entry is in `IDS`; no `{naam}`, `{stad}`, `{bedrijf}`, `«NAAM»`, `«STAD»` or `«BEDRIJF»` in a text; some `token` text holds `Tom`, `Gent` or `Novatech`; each of the 22 sites has a `list` function and a `where` object (`chaque endroit a sa liste et son where`); two calls of `strings` give the same texts in the same order; and, as two separate checks, every `unit` is the first, in `NL.content.units` order, of the units of the rows with that text (computed in the suite from `spoken.rows`), then at least one text is said by two units. Block 1 ends by printing `  <SITES.length> endroits, <ALL.length> textes distincts, <tokens> à jeton, <with a unit> dans une unité`; Block 2 ends by printing `  <files of count(ROOT)> fichiers de src/ comptés, <sum of its values> appels et data-say, le routeur du toucher compris`. Block 2:
  ```js
  const n = (rx, s) => (s.match(rx) || []).length;
  same([n(spoken.CALL, 'say(x)'), n(spoken.CALL, 'NL.speech.say(x)'), n(spoken.CALL, 'function say(text) {'), n(spoken.CALL, 'essay(x) display(x)')], [1, 1, 0, 0], 'say(');
  same([n(spoken.BOTH, 'NL.speech.playBoth(t)'), n(spoken.BOTH, 'function playBoth(text) {'), n(spoken.BOTH, 'playBoth,')], [1, 0, 0], 'playBoth(');
  same([n(spoken.ATTR, ' data-say="a" data-say="b"'), n(spoken.ATTR, '[data-say]'), n(spoken.ATTR, 'data-slow="1"')], [2, 0, 0], 'data-say=');
  const found = spoken.count(ROOT);
  same(spoken.unaccounted(ROOT), [], 'le code de src/ et les SITES disent la même chose');
  ok(found['src/ui/library.js'] === 8, 'library.js en a 8');
  const plus = spoken.unaccounted(ROOT, spoken.SITES, Object.assign({}, found, { 'src/ui/library.js': 9, 'src/ui/nouveau.js': 1 }));
  ok(plus.length === 2 && /library\.js : 9 .*1 de plus/.test(plus[0]) && /nouveau\.js : 1 .*0 déclaré.*1 de plus/.test(plus[1]), 'un appel que rien ne déclare échoue');
  const less = spoken.SITES.map(s => s.id === 'library.faux' ? Object.assign({}, s, { where: {} }) : s);
  ok(spoken.unaccounted(ROOT, less).some(m => /library\.js : 8 .*7 déclaré.*1 de plus/.test(m)), 'un appel dont l’entrée perd son where échoue');
  const extra = spoken.SITES.concat([{ id: 'x', where: { 'src/ui/doctor.js': 1, 'src/ui/ancien.js': 2 }, list: () => [] }]);
  ok(spoken.unaccounted(ROOT, extra).length === 2 && spoken.unaccounted(ROOT, extra).every(m => /de trop/.test(m)), 'une déclaration que le code ne tient plus échoue');
  ```
  Block 3 opens one page (`root: ROOT`, `seed: browser.SEED`, `now: T0` with `T0 = Date.parse('2026-10-05T08:00:00Z')`, `ua: browser.UA.EDG`, `byId: 'stub'`, `media: true`, `voices: [{ name: 'Microsoft Bart - Dutch (Belgium)', lang: 'nl-BE', localService: true }]`), with `const NL = B.NL, S = NL.screens.sessie, DAY = 86400000, PAT = NL.content.patterns || []` and `const answer = require('./lib/answer')(B)`, and runs inside `NL.state.open().then(() => { NL.content.refresh(); … })`. Helpers: `unesc` (undoes `esc()`: `&lt;`, `&gt;`, `&quot;`, `&amp;`, the last one last); `buttons(html)` the `unesc`ed values of every `data-say="…"` of `html`; `heard = {}` (kind → texts); `mark = () => B.spoken.length`; `took(kind, since)` appends `B.spoken.slice(since).map(s => s.text)` to `heard[kind]`; `tapAll(kind)` taps `B.tap({ say: v })` for each of `buttons(B.app.innerHTML)` and `took`s what that said. Five runs, in this order:
  1. Sessions, played for every `day` from 0 to 11, whether or not the five kinds have been shown before day 11, and after day 11 one more day at a time for as long as one of `recall`, `dictation`, `speak`, `article` and `match` has not been shown, never past day 59: `B.clock.set(T0 + day * DAY)`; skip the day if `!S.begin('vandaag')`; `NL.ui.go('sessie')`; while `S.peek()` (at most 60 turns): `c = S.peek()`, `wasMatch = c.ex === 'match'`, `took(c.ex, last)` (what the exercise said by itself; `last` the mark after the previous turn), `tapAll(c.ex)`, `m = mark()`, `answer.wrong()` on the 4th, 11th, 18th… exercise unless a match, else `answer.right()`, `took(c.ex, m)`, `answer.next(wasMatch)`, `last = mark()`; stop when `B.app.innerHTML` holds `done-stage`; then `S.abandon()`. Assert, in one check, that the five were shown. Then `NL.ui.go('fouten'); tapAll('fouten')`.
  2. With the clock at `T0`, every item met (`NL.content.allItems().forEach(it => { NL.srs.seed(it, 6); const r = NL.state.rec(it.id); r.due = T0 + 30 * DAY; NL.state.setRec(r); })`): `NL.ui.go('woorden'); tapAll('woorden')`; for each of `NL.content.sheets` `NL.ui.go('spiek', sh.id); tapAll('spiek')`; `register` and `dehet` each `go` and `tapAll` under its own name (`register` holds the loans and false friends too); for each of `NL.content.texts()` `NL.ui.go('lezen', t.unit); tapAll('lezen')`; and for the first, middle and last of `PAT` only: `NL.ui.go('leerpad'); B.tap({ act: 'gram', id: PAT[k].id }); tapAll('grammaire'); NL.ui.closeSheet();`.
  3. Conversations, twice, the first choice then the last: for each of `NL.content.scenarios`, `NL.ui.go('scenario', s.id)`, then at most 60 times `tapAll('scenario')` and `NL.screens.scenario.click({ dataset: d }, d)` with `d` = `{ step: 'next' }` if the page holds `data-step="next"`, else `{ choice: '0' }` (or the last index, one less than the number of `data-choice="`) if it holds `data-choice=`, else `{ self: '1' }` if `data-self=`, else `{ act: 'accept' }` if `data-act="accept"`, else stop; `took('scenario', mark())` at the end of each scene.
  4. Luisteren, 8 series, `begrijpen` on the even runs and `nazeggen` on the odd: `NL.ui.go('luisteren'); B.tap({ act: mode })`, then while `B.app.innerHTML` holds `lesson-head` (at most 40 turns): `since = mark()`, `B.tap({ act: 'replay' }); B.tap({ act: 'slow' })`, `took('luisteren', since)` (the first of two, from the same `since`), `tapAll('luisteren')`, `B.tap({ act: 'giveup' })` if the page holds `data-act="giveup"`, `B.tap({ act: 'next' })`, `took('luisteren', since)`. Then for each of `NL.content.listenClips()` the `buttons(NL.ex.micPanel({ phase: 'idle', tries: 0, recState: 'done' }, c.nl))` go under `heard.shadow` (one per clip; assert that `heard.shadow.length` equals the number of clips, `le panneau du micro, une fois l’enregistrement fait, offre le modèle pour chaque clip`), and `fs.readFileSync(path.join(ROOT, 'src/ui/listen.js'), 'utf8')` holds `NL.ex.micPanel(sp, c.nl, SHADOW)`.
  5. The doctor: `NL.ui.go('doctor')`, `since = mark()`, `B.tap({ act: 'play' })`, `took('doctor', since)`; `heard.doctor` equals `[spoken.DOCTOR_TEST]` (`le docteur dit la phrase que la liste connaît`).

  Then: each of the 16 names `recall`, `dictation`, `speak`, `article`, `match`, `fouten`, `woorden`, `spiek`, `register`, `dehet`, `lezen`, `grammaire`, `scenario`, `luisteren`, `shadow`, `doctor` has at least one heard text (`l’écran « <name> » n’a rien dit`); every heard text is in `new Set(ALL.map(s => s.text))`, a miss reported as `<n> texte(s) entendu(s) hors de la liste : <name> : « <text> » ; …` (the first five); and the guard's own red check: `spoken.strings(ROOT, spoken.SITES.filter(s => s.id !== 'library.faux' && s.id !== 'library.fauxEn'))` lacks at least one text of `ALL`, and that text was heard. Print `  <names> sortes d’écran, <n> textes entendus, <d> distincts, tous dans la liste` (`<names>` is the length of that fixed list of names, 16, not the count of those heard; `<d>` the distinct count). The line is printed whatever the verdict: it ends `tous dans la liste` when no heard text is outside the list, and `PAS tous dans la liste` when one is. Then `TOUT PASSE : <checks> vérifications`, or `<fails> ÉCHEC(S) sur <checks>` with `process.exitCode = 1`. Never `process.exit` (#195). Run `node test/spoken.js .`: it stops at once with `Error: Cannot find module` naming `tools/audio/lib/spoken`.
- [ ] **Step 2: The lister.** Create `tools/audio/lib/spoken.js` with the exports of Interfaces and the table of Notes. Each entry of `SITES` is written on one line that begins `{ id: '<id>', where: { '<file>': <n>, … }`; the entry of `doctor.test` begins `{ id: 'doctor.test', where: { 'src/ui/doctor.js': 1 }` (task 7 changes that 1 to 2). `require('fs')` and `require('path')` at the top and nothing else (`test/lib/browser.js` is required inside `page`, by `path.resolve(root, 'test/lib/browser')`). The head comment, in French, names the exports and says that only the tool and the suites use the file. No `?.`, no `var`, no `process.exit`.
- [ ] **Step 3: Green.** `node test/spoken.js .` (foreground, 3 to 60 s). Pass: it prints `  22 endroits, 3842 textes distincts, 118 à jeton, 3502 dans une unité`, `  11 fichiers de src/ comptés, 28 appels et data-say, le routeur du toucher compris`, `  16 sortes d’écran, 4043 textes entendus, 2861 distincts, tous dans la liste` and ends `TOUT PASSE : 44 vérifications`. The 22, 3842, 118, 3502, 11, 28, 44 and `tous dans la liste` must hold (tasks 5, 6 and 7 expect `TOUT PASSE : 44 vérifications`); 4043 and 2861 are what the driver as written above printed when this plan was replayed, and no check pins them. Fail: any `  FAIL:` line.
- [ ] **Step 4: Red, three mutations, each undone in its step.** After each undo, `git status --short` lists only `?? test/spoken.js` and `?? tools/audio/`, and `node test/spoken.js .` ends `TOUT PASSE`.
  - (a) A call nobody declares: in `src/ui/doctor.js` replace `NL.speech.say(TEST); NL.ui.render(); return; }` with `NL.speech.say(TEST); NL.speech.say(TEST); NL.ui.render(); return; }`. The run prints `  FAIL: le code de src/ et les SITES disent la même chose : attendu [], obtenu ["src/ui/doctor.js : 2 appel(s) ou data-say, 1 déclaré(s) : 1 de plus que les SITES de tools/audio/lib/spoken.js"]` and ends `4 ÉCHEC(S) sur 44` (the synthetic checks of Block 2 build on the real `count(ROOT)`, and `le docteur dit la phrase que la liste connaît` fails with it). Undo: `git checkout -- src/ui/doctor.js`.
  - (b) A text the list does not hold: in `src/ui/library.js`, in the loans row (the line `'<button class="reg-cell be"' + NL.gloss.attr('nl') + ' data-say="' + esc(r.nl) + '">' + esc(r.nl) + '</button>' +` that follows `NL.content.loans.map(r =>`), write `esc(r.nl + '!')` in the `data-say`. The run prints `  FAIL: 16 texte(s) entendu(s) hors de la liste : register : « merci! » ; register : « allez! » ; register : « plezant! » ; register : « ambetant! » ; register : « sjiek! »` and ends `1 ÉCHEC(S) sur 44`. Undo: `git checkout -- src/ui/library.js`.
  - (c) An entry that lists nothing: in `tools/audio/lib/spoken.js` make the `list` of `library.faux` and of `library.fauxEn` `() => []`. The run prints `  FAIL: 7 texte(s) entendu(s) hors de la liste : register : « de tas » ; register : « blaffen » ; register : « de wagen » ; register : « de fabriek » ; register : « eventueel »`, with the pins of Block 1 failing beside it (`attendu 3842, obtenu 3835`), and ends `5 ÉCHEC(S) sur 44`. Undo by restoring the two lines.
- [ ] **Step 5: The suite list, and the suites that read what changed.** In `test/run-all.sh`, after the line `node test/hooks.js    "$ROOT"`, add the line `node test/spoken.js   "$ROOT"` (three spaces after `spoken.js`); the last line of the file, `echo "TOUTE LA SUITE EST PASSÉE"`, stays last and nothing goes after it. Then, one file at a time: `node test/hooks.js .` (it reads the last line of `test/run-all.sh` and compares it with `verifier.md`; about 30 s; pass: no `FAIL` and the last line `ALL CHECKS PASSED`). Do not run `node test/smoke.js .`: it reads this task's new suite, `test/spoken.js`, as text (its block « suites », from `const suites = ` at about line 398, reads every `.js` file under `test/` and `test/tools/`), and it can take more than the ten minutes of a foreground command (on this desktop, 944 s in one measurement and 381 s in another); it is the first test file of `test/run-all.sh`, which stops at the first file that fails, so a fault in it stops the verifier's suite early. It asks of a suite file, in its own messages: no click built by hand (`B.tap` instead), no second fake Supabase, no due date from a bare epoch, no `.setTimeout =`, no `.getElementById =`, no tag stripped by hand, no node `vm`, no old gloss name, no `lang.apply(true|false)`, no `var`, no `?.`, no hand-written tree walker, no loop over the course one collection at a time. One grep must print nothing: `grep -nE "closest:|createClient|\.setTimeout *=|\.getElementById *=|runIn(New|This)?Context|wordsFr|add-en|v\.note|lang\.apply\((true|false)|JSON\.parse\(JSON\.stringify|\bvar\b|\?\." test/spoken.js`; the walker and collection rules need a read (the patch's suite has no recursive function and no course loop). `tools/audio/lib/spoken.js` is not read by `smoke.js`: it is neither in `build.sh`'s `SRC` nor under `test/`. Then `node test/spoken.js .` once more, with `git diff --stat` showing one file, `test/run-all.sh`, 1 insertion.
- [ ] **Step 6: Commit.** `git status --short` lists only ` M test/run-all.sh`, `?? test/spoken.js` and `?? tools/audio/` (that is, `tools/audio/lib/spoken.js`): no `.cache`, no `node_modules`. `git add test/run-all.sh test/spoken.js tools/audio/lib/spoken.js`, then `git commit -m "feat(audio): the lister of the course's spoken strings, tools/audio/lib/spoken.js, with its two guards in test/spoken.js: every say( and data-say of src/ is declared, and every text a played screen speaks is listed (#206)"`.

Done when: `tools/audio/lib/spoken.js` lists 3,842 strings (66,413 characters, 118 with a token, 3,502 with a unit) from 22 entries; `test/spoken.js` passes, fails on each mutation of Step 4 with the line quoted there, and is in `test/run-all.sh` right after `hooks.js`; `hooks.js` passes and the grep of Step 5 prints nothing; the commit holds exactly the three files of Step 6.

### Task 2: The tool, part one: making one recording

Class: mechanical
Ticket: #206
Promises: none.

Why: D77, D79, D85 and D95. The course's recordings are made by one tool, run on this desktop, from one pinned voice (Piper `nl_BE-nathalie-medium`) through WebAssembly alone (C8), and judged by their bytes, never by ear (D78). This task builds the tool's first station: the three pins and the command that fetches them (C24, C28), the spoken form, the front end, the voice, the trim, the WAV, the MP3 through the desktop's ffmpeg (C9), and `makeOne`, with the voice and ffmpeg injected so the suite needs neither. It gives the kit's `cache.js` a `fetchPinned(repo, pins, names, opts)` that its own `fetch` now calls (C7): a refactor. It makes `test/tools/fanout.js` copy the kit without any `node_modules` (C31), so the packages installed here do not slow it. A phoneme the voice's map lacks is refused, not skipped (C33). Nothing under `src/` changes, so there is no build. It leaves: `makeOne(text, deps)` and `openVoice(repo)` in `tools/audio/lib/voice.js` for task 3's `worker.js`, with the refusal and its line, which task 3's run command stops at; `forms.formsTsv(texts)`, which task 3 writes to `tools/audio/spoken-forms.tsv` (this task has no list of strings, so it writes no table); `pins.PINS` (task 3 takes the voice's fingerprint from the sha256 of `ONNX` and `CONFIG`); the folder `.cache/audio-work/`; `node tools/audio/fetch.js` (task 4's card step, the README and ATTRIBUTION.md's « Régénérer : » block name it); and `test/tools/audio.js`, whose sections 1 to 9 task 3 extends from 10 on, with the same `main()`, `TMP`, helpers and final line.

Files:
- Create: `tools/audio/package.json`, `tools/audio/package-lock.json`; `tools/audio/lib/pins.js`, `tools/audio/lib/forms.js`, `tools/audio/lib/voice.js`; `tools/audio/fetch.js`, `tools/audio/one.js`.
- Modify: `tools/content/lib/cache.js` (header comment; `fetch` becomes a call to `fetchPinned`; `module.exports`); `test/tools/fanout.js` (`KIT` and `copyKit` move above the first copy and skip `node_modules`; two checks, the first of which fails without the change); `test/run-all.sh` (one line and its two-line comment, right after the line `node test/tools/learner-pass.js "$ROOT"`).
- Test: `test/tools/audio.js` (new).
- Not committed, git-ignored: `tools/audio/node_modules/`, `.cache/voice/`, `.cache/audio-work/`.

Interfaces:
- Consumes: `tools/content/lib/cache.js` (`select`, and `one`'s `from` copy with its sha256 check, as they are).
- Produces:
  - `tools/audio/lib/pins.js`: `PINS`, `{ [key]: { url, date, bytes, sha256 } }`, for `ONNX` = `voice/nl_BE-nathalie-medium.onnx`, `CONFIG` = `ONNX + '.json'` and `CARD` = `voice/MODEL_CARD` (all three also exported by name).
  - `cache.fetchPinned(repo, pins, names, opts) → Promise<{ ok, lines }>` (`opts.from` as `fetch`'s); `cache.fetch` is unchanged for its callers.
  - `node tools/audio/fetch.js <repo> [<name>…] [--from <folder>]`: no name, or `voice`, fetches the three pins into `.cache/voice/`.
  - `tools/audio/lib/forms.js`: `spoken(text) → string`; `formsTsv(texts) → string` (header `text<TAB>spoken`, one line per string whose form differs, LF). Task 3 writes `tools/audio/spoken-forms.tsv` from `formsTsv`; this task writes no file.
  - `tools/audio/lib/voice.js`: `makeOne(text, deps) → Promise<{ mp3: Buffer, spoken, ms, edges: { lead, trail } }>` with `deps = { synth(spoken) → Promise<{ samples: Float32Array, sr, missing: string[] }>, encode(wav: Buffer) → Promise<Buffer> }`. `missing` lists the phonemes the voice's map lacks (none of the 3,842 strings has one, counted through this front end with no model run); when it is not empty, or absent counts as empty, `makeOne` throws, before the trim and the encoder, the one-line `Error` `the voice has no id for the phonemes "<symbols, space-separated>" of "<spoken form>": nothing recorded` (the two quoted parts are `JSON.stringify` of a string), so nothing is recorded. Also `openVoice(repo, io?) → Promise<{ ffmpeg, deps }>`; `need(repo, io?) → { ffmpeg }` (the first line of `ffmpeg -version`; throws a one-line `Error`); `trim`, `silence`, `loud`, `normalise`, `wavBytes`, `mp3Header(buf) → { version, kbps, hz, channels } | null`, `inspect(mp3, io?) → { header, seconds, lead, trail }`, `ffmpegArgs(wav, mp3)`, `FFMPEG_FLAGS`, `THRESHOLD`, `KEEP_S`, and the front end's `splitClauses`, `phonemizeClauses`, `mergeClusters`, `toSentences`, `toIds`.
  - `node tools/audio/one.js <repo> <out.mp3> <text>`: makes one recording and prints what its bytes say; a refusal of `openVoice` or of `makeOne` is one line, `refused: <message>`, exit code 1.
  - `test/tools/fanout.js`: its copies of the kit skip every folder named `node_modules`.

Notes:
- WebAssembly only, one thread. `onnxruntime-web` and `espeak-ng` are loaded inside the functions that use them, never at the top of a module (G41). `package.json` has no `scripts`; the lock is made with `npm install --ignore-scripts --save-exact`, and the folder is then installed with `npm ci --ignore-scripts` into a new, empty `node_modules` (a download is untrusted). `protobufjs`, which `onnxruntime-web` depends on, has an install script: `--ignore-scripts` skips it, and the voice runs without it.
- The lister fills the default name, town and company, so no `{naam}` token ever reaches this tool (the 118 strings that hold a name carry « Tom », « Gent » or « Novatech »); Step 8's « token » string holds the default name.
- **Silence (D78, C30).** The trim keeps 1,103 samples (0.05 s at 22,050 Hz) outside the first and last sample with `|x| >= 0.01`, so `edges`, the silence of the clip given to the encoder, is 0.050 s at each end: that is what the suite asserts, before encoding. The decoded file is longer at each end, by the encoder: its leading 0.100 s is the kept 0.050 s plus 1,105 samples (0.050 s) of encoder and decoder delay, and its trailing 0.059 to 0.076 s (on this round's six clips) is the kept 0.050 s plus the padding of the last frame (up to one frame, 576 samples, 0.026 s). Step 8 prints both; nothing expects the decoded figure to be 0.05 s or less.
- **`<pins>`** is the folder the header's « External data » names: the plan-writing worktree's git-ignored copy of the voice, `"$USERPROFILE/Desktop/Projects/Vlaams/.claude/worktrees/phase-6a-plan/.superpowers/sdd/plan-6a/pins"` in a shell. `<pins>/hf-nathalie` holds the voice's two files and its card, which the tool checks by sha256 against its pins all the same. Without that folder, leave `--from <pins>/hf-nathalie` out: the tool downloads the pinned addresses and checks them the same way.
- The voice is not deterministic: no test and no step compares two makings (G40). A clip is judged by its first bytes, its decoded duration, its silence and its header, never by ear (G42).
- **`test/tools/fanout.js` copies `tools/` many times** in one run (once at the top, and through `copyKit`, from the repository and from copies of copies), and no kit script requires a package: so its copies skip `node_modules` (a basename filter, which covers `tools/learner-pass/` too). With the 117 MB of `tools/audio/node_modules` and no filter it took 636 s beside other work; Step 9 gives the time with the filter.
- Comments are French and what the tool prints is English, as in `tools/content/`. `test/tools/audio.js` writes its fixtures in a temp folder and plays `fetch.js` and `one.js` from a copy of `tools/audio/` made without `node_modules` (E26, G41; Step 9 proves it with `.cache` and the packages aside). The suites that read what this task changes (G35) are `fanout.js`, `sources.js`, `hooks.js` (the last line of `test/run-all.sh`) and `smoke.js`, which the suite alone runs (C32): Step 9 runs the first three and says what the fourth asks.
- **The proof.** Copy `$T/proofs/fix-2-b`: the base `c25b166`, task 1's patch and `sh build.sh`, then this commit. The pins came `from` `<pins>/hf-nathalie`. The suite's code blocks and files were written into the copy first; the bodies this part leaves out (Step 7) are the copy's own. Figures are that copy's: the suite's 82 checks in 1.0 s, with smoke.js running beside it, the same with `.cache` and `tools/audio/node_modules` aside; `fetch.js --from` under 1 s; six clips by `one.js` of 4,388, 6,426, 14,576, 13,949, 7,053 and 5,485 bytes, all `fff3`, one mono 48 kb/s stream each (the voice is not deterministic: other makings give other sizes); the five mutations' `FAIL:` lines 13, 5, 1, 3 and 1; `one.js` printing `refused: …` and exit code 1 for a `missing` list, run with a double for `openVoice` (nothing in the real run reaches it); `sources.js` 39 checks; `hooks.js` `ALL CHECKS PASSED`; `fanout.js` 237 s with the packages installed (1,082 checks), beside other work, where the writer measured 636 s with them and no filter, also beside other work. The part's code blocks are the copy's files, except the bodies Step 7 gives as rules and the body of `formsTsv`: the copy holds them in full, and no one rebuilt them from the rules (the first replay does). `smoke.js` was run once on the copy, as the fixer of round 1: ALL CHECKS PASSED in 753 s, with the packages installed, beside other work (not a suite-length figure). Every time in this brief was measured before this writing's processes were pinned to the processor's performance threads (on 2026-12-27 at 01:30); pinned, `test/smoke.js` took 381 s, and `test/tools/fanout.js` 162 s on a later task's copy, with the same 1,082 checks. Proved again on `$T/proofs/fix-2-sr5` (the base, task 1's patch, then this commit): the package is `vlaams-recordings-tool`, its lock made again by Step 2's command differing from the old one in its two name lines only; the suite ends `82 contrôles, OUTIL AUDIO CONFORME` with `.cache` and the packages present and aside; `sources.js` 39 checks, `hooks.js` ALL CHECKS PASSED, `fanout.js` 1,082 checks in 205 s on the performance threads, beside other work. The patch is 59,504 bytes, sha256 464b0586a3c2849ca5b4415344125155e04f2a243602a03f11e5d1b7211e2cc6.

- [ ] **Step 1: `fanout.js` copies the kit without `node_modules`, red then green (C31).** A refactor plus two checks, the first of which fails without it. In `test/tools/fanout.js`, in `main()`, right after the line `console.log('KIT DE RÉPARTITION');`, add the check:
  ```js
    /* Les copies sont sans node_modules : un outil qui a ses paquets (tools/audio) ne les fait pas recopier à chaque copie. */
    const PAQ = fs.mkdtempSync(path.join(os.tmpdir(), 'vlaams-paquets-'));
    fs.mkdirSync(path.join(PAQ, 'src', 'tools', 'audio', 'node_modules', 'x'), { recursive: true });
    fs.writeFileSync(path.join(PAQ, 'src', 'tools', 'audio', 'node_modules', 'x', 'index.js'), 'module.exports = 1;\n');
    fs.writeFileSync(path.join(PAQ, 'src', 'tools', 'audio', 'package.json'), '{}\n');
    fs.mkdirSync(path.join(PAQ, 'copie'));
    copyKit(path.join(PAQ, 'src'), path.join(PAQ, 'copie'), ['tools']);
    ok(!fs.existsSync(path.join(PAQ, 'copie', 'tools', 'audio', 'node_modules')), 'copyKit copie node_modules : les paquets d\'un outil ne se copient pas');
    ok(fs.existsSync(path.join(PAQ, 'copie', 'tools', 'audio', 'package.json')), 'copyKit ne garde pas le reste de l\'outil');
    fs.rmSync(PAQ, { recursive: true, force: true });
  ```
  Run `FANOUT_LIMIT=60 node test/tools/fanout.js .`: the check runs in the first second, so the red is read at once and the 60 s limit ends the run (its `DÉLAI DÉPASSÉ` line is expected). Expected, red: `  FAIL: copyKit copie node_modules : les paquets d'un outil ne se copient pas`, and no other `FAIL` line before the limit. Then the fix, which is the refactor: delete the three lines that start at the comment `/* Les pièces d'une copie du dépôt où les outils du kit se lancent` (that comment, `const KIT` and `const copyKit`, as they stand above `const runIn`), and replace the first copy, the line `['build.sh', 'src', 'test/lib', 'tools'].forEach(p => fs.cpSync(path.join(ROOT, p), path.join(TMP, p), { recursive: true }));`, by:
  ```js
  /* Les pièces d'une copie du dépôt où les outils du kit se lancent, et l'outil lancé comme un agent le lance. Les copies sont sans node_modules : les paquets d'un outil (tools/audio) ne servent à aucun contrôle d'ici, et les recopier à chaque copie prenait plus de dix minutes. */
  const KIT = ['build.sh', 'src', 'test/lib', 'test/data', 'tools'];
  const copyKit = (from, dest, pieces) => { (pieces || KIT).forEach(p => fs.cpSync(path.join(from, p), path.join(dest, p), { recursive: true, filter: s => path.basename(s) !== 'node_modules' })); return dest; };
  copyKit(ROOT, TMP, ['build.sh', 'src', 'test/lib', 'tools']);
  ```
  Run the same command: no `FAIL` line before the limit. Every `copyKit` call site keeps what it reads: no kit script requires a package (only Node's own modules), and a folder named `node_modules` is nowhere in `src/`, `test/lib/` or `test/data/`. The full run is Step 9's.

- [ ] **Step 2: The package.** Create `tools/audio/package.json`, make the lock and install into a new, empty folder.
  ```json
  {
    "name": "vlaams-recordings-tool",
    "private": true,
    "description": "Makes the course's recordings: the voice's WebAssembly front end and model, run on the maintainer's desktop. Not part of the app or of test/run-all.sh."
  }
  ```
  Run `(cd tools/audio && npm install --ignore-scripts --save-exact onnxruntime-web@1.22.0 espeak-ng@1.0.2)`. Expected last lines `added 19 packages, and audited 20 packages in <n>s` and `found 0 vulnerabilities`; `package.json` now has `"dependencies": { "espeak-ng": "1.0.2", "onnxruntime-web": "1.22.0" }`. Then `mv tools/audio/node_modules <WS>/tmp/audio-nm-first`, `mkdir tools/audio/node_modules` and `(cd tools/audio && npm ci --ignore-scripts)`: the same two lines. `git status --short` lists ` M test/tools/fanout.js`, `?? tools/audio/package-lock.json` and `?? tools/audio/package.json` and nothing else, and `git check-ignore tools/audio/node_modules` prints the path.

- [ ] **Step 3: The suite, red.** Create `test/tools/audio.js`: the code below, whole. Add to `test/run-all.sh`, right after the line `node test/tools/learner-pass.js "$ROOT"`:
  ```
  # L'outil des enregistrements (tools/audio/) : forme parlée, rognage, MP3, refus et téléchargement de la voix,
  # sans paquet, sans .cache/ ni ffmpeg : la voix et ffmpeg y sont des doubles.
  node test/tools/audio.js "$ROOT"
  ```
  ```js
  /* L'outil des enregistrements, tools/audio/ : ce qui fait un enregistrement (pins de la voix, forme parlée,
     clauses, rognage, WAV, en-tête MP3, drapeaux de ffmpeg, refus) et la commande de téléchargement.
       node test/tools/audio.js .
     Sans paquet, sans voix, sans ffmpeg, sans .cache/ et sans réseau : la voix et ffmpeg sont des doubles
     injectés par `deps` et `io`, et chaque fichier est écrit dans un dossier temporaire. Personne n'écoute un
     enregistrement (D78) : le suivant est jugé à ses octets, et deux fabrications ne se comparent jamais, car la
     voix n'est pas déterministe.

     Ce que ce contrôle ne voit pas : la vraie voix, le vrai front end et le vrai ffmpeg. Une tâche qui les
     change les joue sur quelques chaînes (node tools/audio/one.js). */
  const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
  const { spawnSync } = require('child_process');
  const ROOT = path.resolve(process.argv[2] || '.');
  const AUDIO = path.join(ROOT, 'tools', 'audio');
  const cache = require(path.join(ROOT, 'tools', 'content', 'lib', 'cache'));
  const pins = require(path.join(AUDIO, 'lib', 'pins'));
  const forms = require(path.join(AUDIO, 'lib', 'forms'));
  const v = require(path.join(AUDIO, 'lib', 'voice'));

  let fails = 0, checks = 0;
  const ok = (c, m) => { checks++; if (!c) { console.log('  FAIL: ' + m); fails++; } };
  const same = (got, want, m) => ok(JSON.stringify(got) === JSON.stringify(want), m + ' : ' + JSON.stringify(got) + ', attendu ' + JSON.stringify(want));
  const sha = b => crypto.createHash('sha256').update(b).digest('hex');
  const rejects = async (f, re, m) => {
    let e = null;
    try { await f(); } catch (x) { e = x; }
    ok(e && re.test(e.message), m + ' : ' + (e ? e.message : 'rien n\'est levé'));
  };
  const throws = (f, re, m) => {
    let e = null;
    try { f(); } catch (x) { e = x; }
    ok(e && re.test(e.message), m + ' : ' + (e ? e.message : 'rien n\'est levé'));
  };
  const run = (dir, script, args) => {
    const r = spawnSync(process.execPath, [path.join(dir, 'tools', 'audio', script)].concat(args), { encoding: 'utf8' });
    return { code: r.status, lines: (r.stdout || '').split(/\r?\n/).filter(Boolean) };
  };

  const SR = 22050, KEEP = 1103;
  const tone = (n, a) => Float32Array.from({ length: n }, (x, i) => (i % 2 ? a : -a));
  const cat = (...parts) => { const o = new Float32Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; parts.forEach(p => { o.set(p, at); at += p.length; }); return o; };
  /* la première trame d'un MP3 mono à 48 kbit/s, 22 050 Hz (MPEG 2, couche III), suivie d'octets quelconques */
  const FRAME = Buffer.from([0xFF, 0xF3, 0x60, 0xC0, 1, 2, 3, 4]);

  async function main() {
    const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vlaams-audio-'));

    /* ==================================================== 1. les pins de la voix */
    const keys = Object.keys(pins.PINS);
    same(keys, ['voice/nl_BE-nathalie-medium.onnx', 'voice/nl_BE-nathalie-medium.onnx.json', 'voice/MODEL_CARD'], 'trois pins : la voix, sa config, sa fiche');
    same(keys.map(k => [pins.PINS[k].date, pins.PINS[k].bytes, pins.PINS[k].sha256.slice(0, 8)]),
      [['2026-12-26', 63221984, '2f12aea0'], ['2026-12-26', 6251, 'eb3acc45'], ['2026-12-26', 455, 'f3a3d035']], 'chaque pin : sa date, sa taille, son sha256');
    ok(keys.every(k => /^[0-9a-f]{64}$/.test(pins.PINS[k].sha256) && pins.PINS[k].url.indexOf('https://huggingface.co/rhasspy/piper-voices/resolve/main/nl/nl_BE/nathalie/medium/') === 0
      && pins.PINS[k].url.slice(-path.basename(k).length) === path.basename(k)), 'chaque adresse est celle de la voix, au nom de sa clé');
    ok(!/require\(/.test(fs.readFileSync(path.join(AUDIO, 'lib', 'pins.js'), 'utf8')), 'pins.js ne requiert rien : des données seulement');
    same([pins.ONNX, pins.CONFIG, pins.CARD], keys, 'les trois noms exportés sont les trois clés');
    ok(Object.keys(cache.PINS).every(k => keys.indexOf(k) < 0), 'les pins de la voix ne sont pas ceux du kit');

    /* ==================================================== 2. la forme parlée : les 11 chaînes des cinq paquets */
    [['ik ben / ik heb', 'ik ben, ik heb'], ['jij bent / jij hebt', 'jij bent, jij hebt'], ['hij is / hij heeft', 'hij is, hij heeft'],
      ['wij zijn / wij hebben', 'wij zijn, wij hebben'], ['jij werkt / hij werkt', 'jij werkt, hij werkt'], ['wij / jullie / zij werken', 'wij, jullie, zij werken'],
      ['Ik heb gezien / gedaan / gehad.', 'Ik heb gezien, gedaan, gehad.'], ['jij / je bent', 'jij, je bent'], ['gij / ge zijt', 'gij, ge zijt'],
      ['hoi / doei', 'hoi, doei'], ['het recept (arts)', 'het recept']].forEach(p => same(forms.spoken(p[0]), p[1], 'forme parlée de « ' + p[0] + ' »'));
    same(['hallo', 'Kunt u wat trager spreken, alstublieft?', 'en/of', 'a (b) c (d)'].map(forms.spoken), ['hallo', 'Kunt u wat trager spreken, alstublieft?', 'en/of', 'a c'],
      'une chaîne sans « / » entouré d\'espaces ni glose est lue telle quelle ; chaque glose tombe');
    same(forms.formsTsv(['hallo', 'hoi / doei', 'het recept (arts)']), 'text\tspoken\nhoi / doei\thoi, doei\nhet recept (arts)\thet recept\n', 'spoken-forms.tsv : en-tête, une ligne par forme qui diffère, LF');
    same(forms.formsTsv(['hallo']), 'text\tspoken\n', 'aucune forme qui diffère : l\'en-tête seul');
    throws(() => forms.formsTsv(['a\tb']), /^a string holds a tab or a line break: "a\\tb"$/, 'une tabulation dans une chaîne est refusée');

    /* ==================================================== 3. le front end : clauses, phrases, identifiants */
    same(v.splitClauses('Hallo, wereld. Hoe gaat het?'), [{ text: 'Hallo', term: ',', eos: false }, { text: 'wereld', term: '.', eos: true }, { text: 'Hoe gaat het', term: '?', eos: true }], 'clauses : la virgule ne finit pas la phrase, le point et le « ? » si');
    same(v.splitClauses('Wacht... even'), [{ text: 'Wacht', term: '', eos: false }, { text: 'even', term: '', eos: true }], 'des points de suspension finissent une clause sans terminateur');
    same(v.splitClauses('a.b'), [{ text: 'a.b', term: '', eos: true }], 'un point qu\'aucune espace ne suit ne coupe pas');
    same(v.splitClauses(''), [], 'un texte vide n\'a pas de clause');
    const lines = [];
    const fake = answers => ({ lines: async (t, voice) => { lines.push([t, voice]); return answers.shift(); } });
    same(await v.phonemizeClauses(fake([['ha', 'li']]), 'Dag, tot ziens', 'nl'), [{ text: 'Dag', term: ',', eos: false, ph: 'ha' }, { text: 'tot ziens', term: '', eos: true, ph: 'li' }], 'une ligne par clause : appariées');
    lines.length = 0;
    same((await v.phonemizeClauses(fake([['x'], ['ha'], ['li']]), 'Dag, tot ziens', 'nl')).map(c => c.ph), ['ha', 'li'], 'des comptes qui diffèrent : chaque clause est phonémisée seule');
    same(lines.map(l => l[0]), ['Dag, tot ziens', 'Dag,', 'tot ziens'], 'le texte entier d\'abord, puis chaque clause avec son terminateur');
    same(v.mergeClusters(['h', 'a', 'i', 'a'], [['a', 'i']]), ['h', 'ai', 'a'], 'une grappe de voyelles de la config est recollée');
    same(v.mergeClusters(['h', 'a'], []), ['h', 'a'], 'sans grappe, rien ne change');
    same(v.toSentences([{ ph: 'ha', term: ',', eos: false }, { ph: 'li', term: '.', eos: true }, { ph: 'x(en)y', term: '', eos: true }], { vowel_clusters: [['a', 'i']] }),
      [['h', 'a', ',', ' ', 'l', 'i', '.'], ['x', 'y']], 'phrases : une espace après une clause qui ne finit pas la phrase, le drapeau de langue « (en) » ôté, la grappe jamais recollée par-dessus une virgule');
    const missing = [];
    same(v.toIds(['h', '?', 'a'], { '^': [1], '$': [2], '_': [0], h: [10], a: [11] }, missing), [1, 0, 10, 0, 11, 0, 2], 'identifiants : ^ _ p _ p _ $');
    same(missing, ['?'], 'un phonème que la carte ne connaît pas est sauté, avec son blanc, et noté');

    /* ==================================================== 4. la voix : normalisation, rognage, WAV */
    same(Array.from(v.normalise(Float32Array.from([0.1, -0.2, 0.05]))), [Math.fround(0.5), -1, Math.fround(0.25)], 'normalisé au pic');
    same(Array.from(v.normalise(Float32Array.from([0, 1e-9]))), [0, 0], 'un pic sous 1e-8 donne du silence');
    const clip = cat(new Float32Array(3000), tone(2000, 0.5), new Float32Array(3000));
    const cut = v.trim(clip, SR);
    same([cut.samples.length, cut.lead, cut.trail], [2000 + 2 * KEEP, 3000 / SR, 3000 / SR], 'le rognage garde 1 103 échantillons (0,05 s) hors du premier et du dernier son');
    same([cut.samples[0], cut.samples[KEEP], cut.samples[KEEP + 1999], cut.samples[cut.samples.length - 1]], [0, -0.5, 0.5, 0], 'ce qui est gardé : le silence, tout le son, le silence');
    const short = cat(new Float32Array(500), tone(100, 0.5), new Float32Array(2000));
    same(v.trim(short, SR).samples.length, 500 + 100 + KEEP, 'un silence plus court que 0,05 s reste tel quel : rien n\'est ajouté');
    same(v.trim(cat(new Float32Array(10), Float32Array.from([0.0099, -0.0099])), SR), null, 'tout ce qui est sous 0,01 est du silence : pas de clip');
    same(v.trim(new Float32Array(0), SR), null, 'un clip vide n\'est pas un clip');
    same(v.silence(clip, SR), { lead: 3000 / SR, trail: 3000 / SR }, 'le silence de chaque bout, en secondes');
    const wav = v.wavBytes(Float32Array.from([0, 1, -1, 0.5, 2]), SR);
    same([wav.length, wav.toString('ascii', 0, 4), wav.toString('ascii', 8, 12), wav.readUInt32LE(4), wav.readUInt16LE(22), wav.readUInt32LE(24), wav.readUInt16LE(34), wav.readUInt32LE(40)],
      [54, 'RIFF', 'WAVE', 46, 1, SR, 16, 10], 'WAV : mono, 16 bits, à la fréquence de la voix');
    same([44, 46, 48, 50, 52].map(o => wav.readInt16LE(o)), [0, 32767, -32767, 16383, 32767], 'WAV : x * 32767 tronqué, borné à ±32767');

    /* ==================================================== 5. MP3 : l'en-tête, les drapeaux, le décodage */
    same(v.mp3Header(FRAME), { version: 2, kbps: 48, hz: 22050, channels: 1 }, 'la première trame : MPEG 2, couche III, 48 kbit/s, 22 050 Hz, mono');
    same(v.mp3Header(Buffer.from([0xFF, 0xFB, 0x90, 0x00])), { version: 1, kbps: 128, hz: 44100, channels: 2 }, 'une trame MPEG 1 stéréo se lit aussi');
    same(v.mp3Header(Buffer.concat([Buffer.from('ID3'), FRAME])), null, 'un en-tête ID3 n\'est pas une trame MPEG');
    same([Buffer.from([0xFF, 0xF3, 0xF0, 0xC0]), Buffer.from([0xFF, 0xF5, 0x60, 0xC0]), Buffer.from([0xFF, 0xE9, 0x60, 0xC0]), Buffer.alloc(2)].map(v.mp3Header), [null, null, null, null],
      'un débit libre ou interdit, une couche II, une version réservée, des octets trop courts : pas de trame');
    same(v.ffmpegArgs('a.wav', 'a.mp3'), ['-y', '-loglevel', 'error', '-i', 'a.wav', '-c:a', 'libmp3lame', '-b:a', '48k', '-ac', '1', '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '0', 'a.mp3'],
      'les drapeaux de ffmpeg, exacts : mono, 48 kbit/s, sans métadonnées, sans -ar');
    const seen = [];
    const decoder = pcm => ({ spawn: (cmd, args, opt) => { seen.push([cmd, args, opt.input.length]); return { status: 0, stdout: Buffer.from(pcm.buffer) }; } });
    const info = v.inspect(FRAME, decoder(cat(new Float32Array(2205), tone(4410, 0.5), new Float32Array(1102))));
    same([info.header.kbps, info.seconds, info.lead, info.trail], [48, 7717 / SR, 2205 / SR, 1102 / SR], 'le décodage donne l\'en-tête, la durée et le silence de chaque bout');
    same(seen, [['ffmpeg', ['-v', 'error', '-i', 'pipe:0', '-f', 'f32le', '-ac', '1', 'pipe:1'], FRAME.length]], 'ffmpeg décode l\'entrée standard en flottants mono');
    throws(() => v.inspect(Buffer.from('ID3....'), decoder(new Float32Array(1))), /^the bytes do not start with an MPEG frame$/, 'des octets sans trame ne se décodent pas');
    throws(() => v.inspect(FRAME, { spawn: () => ({ status: 1 }) }), /^ffmpeg could not decode the recording$/, 'un décodage qui échoue est dit');

    /* ==================================================== 6. makeOne, avec une voix et un ffmpeg de pacotille */
    const calls = [];
    const deps = {
      synth: async s => { calls.push(['synth', s]); return { samples: clip, sr: SR }; },
      encode: async w => { calls.push(['encode', w.length]); return FRAME; }
    };
    const one = await v.makeOne('jij / je bent', deps);
    same(calls, [['synth', 'jij, je bent'], ['encode', 44 + 2 * (2000 + 2 * KEEP)]], 'makeOne : la forme parlée à la voix, puis le clip rogné, en WAV, à l\'encodeur');
    same([one.mp3 === FRAME, one.spoken, typeof one.ms, one.edges], [true, 'jij, je bent', 'number', { lead: KEEP / SR, trail: KEEP / SR }], 'makeOne rend le MP3, la forme parlée, le temps et le silence gardé à chaque bout');
    await rejects(() => v.makeOne('stil', { synth: async () => ({ samples: new Float32Array(100), sr: SR }), encode: async () => FRAME }), /^no sound in the clip for "stil"$/, 'un clip sans son est une erreur nommée');
    await rejects(() => v.makeOne('x', { synth: deps.synth, encode: async () => Buffer.concat([Buffer.from('ID3'), FRAME]) }), /^the encoder gave no mono 48 kbit\/s MPEG frame for "x"$/, 'un MP3 qui commence par ID3 est refusé');
    await rejects(() => v.makeOne('x', { synth: deps.synth, encode: async () => Buffer.from([0xFF, 0xF3, 0x70, 0xC0]) }), /^the encoder gave no mono 48 kbit\/s MPEG frame for "x"$/, 'un MP3 à un autre débit est refusé');
    await rejects(() => v.makeOne('x', { synth: deps.synth, encode: async () => Buffer.from([0xFF, 0xF3, 0x60, 0x00]) }), /^the encoder gave no mono 48 kbit\/s MPEG frame for "x"$/, 'un MP3 stéréo est refusé');

    /* un phonème que la carte de la voix ne connaît pas : refusé avant le rognage et l'encodeur, jamais sauté sans un mot */
    let encoded = 0;
    const counting = missingList => ({ synth: async () => Object.assign({ samples: clip, sr: SR }, missingList === undefined ? {} : { missing: missingList }), encode: async () => { encoded++; return FRAME; } });
    await rejects(() => v.makeOne('stil', counting(['?', 'ʔ'])), /^the voice has no id for the phonemes "\? ʔ" of "stil": nothing recorded$/, 'un phonème que la voix ne connaît pas : une ligne qui nomme les symboles et la forme parlée');
    same(encoded, 0, "et l'encodeur n'est pas appelé : rien n'est enregistré");
    same([(await v.makeOne('stil', counting([]))).mp3 === FRAME, (await v.makeOne('stil', counting())).mp3 === FRAME, encoded], [true, true, 2], 'une liste vide, ou aucune liste : un enregistrement comme avant');

    /* ==================================================== 7. les refus d'une ligne, avant tout travail */
    const REPO = path.join(TMP, 'repo');
    const VOICE = path.join(REPO, '.cache', 'voice');
    fs.mkdirSync(VOICE, { recursive: true });
    const bodyOnnx = 'un modèle de pacotille\n', bodyCfg = '{"audio":{"sample_rate":22050}}\n';
    const mini = { [pins.ONNX]: { bytes: Buffer.byteLength(bodyOnnx), sha256: sha(bodyOnnx) }, [pins.CONFIG]: { bytes: Buffer.byteLength(bodyCfg), sha256: sha(bodyCfg) } };
    const ffmpegOk = { spawn: () => ({ status: 0, stdout: 'ffmpeg version 9.0.2-full_build-www.gyan.dev Copyright (c) 2000-2026\nbuilt with gcc\n' }) };
    const io = over => Object.assign({ pins: mini, resolve: n => '/x/' + n }, ffmpegOk, over);
    const onnx = path.join(VOICE, 'nl_BE-nathalie-medium.onnx'), cfg = onnx + '.json';
    throws(() => v.need(REPO, io({ resolve: n => { if (n === 'espeak-ng') throw new Error('not found'); return n; } })),
      /^tools\/audio\/node_modules lacks espeak-ng: run npm ci --ignore-scripts in tools\/audio$/, 'sans paquet : une ligne qui dit npm ci --ignore-scripts');
    throws(() => v.need(REPO, io()), /^\.cache\/voice\/nl_BE-nathalie-medium\.onnx is missing: run node tools\/audio\/fetch\.js \.$/, 'sans la voix : une ligne qui dit la commande de téléchargement');
    fs.writeFileSync(onnx, bodyOnnx);
    throws(() => v.need(REPO, io()), /^\.cache\/voice\/nl_BE-nathalie-medium\.onnx\.json is missing: run node tools\/audio\/fetch\.js \.$/, 'sans la config : de même');
    fs.writeFileSync(cfg, bodyCfg.replace('22050', '22051'));
    throws(() => v.need(REPO, io()), /^\.cache\/voice\/nl_BE-nathalie-medium\.onnx\.json does not match its pin: run node tools\/audio\/fetch\.js \.$/, 'un fichier de la bonne taille mais d\'un autre sha256 est refusé');
    fs.writeFileSync(cfg, bodyCfg);
    throws(() => v.need(REPO, io({ spawn: () => ({ error: new Error('ENOENT'), status: null }) })), /^ffmpeg is not on the PATH: install it \(it is never vendored\) and start a new shell$/, 'sans ffmpeg : une ligne');
    throws(() => v.need(REPO, io({ spawn: () => ({ status: 1, stdout: '' }) })), /^ffmpeg is not on the PATH/, 'un ffmpeg qui échoue est dit de même');
    same(v.need(REPO, io()), { ffmpeg: 'ffmpeg version 9.0.2-full_build-www.gyan.dev Copyright (c) 2000-2026' }, 'tout est là : la première ligne de ffmpeg -version, pour le rapport');
    ok(!/^\s*(const|let)\s.*\brequire\(\s*['"](onnxruntime-web|espeak-ng)/m.test(fs.readFileSync(path.join(AUDIO, 'lib', 'voice.js'), 'utf8')), 'aucun paquet n\'est chargé en tête d\'un module');

    /* ==================================================== 8. le cache épinglé, pour d'autres épingles que celles du kit */
    const SEED = path.join(TMP, 'seed');
    fs.mkdirSync(SEED);
    fs.writeFileSync(path.join(SEED, 'a.txt'), 'bonjour\n');
    fs.writeFileSync(path.join(SEED, 'b.txt'), 'pas pareil\n');
    const PIN = (body) => ({ url: 'https://example.invalid/x', date: '2026-12-26', bytes: Buffer.byteLength(body), sha256: sha(body) });
    const mine = { 'v/a.txt': PIN('bonjour\n'), 'v/b.txt': PIN('autre\n') };
    ok(typeof cache.fetchPinned === 'function', 'cache.js n\'exporte pas fetchPinned');
    same(await cache.fetchPinned(path.join(TMP, 'r2'), mine, ['v'], { from: SEED }), { ok: false, lines: [
      'ok v/a.txt 8 bytes, sha256 ' + sha('bonjour\n').slice(0, 12) + '…',
      'fail v/b.txt: sha256 ' + sha('pas pareil\n').slice(0, 12) + '…, pinned ' + sha('autre\n').slice(0, 12) + '… on 2026-12-26: the source changed, and the pin is to redo in a task'
    ] }, 'fetchPinned : les épingles qu\'on lui donne, un dossier, chaque fichier vérifié');
    same(fs.readdirSync(path.join(TMP, 'r2', '.cache', 'v')), ['a.txt'], 'un fichier qui ne correspond pas à son épingle n\'est pas gardé');
    same(await cache.fetch(path.join(TMP, 'r2'), ['v/a.txt'], { from: SEED, pins: mine }), { ok: true, lines: ['ok v/a.txt (cached)'] }, 'fetch, lui, appelle fetchPinned avec les mêmes résultats');

    /* ==================================================== 9. fetch.js et one.js, comme une machine neuve les lance */
    const COPY = path.join(TMP, 'copy');
    fs.cpSync(AUDIO, path.join(COPY, 'tools', 'audio'), { recursive: true, filter: f => path.basename(f) !== 'node_modules' });
    fs.cpSync(path.join(ROOT, 'tools', 'content', 'lib'), path.join(COPY, 'tools', 'content', 'lib'), { recursive: true });
    const EMPTY = path.join(TMP, 'empty'), WRONG = path.join(TMP, 'wrong');
    fs.mkdirSync(EMPTY);
    fs.mkdirSync(WRONG);
    fs.writeFileSync(path.join(WRONG, 'MODEL_CARD'), 'x'.repeat(455));
    same(run(COPY, 'fetch.js', []), { code: 1, lines: ['usage: node tools/audio/fetch.js <repo> [<name>...] [--from <folder>]'] }, 'fetch.js sans dépôt dit son usage');
    same(run(COPY, 'fetch.js', [REPO, 'zz']), { code: 1, lines: ['fail zz: no such pin'] }, 'fetch.js nomme un fichier qui n\'est pas épinglé');
    same(run(COPY, 'fetch.js', [path.join(TMP, 'r3'), 'voice/MODEL_CARD', '--from', EMPTY]), { code: 1, lines: ['fail voice/MODEL_CARD: no MODEL_CARD in ' + EMPTY] }, 'fetch.js --from un dossier sans le fichier le dit');
    same(run(COPY, 'fetch.js', [path.join(TMP, 'r3'), 'voice/MODEL_CARD', '--from', WRONG]), { code: 1, lines: [
      'fail voice/MODEL_CARD: sha256 ' + sha('x'.repeat(455)).slice(0, 12) + '…, pinned f3a3d03509b0… on 2026-12-26: the source changed, and the pin is to redo in a task'
    ] }, 'fetch.js --from : un fichier qui n\'est pas celui de l\'épingle est refusé, avec les deux empreintes');
    same(fs.existsSync(path.join(TMP, 'r3', '.cache', 'voice', 'MODEL_CARD')), false, 'et il n\'entre pas dans .cache/');
    same(run(COPY, 'one.js', [REPO, path.join(TMP, 'x.mp3')]), { code: 1, lines: ['usage: node tools/audio/one.js <repo> <out.mp3> <text>'] }, 'one.js sans texte dit son usage');
    const refused = run(COPY, 'one.js', [path.join(TMP, 'r4'), path.join(TMP, 'x.mp3'), 'hallo']);
    same(refused, { code: 1, lines: ['refused: tools/audio/node_modules lacks onnxruntime-web: run npm ci --ignore-scripts in tools/audio'] }, 'one.js, sur une machine sans paquet, refuse d\'une ligne');
    ok(!fs.existsSync(path.join(TMP, 'x.mp3')), 'et n\'écrit rien');
    const pkg = JSON.parse(fs.readFileSync(path.join(AUDIO, 'package.json'), 'utf8'));
    same([pkg.private, pkg.dependencies, pkg.scripts], [true, { 'espeak-ng': '1.0.2', 'onnxruntime-web': '1.22.0' }, undefined], 'package.json : privé, deux versions exactes, aucun script');

    fs.rmSync(TMP, { recursive: true, force: true });
    console.log('\n' + checks + ' contrôles, ' + (fails === 0 ? 'OUTIL AUDIO CONFORME' : fails + ' ÉCHEC(S)'));
  }

  /* Le code de sortie est posé, jamais process.exit (#195). */
  main().then(() => { process.exitCode = fails ? 1 : 0; }, e => { console.log('CRASH ' + (e && e.stack || e)); process.exitCode = 1; });
  ```
  Run `node test/tools/audio.js .`. Expected, red: a crash that names the first missing module, `Error: Cannot find module '<repo>\tools\audio\lib\pins'`, exit 1. Nothing to undo.

- [ ] **Step 4: `cache.js`, a refactor.** In `tools/content/lib/cache.js`, add to the header comment, right before the line starting `     cache.get(repo, key, pins)`, the line `     await cache.fetchPinned(repo, pins, names, { from })   le même, pour d'autres épingles que PINS`. Then replace the function `fetch` and the `module.exports` line, at the end of the file, by:
  ```js
  /* Les fichiers de `pins` que `names` désignent, dans .cache/ : le kit passe ses PINS, l'outil des
     enregistrements (tools/audio/) les siennes. */
  async function fetchPinned(repo, pins, names, opts) {
    const from = opts && opts.from;
    const { keys, unknown } = select(names || [], pins);
    const lines = unknown.map(n => 'fail ' + n + ': no such pin');
    for (const key of keys) lines.push(await one(repo, key, pins[key], from));
    return { ok: !lines.some(l => /^fail /.test(l)), lines };
  }

  const fetch = (repo, names, opts) => fetchPinned(repo, (opts && opts.pins) || PINS, names, opts);

  module.exports = { PINS, select, get, fetch, fetchPinned };
  ```
  It is a refactor: no test can fail on the old code for it but the suite's own export check (red in Step 9), and the kit's suites staying green is its check, run in Step 9 (`test/tools/fanout.js`, `test/tools/sources.js`).

- [ ] **Step 5: The pins and the fetch command.** Create `tools/audio/lib/pins.js` and `tools/audio/fetch.js`. The addresses, sizes and checksums were each confirmed at their address on 2026-12-26, the date written.
  ```js
  /* Les fichiers de la voix, épinglés comme ceux du kit (tools/content/lib/cache.js, PINS) : une adresse,
     une date, une taille et un sha256. Des données seulement : ce fichier ne requiert rien, si bien
     qu'une suite le lit sans paquet, sans .cache/ et sans réseau.
     Les adresses sont celles de la branche main : le sha256 est l'épingle, et un fichier qui a changé
     arrête le travail. La date est celle où chaque fichier a été confirmé à son adresse.
     Faire un enregistrement demande les deux premiers fichiers ; la fiche (MODEL_CARD) n'est
     demandée par aucune étape de make.js : elle se copie dans docs/attribution/. */
  const BASE = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/nl/nl_BE/nathalie/medium/';
  const ONNX = 'voice/nl_BE-nathalie-medium.onnx';
  const CONFIG = ONNX + '.json';
  const CARD = 'voice/MODEL_CARD';

  const PINS = {
    [ONNX]: { url: BASE + 'nl_BE-nathalie-medium.onnx', date: '2026-12-26', bytes: 63221984, sha256: '2f12aea027806c24a0e9fb00080d2ee4cb0954604cc74e2fcdfe40b5d1015a09' },
    [CONFIG]: { url: BASE + 'nl_BE-nathalie-medium.onnx.json', date: '2026-12-26', bytes: 6251, sha256: 'eb3acc456a61317d72c34a5ca97a047e60a6e7b8b31a9b9cb9318d5217374034' },
    [CARD]: { url: BASE + 'MODEL_CARD', date: '2026-12-26', bytes: 455, sha256: 'f3a3d03509b055f587999b26a78813859c926a0a7da67dcc42bf02552ee7b9b4' }
  };

  module.exports = { PINS, ONNX, CONFIG, CARD };
  ```
  `tools/audio/fetch.js` is `tools/content/fetch.js` as it stands, with three changes: it requires `cache` from `path.join(__dirname, '..', 'content', 'lib', 'cache')` and `{ PINS }` from `./lib/pins`; it calls `cache.fetchPinned(rest[0], PINS, rest.slice(1), { from })`; and its usage line is `usage: node tools/audio/fetch.js <repo> [<name>...] [--from <folder>]`. Its header comment (French) says what it fetches (the voice's two files and its card into `.cache/voice/`: no name, or `voice`, means all three), the `--from` form, and that the exit code is set and `process.exit` never called (#195), as the kit's does. A rejected promise prints `fail - : <message>` and sets exit code 1, as the kit's does.

  Run `node tools/audio/fetch.js . --from <pins>/hf-nathalie`. Expected, three lines, exit 0:
  ```
  ok voice/nl_BE-nathalie-medium.onnx 63221984 bytes, sha256 2f12aea02780…
  ok voice/nl_BE-nathalie-medium.onnx.json 6251 bytes, sha256 eb3acc456a61…
  ok voice/MODEL_CARD 455 bytes, sha256 f3a3d03509b0…
  ```
  The same command again prints the three names with `(cached)` in place of the size and the checksum. `node tools/audio/fetch.js . zz` prints `fail zz: no such pin`, exit 1.

- [ ] **Step 6: The spoken form.** Create `tools/audio/lib/forms.js`. Two rules and no other (a new rule, a respelling or a correction is a design question).
  ```js
  /* La forme parlée d'une chaîne : ce que la voix lit, quand le texte de l'écran n'est pas à lire tel quel.
     Deux règles, et aucune autre (une règle de plus, une autre graphie ou une correction est une question
     de conception, pas un choix d'implémentation) :
       « a / b »   les variantes, séparées par « , » : « jij / je bent » se lit « jij, je bent » ;
       « mot (…) » une glose entre parenthèses, avec l'espace qui la précède, ne se lit pas.
     Le texte reste la clé d'un enregistrement ; la forme parlée n'est que l'entrée de la voix. */

  const spoken = text => String(text).replace(/\s+\([^()]*\)/g, '').replace(/ \/ /g, ', ');

  /* tools/audio/spoken-forms.tsv : « texte » TAB « forme parlée », une ligne par chaîne dont la forme
     diffère du texte, dans l'ordre reçu, sous un en-tête ; fins de ligne LF. */
  function formsTsv(texts) { /* le corps est dit sous le bloc */ }

  module.exports = { spoken, formsTsv };
  ```
  `formsTsv(texts)`: the lines are `'text\tspoken'`, then `t + '\t' + spoken(t)` for each `t` whose form differs, in the order received; each `t` holding a tab, a CR or an LF throws `a string holds a tab or a line break: ` + `JSON.stringify(t)`; the result is the lines joined by LF, plus a final LF. The suite's section 2 pins it.

- [ ] **Step 7: The voice and the one-recording command.** Create `tools/audio/lib/voice.js`, ported from the design's prototype: the clause split and the pairing with espeak-ng's lines, the sentence merge, the identifier map, the voice at its config's own inference values, the peak normalisation, and the trim. Then `tools/audio/one.js`. The bodies marked « le corps est dit sous le bloc » are written from the rules under the block and the suite's sections 5 and 7, which decide them.
  ```js
  /* Faire un enregistrement : la forme parlée, le front end, la voix, le rognage, le MP3. Chaque étape est une
     fonction à part, portée du prototype de la séance de conception (pm.mjs) ; makeOne les enchaîne, avec la
     voix et ffmpeg injectés (`deps`), si bien que les tests tournent sans paquet, sans voix et sans ffmpeg.

       const v = require('./voice');
       await v.makeOne(text, deps)  { mp3, spoken, ms, edges }  ; deps = { synth(spoken) → { samples, sr, missing }, encode(wav) → mp3 }
       await v.openVoice(repo)      { ffmpeg, deps }     : les vraies deps, ou une erreur d'une ligne qui dit quoi faire

     WebAssembly seulement (onnxruntime-web sur son backend wasm, un fil ; espeak-ng et son wasm) : aucun module
     natif, donc rien que Smart App Control bloque. Aucun paquet n'est chargé en tête d'un module : ils le sont
     dans les fonctions qui s'en servent. Personne n'écoute un enregistrement (D78) : on le juge à ses octets. */
  const fs = require('fs'), path = require('path'), crypto = require('crypto');
  const { spawnSync } = require('child_process');
  const { pathToFileURL } = require('url');
  const forms = require('./forms');
  const pins = require('./pins');

  /* Le silence est |x| < 0,01 sur les échantillons normalisés au pic ; on garde 0,05 s hors du premier et du
     dernier échantillon sonore (1 103 échantillons à 22 050 Hz). Pas de fondu. */
  const THRESHOLD = 0.01, KEEP_S = 0.05;
  const FFMPEG_FLAGS = ['-c:a', 'libmp3lame', '-b:a', '48k', '-ac', '1', '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '0'];
  const ffmpegArgs = (wav, mp3) => ['-y', '-loglevel', 'error', '-i', wav].concat(FFMPEG_FLAGS, [mp3]);
  const PACKAGES = ['onnxruntime-web', 'espeak-ng'];
  const HINT = {
    packages: 'run npm ci --ignore-scripts in tools/audio',
    cache: 'run node tools/audio/fetch.js .'
  };

  /* ---------- le front end : les clauses comme Piper les coupe ---------- */

  /* Un signe parmi , . ; : ! ? finit une clause quand une espace ou la fin du texte le suit. « ... » ou « … » finit
     une clause sans terminateur ni fin de phrase. Ce qui reste à la fin est une dernière clause qui finit la phrase. */
  function splitClauses(text) {
    const out = [];
    let buf = '', i = 0;
    const n = text.length;
    const push = (term, eos) => { const t = buf.trim(); buf = ''; if (t.length) out.push({ text: t, term, eos }); };
    while (i < n) {
      const ch = text[i];
      if (ch === '…' || (ch === '.' && text[i + 1] === '.')) {
        let j = i;
        while (j < n && (text[j] === '.' || text[j] === '…')) j++;
        push('', false);
        i = j;
        continue;
      }
      if (',.;:!?'.indexOf(ch) !== -1) {
        const nx = text[i + 1];
        if (nx === undefined || /\s/.test(nx)) { push(ch, ch === '.' || ch === '?' || ch === '!'); i++; continue; }
      }
      buf += ch;
      i++;
    }
    push('', true);
    return out;
  }

  /* Les clauses avec leurs phonèmes. espeak-ng donne une ligne par clause, sans terminateur : on les apparie aux
     clauses de splitClauses ; si les comptes diffèrent, chaque clause est phonémisée seule. */
  async function phonemizeClauses(espeak, text, voice) {
    const cl = splitClauses(text);
    const whole = await espeak.lines(text, voice);
    let phs;
    if (whole.length === cl.length) phs = whole;
    else {
      phs = [];
      for (const c of cl) phs.push((await espeak.lines(c.text + c.term, voice)).join(' '));
    }
    return cl.map((c, k) => ({ text: c.text, term: c.term, eos: c.eos, ph: phs[k] }));
  }

  /* Les phonèmes qui forment une grappe de voyelles de la config sont recollés (Piper le fait à chaque fin de phrase). */
  function mergeClusters(phones, clusters) {
    const set = new Set(clusters.map(c => c.join('\u0001')));
    const maxLen = clusters.reduce((m, c) => Math.max(m, c.length), 0);
    if (!set.size) return phones;
    const out = [];
    let i = 0;
    while (i < phones.length) {
      let match = null;
      for (let n = Math.min(maxLen, phones.length - i); n > 1; n--) {
        if (set.has(phones.slice(i, i + n).join('\u0001'))) { match = phones.slice(i, i + n); break; }
      }
      if (match) { out.push(match.join('')); i += match.length; } else { out.push(phones[i]); i++; }
    }
    return out;
  }

  /* Les clauses en phrases de phonèmes : un seul passage de la voix par phrase. */
  function toSentences(clauses, cfg) {
    const clusters = cfg.vowel_clusters || [];
    const all = [];
    let cur = [];
    for (const c of clauses) {
      let s = c.ph.replace(/\([^)]+\)/g, '');
      s += c.term;
      if (!c.eos) s += ' ';
      for (const cp of s.normalize('NFD')) cur.push(cp);
      if (c.eos) { all.push(mergeClusters(cur, clusters)); cur = []; }
    }
    if (cur.length) all.push(mergeClusters(cur, clusters));
    return all;
  }

  /* ^ _ p _ p _ … $ ; un phonème que la carte ne connaît pas est sauté avec son blanc, et noté dans `missing`. */
  function toIds(phonemes, map, missing) {
    const ids = [];
    const put = k => { for (const x of map[k]) ids.push(x); };
    put('^'); put('_');
    for (const p of phonemes) {
      if (map[p] === undefined) { if (missing) missing.push(p); continue; }
      put(p); put('_');
    }
    put('$');
    return ids;
  }

  /* ---------- la voix, le rognage, le WAV ---------- */

  /* Normalisé au pic (zéros sous 1e-8), borné à [-1, 1], comme voice.py de Piper. */
  function normalise(a) {
    let peak = 0;
    for (let i = 0; i < a.length; i++) { const v = Math.abs(a[i]); if (v > peak) peak = v; }
    if (peak < 1e-8) a.fill(0);
    else for (let i = 0; i < a.length; i++) a[i] = a[i] / peak;
    for (let i = 0; i < a.length; i++) { if (a[i] > 1) a[i] = 1; else if (a[i] < -1) a[i] = -1; }
    return a;
  }

  /* Le premier et le dernier échantillon sonores, ou null quand tout est silence. */
  function loud(samples) {
    let a = 0, b = samples.length - 1;
    while (a < samples.length && Math.abs(samples[a]) < THRESHOLD) a++;
    if (a >= samples.length) return null;
    while (b > a && Math.abs(samples[b]) < THRESHOLD) b--;
    return { first: a, last: b };
  }

  /* Le silence de chaque bout, en secondes ; null quand tout est silence. */
  function silence(samples, sr) {
    const l = loud(samples);
    return l && { lead: l.first / sr, trail: (samples.length - 1 - l.last) / sr };
  }

  /* Le clip rogné, ou null quand il n'a aucun son. Un silence plus court que 0,05 s reste tel quel. */
  function trim(samples, sr) {
    const l = loud(samples);
    if (!l) return null;
    const keep = Math.round(KEEP_S * sr);
    const from = Math.max(0, l.first - keep), to = Math.min(samples.length, l.last + 1 + keep);
    return { samples: samples.subarray(from, to), lead: l.first / sr, trail: (samples.length - 1 - l.last) / sr };
  }

  /* 16 bits, comme Piper : clip(x * 32767, -32767, 32767) tronqué. */
  function wavBytes(samples, sr) {
    const n = samples.length;
    const buf = Buffer.alloc(44 + n * 2);
    buf.write('RIFF', 0, 'ascii'); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8, 'ascii');
    buf.write('fmt ', 12, 'ascii'); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
    buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
    buf.write('data', 36, 'ascii'); buf.writeUInt32LE(n * 2, 40);
    for (let i = 0; i < n; i++) {
      let v = samples[i] * 32767;
      if (v > 32767) v = 32767; else if (v < -32767) v = -32767;
      buf.writeInt16LE(Math.trunc(v), 44 + i * 2);
    }
    return buf;
  }

  /* ---------- le MP3, jugé à ses octets ---------- */

  const KBPS = { 1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] };
  const HZ = { 1: [44100, 48000, 32000], 2: [22050, 24000, 16000], 2.5: [11025, 12000, 8000] };

  /* L'en-tête de la première trame d'un MP3 (couche III) : { version, kbps, hz, channels }, ou null quand les
     octets ne commencent pas par une trame MPEG (un en-tête ID3 d'abord, par exemple). */
  function mp3Header(buf) { /* le corps est dit sous le bloc */ }

  /* Les octets d'un MP3 décodés par ffmpeg : l'en-tête, les secondes, le silence de chaque bout. */
  function inspect(mp3, io) { /* le corps est dit sous le bloc */ }

  /* ---------- ce que la machine doit avoir ---------- */

  const cacheFile = (repo, key) => path.join(path.resolve(repo), '.cache', key);
  const sha256 = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

  /* Refuse d'une ligne, avant tout travail : les paquets, la voix dans .cache/ (taille et sha256), ffmpeg.
     Rend { ffmpeg } : la première ligne de `ffmpeg -version`, pour le rapport. `io` injecte pour les tests. */
  function need(repo, io) { /* le corps est dit sous le bloc */ }

  /* ---------- les vrais paquets ---------- */

  /* espeak-ng en WebAssembly, par sa seule ligne de commande : une instance par appel, sur un module compilé une fois. */
  async function openEspeak() {
    const entry = require.resolve('espeak-ng');
    const ESpeakNg = (await import(pathToFileURL(entry).href)).default;
    const wasm = new WebAssembly.Module(fs.readFileSync(path.join(path.dirname(entry), 'espeak-ng.wasm')));
    /* le texte entier, sans -b : « -b=1 » faisait lire l'UTF-8 comme du 8 bits */
    const lines = async (text, voice) => {
      let file = null;
      const mod = {
        arguments: ['--phonout', 'gen', '-q', '--ipa', '-v', voice || 'nl', text],
        print() {}, printErr() {},
        instantiateWasm: (info, receive) => { const inst = new WebAssembly.Instance(wasm, info); receive(inst, wasm); return inst.exports; }
      };
      const e = await ESpeakNg(mod);
      try { file = e.FS.readFile('gen', { encoding: 'utf8' }); } catch (x) { file = null; }
      if (file === null) throw new Error('espeak gave no output for ' + JSON.stringify(text));
      return file.split('\n').map(x => x.trim()).filter(x => x.length > 0);
    };
    return { lines };
  }

  async function openOrt() {
    const m = await import('onnxruntime-web');
    const ort = m.default || m;
    ort.env.wasm.numThreads = 1;
    return ort;
  }

  /* La voix de la config : les valeurs d'inférence sont les siennes, et les valeurs par défaut de Piper n'y servent
     que si la config les omet. */
  function scalesOf(cfg) {
    const inf = cfg.inference || {};
    return [inf.noise_scale === undefined ? 0.667 : inf.noise_scale, inf.length_scale === undefined ? 1.0 : inf.length_scale, inf.noise_w === undefined ? 0.8 : inf.noise_w];
  }

  async function openSynth(repo) {
    const ort = await openOrt();
    const espeak = await openEspeak();
    const cfg = JSON.parse(fs.readFileSync(cacheFile(repo, pins.CONFIG), 'utf8'));
    const sess = await ort.InferenceSession.create(fs.readFileSync(cacheFile(repo, pins.ONNX)), { executionProviders: ['wasm'] });
    if (sess.inputNames.indexOf('sid') !== -1) throw new Error('this voice lists a sid input: not handled');
    const scales = scalesOf(cfg);
    const sentence = async ids => {
      const T = ids.length;
      const out = await sess.run({
        input: new ort.Tensor('int64', BigInt64Array.from(ids.map(x => BigInt(x))), [1, T]),
        input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(T)]), [1]),
        scales: new ort.Tensor('float32', Float32Array.from(scales), [3])
      });
      return normalise(Float32Array.from(out[sess.outputNames[0]].data));
    };
    return async spoken => {
      const sentences = toSentences(await phonemizeClauses(espeak, spoken, (cfg.espeak && cfg.espeak.voice) || 'nl'), cfg);
      const parts = [], missing = [];
      for (const s of sentences) if (s.length) parts.push(await sentence(toIds(s, cfg.phoneme_id_map, missing)));
      const samples = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
      let o = 0;
      for (const p of parts) { samples.set(p, o); o += p.length; }
      return { samples, sr: cfg.audio.sample_rate, missing };
    };
  }

  /* ffmpeg, avec les drapeaux exacts de ffmpegArgs, sur des fichiers du dossier de travail. */
  function ffmpegEncoder(workDir) { /* le corps est dit sous le bloc */ }

  /* Les vraies deps, après les refus d'une ligne de `need`. */
  async function openVoice(repo, io) { /* le corps est dit sous le bloc */ }

  /* ---------- un enregistrement ---------- */

  /* Le texte → { mp3, spoken, ms, edges }. `edges` est le silence de chaque bout du clip rogné, tel que l'encodeur le
     reçoit (le décodeur y ajoute le retard de l'encodeur, environ 0,05 s). Un clip sans son, ou un MP3 qui ne serait
     pas mono à 48 kbit/s, est une erreur nommée : jamais un enregistrement vide. Un phonème que la voix ne connaît
     pas (`missing`, rendu par synth) est refusé avant tout rognage : jamais un son manquant sans un mot. */
  async function makeOne(text, deps) {
    const t0 = process.hrtime.bigint();
    const spoken = forms.spoken(text);
    const raw = await deps.synth(spoken);
    if (raw.missing && raw.missing.length) throw new Error('the voice has no id for the phonemes ' + JSON.stringify(raw.missing.join(' ')) + ' of ' + JSON.stringify(spoken) + ': nothing recorded');
    const cut = trim(raw.samples, raw.sr);
    if (!cut) throw new Error('no sound in the clip for ' + JSON.stringify(text));
    const mp3 = await deps.encode(wavBytes(cut.samples, raw.sr));
    const h = mp3Header(mp3);
    if (!h || h.channels !== 1 || h.kbps !== 48) throw new Error('the encoder gave no mono 48 kbit/s MPEG frame for ' + JSON.stringify(text));
    return { mp3, spoken, ms: Number(process.hrtime.bigint() - t0) / 1e6, edges: silence(cut.samples, raw.sr) };
  }

  module.exports = {
    THRESHOLD, KEEP_S, FFMPEG_FLAGS, ffmpegArgs,
    splitClauses, phonemizeClauses, mergeClusters, toSentences, toIds, normalise, loud, silence, trim, wavBytes,
    mp3Header, inspect, need, openVoice, makeOne
  };
  ```
  The bodies, each pinned by the suite: `mp3Header` reads the four bytes of an MPEG audio frame header (sync, version, layer III, the bitrate and rate indexes into `KBPS` and `HZ`, the channel mode) and gives `null` for anything that is not a layer III frame, and for a free bit rate (index 0), index 15 or the reserved sample-rate index (3); `inspect` decodes with the `ffmpeg` call that section 5 pins, throws the two messages it pins, and returns the header, the duration and `silence()` of the decoded floats at `header.hz`; `need` refuses in section 7's order (packages, then each of the two voice files absent, then wrong size or sha256, then ffmpeg) with the messages it pins, reads `.cache/<key>` under `path.resolve(repo)`, and returns `{ ffmpeg }`; `ffmpegEncoder(workDir)` returns `async wav => mp3`, which makes `workDir` if it is missing (`fs.mkdirSync(workDir, { recursive: true })`), writes `<workDir>/one-<pid>-<n>.wav`, runs `ffmpegArgs` on it, reads the `.mp3` and removes both files (a failure throws `ffmpeg failed: ` and the first line of `stderr`); `openVoice` runs `need`, then `openSynth`, and returns `{ ffmpeg, deps: { synth, encode: ffmpegEncoder(<repo>/.cache/audio-work) } }`.

  `tools/audio/one.js`, with a French header comment: no three arguments prints `usage: node tools/audio/one.js <repo> <out.mp3> <text>` and sets exit code 1; an error of `openVoice` or `makeOne` prints `refused: ` and its message, exit code 1; otherwise it makes the output folder, writes the MP3 and prints the three lines of Step 8 (`inspect` gives the second line and the decoded half of the third; `makeOne`'s `edges` give its `silence kept`); a rejection prints `fail - : ` and the stack. No `process.exit` (#195).

  Run `node test/tools/audio.js .`. Expected last line, and no `FAIL:` line: `82 contrôles, OUTIL AUDIO CONFORME`.

- [ ] **Step 8: Make six recordings and judge them by their bytes.** `mkdir -p <WS>/tmp/t2-clips`, then for each of the six strings below (one word, two words with a name, a sentence, a sentence with a name, a slash, a gloss) `node tools/audio/one.js . <WS>/tmp/t2-clips/s<k>.mp3 "<text>"`, k = 1 to 6: `hallo`; `goeiedag Tom`; `Kunt u wat trager spreken, alstublieft?`; `Goeiemorgen Tom, alles goed met u?`; `jij / je bent`; `het recept (arts)`. Expected, per clip, three lines of this shape (the numbers vary from one making to the next; the words do not), the first naming the spoken form (`hallo`, `goeiedag Tom`, `Kunt u wat trager spreken, alstublieft?`, `Goeiemorgen Tom, alles goed met u?`, `jij, je bent`, `het recept`), and none of them a `refused:` line:
  ```
  ok <WS>/tmp/t2-clips/s1.mp3 4388 bytes, spoken "hallo"
     MPEG 2 layer 3, mono, 48 kbit/s, 22050 Hz, 0.73 s decoded
     silence kept 0.050 s before, 0.050 s after; decoded, with the encoder delay, 0.100 s before, 0.076 s after
  ```
  Then the byte check, which reads the files and never plays them:
  ```
  for f in <WS>/tmp/t2-clips/s*.mp3; do echo "$(basename $f) $(head -c 2 $f | od -An -tx1 | tr -d ' ') $(ffmpeg -hide_banner -i $f 2>&1 | grep -c 'Audio: mp3 (mp3float), 22050 Hz, mono, fltp, 48 kb/s') $(ffmpeg -hide_banner -i $f 2>&1 | sed -n 's/.*Duration: \([0-9:.]*\),.*/\1/p')"; done
  ```
  Expected: six lines `s<k>.mp3 fff3 1 00:00:0<s>.<nn>` (`<s>` the whole seconds, 0 to 2 on the six): the first two bytes are an MPEG frame (`ff` then a byte from `e0` to `ff`, here `f3`), never `ID3` (`4944`); exactly one stream line of mono, 48 kb/s; a duration that is not `00:00:00.00`. In every `one.js` output, `silence kept` reads `0.050 s before, 0.050 s after`, and the config holds its own inference values, which `scalesOf` passes to the voice: `node -e "console.log(JSON.stringify(require('./.cache/voice/nl_BE-nathalie-medium.onnx.json').inference))"` prints `{"noise_scale":0.5,"length_scale":1,"noise_w":0.333}`. Do not compare two makings of the same string.

- [ ] **Step 9: Red mutations, then the other suites.**
  - Red, each undone in the same step (`cp <file> <WS>/tmp/m.keep`, edit, run `node test/tools/audio.js .`, `cp <WS>/tmp/m.keep <file>`): in `forms.js`, `', ')` after `/ \/ /g` becomes `' ')`: 13 `FAIL:` lines, the first `forme parlée de « ik ben / ik heb » : "ik ben ik heb", attendu "ik ben, ik heb"`; in `voice.js`, `KEEP_S = 0.05` becomes `0.06`: 5, the first `le rognage garde 1 103 échantillons (0,05 s) hors du premier et du dernier son : [4646,…`; in `voice.js`, `'-b:a', '48k'` becomes `'64k'`: 1, `les drapeaux de ffmpeg, exacts …`; in `voice.js`, the line `if (raw.missing && raw.missing.length) throw` in `makeOne` becomes `if (false) throw`: 3, the first `un phonème que la voix ne connaît pas : une ligne qui nomme les symboles et la forme parlée : rien n'est levé`; in `cache.js`, `fetchPinned` leaves `module.exports`: 1, `FAIL: cache.js n'exporte pas fetchPinned`, then `CRASH TypeError: cache.fetchPinned is not a function` and no final count line. After the five restores the suite ends as in Step 7.
  - With `.cache` and `tools/audio/node_modules` aside, in two moves each: `mv .cache .cache.off`, `mv tools/audio/node_modules <WS>/tmp/audio-nm-off`, `node test/tools/audio.js .`, `if [ -d .cache ]; then mv .cache <WS>/tmp/cache-made-$(date +%s); fi`, `mv .cache.off .cache`, `mv <WS>/tmp/audio-nm-off tools/audio/node_modules`. Expected last line, the same as Step 7.
  - `grep -rnE "process\.exit\(" tools/audio test/tools/audio.js --include=*.js --exclude-dir=node_modules` prints nothing (#195).
  - `node test/tools/sources.js .`: expected last line `39 contrôles, SOURCES CONFORMES`. `node test/hooks.js .`: `ALL CHECKS PASSED`. `FANOUT_LIMIT=570 node test/tools/fanout.js .` (a `DÉLAI DÉPASSÉ` line is its limit, not the change: run it once more, as `run-notes.md` says), with `tools/audio/node_modules` installed, as it stands for the run (237 s on the fix copy, beside other work): `1082 contrôles, KIT CONFORME` (1,080 before this task, plus Step 1's two checks).
  - `test/smoke.js` reads this task's new suite, `test/tools/audio.js`, as text (its block « suites » reads every `.js` file directly under `test/` and `test/tools/`). You do not run it: it can take more than the ten minutes of a foreground command (on this desktop, 944 s in one measurement and 381 s in another). It is the first test file of `test/run-all.sh`, which stops at the first file that fails: a fault in it stops the verifier's suite early. What it asks of such a file, in the words of its own messages: no click built by hand (« builds a click by hand; use B.tap »), no second fake Supabase, no `.due =` from a bare epoch, no `.setTimeout =`, no `.getElementById =`, no tag-stripper (« strips a page's tags by hand »), no `runInContext` and its kin (« runs a source by hand with node's vm »), none of the old gloss names (`wordsFr`, `wordsPhFr`, `add-en`, `v.note`), no `lang.apply(true)` or `lang.apply(false)`, no copy of the course by hand (`JSON.parse(JSON.stringify(NL.content`), and no tree walker or per-collection walk of its own (« walks a tree by hand », « walks the course one collection at a time »). `test/tools/audio.js` builds no page and holds none of them.

- [ ] **Step 10: Commit.** `git status --short` lists, in any order, exactly ` M test/run-all.sh`, ` M test/tools/fanout.js`, ` M tools/content/lib/cache.js`, `?? test/tools/audio.js`, `?? tools/audio/fetch.js`, `?? tools/audio/lib/forms.js`, `?? tools/audio/lib/pins.js`, `?? tools/audio/lib/voice.js`, `?? tools/audio/one.js`, `?? tools/audio/package-lock.json` and `?? tools/audio/package.json`: no `.onnx`, no `.wav`, nothing under `.cache` or `node_modules`. Then `git add tools/audio/package.json tools/audio/package-lock.json tools/audio/fetch.js tools/audio/one.js tools/audio/lib/pins.js tools/audio/lib/forms.js tools/audio/lib/voice.js tools/content/lib/cache.js test/tools/audio.js test/tools/fanout.js test/run-all.sh` and
  `git commit -m "feat(audio): the recordings tool makes one recording from the pinned voice, trims it and encodes it with ffmpeg and refuses a phoneme the voice lacks; cache.js fetches any set of pins; fanout.js copies the kit without node_modules (#206)"`.

Done when: `node test/tools/audio.js .` ends `82 contrôles, OUTIL AUDIO CONFORME` with `.cache` and `tools/audio/node_modules` present and aside; `node tools/audio/fetch.js . --from <pins>/hf-nathalie` prints three `ok` lines; six recordings made by hand each start `fff3`, show one mono 48 kb/s stream and a duration above 0; the five mutations fail the suite and are undone; a phoneme the voice lacks is refused with its line and nothing recorded; `fanout.js` ends `1082 contrôles, KIT CONFORME` with the packages installed and its copies skip `node_modules`; `sources.js` and `hooks.js` end green.

### Task 3: The tool, part two: packs, the recordings table, records, stamps and the run command

Class: mechanical
Ticket: #206
Promises: none.

Why: D83, D84, D85 and C3 to C6. Task 2 made one recording; this task makes the tool do what the course needs: sort the lister's 3,842 strings into packs, make what is owed (and only that) with a pool of voice processes, write each pack, `audio/index.json`, the tool's tables and the report, and stop cleanly by time, count or refusal. Every recording's state is `unchecked`; D84's two checks are 6b's, and no string is held. The suite plays the whole command with a fake voice, so it needs no package, no `.cache/`, no ffmpeg and no network. It leaves: `tools/audio/lib/packs.js` (`packOf`, `split`, `fingerprint`, `stamp`, `build`, `recordsTsv`, `parseRecords`, `indexJson`) and `tools/audio/lib/run.js` (`run`) for task 4's suite, whose pins read `index.json`, `records.tsv` and `report.json` in the formats below; the command `node tools/audio/make.js . --packs overleven,ikengij,tijd,scenarios,rest` that task 4 runs for the 511; the five files the tool writes (`audio/index.json`, `tools/audio/records.tsv`, `tools/audio/spoken-forms.tsv`, `tools/audio/held.tsv`, `tools/audio/report.json`), which task 4 commits and no step here commits; and the sections 10 to 15 of `test/tools/audio.js`.

Files:
- Create: `tools/audio/lib/packs.js`, `tools/audio/lib/run.js`, `tools/audio/lib/pool.js`, `tools/audio/worker.js`, `tools/audio/make.js`.
- Modify: `test/tools/audio.js` (its header comment, and sections 10 to 15 before the line `  fs.rmSync(TMP, { recursive: true, force: true });`).
- Test: `test/tools/audio.js` (task 2 leaves it at N0 checks, 82 today; this task takes it to N0 + 47, 129 today).
- Written by Step 6 and moved aside, never committed here: `audio/`, `tools/audio/records.tsv`, `tools/audio/spoken-forms.tsv`, `tools/audio/held.tsv`, `tools/audio/report.json`. Git-ignored: `.cache/audio-work/`.
- `test/run-all.sh` does not change: task 2's line already runs the file.

Interfaces:
- Consumes: `spoken.strings(root)` (task 1: `[{ text, sites, unit, token }]`, 3,842 of them, `sites` a list) and `spoken.page(root).content.units` (the course's unit order); `forms.spoken(text)` and `forms.formsTsv(texts)`; `voice.need(repo)` (`{ ffmpeg }`, one-line refusals), `voice.mp3Header`; `pins.PINS`, `pins.ONNX`, `pins.CONFIG`. `makeOne` and `openVoice` are used by `worker.js` only.
- Produces:
  - `packs.packOf(entry) → name`: `entry.unit`; else `scenarios` when some site of `entry.sites` starts `scenario.` or `listen.`; else `rest`.
  - `packs.split(strings, unitOrder) → [{ name, unit, strings }]`: the non-empty packs, the units in course order, then `scenarios`, then `rest` (`unit` is `null` for those two).
  - `packs.fingerprint(pins)`, `packs.stamp(text, spoken, corrections, fp)`: 16 hex each (formulas in Step 1).
  - `packs.build(name, items) → { file, bytes, length, sha256, recordings, rows }` for `items = [{ text, mp3, stamp }]`; `packs.recordsTsv(rows)`, `packs.parseRecords(tsv)`, `packs.indexJson(packs)`; also `packs.VOICE` (`'nl_BE-nathalie-medium'`, the `voice` of `audio/index.json`, which task 4's suite compares), `packs.HEAD` (the eight column names of `records.tsv`) and `packs.sha256(buffer)` (hex).
  - `run({ root, packs, minutes, first, workers }, deps) → Promise<{ code, lines }>`, `deps = { strings, unitOrder, pins, need(), make(text, out, lane), versions, now() }`: `make` writes the MP3 at `out`.
  - `pool.openPool(repo, n[, scriptFile]) → { make(text, out, lane), close() }`; `worker.js` is the process it starts.
  - `node tools/audio/make.js [<repo>] [--packs a,b] [--minutes n] [--first n] [--workers n]`; each value a positive integer; `<repo>` defaults to `.`.
  - The five files, all LF, in the formats the suite pins (sections 10 and 13): `audio/index.json` and `audio/<name>.<8 hex>.pack`; `tools/audio/records.tsv` (eight columns `text pack sha256 bytes state reason heard stamp`, `state` `unchecked`, `reason` and `heard` empty); `held.tsv` (the header alone); `spoken-forms.tsv` (`forms.formsTsv` of all the lister's strings, not only the recorded packs: 11 lines under the header today); `report.json` (`{ version, strings, recorded, held, owed, bytes, states, reasons, partial, versions }`, `owed` the lister's strings with no up-to-date recording, `partial` the packs holding fewer than all their strings).

Notes:
- **The rule of the pack** (C3): `packOf` takes `some` site, not `every` (a string a conversation and a reference page both speak goes to `scenarios`). Counted on the course: 58 packs (the 56 units, `scenarios`, `rest`), 3,502 / 183 / 157, and for 6a's five packs 53, 51, 67, 183 and 157 = 511, 18 of them with a token. The 118 strings with a token are recorded with the default name, town and company (D81): the player (task 5) finds them by their exact text, so `token` is not used here.
- **Stamps** (C5): `fingerprint = sha256(onnx sha256 + "\n" + config sha256)`, first 16 hex; `stamp = sha256(JSON.stringify([text, spoken, corrections, fingerprint]))`, first 16 hex, with `corrections = []` in 6a. A recording is up to date when the table's row for its text, in that pack, has the current stamp and the bytes of its slice still hash to the row's sha256 (a pack edited by hand loses that recording, and only that one).
- **What is owed and when a pack is written.** Per selected pack: the strings that are not up to date, in the lister's order, cut to `--first n`. `make` is called once for each of them that has no valid file in `.cache/audio-work/<stamp>.mp3` (valid: an MPEG frame, mono, 48 kbit/s; a stopped run's files are therefore picked up: « resumed »). A pack is written only when every owed string within that cut is made; then its work files are removed. `--minutes n` stops before the next string once the time is spent (the strings in flight finish); a refusal of `make` stops the same way, and the run ends with `refused: <the line>` and code 1. Either way the work files stay for the next run.
- **Inside a pack**: recordings that were there keep their place (a remade one takes the place of its old self), new ones follow in the lister's order, gone ones are dropped. A recording whose stamp is not current is dropped when it is not remade (`--first`), so a pack never holds a recording the table calls stale. A pack nothing changed is not rewritten. Every `.pack` of `audio/` that the new `index.json` does not name is removed by the tool (code, not a shell command).
- **The lines the command prints** (English; the suite pins them): per selected pack `pack <name>: <S> strings, <O> owed[, first <n> only], <M> made[, <R> resumed], ` then `up to date`, or `written <file> (<bytes> bytes, <n> recordings)`, or `not written: <k> still owed`; then `report: <recorded> recorded, <held> held, <owed> owed, <bytes> bytes; partial: <names, or none>`; then `stopped: --minutes <n> is spent; run it again to go on` or `refused: <line>`. A pack that is not selected prints nothing.
- **One process a lane.** `--workers` (default 4) is the number of lanes, each lane its own process with its own voice, started the first time something is owed; a lane that dies rejects its job with `a worker stopped (exit code <n>)` and the run stops there. `index.json`, the three tables and the report are written after each pack and at the end, through a `.part` name and a rename, so a stopped run leaves files that agree. The code blocks below carry two spaces of the list's indent: remove them.
- **Calls this task makes.** (1) `make.js` takes an optional leading `<repo>`, like `fetch.js` and `one.js`. (2) The header of `held.tsv` is `text<TAB>reason<TAB>date`: the design says « a reason and a date per string » and gives no columns; 6b's rows fill it. (3) `report.json`'s `versions.node` is `process.version`, so the file changes with the machine that makes a recording: task 4's suite reads its keys, never the file whole.
- **What the suite cannot see**: the real voice, the real front end, the real ffmpeg and a real stopped process. Step 6 plays them on 153 strings; task 4 makes the 511.
- Comments in the new files are French, what the tool prints is English; messages of the suite are French. The suite writes every fixture in a temp folder (E26): the fake voice writes `.cache/audio-work/` inside it, never the repository's. No `process.exit` (#195).
- **`<pins>`** is the folder the header's « External data » names: the plan-writing worktree's git-ignored copy of the voice, `"$USERPROFILE/Desktop/Projects/Vlaams/.claude/worktrees/phase-6a-plan/.superpowers/sdd/plan-6a/pins"` in a shell. `<pins>/hf-nathalie` holds the voice's two files and its card, which the tool checks by sha256 against its pins all the same. Without that folder, leave `--from <pins>/hf-nathalie` out: the tool downloads the pinned addresses and checks them the same way.
- **Suites that read what this task changes (G35).** `test/tools/fanout.js` copies `tools/` and skips `node_modules` since task 2: this task's five new files add no check to it (1,082 checks before and after, counted by the check of this part), and it is no command for an implementer (it took 447 s, 1,091 s and 1,347 s in three runs before this writing's processes were pinned to the processor's performance threads, beside other work): the suite runs it. `test/smoke.js` reads `test/tools/audio.js` as text and is the suite's (C32): you do not run it. What it asks of this file, in its own words: no click built by hand, no second fake Supabase, no `.due =` from a bare epoch, no `.setTimeout =`, no `.getElementById =`, no tag-stripper, no `runInContext` and its kin, none of the old gloss names, no `lang.apply(true)` or `lang.apply(false)`, no copy of the course by hand, no tree walker; the new sections call `setTimeout(` once (not an assignment) and build no page. The new `tools/audio/` files are not in `SRC`, so its « syntax » check does not read them.
- **The proof.** Copy `$T/proofs/fix-3-b`, on the performance threads: the base `c25b166`, `task-1.patch`, `task-2.patch` as it stood before the plan's self-review (59,472 bytes, sha256 `a4227d7b8f005a1724f1e06a57533e88058476f9cfeebd7317183440664175d8`) with `git am -3`, `sh build.sh`, every code block of this part put in by a script from the part's own text, step by step, then this commit; `tools/audio/node_modules` from `npm ci --ignore-scripts`, the pins fetched `from` `<pins>/hf-nathalie`. Every quoted line of Steps 1 to 4 is what that run printed (`<N0>` was 82). The suite, 129 checks in 2 s, passes with neither `.cache` nor `tools/audio/node_modules` there; `sources.js` 39 checks. Step 5: the row of `while (!error) {` was run again here (1 `FAIL:` line, `h. un refus`); the other seven ran on the writer's copy and were not run again, none touching the refusal or test h. Step 6 (the voice is not deterministic: these bytes are that making's only): 25 recordings and 153,439 bytes, then 153 recordings and 1,233,621 bytes, then `up to date`; `Ik heet Tom.` 0.99 s and `ik ben / ik heb` 1.33 s; the three commands took 6 s, 21 s and 0.5 s. The stop by `--minutes` is proved here with a fake clock and a fake voice (test g); task 4's proof stops a real making once. `smoke.js`'s first lines (120 s, foreground): `syntax` and `suites` printed, no `FAIL`. `fanout.js` was not run on this copy (the fix changes no file it copies); on the writer's copy it ended `1082 contrôles, KIT CONFORME` and the whole `smoke.js` `ALL CHECKS PASSED`, with an earlier task-2.patch (sha256 `cf618f4a…`, one comment of `voice.js` apart).

- [ ] **Step 1: The pack rule, the stamps and the writers, red then green.** First run `node test/tools/audio.js .` as task 2 leaves it: its last line is `<N0> contrôles, OUTIL AUDIO CONFORME` (`82` today); write `<N0>` in `<WS>/tmp/t3-n0`, and every count below is that number plus a delta, with today's figure beside it. In `test/tools/audio.js`, replace the header's second line to add what this task tests: old text `clauses, rognage, WAV, en-tête MP3, drapeaux de ffmpeg, refus) et la commande de téléchargement.` becomes
  ```
  clauses, rognage, WAV, en-tête MP3, drapeaux de ffmpeg, refus) et la commande de téléchargement ; puis ce qui les
     range (la règle des paquets, l'empreinte et les cachets, index.json, la table, la commande de fabrication,
     ses processus), jouée avec une voix de pacotille.
  ```
  Then add sections 10 to 12, right before the line `  fs.rmSync(TMP, { recursive: true, force: true });`. Each later section goes after the one before it, with a blank line between them:
  ```js
    /* ==================================================== 10. le paquet d'une chaîne */
    const packs = require(path.join(AUDIO, 'lib', 'packs'));
    const spoken = require(path.join(AUDIO, 'lib', 'spoken'));
    const E = (unit, ...sites) => ({ text: 'x', sites, unit, token: false });
    same([E('tijd', 'ex.recall'), E(null, 'library.words', 'listen.clip'), E(null, 'scenario.them-line'), E(null, 'library.words'), E(null, 'doctor.test'), E('ikengij', 'listen.clip')].map(packs.packOf),
      ['tijd', 'scenarios', 'scenarios', 'rest', 'rest', 'ikengij'], 'le paquet : l\'unité ; sinon scenarios si un site est une conversation ou un clip (l\'un, pas tous) ; sinon rest');
    const course = spoken.strings(ROOT), order = spoken.page(ROOT).content.units.map(u => u.id);
    const split = packs.split(course, order);
    ok(order.indexOf('scenarios') < 0 && order.indexOf('rest') < 0, 'un identifiant d\'unité est « scenarios » ou « rest »');
    same([course.length, split.length, split.map(p => p.name).slice(-2), split.map(p => p.unit).slice(-2), split.slice(0, -2).map(p => p.name).join() === order.join()],
      [3842, 58, ['scenarios', 'rest'], [null, null], true], 'le cours : 3 842 chaînes en 58 paquets, les 56 unités dans l\'ordre du cours, puis scenarios, puis rest');
    same([split.slice(0, -2).reduce((n, p) => n + p.strings.length, 0), split[split.length - 2].strings.length, split[split.length - 1].strings.length], [3502, 183, 157], 'la répartition : 3 502 dans une unité, 183 dans scenarios, 157 dans rest');
    const five = split.filter(p => ['overleven', 'ikengij', 'tijd', 'scenarios', 'rest'].indexOf(p.name) >= 0);
    same([five.map(p => p.strings.length), five.reduce((n, p) => n + p.strings.length, 0), five.reduce((n, p) => n + p.strings.filter(s => s.token).length, 0)], [[53, 51, 67, 183, 157], 511, 18], 'les cinq paquets de 6a : 511 chaînes, dont 18 portent un nom');
    same(forms.formsTsv(course.map(s => s.text)).split('\n').length - 2, 11, 'sur tout le cours, 11 chaînes ont une forme parlée qui diffère');

    /* ==================================================== 11. l'empreinte de la voix et le cachet d'une chaîne */
    same(packs.fingerprint(pins.PINS), '548f604cdb246d5c', 'l\'empreinte de la voix épinglée : 16 caractères de sha256(sha256 du .onnx, « \\n », sha256 de la config)');
    const PINS2 = { [pins.ONNX]: { sha256: 'a'.repeat(64) }, [pins.CONFIG]: { sha256: 'b'.repeat(64) } };
    const fp = packs.fingerprint(PINS2);
    same(fp, sha('a'.repeat(64) + '\n' + 'b'.repeat(64)).slice(0, 16), 'empreinte : la formule');
    same(packs.stamp('hallo', 'hallo', [], fp), sha(JSON.stringify(['hallo', 'hallo', [], fp])).slice(0, 16), 'cachet : sha256(JSON de [texte, forme parlée, corrections, empreinte]), 16 caractères');
    const base = packs.stamp('hoi / doei', 'hoi, doei', [], fp);
    same([packs.stamp('hoi / doei', 'hoi, doei', [], fp) === base, packs.stamp('hoi / dag', 'hoi, doei', [], fp) !== base, packs.stamp('hoi / doei', 'hoi doei', [], fp) !== base,
      packs.stamp('hoi / doei', 'hoi, doei', [['doei', 'dui']], fp) !== base, packs.stamp('hoi / doei', 'hoi, doei', [], packs.fingerprint(Object.assign({}, PINS2, { [pins.CONFIG]: { sha256: 'c'.repeat(64) } }))) !== base],
      [true, true, true, true, true], 'le cachet ne change qu\'avec le texte, la forme parlée, les corrections ou l\'empreinte');

    /* ==================================================== 12. un paquet, sa table, ses enregistrements */
    const two = Buffer.concat([FRAME, FRAME]);
    const bp = packs.build('tijd', [{ text: 'a', mp3: FRAME, stamp: 's1' }, { text: 'b b', mp3: two, stamp: 's2' }]);
    same([bp.recordings, bp.length, bp.bytes.length, bp.file], [[['a', 0, 8], ['b b', 8, 16]], 24, 24, 'tijd.' + sha(bp.bytes).slice(0, 8) + '.pack'], 'un paquet : les MP3 bout à bout, [texte, début, longueur] qui s\'additionnent, le nom porte 8 caractères du sha256');
    same(bp.rows[1], { text: 'b b', pack: 'tijd', sha256: sha(two), bytes: 16, state: 'unchecked', reason: '', heard: '', stamp: 's2' }, 'une ligne de la table : état « unchecked », ni raison ni transcription');
    const tsv = packs.recordsTsv(bp.rows);
    same(tsv, 'text\tpack\tsha256\tbytes\tstate\treason\theard\tstamp\na\ttijd\t' + sha(FRAME) + '\t8\tunchecked\t\t\ts1\nb b\ttijd\t' + sha(two) + '\t16\tunchecked\t\t\ts2\n', 'records.tsv : huit colonnes, LF');
    same(packs.parseRecords(tsv), bp.rows, 'la table se relit telle qu\'elle a été écrite');
    throws(() => packs.recordsTsv([Object.assign({}, bp.rows[0], { text: 'a\tb' })]), /^a record holds a tab or a line break: "a\\tb"$/, 'une tabulation dans un texte est refusée');
    const ix = packs.indexJson([{ unit: 'tijd', file: bp.file, length: bp.length, sha256: bp.sha256, recordings: bp.recordings }, { unit: null, file: 'rest.00000000.pack', length: 0, sha256: '0', recordings: [] }]);
    same([JSON.parse(ix), ix.indexOf('\n') === ix.length - 1], [{ version: 1, voice: 'nl_BE-nathalie-medium', packs: [
      { file: bp.file, unit: 'tijd', bytes: 24, sha256: bp.sha256, recordings: [['a', 0, 8], ['b b', 8, 16]] }, { file: 'rest.00000000.pack', unit: null, bytes: 0, sha256: '0', recordings: [] }] }, true],
    'index.json : version, voix, un paquet par entrée (unit null pour scenarios et rest), une seule ligne, LF');
  ```
  Run `node test/tools/audio.js .`: red, its first line `CRASH Error: Cannot find module '<repo>\tools\audio\lib\packs'` (the first nine sections ran before it; Node adds its `Require stack:` lines). Create `tools/audio/lib/packs.js`:
  ```js
  /* Les paquets : quelle chaîne va dans lequel, l'empreinte de la voix, le cachet d'une chaîne, et l'assemblage
     d'un paquet (les enregistrements bout à bout), de audio/index.json et des fichiers de tools/audio/.
     Des fonctions pures : aucun fichier n'est lu ici (la commande, lib/run.js, lit et écrit). */
  const crypto = require('crypto');
  const pins = require('./pins');

  const VOICE = 'nl_BE-nathalie-medium';
  const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
  const SCENARIOS = /^(scenario|listen)\./;

  /* Le paquet d'une chaîne : l'unité de sa première apparition ; sinon « scenarios » si l'un de ses sites est
     une conversation ou un clip de Luisteren (l'un, pas tous) ; sinon « rest ». */
  function packOf(entry) {
    if (entry.unit) return entry.unit;
    return entry.sites.some(s => SCENARIOS.test(s)) ? 'scenarios' : 'rest';
  }

  /* Les paquets non vides, dans l'ordre : les unités dans l'ordre du cours, puis scenarios, puis rest.
     → [{ name, unit, strings }] ; unit est null pour scenarios et rest. */
  function split(strings, unitOrder) {
    const by = new Map();
    strings.forEach(s => { const n = packOf(s); if (!by.has(n)) by.set(n, []); by.get(n).push(s); });
    return unitOrder.map(u => [u, u]).concat([['scenarios', null], ['rest', null]])
      .filter(p => by.has(p[0])).map(p => ({ name: p[0], unit: p[1], strings: by.get(p[0]) }));
  }

  /* Les 16 premiers caractères hexadécimaux de sha256(sha256 du .onnx, « \n », sha256 de la config) : la config
     porte les valeurs d'inférence, donc son sha256 les couvre. */
  const fingerprint = p => sha256(p[pins.ONNX].sha256 + '\n' + p[pins.CONFIG].sha256).slice(0, 16);

  /* Le cachet : un enregistrement n'est refait que si lui change (texte, forme parlée, corrections, voix). */
  const stamp = (text, spoken, corrections, fp) => sha256(JSON.stringify([text, spoken, corrections, fp])).slice(0, 16);

  /* items : [{ text, mp3, stamp }] dans l'ordre final → le paquet, ses lignes de table, son nom de fichier. */
  function build(name, items) {
    const bytes = Buffer.concat(items.map(i => i.mp3));
    const digest = sha256(bytes);
    let at = 0;
    const recordings = items.map(i => { const r = [i.text, at, i.mp3.length]; at += i.mp3.length; return r; });
    const rows = items.map(i => ({ text: i.text, pack: name, sha256: sha256(i.mp3), bytes: i.mp3.length, state: 'unchecked', reason: '', heard: '', stamp: i.stamp }));
    return { file: name + '.' + digest.slice(0, 8) + '.pack', bytes, length: bytes.length, sha256: digest, recordings, rows };
  }

  const HEAD = ['text', 'pack', 'sha256', 'bytes', 'state', 'reason', 'heard', 'stamp'];
  const recordsTsv = rows => HEAD.join('\t') + '\n' + rows.map(r => {
    const cells = HEAD.map(k => String(r[k]));
    if (cells.some(c => /[\t\r\n]/.test(c))) throw new Error('a record holds a tab or a line break: ' + JSON.stringify(r.text));
    return cells.join('\t') + '\n';
  }).join('');
  const parseRecords = tsv => tsv.split('\n').slice(1).filter(Boolean).map(l => { const c = l.split('\t'); const r = {}; HEAD.forEach((k, i) => { r[k] = c[i]; }); r.bytes = Number(r.bytes); return r; });

  /* packs : [{ unit, file, length, sha256, recordings }] dans l'ordre → audio/index.json (une ligne, LF). */
  const indexJson = packs => JSON.stringify({ version: 1, voice: VOICE, packs: packs.map(p => ({ file: p.file, unit: p.unit, bytes: p.length, sha256: p.sha256, recordings: p.recordings })) }) + '\n';

  module.exports = { VOICE, HEAD, packOf, split, fingerprint, stamp, build, recordsTsv, parseRecords, indexJson, sha256 };
  ```
  Run it again: last line `<N0 + 16> contrôles, OUTIL AUDIO CONFORME` (98 today).

- [ ] **Step 2: The run command, red then green.** Add section 13 before the same line:
  ```js
    /* ==================================================== 13. la commande, avec une voix de pacotille */
    const R = require(path.join(AUDIO, 'lib', 'run'));
    const S = (text, unit, ...sites) => ({ text, sites: sites.length ? sites : ['ex.recall'], unit, token: false });
    const COURSE = [S('hallo', 'u1'), S('dag', 'u1'), S('hoi / doei', 'u1'), S('tot ziens', 'u2'), S('goeiedag Tom', 'u2'), S('Mag ik?', null, 'scenario.them-line'), S('Woordenboek', null, 'library.words')];
    let made = [], count = 0, clock = 0, ticks = 0;
    const fakeDeps = over => Object.assign({
      strings: COURSE, unitOrder: ['u1', 'u2', 'u3'], pins: PINS2, need: () => ({ ffmpeg: 'ffmpeg version fake' }), now: () => clock, versions: { 'onnxruntime-web': '1.22.0', 'espeak-ng': '1.0.2' },
      make: async (text, out) => { made.push(text); clock += ticks; fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.concat([FRAME, Buffer.from(text + '#' + (++count))])); }
    }, over);
    const at = (r, ...p) => path.join(r, ...p);
    const index = r => JSON.parse(fs.readFileSync(at(r, 'audio', 'index.json'), 'utf8'));
    const rows = r => packs.parseRecords(fs.readFileSync(at(r, 'tools', 'audio', 'records.tsv'), 'utf8'));
    const slice = (r, ix, text) => { const p = ix.packs.find(q => q.recordings.some(x => x[0] === text)), x = p.recordings.find(y => y[0] === text); return fs.readFileSync(at(r, 'audio', p.file)).subarray(x[1], x[1] + x[2]); };
    const report = r => JSON.parse(fs.readFileSync(at(r, 'tools', 'audio', 'report.json'), 'utf8'));
    const wrote = (p, n, o, m) => 'pack ' + p.file.split('.')[0] + ': ' + n + ' strings, ' + o + ' owed, ' + m + ' made, written ' + p.file + ' (' + p.bytes + ' bytes, ' + n + ' recordings)';

    /* a. la première fabrication, tout le cours de pacotille */
    const R1 = at(TMP, 'r1');
    let res = await R.run({ root: R1, workers: 1 }, fakeDeps());
    let ixa = index(R1), pk = ixa.packs;
    same([res.code, made], [0, ['hallo', 'dag', 'hoi / doei', 'tot ziens', 'goeiedag Tom', 'Mag ik?', 'Woordenboek']], 'a. tout est dû : chaque chaîne est faite une fois, dans l\'ordre du lister');
    same(res.lines, [wrote(pk[0], 3, 3, 3), wrote(pk[1], 2, 2, 2), wrote(pk[2], 1, 1, 1), wrote(pk[3], 1, 1, 1),
      'report: 7 recorded, 0 held, 0 owed, ' + pk.reduce((n, p) => n + p.bytes, 0) + ' bytes; partial: none'], 'a. une ligne par paquet, puis le rapport');
    same([pk.map(p => p.file.split('.')[0]), pk.map(p => p.unit), ixa.version, ixa.voice], [['u1', 'u2', 'scenarios', 'rest'], ['u1', 'u2', null, null], 1, 'nl_BE-nathalie-medium'], 'a. index.json : les unités dans l\'ordre, puis scenarios, puis rest');
    ok(pk.every(p => { const b = fs.readFileSync(at(R1, 'audio', p.file)); return sha(b) === p.sha256 && b.length === p.bytes && p.file === p.file.split('.')[0] + '.' + p.sha256.slice(0, 8) + '.pack'
      && p.recordings.every((r, k) => r[1] === (k ? p.recordings[k - 1][1] + p.recordings[k - 1][2] : 0)) && p.recordings.reduce((n, r) => n + r[2], 0) === b.length; }), 'a. chaque paquet : son sha256, sa longueur, son nom et ses décalages');
    const ra = rows(R1);
    ok(ra.length === 7 && ra.every(r => r.state === 'unchecked' && r.reason === '' && r.heard === '' && r.stamp === packs.stamp(r.text, forms.spoken(r.text), [], fp) && sha(slice(R1, ixa, r.text)) === r.sha256),
    'a. records.tsv : sept lignes « unchecked », le cachet de la formule, le sha256 de la tranche');
    same([fs.readFileSync(at(R1, 'tools', 'audio', 'spoken-forms.tsv'), 'utf8'), fs.readFileSync(at(R1, 'tools', 'audio', 'held.tsv'), 'utf8'), fs.readdirSync(at(R1, '.cache', 'audio-work'))],
      ['text\tspoken\nhoi / doei\thoi, doei\n', 'text\treason\tdate\n', []], 'a. spoken-forms.tsv, held.tsv (l\'en-tête seul) ; le dossier de travail est vide quand les paquets sont écrits');
    same(report(R1), { version: 1, strings: 7, recorded: 7, held: 0, owed: 0, bytes: pk.reduce((n, p) => n + p.bytes, 0), states: { unchecked: 7 }, reasons: {}, partial: [],
      versions: { node: process.version, 'onnxruntime-web': '1.22.0', 'espeak-ng': '1.0.2', ffmpeg: 'ffmpeg version fake', voice: fp } }, 'a. report.json : les comptes, les octets, les versions et l\'empreinte');

    /* b. une seconde fabrication : rien n'est dû, rien ne bouge */
    const snap = r => JSON.stringify([fs.readdirSync(at(r, 'audio')).sort(), fs.readFileSync(at(r, 'audio', 'index.json'), 'utf8'), fs.readFileSync(at(r, 'tools', 'audio', 'records.tsv'), 'utf8')]);
    const before = snap(R1);
    made = [];
    res = await R.run({ root: R1 }, fakeDeps());
    same([made, snap(R1) === before, res.lines.slice(0, 4)], [[], true, ['u1', 'u2', 'scenarios', 'rest'].map((n, k) => 'pack ' + n + ': ' + [3, 2, 1, 1][k] + ' strings, 0 owed, 0 made, up to date')], 'b. rien n\'est dû : aucune fabrication, aucun fichier ne change');

    /* c. le texte change : une chaîne remplacée, une nouvelle, un paquet qui disparaît, un fichier d'un autre âge */
    const keep = Object.fromEntries(ra.map(r => [r.text, r.sha256]));
    fs.writeFileSync(at(R1, 'audio', 'zz.00000000.pack'), 'resté là');
    const oldU1 = pk[0].file;
    const COURSE2 = [S('hallo', 'u1'), S('goeiemorgen', 'u1'), S('hoi / doei', 'u1'), S('tot ziens', 'u2'), S('tot straks', 'u2'), S('goeiedag Tom', 'u2'), S('Mag ik?', null, 'scenario.them-line')];
    made = [];
    res = await R.run({ root: R1, workers: 1 }, fakeDeps({ strings: COURSE2 }));
    const rc = rows(R1), ixc = index(R1);
    same(made, ['goeiemorgen', 'tot straks'], 'c. seules les chaînes nouvelles sont faites');
    same([ixc.packs.map(p => p.file.split('.')[0]), ixc.packs[0].recordings.map(r => r[0]), ixc.packs[1].recordings.map(r => r[0])], [['u1', 'u2', 'scenarios'], ['hallo', 'hoi / doei', 'goeiemorgen'], ['tot ziens', 'goeiedag Tom', 'tot straks']],
      'c. une chaîne partie est ôtée, une nouvelle est ajoutée à la fin, le paquet sans chaîne disparaît de l\'index');
    same(['hallo', 'hoi / doei', 'tot ziens', 'goeiedag Tom', 'Mag ik?'].map(t => rc.find(r => r.text === t).sha256), ['hallo', 'hoi / doei', 'tot ziens', 'goeiedag Tom', 'Mag ik?'].map(t => keep[t]), 'c. les octets déjà faits sont gardés tels quels');
    same([rc.map(r => r.text).sort(), fs.readdirSync(at(R1, 'audio')).sort()], [['Mag ik?', 'goeiedag Tom', 'goeiemorgen', 'hallo', 'hoi / doei', 'tot straks', 'tot ziens'], ['index.json'].concat(ixc.packs.map(p => p.file)).sort()],
      'c. la table ne garde que les chaînes du cours ; les paquets que l\'index ne nomme plus (l\'ancien u1, rest, un fichier resté là) sont ôtés');
    ok(oldU1 !== ixc.packs[0].file && !fs.existsSync(at(R1, 'audio', oldU1)), 'c. l\'ancien fichier de u1 n\'est plus là');

    /* d. un autre cachet (la voix a changé) : tout est refait, chacun à sa place ; un octet changé à la main : cette chaîne seule */
    const PINS3 = { [pins.ONNX]: { sha256: 'a'.repeat(64) }, [pins.CONFIG]: { sha256: 'c'.repeat(64) } };
    made = [];
    await R.run({ root: R1, workers: 1 }, fakeDeps({ strings: COURSE2, pins: PINS3 }));
    const rd = rows(R1), ixd = index(R1);
    same([made.length, ixd.packs.map(p => p.recordings.map(r => r[0])), rd.every(r => r.stamp === packs.stamp(r.text, forms.spoken(r.text), [], packs.fingerprint(PINS3))), rd.every(r => r.sha256 !== keep[r.text])],
      [7, ixc.packs.map(p => p.recordings.map(r => r[0])), true, true], 'd. une autre empreinte : les sept chaînes sont refaites, chacune à sa place, avec le nouveau cachet');
    const u2 = at(R1, 'audio', ixd.packs[1].file), u2b = fs.readFileSync(u2);
    u2b[ixd.packs[1].recordings[1][1] + 9] ^= 0xFF;
    fs.writeFileSync(u2, u2b);
    made = [];
    await R.run({ root: R1, workers: 1 }, fakeDeps({ strings: COURSE2, pins: PINS3 }));
    same(made, ['goeiedag Tom'], 'd. un octet changé à la main dans un paquet : la chaîne dont la tranche ne correspond plus à la table est refaite, et elle seule');

    /* e. --first, puis la suite */
    const R2 = at(TMP, 'r2');
    made = [];
    res = await R.run({ root: R2, workers: 1, first: 1 }, fakeDeps());
    const ixe = index(R2);
    same([made, res.lines[0], res.lines[4], report(R2).partial, report(R2).owed], [['hallo', 'tot ziens', 'Mag ik?', 'Woordenboek'],
      'pack u1: 3 strings, 3 owed, first 1 only, 1 made, written ' + ixe.packs[0].file + ' (' + ixe.packs[0].bytes + ' bytes, 1 recordings)',
      'report: 4 recorded, 0 held, 3 owed, ' + ixe.packs.reduce((n, p) => n + p.bytes, 0) + ' bytes; partial: u1, u2', ['u1', 'u2'], 3], 'e. --first 1 : la première chaîne due de chaque paquet, des paquets partiels, et le rapport le dit');
    const firstSha = rows(R2).find(r => r.text === 'hallo').sha256;
    made = [];
    res = await R.run({ root: R2, workers: 1 }, fakeDeps());
    same([made, index(R2).packs[0].recordings.map(r => r[0]), rows(R2).find(r => r.text === 'hallo').sha256 === firstSha, res.lines[0].replace(/written .*/, ''), report(R2).partial], [['dag', 'hoi / doei', 'goeiedag Tom'],
      ['hallo', 'dag', 'hoi / doei'], true, 'pack u1: 3 strings, 2 owed, 2 made, ', []], 'e. la suite ne fait que le reste, et garde la première chaîne telle quelle');

    /* f. --packs, et un nom inconnu */
    const R3 = at(TMP, 'r3');
    made = [];
    res = await R.run({ root: R3, workers: 3, packs: ['u2'] }, fakeDeps());
    same([made.sort(), index(R3).packs.map(p => p.unit), res.lines.length, report(R3).owed], [['goeiedag Tom', 'tot ziens'], ['u2'], 2, 5], 'f. --packs u2 : un seul paquet, plusieurs voies, une chaîne faite une fois chacune');
    made = [];
    res = await R.run({ root: at(TMP, 'r3b'), packs: ['u2', 'zz'] }, fakeDeps());
    same([res, made, fs.existsSync(at(TMP, 'r3b', 'audio'))], [{ code: 1, lines: ['refused: no pack named zz: a pack is a unit\'s id, scenarios or rest'] }, [], false], 'f. un nom de paquet inconnu : refusé avant tout, rien n\'est fait ni écrit');

    /* g. --minutes : on s'arrête avant la chaîne suivante, et la suite reprend les MP3 faits */
    const R4 = at(TMP, 'r4');
    made = []; clock = 0; ticks = 60000;
    const c0 = count;
    res = await R.run({ root: R4, workers: 1, minutes: 2 }, fakeDeps());
    same([res.code, made, res.lines, fs.readdirSync(at(R4, '.cache', 'audio-work')).length, fs.existsSync(at(R4, 'audio', 'u1.00000000.pack')), index(R4).packs],
      [0, ['hallo', 'dag'], ['pack u1: 3 strings, 3 owed, 2 made, not written: 1 still owed', 'report: 0 recorded, 0 held, 7 owed, 0 bytes; partial: none', 'stopped: --minutes 2 is spent; run it again to go on'], 2, false, []],
      'g. --minutes 2 : deux chaînes faites, le paquet n\'est pas écrit, les deux MP3 attendent, l\'arrêt est dit');
    made = []; ticks = 0;
    res = await R.run({ root: R4, workers: 1 }, fakeDeps());
    const pu1 = index(R4).packs[0];
    same([made.slice(0, 1), res.lines[0].replace(/written .*/, ''), slice(R4, index(R4), 'hallo').toString('latin1', 8), fs.readdirSync(at(R4, '.cache', 'audio-work'))],
      [['hoi / doei'], 'pack u1: 3 strings, 3 owed, 1 made, 2 resumed, ', 'hallo#' + (c0 + 1), []], 'g. la reprise : seul le reste est fait, les MP3 déjà faits entrent dans le paquet, le dossier de travail est vidé');

    /* h. un refus de la voix arrête la commande à sa ligne ; ce qui est fait reste */
    const R5 = at(TMP, 'r5');
    const LINE = 'the voice has no id for the phonemes "ʔ" of "goeiedag Tom": nothing recorded';
    made = [];
    res = await R.run({ root: R5, workers: 1 }, fakeDeps({ strings: COURSE.concat([S('tot straks', 'u2')]), make: async (text, out) => { if (text === 'goeiedag Tom') { made.push(text); throw new Error(LINE); } return fakeDeps().make(text, out); } }));
    same([res.code, made, res.lines.slice(-3), index(R5).packs.map(p => p.unit), fs.readdirSync(at(R5, '.cache', 'audio-work')).length], [1, ['hallo', 'dag', 'hoi / doei', 'tot ziens', 'goeiedag Tom'],
      ['pack u2: 3 strings, 3 owed, 1 made, not written: 2 still owed', 'report: 3 recorded, 0 held, 5 owed, ' + index(R5).packs[0].bytes + ' bytes; partial: none', 'refused: ' + LINE], ['u1'], 1],
    'h. un refus : la commande s\'arrête à sa ligne, code 1, le paquet fini est écrit, les suivants ne sont pas commencés, le MP3 déjà fait reste dans .cache/audio-work/');
    res = await R.run({ root: at(TMP, 'r6'), workers: 1 }, fakeDeps({ need: () => { throw new Error('ffmpeg is not on the PATH: install it (it is never vendored) and start a new shell'); } }));
    same([res, fs.existsSync(at(TMP, 'r6', 'audio')), fs.existsSync(at(TMP, 'r6', 'tools'))], [{ code: 1, lines: ['refused: ffmpeg is not on the PATH: install it (it is never vendored) and start a new shell'] }, false, false],
      'h. une machine à qui il manque quelque chose : une ligne, et rien n\'est écrit');
  ```
  Run: red, its first line `CRASH Error: Cannot find module '<repo>\tools\audio\lib\run'`. Create `tools/audio/lib/run.js`:
  ```js
  /* La commande de fabrication, sans processus ni voix : tout ce qui touche au son passe par `deps`, si bien que
     les tests la jouent avec des doubles. Elle fait ce qui est dû et rien d'autre : un enregistrement dont le
     cachet est celui de la table est gardé tel quel, les autres sont faits, et un paquet n'est écrit que quand
     tout ce qui lui est dû (dans la limite de --first) est fait. Les MP3 faits attendent dans
     .cache/audio-work/<cachet>.mp3 : un run arrêté reprend de là.

       run({ root, packs, minutes, first, workers }, deps) → { code, lines }
       deps = { strings, unitOrder, pins, need() → { ffmpeg }, make(text, out, lane) → Promise (écrit l'MP3 dans out),
                versions, now() }                                                                              */
  const fs = require('fs'), path = require('path');
  const P = require('./packs');
  const forms = require('./forms');
  const { mp3Header } = require('./voice');

  const MONO48 = b => { const h = mp3Header(b); return !!h && h.channels === 1 && h.kbps === 48; };
  const read = f => fs.existsSync(f) ? fs.readFileSync(f) : null;
  const put = (f, data) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.part', data); fs.renameSync(f + '.part', f); };

  async function run(opts, deps) {
    const lines = [], say = l => lines.push(l);
    const root = path.resolve(opts.root);
    const AUDIO = path.join(root, 'audio'), TOOL = path.join(root, 'tools', 'audio'), WORK = path.join(root, '.cache', 'audio-work');
    const work = st => path.join(WORK, st + '.mp3');
    try {
      const all = P.split(deps.strings, deps.unitOrder);
      const bad = (opts.packs || []).filter(n => !all.some(p => p.name === n));
      if (bad.length) return { code: 1, lines: ['refused: no pack named ' + bad.join(', ') + ': a pack is a unit\'s id, scenarios or rest'] };
      const formsText = forms.formsTsv(deps.strings.map(s => s.text));
      const found = deps.need();
      const stopAt = opts.minutes ? deps.now() + opts.minutes * 60000 : Infinity;
      const fp = P.fingerprint(deps.pins);
      const stampOf = new Map(deps.strings.map(s => [s.text, P.stamp(s.text, forms.spoken(s.text), [], fp)]));

      /* ce que les fichiers disent déjà */
      const old = read(path.join(AUDIO, 'index.json'));
      const oldRows = new Map(P.parseRecords((read(path.join(TOOL, 'records.tsv')) || '').toString()).map(r => [r.text, r]));
      const state = new Map();   // nom → { unit, file, length, sha256, recordings, rows }
      (old ? JSON.parse(old).packs : []).forEach(p => {
        const name = /^(.*)\.[0-9a-f]{8}\.pack$/.exec(p.file)[1];
        state.set(name, { unit: p.unit, file: p.file, length: p.bytes, sha256: p.sha256, recordings: p.recordings,
          rows: p.recordings.map(r => oldRows.get(r[0])).filter(r => r && r.pack === name) });
      });

      const commit = () => {
        const names = all.map(p => p.name).filter(n => state.has(n));
        const packs = names.map(n => state.get(n));
        const rows = [].concat(...packs.map(p => p.rows));
        put(path.join(AUDIO, 'index.json'), P.indexJson(packs));
        put(path.join(TOOL, 'records.tsv'), P.recordsTsv(rows));
        put(path.join(TOOL, 'spoken-forms.tsv'), formsText);
        put(path.join(TOOL, 'held.tsv'), 'text\treason\tdate\n');
        const fresh = new Set(rows.filter(r => stampOf.get(r.text) === r.stamp).map(r => r.text));
        const partial = all.filter(p => state.has(p.name) && p.strings.some(s => !fresh.has(s.text))).map(p => p.name);
        const count = (k) => rows.reduce((o, r) => { if (r[k]) o[r[k]] = (o[r[k]] || 0) + 1; return o; }, {});
        const report = { version: 1, strings: deps.strings.length, recorded: rows.length, held: 0, owed: deps.strings.filter(s => !fresh.has(s.text)).length,
          bytes: packs.reduce((n, p) => n + p.length, 0), states: count('state'), reasons: count('reason'), partial,
          versions: Object.assign({ node: process.version }, deps.versions, { ffmpeg: found.ffmpeg, voice: fp }) };
        put(path.join(TOOL, 'report.json'), JSON.stringify(report, null, 2) + '\n');
        const named = new Set(packs.map(p => p.file));
        (fs.existsSync(AUDIO) ? fs.readdirSync(AUDIO) : []).filter(f => /\.pack(\.part)?$/.test(f) && !named.has(f)).forEach(f => fs.unlinkSync(path.join(AUDIO, f)));
        return report;
      };

      let error = null, timeUp = false;
      for (const p of all) {
        if (error || timeUp || (opts.packs && opts.packs.indexOf(p.name) < 0)) continue;
        const cur = state.get(p.name);
        const bytes = cur && read(path.join(AUDIO, cur.file));
        const kept = new Map();   // texte → { mp3, stamp } : ce que le paquet tient et que la table confirme
        const rowOf = new Map(cur ? cur.rows.map(x => [x.text, x]) : []);
        if (bytes) cur.recordings.forEach(r => {
          const row = rowOf.get(r[0]), mp3 = bytes.subarray(r[1], r[1] + r[2]);
          if (row && P.sha256(mp3) === row.sha256) kept.set(r[0], { mp3, stamp: row.stamp });
        });
        const upToDate = s => kept.has(s.text) && kept.get(s.text).stamp === stampOf.get(s.text);
        const owed = p.strings.filter(s => !upToDate(s));
        const scoped = opts.first ? owed.slice(0, opts.first) : owed;
        const ready = s => { const b = read(work(stampOf.get(s.text))); return b && MONO48(b) ? b : null; };
        const todo = scoped.filter(s => !ready(s));
        const resumed = scoped.length - todo.length;

        let next = 0, made = 0;
        fs.mkdirSync(WORK, { recursive: true });
        const lane = async k => {
          while (!error) {
            if (deps.now() >= stopAt) { timeUp = true; return; }
            const s = todo[next++];
            if (!s) return;
            try { await deps.make(s.text, work(stampOf.get(s.text)), k); made++; } catch (e) { error = error || e; }
          }
        };
        await Promise.all(Array.from({ length: Math.max(1, Math.min(opts.workers || 4, todo.length)) }, (x, k) => lane(k)));

        const done = scoped.every(s => ready(s));
        const head = 'pack ' + p.name + ': ' + p.strings.length + ' strings, ' + owed.length + ' owed' + (scoped.length < owed.length ? ', first ' + scoped.length + ' only' : '') +
          ', ' + made + ' made' + (resumed ? ', ' + resumed + ' resumed' : '');
        const madeNow = new Map(scoped.filter(s => ready(s)).map(s => [s.text, ready(s)]));
        /* l'ordre : les places que le paquet avait (une chaîne refaite garde la sienne), puis les nouvelles, dans l'ordre du lister */
        const mine = new Set(p.strings.map(s => s.text));
        const slots = (cur ? cur.recordings.map(r => r[0]) : []).filter(t => mine.has(t));
        const taken = new Set(slots);
        const seq = slots.concat(p.strings.map(s => s.text).filter(t => !taken.has(t)));
        const items = seq.map(t => {
          if (madeNow.has(t)) return { text: t, mp3: madeNow.get(t), stamp: stampOf.get(t) };
          return kept.has(t) && kept.get(t).stamp === stampOf.get(t) ? { text: t, mp3: kept.get(t).mp3, stamp: kept.get(t).stamp } : null;
        }).filter(Boolean);
        if (!done) { say(head + ', not written: ' + (scoped.length - madeNow.size) + ' still owed'); continue; }
        if (cur && made === 0 && resumed === 0 && items.length === cur.recordings.length) { say(head + ', up to date'); continue; }
        if (!items.length) { say(head + ', nothing to write'); continue; }
        const pack = P.build(p.name, items);
        put(path.join(AUDIO, pack.file), pack.bytes);
        state.set(p.name, { unit: p.unit, file: pack.file, length: pack.length, sha256: pack.sha256, recordings: pack.recordings, rows: pack.rows });
        scoped.forEach(s => { const f = work(stampOf.get(s.text)); if (fs.existsSync(f)) fs.unlinkSync(f); });
        say(head + ', written ' + pack.file + ' (' + pack.length + ' bytes, ' + items.length + ' recordings)');
        commit();
      }
      const report = commit();
      say('report: ' + report.recorded + ' recorded, ' + report.held + ' held, ' + report.owed + ' owed, ' + report.bytes + ' bytes; partial: ' + (report.partial.length ? report.partial.join(', ') : 'none'));
      if (error) { say('refused: ' + error.message); return { code: 1, lines }; }
      if (timeUp) say('stopped: --minutes ' + opts.minutes + ' is spent; run it again to go on');
      return { code: 0, lines };
    } catch (e) {
      lines.push('refused: ' + e.message);
      return { code: 1, lines };
    }
  }

  module.exports = { run, MONO48 };
  ```
  Run: last line `<N0 + 39> contrôles, OUTIL AUDIO CONFORME` (121 today: 23 more).

- [ ] **Step 3: The processes, red then green.** Add section 14 before the same line:
  ```js
    /* ==================================================== 14. les processus : un par voie */
    const { openPool } = require(path.join(AUDIO, 'lib', 'pool'));
    const FAKE = path.join(TMP, 'fake-worker.js');
    fs.writeFileSync(FAKE, [
      "const fs = require('fs');",
      "process.on('message', m => {",
      "  if (m.text === 'stop') { setImmediate(() => { process.exitCode = 3; process.removeAllListeners('message'); process.disconnect(); }); return; }",
      "  if (m.text === 'boom') { process.send({ error: LINE }); return; }",
      "  fs.writeFileSync(m.out, process.argv[2] + '|' + m.text);",
      "  process.send({ spoken: m.text, ms: 1, edges: { lead: 0.05, trail: 0.05 } });",
      "});"
    ].join('\n').replace('LINE', JSON.stringify(LINE)) + '\n');
    const within = p => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('rien après 10 s')), 10000); p.then(x => { clearTimeout(t); res(x); }, e => { clearTimeout(t); rej(e); }); });
    const pool = openPool(TMP, 2, FAKE);
    const outs = ['a', 'b', 'c'].map(n => path.join(TMP, 'out-' + n));
    const got = await Promise.all([pool.make('a', outs[0], 0), pool.make('b', outs[1], 1)]);
    await pool.make('c', outs[2], 0);
    same([got.map(g => g.spoken), outs.map(o => fs.readFileSync(o, 'utf8'))], [['a', 'b'], [TMP + '|a', TMP + '|b', TMP + '|c']], 'pool : chaque voie écrit le fichier qu\'on lui donne, et reçoit le dépôt en argument');
    await rejects(() => within(pool.make('boom', outs[0], 1)), new RegExp('^' + LINE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'), 'pool : le refus d\'un processus revient tel quel, sur une ligne');
    await rejects(() => within(pool.make('stop', outs[0], 1)), /^a worker stopped \(exit code 3\)$/, 'pool : un processus qui s\'arrête rejette son travail');
    await rejects(() => pool.make('a', outs[0], 1), /^a worker stopped$/, 'pool : une voie arrêtée refuse la suite');
    same((await pool.make('a', outs[0], 0)).spoken, 'a', 'pool : l\'autre voie continue');
    pool.close();
  ```
  Run: red, its first line `CRASH Error: Cannot find module '<repo>\tools\audio\lib\pool'`. Create `tools/audio/lib/pool.js` and `tools/audio/worker.js`:
  ```js
  /* Des processus qui font les enregistrements : un par voie, chacun avec sa voix (openVoice) chargée une fois.
     Une voie n'a qu'un travail à la fois ; un processus qui s'arrête rejette son travail, et la commande s'arrête là.
       const pool = openPool(repo, n[, fichier])    fichier : le script d'un processus (celui de worker.js par défaut)
       await pool.make(text, out, lane)             le processus de la voie écrit l'MP3 dans `out`
       pool.close()                                                                                         */
  const path = require('path');
  const { fork } = require('child_process');

  function openPool(repo, n, file) {
    const workers = Array.from({ length: n }, () => {
      const c = fork(file || path.join(__dirname, '..', 'worker.js'), [path.resolve(repo)], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] });
      const w = { c, job: null, dead: false };
      const settle = (err, m) => { const j = w.job; w.job = null; if (j) (err ? j.reject(err) : j.resolve(m)); };
      c.on('message', m => settle(m.error ? new Error(m.error) : null, m));
      c.on('exit', code => { w.dead = true; settle(new Error('a worker stopped (exit code ' + code + ')')); });
      c.on('error', e => { w.dead = true; settle(e); });
      return w;
    });
    const make = (text, out, lane) => new Promise((resolve, reject) => {
      const w = workers[lane % workers.length];
      if (w.dead) return reject(new Error('a worker stopped'));
      w.job = { resolve, reject };
      w.c.send({ text, out });
    });
    return { make, close: () => workers.forEach(w => { if (!w.dead) w.c.kill(); }) };
  }

  module.exports = { openPool };
  ```
  ```js
  /* Un processus de fabrication, lancé par lib/pool.js : il ouvre la voix une fois (openVoice), puis fait chaque
     enregistrement demandé et l'écrit dans le fichier qu'on lui donne, sous un nom provisoire puis renommé, si bien
     qu'un fichier de .cache/audio-work/ est toujours entier. Un refus d'une ligne (voix, ffmpeg, phonème) revient tel quel. */
  const fs = require('fs');
  const v = require('./lib/voice');

  const opened = v.openVoice(process.argv[2]);
  opened.catch(() => {});   /* l'erreur est rendue au premier travail, pas perdue ici */

  process.on('message', async m => {
    try {
      const voice = await opened;
      const r = await v.makeOne(m.text, voice.deps);
      fs.writeFileSync(m.out + '.part', r.mp3);
      fs.renameSync(m.out + '.part', m.out);
      process.send({ spoken: r.spoken, ms: r.ms, edges: r.edges });
    } catch (e) { process.send({ error: e.message }); }
  });
  ```
  Run: last line `<N0 + 44> contrôles, OUTIL AUDIO CONFORME` (126 today: 5 more).

- [ ] **Step 4: The command line, red then green.** Add section 15 before the same line:
  ```js
    /* ==================================================== 15. make.js, comme une machine neuve le lance */
    same(['--first 0', '--bogus 1', '--packs', '--workers x', '--minutes 1.5'].map(a => run(COPY, 'make.js', [path.join(TMP, 'r7')].concat(a.split(' ')))), Array(5).fill({ code: 1, lines: ['usage: node tools/audio/make.js [<repo>] [--packs a,b] [--minutes n] [--first n] [--workers n]'] }),
      'make.js : un drapeau inconnu, sans valeur ou d\'une valeur qui n\'est pas un entier positif : l\'usage, code 1');
    same(run(COPY, 'make.js', [path.join(TMP, 'r7'), '--packs', 'overleven', '--first', '5']), { code: 1, lines: ['refused: tools/audio/node_modules lacks onnxruntime-web: run npm ci --ignore-scripts in tools/audio'] }, 'make.js, sur une machine sans paquet, refuse d\'une ligne');
    ok(!fs.existsSync(path.join(TMP, 'r7')), 'et n\'écrit rien');
  ```
  Run: red, two lines `FAIL: make.js : un drapeau inconnu, …` and `FAIL: make.js, sur une machine sans paquet, refuse d'une ligne …`, last line `<N0 + 47> contrôles, 2 ÉCHEC(S)` (`129 contrôles, 2 ÉCHEC(S)` today). Create `tools/audio/make.js`:
  ```js
  /* Faire les enregistrements dus, et les ranger en paquets (D85).
       node tools/audio/make.js [<dépôt>] [--packs a,b] [--minutes n] [--first n] [--workers n]
     Sans --packs, tous les paquets ; --minutes arrête avant la chaîne suivante quand le temps est passé ; --first n ne
     fait que les n premières chaînes dues de chaque paquet ; --workers (4 par défaut) est le nombre de processus.
     Une machine sans paquet, sans la voix dans .cache/ ou sans ffmpeg est refusée d'une ligne qui dit quoi faire ; un
     refus de la voix arrête la commande à cette ligne, code de sortie 1, ce qui est fait reste dans .cache/audio-work/.
     Le code de sortie est posé, jamais process.exit (#195). */
  const fs = require('fs'), path = require('path');
  const v = require('./lib/voice');
  const { run } = require('./lib/run');
  const { openPool } = require('./lib/pool');
  const { PINS } = require('./lib/pins');

  const USAGE = 'usage: node tools/audio/make.js [<repo>] [--packs a,b] [--minutes n] [--first n] [--workers n]';
  const FLAGS = { '--packs': 'packs', '--minutes': 'minutes', '--first': 'first', '--workers': 'workers' };

  function parse(args) {
    const o = { root: '.' };
    let i = 0;
    if (args.length && args[0].slice(0, 2) !== '--') o.root = args[i++];
    for (; i < args.length; i += 2) {
      const k = FLAGS[args[i]], val = args[i + 1];
      if (!k || val === undefined) return null;
      if (k === 'packs') o.packs = val.split(',').filter(Boolean);
      else if (/^[1-9][0-9]*$/.test(val)) o[k] = Number(val);
      else return null;
    }
    return o.packs && !o.packs.length ? null : o;
  }

  async function main(args) {
    const o = parse(args);
    if (!o) { console.log(USAGE); return 1; }
    let found;
    try { found = v.need(o.root); } catch (e) { console.log('refused: ' + e.message); return 1; }
    const spoken = require('./lib/spoken');
    const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
    let pool = null;
    const res = await run(o, {
      strings: spoken.strings(o.root), unitOrder: spoken.page(o.root).content.units.map(u => u.id), pins: PINS,
      need: () => found, now: Date.now,
      make: (text, out, lane) => (pool = pool || openPool(o.root, o.workers || 4)).make(text, out, lane),
      versions: { 'onnxruntime-web': pkg.dependencies['onnxruntime-web'], 'espeak-ng': pkg.dependencies['espeak-ng'] }
    });
    if (pool) pool.close();
    res.lines.forEach(l => console.log(l));
    return res.code;
  }

  main(process.argv.slice(2)).then(code => { process.exitCode = code; }, e => { console.log('fail - : ' + (e && e.stack || e)); process.exitCode = 1; });
  ```
  Run: last line `<N0 + 47> contrôles, OUTIL AUDIO CONFORME` (129 today: 3 more), with `tools/audio/node_modules` installed or not: the copy of the tool that section 15 plays has none.

- [ ] **Step 5: Mutations, each red, each undone.** For each row: `cp <file> <WS>/tmp/<name>.keep`, edit the file as the row says, run `node test/tools/audio.js .`, check the first `FAIL:` line starts as quoted and the count of `FAIL:` lines, then `cp <WS>/tmp/<name>.keep <file>` and `cmp <WS>/tmp/<name>.keep <file>` prints nothing. The suite ends green again after the last.

  | File | Replace | With | First `FAIL:` starts | Lines |
  |---|---|---|---|---|
  | `lib/packs.js` | `entry.sites.some(` | `entry.sites.every(` | `le paquet : l'unité` | 3 |
  | `lib/packs.js` | `JSON.stringify([text, spoken, corrections, fp])` | `JSON.stringify([text, spoken, corrections])` | `cachet : sha256(JSON` | 3 |
  | `lib/run.js` | `(fs.existsSync(AUDIO) ? fs.readdirSync(AUDIO) : []).filter(` | `([]).filter(` | `c. la table ne garde` | 2 |
  | `lib/run.js` | `const scoped = opts.first ? owed.slice(0, opts.first) : owed;` | `const scoped = owed;` | `e. --first 1` | 2 |
  | `lib/run.js` | `while (!error) {` | `while (true) {` | `h. un refus` | 1 |
  | `lib/run.js` | `if (row && P.sha256(mp3) === row.sha256)` | `if (row)` | `d. un octet changé à la main` | 1 |
  | `lib/run.js` | `if (!done) {` | `if (false) {` | `g. --minutes 2` | 3 |
  | `lib/pool.js` | `w.dead = true; settle(new Error('a worker stopped (exit code ' + code + ')'))` | `w.dead = true` | `pool : un processus qui s'arrête rejette son travail : rien après 10 s` | 1 |

- [ ] **Step 6: The real voice, on 153 strings.** Needs `tools/audio/node_modules` (`npm ci --ignore-scripts`) and `.cache/voice/` (`node tools/audio/fetch.js . --from <pins>/hf-nathalie`), as task 2 leaves them (its Steps 2 and 5; both git-ignored, in the run's worktree), and a tree with no `audio/` yet. Three commands, each in the foreground, each well inside ten minutes:
  1. `node tools/audio/make.js . --packs overleven,ikengij,tijd,scenarios,rest --first 5`: five lines `pack <name>: <S> strings, <S> owed, first 5 only, 5 made, written <name>.<8 hex>.pack (<bytes> bytes, 5 recordings)` with `<S>` 53, 51, 67, 183 and 157 in that order, then `report: 25 recorded, 0 held, 3817 owed, <the five bytes added> bytes; partial: overleven, ikengij, tijd, scenarios, rest`. Exit code 0. (The pools load the voice once each. On the copy, on the performance threads: 6 s; before this writing's processes were pinned to them, beside other work: 51 s and 73 s.)
  2. `node tools/audio/make.js . --packs overleven,rest --first 80`: `pack overleven: 53 strings, 48 owed, 48 made, written overleven.<8 hex>.pack (<bytes> bytes, 53 recordings)`, `pack rest: 157 strings, 152 owed, first 80 only, 80 made, written rest.<8 hex>.pack (<bytes> bytes, 85 recordings)`, `report: 153 recorded, 0 held, 3689 owed, <bytes> bytes; partial: ikengij, tijd, scenarios, rest`. The five first recordings of each pack keep their bytes: that is the stamp rule, and the next command shows it. (On the copy, on the performance threads: 21 s; before this writing's processes were pinned to them, beside other work: 162 s and 218 s.)
  3. `node tools/audio/make.js . --packs overleven`: `pack overleven: 53 strings, 0 owed, 0 made, up to date` and `report: 153 recorded, …` with the same `<bytes>`; `audio/` is unchanged.

  Then judge the bytes, never the sound (D78). Save the script below as `<WS>/tmp/t3-bytes.js` and run `node <WS>/tmp/t3-bytes.js` from the repository's root: it prints `153 recordings, 0 bad` and, for `Ik heet Tom.` (a string with a name) and `ik ben / ik heb` (a string with a slash), a line ending `| fff3 | <seconds> s | 48 | 1`, seconds above 0.
  ```js
  const fs = require('fs'), path = require('path'), v = require(path.resolve('tools', 'audio', 'lib', 'voice'));
  const ix = JSON.parse(fs.readFileSync('audio/index.json', 'utf8'));
  let n = 0, bad = 0;
  ix.packs.forEach(p => { const b = fs.readFileSync(path.join('audio', p.file)); p.recordings.forEach(r => {
    const m = b.subarray(r[1], r[1] + r[2]), h = v.mp3Header(m); n++;
    if (!h || h.channels !== 1 || h.kbps !== 48 || m[0] !== 0xFF || m.toString('latin1', 0, 3) === 'ID3') bad++;
    if (r[0] === 'Ik heet Tom.' || r[0] === 'ik ben / ik heb') { const i = v.inspect(m); console.log(r[0] + ' | ' + m.subarray(0, 2).toString('hex') + ' | ' + i.seconds.toFixed(2) + ' s | ' + i.header.kbps + ' | ' + i.header.channels); }
  }); });
  console.log(n + ' recordings, ' + bad + ' bad');
  ```
  Also: `.cache/audio-work/` is empty (`ls .cache/audio-work` prints nothing), `tools/audio/spoken-forms.tsv` has 12 lines (`wc -l`), `tools/audio/held.tsv` is `text	reason	date`, and `node -e "const r=require('./tools/audio/report.json'),i=require('./audio/index.json');console.log(r.bytes===i.packs.reduce((n,p)=>n+p.bytes,0))"` prints `true`. Finally move the outputs aside, for task 4 makes them again: `mkdir -p <WS>/tmp/t3-made/tools && mv audio <WS>/tmp/t3-made/ && mv tools/audio/records.tsv tools/audio/spoken-forms.tsv tools/audio/held.tsv tools/audio/report.json <WS>/tmp/t3-made/tools/`, and `git status --short` lists only this task's six files.

- [ ] **Step 7: The suite with nothing, and the suites that read what changed.** Foreground, one at a time:
  - `mv .cache .cache.off`, `mv tools/audio/node_modules <WS>/tmp/audio-nm-off` (out of the tree: the suite's own copy of `tools/audio` would take a folder left inside it), `node test/tools/audio.js .` (last line `<N0 + 47> contrôles, OUTIL AUDIO CONFORME`), then `if [ -d .cache ]; then mv .cache <WS>/tmp/cache-made-$(date +%s); fi`, `mv .cache.off .cache`, `mv <WS>/tmp/audio-nm-off tools/audio/node_modules`. Skip the moves of a folder that is not there.
  - `grep -n "process\.exit(" tools/audio/make.js tools/audio/worker.js tools/audio/lib/packs.js tools/audio/lib/run.js tools/audio/lib/pool.js test/tools/audio.js` prints nothing.
  - `node test/tools/sources.js .`: `39 contrôles, SOURCES CONFORMES`.

- [ ] **Step 8: Commit.** `git status --short` lists, in any order, exactly ` M test/tools/audio.js`, `?? tools/audio/lib/packs.js`, `?? tools/audio/lib/pool.js`, `?? tools/audio/lib/run.js`, `?? tools/audio/make.js` and `?? tools/audio/worker.js`: no `.onnx`, no `.wav`, no `.pack`, nothing under `.cache`, `node_modules` or `audio/`. Then `git add tools/audio/make.js tools/audio/worker.js tools/audio/lib/packs.js tools/audio/lib/run.js tools/audio/lib/pool.js test/tools/audio.js` and
  `git commit -m "feat(audio): the recordings tool packs what it makes: the pack rule, audio/index.json, the records table, stamps, spoken-forms.tsv, and a run command resumable and limited by pack, time and count (#206)"`.

Done when: `node test/tools/audio.js .` ends `<N0 + 47> contrôles, OUTIL AUDIO CONFORME` (129 today) with `.cache` and `tools/audio/node_modules` present and aside; the suite pins 3,502 / 183 / 157, the five packs' 53, 51, 67, 183 and 157 (511, 18 with a token) and the 11 spoken forms; the command writes `tools/audio/spoken-forms.tsv` from task 2's `forms.formsTsv` over all the lister's strings (the suite pins its text; Step 6 counts 12 lines, the header and the 11 forms); a second run owes nothing and changes no file, a changed text remakes only itself, a stopped run resumes from `.cache/audio-work/`, `--first`, `--minutes`, `--packs` and a refusal behave as Step 2 pins; the eight mutations fail the suite and are undone; Step 6's three commands print the lines above on the real voice and its bytes check prints `153 recordings, 0 bad`; `sources.js` ends `39 contrôles, SOURCES CONFORMES`.

### Task 4: The first recordings, committed; .gitattributes; the files' suite; the voice's credit and its card

Class: mechanical
Ticket: #206
Promises: none.

Why: D83, D84, D85, D90 and D95. This task runs the tool of tasks 1 to 3 once and commits what it made, so that the page has recordings to play. The five packs `overleven`, `ikengij`, `tijd`, `scenarios` and `rest` hold 511 strings of the 3,842 the course speaks: units 1 to 3, the conversations and Luisteren clips, and the reference pages. Every recording is `unchecked` and no string is held (D84's checks are 6b's). `test/recordings.js` checks the committed files with no sound tool, package, `.cache` or network, and pins the counts and the size; the commit also carries the voice's credit (a section of `ATTRIBUTION.md`) and its card, so that the public repository never holds a recording without them (D95), and `.gitattributes`, whose binary rule must exist before the first pack does (C11). It leaves: the committed files in the formats task 3 gives; `test/recordings.js`, whose constants (`RECORDED`, `UNCHECKED`, `HELD`, `OWED`, `FORMS`, `BYTES`, `COURSE`, `PACKS`, `CARD`, `CREDIT`) are the one place in the plan where a count of committed recordings is written (tasks 5 to 9, 11 and 12 read `audio/index.json` at run time), and whose `main()` is where task 8 adds its flag and `dist/audio/` sections, after the call `credit();`; and the card.

Files:
- Create: `test/recordings.js`; `docs/attribution/piper-nl_BE-nathalie-medium.MODEL_CARD` (by `cp`); and, written by the tool in Step 4 and never by hand, `audio/index.json`, the five packs `audio/<name>.<first 8 hex of its sha256>.pack`, `tools/audio/records.tsv`, `tools/audio/spoken-forms.tsv`, `tools/audio/held.tsv`, `tools/audio/report.json`.
- Modify: `.gitattributes` (appended: its last line stays `docs/agents/plan-runs/*.md text eol=lf` until Step 2); `ATTRIBUTION.md` (one section appended after « Les textes de *Lezen* »); `test/run-all.sh` (one line after `node test/spoken.js   "$ROOT"`).
- Test: `test/recordings.js` (26 checks).
- Not committed, git-ignored: `.cache/voice/` (the three pinned files) and `.cache/audio-work/` (made MP3s, emptied by the tool). `index.html` and `artifact.html` do not change: no step runs `sh build.sh`.

Interfaces:
- Consumes: `spoken.strings(root)` and `spoken.page(root).content.units` (task 1); `forms.spoken`, `forms.formsTsv`, `voice.mp3Header`, `pins.PINS`, `pins.CARD` (task 2); `packs.VOICE`, `packOf`, `split`, `fingerprint`, `stamp`, `parseRecords` (task 3); `node tools/audio/make.js . --packs <names> [--minutes n] [--first n]`, which prints `pack <name>: <S> strings, <O> owed[, first <n> only], <M> made[, <R> resumed], ` then `up to date`, `written <file> (<bytes> bytes, <n> recordings)` or `not written: <k> still owed`, then `report: <recorded> recorded, <held> held, <owed> owed, <bytes> bytes; partial: <names, or none>`, then `stopped: --minutes <n> is spent; run it again to go on` or `refused: <line>`; `node tools/audio/fetch.js . --from "<pins>/hf-nathalie"` (task 2).
- Produces: `audio/index.json` (`{version:1, voice, packs:[{file, unit, bytes, sha256, recordings:[[text, offset, length]…]}]}`, one line, units first, then `scenarios`, then `rest`), the five packs, `tools/audio/records.tsv` (`text pack sha256 bytes state reason heard stamp`), `spoken-forms.tsv` (11 lines under its header), `held.tsv` (header only), `report.json` (`version, strings, recorded, held, owed, bytes, states, reasons, partial, versions`), the card, the section of `ATTRIBUTION.md`, the four lines of `.gitattributes`.

Notes:
- **How the replay makes them, in one line:** the replay runs Step 4 once as `node tools/audio/make.js . --packs overleven,ikengij,tijd,scenarios,rest --first 5` (the first five strings of each pack, 25 recordings, one command; a second `--first 5` adds five more to each pack), and reads every figure below by its rule; the run makes all 511 strings.
- **Every figure the making sets is a rule.** `RECORDED` and `UNCHECKED` are `report.json`'s `recorded` and `states.unchecked` (511 in the run); `HELD` is its `held` (0); `OWED` is 3,842 − `RECORDED` − `HELD` (3,331 in the run); `BYTES` is its `bytes`, which the making alone knows, since the voice is not deterministic (5,226,036 on the copy for the 511); `partial` is none in the run and the five packs after `--first 5`. The committed suite carries the run's 511, 511, 0 and 3,331 and a `BYTES` set in Step 6; the replay sets `RECORDED`, `UNCHECKED` and `OWED` to its own by the same rules. File names, sha256 and byte counts of the packs are the making's own: no step quotes one, and no check compares two makings.
- **What the replay therefore did not prove:** the 511 as one making, a pack that holds all its strings, a `partial` that is empty, and a stop and a take-up on a desktop slower than the copy's. Step 4 proves them in the run; the suite is written to pass on both, since it never assumes a pack is whole (it computes `partial` from the lister and compares it with `report.json`).
- **The making is one foreground command with `--minutes 7`.** The 511 took 94 s in one command on the performance threads with four processes (another making, stopped on purpose by `--minutes 1` after 61 s, had written four packs and four of the 157 recordings of `rest`, and the same line again took up those four and wrote that pack in 27 s); the run's implementer may get slower processors than the copy's (before this writing's processes were pinned to the processor's performance threads, the 153 recordings of task 3's Step 6 took 213 s and 291 s beside other work, where they took 27 s to 33 s after), so the command may stop at seven minutes. A stopped run exits with code 0: read its `stopped:` line, not its exit code. `report.json` then counts the pack `rest`, not yet written, in `owed` and does not list it in `partial` (that lists written packs that hold fewer than all their strings). Nothing is left that a second run does not take up: `.cache/audio-work/` is empty at the end.
- **The credit is exact copy** (D95). The card reaches `docs/attribution/` with `cp` from `.cache/voice/MODEL_CARD`: never retyped, never opened in an editor. The section of Step 3 is written as given, between the `~~~` lines, and nothing else is added to `ATTRIBUTION.md`; its sha256 is checked in the step. If a sentence looks wrong, return it; do not change it. The suite pins the card against `pins.PINS['voice/MODEL_CARD']` and the credit line word for word; the section says nothing about how the voice sounds (D78). The last sentence of the section points to `tools/audio/README.md`, which task 10 creates; it is dangling until then, on purpose.
- **Nobody listens (D78).** The suite checks, on bytes, that every recording starts with an MPEG frame and never `ID3`, in mono at 48 kbit/s; Step 5 adds the decoded duration through `ffmpeg`. Silence at each end (0.05 s) is task 2's check before encoding (C30), and no step pins a figure on a decoded recording.
- **Suites that read what this task changes (G35).** `test/smoke.js` reads the new suite as text (its block « suites » reads every `.js` file directly under `test/` and `test/tools/`): you do not run it, since it can take more than the ten minutes of a foreground command (on this desktop, 944 s in one measurement and 381 s in another), and it is the first test file of `test/run-all.sh`, so a fault in it stops the verifier's suite early. What it asks of `test/recordings.js`, in its own words: no click built by hand (« builds a click by hand; use B.tap »), no second fake Supabase, no `.due =` from a bare epoch, no `.setTimeout =`, no `.getElementById =`, no tag-stripper, no `runInContext` and its kin, none of the old gloss names (`wordsFr`, `wordsPhFr`, `add-en`, `v.note`), no `lang.apply(true)` or `lang.apply(false)`, no copy of the course by hand and no tree walker of its own; `test/recordings.js` builds no page. The files under `audio/` and `tools/audio/` are not in `SRC` or `dist/`, so its « syntax » check does not read them. `test/tools/fanout.js` copies `tools/` (the three tables and `report.json` ride along) and `docs/attribution` (the card): it reads none of them, and its count stays 1,082 on the copy (162 s on the performance threads); this task adds no check to it, so the suite's run is its check and you do not run it. `test/hooks.js` reads the last line of `test/run-all.sh` and the `*.sh` rule of `.gitattributes`, both kept: Step 8 runs it, and `test/content.js`, which reads `docs/attribution/` by file name.
- **`<pins>`** is the folder the header's « External data » names: the plan-writing worktree's git-ignored copy of the voice, `"$USERPROFILE/Desktop/Projects/Vlaams/.claude/worktrees/phase-6a-plan/.superpowers/sdd/plan-6a/pins"` in a shell. `<pins>/hf-nathalie` holds the voice's two files and its card, which the tool checks by sha256 against its pins all the same. Without that folder, leave `--from <pins>/hf-nathalie` out: the tool downloads the pinned addresses and checks them the same way.
- **The proof.** Three copies of the base `c25b166`, each with `git am -3` of the patches in plan order, `.cache` made only by the voice steps, `tools/audio/node_modules` from `npm ci --ignore-scripts`: `t4-main` (tasks 1 to 3, then this commit: the making, the bytes, the mutations, `hooks.js`, `content.js`), `t4-replay` (the replay line of the first bullet: 7 s) and `t4-final` (the four patches, `task-4.patch` 6,637,351 bytes with the five packs, no `.cache`, no packages: `test/recordings.js` `26 contrôles, ENREGISTREMENTS CONFORMES`); then the self-review's round, on `fix-4-sr-a` (the base, tasks 1 to 3, the old patch, then English comments in `.gitattributes` and a new commit): the new `task-4.patch` is 6,637,276 bytes, sha256 `c37c09b3…`, and differs from the old only in those four comment lines (the packs, the tables and every other file are the old patch's, byte for byte); `test/recordings.js` 26 checks and `hooks.js` `ALL CHECKS PASSED` on it; the two added rows of Step 7 were played there. The 511 took 94 s in one command; `fanout.js` `1082 contrôles, KIT CONFORME` in 162 s; every figure of the steps was printed by a copy. The figures of the packs, of the stopped run and of the other suites are in the writer's notes.

- [ ] **Step 1: The suite, red.** The tree is as task 3 left it: no `audio/`, no card, no section. Create `test/recordings.js` with this content (comments French, messages French, as its neighbours):

```js
/* Les enregistrements versionnés (audio/, tools/audio/*.tsv, report.json) et le crédit de la voix (D95).

   Ce que cette suite voit, sans outil de son, sans paquet, sans .cache/ et sans réseau (D90) : que chaque chaîne du
   lister est enregistrée, tenue ou due, et que rien d'autre n'est enregistré ; que chaque paquet, chaque tranche et
   chaque ligne de la table sont ceux que index.json et records.tsv disent, à l'octet près ; que chaque
   enregistrement commence par une trame MPEG (jamais ID3), en mono à 48 kbit/s ; que les cachets sont ceux du texte,
   de la forme parlée et de la voix d'aujourd'hui ; et que la fiche de la voix et le crédit de ATTRIBUTION.md sont là.
   Elle ne suppose jamais qu'un paquet est entier : une fabrication limitée par --first la passe comme les 511.
   Elle lit les clés de report.json, jamais le fichier entier (versions.node change d'une machine à l'autre).
   Ce qu'elle ne voit pas : comment un enregistrement sonne (personne n'écoute, D78), ni sa durée décodée, que
   l'étape de fabrication contrôle avec ffmpeg. Deux fabrications ne se comparent jamais : la voix n'est pas
   déterministe.
     node test/recordings.js . */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.resolve(process.argv[2] || '.');
const AUDIO = path.join(ROOT, 'tools', 'audio', 'lib');
const pins = require(path.join(AUDIO, 'pins'));
const forms = require(path.join(AUDIO, 'forms'));
const packs = require(path.join(AUDIO, 'packs'));
const spoken = require(path.join(AUDIO, 'spoken'));
const { mp3Header } = require(path.join(AUDIO, 'voice'));

/* Les chiffres que la fabrication fixe : le seul endroit où le nombre d'enregistrements versionnés est écrit. Les
   autres tâches lisent audio/index.json. BYTES est le `bytes` de report.json, que l'étape de fabrication écrit ici ;
   OWED = 3 842 − RECORDED − HELD ; la fabrication de 6b ramène OWED à 0. */
const RECORDED = 511, UNCHECKED = 511, HELD = 0, OWED = 3331, FORMS = 11;
const BYTES = 0;
const COURSE = 3842;
const PACKS = ['overleven', 'ikengij', 'tijd', 'scenarios', 'rest'];
const CARD = 'docs/attribution/piper-nl_BE-nathalie-medium.MODEL_CARD';
const CREDIT = 'Voice: Piper nl_BE-nathalie-medium; base model trained on Hi-Fi TTS (NVIDIA, CC BY 4.0, https://www.openslr.org/109/), reader Cori Samuel (LibriVox)';

let fails = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { console.log('  FAIL: ' + m); fails++; } };
const same = (got, want, m) => ok(JSON.stringify(got) === JSON.stringify(want), m + ' : ' + JSON.stringify(got) + ', attendu ' + JSON.stringify(want));
const none = (list, m) => ok(list.length === 0, m + ' : ' + list.length + ' en défaut, par exemple ' + JSON.stringify(list.slice(0, 3)));
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const read = rel => { const f = path.join(ROOT, rel); return fs.existsSync(f) ? fs.readFileSync(f) : null; };

function files(indexBytes) {
  console.log('LES FICHIERS');
  const course = spoken.strings(ROOT), order = spoken.page(ROOT).content.units.map(u => u.id);
  const byText = new Map(course.map(s => [s.text, s]));
  const split = packs.split(course, order), fp = packs.fingerprint(pins.PINS);
  const indexText = indexBytes.toString('utf8');
  const ix = JSON.parse(indexText);
  same([ix.version, ix.voice, course.length], [1, packs.VOICE, COURSE], 'index.json : version, voix, et le cours compte ses chaînes');
  ok(!/\r/.test(indexText) && indexText.indexOf('\n') === indexText.length - 1, 'index.json tient sur une ligne, LF');
  same(ix.packs.map(p => p.file.replace(/\.[0-9a-f]{8}\.pack$/, '')), PACKS, 'les paquets, dans l\'ordre : les unités, scenarios, rest');

  const sliceFaults = [], packFaults = [], rowFaults = [], order2 = [], recorded = new Map(), partial = [];
  const rows = packs.parseRecords((read('tools/audio/records.tsv') || Buffer.alloc(0)).toString('utf8'));
  const rowOf = new Map(rows.map(r => [r.text, r]));
  ix.packs.forEach(p => {
    const m = /^(.*)\.([0-9a-f]{8})\.pack$/.exec(p.file), name = m ? m[1] : p.file, whole = split.find(s => s.name === name);
    const bytes = read('audio/' + p.file);
    if (!m || m[2] !== p.sha256.slice(0, 8)) packFaults.push(p.file + ' : le nom ne porte pas les 8 premiers caractères du sha256');
    if (!whole || p.unit !== whole.unit) packFaults.push(p.file + ' : unit ' + JSON.stringify(p.unit));
    if (!bytes) { packFaults.push(p.file + ' : le fichier manque'); return; }
    if (bytes.length !== p.bytes || sha(bytes) !== p.sha256) packFaults.push(p.file + ' : longueur ou sha256 différent de index.json');
    let at = 0;
    p.recordings.forEach(r => {
      const text = r[0], mp3 = bytes.subarray(r[1], r[1] + r[2]), row = rowOf.get(text), s = byText.get(text), h = mp3Header(mp3);
      if (r[1] !== at || r[2] <= 0) sliceFaults.push(JSON.stringify(text) + ' : tranche hors de la suite des octets');
      at = r[1] + r[2];
      if (recorded.has(text)) sliceFaults.push(JSON.stringify(text) + ' : enregistré deux fois');
      recorded.set(text, name);
      order2.push(name + '\t' + text);
      if (!s) { sliceFaults.push(JSON.stringify(text) + ' : n\'est pas une chaîne du lister'); return; }
      if (packs.packOf(s) !== name) sliceFaults.push(JSON.stringify(text) + ' : dans le paquet ' + name + ', son paquet est ' + packs.packOf(s));
      if (!h || h.channels !== 1 || h.kbps !== 48 || mp3[0] !== 0xFF || mp3.toString('latin1', 0, 3) === 'ID3') sliceFaults.push(JSON.stringify(text) + ' : ni trame MPEG, ni mono, ni 48 kbit/s');
      if (!row) { rowFaults.push(JSON.stringify(text) + ' : pas de ligne dans records.tsv'); return; }
      if (row.pack !== name || row.sha256 !== sha(mp3) || row.bytes !== r[2]) rowFaults.push(JSON.stringify(text) + ' : la ligne ne dit pas la tranche');
      if (row.state !== 'unchecked' || row.reason !== '' || row.heard !== '') rowFaults.push(JSON.stringify(text) + ' : état ' + row.state);
      if (row.stamp !== packs.stamp(text, forms.spoken(text), [], fp)) rowFaults.push(JSON.stringify(text) + ' : cachet périmé');
    });
    if (at !== p.bytes) packFaults.push(p.file + ' : les tranches n\'arrivent pas au bout du paquet');
    if (whole && p.recordings.length < whole.strings.length) partial.push(name);
  });
  none(packFaults, 'chaque paquet : son nom, son unité, sa longueur et son sha256');
  none(sliceFaults, 'chaque tranche : à la suite, une chaîne du lister dans son paquet, une trame MPEG mono à 48 kbit/s, jamais ID3');
  none(rowFaults, 'chaque enregistrement : sa ligne de records.tsv (sha256, octets, unchecked) et un cachet d\'aujourd\'hui');
  same(rows.map(r => r.pack + '\t' + r.text), order2, 'records.tsv : une ligne par enregistrement, dans l\'ordre des paquets');
  same(fs.readdirSync(path.join(ROOT, 'audio')).sort(), ['index.json'].concat(ix.packs.map(p => p.file)).sort(), 'audio/ : index.json et les paquets qu\'il nomme, rien d\'autre');

  const held = (read('tools/audio/held.tsv') || Buffer.alloc(0)).toString('utf8').split('\n').filter(Boolean);
  same(held[0], 'text\treason\tdate', 'held.tsv : son en-tête');
  const heldTexts = held.slice(1).map(l => l.split('\t')[0]);
  const owed = course.filter(s => !recorded.has(s.text) && heldTexts.indexOf(s.text) < 0);
  same([recorded.size, rows.length, heldTexts.length, owed.length], [RECORDED, RECORDED, HELD, OWED], 'enregistrées, lignes de la table, tenues, dues');
  same(recorded.size + heldTexts.length + owed.length, COURSE, 'chaque chaîne du lister est enregistrée, tenue ou due');
  same(rows.filter(r => r.state === 'unchecked').length, UNCHECKED, 'toutes les lignes sont unchecked');
  const total = ix.packs.reduce((n, p) => n + p.bytes, 0);
  ok(BYTES > 0 && total === BYTES, 'la taille des paquets : ' + total + ' octets, attendu BYTES = ' + BYTES);

  const formsFile = (read('tools/audio/spoken-forms.tsv') || Buffer.alloc(0)).toString('utf8');
  same(formsFile, forms.formsTsv(course.map(s => s.text)), 'spoken-forms.tsv : celui du lister, à l\'octet près');
  same(formsFile.split('\n').length - 2, FORMS, 'et il compte ses ' + FORMS + ' formes parlées');

  const r = JSON.parse((read('tools/audio/report.json') || Buffer.from('{}')).toString('utf8'));
  same([r.version, r.strings, r.recorded, r.held, r.owed, r.bytes], [1, COURSE, RECORDED, HELD, OWED, BYTES], 'report.json : version, chaînes, enregistrées, tenues, dues, octets');
  same([r.states, r.reasons, r.partial, r.versions && r.versions.voice], [{ unchecked: UNCHECKED }, {}, partial, fp], 'report.json : états, raisons, paquets partiels, empreinte de la voix');
}

function credit() {
  console.log('LE CRÉDIT DE LA VOIX');
  const card = read(CARD), pin = pins.PINS[pins.CARD];
  ok(!!card, 'la fiche de la voix manque : ' + CARD);
  if (card) same([card.length, sha(card), card.indexOf(13)], [pin.bytes, pin.sha256, -1], 'la fiche : longueur et sha256 de l\'épingle voice/MODEL_CARD, sans CR');
  const attr = (read('ATTRIBUTION.md') || Buffer.alloc(0)).toString('utf8').split(/\r?\n/);
  ok(attr.indexOf('> ' + CREDIT) >= 0, 'ATTRIBUTION.md ne porte pas, sur une ligne, le crédit : ' + CREDIT);
  ok(attr.some(l => l.indexOf(CARD) >= 0), 'ATTRIBUTION.md ne nomme pas la fiche ' + CARD);
  const gattr = (read('.gitattributes') || Buffer.alloc(0)).toString('utf8').split(/\r?\n/);
  ['audio/*.pack binary', 'audio/index.json text eol=lf', 'tools/audio/*.tsv text eol=lf', 'docs/attribution/*.MODEL_CARD text eol=lf']
    .forEach(l => ok(gattr.indexOf(l) >= 0, '.gitattributes manque la ligne « ' + l + ' »'));
}

function main() {
  const index = read('audio/index.json');
  ok(!!index, 'audio/index.json manque : les enregistrements ne sont pas versionnés');
  if (index) files(index);
  credit();
  console.log('\n' + checks + ' contrôles, ' + (fails === 0 ? 'ENREGISTREMENTS CONFORMES' : fails + ' ÉCHEC(S)'));
}

/* Le code de sortie est posé, jamais process.exit (#195). */
try { main(); process.exitCode = fails ? 1 : 0; } catch (e) { console.log('CRASH ' + (e && e.stack || e)); process.exitCode = 1; }
```

In `test/run-all.sh`, after the line `node test/spoken.js   "$ROOT"` (three spaces after `spoken.js`), add the line `node test/recordings.js "$ROOT"`; the last line, `echo "TOUTE LA SUITE EST PASSÉE"`, stays last and nothing goes after it. Run `node test/recordings.js .`: red, exit code 1. The first lines are `  FAIL: audio/index.json manque : les enregistrements ne sont pas versionnés`, then `LE CRÉDIT DE LA VOIX` and seven more `FAIL:` lines (the card, the credit line, the section naming the card, and the four `.gitattributes` lines), and the last line is `8 contrôles, 8 ÉCHEC(S)`.

- [ ] **Step 2: `.gitattributes`.** Append these eight lines after the line `docs/agents/plan-runs/*.md text eol=lf` (the file already ends with a newline):

```
# The recordings tool: a pack is binary (its sha256 is in index.json), and what it writes as text stays LF
# on Windows, so that a checkout and its rewrite never differ.
audio/*.pack binary
audio/index.json text eol=lf
tools/audio/*.tsv text eol=lf
# The voice's card: test/recordings.js pins its sha256, so a CRLF checkout must not reach it. It is
# ASCII, LF: "text eol=lf" keeps its bytes and lets its diff be read, which "binary" would hide.
docs/attribution/*.MODEL_CARD text eol=lf
```

`git check-attr -a -- audio/x.pack audio/index.json tools/audio/records.tsv docs/attribution/piper-nl_BE-nathalie-medium.MODEL_CARD` prints `audio/x.pack: binary: set`, `audio/x.pack: diff: unset`, `audio/x.pack: merge: unset`, `audio/x.pack: text: unset`, then, for each of the three others in the order named, `text: set` and `eol: lf` (ten lines in all, in this order as printed). `node test/recordings.js .` now ends `8 contrôles, 4 ÉCHEC(S)`.

- [ ] **Step 3: The voice's card and its credit (D95).** `node tools/audio/fetch.js . --from "<pins>/hf-nathalie"` prints three lines, one per file: on a fresh `.cache`, `ok voice/nl_BE-nathalie-medium.onnx 63221984 bytes, sha256 2f12aea02780…`, `ok voice/nl_BE-nathalie-medium.onnx.json 6251 bytes, sha256 eb3acc456a61…` and `ok voice/MODEL_CARD 455 bytes, sha256 f3a3d03509b0…`; when the files are already there (the usual case in the run, task 3 having fetched them), the same three names each followed by `(cached)`. Either way the three lines start `ok` and the voice is in `.cache/voice/`. Then `cp .cache/voice/MODEL_CARD docs/attribution/piper-nl_BE-nathalie-medium.MODEL_CARD`.

In `ATTRIBUTION.md`, replace the text `comme le reste du contenu.` (it occurs once, the last line of the file) by that same text, a blank line, then the whole block below, without its `~~~` lines and without a trailing blank line. The file's own line ends stay: a checkout with CR before each LF is fine.

~~~markdown
## Piper — la voix des enregistrements

Les enregistrements de `audio/` sont faits par `tools/audio/`, avec une voix de
synthèse : la voix [Piper](https://github.com/OHF-Voice/piper1-gpl)
`nl_BE-nathalie-medium`. Le crédit :

> Voice: Piper nl_BE-nathalie-medium; base model trained on Hi-Fi TTS (NVIDIA, CC BY 4.0, https://www.openslr.org/109/), reader Cori Samuel (LibriVox)

La fiche de la voix, telle que Piper la publie, est versionnée à l'octet près :
`docs/attribution/piper-nl_BE-nathalie-medium.MODEL_CARD`. Elle donne sa langue,
`nl_BE`, la licence de ses propres données, CC0
(<https://github.com/OHF-Voice/voice-datasets>), et sa base : la voix
`hifi_tts_92`, à partir de laquelle elle est affinée.

Cette base est entraînée sur les lectures de Cori Samuel, lectrice 92 de Hi-Fi
TTS, un jeu de données tiré de livres audio de LibriVox et publié sous
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) : « Hi-Fi Multi-Speaker
English TTS Dataset », Bakhturina, Lavrukhin, Ginsburg et Zhang, 2021,
<https://arxiv.org/abs/2104.01497>. La fiche de la base nomme NVIDIA Corporation
avec cette licence.

Piper écrit que toute voix affinée à partir de `hifi_tts_92` porte l'obligation
de créditer Hi-Fi TTS, et demande de créditer le jeu de données de la base
([`LICENSING.md`](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/LICENSING.md),
[`COMMERCIAL_USE.md`](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/COMMERCIAL_USE.md)).
Le crédit est donné ici à ce titre, pour la voix comme pour les enregistrements
qu'elle a faits.

La voix elle-même n'est pas versionnée : ses deux fichiers et sa fiche sont
épinglés dans `tools/audio/lib/pins.js` (adresse, date, taille, sha256) et
restent dans `.cache/`, ignoré par git.

Régénérer :

```sh
node tools/audio/fetch.js . voice/MODEL_CARD
cp .cache/voice/MODEL_CARD docs/attribution/piper-nl_BE-nathalie-medium.MODEL_CARD
```

Les enregistrements ne se régénèrent pas à l'identique : la voix ne rend pas deux
fois les mêmes octets. `tools/audio/README.md` dit comment l'outil les fait, et
ce qu'il refait.
~~~

Check the copy, which strips CR so that it holds on either checkout: `node -e "const t=require('fs').readFileSync('ATTRIBUTION.md','utf8').replace(/\r/g,'');const x=t.slice(t.indexOf('## Piper — la voix des enregistrements'));console.log(Buffer.byteLength(x),require('crypto').createHash('sha256').update(x).digest('hex'))"` prints `2118 e1b9c7be8d3b19e8f945ca507b940bd2d9770e1e21165ddb368fee0d85d73e74`, and `git diff --numstat ATTRIBUTION.md` prints `43`, a tab, `0`, a tab, `ATTRIBUTION.md`. A different line means the copy differs from the block: redo it, never edit the block. `node test/recordings.js .` now ends `9 contrôles, 1 ÉCHEC(S)`, the one line being `audio/index.json manque`.

- [ ] **Step 4: The making.** Needs `tools/audio/node_modules` and ffmpeg, as task 3's real-voice step does, and `.cache/voice/` from Step 3. Foreground, each command well inside ten minutes. The run:

```
node tools/audio/make.js . --packs overleven,ikengij,tijd,scenarios,rest --minutes 7
```

The lines: `pack overleven: 53 strings, 53 owed, 53 made, written overleven.<8 hex>.pack (<bytes> bytes, 53 recordings)`, then the same for `ikengij` (51), `tijd` (67), `scenarios` (183) and `rest` (157), then `report: 511 recorded, 0 held, 3331 owed, <BYTES> bytes; partial: none`. If a pack line ends `not written: <k> still owed` and the last line is `stopped: --minutes 7 is spent; run it again to go on`, the seven minutes were spent: run the same line again, and again, until a run prints no `stopped:` line. A pack not yet started prints no line before the stop; `stopped:` and a `report:` whose `recorded` is below 511 are the signs. Each run takes up the MP3s waiting in `.cache/audio-work/` (`<R> resumed`) and writes a pack only once all its strings are made; a pack already written prints `up to date`. A `refused: <line>` (exit code 1) ends the step: return the line, change nothing. When it ends, run it once more: five lines ending `up to date`, the same `report:` line, and `audio/index.json` has not changed (`sha256sum audio/index.json` before and after is the same). The replay runs only `node tools/audio/make.js . --packs overleven,ikengij,tijd,scenarios,rest --first 5`, once: five lines `pack <name>: <S> strings, <S> owed, first 5 only, 5 made, written <name>.<8 hex>.pack (<bytes> bytes, 5 recordings)` with `<S>` 53, 51, 67, 183 and 157, then `report: 25 recorded, 0 held, 3817 owed, <BYTES> bytes; partial: overleven, ikengij, tijd, scenarios, rest`.

Then `node -e "const r=require('./tools/audio/report.json');console.log(r.recorded,r.held,r.owed,r.bytes,JSON.stringify(r.partial))"` prints `511 0 3331 <BYTES> []` (the replay: `25 0 3817 <BYTES> ["overleven","ikengij","tijd","scenarios","rest"]`, with the same `<BYTES>` as the `report:` line), `ls .cache/audio-work` prints nothing, and `ls audio` lists `index.json` and five `.pack` files. The two others are the tool's: `tools/audio/spoken-forms.tsv` has 12 lines (`wc -l`) and `held.tsv` is `text`, a tab, `reason`, a tab, `date`.

- [ ] **Step 5: The bytes, never the sound (D78).** Save this as `<WS>/tmp/t4-bytes.js` with the Write tool and run `node <WS>/tmp/t4-bytes.js` from the repository's root:

```js
const fs = require('fs'), path = require('path'), v = require(path.resolve('tools', 'audio', 'lib', 'voice'));
const ix = JSON.parse(fs.readFileSync('audio/index.json', 'utf8'));
const report = JSON.parse(fs.readFileSync('tools/audio/report.json', 'utf8'));
let n = 0, bad = 0, seconds = 0;
ix.packs.forEach(p => {
  const b = fs.readFileSync(path.join('audio', p.file));
  p.recordings.forEach(r => {
    const m = b.subarray(r[1], r[1] + r[2]);
    n++;
    try {
      const i = v.inspect(m);
      seconds += i.seconds;
      if (!(i.seconds > 0) || i.header.channels !== 1 || i.header.kbps !== 48 || m[0] !== 0xFF || m.toString('latin1', 0, 3) === 'ID3') bad++;
    } catch (e) { bad++; console.log('BAD ' + JSON.stringify(r[0]) + ': ' + e.message); }
  });
});
console.log(n + ' recordings, ' + bad + ' bad, report.json says ' + report.recorded + ', ' + seconds.toFixed(0) + ' s of audio');
```

It prints `511 recordings, 0 bad, report.json says 511, <S> s of audio` (the replay: 25 and 25), `<S>` above 0 (it decodes each recording with ffmpeg: 40 s and 19 s for the 511 in two measurements on the performance threads). Any `BAD` line or a count of bad above 0 stops the step: return it.

- [ ] **Step 6: Pin the size, and the suite with nothing.** Print `BYTES`: `node -e "console.log(require('./tools/audio/report.json').bytes)"`. In `test/recordings.js` replace the line `const BYTES = 0;` by `const BYTES = <that number>;`. The replay also sets, by the rules of Notes, the line `const RECORDED = 511, UNCHECKED = 511, HELD = 0, OWED = 3331, FORMS = 11;` to its own `RECORDED`, `UNCHECKED` and `OWED` (25, 25 and 3,817; `HELD` and `FORMS` stay). Then, with neither `.cache` nor the packages, as CI has it:

```
mv .cache .cache.off
mv tools/audio/node_modules <WS>/tmp/audio-nm-off
node test/recordings.js .
if [ -d .cache ]; then mv .cache <WS>/tmp/cache-made-$(date +%s); fi
mv .cache.off .cache
mv <WS>/tmp/audio-nm-off tools/audio/node_modules
```

The last line of the run is `26 contrôles, ENREGISTREMENTS CONFORMES` and no line holds `FAIL` (0.4 s on the performance threads). Run it again with `.cache` and the packages present: the same.

- [ ] **Step 7: Mutations, each red, each undone.** For each row: `cp <file> <WS>/tmp/<name>.keep`, edit as the row says, run `node test/recordings.js .`, check the first `FAIL:` line starts as given and the count of `FAIL:` lines, then `cp <WS>/tmp/<name>.keep <file>`. The counts of the twelve rows are the same after `--first 5` (measured on both); the string of row 9 is among the first five of `overleven`, which the replay makes too.

| Edit | First `FAIL:` line starts | `FAIL:` lines |
|---|---|---|
| flip one bit of byte 1000 of `audio/tijd.<8 hex>.pack`: `node -e "const fs=require('fs');const f=process.argv[1];const b=fs.readFileSync(f);b[1000]^=1;fs.writeFileSync(f,b)" audio/tijd.<8 hex>.pack` | `chaque paquet :` | 2 |
| `tools/audio/records.tsv`: the first `unchecked` after the header becomes `checked` (`sed -i '2s/\tunchecked\t/\tchecked\t/' tools/audio/records.tsv`) | `chaque enregistrement :` | 2 |
| `tools/audio/records.tsv`: the last field of line 3 becomes `0000000000000000` (`sed -i '3s/\t[0-9a-f]*$/\t0000000000000000/' tools/audio/records.tsv`) | `chaque enregistrement :` | 1 |
| a stray pack: make no `.keep` copy first, since the file does not exist; `: > audio/zz.00000000.pack`; afterwards `mv audio/zz.00000000.pack <WS>/tmp/` in place of the restoring `cp` | `audio/ :` | 1 |
| the card gains a byte: `printf 'x' >> docs/attribution/piper-nl_BE-nathalie-medium.MODEL_CARD` | `la fiche :` | 1 |
| `ATTRIBUTION.md`: `sed -i 's/reader Cori Samuel (LibriVox)/reader Cori Samuel/' ATTRIBUTION.md` | `ATTRIBUTION.md ne porte pas` | 1 |
| `test/recordings.js`: `BYTES` one less | `la taille des paquets :` | 2 |
| `test/recordings.js`: `BYTES` one more (`sed -i "s/^const BYTES = <BYTES>;/const BYTES = <BYTES + 1>;/" test/recordings.js`) | `la taille des paquets :` | 2 |
| `src/content/lexicon.a1.js`: the Dutch of one recorded string changes (`sed -i "23s/W('tot ziens'/W('tot ziens!'/" src/content/lexicon.a1.js`; line 23 on this tree, the fourth string of `overleven`) | `chaque tranche :` | 3 |
| `tools/audio/spoken-forms.tsv`: line 4 deleted (`sed -i 4d tools/audio/spoken-forms.tsv`) | `spoken-forms.tsv :` | 2 |
| `tools/audio/report.json`: `sed -i 's/"held": 0/"held": 1/' tools/audio/report.json` | `report.json :` | 1 |
| `.gitattributes`: `sed -i '/^audio\/\*\.pack binary$/d' .gitattributes` | `.gitattributes manque` | 1 |

After the twelve restores the suite ends as in Step 6.

- [ ] **Step 8: The other suites.** One at a time, foreground. `grep -n "process\.exit(" test/recordings.js` prints nothing (#195). `node test/hooks.js .` (39 s and 36 s on the performance threads): no `FAIL`, last line `ALL CHECKS PASSED`. `node test/content.js .` (10 s and 9 s on the performance threads): no `FAIL`, last line `<n> contrôles, CONTENU CONFORME`; it makes an empty `.cache` when there is none, so with `.cache` present nothing is made. Do not run `test/smoke.js` or `test/tools/fanout.js` (Notes).

- [ ] **Step 9: Commit.** `git status --short` lists only this task's paths: `.gitattributes`, `ATTRIBUTION.md`, `test/run-all.sh`, `test/recordings.js`, `audio/`, `docs/attribution/piper-nl_BE-nathalie-medium.MODEL_CARD`, and `tools/audio/held.tsv`, `records.tsv`, `report.json`, `spoken-forms.tsv`; no `.onnx`, no `.wav`, nothing under `.cache` or `node_modules`. Then `git add .gitattributes ATTRIBUTION.md audio docs/attribution/piper-nl_BE-nathalie-medium.MODEL_CARD test/recordings.js test/run-all.sh tools/audio/held.tsv tools/audio/records.tsv tools/audio/report.json tools/audio/spoken-forms.tsv` and
`git commit -m "feat(audio): the first recordings of units 1 to 3, the conversations and the rest, committed with .gitattributes, test/recordings.js and the voice's credit and card (#206)"`.

Done when: `node test/recordings.js .` ends `26 contrôles, ENREGISTREMENTS CONFORMES` with `.cache` and `tools/audio/node_modules` present and aside, and pins `RECORDED`, `UNCHECKED`, `HELD`, `OWED`, `FORMS` and `BYTES` against `report.json`, the packs, the tables and the lister, whole packs or partial; the five packs, `index.json`, the three tables and `report.json` are the tool's own making and a second run of the same command prints `up to date`; the bytes script prints `0 bad`; the card's sha256 is the pin's and the section of `ATTRIBUTION.md` is the block, 2,118 bytes, sha256 `e1b9c7be…`; the twelve mutations fail the suite as the table says and are undone; `hooks.js` ends `ALL CHECKS PASSED` and `content.js` `CONTENU CONFORME`.

### Task 5: The player inside say

Class: engine
Ticket: #206
Promises: none.

Why: D77, D81, D86, D87 and D90. The page plays the recording of a string wherever the table `audio/index.json` has one, falls back to the device's voice wherever it has none or the recording fails, and goes on speaking on the device alone when no flag is set. The module is `NL.recordings`, in `src/core/recordings.js`, listed in `SRC` right after `speech.js`; `say` calls it, so every screen follows with no change of its own. The flag is `NL_CONFIG.recordings === true`; **no built page has it in this task**: `index.html` and `artifact.html` stay as they are in what they speak, and only a test sets it. Task 8 makes the build write it, into `index.html` only. The fake browser gains its opt-in doubles (`opts.recordings`), and `test/player.js` plays the page against them. It leaves: the seam `fromStore(text, opts)` and `load()`'s failure branch (task 6); `NL.recordings.last()` and `note()`, which task 7's doctor reads, and `opts` passed whole to `play`, where task 7 adds `opts.range`; the doubles of `B.recordings` and the helpers of `test/player.js` (task 7's tests, task 8's « flag off » test, task 9's pass); and `load()`, which task 6's `start()` may call again once the table is stored.

Files:
- Create: `src/core/recordings.js`; `test/player.js`.
- Modify: `build.sh` (`SRC`: one line); `src/core/speech.js` (`say`, `stop`); `src/app.js` (a comment line and one line in `start`); `test/lib/browser.js` (the doubles, their header comment, the page's return); `test/run-all.sh` (one line).
- Rebuilt and committed: `index.html`, `artifact.html` (`sh build.sh`, local-only build).
- Test: `test/player.js` (new).
- Read by `test/smoke.js` and so changed with care (G35, Step 7): every file of `SRC` (the new one included), `src/core/speech.js`, `test/lib/browser.js`, and every `.js` directly under `test/`.

Interfaces:
- Consumes: `audio/index.json` as tasks 3 and 4 write it, `{ version: 1, voice, packs: [{ file, unit, bytes, sha256, recordings: [[text, offset, length], …] }] }`: a recording is the bytes `[offset, offset+length)` of `audio/<file>`; `NL.content.fill`'s defaults (Tom, Gent, Novatech); `speechSynthesis` as `speech.js` uses it.
- Produces, `NL.recordings` (the key of a recording is the exact text `say` receives, with the default name, town and company filled in; no normalisation of any kind):
  - `on() → boolean`: `window.NL_CONFIG.recordings === true`.
  - `load() → Promise<boolean>`: without the flag, or without `fetch`, resolves `false` and asks for nothing; else reads `audio/index.json` once with `{ cache: 'no-store' }`; on failure resolves `false` and a later call tries again. Called by `src/app.js`'s `start` after `NL.ui.boot()`, only when `on()`. **Seam for task 6:** the `.catch(() => { loading = null; return false; })` branch is where task 6 reads the stored table when the network fails.
  - `has(text) → boolean`: `on()`, the table has arrived, `Audio` and `URL.createObjectURL` exist, and the table holds exactly `text`.
  - `play(text, opts, fallback) → true`, called only by `say` and only when `has(text)`. `fallback(opts2, started)` is the device's voice, called at most once, with `opts2` = `opts` and an `onend` that fires `opts.onend` once, and `started` what `note` returned for it. `opts.rate || 1` is the rate. `opts.onend` fires once, at the recording's end or at the utterance's; a sound that is stopped or replaced never fires it.
  - `stop()`; `prime()`; `WAIT_MS = 1200`.
  - `last() → { text, source, ms } | null` (a copy), `source` one of `stored`, `range`, `whole`, `device` (a recording keeps its **first** source in memory; the fallback and the device path of `say` note `device`). **`ms` is how long the sound took to start, counted from the `say`, and `null` until it has started:** a recording at its `playing`; the device's voice at its utterance's `start` (a `say` on the device is `null` at once, and stays so when the device cannot speak or never starts; a fallback counts from the `say` that asked for the recording, so it reads at least `WAIT_MS`). A start that comes when that utterance is no longer the last sound asked for (a newer `say`, a `stop()`) changes nothing. `last()` is set by the page's own `playing` listener on the element, so a reader outside it (task 9) must run after that listener (a listener added to the element later, or a read after the event); the prime's `playing` sets nothing.
  - `note(text, source, ms, since)` (new: call C37, point 2, makes it part of the interface; it is how `say` and the fallback tell `last()` about the device's voice; without the flag it does nothing and returns `null`). With `ms === null` it returns the function that `speech.js` sets as the utterance's `onstart`; `since` (default: now) is where the count starts, and the fallback gives the time of the `say` that asked for the recording.
  - **Seam for task 6:** the function `fromStore(text, opts) → Promise<Uint8Array | null>` in `recordings.js`, called after memory and before the byte range, body `return Promise.resolve(null)` in this task. Task 6 gives it a body (`NL.packs.stored(text)`); what it returns is labelled `stored`. `fromStore` resolves `null` on any failure and never rejects: a rejection ends in the device's voice, not the range. `opts` is passed whole: `opts.range` (task 7) must skip memory as well as `fromStore`; a recording fetched again replaces its memory entry, which `remember` does.
- Produces, `NL.speech`: `say(text, opts)` and `stop()` as Step 4 gives them; `opts.device` forces the device's voice.
- Produces, `test/lib/browser.js`: `opts.recordings = { folder, fail }` (opt-in; only `test/player.js` sets it) and `B.recordings`, whose fields are the header comment Step 1 writes (`fail`, `release()`, `holdStart`, `releaseStart()`, `fetches`, `elements`, `urls`, `types`, `revoked`, with the doubles `fetch`, `Blob`, `URL`, `Audio`); under it `B.spoken`'s entries also carry `volume` and `started`. Run such a page with `timers: 'held'`: `B.tick()` lets `WAIT_MS` run out, and does not move the clock (`B.clock.advance` does).
- Produces, `test/player.js`: the helpers `page(extra)`, `ready(extra)`, `started(B, text, opts)`, `flush()`, `block(name, fn)`, `FIX` (a temporary folder with three fake packs: `hallo`, `Ik heet Tom.`, `goeiedag`, `Goeiemorgen, alles goed met u?`, and 52 texts `woord 1` to `woord 52`), `VOICES`, `TEXTS`, `same(a, b)`, `ok(c, m)`, and `B.say`, `B.heard()`, `B.cancels`. Tasks 7 and 8 add blocks with `block(…)` before the final `(async () => {…})()`.

Notes:
- **The key.** The table's keys are the lister's texts, which is what `say` receives (task 1's guard says which places hand `say` a text). `{naam}`, `{stad}` and `{bedrijf}` are filled at load, so a learner who typed a name gets `Ik heet Anna.`, which has no recording: the device speaks it. A word the learner added has no recording either; one that happens to equal a recorded text plays that recording, which is the same words. The spoken forms (`/` read as `,`) belong to the tool, never to this lookup.
- **Order of the bytes:** memory (the last 50 played, most recent last; a text holds one place, and a hit or a second `remember` of it moves it to the end), then `fromStore`, then the range `Range: bytes=a-b` with `cache: 'no-store'`. A 206 must have exactly `length` bytes; a 200 must have exactly the pack's `bytes` and the recording is cut out of it (a copy, so memory keeps the recording, not the pack); any other status, a wrong length or a failure falls back.
- **The wait** starts at the `say`, not at the play: `WAIT_MS` after it, a recording that has not fired `playing` is dropped, paused, its URL revoked, and the device speaks. After that, or after a `stop()`, every event of the old sound is ignored, and a late `playing` pauses the element at once. `playing` of the silent prime clip, or of an older source, is ignored while a recording waits (`el.src !== p.url`).
- **`say` of an empty text does nothing at all**, as before: it stops neither voice. A text without a recording stops a recording that plays (a newer `say` wins). `NL.speech.stop()` stops both; a stopped sound fires no `onend`.
- **Priming** is one function on `document`, for `click` and `keydown` in the capture phase, that removes both and calls `prime()`. It is installed when the module loads, if `on()`. `prime()` plays a silent WAV, built in code (60 bytes, base64 by a small function: the page's sandbox has no `btoa`), on the page's one element, and speaks `' '` at volume 0. It does nothing while a recording plays. Priming on every tap is the phone check's remedy, not this task's.
- **What task 7's doctor can show** from `last()`: the delay in ms once the sound has started, and, while `ms` is `null`, that the voice has not started (a device's voice that starts 1.5 s after the tap reads 1500, one that never starts reads `null`).
- **Suites that read what this task changes (G35):** `test/smoke.js` is the suite's (C32) and no step runs it: it can take more than the ten minutes of a foreground command (on this desktop, 944 s in one measurement and 381 s in another). It asks of `recordings.js`, `speech.js` and `app.js` no `var` and no `?.` (its check « syntax »; Step 7's grep stands in for it), of `test/player.js` and `test/lib/browser.js` its rules for a suite (« suites »: no hand-built click, no `.setTimeout =` or `.getElementById =` of its own, no `runInContext`), and it loads its own page from a list of files that has no `recordings.js`. `test/hooks.js` reads the last line of `test/run-all.sh`; `test/spoken.js` counts every `say(` of `src/`; `test/helpers.js` plays `browser.js`; `test/firstrun.js` uses `blobs`: Step 7 runs each, unchanged. `test/lang.js` (its sweep 3b) fails on any French literal in `src/` outside `fr.js`, `en.js` and the course; the new file's literals are codes and file names, and its comments are not read by the sweep. It is left to the suite (call C35): it took 703 s on the performance threads on a proof copy, beside a full suite and other work of this writing (last line `40815 contrôles, LANGUE CONFORME`), more than the four minutes of a foreground command.
- **The proof.** Copy `$T/proofs/fix-5-r2`: the base `c25b166`, the patches of tasks 1 to 4 (`task-4.patch`, sha256 `6434a71be9f7bcef9429f35de6a3fc8fd84833d767a014d23a48699565522058`, 511 recordings) and `sh build.sh`, then this commit. The suite's 118 checks took about 1 s on the performance threads; red before Step 3 (the doubles and the test over the old `src/`): `12 ÉCHEC(S) sur 12`, and the tests added by the last round (the device's `ms`, the memory, a short 206, a 200 of the wrong size, the page with no `Audio`, the prime) fail on the previous round's `src/` too. The 31 rows of Step 5 each failed the test they name (30 by a `FAIL:` line, row 13 by the process dying; rows 29 and 30 were added after the second check, row 31 after the plan's self-review); eight more mutations, one per test that has no row (`load()`'s retry, the memory's first source, the page with no `Audio`, the memory's order, its limit of 50 on each side, the silent clip's volume, the utterance's `onstart`), each failed that test. `test/helpers.js`, `test/firstrun.js` (uses `blobs`), `test/spoken.js` (44 checks), `test/recordings.js` and `test/hooks.js` stayed green; `node test/smoke.js .` run whole on the final copy printed `ALL CHECKS PASSED` in about 400 s on the performance threads (by the output file's times; `test/hooks.js`, four small suites and other work of this writing ran beside it) (its `syntax` line counted 47 sources, its `suites` line 24 files); `node test/lang.js .` took 703 s (Notes). The copy has neither `.cache` nor `tools/audio/node_modules`, which is the proof that the suite needs neither. The part's code blocks are the copy's files, inlined by a script.

- [ ] **Step 1: The doubles in `test/lib/browser.js`.** Not a behaviour change for any existing suite: every double is behind `opts.recordings`, and Step 7's grep shows that only `test/player.js` passes it. In the header comment's list of `B.…` fields, after the line that starts `     B.waiting()`, move the closing ` */` of that line to a new line below it, which reads (with its leading spaces) ``     B.recordings    les doubles des enregistrements (voir fakeRecordings) — si `recordings` est donné */``. Right before the comment `/* L'ordre de chargement est celui de build.sh`, insert this function and one blank line after it (its comment is the documentation of the fields):
  ```js
  /* Les doubles des enregistrements, sur demande seulement (opts.recordings = { folder, fail }) ; aucune suite
     existante ne les demande, et aucune ne voit de différence. `folder` est le dossier audio/ qu'un fetch sert.

       fail          { index, pack } : ce que répond fetch pour audio/index.json et pour un paquet ; null (il sert le
                     fichier), '404', 'reject' (le réseau tombe), 'whole' (un paquet : 200 et tout le paquet, la
                     plage ignorée), 'short' (un paquet : 206 d'un octet de moins que la plage), 'size' (un paquet :
                     200 d'un octet de moins que le paquet) ou 'hold' (la réponse attend release()). Modifiable à
                     tout moment.
       release()     répond, normalement, à chaque requête en attente
       fetches       [{ url, range, cache }], dans l'ordre : range est l'en-tête Range tel qu'envoyé, ou null
       elements      les Audio créés (new Audio()), dans l'ordre. Chacun : src (le poser remet playbackRate et
                     defaultPlaybackRate à 1, plus strictement qu'un navigateur), bytes (derrière l'URL blob, null
                     pour un data:), playbackRate, defaultPlaybackRate, preservesPitch, webkitPreservesPitch,
                     paused, pauses (les pause()), plays [{ src, bytes, type, rate }] (un par play() ; type : celui du
                     Blob derrière l'URL), refuse (vrai :
                     play() est refusé), fire(type), start() = fire('playing'), finish() = fire('ended') et
                     fail() = fire('error'). Aucun événement ne part seul.
       urls          Map : les URL blob vivantes → leurs octets ; revoked : celles qu'on a révoquées
       holdStart     vrai : la voix de l'appareil ne démarre plus d'elle-même ; l'énoncé attend releaseStart(), qui
                     lance le plus ancien : son « start », puis son « end » (sinon, les deux partent dans speak(), le
                     « start » d'abord). B.spoken gagne alors, pour chaque énoncé, son volume (volume) et started (vrai si un écouteur de départ y est posé).
     Blob garde ses octets (bytes) et son type, URL les rend par createObjectURL, document gagne removeEventListener. */
  function fakeRecordings(cfg, listeners, spoken) {
    const R = { fail: Object.assign({ index: null, pack: null }, cfg.fail), fetches: [], elements: [], urls: new Map(), types: new Map(), revoked: [], held: [], holdStart: false, starts: [] };
    let blobs = 0;
    const response = (status, buf, extra) => {
      const headers = Object.assign({ 'content-length': String(buf.length) }, extra);
      const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
      return { status, ok: status >= 200 && status < 300, headers: { get: n => headers[String(n).toLowerCase()] || null },
        arrayBuffer: () => Promise.resolve(ab), json: () => Promise.resolve(JSON.parse(buf.toString('utf8'))) };
    };
    const answer = (url, range, mode) => {
      if (mode === 'reject') return Promise.reject(new TypeError('Failed to fetch'));
      const file = path.join(cfg.folder, url.replace(/^\.?\/?audio\//, ''));
      if (mode === '404' || !fs.existsSync(file)) return Promise.resolve(response(404, Buffer.alloc(0)));
      const all = fs.readFileSync(file);
      const m = range && mode !== 'whole' && mode !== 'size' && /^bytes=(\d+)-(\d+)$/.exec(range);
      if (!m) return Promise.resolve(response(200, mode === 'size' ? all.subarray(0, all.length - 1) : all));
      const a = Number(m[1]), b = Math.min(Number(m[2]), all.length - 1);
      return Promise.resolve(response(206, all.subarray(a, b + (mode === 'short' ? 0 : 1)), { 'content-range': 'bytes ' + a + '-' + b + '/' + all.length }));
    };
    R.fetch = (url, init) => {
      url = String(url);
      const h = (init && init.headers) || {};
      const range = h.Range || h.range || null;
      R.fetches.push({ url, range, cache: (init && init.cache) || null });
      const mode = R.fail[/index\.json$/.test(url) ? 'index' : 'pack'];
      if (mode === 'hold') return new Promise(res => R.held.push(() => res(answer(url, range, null))));
      return answer(url, range, mode);
    };
    R.release = () => { R.held.splice(0).forEach(f => f()); };
    R.Blob = function (parts, o) {
      const bufs = (parts || []).map(p => (typeof p === 'string' ? Buffer.from(p) : ArrayBuffer.isView(p) ? Buffer.from(p.buffer, p.byteOffset, p.byteLength) : Buffer.from(p)));
      this.bytes = Buffer.concat(bufs); this.size = this.bytes.length; this.type = (o && o.type) || '';
    };
    R.URL = {
      createObjectURL: b => { const u = 'blob:rec-' + (++blobs); R.urls.set(u, b.bytes); R.types.set(u, b.type); return u; },
      revokeObjectURL: u => { R.urls.delete(u); R.revoked.push(u); }
    };
    /* La voix de l'appareil sous opts.recordings : volume noté, « start » avant « end », et l'attente de releaseStart(). */
    R.speak = u => {
      spoken.push({ text: u.text, lang: u.lang, rate: u.rate, volume: u.volume, started: typeof u.onstart === 'function' });
      const go = () => { if (u.onstart) u.onstart({ type: 'start' }); if (u.onend) u.onend(); };
      if (R.holdStart) R.starts.push(go); else go();
    };
    R.releaseStart = () => { const go = R.starts.shift(); if (go) go(); };
    R.Audio = function (src) {
      const ev = {};
      const a = {
        _src: src || '', paused: true, pauses: 0, plays: [], refuse: false, volume: 1,
        playbackRate: 1, defaultPlaybackRate: 1, preservesPitch: false, webkitPreservesPitch: false,
        get src() { return this._src; },
        set src(v) { this._src = String(v); this.playbackRate = 1; this.defaultPlaybackRate = 1; this.paused = true; },
        get bytes() { return R.urls.get(this._src) || null; },
        addEventListener(t, f) { (ev[t] = ev[t] || []).push(f); },
        removeEventListener(t, f) { ev[t] = (ev[t] || []).filter(x => x !== f); },
        play() {
          this.plays.push({ src: this._src, bytes: this.bytes, type: R.types.get(this._src) || null, rate: this.playbackRate });
          if (this.refuse) return Promise.reject(Object.assign(new Error('refused'), { name: 'NotAllowedError' }));
          this.paused = false;
          return Promise.resolve();
        },
        pause() { this.pauses++; this.paused = true; },
        fire(t) { (ev[t] || []).slice().forEach(f => f({ type: t })); if (typeof this['on' + t] === 'function') this['on' + t]({ type: t }); },
        start() { this.fire('playing'); },
        finish() { this.paused = true; this.fire('ended'); },
        fail() { this.fire('error'); }
      };
      R.elements.push(a);
      return a;
    };
    /* Un écouteur retiré ne l'est que de la liste suivante : un toucher en cours de distribution garde la sienne. */
    R.removeListener = (t, f) => { if (listeners[t]) listeners[t] = listeners[t].filter(x => x !== f); };
    return R;
  }
  ```
  In `open()`'s doc comment, right before the line `     config     window.NL_CONFIG ; supabase : window.supabase */`, add `     recordings { folder, fail } → fetch, Blob, URL, Audio et B.recordings (voir fakeRecordings) ; absent, rien de tout cela`. Right before the comment `/* iOS expose l'API même là où elle ne marche pas : le stub aussi. */`, insert, after the `media` block, so that it wins over `blobs`:
  ```js
    let R = null;
    if (opts.recordings) {
      R = fakeRecordings(opts.recordings, listeners, spoken);
      ctx.fetch = R.fetch; ctx.Blob = R.Blob; ctx.URL = R.URL; ctx.Audio = R.Audio;
      if (ctx.speechSynthesis) ctx.speechSynthesis.speak = R.speak;
      ctx.document.removeEventListener = R.removeListener;
    }
  ```
  and add `, recordings: R` to the end of the object `open()` returns (`random: M.random` is its last field). Run `node test/helpers.js .` (last line `ALL CHECKS PASSED`) and `node test/firstrun.js .` (`FIRST RUN IS CLEAN`, the suite that uses `blobs`): both unchanged.

- [ ] **Step 2: `test/player.js`, red.** Create the file with this content, and add to `test/run-all.sh`, right after the line `node test/recordings.js "$ROOT"`, the line `node test/player.js "$ROOT"` (nothing after the final `echo`, whose line stays the last). Each block name says what it pins.
  ```js
  /* Le lecteur d'enregistrements dans say (NL.recordings, src/core/recordings.js, tâche 5) : la page jouée avec des doubles,
     sans réseau, sans son et sans outil de son (D90). Le dossier que fetch sert est écrit ici, dans un dossier temporaire,
     avec des octets qui ne sont pas du MP3 : la suite ne lit ni .cache, ni tools/audio/node_modules, et ne compte aucun
     enregistrement versionné. Un seul bloc lit le vrai audio/ : le premier texte de index.json, choisi à l'exécution.

     Ce qu'elle voit : l'enregistrement quand il y en a un, la voix de l'appareil quand il n'y en a pas ou quand il échoue,
     les trois débits, onend une fois, stop(), un say plus récent devant un plus ancien, l'amorce du premier toucher, et la
     page sans drapeau, qui ne demande rien au réseau. Ce qu'elle ne voit pas : un vrai Safari, ni comment un enregistrement
     sonne (personne n'écoute, D78).
       node test/player.js . */
  const fs = require('fs'), os = require('os'), path = require('path');
  const browser = require('./lib/browser');
  const ROOT = path.resolve(process.argv[2] || '.');

  let fails = 0, checks = 0;
  const ok = (c, m) => { checks++; if (!c) { console.log('  FAIL: ' + m); fails++; } };
  const flush = () => new Promise(r => setImmediate(r));

  /* Trois paquets de faux octets : un texte par plage, le premier octet à 0xFF comme une trame. Le troisième a 52
   textes (« woord 1 » à « woord 52 »), de quoi remplir la mémoire du lecteur (50) et la dépasser. */
  const TEXTS = ['hallo', 'Ik heet Tom.', 'goeiedag', 'Goeiemorgen, alles goed met u?'];
  const MANY = Array.from({ length: 52 }, (_, i) => 'woord ' + (i + 1));
  const FIX = (() => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vlaams-player-'));
    const bytes = {}, packs = [];
    [['a.00000000.pack', 'u1', TEXTS.slice(0, 3)], ['b.00000000.pack', null, TEXTS.slice(3)], ['c.00000000.pack', null, MANY]].forEach(([file, unit, texts], k) => {
      let at = 0;
      const parts = [], recordings = [];
      texts.forEach((t, i) => {
        const b = Buffer.alloc(30 + 7 * i + 3 * k, 0x40 + i + 8 * k);
        b[0] = 0xFF; b[1] = 0xFB;
        bytes[t] = b; parts.push(b); recordings.push([t, at, b.length]); at += b.length;
      });
      fs.writeFileSync(path.join(dir, file), Buffer.concat(parts));
      packs.push({ file, unit, bytes: at, sha256: '0'.repeat(64), recordings });
    });
    fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify({ version: 1, voice: 'fixture', packs }));
    return { dir, bytes };
  })();

  const VOICES = [{ name: 'Nathalie', lang: 'nl-BE', localService: true }];
  function page(extra) {
    const B = browser.open(Object.assign({
      root: ROOT, seed: browser.SEED, timers: 'held', now: 1e12, voices: VOICES, skip: [browser.APP],
      recordings: { folder: FIX.dir }, config: { recordings: true }
    }, extra));
    B.cancels = 0;
    if (B.ctx.speechSynthesis) {
      const cancel = B.ctx.speechSynthesis.cancel;
      B.ctx.speechSynthesis.cancel = () => { B.cancels++; cancel(); };
    }
    B.say = (t, o) => B.NL.speech.say(t, o);
    B.heard = () => B.spoken.map(s => s.text);
    return B;
  }
  const same = (a, b) => Buffer.compare(Buffer.from(a), b) === 0;
  /* Une page chargée, sa table arrivée. */
  async function ready(extra) { const B = page(extra); await B.NL.recordings.load(); return B; }
  /* Dit un texte et laisse arriver ses octets : l'élément a reçu play(), pas encore « playing ». */
  async function started(B, text, opts) { B.say(text, opts); await flush(); return B.recordings.elements[0]; }

  const blocks = [];
  const block = (name, fn) => blocks.push({ name, fn });

  block('sans drapeau : rien au réseau, la voix de l\'appareil comme avant', async () => {
    for (const config of [undefined, {}, { recordings: 'true' }]) {
      const B = page({ config });
      ok(B.NL.recordings.on() === false && B.NL.recordings.has('hallo') === false, 'config ' + JSON.stringify(config) + ' : le lecteur est allumé');
      ok(await B.NL.recordings.load() === false, 'load() sans drapeau n\'est pas faux');
      B.say('hallo'); B.say('Ik heet Tom.', { rate: 0.62 });
      await flush();
      ok(JSON.stringify(B.heard()) === '["hallo","Ik heet Tom."]' && B.spoken[1].rate === 0.62, 'sans drapeau, say ne parle pas sur l\'appareil : ' + JSON.stringify(B.heard()));
      B.tap({}); B.listeners.keydown && B.listeners.keydown.forEach(f => f({}));
      ok(B.heard().length === 2, 'sans drapeau, un toucher amorce une voix : ' + JSON.stringify(B.heard()));
      ok(B.recordings.fetches.length === 0 && B.recordings.elements.length === 0, 'sans drapeau, quelque chose est demandé ou construit : ' + JSON.stringify(B.recordings.fetches));
        ok(B.NL.recordings.last() === null && B.spoken.every(s => s.started === false), 'sans drapeau, ni last() ni départ écouté');
    }
    /* La page entière, comme index.html : app.js ne lit la table que si le drapeau y est. */
    for (const flag of [false, true]) {
      const B = page({ skip: [], config: flag ? { recordings: true } : {} });
      await flush(); await flush();
      const urls = B.recordings.fetches.map(f => f.url + '|' + f.cache);
      ok(JSON.stringify(urls) === (flag ? '["audio/index.json|no-store"]' : '[]'), 'la page démarrée, drapeau ' + flag + ' : ' + JSON.stringify(urls));
      if (flag) ok(B.NL.recordings.has('hallo'), 'la table n\'est pas arrivée par app.js');
    }
  });

  block('un enregistrement quand il y en a un : une plage, ses octets, sa source, son délai', async () => {
    const B = await ready();
    ok(B.NL.recordings.has('hallo') && !B.NL.recordings.has('') && !B.NL.recordings.has('niet in de tabel'), 'has() ne suit pas la table');
    let ends = 0;
    B.say('hallo', { onend: () => ends++ });
    const el = B.recordings.elements[0];
    ok(B.waiting() === 1, 'l\'attente de ' + B.NL.recordings.WAIT_MS + ' ms n\'est pas posée au say');
    await flush();
    const f = B.recordings.fetches;
    const e = JSON.parse(fs.readFileSync(path.join(FIX.dir, 'index.json'), 'utf8')).packs[0].recordings[0];
    ok(f.length === 2 && f[1].url === 'audio/a.00000000.pack' && f[1].range === 'bytes=' + e[1] + '-' + (e[1] + e[2] - 1) && f[1].cache === 'no-store', 'la plage demandée : ' + JSON.stringify(f[1]));
    ok(el.plays.length === 1 && same(el.plays[0].bytes, FIX.bytes.hallo) && /^blob:/.test(el.plays[0].src), 'les octets joués ne sont pas ceux de la plage');
    ok(el.plays[0].type === 'audio/mpeg', 'le type du Blob joué : ' + el.plays[0].type);
    ok(B.heard().length === 0, 'la voix de l\'appareil parle sous l\'enregistrement');
    B.clock.advance(300);
    el.start();
    ok(B.waiting() === 0, '« playing » n\'a pas levé l\'attente');
    const last = B.NL.recordings.last();
    ok(last && last.text === 'hallo' && last.source === 'range' && last.ms === 300, 'last() : ' + JSON.stringify(last));
    el.finish(); el.finish();
    ok(ends === 1 && B.recordings.urls.size === 0, 'à la fin : onend ' + ends + ' fois, ' + B.recordings.urls.size + ' URL vivante(s)');
    /* La mémoire : le même texte ne se redemande pas, et garde sa première source. */
    B.recordings.fail.pack = '404';
    B.say('hallo'); await flush(); B.recordings.elements[0].start();
    ok(B.recordings.fetches.length === 2 && B.NL.recordings.last().source === 'range', 'le texte déjà joué est redemandé au réseau : ' + B.recordings.fetches.length);
    /* Un 200 : l'enregistrement est découpé du paquet entier. */
    B.recordings.fail.pack = 'whole';
    B.say('goeiedag'); await flush();
    const p = B.recordings.elements[0].plays;
    ok(p.length === 3 && same(p[2].bytes, FIX.bytes.goeiedag), 'un 200 : l\'enregistrement n\'est pas découpé du paquet');
    B.recordings.elements[0].start();
    ok(B.NL.recordings.last().source === 'whole', 'la source d\'un 200 : ' + B.NL.recordings.last().source);
    B.say('goeiedag'); await flush(); B.recordings.elements[0].start();
    ok(B.NL.recordings.last().source === 'whole' && B.recordings.fetches.length === 3, 'la mémoire ne garde pas la première source : ' + B.NL.recordings.last().source);
  });

  block('la voix de l\'appareil : nom autre, mot de l\'apprenant, texte absent, device, vide, table pas arrivée', async () => {
    const B = await ready();
    const NL = B.NL;
    ok(NL.recordings.has(NL.content.fill('Ik heet {naam}.')), 'le texte aux noms par défaut n\'a pas d\'enregistrement');
    NL.state.setMeta({ learnerName: 'Anna' }); NL.content.refresh();
    const anna = NL.content.fill('Ik heet {naam}.');
    ok(anna === 'Ik heet Anna.' && NL.content.allItems().some(i => i.nl === anna), 'le nom tapé ne change pas la clé : ' + anna);
    B.say(anna); await flush();
    ok(B.heard()[0] === anna && B.recordings.elements.length === 0 && B.recordings.fetches.length === 1, 'un autre nom : ' + JSON.stringify(B.heard()) + ', ' + B.recordings.fetches.length + ' requête(s)');
    NL.state.addCustom({ nl: 'zebrapad', fr: 'passage piéton', en: 'zebra crossing' }); NL.content.refresh();
    ok(NL.content.allItems().some(i => i.unit === 'eigen' && i.nl === 'zebrapad'), 'le mot de l\'apprenant n\'est pas dans le cours');
    B.say('zebrapad'); await flush();
    ok(B.heard()[1] === 'zebrapad' && B.recordings.elements.length === 0, 'un mot de l\'apprenant : ' + JSON.stringify(B.heard()));
    B.say('hallo', { device: true }); await flush();
    const dev = B.NL.recordings.last();
    ok(B.heard()[2] === 'hallo' && B.recordings.fetches.length === 1 && dev && dev.text === 'hallo' && dev.source === 'device', 'opts.device : ' + JSON.stringify(B.heard()) + ', ' + JSON.stringify(dev));
    /* Un say vide ne change rien, comme avant : ni la voix de l'appareil, ni l'enregistrement qui joue. */
    const el = await started(B, 'goeiedag'); el.start();
    const before = [B.cancels, B.heard().length, el.pauses];
    B.say(''); B.say(undefined); await flush();
    ok(B.cancels === before[0] && B.heard().length === before[1] && el.pauses === before[2] && !el.paused && B.recordings.fetches.length === 2, 'say vide : quelque chose a bougé');
    /* Avant l'index : la voix de l'appareil, puis l'enregistrement. */
    const C = page();
    C.recordings.fail.index = 'hold';
    const loaded = C.NL.recordings.load();
    C.say('hallo'); await flush();
    ok(C.heard().length === 1 && C.recordings.elements.length === 0, 'avant l\'index, la voix de l\'appareil ne parle pas : ' + JSON.stringify(C.heard()));
    C.recordings.release(); await loaded; await flush();
    ok(C.NL.recordings.has('hallo'), 'l\'index arrivé, has() reste faux');
    const D = page(); D.recordings.fail.index = '404';
    ok(await D.NL.recordings.load() === false && !D.NL.recordings.has('hallo'), 'un index en 404 donne une table');
    D.recordings.fail.index = null;
    ok(await D.NL.recordings.load() === true && D.NL.recordings.has('hallo'), 'après un échec, load() ne réessaie pas');
  });

  block('last().ms de la voix de l\'appareil : null jusqu\'au départ de l\'énoncé, puis le temps écoulé depuis le say', async () => {
    const W = page().NL.recordings.WAIT_MS;
    {
      const B = await ready(); const last = () => B.NL.recordings.last();
      B.say('zebrapad');
      ok(last().source === 'device' && last().text === 'zebrapad' && last().ms === 0, 'un énoncé qui part dans le say : ' + JSON.stringify(last()));
      const r1 = last(); r1.ms = -1;
      ok(last().ms !== -1, 'last() rend une copie');
      B.recordings.holdStart = true;
      B.say('zebrapad');
      ok(last().source === 'device' && last().ms === null, 'avant le départ de l\'énoncé, ms n\'est pas null : ' + JSON.stringify(last()));
      B.clock.advance(400); B.recordings.releaseStart();
      ok(last().ms === 400, 'après le départ, ms n\'est pas le temps écoulé depuis le say : ' + JSON.stringify(last()));
      B.clock.advance(900); B.recordings.releaseStart();
      ok(last().ms === 400, 'un deuxième départ a changé ms : ' + JSON.stringify(last()));
    }
    {
      const N = await ready({ voices: undefined }); N.say('zebrapad');
      ok(N.NL.recordings.last().source === 'device' && N.NL.recordings.last().ms === null, 'sans voix, ms n\'est pas null : ' + JSON.stringify(N.NL.recordings.last()));
    }
    {
      const B = await ready(); const last = () => B.NL.recordings.last();
      await started(B, 'hallo');                      // les octets sont là, pas de « playing »
      B.recordings.holdStart = true;
      B.clock.advance(W); B.tick();
      ok(last().source === 'device' && last().text === 'hallo' && last().ms === null, 'le repli, avant le départ de l\'énoncé : ' + JSON.stringify(last()));
      B.clock.advance(150); B.recordings.releaseStart();
      ok(last().ms >= W && last().ms === W + 150, 'le repli compte depuis le say qui demandait l\'enregistrement : ' + JSON.stringify(last()));
    }
    {
      const B = await ready(); const last = () => B.NL.recordings.last();
      B.recordings.holdStart = true;
      B.say('zebrapad'); B.say('tot ziens');
      B.clock.advance(300); B.recordings.releaseStart();
      ok(last().text === 'tot ziens' && last().ms === null, 'le départ d\'un énoncé remplacé a changé last() : ' + JSON.stringify(last()));
      B.clock.advance(100); B.recordings.releaseStart();
      ok(last().text === 'tot ziens' && last().ms === 400, 'le départ du dernier énoncé : ' + JSON.stringify(last()));
      B.say('zebrapad'); B.NL.speech.stop();
      B.clock.advance(50); B.recordings.releaseStart();
      ok(last().text === 'zebrapad' && last().ms === null, 'le départ d\'un énoncé arrêté a changé last() : ' + JSON.stringify(last()));
      B.say('tot ziens'); B.say('hallo'); await flush();
      B.recordings.elements[0].start(); B.recordings.releaseStart();
      ok(last().text === 'hallo' && last().source === 'range', 'le départ d\'un énoncé passé après un enregistrement a changé last() : ' + JSON.stringify(last()));
    }
  });

  block('la mémoire : 50 textes, un par place, le plus récent à la fin', async () => {
    const B = await ready(); const asked = () => B.recordings.fetches.filter(f => /c\.00000000\.pack$/.test(f.url)).length;
    const play = async t => { B.say(t); await flush(); };
    for (let i = 1; i <= 50; i++) await play('woord ' + i);
    ok(asked() === 50, 'cinquante textes, ' + asked() + ' requête(s)');
    await play('woord 1');
    ok(asked() === 50, 'un texte en mémoire est redemandé au réseau');
    await play('woord 51');
    ok(asked() === 51, 'le cinquante et unième texte n\'est pas demandé');
    await play('woord 1');
    ok(asked() === 51, 'un texte rejoué n\'a pas été remis à la fin de la mémoire');
    await play('woord 2');
    ok(asked() === 52, 'le plus ancien texte reste en mémoire au-delà de 50 : ' + asked());
    /* Deux say du même texte avant l'arrivée des octets : une seule place. */
    const C = await ready(); const askedC = () => C.recordings.fetches.filter(f => /c\.00000000\.pack$/.test(f.url)).length;
    C.say('woord 1'); await flush();
    C.recordings.fail.pack = 'hold';
    C.say('woord 2'); C.say('woord 2'); await flush(); C.recordings.release(); await flush();
    C.recordings.fail.pack = null;
    ok(askedC() === 3, 'deux say du même texte : ' + askedC() + ' requête(s)');
    for (let i = 3; i <= 50; i++) { C.say('woord ' + i); await flush(); }
    C.say('woord 1'); await flush();
    ok(askedC() === 51, 'le texte joué le premier est sorti de la mémoire : ' + askedC() + ' requête(s)');
  });

  block('une page sans Audio : la voix de l\'appareil, rien de plus au réseau', async () => {
    const B = await ready();
    delete B.ctx.Audio;
    ok(B.NL.recordings.has('hallo') === false, 'has() sans Audio');
    B.say('hallo'); await flush();
    ok(B.heard()[0] === 'hallo' && B.recordings.elements.length === 0 && B.recordings.fetches.length === 1, 'sans Audio : ' + JSON.stringify(B.heard()) + ', ' + B.recordings.fetches.length + ' requête(s)');
  });

  block('le repli : fetch en échec, play() refusé, erreur, attente écoulée, « playing » en retard', async () => {
    for (const fail of ['reject', '404', 'short', 'size']) {
      const B = await ready(); let ends = 0;
      B.recordings.fail.pack = fail;
      B.say('hallo', { onend: () => ends++ }); await flush();
      ok(B.heard()[0] === 'hallo' && ends === 1 && B.waiting() === 0, 'fetch ' + fail + ' : ' + JSON.stringify(B.heard()) + ', onend ' + ends + ', attente ' + B.waiting());
      ok(B.recordings.elements[0].plays.length === 0 && B.recordings.urls.size === 0, 'fetch ' + fail + ' : un son joué quand même');
      ok(B.NL.recordings.last().source === 'device', 'fetch ' + fail + ' : last() ne dit pas device');
    }
    {
      const B = await ready(); let ends = 0;
      B.NL.recordings.prime(); B.recordings.elements[0].refuse = true;      // l'élément existe après le premier toucher
      B.say('hallo', { onend: () => ends++ }); await flush();
      ok(B.heard().filter(t => t === 'hallo').length === 1 && ends === 1, 'play() refusé : ' + JSON.stringify(B.heard()) + ', onend ' + ends);
    }
    {
      const B = await ready(); let ends = 0;
      const el = await started(B, 'hallo', { onend: () => ends++ });
      el.fail(); el.fail();
      ok(B.heard().length === 1 && ends === 1, 'événement error : ' + JSON.stringify(B.heard()) + ', onend ' + ends);
    }
    {
      const B = await ready(); let ends = 0;
      const el = await started(B, 'hallo', { onend: () => ends++ });
      B.tick();
      ok(B.heard().length === 1 && ends === 1 && el.paused && B.recordings.urls.size === 0, 'attente écoulée : ' + JSON.stringify(B.heard()) + ', onend ' + ends);
      const pauses = el.pauses;
      el.start(); el.finish();
      ok(el.paused && el.pauses === pauses + 1 && B.heard().length === 1 && ends === 1 && B.NL.recordings.last().source === 'device', '« playing » en retard : pas arrêté, ou la voix de l\'appareil dite deux fois');
    }
    {
      const B = await ready();
      B.recordings.fail.pack = 'hold';
      B.say('hallo'); await flush(); B.tick();
      B.recordings.release(); await flush();
      ok(B.heard().length === 1 && B.recordings.elements[0].plays.length === 0, 'des octets arrivés après la voix de l\'appareil sont joués');
    }
  });

  block('un seul son à la fois, le plus récent gagne, stop()', async () => {
    const B = await ready(); let ends = [];
    /* Deux touchers rapides sur le même haut-parleur, les octets en retard. */
    B.recordings.fail.pack = 'hold';
    B.say('hallo', { onend: () => ends.push('un') }); B.say('hallo', { onend: () => ends.push('deux') });
    await flush(); B.recordings.release(); await flush();
    const el = B.recordings.elements[0];
    ok(el.plays.length === 1 && B.recordings.urls.size === 1, 'deux touchers : ' + el.plays.length + ' son(s), ' + B.recordings.urls.size + ' URL');
    el.start(); el.finish();
    ok(JSON.stringify(ends) === '["deux"]', 'onend des deux touchers : ' + JSON.stringify(ends));
    /* Un say plus récent devant un plus ancien dont les octets arrivent tard. */
    B.recordings.fail.pack = 'hold';
    B.say('goeiedag'); B.say('Goeiemorgen, alles goed met u?');
    await flush(); B.recordings.release(); await flush();
    const p = el.plays;
    ok(p.length === 2 && same(p[1].bytes, FIX.bytes['Goeiemorgen, alles goed met u?']), 'un say ancien est joué sur le récent');
    el.start();
    /* Le bouton lent pendant que l'enregistrement joue : le même texte, plus lent, et pas deux sons. */
    B.recordings.fail.pack = null;
    B.say('hallo', { rate: 1, onend: () => ends.push('rapide') }); await flush(); el.start();
    B.say('hallo', { rate: 0.62, onend: () => ends.push('lent') }); await flush(); el.start();
    ok(el.plays.length === 4 && el.plays[3].rate === 0.62 && B.recordings.urls.size === 1, 'le bouton lent : ' + el.plays.length + ' son(s), ' + B.recordings.urls.size + ' URL, débit ' + (el.plays[3] && el.plays[3].rate));
    el.finish();
    ok(ends.indexOf('rapide') < 0 && ends.filter(x => x === 'lent').length === 1, 'onend du bouton lent : ' + JSON.stringify(ends));
    /* La voix de l'appareil coupe l'enregistrement, et un enregistrement coupe la voix de l'appareil. */
    await started(B, 'goeiedag'); el.start();
    const cancels = B.cancels;
    B.say('zebrapad'); await flush();
    ok(el.paused && B.recordings.urls.size === 0 && B.heard().slice(-1)[0] === 'zebrapad', 'la voix de l\'appareil ne coupe pas l\'enregistrement');
    B.say('hallo'); await flush();
    ok(B.cancels > cancels + 1, 'un enregistrement ne coupe pas la voix de l\'appareil');
    /* stop() : les deux, et rien ne joue plus ensuite, même des octets en route. */
    let stopped = 0;
    const n0 = el.plays.length;
    el.start(); B.NL.speech.stop();
    ok(el.paused && B.recordings.urls.size === 0, 'stop() n\'arrête pas l\'enregistrement');
    el.finish();
    B.recordings.fail.pack = 'hold';
    B.say('Ik heet Tom.', { onend: () => stopped++ }); await flush(); B.NL.speech.stop(); B.recordings.release(); await flush();
    ok(el.plays.length === n0 && stopped === 0, 'stop() pendant la route : ' + el.plays.length + ' son(s), onend ' + stopped);
  });

  block('les trois débits, posés après src et remis à « playing »', async () => {
    const B = await ready();
    for (const [opts, want] of [[undefined, 1], [{ rate: 0.62 }, 0.62], [{ rate: 0.6 }, 0.6], [{}, 1]]) {
      const el = await started(B, 'hallo', opts);
      const pl = el.plays[el.plays.length - 1];
      ok(pl.rate === want && el.defaultPlaybackRate === want && el.preservesPitch === true && el.webkitPreservesPitch === true, 'débit ' + want + ' : ' + JSON.stringify([pl.rate, el.defaultPlaybackRate, el.preservesPitch]));
      el.playbackRate = 1;                    // le navigateur remet le débit à son défaut au chargement
      el.start();
      ok(el.playbackRate === want, 'débit ' + want + ' non remis à « playing » : ' + el.playbackRate);
    }
  });

  block('l\'amorce : le premier toucher seulement, un silence en WAV et une voix muette', async () => {
    const B = await ready();
    ok(B.listeners.click.length === 1 && B.listeners.keydown.length === 1, 'l\'amorce n\'écoute pas click et keydown');
    B.tap({});
    const el = B.recordings.elements[0];
    const b64 = el.plays[0].src.replace(/^data:audio\/wav;base64,/, '');
    const wav = Buffer.from(b64, 'base64');
    ok(el.plays[0].src !== b64 && wav.length === 60 && wav.toString('latin1', 0, 4) === 'RIFF' && wav.toString('latin1', 8, 12) === 'WAVE' && wav.readUInt32LE(4) === 52 && wav.readUInt32LE(40) === 16 && wav.subarray(44).every(x => x === 0), 'le WAV silencieux : ' + wav.length + ' octets');
    ok(B.spoken.length === 1 && B.spoken[0].text === ' ', 'la voix muette n\'est pas dite une fois : ' + JSON.stringify(B.heard()));
    ok(B.spoken[0].volume === 0, 'la voix muette n\'est pas muette : volume ' + B.spoken[0].volume);
    ok(B.listeners.click.length === 0 && B.listeners.keydown.length === 0, 'l\'amorce ne se retire pas');
    B.tap({}); B.tap({});
    ok(el.plays.length === 1 && B.spoken.length === 1, 'l\'amorce se répète au deuxième toucher');
    el.start();
    ok(el.paused, 'le silence amorcé n\'est pas arrêté');
    const K = await ready();
    K.listeners.keydown.slice().forEach(f => f({ key: 'a' }));
    ok(K.recordings.elements[0].plays.length === 1 && K.listeners.click.length === 0, 'une touche n\'amorce pas, ou laisse l\'écouteur du clic');
    /* L'amorce ne vole pas son « playing » au premier say. */
    const P = await ready(); P.tap({});
    let pends = 0;
    P.say('hallo', { onend: () => pends++ });
    P.recordings.elements[0].start();                  // le « playing » du silence, avant l'arrivée des octets
    ok(P.waiting() === 1, 'le silence amorcé a levé l\'attente du say');
    P.recordings.elements[0].finish();                 // sa fin, puis son erreur : le say attend toujours ses octets
    P.recordings.elements[0].fail();
    ok(P.waiting() === 1 && pends === 0 && P.heard().indexOf('hallo') < 0, 'la fin ou l\'erreur du silence amorcé a fini le say : onend ' + pends + ', ' + JSON.stringify(P.heard()));
    await flush();
    ok(P.recordings.elements[0].plays.length === 2, 'say après l\'amorce ne joue pas');
    P.recordings.elements[0].start();
    ok(P.waiting() === 0, 'le say qui suit l\'amorce n\'a pas son « playing »');
    /* Le premier toucher pendant qu'un enregistrement joue le laisse jouer : ni son source remplacée, ni voix muette. */
    const Q = await ready();
    const q = await started(Q, 'hallo'); q.start();
    const src = q.src;
    Q.tap({});
    ok(q.src === src && /^blob:/.test(q.src) && !q.paused && q.plays.length === 1 && Q.spoken.length === 0, 'l\'amorce a coupé l\'enregistrement qui joue : ' + q.src.slice(0, 20));
  });

  block('un appareil sans voix : l\'enregistrement passe devant le retour de canSpeak', async () => {
    const B = await ready({ voices: undefined });
    ok(!B.NL.speech.canSpeak(), 'la page de ce bloc a une voix d\'appareil');
    const el = await started(B, 'hallo');
    ok(el && el.plays.length === 1, 'sans voix d\'appareil, l\'enregistrement ne joue pas');
    B.say('zebrapad'); await flush();
    ok(el.paused && B.recordings.urls.size === 0, 'sans voix d\'appareil, un texte sans enregistrement ne coupe pas le précédent');
  });

  block('le vrai audio/ : le premier texte de index.json arrive par une plage, octet pour octet', async () => {
    const dir = path.join(ROOT, 'audio'), ix = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
    const pack = ix.packs[0], r = pack.recordings[0];
    const B = page({ recordings: { folder: dir } });
    await B.NL.recordings.load();
    ok(ix.packs.every(p => p.recordings.every(x => B.NL.recordings.has(x[0]))), 'un texte de index.json n\'est pas dans la table');
    const el = await started(B, r[0]);
    const want = fs.readFileSync(path.join(dir, pack.file)).subarray(r[1], r[1] + r[2]);
    ok(el.plays.length === 1 && same(el.plays[0].bytes, want) && el.plays[0].bytes[0] === 0xFF, 'les octets du premier enregistrement : ' + JSON.stringify(r));
  });

  (async () => {
    for (const b of blocks) {
      console.log(b.name);
      try { await b.fn(); } catch (e) { ok(false, b.name + ' : ' + String(e && e.stack || e).split(String.fromCharCode(10)).slice(0, 2).join(' ')); }
    }
    console.log('\n' + (fails ? fails + ' ÉCHEC(S) sur ' + checks : 'TOUT PASSE : ' + checks + ' vérifications'));
    if (fails) process.exitCode = 1;
  })();
  ```
  Run `node test/player.js .` with `src/` untouched. Expected, red, with the process code 1: one `FAIL:` line per block (twelve), the first being `  FAIL: sans drapeau : rien au réseau, la voix de l'appareil comme avant : TypeError: Cannot read properties of undefined (reading 'on')` followed, on the same line, by `    at Object.fn (<path>:<line>:<col>)`, and the last line `12 ÉCHEC(S) sur 12`.

- [ ] **Step 3: `src/core/recordings.js`.** Create it with this content, and add the line `src/core/recordings.js` to `SRC` in `build.sh`, right after `src/core/speech.js` and before `src/core/audio.js`, and no other line.
  ```js
  /* Les enregistrements du cours, joués à la place de la voix de l'appareil là où il y en a un.
     NL.audio est celui des bips de l'interface, et « enregistrement » est, dans speech.js, la voix
     de l'apprenant : ceci est NL.recordings, et il n'a rien à voir avec eux.

     Sans NL_CONFIG.recordings === true (index.html le pose, artifact.html jamais), has() est
     toujours faux et rien n'est jamais demandé au réseau : say parle sur l'appareil, comme avant.
     La clé d'un enregistrement est le texte exact que la page remet à say, noms par défaut remplis
     (« Ik heet Tom. ») : un autre nom, un mot de l'apprenant, un texte absent de la table, c'est la
     voix de l'appareil. Aucune normalisation, aucune ligne de plus : la table est celle de
     audio/index.json. */
  NL.recordings = (function () {
    'use strict';
    const WAIT_MS = 1200;      // sans « playing » plus tôt, la voix de l'appareil prend le relais
    const MEMORY = 50;         // les derniers enregistrements joués, gardés en mémoire

    const on = () => !!(window.NL_CONFIG && window.NL_CONFIG.recordings === true);

    let table = null, loading = null, el = null, cur = null, last = null, pending = null;
    const mem = [];            // { text, bytes, source }, le plus récent à la fin

    /* ---------------- la table ---------------- */
    function adopt(ix) {
      if (!ix || ix.version !== 1 || !Array.isArray(ix.packs)) throw new Error('index');
      const t = new Map();
      ix.packs.forEach(p => p.recordings.forEach(r => {
        if (!t.has(r[0])) t.set(r[0], { file: p.file, offset: r[1], length: r[2], size: p.bytes });
      }));
      table = t;
      return true;
    }
    /* L'index n'est lu qu'ici ; tant qu'il n'est pas arrivé, ou s'il échoue, la voix de l'appareil parle. */
    function load() {
      if (!on() || typeof fetch !== 'function') return Promise.resolve(false);
      if (!loading) {
        loading = Promise.resolve()
          .then(() => fetch('audio/index.json', { cache: 'no-store' }))
          .then(r => { if (!r.ok) throw new Error('status'); return r.json(); })
          .then(adopt)
          .catch(() => { loading = null; return false; });
      }
      return loading;
    }
    const canPlay = () => typeof Audio === 'function' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function';
    const has = text => on() && !!table && canPlay() && typeof text === 'string' && table.has(text);

    /* ---------------- les octets : mémoire, puis (tâche 6) le paquet gardé, puis une plage du paquet ---------------- */
    /* Un texte n'occupe qu'une place : deux say du même texte avant l'arrivée des octets le remettent à la fin. */
    function remember(text, bytes, source) {
      const i = mem.findIndex(m => m.text === text);
      if (i >= 0) mem.splice(i, 1);
      mem.push({ text, bytes, source });
      if (mem.length > MEMORY) mem.shift();
      return { bytes, source };
    }
    /* Tâche 6 : le paquet gardé. Rend Promise<Uint8Array | null> ; null passe à la plage. */
    function fromStore(text, opts) { return Promise.resolve(null); }

    function fromRange(text) {
      const e = table.get(text);
      return fetch('audio/' + e.file, { headers: { Range: 'bytes=' + e.offset + '-' + (e.offset + e.length - 1) }, cache: 'no-store' })
        .then(r => {
          if (r.status !== 200 && r.status !== 206) throw new Error('status');
          return r.arrayBuffer().then(buf => {
            const all = new Uint8Array(buf);
            if (r.status === 206) {
              if (all.length !== e.length) throw new Error('length');
              return { bytes: all, source: 'range' };
            }
            if (all.length !== e.size) throw new Error('size');
            return { bytes: all.slice(e.offset, e.offset + e.length), source: 'whole' };
          });
        });
    }
    function bytesFor(text, opts) {
      const i = mem.findIndex(m => m.text === text);
      if (i >= 0) { const m = mem.splice(i, 1)[0]; mem.push(m); return Promise.resolve({ bytes: m.bytes, source: m.source }); }
      return fromStore(text, opts).then(b => (b ? remember(text, b, 'stored') : fromRange(text).then(r => remember(text, r.bytes, r.source))));
    }

    /* ---------------- l'élément, un seul pour la page ---------------- */
    const setRate = (a, r) => {
      a.defaultPlaybackRate = r; a.playbackRate = r;
      a.preservesPitch = true; a.webkitPreservesPitch = true;
    };
    /* Un jeu d'événements pour tous les sons : celui de l'enregistrement en cours seulement compte. */
    function element() {
      if (el) return el;
      el = new Audio();
      el.addEventListener('playing', () => {
        const p = cur;
        if (!p || p.dead) { el.pause(); return; }       // arrivé après coup : plus rien ne doit sonner
        if (el.src !== p.url) return;                   // l'amorce silencieuse, ou une source plus ancienne
        clearTimeout(p.timer);
        setRate(el, p.rate);
        if (!p.started) { p.started = true; pending = null; last = { text: p.text, source: p.source, ms: Date.now() - p.t0 }; }
      });
      el.addEventListener('ended', () => {
        const p = cur;
        if (!p || p.dead || el.src !== p.url) return;
        release(p);
        p.end();
      });
      el.addEventListener('error', () => {
        const p = cur;
        if (p && !p.dead && el.src === p.url) p.giveUp();
      });
      return el;
    }
    function release(p) {
      p.dead = true;
      clearTimeout(p.timer);
      if (p.url) { try { URL.revokeObjectURL(p.url); } catch (e) {} p.url = null; }
    }
    function kill(p) {
      release(p);
      try { if (el) el.pause(); } catch (e) {}
    }

    /* ---------------- jouer, s'arrêter ---------------- */
    /* say a déjà fait stop() : aucun son plus ancien ne vit. fallback(opts) est la voix de l'appareil, appelée
       au plus une fois, avec le onend de l'appelant, qui ne part donc qu'une fois, de l'un ou l'autre son. */
    function play(text, opts, fallback) {
      opts = opts || {};
      const a = element();
      const p = cur = { text, t0: Date.now(), rate: opts.rate || 1, dead: false, started: false, url: null, source: null, timer: null };
      p.end = () => { if (opts.onend) opts.onend(); };
      p.giveUp = () => {
        if (p.dead) return;
        kill(p);
        const started = note(text, 'device', null, p.t0);
        fallback(Object.assign({}, opts, { onend: p.end }), started);
      };
      p.timer = setTimeout(p.giveUp, WAIT_MS);
      bytesFor(text, opts).then(r => {
        if (p.dead) return;                              // un say plus récent est passé devant
        p.source = r.source;
        try {
          p.url = URL.createObjectURL(new Blob([r.bytes], { type: 'audio/mpeg' }));
          a.src = p.url;
          setRate(a, p.rate);                            // après src : le navigateur remet le débit à zéro
          const pr = a.play();
          if (pr && pr.catch) pr.catch(() => p.giveUp());
        } catch (e) { p.giveUp(); }
      }, () => p.giveUp());
      return true;
    }
    function stop() {
      pending = null;                                     // le « start » d'un énoncé annulé ne compte plus
      if (cur) { kill(cur); cur = null; }
    }
    /* Ce que le docteur lit : le dernier son, d'où il est venu, après combien de ms depuis le say (since, le now de
       l'appel par défaut). ms null : le son n'a pas encore démarré ; la voix de l'appareil rend alors la fonction à
       poser sur le « start » de son énoncé, qui compte le temps une fois, et seulement si ce son est encore le dernier. */
    function note(text, source, ms, since) {
      if (!on()) return null;
      const e = last = { text, source, ms };
      pending = null;
      if (ms !== null) return null;
      pending = e;
      const t0 = since === undefined ? Date.now() : since;
      return () => { if (pending === e) { pending = null; e.ms = Date.now() - t0; } };
    }

    /* ---------------- l'amorce : le premier toucher libère l'élément et la voix ---------------- */
    const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    function silentWav() {
      const b = new Uint8Array(60), v = new DataView(b.buffer);
      const tag = (at, s) => { for (let i = 0; i < 4; i++) b[at + i] = s.charCodeAt(i); };
      tag(0, 'RIFF'); v.setUint32(4, 52, true); tag(8, 'WAVE'); tag(12, 'fmt ');
      v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
      tag(36, 'data'); v.setUint32(40, 16, true);                // puis 8 échantillons à zéro
      let s = '';
      for (let i = 0; i < b.length; i += 3) {
        const n = (b[i] << 16) | (b[i + 1] << 8) | b[i + 2];
        s += B64[n >> 18] + B64[(n >> 12) & 63] + B64[(n >> 6) & 63] + B64[n & 63];
      }
      return 'data:audio/wav;base64,' + s;
    }
    function prime() {
      if (!on() || (cur && !cur.dead)) return;
      try {
        if (typeof Audio === 'function') {
          const a = element();
          a.src = silentWav();
          const pr = a.play();
          if (pr && pr.catch) pr.catch(() => {});
        }
      } catch (e) {}
      try {
        if (typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance === 'function') {
          const u = new SpeechSynthesisUtterance(' ');
          u.volume = 0;
          speechSynthesis.speak(u);
        }
      } catch (e) {}
    }
    function primeOnce() {
      document.removeEventListener('click', primeOnce, true);
      document.removeEventListener('keydown', primeOnce, true);
      prime();
    }
    if (on() && typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('click', primeOnce, true);
      document.addEventListener('keydown', primeOnce, true);
    }

    return { on, load, has, play, stop, prime, note, last: () => last && { text: last.text, source: last.source, ms: last.ms }, WAIT_MS };
  })();
  ```

- [ ] **Step 4: `say` and `stop`, and the table's one reader.** In `src/core/speech.js`, replace the three lines
  ```js
    function say(text, opts) {
      opts = opts || {};
      if (!canSpeak() || !text) return;
  ```
  by the following (the `try { … } catch (e) {}` body below them keeps every line and gains one, `      if (started) u.onstart = started;`, right after the line `      if (opts.onend) u.onend = opts.onend;`), and the rest of the function stays as it is:
  ```js
    /* The device's voice: the body say had before the recordings, plus one line: `started` is the listener for the
       utterance's start that NL.recordings hands out when its flag is on (null otherwise: no listener is set). */
    function sayOnDevice(text, opts, started) {
      if (!canSpeak() || !text) return;
  ```
  Then replace the line `  const stop = () => { try { speechSynthesis.cancel(); } catch (e) {} };` by the following. The guards on `NL.recordings` are there for one reason: `test/smoke.js` loads a page of its own list of files, which lacks `recordings.js`.
  ```js
    /* A recording (NL.recordings, loaded after this file) wins when there is one for this exact text and
       the caller did not ask for the device (opts.device); the device's voice is its fallback. A page
       loaded without that file, or without the flag, speaks as it always did. */
    function say(text, opts) {
      opts = opts || {};
      if (!text) return;
      const rec = NL.recordings;
      if (rec && !opts.device && rec.has(text)) {
        stop();
        rec.play(text, opts, (o, started) => sayOnDevice(text, o, started));
        return;
      }
      let started = null;
      if (rec) { rec.stop(); started = rec.note(text, 'device', null); }
      sayOnDevice(text, opts, started);
    }
    const stop = () => {
      try { speechSynthesis.cancel(); } catch (e) {}
      if (NL.recordings) NL.recordings.stop();
    };
  ```
  In `src/app.js`, right after the line `      NL.ui.boot();`, add:
  ```js
        /* The recordings' table, once the first screen is up; without the flag nothing is asked. */
        if (NL.recordings.on()) NL.recordings.load();
  ```
  Run `sh build.sh` (last line `built (local only) index.html (…), artifact.html (…)`) and `node test/player.js .`: last line `TOUT PASSE : 118 vérifications`, in under a second.

- [ ] **Step 5: Each condition of Review Focus 1 and 2 fails its test.** Not a code step. Copy both files aside once, before row 1: `cp src/core/recordings.js <WS>/tmp/recordings.js.good` and `cp src/core/speech.js <WS>/tmp/speech.js.good`. For each row, make the one change, run `node test/player.js .`, see the failure it names (the beginning of its first `FAIL:` line), and put the file back with `cp <WS>/tmp/<file>.good src/core/<file>`. `R` is `src/core/recordings.js`, `S` is `src/core/speech.js`.

  1. `R`: in `has`, `typeof text === 'string' && table.has(text)` becomes `typeof text === 'string'`. Covers RF1: a text with no recording, a name other than the default, a name typed mid-session (the `Anna` case), a learner's word. Fails: `has() ne suit pas la table`.
  2. `R`: in `has`, delete `!!table && `. Covers RF1: `say` before `index.json` has arrived. Fails: `la voix de l'appareil : nom autre, …` (a `TypeError` on `null`).
  3. `R`: in `load`, delete `!on() || `. Covers RF1: nothing is fetched without the flag (`artifact.html`). Fails: `load() sans drapeau n'est pas faux`.
  4. `S`: in `say`, delete `!opts.device && `. Covers RF1: `opts.device` keeps the device's voice. Fails: `opts.device`.
  5. `S`: in `say`, delete the line `    if (!text) return;`. Covers RF1: `say` with an empty text. Fails: `say vide`.
  6. `S`: in `say`, delete the line `      stop();`. Covers RF2: two quick taps on the same speaker; the newest `say` wins. Fails: `deux touchers`.
  7. `R`: in `play`, delete the line `      if (p.dead) return;                              // un say plus récent est passé devant`. Covers RF2: a newer `say` while an older fetch is pending; bytes that come after the device took over. Fails: `des octets arrivés après la voix de l'appareil sont joués`.
  8. `R`: in the `playing` listener, `{ el.pause(); return; }` becomes `{ return; }`. Covers RF2: a `playing` that arrives after the wait ran out. Fails: `« playing » en retard`.
  9. `R`: in `play`, swap `a.src = p.url;` and `setRate(a, p.rate);`. Covers RF2: the slow button while the recording plays; the three rates. Fails: `le bouton lent`.
  10. `R`: in the `playing` listener, delete the line `      setRate(el, p.rate);`. Covers the rate again when playing starts. Fails: `débit 0.62 non remis à « playing »`.
  11. `R`: in `play`, delete the line `    p.timer = setTimeout(p.giveUp, WAIT_MS);`. Covers RF2: no `playing` within `WAIT_MS`. Fails: `l'attente de 1200 ms n'est pas posée au say`.
  12. `R`: in the `error` listener, `p.giveUp()` becomes `{}`. Covers the fallback on an `error` event. Fails: `événement error`.
  13. `R`: in `play`, delete the line `        if (pr && pr.catch) pr.catch(() => p.giveUp());`. Covers the fallback on a refused `play()`. The process dies, exit code 1, on `Error [NotAllowedError]: refused` (an unhandled rejection).
  14. `R`: in `primeOnce`, delete the line that removes `click`. Covers priming on the first tap only. Fails: `l'amorce ne se retire pas`.
  15. `S`: in `stop`, delete the line `    if (NL.recordings) NL.recordings.stop();`. Covers RF2: `stop()` stops both. Seven `FAIL:` lines; the first is `le départ d'un énoncé arrêté a changé last()`, and the others include `deux touchers`, `stop() n'arrête pas l'enregistrement` and `stop() pendant la route`.
  16. `R`: in `fromRange`, `all.slice(e.offset, e.offset + e.length)` becomes `all`. Covers a 200 answer cut out of the whole pack. Fails: `un 200 : l'enregistrement n'est pas découpé du paquet`.
  17. `R`: in the `ended` listener, delete the line `      p.end();`. Covers `onend` fires from the recording. Fails: `à la fin`.
  18. `R`: in the `playing` listener, delete the line `      if (el.src !== p.url) return;` (and its comment). Covers RF1, silence where a sound should be: the prime's `playing` lifts the wait of the `say` that follows the first tap. Fails: `le silence amorcé a levé l'attente du say`.
  19. `R`: in `fromRange`, delete `if (all.length !== e.length) throw new Error('length');`. Covers RF1: a 206 shorter than the range plays a cut recording where the device should speak. Fails: `fetch short`.
  20. `R`: in `fromRange`, delete `if (all.length !== e.size) throw new Error('size');`. Covers RF1: a 200 whose size is not the pack's. Fails: `fetch size`.
  21. `R`: in `prime`, `if (!on() || (cur && !cur.dead)) return;` becomes `if (!on()) return;`. Covers RF1: the first tap while a recording plays must not cut it. Fails: `l'amorce a coupé l'enregistrement qui joue`.
  22. `R`: in `play`, `new Blob([r.bytes], { type: 'audio/mpeg' })` becomes `new Blob([r.bytes])`. Covers RF1: a recording with no type, which a desktop may play and a phone may not (not measured). Fails: `le type du Blob joué`.
  23. `S`: in `say`, `rec.note(text, 'device', null)` becomes `rec.note(text, 'device', 0)`. Covers `last().ms` null until the device's voice has started. Fails: `avant le départ de l'énoncé, ms n'est pas null`.
  24. `R`: in `giveUp`, `note(text, 'device', null, p.t0)` becomes `note(text, 'device', null)`. Covers a fallback counting from the `say` that asked for the recording (at least `WAIT_MS`). Fails: `le repli compte depuis le say qui demandait l'enregistrement`.
  25. `R`: in `stop`, delete the line `    pending = null; …`. Covers the start of a stopped utterance changing nothing. Fails: `le départ d'un énoncé arrêté a changé last()`.
  26. `R`: in `remember`, delete the line `    if (i >= 0) mem.splice(i, 1);`. Covers a text asked twice before its bytes arrive holding one place of the memory. Fails: `le texte joué le premier est sorti de la mémoire`.
  27. `R`: in the `ended` listener, `if (!p || p.dead || el.src !== p.url) return;` becomes `if (!p || p.dead) return;`. Covers RF1: the end of the silent clip (the first tap's own) must not finish the `say` that follows it. Fails: `la fin ou l'erreur du silence amorcé a fini le say`.
  28. `R`: in the `error` listener, `el.src === p.url` becomes `true`. Covers the same for the silent clip's error. Fails: the same line.
  29. `R`: in `note`, delete the line `    if (!on()) return null;`. Covers RF1: a page without the flag keeps no `last()` and sets no start listener on its utterance. Fails: `sans drapeau, ni last()`.
  30. `R`: in the returned object, `last: () => last && { text: last.text, source: last.source, ms: last.ms }` becomes `last: () => last`. Covers `last()` returning a copy. Fails: `last() rend une copie`.

  31. `S`: in `say`, `stop();` (the one before `rec.play(`) becomes `if (!(opts.rate < 1)) stop();`. Covers RF2: the slow button on the same text plays one sound only, the quick one never ends (`urls.size === 1`, `rapide` absent from the ends). Fails: `le bouton lent : 4 son(s), 2 URL, débit 0.62` first (then `la voix de l'appareil ne coupe pas l'enregistrement` and `stop() n'arrête pas l'enregistrement`).

  No row is left changed: `cmp src/core/recordings.js <WS>/tmp/recordings.js.good && cmp src/core/speech.js <WS>/tmp/speech.js.good` prints nothing.

- [ ] **Step 6: The page without the flag is the page it was.** Not a new check: `test/player.js`'s first block loads the whole page with no flag and with `recordings: { folder }` given, and sees no request and no `Audio`; the build's `artifact.html` has no `NL_CONFIG` at all, so its `on()` is false by the same line. Run `grep -c "recordings:true" index.html artifact.html`: it prints `index.html:0` and `artifact.html:0` (task 8 writes the flag).

- [ ] **Step 7: The suites that read what this task changes (G35).** Run, one at a time, each ending with its last line: `node test/helpers.js .` (`ALL CHECKS PASSED`); `node test/firstrun.js .` (`FIRST RUN IS CLEAN`); `node test/spoken.js .` (`TOUT PASSE : 44 vérifications`); `node test/recordings.js .` (ends with `ENREGISTREMENTS CONFORMES`); `node test/hooks.js .` (`ALL CHECKS PASSED`, about 35 s on the performance threads); `test/lang.js` is not run here (Notes). In place of `smoke.js`, which the suite runs: `grep -nE "\bvar\b|\?\.[A-Za-z_(\[]" src/core/recordings.js src/core/speech.js src/app.js` prints nothing. No other suite opts in to the doubles: `grep -rlE "recordings: *\{" test` prints `test/player.js` only. `.cache` and the packages aside (G36): `mv .cache .cache.off`, `mv tools/audio/node_modules tools/audio/node_modules.off`, `node test/player.js .` (same last line), then `if [ -d .cache ]; then mv .cache <WS>/tmp/cache-made-$(date +%s); fi`, `mv .cache.off .cache`, `mv tools/audio/node_modules.off tools/audio/node_modules` (skip a move whose folder is not there).

- [ ] **Step 8: Commit.** `git status --short` lists only `build.sh`, `index.html`, `artifact.html`, `src/app.js`, `src/core/recordings.js`, `src/core/speech.js`, `test/lib/browser.js`, `test/player.js` and `test/run-all.sh`; then `git add` those nine paths and commit with the message `feat(audio): the player inside say: NL.recordings plays a recording where there is one and the device's voice where there is none or it fails, with the fake browser's fetch and Audio doubles and test/player.js (#206)`.

Done when: `node test/player.js .` ends `TOUT PASSE : 118 vérifications` (the count is this copy's; a block of a later task adds its own), every row of Step 5 fails the test it names, `sh build.sh` ends `built (local only) …` with `index.html` and `artifact.html` committed, the suites of Step 7 end as written, no built page holds `recordings:true`, and the commit holds exactly the nine paths of Step 8.

### Task 6: Storing and the download; the service worker

Class: engine
Ticket: #206
Promises: none.

Why: D82 (the whole set downloads in the background the first time and plays offline), D87 and D90. The module is `NL.packs`, in `src/core/packs.js`, listed in `SRC` right after `src/core/recordings.js`. After the first screen, while online, it keeps `audio/index.json` and then each pack in Cache Storage `vlaams-audio`, one at a time, the packs of the units a session started now would use first; a pack is kept only whole, of the length and the sha256 the table gives, and a pack that fails stops the queue until the next load or the next `online`. The player reads the kept table when the network fails and the kept bytes before a byte range. `sw.js` goes to `vlaams-v3`, answers nothing under `audio/` and keeps `vlaams-audio`. **No built page has the flag in this task** (`NL_CONFIG.recordings`; task 8 writes it into `index.html`): only a test sets it, so both pages keep the device's voice in what they speak and the new module does nothing on them. No storage key is added, no stored record gains a field and IndexedDB is not touched (`vlaams-audio` is a Cache Storage name): the convention of `CLAUDE.md` on keys and on field names is untouched. It leaves: `NL.packs.count()`, `persisted()` and `listen(fn)` for task 7's doctor block, and the doubles of Step 1 (Cache Storage, `navigator.storage`, `crypto.subtle`, the network switch, the worker) for task 7's tests and task 9's pass; `opts.range`, which is task 7's to add (the skip of the kept bytes): this task pins nothing of it.

Files:
- Create: `src/core/packs.js`; `test/store.js`.
- Modify: `build.sh` (`SRC`: one line); `src/core/recordings.js` (`fromStore`'s body and `load()`'s failure branch); `src/app.js` (one line in `start`); `sw.js`; `test/lib/browser.js` (the doubles, their header comment, the page's return); `test/run-all.sh` (one line).
- Rebuilt and committed: `index.html`, `artifact.html` (`sh build.sh`, local-only build).
- Test: `test/store.js` (new).
- Read by `test/smoke.js` and so changed with care (G35, Step 6): every file of `SRC` (the new one included), `sw.js` (it is copied to `dist/`), `build.sh`, `test/lib/browser.js` and every `.js` directly under `test/`.

Interfaces:
- Consumes: `NL.recordings.on()`, `NL.recordings.load()` and the two seams task 5 left in `src/core/recordings.js` (`fromStore(text, opts)`, called after memory and before the byte range; `load()`'s failure branch); `audio/index.json` as tasks 3 and 4 write it, `{ version: 1, voice, packs: [{ file, unit, bytes, sha256, recordings: [[text, offset, length], …] }] }`; `NL.srs.compose('vandaag')` and `NL.content.unit(id).n`; `window.caches`, `navigator.storage`, `window.crypto.subtle` and `window.Response` where the browser has them.
- Produces, `NL.packs` (`start()` and `stored()` do nothing unless `NL.recordings.on()` and `window.caches` exist; `index()`, `count()` and `persisted()` only read what the page holds):
  - `start() → Promise<void>`: never rejects; resolves when the queue has ended or stopped and `persist()` has answered. Called by `src/app.js`'s `start` right after `NL.recordings.load()`, inside the same `if (NL.recordings.on())`. Later `online` events run the queue again; a queue already running is never doubled.
  - `stored(text) → Promise<Uint8Array | null>`: the bytes of that exact text from the kept pack; `null` when there is no Cache Storage, no kept table, no such text, no kept pack, or a kept pack of another length. It never rejects and never throws.
  - `index() → Promise<object | null>`: the table as kept (the one in memory once known, else read from the cache); `null` when there is none.
  - `count() → { stored, total }`: strings, never a percentage; `total` is the strings the known table lists, `stored` those of the packs the cache holds; `{ stored: 0, total: 0 }` while no table is known, and always where `start()` does nothing. Where the page cannot keep packs there is no total: task 7 adds the function that says so and gives the doctor its words for it (call C41).
  - `persisted() → true | false | null`: `null` until `navigator.storage.persisted()` has answered, or where the API is missing.
  - `listen(fn) → () => void`: `fn()` is called with no argument after the table is read or fetched and the stale packs dropped, after each pack is kept (the other caches already cleaned) and after `persist()` has answered; the returned function stops it. (Called more widely than only when a pack is stored: the doctor must show « n of N » after an offline load that keeps nothing new.)
  - `NAME = 'vlaams-audio'`.
- Produces, `src/core/recordings.js`: `fromStore` calls `NL.packs.stored(text)` and resolves `null` on any failure, so the range follows (`null` rather than another falsy value cannot be told apart through the player, which tests truthiness: no check pins it); what it returns is labelled `stored`. `load()`'s failure branch reads `NL.packs.index()` and adopts it, resolves `true`, and lets the next `load()` ask the network again.
- Produces, `sw.js`: `CACHE = 'vlaams-v3'`; its fetch handler returns without answering for any URL whose path holds `audio/` as a whole segment, at any depth; `activate` keeps `vlaams-audio` along with `CACHE`.
- Produces, `test/lib/browser.js` (opt-in; no existing suite sets any of them; the header comment Step 1 writes describes each field):
  - `opts.recordings.store` (`true`, or `{ data, persist, persisted, storage, crypto }`), with `B.recordings.data`, `caches`, `persistCalls` and `online(on)`.
  - `opts.worker` (`true`, or `{ data, network }`), with `B.worker.data`, `caches`, `network`, `response`, `requests` and `fire`.
  - Nothing of task 5's doubles changes: `fakeStore` wraps `R.fetch` and reads `R.fetches`, and adds fields.
- Produces, `test/store.js`: the suite; its helpers `fixture(names)` (five fake packs of three texts each, in a temporary folder, with their real sha256), `page(f, extra)`, `reload(f, A, extra)` (a second page on the first page's kept packs), `settle()`.

Notes:
- **The three seams.** Memory still comes first: a text played before on that page is answered from memory, so a test that wants the kept bytes plays a text not played before on that page. `fromStore`'s `opts` is passed on and unused here: task 7's `opts.range` adds the skip.
- **What home asks.** The queue's first packs are those of the units of a session started now, asked from the one function that decides it: `NL.srs.compose('vandaag')`, which `src/core/srs.js`'s `plan()` calls for the home screen (`const c = compose('vandaag')`) and the session's `start(source)` calls with `'vandaag'`. `c.due.concat(c.fresh)` are items; their `unit` is a unit id, and a pack's `unit` is `null` or a unit id. The call writes nothing (pinned: the page's storage is the same after `start()`). Order: the packs of those units, then the packs whose unit is `null`, then the other units, each group in the course's order (`NL.content.unit(id).n`; an unknown id last), index order within a tie.
- **A page with Cache Storage asks for `audio/index.json` twice** (the player's `load()` and the queue's own fetch). Without Cache Storage `start()` asks nothing, `count()` stays `{ 0, 0 }`, and the recordings play by range while online (pinned).
- **A pack is fetched with `cache: 'no-store'`,** as the index and a range are, so that the browser's HTTP cache keeps no second copy beside `vlaams-audio` (the packs are served `immutable`). **A pack is checked** by its length and, where `window.crypto.subtle` exists, by its sha256, before it is put: a failure is a rejection that ends the queue (`run()` resolves, so `start()` never rejects). `persist()` is asked once per load and only while `persisted()` is false, whatever the number of `start()` calls or `online` events. After each pack, the `audio/` entries of every cache but `vlaams-audio` are deleted (an old worker's late write can leave some).
- **The old worker's name.** `grep -rIn "vlaams-v2" . --exclude-dir=.git --exclude-dir=node_modules` found, before this task, `sw.js` (line 3) and `docs/superpowers/plans/2026-12-26-phase-6-design-sitting.md` (lines 18 and 395: a decided plan, a record, never edited); no test and nothing under `tools/learner-pass/` names it. `test/store.js` writes it on purpose, as the name of the old cache it seeds. `vercel.json` already serves `sw.js` with `no-cache`.
- **What guards `NL.packs` where it is absent.** `test/smoke.js` loads a page of its own list of files, which has neither `recordings.js` nor `packs.js` and no `app.js`: `fromStore` and `fromKept` test `NL.packs` first, and `app.js` calls `NL.packs.start()` inside `if (NL.recordings.on())`. The guard of `fromKept` is pinned (a page whose `NL.packs` is undefined loads offline and gets `false`: row 48); the `try` of `fromStore` would catch the same absence, so no test can tell its guard from the `try`.
- **`test/player.js` stays green unchanged**, none of its tests has to change: its pages pass `recordings: { folder }` with no `store`, so they have no Cache Storage and the queue does nothing; its first block still sees exactly one request, `audio/index.json`.
- **The suite reads neither `.cache`, `tools/audio/node_modules`, ffmpeg nor the network**, and counts no committed recording: its packs are written in a temporary folder, their bytes are not MP3, their sha256 is real. Bad packs are made through the index (a wrong `bytes`, a wrong `sha256`) or through task 5's `fail.pack` (`'404'`, `'reject'`, `'hold'`), never through a failure mode of its own.
- **`crypto.subtle` in the double is Node's `createHash('sha256')`, settled in the same turn.** The first version used `webcrypto.subtle.digest`, which ends on another thread a turn later: a suite that waits for the queue by loop turns failed in 7 of 8 runs. The double's digest of `abc` is pinned against the known value. The real digest, which ends a turn later on another thread, is met in Edge by task 9's pass and on the phone (bullet « Not proved here »).
- **Suites that read what this task changes (G35).** `test/smoke.js` is the suite's (C32) and no step runs it: it can take more than the ten minutes of a foreground command (on this desktop, 944 s in one measurement and 381 s in another). It asks of `packs.js`, `recordings.js`, `app.js` and `sw.js` no `var` and no `?.` (its check « syntax », which counts `sw.js` among the files copied to `dist/`; Step 6's grep stands in), of `test/store.js` its rules for a suite (« suites »: no hand-built click, no `.setTimeout =` or `.getElementById =` of its own, no `runInContext` and its kin: the worker is loaded through `browser.open({ files: ['sw.js'], worker })`; `test/lib/browser.js`, which holds the page loader's own `runInContext`, is not under that rule). `test/lang.js` reads every `.js` of `src/` outside `content/` for French literals (its sweep 3b), so it reads `packs.js`, whose string literals are all English or names: it is left to the suite (call C35): it took 749 s on the performance threads on a proof copy, beside a full suite and other work of this writing (last line `40815 contrôles, LANGUE CONFORME`), more than the four minutes of a foreground command, so no step runs it (G35). `test/hooks.js` reads the last line of `test/run-all.sh`, which this task leaves alone; `test/spoken.js` counts every `say(` of `src/` (the new module has none); `test/helpers.js` and `test/firstrun.js` (it uses `blobs`) play `browser.js`; `test/player.js` and `test/recordings.js` read what task 5 and task 4 wrote: Step 6 runs each, unchanged.
- **Not proved here.** A real Cache Storage and a real `crypto.subtle` digest, whose timing the double does not have (the digest ends a turn later on another thread): task 9's pass in Edge, which waits until the doctor shows every recording stored, goes offline and plays. A real quota, whether `persist()` is granted and whether the browser drops the cache: the phone check, with the doctor's second line. How long `stored(text)` takes when it reads a kept pack of megabytes at each call: the doctor's third line, at the first button of the phone check's row 1 (call C41, point 3). What the host answers to a request for a whole pack (a 200 with the whole body is assumed; a 206 would be refused by the length check and stop the queue): the preview, at the gate.
- **The proof.** Copy `$T/proofs/fix-6-r1b`: the base `c25b166`, the patches of tasks 1 to 5 (`task-4.patch`, sha256 `6434a71be9f7bcef9429f35de6a3fc8fd84833d767a014d23a48699565522058`, 511 recordings; `task-5.patch`, sha256 `4773db64945ae290d5b4bade4d74404a0d6645ab89c5aab89e96493c2a622a53`) and `sh build.sh`, then this commit, its code blocks extracted from this text by a script. The first version of the commit (`task-6.patch.v1`: 84 checks, 29 rows) was proved on `$T/proofs/t6-store3`; a fix round then pinned the claims of the Interfaces and of these Notes that no check pinned (23 checks, rows 30 to 48). On the performance threads, beside other work of this writing, a full suite for part of the time: `node test/store.js .` 2.5 s, `TOUT PASSE : 107 vérifications`, the same in 9 runs in a row; red on the tree of Step 2 (the doubles and the test over the old `src/` and the old `sw.js`): `22 ÉCHEC(S) sur 40`, process code 1; after Step 3, before Step 4: `9 ÉCHEC(S) sur 107`; the 49 mutations of Step 5 each failed the block they name (the other mutation tried, removing `if (r.status !== 200) throw …` in `fetchPack`, changes nothing the suite can see, because the length check rejects a 404's empty body first: it is not a row); `test/helpers.js`, `test/firstrun.js`, `test/player.js` (118 checks, unchanged), `test/spoken.js` (44), `test/recordings.js` and `test/hooks.js` (34 s) stayed green; the first lines of `node test/smoke.js .` (`timeout 120`, status 124 as it must be) printed its `syntax` line `48 sources in SRC and 1 copied to dist/ (sw.js) from build.sh: no var, no ?.` and its `suites` line `25 files`, no `FAIL` (this round changed only `test/store.js`; the first version ran `smoke.js` whole on the same code: `ALL CHECKS PASSED`, 400 s); `node test/lang.js .` 749 s, `40815 contrôles, LANGUE CONFORME` (a full suite of this writing ran beside it the whole time), measured on the first version, whose `src/` is this one's. The last change, a pack fetched with `cache: 'no-store'` (one argument in `fetchPack`, one comparison in `test/store.js`, row 49), was proved on a copy of its own, `$T/proofs/sr-6-fixer` (base, tasks 1 to 5, this commit as it stood, then the change; `task-6.patch`, 55,680 bytes, sha256 `6f88f6b0571239d2c92ea425fd40ef03967c13d0b2cfdf18bd928330b231d46a`): `node test/store.js .` `TOUT PASSE : 107 vérifications`; row 49 and row 8 each print one `FAIL` line, the first being the table's; `node test/smoke.js .` whole, `ALL CHECKS PASSED`, 420 s on the performance threads; `test/helpers.js`, `test/firstrun.js`, `test/player.js` (118), `test/spoken.js` (44), `test/recordings.js` and `test/hooks.js` (42 s) green. The copy has neither `.cache` nor `tools/audio/node_modules`, which is the proof that the suite needs neither. The part's code blocks are the copy's files, inlined by a script.

- [ ] **Step 1: The doubles in `test/lib/browser.js`.** Not a behaviour change for any existing suite: every double is behind `opts.recordings.store` or `opts.worker`. First record the baseline: `node test/player.js . | tail -1 > <WS>/tmp/t6-player.txt`. Then, four edits:
  1. In the header comment's list of `B.…` fields, the last line starts `     B.recordings` and ends with ` */`: move that closing ` */` to the end of a new line below it, which reads (with its leading spaces) ``     B.worker        les doubles d'un worker (voir fakeWorker) — si `worker` est donné */``.
  2. Right before the comment `/* L'ordre de chargement est celui de build.sh`, insert this block and one blank line after it (its comment is the documentation of the fields):
  ```js
  /* Le stockage et le worker, sur demande seulement : opts.recordings.store (avec fakeRecordings) et opts.worker. Aucune suite
     existante ne les demande. Les clés d'un cache sont les chemins depuis la racine du site (« audio/a.pack », « index.html »),
     qu'on les donne relatifs ou absolus ; une réponse est lue autant de fois qu'on veut.

     opts.recordings.store    true, ou { data, persist, persisted, storage, crypto } ; B.recordings gagne :
         data          Map : nom du cache → Map(chemin → réponse). Le donner à une seconde page, c'est la recharger : les
                       paquets gardés survivent (comme idb)
         caches        window.caches : open, has, delete, keys, match ; un cache : match, put (un 206 est refusé, comme le
                       vrai), delete, keys (→ [{ url }]), addAll
         persistCalls  combien de fois navigator.storage.persist() a été appelé
         online(on)    coupe (false) ou rend (true) le réseau : navigator.onLine, l'événement offline ou online, et fetch qui
                       échoue tant qu'il est coupé (l'appel est compté dans fetches)
       et la page gagne Response, navigator.storage et crypto.subtle (le SHA-256 de Node, rendu dans le tour). Dans store :
         persist       ce que répond persist() : true (défaut), false, ou 'reject'  ; persisted : la valeur de départ de
                       persisted() (défaut false) ; storage: false : pas de navigator.storage ; crypto: false : pas de crypto.subtle
     opts.worker              true, ou { data, network } ; B.worker :
         data, caches  comme ci-dessus, et le worker les voit comme window.caches (un worker n'a pas de page)
         network       (url) → réponse ; défaut : le réseau est coupé. response(body, status) en fait une
         requests      les URL que le worker a demandées au réseau
         fire(type, init)  distribue un événement (install, activate, fetch…) avec { waitUntil, respondWith, …init } ; rend une
                       promesse de { answered, response } une fois les waitUntil finis. fire('fetch', { request: { url, method } }) */
  function fakeResponse(body, init) {
    init = init || {};
    const bytes = body == null ? Buffer.alloc(0) : typeof body === 'string' ? Buffer.from(body)
      : ArrayBuffer.isView(body) ? Buffer.from(body.buffer, body.byteOffset, body.byteLength) : Buffer.from(body);
    const headers = {};
    Object.keys(init.headers || {}).forEach(k => { headers[k.toLowerCase()] = init.headers[k]; });
    const status = init.status || 200;
    return {
      status, ok: status >= 200 && status < 300, bytes, headers: { get: n => headers[String(n).toLowerCase()] || null },
      clone: () => fakeResponse(bytes, init),
      arrayBuffer: () => Promise.resolve(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)),
      json: () => Promise.resolve(JSON.parse(bytes.toString('utf8'))),
      text: () => Promise.resolve(bytes.toString('utf8'))
    };
  }
  function fakeCaches(data, net) {
    const key = r => String(r && r.url !== undefined ? r.url : r).replace(/^https?:\/\/[^\/]+\//, '').replace(/^\.\//, '');
    const cache = name => {
      if (!data.has(name)) data.set(name, new Map());
      const m = data.get(name);
      return {
        match: r => Promise.resolve(m.has(key(r)) ? m.get(key(r)).clone() : undefined),
        put: (r, res) => {
          if (res.status === 206) return Promise.reject(new TypeError('Cache.put() ne garde pas un 206'));
          m.set(key(r), res.clone());
          return Promise.resolve();
        },
        delete: r => Promise.resolve(m.delete(key(r))),
        keys: () => Promise.resolve(Array.from(m.keys()).map(url => ({ url }))),
        addAll: urls => Promise.all(urls.map(u => net(u))).then(rs => { urls.forEach((u, i) => m.set(key(u), rs[i].clone())); })
      };
    };
    return {
      open: name => Promise.resolve(cache(name)),
      has: name => Promise.resolve(data.has(name)),
      delete: name => Promise.resolve(data.delete(name)),
      keys: () => Promise.resolve(Array.from(data.keys())),
      match: r => {
        for (const m of data.values()) if (m.has(key(r))) return Promise.resolve(m.get(key(r)).clone());
        return Promise.resolve(undefined);
      }
    };
  }
  function fakeStore(cfg, R, ctx, listeners) {
    cfg = cfg === true ? {} : cfg;
    let up = true, persisted = !!cfg.persisted;
    R.data = cfg.data || new Map();
    R.persistCalls = 0;
    ctx.caches = R.caches = fakeCaches(R.data, () => Promise.reject(new TypeError('Failed to fetch')));
    ctx.Response = function (body, init) { return fakeResponse(body, init); };
    if (cfg.crypto !== false) {
      const buf = d => (ArrayBuffer.isView(d) ? Buffer.from(d.buffer, d.byteOffset, d.byteLength) : Buffer.from(d));
      /* Le SHA-256 de Node, rendu dans le tour même : le digest de webcrypto finit sur un autre fil, un tour plus tard, et un test
         qui attend la fin de la file par des tours de boucle y serait aléatoire. */
      ctx.crypto = { subtle: { digest: (alg, d) => {
        if (!/^sha-?256$/i.test(String(alg))) return Promise.reject(new Error('seul SHA-256 est simulé'));
        const h = require('crypto').createHash('sha256').update(buf(d)).digest();
        return Promise.resolve(h.buffer.slice(h.byteOffset, h.byteOffset + h.length));
      } } };
    }
    if (cfg.storage !== false) {
      ctx.navigator.storage = {
        persisted: () => Promise.resolve(persisted),
        persist: () => {
          R.persistCalls++;
          if (cfg.persist === 'reject') return Promise.reject(new Error('persist'));
          persisted = cfg.persist !== false;
          return Promise.resolve(persisted);
        }
      };
    }
    const fetch0 = R.fetch;
    R.fetch = ctx.fetch = (url, init) => {
      if (up) return fetch0(url, init);
      const h = (init && init.headers) || {};
      R.fetches.push({ url: String(url), range: h.Range || h.range || null, cache: (init && init.cache) || null });
      return Promise.reject(new TypeError('Failed to fetch'));
    };
    R.online = on => {
      up = !!on; ctx.navigator.onLine = up;
      (listeners[up ? 'online' : 'offline'] || []).slice().forEach(f => f({ type: up ? 'online' : 'offline' }));
    };
  }
  function fakeWorker(cfg, ctx, listeners) {
    cfg = cfg === true ? {} : cfg;
    const W = { data: cfg.data || new Map(), requests: [], network: cfg.network || (() => Promise.reject(new TypeError('Failed to fetch'))) };
    W.response = (body, status) => fakeResponse(body, { status });
    const net = r => { const u = String(r && r.url !== undefined ? r.url : r); W.requests.push(u); return Promise.resolve().then(() => W.network(u)); };
    ctx.caches = W.caches = fakeCaches(W.data, net);
    ctx.fetch = net; ctx.URL = URL;
    ctx.clients = { claim: () => Promise.resolve() };
    ctx.skipWaiting = () => Promise.resolve();
    W.fire = (type, init) => {
      const waited = [];
      let answered = false, answer = null;
      const ev = Object.assign({ type, waitUntil: p => { waited.push(Promise.resolve(p)); }, respondWith: p => { answered = true; answer = Promise.resolve(p); } }, init);
      (listeners[type] || []).slice().forEach(f => f(ev));
      return Promise.all(waited).then(() => (answered ? answer.then(response => ({ answered, response })) : { answered, response: null }));
    };
    return W;
  }
  ```
  3. In `open()`'s doc comment, right before the line `     config     window.NL_CONFIG ; supabase : window.supabase */`, add:
  ```js
       recordings.store  true ou { data, persist, persisted, storage, crypto } → Cache Storage, Response, navigator.storage, crypto.subtle,
                  B.recordings.online(on) (voir fakeStore) ; absent, la page n'a rien de tout cela
       worker     true ou { data, network } → caches, fetch, clients, skipWaiting, URL et B.worker (voir fakeWorker), pour files: ['sw.js']
  ```
  4. Right before the comment `/* iOS expose l'API même là où elle ne marche pas : le stub aussi. */`, insert:
  ```js
    if (R && opts.recordings.store) fakeStore(opts.recordings.store, R, ctx, listeners);
    const W = opts.worker ? fakeWorker(opts.worker, ctx, listeners) : null;
  ```
  and add `, worker: W` after `recordings: R` in the object `open()` returns.

  Run `node test/helpers.js .` (last line `ALL CHECKS PASSED`), `node test/firstrun.js .` (`FIRST RUN IS CLEAN`, the suite that uses `blobs`) and `node test/player.js . | tail -1 | cmp - <WS>/tmp/t6-player.txt`, which prints nothing: all three unchanged.

- [ ] **Step 2: `test/store.js`, red.** Create the file with this content, and add to `test/run-all.sh`, right after the line `node test/player.js "$ROOT"`, the line `node test/store.js "$ROOT"` (nothing after the final `echo`, whose line stays the last). Each block name says what it pins.
  ```js
  /* Les paquets gardés sur l'appareil (NL.packs, src/core/packs.js, tâche 6) et le service worker (sw.js) : la page jouée avec
     des doubles, sans réseau, sans son et sans outil de son (D90). Les paquets sont des faux, écrits ici dans un dossier
     temporaire, avec le vrai SHA-256 de leurs octets : la suite ne lit ni .cache, ni tools/audio/node_modules, et ne compte
     aucun enregistrement versionné.

     Ce qu'elle voit : l'ordre de la file (compose() d'abord), la reprise après un rechargement, les paquets que l'index ne
     nomme plus, un paquet de mauvaise longueur ou de mauvais SHA-256, un paquet qui manque ou un réseau qui tombe (la file
     s'arrête, « online » la relance), la page hors ligne avec et sans paquets, sans Cache Storage, persist() une seule fois,
     les autres caches nettoyés, un magasin qui échoue (le lecteur passe à la plage), ce que listen() et index() rendent, la
     longueur seule sans crypto.subtle, et le worker : vlaams-v3, rien sous audio/, vlaams-audio gardé. Ce qu'elle ne voit pas : un vrai Safari, un vrai quota, un vrai Cache Storage.
       node test/store.js . */
  const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
  const browser = require('./lib/browser');
  const ROOT = path.resolve(process.argv[2] || '.');

  let fails = 0, checks = 0;
  const ok = (c, m) => { checks++; if (!c) { console.log('  FAIL: ' + m); fails++; } };
  const flush = () => new Promise(r => setImmediate(r));
  const settle = async () => { for (let i = 0; i < 20; i++) await flush(); };
  const same = (a, b) => !!a && Buffer.compare(Buffer.from(a), b) === 0;

  /* Cinq faux paquets de trois textes (octets qui ne sont pas du MP3), dans l'ordre donné pour index.json. */
  const UNIT = { overleven: 'overleven', ikengij: 'ikengij', tijd: 'tijd', scenarios: null, rest: null };
  function fixture(names) {
    const f = { dir: fs.mkdtempSync(path.join(os.tmpdir(), 'vlaams-store-')), packs: [], by: {}, bytes: {} };
    f.text = (name, i) => name + ' regel ' + i;
    const make = (name, salt) => {
      const parts = [], recordings = [];
      let at = 0;
      const h = Array.from(name).reduce((n, c) => n + c.charCodeAt(0), 0);     // des octets propres à chaque paquet
      [0, 1, 2].forEach(i => {
        const b = Buffer.alloc(24 + 5 * i + salt + (h % 7), (h + i + salt) % 200 + 0x20);
        b[0] = 0xFF; b[1] = 0xFB;
        f.bytes[f.text(name, i)] = b; parts.push(b); recordings.push([f.text(name, i), at, b.length]); at += b.length;
      });
      const all = Buffer.concat(parts), sha = crypto.createHash('sha256').update(all).digest('hex');
      const file = name + '.' + sha.slice(0, 8) + '.pack';
      fs.writeFileSync(path.join(f.dir, file), all);
      return { file, unit: UNIT[name], bytes: all.length, sha256: sha, recordings };
    };
    f.save = () => fs.writeFileSync(path.join(f.dir, 'index.json'), JSON.stringify({ version: 1, voice: 'fixture', packs: f.packs }));
    (names || Object.keys(UNIT)).forEach(n => { f.by[n] = make(n, 0); f.packs.push(f.by[n]); });
    f.save();
    f.url = name => 'audio/' + f.by[name].file;
    f.edit = (name, fn) => { fn(f.by[name]); f.save(); };
    f.replace = name => { const i = f.packs.indexOf(f.by[name]); f.by[name] = make(name, 9); f.packs[i] = f.by[name]; f.save(); };
    f.remove = name => { f.packs = f.packs.filter(p => p !== f.by[name]); f.save(); };
    return f;
  }

  const VOICES = [{ name: 'Nathalie', lang: 'nl-BE', localService: true }];
  function page(f, extra) {
    const B = browser.open(Object.assign({
      root: ROOT, seed: browser.SEED, timers: 'held', now: 1e12, voices: VOICES, skip: [browser.APP],
      recordings: { folder: f.dir, store: true }, config: { recordings: true }
    }, extra));
    B.say = (t, o) => B.NL.speech.say(t, o);
    B.heard = () => B.spoken.map(s => s.text);
    return B;
  }
  /* Une seconde page sur les mêmes paquets gardés : un rechargement. */
  const reload = (f, A, extra) => page(f, Object.assign({ recordings: { folder: f.dir, store: { data: A.recordings.data } } }, extra));
  const packUrls = B => B.recordings.fetches.map(x => x.url).filter(u => /\.pack$/.test(u));
  const keptFiles = B => Array.from(B.recordings.data.get('vlaams-audio') || new Map()).map(e => e[0]).filter(k => /\.pack$/.test(k));
  const stem = u => u.replace(/^audio\//, '').replace(/\.[0-9a-f]{8}\.pack$/, '');
  const online = B => { const n = B.NL.packs.count(); return n.stored + '/' + n.total; };

  const blocks = [];
  const block = (name, fn) => blocks.push({ name, fn });

  block('sans drapeau ou sans Cache Storage : rien n\'est demandé ni gardé, les enregistrements jouent par plage', async () => {
    const f = fixture();
    for (const [what, extra] of [['sans drapeau', { config: {} }], ['sans Cache Storage', { recordings: { folder: f.dir } }]]) {
      const B = page(f, extra);
      await B.NL.packs.start();
      const R = B.recordings;
      ok(R.fetches.length === 0 && (!R.data || R.data.size === 0) && !R.persistCalls, what + ' : start() a demandé ou gardé quelque chose : ' + JSON.stringify(R.fetches));
      ok(online(B) === '0/0' && B.NL.packs.persisted() === null && await B.NL.packs.stored(f.text('rest', 0)) === null, what + ' : count() ' + online(B));
    }
    { /* des paquets gardés, mais le drapeau éteint : stored() ne les rend pas, count() n'a pas de total */
      const A = page(f); await A.NL.packs.start();
      const N = reload(f, A, { config: {} });
      await N.NL.packs.start();
      ok(N.recordings.fetches.length === 0 && N.recordings.persistCalls === 0 && online(N) === '0/0' && await N.NL.packs.stored(f.text('rest', 0)) === null,
        'sans drapeau, avec des paquets gardés : ' + online(N) + ', ' + N.recordings.fetches.length + ' demande(s)');
    }
    const B = page(f, { recordings: { folder: f.dir } });
    ok(B.ctx.caches === undefined && B.ctx.navigator.storage === undefined, 'la page sans store a Cache Storage');
    ok(await B.NL.recordings.load() === true, 'sans Cache Storage, la table ne vient pas du réseau');
    B.say(f.text('rest', 1)); await flush();
    const el = B.recordings.elements[0], rg = B.recordings.fetches[1];
    ok(el && same(el.plays[0].bytes, f.bytes[f.text('rest', 1)]) && /^bytes=\d+-\d+$/.test(rg.range), 'sans Cache Storage, pas de lecture par plage : ' + JSON.stringify(rg));
    el.start();
    ok(B.NL.recordings.last().source === 'range', 'la source sans Cache Storage : ' + B.NL.recordings.last().source);
  });

  block('l\'ordre : l\'unité de compose() d\'abord, les paquets sans unité, puis le cours', async () => {
    const f = fixture(['scenarios', 'rest', 'tijd', 'ikengij', 'overleven']);
    const B = page(f);
    const real = B.NL.srs.compose, asked = [];
    B.NL.srs.compose = (...a) => { asked.push(a.join(',')); return real(...a); };
    const c = real('vandaag'), units = Array.from(new Set(c.due.concat(c.fresh).map(i => i.unit)));
    ok(units.join() === 'overleven', 'la séance d\'une page neuve ne vient plus de l\'unité 1 : ' + units.join());
    const written = JSON.stringify([B.store, B.idb]);
    await B.NL.packs.start();
    ok(JSON.stringify([B.store, B.idb]) === written, 'la file écrit dans le stockage de la page : ' + JSON.stringify(B.store));
    ok(JSON.stringify(packUrls(B).map(stem)) === '["overleven","scenarios","rest","ikengij","tijd"]', 'l\'ordre de la file : ' + JSON.stringify(packUrls(B).map(stem)));
    ok(asked.length === 1 && asked[0] === 'vandaag', 'la file n\'a pas demandé compose(\'vandaag\') une fois : ' + JSON.stringify(asked));
    const first = B.recordings.fetches[0];
    ok(first.url === 'audio/index.json' && first.cache === 'no-store' && first.range === null && packUrls(B).every(u => B.recordings.fetches.find(x => x.url === u).cache === 'no-store'), 'l\'index d\'abord, sans cache : ' + JSON.stringify(first));
    ok(online(B) === '15/15', 'count() après la file : ' + online(B));
    const keptIndex = await B.recordings.caches.match('audio/index.json');
    ok(keptIndex && JSON.stringify(await keptIndex.json()) === fs.readFileSync(path.join(f.dir, 'index.json'), 'utf8'), 'l\'index n\'est pas gardé tel quel');
    { /* une unité que le cours ne connaît pas passe en dernier, et deux paquets d'une même unité gardent l'ordre de l'index */
      const g = fixture(['tijd', 'scenarios', 'overleven', 'rest', 'ikengij']);
      g.edit('tijd', p => { p.unit = 'nergens'; });
      g.edit('scenarios', p => { p.unit = 'overleven'; });
      const C = page(g);
      await C.NL.packs.start();
      ok(JSON.stringify(packUrls(C).map(stem)) === '["scenarios","overleven","rest","ikengij","tijd"]', 'l\'ordre avec une unité inconnue et une égalité : ' + JSON.stringify(packUrls(C).map(stem)));
    }
  });

  block('la reprise : un rechargement au milieu de la file ne refait pas les paquets gardés', async () => {
    const f = fixture();
    const A = page(f);
    A.NL.packs.listen(() => { if (A.NL.packs.count().stored >= 6) A.recordings.fail.pack = 'reject'; });
    await A.NL.packs.start();
    ok(online(A) === '6/15' && keptFiles(A).length === 2 && packUrls(A).length === 3, 'la file ne s\'arrête pas à la coupure : ' + online(A) + ', ' + packUrls(A).length + ' demande(s)');
    const B = reload(f, A);
    await B.NL.packs.start();
    ok(JSON.stringify(packUrls(B).map(stem)) === '["rest","ikengij","tijd"]' && online(B) === '15/15', 'la reprise : ' + JSON.stringify(packUrls(B).map(stem)) + ', ' + online(B));
  });

  block('un index qui change : les paquets qu\'il ne nomme plus sortent, les autres restent', async () => {
    const f = fixture();
    const A = page(f); await A.NL.packs.start();
    const old = f.by.tijd.file;
    f.replace('tijd');
    const B = reload(f, A); await B.NL.packs.start();
    ok(keptFiles(B).length === 5 && keptFiles(B).indexOf('audio/' + old) < 0 && keptFiles(B).indexOf(f.url('tijd')) >= 0, 'après le remplacement : ' + keptFiles(B).join());
    ok(JSON.stringify(packUrls(B)) === JSON.stringify([f.url('tijd')]) && online(B) === '15/15', 'seul le paquet nouveau est demandé : ' + JSON.stringify(packUrls(B)));
    f.remove('rest');
    const C = reload(f, B); await C.NL.packs.start();
    ok(keptFiles(C).length === 4 && packUrls(C).length === 0 && online(C) === '12/12', 'un paquet sorti de l\'index reste gardé : ' + keptFiles(C).length + ', ' + online(C));
    const kept = await C.recordings.caches.match('audio/index.json');
    ok(JSON.stringify(await kept.json()) === fs.readFileSync(path.join(f.dir, 'index.json'), 'utf8'), 'l\'index gardé n\'est pas le nouveau');
  });

  block('un paquet qui échoue n\'est pas gardé et arrête la file ; « online » la relance', async () => {
    for (const [what, bad, fix] of [['longueur', p => { p.bytes += 1; }, p => { p.bytes -= 1; }],
                                     ['sha256', p => { p.sha256 = '0'.repeat(64); }, null]]) {
      const f = fixture();
      const good = f.by.scenarios.sha256;
      f.edit('scenarios', bad);
      const B = page(f);
      await B.NL.packs.start();
      ok(JSON.stringify(packUrls(B).map(stem)) === '["overleven","scenarios"]' && keptFiles(B).length === 1 && online(B) === '3/15', 'paquet de mauvaise ' + what + ' : ' + JSON.stringify(packUrls(B).map(stem)) + ', ' + online(B));
      f.edit('scenarios', fix || (p => { p.sha256 = good; }));
      B.recordings.online(true); await settle();
      ok(online(B) === '15/15' && packUrls(B).length === 6, 'après « online » (' + what + ') : ' + online(B) + ', ' + packUrls(B).length + ' demande(s)');
    }
    for (const mode of ['404', 'reject']) {
      const f = fixture();
      const B = page(f);
      B.recordings.fail.pack = mode;
      await B.NL.packs.start();
      ok(packUrls(B).length === 1 && online(B) === '0/15', 'paquet ' + mode + ' : ' + packUrls(B).length + ' demande(s), ' + online(B));
      B.recordings.fail.pack = null; B.recordings.online(true); await settle();
      ok(online(B) === '15/15', 'après « online » (' + mode + ') : ' + online(B));
    }
    { /* une file en cours n'est pas doublée par « online », et la requête de chaque paquet part une fois */
      const f = fixture();
      const B = page(f);
      B.recordings.fail.pack = 'hold';
      const done = B.NL.packs.start();
      await flush(); B.recordings.online(true); B.recordings.online(true);
      for (let i = 0; i < 40; i++) { await flush(); B.recordings.release(); }
      await done;
      ok(packUrls(B).length === 5 && B.recordings.fetches.filter(x => x.url === 'audio/index.json').length === 2 && online(B) === '15/15', 'la file en cours est doublée : ' + packUrls(B).length + ' paquet(s), ' + online(B));
    }
  });

  block('hors ligne : rien de gardé, la voix de l\'appareil ; paquets gardés, la table et les octets viennent du magasin', async () => {
    const f = fixture();
    const N = page(f);
    N.recordings.online(false);
    await N.NL.packs.start();
    ok(N.recordings.fetches.length === 0 && online(N) === '0/0', 'hors ligne, la file demande au réseau : ' + N.recordings.fetches.length);
    ok(await N.NL.recordings.load() === false, 'hors ligne et sans rien de gardé, la table existe');
    N.say(f.text('rest', 0)); await flush();
    ok(N.heard()[0] === f.text('rest', 0) && N.recordings.elements.length === 0, 'hors ligne et sans paquet, la voix de l\'appareil ne parle pas : ' + JSON.stringify(N.heard()));

    /* La coupure qui finit : « online » relance la file, qui relit la table que le lecteur n'avait pas pu lire. */
    N.recordings.online(true); await settle();
    ok(N.NL.recordings.has(f.text('rest', 0)) && online(N) === '15/15', 'après « online », la table n\'est pas relue : ' + online(N));

    const A = page(f); await A.NL.packs.start();
    A.recordings.data.get('vlaams-audio').delete(f.url('rest'));
    const B = reload(f, A);
    B.recordings.online(false);
    ok(await B.NL.recordings.load() === true, 'hors ligne, la table gardée ne sert pas');
    await B.NL.packs.start();
    ok(online(B) === '12/15', 'hors ligne, count() : ' + online(B));
    const t = f.text('scenarios', 1);
    B.say(t); await flush();
    const el = B.recordings.elements[0];
    ok(el && same(el.plays[0].bytes, f.bytes[t]) && B.recordings.fetches.every(x => x.range === null), 'hors ligne, les octets ne viennent pas du paquet gardé');
    el.start();
    ok(B.NL.recordings.last().source === 'stored', 'la source d\'un paquet gardé : ' + B.NL.recordings.last().source);
    B.say(f.text('rest', 2)); await flush();
    ok(B.heard()[0] === f.text('rest', 2) && B.recordings.elements[0].plays.length === 1, 'hors ligne, un texte dont le paquet manque : ' + JSON.stringify(B.heard()));
    /* La table prise au magasin n'est pas définitive : une fois en ligne, load() redemande le réseau. */
    const C = reload(f, A);
    C.recordings.online(false); await C.NL.recordings.load(); C.recordings.online(true);
    const n0 = C.recordings.fetches.length;
    await C.NL.recordings.load();
    ok(C.recordings.fetches.length === n0 + 1 && C.recordings.fetches[n0].url === 'audio/index.json', 'load() en ligne ne redemande pas l\'index après une table gardée');
    const D = reload(f, A);   // une page où NL.packs n'existe pas : le lecteur seul, comme la page de smoke.js
    D.recordings.online(false); D.NL.packs = undefined;
    ok(await D.NL.recordings.load() === false, 'sans NL.packs, load() hors ligne ne rend pas false');
  });

  block('le magasin qui échoue : stored() ne rejette jamais, le lecteur passe à la plage', async () => {
    const f = fixture();
    const A = page(f); await A.NL.packs.start();
    const cases = [
      ['stored rejette', B => { B.NL.packs.stored = () => Promise.reject(new Error('x')); }],
      ['stored lève', B => { B.NL.packs.stored = () => { throw new Error('x'); }; }],
      ['le cache ne s\'ouvre pas', B => { B.recordings.caches.open = () => Promise.reject(new Error('x')); }],
      ['stored rend autre chose qu\'octets', B => { B.NL.packs.stored = () => Promise.resolve(undefined); }]
    ];
    for (const [i, [what, sabotage]] of cases.entries()) {
      const B = reload(f, A);
      await B.NL.recordings.load();
      sabotage(B);
      const t = f.text('tijd', i % 3);
      B.say(t); await flush();
      const el = B.recordings.elements[0];
      ok(el && same(el.plays[0].bytes, f.bytes[t]) && B.heard().length === 0, what + ' : le lecteur ne joue pas la plage : ' + JSON.stringify(B.heard()));
      el.start();
      ok(B.NL.recordings.last().source === 'range', what + ' : la source est ' + B.NL.recordings.last().source);
    }
    const B = reload(f, A);
    await B.NL.packs.start();
    B.recordings.caches.open = () => Promise.reject(new Error('x'));
    ok(await B.NL.packs.stored(f.text('ikengij', 2)) === null, 'stored() rejette quand le cache ne s\'ouvre pas');
    B.recordings.caches.open = (n) => A.recordings.caches.open(n);
    const bytes = await B.NL.packs.stored(f.text('ikengij', 2));
    ok(same(bytes, f.bytes[f.text('ikengij', 2)]) && await B.NL.packs.stored('niet in de tabel') === null && await B.NL.packs.stored(f.text('ikengij', 2).slice(0, -1)) === null, 'stored() rend les octets du texte, null pour un texte absent ou qui n\'est que le début d\'un autre');
    A.recordings.data.get('vlaams-audio').set(f.url('ikengij'), B.ctx.Response(Buffer.alloc(5)));
    ok(await B.NL.packs.stored(f.text('ikengij', 2)) === null, 'un paquet gardé tronqué donne des octets');
  });

  block('persist() : une seule fois par chargement, et seulement si le navigateur ne garde pas déjà', async () => {
    const cases = [['accordé', {}, 1, true], ['déjà gardé', { persisted: true }, 0, true], ['refusé', { persist: false }, 1, false],
      ['échoue', { persist: 'reject' }, 1, false], ['sans l\'API', { storage: false }, 0, null]];
    for (const [what, cfg, calls, value] of cases) {
      const f = fixture();
      const B = page(f, { recordings: { folder: f.dir, store: cfg } });
      await B.NL.packs.start(); await B.NL.packs.start(); B.recordings.online(true); await settle();
      ok(B.recordings.persistCalls === calls && B.NL.packs.persisted() === value, 'persist() ' + what + ' : ' + B.recordings.persistCalls + ' appel(s), persisted() ' + B.NL.packs.persisted());
      ok(online(B) === '15/15', 'persist() ' + what + ' : la file ne va pas à son terme : ' + online(B));
    }
  });

  block('les autres caches : les entrées audio/ en sortent après chaque paquet, le reste y reste', async () => {
    const f = fixture();
    const B = page(f);
    const seed = async (cache, url) => (await B.recordings.caches.open(cache)).put(url, B.ctx.Response('x'));
    await seed('vlaams-v2', 'https://vlaams.example/audio/vieux.pack'); await seed('vlaams-v2', 'https://vlaams.example/index.html');
    await seed('vlaams-v3', 'audio/index.json'); await seed('vlaams-v3', 'index.html');
    let seen = null;   // les autres caches, vus par l'écouteur dès que le premier paquet est gardé
    const off = B.NL.packs.listen(() => { if (seen === null && B.NL.packs.count().stored >= 3) { seen = Array.from(B.recordings.data.get('vlaams-v2').keys()).join(); B.recordings.fail.pack = 'hold'; off(); } });
    const done = B.NL.packs.start();
    await settle();
    ok(seen === 'index.html', 'l\'écouteur est appelé avant que les autres caches soient nettoyés : ' + seen);
    const keys = async n => (await (await B.recordings.caches.open(n)).keys()).map(k => k.url).join();
    ok(await keys('vlaams-v2') === 'index.html' && await keys('vlaams-v3') === 'index.html', 'après le premier paquet : ' + await keys('vlaams-v2') + ' | ' + await keys('vlaams-v3'));
    ok(keptFiles(B).length === 1, 'la file n\'attend pas le deuxième paquet : ' + keptFiles(B).length);
    B.recordings.fail.pack = null; B.recordings.release(); await done;
    ok(online(B) === '15/15' && Array.from(await B.recordings.caches.keys()).sort().join() === 'vlaams-audio,vlaams-v2,vlaams-v3', 'à la fin : ' + online(B));
  });

  block('listen() : sans argument, après la table, chaque paquet et persist() ; son retour l\'arrête ; start() attend persist()', async () => {
    const f = fixture();
    { /* persist() seul : hors ligne, rien de gardé, la file n'a rien d'autre à dire */
      const N = page(f), seen = [];
      N.recordings.online(false);
      N.NL.packs.listen((...a) => seen.push([a.length, N.NL.packs.persisted()]));
      await N.NL.packs.start();
      ok(JSON.stringify(seen) === '[[0,true]]', 'listen() après persist() : ' + JSON.stringify(seen));
    }
    { /* la table lue puis la table du réseau, l'ancien paquet déjà jeté, puis le paquet gardé */
      const A = page(f); await A.NL.packs.start();
      f.replace('tijd');
      const B = reload(f, A, { recordings: { folder: f.dir, store: { data: A.recordings.data, storage: false } } }), seen = [];
      B.NL.packs.listen(() => seen.push(online(B) + ':' + keptFiles(B).length));
      await B.NL.packs.start();
      ok(JSON.stringify(seen) === '["15/15:5","12/15:4","15/15:5"]', 'listen() après la table, puis le paquet : ' + JSON.stringify(seen));
    }
    { /* le retour de listen() l'arrête */
      const C = page(f); let n = 0;
      const off = C.NL.packs.listen(() => { n++; });
      await C.NL.packs.start();
      const n1 = n; off();
      await C.NL.packs.start();
      ok(n1 > 0 && n === n1, 'listen() après son arrêt : ' + n1 + ' puis ' + n);
    }
    { /* start() ne rend la main qu'une fois persist() répondu */
      const P = page(f);
      let release = null, finished = false;
      P.ctx.navigator.storage.persist = () => new Promise(r => { release = r; });
      const done = P.NL.packs.start().then(() => { finished = true; });
      await settle();
      ok(release !== null && !finished && P.NL.packs.persisted() === false, 'start() rend avant que persist() ait répondu : ' + finished);
      release(true); await done;
      ok(finished && P.NL.packs.persisted() === true && online(P) === '15/15', 'start() après persist() : ' + P.NL.packs.persisted() + ', ' + online(P));
    }
  });

  block('index() : celle de la mémoire une fois connue, sinon la gardée, sinon null', async () => {
    const f = fixture();
    const A = page(f);
    ok(await A.NL.packs.index() === null && A.NL.packs.persisted() === null, 'index() avant tout : ' + JSON.stringify(await A.NL.packs.index()));
    await A.NL.packs.start();
    const kept = A.recordings.data.get('vlaams-audio'), saved = kept.get('audio/index.json');
    kept.delete('audio/index.json');
    const m = await A.NL.packs.index();
    ok(m && m.packs.length === 5 && same(await A.NL.packs.stored(f.text('rest', 0)), f.bytes[f.text('rest', 0)]), 'index() ne rend pas la table connue quand le cache ne la tient plus');
    const B = reload(f, A);
    ok(await B.NL.packs.index() === null && await B.NL.packs.stored(f.text('rest', 0)) === null && online(B) === '0/0', 'index() sans table gardée : ' + JSON.stringify(await B.NL.packs.index()));
    kept.set('audio/index.json', B.ctx.Response('{"version":2}'));
    ok(await reload(f, A).NL.packs.index() === null, 'index() rend une table qui n\'est pas une table');
    kept.set('audio/index.json', saved);
    const C = reload(f, A);
    const k = await C.NL.packs.index();
    ok(k && k.packs.length === 5 && online(C) === '0/0' && same(await C.NL.packs.stored(f.text('rest', 0)), f.bytes[f.text('rest', 0)]), 'index() ne rend pas la table gardée : ' + JSON.stringify(k));
  });

  block('sans crypto.subtle : la longueur seule est vérifiée', async () => {
    const f = fixture();
    f.edit('scenarios', p => { p.sha256 = '0'.repeat(64); });
    f.edit('rest', p => { p.bytes += 1; });
    const B = page(f, { recordings: { folder: f.dir, store: { crypto: false } } });
    ok(B.ctx.crypto === undefined, 'la page a crypto.subtle malgré crypto: false');
    await B.NL.packs.start();
    ok(JSON.stringify(packUrls(B).map(stem)) === '["overleven","scenarios","rest"]' && online(B) === '6/15', 'sans crypto.subtle : ' + JSON.stringify(packUrls(B).map(stem)) + ', ' + online(B));
  });

  block('la page entière : app.js lit la table et lance la file, et sans drapeau rien ne part', async () => {
    const f = fixture();
    const B = page(f, { skip: [] });
    await settle();
    ok(B.recordings.fetches.some(x => x.url === 'audio/index.json') && online(B) === '15/15' && packUrls(B).length === 5, 'la page démarrée : ' + packUrls(B).length + ' paquet(s), ' + online(B));
    const N = page(f, { skip: [], config: {} });
    await settle();
    ok(N.recordings.fetches.length === 0 && N.recordings.data.size === 0 && N.recordings.persistCalls === 0, 'sans drapeau, la page demande ou garde : ' + N.recordings.fetches.length);
  });

  block('les doubles : ce que les tâches 7 et 9 lisent', async () => {
    const B = page(fixture());
    const caches = B.ctx.caches, c = await caches.open('a');
    await c.put('x/y', B.ctx.Response('abc', { headers: { 'Content-Type': 'text/plain' } }));
    const r = await c.match('https://vlaams.example/x/y');
    ok(r.status === 200 && r.ok && r.headers.get('content-type') === 'text/plain' && await r.text() === 'abc' && await (await c.match('x/y')).text() === 'abc', 'cache.match');
    ok(JSON.stringify(await c.keys()) === '[{"url":"x/y"}]' && JSON.stringify(await caches.keys()) === '["a"]' && await caches.has('a') && !await caches.has('b'), 'keys, has');
    let refused = null;
    await c.put('z', B.ctx.Response('', { status: 206 })).catch(e => { refused = e; });
    ok(refused && refused.name === 'TypeError' && await c.match('z') === undefined, 'cache.put d\'un 206');
    ok(await c.delete('x/y') === true && await c.delete('x/y') === false && await caches.delete('a') === true && await caches.delete('a') === false, 'delete');
    const h = await B.ctx.crypto.subtle.digest('SHA-256', new Uint8Array([97, 98, 99]));
    ok(Buffer.from(h).toString('hex') === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', 'crypto.subtle.digest');
    const heard = [];
    B.listeners.offline = (B.listeners.offline || []).concat(() => heard.push('offline'));
    B.recordings.online(false);
    let err = null;
    await B.ctx.fetch('audio/index.json', { cache: 'no-store' }).catch(e => { err = e; });
    ok(B.ctx.navigator.onLine === false && heard[0] === 'offline' && err && err.name === 'TypeError' && B.recordings.fetches.length === 1 && B.recordings.fetches[0].url === 'audio/index.json', 'online(false)');
    B.recordings.online(true);
    ok(B.ctx.navigator.onLine === true && (await B.ctx.fetch('audio/index.json')).status === 200, 'online(true)');
    ok(await B.ctx.navigator.storage.persisted() === false && await B.ctx.navigator.storage.persist() === true && await B.ctx.navigator.storage.persisted() === true && B.recordings.persistCalls === 1, 'navigator.storage');
  });

  block('sw.js : vlaams-v3, rien sous audio/, vlaams-audio gardé', async () => {
    let B;
    B = browser.open({ root: ROOT, files: ['sw.js'], worker: { network: u => B.worker.response('réseau ' + u) } });
    const W = B.worker, caches = W.caches;
    const names = async () => (await caches.keys()).sort().join();
    const keys = async n => (await (await caches.open(n)).keys()).map(k => k.url).sort().join();
    await W.fire('install');
    ok(await names() === 'vlaams-v3' && await keys('vlaams-v3') === ',icons/icon.svg,index.html,manifest.webmanifest', 'install : ' + await names() + ' | ' + await keys('vlaams-v3'));
    /* Un appareil qui passe de vlaams-v2 : un ancien cache avec des entrées audio/, et les paquets gardés. */
    const put = async (n, url) => (await caches.open(n)).put(url, W.response('x'));
    await put('vlaams-v2', 'https://vlaams.example/audio/vieux.pack'); await put('vlaams-v2', 'https://vlaams.example/index.html');
    await put('vlaams-audio', 'audio/a.pack'); await put('vlaams-audio', 'audio/index.json');
    await W.fire('activate');
    ok(await names() === 'vlaams-audio,vlaams-v3', 'activate : ' + await names());
    ok(await keys('vlaams-audio') === 'audio/a.pack,audio/index.json' && await caches.match('audio/vieux.pack') === undefined, 'activate : les paquets gardés ou les entrées audio/ d\'un ancien cache');
    /* Rien sous audio/ : le navigateur va seul au réseau (la plage lui revient), et rien n'est gardé. */
    const before = W.requests.length, sizes = async () => (await keys('vlaams-v3')) + '|' + (await keys('vlaams-audio'));
    const was = await sizes();
    for (const url of ['https://vlaams.example/audio/a.pack', 'https://vlaams.example/audio/index.json', 'https://vlaams.example/media/audio/b.pack']) {
      const out = await W.fire('fetch', { request: { url, method: 'GET', headers: { Range: 'bytes=0-9' } } });
      ok(out.answered === false && out.response === null, 'le worker répond sous audio/ : ' + url);
    }
    await settle();
    ok(W.requests.length === before && await sizes() === was, 'le worker demande ou garde sous audio/ : ' + (W.requests.length - before) + ' demande(s)');
    /* Le reste ne change pas : le réseau d'abord, la copie dans vlaams-v3. */
    for (const url of ['https://vlaams.example/app.webmanifest', 'https://vlaams.example/radio/x', 'https://vlaams.example/audioplayer/x', 'https://vlaams.example/xaudio/x']) {
      const out = await W.fire('fetch', { request: { url, method: 'GET' } });
      ok(out.answered === true && out.response.status === 200, 'le worker ne répond pas hors audio/ : ' + url);
    }
    await settle();
    ok(await keys('vlaams-audio') === 'audio/a.pack,audio/index.json' && (await keys('vlaams-v3')).indexOf('app.webmanifest') >= 0, 'une copie est allée ailleurs que vlaams-v3');
    ok(W.requests.slice(before).join() === ['app.webmanifest', 'radio/x', 'audioplayer/x', 'xaudio/x'].map(p => 'https://vlaams.example/' + p).join(), 'ce que le worker a demandé au réseau : ' + W.requests.slice(before).join());
    { /* sans réseau donné, toute demande du worker échoue ; fire() attend les waitUntil, et rend answered et response */
      const D = browser.open({ root: ROOT, files: ['sw.js'], worker: true });
      const failed = await D.worker.fire('install').then(() => null, e => e && e.name);
      ok(failed === 'TypeError' && D.worker.requests.length > 0, 'le réseau du worker par défaut : ' + failed + ', ' + D.worker.requests.length + ' demande(s)');
      let release = null, finished = false;
      D.listeners.lent = [e => e.waitUntil(new Promise(r => { release = r; }))];
      D.listeners.reponse = [e => e.respondWith(Promise.resolve('oui'))];
      const slow = D.worker.fire('lent').then(x => { finished = true; return x; });
      await settle();
      ok(release !== null && !finished, 'fire() ne rend pas la main avant waitUntil');
      release(); const out = await slow;
      ok(out.answered === false && out.response === null, 'fire() sans respondWith : ' + JSON.stringify(out));
      const ans = await D.worker.fire('reponse');
      ok(ans.answered === true && ans.response === 'oui', 'fire() avec respondWith : ' + JSON.stringify(ans));
    }
  });

  (async () => {
    process.exitCode = 1;   // un bloc qui ne finit jamais ne doit pas passer : le code ne tombe à 0 qu'à la fin
    for (const b of blocks) {
      console.log(b.name);
      try { await b.fn(); } catch (e) { ok(false, b.name + ' : ' + String(e && e.stack || e).split(String.fromCharCode(10)).slice(0, 2).join(' ')); }
    }
    console.log('\n' + (fails ? fails + ' ÉCHEC(S) sur ' + checks : 'TOUT PASSE : ' + checks + ' vérifications'));
    process.exitCode = fails ? 1 : 0;
  })();
  ```
  Run `node test/store.js .` with `src/` and `sw.js` untouched. Expected, red, with the process code 1: every block that reaches `NL.packs` fails at once, the first line being `  FAIL: sans drapeau ou sans Cache Storage : rien n'est demandé ni gardé, les enregistrements jouent par plage : TypeError: Cannot read properties of undefined (reading 'start')` followed by a stack on the same line; the block `les doubles : ce que les tâches 7 et 9 lisent` prints no `FAIL`; the block `sw.js : vlaams-v3, rien sous audio/, vlaams-audio gardé` prints nine, the first two `  FAIL: install : vlaams-v2 | ` and `  FAIL: activate : vlaams-v2`; the last line is `22 ÉCHEC(S) sur 40`. If instead the first block dies on `B.recordings.data`, or `browser.open` throws, Step 1 is incomplete.

- [ ] **Step 3: `src/core/packs.js` and its three callers.** Create `src/core/packs.js` with this content:
  ```js
  /* Les paquets d'enregistrements, gardés sur l'appareil pour jouer hors ligne (D82).
     Ils vivent dans Cache Storage, sous le seul nom « vlaams-audio » : aucune clé de stockage, aucun champ d'un
     enregistrement, pas d'IndexedDB. sw.js ne répond à rien sous audio/, et ne touche pas à ce cache.

     Sans NL_CONFIG.recordings === true, ou sans Cache Storage, start() ne fait rien : rien n'est demandé ni gardé, et les
     enregistrements se jouent par plage tant qu'on est en ligne (recordings.js). Un paquet n'est gardé qu'entier, de la
     longueur et du SHA-256 que audio/index.json donne ; un paquet qui échoue n'est pas gardé et arrête la file jusqu'au
     prochain chargement ou au prochain événement « online ». */
  NL.packs = (function () {
    'use strict';
    const NAME = 'vlaams-audio';
    const INDEX = 'audio/index.json';

    let idx = null;                    // l'index connu : celui du réseau, sinon celui qui est gardé
    let have = new Set();              // les fichiers que l'index nomme et que le cache tient
    let running = null, bound = false, asked = false, persistedNow = null;
    const fns = [];

    const on = () => !!(NL.recordings && NL.recordings.on());
    const store = () => (window.caches && typeof window.caches.open === 'function' ? window.caches : null);
    const online = () => !(typeof navigator !== 'undefined' && navigator.onLine === false);
    const tell = () => { fns.slice().forEach(f => { try { f(); } catch (e) {} }); };
    const open = () => store().open(NAME);
    const valid = ix => !!ix && ix.version === 1 && Array.isArray(ix.packs) &&
      ix.packs.every(p => p && typeof p.file === 'string' && typeof p.bytes === 'number' && Array.isArray(p.recordings));

    /* L'index gardé, ou null. */
    const readKept = c => c.match(INDEX).then(r => (r ? r.json() : null)).then(ix => (valid(ix) ? ix : null), () => null);
    function index() {
      if (idx) return Promise.resolve(idx);
      if (!store()) return Promise.resolve(null);
      return open().then(readKept).catch(() => null);
    }

    /* Adopter un index, jeter les paquets qu'il ne nomme plus, compter ceux que le cache tient. */
    function adopt(c, ix) {
      idx = ix;
      const named = new Set(ix.packs.map(p => p.file));
      return c.keys().then(ks => {
        have = new Set();
        return Promise.all(ks.map(k => {
          const m = /(?:^|\/)audio\/([^\/?#]+\.pack)(?:[?#]|$)/.exec(k.url);
          if (!m) return null;
          if (named.has(m[1])) { have.add(m[1]); return null; }
          return c.delete('audio/' + m[1]);
        }));
      }).then(tell);
    }

    /* Les paquets à chercher : d'abord ceux des unités d'une séance commencée maintenant, demandées à compose() comme
       l'écran d'accueil le fait ; puis ceux sans unité ; puis les autres unités, dans l'ordre du cours. */
    function order(ix) {
      const wanted = {};
      try {
        const c = NL.srs.compose('vandaag');
        c.due.concat(c.fresh).forEach(it => { wanted[it.unit] = true; });
      } catch (e) {}
      const n = id => { const u = NL.content.unit(id); return u ? u.n : 1e9; };
      const byUnit = (a, b) => n(a.unit) - n(b.unit);
      const first = [], none = [], rest = [];
      ix.packs.forEach(p => (p.unit === null ? none : wanted[p.unit] ? first : rest).push(p));
      return first.sort(byUnit).concat(none, rest.sort(byUnit));
    }

    /* Le SHA-256 en hexadécimal, ou null là où crypto.subtle n'existe pas (la longueur seule est alors vérifiée). */
    function sha(buf) {
      const s = window.crypto && window.crypto.subtle;
      if (!s || typeof s.digest !== 'function') return Promise.resolve(null);
      return s.digest('SHA-256', buf).then(h => Array.prototype.map.call(new Uint8Array(h), b => (b < 16 ? '0' : '') + b.toString(16)).join(''));
    }
    function fetchPack(c, p) {
      return fetch('audio/' + p.file, { cache: 'no-store' })
        .then(r => { if (r.status !== 200) throw new Error('status'); return r.arrayBuffer(); })
        .then(buf => {
          if (buf.byteLength !== p.bytes) throw new Error('length');
          return sha(buf).then(h => {
            if (h !== null && h !== String(p.sha256).toLowerCase()) throw new Error('sha256');
            return c.put('audio/' + p.file, new Response(buf, { headers: { 'content-type': 'application/octet-stream' } }));
          });
        });
    }
    /* Les entrées audio/ de tout autre cache sortent : un ancien worker les y a mises. */
    function clean() {
      return window.caches.keys().then(names => Promise.all(names.filter(k => k !== NAME).map(k =>
        window.caches.open(k).then(c => c.keys().then(ks => Promise.all(ks.filter(x => /(?:^|\/)audio\//.test(x.url)).map(x => c.delete(x.url)))))
      ))).catch(() => {});
    }

    /* L'index du réseau, gardé ; puis les paquets manquants, un à un. Un échec arrête la file (la promesse échoue). */
    function refresh(c) {
      return fetch(INDEX, { cache: 'no-store' })
        .then(r => { if (!r.ok) throw new Error('status'); return r.json(); })
        .then(ix => {
          if (!valid(ix)) throw new Error('index');
          return c.put(INDEX, new Response(JSON.stringify(ix), { headers: { 'content-type': 'application/json' } })).then(() => adopt(c, ix));
        })
        .then(() => { NL.recordings.load(); })
        .then(() => {
          const todo = order(idx).filter(p => !have.has(p.file));
          const next = () => {
            const p = todo.shift();
            if (!p) return null;
            return fetchPack(c, p).then(() => { have.add(p.file); return clean(); }).then(tell).then(next);
          };
          return next();
        });
    }
    function run() {
      if (running) return running;
      running = Promise.resolve().then(() => {
        if (!on() || !store()) return null;
        return open().then(c => readKept(c).then(ix => (ix ? adopt(c, ix) : null)).then(() => (online() ? refresh(c) : null)));
      }).then(() => { running = null; }, () => { running = null; });
      return running;
    }

    /* Une seule demande par chargement, et seulement si le navigateur ne garde pas déjà le stockage. */
    function persist() {
      const s = typeof navigator !== 'undefined' && navigator.storage;
      if (!s || typeof s.persisted !== 'function') return Promise.resolve();
      return Promise.resolve().then(() => s.persisted()).then(v => {
        persistedNow = !!v;
        if (!v && !asked && typeof s.persist === 'function') { asked = true; return s.persist().then(g => { persistedNow = !!g; }); }
        return null;
      }).catch(() => {}).then(tell);
    }

    function start() {
      try {
        if (!on() || !store()) return Promise.resolve();
        if (!bound) { bound = true; window.addEventListener('online', run); }
        return Promise.all([persist(), run()]).then(() => {});
      } catch (e) { return Promise.resolve(); }
    }

    /* Les octets d'un enregistrement gardé, ou null : jamais un rejet, le lecteur passe alors à la plage. */
    function stored(text) {
      try {
        if (!on() || !store()) return Promise.resolve(null);
        return index().then(ix => {
          if (!ix) return null;
          let hit = null;
          ix.packs.some(p => p.recordings.some(r => { if (r[0] === text) { hit = { p, r }; return true; } return false; }));
          if (!hit) return null;
          return open().then(c => c.match('audio/' + hit.p.file)).then(res => (res ? res.arrayBuffer() : null)).then(buf => {
            if (!buf || buf.byteLength !== hit.p.bytes) return null;
            return new Uint8Array(buf.slice(hit.r[1], hit.r[1] + hit.r[2]));
          });
        }).catch(() => null);
      } catch (e) { return Promise.resolve(null); }
    }

    function count() {
      let kept = 0, total = 0;
      if (idx) idx.packs.forEach(p => { total += p.recordings.length; if (have.has(p.file)) kept += p.recordings.length; });
      return { stored: kept, total };
    }
    function listen(fn) {
      fns.push(fn);
      return () => { const i = fns.indexOf(fn); if (i >= 0) fns.splice(i, 1); };
    }

    return { start, stored, index, count, persisted: () => persistedNow, listen, NAME };
  })();
  ```
  Add the line `src/core/packs.js` to `SRC` in `build.sh`, right after `src/core/recordings.js`, and no other line. In `src/app.js`, replace the line `      if (NL.recordings.on()) NL.recordings.load();` by `      if (NL.recordings.on()) { NL.recordings.load(); NL.packs.start(); }`. In `src/core/recordings.js`, three edits (the rest of the file stays as it stands):
  1. replace the line `        .catch(() => { loading = null; return false; });` by `        .catch(fromKept);`, and right before the line `  const canPlay = () =>` insert:
  ```js
    /* Le réseau a échoué : la table gardée par NL.packs, si elle existe ; la prochaine load() demandera de nouveau le réseau. */
    function fromKept() {
      loading = null;
      if (!NL.packs) return false;
      return Promise.resolve(NL.packs.index()).then(ix => (ix ? adopt(ix) : false)).catch(() => false);
    }
  ```
  2. replace the two lines (a comment and the function)
  ```js
    /* Tâche 6 : le paquet gardé. Rend Promise<Uint8Array | null> ; null passe à la plage. */
    function fromStore(text, opts) { return Promise.resolve(null); }
  ```
  by
  ```js
    /* Le paquet gardé (NL.packs, Cache Storage). Rend Promise<Uint8Array | null>, et ne rejette jamais : null passe à la plage. */
    function fromStore(text, opts) {
      try {
        if (!NL.packs) return Promise.resolve(null);
        return Promise.resolve(NL.packs.stored(text)).then(b => b || null, () => null);
      } catch (e) { return Promise.resolve(null); }
    }
  ```
  Run `sh build.sh` (last line `built (local only) index.html (…), artifact.html (…)`), then `node test/store.js .`. Expected: only the worker's block is red, `  FAIL: install : vlaams-v2 | ` first and last line `9 ÉCHEC(S) sur 107`. If `packs.js` is missing from `SRC`, every block fails with `reading 'start'` as in Step 2; if `fromStore` or `fromKept` is not edited, the blocks `hors ligne…` and `le magasin qui échoue…` fail.

- [ ] **Step 4: `sw.js`.** Three edits, comments in English as the file's are. Replace `const CACHE = 'vlaams-v2';` by the three lines
  ```js
  const CACHE = 'vlaams-v3';
  /* The recordings' packs (src/core/packs.js): this worker never answers for them and never deletes this cache. */
  const AUDIO = 'vlaams-audio';
  ```
  replace `keys.filter(k => k !== CACHE).map` by `keys.filter(k => k !== CACHE && k !== AUDIO).map`, and in the fetch handler, right after the line `  const url = new URL(req.url);` and its blank line, insert (and keep one blank line after it):
  ```js
    /* Anything under audio/ goes to the network untouched: a Range request must reach the host, and the packs are kept by the page. */
    if (/(^|\/)audio\//.test(url.pathname)) return;
  ```
  Run `node test/store.js .`: last line `TOUT PASSE : 107 vérifications`. Run `git grep -n --untracked "vlaams-v2" -- . ':!docs/superpowers/plans'`: it prints six lines, each a line of `test/store.js` (271, 274, 279, 282, 393 and 395: the old cache it seeds and reads), and none of `sw.js`. It reads what git tracks and what is untracked and not ignored: `.gitignore` ignores `dist/` (which still holds Step 3's build, with the old worker) and `.superpowers/` (the run's folder), and the pathspec leaves out `docs/superpowers/plans/`, where the plan's own file and the design sitting's name `vlaams-v2` and stay as they are.

- [ ] **Step 5: Each condition of Review Focus 3 and 4 fails its test, but one: no Cache Storage has no row here (below); task 7's row 15 pins it, through `canKeep()`.** Not a code step: for each row, make the one change, run `node test/store.js .`, see the first `FAIL` line the table gives (where its cell names a block, the first `FAIL` line is printed under that block's name, which the runner prints before the block's checks), and undo it (copy the four files aside first: `cp src/core/packs.js <WS>/tmp/packs.js.good`, `cp src/core/recordings.js <WS>/tmp/recordings.js.good`, `cp sw.js <WS>/tmp/sw.js.good` and `cp test/lib/browser.js <WS>/tmp/browser.js.good`, and after each row put its file back from its copy, `cp <WS>/tmp/<name>.good <file>`). `P` is `src/core/packs.js`, `R` is `src/core/recordings.js`, `W` is `sw.js`, `B` is `test/lib/browser.js`. The conditions and their tests: a pack of the wrong length or sha256, a pack that is missing or a network that fails stops the queue, and `online` restarts it (block `un paquet qui échoue…`, rows 5, 6, 12, 13, 14); `index.json` changed between two loads (block `un index qui change…`, rows 7, 8); a reload in the middle of the queue (block `la reprise…`, row 10); no Cache Storage (block `sans drapeau ou sans Cache Storage…`, its second variant: no request, `count()` at `0/0`, the recording plays by range; no row, since `start`'s `try` would hide one) and the flag off (row 23); offline before any pack is kept and offline with packs kept (block `hors ligne…`, rows 15, 16, 17, 22); the browser refusing `persist()` (block `persist()…`, rows 18, 19); the order `compose()` gives (rows 1 to 4, 9); the other caches (row 11); a store that fails (block `le magasin qui échoue…`, rows 20, 21, 24); the count (`count()` is read as `stored/total` in each of those blocks, row 25; the doctor's own « n of N » is task 7's); the worker (block `sw.js…`, rows 26 to 29); and the claims of the Interfaces and the Notes that the first 29 rows left unpinned, found by mutants of the code (rows 30 to 49): `start()` waits for `persist()`; what `listen()` calls with, when, and what stops it; `index()` and `stored()`; an unknown unit and a tie in the order; the length-only check without `crypto.subtle`; `audio/` as a whole segment; the worker's default network and the doubles' `requests` and `fire`; `NL.packs` absent; the packs fetched without the browser's HTTP cache. A row's first `FAIL` line may come from an earlier block than the one named here for its condition (row 8's from `l'ordre…`, row 14's from `la reprise…`, row 22's from `un paquet qui échoue…`): the table's last column is what to see.

  | # | File | Change | First `FAIL` line, expected |
  |---|---|---|---|
  | 1 | P | in `order`, `return first.sort(byUnit).concat(none, rest.sort(byUnit));` becomes `return ix.packs.slice();` | block `l'ordre : …` |
  | 2 | P | in `order`, delete the line `c.due.concat(c.fresh).forEach(it => { wanted[it.unit] = true; });` | block `l'ordre : …` |
  | 3 | P | `rest.sort(byUnit))` becomes `rest)` | block `l'ordre : …` |
  | 4 | P | `NL.srs.compose('vandaag')` becomes `NL.srs.compose()` | `la file n'a pas demandé compose('vandaag') une fois : [""]` |
  | 5 | P | in `fetchPack`, delete the line `if (buf.byteLength !== p.bytes) throw new Error('length');` | `paquet de mauvaise longueur : ["overleven","scenarios","rest","ikengij","tijd"], 15/15` |
  | 6 | P | in `fetchPack`, delete the line `if (h !== null && h !== String(p.sha256).toLowerCase()) throw new Error('sha256');` | `paquet de mauvaise sha256 : ["overleven","scenarios","rest","ikengij","tijd"], 15/15` |
  | 7 | P | in `adopt`, `return c.delete('audio/' + m[1]);` becomes `return null;` | `après le remplacement : audio/overleven.` followed by the kept files |
  | 8 | P | in `refresh`, `fetch(INDEX, { cache: 'no-store' })` becomes `fetch(INDEX)` | `l'index d'abord, sans cache : {"url":"audio/index.json","range":null,"cache":null}` |
  | 9 | P | `p.unit === null ? none` becomes `p.unit === null ? rest` | block `l'ordre : …` |
  | 10 | P | in `refresh`, `const todo = order(idx).filter(p => !have.has(p.file));` becomes `const todo = order(idx).slice();` | block `la reprise : …` |
  | 11 | P | in `refresh`, `have.add(p.file); return clean(); }` becomes `have.add(p.file); return null; }` | `l'écouteur est appelé avant que les autres caches soient nettoyés : audio/vieux.pack,index.html` |
  | 12 | P | in `start`, delete `window.addEventListener('online', run);` | `après « online » (longueur) : 3/15, 2 demande(s)` |
  | 13 | P | in `run`, delete the line `if (running) return running;` | `la file en cours est doublée : 15 paquet(s), 15/15` |
  | 14 | P | in `refresh`, `return fetchPack(c, p).then(() => { have.add(p.file);` becomes `return fetchPack(c, p).catch(() => {}).then(() => { have.add(p.file);` | `la file ne s'arrête pas à la coupure : 15/15, 5 demande(s)` |
  | 15 | R | in `fromKept`, `if (!NL.packs) return false;` becomes `return false;` | `hors ligne, la table gardée ne sert pas` |
  | 16 | R | in `fromStore`, `if (!NL.packs) return Promise.resolve(null);` becomes `return Promise.resolve(null);` | `hors ligne : rien de gardé, la voix de l'appareil ; paquets gardés, la table et les octets viennent du magasin : TypeError` |
  | 17 | R | in `fromKept`, delete the line `    loading = null;` | `après « online », la table n'est pas relue : 15/15` |
  | 18 | P | in `persist`, `if (!v && !asked && typeof` becomes `if (!v && typeof` | block `persist() : …` |
  | 19 | P | in `persist`, `if (!v && !asked && typeof` becomes `if (!asked && typeof` | block `persist() : …` |
  | 20 | R | in `fromStore`, `.then(b => b \|\| null, () => null)` becomes `.then(b => b \|\| null)` | `le magasin qui échoue : stored() ne rejette jamais, le lecteur passe à la plage : TypeError: Cannot read properties of undefined (reading 'bytes')` |
  | 21 | R | `fromStore`'s body becomes the single line `return Promise.resolve(NL.packs.stored(text)).then(b => b \|\| null, () => null);` (no `try`) | `le magasin qui échoue : stored() ne rejette jamais, le lecteur passe à la plage : Error: x` |
  | 22 | P | in `refresh`, `.then(() => { NL.recordings.load(); })` becomes `.then(() => {})` | `la file en cours est doublée : 5 paquet(s), 15/15` |
  | 23 | P | in `start`, `if (!on() \|\| !store()) return Promise.resolve();` becomes `if (!store()) return Promise.resolve();` | block `sans drapeau ou sans Cache Storage : …` |
  | 24 | P | in `stored`, the line `      }).catch(() => null);` becomes `      });` | `le magasin qui échoue : stored() ne rejette jamais, le lecteur passe à la plage : Error: x` |
  | 25 | P | in `count`, `total += p.recordings.length;` becomes `total += 1;` | `count() après la file : 15/5` |
  | 26 | W | `'vlaams-v3'` becomes `'vlaams-v2'` | block `sw.js : …` |
  | 27 | W | `k !== CACHE && k !== AUDIO` becomes `k !== CACHE` | block `sw.js : …` |
  | 28 | W | delete the line `if (/(^\|\/)audio\//.test(url.pathname)) return;` | block `sw.js : …` |
  | 29 | W | `/(^\|\/)audio\//` becomes `/^\/audio\//` | block `sw.js : …` |
  | 30 | P | in `start`, `return Promise.all([persist(), run()]).then(() => {});` becomes `persist(); return run().then(() => {});` | `start() rend avant que persist() ait répondu : true` |
  | 31 | P | in `tell`, `try { f(); }` becomes `try { f(1); }` | `listen() après persist() : [[1,true]]` |
  | 32 | P | in `adopt`, the closing `}).then(tell);` becomes `});` | `listen() après la table, puis le paquet : ["15/15:5"]` |
  | 33 | P | in `persist`, `.catch(() => {}).then(tell);` becomes `.catch(() => {});` | `listen() après persist() : []` |
  | 34 | P | in `refresh`, `have.add(p.file); return clean(); }).then(tell).then(next);` becomes `have.add(p.file); tell(); return clean(); }).then(next);` | `l'écouteur est appelé avant que les autres caches soient nettoyés : audio/vieux.pack,index.html` |
  | 35 | P | in `listen`, `fns.splice(i, 1)` becomes `0` | `listen() après son arrêt : 7 puis 10` |
  | 36 | P | in `index`, delete the line `if (idx) return Promise.resolve(idx);` | `index() ne rend pas la table connue quand le cache ne la tient plus` |
  | 37 | P | in `readKept`, `(valid(ix) ? ix : null)` becomes `ix` | `index() rend une table qui n'est pas une table` |
  | 38 | P | in `stored`, `if (!on() \|\| !store()) return Promise.resolve(null);` becomes `if (!store()) return Promise.resolve(null);` | `sans drapeau, avec des paquets gardés : 0/0, 0 demande(s)` |
  | 39 | P | in `order`, `return u ? u.n : 1e9;` becomes `return u ? u.n : -1;` | `l'ordre avec une unité inconnue et une égalité : ["scenarios","overleven","rest","tijd","ikengij"]` |
  | 40 | P | in `order`, `n(a.unit) - n(b.unit);` becomes `n(a.unit) - n(b.unit) \|\| -1;` | `l'ordre avec une unité inconnue et une égalité : ["overleven","scenarios","rest","ikengij","tijd"]` |
  | 41 | P | in `sha`, delete the line `if (!s \|\| typeof s.digest !== 'function') return Promise.resolve(null);` | `sans crypto.subtle : ["overleven"], 0/15` |
  | 42 | P | in `stored`, `if (r[0] === text)` becomes `if (r[0].indexOf(text) === 0)` | `stored() rend les octets du texte, null pour un texte absent ou qui n'est que le début d'un autre` |
  | 43 | W | `/(^\|\/)audio\//` becomes `/audio\//` | `le worker ne répond pas hors audio/ : https://vlaams.example/xaudio/x` |
  | 44 | B | in `fakeWorker`, `network: cfg.network \|\| (() => Promise.reject(new TypeError('Failed to fetch')))` becomes `network: cfg.network \|\| (() => Promise.resolve(fakeResponse('x')))` | `le réseau du worker par défaut : null, 4 demande(s)` |
  | 45 | B | in `fakeStore`, `if (cfg.crypto !== false) {` becomes `if (true) {` | `la page a crypto.subtle malgré crypto: false` |
  | 46 | B | in `fakeWorker`, delete `W.requests.push(u); ` | `ce que le worker a demandé au réseau : ` |
  | 47 | B | in `fakeWorker`, `return Promise.all(waited).then(() => (answered` becomes `return Promise.resolve().then(() => (answered` | `le réseau du worker par défaut : null, 4 demande(s)` (the process then ends on an unhandled rejection, code 1; its last line is Node's version line) |
  | 48 | R | in `fromKept`, delete the line `if (!NL.packs) return false;` | `hors ligne : rien de gardé, la voix de l'appareil ; paquets gardés, la table et les octets viennent du magasin : TypeError` |
  | 49 | P | in `fetchPack`, `fetch('audio/' + p.file, { cache: 'no-store' })` becomes `fetch('audio/' + p.file)` | `l'index d'abord, sans cache : {"url":"audio/index.json","range":null,"cache":"no-store"}` |

  No row is left changed: `cmp src/core/packs.js <WS>/tmp/packs.js.good && cmp src/core/recordings.js <WS>/tmp/recordings.js.good && cmp sw.js <WS>/tmp/sw.js.good && cmp test/lib/browser.js <WS>/tmp/browser.js.good` prints nothing.

- [ ] **Step 6: The suites that read what this task changes (G35).** Run, one at a time, each ending with its last line: `node test/helpers.js .` (`ALL CHECKS PASSED`); `node test/firstrun.js .` (`FIRST RUN IS CLEAN`); `node test/player.js . | tail -1 | cmp - <WS>/tmp/t6-player.txt` (prints nothing: the baseline of Step 1); `node test/spoken.js .` (`TOUT PASSE : 44 vérifications`, task 1's count); `node test/recordings.js .` (ends `ENREGISTREMENTS CONFORMES`); `node test/hooks.js .` (`ALL CHECKS PASSED`, about 34 s on the performance threads, beside a full suite and other work of this writing). In place of `smoke.js`, which the suite runs: `grep -nE "\bvar\b|\?\.[A-Za-z_(\[]" src/core/packs.js src/core/recordings.js src/app.js sw.js test/store.js` prints nothing, and `grep -nE "runIn(New|This)?Context|\.setTimeout\s*=|\.getElementById\s*=" test/store.js` prints nothing (« suites » reads only the files directly under `test/` and `test/tools/`, so `test/store.js` is the one new file it reads). `.cache` and the packages aside (G36): `mv .cache .cache.off`, `mv tools/audio/node_modules tools/audio/node_modules.off`, `node test/store.js .` (same last line), then `if [ -d .cache ]; then mv .cache <WS>/tmp/cache-made-$(date +%s); fi`, `mv .cache.off .cache`, `mv tools/audio/node_modules.off tools/audio/node_modules` (skip a move whose folder is not there). `grep -c "recordings:true" index.html artifact.html` prints `index.html:0` and `artifact.html:0`. Left to the suite, named (G35): `test/smoke.js` and `test/lang.js` (call C35; `lang.js` took 749 s on the performance threads, beside a full suite and other work of this writing).

- [ ] **Step 7: Commit.** `git status --short` lists only `build.sh`, `index.html`, `artifact.html`, `src/app.js`, `src/core/packs.js`, `src/core/recordings.js`, `sw.js`, `test/lib/browser.js`, `test/run-all.sh` and `test/store.js`; then `git add` those ten paths and commit with the message `feat(audio): storing and the download: NL.packs keeps the packs in Cache Storage in the order compose() gives, sw.js leaves audio/ alone, with the fake browser's Cache Storage, storage, crypto and worker doubles and test/store.js (#206)`.

Done when: `node test/store.js .` ends `TOUT PASSE : 107 vérifications` (the count is the file's own), every row of Step 5 fails the test it names, `sh build.sh` ends `built (local only) …` with `index.html` and `artifact.html` committed, no built page holds `recordings:true`, `sw.js` names `vlaams-v3` and `git grep -n --untracked "vlaams-v2" -- . ':!docs/superpowers/plans'` prints six lines, each of `test/store.js`, and none of `sw.js`, the suites of Step 6 end as written with `test/player.js` unchanged, and the commit holds exactly the ten paths of Step 7.

### Task 7: The doctor's block and its four test buttons

Class: mechanical
Ticket: #206
Promises: none.

Why: the doctor is « the one screen that says what a device is doing » (the design file, line 400): with the flag on it gains a block (how many recordings the device keeps, whether the browser keeps the storage, the last sound's source and delay) and four buttons that play its own sentence, « Goeiemorgen, alles goed met u? », from the kept pack, by byte range, on the device's voice and on it 1.5 s after the tap; row 1 of the phone check (D89) reads them. **Without `NL_CONFIG.recordings` the doctor is what it was, byte for byte** (task 8's « flag off » test builds on that). The sentence is the last of the 157 strings of the pack `rest`: the run's `audio/` records it, the replay's (the first five strings of each pack) does not, so the tests write their own folders and **no count of committed recordings is pinned**; the task leaves `NL.recordings.listen(fn)`, `opts.range` and `NL.packs.canKeep()` (calls C39 and C41), the block's selectors and texts for task 9, and `doctor.test` declared twice in task 1's lister.

Files:
- Modify: `src/ui/doctor.js` (a constant, the state, one block of functions before `function render()`, one line in `render()`, four lines in `click`); `src/core/recordings.js` (`listen`, `opts.range`, four calls of `tell()`); `src/core/packs.js` (`canKeep`, and `start()` calls it); `src/core/fr.js`, `src/core/en.js` (the `docRec…` keys); `tools/audio/lib/spoken.js` (`doctor.test`'s `where`: 1 becomes 2); `styles.css` (one rule, Step 5.5: the row of the four buttons wraps); `test/player.js` (the doctor's tests and a `crypto` require).
- Rebuilt and committed: `index.html`, `artifact.html` (`sh build.sh`, local-only build).
- Test: `test/player.js` (task 5 created it; `test/run-all.sh` already lists it: no line is added). Nothing goes in `test/store.js` (C16).
- Read by suites and so changed with care (G35, Step 8): every file of `SRC` that this task changes (`test/smoke.js` style-checks them: no `var`, no `?.`), `test/lang.js` (keys, mixed screens, French literals in `src/`), `test/screens.js` (the doctor's layout), `test/spoken.js` (the lister's first guard), `test/recordings.js` (the list of 3,842 strings), `test/journey.js`, `test/sim.js` and `test/sync.js` (they open the doctor with the flag off), and the suite files under `test/` (`test/smoke.js` forbids `.setTimeout =` there).

Interfaces:
- Consumes (task 5): `NL.recordings.on()`, `has(text)`, `last() → { text, source, ms } | null` (`source` one of `stored`, `range`, `whole`, `device`; `ms` is `null` until the sound has started), `note(text, source, ms, since)`, and `say(text, opts)` with `opts.device`; the fake browser's `B.recordings` (`fetches`, `elements`, `fail`, `holdStart`, `releaseStart()`), `B.clock.advance(ms)`, `B.tick()`, `B.tap(d)`, `B.spoken`. Consumes (task 6): `NL.packs.count() → { stored, total }`, `persisted() → true | false | null`, `listen(fn)`, `stored(text) → Promise<Uint8Array | null>` (never rejects), and the doubles `opts.recordings.store` (`true`, or `{ persist, storage, … }`), `B.recordings.online(on)`; `NL.ui.route` and `NL.ui.render()`. Consumes (task 5): `NL.recordings.load() → Promise<boolean>`, which reads `audio/index.json` once: its promise is kept while the request is pending and after it has succeeded, so a second call makes no request (after a failure the next call asks again).
- Produces, `src/core/recordings.js`:
  - `listen(fn) → () => void`: `fn()` is called with no argument whenever `last()` changes, and the returned function stops it. It is called: when `say` notes the device's voice (`note` with `ms` `null`: the sound asked), when that utterance starts (the listener `note` returns, once, if that sound is still the last), when `note` is given a delay, and when a recording's `playing` sets `last()`. Never when only a recording was asked, never without the flag, and an `fn` that throws does not stop the others. No timer polls (pinned for `setTimeout`: the fake browser's `setInterval` does nothing, so an interval cannot be seen on the doubles). **For task 9: `last()` is set by the page's own `playing` listener on the element, so a reader that runs before it (a capture listener on `document` or `window`) reads the previous sound; read `last()` from `NL.recordings.listen`, which runs after.**
  - `opts.range` (`say(text, { range: true })`): the bytes come from the network by byte range, **neither from memory nor from the kept pack**; a text the table does not hold goes to the device's voice as any other. What it fetches **replaces** that text's entry in memory, with source `range` (or `whole` if the host answers 200). So a plain `say` of that text afterwards is answered from memory and reads `range`: the first button after the second reads `range`, and no request is made.
- Produces, `src/core/packs.js`: `canKeep() → boolean`: true when the flag is on and the page has Cache Storage; the condition `start()` already used (it now calls this function), so the doctor never tests `window.caches`. On a page without the store double it is `false`.
- Produces, `src/ui/doctor.js` (all of it only with the flag on; `<p>` lines are `class="doc-line"`):
  - the block: `<section class="doc-block" data-doc="recordings">`, placed between the voices section and the microphone section.
  - the buttons, in this order, each `<button class="btn" data-act="…">`: `rec-stored` (« Kept recording » / « Enregistrement gardé »), `rec-range` (« Recording by range » / « Enregistrement par plage »), `rec-device` (« Device voice » / « Voix de l’appareil »), `rec-late` (« Device voice, 1.5 s later » / « Voix de l’appareil, 1,5 s après »). `rec-stored` and `rec-range` carry the attribute `disabled` while the table holds no recording of the sentence (`rec-stored` also where the page cannot keep packs); the click handler plays nothing then, whatever sends it (a tap on `rec-stored` still cancels a pending wait of `rec-late`: `hearStored` clears it before its test).
  - the lines, selected by `data-doc`:
    - `count`, `data-form` = `count`, `unknown` or `nostore`. EN: `Recordings on this device: 4 of 4`; `Recordings on this device: not known yet`; `This browser keeps no recordings: they play while you are online.` FR: `Enregistrements sur cet appareil : 4 sur 4`; `Enregistrements sur cet appareil : pas encore connus`; `Ce navigateur ne garde pas les enregistrements : ils se jouent tant que tu es en ligne.` The form is `nostore` when `canKeep()` is false, else `count` when `count().total > 0`, else `unknown`: the line never shows a number it does not have.
    - `storage` (absent in form `nostore`), `data-kept` = `yes`, `no` or `unknown` (`persisted()` true, false, null). EN: `Storage kept by the browser: yes` / `…: no` / `…: not known`. FR: `Stockage gardé par le navigateur : oui` / `non` / `pas connu`.
    - `last`, with `data-source` (`none`, `stored`, `range`, `whole`, `device`), `data-ms` (`none`, `wait` while `ms` is `null`, else the number) and `data-text` (the sound's text). Source words EN / FR: stored `kept on this device` / `gardé sur cet appareil`; range `a range from the network` / `une plage du réseau`; whole `the whole pack from the network` / `tout le paquet du réseau`; device `the device’s voice` / `la voix de l’appareil`. EN forms: `Last sound: none yet`; `Last sound: kept on this device, started after 250 ms`; `Last sound: the device’s voice, has not started`. FR forms: `Dernier son : aucun pour l’instant`; `Dernier son : gardé sur cet appareil, démarré après 250 ms`; `Dernier son : la voix de l’appareil, pas encore démarré`.
    - `nosentence`, present only while the table holds no recording of the sentence: EN `No recording of the test sentence is known on this page: the first two buttons wait.` FR `Aucun enregistrement de la phrase test n’est connu sur cette page : les deux premiers boutons attendent.`
    - `notstored`, present only after `rec-stored` found nothing kept: EN `Not stored yet.` FR `Pas encore gardé.` It stays until another of the four buttons speaks (the fourth, when its wait ends) or a pack is kept, **whichever screen is shown at that moment**; leaving the doctor and coming back with no pack kept in between keeps it, and the older « Jouer la phrase test » button does not clear it (the line is still true then).
  - what each button does: `rec-stored` asks `NL.packs.stored(sentence)`: nothing kept, so no sound and the `notstored` line; kept, so a plain `say` (source `stored`, or the memory's source after `rec-range`). `rec-range` is `say(sentence, { range: true })`. `rec-device` is `say(sentence, { device: true })`. `rec-late` sets a timer of 1500 ms, in the click itself; when it fires and the doctor is still the screen, `say(sentence, { device: true })`; another of the three test buttons cancels a wait that is pending, and a second tap on `rec-late` restarts it, so the sentence is spoken once, 1.5 s after the last tap (the doubles cannot tell a restart from an ignored second tap: their held timers keep no delay). **Where the table holds no recording of the sentence** (the replay's `audio/`; the table not yet arrived): `rec-stored` and `rec-range` are disabled and do nothing, the `nosentence` line says so, and `rec-device` and `rec-late` speak as usual.
  - the doctor redraws (`NL.ui.render()`), only while `NL.ui.route === 'doctor'`, from `NL.recordings.listen`, from `NL.packs.listen` and when the recordings table has been read: its first drawing with the flag asks `NL.recordings.load()` once for the page (no second request, no timer; a `load()` asked earlier, at script load, would change nothing the doubles can see), because a page that cannot keep packs hears nothing from `NL.packs.listen`. Its listeners are set only with the flag; that cannot be seen on the doubles (a listener that is never called changes nothing).
- Produces, `src/core/fr.js` and `src/core/en.js`, the same keys: `docRecTitle`, `docRecCount(n, total)`, `docRecUnknown`, `docRecNoStore`, `docRecKept`, `docRecNotKept`, `docRecKeptUnknown`, `docRecLastNone`, `docRecLast(src, ms)`, `docRecLastWait(src)`, `docRecSrcStored`, `docRecSrcRange`, `docRecSrcWhole`, `docRecSrcDevice`, `docRecNoSentence`, `docRecNotStored`, `docRecBtnStored`, `docRecBtnRange`, `docRecBtnDevice`, `docRecBtnLate`.
- Produces, `tools/audio/lib/spoken.js`: `doctor.test`'s `where` is `{ 'src/ui/doctor.js': 2 }`.

Notes:
- `test/spoken.js`'s first guard counts every `say(` of `src/` file by file: the block adds one, in `hear`, which the four buttons share. **Declared counts that change: `doctor.test`'s `where`, 1 to 2. Printed figures that change: `28 appels et data-say` becomes `29`; `11 fichiers de src/ comptés` stays 11.** The list does not change (`22 endroits, 3842 textes distincts, 118 à jeton, 3502 dans une unité`; `node test/recordings.js .` ends `ENREGISTREMENTS CONFORMES`), so no recording is owed again. A comment in `doctor.js` never writes `say(`: the guard counts it.
- The 1.5 s is not observable in the fake browser (`timers: 'held'` ignores the delay, and `test/smoke.js` forbids replacing `setTimeout` in a suite): the tests pin what is, and `doctor.js` holds `const LATE_MS = 1500;`.
- Counts, never percentages: `n of N`. `test/lang.js` compares the two tables key by key (function arity, digits), and its 3b reads `src/` outside `content/` for French literals: the block's literals are class names and attributes only.
- **The proof.** Copy `$T/proofs/fix-7-s11`, made from `c25b166` with `task-1.patch` to `task-4.patch` (sha256 `7741020a…`, `a4227d7b…`, `390bec28…`, `6434a71b…`), `task-5.patch` (`4773db64945ae290d5b4bade4d74404a0d6645ab89c5aab89e96493c2a622a53`) and `task-6.patch` (55,651 bytes, `6737c22eab90d751edb80cdd1f0f39db8bc27fe8b2631618d704af715bc7929e`), then this task's commit; the code blocks of Steps 1, 4 and 5 were taken from this text by a script and give the files byte for byte. Red: the new `test/player.js` on the code before Step 2 ends `45 ÉCHEC(S) sur 181`; green `233`. Every row of Step 7 was run on the commit (50 of the 51 rows; row 46 is not run, it never ends; rows 47 to 51 were run on the final commit, rows 1 to 45 on the commit before the five checks they do not touch, and rows 5, 17, 24, 36 and 45 again on the final one; row 45's three variants, and the check's other wrong places (after the microphone section, inside the voices section, first section of the screen), were run on the final commit, each ending `1 ÉCHEC(S) sur 233` with the row's line, the swap of the two buttons `2 ÉCHEC(S) sur 233`). `test/smoke.js` whole, on the commit before the last change of the check of row 45, ended `ALL CHECKS PASSED`, no `FAIL`, in 517 s; on the final commit its first lines printed `syntax` and `suites`, no `FAIL`. Times: « on the performance threads, beside a full suite and other work of this writing ». Expected lines quoted here are those the copy printed.
- **Not proved here.** A real browser's Audio element and its rule on sound without a tap; a host's real answer to a Range (the doubles answer 206, or 200 where told to); a late voice on a real device (the 1.5 s is read in the source, not timed); and whether a kept pack is read on a phone, and how long that takes. Task 9's pass in Edge shows what a browser shows of these, and row 1 of the phone check, with the doctor's last line, shows the rest. No test of the suite measures a width: the learner pass's sweep does, in Edge at 390 px, and it sees this block only in a page built with the flag, which task 8's build gives, so the run first sees the block's width at the gate that ends the run. Measured when written, on the performance threads, beside other work of this writing, in Edge at 390 by 844 px on a page built with the flag: without the rule the right edge of the fourth button was at 462.2 px in English and 577.6 px in French; with it every right edge is at or under 352.3 px (English) and 280.7 px (French), the page's scroll width is 390 in both, and the sweep (375 s) printed no `PROBLEM` line and ended `EVERY TAP DOES SOMETHING`, exit 0.

- [ ] **Step 1: The doctor's tests, red first.** Record the baseline first: `node test/player.js . | tail -1 > <WS>/tmp/t7-player-before.txt` (it ends `TOUT PASSE : 118 vérifications` on the copy: the count is the file's own, it goes up by the new checks). Then, in `test/player.js`: change the line `const fs = require('fs'), os = require('os'), path = require('path');` (the first line after the head comment) by adding `, crypto = require('crypto')` before the `;`; then insert the code below **after the last `block(…)` call of the file and before the line `(async () => {`**.

```js
/* ------------------------------------------------------------------------------------------------------------------
   Le docteur (tâche 7) : le bloc des enregistrements et ses quatre boutons, sur la page entière (app.js lit la table et
   lance NL.packs). La phrase test est la dernière du paquet « rest » dans le vrai audio/ de la course, mais pas dans
   celui du rejeu (cinq textes par paquet) : ces blocs écrivent leurs propres dossiers, l'un qui la porte, l'autre non. */
const SENTENCE = TEXTS[3];
function docFolder(withSentence) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vlaams-doctor-'));
  const bytes = {}, packs = [];
  [['d1', 'overleven', TEXTS.slice(0, 3)], ['d2', null, [withSentence ? SENTENCE : 'tot ziens']]].forEach(([name, unit, texts], k) => {
    let at = 0;
    const parts = [], recordings = [];
    texts.forEach((t, i) => {
      const b = Buffer.alloc(30 + 7 * i + 11 * k, 0x50 + i + 8 * k);
      b[0] = 0xFF; b[1] = 0xFB;
      bytes[t] = b; parts.push(b); recordings.push([t, at, b.length]); at += b.length;
    });
    const all = Buffer.concat(parts), sha = crypto.createHash('sha256').update(all).digest('hex');
    const file = name + '.' + sha.slice(0, 8) + '.pack';
    fs.writeFileSync(path.join(dir, file), all);
    packs.push({ file, unit, bytes: at, sha256: sha, recordings });
  });
  fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify({ version: 1, voice: 'fixture', packs }));
  return { dir, bytes };
}
const settle = async n => { for (let i = 0; i < (n || 40); i++) await flush(); };
/* La page entière, comme index.html (le drapeau, les doubles de Cache Storage), puis ce qu'app.js lance a le temps de finir. */
async function docPage(f, extra) {
  const B = browser.open(Object.assign({
    root: ROOT, seed: browser.SEED, timers: 'held', now: 1e12, voices: VOICES,
    recordings: { folder: f.dir, store: true }, config: { recordings: true }
  }, extra));
  B.say = (t, o) => B.NL.speech.say(t, o);
  B.heard = () => B.spoken.map(s => s.text).filter(t => t !== ' ');
  await settle();
  return B;
}
const docLine = (B, doc) => {
  const m = new RegExp('<p class="doc-line" data-doc="' + doc + '"([^>]*)>([^<]*)</p>').exec(B.app.innerHTML);
  return m && { text: m[2], attrs: m[1] };
};
const docText = (B, doc) => { const l = docLine(B, doc); return l ? l.text : null; };
const docButton = (B, act) => { const m = new RegExp('<button class="btn" data-act="' + act + '"( disabled)?>').exec(B.app.innerHTML); return m && { disabled: !!m[1] }; };
const blobs = el => el.plays.filter(p => /^blob:/.test(p.src));
const toFr = B => { B.NL.state.setMeta({ displayLang: 'fr' }); B.NL.lang.apply(); };
const ACTS = ['rec-stored', 'rec-range', 'rec-device', 'rec-late'];

block('le docteur sans drapeau : l\'écran d\'avant, ni bloc ni bouton, et rien de demandé', async () => {
  const f = docFolder(true), B = await docPage(f, { config: {} });
  B.NL.ui.go('doctor');
  const html = B.app.innerHTML, t = B.NL.t;
  ok(html.indexOf('data-doc=') < 0 && !ACTS.some(a => html.indexOf(a) >= 0) && html.indexOf(t.docRecTitle) < 0, 'le docteur sans drapeau montre le bloc ou un bouton');
  ok(html.indexOf('</section><section class="doc-block"><h4>' + t.docMic + '</h4>') >= 0 && html.indexOf('data-act="play"') >= 0, 'l\'écran d\'avant a changé : la section des voix ne touche plus celle du micro');
  const w = B.waiting();
  ACTS.forEach(a => B.tap({ act: a }));
  await settle();
  ok(B.spoken.length === 0 && B.recordings.fetches.length === 0 && B.recordings.elements.length === 0 && B.waiting() === w, 'sans drapeau, un bouton du bloc a fait quelque chose : ' + JSON.stringify(B.heard()));
  B.tap({ act: 'play' });
  ok(JSON.stringify(B.heard()) === '["' + SENTENCE + '"]', 'sans drapeau, « Jouer la phrase test » ne dit pas la phrase : ' + JSON.stringify(B.heard()));
  ok(B.NL.packs.canKeep() === false, 'canKeep() sans drapeau');
});

block('canKeep() : la condition de start(), sur une page sans Cache Storage, avec, et sans drapeau', async () => {
  const f = docFolder(true);
  const none = await docPage(f, { recordings: { folder: f.dir } });
  ok(none.ctx.caches === undefined && none.NL.packs.canKeep() === false, 'sans Cache Storage, canKeep() n\'est pas faux');
  const kept = await docPage(f);
  ok(kept.NL.packs.canKeep() === true, 'avec Cache Storage et le drapeau, canKeep() n\'est pas vrai');
  const off = await docPage(f, { config: {} });
  ok(off.ctx.caches !== undefined && off.NL.packs.canKeep() === false, 'sans drapeau, canKeep() n\'est pas faux');
});

block('la première ligne du bloc : n sur N, pas encore connu, ou un navigateur qui ne garde rien', async () => {
  const f = docFolder(true);
  /* Le réseau retient l'index : la page peut garder des paquets, aucune table n'est connue. */
  const H = await docPage(f, { recordings: { folder: f.dir, store: true, fail: { index: 'hold' } } });
  H.NL.ui.go('doctor');
  ok(docText(H, 'count') === 'Recordings on this device: not known yet' && /data-form="unknown"/.test(docLine(H, 'count').attrs), 'avant la table : ' + docText(H, 'count'));
  H.recordings.release(); await settle();
  ok(docText(H, 'count') === 'Recordings on this device: 4 of 4' && /data-form="count"/.test(docLine(H, 'count').attrs), 'la table arrivée : ' + docText(H, 'count') + ' (sans appui : la page se redessine seule)');
  toFr(H); H.NL.ui.go('doctor');
  ok(docText(H, 'count') === 'Enregistrements sur cet appareil : 4 sur 4', 'en français : ' + docText(H, 'count'));
  const U = await docPage(f, { recordings: { folder: f.dir, store: true, fail: { index: 'hold' } } });
  toFr(U); U.NL.ui.go('doctor');
  ok(docText(U, 'count') === 'Enregistrements sur cet appareil : pas encore connus', 'avant la table, en français : ' + docText(U, 'count'));
  /* Un paquet qui échoue : le total est connu, le compte reste vrai. */
  const P = await docPage(f, { recordings: { folder: f.dir, store: true, fail: { pack: '404' } } });
  P.NL.ui.go('doctor');
  ok(docText(P, 'count') === 'Recordings on this device: 0 of 4', 'un paquet qui échoue : ' + docText(P, 'count'));
  P.recordings.fail.pack = null; P.recordings.online(false); P.recordings.online(true); await settle();
  ok(docText(P, 'count') === 'Recordings on this device: 4 of 4', 'après « online » : ' + docText(P, 'count'));
  /* Sans Cache Storage : une phrase, jamais « 0 sur 0 ». */
  const N = await docPage(f, { recordings: { folder: f.dir } });
  N.NL.ui.go('doctor');
  const c = docLine(N, 'count');
  ok(c.text === 'This browser keeps no recordings: they play while you are online.' && /data-form="nostore"/.test(c.attrs) && !/ of /.test(c.text), 'sans Cache Storage : ' + c.text);
  ok(docLine(N, 'storage') === null, 'sans Cache Storage, la ligne du stockage est là');
  toFr(N); N.NL.ui.go('doctor');
  ok(docText(N, 'count') === 'Ce navigateur ne garde pas les enregistrements : ils se jouent tant que tu es en ligne.', 'sans Cache Storage, en français : ' + docText(N, 'count'));
});

block('la ligne du stockage : oui, non, pas connu, dans les deux langues', async () => {
  const f = docFolder(true);
  const cases = [[{}, 'yes', 'Storage kept by the browser: yes', 'Stockage gardé par le navigateur : oui'],
    [{ persist: false }, 'no', 'Storage kept by the browser: no', 'Stockage gardé par le navigateur : non'],
    [{ storage: false }, 'unknown', 'Storage kept by the browser: not known', 'Stockage gardé par le navigateur : pas connu']];
  for (const [store, kept, en, fr] of cases) {
    const B = await docPage(f, { recordings: { folder: f.dir, store } });
    B.NL.ui.go('doctor');
    const l = docLine(B, 'storage');
    ok(l && l.text === en && l.attrs.indexOf('data-kept="' + kept + '"') >= 0, JSON.stringify(store) + ' : ' + (l && l.text));
    ok(B.NL.packs.persisted() === (kept === 'yes' ? true : kept === 'no' ? false : null), JSON.stringify(store) + ' : persisted() ' + B.NL.packs.persisted());
    toFr(B); B.NL.ui.go('doctor');
    ok(docText(B, 'storage') === fr, JSON.stringify(store) + ' en français : ' + docText(B, 'storage'));
  }
});

block('la dernière ligne : aucun son, une source et son délai, ou pas encore démarré, dans les deux langues', async () => {
  const f = docFolder(true), B = await docPage(f);
  B.NL.ui.go('doctor');
  ok(docText(B, 'last') === 'Last sound: none yet' && /data-source="none" data-ms="none"/.test(docLine(B, 'last').attrs), 'sans son : ' + docText(B, 'last'));
  toFr(B); B.NL.ui.go('doctor');
  ok(docText(B, 'last') === 'Dernier son : aucun pour l’instant', 'sans son, en français : ' + docText(B, 'last'));
  const FORMS = [['stored', 'kept on this device', 'gardé sur cet appareil'], ['range', 'a range from the network', 'une plage du réseau'],
    ['whole', 'the whole pack from the network', 'tout le paquet du réseau'], ['device', 'the device’s voice', 'la voix de l’appareil']];
  for (const [lang, to] of [['en', b => { b.NL.state.setMeta({ displayLang: 'en' }); b.NL.lang.apply(); }], ['fr', toFr]]) {
    to(B);
    FORMS.forEach(([src, en, fr]) => {
      const label = lang === 'en' ? en : fr;
      B.NL.recordings.note(SENTENCE, src, 312);
      B.NL.ui.go('doctor');
      const want = lang === 'en' ? 'Last sound: ' + label + ', started after 312 ms' : 'Dernier son : ' + label + ', démarré après 312 ms';
      const l = docLine(B, 'last');
      ok(l.text === want && l.attrs.indexOf('data-source="' + src + '"') >= 0 && l.attrs.indexOf('data-ms="312"') >= 0 && l.attrs.indexOf('data-text="' + SENTENCE + '"') >= 0, lang + ' ' + src + ' : ' + l.text + ' ' + l.attrs);
      B.NL.recordings.note(SENTENCE, src, null);
      B.NL.ui.go('doctor');
      const wait = lang === 'en' ? 'Last sound: ' + label + ', has not started' : 'Dernier son : ' + label + ', pas encore démarré';
      ok(docText(B, 'last') === wait && /data-ms="wait"/.test(docLine(B, 'last').attrs), lang + ' ' + src + ', sans départ : ' + docText(B, 'last'));
    });
  }
});

block('les quatre boutons : la source de chacun, le compte, le délai, et l\'ordre qui change ce que le premier lit', async () => {
  const f = docFolder(true), B = await docPage(f);
  B.NL.ui.go('doctor');
  ok(ACTS.every(a => docButton(B, a) && !docButton(B, a).disabled), 'un des quatre boutons manque ou est éteint');
  const html = B.app.innerHTML, at = a => html.indexOf('data-act="' + a + '"');
  ok(html.indexOf('<h4>' + B.NL.t.docRecTitle + '</h4>') >= 0, 'le titre du bloc manque');
  ok(ACTS.every((a, i) => i === 0 || at(ACTS[i - 1]) < at(a)) && html.indexOf('</section><section class="doc-block" data-doc="recordings">') >= 0 && html.indexOf('<h4>' + B.NL.t.docVoices + ' <span class="muted">') >= 0 && html.indexOf('<h4>' + B.NL.t.docVoices + ' <span class="muted">') < at(ACTS[0]) && at('rec-late') < html.indexOf('<h4>' + B.NL.t.docMic + '</h4>'), 'l\'ordre des boutons, ou la place du bloc entre les voix et le micro');
  const labels = ws => ws.every((w, i) => B.app.innerHTML.indexOf('data-act="' + ACTS[i] + '">' + w + '</button>') >= 0);
  ok(labels(['Kept recording', 'Recording by range', 'Device voice', 'Device voice, 1.5 s later']), 'les textes des boutons, en anglais');
  toFr(B); B.NL.ui.go('doctor');
  ok(labels(['Enregistrement gardé', 'Enregistrement par plage', 'Voix de l’appareil', 'Voix de l’appareil, 1,5 s après']), 'les textes des boutons, en français');
  B.NL.state.setMeta({ displayLang: 'en' }); B.NL.lang.apply(); B.NL.ui.go('doctor');
  B.tap({});                                                   // l'amorce du premier toucher, avant les sons à lire
  const el = B.recordings.elements[0];
  const ranged = () => B.recordings.fetches.filter(x => x.range && /d2\./.test(x.url)).length;
  /* 1. Gardé. */
  B.tap({ act: 'rec-stored' }); await settle();
  ok(blobs(el).length === 1 && same(blobs(el)[0].bytes, f.bytes[SENTENCE]) && ranged() === 0, 'gardé : les octets joués ne viennent pas du paquet gardé : ' + blobs(el).length + ', ' + ranged() + ' plage(s)');
  B.clock.advance(250); el.start();
  let l = docLine(B, 'last');
  ok(l.text === 'Last sound: kept on this device, started after 250 ms' && /data-source="stored"/.test(l.attrs) && /data-ms="250"/.test(l.attrs), 'gardé : ' + l.text);
  el.finish();
  /* 2. Par plage : le réseau, la mémoire et le paquet gardé laissés de côté. */
  B.tap({ act: 'rec-range' }); await settle();
  ok(ranged() === 1 && blobs(el).length === 2 && same(blobs(el)[1].bytes, f.bytes[SENTENCE]), 'par plage : ' + ranged() + ' plage(s) demandée(s), ' + blobs(el).length + ' son(s)');
  B.clock.advance(120); el.start();
  l = docLine(B, 'last');
  ok(l.text === 'Last sound: a range from the network, started after 120 ms' && /data-source="range"/.test(l.attrs) && /data-ms="120"/.test(l.attrs), 'par plage : ' + l.text);
  el.finish();
  /* Le premier bouton après le deuxième : la mémoire passe avant le paquet gardé et tient les octets de la plage, avec leur source. */
  B.tap({ act: 'rec-stored' }); await settle();
  ok(ranged() === 1 && blobs(el).length === 3, 'gardé après plage : ' + ranged() + ' plage(s), ' + blobs(el).length + ' son(s)');
  el.start();
  ok(docLine(B, 'last').attrs.indexOf('data-source="range"') >= 0, 'gardé après plage : la mémoire ne garde pas la source de la plage : ' + docLine(B, 'last').attrs);
  el.finish();
  /* 3. La voix de l'appareil : pas un octet demandé, et la ligne le dit dans le même tour. */
  const asked = B.recordings.fetches.length, before = B.heard().length;
  B.tap({ act: 'rec-device' });
  l = docLine(B, 'last');
  ok(B.heard().length === before + 1 && B.heard()[before] === SENTENCE && B.recordings.fetches.length === asked, 'voix de l\'appareil : ' + JSON.stringify(B.heard()));
  ok(l.text === 'Last sound: the device’s voice, started after 0 ms' && /data-source="device"/.test(l.attrs), 'voix de l\'appareil : ' + l.text);
  /* 4. La voix de l'appareil 1,5 s après le toucher, dont le départ tarde. */
  B.recordings.holdStart = true;
  const spoken = B.heard().length;
  B.tap({ act: 'rec-late' });
  ok(/const LATE_MS = 1500;/.test(fs.readFileSync(path.join(ROOT, 'src/ui/doctor.js'), 'utf8')) && B.heard().length === spoken, 'quatrième bouton : le délai n’est pas de 1500 ms, ou un énoncé part avant lui : ' + (B.heard().length - spoken));
  B.clock.advance(1500); B.tick();
  ok(B.heard().length === spoken + 1 && B.heard()[spoken] === SENTENCE && B.NL.recordings.last().ms === null, 'quatrième bouton : rien n\'a été dit après le délai, ou le départ est déjà compté');
  l = docLine(B, 'last');
  ok(l.text === 'Last sound: the device’s voice, has not started' && /data-ms="wait"/.test(l.attrs), 'avant le départ : ' + l.text);
  B.clock.advance(400); B.recordings.releaseStart();
  ok(docText(B, 'last') === 'Last sound: the device’s voice, started after 400 ms', 'après le départ, sans appui : ' + docText(B, 'last'));
  /* Un autre bouton avant la fin du délai l'annule ; quitter l'écran aussi. */
  for (const act of ['rec-device', 'rec-stored', 'rec-range']) {
    B.tap({ act: 'rec-late' }); B.tap({ act }); await settle();
    if (act !== 'rec-device') el.start();                        // l'enregistrement part : sa propre attente tombe
    const n = B.heard().length; B.tick();
    ok(B.heard().length === n, 'le bouton ' + act + ' ne défait pas le quatrième en attente');
  }
  /* Un deuxième toucher le recommence : la phrase n'est dite qu'une fois. */
  const twice = B.heard().length;
  B.tap({ act: 'rec-late' }); B.tap({ act: 'rec-late' }); B.tick();
  ok(B.heard().length === twice + 1, 'deux touchers du quatrième bouton : ' + (B.heard().length - twice) + ' énoncé(s)');
  B.tap({ act: 'rec-late' }); B.NL.ui.go('vandaag');
  const m = B.heard().length; B.tick();
  ok(B.heard().length === m, 'le quatrième bouton parle sur un autre écran');
});

block('la rangée des quatre boutons passe à la ligne : la règle de styles.css, et la rangée qu\'elle atteint', async () => {
  /* La page factice ne mesure aucune largeur : on tient la règle et ce à quoi elle s'accroche, pas un nombre de pixels. */
  const css = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
  const rule = /\.doc-block\[data-doc=["']?recordings["']?\]\s+\.row\s*\{([^}]*)\}/.exec(css);
  ok(!!rule && /flex-wrap\s*:\s*wrap/.test(rule[1]), 'styles.css : la rangée des quatre boutons du docteur ne passe pas à la ligne (.doc-block[data-doc="recordings"] .row{flex-wrap:wrap})');
  const f = docFolder(true), B = await docPage(f);
  B.NL.ui.go('doctor');
  const sec = /<section class="doc-block" data-doc="recordings">[\s\S]*?<\/section>/.exec(B.app.innerHTML);
  const row = sec && /<div class="row">((?:<button class="btn" data-act="[a-z-]+"[^>]*>[^<]*<\/button>)+)<\/div>/.exec(sec[0]);
  const acts = row ? (row[1].match(/data-act="[a-z-]+"/g) || []).map(s => s.slice(10, -1)) : [];
  ok(JSON.stringify(acts) === JSON.stringify(ACTS), 'les quatre boutons ne sont pas les enfants d\'une seule .row de la section data-doc="recordings" : ' + JSON.stringify(acts));
});

block('un bouton gardé qui dit « pas encore gardé » tant que le paquet de la phrase manque', async () => {
  const f = docFolder(true), B = await docPage(f, { recordings: { folder: f.dir, store: true, fail: { pack: '404' } } });
  B.NL.ui.go('doctor');
  B.tap({}); B.tap({ act: 'rec-stored' }); await settle();
  ok(docText(B, 'notstored') === 'Not stored yet.' && blobs(B.recordings.elements[0]).length === 0 && B.heard().length === 0, 'paquet absent : ' + docText(B, 'notstored') + ', ' + blobs(B.recordings.elements[0]).length + ' son(s)');
  B.recordings.fail.pack = null; B.recordings.online(false); B.recordings.online(true); await settle();
  ok(docLine(B, 'notstored') === null, 'le paquet gardé, « pas encore gardé » reste à l\'écran');
  B.tap({ act: 'rec-stored' }); await settle();
  ok(blobs(B.recordings.elements[0]).length === 1, 'le paquet gardé, le bouton ne joue pas');
  toFr(B);
  const G = await docPage(f, { recordings: { folder: f.dir, store: true, fail: { pack: '404' } } });
  toFr(G); G.NL.ui.go('doctor'); G.tap({ act: 'rec-stored' }); await settle();
  ok(docText(G, 'notstored') === 'Pas encore gardé.', 'en français : ' + docText(G, 'notstored'));
});

block('« pas encore gardé » : un autre bouton qui parle l\'efface, partir et revenir le laisse, un paquet gardé ailleurs l\'efface', async () => {
  const f = docFolder(true), B = await docPage(f, { recordings: { folder: f.dir, store: true, fail: { pack: '404' } } });
  B.NL.ui.go('doctor');
  B.tap({}); B.tap({ act: 'rec-stored' }); await settle();
  ok(docLine(B, 'notstored') !== null, 'la ligne manque');
  for (const act of ['rec-device', 'rec-range', 'rec-late']) {
    B.tap({ act }); if (act === 'rec-late') { B.NL.ui.go('doctor'); ok(docLine(B, 'notstored') !== null, 'rec-late a défait « pas encore gardé » au toucher'); B.tick(); } await settle();
    ok(docLine(B, 'notstored') === null, 'le bouton ' + act + ' laisse « pas encore gardé » à l\'écran');
    B.tap({ act: 'rec-stored' }); await settle();
  }
  B.tap({ act: 'rec-late' }); B.tap({ act: 'rec-stored' }); await settle();      // rien de gardé : ce bouton ne parle pas, mais défait l'attente
  const spoken = B.heard().length; B.tick();
  ok(B.heard().length === spoken, 'le bouton gardé, sans rien de gardé, ne défait pas le quatrième en attente');
  B.NL.ui.go('vandaag'); B.NL.ui.go('doctor');
  ok(docLine(B, 'notstored') !== null, 'partir et revenir sans paquet gardé efface la ligne');
  B.NL.ui.go('vandaag');
  B.recordings.fail.pack = null; B.recordings.online(false); B.recordings.online(true); await settle();
  B.NL.ui.go('doctor');
  ok(docLine(B, 'notstored') === null && docText(B, 'count') === 'Recordings on this device: 4 of 4', 'un paquet gardé ailleurs : « pas encore gardé » reste : ' + docText(B, 'count'));
});

block('une table sans la phrase (le rejeu) : les deux boutons d\'enregistrement attendent, les deux de l\'appareil parlent', async () => {
  const f = docFolder(false), B = await docPage(f);
  ok(B.NL.packs.count().total === 4 && !B.NL.recordings.has(SENTENCE) && B.NL.recordings.has('hallo'), 'la table de ce bloc');
  B.NL.ui.go('doctor');
  ok(docText(B, 'nosentence') === 'No recording of the test sentence is known on this page: the first two buttons wait.', 'la ligne : ' + docText(B, 'nosentence'));
  ok(docButton(B, 'rec-stored').disabled && docButton(B, 'rec-range').disabled && !docButton(B, 'rec-device').disabled && !docButton(B, 'rec-late').disabled, 'les boutons éteints : ' + JSON.stringify(ACTS.map(a => docButton(B, a))));
  ok(docText(B, 'count') === 'Recordings on this device: 4 of 4', 'le compte reste vrai : ' + docText(B, 'count'));
  const asked = B.recordings.fetches.length;
  B.tap({}); B.tap({ act: 'rec-stored' }); B.tap({ act: 'rec-range' }); await settle();
  ok(B.heard().length === 0 && blobs(B.recordings.elements[0]).length === 0 && B.recordings.fetches.length === asked && docLine(B, 'notstored') === null, 'sans la phrase, un bouton d\'enregistrement a fait quelque chose : ' + JSON.stringify(B.heard()));
  B.tap({ act: 'rec-device' });
  ok(JSON.stringify(B.heard()) === '["' + SENTENCE + '"]' && docLine(B, 'last').attrs.indexOf('data-source="device"') >= 0, 'la voix de l\'appareil : ' + JSON.stringify(B.heard()));
  B.tap({ act: 'rec-late' }); B.tick();
  ok(B.heard().length === 2 && B.heard()[1] === SENTENCE, 'le quatrième bouton : ' + JSON.stringify(B.heard()));
  toFr(B); B.NL.ui.go('doctor');
  ok(docText(B, 'nosentence') === 'Aucun enregistrement de la phrase test n’est connu sur cette page : les deux premiers boutons attendent.', 'en français : ' + docText(B, 'nosentence'));
  /* Avant la table : même chose, la table n'est pas arrivée. */
  const H = await docPage(f, { recordings: { folder: f.dir, store: true, fail: { index: 'hold' } } });
  H.NL.ui.go('doctor');
  ok(docLine(H, 'nosentence') !== null && docButton(H, 'rec-range').disabled, 'avant la table, le bouton par plage est allumé');
  /* La phrase là, la ligne s'en va. */
  const S = await docPage(docFolder(true));
  S.NL.ui.go('doctor');
  ok(docLine(S, 'nosentence') === null && !docButton(S, 'rec-stored').disabled, 'la phrase est connue et la ligne reste');
});

block('sans Cache Storage : le bouton gardé est éteint, la plage joue', async () => {
  const f = docFolder(true), B = await docPage(f, { recordings: { folder: f.dir } });
  B.NL.ui.go('doctor');
  ok(docButton(B, 'rec-stored').disabled && !docButton(B, 'rec-range').disabled, 'les boutons sans Cache Storage');
  B.tap({}); B.tap({ act: 'rec-stored' }); await settle();
  ok(blobs(B.recordings.elements[0]).length === 0 && docLine(B, 'notstored') === null, 'le bouton gardé a joué ou parlé sans Cache Storage');
  B.tap({ act: 'rec-range' }); await settle();
  B.recordings.elements[0].start();
  ok(blobs(B.recordings.elements[0]).length === 1 && docLine(B, 'last').attrs.indexOf('data-source="range"') >= 0, 'la plage sans Cache Storage : ' + docText(B, 'last'));
});

block('sans Cache Storage, la table arrive quand le docteur est déjà à l\'écran : il se redessine, sans une deuxième demande', async () => {
  const f = docFolder(true), B = await docPage(f, { recordings: { folder: f.dir, fail: { index: 'hold' } } });
  B.NL.ui.go('doctor');
  ok(docLine(B, 'nosentence') !== null && docButton(B, 'rec-range').disabled, 'avant la table : ' + JSON.stringify(docButton(B, 'rec-range')));
  B.recordings.release(); await settle();
  ok(docLine(B, 'nosentence') === null && !docButton(B, 'rec-range').disabled && docButton(B, 'rec-stored').disabled, 'la table arrivée, le docteur garde « aucune phrase » : ' + JSON.stringify(docButton(B, 'rec-range')));
  ok(B.recordings.fetches.filter(x => /index\.json/.test(x.url)).length === 1, 'l\'index a été demandé plus d\'une fois');
});

block('le docteur se redessine seul, et seulement quand il est à l\'écran', async () => {
  const f = docFolder(true), B = await docPage(f, { recordings: { folder: f.dir, store: true, fail: { pack: '404' } } });
  let drawn = 0;
  const render = B.NL.ui.render;
  B.NL.ui.render = () => { drawn++; return render(); };
  B.NL.ui.go('vandaag');
  const base = drawn;
  B.say('zebrapad');                                          // le son change : une autre page que le docteur
  B.recordings.fail.pack = null; B.recordings.online(false); B.recordings.online(true); await settle();   // des paquets arrivent
  ok(drawn === base, 'hors du docteur, ses écouteurs ont redessiné ' + (drawn - base) + ' fois');
  B.NL.ui.go('doctor');
  const shown = drawn;
  B.say('zebrapad');
  ok(drawn > shown && docLine(B, 'last').attrs.indexOf('data-source="device"') >= 0, 'le dernier son change, le docteur ne se redessine pas');
  B.recordings.fail.pack = null; B.recordings.online(false); B.recordings.online(true); await settle();
  ok(docText(B, 'count') === 'Recordings on this device: 4 of 4', 'des paquets arrivent, le docteur ne se redessine pas : ' + docText(B, 'count'));
  B.NL.ui.render = render;
});

block('NL.recordings.listen : appelé à chaque changement de last(), arrêté par la fonction rendue, sans effet sans drapeau', async () => {
  const B = await ready();
  let calls = 0, args = 0;
  const wait = B.waiting();
  const stop = B.NL.recordings.listen((...a) => { calls++; args += a.length; });
  ok(B.waiting() === wait, 'listen() arme un minuteur');
  const bad = B.NL.recordings.listen(() => { throw new Error('écouteur qui échoue'); });
  B.recordings.holdStart = true;
  B.say('zebrapad');
  ok(calls === 1 && B.NL.recordings.last().ms === null, 'le son demandé : ' + calls + ' appel(s)');
  B.recordings.releaseStart();
  ok(calls === 2 && B.NL.recordings.last().ms === 0, 'le départ de la voix de l\'appareil : ' + calls + ' appel(s)');
  B.recordings.releaseStart();
  ok(calls === 2, 'un départ de trop a appelé l\'écouteur');
  B.say('hallo'); await flush();
  ok(calls === 2, 'un enregistrement demandé n\'est pas encore un son : ' + calls);
  B.recordings.elements[0].start();
  ok(calls === 3 && B.NL.recordings.last().source === 'range', 'le « playing » : ' + calls + ' appel(s)');
  B.NL.recordings.note('x', 'device', 5);
  ok(calls === 4 && args === 0 && B.waiting() === wait, 'note() avec un délai : ' + calls + ', ' + args + ' argument(s), ' + (B.waiting() - wait) + ' minuteur(s)');
  stop(); stop(); bad();
  B.say('zebrapad');
  ok(calls === 4, 'l\'écouteur arrêté est encore appelé');
  const O = page({ config: {} });
  let off = 0; O.NL.recordings.listen(() => { off++; });
  O.say('zebrapad'); O.say('hallo');
  ok(off === 0 && O.NL.recordings.last() === null, 'sans drapeau, listen() est appelé');
});

block('opts.range : le réseau, ni la mémoire ni le paquet gardé, et ce qu\'il rend remplace la mémoire', async () => {
  const B = await ready();
  B.recordings.fail.pack = 'whole';
  B.say('hallo'); await flush(); B.recordings.elements[0].start();
  ok(B.NL.recordings.last().source === 'whole', 'la première source : ' + B.NL.recordings.last().source);
  B.recordings.fail.pack = null;
  const asked = B.recordings.fetches.length;
  B.say('hallo', { range: true }); await flush();
  const f = B.recordings.fetches;
  ok(f.length === asked + 1 && /^bytes=\d+-\d+$/.test(f[f.length - 1].range) && f[f.length - 1].cache === 'no-store', 'opts.range ne demande pas le réseau : ' + (f.length - asked) + ' requête(s)');
  const el = B.recordings.elements[0];
  ok(blobs(el).length === 2 && same(blobs(el)[1].bytes, FIX.bytes.hallo), 'les octets de la plage');
  el.start();
  ok(B.NL.recordings.last().source === 'range', 'la source de opts.range : ' + B.NL.recordings.last().source);
  B.say('hallo'); await flush(); el.start();
  ok(B.recordings.fetches.length === asked + 1 && B.NL.recordings.last().source === 'range', 'la mémoire n\'a pas pris la plage : ' + B.recordings.fetches.length + ', ' + B.NL.recordings.last().source);
  /* Un hôte qui répond 200 à la plage : tout le paquet, et la source le dit. */
  B.recordings.fail.pack = 'whole';
  B.say('hallo', { range: true }); await flush(); el.start();
  ok(B.NL.recordings.last().source === 'whole', 'opts.range, l\'hôte répond 200 : ' + B.NL.recordings.last().source);
  /* Un texte que la table ne porte pas : la voix de l'appareil, même avec opts.range. */
  B.say('zebrapad', { range: true }); await flush();
  ok(B.heard().slice(-1)[0] === 'zebrapad', 'opts.range sur un texte sans enregistrement ne dit rien');
});
```

Run `node test/player.js .`. On the code as it stands (before Step 2) it must print `FAIL:` lines, the first of them `FAIL: le docteur sans drapeau : l'écran d'avant, ni bloc ni bouton, et rien de demandé : TypeError: B.NL.packs.canKeep is not a function`, and end `ÉCHEC(S) sur …` with a non-zero exit (on the copy: 45 `FAIL` lines, ending `45 ÉCHEC(S) sur 181`, the 26th and 27th of them being the new checks of the row, `FAIL: styles.css : la rangée des quatre boutons du docteur ne passe pas à la ligne (…)` and `FAIL: les quatre boutons ne sont pas les enfants d'une seule .row …`).

- [ ] **Step 2: `src/core/recordings.js`.** Four edits, comments in French as the file's are. Beyond the calls this task declares (Step 6), no comment and no string it adds under `src/`, in this file or another, may contain the text `say(`, `playBoth(` or `data-say=`: `test/spoken.js`'s first guard counts those texts wherever they stand in a file of `src/`, comments included (only `function say(` and `function playBoth(` are skipped).
  1. After the line `const mem = [];            // { text, bytes, source }, le plus récent à la fin`, add `const fns = [];            // les écouteurs de last() : listen(fn)` and `const tell = () => { fns.slice().forEach(f => { try { f(); } catch (e) {} }); };`.
  2. In `bytesFor(text, opts)`, as its first line: `if (opts && opts.range) return fromRange(text).then(r => remember(text, r.bytes, r.source));` (with a one-line comment: the doctor's range skips memory and the kept pack, and what it fetches replaces memory's entry).
  3. Call `tell()`: in the `playing` listener, at the end of the `if (!p.started) { … }` block, after `last = { … }`; in `note(text, source, ms, since)`, replacing `if (ms !== null) return null;` by `if (ms !== null) { tell(); return null; }` and adding `tell();` after `pending = e;`; and in the function `note` returns, after `e.ms = Date.now() - t0;`, so that it reads `() => { if (pending === e) { pending = null; e.ms = Date.now() - t0; tell(); } }`.
  4. Before the `return {` of the module, add `function listen(fn) { fns.push(fn); return () => { const i = fns.indexOf(fn); if (i >= 0) fns.splice(i, 1); }; }` (a comment says: called with no argument whenever `last()` changes; returns the function that stops it; nothing polls), and add `listen` to the returned object, after `note`.

- [ ] **Step 3: `src/core/packs.js`.** After the line `const store = () => (window.caches && …);` add `const canKeep = () => !!(on() && store());` with a comment (English or French as the file's: it is French) saying it is the condition `start()` poses and the one the doctor reads. In `start()` replace `if (!on() || !store()) return Promise.resolve();` by `if (!canKeep()) return Promise.resolve();`. Add `canKeep` to the returned object, after `listen`. `run()` and `stored()` keep their own two-part test (their condition is the same).

- [ ] **Step 4: The keys, in `src/core/fr.js` and `src/core/en.js`.** After the line `docRecOther: …` of each file add, with a comment line `/* --- le docteur : les enregistrements du cours --- */` (`/* --- the doctor: the course's recordings --- */` in `en.js`), the keys of Interfaces with these values (FR then EN), `’` as the files write it:
  FR:

```js
  docRecTitle: 'Les enregistrements du cours',
  docRecCount: (n, total) => 'Enregistrements sur cet appareil : ' + n + ' sur ' + total,
  docRecUnknown: 'Enregistrements sur cet appareil : pas encore connus',
  docRecNoStore: 'Ce navigateur ne garde pas les enregistrements : ils se jouent tant que tu es en ligne.',
  docRecKept: 'Stockage gardé par le navigateur : oui',
  docRecNotKept: 'Stockage gardé par le navigateur : non',
  docRecKeptUnknown: 'Stockage gardé par le navigateur : pas connu',
  docRecLastNone: 'Dernier son : aucun pour l’instant',
  docRecLast: (src, ms) => 'Dernier son : ' + src + ', démarré après ' + ms + ' ms',
  docRecLastWait: src => 'Dernier son : ' + src + ', pas encore démarré',
  docRecSrcStored: 'gardé sur cet appareil',
  docRecSrcRange: 'une plage du réseau',
  docRecSrcWhole: 'tout le paquet du réseau',
  docRecSrcDevice: 'la voix de l’appareil',
  docRecNoSentence: 'Aucun enregistrement de la phrase test n’est connu sur cette page : les deux premiers boutons attendent.',
  docRecNotStored: 'Pas encore gardé.',
  docRecBtnStored: 'Enregistrement gardé',
  docRecBtnRange: 'Enregistrement par plage',
  docRecBtnDevice: 'Voix de l’appareil',
  docRecBtnLate: 'Voix de l’appareil, 1,5 s après',
```

  EN:

```js
  docRecTitle: 'The course’s recordings',
  docRecCount: (n, total) => 'Recordings on this device: ' + n + ' of ' + total,
  docRecUnknown: 'Recordings on this device: not known yet',
  docRecNoStore: 'This browser keeps no recordings: they play while you are online.',
  docRecKept: 'Storage kept by the browser: yes',
  docRecNotKept: 'Storage kept by the browser: no',
  docRecKeptUnknown: 'Storage kept by the browser: not known',
  docRecLastNone: 'Last sound: none yet',
  docRecLast: (src, ms) => 'Last sound: ' + src + ', started after ' + ms + ' ms',
  docRecLastWait: src => 'Last sound: ' + src + ', has not started',
  docRecSrcStored: 'kept on this device',
  docRecSrcRange: 'a range from the network',
  docRecSrcWhole: 'the whole pack from the network',
  docRecSrcDevice: 'the device’s voice',
  docRecNoSentence: 'No recording of the test sentence is known on this page: the first two buttons wait.',
  docRecNotStored: 'Not stored yet.',
  docRecBtnStored: 'Kept recording',
  docRecBtnRange: 'Recording by range',
  docRecBtnDevice: 'Device voice',
  docRecBtnLate: 'Device voice, 1.5 s later',
```

- [ ] **Step 5: `src/ui/doctor.js`, then `styles.css`.** Five edits, comments in French, then a run.
  1. After `const TEST = 'Goeiemorgen, alles goed met u?';` add `const LATE_MS = 1500;` (comment: the fourth button) and replace the state line by `let S = { heard: null, mic: null, micKey: '', rec: 'idle', notStored: false, late: null };`.
  2. Insert, **before the line `function render() {`**, this block (no comment of yours may contain `say(`):

```js
  /* ---------------- les enregistrements du cours (tâche 7) ----------------
     Le bloc et ses quatre boutons n'existent qu'avec le drapeau (NL.recordings.on()) : sans lui, l'écran est celui
     d'avant. La phrase test est la dernière de audio/index.json ; une table qui ne la porte pas (ou pas encore) laisse
     les deux boutons d'enregistrement sans effet, et le bloc le dit. */
  /* La source du dernier son, dite par une clé de NL.t lue au dessin (la langue a pu changer). */
  const SOURCES = { stored: 'docRecSrcStored', range: 'docRecSrcRange', whole: 'docRecSrcWhole', device: 'docRecSrcDevice' };
  const recOn = () => !!(NL.recordings && NL.recordings.on());
  const hasSentence = () => recOn() && NL.recordings.has(TEST);
  const canStored = () => hasSentence() && NL.packs.canKeep();
  const dis = ok => (ok ? '' : ' disabled');
  let tableAsked = false;
  /* Le docteur se redessine s'il est à l'écran. */
  const again = () => { if (NL.ui.route === 'doctor') NL.ui.render(); };

  function recordingsBlock() {
    if (!recOn()) return '';
    /* La table des enregistrements, une fois pour la page : load() est mémorisée, elle ne redemande rien ; sans Cache Storage
       personne d'autre ne dit au docteur qu'elle est arrivée. */
    if (!tableAsked) { tableAsked = true; NL.recordings.load().then(again); }
    const canKeep = NL.packs.canKeep(), c = NL.packs.count(), kept = NL.packs.persisted(), last = NL.recordings.last();
    const form = !canKeep ? 'nostore' : c.total > 0 ? 'count' : 'unknown';
    const line = (doc, text, attrs) => '<p class="doc-line" data-doc="' + doc + '"' + (attrs || '') + '>' + esc(text) + '</p>';
    let lastLine;
    if (!last) lastLine = line('last', t.docRecLastNone, ' data-source="none" data-ms="none"');
    else {
      const src = t[SOURCES[last.source]] || last.source;
      lastLine = line('last', last.ms === null ? t.docRecLastWait(src) : t.docRecLast(src, last.ms),
        ' data-source="' + esc(last.source) + '" data-ms="' + (last.ms === null ? 'wait' : last.ms) + '" data-text="' + esc(last.text) + '"');
    }
    return '<section class="doc-block" data-doc="recordings">' +
      '<h4>' + t.docRecTitle + '</h4>' +
      line('count', form === 'nostore' ? t.docRecNoStore : form === 'count' ? t.docRecCount(c.stored, c.total) : t.docRecUnknown,
        ' data-form="' + form + '"') +
      (canKeep ? line('storage', kept === true ? t.docRecKept : kept === false ? t.docRecNotKept : t.docRecKeptUnknown,
        ' data-kept="' + (kept === null ? 'unknown' : kept ? 'yes' : 'no') + '"') : '') +
      lastLine +
      (hasSentence() ? '' : line('nosentence', t.docRecNoSentence)) +
      (S.notStored ? line('notstored', t.docRecNotStored) : '') +
      '<div class="row">' +
      '<button class="btn" data-act="rec-stored"' + dis(canStored()) + '>' + t.docRecBtnStored + '</button>' +
      '<button class="btn" data-act="rec-range"' + dis(hasSentence()) + '>' + t.docRecBtnRange + '</button>' +
      '<button class="btn" data-act="rec-device">' + t.docRecBtnDevice + '</button>' +
      '<button class="btn" data-act="rec-late">' + t.docRecBtnLate + '</button>' +
      '</div></section>';
  }

  /* Un son d'essai : opts dit lequel (rien : le chemin ordinaire ; range : le réseau ; device : la voix de l'appareil). */
  function hear(opts) {
    clearTimeout(S.late); S.late = null; S.notStored = false;
    NL.speech.say(TEST, opts);
    NL.ui.render();
  }
  function hearStored() {
    clearTimeout(S.late); S.late = null;
    if (!canStored()) return;
    NL.packs.stored(TEST).then(b => {
      if (NL.ui.route !== 'doctor') return;
      if (b) hear({}); else { S.notStored = true; NL.ui.render(); }
    });
  }
  function hearLate() {
    clearTimeout(S.late);
    S.late = setTimeout(() => { S.late = null; if (NL.ui.route === 'doctor') hear({ device: true }); }, LATE_MS);
  }
  /* Le docteur apprend ici que le dernier son ou le nombre de paquets a changé, et se redessine s'il est à l'écran. */
  if (recOn() && NL.packs) {
    NL.recordings.listen(again);
    NL.packs.listen(() => {
      if (!S.notStored) { again(); return; }
      NL.packs.stored(TEST).then(b => { if (b) S.notStored = false; again(); });
    });
  }
```
  3. In `render()`, after the `'</section>' +` that closes the voices section and its blank line, and before `'<section class="doc-block">' +` of the microphone, add the line `recordingsBlock() +` (and a blank line).
  4. In `click`, after the line `if (d.act === 'play') { … }`, add:

```js
      if (d.act === 'rec-stored') { hearStored(); return; }
      if (d.act === 'rec-range') { if (hasSentence()) hear({ range: true }); return; }
      if (d.act === 'rec-device') { if (recOn()) hear({ device: true }); return; }
      if (d.act === 'rec-late') { if (recOn()) hearLate(); return; }
```
  5. In `styles.css`, after the line `.doc-line{margin:0;font-size:15px}` (the rules of the doctor's blocks begin at `.doc-block{`), add this line. The block's four buttons are in one `<div class="row">`, and `.row{display:flex;gap:9px}` does not wrap, so at 390 px the fourth button ends off the screen; the rule is scoped to this block, so no other row of the doctor changes:

```css
.doc-block[data-doc="recordings"] .row{flex-wrap:wrap}
```
  6. Run `node test/player.js .`: it ends `TOUT PASSE : 233 vérifications`.

- [ ] **Step 6: The lister.** Run `node test/spoken.js .`: it now fails its first guard, `FAIL: le code de src/ et les SITES disent la même chose : … ["src/ui/doctor.js : 2 appel(s) ou data-say, 1 déclaré(s) : 1 de plus que les SITES de tools/audio/lib/spoken.js"]` (the red of the guard; two more `FAIL` lines follow it, 3 in all on the copy). In `tools/audio/lib/spoken.js`, in the entry of `SITES` whose `id` is `'doctor.test'`, change its `where` from `{ 'src/ui/doctor.js': 1 }` to `{ 'src/ui/doctor.js': 2 }`, and nothing else (task 1's Step 2 writes each entry on one line that begins `{ id: '<id>', where: { … }`). It then prints `11 fichiers de src/ comptés, 29 appels et data-say, le routeur du toucher compris` (the figures were 11 and 28: the files stay 11, and the calls gain the doctor's second), still `22 endroits, 3842 textes distincts, 118 à jeton, 3502 dans une unité`, and ends `TOUT PASSE : 44 vérifications`. Then `node test/recordings.js .` ends `ENREGISTREMENTS CONFORMES`.

- [ ] **Step 7: Each row fails its test.** Not a code step: it proves that each thing the Interfaces say the code does is pinned. For each row but row 46, copy the file aside (`cp <file> <WS>/tmp/<name>.good`), make the one change, run `node test/player.js .`, see the `FAIL:` line given (the first printed), and put the file back. A row says where its change is made: `R` is `src/core/recordings.js`, `P` is `src/core/packs.js`, `D` is `src/ui/doctor.js`, `S` is `styles.css`.
  1. R: delete the `opts.range` line of Step 2.2; or make it ask the kept pack first (`fromStore(…)`); or add `&& !mem.some(m => m.text === text)` to its `if` (with the text in memory the line is passed over, and the path below it runs as before); or D: `rec-range` calls `hear({})`: `FAIL: par plage : 0 plage(s) demandée(s), 2 son(s)`.
  2. R: `tell()` out of the start listener `note` returns: `FAIL: après le départ, sans appui : Last sound: the device’s voice, has not started`.
  3. R: `tell()` out of the `playing` listener: `FAIL: gardé : Last sound: none yet`.
  4. R: `tell()` out of `if (ms !== null) { … }`: `FAIL: note() avec un délai : 3, 0 argument(s), 0 minuteur(s)`.
  5. R: `tell()` after `pending = e;` removed: `FAIL: le son demandé : 0 appel(s)`.
  6. R: `tell` calls `f(1)`: `FAIL: note() avec un délai : 4, 4 argument(s), 0 minuteur(s)`.
  7. R: `try { f(); } catch (e) {}` becomes `f();`: `FAIL: NL.recordings.listen : appelé à chaque changement de last(), arrêté par la fonction rendue, sans effet sans drapeau : Error: écouteur qui échoue`.
  8. R: `listen` returns `() => {}`: `FAIL: l'écouteur arrêté est encore appelé`.
  9. R: `listen` also arms `setTimeout(() => {}, 1000)`: `FAIL: l'attente de 1200 ms n'est pas posée au say`.
  10. R: `note` without its `if (!on()) return null;`: `FAIL: sans drapeau, ni last() ni départ écouté`.
  11. R: `opts.range` does not `remember` what it fetched: `FAIL: gardé après plage : la mémoire ne garde pas la source de la plage :  data-source="stored" data-ms="0" data-text="Goeiemorgen, alles goed met u?"`.
  12. R: `opts.range` remembers the source as `'range'` whatever the host answered: `FAIL: opts.range, l'hôte répond 200 : range`.
  13. `src/core/speech.js`: `rec.has(text)` becomes `rec.on()` (a text the table lacks goes to the recording player): `FAIL: un autre nom : ["Ik heet Anna."], 1 requête(s)`.
  14. P: `canKeep` without `on()` (`!!store()`): `FAIL: canKeep() sans drapeau`. 15. P: `canKeep` without `store()` (`!!on()`): `FAIL: sans Cache Storage, canKeep() n'est pas faux`. 16. P: `canKeep` is `false`: `FAIL: avec Cache Storage et le drapeau, canKeep() n'est pas vrai`.
  17. D: `LATE_MS = 1000`: `FAIL: quatrième bouton : le délai n’est pas de 1500 ms, ou un énoncé part avant lui : 0`.
  18. D: `again` without its test of the route: `FAIL: « playing » n'a pas levé l'attente` (eight FAIL lines in all: a redraw of a page whose screen is not bound throws).
  19. D: `canStored` without `NL.packs.canKeep()`: `FAIL: les boutons sans Cache Storage`.
  20. D: `recordingsBlock` without its `if (!recOn()) return '';`: `FAIL: le docteur sans drapeau montre le bloc ou un bouton`.
  21. D: `hearLate`'s timer without the test of the route: `FAIL: le quatrième bouton parle sur un autre écran`.
  22. D: `hasSentence` without `NL.recordings.has(TEST)`: `FAIL: la ligne : null`.
  23. D: `if (b) S.notStored = false;` removed from the `NL.packs.listen` callback: `FAIL: le paquet gardé, « pas encore gardé » reste à l'écran`.
  24. D: `form` without `nostore`: `FAIL: sans Cache Storage : Recordings on this device: not known yet`. 25. D: `form` always `count`, or `unknown` replaced by `count`: `FAIL: avant la table : Recordings on this device: 0 of 0`.
  26. D: the storage line shown whatever `canKeep`: `FAIL: sans Cache Storage, la ligne du stockage est là`. 27. D: `data-kept` with `yes` and `no` swapped: `FAIL: {} : Storage kept by the browser: yes`. 28. D: in `recordingsBlock`, the declaration of `kept` becomes `kept = NL.packs.persisted() === true ? null : NL.packs.persisted()` and nothing else changes (the line and the attribute then read the new value): `FAIL: {} : Storage kept by the browser: not known`.
  29. D: `data-ms` reads `none` for `wait`: `FAIL: en stored, sans départ : Last sound: kept on this device, has not started`.
  30. D: the `NL.recordings.load()` line of `recordingsBlock` removed: `FAIL: la table arrivée, le docteur garde « aucune phrase » : {"disabled":true}`.
  31. D: `NL.recordings.listen(again);` removed: `FAIL: gardé : Last sound: none yet`. 32. D: the `NL.packs.listen` callback returns where it called `again()` (no `notStored`): `FAIL: la table arrivée : Recordings on this device: 0 of 4 (sans appui : la page se redessine seule)`.
  33. D: the callback clears `S.notStored` only while the doctor is shown: `FAIL: un paquet gardé ailleurs : « pas encore gardé » reste : Recordings on this device: 4 of 4`.
  34. D: `hear` without `S.notStored = false`: `FAIL: le bouton rec-device laisse « pas encore gardé » à l'écran`. 35. D: `S.notStored = true;` without the redraw after it: `FAIL: paquet absent : null, 0 son(s)`.
  36. D: `hearLate` without its `clearTimeout(S.late)`: `FAIL: deux touchers du quatrième bouton : 2 énoncé(s)`. 37. D: `hear` without its `clearTimeout`: `FAIL: le bouton rec-device ne défait pas le quatrième en attente`. 38. D: `hearStored` without its `clearTimeout`: `FAIL: le bouton gardé, sans rien de gardé, ne défait pas le quatrième en attente`.
  39. D: the timer of `hearLate` armed inside a `Promise.resolve().then(…)`: `FAIL: quatrième bouton : rien n'a été dit après le délai, ou le départ est déjà compté`.
  40. D: `rec-range` without its `hasSentence()` test, or `rec-device` without its `recOn()` test: `FAIL: sans drapeau, un bouton du bloc a fait quelque chose : ["Goeiemorgen, alles goed met u?"]`. 41. D: `rec-late` without its `recOn()` test: `FAIL: sans drapeau, un bouton du bloc a fait quelque chose : []`. 42. D: `hearStored` without `if (!canStored()) return;`: `FAIL: sans la phrase, un bouton d'enregistrement a fait quelque chose : []`.
  43. D: `rec-stored` plays with `{ device: true }`: `FAIL: gardé : les octets joués ne viennent pas du paquet gardé : 0, 0 plage(s)`. 44. D: `rec-device` plays with `{}`: `FAIL: voix de l'appareil : []`.
  45. D: the `rec-range` and `rec-device` buttons swapped in `recordingsBlock`, or `recordingsBlock() +` moved before the capability section, or right before the voices section (so right after the section that precedes it): `FAIL: l'ordre des boutons, ou la place du bloc entre les voix et le micro`.
  46. D: `if (!tableAsked) {` becomes `if (true) {` (asked at each drawing): do not make this change. The page then redraws without end and the test never ends.
  47. D: `hearLate` clears `S.notStored` at the tap (`clearTimeout(S.late); S.notStored = false;`): `FAIL: rec-late a défait « pas encore gardé » au toucher`. 48. D: the `last` line with no sound without `data-ms="none"`: `FAIL: sans son : Last sound: none yet`. 49. D: the block's `<h4>` holds an empty text in place of `t.docRecTitle`: `FAIL: le titre du bloc manque`.
  50. S: the rule taken out of `styles.css`, or `flex-wrap:wrap` there replaced by `flex-wrap:nowrap`, or `recordings` in its selector changed: `FAIL: styles.css : la rangée des quatre boutons du docteur ne passe pas à la ligne (.doc-block[data-doc="recordings"] .row{flex-wrap:wrap})`. 51. D: the `rec-late` button moved after the `'</div>'` that closes the row: `FAIL: les quatre boutons ne sont pas les enfants d'une seule .row de la section data-doc="recordings" : ["rec-stored","rec-range","rec-device"]`; with `class="row"` of that `div` renamed the list is `[]`; with `data-doc="recordings"` of the section renamed, row 45's line comes first and this one second (2 `FAIL` lines).

- [ ] **Step 8: The suites that read what this task changes (G35).** `sh build.sh` ends `built (local only) index.html (…), artifact.html (…)`. Then one at a time, each ending with its last line: `node test/player.js .` (`TOUT PASSE : 233 vérifications`, then `node test/player.js . | tail -1` against `<WS>/tmp/t7-player-before.txt` (which reads `TOUT PASSE : 118 vérifications`) differs only by the count); `node test/store.js .` (`TOUT PASSE : 107 vérifications`, task 6's own count, unchanged by this task); `node test/spoken.js .` and `node test/recordings.js .` as in Step 6; `node test/screens.js .` (`SCREENS OK`, 10 s on the performance threads, beside other work of this writing: it does not render the block, which needs the flag); `node test/sync.js .` (`247 checks, SYNC OK`, 10 s, same words: it reads the doctor's text after a flush, with the flag off); `node test/sim.js .` (`ALL FLOWS OK`, 2 s, same words: it renders the doctor); `node test/tools/audio.js .` (`OUTIL AUDIO CONFORME`). `test/journey.js` taps `play`, `heard-yes`, `recheck` and `rec` on the doctor and reads its text, with the flag off, which the first block of the new tests pins; `test/run-all.sh` runs it eight times (a loop over eight voice and browser lines), 83 s for one (`2926 checks, NO PROBLEMS`) on the performance threads, beside a full suite and other work of this writing, so it is left to the suite (call C35: more than four minutes together). `test/firstrun.js` and `test/hooks.js` do not name the doctor (`grep -c doctor` prints `0` for each). In place of `test/smoke.js`, which the suite runs: `grep -nE "\bvar\b|\?\.[A-Za-z_([]" src/ui/doctor.js src/core/recordings.js src/core/packs.js src/core/fr.js src/core/en.js` prints nothing, and `grep -nE "\.setTimeout\s*=[^=]|runIn(New|This)?Context" test/player.js` prints nothing. `.cache` and the packages aside (G36): `mv .cache .cache.off` (if there is one), `mv tools/audio/node_modules tools/audio/node_modules.off` (if there is one), `node test/player.js .` (same last line), then `if [ -d .cache ]; then mv .cache <WS>/tmp/cache-made-$(date +%s); fi`, `mv .cache.off .cache`, `mv tools/audio/node_modules.off tools/audio/node_modules` (skip a move whose folder is not there). **Left to the suite, named (G35): `test/smoke.js` (it can take more than the ten minutes of a foreground command: on this desktop, 944 s in one measurement and 381 s in another) and `test/lang.js`** (call C35: on a proof copy it had not ended after ten minutes on the performance threads, beside a full suite and other work of this writing, more than the four minutes of a foreground command). `styles.css` is read by `test/smoke.js` (it must not hold `doc-tier`), by `test/screens.js` (the rules of `.toast`, `.lz-w`, `.lz-w.on` and `.tile-card.lz-locked`) and by `test/lang.js` (the rule of `.anchor`): the new rule touches none of them. What the suite will ask of this task's files: `smoke.js`'s `syntax` check finds no `var` and no `?.` in `src/ui/doctor.js`, `src/core/recordings.js`, `src/core/packs.js`, `src/core/fr.js`, `src/core/en.js` or in the built pages; its `suites` check finds no replaced `setTimeout`, no hand-run source and no hand-built click in `test/player.js`; its doctor check finds `CAPABILITIES` unchanged and no getter. `lang.js` finds every `docRec…` key in both tables with the same arity and digits (a function is called with `3, 7, 12`: `docRecCount(3, 7)` reads `… 3 of 7` and `… 3 sur 7`), and no French literal in the three files of `src/` this task changes. Before the commit, this file, written as `<WS>/tmp/doccheck.js` (never in the commit, never under `test/`) and run from the repository's root with `node <WS>/tmp/doccheck.js`, makes the first of those checks: it prints `28 clés docRec, 0 fausses` when every `docRec…` key stands in both tables, each with the same kind (a text, or a function of the same number of arguments) and two different texts, and prints `FAUX <key>` for each that does not. The sweep for French literals stays the suite's.

```js
const fs = require('fs'), vm = require('vm');
const NL = {}, ctx = vm.createContext({ NL, window: {} });
['src/core/fr.js', 'src/core/en.js'].forEach(f => vm.runInContext(fs.readFileSync(f, 'utf8'), ctx));
const fr = NL.tables.fr, en = NL.tables.en, keys = new Set();
[fr, en].forEach(t => Object.keys(t).forEach(k => { if (/^docRec/.test(k)) keys.add(k); }));
let bad = 0;
keys.forEach(k => {
  const f = fr[k], e = en[k], same = k in fr && k in en && typeof f === typeof e && (typeof f !== 'function' || f.length === e.length);
  if (!same || (typeof f === 'function' ? f(3, 7) === e(3, 7) : f === e)) { bad++; console.log('FAUX', k); }
});
console.log(keys.size + ' clés docRec, ' + bad + ' fausses');
```

- [ ] **Step 9: Commit.** `git status --short` lists only `index.html`, `artifact.html`, `src/core/en.js`, `src/core/fr.js`, `src/core/packs.js`, `src/core/recordings.js`, `src/ui/doctor.js`, `styles.css`, `test/player.js` and `tools/audio/lib/spoken.js`; then `git add` those ten paths and commit with the message `feat(audio): the doctor shows what the recordings do on this device: n of N, whether the browser keeps the storage, the last sound and its delay, and four buttons that play the test sentence from the kept pack, by range and on the device's voice, at once and 1.5 s later; NL.recordings.listen, opts.range and NL.packs.canKeep (#206)`.

Done when: `node test/player.js .` ends `TOUT PASSE : 233 vérifications` (the baseline's count plus the new checks), each row of Step 7 but row 46 fails the test it names, `node test/sync.js .` ends `247 checks, SYNC OK` and `node test/sim.js .` ends `ALL FLOWS OK`, `node test/spoken.js .` prints `29 appels et data-say` and ends `TOUT PASSE : 44 vérifications`, `node test/recordings.js .` ends `ENREGISTREMENTS CONFORMES`, `sh build.sh` ends `built (local only) …` with `index.html` and `artifact.html` committed, the doctor of a page without the flag holds none of `data-doc=`, `rec-stored`, `rec-range`, `rec-device` and `rec-late`, and the commit holds exactly the ten paths of Step 9, and `styles.css` holds `.doc-block[data-doc="recordings"] .row{flex-wrap:wrap}` (that the row wraps is first measured at the gate: « Not proved here »).

### Task 8: The build: audio/ into dist/, the flag, vercel.json; each built page moved into place

Class: mechanical
Ticket: #206, #170
Promises: none.

Why: D83, D90 and D94. `index.html` gets `recordings:true` in its `NL_CONFIG` (`artifact.html` has none and keeps the device's voice), `dist/` gets `audio/`, `vercel.json` gives `audio/index.json` `no-store` and the packs a year's `immutable`; and, for #170's second box only (D94: the ticket stays open), `build.sh` writes each page whole to a temporary name and moves it into place, so that a build that cannot read a source stops with a status that is not 0 and leaves the pages it found.

Files:
- Modify: `build.sh`, `vercel.json` (two rules), `.gitignore` (two lines after `dist/`, call C42), `test/recordings.js` (new functions after `credit()`, three calls in `main()`, two requires, its header comment), `test/player.js` (one block before the final `(async () => {`). `test/run-all.sh` gains no line.
- Rebuilt: `index.html` (committed: it gains the flag) and `artifact.html` (`sh build.sh`, local-only build; unchanged, so not in the commit: Step 8).
- Read by `test/smoke.js` (G35, Step 7): `build.sh`, `test/recordings.js`, `test/player.js`; by `test/tools/fanout.js`: `.gitignore`.

Interfaces:
- Consumes: `audio/` as task 4 commits it (`index.json` and the packs it names, one flat folder); `test/recordings.js`'s `read`, `ok`, `same`, `none` and `ROOT`; `test/player.js`'s `page(extra)`, `flush()` and `block(name, fn)`; `window.NL_CONFIG.recordings === true` as `src/core/recordings.js` reads it.
- Produces, `dist/` after `sh build.sh`: `index.html`, `manifest.webmanifest`, `sw.js`, `icons/` and `audio/` (a copy of the folder: `index.json` and the packs). `sw.js` is as task 6 left it. `artifact.html` is not in `dist/`.
- Produces, the flag: `index.html` holds, on one line, `<script>window.NL_CONFIG={supabaseUrl:"…",supabaseAnonKey:"…",recordings:true};</script>`, from the one `printf` both builds go through, so `grep -c "recordings:true" index.html artifact.html` prints `index.html:1` and `artifact.html:0`. `artifact.html` never assigns `window.NL_CONFIG` (`src/core/sync.js` reads the word: the test looks for `window.NL_CONFIG=`).
- Produces, `build.sh`: `lf()` (`tr -d '\015' < "$1"`, each source read through it); the temporary names `index.html.new` and `artifact.html.new`, beside the pages, taken away by `trap … EXIT`; the order: both pages written, `mv` of each, then `dist/`.
- Produces, `.gitignore`: the lines `/index.html.new` and `/artifact.html.new`, right after `dist/`.
- Produces, `test/recordings.js`: `pages()`, `vercel()`, `build()`, called after `credit();` and before the summary line, and the constant `TEMP_PAGES`; `build()` writes a `shim/mv` into its own copy under `os.tmpdir()`. Its constants stay the one place a count of committed recordings is written: this task counts none (`dist/audio/` is compared with `audio/` file by file).
- Produces, `test/player.js`: one block, « la page entière sans NL_CONFIG, comme artifact.html … ».
- Produces, the counts: `test/recordings.js` ends with the count Step 1 recorded plus 34 checks, `test/player.js` with the count Step 1 recorded plus 4. On the proof copy: 26 then 60, 233 then 237. None of the 34 loops over the files of `audio/` (each folder is compared with one `same` or `none`), so the 34 are as many on the run's folder of recordings as on a folder with the first five of each pack.

Notes:
- **The script before this task, measured** (`src/ui/home.js` moved away): `cat: src/ui/home.js: No such file or directory` twice, `built (local only) …`, exit 0, and both pages lost that script: each page was `{ … } | tr -d '\015' > page`, and a pipe's status is `tr`'s. On this desktop's `sh` (GNU bash) the line is `build.sh: line 86: src/ui/home.js: No such file or directory` and the status 1. That line and that status are this desktop's sh's: another sh words the line otherwise and may give another status that is not 0 (dash: `build.sh: 86: cannot open src/ui/home.js: No such file`, 2). The test pins the source's name in the error output and a status that is not 0.
- **What a build that fails leaves, case by case.** A source that cannot be read, or a page that cannot be written (the test makes `artifact.html.new` a folder): status not 0, `index.html`, `artifact.html` and `dist/` byte for byte as they were, no temporary page; both are tested. A `mv` that fails, measured here with PowerShell's `FileShare.Read` on a page: the first (`index.html` held: `mv: cannot move 'index.html.new' to 'index.html': Device or resource busy`, status 1) leaves both pages and `dist/` as they were; the second (`artifact.html` held, status 1) leaves `index.html` the new page and `artifact.html` and `dist/` the old ones, since `dist/` is copied after both moves; no temporary page in either, and the next build that ends well puts both pages and `dist/` right. The second case is pinned on every host by a shim: the test writes `shim/mv` in its copy (it exits 1 when an argument is `artifact.html.new`, else runs the real `mv`), puts it first on `PATH` for one build of a changed source, and reads the status, the three files and the names. A page that Node holds open does not stop the move: the test pins that.
- **The temporary pages** are beside the pages (a rename on one volume), and `.gitignore` names them (call C42). A build that ends by an error or `exit` takes them away with the script's own `trap 'rm -f …' EXIT` line (a line of `build.sh`). A build that is stopped by a signal, or killed, may leave them; `.gitignore` names them, so `git status` does not show them and `git add` does not take them, and the next build writes over them.
- **`vercel.json`.** No existing rule sets `Cache-Control` or `Content-Type` for `audio/…`: the test pins that. A glob such as `audio/*.pack` is not a source: Vercel's documentation (`vercel.com/docs/project-configuration/vercel-json`, headers; read 2026-12-27) says of `source`: « A pattern that matches each incoming pathname (excluding querystring). » and gives regular expressions, not globs. So the sources are `/audio/index.json` and `/audio/(.*)\\.pack` (`\\.` in the JSON is `\.`). Continuing past a match « is the default behavior », so `/(.*)` adds its headers to each audio response; no other rule sets either key. The test uses `new RegExp('^' + source + '$')` for Vercel's matcher.
- **`test/recordings.js`.** Task 4's part says this suite « builds no page »: that changes (it runs `sh build.sh` on a copy under `os.tmpdir()`, removed in a `finally`; nothing is built in the repository's folder); « no network » stays. Three files of the copy are made CRLF before its first build, which pins that the pages hold no carriage return. `dist/audio/` is compared with `audio/` by one flat `readdirSync` of each (`smoke.js`'s `handWalkers` flags a recursive walk).
- **`test/player.js`.** `tools/learner-pass/common.js` serves the repository's folder, so its pass now plays `index.html` with the flag: its `tts:` expectations are task 9's to measure (C40).
- **Not proved here.** What the host answers for a file under `audio/` (the two headers, a request for a byte range): met at the gate's steps on the preview (task 11). The build with the keys, never committed: the suite pins that the flag is printed the same way and that the last line begins `built (sync on)`; what the host's own build writes with the real values is met at the gate, on the preview's page. The build under the `sh` of CI's image (ubuntu-latest, where `sh` is dash): `node test/recordings.js .` ran here under this desktop's `sh` and under dash (`dash.exe` copied as `sh.exe`, first on `PATH`), where its 60 checks passed, and no other file was run under dash; it is met when CI runs this test on the run's pull request. A `mv` that fails on a page another process really holds, on another machine than this desktop: measured by hand here, on Windows; the shim pins what the script leaves, not the hold. A build stopped by a signal: whether an `EXIT` trap runs depends on the shell, so it is not measured.
- **The proof.** Copy `$T/proofs/fix-8-r3`: the base `c25b166`, the patches of tasks 1 to 7 (`task-7.patch` sha256 `2e55724f…bbcfe`, a version before task 7's last fix rounds; the final `task-7.patch` is `e0b49ba9…`), `sh build.sh`, then this commit; the counts above were read there, on the performance threads, beside other work of this writing.

- [ ] **Step 1: The build's tests, red first.** Run `sh build.sh` (old script, last line `built (local only) …`), then record: `node test/recordings.js . | tail -1 > <WS>/tmp/t8-rec-before.txt` and `node test/player.js . | tail -1 > <WS>/tmp/t8-player-before.txt`. In `test/recordings.js`: (a) in the header comment, after the line `   déterministe.` add these four lines (before `     node test/recordings.js . */`):
  ```
     Tâche 8 : elle lit aussi les pages et dist/ tels que sh build.sh les a laissés (le drapeau dans index.html seul, audio/
     copié dans dist/), le texte de vercel.json et de .gitignore, et elle lance build.sh sur une copie qu'elle fait sous
     os.tmpdir() : un build qui échoue laisse les pages d'avant, et celui avec clés a le drapeau aussi. Elle ne construit rien
     dans le dossier du dépôt, et n'a toujours besoin d'aucun réseau.
  ```
  (b) the line `const fs = require('fs'), path = require('path'), crypto = require('crypto');` (the first line after the head comment) becomes `const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');`, and a line `const { spawnSync } = require('child_process');` follows it. (c) After the function `credit()` and before `function main() {` insert:
  ```js
  /* Tâche 8 : ce que le build fait de audio/ et du drapeau. Les pages et dist/ sont lus tels que sh build.sh les a laissés
     (la suite le lance à la ligne 13 de test/run-all.sh) : cette suite ne construit rien dans le dossier du dépôt. */
  const BUILD_FIRST = ' : lancer sh build.sh d\'abord (la suite le fait, ligne 13 de test/run-all.sh)';
  const countOf = (s, t) => s.split(t).length - 1;
  /* Les deux pages provisoires de build.sh : .gitignore les nomme (un build tué les laisse, et git status ne doit pas les montrer). */
  const TEMP_PAGES = ['index.html.new', 'artifact.html.new'];

  function pages() {
    console.log('LE DRAPEAU DANS LES PAGES');
    const index = (read('index.html') || Buffer.alloc(0)).toString('utf8'), art = (read('artifact.html') || Buffer.alloc(0)).toString('utf8');
    ok(index.length > 0 && art.length > 0, 'index.html ou artifact.html manque' + BUILD_FIRST);
    ok(countOf(index, 'recordings:true') === 1 && /window\.NL_CONFIG=\{[^}]*,recordings:true\};<\/script>/.test(index), 'index.html ne porte pas, une fois, recordings:true dans son NL_CONFIG' + BUILD_FIRST);
    ok(countOf(art, 'recordings:true') === 0 && art.indexOf('window.NL_CONFIG=') < 0, 'artifact.html pose NL_CONFIG ou porte recordings:true : il doit garder la voix de l\'appareil');
    /* dist/ est ce que Vercel sert : sa page est celle du dossier, et audio/ y est, fichier pour fichier (jamais un nombre). */
    const dist = read('dist/index.html');
    ok(!!dist && !!read('index.html') && dist.equals(read('index.html')), 'dist/index.html n\'est pas index.html' + BUILD_FIRST);
    const list = d => fs.existsSync(path.join(ROOT, d)) ? fs.readdirSync(path.join(ROOT, d)).sort() : null;
    const want = list('audio'), got = list('dist/audio');
    same(got, want, 'dist/audio/ n\'a pas les fichiers de audio/' + BUILD_FIRST);
    const differ = (want || []).filter(f => { const a = read('audio/' + f), b = read('dist/audio/' + f); return !a || !b || !a.equals(b); });
    none(differ, 'dist/audio/ : un fichier diffère de audio/' + BUILD_FIRST);
    /* Le reste de dist/ : la page, le manifeste et sw.js sont ceux du dossier, icons/ y est, et artifact.html n'y est pas. */
    none(['index.html', 'manifest.webmanifest', 'sw.js'].filter(f => !read(f) || !read('dist/' + f) || !read(f).equals(read('dist/' + f))), 'dist/ : la page, le manifeste ou sw.js manque ou diffère du dossier' + BUILD_FIRST);
    same(list('dist/icons'), list('icons'), 'dist/icons/ n\'a pas les fichiers de icons/' + BUILD_FIRST);
    ok(!fs.existsSync(path.join(ROOT, 'dist', 'artifact.html')), 'dist/ contient artifact.html : Vercel ne sert que index.html' + BUILD_FIRST);
    const ignored = (read('.gitignore') || Buffer.alloc(0)).toString('utf8').split(/\r?\n/);
    none(TEMP_PAGES.filter(n => ignored.indexOf('/' + n) < 0), '.gitignore ne nomme pas, ligne entière, les pages provisoires du build (/index.html.new, /artifact.html.new)');
  }

  /* vercel.json : le texte du fichier seulement. Ce que Vercel répond vraiment se lit sur l'aperçu (la porte, tâche 11). Une
     « source » est un chemin à la syntaxe de Vercel, pas un glob : « audio/*.pack » n'en est pas une. */
  function vercel() {
    console.log('VERCEL.JSON');
    const cfg = JSON.parse((read('vercel.json') || Buffer.from('{}')).toString('utf8'));
    const rules = cfg.headers || [], by = s => rules.filter(r => r.source === s);
    const ix = JSON.parse((read('audio/index.json') || Buffer.from('{"packs":[{"file":"x.pack"}]}')).toString('utf8'));
    const pack = '/audio/' + ix.packs[0].file, json = '/audio/index.json';
    const KEYS = r => JSON.stringify(r.headers.map(h => [h.key, h.value]));
    same(by('/audio/index.json').map(KEYS), [JSON.stringify([['Cache-Control', 'no-store']])], 'la règle de audio/index.json : Cache-Control: no-store, seul');
    same(by('/audio/(.*)\\.pack').map(KEYS), [JSON.stringify([['Cache-Control', 'public, max-age=31536000, immutable'], ['Content-Type', 'application/octet-stream']])], 'la règle des paquets : Cache-Control immutable et Content-Type application/octet-stream');
    const hits = path => rules.filter(r => new RegExp('^' + r.source + '$').test(path));
    same(hits(pack).map(r => r.source), ['/audio/(.*)\\.pack', '/(.*)'], 'les règles qui touchent un paquet (' + pack + ')');
    same(hits(json).map(r => r.source), ['/audio/index.json', '/(.*)'], 'les règles qui touchent index.json');
    const other = hits(pack).concat(hits(json)).filter(r => !/^\/audio\//.test(r.source));
    ok(other.every(r => r.headers.every(h => !/^(cache-control|content-type)$/i.test(h.key))), 'une règle de plus grande portée pose Cache-Control ou Content-Type sur audio/ : ' + JSON.stringify(other.map(r => r.source)));
  }

  /* Le build, sur une copie que la suite fait sous os.tmpdir() : casser un build ne se fait jamais dans le dépôt, et les
     suites qui suivent lisent le même arbre. La copie n'est pas un dépôt : elle ne contient que ce que build.sh lit. */
  function build() {
    console.log('LE BUILD, SUR UNE COPIE');
    const T = fs.mkdtempSync(path.join(os.tmpdir(), 'vlaams-build-'));
    try {
      ['build.sh', 'styles.css', 'sw.js', 'manifest.webmanifest'].forEach(f => fs.copyFileSync(path.join(ROOT, f), path.join(T, f)));
      ['src', 'icons', 'vendor', 'audio'].forEach(d => fs.cpSync(path.join(ROOT, d), path.join(T, d), { recursive: true }));
      /* Des sources en CRLF, comme dans une copie de travail (core.autocrlf=true) : les pages n'ont aucun retour chariot. */
      ['styles.css', 'src/core/util.js', 'vendor/supabase.js'].forEach(f => { const p = path.join(T, f); fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/\r?\n/g, '\r\n')); });
      const bare = Object.assign({}, process.env); delete bare.SUPABASE_URL; delete bare.SUPABASE_ANON_KEY;
      const run = env => spawnSync('sh', ['build.sh'], { cwd: T, env: env || bare, encoding: 'utf8' });
      const last = r => (r.stdout || '').trim().split('\n').pop();
      const mine = f => fs.readFileSync(path.join(T, f));
      const top = () => fs.readdirSync(T).sort();

      const r1 = run();
      ok(r1.status === 0 && /^built \(local only\) index\.html \(\d+ bytes\), artifact\.html \(\d+ bytes\)$/.test(last(r1)), 'un build sans clés : ' + r1.status + ', ' + last(r1) + ' ' + String(r1.stderr).slice(0, 200));
      const idx = mine('index.html'), art = mine('artifact.html'), dist = mine('dist/index.html'), names = top();
      ok(idx.toString().indexOf(',recordings:true};') > 0 && art.toString().indexOf('window.NL_CONFIG=') < 0 && dist.equals(idx), 'le build sans clés : le drapeau dans index.html seul, et dist/ a la page');
      const flat = d => fs.existsSync(path.join(T, d)) ? fs.readdirSync(path.join(T, d)).sort() : null;
      same(flat('dist/audio'), flat('audio'), 'dist/audio/ après le build de la copie');
      ok(idx.indexOf(13) < 0 && art.indexOf(13) < 0, 'une page construite de sources en CRLF a un retour chariot');

      /* Une page que ce processus tient ouverte, comme une suite qui la lit : le déplacement passe, la page est celle d'avant. */
      const fd = fs.openSync(path.join(T, 'index.html'), 'r');
      let r2;
      try { r2 = run(); } finally { fs.closeSync(fd); }
      ok(r2.status === 0 && mine('index.html').equals(idx) && mine('artifact.html').equals(art), 'un second build, la page tenue ouverte : ' + r2.status + ' ' + String(r2.stderr).slice(0, 200));
      same(top(), names, 'un build qui réussit ne laisse aucun nom provisoire');

      /* Le build qui échoue en route : une source manque. Les deux pages sont celles d'avant, octet pour octet, le code de
         sortie n'est pas 0 et rien ne reste à côté. */
      const home = path.join(T, 'src', 'ui', 'home.js'), aside = path.join(T, 'home.js.aside');
      fs.renameSync(home, aside);
      let r3;
      try { r3 = run(); } finally { fs.renameSync(aside, home); }
      ok(r3.status !== 0, 'un build qui ne lit pas une source sort avec ' + r3.status + ' : le code de sortie doit dire l\'échec');
      ok(mine('index.html').equals(idx) && mine('artifact.html').equals(art), 'un build qui échoue a changé index.html ou artifact.html : ' + mine('index.html').length + ' et ' + mine('artifact.html').length + ' octets au lieu de ' + idx.length + ' et ' + art.length);
      ok(mine('dist/index.html').equals(idx), 'un build qui échoue a touché dist/');
      same(top(), names, 'un build qui échoue laisse des noms provisoires à côté des pages');
      ok(/home\.js/.test(r3.stderr || ''), 'le build qui échoue ne dit pas quelle source manque : ' + String(r3.stderr).slice(0, 200));

      /* Le build qui échoue à la seconde page seulement (artifact.html.new est un dossier : l'écriture échoue), une source ayant
         changé pour que la page neuve diffère de l'ancienne : index.html n'est pas déplacé, car les deux pages sont écrites
         entières avant que l'une le soit. */
      const appJs = path.join(T, 'src', 'app.js'), appText = fs.readFileSync(appJs);
      fs.appendFileSync(appJs, '\n// une source changée\n');
      fs.mkdirSync(path.join(T, 'artifact.html.new'));
      let r5;
      try { r5 = run(); } finally { fs.rmSync(path.join(T, 'artifact.html.new'), { recursive: true, force: true }); fs.writeFileSync(appJs, appText); }
      ok(r5.status !== 0, 'un build dont la seconde page ne s\'écrit pas sort avec ' + r5.status);
      ok(mine('index.html').equals(idx) && mine('artifact.html').equals(art) && mine('dist/index.html').equals(idx), 'un build dont la seconde page ne s\'écrit pas a déplacé index.html ou touché dist/');

      /* Le build dont le second déplacement échoue (un mv de la copie refuse artifact.html.new et fait le reste pour de bon) :
         index.html est la page neuve, artifact.html et dist/ celles d'avant, car dist/ se copie après les deux déplacements. */
      const shim = path.join(T, 'shim'), real = spawnSync('sh', ['-c', 'command -v mv'], { encoding: 'utf8' }).stdout.trim();
      fs.mkdirSync(shim);
      fs.writeFileSync(path.join(shim, 'mv'), '#!/bin/sh\nfor a in "$@"; do if [ "$a" = artifact.html.new ]; then exit 1; fi; done\nexec ' + real + ' "$@"\n', { mode: 0o755 });
      fs.appendFileSync(appJs, '\n// une source changée\n');
      let r6;
      try { r6 = run(Object.assign({}, bare, { PATH: shim + path.delimiter + process.env.PATH })); } finally { fs.writeFileSync(appJs, appText); }
      ok(r6.status !== 0, 'un build dont le second déplacement échoue sort avec ' + r6.status);
      ok(!mine('index.html').equals(idx) && mine('artifact.html').equals(art) && mine('dist/index.html').equals(idx), 'un build dont le second déplacement échoue : index.html n\'est pas la page neuve, ou artifact.html ou dist/ n\'est pas celui d\'avant');
      same(top().filter(n => n !== 'shim'), names, 'un build dont le second déplacement échoue laisse des noms provisoires');

      /* Avec les clés (deux valeurs inventées, jamais écrites ailleurs que dans cette copie) : la page de Vercel a le drapeau aussi. */
      const keys = Object.assign({}, bare, { SUPABASE_URL: 'https://example.invalid', SUPABASE_ANON_KEY: 'cle-de-test' });
      const r4 = run(keys), withKeys = mine('index.html').toString();
      ok(r4.status === 0 && /^built \(sync on\) /.test(last(r4)), 'un build avec clés : ' + r4.status + ', ' + last(r4));
      ok(/window\.NL_CONFIG=\{supabaseUrl:"https:\/\/example\.invalid",supabaseAnonKey:"cle-de-test",recordings:true\};<\/script>/.test(withKeys) && mine('artifact.html').toString().indexOf('recordings:true') < 0, 'le build avec clés : NL_CONFIG sans le drapeau, ou artifact.html qui l\'a');
      ok(withKeys.indexOf('\r') < 0, 'le build avec clés : un retour chariot dans index.html');
    } finally {
      fs.rmSync(T, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 });
    }
  }
  ```
  (d) In `main()`, after the line `  credit();` add `  pages();`, `  vercel();` and `  build();`, one per line, before the `console.log` of the summary. Run `node test/recordings.js .`: it fails, ending `<the count in t8-rec-before.txt, plus 34> contrôles, 18 ÉCHEC(S)`. The 18 hold on the `dist/` the old script built. The first `FAIL` line is `index.html ne porte pas, une fois, recordings:true dans son NL_CONFIG : lancer sh build.sh d'abord (la suite le fait, ligne 13 de test/run-all.sh)`.

- [ ] **Step 2: The player's block.** In `test/player.js`, right before the line `(async () => {` that starts the runner, insert:
  ```js
  /* ------------------------------------------------------------------------------------------------------------------
     Tâche 8 : artifact.html n'a pas de NL_CONFIG. La page entière, sans aucun NL_CONFIG, par un haut-parleur de l'écran
     (data-say) et non par say() appelé à la main, sur un texte que le vrai audio/ enregistre : la voix de l'appareil, rien
     au réseau. Les blocs plus haut posent le drapeau absent ou faux et appellent say() ; ils ne passent pas par l'écran. */
  block('la page entière sans NL_CONFIG, comme artifact.html : un haut-parleur de l\'écran parle sur la voix de l\'appareil', async () => {
    const dir = path.join(ROOT, 'audio'), ix = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
    const text = ix.packs[0].recordings[0][0];
    const B = page({ skip: [], config: undefined, recordings: { folder: dir } });
    await flush(); await flush();
    ok(B.ctx.NL_CONFIG === undefined && B.NL.recordings.on() === false, 'la page a un NL_CONFIG ou le lecteur est allumé');
    B.tap({ say: text });
    B.tap({ say: text, slow: '1' });
    await flush();
    ok(JSON.stringify(B.heard()) === JSON.stringify([text, text]) && B.spoken[1].rate === 0.62, 'un haut-parleur de l\'écran ne parle pas sur la voix de l\'appareil : ' + JSON.stringify(B.heard()));
    ok(B.recordings.fetches.length === 0 && B.recordings.elements.length === 0, 'sans NL_CONFIG, quelque chose est demandé ou construit : ' + JSON.stringify(B.recordings.fetches));
    ok(B.NL.recordings.last() === null && B.spoken.every(s => s.started === false), 'sans NL_CONFIG, last() ou un départ écouté');
  });

  ```
  Run `node test/player.js .`: it passes already, ending `TOUT PASSE :` with the count in `<WS>/tmp/t8-player-before.txt` plus 4. This is a pin of behaviour the code has, so no test can fail on the old code: its check is the mutation of Step 6, row 1.

- [ ] **Step 3: `build.sh`, `.gitignore`.** Nine edits, comments in English as the file's are, each placed by the text shown.
  1. The header line `#   dist/         - what Vercel serves (index.html plus the PWA files)` ends `… the PWA files and audio/)`.
  2. After the comment line `# artifact use.` (and before `# No bundler`) insert:
  ```
  #
  # index.html alone gets recordings:true in its NL_CONFIG, with the keys or without: it turns on
  # the course's recordings (src/core/recordings.js). artifact.html has no NL_CONFIG, so it
  # keeps the device's voice.
  #
  # Each page is first written whole to a temporary name beside it, and both are moved into
  # place only when both are complete (#170): a reader sees the old page or the new one, never
  # half of one, and a build that stops leaves the pages it found. The trap below takes the
  # temporary names away whenever the script ends.
  ```
  3. Replace the whole block from the line `emit_scripts() {` to the line `# ---- index.html : the real page ----` (the function, the two comment lines about CRLF and the `tr`) with:
  ```
  # The sources are CRLF in a working copy (core.autocrlf=true): each is read through lf, which
  # keeps both outputs in LF, as .gitattributes wants them, or git shows them modified after
  # every build. The brace groups below write straight to their file and are not piped to tr:
  # a pipe's status is its last command's, and a source that cat could not read was hidden by
  # it (#170). Now set -e stops the script at the first source that cannot be read.
  lf() { tr -d '\015' < "$1"; }

  emit_scripts() {
    for f in $SRC; do
      printf '<script>\n'
      lf "$f"
      printf '</script>\n'
    done
  }

  NEW_INDEX=index.html.new
  NEW_ARTIFACT=artifact.html.new
  trap 'rm -f "$NEW_INDEX" "$NEW_ARTIFACT"' EXIT

  # ---- index.html : the real page ----
  ```
  4. Each of the two lines `  cat styles.css` becomes `  lf styles.css`; and in the line `'; cat vendor/supabase.js; printf '` (the `printf` strings on either side hold a newline inside their quotes) the word `cat` becomes `lf`.
  5. In the line `  printf '<script>window.NL_CONFIG={supabaseUrl:"%s",supabaseAnonKey:"%s"};</script>` the text `"%s"};</script>` becomes `"%s",recordings:true};</script>` (the line's end, a newline inside the quotes, stays).
  6. The line `} | tr -d '\015' > index.html` becomes `} > "$NEW_INDEX"`.
  7. The line `} | tr -d '\015' > artifact.html` becomes these five lines, with a blank line before the two comment lines:
  ```
  } > "$NEW_ARTIFACT"

  # Both pages are whole: move them into place (a rename beside the old page, on one volume), then
  # build dist/ from them, so that dist/ never gets a page that was not moved into place.
  mv "$NEW_INDEX" index.html
  mv "$NEW_ARTIFACT" artifact.html
  ```
  8. After the line `cp -r icons dist/` add `cp -r audio dist/`.
  9. `.gitignore` (call C42: a build that is killed runs no trap, and the two pages it leaves must not show in `git status`): after its line `dist/` add the two lines `/index.html.new` and `/artifact.html.new`.
  Run `sh build.sh`: last line `built (local only) index.html (…), artifact.html (…)`, `index.html` 16 bytes longer than before (`,recordings:true`) and `artifact.html` the same size; `grep -c "recordings:true" index.html artifact.html` prints `index.html:1` and `artifact.html:0`, and `ls dist/audio` lists `index.json` and the packs. A build that stops midway prints the shell's message and exits with a status that is not 0: on a source it cannot read or a page it cannot write, `index.html`, `artifact.html` and `dist/` are as they were (a failed `mv`: see the Notes); no temporary page is left, and `git status --short` shows none.

- [ ] **Step 4: `vercel.json`.** In `headers`, between the rule whose `source` is `/(index.html)?` and the one whose `source` is `/(.*)`, add (JSON keeps the two backslashes):
  ```json
      {
        "source": "/audio/index.json",
        "headers": [{ "key": "Cache-Control", "value": "no-store" }]
      },
      {
        "source": "/audio/(.*)\\.pack",
        "headers": [
          { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" },
          { "key": "Content-Type", "value": "application/octet-stream" }
        ]
      },
  ```
  `node -e "JSON.parse(require('fs').readFileSync('vercel.json','utf8'))"` prints nothing.

- [ ] **Step 5: Green.** `node test/recordings.js .` ends `<the count in t8-rec-before.txt, plus 34> contrôles, ENREGISTREMENTS CONFORMES`, and `node test/player.js .` ends `TOUT PASSE :` with the count in `t8-player-before.txt` plus 4. Both with `.cache` and `tools/audio/node_modules` aside, if the tree has them (G36: `mv .cache .cache.off`, run, `if [ -d .cache ]; then mv .cache <WS>/tmp/cache-made-$(date +%s); fi`, `mv .cache.off .cache`, likewise for the other): the same last lines.

- [ ] **Step 6: Each row fails its test.** Not a code step. Each row: copy the file aside (`cp <file> <WS>/tmp/row.good`); make the one change; for a `build.sh` row run `sh build.sh` with it (none stops it); run `node test/recordings.js .` (row 1: `node test/player.js .`); read the `FAIL:` lines; put the file back and run `sh build.sh` again. Each row: the number of `FAIL` lines, and the first.
  1. `src/core/recordings.js`, `const on = () => true;` in place of the flag test: 24, `config undefined : le lecteur est allumé`, with the block's `la page a un NL_CONFIG ou le lecteur est allumé` and `un haut-parleur de l'écran ne parle pas sur la voix de l'appareil`.
  2. `build.sh`, the line `trap 'rm -f …' EXIT` deleted: 2, `un build qui échoue laisse des noms provisoires à côté des pages`.
  3. `build.sh`, `} > "$NEW_INDEX"` and `} > "$NEW_ARTIFACT"` written `} | cat > "$NEW_…"` (the old pipe): 5, `un build qui ne lit pas une source sort avec 0` (one pipe alone is not enough: the other group stops the script).
  4. `build.sh`, the line `cp -r audio dist/` deleted: 3, `dist/audio/ n'a pas les fichiers de audio/`.
  5. `build.sh`, `,recordings:true` deleted from the `printf` line: 3, `index.html ne porte pas, une fois, recordings:true`.
  6. `build.sh`, `sw.js` taken out of `cp index.html manifest.webmanifest sw.js dist/`: 1, `dist/ : la page, le manifeste ou sw.js manque ou diffère du dossier`.
  7. `build.sh`, `lf() { tr -d '\015' < "$1"; }` written `lf() { cat "$1"; }`: 2, `une page construite de sources en CRLF a un retour chariot`.
  8. `build.sh`, the line `mv "$NEW_INDEX" index.html` deleted and written again right after `} > "$NEW_INDEX"`: 1, `un build dont la seconde page ne s'écrit pas a déplacé index.html ou touché dist/`.
  9. `.gitignore` (no build), the line `/artifact.html.new` deleted: 1, `.gitignore ne nomme pas, ligne entière, les pages provisoires du build` with `["artifact.html.new"]`.
  10. `build.sh`, the line `mv "$NEW_ARTIFACT" artifact.html` deleted and written again right after `cp -r audio dist/`: 1, `un build dont le second déplacement échoue : index.html n'est pas la page neuve, ou artifact.html ou dist/ n'est pas celui d'avant`.
  After row 10 is put back and `sh build.sh` has run, `git status --short` lists the paths it listed before the step and no more.

- [ ] **Step 7: The suites that read what this task changes (G35).** `sh build.sh` ends `built (local only) index.html (…), artifact.html (…)`. `grep -n "^cp .* dist/" build.sh` prints three lines (`cp index.html manifest.webmanifest sw.js dist/`, `cp -r icons dist/`, `cp -r audio dist/`); `grep -nE "\.setTimeout\s*=[^=]|runIn(New|This)?Context" test/recordings.js test/player.js` prints nothing. `node test/tools/fanout.js .` ends `KIT CONFORME` (it reads `.gitignore` for the line `.cache/` only). **Left to the suite, named (G35): `test/smoke.js`** (it can take more than the ten minutes of a foreground command): its `syntax` line reads `… 1 copied to dist/ (sw.js) from build.sh: no var, no ?.` and its `suites` line passes for the two test files. `content.js` and `dehet.js` read `build.sh` (its `SRC`, which this task leaves alone): run `node test/content.js .` (last line `29369 contrôles, CONTENU CONFORME`) and `node test/dehet.js .` (last line `DE/HET : TOUT EST CONFORME`); on the performance threads, beside other work of this writing, they took 13 s and under 1 s.

- [ ] **Step 8: Commit.** `git status --short` lists only `.gitignore`, `build.sh`, `index.html`, `test/player.js`, `test/recordings.js` and `vercel.json` (`artifact.html` is rebuilt but is the committed page, so `git` does not list it); `git add` those six paths and commit with the message `feat(audio): the build puts recordings:true in index.html and audio/ in dist/, serves them with their own headers, and writes each page whole before moving it into place; the files' suite and the player's suite pin it (#206, #170)`. Then `sh build.sh` twice: each ends `built (local only) …` and `git status --short` prints nothing after each (the pages are as committed, no temporary page is left).

Done when: `node test/recordings.js .` ends `ENREGISTREMENTS CONFORMES` with the count Step 1 recorded plus 34, `node test/player.js .` ends `TOUT PASSE :` with the count Step 1 recorded plus 4, each of the ten rows of Step 6 fails the test it names, `grep -c "recordings:true" index.html artifact.html` prints `index.html:1` and `artifact.html:0`, `dist/audio/` holds the files of `audio/`, `sh build.sh` ends `built (local only) …` with `index.html` and `artifact.html` committed (`artifact.html` unchanged) and leaves `git status --short` empty twice in a row, and the commit holds exactly the paths of Step 8.

### Task 9: The learner pass: recordings lines, byte ranges, offline, phone.js

Class: mechanical
Ticket: #206
Promises: none.

Why: D89 and D90. The check that ends 6a is played twice, by the maintainer on the iPhone and by the learner pass in Edge, and the pass plays the real recordings in a real browser: offline too, and from a host. Four things for that. The pass's server answers a byte range with 206, as a host that serves ranges does. Its init script logs a recording that starts as `rec: <playback rate> <text>`, beside the `tts:<text>` of the device's voice, makes the speech stub fire the utterance's start (so the doctor's last line can show a delay under the pass), and leaves the page's silent priming utterance out of the log. `open()` gains `offline(on)` and `fresh()` (a second page of the same browser context). A new `phone.js` plays rows 1, 2, 3, 5 and 6 of D89's list, with no silent switch and no Home Screen, choosing every text from the table at run time. And, since from task 8 on the page the pass plays has the flag (call C40), the one existing script whose expectation no longer holds, `corners.js`, reads a spoken text from `rec:` or `tts:`. It leaves: for gate 11, the command lines and the output of `phone.js` (Interfaces: Produces), and one fact about `sweep.js` (Notes).

Files:
- Modify: `tools/learner-pass/common.js` (`TYPES`, `serve()`, `INIT`, `open()`); `tools/learner-pass/corners.js` (its `lastTts` and its two uses); `tools/learner-pass/README.md` (its intro, one table row, its times line, its « A page already online » line, the end of one bullet of « Reading a fault » and two bullets added after it); `test/tools/learner-pass.js` (its fake Playwright, which gains `setOffline`, the page count, the handlers of `on`, the count of `waitForFunction` and a first screen it can hold back; one new block; its pins of `corners.js` and `phone.js`).
- Create: `tools/learner-pass/phone.js`.
- Test: `test/tools/learner-pass.js`; `test/run-all.sh` already runs it (`node test/tools/learner-pass.js "$ROOT"`) and gains no line. The learner pass itself is not in the suite: it plays the built folder in a real browser, or, with `LEARNER_PASS_URL`, a page already online.
- Not changed: `src/`, so `index.html` and `artifact.html` are not rebuilt and not in the commit; `session.js`, `days.js`, `rules.js`, `sweep.js`, `release.js`, `backup.js` (Notes).
- Read by `test/smoke.js` (G35): `test/tools/learner-pass.js`, in its block « suites ». It asks of a file under `test/tools/`: no hand-built click, no second fake Supabase, no due date from a bare epoch, no `.setTimeout =`, no `.getElementById =`, no tag-stripping `replace`, no `runIn…Context`, no `lang.apply(true)`, no copy of the course by `JSON.parse(JSON.stringify(NL.content…`. It reads nothing under `tools/learner-pass/`. Step 9 gives the grep that must print nothing; no step runs `smoke.js` (C32).

Interfaces:
- Consumes (task 5): `NL.recordings.has(text)`, `last() → { text, source, ms } | null` (`source` one of `stored`, `range`, `whole`, `device`), and the page's own `playing` listener, which sets `last()` (a listener of the pass's own on the element would read the previous sound). Consumes (task 7): `NL.recordings.listen(fn) → () => void`, called with no argument whenever `last()` changes, **after** the page's own `playing` listener; and the doctor's block, **read by attribute, never by text**: `section.doc-block[data-doc="recordings"]` (only with the flag); `button.btn[data-act]` `rec-stored`, `rec-range`, `rec-device`, `rec-late`, the first two carrying `disabled` while the table holds no recording of the test sentence (`rec-stored` also where the page cannot keep packs); `p.doc-line[data-doc]`: `count` with `data-form` `count`, `unknown` or `nostore`; `storage` with `data-kept`; `last` with `data-source` (`none`, `stored`, `range`, `whole`, `device`), `data-ms` (`none`, `wait`, or the number) and `data-text`; `nosentence` (present only while the table holds no recording of the sentence). Consumes (task 8): `index.html` with `window.NL_CONFIG` holding `recordings:true`, so the repository's folder, which the pass serves, plays recordings; `dist/` after `sh build.sh`, which holds `index.html`, `sw.js`, `manifest.webmanifest`, `icons/` and `audio/`. Consumes `src/core/speech.js`, which sets `u.onstart` on a device utterance only with the flag on, and `src/core/recordings.js`'s priming: the first tap of a page plays a silent clip and speaks `new SpeechSynthesisUtterance(' ')` with `volume` 0, which has no `onstart` and no `onend`.
- Produces, `tools/learner-pass/common.js`:
  - `serve()`: a request with `Range: bytes=a-b`, `bytes=a-` or `bytes=-n` is answered 206 with `Content-Range: bytes from-to/size` and `Content-Length`; one past the end, 416 with `Content-Range: bytes */size`; any other, 200 with `Accept-Ranges: bytes` and `Content-Length`. `.pack` is `application/octet-stream`, `.json` `application/json`.
  - `open()` returns `{ page, errors, fresh, offline, close }`: `fresh()` opens another page of the same context (its console errors go to `errors`, it goes to the address, waits for the page's first screen, and taps « Continuer sans compte » on a page with sync, as `open()` does) and returns it; `offline(on)` is `context.setOffline(!!on)`. The wait of both (the one `load`) holds until `window.NL`, `NL.ui.route` and a child of the element `#app` exist, that is until the page has drawn its first screen, and not for the route alone, which the page sets when its interface is read, before its storage is open.
  - The init script's window fields: `__log`, which gains `tts:<text>` (a device utterance, as today) and `rec: <rate> <text>` (a recording that starts: `<rate>` is the `playbackRate` of the element the page called `play()` on, read inside `NL.recordings.listen`'s callback, where `last().source` is not `device`); `__primes`, the count of silent utterances (a text that is empty after `trim()`), which are not in `__log`; `__el`, the element of the last `play()`. The stub fires `u.onstart({})` (if it is a function, and never for the silent utterance) 0 ms after `speak`, and `u.onend({})` 30 ms after. `NL.recordings.listen` is hooked once, at `DOMContentLoaded`. That the callback runs after the page's own `playing` listener (so `last()` is the new sound) is shown by the `rec:` rates of the runs in Edge, and no test.
- Produces, `tools/learner-pass/corners.js`: its Comprendre and Répéter steps read the last spoken text as `rec:` or `tts:`, waiting up to 3 s for the sound that follows the previous one.
- Produces, `tools/learner-pass/phone.js`, for gate 11:
  - locally, on the built folder (after `sh build.sh`; the folder holds `index.html`, `sw.js` and `audio/`): `LEARNER_PASS_CHANNEL=msedge node tools/learner-pass/phone.js` from the repository root (the folder is the repository's; `node tools/learner-pass/phone.js dist` plays `dist/` and prints the same);
  - on a page already online: `LEARNER_PASS_CHANNEL=msedge LEARNER_PASS_URL=<address> node tools/learner-pass/phone.js`; no folder is read: the table comes from the page's own `fetch('audio/index.json')`;
  - `LEARNER_PASS_ROWS=1,5` plays only those rows (1, 2, 3, 5, 6; any other value prints `LEARNER_PASS_ROWS: rows are 1, 2, 3, 5 and 6` and exits 2); a slice that leaves out row 1 first waits for the doctor's count at `n of n`, as the full run does through row 1;
  - it answers a sound only once the sound has come, 3 s at most: each Luisteren clip's own sound (a new `rec:` or `tts:` line since the clip was shown) before the option is tapped, because showing the next clip stops the sound that has not started, and past the bound `  PROBLEM: row 2: Luisteren clip <i> of <n> (<id>): no sound within 3 s of its being shown`, after which it goes on to the next clip; after a conversation, the other person's lines that are not yet in the log (the last may start after its end screen), then the `never sounded` problem if one is still missing; before the slow button is tapped, before the tap on the conversation's card and before Luisteren's clips, the page's speech is stopped and the log's length read, so that no earlier sound can write to the log those sounds are judged from and the conversation's first line is never before its baseline; every other length read as a baseline stands before the action that makes the page speak;
  - when every row holds it ends `THE PHONE ROWS PLAY THROUGH` and exits 0; a fault prints one `  PROBLEM: row <n>: …` line each (the row, the control or text, what was expected, what was seen), then `<k> PROBLEM(S)`, and exits 1; a page built without the flag prints the one line `  PROBLEM: row 1: the doctor has no recordings block (data-doc="recordings"): the page was built without the flag, so no row is played` and exits 1; a crash prints its stack and exits 1;
  - `  measured: …` lines are facts for the reader, never faults: the host's answer to the byte range (206 with its `Content-Range`, or 200 and the whole pack), each delay, whether the browser keeps the storage, the test sentence missing from the table, no wholly recorded conversation, the count line reading « not known yet » for some seconds. Its chosen conversation and its first Luisteren clip are on the lines `measured: conversation <id> is the first of the <n> whose lines are all recorded …` and `Luisteren: … first clip « <text> »`, which gate 11 names to the maintainer. No test plays `phone.js` (the fake Playwright plays no page): the text pins of Step 6 read its lines of exit, of limit and of order, the three waits above and the baselines of row 2 and of Luisteren; what each row otherwise waits for, what it counts as a fault and each measured line are shown by the runs in Edge of Step 5 and of the proof.

Notes:
- **What the pass was, read at its source (call C40).** The browser is headless; `INIT` replaced `speechSynthesis.speak` by a stub that logged `tts:<text>` and fired the utterance's `onend` after 30 ms and no start. Without a start, `last().ms` stays `null` for every device sound under the pass and the doctor's last line would read « has not started » each time. The page's player sets `u.onstart` as a property, so the stub calls that property.
- **The existing scripts, once the flag is on, each measured in Edge.** (1) `corners.js` read the last `tts:` line (its `lastTts()`) at two steps: Comprendre (eight clips) and Répéter (eight), and no other; its conversations read no log line. The course has 47 Luisteren clips, all 47 with a recording on the run's table (`NL.recordings.has`, counted in the page; when written's table of 511) and none on the replay's table of 25. So on the run's table those sixteen reads gave no `tts:` line: the unchanged script printed `16 PROBLEM(S)`: `Comprendre 0` to `7: nothing was spoken`, and eight `Répéter: «  », said as heard -> mic-panel bad 0 words out of <n>` lines, ending `16 PROBLEM(S)` with exit 1 (measured when written; the pin of Step 4 is the test that fails on that script). A recording also starts after the kept pack is read (24 to 626 ms after the tap, on the performance threads), where a `tts:` line is at once, so the new read waits for the sound that follows the previous one, 3 s at most. Of the 175 lines of the 14 conversations (the other person's lines, the choices, the replies), 169 are in the table of 511 and 4 in the replay's; no script reads them from the log. `sweep.js` counts `window.__log.length` in the state it compares after a tap and waits 300 ms: a recorded speaker's `rec:` line comes after the pack is read, and when written none of its 460 taps read « nothing changed », but a first read of a pack that is not yet in memory measured up to 626 ms on one run: a `nothing changed` PROBLEM on a speaker is confirmed by hand (« Reading a fault » in the README) before it is reported. (2) The prime: the first tap of a page plays a silent clip and calls `speechSynthesis.speak` with an utterance whose text is one space. The stub counts it in `__primes` and logs nothing, so no script takes it for a spoken text and `sweep.js` never counts a page's first tap as a tap that did something; the silent clip sets no `last()` (the page's `playing` listener returns for a source that is not its own), so it makes no `rec:` line. Measured: after the first tap of a page, `__log` was empty and `__primes` was 1. (3) Run on the built copy, each once, in Edge (times on the performance threads, beside other work of this writing, none of it a full suite): `days.js` 68 and 88 s, last line `THE STUDY DAYS PLAY THROUGH`; `corners.js` 220, 221 and 222 s, last line `LISTENING, CONVERSATION AND CHALLENGE PLAY THROUGH`; `rules.js` 32 and 33 s, last line `EVERY RULE SHEET OPENS`; `sweep.js` 373 s (below). The implementer runs `days.js`, `corners.js` and `rules.js`, each in the foreground; `sweep.js` takes more than four minutes and has no slice, so it is left to gate 11, whose Show has a `sweep` section. `release.js` calls `open()` and reads no log line, so this task's change to `common.js` reaches it but changes none of its expectations; `backup.js` does not load `common.js`.
- **`sweep.js` is left to gate 11.** It takes more than four minutes and has no slice, so the implementer does not run it; this task changes no `styles.css` and no screen. Run whole in Edge on the folder with tasks 1 to 9, on two copies (on the performance threads, beside other work of this writing; no full suite): 373 s and 377 s, no `PROBLEM:` line, last lines `TAPPABLE PER SCREEN (460) {…}` and `EVERY TAP DOES SOMETHING`, exit 0. If it prints `doctor: wider than 390 px …`, task 7's rule for the row of the doctor's four buttons is missing.
- **The conversation and its Luisteren clip.** « Wholly recorded » is every line a conversation speaks or has the learner say: the other person's lines (`be || nl`), each choice's `nl` and each reply (`reply.be || reply.nl`), all through `NL.recordings.has`, in the page, so a text with a token the page fills is judged as the page judges it. The page's Luisteren clip speaks `be || nl` of the same `them` step: `NL.content.listenClips()` gives for `<scenario id>:l<i>` exactly that text, and phone.js compares the conversation's lines with its clips' texts, one by one (all 47 clips are the lines of the 14 conversations, letter for letter; on s-buur, 4 of 4). Luisteren draws eight clips at random from all 47, so phone.js gives the screen only the clips of the chosen conversation (it replaces `NL.content.listenClips` for that step and puts it back): the page still speaks them by its ordinary path, from a tap. On the run's table 9 of the 14 conversations are wholly recorded and the first is `s-buur`; on the replay's table of 25, none (the best has 2 of 13 lines recorded), so phone.js prints `measured: no conversation of <n> is wholly recorded in this table: playing <id>, which has the most recorded lines (<r> of <l>)`, plays that one, and expects each sound as `rec:` if the text is in the table, `tts:` if not.
- **Row 1 on both tables.** The test sentence is the last string of the pack `rest`: the run's table holds it, the replay's does not (call C34). phone.js learns the sentence from the first button that makes a sound, and checks that the doctor and the table agree: when `nosentence` is absent, `rec-stored` and `rec-range` are enabled and play `rec:` (source `stored`, then `range` or `whole`); when it is present, both carry `disabled`, phone.js does not click them (Playwright waits for an enabled button until its timeout: measured, a click on `rec-stored` threw `Timeout 3000ms exceeded … locator resolved to <button disabled …>` after 3003 ms), prints `measured: the table holds no recording of the test sentence: …`, and raises no PROBLEM. `rec-device` is a `tts:` line with source `device` and a delay; `rec-late` speaks no sooner than 1.4 s after the tap and no later than about 4 s, with a delay counted from its own say (2 ms: the stub's start is at once).
- **The count's three forms (call C41).** phone.js waits, up to 60 s, until `[data-doc="count"]` has `data-form="count"` and its two numbers are equal. `unknown` (« not known yet ») keeps it waiting; measured with a host that held `audio/index.json` for 8 s: `measured: the first line read « Recordings on this device: not known yet » for 7 s, then n of n`. Past 60 s: `PROBLEM: row <n>: the count did not reach n of n within 60 s; the first line read « … » (form unknown)`. `nostore` is `PROBLEM: … this browser keeps no recordings; …` (Edge keeps packs). A row 1 that failed the count makes rows 5 and 6 print `skipped: row 1 never saw the count at n of n`, with no second PROBLEM.
- **Rows 5 and 6.** Row 5: once the count is `n of n`, `offline(true)`, then up to three speakers on the screens `register`, `dehet`, `woorden` and `fouten`, each text in the table and not yet played by the page (the page's memory would answer with `range` or `whole` in place of the kept pack), from different packs where the screens allow; each must give one `rec:` line and `last().source` `stored`. On the run's table the register screen gave `rest`, `overleven`, `rest` in each run. On a small table row 5 taps the speakers that the screens show and the table holds, up to three or none, and both are right: on the replay's table only the word list shows texts of the table, and a text this run's session already spoke is left out, so the row tapped none in some runs and one or two in others (`measured: no speaker on the screens visited has a recording in this table: nothing is tapped offline`, no PROBLEM). Console messages while offline are dropped from the final list and counted in a measured line. Row 6: the first page is closed, `fresh()` opens another in the same context, whose first reading of the count may be « not known yet »; phone.js waits for `n of n`, compares `N` with the sum of the packs' lengths (the way `NL.packs.count()` adds them) and prints how many packs that page fetched from the network (`performance` entries of `.pack` files: 0 when written: they were kept).
- **Hosts, measured on stand-ins and not on Vercel.** The pass's own server and a local stand-in with ranges: `rec-range` plays source `range` and `measured: rec-range played source « range »: the host answered the Range request bytes=1343178-1355245 with 206 and Content-Range bytes 1343178-1355245/1355246`. A stand-in that ignores `Range` and answers 200 with the whole pack: source `whole`, the last line `Last sound: the whole pack from the network, started after <n> ms`, and `measured: rec-range played source « whole »: the host answered the Range request … with 200, no Content-Range (the whole pack was read)`; every row holds, exit 0. Vercel's answer is not measured before the preview exists: gate 11 reads these two lines there. A page with Cache Storage asks for `audio/index.json` twice at a load (call C41, point 2); phone.js counts no request but the ranges, and does not read two as a fault. The service worker and the offline row behave the same on a served `dist/` as on the folder: on both, one registration with scope `/`, active, controlling the page; the cache `vlaams-audio` with six entries (the index and five packs); row 5's three lines are the same.
- **Tests.** `test/tools/learner-pass.js` runs `common.js` for real before a fake Playwright (its `Module._load` hook), as its block « LA PASSE JOUE UNE ADRESSE » already does. Its fake context gains `setOffline` (it records each call) and counts pages; its fake page keeps the handlers given to `on`, counts `waitForFunction` and answers its condition from a `document` whose `#app` has a child or has none; it keeps the init script the page was given, which the new block runs once, with `new Function`, in front of a fake window (no `vm`). The server is asked over HTTP for the committed `audio/` (its first pack: no count of recordings is pinned, and no step reads `.cache` or `tools/audio/node_modules`). On the replay's table the first five strings of each pack are all it holds, and this test reads only the first pack's file named by `audio/index.json`. The fake plays no page, so what `phone.js` does in a browser is pinned by its text where a line decides it (the pins of Step 6) and is otherwise shown by a run in Edge, which Step 5 gives.
- **Why a slice waits for the count, and the waits of `phone.js`.** A text whose pack is not kept yet is read by a Range request from the network (`bytesFor` in `src/core/recordings.js`), and `play` hands the text to the device's voice when no sound has started within `WAIT_MS` (1.2 s): while the packs still download, as at the start of a slice that leaves out row 1, a recorded text can therefore give `tts:` (3 of 14 runs of row 3 alone before the wait; measured with every pack held for 1.5 s: source `device` after 1.2 s). No wait of `phone.js` is without a limit: the count (`CAP_MS`, 60 s, then `PROBLEM: row <n>: the count did not reach n of n within 60 s …`, shown in Edge with the packs held), a sound (`waitSound`, 5 s or 3 s, then the row's own `PROBLEM:`), the doctor's last line (`settled`, 3 s), the lines still missing after a conversation (3 s), the session (120 cards at most), a conversation (60 steps at most) and the clicks (the page's 6 s default, 3 s where given), Playwright's own 30 s for a page opened by `fresh()`, and its own fetch of `audio/index.json` (15 s, then `PROBLEM: row 1: the page cannot read audio/index.json: no row is played`, shown in Edge with a stand-in that never answers that file: exit 1 after 18 s). The pin of Step 6 reads the fetch's limit and that each polling loop compares the clock. `open()` and `fresh()` also wait: for the page's first screen, `#app` having a child, because the page sets its route (`NL.ui.route`) when its interface module is read and binds its root only after its storage has opened, and a call of `NL.ui.go` in between drew into a root that was still null. With the page's storage held back by 600 ms in a scratch copy of the pass, `phone.js` ended on `TypeError: Cannot set properties of null (setting 'innerHTML')` in 3 of 3 runs with the old wait and in none of 3 with the new; the fake Playwright's pin (Step 2) fails when the wait is for the route alone (M35).
- **Late starts.** A `rec:` line is written when the player's `playing` event arrives, and showing the next Luisteren clip makes the page `say` again, whose `stop()` ends a sound that has not started: that sound is never logged. A fixed 500 ms before each answer loses every sound that starts after the next clip's `say` (565, 560 and 587 ms after the clips' own, in one run). Measured in Edge, row 3 alone, 25 runs, 50 sounds: the read of the kept pack 3 to 19 ms, the line 29 to 1,153 ms after the `say` (median 113, 4 above 700 ms): what is late is the start of the media, not the read; in 6 timed runs of row 2 the four clips came from the page's memory, 16 to 23 ms after the `say` (one 167). With each audio `play()` delayed by 700 ms on a scratch copy, a loop with the fixed 500 ms ended `PROBLEM: row 2: Luisteren spoke [3 of the 4 clips of s-buur] …` in 3 of 3 runs (another clip each time) and, on s-school, whose last step is the other person's line, `the other person's line(s) never sounded: ["Da’s goed, bedankt!"]` in 3 of 3 (every other line was logged); with each `Cache.match` and `fetch` slowed by 800 ms instead it printed none. The waits above, with the 700 ms delay: no `PROBLEM:` line in 3 of 3 runs on s-school and 3 of 3 on s-buur. The other fixed sleeps cannot lose a sound: after `NL.ui.go` nothing speaks; `rec-late`'s 1,100 ms only asserts that no sound came sooner; every tap of rows 1, 3 and 5 is followed by `waitSound` for its own sound before anything else is done, and row 5 switches the network back on after it. A session card whose sound the next card cuts is not logged and not judged (the session's check is that some sound came and that each logged one has the kind the table says). A sound that starts after the page's own wait (`WAIT_MS`, 1.2 s) is spoken by the device's voice, and the pass reports it, a true line and no fault of the build: seen, on the performance threads with no full suite beside it, in 1 of 14 runs of row 3 alone (`expected rec: 0.62 and saw tts:`; nothing else of this writing beside it) and in 1 of 10 whole runs (row 1, `rec-range`, started after 1,207 ms; no full suite was running when it was seen, between two of them, and the ten runs were played around the end of one full suite and the start of the next), and with no full suite beside it in 3 of 15 runs that played row 1's recorded buttons (starts after 1,204, 1,212 and 1,216 ms; none in 5 runs against a host with ranges); row 1 played alone, twice, after one of them gave two clean runs, and against the host without ranges one clean run and one late start. Beside a full suite and other work of this writing, against a host with ranges, one late start was seen in 3 whole runs (row 1, `rec-range`, after 1,213 ms) and one in 6 runs of row 1 alone (`rec-stored`, after 1,204 ms), and none in 120 runs of row 1 alone on the pass's own server (the largest start 420 ms for `rec-stored`, 960 ms for `rec-range`). Twice in those runs, beside a full suite and other work of this writing, a run of row 1 alone ended in a stack trace on a screenshot (`page.screenshot: Timeout 6000ms exceeded`) and gave no verdict: 1 of those 6 and 1 of those 120; the screenshot is the pass's own helper and no line of this task, and the runs after it gave their verdicts. The README's last bullet of « Reading a fault » tells it from a fault (the row played again alone, twice) and Step 5 says what the implementer does with it. **The baselines.** Every length of the log that phone.js reads for a later judgment stands before the action it is the baseline of: row 1's tap of each button and of `rec-late`, row 2's session (`from`), Luisteren's (`f3`, the page's speech stopped first, then `at` before the tap that shows a clip and before each `next`), row 3's slow button, row 5's tap of each speaker (and `A.errors.length` before the switch offline). Row 2's `f2` stood after the tap on the conversation's card: in Edge, row 2 alone, on `s-buur` (its first step is the other person's line), with a pause of 400 ms put between the tap and the read, the old order printed `the other person's line(s) never sounded: ["Hey! Alles goed?"]` in 3 of 3 runs and the new (the speech stopped, the read, then the tap) no `PROBLEM:` line in 3 of 3. The pins of Step 6 read the three waits and the baselines of row 2 and of Luisteren (M31 to M34, M36); the runs are Edge's.
- **Not proved here.** What a host answers to a Range request and with which headers: `phone.js` prints it as a measured line, and the gate reads it on the preview (call C43); here only the pass's own server and two local stand-ins were played. The phone itself (rows 4 and 7 of the phone check) and everything a real voice and a real speaker do: the maintainer's check at the gate. The form of the doctor's first line on a browser that keeps no recordings, which Edge cannot show (`phone.js` reports it from the attribute `data-form="nostore"`, which only a text pin reads). On the replay's table of 25, row 1's two recorded buttons and row 3's slowed recording (call C34), which the run's table plays. `rec:` carries no source: a pack's source is read from `last()` where a row needs it. One run against the host without ranges ended on `console error: … net::ERR_NO_BUFFER_SPACE`, not again in the runs against that host after it.
- **The proof.** Copy `$T/proofs/fix-9-r4-last`: the base `c25b166`, the patches of tasks 1 to 8 (sha256 `7741020a`, `a4227d7b`, `390bec28`, `6434a71b`, `4773db64`, `6737c22e`, task 7 `e0b49ba9`, task 8 `6c59d124`), `sh build.sh`, then this commit, whose five files were written from this text by a script that takes each block of Steps 2 to 8 out of it (the two diffs with `git apply` and no flag, in the repository's setting `core.autocrlf=input`) and are equal byte for byte to the patch's (`task-9.patch`, 60452 B, sha256 `f1ea4d0ab880ad3d0525e2af058f75e9d26eb44e92c9ef561f768046d93be37b`; `task-9.patch.v1` to `.v4` are older), and to the files of `$T/proofs/fix-9-r4-pt`, where the patch was applied with `git am`; the reds of Steps 2 and 4 were seen on copies stopped after those steps. The code was written and run in Edge on `$T/proofs/fix-9-r4-a` (the same five files); the replay's table of 25, the first five strings of each pack, is `$T/proofs/fix-9-r4-replay`. Run, on the performance threads, with no full suite beside it: `LP`, 85 checks; Step 7's 36 rows, each red with the words given, and the other readings of M5, M6, M19, M20, M22, M23 and M34 as the rows say; `phone.js` on the run's table against a stand-in with ranges (5 runs, 5 statuses 0, no `PROBLEM:` line, 28 to 44 s each), with `--no-range`, on the built folder (3 runs) and on `dist`, and on the replay's table (2 runs), each as « Late starts » says (one folder run ended on a late start of 1,207 ms, `expected rec: and saw tts:` in row 1, and row 1 played alone twice after it gave two clean runs); row 2 alone once; `days.js`, `rules.js`, `corners.js` and `sweep.js` once each on the folder, each exit 0 with its last line (`THE STUDY DAYS PLAY THROUGH`, `EVERY RULE SHEET OPENS`, `LISTENING, CONVERSATION AND CHALLENGE PLAY THROUGH`, `EVERY TAP DOES SOMETHING`; `sweep.js` 6 min 23 s); the wait for the first screen, with the page's storage held back by 600 ms in a scratch copy: `phone.js` with the wait for the route alone ended on `TypeError: Cannot set properties of null (setting 'innerHTML')` in 3 of 3 runs (1 to 4 s each), and with the wait of this commit no run crashed (3 runs: two ended on a late start, handled as the README says, and each of those rows played alone twice was clean); `timeout 120 node test/smoke.js .` was cut at status 124 after its `syntax` and `suites` lines, with no `FAIL` line. Not run: `smoke.js` whole, no full suite. The README's times were measured once more on the tree after this task, on the replay's table of 25 and beside other work: `rules.js` 44 and 39 s, `days.js` 101 s, `corners.js` 230 s, `sweep.js` 384 s, `phone.js` 24 s (a floor, fewer recordings than the run's). After that proof, two sentences of the README's blocks in Step 8 were reworded, the times in (c) and the last bullet of « Reading a fault » in (e), and the patch was made again: it is now 60,436 B, sha256 `ef25a5f034c483aeea5b3ea3ed8526f7249a8c387a17af1552845085af35a785`, and differs from the one named above in those two lines of `tools/learner-pass/README.md` only; `LP` gave 85 checks on it, on a copy built from the patches of tasks 1 to 8 and this one. Edge 159 (`LEARNER_PASS_CHANNEL=msedge`), `playwright-core` 1.55.0. `.cache` and `tools/audio/node_modules` are absent from the copies and nothing reads them.

**Blocks.** Every code block, diff and README block below sits in a list item and carries two spaces more than the file: take the first two spaces off every line of it (in a diff, off the line before its ` `, `+`, `-` or `@@`; a line that is only those two spaces is an empty line), and write the rest unchanged; an expected-output block follows the rule too (the two spaces are the list's: the pass prints its `TABLE` and `ROW` lines flush left and its detail lines with two). A block that replaces a line replaces it whole, its indentation too. `<WS>/tmp/` is the run's scratch folder.

- [ ] **Step 1: What the run starts from.** From the repository's root, in this order: `sh build.sh` (last line `built (local only) index.html (…), artifact.html (…)`); `grep -c "recordings:true" index.html` prints `1` (task 8's flag: without it no row can be played and the pass stops at its first line); `ls tools/learner-pass/node_modules/playwright-core/package.json` prints that path (when it does not, `( cd tools/learner-pass && npm ci --ignore-scripts )`, which ends `found 0 vulnerabilities`, npm may add its update notice after it); and Edge is found:
  ```
  ( cd tools/learner-pass && node -e "require('playwright-core').chromium.launch({ channel: 'msedge', headless: true }).then(b => { console.log('edge found, version ' + b.version().split('.')[0]); return b.close(); }).catch(e => { console.log('NO EDGE: ' + e.message.split('\n')[0]); process.exitCode = 1; })" )
  ```
  It prints `edge found, version <n>` (159 when written). `NO EDGE: …` stops the task: report it blocked, and do not run a script with the other channel in its place. Then record the baseline with `LP`, which is this command and which the later steps call by that name: `node test/tools/learner-pass.js . > <WS>/tmp/t9-lp.txt; echo "exit=$?"; tail -1 <WS>/tmp/t9-lp.txt`. It prints `exit=0` and `<n> checks, LEARNER PASS TOOLS OK` (`54` when written); then `tail -1 <WS>/tmp/t9-lp.txt > <WS>/tmp/t9-lp-before.txt` keeps the count (the later steps say « that count plus k »).

- [ ] **Step 2: The pass's server, stub and hook, tested first.** In `test/tools/learner-pass.js`, in the block « LA PASSE JOUE UNE ADRESSE ». (a) Five lines of the block's start-up each occur once in the file; each is replaced whole, its indentation too, and the blocks below give the new line with its indentation (the list's two spaces come off, as the rule before Step 1 says). The line `const scene = { went: [], clicks: [], route: 'vandaag', sync: false };` (2 spaces) becomes
  ```js
    const scene = { went: [], clicks: [], route: 'vandaag', sync: false, pages: 0, offline: [], init: '', handlers: [], waited: 0, drawn: true };
  ```
  the line `on() {},` (4 spaces) of `fakePage` becomes
  ```js
      on(ev, f) { scene.handlers.push([ev, f]); },
  ```
  the line that begins `waitForFunction: async f => {` (4 spaces) becomes
  ```js
      waitForFunction: async f => {
        scene.waited++;
        const was = global.document;
        global.document = { querySelector: sel => (scene.drawn && sel === '#app > *' ? {} : null) };
        try { if (!f()) throw new Error('Timeout 10000ms exceeded'); } finally { global.document = was; }
      },
  ```
  the one line, ending `}) } };`, that begins `const fakePW = { chromium: { launch: async () => ({ newContext: async () => ({ addInitScript` (2 spaces) becomes
  ```js
    const fakePW = { chromium: { launch: async () => ({ newContext: async () => ({
      addInitScript: async script => { scene.init = script; },
      newPage: async () => { scene.pages++; return fakePage; },
      setOffline: async on => { scene.offline.push(on); }
    }), close: async () => {} }) } };
  ```
  and the line `Object.assign(scene, { went: [], clicks: [], route: 'vandaag', sync: false }, sc);` (4 spaces) becomes
  ```js
      Object.assign(scene, { went: [], clicks: [], route: 'vandaag', sync: false, pages: 0, offline: [], handlers: [], waited: 0, drawn: true }, sc);
  ```
  (b) After the line that begins `ok(refused.every(m => m === WANT),` (once in the file; the last line of the `try` block) insert these lines (the first of the block is empty):
  ```js

      console.log('\nLE DÉCOR : PLAGES, HORS LIGNE, « tts: » ET « rec: »');
      /* Le serveur de la passe : une plage d'octets reçoit 206, comme un hôte qui les sert ; les paquets sont des octets, l'index du JSON. */
      A = await playOpen(undefined, {});
      ok(scene.pages === 1 && typeof A.offline === 'function' && typeof A.fresh === 'function', 'open() gives the offline switch and a way to open another page of the same context');
      await A.offline(true); await A.offline(false);
      await A.offline(1);
      ok(JSON.stringify(scene.offline) === '[true,false,true]', 'offline(on) switches the context offline and back, and takes any truthy value for on: ' + JSON.stringify(scene.offline));
      await A.fresh();
      ok(scene.pages === 2 && scene.went.length === 2 && scene.waited === 2, 'fresh() opens a second page in the same context, takes it to the address and waits for NL: ' + scene.pages + ' page(s), ' + scene.went.length + ' address(es), ' + scene.waited + ' wait(s)');
      const lastOn = ev => { const h = scene.handlers.filter(x => x[0] === ev); return h.length > 1 ? h.pop()[1] : () => {}; };
      lastOn('console')({ type: () => 'error', text: () => 'boom' }); lastOn('pageerror')({ message: 'bam' });
      ok(A.errors.join('|') === 'error: boom|pageerror: bam', 'the console errors of the page fresh() opens go to errors: ' + JSON.stringify(A.errors));
      A = await playOpen(ADDR, { sync: true, route: 'compte' });
      scene.clicks = []; scene.route = 'compte';
      await A.fresh();
      ok(scene.clicks.length === 1 && scene.clicks[0] === '[data-act="skip"]', 'fresh() on a page with sync taps « Continuer sans compte » as open() does: ' + JSON.stringify(scene.clicks));
      /* La route de la page est posée dès que son module est lu, avant que le stockage soit ouvert et la racine liée : l'attente d'open() et de fresh() tient jusqu'au premier écran, l'élément #app a un enfant. */
      let heldOpen = null, heldFresh = null;
      try { await playOpen(ADDR, { drawn: false }); } catch (e) { heldOpen = e.message; }
      A = await playOpen(ADDR, {});
      scene.drawn = false;
      try { await A.fresh(); } catch (e) { heldFresh = e.message; }
      scene.drawn = true;
      ok(/Timeout/.test(String(heldOpen)) && /Timeout/.test(String(heldFresh)), 'open() and fresh() wait for the first screen, the element #app having a child, and not only for NL.ui.route: ' + JSON.stringify([heldOpen, heldFresh]));
      const http = require('http');
      delete process.env.LEARNER_PASS_URL;
      Object.assign(scene, { went: [] });
      const S = await real.open();
      const base = scene.went[0];
      const get = (rel, headers) => new Promise((res, rej) => http.get(base + rel, { headers: headers || {} }, r => {
        const c = []; r.on('data', d => c.push(d)); r.on('end', () => res({ status: r.statusCode, headers: r.headers, body: Buffer.concat(c) }));
      }).on('error', rej));
      try {
        const pack = JSON.parse(fs.readFileSync(path.join(ROOT, 'audio', 'index.json'), 'utf8')).packs[0].file;
        const bytes = fs.readFileSync(path.join(ROOT, 'audio', pack)), size = bytes.length;
        const whole = await get('audio/' + pack);
        ok(whole.status === 200 && whole.headers['content-type'] === 'application/octet-stream' && whole.headers['accept-ranges'] === 'bytes' && whole.headers['content-length'] === String(size) && whole.body.equals(bytes),
          'a pack without Range: 200, application/octet-stream, Accept-Ranges bytes, the whole file: ' + whole.status + ' ' + whole.headers['content-type']);
        const mid = await get('audio/' + pack, { Range: 'bytes=10-19' });
        ok(mid.status === 206 && mid.headers['content-range'] === 'bytes 10-19/' + size && mid.headers['content-length'] === '10' && mid.body.equals(bytes.subarray(10, 20)),
          'a pack with bytes=10-19: 206, Content-Range bytes 10-19/' + size + ', Content-Length 10, those ten bytes: ' + mid.status + ' ' + mid.headers['content-range'] + ' ' + mid.headers['content-length']);
        const open = await get('audio/' + pack, { Range: 'bytes=' + (size - 5) + '-' });
        ok(open.status === 206 && open.headers['content-range'] === 'bytes ' + (size - 5) + '-' + (size - 1) + '/' + size && open.body.equals(bytes.subarray(size - 5)), 'bytes=n- runs to the end of the file: ' + open.status + ' ' + open.headers['content-range']);
        const tail = await get('audio/' + pack, { Range: 'bytes=-7' });
        ok(tail.status === 206 && tail.headers['content-range'] === 'bytes ' + (size - 7) + '-' + (size - 1) + '/' + size && tail.body.equals(bytes.subarray(size - 7)), 'bytes=-7 is the last seven bytes: ' + tail.status + ' ' + tail.headers['content-range']);
        const past = await get('audio/' + pack, { Range: 'bytes=' + (size + 10) + '-' });
        ok(past.status === 416 && past.headers['content-range'] === 'bytes */' + size, 'a range past the end: 416 with Content-Range bytes */' + size + ': ' + past.status);
        const ix = await get('audio/index.json');
        ok(ix.status === 200 && ix.headers['content-type'] === 'application/json', 'audio/index.json is served as application/json: ' + ix.headers['content-type']);
      } finally { await S.close(); }

      /* Le décor de la page : on exécute le script d'initialisation devant une fausse fenêtre. Un énoncé noté part, puis sa fin ;
         l'énoncé muet de l'amorce ne s'écrit pas ; « rec: » vient de NL.recordings.listen, avec le débit de l'élément. */
      const order = [], doc = { readyState: 'loading', addEventListener: (ev, f) => { doc.fired = f; } };
      class Media { constructor() { this.playbackRate = 1; } play() { return 'played'; } }
      const win = { speechSynthesis: { speak() {} }, HTMLMediaElement: Media };
      new Function('window', 'document', 'HTMLMediaElement', scene.init)(win, doc, Media);
      win.speechSynthesis.speak({ text: 'hallo', onstart: () => order.push('start'), onend: () => order.push('end') });
      win.speechSynthesis.speak({ text: ' ', onstart: () => order.push('silent start'), onend: () => order.push('silent end') });
      win.speechSynthesis.speak({ text: 'zonder', onend: () => order.push('end without start') });
      await new Promise(r => setTimeout(r, 90));
      ok(win.__log.join('|') === 'tts:hallo|tts:zonder', 'the speech stub notes each spoken text and not the priming utterance: ' + JSON.stringify(win.__log));
      ok(order.indexOf('start') >= 0 && order.indexOf('start') < order.indexOf('end'), 'the stub fires the utterance\'s start before its end: ' + JSON.stringify(order));
      ok(order.indexOf('silent start') < 0 && order.indexOf('silent end') >= 0 && order.indexOf('end without start') >= 0, 'the silent utterance has no start, and an utterance with no onstart still ends: ' + JSON.stringify(order));
      ok(win.__primes === 1, 'the silent utterance is counted in __primes: ' + win.__primes);
      let last = { text: 'dag', source: 'stored', ms: 12 }, listener = null, registered = 0;
      win.NL = { recordings: { listen: f => { registered++; listener = f; return () => {}; }, last: () => last } };
      doc.fired(); doc.fired();
      ok(typeof listener === 'function' && win.__recHooked === true && registered === 1, 'at DOMContentLoaded the script listens to NL.recordings, once: ' + registered + ' listener(s)');
      const first = new Media(); first.play();
      const media = new Media(); media.playbackRate = 0.62; media.play();
      listener();
      last = { text: 'goeiedag', source: 'device', ms: null }; listener();
      last = { text: 'hallo', source: 'range', ms: 40 }; listener();
      ok(win.__log.slice(2).join('|') === 'rec: 0.62 dag|rec: 0.62 hallo', 'a recording is logged as « rec: <rate> <text> » with the element\'s rate when it starts, and the device\'s voice is not: ' + JSON.stringify(win.__log.slice(2)));
  ```
  Run `LP`: it must fail, on the old `common.js`, and print `exit=1`. `grep FAIL <WS>/tmp/t9-lp.txt` prints exactly these lines (the run stops at the first, a `TypeError`, so the pins after it are shown red by Step 7):
  ```
    FAIL: open() gives the offline switch and a way to open another page of the same context
  FAIL: TypeError: A.offline is not a function
  ```

- [ ] **Step 3: `common.js`.** Write this diff, which is what `git diff` prints for the file from this task's start to its commit (the comments are French, as the file's are), to `<WS>/tmp/t9-common.diff`, and from the repository's root run `git apply <WS>/tmp/t9-common.diff`: it prints nothing, and `git diff --stat -- tools/learner-pass/common.js` ends `1 file changed, 54 insertions(+), 10 deletions(-)`.
  ```diff
  diff --git a/tools/learner-pass/common.js b/tools/learner-pass/common.js
  index 40caabb..18e783f 100644
  --- a/tools/learner-pass/common.js
  +++ b/tools/learner-pass/common.js
  @@ -13,7 +13,7 @@ const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
   const SHOTS = path.join(__dirname, 'shots');
   fs.mkdirSync(SHOTS, { recursive: true });
   const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
  -const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
  +const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.pack': 'application/octet-stream' };
   const sleep = ms => new Promise(r => setTimeout(r, ms));
   
   function serve() {
  @@ -24,7 +24,16 @@ function serve() {
         const f = path.join(ROOT, p);
         fs.readFile(f, (e, b) => {
           if (e) { r.writeHead(404); r.end(); return; }
  -        r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  +        const type = TYPES[path.extname(f)] || 'application/octet-stream';
  +        const m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || '');
  +        if (m && (m[1] || m[2])) {
  +          const from = m[1] ? +m[1] : Math.max(0, b.length - +m[2]), to = m[1] && m[2] ? Math.min(+m[2], b.length - 1) : b.length - 1;
  +          if (from > to || from >= b.length) { r.writeHead(416, { 'content-range': 'bytes */' + b.length }); r.end(); return; }
  +          r.writeHead(206, { 'content-type': type, 'accept-ranges': 'bytes', 'content-range': 'bytes ' + from + '-' + to + '/' + b.length, 'content-length': to - from + 1 });
  +          r.end(b.subarray(from, to + 1));
  +          return;
  +        }
  +        r.writeHead(200, { 'content-type': type, 'accept-ranges': 'bytes', 'content-length': b.length });
           r.end(b);
         });
       });
  @@ -58,9 +67,38 @@ const INIT = `
     }
     window.webkitSpeechRecognition = FakeSR;
     try { delete window.SpeechRecognition; } catch (e) {}
  +  /* La voix de l'appareil ne parle pas : l'énoncé est noté (« tts:… »), son départ part tout de suite puis sa fin
  +     30 ms après, comme la page les écoute (u.onstart, que speech.js pose avec les enregistrements). L'amorce du
  +     premier toucher est un énoncé d'une espace, muet : elle ne s'écrit pas dans __log (elle ne compte ni pour une
  +     phrase dite, ni pour un toucher qui a fait quelque chose), elle se compte dans __primes. */
  +  window.__primes = 0;
     if (window.speechSynthesis) {
  -    window.speechSynthesis.speak = u => { window.__log.push('tts:' + u.text); setTimeout(() => { u.onend && u.onend({}); }, 30); };
  +    window.speechSynthesis.speak = u => {
  +      const silent = !String(u.text).trim();
  +      if (silent) window.__primes++; else window.__log.push('tts:' + u.text);
  +      setTimeout(() => { if (!silent && typeof u.onstart === 'function') u.onstart({}); }, 0);
  +      setTimeout(() => { u.onend && u.onend({}); }, 30);
  +    };
     }
  +  /* Les enregistrements : « rec: <débit> <texte> » quand un enregistrement démarre. Le texte vient de
  +     NL.recordings.last(), lu depuis NL.recordings.listen, que la page appelle après son propre « playing » : un
  +     écouteur posé ici sur l'élément lirait le son d'avant. Le débit est celui de l'élément à cet instant ;
  +     l'élément est celui dont la page appelle play(). */
  +  window.__el = null;
  +  if (window.HTMLMediaElement) {
  +    const play = HTMLMediaElement.prototype.play;
  +    HTMLMediaElement.prototype.play = function () { window.__el = this; return play.apply(this, arguments); };
  +  }
  +  const hook = () => {
  +    const rec = window.NL && window.NL.recordings;
  +    if (window.__recHooked || !(rec && rec.listen)) return;
  +    window.__recHooked = true;
  +    rec.listen(() => {
  +      const l = rec.last();
  +      if (l && l.source !== 'device') window.__log.push('rec: ' + (window.__el ? window.__el.playbackRate : '?') + ' ' + l.text);
  +    });
  +  };
  +  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook); else hook();
   })();`;
   
   /* L'adresse d'une page déjà en ligne, ou null. Sans identifiant, sans requête, sans fragment : un
  @@ -93,14 +131,20 @@ async function open() {
     const browser = await chromium.launch({ channel: process.env.LEARNER_PASS_CHANNEL || 'chrome', headless: true });
     const context = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'fr-BE' });
     await context.addInitScript(INIT);
  -  const page = await context.newPage();
     const errors = [];
  -  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
  -  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  -  await page.goto(url);
  -  await page.waitForFunction(() => window.NL && NL.ui && NL.ui.route);
  -  if (remote) await skipAccount(page, errors);
  -  return { page, errors, close: async () => { await browser.close(); if (server) server.close(); } };
  +  /* Une seconde page du même contexte (fresh) garde le stockage de la première : c'est ce que la ligne 6 de la vérification demande. */
  +  const load = async () => {
  +    const page = await context.newPage();
  +    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
  +    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  +    await page.goto(url);
  +    /* NL.ui.route est posée dès que le module de l'interface est lu, avant l'ouverture du stockage ; la racine n'est liée qu'après : on attend le premier écran. */
  +    await page.waitForFunction(() => window.NL && NL.ui && NL.ui.route && document.querySelector('#app > *'));
  +    if (remote) await skipAccount(page, errors);
  +    return page;
  +  };
  +  const page = await load();
  +  return { page, errors, fresh: load, offline: on => context.setOffline(!!on), close: async () => { await browser.close(); if (server) server.close(); } };
   }
   
   /* Le verdict d'un script : chaque problème sur sa ligne, et 1 s'il y en a. */
  ```
  `LP` prints `exit=0` and `<the count of Step 1 plus 18> checks, LEARNER PASS TOOLS OK` (`72` when written).

- [ ] **Step 4: The existing scripts, once recordings play: `corners.js` reads `rec:` or `tts:`.** With Step 3's `common.js` the old `corners.js` finds no `tts:` line for a text that has a recording (Notes). The pin first: in `test/tools/learner-pass.js`, right after the line `'corners.js must play one pass per choice position (passesOf), and report a conversation with no step of yours');` (once in the file), add (the block starts with an empty line)
  ```js

    ok(/\^\(rec: \|tts:\)/.test(corners) && /lastSpoken\(n0\)/.test(corners) && /Date\.now\(\) - t0 > 3000/.test(corners) && !/lastTts|indexOf\('tts:'\)/.test(corners),
      'corners.js must read the last sound as a « rec: » or a « tts: » line, waiting for the one that follows the previous sound: a text with a recording gives no tts: line');
  ```
  `LP` prints `exit=1` and `<count of Step 1 plus 19> checks, 1 FAILED`, and `grep FAIL <WS>/tmp/t9-lp.txt` prints `FAIL: corners.js must read the last sound as a « rec: » or a « tts: » line, …`. Then change `corners.js`: write this diff (`git diff` of the file from this task's start to its commit) to `<WS>/tmp/t9-corners.diff` and run `git apply <WS>/tmp/t9-corners.diff` from the root: it prints nothing, and `git diff --stat -- tools/learner-pass/corners.js` ends `1 file changed, 15 insertions(+), 3 deletions(-)`.
  ```diff
  diff --git a/tools/learner-pass/corners.js b/tools/learner-pass/corners.js
  index 89f657a..262fc6c 100644
  --- a/tools/learner-pass/corners.js
  +++ b/tools/learner-pass/corners.js
  @@ -8,7 +8,17 @@ const { playSession, playConversation, shot, passesOf, STUCK } = require('./sess
     const A = await open();
     const p = A.page, problems = [];
     p.setDefaultTimeout(4000);
  -  const lastTts = () => p.evaluate(() => { const t = window.__log.filter(l => l.indexOf('tts:') === 0).pop(); return t ? t.slice(4) : ''; });
  +  /* Un texte qui a un enregistrement s'écrit « rec: <débit> <texte> », les autres « tts:<texte> », et un enregistrement démarre
  +     après la lecture du paquet gardé : on attend le son qui suit `after` (le nombre de sons notés avant), 3 s au plus. */
  +  const spokenLines = () => p.evaluate(() => window.__log.filter(l => /^(rec: |tts:)/.test(l)).map(l => l.replace(/^rec: [^ ]+ /, '').replace(/^tts:/, '')));
  +  const spokenCount = () => spokenLines().then(a => a.length);
  +  const lastSpoken = async after => {
  +    for (const t0 = Date.now(); ; await sleep(50)) {
  +      const a = await spokenLines();
  +      if (a.length > after) return a[a.length - 1];
  +      if (Date.now() - t0 > 3000) return '';
  +    }
  +  };
     const screenText = () => p.evaluate(() => document.querySelector('.screen, main, body').innerText.replace(/\s+/g, ' ').slice(0, 140));
   
     /* 1. Comprendre : huit phrases entendues, une option touchée pour chacune. */
  @@ -17,8 +27,9 @@ const { playSession, playConversation, shot, passesOf, STUCK } = require('./sess
     await sleep(200);
     await p.click('[data-act="begrijpen"]');
     for (let i = 0; i < 8; i++) {
  +    const n0 = await spokenCount();
       await sleep(350);
  -    const heard = await lastTts();
  +    const heard = await lastSpoken(n0);
       await p.click('[data-opt="0"]', { timeout: 3000 });
       const shown = !!(await p.waitForSelector('[data-act="next"]', { timeout: 3000 }).catch(() => null));
       console.log('  ' + i + ' heard ' + JSON.stringify(heard) + (shown ? '' : ' -> NO VERDICT'));
  @@ -36,8 +47,9 @@ const { playSession, playConversation, shot, passesOf, STUCK } = require('./sess
     await sleep(150);
     await p.click('[data-act="nazeggen"]');
     for (let i = 0; i < 8; i++) {
  +    const n0 = await spokenCount();
       await sleep(350);
  -    const said = await lastTts();
  +    const said = await lastSpoken(n0);
       await p.evaluate(s => { window.__say = s; }, said);
       await p.click('[data-act="mic"]', { timeout: 3000 });
       await sleep(450);
  ```
  `LP` prints `exit=0` and `<the count of Step 1 plus 19> checks, LEARNER PASS TOOLS OK` (`73`). Then, from the root, one script at a time, each in the foreground: `LEARNER_PASS_CHANNEL=msedge timeout 600 node tools/learner-pass/<script>.js > <WS>/tmp/t9-<script>.txt; echo "exit=$?"; tail -2 <WS>/tmp/t9-<script>.txt`, for `corners`, `days` and `rules`. Each prints `exit=0`, and ends: `corners` with `LISTENING, CONVERSATION AND CHALLENGE PLAY THROUGH` (220 s when written), `days` with `THE STUDY DAYS PLAY THROUGH` (68 to 88 s), `rules` with `EVERY RULE SHEET OPENS` (about 33 s). `grep -c "PROBLEM:" <WS>/tmp/t9-<script>.txt` prints `0` for each. `sweep.js` is not run here (Notes).

- [ ] **Step 5: `phone.js`.** Create `tools/learner-pass/phone.js` with exactly this text:
  ```js
  /* La vérification de D89 que le bureau peut jouer : les lignes 1, 2, 3, 5 et 6 de la liste du téléphone (ni
     l'interrupteur silencieux, ni l'écran d'accueil), dans le navigateur, sur la page construite ou sur une page en ligne.
       node tools/learner-pass/phone.js [dossier]          LEARNER_PASS_URL=https://… pour une page déjà en ligne
     LEARNER_PASS_ROWS=1,2 ne joue que ces lignes (1, 2, 3, 5, 6 ; toutes par défaut).
     Rien n'est nommé à la main : la table des enregistrements est celle de audio/index.json, lue par la page même, et
     chaque phrase jouée en est tirée à l'exécution. Une page construite sans le drapeau n'a pas le bloc du docteur :
     la passe le dit et s'arrête. */
  const { open, verdict, sleep } = require('./common');
  const { playSession, playConversation, shot, STUCK } = require('./session');

  const CAP_MS = 60000;          // le compte « n sur N » : au plus une minute à attendre
  const ALL_ROWS = [1, 2, 3, 5, 6];
  const problems = [], says = (m) => console.log('  measured: ' + m);
  const problem = (row, m) => problems.push('row ' + row + ': ' + m);

  /* Les lignes dites depuis `from` : « rec: <débit> <texte> » ou « tts:<texte> » (l'amorce muette n'est jamais notée). */
  const spoken = (p, from) => p.evaluate(f => window.__log.slice(f).filter(l => /^(rec: |tts:)/.test(l)).map(l => {
    const m = /^rec: (\S+) ([^]*)$/.exec(l);
    return m ? { kind: 'rec', rate: m[1], text: m[2] } : { kind: 'tts', rate: null, text: l.slice(4) };
  }), from);
  const logLength = p => p.evaluate(() => window.__log.length);
  const has = (p, text) => p.evaluate(t => NL.recordings.has(t), text);

  /* Ce que l'hôte répond aux plages d'octets que la page demande, vu depuis le réseau. */
  function watch(page) {
    const seen = { ranges: [] };
    page.on('response', r => {
      const u = r.url(), q = r.request().headers();
      if (!/\/audio\/[^/]+\.pack$/.test(u)) return;
      if (q.range) seen.ranges.push({ status: r.status(), range: q.range, contentRange: r.headers()['content-range'] || null });
    });
    return seen;
  }

  /* Le docteur, lu par ses attributs ; le texte de la ligne du compte n'est lu que pour ses deux nombres. */
  const doctor = p => p.evaluate(() => {
    const el = s => document.querySelector('[data-doc="' + s + '"]');
    const block = el('recordings');
    if (!block) return null;
    const count = el('count'), last = el('last'), storage = el('storage');
    const nums = count ? (count.textContent.match(/\d+/g) || []).map(Number) : [];
    const btn = a => { const b = block.querySelector('[data-act="' + a + '"]'); return b ? { disabled: b.hasAttribute('disabled') } : null; };
    return {
      form: count && count.dataset.form, countText: count ? count.textContent.trim() : '',
      n: nums.length === 2 ? nums[0] : null, total: nums.length === 2 ? nums[1] : null,
      kept: storage ? storage.dataset.kept : null,
      source: last && last.dataset.source, ms: last && last.dataset.ms, text: last && last.dataset.text, lastText: last ? last.textContent.trim() : '',
      nosentence: !!el('nosentence'), notstored: !!el('notstored'),
      buttons: { 'rec-stored': btn('rec-stored'), 'rec-range': btn('rec-range'), 'rec-device': btn('rec-device'), 'rec-late': btn('rec-late') }
    };
  });

  /* Attend « n sur N » avec n égal à N ; « pas encore connus » : on attend ; le plafond passé, ce que la ligne disait. */
  async function waitCount(p) {
    const t0 = Date.now();
    let d = null, unknown = null;
    while (Date.now() - t0 < CAP_MS) {
      d = await doctor(p);
      if (d && d.form === 'unknown' && !unknown) unknown = d.countText;
      if (d && d.form === 'count' && d.n !== null && d.n === d.total) {
        if (unknown) says('the first line read « ' + unknown + ' » for ' + Math.round((Date.now() - t0) / 1000) + ' s, then n of n');
        return { ok: true, d };
      }
      if (d && d.form === 'nostore') return { ok: false, d, why: 'this browser keeps no recordings' };
      await sleep(250);
    }
    return { ok: false, d, why: 'the count did not reach n of n within ' + CAP_MS / 1000 + ' s' };
  }
  const countProblem = (row, c) => problem(row, c.why + '; the first line read « ' + (c.d ? c.d.countText : '(no block)') + ' » (form ' + (c.d && c.d.form) + ')');

  /* Le texte exact du dernier son, la table et la source, après une touche. */
  async function waitSound(p, from, ms) {
    const t0 = Date.now();
    for (;;) {
      const got = await spoken(p, from);
      if (got.length) return got;
      if (Date.now() - t0 > (ms || 5000)) return [];
      await sleep(40);
    }
  }
  async function settled(p) {
    const t0 = Date.now();
    for (;;) {
      const d = await doctor(p);
      if (d && d.ms !== 'wait' && d.ms !== 'none') return d;
      if (Date.now() - t0 > 3000) return d;
      await sleep(40);
    }
  }

  /* ---------------------------------------------------------------- ligne 1 : les quatre boutons du docteur */
  async function row1(A, p, seen, ctx) {
    console.log('\nROW 1 the doctor\'s four buttons');
    await p.evaluate(() => NL.ui.go('doctor'));
    await sleep(300);
    const c = await waitCount(p);
    console.log('  count line: « ' + (c.d ? c.d.countText : '') + ' »');
    if (!c.ok) { countProblem(1, c); ctx.counted = false; } else ctx.counted = true;
    let d = await doctor(p);
    const noSentence = d.nosentence;
    const skipRecorded = noSentence || !ctx.counted;
    const bs = d.buttons;
    if (noSentence) {
      says('the table holds no recording of the test sentence: rec-stored and rec-range are disabled and do nothing, rec-device and rec-late speak as usual');
      if (!bs['rec-stored'].disabled || !bs['rec-range'].disabled) problem(1, 'the table holds no recording of the test sentence, yet rec-stored or rec-range is not disabled: ' + JSON.stringify(bs));
    } else {
      if (bs['rec-stored'].disabled && ctx.counted) problem(1, 'rec-stored is disabled although the table holds the test sentence and the count is complete');
      if (bs['rec-range'].disabled) problem(1, 'rec-range is disabled although the table holds the test sentence');
    }
    if (bs['rec-device'].disabled || bs['rec-late'].disabled) problem(1, 'rec-device or rec-late is disabled: ' + JSON.stringify(bs));
    let sentence = null;

    const tap = async (act, want) => {
      const before = await logLength(p);
      await p.click('[data-act="' + act + '"]');
      const got = await waitSound(p, before, 5000);
      const dd = await settled(p);
      const one = got[0];
      if (!one) { problem(1, act + ': no sound within the wait; the last line read « ' + (dd && dd.lastText) + ' »'); return { got, dd }; }
      if (got.length !== 1) problem(1, act + ': ' + got.length + ' sounds, expected one: ' + JSON.stringify(got));
      if (sentence === null) sentence = one.text;
      if (one.text !== sentence) problem(1, act + ': spoke « ' + one.text + ' », not the test sentence « ' + sentence + ' »');
      if (one.kind !== want.kind) problem(1, act + ': expected ' + want.kind + ': and saw ' + one.kind + ': for « ' + one.text + ' »');
      if (want.kind === 'rec' && one.rate !== '1') problem(1, act + ': the recording started at rate ' + one.rate + ', expected 1');
      const okSrc = want.sources.indexOf(dd && dd.source) >= 0;
      if (!okSrc) problem(1, act + ': the last line names source « ' + (dd && dd.source) + ' », expected ' + want.sources.join(' or ') + ' (it read « ' + (dd && dd.lastText) + ' »)');
      if (!dd || !/^\d+$/.test(dd.ms || '')) problem(1, act + ': the last line has no delay (« ' + (dd && dd.lastText) + ' »)');
      if (dd && dd.text !== one.text) problem(1, act + ': the last line names « ' + dd.text + ' », the sound was « ' + one.text + ' »');
      console.log('  ' + act + ': ' + one.kind + ':' + (one.rate ? one.rate + ' ' : '') + JSON.stringify(one.text) + ' | last line: ' + (dd && dd.lastText));
      return { got, dd };
    };

    if (!skipRecorded) {
      await tap('rec-stored', { kind: 'rec', sources: ['stored'] });
      seen.ranges.length = 0;
      const r = await tap('rec-range', { kind: 'rec', sources: ['range', 'whole'] });
      const sr = r.dd && r.dd.source;
      const q = seen.ranges[0];
      says('rec-range played source « ' + sr + ' »' + (q ? ': the host answered the Range request ' + q.range + ' with ' + q.status + (q.status === 206 ? ' and Content-Range ' + q.contentRange : ', no Content-Range (' + (sr === 'whole' ? 'the whole pack was read' : 'check') + ')') : ': no Range request was seen'));
      if (sr === 'range' && !(q && q.status === 206)) problem(1, 'rec-range: source range, but no 206 was seen: ' + JSON.stringify(seen.ranges));
      if (sr === 'whole' && !(q && q.status === 200)) problem(1, 'rec-range: source whole, but no 200 was seen: ' + JSON.stringify(seen.ranges));
      if (r.dd) says('rec-range delay ' + r.dd.ms + ' ms');
    } else if (!noSentence) {
      says('rec-stored and rec-range skipped: the count is not complete (see above)');
    }
    const dv = await tap('rec-device', { kind: 'tts', sources: ['device'] });
    if (dv.dd) says('rec-device delay ' + dv.dd.ms + ' ms (the stub fires the utterance\'s start at once)');
    /* La sentence est connue ; la table dit si elle a un enregistrement, la page doit être d'accord. */
    if (sentence !== null) {
      const inPage = await has(p, sentence), inTable = ctx.table.has(sentence);
      if (inPage !== inTable) problem(1, 'the page says « ' + sentence + ' » has a recording: ' + inPage + ', the table of audio/index.json says ' + inTable);
      if (inTable === noSentence) problem(1, 'the doctor ' + (noSentence ? 'says' : 'does not say') + ' that the table lacks the test sentence, and the table ' + (inTable ? 'holds' : 'lacks') + ' it');
      if (!inTable) says('the test sentence has no recording in this table, so the first two buttons were not played and no problem is raised');
    }
    const before = await logLength(p), t0 = Date.now();
    await p.click('[data-act="rec-late"]');
    await sleep(1100);
    const early = await spoken(p, before);
    if (early.length) problem(1, 'rec-late spoke ' + (Date.now() - t0) + ' ms after the tap, expected about 1500 ms: ' + JSON.stringify(early));
    const got = await waitSound(p, before, 3000);
    const waited = Date.now() - t0;
    const dd = await settled(p);
    if (!got.length) problem(1, 'rec-late: no sound within 4 s of the tap; the last line read « ' + (dd && dd.lastText) + ' »');
    else {
      if (got.length !== 1 || got[0].kind !== 'tts' || got[0].text !== sentence) problem(1, 'rec-late: expected one tts: line for the test sentence, saw ' + JSON.stringify(got));
      if (waited < 1400) problem(1, 'rec-late spoke ' + waited + ' ms after the tap, expected 1500 ms');
      if (!dd || dd.source !== 'device' || !/^\d+$/.test(dd.ms || '')) problem(1, 'rec-late: the last line should name the device\'s voice with a delay: « ' + (dd && dd.lastText) + ' »');
      console.log('  rec-late: tts:' + JSON.stringify(got[0].text) + ' about ' + waited + ' ms after the tap | last line: ' + (dd && dd.lastText));
      if (dd) says('rec-late delay ' + dd.ms + ' ms, counted from its own say, 1.5 s after the tap');
    }
    d = await doctor(p);
    if (d.kept) says('storage kept by the browser: ' + d.kept);
    await shot(p, 'phone-row1');
  }

  /* ---------------------------------------------------------------- ligne 2 : une séance, une conversation et son clip */
  function expectKind(got, row, label, hasText, texts) {
    /* chaque son est « rec: » si la table a le texte, « tts: » sinon */
    got.forEach((s, i) => {
      const want = hasText[s.text] ? 'rec' : 'tts';
      if (s.kind !== want) problem(row, label + ' ' + i + ': « ' + s.text + ' » is ' + (hasText[s.text] ? '' : 'not ') + 'in the table, expected ' + want + ': and saw ' + s.kind + ':');
    });
  }
  async function hasMap(p, texts) { return p.evaluate(ts => { const o = {}; ts.forEach(t => { o[t] = NL.recordings.has(t); }); return o; }, Array.from(new Set(texts))); }

  /* La conversation à jouer : la première dont toutes les répliques (celles de l'autre, les choix, les réponses) ont un
     enregistrement ; sinon celle qui en a le plus (la première à égalité). Les répliques sont lues dans le contenu de la page. */
  const pickConversation = p => p.evaluate(() => {
    const all = NL.content.scenarios.map(s => {
      const lines = [], them = [];
      s.steps.forEach(st => {
        if (st.them) { const t = st.them.be || st.them.nl; lines.push(t); them.push(t); }
        if (st.you) st.you.choices.forEach(c => { lines.push(c.nl); if (c.reply) lines.push(c.reply.be || c.reply.nl); });
      });
      return { id: s.id, lines, them, recorded: lines.filter(l => NL.recordings.has(l)).length };
    });
    let c = all.find(x => x.recorded === x.lines.length);
    const whole = !!c;
    if (!c) c = all.reduce((b, x) => (x.recorded > b.recorded ? x : b), all[0]);
    return { whole, id: c.id, recorded: c.recorded, lines: c.lines.length, them: c.them, conversations: all.length, wholly: all.filter(x => x.recorded === x.lines.length).length };
  });

  async function row2(A, p, ctx) {
    console.log('\nROW 2 a session, a conversation and its Luisteren clip');
    await p.evaluate(() => NL.ui.go('vandaag'));
    await sleep(300);
    const from = await logLength(p);
    const s = await playSession(p, 'phone-session', { wrongEvery: 0 });
    s.log.filter(e => STUCK.test(e.result)).forEach(e => problem(2, 'session card ' + e.step + ' (' + e.ex + '): ' + e.result));
    const got = await spoken(p, from);
    const m = await hasMap(p, got.map(g => g.text));
    expectKind(got, 2, 'session sound', m);
    const rec = got.filter(g => g.kind === 'rec').length;
    console.log('  session: ' + s.log.length + ' cards, ' + got.length + ' sounds, ' + rec + ' by recording, ' + (got.length - rec) + ' by the device\'s voice');
    if (!got.length) problem(2, 'the first session spoke nothing');
    await p.evaluate(() => { NL.screens.sessie.abandon(); NL.ui.go('vandaag'); });

    const c = await pickConversation(p);
    ctx.conversation = c;
    says((c.whole ? 'conversation ' + c.id + ' is the first of the ' + c.conversations + ' whose lines are all recorded (' + c.wholly + ' of ' + c.conversations + ' are)'
      : 'no conversation of ' + c.conversations + ' is wholly recorded in this table: playing ' + c.id + ', which has the most recorded lines (' + c.recorded + ' of ' + c.lines + ')'));
    await p.evaluate(() => NL.ui.go('praten'));
    await sleep(200);
    /* Le point de départ se lit avant le toucher qui lance la première réplique : lu après, il laisserait hors du jugement une réplique déjà partie. */
    await p.evaluate(() => NL.speech.stop());
    const f2 = await logLength(p);
    await p.click('[data-scn="' + c.id + '"]');
    const r = await playConversation(p, c.id, { pass: 0 });
    r.lines.forEach(l => console.log(l));
    r.problems.forEach(x => problem(2, x));
    /* La dernière réplique de l'autre peut démarrer après l'écran de fin : on attend celles qui manquent, 3 s au plus. */
    let cs = await spoken(p, f2);
    const t0 = Date.now();
    while (c.them.some(t => !cs.some(x => x.text === t)) && Date.now() - t0 < 3000) { await sleep(100); cs = await spoken(p, f2); }
    const cm = await hasMap(p, cs.map(x => x.text).concat(c.lines ? [] : []));
    expectKind(cs, 2, 'conversation ' + c.id + ' sound', cm);
    const heard = new Set(cs.map(x => x.text));
    const missing = c.them.filter(t => !heard.has(t));
    if (missing.length) problem(2, 'conversation ' + c.id + ': the other person\'s line(s) never sounded: ' + JSON.stringify(missing));
    console.log('  conversation ' + c.id + ': ' + cs.length + ' sounds, ' + cs.filter(x => x.kind === 'rec').length + ' by recording, ' + cs.filter(x => x.kind === 'tts').length + ' by the device\'s voice');

    /* Son clip de Luisteren : l'écran tire ses clips au hasard parmi tous ; pour jouer ceux de cette conversation, on lui
       laisse ses seuls clips (la page parle, par son chemin ordinaire, ce qu'elle tire). */
    const clips = await p.evaluate(id => {
      const mine = NL.content.listenClips().filter(x => x.id.indexOf(id + ':') === 0);
      window.__listenClips = NL.content.listenClips;
      NL.content.listenClips = () => mine;
      return mine.map(x => x.be || x.nl);
    }, c.id);
    const same = clips.length === c.them.length && clips.every((t, i) => t === c.them[i]);
    says('the clips of ' + c.id + ' speak ' + clips.length + ' text(s); the conversation\'s lines of the other person are ' + c.them.length + '; letter for letter the same: ' + same);
    if (!same) problem(2, 'the Luisteren clips of ' + c.id + ' do not speak the conversation\'s lines: ' + JSON.stringify({ clips, them: c.them }));
    /* Une réplique de la conversation qui démarre tard s'écrirait parmi les sons des clips : on arrête la parole de la page avant de lire le point de départ. */
    await p.evaluate(() => NL.speech.stop());
    const f3 = await logLength(p);
    await p.evaluate(() => NL.ui.go('luisteren'));
    await sleep(200);
    /* Montrer le clip suivant arrête le son du clip : on attend la ligne de son propre son avant de répondre, 3 s au plus. */
    let at = await logLength(p);
    await p.click('[data-act="begrijpen"]');
    for (let i = 0; i < clips.length; i++) {
      const own = await waitSound(p, at, 3000);
      if (!own.length) problem(2, 'Luisteren clip ' + (i + 1) + ' of ' + clips.length + ' (' + c.id + '): no sound within 3 s of its being shown');
      await p.click('[data-opt="0"]', { timeout: 3000 });
      const shown = !!(await p.waitForSelector('[data-act="next"]', { timeout: 3000 }).catch(() => null));
      if (!shown) { problem(2, 'Luisteren clip ' + i + ': no verdict after an option'); break; }
      at = await logLength(p);
      await p.click('[data-act="next"]');
    }
    const ls = await spoken(p, f3);
    const lm = await hasMap(p, ls.map(x => x.text));
    expectKind(ls, 2, 'Luisteren sound', lm);
    const lheard = ls.map(x => x.text).sort().join('\n'), lwant = clips.slice().sort().join('\n');
    if (lheard !== lwant) problem(2, 'Luisteren spoke ' + JSON.stringify(ls.map(x => x.text)) + ', expected the clips of ' + c.id + ' ' + JSON.stringify(clips));
    console.log('  Luisteren: ' + ls.length + ' sounds, ' + ls.filter(x => x.kind === 'rec').length + ' by recording, ' + ls.filter(x => x.kind === 'tts').length + ' by the device\'s voice; first clip « ' + (clips[0] || '') + ' »');
    await p.evaluate(() => { NL.content.listenClips = window.__listenClips; });
    await p.evaluate(() => NL.ui.go('vandaag'));
  }

  /* ---------------------------------------------------------------- ligne 3 : le bouton lent */
  async function row3(A, p, ctx) {
    console.log('\nROW 3 the slow button');
    const c = ctx.conversation || await pickConversation(p);
    await p.evaluate(() => NL.ui.go('praten'));
    await sleep(200);
    await p.click('[data-scn="' + c.id + '"]');
    /* Une conversation déjà jouée reste à son écran de fin : « Rejouer » la remet au début. */
    if (await p.$('[data-step="again"]')) await p.click('[data-step="again"]');
    let reached = false;
    for (let k = 0; k < 40 && !reached; k++) {
      await sleep(300);
      if (await p.$('[data-step="next"]')) { await p.click('[data-step="next"]'); continue; }
      if (await p.$('[data-choice]')) {
        /* le premier choix dont le texte a un enregistrement, sinon le premier */
        const i = await p.evaluate(() => { const bs = Array.from(document.querySelectorAll('[data-choice]')); const k = bs.findIndex(b => NL.recordings.has(b.querySelector('b').textContent)); return k < 0 ? 0 : k; });
        await p.click('[data-choice="' + i + '"]');
        continue;
      }
      if (await p.$('[data-say][data-slow]')) { reached = true; break; }
      if (await p.$('[data-act="accept"]')) { await p.click('[data-act="accept"]'); continue; }
      break;
    }
    if (!reached) { problem(3, 'conversation ' + c.id + ': no slow button reached'); return; }
    const text = await p.evaluate(() => document.querySelector('[data-say][data-slow]').dataset.say);
    const recorded = await has(p, text);
    /* Le son d'une réplique d'avant, parti trop tard, ne doit pas s'écrire entre la mesure et le toucher : le bouton lent le juge. */
    await p.evaluate(() => NL.speech.stop());
    const before = await logLength(p);
    await p.click('[data-say][data-slow]');
    const got = await waitSound(p, before, 5000);
    if (got.length !== 1) { problem(3, 'the slow button of « ' + text + ' » made ' + got.length + ' sounds: ' + JSON.stringify(got)); return; }
    const g = got[0];
    if (g.text !== text) problem(3, 'the slow button spoke « ' + g.text + ' », expected « ' + text + ' »');
    if (recorded && !(g.kind === 'rec' && g.rate === '0.62')) problem(3, 'the slow button of the recorded « ' + text + ' »: expected rec: 0.62 and saw ' + g.kind + ':' + (g.rate || ''));
    if (!recorded && g.kind !== 'tts') problem(3, 'the slow button of « ' + text + ' », which the table lacks: expected tts: and saw ' + g.kind + ':');
    if (!recorded) says('no choice offered at the first turn of ' + c.id + ' has a recording in this table: the slow button spoke by the device\'s voice');
    console.log('  slow button: ' + g.kind + ':' + (g.rate ? g.rate + ' ' : '') + JSON.stringify(g.text));
    await p.evaluate(() => { NL.ui.go('vandaag'); });
  }

  /* ---------------------------------------------------------------- ligne 5 : hors ligne */
  async function row5(A, p, ctx) {
    console.log('\nROW 5 offline');
    if (!ctx.counted) { console.log('  skipped: row 1 never saw the count at n of n'); return; }
    await p.evaluate(() => NL.ui.go('doctor'));
    await sleep(300);
    const c = await waitCount(p);
    console.log('  count line: « ' + (c.d ? c.d.countText : '') + ' »');
    if (!c.ok) { countProblem(5, c); return; }
    /* Les haut-parleurs à toucher : sur les écrans de référence et la liste des mots, ceux dont le texte a un enregistrement
       et que cette page n'a pas encore joué (la mémoire de la page répondrait « range » ou « whole » à la place du paquet gardé). */
    const played = new Set((await spoken(p, 0)).map(x => x.text));
    const packOf = ctx.packOf;
    const cand = [];
    for (const r of ['register', 'dehet', 'woorden', 'fouten']) {
      await p.evaluate(r => NL.ui.go(r), r);
      await sleep(350);
      const list = await p.evaluate(() => Array.from(document.querySelectorAll('[data-say]')).filter(e => e.getClientRects().length).map(e => e.dataset.say));
      for (const t of list) if (packOf.has(t) && !played.has(t) && !cand.some(x => x.text === t)) cand.push({ text: t, route: r, pack: packOf.get(t) });
    }
    /* trois textes, de paquets différents autant que possible */
    const chosen = [];
    new Set(cand.map(x => x.pack)).forEach(pk => { if (chosen.length < 3) chosen.push(cand.find(x => x.pack === pk)); });
    cand.forEach(x => { if (chosen.length < 3 && chosen.indexOf(x) < 0) chosen.push(x); });
    if (!chosen.length) says('no speaker on the screens visited has a recording in this table: nothing is tapped offline');
    const errBefore = A.errors.length;
    await A.offline(true);
    try {
      for (const x of chosen) {
        await p.evaluate(r => NL.ui.go(r), x.route);
        await sleep(350);
        const marked = await p.evaluate(t => {
          const e = Array.from(document.querySelectorAll('[data-say]')).find(b => b.dataset.say === t && b.getClientRects().length);
          if (!e) return false;
          e.setAttribute('data-pass-tap', '1'); e.scrollIntoView({ block: 'center' }); return true;
        }, x.text);
        if (!marked) { problem(5, 'the speaker of « ' + x.text + ' » is gone from ' + x.route); continue; }
        const before = await logLength(p);
        await p.click('[data-pass-tap="1"]', { timeout: 3000 });
        const got = await waitSound(p, before, 5000);
        const last = await p.evaluate(() => NL.recordings.last());
        if (got.length !== 1 || got[0].kind !== 'rec' || got[0].text !== x.text) problem(5, 'offline, « ' + x.text + ' » (' + x.route + ', pack ' + x.pack + '): expected rec: and saw ' + JSON.stringify(got));
        else if (!last || last.source !== 'stored') problem(5, 'offline, « ' + x.text + ' » played from source « ' + (last && last.source) + ' », expected stored');
        else console.log('  offline ' + x.route + ' pack ' + x.pack + ': rec:' + got[0].rate + ' ' + JSON.stringify(x.text) + ' (source stored, ' + last.ms + ' ms)');
      }
    } finally { await A.offline(false); }
    const noise = A.errors.splice(errBefore);
    if (noise.length) says(noise.length + ' console message(s) while offline, the first: ' + noise[0].slice(0, 160));
  }

  /* ---------------------------------------------------------------- ligne 6 : fermer, rouvrir */
  async function row6(A, p, ctx) {
    console.log('\nROW 6 close the page, open it again');
    if (!ctx.counted) { console.log('  skipped: row 1 never saw the count at n of n'); return p; }
    const total = ctx.total;
    await p.close();
    const q = await A.fresh();
    A.page = q;
    await q.evaluate(() => NL.ui.go('doctor'));
    await sleep(300);
    const first = await doctor(q);
    console.log('  first reading: « ' + (first ? first.countText : '') + ' »');
    const c = await waitCount(q);
    console.log('  count line: « ' + (c.d ? c.d.countText : '') + ' »');
    if (!c.ok) { countProblem(6, c); return q; }
    if (c.d.total !== total) problem(6, 'the count says ' + c.d.n + ' of ' + c.d.total + ', the table of audio/index.json holds ' + total);
    const fetched = await q.evaluate(() => performance.getEntriesByType('resource').filter(e => /\.pack$/.test(e.name)).length);
    says('the new page fetched ' + fetched + ' pack(s) from the network since it opened; storage kept by the browser: ' + c.d.kept);
    await shot(q, 'phone-row6');
    return q;
  }

  (async () => {
    const wanted = (process.env.LEARNER_PASS_ROWS || ALL_ROWS.join(',')).split(',').map(Number);
    if (wanted.some(n => ALL_ROWS.indexOf(n) < 0)) { console.error('LEARNER_PASS_ROWS: rows are 1, 2, 3, 5 and 6'); process.exit(2); }
    const A = await open();
    let p = A.page;
    p.setDefaultTimeout(6000);
    const seen = watch(p);
    await p.evaluate(() => NL.ui.go('doctor'));
    await sleep(500);
    const d0 = await doctor(p);
    if (!d0) {
      problems.push('row 1: the doctor has no recordings block (data-doc="recordings"): the page was built without the flag, so no row is played');
      await A.close();
      verdict(problems, '');
      return;
    }
    /* La table, lue par la page même : ses paquets et ses textes. */
    const table = await p.evaluate(() => fetch('audio/index.json', { cache: 'no-store', signal: AbortSignal.timeout(15000) }).then(r => r.json()).then(ix => ix.packs.map(k => ({ pack: k.file.split('.')[0], texts: k.recordings.map(r => r[0]) }))).catch(() => null));
    if (!table) {
      problems.push('row 1: the page cannot read audio/index.json: no row is played');
      await A.close();
      verdict(problems, '');
      return;
    }
    const packOf = new Map(), all = new Set();
    table.forEach(k => k.texts.forEach(t => { packOf.set(t, k.pack); all.add(t); }));
    /* Le N du docteur : la somme des longueurs des paquets, comme NL.packs.count(). */
    const total = table.reduce((n, k) => n + k.texts.length, 0);
    console.log('TABLE ' + total + ' recordings in ' + table.length + ' packs (' + table.map(k => k.pack + ' ' + k.texts.length).join(', ') + ')');
    const ctx = { table: all, packOf, total, counted: true, conversation: null };
    /* Une tranche sans la ligne 1 attend d'abord le compte : un texte dont le paquet n'est pas encore gardé se lit par une plage,
       et la voix de l'appareil le reprend si aucun son n'a démarré au bout de WAIT_MS. */
    if (wanted.indexOf(1) < 0) { const c0 = await waitCount(p); ctx.counted = c0.ok; if (!c0.ok) countProblem(1, c0); }
    const run = { 1: () => row1(A, p, seen, ctx), 2: () => row2(A, p, ctx), 3: () => row3(A, p, ctx), 5: () => row5(A, p, ctx), 6: async () => { p = await row6(A, p, ctx); } };
    for (const n of ALL_ROWS) if (wanted.indexOf(n) >= 0) await run[n]();
    A.errors.forEach(e => problems.push('console ' + e));
    await A.close();
    verdict(problems, 'THE PHONE ROWS PLAY THROUGH');
  })().catch(e => { console.error(e); process.exit(1); });
  ```
  Then play it, on the run's table, from the root (`sh build.sh` first if `src/` or `audio/` changed since Step 1): `LEARNER_PASS_CHANNEL=msedge timeout 600 node tools/learner-pass/phone.js > <WS>/tmp/t9-phone.txt; echo "exit=$?"`. It prints `exit=0` (26 to 32 s when written), and the file holds these lines; `<…>` is a figure the run's table or the machine decides, and a line marked `(*)` may differ in its numbers from run to run:
  ```
  TABLE <N> recordings in 5 packs (overleven <n>, ikengij <n>, tijd <n>, scenarios <n>, rest <n>)
  ROW 1 the doctor's four buttons
    count line: « Recordings on this device: <N> of <N> »
    rec-stored: rec:1 "Goeiemorgen, alles goed met u?" | last line: Last sound: kept on this device, started after <ms> ms
    rec-range: rec:1 "Goeiemorgen, alles goed met u?" | last line: Last sound: a range from the network, started after <ms> ms
    measured: rec-range played source « range »: the host answered the Range request bytes=<a>-<b> with 206 and Content-Range bytes <a>-<b>/<size>
    rec-device: tts:"Goeiemorgen, alles goed met u?" | last line: Last sound: the device’s voice, started after <ms> ms
    rec-late: tts:"Goeiemorgen, alles goed met u?" about <1500 to 1600> ms after the tap | last line: Last sound: the device’s voice, started after <ms> ms
  ROW 2 a session, a conversation and its Luisteren clip
    session: <cards> cards, <sounds> sounds, <r> by recording, <d> by the device's voice (*)
    measured: conversation <id> is the first of the <C> whose lines are all recorded (<k> of <C> are)
    conversation <id>: <k> sounds, <k> by recording, 0 by the device's voice
    measured: the clips of <id> speak <k> text(s); the conversation's lines of the other person are <k>; letter for letter the same: true
    Luisteren: <k> sounds, <k> by recording, 0 by the device's voice; first clip « <text> »
  ROW 3 the slow button
    slow button: rec:0.62 "<text>"
  ROW 5 offline
    count line: « Recordings on this device: <N> of <N> »
    offline <screen> pack <pack>: rec:1 "<text>" (source stored, <ms> ms)      (up to three such lines)
  ROW 6 close the page, open it again
    count line: « Recordings on this device: <N> of <N> »
    measured: the new page fetched 0 pack(s) from the network since it opened; storage kept by the browser: <yes, no or unknown>
  THE PHONE ROWS PLAY THROUGH
  ```
  When written `<N>` was 511, the conversation `s-buur` (4 sounds, all by recording) and `<d>` was 0 in each of the five runs; a session's `d` above 0 is not a fault by itself: the pass judges each text against the table. It prints no `PROBLEM:` line. One that expected `rec:` and saw `tts:` is a late start or a fault, told apart by the README's last bullet of « Reading a fault » (Step 8(e)): play that row alone, twice: `LEARNER_PASS_ROWS=<row> LEARNER_PASS_CHANNEL=msedge timeout 600 node tools/learner-pass/phone.js > <WS>/tmp/t9-phone-row<row>.txt; echo "exit=$?"`, the second into `<WS>/tmp/t9-phone-row<row>-again.txt`; the same line in both (the same button's, the same words) is a fault: the task stops and the implementer reports the lines (in row 1 a late start of `rec-stored` or `rec-range` prints, for that button, `… the recording started at rate null, expected 1` and `… the last line names source « device » …` beside it: the three are one late start); a replay that ends in a stack trace and no verdict is no run, and is played again; otherwise the line is written in the task's log entry with the two results, and the step goes on. A slice plays only its rows, and one that leaves out row 1 first waits for the doctor's count, so that a recorded text is read from the kept pack. Play one slice, once: `LEARNER_PASS_ROWS=3 LEARNER_PASS_CHANNEL=msedge timeout 600 node tools/learner-pass/phone.js > <WS>/tmp/t9-phone3.txt; echo "exit=$?"` prints `exit=0`, and the file holds the table line, its row and `THE PHONE ROWS PLAY THROUGH` (14 runs in a row, 3 to 6 s each: 13 statuses 0 and one 1, `expected rec: 0.62 and saw tts:`, a sound that started after the page's own 1.2 s wait: see « Late starts »); `2` takes about 19 s, `5` 9 s, `6` 3 s and `1,3` 7 s, each ending the same way (on the performance threads, beside other work of this writing).

- [ ] **Step 6: `phone.js`'s pins.** In `test/tools/learner-pass.js`, right after the last line of Step 4's pin (the line that begins `'corners.js must read the last sound as a`), add
  ```js
    const phone = fs.readFileSync(path.join(ROOT, 'tools', 'learner-pass', 'phone.js'), 'utf8');
    ok(/fetch\('audio\/index\.json'/.test(phone) && /NL\.recordings\.has\(/.test(phone) && /data-doc="recordings"|data-doc="' \+ s \+ '"/.test(phone) && /LEARNER_PASS_ROWS/.test(phone),
      'phone.js must take its table from the page it plays (audio/index.json, NL.recordings.has), find the doctor\'s block by its data-doc attribute, and offer LEARNER_PASS_ROWS');
    ok(!/['"]s-[a-z]+['"]|Goeiemorgen|\b(511|183|157|25)\b/.test(phone),
      'phone.js must name no conversation and no sentence, and pin no count of recordings: it chooses them from the table at run time');
    ok(/not known yet|form === 'count'/.test(phone) && /CAP_MS/.test(phone) && /form === 'nostore'/.test(phone),
      'phone.js must wait for the first line to read « n of N » (the unknown form keeps waiting up to a cap), and report a browser that keeps no recordings');
    ok(/if \(wanted\.indexOf\(1\) < 0\) \{ const c0 = await waitCount\(p\);/.test(phone),
      'phone.js: a slice of rows that leaves out row 1 must first wait for the doctor\'s count, as the full run does through row 1');
    const loops = phone.split('\n').map((l, i, a) => (/\bfor \(;;\)|\bwhile \(/.test(l) ? a.slice(i, i + 6).join('\n') : null)).filter(Boolean);
    ok(/fetch\('audio\/index\.json', \{ cache: 'no-store', signal: AbortSignal\.timeout\(\d+\) \}\)/.test(phone) && loops.length > 0 && loops.every(b => /Date\.now\(\) - t0/.test(b)),
      'phone.js: no wait is without a limit: its own fetch of audio/index.json has a signal that times out, and every loop that polls compares the clock');
    ok(/rows are 1, 2, 3, 5 and 6/.test(phone) && /process\.exit\(2\)/.test(phone) && /wanted\.indexOf\(n\) >= 0/.test(phone) && /const problem = \(row, m\) => problems\.push\('row ' \+ row \+ ': ' \+ m\)/.test(phone)
      && /verdict\(problems, 'THE PHONE ROWS PLAY THROUGH'\)/.test(phone) && /the doctor has no recordings block \(data-doc="recordings"\)/.test(phone) && /console\.error\(e\); process\.exit\(1\)/.test(phone),
      'phone.js: LEARNER_PASS_ROWS filters the rows and refuses another value with exit 2, a fault is a « row <n>: » problem, a page without the block and a crash exit 1, and the last line is THE PHONE ROWS PLAY THROUGH');
    ok(/table\.reduce\(\(n, k\) => n \+ k\.texts\.length, 0\)/.test(phone) && /const total = ctx\.total;/.test(phone) && /c\.d\.total !== total/.test(phone),
      'phone.js: row 6 compares the doctor\'s N with the sum of the packs\' lengths, as NL.packs.count() adds them');
    ok(/let at = await logLength\(p\);\s*await p\.click\('\[data-act="begrijpen"\]'\);\s*for \(let i = 0; i < clips\.length; i\+\+\) \{\s*const own = await waitSound\(p, at, 3000\);/.test(phone) && /no sound within 3 s of its being shown/.test(phone)
      && /at = await logLength\(p\);\s*await p\.click\('\[data-act="next"\]'\);/.test(phone),
      'phone.js: Luisteren waits, 3 s at most, for the line of each clip\'s own sound before it answers and before it shows the next clip');
    ok(/while \(c\.them\.some\(t => !cs\.some\(x => x\.text === t\)\) && Date\.now\(\) - t0 < 3000\)/.test(phone),
      'phone.js: after a conversation it waits, 3 s at most, for the lines of the other person that have not sounded yet');
    ok(/NL\.speech\.stop\(\)\);\s*const before = await logLength\(p\);\s*await p\.click\('\[data-say\]\[data-slow\]'\);/.test(phone),
      'phone.js: the slow button\'s sound is judged from a log that no earlier sound can still write to (NL.speech.stop() first)');
    ok(/NL\.speech\.stop\(\)\);\s*const f2 = await logLength\(p\);\s*await p\.click\('\[data-scn="' \+ c\.id \+ '"\]'\);/.test(phone),
      'phone.js: row 2 reads the log\'s length before the tap that starts the conversation, the page\'s speech stopped first, so that no line of the conversation sounds before its baseline');
    ok(/NL\.speech\.stop\(\)\);\s*const f3 = await logLength\(p\);\s*await p\.evaluate\(\(\) => NL\.ui\.go\('luisteren'\)\);/.test(phone),
      'phone.js: Luisteren reads the log\'s length before its clips, the page\'s speech stopped first, so that no late line of the conversation is counted among the clips\' sounds');
  ```
  `LP` prints `exit=0` and `<the count of Step 1 plus 31> checks, LEARNER PASS TOOLS OK` (`85`; 2 s). The red of the last five pins is seen in Step 7 (M31 to M34 and M36; M35 is the pin of Step 2).

- [ ] **Step 7: Each pin fails its mutation.** Not a code step. For each line below, copy the file aside (`cp <file> <WS>/tmp/<name>.good`), make the one change, run `node test/tools/learner-pass.js .`, see that the first `FAIL:` line begins with the words given, and put the file back. A line with two numbers (`M11, M12`) holds two changes, in the order written, each its own row. M1 to M19 and M35 change `tools/learner-pass/common.js`, M20 and M21 `tools/learner-pass/corners.js`, M22 to M34 and M36 `tools/learner-pass/phone.js`.
  - M1: in `serve()`, `if (m && (m[1] || m[2])) {` becomes `if (false) {`: `a pack with bytes=10-19: 206, Content-Range bytes 10-19/…`.
  - M2: `'content-range': 'bytes ' + from` becomes `'x-range': 'bytes ' + from`: the same line.
  - M3: `'content-range': 'bytes */' + b.length` becomes `'x-range': 'bytes */' + b.length`: `a range past the end: 416 with Content-Range bytes */…`.
  - M4: `Math.max(0, b.length - +m[2])` becomes `0`: `bytes=-7 is the last seven bytes: …`.
  - M5: in the line that begins `r.writeHead(200,`, `'accept-ranges': 'bytes', ` is deleted: `a pack without Range: 200, application/octet-stream, Accept-Ranges bytes, …`.
  - M6: in the stub, the statement `if (!silent && typeof u.onstart === 'function') u.onstart({});` is deleted (the rest of its line stays): `the stub fires the utterance's start before its end: ["end","silent end","end without start"]`.
  - M7: the `0` of the start's `setTimeout` (`u.onstart({}); }, 0);`) becomes `60`: `the stub fires the utterance's start before its end: ["end","silent end","end without start","start"]`.
  - M8: the `30` of the end's `setTimeout` becomes `300`: `the stub fires the utterance's start before its end: ["start"]`.
  - M9: `if (silent) window.__primes++; else window.__log.push('tts:' + u.text);` becomes `window.__log.push('tts:' + u.text);`: `the speech stub notes each spoken text and not the priming utterance:`.
  - M10: `'rec: ' + (window.__el ? window.__el.playbackRate : '?') + ' '` becomes `'rec: 1 '`: `a recording is logged as « rec: <rate> <text> » with the element's rate …`.
  - M11, M12: `window.__el = this;` becomes `if (!window.__el) window.__el = this;` (M11), and `if (l && l.source !== 'device')` becomes `if (l)` (M12): the same line.
  - M13: `window.__recHooked || ` is deleted: `at DOMContentLoaded the script listens to NL.recordings, once: 2 listener(s)`.
  - M14: `fresh: load, ` is deleted from the object `open()` returns: `open() gives the offline switch and a way to open another page of the same context`.
  - M15: `context.setOffline(!!on)` becomes `context.setOffline(on)`: `offline(on) switches the context offline and back, and takes any truthy value for on: [true,false,1]`.
  - M16, M17: the line `page.on('console', …)` and the line `page.on('pageerror', …)` of `load` are each deleted: `the console errors of the page fresh() opens go to errors: …`.
  - M18: the line `await page.waitForFunction(() => window.NL && NL.ui && NL.ui.route && document.querySelector('#app > *'));` of `load` is deleted: `fresh() opens a second page in the same context, takes it to the address and waits for NL: …`.
  - M19: the statement `if (remote) await skipAccount(page, errors);` is deleted from `load` (its line stays): `a page with sync on opens on the account screen: …`.
  - M20, M21: `lastSpoken(n0)` becomes `lastSpoken(0)` in both of its uses (M20; one use is not enough, the pin reads the other), and `if (Date.now() - t0 > 3000) return '';` becomes `> 0` (M21): `corners.js must read the last sound as a « rec: » or a « tts: » line, …`.
  - M22: `LEARNER_PASS_ROWS` becomes `LEARNER_ROWS` (every place): `phone.js must take its table from the page it plays …`.
  - M23: the line `// 511` is added as the last line of `phone.js`: `phone.js must name no conversation and no sentence, and pin no count of recordings: …`.
  - M24: `CAP_MS` becomes `LIMIT` (every place): `phone.js must wait for the first line to read « n of N » …`.
  - M25: the line `if (wanted.indexOf(1) < 0) { … }` of `main` is deleted: `phone.js: a slice of rows that leaves out row 1 must first wait for the doctor's count, …`.
  - M26, M27: `, signal: AbortSignal.timeout(15000)` is deleted (M26), and `if (Date.now() - t0 > 3000) return d;` of `settled` is deleted (M27): `phone.js: no wait is without a limit: …`.
  - M28: `process.exit(2)` becomes `process.exit(1)`: `phone.js: LEARNER_PASS_ROWS filters the rows and refuses another value with exit 2, …`.
  - M29, M30: row 6's `const total = ctx.total;` becomes `const total = ctx.table.size;` (M29), and `main`'s `const total = table.reduce((n, k) => n + k.texts.length, 0);` becomes `const total = all.size;` (M30): `phone.js: row 6 compares the doctor's N with the sum of the packs' lengths, …`.
  - M31: the line `const own = await waitSound(p, at, 3000);` is deleted: `phone.js: Luisteren waits, 3 s at most, for the line of each clip's own sound …`.
  - M32: in the `while (c.them.some(` line, `Date.now() - t0 < 3000` becomes `Date.now() - t0 < 0`: `phone.js: after a conversation it waits, 3 s at most, …`.
  - M33: the line `await p.evaluate(() => NL.speech.stop());` that stands in row 3, before `const before = await logLength(p);`, is deleted: `phone.js: the slow button's sound is judged from a log that no earlier sound can still write to …`.
  - M34: in row 2, the line `const f2 = await logLength(p);` is moved to stand after the line `await p.click('[data-scn="' + c.id + '"]');` (the code before this fix); deleting row 2's `await p.evaluate(() => NL.speech.stop());` alone is killed with the same words: `phone.js: row 2 reads the log's length before the tap that starts the conversation, …`.

  - M35: in `load`, ` && document.querySelector('#app > *')` is deleted from the condition of the wait (the wait then holds for `NL.ui.route` alone): `open() and fresh() wait for the first screen, the element #app having a child, and not only for NL.ui.route: [null,null]`.
  - M36: in row 2, the line `await p.evaluate(() => NL.speech.stop());` that stands before `const f3 = await logLength(p);` is deleted (moving it after that line is killed with the same words): `phone.js: Luisteren reads the log's length before its clips, the page's speech stopped first, …`.

  Thirty-six rows in all, each killed. M5, M6, M19 and M23 print the same words whichever place they are given: the places named are the smallest change. The mutation `'.pack': 'application/octet-stream'` taken out of `TYPES` is not one: `serve()`'s default for an unknown extension is the same type, so no test can fail on it (it is there to be explicit).

- [ ] **Step 8: README.** In `tools/learner-pass/README.md` (each anchor below occurs once; the blocks follow the rule before Step 1): (a) the intro's sentence `synthesis is silent; each line it would speak is logged.` is replaced by
  ```md
  synthesis is silent: each text the device's voice would speak is logged as `tts:<text>` (its start fires at once, then its end), and each recording that starts is logged as
  `rec: <playback rate> <text>`. The silent utterance of a page's first tap (the priming of the player) is logged nowhere: `window.__primes` counts it. A text that has a
  recording gives a `rec:` line and no `tts:` line.
  ```
  (b) after the table's row `rules.js` and before its row `release.js`, one row:
  ```md
  | `node tools/learner-pass/phone.js` | rows 1, 2, 3, 5 and 6 of the phone check (D89), in the browser: the doctor's four test buttons; a session, the first conversation whose lines are all recorded and its Luisteren clips; the slow button (`rec: 0.62`); the doctor's count at `n of n`, then offline and three speakers; a new page in the same browser context, where the count is still there. Every sentence is chosen from `audio/index.json` at run time: a text in the table is a `rec:` line, any other a `tts:` line. A host's answer to a byte range (206, or 200 with the whole pack) is printed as a measured line, never a fault. `LEARNER_PASS_ROWS=1,5` plays only those rows | `THE PHONE ROWS PLAY THROUGH` |
  ```
  (c) the times line, the one that begins `days.js` takes, is replaced by
  ```md
  `days.js` takes about a minute and a half, `corners.js` under four minutes (it plays every conversation once per choice position), `rules.js` a little over half a minute, `sweep.js` a little over six minutes, `phone.js` about half a minute. Screenshots of
  ```
  (d) in « A page already online », the first line begins with the words, backticks included, `` `LEARNER_PASS_URL=https://… node tools/learner-pass/release.js . <backup.json>` ``; only those words are replaced (the rest of the line stays), by
  ```md
  `LEARNER_PASS_URL=https://… node tools/learner-pass/phone.js` (or `release.js . <backup.json>`)
  ```
  (e) in « Reading a fault », the bullet that ends `it falls under the fixed nav.` ends with a semicolon in place of the full stop, and two bullets follow it:
  ```md
  - a line `rec: <rate> <text>` in `window.__log` is a recording that started (rate `0.62` is the slow button), a line `tts:<text>` is the device's voice, and a text of `audio/index.json` that gives `tts:` fell back to the device's voice;
  - a `PROBLEM:` line that expected `rec:` and saw `tts:` is true, since the learner would have heard the device's voice, and is not always a fault of the build: the page hands a text to the device's voice when its recording has not started within its own wait of 1.2 s, and a headless browser sometimes starts a sound later than that (seen on the maintainer's desktop, with a full suite running beside it and without one). Play the row again alone, twice (`LEARNER_PASS_ROWS=<row>`): the same line in both runs is a fault; a run without it shows a late start, no fault.
  ```

- [ ] **Step 9: The suite that reads these files.** (a) `grep -nE "\.setTimeout\s*=[^=]|\.getElementById\s*=[^=]|runIn(New|This)?Context|JSON\.parse\(JSON\.stringify\(NL\.content|lang\.apply\((true|false)\)|target:\s*\{\s*closest|createClient\s*(:|\([^)]*\)\s*\{)|\.due\s*=\s*[0-9]{10,}|\.replace\(/<\[\^>\]\*>/g" test/tools/learner-pass.js` prints nothing (what `test/smoke.js` asks of this file, G35; it is the suite's, C32: do not run it). (b) this task changes no source of the page: `git status --short` lists no file under `src/` and none of `styles.css`, `sw.js`, `build.sh`, and Step 10 adds neither `index.html` nor `artifact.html`.

- [ ] **Step 10: Commit.** `git add tools/learner-pass/common.js tools/learner-pass/phone.js tools/learner-pass/corners.js tools/learner-pass/README.md test/tools/learner-pass.js`, then check `git status --short` lists nothing else (no `shots/`, no `.cache`, no `node_modules`), then `git commit` with the message `feat(learner-pass): phone.js plays rows 1, 2, 3, 5 and 6 of the phone check in the browser; the pass logs rec: lines, answers byte ranges, switches offline and fires the speech stub's start, and corners.js reads rec: or tts: (#206)`.

Done when: `node test/tools/learner-pass.js .` ends `<the count of Step 1 plus 31> checks, LEARNER PASS TOOLS OK`; `phone.js` on the built folder ends `THE PHONE ROWS PLAY THROUGH` with exit 0 and no `PROBLEM:` line, or Step 5's late start (its row played alone twice without it) is in the task's log entry; `days.js`, `corners.js` and `rules.js` end with their lines (Step 4); and the commit writes exactly `tools/learner-pass/common.js`, `tools/learner-pass/corners.js`, `tools/learner-pass/phone.js`, `tools/learner-pass/README.md` and `test/tools/learner-pass.js`.

### Task 10: The docs

Class: mechanical
Ticket: #206
Promises: none.

Why: D85, D90, D95 and the header's « Set-up decisions » (the suite's length). Tasks 1 to 9 built the recordings tool, the player, the store, the doctor's block, the build's flag and the learner pass's `phone.js`; the three docs that say how the repository works must say it too. `CLAUDE.md` gains the tool, the files only it writes, the two new modules, `vlaams-audio` and `vlaams-v3`, and what the build now does; `TESTING.md` gains the five new suites, what no test sees, and the doubles of `test/lib/browser.js`; `tools/audio/README.md` is new. It closes a pointer: the section of `ATTRIBUTION.md` that task 4 committed ends by pointing to `tools/audio/README.md`, which did not exist until this task. It leaves: nothing a later task reads; plan 6b's docs add only what 6b makes true.

Files:
- Create: `tools/audio/README.md`.
- Modify: `CLAUDE.md` (four edits: three in Step 3, one pair of blocks each, and a fourth in Step 5 only if a measured run moves the suite's length), `TESTING.md` (six edits in Step 4, seven pairs of blocks: its edit 4 holds two), and, only where Step 5 rewrites CLAUDE.md's sentence on the suite's length, `test/hooks.js` (one regex).
- Not this task's, and not touched: `ATTRIBUTION.md` (the voice's credit went in with the first recordings, task 4); `src/`, `build.sh`, `index.html`, `artifact.html` (nothing is rebuilt).
- Read by suites, named: `test/hooks.js` reads `CLAUDE.md` for one sentence (Step 5) and `test/recordings.js` reads `ATTRIBUTION.md` (not changed). No suite reads `TESTING.md` or `tools/audio/README.md`; `test/tools/check-files.js` reads none of the three files; `test/smoke.js` reads none of them and is not run.

Interfaces:
- Consumes: the texts of tasks 1 to 9 and what they built (the tool's three commands and their printed lines, the five new suites, the three doubles of `test/lib/browser.js`, `NL.recordings` and `NL.packs`, `sw.js`, the build, `phone.js`), the section of `ATTRIBUTION.md` task 4 commits, and, from the run's ledger, the notes `suite length task <N>: <s> s, alone`.
- Produces: the three files above. A doc gives an interface only where the file already lists modules or interfaces, says what the code does and no more where it speaks of a call (C36: a recording is found by the exact text `say` receives; C37: an empty `say` does nothing, and `last()`'s delay is null until the sound has started; C39: the player has `listen()` and `opts.range`; C41: the doctor's first line has three forms, and its block is absent without the flag), and gives a measured time only as the brief it comes from gave it, with where it was measured.

Notes:
- **`tools/learner-pass/README.md` is task 9's, and this task leaves it alone:** task 9's Step 8 edits it (its intro, the table row for `phone.js`, its time, the line on a page already online, and two bullets of « Reading a fault »: what the `rec:` and `tts:` lines are, and how a line that expected `rec:` and saw `tts:` is judged). No test reads that file. `TESTING.md` gives `phone.js` its sentence (Step 4, edit 6) and carries no time and no count of task 9's: only the rows it plays, the 206 and 416 of its server, the `tts:` and `rec:` lines, `offline(on)` and `fresh()`, and that its pins name no conversation, phrase or count.
- **Docs only.** No `src/` file, no build, no new suite. `TESTING.md` is French and `CLAUDE.md` and `tools/audio/README.md` English, as the files are; « item », never « élément », in all three. The repository is public: no path of a user's profile (the voice's folder is « a folder that already holds them », passed with `--from`).
- **What is true is what tasks 1 to 9 built**, read in their texts and on the proof copy. `TESTING.md` credits `test/lib/browser.js` with the doubles of tasks 5 (the player's `fetch`, `Blob`, `URL`, `Audio`) and 6 (Cache Storage, `navigator.storage`, `crypto.subtle`, the worker) and credits task 7 with none. A recording's decoded duration is not checked against a figure anywhere: only that it is above zero.
- **The README's usage lines are the files' own**, letter for letter (`make.js`, `fetch.js`, `one.js`); its times are the briefs' of tasks 3 and 4, each with where it was measured. It says nothing about licences: it points to the section of `ATTRIBUTION.md`.
- **The suite's length (Step 5).** `test/hooks.js` pins exactly one sentence of `CLAUDE.md`, word for word: `The suite takes about a hundred and ten minutes on the maintainer's desktop (it once took about two hours twenty) and about ninety on CI.` (its line `ok(/The suite takes about …/.test(claudeMd), …)`, after `const claudeMd = …`). It also holds `LONGEST_SUITE_MIN = 141`, which the kit's documents repeat (`run-controller.md`, `task-controller.md`, `verifier.md`) and keep ten minutes under their waits (`run-controller.md`, `one-session.md`), and CI's `timeout-minutes: 160`. The step rewrites the sentence only on a measured move of the notes marked `alone`; it never raises the longest suite itself (a ruling). This is call C45: a move is the last note marked `alone` outside 99 to 121 minutes; the sentence then takes that measure rounded to five minutes, in words, and the pin of `test/hooks.js` follows it in the same commit; a largest note marked `alone` above 8,460 s is a ruling and not this task's, and the task returns `needs ruling`. On the replay every note reads `beside …`, so the sentence stays: that is a path the step states.
- **Not proved here.** That the README's commands run on the run's desktop (the tool's own tasks proved them); that the notes of the ledger exist in the form Step 5 reads (the replay plays the path where none is marked `alone`; the other two paths, a move and a largest note above 8,460 s, were played on ledgers written for the proof, the second through Steps 6 and 7 to its commit); that the sentences of `TESTING.md` on `phone.js` hold against the final `phone.js` (they name only its rows, its 206 and 416, its `tts:` and `rec:` lines, `offline(on)` and `fresh()`).
- **The proof.** Copy `$T/proofs/fix-10-r3-a`: the base `c25b166`, the nine patches `task-1.patch` to `task-9.patch` as they stood before the plan's self-review (sha256 `7741020a…`, `a4227d7b…`, `390bec28…`, `6434a71b…`, `4773db64…`, `6737c22e…`, `e0b49ba9…`, `6c59d124…`, `f1ea4d0a…`) with `git am -3`, `sh build.sh`, a commit of the two rebuilt pages (scaffolding), then this commit. Steps 1 to 4 were applied by a script that reads this text's blocks and nothing else (three pairs in Step 3, seven in Step 4), after the check had been run on a copy of the scaffolding commit: the red (`19 FAIL(S)`, first line the one of Step 1, `ATTRIBUTION.md points to tools/audio/README.md false`), the green (`0 FAIL(S)`, `… true`), the README's size (11,371 B) and sha256 (`ac052fa7…`) and the three usage lines (each found once in the README, letter for letter as the file prints it) are what it printed. Step 5 was played on ledgers written for the proof, on copies of that one: no note `alone` (`A` is 0, the replay's case: nothing edited); two notes `alone`, the last 2,640 s, with a `beside` note among them (`A` is 2, `forty-five`: with `CLAUDE.md` and `test/hooks.js` edited `node test/hooks.js .` ends `ALL CHECKS PASSED`, and with only `CLAUDE.md` edited it fails on `CLAUDE.md donne la durée mesurée de la suite`); a note `alone` at 9,000 s (`A` is 1, nothing edited, which is the commit of the copy). The commit holds `CLAUDE.md`, `TESTING.md` and `tools/audio/README.md`, `git status --short` prints nothing after it, and the patch applied by `git am -3` on a second copy gives the three files byte for byte as the first holds them. `node test/hooks.js .` (47 s, on the performance threads, with other work beside it) ended `ALL CHECKS PASSED` and `node test/tools/check-files.js .` ended with exit status 0, both on the copy after the edits.

- [ ] **Step 1: The check, red.** Write `<WS>/tmp/t10-check.sh` with the Write tool, with this text (it is scratch: never committed):
  ```sh
  # What the docs of task 10 must say, and the pointer that must not dangle.
  f=0
  need() { if ! grep -qF -- "$2" "$1"; then echo "FAIL: $1 lacks: $2"; f=$((f + 1)); fi; }
  need CLAUDE.md 'is built with `recordings:true` in its `NL_CONFIG`'
  need CLAUDE.md '`artifact.html` has no `NL_CONFIG`'
  need CLAUDE.md 'leaves both pages as they were'
  need CLAUDE.md 'node tools/audio/make.js'
  need CLAUDE.md '`src/core/recordings.js`'
  need CLAUDE.md '`src/core/packs.js`'
  need CLAUDE.md '`vlaams-audio`'
  need CLAUDE.md '`vlaams-v3`'
  need CLAUDE.md "Piper's own file"
  need TESTING.md '| `spoken.js` |'
  need TESTING.md '| `recordings.js` |'
  need TESTING.md '| `player.js` |'
  need TESTING.md '| `store.js` |'
  need TESTING.md '| `tools/audio.js` |'
  need TESTING.md "Cinq choses ne se vérifient qu'en vrai"
  need TESTING.md 'opts.recordings.store'
  need TESTING.md '`phone.js` joue'
  if [ ! -f tools/audio/README.md ]; then echo "FAIL: tools/audio/README.md is missing"; f=$((f + 1)); fi
  node -e 'const fs=require("fs");const m=/tools\/audio\/[A-Za-z]+\.md/.exec(fs.readFileSync("ATTRIBUTION.md","utf8"));console.log("ATTRIBUTION.md points to",m&&m[0],m&&fs.existsSync(m[0]));process.exitCode=m&&fs.existsSync(m[0])?0:1' || { echo "FAIL: the file ATTRIBUTION.md points to does not exist"; f=$((f + 1)); }
  for x in CLAUDE.md TESTING.md tools/audio/README.md; do
    if [ -f "$x" ] && grep -q "$(printf '\r')" "$x"; then echo "FAIL: $x holds a carriage return"; f=$((f + 1)); fi
    if [ -f "$x" ] && grep -q "élément" "$x"; then echo "FAIL: $x says « élément » (#187: « item »)"; f=$((f + 1)); fi
  done
  echo "$f FAIL(S)"
  ```
  Run `sh <WS>/tmp/t10-check.sh` from the repository's root. It prints `FAIL:` lines and ends `19 FAIL(S)`, the first ``FAIL: CLAUDE.md lacks: is built with `recordings:true` in its `NL_CONFIG` ``, the last two `FAIL: tools/audio/README.md is missing` and `FAIL: the file ATTRIBUTION.md points to does not exist`, with `ATTRIBUTION.md points to tools/audio/README.md false` printed between them. That last pair is the dangling pointer of task 4.

- [ ] **Step 2: `tools/audio/README.md`.** Create it with the Write tool, with exactly this text (English; the block is four backticks wide because the file holds fences of three; remove the two spaces of the list's indent from every line, and the fence lines themselves):
  ````markdown
  # The recordings tool

  `tools/audio/` lists every text the course speaks, makes a recording of the ones it is asked to make, trims and
  encodes each, and packs them into `audio/`, which the page plays (`NL.recordings`, `src/core/recordings.js`). One
  synthetic Flemish voice, Piper `nl_BE-nathalie-medium`, run as WebAssembly; the MP3 by the desktop's ffmpeg.

  A session runs it on the maintainer's desktop. CI never runs it and never makes or checks a sound: the three
  suites that read its files (`test/spoken.js`, `test/tools/audio.js` and `test/recordings.js`) need no package, no
  voice, no ffmpeg, no `.cache/` and no network. Its packages belong to this folder alone: nothing of them reaches
  `src/`, `index.html`, `artifact.html` or `dist/`. The voice's credit is in `ATTRIBUTION.md`, in its section « Piper — la voix des
  enregistrements »; this file says nothing more about licences.

  Nobody listens to a recording (D78). It is judged by its bytes: an MPEG frame first and never an `ID3` tag, mono,
  48 kbit/s, and a decoded duration above zero (`ffmpeg -i`). Two makings of one string are never compared: the voice
  does not render the same bytes twice (none of 5, 40 and 5 recordings made again in fresh processes came out
  identical when that was measured), so a test that expected the same bytes would be wrong.

  ## Install

  Once, in this folder, into a new `node_modules` (git-ignored):

  ```sh
  cd tools/audio && npm ci --ignore-scripts
  ```

  `package.json` is private, has no scripts and pins `onnxruntime-web` 1.22.0 and `espeak-ng` 1.0.2 exactly;
  `package-lock.json` is made with `npm install --ignore-scripts --save-exact`. `--ignore-scripts` skips the install
  script of `protobufjs`, which the voice does not need. Both packages run as WebAssembly, on one thread, with no native
  add-on. Each is loaded inside the function that uses it, never at the top of a module, so every other file of the tool
  reads without them.

  ffmpeg must be on the PATH, with `libmp3lame`; it is never vendored. A machine without it is refused in one line
  (`ffmpeg is not on the PATH: install it (it is never vendored) and start a new shell`), and a shell opened before the
  install does not see it. Its first `ffmpeg -version` line goes into `report.json`.

  ## The voice, and `.cache/`

  The voice is two files, `nl_BE-nathalie-medium.onnx` and its `.onnx.json` config, and its card, `MODEL_CARD`. They are
  pinned in `lib/pins.js` (address, date, size, sha256), never committed, and kept in `.cache/voice/` (git-ignored).

  ```
  usage: node tools/audio/fetch.js <repo> [<name>...] [--from <folder>]
  ```

  With no name, or with `voice`, it fetches the three pins; a name is a pin's key (`voice/MODEL_CARD`) or its prefix.
  `--from <folder>` copies the files from a folder that already holds them (found by their base names) instead of
  downloading them. Each file is checked against its sha256 all the same, and a file that does not match is not kept.
  The addresses are on the voice's `main` branch and the sha256 is the pin: a file that changed stops the work with
  `… the source changed, and the pin is to redo in a task`, and re-pinning is a task of its own, never a fix. It prints
  `ok <key> <bytes> bytes, sha256 <12 hex>…` for each file (`(cached)` for one already there), `fail <key>: …` otherwise,
  and sets exit code 1 on a failure.

  Every command below stops with one `refused: …` line, exit code 1, when the packages, a voice file or ffmpeg is
  missing or a file does not match its pin; the line says what to run.

  ## One recording

  ```
  usage: node tools/audio/one.js <repo> <out.mp3> <text>
  ```

  Makes one recording, to try the chain after a change to it, and prints what its bytes say: `ok <out> <n> bytes, spoken
  "<form>"`, the MPEG version, mono, 48 kbit/s and the decoded duration, and the silence kept before encoding and the
  silence decoded. A recording starts `ff f3`, never `49 44` (`ID3`).

  How a text becomes a recording (`lib/voice.js`, `lib/forms.js`): the spoken form is the text with each ` / ` read as
  `, ` and each ` (…)` dropped, and no other rule (a new rule, a respelling or a correction is a design question, never
  a choice made while making recordings); espeak-ng phonemizes it clause by clause; the voice runs at its config's values; the clip is
  peak-normalised and trimmed to 0.05 s of silence at each end (silence is `|x| < 0.01`); then ffmpeg, with exactly
  `-c:a libmp3lame -b:a 48k -ac 1 -map_metadata -1 -id3v2_version 0 -write_xing 0` and no `-ar`, so MPEG 2 layer III,
  22,050 Hz, mono. A phoneme the voice's map lacks is refused (`the voice has no id for the phonemes "…" of "…": nothing
  recorded`), never skipped. The decoded file holds more silence than the clip given to the encoder, because the encoder
  and the decoder add some: only the clip given to the encoder is held to 0.05 s.

  ## Making the recordings

  ```
  usage: node tools/audio/make.js [<repo>] [--packs a,b] [--minutes n] [--first n] [--workers n]
  ```

  `<repo>` defaults to `.`; each value is a positive integer; a flag it does not know prints the usage line, exit code 1.

  - Without `--packs`, every pack is selected. A pack is a unit's id, `scenarios` (the conversations and Luisteren
    clips) or `rest` (the reference pages); a name that is none of them is refused before anything is made. The five
    packs of the first set are `overleven`, `ikengij`, `tijd`, `scenarios` and `rest`: 511 of the course's strings.
  - `--first n` makes only the first `n` owed strings of each selected pack, for a proof. It is cumulative: a second
    `--first 5` adds five more to each pack. A pack so cut is partial, and `report.json` says so.
  - `--minutes n` stops before the next string once `n` minutes are spent; the strings in flight finish. A stopped run
    exits with code 0: read its `stopped:` line, not its exit code.
  - `--workers n` (default 4) is the number of processes, one voice loaded in each, started the first time something is
    owed: a run with nothing owed loads no voice. A process that dies stops the run: `a worker stopped (exit code <n>)`.

  What it prints, and nothing for a pack that is not selected:

  ```
  pack <name>: <S> strings, <O> owed[, first <n> only], <M> made[, <R> resumed], up to date
  pack <name>: <S> strings, <O> owed[, first <n> only], <M> made[, <R> resumed], written <file> (<bytes> bytes, <n> recordings)
  pack <name>: <S> strings, <O> owed[, first <n> only], <M> made[, <R> resumed], not written: <k> still owed
  report: <recorded> recorded, <held> held, <owed> owed, <bytes> bytes; partial: <names, or none>
  stopped: --minutes <n> is spent; run it again to go on
  refused: <line>
  ```

  A pack is written only when everything owed to it, within `--first`, is made. A made MP3 waits in
  `.cache/audio-work/<stamp>.mp3` (valid: an MPEG frame, mono, 48 kbit/s) until its pack is written, and is then
  removed; a stopped or refused run keeps its files, and the next run takes them up (`<R> resumed`). So a long making is
  cut into slices that each end inside the ten minutes a foreground command may take: run
  `node tools/audio/make.js . --packs overleven,ikengij,tijd,scenarios,rest --minutes 7`, then the same line again until
  it prints no `stopped:` line. Run it once more to see five `up to date` lines, the same `report:` line and an
  `audio/index.json` that did not change; `.cache/audio-work/` is then empty.

  Measured on the maintainer's desktop, on its performance threads: the 511 strings of the five packs took 94 s in
  one command with four processes. A making stopped on purpose by `--minutes 1` after 61 s had written four packs and
  four of the 157 recordings of `rest`; the same line again took those four up and wrote the pack in 27 s. 153
  recordings took 213 s and 291 s in two makings beside other work before the session's processes were pinned to the
  performance threads, and 27 s to 33 s after. A session on slower cores may need the slices.

  ## What it redoes

  A recording is kept by its stamp. The voice's fingerprint is the first 16 hex of the sha256 of the onnx's sha256, a
  newline and the config's sha256; a string's stamp is the first 16 hex of the sha256 of
  `JSON.stringify([text, spoken form, corrections, fingerprint])`, with `corrections` empty for now. A recording is up to
  date when its row in `records.tsv` has the stamp that the string's text, spoken form, corrections and the voice give
  now, and its slice of the pack still hashes to the row's sha256.
  So a run makes only the strings whose text, spoken form, corrections or voice changed, keeps the committed bytes of
  every other, and loses only the recording whose bytes were edited by hand. A recording that is not remade keeps its
  place in its pack; new ones follow in the lister's order; a stale one that is not remade is dropped; a pack nothing
  changed is not rewritten; and a `.pack` that the new `index.json` does not name is removed by the tool.

  The strings come from the lister, `lib/spoken.js`, which loads the page as the suites do and fills the default name,
  town and company (Tom, Gent, Novatech): the 118 strings that hold one are recorded with those. The page finds a
  recording by the exact text it hands to `say`, so the lister is the one list the page and the tool share; a new place
  in `src/` that hands text to `say` fails `test/spoken.js` until it is declared there.

  ## The files it writes

  All written through a `.part` name and a rename, in LF (`.gitattributes` keeps them so). Never by hand: remake, do not
  edit.

  - `audio/index.json`, on one line: `{ version: 1, voice, packs: [{ file, unit, bytes, sha256, recordings: [[text,
    offset, length], …] }] }`. The units come first in the course's order, then `scenarios`, then `rest`; `unit` is
    `null` for the last two. A recording is the bytes `[offset, offset + length)` of `audio/<file>`.
  - `audio/<name>.<first 8 hex of its sha256>.pack`: whole MP3s end to end. Binary in `.gitattributes`.
  - `tools/audio/records.tsv`: one row per recording, in the order of the packs: `text pack sha256 bytes state reason
    heard stamp`. Every `state` is `unchecked`, with `reason` and `heard` empty.
  - `tools/audio/spoken-forms.tsv`: `text<TAB>spoken`, one line per string of the whole course whose spoken form differs.
  - `tools/audio/held.tsv`: the header `text<TAB>reason<TAB>date` and no row.
  - `tools/audio/report.json`: `{ version, strings, recorded, held, owed, bytes, states, reasons, partial, versions }`;
    `owed` counts the strings with no up-to-date recording, `partial` the written packs that hold fewer than all their
    strings, and `versions` holds `node`, the two packages, ffmpeg's first line and the voice's fingerprint. It differs
    from machine to machine by `versions.node`, so `test/recordings.js` reads its keys and never the file whole.

  It also reads `.cache/voice/`, the packs and `.cache/audio-work/`. After a making that changes what is committed, move
  the constants of `test/recordings.js` to the new `report.json` (`RECORDED`, `UNCHECKED`, `HELD`, `OWED`, and `BYTES`,
  which only the making knows); `test/recordings.js` is the one place in the suites where a count of committed
  recordings is written.

  ## What is 6b's

  Phase 6b makes the rest of the course, the strings still owed, and the two machine checks of D84 (in 6a every recording
  is `unchecked` and no string is held). The corrections, which the stamp already has a place for, are 6b's too: in 6a
  `corrections` is empty.
  ````
  The file ends with one newline. `wc -c tools/audio/README.md` prints `11371 tools/audio/README.md` and `sha256sum tools/audio/README.md` prints `ac052fa71454880fb2803743d521181f8a9832c9c33d5933f1dd032a12f7ee12` (a different figure is a copy to redo, never a file to edit). `grep -c "^usage: node tools/audio/" tools/audio/README.md` prints `3`: the three usage lines are the files' own (`grep -h "usage: node tools/audio/" tools/audio/make.js tools/audio/fetch.js tools/audio/one.js` prints the same three, each inside a string).

- [ ] **Step 3: `CLAUDE.md`, three edits, three pairs of blocks.** Each with the Edit tool, `old_string` the first block, `new_string` the second (the lines are the file's own, English; remove the two spaces of the list's indent from every line of each block, as in Step 2).
  1. The Build section: after its first paragraph (at most three sentences, in the section's manner). Replace
  ```
  source file that isn't listed there loads nothing, and nothing says so.
  ```
  with
  ```
  source file that isn't listed there loads nothing, and nothing says so.

  `index.html` is built with `recordings:true` in its `NL_CONFIG` and plays the recordings
  under `audio/`, which the build copies into `dist/`; `artifact.html` has no `NL_CONFIG` and
  keeps the device's voice. Each page is written whole to a temporary name, and both are moved
  into place only when both are complete: a build that cannot read a listed source stops with
  an error and leaves both pages as they were (#170).
  ```
  2. The conventions: after the last bullet of « Conventions you can't infer from the code ». Replace
  ```
  A phrase changes through its unit's row, never by hand.
  ```
  with
  ```
  A phrase changes through its unit's row, never by hand.
  - The course's recordings come from a tool of their own, `tools/audio/` (its `README.md` says
    how it is installed and run, and what it redoes). A session runs `node tools/audio/make.js`
    on this desktop; CI never runs it and no test needs it. `audio/` (`index.json` and the
    packs), `tools/audio/records.tsv`, `spoken-forms.tsv`, `held.tsv` and `report.json` are
    written by that tool and by nothing else, the way a kind's Merge writes its table: never
    edit one by hand. The voice does not render the same bytes twice, so a recording is remade
    only when its stamp changes and two makings are never compared; `test/recordings.js` pins
    the committed bytes.
  - A recording is found by the exact text `NL.speech.say` receives, and by nothing else. The
    player, `NL.recordings` (`src/core/recordings.js`), sits inside `say` and falls back to the
    device's voice where there is no recording or it fails; the store, `NL.packs`
    (`src/core/packs.js`), downloads the packs and keeps them. Both are listed in `build.sh`'s
    `SRC` right after `src/core/speech.js`, in that order. Only `index.html` turns them on
    (`NL_CONFIG.recordings`).
  - `vlaams-audio` is the name of the Cache Storage that keeps the packs, and `sw.js` keeps it
    by that name. It keeps its spelling like the storage keys above: renaming it leaves every
    kept pack unread. It is not itself a storage key, and no storage key and no stored field was
    added for the recordings. `sw.js`'s own cache is `vlaams-v3`, and the worker leaves
    everything under `audio/` to the network.
  ```
  3. The pointer line to `ATTRIBUTION.md`, under « Where the thinking is written down ». Replace
  ```
  - `ATTRIBUTION.md` — where the Dutch reference data comes from, and why it imposes no licence
  ```
  with
  ```
  - `ATTRIBUTION.md` — where the Dutch reference data comes from, and why it imposes no licence.
    Its section « Piper — la voix des enregistrements » is the credit of the voice that makes
    the recordings: that is not reference data, and not licence-free (the voice's base data is
    CC BY 4.0). The voice's card in `docs/attribution/` is Piper's own file, copied with `cp`
    and never edited or retyped; `test/recordings.js` pins its bytes.
  ```
  (The fourth edit, Step 5, is the sentence on the suite's length, and only on a measured move.)

- [ ] **Step 4: `TESTING.md`, six edits, seven pairs of blocks (edit 4 holds two).** Each pair with the Edit tool, `old_string` the first block, `new_string` the second; remove the two spaces of the list's indent from every line of each block, as in Step 2. The file is French: the rows follow the rows already there, on one line each.
  1. The five suites' rows, in the order of `run-all.sh`, the first four before the row of `tools/fanout.js`. Replace
  ```
  | `tools/fanout.js` | Le kit de répartition
  ```
  with
  ```
  | `spoken.js` | La liste de tout ce que le cours prononce (`tools/audio/lib/spoken.js`), que l'outil des enregistrements fait et que la page cherche par le texte exact qu'elle remet à `NL.speech.say` : les endroits de `src/` qui en remettent un et leurs comptes (textes distincts, caractères, textes qui portent un jeton, textes d'une unité), aucun texte deux fois, aucun jeton resté dans un texte (le nom, la ville et l'entreprise par défaut y sont remplis), le même ordre à chaque appel ; la garde 1 : chaque `say(`, chaque `playBoth(` et chaque `data-say=` de `src/` est déclaré par un endroit, fichier par fichier et dans les deux sens (un appel de plus ou un appel disparu échouent, une phrase par écart) ; la garde 2 : un écran de chaque sorte est joué dans le faux navigateur, avec une synthèse qui note chaque texte, et chaque texte entendu est dans la liste. Un texte de plus ou de moins au cours la fait échouer, comme `recordings.js`, jusqu'à ce que la liste suive. Elle ne voit pas le bouton « modèle » de l'écoute, qu'aucun écran n'affiche : seul le texte de `NL.ex.micPanel` est épinglé |
  | `recordings.js` | Les enregistrements versionnés (`audio/`, `tools/audio/*.tsv`, `report.json`), sans outil de son, sans paquet, sans `.cache/` et sans réseau : `index.json` (version, voix, une seule ligne en LF, les paquets dans l'ordre), chaque paquet (un nom qui porte les 8 premiers caractères de son sha256, l'unité, la longueur, le sha256), chaque tranche (bout à bout, une chaîne du lister dans son paquet, une trame MPEG et jamais `ID3`, mono, 48 kbit/s), chaque ligne de `records.tsv` (le sha256 de sa tranche, `unchecked`, le cachet d'aujourd'hui), `audio/` qui ne tient que `index.json` et les paquets qu'il nomme, les comptes et la taille épinglés (`RECORDED`, `UNCHECKED`, `HELD`, `OWED`, `BYTES` : le seul endroit où un nombre d'enregistrements versionnés s'écrit ; elle ne suppose jamais un paquet entier, si bien qu'une fabrication limitée par `--first` la passe), `spoken-forms.tsv` octet pour octet, les clés de `report.json`, la fiche de la voix contre son épingle, le crédit de `ATTRIBUTION.md` et les règles de `.gitattributes` ; puis le build : le drapeau `recordings:true` dans `index.html` seul (`artifact.html` n'a pas de `NL_CONFIG`), `audio/` copié dans `dist/`, le texte de `vercel.json` (les deux règles de `audio/`) et de `.gitignore`, et `sh build.sh` lancé sur une copie faite sous le dossier temporaire du système, où un build qui échoue laisse les pages d'avant. Elle ne voit ni comment un enregistrement sonne (personne n'écoute, D78) ni sa durée décodée ; deux fabrications ne se comparent jamais, la voix n'étant pas déterministe ; ce que l'hôte répond (les en-têtes, une plage d'octets) se lit sur l'aperçu |
  | `player.js` | Le lecteur d'enregistrements (`NL.recordings`, `src/core/recordings.js`) dans `say`, et le bloc du docteur, la page jouée avec les doubles de `test/lib/browser.js`, sans réseau, sans son et sans outil de son : le dossier que `fetch` sert est écrit dans un dossier temporaire (trois faux paquets), et un seul bloc lit le vrai `audio/`. L'enregistrement quand il y en a un, par la plage, avec sa source et son délai ; la voix de l'appareil quand il n'y en a pas (un autre nom, un mot ajouté par l'apprenant, un texte absent, `opts.device`, un `say` vide, une table pas encore arrivée) ou quand il échoue (un `fetch` refusé, un 404, une tranche trop courte, un `play()` refusé, un événement d'erreur, l'attente écoulée, un `playing` tardif) ; un seul son à la fois, le plus récent l'emporte, `stop()`, les trois débits, l'amorce du premier toucher, la mémoire des 50 derniers textes ; `last()` et son délai (nul tant que le son n'a pas démarré), `listen()` et `opts.range` ; la page sans drapeau, ou sans `NL_CONFIG` comme `artifact.html`, ne demande rien au réseau et parle sur la voix de l'appareil, par `say` comme par un haut-parleur de l'écran ; le docteur, qui sans drapeau est ce qu'il était, et dont le bloc, avec le drapeau, montre une première ligne sous ses trois formes (« n sur N », « pas encore connus », « ce navigateur ne garde pas les enregistrements »), le stockage, le dernier son, et quatre boutons (la phrase test jouée depuis le paquet gardé, par plage, sur la voix de l'appareil, puis 1,5 s plus tard), dans les deux langues, la rangée des quatre boutons passant à la ligne. Elle ne voit pas un vrai Safari ni un vrai `Audio` (la règle du son sans toucher), ni comment un enregistrement sonne (D78) ; le délai de 1,5 s se lit dans la constante du code (`LATE_MS`), pas sur l'horloge |
  | `store.js` | Les paquets gardés sur l'appareil (`NL.packs`, `src/core/packs.js`) et le service worker (`sw.js`), la page jouée avec le Cache Storage, `navigator.storage`, `crypto.subtle` et le worker de `test/lib/browser.js` : cinq faux paquets de trois textes, au vrai SHA-256 de leurs octets, écrits dans un dossier temporaire. L'ordre de la file (les unités que `compose()` donne d'abord, puis les paquets sans unité, puis le reste du cours), la reprise après un rechargement, les paquets que l'index ne nomme plus, un paquet de mauvaise longueur ou de mauvais SHA-256 (jamais gardé : la file s'arrête jusqu'au rechargement ou à `online`), un paquet qui manque ou un réseau qui tombe, la page hors ligne avec ou sans paquets (sans paquet, la voix de l'appareil), sans Cache Storage (les enregistrements se jouent par plage), `persist()` demandé une fois, les entrées `audio/` des autres caches retirées, un magasin qui échoue, `listen()` et `index()`, la longueur seule sans `crypto.subtle` ; et `sw.js` : son cache `vlaams-v3`, rien de répondu sous `audio/`, `vlaams-audio` gardé à l'activation. Elle ne voit pas un vrai Safari, un vrai quota ni un vrai Cache Storage ; ce que l'hôte répond à un paquet entier (un 200 est supposé) se lit sur l'aperçu |
  | `tools/fanout.js` | Le kit de répartition
  ```
  2. The tool's row, after the row of `tools/sources.js`, before the row of `journey.js`. Replace
  ```
  | `journey.js` | Le parcours complet d'un utilisateur
  ```
  with
  ```
  | `tools/audio.js` | L'outil des enregistrements (`tools/audio/`), sans paquet, sans voix, sans ffmpeg, sans `.cache/` et sans réseau : la voix et ffmpeg sont des doubles injectés (`deps`, `io`), et chaque fichier s'écrit dans un dossier temporaire. Ce qui fait un enregistrement : les trois épingles de la voix, la forme parlée (« / » lu comme « , », la glose entre parenthèses ôtée, aucune autre règle), le front end (les clauses, les phonèmes, les identifiants ; un phonème que la voix n'a pas est refusé), le rognage (0,05 s gardées de chaque côté), le WAV, l'en-tête MP3 et les drapeaux exacts de ffmpeg, `need()` et ses refus d'une ligne, le cache épinglé (`fetchPinned`, que `cache.fetch` appelle), `fetch.js` et `one.js` rejoués depuis une copie sans `node_modules`. Ce qui les range : la règle des paquets, l'empreinte de la voix et les cachets, `index.json`, `records.tsv`, et `make.js` joué avec une voix de pacotille (une première fabrication ; la seconde, qui ne doit rien et ne change aucun fichier ; un texte changé qui ne refait que lui ; un paquet que plus rien ne nomme, retiré ; une autre voix qui refait tout ; un octet changé à la main qui ne refait que sa chaîne ; `--first`, `--packs`, `--minutes` avec une horloge fausse et la reprise ; un refus qui arrête à sa ligne), puis ses processus (un par voie, un refus rendu en une ligne, un processus qui s'arrête). `test/tools/fanout.js` copie `tools/` sans aucun `node_modules`, pour que les paquets de l'outil, s'ils sont installés, n'alourdissent pas ses copies. Elle ne voit ni la vraie voix, ni le vrai front end, ni le vrai ffmpeg (on les joue sur quelques chaînes avec `node tools/audio/one.js`), ni le son d'un enregistrement, ni deux fabrications comparées |
  | `journey.js` | Le parcours complet d'un utilisateur
  ```
  3. The row of `tools/learner-pass.js`, which gains the pass's new parts. Replace
  ```
  sont dans le README de `tools/learner-pass/`). |
  ```
  with
  ```
  sont dans le README de `tools/learner-pass/`) ; le serveur de la passe répond à une plage d'octets par 206 (416 au-delà du fichier, 200 sinon), son faux synthétiseur note `tts:<texte>` pour la voix de l'appareil et `rec: <débit> <texte>` pour un enregistrement qui part, `open()` donne `offline(on)` et `fresh()`, et `corners.js` et `phone.js` sont épinglés sur leur source (`phone.js` prend sa table de la page qu'il joue : il ne nomme ni conversation ni phrase et ne compte aucun enregistrement). |
  ```
  4. « Ce que les tests ne voient pas »: five things, and the new one. Replace
  ```
  Ils tournent sans navigateur. Quatre choses ne se vérifient qu'en vrai :
  ```
  with
  ```
  Ils tournent sans navigateur. Cinq choses ne se vérifient qu'en vrai :
  ```
  then replace
  ```
  textes lus sur le téléphone, D41) le font.
  ```
  with
  ```
  textes lus sur le téléphone, D41) le font.
  - le **son des enregistrements**, et ce que fait l'**iPhone** : les suites jugent les octets
    d'un enregistrement (une trame MPEG, mono, 48 kbit/s) et jouent le lecteur contre des
    doubles ; personne n'écoute (D78). Comment la voix sonne, si Safari joue un `Audio` sans
    qu'on ait touché, ce que font l'amorce du premier toucher et l'attente avant la voix de
    l'appareil sur un téléphone, et un vrai quota ne se voient que sur l'iPhone (la
    vérification du téléphone, D89).
  ```
  5. The doubles of `test/lib/browser.js`, a paragraph after the one on the fake microphone. Replace
  ```
  Il imite ce qu'on a vu, pas Safari lui-même.
  ```
  with
  ```
  Il imite ce qu'on a vu, pas Safari lui-même.

  Les doubles que `test/lib/browser.js` offre pour les enregistrements sont à la demande, et
  aucune suite plus ancienne ne les demande : `opts.recordings = { folder, fail }` donne à la
  page un `fetch` qui honore `Range`, `Blob`, `URL` et un `Audio` à part (`test/player.js`) ;
  `opts.recordings.store`, le Cache Storage, `navigator.storage` et `crypto.subtle`
  (`test/store.js`, et le docteur de `test/player.js`) ; `opts.worker`, le `self` du service
  worker, que `browser.open({ files: ['sw.js'], worker })` charge. Le docteur n'en ajoute
  aucun. Ce sont des doubles : le condensé de `crypto.subtle` y est celui de `createHash`,
  rendu dans le même tour, quand le vrai finit un tour plus tard sur un autre fil. Le vrai Cache
  Storage, ce vrai condensé, un vrai `Audio`, le vrai service worker et, sur une page déjà en
  ligne (`LEARNER_PASS_URL`), ce que son hôte répond à une plage d'octets ne se voient que par la
  passe d'apprenant dans Edge (`phone.js`) et par le téléphone.
  ```
  6. The paragraph on the learner pass, which gains `phone.js`. Replace
  ```
  sur elle le contrôle de la sortie, avec la sauvegarde que `backup.js` écrit hors de tout dépôt.
  ```
  with
  ```
  sur elle le contrôle de la sortie, avec la sauvegarde que `backup.js` écrit hors de tout dépôt.
  `phone.js` joue, sur la page construite avec ses enregistrements, les rangées de la
  vérification du téléphone (D89) qu'un bureau peut jouer : les quatre boutons de test du
  docteur, une conversation dont toutes les répliques sont enregistrées et ses clips d'écoute,
  le bouton lent, le compte du docteur à « n sur n » puis la page hors ligne, et une page neuve
  du même navigateur où le compte est resté ; l'interrupteur silencieux et l'écran d'accueil,
  que seul le téléphone a, n'y sont pas joués. La ligne `measured:` donne la réponse à une plage
  d'octets du serveur de la passe, qui répond 206 à toute plage valide, quand elle joue le dossier
  construit, et celle de l'hôte quand elle joue une page déjà en ligne (`LEARNER_PASS_URL`) :
  jamais une faute. Comme le reste de la passe, elle n'est pas dans la suite.
  ```
  Run `sh <WS>/tmp/t10-check.sh`: it ends `0 FAIL(S)` and prints `ATTRIBUTION.md points to tools/audio/README.md true`. Run `git diff -U0 -- CLAUDE.md TESTING.md | grep -c "^+.*élément"`: it prints `0`.

- [ ] **Step 5: The suite's length.** The run measured it: after each verify of tasks 1 to 9 the task controller wrote a ledger note `suite length task <N>: <s> s, alone` (or `…, beside <what>`, when another full suite, a heavy test file, a browser pass, the recordings tool or another project's job ran during it: such a suite is slower and does not measure the desktop) in `<WS>/progress.md`. Only the `alone` notes count; a note's seconds are digits only (the `stat` difference, with no separator). Run `grep -nE "suite length task [1-9]: [0-9]+ s, alone" "<WS>/progress.md"` and let `A` be the number of lines it prints; read `grep -n "suite length task" "<WS>/progress.md"` too, to see what the others were beside.
  - `A` is 0 (every note reads `beside …`, or there is none; this is what the replay plays): CLAUDE.md's sentence stays as it is. Edit nothing, and say in the task's log entry that no note was marked alone.
  - `A` is more than 0. Let `X` be the largest `<s>` of those lines and `L` the `<s>` of the line with the highest task number (where that task has two such lines, a verify run twice, the last of its lines); minutes are seconds divided by 60.
    - `X` over 8,460 s (`LONGEST_SUITE_MIN`, 141 minutes, in `test/hooks.js`): the suite is longer than the longest the kit allows for. Edit nothing. Raising the longest suite moves seven numbers together (`LONGEST_SUITE_MIN`; the longest suite in `run-controller.md`, `task-controller.md` and `verifier.md`; the wait after a cut-off in `run-controller.md` and `one-session.md`, which `test/hooks.js` keeps ten minutes above it; and `timeout-minutes` in `.github/workflows/test.yml`), and that is a ruling, not this task's. Edit nothing, run Steps 6 and 7 as in the case where `A` is 0 (the commit holds the three files), and return the state `needs ruling`, with `X` and its task in the log entry.
    - Otherwise, `L` from 99 to 121 minutes inclusive (within a tenth of the 110 the sentence says): no move. Edit nothing.
    - Otherwise it is a measured move: `W` is `L` divided by 60, rounded to the nearest five minutes, written in words as the sentence writes them (45 is `forty-five`, 125 is `a hundred and twenty-five`). Make the fourth edit of `CLAUDE.md`, replacing
  ```
  The suite takes about a hundred and ten minutes on the maintainer's desktop
  ```
  with the same line with `a hundred and ten` replaced by `W`. The rest of the sentence, `(it once took about two hours twenty) and about ninety on CI.`, stays: CI is not measured by the run. Then edit `test/hooks.js`: on the line that begins `ok(/The suite takes about a hundred and ten minutes`, replace `a hundred and ten minutes` by `W minutes` and nothing else on it, so that the pin names the new sentence. `LONGEST_SUITE_MIN` and the kit stay.

  The one pin this task's edits meet is that sentence (Step 6 runs `node test/hooks.js .` in every case); no suite reads `TESTING.md`, `ATTRIBUTION.md` or the README.

- [ ] **Step 6: Green.** From the repository's root, one at a time, foreground: `sh <WS>/tmp/t10-check.sh` ends `0 FAIL(S)`; `node test/hooks.js .` ends `ALL CHECKS PASSED` (the pin on CLAUDE.md's sentence, `CLAUDE.md donne la durée mesurée de la suite`, holds: the sentence as it was where Step 5 changed nothing, the new one where it did); `node test/tools/check-files.js . > <WS>/tmp/t10-cf.txt; echo "exit=$?"` prints `exit=0`, and `tail -1 <WS>/tmp/t10-cf.txt` begins `glosses + sentences + prose = `, with no `TROU :` or `ÉCART :` line in the file (it reads none of the three files). `git status --short` lists `CLAUDE.md`, `TESTING.md`, `tools/audio/README.md` and, only where Step 5 moved the sentence, `test/hooks.js`: no page (nothing was rebuilt), nothing under `.cache` or `node_modules`.

- [ ] **Step 7: Commit.** `git add CLAUDE.md TESTING.md tools/audio/README.md` (and `test/hooks.js` only where Step 5 edited it), never `git add -A`, then commit with the message `docs: the docs say what plan 6a added: the recordings tool and its README, the player and the store, vlaams-audio and vlaams-v3, the five new suites and what no test sees (#206)`. `git status --short` prints nothing afterwards.

Done when: `sh <WS>/tmp/t10-check.sh` ends `0 FAIL(S)` with `ATTRIBUTION.md points to tools/audio/README.md true` (the pointer of task 4 no longer dangles), `node test/hooks.js .` ends `ALL CHECKS PASSED`, `CLAUDE.md`'s sentence on the suite's length is as the notes marked `alone` leave it (unchanged where none is), and the commit writes exactly `CLAUDE.md`, `TESTING.md` and `tools/audio/README.md`, plus `test/hooks.js` only where Step 5 moved the sentence (where it found a largest note above 8,460 s, the commit holds the three files and the task returns `needs ruling`). Steps 3 and 4 held three and seven pairs of blocks, all applied.

### Task 11: GATE: the closing check in Edge, the pull request into phase-6, the preview, the phone check

Class: gate
Ticket: #206
Promises: none. It leaves: nothing; merging `phase-6a` into `phase-6` is the maintainer's, and so is removing the exception of plan 5b4's D75 afterwards.
After: 10, closing review (Opus).

Why: the run's one gate. D93 (as plan 5b4's D72) has the run controller judge the pass's `PROBLEM:` lines, in the Show and on the preview; that plan's D75 opens the preview by the maintainer's Deployment Protection Exception and nothing else; D89 makes the phone check the maintainer's, and nobody on the project can judge Dutch by ear (D78), the maintainer included, so no step asks whether the Dutch is right: a voice is heard or not, it is clear or not, and the doctor's lines say which source played. The maintainer answers one question, whether the pull request opens. No pull request and no comment exist on GitHub before their yes. The branch is another matter: the run pushes `phase-6a` itself (`git push origin HEAD:phase-6a`, allowed by the sitting's launch line from the first task), before and after this gate, and that command is its only push: nothing goes to `main` or `phase-6`, nothing is merged.

Show: write the script below to `<WS>/tmp/gate-11.sh`, with `WS` the workspace's real path and `BASE` the `Base:` of `run.md`. **Starting it.** From the run's worktree, with the Bash tool's `run_in_background` and no `timeout` field: `sh <WS>/tmp/gate-11.sh > <OUT> 2>&1; echo "exit=$?" > <OUT>.exit`. `<OUT>` is `<WS>/tmp/gate-11.md` for the Show's first run and `<WS>/tmp/gate-11-closing.md` for every run after a gate fix (this is the one rule for both names: Step 2 and the `Learner pass:` line cite it). Before a name is used a second time (a third run; a run started again after a stalled browser), the run controller moves `<OUT>` and `<OUT>.exit` aside with `mv`, to the same names with `-run<k>` before `.md`, `k` being the number of the run that wrote them (counted in the ledger): nothing is deleted, and the wait below never finds an earlier run's `.exit` file. **Waiting for it.** The script plays five browser passes (`phone.js`, whose waits each have a limit inside it (task 9's test pins that none is without one) and which has no `timeout` around it, then `days.js`, `rules.js`, `corners.js` and `sweep.js`, each under a `timeout`) and takes about 12 to 13 minutes (770 s on a table of 511, on the performance threads), which is two calls of the wait below. The run controller waits in the foreground, with the Bash tool's `timeout` at 600000 ms: `F=<OUT>.exit; n=0; until [ -f "$F" ] || [ $n -ge 100 ]; do sleep 5; n=$((n+1)); done; if [ -f "$F" ]; then cat "$F"; else echo "still running"; fi`, and sends the same call again each time it prints `still running` (a call lasts about 510 s: with 110 turns it passed the tool's 600 s once while the sweep ran), until it prints `exit=<n>`. Read `<OUT>` once that file exists: its last line is `## end`. No pass can stall for good: `days.js`, `rules.js`, `corners.js` and `sweep.js` end at their `timeout` (600, 300, 900 and 900 s) with `exit 124`, and `phone.js` ends at the limit of its waits; a pass that prints `exit 124` is a stalled browser, so run the Show again by the rule above and note it in the ledger. `<WS>/tmp/pr-body.md` is written first by a plain Sonnet subagent: what 6a adds in counts, never percentages, read from `tools/audio/report.json` and `audio/index.json` (the figures the `files` section prints: recordings, packs, bytes, strings still owed), that the phone check is still to come, and as last lines `Refs #206` and `Refs #170`; no attribution line of any kind.

```
WS="<WS>"
BASE="<Base: of run.md>"
export LEARNER_PASS_CHANNEL=msedge
TMP="$(mktemp -d "$WS/tmp/gate-11-out.XXXXXX")"; echo "TMP=$TMP"
echo "## build"
sh build.sh 2>&1 | tail -1
git status --short -- index.html artifact.html
ls dist
echo "recordings:true in dist/index.html: $(grep -o 'recordings:true' dist/index.html | wc -l); in artifact.html: $(grep -o 'recordings:true' artifact.html | wc -l); dist/artifact.html: $(test -e dist/artifact.html && echo present || echo absent)"
echo "## suite"
awk '/^### /{b=$0} /TOUTE LA SUITE EST PASSÉE/{l=b" | "NR": "$0} END{print (l?l:"NOT IN THE LEDGER")}' "$WS/progress.md"; git log -1 --oneline
echo "## files"
node -e "
const fs=require('fs');const r=require('./tools/audio/report.json');const j=require('./audio/index.json');
let n=0,b=0,d=0;for(const p of j.packs){n+=p.recordings.length;b+=p.bytes;d+=fs.statSync('audio/'+p.file).size}
console.log('report.json: strings '+r.strings+', recorded '+r.recorded+', held '+r.held+', owed '+r.owed+', bytes '+r.bytes+', states '+JSON.stringify(r.states));
console.log('audio/index.json: '+j.packs.length+' packs ('+j.packs.map(p=>(p.unit||p.file.split('.')[0])+' '+p.recordings.length).join(', ')+'), '+n+' recordings, '+b+' bytes; the pack files on disk: '+d+' bytes');
if (r.recorded!==n||r.bytes!==b||b!==d) console.log('PROBLEM: files: report.json and audio/index.json and the pack files do not agree');
"
echo "## phone"
node tools/learner-pass/phone.js . > "$TMP/phone.txt" 2>&1; echo "phone.js exit $?"
cat "$TMP/phone.txt"
echo "PROBLEM lines of phone.js: $(grep -c '^ *PROBLEM:' "$TMP/phone.txt")"
echo "## pass"
for s in days:600 rules:300 corners:900; do
  f="${s%%:*}"
  timeout "${s##*:}" node "tools/learner-pass/$f.js" . > "$TMP/$f.txt" 2>&1; echo "$f.js exit $?"
  tail -1 "$TMP/$f.txt"
  echo "PROBLEM lines of $f.js: $(grep -c "^ *PROBLEM:" "$TMP/$f.txt")"
  grep "^ *PROBLEM:" "$TMP/$f.txt"
done
echo "## sweep"
timeout 900 node tools/learner-pass/sweep.js . > "$TMP/sweep.txt" 2>&1; echo "sweep.js exit $?"
tail -4 "$TMP/sweep.txt"
echo "PROBLEM lines of sweep.js: $(grep -c '^ *PROBLEM:' "$TMP/sweep.txt")"
grep '^ *PROBLEM:' "$TMP/sweep.txt"
echo "## outside"; git rev-parse --verify -q "$BASE^{commit}" > /dev/null || echo "BASE IS NOT A COMMIT: read run.md"
git diff --stat=100 "$BASE"..HEAD -- src/core/srs.js src/core/sync.js src/core/state.js
git diff "$BASE"..HEAD -- src | grep -E '^\+' | grep -E 'localStorage|indexedDB|vlaams/|setMeta|resetAt|ENGINE_EPOCH|\.from\(' && echo "STORED CODE TOUCHED" || echo none
echo "## commits"; git log --oneline "$BASE"..HEAD; git status --short
git rev-parse HEAD; git rev-parse --verify -q origin/phase-6a || echo "origin/phase-6a: not on this clone"
echo "## body"; cat "$WS/tmp/pr-body.md"
grep -n -i -E 'co-authored|generated with|claude code|claude\.ai|claude-session|noreply@anthropic' "$WS/tmp/pr-body.md" && echo "ATTRIBUTION IN THE BODY" || echo "no attribution line"
echo "## end"
```

What each section must print, read as printed (nothing here is a count to match: the figures are the run's own):
- `## build`: `built (local only) index.html (…), artifact.html (…)`; no `git status` line (the committed outputs are current); `ls dist` prints `audio`, `icons`, `index.html`, `manifest.webmanifest` and `sw.js`, one per line; then `recordings:true in dist/index.html: 1; in artifact.html: 0; dist/artifact.html: absent`.
- `## suite`: the heading of the ledger's last block holding `TOUTE LA SUITE EST PASSÉE`, then HEAD's commit; the block must be the task that made HEAD (task 10 or a later fix); `NOT IN THE LEDGER` or another block means reading that task's own block, as 5b4's gate did.
- `## files`: two lines, no `PROBLEM:`: `recorded`, the index's recordings and `bytes` agree three ways (report, index, the pack files on disk), and `owed` is `strings` minus `recorded` and `held`. Nothing is pinned here (`test/recordings.js` pins); the run's table holds 511 and a table of 25 holds 25, so the lines are read as they print.
- `## phone`: `phone.js exit 0`, the rows, `THE PHONE ROWS PLAY THROUGH`, `PROBLEM lines of phone.js: 0` (a line that expected `rec:` and saw `tts:` is judged as « Who judges » says). `phone.js` plays rows 1, 2, 3, 5 and 6 of D89's list and never a slice here. Rows 4 (the silent switch) and 7 (the Home Screen) are the phone's alone: a hardware switch and an installed web app's own storage exist on no desktop browser. On a table of 25 the doctor's sentence « Goeiemorgen, alles goed met u? » is the last string of the pack `rest`, which that table does not hold (call C34), so under row 1 the lines `measured: the table holds no recording of the test sentence: …` and `measured: the test sentence has no recording in this table, so the first two buttons were not played and no problem is raised` print and are no fault; the run's table holds it and plays all four.
- `## pass`: for each of `days`, `rules` and `corners` (in that order, each a script of the same folder, played in Edge on the built folder with a time limit of 600, 300 and 900 s): `<script>.js exit 0`, its last line (`THE STUDY DAYS PLAY THROUGH`, `EVERY RULE SHEET OPENS`, `LISTENING, CONVERSATION AND CHALLENGE PLAY THROUGH`) and `PROBLEM lines of <script>.js: 0`, nothing under it. A script with faults prints one `PROBLEM:` line each and ends `<n> PROBLEM(S)` with exit 1; `exit 124` is its time limit reached (a stalled browser, as Show says).
- `## sweep`: `sweep.js exit 0`, `EVERY TAP DOES SOMETHING`, `PROBLEM lines of sweep.js: 0`, and nothing under it (`exit 124` is its limit reached, as above). (Task 7 wraps the doctor's row of buttons, so no line `doctor: wider than 390 px (390)` prints; if one does, task 7's rule is missing.)
- `## outside`: `none`, and no stat line (`srs.js`, `sync.js` and `state.js` are untouched; `BASE IS NOT A COMMIT` or a `fatal:` line means `BASE` is wrong, and the `none` after it means nothing). `STORED CODE TOUCHED` is a fault (ADR 0006).
- `## commits`: the run's commits, then nothing from `git status --short`, HEAD's hash, and `origin/phase-6a`'s hash or `origin/phase-6a: not on this clone`. `## body`: the text, then `no attribution line`.

Ask (the maintainer's, not the run controller's): « Open the run's PR, phase-6a into phase-6? » Answer to: Rulings.

Who judges, and how a fault is fixed (D93, and plan 5b3's D69): a Show whose every section reads as « What each section must print » (no `PROBLEM:` line in `## files`, `## phone`, `## pass` and `## sweep`, no `STORED CODE TOUCHED`, no `NOT IN THE LEDGER`, no `BASE IS NOT A COMMIT`, no `fatal:`, no `ATTRIBUTION IN THE BODY`, no `git status` line under `## build` or `## commits`, no stat line under `## outside`, and no script that exits other than 0) means « nothing ». Otherwise a Sonnet subagent confirms each line by hand (`tools/learner-pass/README.md`, « Reading a fault »), reading the scripts' full outputs in the folder the Show's first line prints (`TMP=<WS>/tmp/gate-11-out.<random>`: `phone.txt`, `days.txt`, `rules.txt`, `corners.txt`, `sweep.txt`) and, for a `host:` line, the folder `host-11.sh` prints (`H=<WS>/tmp/host-11-out.<random>`); no script deletes anything. A `phone.js` line that expected `rec:` and saw `tts:` may be a late start (the README says why; in row 1 it comes with two lines of the same button, `… the recording started at rate null, expected 1` and `… the last line names source « device », expected …`, and the three are judged as one, the ledger's line naming all three): the agent plays that row alone, twice, from the run's worktree, `LEARNER_PASS_CHANNEL=msedge LEARNER_PASS_ROWS=<row> node tools/learner-pass/phone.js . > <WS>/tmp/late-<row>-<k>.txt` (`<row>` the number after « row » in the line, `<k>` the next two numbers that no file of that name in `<WS>/tmp/` holds yet). The same line (the same button's, the same words) in both runs is a fault and goes to a follow-up task; a replay that ends in a stack trace and no verdict is no run, and is played again; otherwise the ledger gets one line (the Show's line, the two results, « late start »), the Show does not run again for it, and the gate goes on. A confirmed fault becomes a follow-up task: this section applies, for the brief, what `run-controller.md` « After the last task » says of a follow-up task's brief and nothing else (it speaks of the closing review's fixes and says nothing of a gate's faults, so there is one rule, here): a plain Sonnet agent writes the brief; a brief that needs design goes to a design sitting; the run controller reads the brief's Files and adds a Status row `gate fix <k>` (class `engine` when those Files name a file under `src/`, or `sw.js`, and `mechanical` otherwise: the build, `vercel.json`, the pass's scripts, a test, a doc; `#206`) and runs it through the loop. D93's « fixed in the run before the Ask » is this. The same on the preview, after the pull request is open: the fix is pushed (`git push origin HEAD:phase-6a`), and steps 4 to 6 of Then run again on the new preview before step 7. A fix that changes `src/` after the Show means the Show runs again before the Ask, by the rule under Show (`<WS>/tmp/gate-11-closing.md`).

Then:
- No: nothing is opened; the answer goes to Rulings and the run waits.
- Yes, in this order. Each step says what it needs, so that a clone with no remote knows what it cannot play.
  1. *Needs a remote.* `git push origin HEAD:phase-6a`, a plain command (a branch push, not a pull request). Nothing else is ever pushed by the run.
  2. *Needs a remote, `gh` and `<WS>/tmp/pr-body.md`.* `gh pr create --base phase-6 --head phase-6a --title "Phase 6a: hear it on the phone (#12)" --body-file <WS>/tmp/pr-body.md` (ready, not draft; no attribution in the body or any commit). Push-notify its link; the merge is the maintainer's.
  3. *Needs the pull request's Vercel comment and the maintainer.* The domain is the Preview link in Vercel's comment (`gh pr view <n> --comments`): the branch's own, `<project>-git-phase-6a-<team>.vercel.app`, never a deployment's own URL. No comment after 10 minutes: push-notify the maintainer to open the PR's Vercel link and send the domain back. Push-notify these steps with the domain written out, and that every existing and future deployment of that domain is public until the exception is removed (no secret, no header, no shareable link: D75): 1. https://vercel.com/dashboard, select the project. 2. In the sidebar, **Deployment Protection**. 3. In **Deployment Protection Exceptions**, **Add Domain**. 4. In the **Unprotect Domain** modal enter the domain, **Continue**. 5. Enter it again in the first box, type `unprotect my domain` in the second, **Confirm**.
  4. *Needs only the preview's address.* Set `A` once (`https://<the domain>`, no trailing slash); steps 4, 5 and 6 each begin with that line, which is the only line that differs when the same commands are tried on a stand-in (the built `dist/` served on `127.0.0.1`, which proves the commands and not the host). The preview answers when it prints `200` (a redirect to vercel.com or a `401` means the exception is not in yet). The loop reads `$A/` at most six times, a minute apart, each read limited to 20 s: about 5 minutes on a host that answers fast, 440 s at worst (six reads of 20 s, five sleeps of 60 s and the last read), so the Bash tool's `timeout` is set to 600000 ms. If it does not print `200`, send the same call again, up to six calls (about 30 minutes); then push-notify the maintainer that the preview does not answer and wait for them.
     ```
     A=https://<the domain>
     n=0; until [ "$(curl -s --max-time 20 -o /dev/null -w '%{http_code}' "$A/")" = 200 ] || [ $n -ge 5 ]; do sleep 60; n=$((n+1)); done
     curl -s --max-time 20 -o /dev/null -w '%{http_code}\n' "$A/"
     ```
     After a fix pushed to the branch the old deployment still answers 200: first read `gh pr checks <n>` once a minute, at most ten reads in one call (the Bash tool's `timeout` at 600000 ms), for Vercel's line on the pushed commit. It reads `pass`: go on to this step. It reads `fail`: confirm it as a fault (a Sonnet subagent reads the check's own link, which the line prints) and fix it by the rule above. It still reads `pending` after ten reads: push-notify the maintainer that the new deployment is not ready, and wait for their word. No line of Vercel's is listed after three reads: push-notify the maintainer that Vercel lists no check for the pull request, and wait for their word.
  5. *Needs only `A`, `curl` and `node`.* What the host answers: write `<WS>/tmp/host-11.sh` from the second block below once, then run the first block (`A` again as its first line). The script prints the page's flag count, the headers of `audio/index.json` and of the first pack of that index (its name read from the index, never written by hand), and the status of a request for bytes 0 to 99 of that pack. It compares, on a host that is not this machine's: the flag appears exactly once; `audio/index.json`'s `cache-control` has the item `no-store`; the pack's has the items `public`, `max-age=31536000` and `immutable`, and its `content-type` begins `application/octet-stream` (names read in any case, values lower-cased, `cache-control` split at commas, so words the host adds do not fail it; every `curl` of the script is limited to 30 s). A difference is a `PROBLEM: host:` line, handled as a `PROBLEM:` line of the pass (confirmed by a Sonnet subagent, then a follow-up task). The range answer, 206 or 200 with the whole pack, is only ever a `measured:` line. When `A` begins `http://127.0.0.1` or `http://localhost` the headers are printed and nothing is compared: a stand-in reads no `vercel.json`, so it proves the commands and not the values.
     ```
     A=https://<the domain>
     sh <WS>/tmp/host-11.sh "$A"
     ```
     ```
     WS="<WS>"
     A="${1:?the preview's address}"
     H="$(mktemp -d "$WS/tmp/host-11-out.XXXXXX")"; echo "H=$H"
     hdr() { awk -v k="$1" 'tolower(substr($0,1,length(k)+1))==k":"{v=$0; sub(/^[^:]*: */,"",v); sub(/\r$/,"",v); r=tolower(v)} END{print r}' "$H/h.txt"; }
     has() { echo ",$1," | tr -d ' ' | grep -q ",$2,"; }
     case "$A" in http://127.0.0.1*|http://localhost*) LOCAL=1;; *) LOCAL=0;; esac
     N="$(curl -s --max-time 30 "$A/" | grep -o 'recordings:true' | wc -l | tr -d ' ')"
     echo "page: recordings:true appears $N time(s)"
     [ "$N" = 1 ] || echo "PROBLEM: host: the page holds recordings:true $N time(s), not once"
     curl -s --max-time 30 -D "$H/h.txt" -o "$H/index.json" "$A/audio/index.json"
     CC="$(hdr cache-control)"; echo "measured: audio/index.json: status $(head -1 "$H/h.txt" | tr -d '\r'), cache-control « $CC »"
     PACK="$(node -e "console.log(JSON.parse(require('fs').readFileSync(process.argv[1],'utf8')).packs[0].file)" "$H/index.json" 2>/dev/null)"
     [ -n "$PACK" ] || echo "PROBLEM: host: audio/index.json names no pack"
     if [ "$LOCAL" = 0 ]; then has "$CC" no-store || echo "PROBLEM: host: audio/index.json cache-control is « $CC », not no-store"; fi
     curl -s --max-time 30 -D "$H/h.txt" -o /dev/null "$A/audio/$PACK"
     CC="$(hdr cache-control)"; CT="$(hdr content-type)"
     echo "measured: audio/$PACK: status $(head -1 "$H/h.txt" | tr -d '\r'), cache-control « $CC », content-type « $CT »"
     if [ "$LOCAL" = 0 ]; then
       for w in public max-age=31536000 immutable; do has "$CC" "$w" || echo "PROBLEM: host: audio/$PACK cache-control is « $CC », it lacks $w"; done
       case "$CT" in application/octet-stream*) ;; *) echo "PROBLEM: host: audio/$PACK content-type is « $CT », not application/octet-stream";; esac
     else echo "measured: this address is this machine's: no vercel.json is read here, so nothing is compared"; fi
     S="$(curl -s --max-time 30 -o /dev/null -D "$H/h.txt" -r 0-99 -w '%{http_code} %{size_download}' "$A/audio/$PACK")"
     echo "measured: Range bytes=0-99 of audio/$PACK: status and bytes received « $S », content-range « $(hdr content-range) »"
     ```
  6. *Needs only `A`, Edge and the pass's `node_modules`.* The pass on the preview, in the foreground (about 30 s on a stand-in; the host's own time is not measured), `A` as the first line:
     ```
     A=https://<the domain>
     LEARNER_PASS_CHANNEL=msedge LEARNER_PASS_URL="$A" timeout 540 node tools/learner-pass/phone.js > <WS>/tmp/phone-preview.txt 2>&1; echo "phone.js exit $?"
     tail -3 <WS>/tmp/phone-preview.txt; grep -c '^ *PROBLEM:' <WS>/tmp/phone-preview.txt
     ```
     It ends `THE PHONE ROWS PLAY THROUGH`, exit 0, count 0. `grep "rec-range played" <WS>/tmp/phone-preview.txt` prints Vercel's answer to the Range request as a measured line (206 with its `Content-Range`, or 200 and the whole pack): read it, never a fault; it is not known before the preview exists. A `PROBLEM:` line is judged and fixed as above, and steps 4 to 6 run again (for a line that expected `rec:` and saw `tts:` play the row again, twice, with `LEARNER_PASS_CHANNEL=msedge LEARNER_PASS_URL="$A" LEARNER_PASS_ROWS=<row> node tools/learner-pass/phone.js > <WS>/tmp/late-preview-<row>-<k>.txt`, `<k>` chosen as under Who judges; a late start is written in the ledger and steps 4 to 6 do not run again).
  7. *Needs the preview, `<WS>/tmp/phone-preview.txt` and the maintainer's iPhone.* From the run's worktree, take the names from the pass's output, never by hand (they depend on the table, which the part pins none of): `ID=$(sed -n 's/.*measured: conversation \([^ ]*\) is the first of.*/\1/p' <WS>/tmp/phone-preview.txt)`; its title (the conversations are in `src/content/scenarios.js`, `scenarios.a1c.js` and `scenarios.a2.js`): `grep -h -A2 "id: '$ID'" src/content/scenarios*.js | grep -o "title: { fr: '[^']*', en: '[^']*' }"`; the clip the pass played: `grep -o "first clip « [^»]* »" <WS>/tmp/phone-preview.txt`; the speakers for the offline row: `sed -n 's/^  offline \([a-z]*\) pack [a-z]*: rec:1 \(.*\) (source.*/\1 \2/p' <WS>/tmp/phone-preview.txt` (one line each: the screen, then the text; on the run's table at the time of writing: screen `register`, texts « jij / je bent », « trager », « gij / ge zijt »). N, the count the doctor must reach: `sed -n 's/.*count line: « .*: [0-9]* \(of\|sur\) \([0-9]*\) ».*/\2/p' <WS>/tmp/phone-preview.txt | head -1` (the page the pass plays shows English, whatever the browser's locale, because the app's display language is English until the learner changes it, and the pattern reads « of » and « sur » alike). If `ID` is empty, or no `offline` line prints, no conversation is wholly recorded or no speaker was found on this table: do not hand row 2 or row 5 over; push-notify the maintainer the reason and wait for the maintainer's word (the phone check is theirs). Otherwise push-notify the maintainer the numbered steps below, every address a link (`<A>` written out) with the taps beside it, and wait.

     The phone check, on the iPhone, in an ordinary Safari tab (never a private one), signed out: about ten minutes. Say, for each row, what you heard (a voice or none, and whether it is clear) and what the doctor's lines read, copied. Nobody is asked whether the Dutch is right.
     1. Open `<A>/`. If it shows the sign-in screen (« Compte », « Connecte-toi » / « Account », « Sign in »), tap « Continuer sans compte » / « Continue without an account »: a link opened before that tap shows this screen in place of its own and, after the tap, the home screen, so every link below is opened after it. Open `<A>/#doctor` (or Settings, the gear, then « Tester le son et le micro » / « Test the sound and the microphone »). The block « Les enregistrements du cours » / « The course’s recordings » has three lines and four buttons. The first line reads « Enregistrements sur cet appareil : n sur N » / « Recordings on this device: n of N », or « pas encore connus » / « not known yet » (wait: the page is reading its table), or « Ce navigateur ne garde pas les enregistrements : ils se jouent tant que tu es en ligne. » / « This browser keeps no recordings: they play while you are online. ». Wait until it reads n of N with n equal to N (<N>): the page downloads in the background and only while it is open.
     2. Row 1, the doctor's four buttons, in order: « Enregistrement gardé » / « Kept recording »; « Enregistrement par plage » / « Recording by range »; « Voix de l’appareil » / « Device voice »; « Voix de l’appareil, 1,5 s après » / « Device voice, 1.5 s later » (wait four seconds after it). After each, say what you heard and copy the last line: « Dernier son : <source>, démarré après <ms> ms » / « Last sound: <source>, started after <ms> ms », or « …, pas encore démarré » / « …, has not started », or « Dernier son : aucun pour l’instant » / « Last sound: none yet ». The source should be: after the first button « gardé sur cet appareil » / « kept on this device »; after the second « une plage du réseau » / « a range from the network » or « tout le paquet du réseau » / « the whole pack from the network »; after the third and fourth « la voix de l’appareil » / « the device’s voice ». Also copy the line « Stockage gardé par le navigateur : oui / non / pas connu » / « Storage kept by the browser: yes / no / not known ».
     3. Row 2: go back, start a session and go through a few cards: for each card, say first whether it spoke by itself when it appeared, before you tapped anything (that is what this row checks), then tap its speakers. Open `<A>/#scenario/<ID>` (« <title> »; or the tab « Parler » / « Speak » at the bottom, then the card « <title fr> » / « <title en> » under « Au village » / « In the village » or « Au travail » / « At work ») and play it through: say whether each line of the other person spoke by itself, then tap each speaker. Open `<A>/#luisteren` (or the tab « Écouter » / « Listen »), tap the card « Comprendre » / « Understand » (« Huit phrases, aucun texte. Qu’est-ce qui a été dit ? » / « Eight sentences, no text. What was said? »): say whether each clip played by itself, then tap its round speaker or « Encore » / « Again », answer, tap « Continuer » / « Continue », and do the same for a second clip (the pass played « <clip> »; the screen draws eight clips at random). Open `<A>/#doctor`: say whether the last line names a recording (« gardé sur cet appareil ») or the device's voice.
     4. Row 3: in the conversation, at a choice, tap the turtle « Lentement » / « Slowly »: say whether the voice is slower and still clear, and copy the doctor's last line.
     5. Row 4: switch the phone to silent (the ring switch). On the doctor tap the first and the third buttons: say what you heard from each, copy the doctor's last line after each, and say whether this suits you (nothing is built either way).
     6. Row 5: switch silent off. On the doctor wait for « n sur N » with n equal to N, then turn airplane mode on. Open `<A>/#<screen>` for each speaker below (`<A>/#register` is the tab « Plus » / « More », then the tile « Standard et flamand » / « Standard and Flemish »), tap it, say what you heard; then open the doctor and copy the last line. Speakers: <one line each: screen and text>.
     7. Row 6: turn airplane mode off. Close Safari (swipe it away in the app switcher), open `<A>/#doctor` again: copy the first line and the storage line, and say whether the count is still there.
     8. Row 7: Share, « Sur l'écran d'accueil » / « Add to Home Screen »; open the app from the Home Screen (it has a storage of its own: if it shows the sign-in screen, tap « Continuer sans compte » / « Continue without an account » again, then wait for n of N again on the doctor, through Settings); repeat rows 1, 2 and 5 there, as above.
  8. When the maintainer's report comes: record it (How it ends, below).

How it ends. The run waits, push-notified, for the report and records it verbatim in the ledger, under Rulings, as this entry (the entry, not the plan file and not a commit: the repository is public and the report is free text; plan 6b's writing reads it):
```
### What the phone showed — <date>
Report, word for word: <the maintainer's text, unedited>
Row 1, the doctor's four buttons: pass|fail — <what they heard after each button; the doctor's first line; the last line each time>
Row 2, a session, a conversation, a Luisteren clip: pass|fail — <…>
Row 3, the slow button: pass|fail — <…>
Row 4, the silent switch: <what the first and third buttons did; the doctor's last line after each> (nothing is built either way: the maintainer says whether it suits them; if it does not, « design sitting before 6b: the silent switch »)
Row 5, airplane mode: pass|fail — <…>
Row 6, Safari closed and opened: pass|fail — <the count; the storage line>
Row 7, the Home Screen: pass|fail — <…>
Owed to a design sitting: <each point, one line, or « none »>
```
A row's pass or fail is the design file's own « If it fails » (`docs/superpowers/plans/2026-12-26-phase-6-design-sitting.md`, « The check that ends 6a »). Row 1 has two failures: (a) a recording that does not play, in the tab or, in row 7, from the Home Screen (the first or second button: nothing heard, or a last line that does not name the source above; row 7's « If it fails » is « As above », so each row it repeats, 1, 2 and 5, is judged from the Home Screen by that row's own cell). With (a), the entry is written whole, as the maintainer said it, and no other row of it is judged yet, (b) included: nothing of that first entry ends the run. Task 12 changes how every recording is played, so a row that passed or failed before it says nothing of the page after it: add task 12's Status row (`pending`, `engine`, `#206`) and run it through the loop; then a new preview, steps 4 to 6 again, and the whole check again by the maintainer, on the same numbered steps (step 7), on the new preview (a second entry, « What the phone showed, again »). That second entry is the one judged, row by row, by this paragraph: a recording that still does not play: « design sitting before 6b: recordings as single files », and the run ends; task 12 runs once. (b) The late voice silent (the fourth button: nothing heard, whatever the last line reads): no task 12, which cannot cure it; « design sitting before 6b: the fallback », and the run ends. The delay is no failure (the wait is set from it), and a late voice that is heard while the last line reads « pas encore démarré » / « has not started » means the browser fired no start for it: it fails no row and the entry records it as measured. Any other row failing, or a failure the design's table does not name (the third button silent, for one), is written as the maintainer said it, with « design sitting before 6b » and the point, and the run ends; so does a row 4 that does not suit them, written as they said it. All pass: the run ends. The run's last message repeats the entry row by row, says that plan 6b's writing reads it in the run's worktree, which therefore stays until that plan is written, and what comes next (a design sitting on each owed point, or plan 6b's writing); it is push-notified. Merging `phase-6a` into `phase-6` stays the maintainer's, and so does removing the D75 exception, which the last message gives as numbered steps: 1. https://vercel.com/dashboard, select the project. 2. In the sidebar, **Deployment Protection**. 3. In **Unprotected Domains**, the domain's row, its menu, **Remove**. 4. In **Reprotect Domain** enter the domain, type `reprotect my domain`, **Confirm**.

Notes:
- The gate stays `in progress` until `gh pr create` prints its first link, and is `done` once the report's entry is in the ledger (and, after a row 1 failure (a), task 12 has run). It is never delegated.
- **Not proved here.** Then's steps 1, 2, 3, 7 and 8 (a remote, `gh`, a preview, a phone); the words `pass`, `fail` and `pending` in `gh pr checks`' lines and a Vercel line among them (the four cases of step 4's wait); step 5's comparison on Vercel's own values and Vercel's answer to a Range request; the replay of one row on the preview's own host (Then step 6's last sentence); the Home Screen's own sign-in screen (row 7); the Show whole on a table of 25.
- **The proof.** `$T/proofs/fix-11-r2-a`: base `c25b166`, the patches of tasks 1 to 10 (first eight characters of their sha256: task-1 `7741020a`, task-2 `a4227d7b`, task-3 `390bec28`, task-4 `6434a71b`, task-5 `4773db64`, task-6 `6737c22e`, task-7 `e0b49ba9`, task-8 `6c59d124`, task-9 `f1ea4d0a`, task-10 `912cecef`), `sh build.sh`, one commit `build outputs`; the table of 511. `$T/proofs/fix-11-r2-b`: the same with the first five recordings of each pack (25) and their report. `$T/proofs/fix-11-r2-s4`: the first, built with `SUPABASE_URL=https://example.invalid` and `SUPABASE_ANON_KEY=x`. Edge 159, `playwright-core` 1.55.0. The Show, whole, started and waited for as Show says, on `fix-11-r2-a`: exit 0 in 770 s, two calls of the wait. It printed `built (local only)`, `recordings:true … 1; … 0; … absent`, the ledger's block of task 10, `## files` `recorded 511 … 5226036` agreeing three ways, `## pass` (`days.js` about 90 s, `rules.js` 37 s, `corners.js` 227 s, each `exit 0` with its last line and 0 problem lines), `## sweep` (460 taps, about 379 s, `EVERY TAP DOES SOMETHING`, 0), `## outside` `none` and `no attribution line`. `## phone` printed `phone.js exit 1` and three lines: `PROBLEM: row 1: rec-range: expected rec: and saw tts: for « Goeiemorgen, alles goed met u? »`, `… the recording started at rate null, expected 1`, `… the last line names source « device », expected range or whole (it read « Last sound: the device’s voice, started after 1213 ms »)`: a late start. Played as « Who judges » says (`LEARNER_PASS_ROWS=1`, twice), it exited 0 in 7 s and 4 s, `THE PHONE ROWS PLAY THROUGH`, 0 problem lines; Then step 6's replay (`LEARNER_PASS_URL`, `LEARNER_PASS_ROWS=1`) on the stand-in, twice: exit 0, 0 problem lines. Steps 4 to 6 on the stand-in (the built `dist/` served on `127.0.0.1`) with ranges: `200`; flag 1, `206 100`, `bytes 0-99/358282`; step 6 three times, exit 0 in 26, 26 and 27 s, `rec-range played source « range »` with 206; with `--no-range`: `200`, `200 358282`, step 6 exit 0 in 26 s, source `whole`. `host-11.sh` on a host reached by this machine's name serving `vercel.json`'s values: no `PROBLEM:` (an added word passed); other values: four `PROBLEM: host:` lines; a page holding `recordings:false`: the flag's line; on a server that accepts and never answers: 121 s, `audio/index.json names no pack`. Then step 4's loop on an address answering 401, its sleep shortened to 1 s in a scratch copy: five sleeps, a sixth read, then `401`. The wait on a scratch script with an earlier run's `.exit` file under the same name: it ended at once, reading the old output; after `mv` of both it ended after 5 s, reading the new one. On the table of 511 the `ID` command printed `s-buur`, the speakers `register` with « jij / je bent », « trager », « gij / ge zijt », the count command 511 (also on a line in French); the title command printed the French and English titles for `s-buur` (`scenarios.js`), `s-afspraak` (`scenarios.a1c.js`) and `s-garage` (`scenarios.a2.js`). On the table of 25 (`phone.js` alone, exit 0 in 23 s) the two `measured:` lines of row 1 printed, the `ID` command printed nothing (the case Then step 7 names), the count command 25, and the row 5 line `measured: no speaker on the screens visited has a recording in this table` in one run and `offline woorden pack overleven: rec:1 "hallo"` in another. On `fix-11-r2-s4` served on 127.0.0.1, signed out with empty storage, each of `#doctor`, `#scenario/s-buur`, `#luisteren` and `#register` showed the sign-in screen first (hash `#compte`) and, after « Continue without an account », the home screen; opened again, each showed its own screen.

- [ ] **Step 1: Write `<WS>/tmp/pr-body.md`** (a Sonnet subagent), then `<WS>/tmp/gate-11.sh` from the block above, and start it and wait for it as Show says (the first run into `<WS>/tmp/gate-11.md`).
- [ ] **Step 2: Read the Show**, closing sections first (`## phone`, `## pass`, `## sweep`, `## outside`, `## files`); a confirmed fault goes through the fix rule above, and the Show runs again as Show says (into `<WS>/tmp/gate-11-closing.md`; an earlier `gate-11-closing.md` and its `.exit` are moved aside first, by the rule under Show, and `gate-11.md` stays).
- [ ] **Step 3: Put the Ask**, with a link to the Show on the run's private page, never a path; push-notify.
- [ ] **Step 4: On yes, Then 1 to 8; on no, record it and wait.**

Done when: every section above (`## pass` included) reads as printed or its fault is fixed and the Show has run again, the answer is in Rulings, the pull request is open with its link push-notified, steps 4 to 6 read `200`, no `PROBLEM:` and the range answer, the phone check is handed over by push-notification, and the entry « What the phone showed » is in the ledger.

The run file's lines for this gate, the same word for word in the header:

```
Gate: task 11 — after 10, closing review — show: sh <WS>/tmp/gate-11.sh > <WS>/tmp/gate-11.md 2>&1 — ask: Open the run's PR, phase-6a into phase-6? — answer to: Rulings
Learner pass: gate 11 plays the branch's last commit in Edge: the Show's phone.js, days.js, rules.js, corners.js and sweep.js on the built folder, then phone.js on the pull request's preview. If a gate fix changes src/ after the gate's Show, run that Show again before the Ask, as Show says (its output <WS>/tmp/gate-11-closing.md and its .exit file beside it, any earlier ones moved aside), read its closing sections as the gate's Step 2 says, and after the pull request is open play steps 4 to 6 of Then again on the new preview before the phone check is handed over; send the maintainer a link to each Show and to the phone steps on the run's private page, never a path.
```

### Task 12: Only if the phone check's row 1 fails: the same bytes from a data: URL

Class: engine
Ticket: #206
Promises: none. It leaves: nothing; a recording that still does not play after it ends the run with « design sitting before 6b: recordings as single files » (gate 11).

Why: this task runs only on gate 11's word, never before. Gate 11's paragraph on how a row passes or fails says when: row 1 of the phone check (D89) has the maintainer tap the doctor's four buttons, and its first or second button, the stored recording or the one fetched by range, played nothing, or the doctor's last line did not name the source that button asks for, in the browser's tab or from the Home Screen (row 7 repeats row 1 there, and its « If it fails » is « As above »). The design file's own line for it is « A recording that does not play: the player tries the same bytes as a `data:` URL, and the check is made again; failing that, a design sitting (recordings as single files). » The fourth button, the late voice silent, is not this task's: the design gives it a design sitting on the fallback, and a `data:` URL cannot cure it. The set-up writes this brief to `briefs/task-12.md` only; gate 11 adds its Status row (`pending`, `engine`, `#206`) when the maintainer reports the failure. After the task the run makes a new preview, plays the learner pass on it, and has the maintainer do the whole check again, on the same numbered steps (gate 11's steps 4 to 6, then its step 7 again, and a second entry « What the phone showed, again »). This plan does not say why a `blob:` URL would fail on a phone: nothing measured it, and the design names the remedy to try. D78 holds: nobody judges how a recording sounds.

What changes: `NL.recordings.play()` gives the page's one `Audio` element `'data:audio/mpeg;base64,' + base64(bytes)` in place of `URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }))`, and nothing is revoked any more. The base64 is written in the module: the page's sandbox has no `btoa`, and the prime already writes its own. Nothing else of the player's contract moves: the fallback, the wait, the rates set after `src` and again on `playing`, `onend` once, a newer `say` winning, `stop()`, memory, `last()` and its sources, `ms`, `listen`.

Decisions this part states:
- **`has()` drops its `URL.createObjectURL` half.** It was `typeof Audio === 'function' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'` (task 5's `canPlay()`), true only where a blob URL could be built. No blob URL is built now, so the half would send a page that can play a recording to the device's voice for nothing. `canPlay()` becomes `typeof Audio === 'function'`; a test pins both sides (a page with `Audio` and no `URL.createObjectURL` plays a recording; a page with no `Audio` does not).
- **The prime shares the encoder and nothing else.** The silent WAV of the first touch stays a `data:audio/wav` URL set on the same element by the same `prime()`; only its base64 loop becomes the new `toBase64(bytes)`, which the recording uses too. The existing block « l'amorce » decodes the prime's output and pins it (60 bytes, `RIFF`, `WAVE`), so the refactor is checked by it staying green.
- **Cost.** A data: URL is 4 bytes of text for 3 of sound, plus a 23-character prefix. The largest of the 511 recordings is 32,601 bytes (the longest `length` field of `audio/index.json`, « Ik breng mijn telefoon terug: … »), so its URL is 43,491 characters; the 511 average 10,227 bytes. The element holds one URL at a time. Memory (the last 50 recordings) keeps bytes, never URLs.
- **What no test sees.** (1) Nothing measured why a blob URL fails on the phone, so that a data: URL cures it is unproven: the phone check is the proof. (2) The 25 recordings of the replay's `audio/` show nothing of the 511 (the longest, 32,601 bytes, is not among them): the longest of the table at hand is played in `test/player.js`, and the pass in Edge plays the table at hand: the 511, whose test sentence the doctor's two recorded buttons play, or the replay's 25, where they are disabled and the recording plays through row 2 (Step 6). (3) A sound's `playing`, `ended` and `error` events reach the page by `el.src === p.url`, read when the event is handled, with `p` the play that is live. The code gives no moment at which that holds for a play whose sound is not the one on the element: `p.url` is set in the same turn as `a.src`, and before that it is `null`, so an event handled between `say()` and the arrival of the bytes matches nothing, with a blob URL as with a data: URL, the same text twice in a row included. What the comparison cannot do, with either kind of URL, is tell an event queued by the previous play from one of the live play once the new `src` is set, since both read the same `el.src`; what drops such an event is the browser, when `src` is set (the HTML standard's media element load algorithm removes the element's queued event tasks, and runs again for a `src` set to the text it already holds). The fake `Audio` fires no event by itself and drops none, so no suite can see it: the phone check does, and the pass in Edge.

Files:
- Modify: `src/core/recordings.js` (`canPlay`, `release`, the `createObjectURL` line of `play()`, `silentWav` and a new `toBase64` beside `B64`), `test/lib/browser.js` (`fakeRecordings`: the double reads a `data:audio/mpeg;base64,` URL's bytes and type; opt-in under `opts.recordings` like the rest, G43), `test/player.js` (existing checks, one new block, one new check in the block « l'amorce »).
- Rebuilt and committed: `index.html`, `artifact.html` (`sh build.sh`, local-only build).
- `test/store.js` is not edited: its three `el.plays[0].bytes` reads hold through the double. It is run.
- Read by `test/smoke.js`: `src/core/recordings.js`, `test/lib/browser.js`, `test/player.js` (what it asks of them is in Notes, and Step 6 says the implementer does not run it). `test/run-all.sh`, `build.sh` and `sw.js` gain no change. No doc changes either (Notes).

Interfaces:
- Consumes: task 5's `NL.recordings` (`play`, `has`, `prime`, `last`), task 6's `NL.packs.stored`, task 7's `opts.range` and `listen`; `test/lib/browser.js`'s `fakeRecordings` (`urls`, `revoked`, `types`, `elements[].plays[]`).
- Produces: no new export. `play()` gives `el.src` the text `data:audio/mpeg;base64,<base64 of the recording's bytes>` and `fakeRecordings`' element `bytes` and `plays[].type` read it back (`'audio/mpeg'` from the prefix; the prime's WAV still gives `null` for both).

Notes:
- Comments are French, as `recordings.js` and `browser.js` are. `test/smoke.js` asks of the first two files (its check « syntax »): no `var`, no `?.`; and of `test/player.js` (its block « suites »): no click built by hand (« builds a click by hand; use B.tap »), no `runInContext` and its kin, no tag-stripper, no second fake Supabase. This task adds none.
- The suite that exists to see this task is `test/player.js`; `test/store.js`, `test/recordings.js`, `test/firstrun.js`, `test/screens.js` and `test/tools/learner-pass.js` are run to show that nothing else moved (the doubles are opt-in, G43). `.cache` and `tools/audio/node_modules` are not needed by any of them.
- No doc changes. A search of the tracked files outside `src/`, `test/`, `audio/` and the two built pages for `blob` and `createObjectURL` finds no sentence that says a recording plays from a blob URL: `TESTING.md`'s line on the doubles lists what the page is given (`Range`, `Blob`, `URL`, a separate `Audio`), and all of it is still given; the other hits are links, the vendored library and older plans.
- Every claim of this part about what the code does is pinned by a check of `test/player.js` or `test/store.js`, each seen red on a mutant of the code: `has()` asks for `Audio` only (the old condition back, and `canPlay` always true); no blob URL is made and nothing is revoked (a `createObjectURL` call added, a `revokeObjectURL` added to `release`); the prime shares `toBase64` and its URL stays `data:audio/wav` (the prime's mime changed); the double reads a `data:audio/mpeg;base64,` URL's bytes and type and gives `null` for the prime's WAV (the regex widened; the type given to every `data:` URL; the bytes read given up, which also reddens three reads of `test/store.js`); the padding for the three remainders (each `'='` taken out in turn); the mime of the recording's URL (`audio/mp3`). The figures of Cost (511 recordings, 5,226,036 bytes, mean 10,227, largest 32,601 bytes, 43,491 characters) are counted on `audio/index.json` of the run's tree and pinned by no test, because the replay's `audio/` holds 25.
- **The proof.** Two copies, on the performance threads, beside a full suite and other work of this writing. `$T/proofs/fix-12-r6-a` holds the run's table (511 recordings): the base `c25b166` with the patches of tasks 1 to 10 applied (`task-9.patch` sha256 `f1ea4d0a…`, `task-10.patch` `912cecef…`), then this commit, made from this text by a script that applies Steps 2 to 4 (its three files equal byte for byte to the patch's): `test/player.js` 237 checks before and 248 after, `15 ÉCHEC(S) sur 243` on the old `recordings.js` after Step 3 (the longest recording, 32,601 bytes, `FAIL: le plus long enregistrement (32601 octets) …` among the 15), the encoder mutation of Step 4 `1 ÉCHEC(S) sur 248`; `test/store.js` 107; `test/recordings.js` 60; `test/screens.js` 1125; `test/firstrun.js` clean; `test/tools/learner-pass.js` 85 checks; the pass in Edge (`phone.js`) 26 s, exit 0, `THE PHONE ROWS PLAY THROUGH`, no `PROBLEM:` line, `rec-stored` and `rec-range` printing `rec:1`; row 1 alone with `LEARNER_PASS_ROWS=1` 5 s, the same end. `$T/proofs/fix-12-r6-b` holds the replay's table (25 recordings, the first five of each pack): the replay's chain at task 10's commit, then Steps 1 to 7 played from this text on a branch of its own: Step 1 `237` and `107`, `grep -c` `2`; Step 2 the same two lines; Step 3 the 15 `FAIL:` lines of the list (the longest recording, `13636 octets`) and `15 ÉCHEC(S) sur 243`; Step 4 `248`, `107`, `grep -c` `0`, the encoder mutation `2 ÉCHEC(S) sur 248` and the double's mutation `1 ÉCHEC(S) sur 248`; Step 5 `built (local only) index.html (`, `ENREGISTREMENTS CONFORMES` (15 s), `FIRST RUN IS CLEAN`, `SCREENS OK` (9 s), `LEARNER PASS TOOLS OK`; Step 6 24 s, exit 0, `THE PHONE ROWS PLAY THROUGH`, no `PROBLEM:` line, row 1 holding the `measured:` line and no `rec-stored` or `rec-range` line; Step 6 was then played again on `$T/proofs/fix-12-r7-a` (the same chain and the same commit, on the performance threads, beside a full suite and other work of this writing): five whole passes of 23 to 24 s, each exit 0 with the last line `THE PHONE ROWS PLAY THROUGH` and no `PROBLEM:` line, each with row 1 holding the `measured:` line and no `rec-stored` or `rec-range` line, row 2's session line giving 4, 6, 8, 10 and 11 by recording (never 0), row 5 printing one `offline … rec:1` line in two of the five and the `measured: no speaker …` line in the other three; row 1 alone and row 5 alone each exit 0 with the same last line, row 5 alone the `measured: no speaker …` line; Step 7 `git status --short` the five paths. Neither pass printed a line that expected `rec:` and saw `tts:`. `test/smoke.js` first lines (`timeout 120`) on the second: the `syntax` and `suites` lines, no `FAIL`; the whole run, on the earlier form of this commit, ended `ALL CHECKS PASSED`. `.cache` and `tools/audio/node_modules` exist in neither copy, and nothing of this task reads them (G41).

**Blocks.** Every code block of Steps 2 to 4 sits in a list item and carries the list's spaces: two in Steps 2 and 3, four in Step 4 (a bullet's two and its sub-item's two). Take those spaces off every line of the block, keep the block's own inner indentation, and give every line of it the indentation of the line it follows: two spaces after `let blobs = 0;` (Step 2), none at the top level of `test/player.js` (3a and 3c), two inside a block of `test/player.js` (3d and 3e), two for `function toBase64` and the comment above it after `const B64 = …` (Step 4). A line or fragment replaced in place keeps the indentation of the line it replaces; a comment added above a line takes that line's. An empty line inside a block stays empty: no spaces are added to it. The block added in 3c is followed by one empty line; every other block of Steps 2 to 4 is followed by no empty line and preceded by none that the text does not give. No block has another indentation.

- [ ] **Step 1: The base.** From the repository root: `node test/player.js . | tail -1` prints `TOUT PASSE : <N> vérifications`, and `node test/store.js . | tail -1` prints `TOUT PASSE : <M> vérifications`. Write both lines to `<WS>/tmp/t12-base.txt`; Steps 2 to 4 compare with it. Then `grep -c "createObjectURL" src/core/recordings.js` prints `2`.

- [ ] **Step 2: The double reads a data: URL.** In `test/lib/browser.js`, inside `fakeRecordings`, after the line `let blobs = 0;`, add:
  ```js
  /* Une URL data:audio/mpeg;base64,… : le type de son préfixe et les octets qu'elle porte ; toute autre (le WAV de l'amorce) n'en donne pas. */
  const MP3URL = /^data:(audio\/mpeg);base64,/;
  const dataType = u => { const m = MP3URL.exec(u); return m ? m[1] : null; };
  const dataBytes = u => (MP3URL.test(u) ? Buffer.from(u.replace(MP3URL, ''), 'base64') : null);
  ```
  In the `Audio` double, `get bytes()` becomes `return R.urls.get(this._src) || dataBytes(this._src);` and, in `play()`, `type: R.types.get(this._src) || null` becomes `type: R.types.get(this._src) || dataType(this._src)`. In the comment above `fakeRecordings` (each line keeps its indent), the two lines ending `bytes (derrière l'URL blob, null` and beginning `pour un data:), playbackRate, …` become one ending `bytes (derrière l'URL blob ou data:audio/mpeg;base64,` and one beginning `; null pour le WAV de l'amorce), playbackRate, …` (the rest of each line as it was); and the line `Blob derrière l'URL), refuse (vrai :` becomes `Blob derrière l'URL, ou celui qui préfixe l'URL data:), refuse (vrai :`. Nothing else of the file changes: no existing suite sees a difference. Run `node test/player.js . | tail -1` and `node test/store.js . | tail -1`: the same two lines as `<WS>/tmp/t12-base.txt`.

- [ ] **Step 3: The tests, red.** In `test/player.js`:
  a. After `const same = …` add, as two lines:
  ```js
  /* Les octets d'un enregistrement arrivent à l'élément par une URL data: (tâche 12), jamais par une URL blob. */
  const MP3 = /^data:audio\/mpeg;base64,/;
  ```
  b. Change these existing checks (each a fragment replaced inside its `ok(...)`; the message keeps its place):
  | block, old | new |
  |---|---|
  | `un enregistrement quand il y en a un`: `/^blob:/.test(el.plays[0].src)` | `MP3.test(el.plays[0].src)`; the message of the next check `'le type du Blob joué : '` becomes `'le type de l\'URL data: jouée : '` |
  | same block: `ends === 1 && B.recordings.urls.size === 0, 'à la fin : onend ' + ends + ' fois, ' + B.recordings.urls.size + ' URL vivante(s)'` | `ends === 1, 'à la fin : onend ' + ends + ' fois'` |
  | `le repli`: `plays.length === 0 && B.recordings.urls.size === 0, 'fetch '` | `plays.length === 0, 'fetch '` |
  | `le repli`: `el.paused && B.recordings.urls.size === 0, 'attente écoulée : '` | `el.paused, 'attente écoulée : '` |
  | `un seul son à la fois`: `el.plays.length === 1 && B.recordings.urls.size === 1, 'deux touchers : ' + el.plays.length + ' son(s), ' + B.recordings.urls.size + ' URL'` | `el.plays.length === 1 && MP3.test(el.src), 'deux touchers : ' + el.plays.length + ' son(s)'` |
  | same: `el.plays[3].rate === 0.62 && B.recordings.urls.size === 1, 'le bouton lent : ' + el.plays.length + ' son(s), ' + B.recordings.urls.size + ' URL, débit '` | `el.plays[3].rate === 0.62 && MP3.test(el.src), 'le bouton lent : ' + el.plays.length + ' son(s), débit '` |
  | same: `el.paused && B.recordings.urls.size === 0 && B.heard()` | `el.paused && B.heard()` |
  | same: `ok(el.paused && B.recordings.urls.size === 0, 'stop() n\'arrête pas l\'enregistrement')` | `ok(el.paused, 'stop() n\'arrête pas l\'enregistrement')` |
  | `l'amorce`: `q.src === src && /^blob:/.test(q.src)` | `q.src === src && MP3.test(q.src)` |
  | `un appareil sans voix`: `ok(el.paused && B.recordings.urls.size === 0, 'sans voix d\'appareil` | `ok(el.paused, 'sans voix d\'appareil` |
  | the helper `const blobs = el => el.plays.filter(p => /^blob:/.test(p.src));` and its calls `blobs(` (the doctor's blocks, `opts.range`) | `const mp3s = el => el.plays.filter(p => MP3.test(p.src));` and `mp3s(` |
  These checks said « no live blob URL after a sound »; with no blob URL made they would pass whatever the player did, so the clause goes and the new block below pins it.
  c. Before the block `un appareil sans voix`, add the following block, followed by one empty line (the empty line stands between its last line `});` and the line `block('un appareil sans voix`):
  ```js
  block('les octets passent par une URL data: : base64 écrit dans la page, aucune URL blob, sans URL.createObjectURL (tâche 12)', async () => {
    const B = await ready();
    /* Tous les textes des faux paquets : des longueurs qui laissent 0, 1 ou 2 octets au dernier groupe de trois (le bourrage). */
    const all = TEXTS.concat(MANY);
    let wrong = [], seen = {};
    for (const t of all) {
      B.say(t); await flush();
      const el = B.recordings.elements[0], p = el.plays[el.plays.length - 1];
      const want = 'data:audio/mpeg;base64,' + FIX.bytes[t].toString('base64');
      if (p.src !== want || p.type !== 'audio/mpeg' || !same(p.bytes, FIX.bytes[t])) wrong.push(t);
      seen[FIX.bytes[t].length % 3] = true;
    }
    ok(wrong.length === 0 && Object.keys(seen).length === 3, 'le base64 de la page n\'est pas celui de Node (ou un reste manque aux longueurs) : ' + JSON.stringify(wrong.slice(0, 3)) + ', restes ' + Object.keys(seen));
    /* Aucune URL blob n'est faite, ni gardée ni révoquée, après une fin, un say plus récent, un échec et stop(). */
    const el = B.recordings.elements[0];
    el.start(); el.finish();
    B.say('hallo'); B.say('goeiedag'); await flush(); el.start();
    B.recordings.fail.pack = '404'; B.say('Ik heet Tom.', { rate: 0.62 }); await flush(); B.recordings.fail.pack = null;
    B.NL.speech.stop(); B.say('hallo'); await flush(); B.NL.speech.stop();
    ok(B.recordings.urls.size === 0 && B.recordings.revoked.length === 0, 'une URL blob a été faite : ' + B.recordings.urls.size + ' vivante(s), ' + B.recordings.revoked.length + ' révoquée(s)');
    /* Une page avec Audio et sans URL.createObjectURL joue l'enregistrement : has() ne l'exige plus. */
    for (const URLX of [undefined, {}]) {
      const C = await ready();
      C.ctx.URL = URLX;
      ok(C.NL.recordings.has('hallo') === true, 'has() demande encore URL.createObjectURL (URL ' + JSON.stringify(URLX) + ')');
      const e = await started(C, 'hallo');
      ok(e.plays.length === 1 && MP3.test(e.plays[0].src) && same(e.plays[0].bytes, FIX.bytes.hallo) && C.heard().length === 0, 'sans URL.createObjectURL, l\'enregistrement ne joue pas : ' + e.plays.length + ' son(s), ' + JSON.stringify(C.heard()));
      e.start(); e.finish();
      ok(C.NL.recordings.last().source === 'range', 'sans URL.createObjectURL, last() : ' + JSON.stringify(C.NL.recordings.last()));
    }
    /* Sans Audio, has() est faux : la voix de l'appareil parle. */
    const D = await ready();
    D.ctx.Audio = undefined;
    ok(D.NL.recordings.has('hallo') === false, 'has() est vrai sans Audio');
  });
  ```
  d. In the block `le vrai audio/ : le premier texte de index.json …`, after its last `ok(...)` line, add (the longest recording, chosen from `index.json` at run time, so the replay's 25 and the run's 511 both hold):
  ```js
  /* Le plus long : l'URL entière est celle que Node écrit, et la plage rendue a la longueur de index.json. */
  let big = null;
  ix.packs.forEach(p => p.recordings.forEach(x => { if (!big || x[2] > big.r[2]) big = { p, r: x }; }));
  const bw = fs.readFileSync(path.join(dir, big.p.file)).subarray(big.r[1], big.r[1] + big.r[2]);
  const E = await started(B, big.r[0]);
  const last = E.plays[E.plays.length - 1];
  ok(bw.length === big.r[2] && last.src === 'data:audio/mpeg;base64,' + bw.toString('base64'), 'le plus long enregistrement (' + big.r[2] + ' octets) : l\'URL data: n\'est pas le base64 de ses octets');
  ```
  e. In the block `l'amorce : le premier toucher seulement …`, after the line that begins `ok(el.plays[0].src !== b64 && wav.length === 60`, add (the double gives the prime's WAV neither bytes nor a type, so a double that reads every `data:` URL is seen):
  ```js
  ok(el.plays[0].bytes === null && el.plays[0].type === null, 'le double donne des octets ou un type au WAV de l\'amorce : ' + el.plays[0].type);
  ```
  Run `node test/player.js . | grep "FAIL\|ÉCHEC"`. It must print 15 `FAIL:` lines and the last `15 ÉCHEC(S) sur <the base's N plus 6>`: the lines that begin `les octets joués ne sont pas ceux de la plage`, `deux touchers : 1 son(s)`, `le bouton lent : 4 son(s), débit 0.62`, `l'amorce a coupé l'enregistrement qui joue : blob:rec-1`, `le base64 de la page n'est pas celui de Node`, `une URL blob a été faite : 0 vivante(s), 58 révoquée(s)`, `has() demande encore URL.createObjectURL (URL undefined)`, `les octets passent par une URL data: …` (a `TypeError … reading 'plays'` from the block, the page having played nothing), `le plus long enregistrement (<n> octets) : l'URL data: n'est pas le base64 de ses octets`, `gardé : les octets joués ne viennent pas du paquet gardé`, `par plage : 1 plage(s) demandée(s), 0 son(s)`, `gardé après plage`, `le paquet gardé, le bouton ne joue pas`, `la plage sans Cache Storage : Last sound: a range from the network, started after 0 ms` and `les octets de la plage`. Their count and the 58 come from this copy's fixtures; the red is the old `recordings.js` answering with blob URLs.

- [ ] **Step 4: The player.** In `src/core/recordings.js`:
  - `canPlay` becomes `const canPlay = () => typeof Audio === 'function';`, with, on the line above it, the comment `/* Les octets arrivent à l'élément par une URL data: écrite ici : il ne faut que Audio, ni Blob ni URL blob. */`. That comment must not name the method `createObjectURL`: the grep below counts the word.
  - In `release(p)` delete the line `if (p.url) { try { URL.revokeObjectURL(p.url); } catch (e) {} p.url = null; }`. `p.url` stays what `play()` set: the element's `playing`, `ended` and `error` handlers compare `el.src` with it only while `p` is live.
  - In `play()`, `p.url = URL.createObjectURL(new Blob([r.bytes], { type: 'audio/mpeg' }));` becomes `p.url = 'data:audio/mpeg;base64,' + toBase64(r.bytes);`.
  - After `const B64 = …` add (the prime's base64 moves here, and pads: `=` for the one or two bytes a last group lacks):
    ```js
    function toBase64(b) {
      const out = [];
      for (let i = 0; i < b.length; i += 3) {
        const n = (b[i] << 16) | ((i + 1 < b.length ? b[i + 1] : 0) << 8) | (i + 2 < b.length ? b[i + 2] : 0);
        out.push(B64[n >> 18] + B64[(n >> 12) & 63] + (i + 1 < b.length ? B64[(n >> 6) & 63] : '=') + (i + 2 < b.length ? B64[n & 63] : '='));
      }
      return out.join('');
    }
    ```
    with, on the line above `function toBase64`, the comment `/* Le base64 des octets, écrit ici : le bac à sable de la page n'a pas btoa. Sert l'amorce et les enregistrements. */`. In `silentWav()`, the six lines from `let s = '';` to `return 'data:audio/wav;base64,' + s;`, both included (between them the `for (let i = 0; i < b.length; i += 3) {` loop, its two lines and its closing `}`), become the one line `return 'data:audio/wav;base64,' + toBase64(b);`, at the indentation of `let s = '';`. This is a refactor of the prime's encoding (the block « l'amorce » is its check).
  Run `node test/player.js . | tail -1`: `TOUT PASSE : <N plus 11> vérifications`. `node test/store.js . | tail -1`: the line of `<WS>/tmp/t12-base.txt`. `grep -c "createObjectURL" src/core/recordings.js` prints `0`. Red mutation of the encoder, undone in the same step: in `toBase64` change the two `'='` to `''`; `node test/player.js .` prints `FAIL: le base64 de la page n'est pas celui de Node …` and `1 ÉCHEC(S) sur <N plus 11>`, or, when the length of the table's longest recording is not a multiple of 3 (the 511's longest, 32,601 bytes, is a multiple), that line and `FAIL: le plus long enregistrement (<n> octets) : l'URL data: n'est pas le base64 de ses octets` and `2 ÉCHEC(S) sur <N plus 11>`; put the `'='` back and run it again for the green line. Second red mutation, of the double, undone the same way: in `test/lib/browser.js` change `audio\/mpeg` of `MP3URL` to `audio\/[a-z]+`; `node test/player.js .` prints the one `FAIL: le double donne des octets ou un type au WAV de l'amorce` line and `1 ÉCHEC(S) sur <N plus 11>`.

- [ ] **Step 5: The suites that read what changed, one at a time.** `sh build.sh`: the last line starts `built (local only) index.html (`. Then each in the foreground: `node test/recordings.js . | tail -1` (`ENREGISTREMENTS CONFORMES`), `node test/firstrun.js . | tail -1` (`FIRST RUN IS CLEAN`), `node test/screens.js . | tail -1` (ends `SCREENS OK`), `node test/tools/learner-pass.js . | tail -1` (ends `LEARNER PASS TOOLS OK`). `test/screens.js` and `test/firstrun.js` use the older `blobs` and `media` doubles, which this task leaves alone.

- [ ] **Step 6: The learner pass in Edge.** From the repository root, in the foreground: `LEARNER_PASS_CHANNEL=msedge timeout 600 node tools/learner-pass/phone.js > <WS>/tmp/t12-phone.txt; echo "exit=$?"` prints `exit=0`, and `tail -1 <WS>/tmp/t12-phone.txt` is `THE PHONE ROWS PLAY THROUGH`. What row 1 of that file holds depends on the table. A table that holds the doctor's test sentence gives two lines beginning `  rec-stored: rec:1 ` and `  rec-range: rec:1 `. A table that does not gives the line `  measured: the table holds no recording of the test sentence: rec-stored and rec-range are disabled and do nothing, rec-device and rec-late speak as usual`, no `rec-stored` or `rec-range` line and no `PROBLEM:`: the recording then plays through the changed player in row 2, whose session line (`  session: <cards> cards, <sounds> sounds, <r> by recording, <d> by the device's voice`) gives an `<r>` above 0. Row 5 prints lines such as `  offline <screen> pack <pack>: rec:1 "<text>" (source stored, <n> ms)` only when a speaker on its screens holds a recording that the session has not played; otherwise, and always when row 5 is played alone (it uses the screens the earlier rows visited), it prints `  measured: no speaker on the screens visited has a recording in this table: nothing is tapped offline`, which is no fault. The pass logs a `rec:` line whenever the page's element fires `playing`, whatever the scheme of the URL, so the pass needs no change. On the performance threads, beside a full suite and other work, it took 26 s on a table that holds the test sentence and 24 s on one that does not. A run with no fault can still end with a line `PROBLEM: row <n>: … expected rec: … and saw tts: …` and exit 1: the page hands a text to the device's voice when its recording has not started within its own wait of 1.2 s, and a headless browser sometimes starts a sound later than that. A recording that never starts would print the same line at every play, so play that row again alone, twice (`LEARNER_PASS_ROWS=<n> LEARNER_PASS_CHANNEL=msedge timeout 600 node tools/learner-pass/phone.js > <WS>/tmp/t12-phone-row<n>.txt; echo "exit=$?"`, the second output to `<WS>/tmp/t12-phone-row<n>-again.txt`): the same line (the same button's, the same words) in both replays is a fault of this change, so the task stops and the implementer reports the lines; a replay that ends in a stack trace and no verdict is no run, and is played again; a replay without it shows a late start, so the first run's line goes in the task's log entry and the step goes on, reading row 1's two lines in the replay's file if the late start was in row 1. A late start of `rec-stored` or `rec-range` in row 1 prints, for the same button, two more lines beside that one, `… the recording started at rate null, expected 1` and `… the last line names source « device », expected …`: the three are that one late start, and the replays of row 1 judge them together. Any other `PROBLEM:` line, or a crash of the first run of the whole pass, stops the task. The pass needs its package, `tools/learner-pass/node_modules`: it is in the workspace from the step of the learner-pass task that gives `cd tools/learner-pass && npm ci --ignore-scripts` when `ls tools/learner-pass/node_modules/playwright-core/package.json` finds nothing, and gate 11's Show played the pass there before this task; if node still cannot find `playwright-core`, run that same `npm ci --ignore-scripts` in `tools/learner-pass`. `test/smoke.js` is not run here (C32): it can take more than the ten minutes of a foreground command (on this desktop, 944 s in one measurement and 381 s in another), it is the suite's, and what it asks of the three files is in Notes.

- [ ] **Step 7: Commit.** `git status --short` lists `index.html`, `artifact.html`, `src/core/recordings.js`, `test/lib/browser.js` and `test/player.js`, and nothing else. `git add src/core/recordings.js test/lib/browser.js test/player.js index.html artifact.html`, then commit with the message `feat(audio): the player hands the same bytes to its Audio element as a data: URL written in code, in place of a blob URL; has() no longer needs URL.createObjectURL; the fake browser reads a data:audio/mpeg URL's bytes and type (#206)`.

Done when: `src/core/recordings.js` builds no blob URL and revokes none (`grep -c createObjectURL` prints 0) and gives the element `data:audio/mpeg;base64,…` for every recording, `has()` asks for `Audio` only, and `silentWav()` and the recordings share `toBase64`; `test/lib/browser.js` reads a `data:audio/mpeg;base64,` URL's bytes and type; `test/player.js` holds the new block, the changed checks and the new check of « l'amorce », and prints `TOUT PASSE`, red on the old `recordings.js` with the 15 lines of Step 3; `test/store.js`, `test/recordings.js`, `test/firstrun.js`, `test/screens.js` and `test/tools/learner-pass.js` pass unchanged; the pass in Edge ends `THE PHONE ROWS PLAY THROUGH` with exit 0, or Step 6's late start is in the task's log entry; the commit holds exactly the five paths of Step 7, the two built pages included. After it the run builds a new preview and gate 11 plays it again (steps 4 to 6, then row 1 by the maintainer).
