# Phase 5 design sitting — *Lezen*, then A2

The design sitting of 1 December 2026, with the maintainer. It settles what the *Lezen* (reading) screen
is, how it relates to the course, and what stays deferred. It is not a plan. The plan-writing session that
follows reads this file, `CLAUDE.md`, and issue #12 as amended (below).

## Where things stood

- Phase 4 is closed. The course covers A1 in 34 units and is live (`main` at `266ee83`). The maintainer's
  learner check of 1 December 2026 « looks okay ».
- The maintainer set phase 5's order: **first *Lezen*, then the A2 content**.
- #12 deferred « Reading, long-form listening and weekly missions as screens », so *Lezen* first needed #12
  amended. The amendment the maintainer approved is at the end of this file.

## The maintainer's decisions

D34–D41 were taken at this sitting on 1 December 2026. D34–D40 are each « Yes » to the recommendation, asked
one at a time. D41 was proposed in this file and approved with it. They continue the numbering of
`2026-11-12-phase-4d-explanations-open-tasks-and-release.md` (D9–D33).

| D | Answer | Task |
|---|---|---|
| D34 | *Lezen* is **one text per unit**, 34 at launch, **written for the course** through the kit, in a new kind `texts` (the name `reading` is already taken by `tools/content/lib/reading.js`). Each text is at most 150 words; units 1 to 6 may go as short as 40. It is written in the course's own register: where the course teaches a Flemish form, the text uses it. Each sentence carries its translation in English and French, written together. A drafter writes a row and two readers check it (Reader model opus), as for explanations. The maintainer reads every text whole (D15: sentences written for the course are read whole). This is the one exception to #12's « source, then skip, and generate last »: no native-written text stays inside a 34-unit vocabulary, and grading is what a reading text is for. #12 is amended to say so. | 2, 4, 5, 6 |
| D35 | **Every word of the text of unit *n* is an item of units 1 to *n*, except at most five per text.** Each of those five is glossed: by the course item if a later unit teaches it, otherwise by an English and a French gloss carried in the text. Names, numbers and the tokens `{naam}`, `{stad}` and `{bedrijf}` are not counted. Each token of a text names the item it is, or its own gloss, so the screen never guesses an inflected form. `test/content.js` holds the rule for every text, with no budget. | 1, 2 |
| D36 | **The text of unit *n* opens once the frontier has passed unit *n***: unit *n*'s gate is met and unit *n*+1 is open, so about three quarters of its items have been met. The text of unit 34, which has no unit after it, opens once unit 34's own gate is met. Both are read from `frontier()` and the gate already in `src/content/index.js`, with no new state. | 1, 3 |
| D37 | **Reading stays outside the SRS.** It grades nothing, moves no rung, spends none of the day's budget, writes no record and syncs nothing. The glossed words are not items. Tiers stay unpopulated (#12, « Tiers stay unpopulated »). No task of phase 5a is `engine`. | all |
| D38 | **The screen.** A route `lezen`, reached from « Meer » (`UNDER_MEER`). The tab bar keeps its five tabs. It lists the 34 texts by unit: an open text can be read, and a locked one says which unit opens it. Inside a text, every word can be tapped for its gloss in the display language (`NL.gloss` for a course item, the text's own gloss otherwise). Each sentence has its translation behind a tap, in the display language (`NL.lang`), and a read-aloud button that uses the existing synthesised speech (`NL.speech`). On a device with no Dutch voice the button is absent. The only count is **« N texts open »**: a count, never a percentage (ADR 0002). No comprehension questions and no « read » mark. It works offline with no server (ADR 0005). Every string lives in `src/core/fr.js` and `src/core/en.js` under the same key (`test/lang.js`). | 3 |
| D39 | **Missions, long-form listening and recorded audio stay deferred**, past the A2 content. README's « À venir » becomes: *Lezen*; then A2; then *Missions* and long-form listening; then B1 → B2. | 7 |
| D40 | **A2 is phase 5b**, designed in its own sitting once *Lezen* is deployed and the learner has checked it. It goes through the kit as phase 4 did for A1: themed units after 34, each with its words, rules, phrases, examples, Flemish forms, explanations and open tasks, **and one text through the `texts` kind**. | — |
| D41 | **Phase 5a is one plan, run as one session with its drafting lane** (`one-session.md`, D16), about ten tasks. Its run controller rules on the maintainer's behalf, except at its gates. It ends as phase 4 did: a release PR to `main` that the maintainer merges, then the learner's check, **reading three texts from different units on the phone and judging whether the Dutch and both translations read naturally**. #12's list of learner checks gains that line. | 8 |

## Hand-off to the plan-writing session

**The plan:** `docs/superpowers/plans/<date>-phase-5a-lezen.md`. It runs with
`docs/agents/plan-runs/run-controller.md`, `Mode: one session`, in the D-table form above, and its header
cites D34–D41. Read #12 as amended, ADR 0002, 0003 and 0005, and `design-sitting.md` (the brief, fan-out and
gate forms) before writing it. Every brief is proved on a throwaway copy, then read by a checker that did not
write it, as phase 4d was (« How far to trust this plan »).

**What it must cover:**

- **The table.** `src/content/texts.js`, the kit's eighth Merge-written table, keyed by unit id. Each text
  holds its sentences. Each sentence holds its tokens (an item id, or a form with its own `en`/`fr` gloss,
  or a name or number) and its `en` and `fr` translations. `build.sh`'s `SRC` lists it before
  `src/content/index.js`, which exposes `NL.content.texts()` and `NL.content.textOpen(uid)` (D36). The table
  ships empty until the Merge.
- **The guards** in `test/content.js`: every token resolves; the unit bound and the limit of five (D35);
  both translations on every sentence; the length (D34); tokens unfilled in the table and filled at load,
  as elsewhere. Each guard needs a red check on a deliberately broken text.
- **The kit's `texts` kind** (`tools/content/kinds/texts.js`). Split cuts one row per unit, carrying the
  unit's theme and the vocabulary of units 1 to *n* (items with their Dutch and glosses). Check covers every
  rule a script can test. Merge writes `texts.js` whole. `readWhole` for every row (D15). Tests go in
  `test/tools/fanout.js`.
- **The screen** `src/ui/lezen.js`, listed in `SRC`, with its route under « Meer » and its strings in both
  languages (D38). `test/screens.js` renders the list with no text open, some open, and all open; renders a
  text in both display languages; taps a word and a sentence; and renders a device without a voice.
  `test/lang.js` sees no mixed language.
- **The docs.** CLAUDE.md's list of Merge-written tables gains `texts.js` (kind `texts`). GLOSSARY.md gains
  **Text**: « A short passage written for the course, one per unit, read on *Lezen* and graded by nothing.
  _Avoid_: story, article, reading. » README's « À venir » is reordered (D39). TESTING.md covers the new
  guards. ATTRIBUTION.md says the texts are written for the course and carry no external licence.

**Likely tasks** (about ten, D41):

| # | Task | Class |
|---|---|---|
| 1 | The empty table, `NL.content.texts()` / `textOpen()`, `SRC`, the guards in `test/content.js` | mechanical |
| 2 | The `texts` kind: Split, Check, Merge, `readWhole`; `test/tools/fanout.js`; Split's counts on the real course in the ledger (D19) | mechanical |
| 3 | The *Lezen* screen, its route and strings; `test/screens.js`, `test/lang.js` | mechanical |
| 4 | FAN texts: 34 rows, one batch per unit, two readers on opus; Drafting after 2 | fan-out |
| 5 | Gate: the maintainer reads all 34 texts whole on the reading page in Edge, with any ruled rows | gate |
| 6 | Merge texts; build; suite | mechanical |
| 7 | Docs: CLAUDE.md, GLOSSARY.md, README, TESTING.md, ATTRIBUTION.md | mechanical |
| 8 | Release: gate in Edge on the screen, then the release PR `phase-5a` → `main` (the maintainer merges; then the learner's check, D41) | gate |

**What the plan must not do:** touch `compose()`, the scheduler, stored records, reset or sync (D37). Assign
any tier. Add a storage key or a stored field. Add audio assets. Edit #12 beyond the approved amendment.

## The amendment to #12

The exact paragraphs that change, old text first. This text is what the maintainer approved; it was applied to
#12 on that approval and on nothing else.

**Solution** — a paragraph added after « Content to B1, built from native-written sources. … »:

> **A reading screen.** One short text for each unit, written for the course from the vocabulary the learner
> has already met, opened as the course advances, and read with every word's meaning a tap away.

**User Stories** — added after 58:

> 59. As a learner, I want a short text to read for each unit I have worked through, so that I meet the words
>     I have learned in a passage and not only one at a time.
> 60. As a learner, I want a text to use only words I have met, apart from a few glossed in it, so that I can
>     read it without a dictionary.
> 61. As a learner, I want to tap any word of a text for its meaning, and any sentence for its translation,
>     in the language I have chosen, so that I am never stuck on a line.
> 62. As a learner, I want reading to cost me nothing in my reviews, so that a text never adds to the pile.

**Implementation Decisions** — a paragraph added after « Explanations. … »:

> **Reading.** *Lezen* holds one text per unit, at most 150 words, written for the course in its Flemish
> register, each sentence translated into English and French together. Every word of a unit's text is an
> item of that unit or an earlier one, except at most five, each glossed. A text opens once the frontier has
> passed its unit (for the last unit, once its gate is met). Reading is outside the scheduler: it grades
> nothing, spends none of the day's budget, stores nothing, and the screen's only count is how many texts are
> open. The decisions are D34–D41 of `docs/superpowers/plans/2026-12-01-phase-5-design-sitting.md`.

**Implementation Decisions** — « Content strategy: source, then skip, and generate last. », one sentence
appended:

> − Generation is a fallback used only where a word is judged worth teaching anyway.
> + Generation is a fallback used only where a word is judged worth teaching anyway. Reading texts are the one
> + exception: a graded text must stay inside the vocabulary already taught, which no native-written text
> + does, so they are written for the course and read whole by the maintainer.

**Testing Decisions** — « Three things only the learner can check » becomes four:

> − **Three things only the learner can check**, because no test can:
> + **Four things only the learner can check**, because no test can:
>
> (a bullet added at the end)
> + - after the reading screen: three texts from different units, read on the phone, judging whether the
> +   Dutch and both translations read naturally

**Out of Scope** — two lines change:

> − - **Removing the tier mechanism.** It becomes genuinely useful when there is reading material and
> −   vocabulary that is worth understanding but not producing.
> + - **Removing the tier mechanism.** It becomes genuinely useful when reading material carries vocabulary
> +   worth understanding but not producing. Phase 5's texts hold at most five such words each and leave the
> +   scheduler alone; a tier rule for reading vocabulary is a question for the A2 content.
>
> − - **Reading, long-form listening and weekly missions** as screens. Still deferred.
> + - **Long-form listening and weekly missions** as screens. Still deferred, past the A2 content.
> + - **Reading that feeds the scheduler**, comprehension questions, and a record of texts read.

**Further Notes** — « Phase order. », one sentence appended:

> − … then expansion. Each phase ends with a deployment and the learner's check before the next begins.
> + … then expansion. Each phase ends with a deployment and the learner's check before the next begins.
> + After A1: the reading screen, then the A2 content.
