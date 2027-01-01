# Vlaams

Flemish Dutch for French speakers. One static page, no runtime dependencies, no bundler.
Deployed on Vercel from `main`; progress syncs to Supabase.

Written in English because every agent-facing doc here is. The app's own text and most
code comments are French — match the file you're editing.

## Build

`build.sh` concatenates the files listed in its `SRC` variable into `index.html` and
`artifact.html`. The order in `SRC` is the only thing that sequences the code: a new
source file that isn't listed there loads nothing, and nothing says so.

`index.html` is built with `recordings:true` in its `NL_CONFIG` and plays the recordings
under `audio/`, which the build copies into `dist/`; `artifact.html` has no `NL_CONFIG` and
keeps the device's voice. Each page is written whole to a temporary name, and both are moved
into place only when both are complete: a build that cannot read a listed source stops with
an error and leaves both pages as they were (#170).

`index.html` and `artifact.html` are **committed build outputs**. After changing anything
under `src/`, run `sh build.sh` and commit both.

## Tests

`sh test/run-all.sh` runs everything, and it is the same list CI runs. A new test file
goes in that list or it never runs. `TESTING.md` says what each suite covers — and what
the suite cannot see. The learner pass (`tools/learner-pass/`) is not in that list: it plays the
built folder in a real browser, or, with `LEARNER_PASS_URL`, a page already online.

The suites run several at once, `JOBS` of them: the machine's cores, eight at most; `JOBS=1` runs
them one after the other. A line says when each finishes, and their outputs come at the end, in
the list's order. So a suite writes nothing in the repository, and shares no temporary folder with
another. The suite takes about twenty-five minutes on the maintainer's desktop when nothing
else runs (`test/lang.js` alone is that long), and up to seventy beside a making of the recordings.

While working, run the one file you are changing, for example `node test/engine.js .`. A new suite
loads the app through `test/lib/browser.js` and answers exercises through `test/lib/answer.js`, as a
learner would. Grading through `NL.srs.grade()` directly is for `test/engine.js`, the scheduler's
own suite; the older `test/smoke.js` and `test/sync.js` do it too. Any suite may call
`NL.srs` to set up or read state, as `test/pace.js` calls `compose()` and `needsVoice()`.

Every fix leaves a test that fails on the old code. Write it, watch it fail, then fix it.
A refactor (a name, a layout, a duplicate folded, a repeated run removed) changes no
behaviour, so no test can fail on the old code: the suite staying green is its check.

## Running a plan

A plan runs with `docs/agents/plan-runs/`. Each sitting is a new session started with the
prompt in `run-controller.md`: never `--resume` a run. The run controller hands one task at
a time to a task controller and reads only the ledger's status table and rulings, and
returns of at most 10 lines. Every task in a plan carries `Class: engine`,
`Class: mechanical` or, in a one-session run, `Class: fan-out` or `Class: gate`, which
sets the models. Design never happens inside an implementer: it
goes to a design sitting (`design-sitting.md`). A plan of about fifteen tasks or fewer,
whose rulings the maintainer leaves to the run controller, runs as one session, with a
drafting lane beside the code lane (`one-session.md`); a longer plan, or one whose rulings
the maintainer answers, runs in sittings.

## Conventions you can't infer from the code

- User-facing text lives in `src/core/fr.js` and `src/core/en.js`, under the same keys; `test/lang.js`
  fails the build if one lacks a key or a screen mixes languages.
- Meanings and prose are read through `NL.gloss`; the display language through `NL.lang`.
- Storage keys keep their spelling: `vlaams-onderweg`, `vlaams/fallback`,
  `vlaams/outbox`, `vlaams/owner`, `vlaams/errors` (the local error log) and
  `vlaams/noaccount` (« continue without an account »). Renaming one orphans every
  database already on a device and every backup already written.
- The same goes for **field names inside a stored record** — `stage`, `due`, `interval`,
  `ease`, `reps`, `lapses`, `said`, `retired`, `base`, `folded`, and `displayLang` in the
  stored meta. Records are stored and synced whole, so a rename orphans them exactly as a key
  rename would (a missing `displayLang` means English: renaming it puts every learner back in
  English without a word; a missing `folded` means a record not yet folded: renaming it folds
  every word listed in two units again, over the misses made since, ADR 0006). `GLOSSARY.md`
  says to call a stage a **rung** in prose and in new names; it is not an instruction to
  rename the stored field.
- `const`, or `let` where it changes; no optional chaining (`test/smoke.js` checks both).
  Arrows for short helpers and callbacks, `function` declarations for longer named
  functions; existing code is not converted.
- The repo is **public**. Personal data stays out of tracked files; content personalises
  through `{naam}`, `{stad}` and `{bedrijf}`, substituted once at load.
- `SUPABASE_URL` and `SUPABASE_ANON_KEY` must exist for **Production and Preview**.
  Without them `build.sh` ships the local-only page and sync quietly does nothing.
- The Supabase anon key is public by design; row-level security protects the data.
- One function decides what a session contains, `NL.srs.compose()`, and it takes new items
  out before reviews. The home screen and the session both ask it. A second calculation
  anywhere is the fault phase 1 removed.
- Before touching a reset, `resetAt`, `base`, `ENGINE_EPOCH` or sync, read ADR 0006: the server's
  `keep_reset` trigger enforces part of it, and `ENGINE_EPOCH` must stay a fixed date.
- `said` on a stored record is what makes an item's first spoken exercise certain. That
  exercise never moves the item's rung: a written one, later in the same session, decides.
  « Je ne peux pas parler » lives in the running session and is deliberately not a
  setting. Issue #12 says why, for all three.
- Eight tables under `src/content/` are written by a kind's Merge (`tools/content/merge.js`)
  from accepted rows: `be.js` (kind `flemish`, whose Merge also adds a line to
  `test/data/flemish.tsv` for each new form OpenTaal lacks), `sourced.js` (`examples`, which
  also rewrites `docs/attribution/tatoeba.tsv`, and `examples-gen`), `open.phrases.js` and
  `open.js` (`open`), `notes.js` and `also.js` (`explanations-be`, `explanations`), and
  `decoys.js` (`explanations-be`), and `texts.js` (`texts`). Each is keyed by an item's Dutch as
  its first listing writes it, tokens unfilled, except `open.js`: the tasks of the grammar rules,
  A1's and A2's, keyed by rule id (`g-v2`), which the app reads as `NL.content.openTasks`; and `texts.js`:
  the texts of *Lezen*, one per unit, A1's and A2's, keyed by unit id (`overleven`), which the app reads as
  `NL.content.unitTexts`, at least 100 words from unit 35, 80 from unit 7, 40 before (`test/lib/texts.js`). Change an entry through its kind's
  rows, not by hand: a hand edit leaves no row behind it, and the next Merge of that item
  writes over it. The nine tasks of units 1 to 12 in `open.js` were written by hand, and have rows now: a Split
  of the `open` kind cuts one only when it is named, and its row carries `current`, the task as the table holds it
  (`test/tools/fanout.js`). Check reads the row and `current` by the same rules and leaves out each reason
  `current` already gives, so a correction may keep an old fault and adds none.
  The Merges of the `words` and `words-a2` kinds
  (`tools/content/kinds/words.js`, `words-a2.js`, both built by `tools/content/lib/words.js`) each write another file
  whole: `src/content/lexicon.a1c.js`, the units 13 to 34, and `src/content/lexicon.a2.js`, the units 35 to 56, with
  their words, from the kind's `UNITS` and the accepted rows. Each appends the new words' lines to `test/data/ids.tsv`;
  `words-a2`'s also adds a line to `test/data/flemish.tsv` for each Flemish form its units assume (`stoemp`,
  `speculoos`).
  The same rule: a word changes through its rows, and never to another Dutch word, its article included. A merged
  word is corrected from the course itself, with no old workspace: a Split that names its course id (`lichaam:w12`)
  cuts it with `current`, the word as the course holds it, in the batch of its unit. Check refuses a changed `nl` or
  `art`, and Merge rebuilds the file from the course with the corrected word in its place, leaving `ids.tsv` and
  `flemish.tsv` alone. A Merge refuses a word the course holds neither as `current` nor as the corrected row, so a second correction
  starts from a new Split (`docs/agents/plan-runs/design-sitting.md`).
  A merged sentence and a merged phrase are corrected the same way. Split of `examples` cuts a named word whose
  sentences are in `sourced.js`, with `current`, and always offers the Tatoeba sentences it holds among the candidates;
  a word whose sentences are written by hand in `examples.js` is not cut. Split of `examples-gen` cuts a named word
  only when all its sentences are `gen`, and also needs the word in the kind folder's `named.txt`. Split of `phrases` and `phrases-a2` cuts a named unit that has its phrases,
  with `current`, and Check keeps each phrase's `nl`, `src` and place; Merge rewrites only that unit's lines of the credit
  file. Each of these Merges, and those of `open`'s rules and of `texts`, refuses an entry the course holds neither as `current` nor as the corrected one. A side the course writes or
  edits takes the curved apostrophe « ’ » and Check refuses « ' »; a side equal to Tatoeba's text keeps its own.
  The Merges of the `grammar` and `grammar-a2` kinds (`tools/content/kinds/grammar.js`, `grammar-a2.js`, both built
  by `tools/content/lib/grammar.js`) also each write a file whole: `src/content/grammar.a1c.js`, the 13 rules
  that `src/content/grammar.js` lacks, and `src/content/grammar.a2.js`, the 29 rules of units 35 to 55, from the
  kind's `RULES` and the accepted rows; the page lists each on its unit at load. A rule changes through its row,
  and its id never changes; a merged one has no path yet, its Split does not cut it.
  The Merges of the `scenarios` and `scenarios-a2` kinds (`tools/content/kinds/scenarios.js`, `scenarios-a2.js`,
  both built by `tools/content/lib/scenarios.js`) likewise write `src/content/scenarios.a1c.js` and
  `src/content/scenarios.a2.js` whole, from the kind's `CONVERSATIONS` and the accepted rows: A2's four
  conversations, open from the start like the rest. A conversation changes through its rows, never by hand; a merged one has no path yet, its Split does not cut it.
  The Merges of the `phrases` and `phrases-a2` kinds (`tools/content/kinds/phrases.js`, `phrases-a2.js`, both built by
  `tools/content/lib/phrases.js`) each write a file whole: `src/content/phrases.a1c.js`, the five Tatoeba phrases of each
  unit 13 to 34, and `src/content/phrases.a2.js`, those of units 35 to 56, which the page pushes onto its unit at load; each
  appends the ids of its phrases to `test/data/ids.tsv` and rewrites its credit file whole, one line per phrase:
  `docs/attribution/tatoeba-phrases.tsv` for A1 and `docs/attribution/tatoeba-phrases.a2.tsv` for A2 (a phrase of A2
  credited only in A1's file is refused by `test/content.js`). A phrase changes through its unit's row, never by hand.
- The course's recordings come from a tool of their own, `tools/audio/` (its `README.md` says
  how it is installed and run, what it checks and what it redoes; ADR 0010 says why). A session
  runs `node tools/audio/make.js` on this desktop, which needs its graphics card and Edge; CI
  never runs it and no test needs it. A change to a text the course speaks leaves a string owed,
  and `test/recordings.js` fails until it is made and that suite's constants are moved. `audio/`
  (`index.json` and the packs), and in `tools/audio/` `records.tsv`, `held.tsv`, `words.tsv`,
  `corrections.tsv`, `spoken-forms.tsv` and `report.json`, are
  written by that tool and by nothing else, the way a kind's Merge writes its table: never
  edit one by hand. The voice does not render the same bytes twice, so a recording is remade
  only when its stamp changes and two makings are never compared; `test/recordings.js` pins
  the committed bytes. Two lists beside them are ruled, not written by the tool:
  `respellings.tsv` and `left-as-read.tsv` gain a row only by a ruling that names its source, on
  what is written and never by ear. A recording the maintainer hears wrong is taken out with
  `node tools/audio/pull.js . "<text>" "<their words>"`: the device's voice speaks that string
  until it is given back with `--again` and remade.
- A recording is found by the exact text `NL.speech.say` receives, and by nothing else. The
  player, `NL.recordings` (`src/core/recordings.js`), sits inside `say` and falls back to the
  device's voice where there is no recording or it fails; the store, `NL.packs`
  (`src/core/packs.js`), downloads the packs and keeps them. Both are listed in `build.sh`'s
  `SRC` right after `src/core/speech.js`, in that order. Only `index.html` turns them on
  (`NL_CONFIG.recordings`).
- The app installs on the home screen from `index.html` alone: the head carries `apple-touch-icon` and
  `apple-mobile-web-app-title`, `manifest.webmanifest` lists the PNG icons in `icons/`, and `artifact.html` has none of
  these. The icons are drawn from `icons/maskable.svg` by `node tools/icons/make.js .` (Edge, run once; the PNGs are
  committed). One function says whether the page runs installed, `NL.util.installed()`, and the texts that mention the
  address bar or a link opened in the browser have an installed form. Installed, a learner signs in with the six-digit
  code, never the link: the link opens in the browser, which holds another copy of the storage. On iOS, speech
  recognition there may be missing: a `service-not-allowed` makes the speaking exercise record and compare.
- `vlaams-audio` is the name of the Cache Storage that keeps the packs, and `sw.js` keeps it
  by that name. It keeps its spelling like the storage keys above: renaming it leaves every
  kept pack unread. It is not itself a storage key, and no storage key and no stored field was
  added for the recordings. `sw.js`'s own cache is `vlaams-v3`, and the worker leaves
  everything under `audio/` to the network.

## Decisions already taken

Progress is reported as **counts, never percentages**. There is no mastery metric and no
placement test; both were removed deliberately after a week of real study, not lost.
The spec lists what else is deliberately not a goal.

## Where the thinking is written down

**The current spec is GitHub issue #12**, "New vocabulary every day, English by default, and
content to B1". Read it before planning or implementing anything. Tickets hung off it as
sub-issues until it reached GitHub's cap of 100: a new ticket has no parent, and its body's first
line is `Part of #12` (`docs/agents/issue-tracker.md`). `GLOSSARY.md` holds the vocabulary it uses.


- `docs/superpowers/plans/2026-10-12-phase-1-moteur-ecrans-garde-fous.md` — the phase 1
  plan, implemented. Its last sections record why the engine is as it is
- `docs/superpowers/plans/2026-10-22-phase-3-content-to-b1.md` — the phase 3 plan: the
  content kit (`tools/content/`) and the kinds that took the course to B1
- `docs/superpowers/plans/2026-10-31-phase-4a-ceiling-and-words.md` — the phase 4a plan: the
  session follows the backlog (D18), and the 22 new units' words through the kit's `words` kind
- `docs/CONSTATS-2026-10-06.md` — what a week of real study found, and how it was found
- `TESTING.md` — how this app is tested
- `ATTRIBUTION.md` — where the Dutch reference data comes from, and why it imposes no licence.
  Its section « Piper — la voix des enregistrements » is the credit of the voice that makes
  the recordings: that is not reference data, and not licence-free (the voice's base data is
  CC BY 4.0). The voice's card in `docs/attribution/` is Piper's own file, copied with `cp`
  and never edited or retyped; `test/recordings.js` pins its bytes.

## Agent skills

### Issue tracker

Issues live as GitHub issues on `dahyousef/Vlaams`, driven by the `gh` CLI, with GitHub's
native issue dependencies carrying the blocking edges. See `docs/agents/issue-tracker.md`.

### Triage labels

The five canonical labels, unrenamed: `needs-triage`, `needs-info`, `ready-for-agent`,
`ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Ask me first

- Pushing to `main` deploys to production. Work on a branch.
- The spec and the plan record decisions, not drafts. Propose a change rather than editing them.
