# The recordings tool

`tools/audio/` lists every text the course speaks, checks how the voice will read each word, makes a recording of each
text, has a recogniser write down what it hears, and packs the recordings into `audio/`, which the page plays
(`NL.recordings`, `src/core/recordings.js`). One synthetic Flemish voice, Piper `nl_BE-nathalie-medium`, run as
WebAssembly; the MP3 by the desktop's ffmpeg. A text that fails the checks is **held**: it has no recording, and the
device's voice speaks it.

A session runs it on the maintainer's desktop. CI never runs it and never makes or checks a sound: the suites that
read its files or `audio/` need none of its packages, no voice, no graphics card, no ffmpeg, no `.cache/` and no
network. Its packages belong to this folder alone: nothing of them reaches `src/`, `index.html`, `artifact.html` or
`dist/`. The voice's credit is in `ATTRIBUTION.md`, in its section « Piper — la voix des enregistrements ». Why the
course speaks this way is ADR 0010.

Nobody listens to a recording (D78). Two machine checks stand in for the ear: the reading of each word against a
dictionary, before any sound, and the transcription of each recording of two words or more. Every recording also has
the bytes the page expects: an MPEG frame first and never an `ID3` tag, mono, 48 kbit/s. Two makings of one string are
never compared: the voice does not render the same bytes twice (none of 5, 40 and 5 recordings made again in fresh
processes came out identical when that was measured), so a test that expected the same bytes would be wrong.

## Install

Once, in this folder, into a new `node_modules` (git-ignored):

```sh
cd tools/audio && npm ci --ignore-scripts
```

`package.json` is private, has no scripts and pins `onnxruntime-web` 1.22.0, `espeak-ng` 1.0.2 and `playwright-core`
1.55.0 exactly; `package-lock.json` is made with `npm install --ignore-scripts --save-exact`. `--ignore-scripts` skips
the install script of `protobufjs`, which the voice does not need. The first two run as WebAssembly, on one thread,
with no native add-on; `playwright-core` drives the Edge that is already on the desktop and downloads no browser. Each
is loaded inside the function that uses it, never at the top of a module, so every other file of the tool reads
without them.

The desktop must also have:

- **ffmpeg** on the PATH, with `libmp3lame`; it is never vendored. A machine without it is refused in one line
  (`ffmpeg is not on the PATH: install it (it is never vendored) and start a new shell`), and a shell opened before
  the install does not see it. Its first `ffmpeg -version` line goes into `report.json`.
- **Edge and a graphics card** that runs WebGPU with 16-bit floats, for the recogniser. Without one the making stops
  at `Edge finds no graphics card that runs the recogniser (WebGPU, shader-f16)`.

## The pinned files, and `.cache/`

Everything the tool reads that is not in the repository is pinned (address, date, size, sha256) and kept in `.cache/`
(git-ignored). `lib/pins.js` holds fifteen files, about 1.8 GB, nearly all of it the recogniser:

- `voice/`: the course's voice, `nl_BE-nathalie-medium.onnx`, its `.onnx.json` config and its card, `MODEL_CARD`; and
  the second voice, voice A, `nl_BE-rdh-medium.onnx` and its config, which serves the sound check and is never
  shipped. No voice file is committed; the card of the course's voice is copied to
  `docs/attribution/piper-nl_BE-nathalie-medium.MODEL_CARD` and committed.
- `ear/`: the recogniser, Whisper large-v3-turbo in 16-bit floats, and the library and runtime that play it in Edge.

The dictionary is the content kit's Wiktionary extract, `kaikki/nl.jsonl`, pinned in `tools/content/lib/cache.js`.

```sh
node tools/audio/fetch.js .
node tools/content/fetch.js . kaikki/nl.jsonl
```

```
usage: node tools/audio/fetch.js <repo> [<name>...] [--from <folder>]
```

With no name it fetches the fifteen; a name is a pin's key (`voice/MODEL_CARD`) or its prefix (`voice`, `ear`).
`--from <folder>` copies the files from a folder that already holds them (found by their base names) instead of
downloading them. Each file is checked against its sha256 all the same, and a file that does not match is not kept.
The sha256 is the pin: a file that changed at its address stops the work with
`… the source changed, and the pin is to redo in a task`, and re-pinning is a task of its own, never a fix. It prints
`ok <key> <bytes> bytes, sha256 <12 hex>…` for each file (`(cached)` for one already there), `fail <key>: …` otherwise,
and sets exit code 1 on a failure.

Nothing leaves the desktop once the files are there: the recogniser's page, its library, its model and the clips are
served to Edge from 127.0.0.1, and no other address is asked for anything.

`make.js` and `one.js` stop with one `refused: …` line, exit code 1, when a package, a file of `.cache/` or ffmpeg is
missing or a file does not match its pin; the line says what to run. `one.js` asks for the course's voice alone;
`make.js` asks for everything but the card.

## One recording

```
usage: node tools/audio/one.js <repo> <out.mp3> <text>
```

Makes one recording, to try the chain after a change to it, with no check and no correction, and prints what its bytes
say: `ok <out> <n> bytes, spoken "<form>"`, the MPEG version, mono, 48 kbit/s and the decoded duration, and the silence
kept before encoding and the silence decoded. A recording starts `ff f3`, never `49 44` (`ID3`).

How a text becomes a recording (`lib/voice.js`, `lib/forms.js`): the spoken form is the text with each ` / ` read as
`, ` and each ` (…)` dropped, and no other rule (a new rule is a design question, never a choice made while making
recordings); espeak-ng, the front end, writes its phonemes clause by clause; the voice runs at its config's values; the
clip is peak-normalised and trimmed to 0.05 s of silence at each end (silence is `|x| < 0.01`); then ffmpeg, with
exactly `-c:a libmp3lame -b:a 48k -ac 1 -map_metadata -1 -id3v2_version 0 -write_xing 0` and no `-ar`, so MPEG 2 layer
III, 22,050 Hz, mono. A phoneme the voice's map lacks is refused (`the voice has no id for the phonemes "…" of "…":
nothing recorded`), never skipped. The decoded file holds more silence than the clip given to the encoder, because the
encoder and the decoder add some: only the clip given to the encoder is held to 0.05 s.

## The reading check

Before any sound, `lib/reading.js` compares the front end's line for every distinct word of the course, read alone,
with the pronunciations the dictionary lists for it. Two ways of writing one sound are no difference. Where the
dictionary lists several, the one that leaves the fewest differences no rule corrects counts; then the fewest
differences in all, then one whose stress agrees, then one tagged Belgium. Each word gets a verdict:

| Verdict | What it means | What follows |
| --- | --- | --- |
| `agrees` | no difference | nothing |
| `stress` | another vowel carries the stress | corrected: the mark moves to the dictionary's vowel |
| `rewritten`, `rewritten+stress` | the differences are of the five ruled kinds | corrected, sound by sound |
| `left` | the word is in `left-as-read.tsv` | nothing: it is read as the front end reads it |
| `differs` | a difference no rule corrects | the word alone is held; a longer string is decided by the sound check |
| `misread` | three sounds or more, or a loan sound (`ʒ`, `ɡ`) read as a Dutch one | the word is held, with every string that contains it |
| `none` | the dictionary gives no pronunciation | the word alone ships `unconfirmed` |

The five ruled kinds: a full vowel where the dictionary has a schwa; `ɔ` where it has `oː`; `ɵ` where it has `y`; `ɪ`
where it has `i`; `w` where it has `ʋ`. Two symbols the voice hardly ever met are rewritten wherever the front end
writes them, with or without a dictionary entry: `ɾ` before `r` is dropped, and `ɲ` becomes `nj`. A sixth kind is a
design question.

In a longer string, a correction is applied to the word's place in its clause when the front end wrote it there with
as many sounds and the same ones at the changed places. Otherwise the clause stays as the front end wrote it, and the
string's reason names the word, whatever its state: `uncorrected: <words>`, after the other reason if it has one.

## The sound check

A string of two words or more is made, and Whisper writes down what it hears of the very MP3 that will ship
(`lib/heard.js`, the rules; `lib/ear.js`, the recogniser). A single word skips this check, because the recogniser is
unreliable on one word: it rests on the reading alone.

The transcription gives the text back when the words are the same. These never count: case, punctuation, the shape of
an apostrophe, a hyphen, a number in digits, a spelling pair of `respellings.tsv`, and the text written over and over,
its last round cut short (the recogniser loops on very short clips). The digit 1 stands for `een` and for `één`, but the
two words are not each other: the course writes `één` where the numeral is said.

1. The course's voice, two tries. The second is another recording, made later in the same process, and its bytes must
   differ from the first's. The first try given back is the one that ships, `confirmed`.
2. Otherwise voice A, two tries on the same line. If one is given back, the course's voice fails where the other does
   not: the string is held.
3. Neither voice is given back: the string is held if it holds a word whose verdict is `differs`; otherwise it ships
   `unconfirmed`, with the try closer to the text, because the fault is then taken to be the recogniser's.

## States and reasons

| State | Reason | What it says |
| --- | --- | --- |
| `confirmed` | empty, or `uncorrected: <words>` | the check that applies vouches for the recording |
| `unconfirmed` | `no dictionary: <word>` | a single word the dictionary does not pronounce |
| | `not given back: <words>` | neither voice is given back; the words the closer try lost, and `+word` for one it added |
| `held` | `misread: <words>` | a misread word: no sound was made |
| | `reading: <word>` | a single word the dictionary speaks against |
| | `second voice: <words>` | voice A was given back, the course's was not |
| | `both voices: <words>` | neither was, and the dictionary speaks against these words |
| | `pulled: <the maintainer's words>` | the maintainer heard it wrong (`pull.js`) |

## The two ruled lists

Two lists are decided by a person's ruling, never by the tool. A row is added only by the run controller's ruling, on
what is **written** and never by ear, and it names its source.

- `respellings.tsv` (`heard written source`): two spellings of one word or one name. What the recogniser writes on the
  left counts as the word on the right.
- `left-as-read.tsv` (`word source`): a word left as the front end reads it, against the dictionary, on the word of a
  written source such as the Flemish government's language advice. It is empty.

A new row does not always make a string owed again. When a row of `left-as-read.tsv` takes a correction away, the
stamp of each string that had it changes, and the next making redoes them. When the word was held (`differs`,
`misread`), and for a new respelling, no stamp changes: give each held or unconfirmed string back with `pull.js … --again` first.

## Making the recordings

```
usage: node tools/audio/make.js [<repo>] [--packs a,b] [--minutes n] [--first n] [--workers n]
```

`<repo>` defaults to `.`; `--minutes`, `--first` and `--workers` take a positive integer; a flag it does not know
prints the usage line, exit code 1.

- Without `--packs`, every pack is selected. A pack is a unit's id, `scenarios` (the conversations and Luisteren
  clips) or `rest` (the reference pages); a name that is none of them is refused before anything is made.
- `--first n` makes only the first `n` owed strings of each selected pack, for a proof. It is cumulative: a second
  `--first 5` adds five more to each pack. A pack so cut is partial, and `report.json` says so.
- A recording that is owed and not made in this run keeps its place and still plays when its stamp is today's.
- `--minutes n` stops before the next string once `n` minutes are spent; the strings in flight finish. A stopped run
  exits with code 0: read its `stopped:` line, not its exit code.
- `--workers n` (default 6) is the number of voice processes. They and the recogniser start the first time something is
  owed: a run with nothing owed loads neither, and one of single words alone never opens the recogniser. The recogniser is
  one, and the processes take turns at it; one that gives no answer in a minute, or no text, stops the run, and so does an Edge that
  is not ready in five minutes. A process that dies stops the run (`a worker stopped (exit code <n>)`), and so does one that
  gives no answer in five minutes.

Each line is printed as soon as it is known, and nothing for a pack that is not selected:

```
reading: <n> words, <n> agrees, <n> differs, …
pack <name>: <S> strings, <O> owed[, first <n> only], <M> made[, <R> resumed], up to date
pack <name>: <S> strings, <O> owed[, first <n> only], <M> made[, <R> resumed], written <file> (<bytes> bytes, <n> recordings)
pack <name>: <S> strings, <O> owed[, first <n> only], <M> made[, <R> resumed], every string held
pack <name>: <S> strings, <O> owed[, first <n> only], <M> made[, <R> resumed], not written: <k> still owed
report: <recorded> recorded, <held> held, <owed> owed, <bytes> bytes; partial: <names, or none>
stopped: --minutes <n> is spent; run it again to go on
refused: <line>
```

`made` counts the strings decided, held ones included. The whole course is one background command,
`node tools/audio/make.js .`; on the maintainer's desktop it took 44 minutes.

A pack is written only when everything owed to it, within `--first`, is decided. Until then each decided string waits
in `.cache/audio-work/`: `<stamp>.json` (its state, its reason, what was heard and the sha256 of its MP3) and, unless it is held,
`<stamp>.mp3`. They are removed once the pack is written. A stopped, refused or killed run keeps them, and the next one
takes them up (`<R> resumed`), so an interrupted making is resumed by the same line. A string whose reading, a ruled list, or
the rules of the sound check changed in between is judged again, and so is one whose MP3 is not the one its state names.
Run it once more at the end to see
every pack `up to date`, the same `report:` line and an `audio/index.json` that did not change; `.cache/audio-work/`
is then empty: a making starts by clearing it of what is no longer owed.

One command at a time touches the packs and the tables. A making and a pull take a lock that the system holds for them: a
listening on a name made from the repository's real path (a named pipe on Windows, an abstract socket on Linux: the lock works
on Windows and Linux). A second command on the same repository is refused in one line, even through a symlink or a junction to
it; another repository, or a copy of this one, has its own lock; and the system
releases it when its process ends, killed or not, so there is no lock file to remove and no process number to mistake.

## Pulling a recording

When the maintainer hears a recording wrong (D92), a session takes it out, with their words:

```
node tools/audio/pull.js <repo> <text> <why>
node tools/audio/pull.js <repo> <text> --again
```

The first rewrites the string's pack without it and puts it in `held.tsv`, `pulled: <why>`; it prints `pulled "…": the
device's voice speaks it; <pack> holds <n> recordings`. The string stays held until its stamp changes, or until the
second form, which gives back a held string, or an unconfirmed one (it keeps playing until it is remade), and prints `owed again "…": run node tools/audio/make.js . (<n>
owed)`. `<text>` is the exact text the page speaks. `<why>` is words: blanks, or a flag other than `--again`, print
the usage. A pull cut in the middle holds, and the next making takes the string out of its pack. The command needs no voice, no package and no ffmpeg. It changes
what `test/recordings.js` pins: move its constants in the same commit.

## What it redoes

A string is kept by its stamp. The voice's fingerprint is the first 16 hex of the sha256 of the onnx's sha256, a
newline and the config's sha256; a string's stamp is the first 16 hex of the sha256 of
`JSON.stringify([text, spoken form, corrections, fingerprint])`, where `corrections` is `[[clause number, phonemes], …]`
for the clauses the reading check changed, and `[]` when it changed none. A recording is up to date when its row in
`records.tsv` has the stamp these give now, its state is one of the three above and its slice of the pack still hashes
to the row's sha256. A held string is up to date when its row in `held.tsv` has that stamp.

So a run makes only the strings whose text, spoken form, corrections or voice changed, keeps the committed bytes of
every other, and loses only the recording whose bytes were edited by hand. The rows phase 6a wrote as `unchecked` are
owed: they are made again and checked. A recording that is not remade keeps its place in its pack; new ones follow in
the lister's order; a pack nothing changed is not rewritten; a pack whose every string is held does not exist; and a
`.pack` that the new `index.json` does not name is removed by the tool.

The strings come from the lister, `lib/spoken.js`, which loads the page as the suites do and fills the default name,
town and company (Tom, Gent, Novatech): the strings that hold one are recorded with those. The page finds a recording
by the exact text it hands to `say`, so the lister is the one list the page and the tool share; a new place in `src/`
that hands text to `say` fails `test/spoken.js` until it is declared there.

## The files it writes

All written through a `.part` name and a rename, the text files in LF. `.gitattributes` keeps `audio/index.json` and
the `.tsv` files in LF and the packs binary; it has no rule for `report.json`, which a checkout with
`core.autocrlf=true` turns into CRLF. Never by hand: remake, do not edit.

- `audio/index.json`, on one line: `{ version: 1, voice, packs: [{ file, unit, bytes, sha256, recordings: [[text,
  offset, length], …] }] }`. The units come first in the course's order, then `scenarios`, then `rest`; `unit` is
  `null` for the last two. A recording is the bytes `[offset, offset + length)` of `audio/<file>`.
- `audio/<name>.<first 8 hex of its sha256>.pack`: whole MP3s end to end. Binary in `.gitattributes`.
- `tools/audio/records.tsv`: one row per recording, in the order of the packs: `text pack sha256 bytes state reason
  heard stamp`. `heard` is what the recogniser wrote, empty for a single word.
- `tools/audio/held.tsv`: one row per held string: `text reason heard stamp date`.
- `tools/audio/words.tsv`: one row per distinct word of the course: `word line verdict reads entry differs`. `line` is
  what the front end wrote, `reads` what the voice reads, `entry` the name of the dictionary entry compared, `differs`
  the number of differences no rule corrects. No pronunciation of the dictionary is copied: it may be read beside the
  entry's name, in the dictionary.
- `tools/audio/corrections.tsv`: `text clause phonemes`, one row per clause the voice reads otherwise than the front end
  wrote it. With it the suite computes every stamp without the front end.
- `tools/audio/spoken-forms.tsv`: `text spoken`, one row per string whose spoken form differs.
- `tools/audio/report.json`: `{ version, strings, recorded, held, bytes, states, reasons, owed, partial, versions }`;
  `reasons` counts each kind of reason, `owed` the strings neither recorded nor held as of now, `partial` the written
  packs that still owe a string, and `versions` holds `node`, the two WebAssembly packages, the recogniser (the start
  of its encoder's sha256), ffmpeg's first line and the voice's fingerprint. It differs from machine to machine by
  `versions.node`, so `test/recordings.js` reads its keys and never the file whole.

After a making or a pull that changes what is committed, move the constants of `test/recordings.js` to the new
`report.json`, `words.tsv` and `corrections.tsv`; `test/recordings.js` is the one place in the suites where a count of
committed recordings is written.
