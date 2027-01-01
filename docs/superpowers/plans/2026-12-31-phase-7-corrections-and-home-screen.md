# Phase 7 — corrections, and Vlaams on the home screen — Implementation Plan

> **For agentic workers:** this plan runs with `docs/agents/plan-runs/run-controller.md`, Mode: one session
> (`one-session.md`), with a drafting lane. Where « How this run differs from the kit » and the kit disagree, this file
> wins. Decisions D9–D104 of the earlier plans hold; this plan's are D105–D112. Steps use checkbox (`- [ ]`) syntax.

**Goal:** what is wrong or missing in the released course is put right (a wrong meaning of « dat », 40 words with no
sentence, « de middag » shown as the afternoon, text too faint to read), through a correction route that B1 can use
too; and Vlaams opens from its own icon on the iPhone's home screen. One release.

**Architecture:** a merged row is cut again from the committed course itself: a *named* Split returns the row with
`current`, what the course holds, and Merge changes that entry alone. The kinds `words`, `words-a2`, `examples`,
`examples-gen`, `phrases`, `phrases-a2` and `open` learn it; `texts` has it already. Then the corrections go through
it, the colours move in tokens under a contrast check, and the page gets PNG icons for iOS.

**Tech Stack:** as before: plain browser JavaScript, `build.sh`, Node suites, the kit `tools/content/`, the
recordings' tool `tools/audio/` on this desktop, `playwright-core` with Edge. No new dependency.

**Spec:** issue #12; the tickets #130 #151 #161 #165 #166 #167 #171 #184 #185 #186 #191 #192 #193 #194; the decisions
below. The learner's own words on the app: « i just want an icon to click on in my home screen & start learning ».

## The maintainer's decisions, 31 December 2026

| D | Decision | Task |
|---|---|---|
| D105 | A merged word, sentence or task is corrected by a row rebuilt from the committed course by a named Split. Old drafts are not tracked; no hand edit. (« 1 ») | 2–4 |
| D106 | In *Lezen*, « dat » meaning *cela* takes a gloss of its own; the study card does not change. The nine other words of `SENSES` are read the same way. (« 1 ») | 5, 6 |
| D107 | All 40 words without a sentence are named to `examples-gen`. (« 1 ») | 6, 7 |
| D108 | Text has a contrast of at least 4.5:1 in both themes, held by a test. In the dark theme the coloured buttons keep their colours and take dark text. (« 1 ») | 8 |
| D109 | A translation the course writes or edits, French or English, writes « ’ »; Check refuses « ' ». An untouched Tatoeba side keeps its own. (« 1 ») | 3, 7 |
| D110 | #210 (two sound spellings) stays out of this plan, open. (« A ») | — |
| D111 | The app is the home-screen one: no paid membership, no weekly renewal, no App Store. | 9 |
| D112 | The run controller settles a row still disputed after its second reader, for this run only, and logs why. (« Yes ») | 6 |

## Calls made while writing, for the maintainer to know

| Call | What | Why |
|---|---|---|
| K1 | Tidying the kit comes first, not last. | Tasks 2 to 4 are written in those files. |
| K2 | The Dutch of a word never changes, its article included. | The article is part of the Dutch that keys the content tables and `ids.tsv`, and `test/dehet.js` already holds the articles against a dictionary. No article is known to be wrong. |
| K3 | « een » (37 places) and « wat een… » (4 places) are corrected with « dat » (31 places). « weer », « op », « werk », « half », « in », « met » and « al » need nothing. | Every place was listed and read. « een » showed « one » for « a »; « wat » showed *quoi* in « wat een mooie dag ». Task 6's reader reads the changed places again. |
| K4 | The phrases get the route too. | #192 has one phrase to change (`reis`, 638476), and phrases had no path either. |
| K5 | One pull request, `phase-7` → `main`. | One run, one release: a branch between them would only add a merge. |
| K6 | The pass runs on the built folder before the release and on the live page after it, not on the preview. | The preview is locked, and opening it is a chore for the maintainer each time. |
| K8 | The last box of #161, a Check that lists every word with several senses, is not built. | The ten words of `SENSES` were read whole for this plan, and a text's reader reads every word anyway. |
| K9 | A locked unit's card dims its icon and its title only; its hint is read at full strength. | Under D108 the hint is text to read: it says what opens the unit. |
| K7 | #173's two changes to the docs are written in Task 10, and that pull request is closed on the maintainer's yes. | It has waited since 5 December. |

## What was measured for this plan

At `ec1d573`, with throwaway scripts outside the repository:

- `lexicon()` of `words` and `words-a2`, fed the course's own words, gives back `lexicon.a1c.js` and `lexicon.a2.js`
  byte for byte: a word can be rebuilt with no draft. The course no longer holds its `pos` and `evidence`.
- 1,549 words; 40 have no sentence: 17 before unit 35, 23 from it.
- « dat » names `vragen:w18` in 51 places: 20 *que*, 31 *cela* or *ce*.
- « de middag » has seven Tatoeba candidates, two of them noon: 847797 and 10299580.
- Straight apostrophes on a side the course wrote or edited: 10 (8 in seven `gen` sentences, `afval:w19`, `reis` 638476).
- With D108's values, no rule that sets both a text colour and a background is under 4.5:1.

## How this run differs from the kit

- **Briefs give decisions, not bodies.** A brief is its task below, word for word. It fixes files, names, signatures,
  tests and values; the implementer writes the code in the file's own style. `design-sitting.md`'s « exact code » does
  not apply. A choice this plan leaves open is the implementer's; one that changes a listed name or value is a ruling.
- **The whole suite** (about 25 minutes, D102) runs after Tasks 4 and 11, and after Task 12's fixes if there are any.
  Not after Task 7: strings are owed there until Task 11, so the verifier could not pass it. Task 11 begins with one more
  run, read by the run controller. Otherwise a task runs the suites it names. It never runs beside a making or a pass in Edge.
- **Models:** `engine` tasks and content readers Opus; `mechanical` tasks and drafters Sonnet; verifiers Haiku.
- **Side by side:** the drafting lane (Task 6) runs beside Tasks 8 to 10. Task 7 waits for it.

## Set-up

On the maintainer's word to start, and not before. That word covers this plan's ticket and pushing `phase-7`, and
nothing else on GitHub.

1. Branch `phase-7` from `phase-7-plan`, worktree `.claude/worktrees/phase-7`.
2. `<WS>` = `.superpowers/sdd/2026-12-31-phase-7-corrections-and-home-screen/` in it, as `run-controller.md` says.
3. Ticket: « Phase 7: corrections, and Vlaams on the home screen », first line `Part of #12`, no parent.
4. `.cache/`: tatoeba and kaikki by the kit's fetch and extract commands, `--from` the main checkout's `.cache/`, as plan
   5b3's set-up gives them, never by junction (an extract would write into the other worktree); the folders `voice` and
   `ear` by junction from `.claude/worktrees/phase-6b/.cache/`, whose worktree is kept until the run ends.
   Then `npm ci --ignore-scripts` in `tools/audio` and in `tools/learner-pass`.
5. `<WS>/drafts/examples-gen/named.txt`: the 47 words of Task 6, one a line.

## Global Constraints

- No change to `compose()`, the scheduler, `needsVoice`, `said`, a stored record, a storage key, a reset,
  `ENGINE_EPOCH` or sync. No id changes, and no item changes its Dutch.
- Content tables are written by a kind's Merge, `audio/` and its tables by `tools/audio/`: never by hand.
- User-facing text in `src/core/fr.js` and `src/core/en.js`, same keys. `const`/`let`, no optional chaining.
- Every fix leaves a test seen failing on the old code; a refactor keeps the suite green and changes no output.
- `sh build.sh`, then `index.html` and `artifact.html` committed, with any change under `src/` or to `styles.css`.
- `artifact.html` keeps the device's voice and has no icon links.
- Nobody judges the Dutch by ear. No question asks the maintainer to judge Dutch.
- No attribution line in a commit, a PR or an issue; no personal data and no credential in a tracked file.
- No `rm`, `rmdir`, `del` or `Remove-Item` in a command. No push to `main`, no merge.

## Review Focus

1. A learner halfway through the course updates: no word loses its progress, and due dates stay (Task 7, step 5).
2. A correction of one word rewrites a file of 600: every other line stays byte for byte (Task 2, step 1).
3. An id named by mistake, or a second Merge: refused or without effect, never a half-written file (Tasks 2, 3).
4. The installed app starts with empty storage: a learner with an account sees how to get their progress back; and iOS
   may not let it recognise speech: the speaking exercises still work, by recording and comparing (Task 9).
5. A phone in the system's dark theme with no choice made in the app gets the dark tokens too; they are written twice in
   `styles.css` (Task 8, step 1).

## Run order

```
1  Tidy the kit                                   mechanical  waits none
2  A merged word is corrected                     engine      waits 1
3  A merged sentence or phrase; the apostrophe    engine      waits 1
4  The nine hand-written tasks                    mechanical  waits 1      then the whole suite
5  Lezen: a second sense, a word of another form  engine      waits none
6  FAN the corrections and the 40 sentences       fan-out     waits 3, 5
8  Colours                                        mechanical  waits none
9  The home-screen app                            engine      waits 8
10 Small tidying, and the docs                    mechanical  waits 4, 5
10b A Merge with every row dropped writes nothing   mechanical  waits 2, 3, 4, 10
7  Merge the corrections                          mechanical  waits 6
7b Four leftovers in the Lezen texts             mechanical  waits 5, 7
11 Recordings                                     mechanical  waits 7b, 10  then the whole suite
12 GATE: closing review, learner pass, release    gate        waits all
```

Expected length: 8 to 12 hours, mostly unattended. An estimate from phase 6b (four tasks, about 10 hours).

---

### Task 1: Tidy the kit
Class: mechanical — Tickets: #184, #185, #193

**Files:** Modify `tools/content/lib/{table,bare,words,grammar,scenarios,phrases}.js`, `tools/content/kinds/{examples,
open,flemish,scenarios,scenarios-a2,phrases,phrases-a2}.js`, `test/content.js`, `test/tools/fanout.js`. Create
`tools/content/lib/ids.js`, `tools/content/lib/batches.js`.

**Produces** (later tasks use these names):
- `ids.append(repo, rows) → number` in `lib/ids.js`; `rows` is `[{ id, nl }]`. It adds what `test/data/ids.tsv` lacks
  and returns how many; it throws today's message on an id pinned to another Dutch, before anything is written.
- `table.eolOf(text) → '\r\n' | '\n'`.
- `batches.cut(groups, max)` in `lib/batches.js`, moved from `kinds/examples.js`.
- `bare.registerRefusal(where, item) → string | null` and `bare.straightRefusal(at, side, text) → string | null`.
- each whole-file factory exports its writer of lines as `fileLines` (was `lexicon`, `patterns`, `scenarios`, `file`).

- [ ] Step 1: before any change, `node test/tools/fanout.js .` passes; note its count of checks.
- [ ] Step 2: move each duplicate the three tickets list to its one place, one commit per ticket. #185's other names:
  `holder` → `alreadyIn`; the `pair` that checks in `open.js` → `isPair`; the aliases `chkA` and `drillA` go.
  « élément » → « item » in the lines #193 names, the `sans leurres` line included.
- [ ] Step 3: `node test/tools/fanout.js .`, `node test/content.js .`, `node test/hooks.js .` pass, with step 1's count.
- [ ] Step 4: `sh build.sh`; `git status --short` shows no change under `src/`, nor to the two pages.

### Task 2: A merged word is corrected
Class: engine — Ticket: #130

**Files:** Modify `tools/content/lib/words.js`, `docs/agents/plan-runs/design-sitting.md` (its sentence on the missing
path). Test `test/tools/fanout.js`.

**Interfaces:**
- `split(C, ctx)`: with `ctx.ids`, a merged word's course id (`lichaam:w12`) gives
  `{ id, unit, n, nlName, name, current: { nl, fr, en, art } }`, in a batch named by its unit. Without ids, as today.
- A drafted row keeps the fields `nl, fr, en, art, pos, evidence`.
- `check`, for a row with `current`: refuses an `nl` or `art` other than `current`'s, « a correction keeps the Dutch »;
  skips the sample, lemma, « already an item » and prose rules, which are for new words; keeps the others, comparing
  meanings with every item of the course but itself, the words of its kind's own units included.
- `write`: corrections and slot rows never mix in one Merge (it throws). With corrections, it rebuilds every unit from the
  course, puts the corrected rows in, writes the file, and leaves `ids.tsv` and `flemish.tsv` alone. The stamp covers the unit,
  not the word, so `write` throws « the course moved since Split » when the course's word is neither `current` nor
  already the corrected row.

- [ ] Step 1: write the failing tests in `fanout.js`, on a temporary copy of the repository:
  - a named Split of `lichaam:w12` gives one row whose `current.nl` is `de duim`; an unknown id is refused, « not a row
    the kind's split cuts »;
  - its English corrected from `thumb` to `thumb (of the hand)` Merges, and the lexicon differs in exactly one line;
  - Merge of an unchanged row leaves the file's bytes as they were; a second Merge changes nothing;
  - a Merge after another correction of the same word is refused, « the course moved since Split »;
  - `nl` changed to `de vinger`, and `art` changed to `het`, are each refused, « a correction keeps the Dutch »;
  - an English shared with an unrelated word of the same file is refused, naming that word;
  - the first test and the second again, for one word of `lexicon.a1c.js` through the kind `words`.
- [ ] Step 2: `node test/tools/fanout.js .` → the new checks fail.
- [ ] Step 3: implement. Step 4: the suite passes. Step 5: commit
  `feat(content): a merged word is corrected from the course (#130)`.

### Task 3: A merged sentence or phrase; the apostrophe
Class: engine — Tickets: #191, #192

**Files:** Modify `tools/content/kinds/examples.js`, `kinds/examples-gen.js`, `lib/phrases.js`. Test `test/tools/fanout.js`.

**Interfaces:**
- `examples` Split: a named word that has sentences is cut, with `current`, its list in `src/content/sourced.js`; the
  Tatoeba sentences of `current` are always among `candidates`. A word whose sentences are written by hand
  (`src/content/examples.js`) is not cut. Merge replaces the word's list; `skip` leaves it as it is.
- `examples-gen` Split: a word of `named.txt` that has sentences is cut, with `current`, only if all are `gen` and its
  id is named; otherwise « already has sentences », as today.
- `phrases` and `phrases-a2` Split: a named unit that has its phrases is cut, with `current`, its five phrases, first
  among the candidates. Check: a correction keeps each phrase's `nl`, `src` and place. `write` rebuilds the other
  units from the course and keeps their lines of the credit file as they are.
- The stamps do not cover the sentences or the phrases, so each Merge follows Task 2's rule: it throws « the course moved
  since Split » when the course holds neither `current` nor the corrected entry.
- D109, through `bare.straightRefusal`: refused on a written side, on an edited side that is not Tatoeba's text, and on
  both sides in `examples-gen`. A side equal to Tatoeba's text is never refused.

- [ ] Step 1: failing tests:
  - a named `tijdstip:w5` gives a `current` of two sentences and candidates holding 847797 and 10299580; its Merge
    replaces both, and the credit file changes only in that word's lines; `skip` leaves the entry;
  - `afval:w19` edited to « Il n'y a plus de courant. » is refused, and passes with « ’ »; an untouched Tatoeba side with
    « ' » passes; a `gen` English with « o'clock » is refused;
  - a correction of `reis` changes one line of `phrases.a1c.js`; a phrase whose `nl` changes is refused;
  - a Merge after another correction of the same entry is refused, for each kind; a second Merge of each changes nothing. Two fixtures now
    write « ’ », their expected table entries too: « Elle parle bien l'anglais. » on an edited side, and the
    `examples-gen` one, « It is three o'clock. »
- [ ] Step 2: they fail. Step 3: implement. Step 4: `fanout.js` and `content.js` pass. Step 5: commit, one per ticket.

### Task 4: The nine hand-written tasks
Class: mechanical — Ticket: #151

**Files:** Modify `tools/content/kinds/open.js` (`RULES`), the head comment of `src/content/open.js`, `CLAUDE.md` (the
sentence on the nine tasks that have no path), `test/tools/fanout.js`.

`RULES` gains `g-v2, g-present, g-gegij, g-dehet, g-scheidbaar, g-getallen, g-halfuur, g-perfect-intro, g-bezit`. Each
has its task, so only a named Split cuts it. No task changes in this plan.

A row of `open` that has its task carries `current`, the task as the table holds it, each `rx` as its source. Six of the
nine do not pass today's Check as they stand (`g-v2`, `g-dehet`, `g-getallen`, `g-gegij`, `g-halfuur`, `g-bezit`: words of
later units, an `any` with a space at one end), and they work in the app. So for a row with `current`, Check runs its
rules on `current` too and leaves out each reason `current` already gives: a correction may keep an old fault and adds none.
A reason about a row's shape that `current` already gives does not end Check either: the model, the grading and the quotes
are still read. Only the rows of rules carry `current`; a phrase's row stays as it is.

- [ ] Step 1: replace the check that pins the refusal: a named Split of `g-v2` gives the batch `rules`, one row, with the
  rule's title, example, five drills and `current`; an unnamed Split cuts none of the nine; a Merge of `g-v2` with its
  task as it stands leaves the entries of `open.js` equal; the same row with one more fault is refused for that fault
  alone, and `g-gegij` with the model « Zqxw blub foo. » is refused. Run → fails. The checks that count `RULES` follow: « les 42 règles » is 51, `K.RULES.slice(13)` and the `dropR`
  loop name the 42 by themselves, so that « rules 13 » and `NINE_KEYS` stay.
- [ ] Step 2: implement; `fanout.js`, `content.js` and `hooks.js` pass; `sh build.sh`; commit. Then the whole suite.

### Task 5: Lezen — a second sense, and a word of another form
Class: engine — Ticket: #161

**Files:** Modify `test/lib/texts.js`, `TESTING.md`. Test `test/content.js` (its texts section), `test/tools/fanout.js`.

**Interfaces:**
- `weigh`: a word in `SENSES` may take its own gloss `{ fr, en }`. Taught by unit n or before, it does not count in the
  five; taught later, it counts as `gloss:<word>`. Every other taught word is refused, as today.
- `refs` gains one rule: what names a *word* item is one of its forms. It is when `sequence.forms` has it, when it shares
  its first letter with the item's Dutch without article (a participle's `ge` put aside), when the item's Dutch contains
  it, or when `OTHER_FORMS` lists it: `zijn` is, ben, bent, was, waren, geweest; `jij` ge, gij; `aankomen` kwam; `dank u
  wel` merci; `goedkeuren` keurt; `een` één. `de`, `het` and `een` are left out of the rule.
- `TESTING.md` says what stays invisible: a wrong item with the same first letter, and a second sense of a word that
  `SENSES` does not list.

- [ ] Step 1: failing tests: « kabouter » and « moe » naming `overleven:w0` (« hallo ») are refused; every text of the
  course passes; « dat » with a gloss passes from unit 13 and does not count; in unit 3 it counts as one of the five;
  « dokter » with a gloss is still refused.
- [ ] Step 2: they fail. Step 3: implement. Step 4: `content.js` and `fanout.js` pass. Step 5: commit.

### Task 6: FAN — the corrections and the 40 sentences
Class: fan-out — Tickets: #194, #191, #161, #192 — Merged by: task 7 — Reader model: opus

Four kinds, in `<WS>/drafts/<kind>/`, with the kit's Split and Check commands:

| Kind | Split names | What is written |
|---|---|---|
| `examples` | `tijdstip:w5 afval:w19` | « de middag »: 847797, then 10299580, the missing side written. « de stroom »: 7118926, French « Il n’y a plus de courant. », `edited` saying why. |
| `examples-gen` | the ids of the 47 words | The 40: one new sentence each. The seven: the same sentence, « ’ » for « ' », nothing else. |
| `phrases` | `reis` | The same five phrases; 638476's French with « ’ ». |
| `texts` | every unit named in the lists below | `current` word for word, only the listed entries of `words` changed. |

**The 40 words.** dag, stappen, enkele, door, de koek, het hoofdgerecht, de gang, de post, fietsen, het spel, rekenen,
het scherm, opnemen, ophangen, de lader, de ploeg, het blad; slaan, zakken, raken, de duim, laatst, gemeen, mager,
merken, de dood, de peter, het kot, de bankrekening, het totaal, schatten, de pot, het pak, west, de controle, de koers,
de favoriet, de agent, de wet, de macht. **The seven:** de rit, een half wit, elf, het spoor, nul, passen, vijftig.

**Format for the 40:** one row `{ id, stamp, sentence: { nl, gap, en, fr } }`. The rules are those of plan 5b3's Task 8,
« Format », copied into `format.md` word for word. Added here: the sentence shows the sense `meaning` gives and no other
(#194's table says which wrong sense Tatoeba had: `de duim` is the thumb, not *duimen*; `de wet` the law, not *weten*;
`west` on its own, not with *oost*); nothing violent for `slaan`, nothing rude for `de pot`; `de dood` is said soberly.
**Reader focus:** is it what a Fleming says; is it the right sense; the reader writes their own translation before
reading the row's.

**The texts.** `unit/sentence/word`: sentences count from 1, words from 0. The gloss for A is
`{ fr: 'cela, ça', en: 'that' }`; for B, before a noun, `{ fr: 'ce, cet, cette', en: 'that' }`.

- **A, 28 places:** afspraak/5/2, afspraak/9/0, afval/6/0, afval/11/2, afval/11/5, dingen/7/0, gaanworden/11/4,
  gemeente/8/0, gemeente/11/0, gevoel/12/0, gevoel/14/0, kalender/10/8, karakter/12/5, klachten/5/5, koken/9/0,
  kunnen/4/2, kunnen/5/2, kunnen/7/6, landen/7/8, mensen/10/0, overleg/11/0, overleg/17/0, praten/6/3, team/6/8,
  tijd/5/0, wonen/9/8, woordjes/7/0, woordjes/8/10.
- **B, 3 places:** dingen/10/8, huren/9/4, landen/9/1.
- **« wat een », 4 places,** name the phrase `weekend:p0`: gaanworden/11/0, gevoel/2/1, hoeveel/8/1, wonen/2/1.
- **« een », the 37 places that name `tijd:w1`:** `{ fr: 'un, une', en: 'a, an' }`, unless the reader finds a number there.

A script in `<WS>/tmp/` builds these rows from `current` and the lists. The Opus reader reads every changed place in its
sentence, and the 20 « dat » left as *que*. A place still disputed is ruled (D112).

### Task 7: Merge the corrections
Class: mechanical — Merges: examples, examples-gen, phrases, texts — Tickets: #194, #191, #161, #192

**Files:** by Merge: `src/content/{sourced,phrases.a1c,texts}.js`, `docs/attribution/{tatoeba,tatoeba-phrases}.tsv`. Test
`test/content.js`, `test/journey.js`; `TESTING.md` (its line « 17 mots sur 912 n'ont pas encore de phrase »); the built pages.

- [ ] Step 1: in `test/content.js`, write the demands first: every word has a sentence, with no allowance left; no « ' » on
  a side whose credit says it was written or edited, nor in a `gen` sentence. Run → fails with 40 words and 10 sides.
- [ ] Step 2: Merge the four kinds, one commit each: 2, 47 and 1 taken, and as many texts as units named.
- [ ] Step 3: `git diff --stat src/content` names only the three files above; `test/data/ids.tsv` has not changed.
- [ ] Step 4: `content.js`, `lang.js` and `dehet.js` pass. `test/recordings.js` fails only on strings owed, 42 at most.
- [ ] Step 5: in `test/journey.js`, a learner whose records are from before: `lichaam:w12` at rung 3, due in 9 days. With the
  new content the record is unchanged, and the word can now be served as a cloze.
- [ ] Step 6: `sh build.sh`; `content.js`, `lang.js`, `dehet.js`, `journey.js`, `screens.js` and `tools/fanout.js` pass; commit.

### Task 7b: Four leftovers in the Lezen texts
Class: mechanical — Ticket: #213 — Merges: texts — Readers: opus

**Files:** Modify `test/lib/texts.js`, `tools/content/kinds/texts.js`, `test/content.js`, `test/tools/fanout.js`, `TESTING.md`; by Merge
`src/content/texts.js`; the built pages. A fresh workspace `<WS>/7b/drafts/texts/`. No `nl` string moves: no recording becomes owed.

**Behaviour.**
- `problems`: the French of a sentence has U+00A0, not a plain space, before `?`, `!`, `:`, `;`, `»` and after `«` (`:` between two digits excepted); one reason per sentence.
- `refs`: a sentence that is, word for word, one phrase of the course: each of its words that names a phrase names that one.
- `SENSES` gains `over` and `aan` (twelve words); `MANY` in `test/content.js` and `TESTING.md` follow; the gloss block takes 100 words.
- The kind's `check`: with `current`, a redraft may differ in `fr` by blanks only.
- Merge writes the rows as given: 40 units, the U+00A0 in 120 sentences, 18 word entries changed (12 units); every `nl` and `en` as it was.
- No rule for the five « een », « Over » and « Aan »: a reader reads the sense.

- [ ] Step 1: in `test/content.js` and `test/tools/fanout.js`, write the demands first (the French rule per mark, the exact-phrase rule, `over` and `aan` in `MANY`, a blanks-only redraft).
- [ ] Step 2: `content.js` and `tools/fanout.js` fail on the new checks only.
- [ ] Step 3: implement the four behaviours.
- [ ] Step 4: Split the 40 units into `<WS>/7b/drafts/texts` (22 batches).
- [ ] Step 5: a script builds each `draft.json` from `current`: the no-break spaces and the 18 word changes, nothing else; Check `ok` on all.
- [ ] Step 6: a reader on Opus reads the changed words in their sentences and writes `review.json`; a dispute is retried once, then ruled (D112).
- [ ] Step 7: Merge: `ok texts 40 taken, 0 dropped`; a script compares the table before and after; `git diff --stat src/content` names only `texts.js`.
- [ ] Step 8: `content.js` passes, `sh build.sh`; `fanout.js`, `screens.js`, `recordings.js` pass (the same owed line as before); `lang.js` once, last; commit.

### Task 8: Colours
Class: mechanical — Ticket: #171

**Files:** Modify `styles.css`. Test `test/screens.js`; the built pages.

| Token | Light | Dark (both dark blocks) |
|---|---|---|
| `--ink-3` | `#5C6B64` | `#84958D` |
| `--amber-deep`, text only | `#9D5D10` | `#F09A3E` |
| `--amber-edge`, new: every shadow that used `--amber-deep` | `#A4600F` | `#A4600F` |
| `--goed` | `#2D784C` | unchanged |
| `--fout` | `#BF3931` | unchanged |
| `--goud` | `#86671E` | unchanged |
| `--on-fill`, new: text on `--groen`, `--goed`, `--fout` | `#FFFFFF` | `#0E1512` |

`color:#fff` becomes `var(--on-fill)` in `.btn-blue`, `.btn-good`, `.btn-bad`, `.speaker`, `.mic.play`,
`.mic.listening`, `.v-icon`, `.bub.you .bub-nl`, `.seg-btn.on`, `.fchip.on` and `.art`. `.bub.you .bub-en` and
`.bub-score` take `var(--on-fill)` with no transparency. `.stat.streak` takes `--amber-deep`. `.switch span` keeps its
white: it is a knob, not text. Opacity on text goes: `.nav-nl` takes `--ink-3`, and the colour of its button when that is
on; `.unit-card.locked` loses its opacity, and its icon and title take the dimming (K9), the title in `--ink-3`. Two
hovers move to a pair that passes: `.btn-ghost.danger:hover` keeps `--card` under `--fout`, and `.reg-cell.be:hover`
keeps `--amber-soft`. `.v-be`, `.v-note` and `.doc-list li span` lose their opacity; the two locked tiles, `.tile-card.lz-locked`
and `.tile-card.defi.locked`, are dimmed as K9 dims a locked unit, their hint at full strength.

- [ ] Step 1: a failing check in `test/screens.js`, with no browser. It reads the tokens of `:root`, of the
  `prefers-color-scheme` block and of `[data-theme="dark"]`; the two dark blocks are equal. In each theme, every rule
  that sets both `color` and `background` to a token or a hex colour is at 4.5:1 or more; so is every token used as
  `color` on `--card` and on `--stone`, and `--ink-3` on `--sunk`. Two tokens are read elsewhere: `--on-fill` on `--groen`,
  `--goed` and `--fout`, and the toast's `--stone` in its own rule. The pairs a rule alone does not show are named in a list:
  the two hovers above, `.nav-nl` on `--card`, the hint of a locked card. No rule that holds text has an `opacity` under 1,
  `:disabled`, `.tile.spent` and `.pair.gone` apart. No rule writes `color:#fff`. The message names the rule, the theme and the ratio. Run → fails.
- [ ] Step 2: change the tokens and the rules. The check passes. `sh build.sh`.
- [ ] Step 3: in Edge, screenshots of Today, the verdicts of a session, a conversation and *Lezen*, both themes, to
  `<WS>/reports/colours/`; the reviewer looks at them. Commit.

### Task 9: The home-screen app
Class: engine — Ticket: this plan's

**Files:** Create `icons/apple-touch-icon.png` (180×180), `icons/icon-192.png`, `icons/icon-512.png`,
`tools/icons/make.js`. Modify `build.sh` (the head of `index.html` only), `manifest.webmanifest`, `sw.js` (`ASSETS`),
`src/core/{fr,en,speech,util}.js`, `src/ex/index.js`, `src/ui/{account,shell,doctor}.js`. Test `test/smoke.js`, `test/store.js`, `test/screens.js`,
`test/journey.js` (its `IOS` run plays `IOS_SHELL` today; the installed copy is played the same way).

- `node tools/icons/make.js <repo>` renders `icons/maskable.svg` in Edge at the three sizes: a full square with no
  transparency, since iOS rounds the corners itself. It is run once and the PNGs are committed; `README.md` has its line.
- Head: `<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">` and
  `<meta name="apple-mobile-web-app-title" content="Vlaams">`. The manifest lists the 192 and 512 PNGs beside the SVGs.
- `sw.js` keeps its cache's name `vlaams-v3`; `ASSETS` gains the touch icon.
- *Installed* means `display-mode: standalone` or `navigator.standalone`; one function says it, `NL.util.installed()`.
- **Signing in, installed.** A link asked for here and opened in the browser cannot sign this copy in (`flowType: 'pkce'`), so:
  - the email step adds `accInstalled`: « Already learning in your browser? Sign in with the same address: this app keeps
    its own copy. » / « Tu apprends déjà dans ton navigateur ? Connecte-toi avec la même adresse : cette app garde sa
    propre copie. »
  - the « sent » step shows `accSentCode(e)` in place of `accSentTo(e)`: « An email was sent to <b>…</b>. Type its code here. Do
    not tap the link: it opens in the browser. » / « Un e-mail a été envoyé à <b>…</b>. Tape ici son code. Ne touche pas le
    lien : il s’ouvre dans le navigateur. »
  - the email step has a button `accHaveCode`, « I have a code » / « J’ai un code », to the « sent » step for the address
    typed: iOS may reload the app while the mail is read. It checks the address as
    `send()` does, and asks for no second mail.
- **Speaking, installed, on iOS.** Reports disagree on whether iOS recognises speech there (WebKit bug 225298). Nothing is
  assumed: the app tries. A `service-not-allowed` there means no service, not a refusal: `noService()` then gives `'ios'`
  for the rest of the visit, and `canListen` and `listenBlocked` read `noService()`, no longer the constant `NO_SERVICE`: the
  exercise falls back to recording and comparing as in `IOS_SHELL`. Installed, no text speaks of the address bar's padlock:
  `micDenied`, `micRefusedLine`, `docRecDenied` and `capabilityRefusedNote` each have an installed form, in both languages,
  a refused recording included. A `not-allowed` there says to allow the microphone in the iPhone's Settings.

- [ ] Step 1: failing tests: `index.html` has the two head lines and `artifact.html` neither; each PNG's header gives its
  size and a colour type without alpha; every icon the manifest lists is in `dist/icons`; `store.js`'s list of the
  worker's files; installed, the three texts of signing in show, and in a browser tab today's; « I have a code » opens the code field and sends
  nothing; installed on iOS, `service-not-allowed` gives record-and-compare at once and `micRefused()` stays false, while
  `not-allowed` stays a refusal.
- [ ] Step 2: they fail. Step 3: implement, `sh build.sh`. Step 4: those suites and `lang.js` pass.
- [ ] Step 5: in Edge at 390×844, standalone: Today, a session, *Lezen*, the account screen and an offline reload. Nothing
  sits under the top or bottom edge once `env(safe-area-inset-*)` is given a value; fix what does. Commit.

### Task 10: Small tidying, and the docs
Class: mechanical — Tickets: #165, #166, #167, #186

**Files:** Modify `src/ui/lezen.js`, `tools/content/kinds/texts.js`, `test/lib/{silence,text}.js`,
`test/{journey,pace,lang,content}.js`, `GLOSSARY.md`, `CLAUDE.md`, `README.md`, `docs/agents/plan-runs/closing-review.md`.

- [ ] Step 1 (#167): in `lezen.js`, `open` → `openText`, `word` → `tapped`, `t` → `text`, `s` → `sentence`, `k` → `index`,
  `w` → `wordIndex`, `f` → `frontier`; the function `sentence` → `sentenceHtml`, and the local `tapped` → `tappedPart`.
- [ ] Step 2 (#165): the `hasOwnProperty` tests of the texts' files call one helper, `has(object, key)` in `test/lib/text.js`.
- [ ] Step 3 (#186): `silence.writer(before)` in `test/lib/silence.js` replaces the three copies; `lang.js` passes its
  mid-line newline as `before`.
- [ ] Step 4 (#166): `GLOSSARY.md` gains *Reading*, the screen, apart from a *Text*, what is read.
- [ ] Step 5: `CLAUDE.md` and `README.md`: the correction route in place of each sentence that says a merged row has no
  path; the home-screen app; #173's two changes. The sentences `test/hooks.js` pins still stand.
- [ ] Step 6: `screens.js`, `lang.js`, `journey.js`, `pace.js`, `hooks.js`, `content.js` pass; build; one commit per ticket.

### Task 10b: A Merge with every row dropped writes nothing
Class: mechanical — Ticket: #213

**Files:** Modify `tools/content/lib/grammar.js` (`write`), `tools/content/lib/scenarios.js` (`write`). Test `test/tools/fanout.js`.

**Behaviour.**
- `write(K, taken, ctx)` of `grammar` and `scenarios` (and their `-a2`) begins with
  `if (!taken.length) return ['ok ' + K.file + ' unchanged: no row taken'];`, as `words` and `phrases` do: nothing is
  read, nothing written, whether the file holds rules or conversations or not.
- Through `merge.js`, a kind whose rows are all dropped prints `ok <kind> 0 taken, N dropped` then
  `ok <file> unchanged: no row taken`, exits 0, and leaves the file byte for byte as it was. A non-empty `taken` behaves
  as before, every refusal included.
- The direct calls of `write([])` in `fanout.js` that pinned a refusal now pass one taken row; those that pinned
  `0 rules in 0 units` and `0 scenarios` pin the new line.

- [ ] Step 1: failing tests, each on the kind's own copy: `grammar`, `grammar-a2`, `scenarios`, `scenarios-a2`, a row ruled
  `drop` after a first row was merged: code 0, the two lines, bytes unchanged; and for one kind of each, the shipped empty file.
- [ ] Step 2: `node test/tools/fanout.js .`: the new checks fail on the old code, and only them. Step 3: implement.
  Step 4: the suite passes. Step 5: commit
  `fix(content): a Merge with every row dropped writes nothing, in grammar and scenarios (#213)`.

### Task 11: Recordings
Class: mechanical — Ticket: this plan's

**Files:** by the tool: `audio/` and its tables in `tools/audio/`. Modify `test/recordings.js` (its constants).

- [ ] Step 0: `sh test/run-all.sh` once, before any recording is made: every suite passes but `recordings.js`, on the strings
  owed. The run controller reads this run itself; no verifier passes it. A late fix to a sentence after the making would mean recording it again.
- [ ] Step 1: nothing else runs on the desktop. `node tools/audio/make.js` makes the strings owed; note recorded and held.
  A held string is not tried again. A ruling on a reading needs a written source, as in phase 6.
- [ ] Step 2: 0 owed, and no string the course no longer speaks is left in the packs, by the tool's own pass.
- [ ] Step 3: move the constants to what `report.json` says; the bounds stay (40,000,000 bytes, 200 held, 600
  unconfirmed). `recordings.js`, `player.js` and `store.js` pass.
- [ ] Step 4: build, commit, then the whole suite → « TOUTE LA SUITE EST PASSÉE ».

### Task 12: GATE — closing review, learner pass, release
Class: gate — Ticket: this plan's

- [ ] Step 1: the closing review (`closing-review.md`, Opus lead). Beside it, the learner pass's scripts in Edge on the built
  folder, and two explorers playing as learners: A in the light theme, the 40 words and the changed texts; B in the dark
  theme, installed, with a backup from before. Every real fault is fixed in the run, read by an agent that did not write
  the fix; then the whole suite if anything changed.
- [ ] Step 2: ask the maintainer: « Open the pull request `phase-7` → `main`? Merging it releases. » On yes, open it and wait for CI.
- [ ] Step 3: push-notify when it can be merged. The merge is the maintainer's.
- [ ] Step 4: after the merge, the pass on `https://vlaams-gold.vercel.app`: a session, a changed text, offline; the icon answers 200.
- [ ] Step 5: give the maintainer the iPhone steps, in this order, on Wi-Fi (the new icon downloads the recordings again, about
  28 MB). **First, if there is an old Vlaams icon: open it, sign in, and wait until it says the progress is saved. An icon
  removed takes its own copy with it.** Only then remove it. Safari, Share, Add to Home Screen; open it and sign in with the
  code. If the mail shows no code, the mail template lacks it (`README.md`, « Magic Link »): give those steps. Then five
  things to try: a sound, speaking, *Lezen*, a session in flight mode, closing and opening again. What they report is fixed
  then; the release does not wait on it.
- [ ] Step 6: on their yes, close the 14 tickets and #163, #164, #168, #169 and #170, each with the line that shows why; close #173.
- [ ] Step 7: measure, report, and remove the run's own temporary files as the maintainer's rules allow.

## How far to trust this plan

Proved: the rebuild of both lexicons, the places of the ten words, the colours, the noon candidates. Not run: any code of
Tasks 1 to 10. An Opus reviewer measured the plan against the code on 31 December; its 2 Critical, 7 Important and 5
Minor findings are written in. Two things may cost time: the sentences of small words (*door*, *enkele*, *west*), which may use nothing from a later unit; and iOS, which no
machine here can play. Edge stands in for it, so Task 12's step 5 is the first real look.
