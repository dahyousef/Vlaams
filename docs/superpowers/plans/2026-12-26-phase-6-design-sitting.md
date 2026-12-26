# Phase 6 design sitting — audio

The design sitting of 25 and 26 December 2026, with the maintainer. It settles what the course's audio is,
where it comes from, how it reaches a device, what checks it when nobody can listen, how the work splits into
plans, and how the phase ends. It is not a plan. The plan-writing sessions that follow read this file,
`CLAUDE.md`, and issue #12 as amended (below).

## Where things stood

- Phase 5b is closed. A2 (units 35 to 56) is on production: release PR #202 was merged on 25 December 2026
  (`main` at `860d6fc`). The learner's check (D54) was made on its preview: « I did the preview it look fine
  for now i'll know for sure when i start learning ».
- #12 says: « Audio belongs to the content work, not the language work. Real recordings need hosting, fetching
  on demand, caching after first play and a synthesised fallback. » D13 made audio a phase of its own. This
  sitting's decisions change that paragraph (the amendment, below).
- Today every Dutch string is spoken by the device's own voice, through one function, `NL.speech.say(text,
  opts)` (`src/core/speech.js:57-72`). What a learner hears depends on the voices the device happens to have.
  The page fetches none of its own files. Its service worker (`sw.js`, cache `vlaams-v2`) stores a copy of
  every same-origin GET it answers, and of the fonts: today that is the shell, since the page asks for
  nothing else.
- The course can speak 3,842 distinct fixed strings (66,413 characters), counted from the built course: 1,565
  single words, 844 strings of two words (797 of them an article and a word) and 1,433 of three words or more.
  118 hold the default name, town or company. 2,100 are spoken where a slow button exists. The learner's own
  words, and a sentence filled with their own name, town or company, are the only spoken text that is not
  fixed.
- The maintainer is the learner and cannot judge Dutch, and the project has no native reviewer (#12, « What no
  check can see »).
- The app has no credits screen. Its sources are credited in the repository only (`ATTRIBUTION.md`,
  `docs/attribution/`).
- #12 holds 100 sub-issues, GitHub's cap. A new ticket has no parent, and its body's first line is
  `Part of #12`.

What the sitting measured, on this desktop, with throwaway code outside the repository:

- **Recordings can be made here.** Windows Smart App Control blocks unsigned native libraries, so everything ran
  as WebAssembly in Node: a Piper voice through `onnxruntime-web` 1.22.0, its front end `espeak-ng` 1.0.2, and a
  Whisper recogniser through `sherpa-onnx` 2.0.4. No native code was loaded.
- **A private listening page** held 20 of the course's strings in two Piper voices (A, `nl_BE-rdh-medium`; B,
  `nl_BE-nathalie-medium`), the device's own voice, and 12 Commons recordings of single words. The maintainer
  chose voice B by ear (D79). The page later gained voice B slowed in two ways (D86).
- **On sentences, a recogniser tells a wrong recording from a right one.** On 30 sentences in voice B, Whisper
  `turbo` gave back the exact text for 23 and 24 of them in two takes, and flagged all 30 recordings in which
  one word had been replaced. Most of its false alarms are its own respellings (Goeienavond as Goedenavond,
  Peeters as Peters, a number in digits). By the rule of D84 the 30 sentences end 25 confirmed, 5 unconfirmed
  and none held. On single words it is unreliable (6 of 40 exact, with a smaller model and a rough build), so
  single words rest on a dictionary instead. On fifty of the course's two-word strings it gave the text back
  for 35 at the first try; 8 of the other 15 were the text written over and over, as Whisper does on very
  short clips. By the rule of D84, with such a loop counted as the text, the fifty end 45 confirmed, 4
  unconfirmed and 1 held.
- **A dictionary can check how the voice's front end reads a word, within limits.** Against the pinned
  Wiktionary extract the kit already uses, 1,443 of the 1,565 single words can be compared; 108 have no
  dictionary pronunciation, and 14 had no front-end line in the saved list. By the rules this file sets,
  1,263 agree; 93 put the stress on another vowel (koffie, minuut, vriendin, omdat); 36 hold a sound the
  rules can put right (wonen read as wonnen, the last vowel of ticket); 4 are loanwords read by Dutch rules
  (deadline, job); 47 differ in a way no rule puts right: plain misreadings (container read « kontajner »),
  what the sitting takes for everyday Flemish against the dictionary's standard (tanken, plastic), and
  trifles (adres).
- **The dictionary seldom says which country a pronunciation belongs to**: 31 of those words have one tagged
  Belgium. The sitting first took the first-syllable stress of burgemeester and stadhuis, which the front end
  gives, for a Belgian stress to keep. The Flemish government's language advice says otherwise: it lists
  both among common mistakes and gives the dictionary's stress (burgeMEESter, stadHUIS) as the careful one,
  and container with the dictionary's vowel (Team Taaladvies, « Uitspraak - Veelgemaakte fouten », read 26
  December 2026; `notes/research/taaladvies-uitspraak.md`). No source was read for tanken or plastic.
- **Voice B learned Flemish from little.** Its config carries `phoneme_counts`, which Piper's training guide
  defines as « how many times each phoneme occurs in the voice's training data »: 46,867 in all, 7,085 of
  them spaces. Some sounds it met rarely there (`ʃ` 29 times, `ʒ` 15, `ɡ` 9), two almost never (`ɾ` twice,
  `ɲ` once).
- **The front end reads « / » aloud as « slash »** (10 strings of the reference pages, « ik ben / ik heb »),
  and reads a bracketed word as if it were part of the phrase (1 string, « het recept (arts) »).
- **Sizes are estimates.** A line fitted on voice B's 20 listening recordings puts the 3,842 strings at 39.4 MB
  as MP3 at 48 kbit/s, and at about 29 MB once the silence around each recording is trimmed. The real total is
  known only after the full run.
- **Licences were read by a model, not a lawyer.** Voice B is on Piper's own list of voices whose whole training
  chain allows commercial use, with a credit owed to the Hi-Fi TTS dataset (CC BY 4.0). Piper « takes no
  position » on whether a voice, or its sound, derives from its recordings. Vercel's terms keep the Hobby plan
  for « personal or non-commercial use ».
- **Ten points have no stand-in at a desk** (`notes/verify/loose-ends.md`, section 5) and wait for the
  maintainer's iPhone (D89, and « The check that ends 6a » below).

The inputs are in this sitting's git-ignored folder, `.superpowers/sdd/phase-6-design/` of the worktree
`.claude/worktrees/phase-6-design`, where the plan-writing sessions read them:

- `notes/brief/decisions-brief.md`: every measured fact, sorted by decision, with its source and what was not
  measured. Its updates are appended at the end;
- `map/speech.md`, `map/shell.md`, `map/tests.md`, `map/kit.md`: how the page speaks, ships and is tested, and
  how the kit works, with line numbers;
- `research/`: licences, hosting limits, and how Safari and Edge fetch, store and play audio, from primary
  sources;
- `notes/verify/`: the spoken set (`spoken-set.md`, `spoken-set.json`), the recogniser (`recogniser.md`), the
  dictionary pilot (`dict-pilot.md` and its tables), the reading check's recount
  (`reading-check-recount.tsv`), the points only the iPhone can show (`loose-ends.md`, section 5);
- `notes/scripts/`: the prototype (`pm.mjs` copies Piper's own steps), the lister of spoken strings
  (`spoken/enumerate.js`), the recogniser's runner, the dictionary pilot, the reading check's recount and the
  sound check on the control set (`reading-check/`), the probes;
- `notes/listen-page/`: the listening page;
- `notes/INDEX.md`: the sitting's ledger, with each question as it was put and each answer word for word.

## The maintainer's decisions

D77 was taken on 25 December 2026 in the session that ran plan 5b4, when recordings first came up. D78–D92
were taken at this sitting, the same day. Each was asked alone, and each but D79 with a recommendation: D79 was
the maintainer's ear, on the listening page. They answered by an option's number, or in the words a row
quotes. Each row below is the option the maintainer chose, as it was put to them. D78 and D82 are the two where
they did not take the recommendation, and each of those rows says what it was. They continue the numbering of
plan 5b4's rulings (D71–D76).

The Task column names the plan (6a, 6b) and its likely task (hand-off below).

| D | Answer | Task |
|---|---|---|
| D77 | **The course is spoken from recordings made ahead of time.** As first put: « Commons recordings for single words, a synthesised voice for phrases and sentences ». The maintainer: « Go with the idea if you think it gonna be better for the app », then « Do as recommended ». D81 replaces its Commons half. | — |
| D78 | **Nobody listens.** To « Who listens, since you can't judge the Dutch? »: « 3 », which read « Nobody. The machine check alone, and the accent rests on what each source says about itself. » The recommendation was someone Flemish the maintainer knows; a paid teacher for one lesson was the other option. What follows from it: nobody confirms an accent or a single recording by ear; what the voice says of itself is its card, « Language: nl_BE (Dutch, Belgium) »; the checks of D84 are the only gate; and the maintainer's two checks (D89, D92) judge whether the voice is clear and the app behaves, never whether the Dutch is right. | 6b·1, 2 |
| D79 | **The course's voice is Piper `nl_BE-nathalie-medium`**, voice B of the listening page: « Go with voice B, can this voice be used for a paid app? » (D80 answers the question). It is the Hugging Face file of 63,221,984 bytes, sha256 `2f12aea027806c24a0e9fb00080d2ee4cb0954604cc74e2fcdfe40b5d1015a09`. Its card: dataset CC0, fine-tuned from the U.S. English `hifi_tts_92` base (Hi-Fi TTS, CC BY 4.0, reader Cori Samuel). | 6a·2 |
| D80 | **A paid app stays possible.** Every audio source must allow commercial use, and its credits are shown in the page. Piper's `COMMERCIAL_USE.md` lists the voice, with the Hi-Fi TTS credit owed. Read later in the sitting, and told to the maintainer when they asked how it works for other users: the host's free plan is for non-commercial use, so a paid app needs a paid plan. | 6b·6 |
| D81 | **One voice for the whole app.** « One voice for the whole app », then « 1 »: voice B speaks everything, single words included, and there are no Commons recordings at all. The device's own voice stays for text that cannot be recorded ahead: the words a learner adds, the 118 strings that hold their name, town or company (recorded with the default names only), and any string held back (D84). | 6a·1, 3; 6b·3 |
| D82 | **The whole set is downloaded in the background the first time**, about 30 to 40 MB by the estimate of that moment (D83 has the later one). The device's voice is then almost never heard, even offline. It costs that much mobile data on each phone, and again whenever the phone clears the app's storage: Safari does that after 7 days unused, unless the app is on the Home Screen. The recommendation was to fetch a recording when it is first played and a session's recordings when the session opens; the maintainer chose this. | 6a·5 |
| D83 | **The recordings live in the repository and the page's own host serves them.** The format is the one heard on the listening page, MP3 at 48 kbit/s, mono, with the silence around each recording trimmed. About 30 MB for today's 3,842 strings, as an estimate. The suite pins the total size, so it cannot grow unnoticed. | 6a·2, 3, 7; 6b·4 |
| D84 | **Two machine checks, and a recording that fails is held back.** *The reading*, before any sound is made: each word's reading is compared with the dictionary; where they disagree on the stress or on a sound, the dictionary's reading goes into a small table, and the voice reads the word from it; each row names its dictionary entry. *The sound*, on strings of two words or more: the recogniser writes down what it hears and must give back the text, in one of two tries; known harmless respellings are allowed; single words skip this check and rest on the dictionary. A string that fails keeps the device's voice and goes on a list, until a later run clears it. To keep the list short, a string is held only if voice B fails where voice A, given the same string, does not. If both fail the same way and the dictionary confirms every word, the fault is taken to be the recogniser's and the recording ships, marked unconfirmed. Told with it: single words with no dictionary pronunciation ship unconfirmed, on a list (108 counted; 14 more words had no front-end line in the saved list and were not compared), and the sound check needs about 17 hours of this desktop. « As they run » below turns this into rules, and says what the sitting settled beyond the question. | 6b·1, 2, 3 |
| D85 | **A tool of its own makes the recordings**, beside the content kit, run on this desktop by a session; never by CI, never on the host. It lists every string the course speaks from the built course, makes each recording with voice B pinned by its fingerprint, runs the checks of D84, and writes the recordings, the table that maps each string to its recording, the dictionary corrections and the two lists (held, unconfirmed). The suite then checks, with no sound tool, that every spoken string has a recording or is on a list and that no recording is left over, and pins the counts. When the course's text changes, the tool makes only what changed. | 6a·1, 2; 6b·3 |
| D86 | **The slow button plays the same recording, slowed by the device.** Nothing more to download, make or check. A second set spoken slowly was the other option: about 18 MB more by estimate, for the 2,100 strings that have a slow button. | 6a·4 |
| D87 | **A credits screen, reached from the settings.** It names the voice, its credit, and the words « synthetic voice »; the same words stand where the settings describe the voice. There is no switch to turn the recordings off. Proposed unasked and not refused: the same screen names the course's other sources (the example sentences, the dictionary, the word list), each with a link to its full list. | 6b·6, 7 |
| D88 | **The points nobody has cleared are accepted while the app is free.** They are: Piper takes no position on whether a voice or its sound derives from its recordings; no consent statement was found from the two people whose voices are in voice B; no document states a licence for the sound itself; the review was a model's reading. Before any sale, a lawyer reads the voice's papers. If the answer is no, the tool remakes the recordings with another voice: a rerun, not a redesign. | — |
| D89 | **It must work where the maintainer studies, and the iPhone is tried before the rest is built.** The iPhone in Safari, as a tab and from the Home Screen, and Edge on the desktop. Any other browser is best effort: where a recording cannot play, the device's voice speaks. Before the rest is built, the maintainer opens a preview link and taps through a short list, about ten minutes; the page reports what it measured, and they say what they heard. | 6a·10 |
| D90 | **The suite checks everything that needs no sound tool**, and so does CI: every spoken string has a recording or is on a list, and no recording is left over; each recording is still the file the tool made, by its fingerprint; the total size and the counts are pinned; the page behaves as designed, tested with a pretend player (the recording when there is one, the device's voice when there is none or when it fails, the slow button, offline, what is stored). On this desktop the learner pass also plays the real recordings in a real browser, online and offline, by hand before the maintainer's checks. No test covers how the voice sounds, or the iPhone itself: those are the two checks on the phone. | 6a·3, 4, 5, 8; 6b·4 |
| D91 | **Two plans, one after the other, each one session, the rulings left to the run controller.** *6a, « hear it on the phone »*: the core of the tool and the page's side, for the first units only; it ends with the check of D89. *6b, « the whole course »*: the two checks of D84, every recording, the credits screen, the wording, the tests and the release; it is written after the phone check, so what the phone showed goes into it. Each plan has its own branch; both merge into `phase-6`, released into `main` once, at the end; the maintainer merges it. Models as the kit sets them: Sonnet builds, Haiku verifies, and Opus reviews the hard tasks (the player, the storing, the two checks). Nothing is drafted and read as content was, so there is no reader model. Told with it: making and checking every recording keeps this desktop busy, unattended, for about 17 hours for the sound check alone, plus the making. | — |
| D92 | **The learner's check is made on the release PR's preview, on the iPhone, before the maintainer merges it**, about fifteen minutes. From the preview backup (D54): one session (words, sentences, speech that starts by itself, the slow button); one conversation and one Luisteren clip; two sentences of a Lezen text; then, when the app says every recording is on the phone, airplane mode and a few more exercises; then the credits screen. Judged: it is clear, it starts promptly, it is never silent, and it is voice B wherever a recording should be. The run plays the same preview as a learner first, online and offline. After the release, a recording the maintainer hears wrong is pulled by telling a session: its string keeps the device's voice until it is remade. | 6b·5, 9 |

### The two checks of D84, as they run

Words used below: a string is **confirmed** when the check that applies to it vouches for its recording,
**unconfirmed** when its recording ships though no check could vouch for it, **held** when it has no recording
and keeps the device's voice. Every string's state, and the reason for it, is one line of a tracked record.

**The reading check** runs before any sound is made, on every distinct word of the course (1,998 today), read
alone.

1. *Compare.* The front end's line for the word is set against each pronunciation the dictionary lists for it,
   by the pilot's method (its rules R1 to R7, then an alignment sound by sound). The one that leaves the
   fewest differences standing after rules 2 and 4 counts; on a tie, the fewest differences in all, then one
   whose stress agrees, then one tagged Belgium. `notes/scripts/reading-check/recount.cjs` is these rules as
   they were measured.
2. *Spelling is no disagreement.* Two ways of writing one sound, or a regular process the front end leaves
   unwritten, never count:
   - `h` for `ɦ`, and `ɵ` for `ʏ`;
   - after a vowel, `ɪ` or `j` for `i`, and `ʊ` or `w` for `u` (the second part of a diphthong, a glide), with
     `ʌ` for `ɑ` before it;
   - before `r`, `ɪː` for `eː` and `ɔː` for `oː`, and a short `ɪ` for `eː` before a word's last `r`;
   - the length of `i`, `y` and `u`;
   - a voiced consonant for its voiceless twin (d/t, z/s, v/f, b/p, ɣ/x) beside another consonant or at the
     word's end, and a doubled consonant for a single one;
   - `n` for `ŋ` before `k`, `x`, `ɣ` or `ɡ`;
   - `sj` for `ʃ`, `tʲ` for `tj`, `ɲ` for `nj`, and a `j` between `i` and a vowel.
3. *Stress.* The sounds agree and the stressed vowel differs: the word goes into the corrections table, with
   the mark moved to the vowel the dictionary stresses.
4. *A misreading the sitting ruled* is rewritten in the same table, one symbol each: a full vowel where the
   dictionary has a schwa; `ɔ` where it has `oː`; `ɵ` where it has `y`; `ɪ` where it has `i`; `w` where it has
   `ʋ`. Two symbols voice B all but never met are rewritten wherever the front end writes them: `ɾ` before
   `r` is dropped, and `ɲ` becomes `nj`.
5. *Any other difference is left uncorrected, and counts against the reading.* As a single word, the word is
   held: the one check that applies to it speaks against it. In a longer string the sound check decides
   (its step 4). Three sounds or more that differ, or a loan sound (`ʒ`, `ɡ`) read as a Dutch one, mark the
   word as misread: it is held with every string that contains it.
6. *A word with no dictionary pronunciation* is not compared. As a single word it ships unconfirmed.
7. *No word is excepted by name.* A tracked list of words left as the front end reads them exists, and is
   empty. A word joins it, or leaves the held list with the dictionary's reading in the corrections table,
   only by a ruling that cites a written source, as the Flemish government's advice page is one.
8. *A row of the corrections table* holds the word, the front end's line, the corrected line, and the name of
   the dictionary entry. It copies none of the dictionary's transcription: which vowel is stressed, or one
   sound, is a fact about the word, as a noun's gender is in `test/data/dehet.tsv`.

Measured on the 1,443 single words that can be compared (`notes/verify/reading-check-recount.tsv`): 1,263
agree; 93 differ in stress alone; 36 take a rewrite, 5 of them with the stress too; 47 differ in a way no rule
puts right, and are held as single words; 4 are misread (deadline, gamen, stagiair, job), and 13 of the
course's strings hold one of the four. The words that stand only inside longer strings have not been
compared.

*In a clause.* The voice is given each clause as the front end wrote it, with its corrected words changed in
place.

- The front end writes one token for each word of a clause: in 4,451 of the course's 4,462 clauses. The
  others are the ten strings with a slash, which get a spoken form, and one clause that holds « 112 ».
- A word's token in a clause is not always the word's line read alone. Of 10,972 words in longer strings,
  5,627 are the same; 4,714 differ in their stress marks alone (ik, het and u lose theirs); 631 differ in a
  sound: at the word's edge, where the front end joins words (the `t` of wat before trager, the `d` of de
  after met), or because the word reads otherwise in a sentence (een, the numeral alone and the article in
  a clause).
- So a correction is kept as the changes it makes inside the word's line: the mark moved from one vowel to
  another, one sound rewritten. It is applied to the word's token in a clause when the token has as many
  sounds as the line, and the same sounds at the changed places. The mark the token carries there, main or
  secondary, is the one moved; a token with none is left.
- Where a token does not qualify, or the clause's tokens do not match its words, the clause is left as the
  front end wrote it, and the string's record names the word that went uncorrected.
- Measured on the pilot's 138 flagged words: in the 379 places where one stands in a longer string, its token
  is the line itself 367 times, differs in its stress marks 8 times and at an edge twice, and twice stands
  in a clause whose tokens do not match its words.

**The sound check** runs on every string of two words or more that holds no held word, with the corrections
applied.

1. *Compare.* The recording is transcribed. The text and the transcription are compared word by word, ignoring
   case, punctuation and the shape of apostrophes. A number in digits equals its words. So does a respelling
   on a short tracked list, seeded from the control set: Goedenavond for Goeienavond, Peters for Peeters. And
   a transcription that is the text written over and over counts as the text: the recogniser loops on very
   short clips (« de groenten, de groenten, »). After one whole round, the last may be cut short, even
   inside a word.
2. *Two tries.* Equal: confirmed. Otherwise a second recording is made and tried; if it is equal, it is the
   one that ships, confirmed. The second must be another recording: the tool makes it later in the same
   process and checks that its bytes differ from the first (« The files », below).
3. *The second voice.* Both differ: the same line is made in voice A (`nl_BE-rdh-medium`, pinned the same
   way), twice. If either gives the text back, voice B fails where voice A does not: the string is held.
4. *Both fail.* If the string holds a word the reading check speaks against (its rule 5), it is held: the
   dictionary and the recogniser both fault it. Otherwise it ships unconfirmed. Its recording is the try
   whose transcription is closer to the text, the first on a tie, and its reason names the words that
   differ.

A respelling is added to the list only by a ruling of the run controller, on what is written and never by
ear: two spellings of one word, or of one name.

Measured on the control set, before the rules on digits and on loops were added
(`notes/scripts/reading-check/d84-control.cjs`, on the saved transcriptions): 25 of the 30 sentences
confirmed, 3 of them on the second try; 5 unconfirmed; none held. Two of the five fail only on a number
written in digits, which rule 1 now takes as equal.

*Two words.* A string of two words takes the sound check, as D84 has it. Measured on fifty of the 844 (40 an
article and a word, 10 others; `notes/verify/two-words.md`): 43 confirmed on the first try and 2 on the
second; 4 unconfirmed (de appel, de oom, het cadeau, het dossier: neither voice is given back); 1 held (nog
eens: voice A is given back twice, voice B never). Without the rule on loops: 35 and 7 confirmed, 5
unconfirmed, 3 held. Half a second of silence added on each side of a clip made the loops more frequent (23
of the 50 given back exactly, against 35): a clip is transcribed as it is.

**What the sitting settled beyond the question**, for the maintainer to check:

- *Both voices fail, and the dictionary lacks one of the words* (a name, a Flemish form). D84 holds a string
  « only if voice B fails where voice A does not », so it ships unconfirmed.
- *Sounds are corrected in five ruled kinds only.* D84 says the dictionary's reading goes into the table. Used
  for every difference, it would put sounds the voice hardly met into loanwords, and replace what the
  sitting takes for everyday Flemish (tanken, plastic, app and cash with `ɑ`, living with a long `i`) by the
  dictionary's standard. Nobody on the project can rule between the two (D78).
- *A reading the dictionary speaks against, and no rule puts right, is not shipped as a single word:* it is
  held (47 words today). In a sentence the recogniser decides, and the string is held if both voices fail.
  A word misread in three sounds or more, or in a loan sound, is held with every string that contains it (4
  words, 13 strings). D84's « held only if » was about the sound check.
- *Stress follows the dictionary, with no exception.* The sitting first meant to keep the front end's stress
  for burgemeester and stadhuis, then read the Flemish government's advice, which gives the dictionary's.
- *A slash or a bracket.* The voice is given a spoken form: a slash between alternatives is read as a comma,
  and a bracketed gloss is left out (« het recept (arts) » is spoken « het recept »). 11 strings today; the
  list is tracked, and the sound check compares against the spoken form.
- *Two habits of the recogniser count as no difference:* a number written in digits, and a short text
  written over and over. D84 named respellings only.

## Hand-off to the plan-writing session

**The plans:** two, the second written once the first has run and the maintainer has made the phone check
(D91).

- `docs/superpowers/plans/<date>-phase-6a-hear-it-on-the-phone.md`
- `docs/superpowers/plans/<date>-phase-6b-the-whole-course.md`

How each plan is written and run:

- It runs with `docs/agents/plan-runs/run-controller.md`, `Mode: one session` (D91). Neither plan has a
  drafting lane: no task is a `fan-out`. It is written in the D-table form above, and its header cites the D
  rows it carries.
- Its branch (`phase-6a`, `phase-6b`) is cut from `phase-6`, which is cut from `main` with this file and plan
  6a on it. Each plan ends with one gate, as plan 5b4's task 15 did: the learner pass in Edge, then the run's
  pull request into `phase-6`, which the maintainer merges. In 6b the same gate goes on to the release PR,
  `phase-6` → `main`.
- **Classes.** By `design-sitting.md` nothing here is `engine`: no task touches how a session is composed or
  scheduled, stored records, reset, migration or sync. Four tasks carry `Class: engine` all the same, for the
  models that class sets (D91): the player, the storing, the reading check and the sound check get an Opus
  task controller and reviewer, and a Sonnet re-reviewer. Each plan's header says so.
- **The full run is a session of its own.** A task cannot hold a command of many hours (`task-controller.md`:
  a command an agent started stops when its turn ends, and the suite is its one long wait), and a code-lane
  task cannot wait for a gate. The kit's form for such a task is `Class: sitting` (`run-controller.md`, step
  1b): the run controller launches a session with the task's brief and stops the run. That session starts the
  tool, waits for it, starts it again if it stopped early, then launches the next run controller, which takes
  the run up at the next task (`one-session.md`: « the next one is the session that sitting launches »).
  Its output is reviewed like any other change: the next task, a `mechanical` one, commits what the tool
  wrote and sets the pins, with its verifier and its reviewer. How the output passes from the one to the
  other (left in the worktree, or on a commit of the sitting's own) is settled when the brief is proved. So
  6b takes three sessions: before the run, the run, after it. No plan has used that class since phase 2
  added it, and `design-sitting.md` and `CLAUDE.md` do not list it: plan 6b's writer proves its brief on a
  throwaway run of a few strings, and its docs task adds the class to both lists.
- **Bounds on the full run.** If the recordings weigh more than 40 MB, if more than 200 strings are held, or
  if more than 600 ship unconfirmed, the task after the run commits nothing and returns `needs design`: D82
  was answered on 30 to 40 MB, D83 on about 30, and D84 on lists the samples put at about 80 held and 320 to
  420 unconfirmed (« What nobody has measured », below). Inside the bounds the run goes on, and the
  maintainer is told the figures in one line.
- **Previews.** Vercel's previews sit behind its login. Both phone checks and the run's own passes reach a
  preview as plan 5b4's D75 settled it: the maintainer adds a Deployment Protection Exception for the branch's
  preview domain when the pull request opens and removes it after the merge. The gate gives them the numbered
  steps, with direct links.
- Before writing it, read #12 as amended, ADR 0005, `design-sitting.md` (the brief and gate forms), the inputs
  listed above, and plan 5b4 for its last gate and its use of the learner pass on a preview.
- Every brief is proved on a throwaway copy, then read by a checker that did not write it, as phase 5b's were.
  A brief that needs the voice or the recogniser is proved on a handful of strings, never on the whole course.

**Words the plans and the code use** (GLOSSARY.md gains them in 6b):

- a **recording**: one fixed string of the course, spoken ahead of time by the course's voice;
- the **course's voice**: the voice of D79; the **device's voice**: `speechSynthesis`, as today;
- a **pack**: one file that holds recordings end to end: a unit's, the conversations', or the rest;
- the **recordings table**: the file that maps each spoken string to its place in a pack;
- **held**, **unconfirmed**, **confirmed**: as defined above; **pulled**: held on the maintainer's word (D92).

**The design, part by part.** Each part is a call of this sitting, made so that no implementer has to design.
The measured facts behind each are in the inputs.

*What is recorded.*

- One function lists every fixed string the course can speak, from the built course. It has one entry for each
  place in the page's code that hands a text to `NL.speech.say` (the 22 places `notes/verify/spoken-set.md`
  counts), with the function that lists that place's texts, the default name, town and company filled in. The
  tool, the suite and nothing else use it. It lives beside the tool and loads the page as the suites do,
  through `test/lib/browser.js`.
- Two guards keep it true. Every call of `say` and every `data-say` in `src/` belongs to an entry of the
  lister, counted file by file: a new one fails until it is declared. And the lister's own suite plays one of
  each kind of screen in the fake browser (a session with each spoken exercise, a conversation, a Luisteren
  clip, a Lezen text, the reference pages, the doctor): every text that reaches `say` must be on the list.
- The doctor's sentence, « Goeiemorgen, alles goed met u? », is a string like any other.

*The key.* A recording is found by the exact text handed to `say`, nothing else: no item id, no normalising.
So a sentence with the learner's own name is simply not found, and the device's voice speaks it; a learner
who keeps the defaults hears the recording. The same text spoken on several screens is one recording.

*The files.* All tool-written, never edited by hand.

- `audio/index.json`, the recordings table: a version, the voice's name, and for each pack its file name, its
  unit, its byte length, its sha256, and its recordings as `[text, offset, length]`.
- `audio/<pack>.<first 8 hex of its sha256>.pack`: one per unit (what the unit's items, its rules' three
  drills and its text speak), one for the conversations (Luisteren speaks the same lines), one for the rest
  (the reference pages and the doctor's sentence). 58 packs for today's 56 units. A string spoken in several
  places lives in one pack: its first unit's, else the conversations', else the rest's. Counted: 3,502
  strings are spoken in a unit, 183 only in the conversations or Luisteren, 157 only elsewhere. A pack is
  recordings end to end, each a whole MP3 as the listening page's were encoded.
- Under `tools/audio/`, tracked and never shipped: one record line per spoken string (its pack, its
  recording's sha256 and bytes, its state, its reason, the transcription); one line per distinct word (the
  reading check's verdict); the corrections; the words left as read; the spoken forms; the allowed
  respellings; the held list, with a reason and a date per string; the pins.
- `.gitattributes` marks `audio/*.pack` binary, so no checkout rewrites a byte.
- A recording's bytes depend on what the process made before it. With voice B's file, a fresh process given
  the same strings in the same order wrote the same bytes (50 of 50 clips); in another order it did not (15
  of 15); voice A's file never did (0 of 50). So nothing rests on making a recording again to compare it,
  and a second try is made later in the same process. A recording is remade only when its stamp changes:
  its text, its spoken form, its corrections, or the voice's fingerprint. A pack is rebuilt from its own
  bytes plus the recordings that changed.

*The player*, inside `say`, so that every screen follows without a change of its own.

- One `Audio` element for the whole page. The first tap or key press primes both ways of speaking, inside
  its handler: a silent play on that element, and a silent utterance on the device's voice. What is known
  for iOS (`research/browser-audio.md`, « Safari on iOS »): a media element must be played directly from a
  tap's handler (WebKit's 2016 post); WebKit's `HTMLMediaElement.cpp` removes that restriction from the
  element when it loads a source during a tap, which suggests that the element is then free, and that
  element alone (the function's body was not read); and by `SpeechSynthesis.cpp`, `speak()` outside a tap
  returns without a sound and without an error until a `speak()` made in a tap has lifted its restriction.
  That priming frees both is the design's inference; the phone check tries it.
- `say(text, opts)`: stop whatever is speaking, recording or device voice. If the recordings table has the
  text, play its recording. Its bytes come from memory, else from the stored pack, else from the host by a
  byte range of the pack; if the host answers with the whole pack, the recording is cut out of it. They are
  played from an object URL of that slice. Until the table itself has arrived, the device's voice speaks.
- The rate is `opts.rate`, 1, 0.62 or 0.6 as today (D86), with the pitch preserved. A browser resets an
  element's rate when its source changes: the rate is set after the source, as the default rate too, and
  again when playing starts.
- The device's voice speaks the same text, exactly as today, when there is no recording, when the fetch
  fails, when the element reports an error or refuses to play, and when the recording has not started within
  a set wait. The wait is one named constant, set from the delay the phone check measures; the plan starts it
  at 1,200 ms.
- A newer `say` wins: a recording whose bytes arrive late never plays over it. `opts.onend` fires once, when
  the recording or the device's utterance ends. `stop()` stops both. A new `opts.device` forces the device's
  voice (the doctor uses it).
- Recordings are on only where the build says so: `build.sh` writes one flag into `index.html`, never into
  `artifact.html`, which keeps the device's voice (a claude.ai page may not fetch media from another host).
- `capability()`, `needsVoice`, `said` and `compose()` are not touched, and no stored record changes.

*Storing, and the download of D82.*

- Recordings are stored in Cache Storage under one new name, `vlaams-audio`. It joins the names that keep
  their spelling (`CLAUDE.md`). IndexedDB is not touched: `vlaams-onderweg` keeps its version.
- After the first screen, while online, the page fetches `audio/index.json`, stores it, drops the stored packs
  it no longer names, and fetches the missing ones one at a time. First come the packs of the units whose
  items a session started now would hold (asked from `compose()`, never a second calculation; a pack is
  found by its unit), then the conversations and the rest, then the other units in course order. A string
  that lives in another unit's pack is fetched by range if it is played before that pack arrives.
- Each pack is checked by its length, and by its sha256 where the browser can, before it is stored. A failure
  stops the queue until the next load or the next return online. Fetches bypass the browser's own HTTP cache,
  so nothing is kept twice.
- The page asks the browser once to keep its storage (`navigator.storage.persist()`), without a prompt of its
  own, and shows the answer on the doctor screen.
- Offline, the stored table and packs are read directly. Where Cache Storage is missing, recordings play by
  byte range while online, and nothing is stored.
- The service worker changes in two places, and gains its first test. It no longer answers a request under
  `audio/`, so the browser handles ranges itself and the worker stores no second copy. On activation it keeps
  `vlaams-audio`. Its own cache becomes `vlaams-v3`, so the copies an old worker may have stored during the
  first load go with `vlaams-v2`. An old worker's late write can still leave one behind: at the end of each
  download the page removes any `audio/` entry from every cache but its own.
- `vercel.json` gains two rules: `audio/index.json` is never cached, and a pack, whose name holds its
  fingerprint, may be cached for good.

*The doctor*, the one screen that says what a device is doing.

- A block « recordings »: how many are on this device, as counts, never a percentage; whether the browser
  keeps the storage; for the last sound played, where it came from (stored, fetched by range, cut from a
  whole pack, the device's voice) and how long it took to start.
- Four test buttons on its sentence: the stored recording; the same recording fetched by range, the store
  left aside; the device's voice (`opts.device`); the device's voice started a second and a half after the
  tap, as a fallback would be.

*The tool*, `tools/audio/`, with its own `package.json` as `tools/learner-pass/` has: `onnxruntime-web`
1.22.0, `espeak-ng` 1.0.2 and `sherpa-onnx` 2.0.4, installed with `--ignore-scripts`. ADR 0005 already allows
the factory its dependencies; the page gains none.

- **Pins.** The voice's two files, voice A's two files and the recogniser (Whisper `turbo`, int8: archive of
  563,790,207 bytes, sha256 `b11acbbcd660b44a8e0df33724feb5aaa709cf65668f2823d59f656312544f22`), each by URL,
  bytes and sha256, fetched into the git-ignored `.cache/` as the kit fetches its exports. A file that does
  not match its pin stops the run. `ffmpeg` is found on the machine; its version goes into the record. The
  dictionary is the extract the kit already pins (`tools/content/lib/cache.js`).
- **Steps**, per string: the spoken form; the front end's lines, clause by clause as Piper cuts them
  (`notes/scripts/pm.mjs`); the corrections; the voice, with the inference values of its own config; the
  silence trimmed to 0.05 s at each end; MP3 at 48 kbit/s, mono, no metadata; the checks; the pack.
- **One run command** does what is owed and nothing else, and can be stopped and started again at any point.
  It can be limited to named packs and to a length of time, so that an agent, whose commands end after ten
  minutes, makes 6a's recordings in a few slices.
- **Time.** Voice B makes a short string in 0.77 s (50 two-word strings, four processes at once). One
  recogniser takes 26.9 s a string: about 17 hours for one try of each of the 2,277 strings of two words or
  more, before second tries and voice A. Ten at once took 128 s a string each, 12.8 s overall; eight at
  once, on the two-word clips, 7.7 s overall (100 in 767 s); each loads a model of 1.04 GB. By the two
  samples, second tries and voice A add about half as many transcriptions again: 7 to 12 hours in all at
  those two rates, as an estimate. The plan measures how many this desktop runs at once and takes the
  fastest.
- **The run's report**: the counts by state and reason, the total bytes, the lists. The suite pins each of
  them both ways.
- **Pulling** (D92): one command takes a string and the maintainer's words, puts it on the held list as
  `pulled`, and rebuilds its pack without it.
- The tool's own tests run without the voice or the recogniser: the lister, the rules of both checks on
  saved lines and transcriptions, the stamps, the pack and table writer, each refusal. They join
  `test/run-all.sh`.

*The suite and the learner pass* (D90).

- `test/lib/browser.js` gains, as one more opt-in, what the player needs: a `fetch` that serves a folder and
  honours a byte range and can be made to fail, a Cache Storage, and an `Audio` that records what it was given
  (which bytes, which rate), resets its rate when its source is set as a browser does, and can end, fail or
  refuse to play. The existing suites do not opt in and stay as they are.
- A suite for the page: the recording when there is one; the device's voice for a text with the learner's own
  name, for a learner's own word, when the fetch fails, when the play is refused, when the wait runs out; the
  slow rates; `onend` once; `stop()`; a newer `say` over a late one; offline with and without the packs
  stored; the download's order, its resume, the packs dropped after a change; the two rules of the service
  worker, run in a `vm` with fakes.
- A suite for the files: every string of the lister has a recording or is held, and nothing else has one; each
  pack and each recording matches its sha256; the total bytes and every count are pinned both ways; every
  held or unconfirmed string has a reason; every correction names its dictionary entry and a word of the
  course.
- Between 6a and 6b most strings have no recording yet. That count is pinned both ways as the units owed
  their text were (D55), and is 0 before the release PR.
- The learner pass logs a `rec:` line when a recording starts, with the rate the element reports, as it logs
  `tts:` lines. Its server answers a byte range (today it answers every request with the whole file). It can
  switch the browser offline. Its release check plays D92's list.
- TESTING.md says what no test sees: how a recording sounds, and the iPhone.

*The screens of 6b* (D87).

- The credits screen, from the settings, in both languages: the voice by name, « synthetic voice », its
  credit as the review words it (« Voice: Piper nl_BE-nathalie-medium; base model trained on Hi-Fi TTS
  (NVIDIA, CC BY 4.0, https://www.openslr.org/109/), reader Cori Samuel (LibriVox) »), then each source
  `ATTRIBUTION.md` names, with a link to its full list. The voice's card is committed beside the other
  credits, as Piper asks of whoever ships a voice's output.
- The notices that describe the device's voice are reworded in both languages, because they would be wrong as
  written: the home notice, the settings line, the doctor, and the six `voiceNote*` and `voice*Title` strings.
  With recordings on, the device's voice is the net, for the learner's own name, town, company and words. The
  speakers of Lezen show whenever recordings are on, not only when the device has a Dutch voice.

**What 6a must cover (hear it on the phone):**

- The lister and its guards; the tool as far as making, trimming, encoding, packing and recording, with no
  check yet (those strings' state is « unchecked »); the tool's tests.
- The first recordings, committed: units 1 to 3, the conversations and the rest, about 520 strings (183 and
  157 counted; the three units about 180, by A1's average). A new learner on a preview meets exactly these:
  the first sessions, the conversations and Luisteren, which are open from the start, and the reference
  pages.
- The player, the storing and the download, the service worker, the doctor's block, the build (`audio/` copied
  into `dist/`, the flag, `.gitattributes`, the two rules of `vercel.json`), `artifact.html` proved unchanged
  in what it speaks.
- The page's suite and the files' suite, with the count still owed pinned.
- The learner pass's three additions, and a pass in Edge.
- The docs that the code makes true at once: CLAUDE.md (the tool, the tool-written folder, `vlaams-audio`),
  TESTING.md, the tool's README.
- The gate that ends it, below.

**The check that ends 6a (D89).** On the preview of 6a's pull request, on the iPhone in Safari, about ten
minutes. The gate hands the maintainer this list; the doctor's block gives the measured half.

| What they do | What it shows | If it fails |
|---|---|---|
| Open the doctor and tap its four test buttons. | Whether a stored recording plays; one fetched by range, and its delay; the device's voice; the device's voice started late. | A recording that does not play: the player tries the same bytes as a `data:` URL, and the check is made again; failing that, a design sitting (recordings as single files). The late voice silent: a design sitting on the fallback. The delay is no failure: the wait is set from it. |
| Start a session; go through a few cards. Open a conversation and a Luisteren clip. | Whether a recording may start by itself after a tap. The doctor's last line says a recording played, not the device's voice. | A design sitting before 6b is written. It starts from priming on every tap. Web Audio is the weaker remedy: the silent switch mutes it unless the page sets the audio session to playback, iOS 17 and later. |
| Tap a slow button on a sentence. | That the recording is slowed, and how it sounds in Safari. | D86 reopens; the tool can make the second set (the listening page's « spoken slowly »). |
| Switch the phone to silent; tap the doctor's first and third buttons. | What silent does to a recording, and to the device's voice. | Nothing is built either way. They say whether it suits them; if not, a design sitting. |
| When the doctor says every recording of 6a is on the phone: airplane mode, then tap speakers. | Stored recordings play offline. | A design sitting: the store. |
| Close Safari, open the preview again. | The count is still there; whether the browser keeps the storage. | The same sitting. |
| Add the preview to the Home Screen, open it there, repeat the first, second and fifth lines. | The same from the Home Screen, which has a storage of its own. | As above. |

The same list, less the silent switch and the Home Screen, is played in Edge by the learner pass. A point that
fails goes to a design sitting before plan 6b is written; a point that passes is written into 6b as measured.

**What 6b must cover (the whole course):**

- The reading check and the sound check, as « The two checks of D84, as they run » sets them, with the
  corrections, the words left as read, the spoken forms, the respellings, the second voice and the two lists.
- The full run, on this desktop, as a session of its own: every string made and checked, the recordings of 6a
  checked too. Then the commit: the packs, the table, the records, the lists, and the suite's pins (strings,
  recordings, held and unconfirmed by reason, corrections, total bytes). The count still owed goes back to 0.
- Pulling a recording (D92).
- The credits screen and the reworded notices (D87).
- The docs: an ADR, numbered 0010, that records why the course speaks from recordings made ahead by a
  synthetic voice that nobody hears before it ships, and what guards it; CLAUDE.md, with the `sitting` class;
  `design-sitting.md`, the same; GLOSSARY.md; ATTRIBUTION.md with the voice, its card, and the facts the
  corrections take from the dictionary; README's « À venir »; TESTING.md.
- The release, in the plan's last gate: the preview backup (D54), the release PR `phase-6` → `main`, the
  learner pass online and offline and the learner's check on its preview (D92), then the maintainer merges.

**Likely tasks:**

6a — hear it on the phone

| # | Task | Class |
|---|---|---|
| 1 | The lister of spoken strings, and its two guards | mechanical |
| 2 | The tool: pins, spoken forms, front end, voice, trim, MP3, packs, the recordings table, the records; its tests | mechanical |
| 3 | The first recordings (units 1 to 3, the conversations, the rest), committed; the files' suite; the count still owed pinned | mechanical |
| 4 | The player inside `say`; the fake browser's doubles; the page's suite | engine |
| 5 | Storing and the download; the service worker and its first test | engine |
| 6 | The doctor's block and its four test buttons | mechanical |
| 7 | The build: `audio/` into `dist/`, the flag, `.gitattributes`, `vercel.json`; `artifact.html` on the device's voice | mechanical |
| 8 | The learner pass: `rec:` lines, byte ranges, the offline switch | mechanical |
| 9 | Docs: CLAUDE.md, TESTING.md, the tool's README | mechanical |
| 10 | Gate: the learner pass in Edge; the run's PR into `phase-6`; the maintainer's check on its preview, on the iPhone (D89) | gate |

6b — the whole course

| # | Task | Class |
|---|---|---|
| 1 | The reading check: the comparison, the spelling rules, the corrections table, corrections inside a clause | engine |
| 2 | The sound check: the recogniser, the comparison, two tries, the second voice, held and unconfirmed | engine |
| 3 | The full run, a session of its own: every string made and checked | sitting |
| 4 | The run's output committed: every recording, the records, the lists, the pins; the count still owed at 0 | mechanical |
| 5 | Pulling a recording | mechanical |
| 6 | The credits screen and the « synthetic voice » line, in both languages | mechanical |
| 7 | The notices on the device's voice reworded, in both languages; Lezen's speakers | mechanical |
| 8 | Docs: ADR 0010, CLAUDE.md, `design-sitting.md`, GLOSSARY.md, ATTRIBUTION.md and the voice's card, README, TESTING.md | mechanical |
| 9 | Gate: the learner pass in Edge; the run's PR into `phase-6`; then the release PR `phase-6` → `main`, the learner pass on its preview online and offline, the learner's check (D92); the maintainer merges | gate |

**What nobody has measured**, so the plans do not build on it as fact:

- Everything in « The check that ends 6a »: none of it has been seen on the iPhone. Nothing has been played
  there from an object URL of a slice, or from a timer, and the device's voice has not been started outside a
  tap once recordings play.
- The real total size, the time of the full run, and how many strings end held or unconfirmed. By the samples,
  about 80 strings would be held (47 single words the dictionary speaks against; 13 strings through the four
  misread words; 1 of 50 two-word strings, so about 17 of 844; none of 30 sentences), and 320 to 420 would
  ship unconfirmed, about one recording in ten (108 single words with no dictionary pronunciation; 4 of 50
  two-word strings, about 68 of 844; 3 to 5 of 30 sentences, 143 to 239 of 1,433). Estimates from small
  samples.
- Whether a correction makes a word better. Nobody hears it (D78).
- Where the dictionary's reading is the Netherlands' and not Flanders'. On stress, the one Belgian source the
  sitting read sides with the dictionary on the two words it had doubted. On sounds, no source was read:
  the rules correct five kinds of plain misreading and hold the rest.
- Whether another setting of the recogniser spares the loops on short clips: its `tailPaddings` was left at
  its default.
- How voice B says a sound it met rarely. Its base voice is English, which has `ʃ`, `ʒ` and `ɡ`; nine
  strings hold a colon, a mark it met 8 times.
- Whether the host takes about 30 MB more in a deployment from Git: its documented limit of 100 MB is for
  another upload path.
- What the device's voices do today with a slash, a bracket or a digit.
- The `sitting` class, in a run: no plan has used it.

**What the plans must not do:**

- Touch `compose()`, the scheduler, `capability()`, `needsVoice`, `said`, stored records, reset, `resetAt`,
  `base`, `ENGINE_EPOCH` or sync.
- Add, rename or drop a storage key or a stored field, or change IndexedDB's version. `vlaams-audio` is the
  one new name, and it is Cache Storage.
- Add a dependency, a bundler or a server to the page. Put the voice, the recogniser or any model in the
  repository. Let CI make or check sound.
- Use a recording made by a person, a second voice in the app, or a second, slow set (D81, D86). Add a setting
  that turns the recordings off (D87).
- Edit `audio/` or the tool's records by hand, or commit a recording the tool did not make.
- Rule a new kind of correction or a new spelling rule inside a run: the reading check's rules are this
  file's, and a new one is a design question. A word is left as read, a held word is given the dictionary's
  reading, or a respelling is allowed, only by the run controller's ruling on a written source: never by an
  implementer, and never by ear.
- Copy a transcription of the dictionary into a tracked file.
- Give `artifact.html` recordings.
- Release anything of phase 6 into `main` before the release PR. Push to `main`.
- Ask a person to judge the Dutch of a recording by ear (D78), or add a check of the recordings beyond the two
  of D84: a new check is a design question.
- Commit a preview backup, a personal name, or a credential.
- Edit #12 beyond the approved amendment.

## The amendment to #12

The exact paragraphs that change, old text first. Nothing is applied to #12 until the maintainer says yes to
that action.

**User Stories** — five added after story 62:

> + 63. As a learner, I want every word and sentence of the course spoken by the same Flemish voice, so that
> +     what I hear does not depend on the voices my phone happens to have.
> + 64. As a learner, I want that voice to work without a connection once the app has fetched it, so that I can
> +     study wherever I am.
> + 65. As a learner, I want the slow button to slow the same voice, so that slow and normal sound like one
> +     speaker.
> + 66. As a learner, I want my phone's own voice to speak whatever has no recording, so that nothing I tap is
> +     ever silent.
> + 67. As a learner, I want to see where the app's voice, its sentences and its word data come from, so that I
> +     know what I am listening to and reading.

**Implementation Decisions** — « Audio belongs to the content work, not the language work. », everything after
its first sentence:

> − **Audio belongs to the content work, not the language work.** Real recordings need hosting, fetching on
> −   demand, caching after first play and a synthesised fallback. That is an asset-delivery subsystem the app
> −   does not currently have, and it is unrelated to which language the interface is in.
> + **Audio belongs to the content work, not the language work.** Every fixed string the course speaks, single
> +   words included, is recorded ahead of time by one synthetic Flemish voice and shipped with the page. The
> +   recordings live in the repository, the page's own host serves them, and each device fetches the whole set
> +   in the background the first time, then plays it online or offline. The device's own voice stays as the
> +   fallback: for what cannot be recorded ahead (the learner's own words, a sentence that holds their name,
> +   town or company) and for any string held back. The slow button slows the same recording. Nobody on the
> +   project can judge Dutch by ear, so nobody listens: two machine checks gate each recording, its reading
> +   against a dictionary and its sound against a speech recogniser. A recording they speak against is held
> +   back, and its string keeps the device's voice; one they can neither confirm nor fault ships, marked
> +   unconfirmed. The accent rests on what the voice says of itself. Every source the app uses is credited
> +   inside the page, the voice among them and named as synthetic, so that a paid app stays possible. The
> +   tool that makes the recordings is run, never deployed. The decisions are D77–D92 of
> +   `docs/superpowers/plans/2026-12-26-phase-6-design-sitting.md`.

**Testing Decisions** — « Mechanical guards, run with every change. », one sentence appended:

> + Every string the course speaks having a recording or being listed as held back, no recording left over,
> + each recording still the file its tool made, and the recordings' total size.

**Testing Decisions** — « Where a budget replaces a demand for zero », the last sentence, and one appended:

> − … A count of items or units still owed their notes, decoys or text is not such a budget: it may rise
> −   between two merges of one phase, and is back to zero before that phase ships.
> + … A count of items, units or strings still owed their notes, decoys, text or recording is not such a
> +   budget: it may rise between two merges of one phase, and is back to zero before that phase ships. Nor is
> +   the count of strings held back, or of recordings shipped unconfirmed: neither is meant to reach zero,
> +   and each is pinned both ways so that it cannot change unnoticed.

**Testing Decisions** — « Five things only the learner can check » becomes six:

> − **Five things only the learner can check**, because no test can:
> + **Six things only the learner can check**, because no test can:
>
> (a bullet added at the end)
> + - after the audio, on the phone: first a few units on a preview, before the rest is built (speech that
> +   starts by itself, the slow button, the phone on silent, the recordings kept and played offline); then, on
> +   the release's preview before it is merged, one session, one conversation, one listening clip and two
> +   sentences of a text, and a few exercises offline, judging whether the voice is clear, prompt and never
> +   silent, not whether the Dutch is right

**Out of Scope** — four lines added after « Long-form listening and weekly missions »:

> + - **Recordings by people.** One synthetic voice speaks the whole course.
> + - **A second, slow set of recordings.** The slow button slows the one recording.
> + - **A setting that turns the recordings off.**
> + - **A listener who confirms the recordings.** Nobody on the project can. A recording the learner hears
> +   wrong is pulled, and its string keeps the device's voice until it is remade.

**Further Notes** — « What no check can see. », three sentences appended:

> + Nor how a recording sounds: its accent, and whether a native speaker would say it so. The voice is
> + synthetic, and two machine checks stand in for an ear the project does not have. The dictionary behind one
> + of them seldom marks a pronunciation as Belgian, so a reading it confirms or corrects may be the
> + Netherlands' and not Flanders'.

**Further Notes** — « Phase order. », one sentence appended:

> − … The A2 content runs as four plans released once, and its learner's check is made on the release's
> −   preview, before the merge.
> + … The A2 content runs as four plans released once, and its learner's check is made on the release's
> +   preview, before the merge. Then audio, as two plans released once: the learner tries a few units on the
> +   phone between them, and makes the learner's check on the release's preview, before the merge.

## Proposed unasked

Not decisions of this sitting, and not part of the amendment above: each needs its own yes.

- **An icon for the Home Screen.** D89 makes the Home Screen a way to study. The manifest lists two SVG icons
  and the page has no `apple-touch-icon`, so the shortcut on an iPhone probably has no proper icon. Not checked
  on the phone; the check that ends 6a would show it. A PNG icon and one line in the page would fix it.
- **The microphone and the sound still playing.** Nothing stops a sound when the microphone opens, today
  either: a long sentence still playing reaches the recogniser. One line at the microphone's opening would fix
  it for the device's voice and for recordings alike. A ticket of its own, with its test.
- **A device with no Dutch voice.** Once recordings exist, such a device hears Dutch everywhere a recording
  plays, but `capability()` and the doctor still describe it by its own voice. Left alone here, on purpose
  (the list above). Worth a look after the phase.
- **The 47 words the dictionary speaks against.** They are held, and keep the device's voice. A sitting could
  rule each one from written Belgian sources, the dictionary's reading or the front end's, as the Flemish
  government's advice page settles container. D78 put no one in that seat, and that page names few words.
- **Supabase's terms.** A paid app also rests on the sync's free plan, whose terms on commercial use were not
  read.
