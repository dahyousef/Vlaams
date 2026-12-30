# The recordings tool

`tools/audio/` lists every text the course speaks, makes a recording of the ones it is asked to make, trims and
encodes each, and packs them into `audio/`, which the page plays (`NL.recordings`, `src/core/recordings.js`). One
synthetic Flemish voice, Piper `nl_BE-nathalie-medium`, run as WebAssembly; the MP3 by the desktop's ffmpeg.

A session runs it on the maintainer's desktop. CI never runs it and never makes or checks a sound: the suites that
read its files or `audio/` need none of its packages, no voice, no ffmpeg, no `.cache/` and no network. Its packages
belong to this folder alone: nothing of them reaches `src/`, `index.html`, `artifact.html` or `dist/`. The voice's
credit is in `ATTRIBUTION.md`, in its section « Piper — la voix des enregistrements »; this file says nothing more
about licences.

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

The voice is two files, `nl_BE-nathalie-medium.onnx` and its `.onnx.json` config, and its card, `MODEL_CARD`. All
three are pinned in `lib/pins.js` (address, date, size, sha256) and kept in `.cache/voice/` (git-ignored). The two
voice files are never committed; the card is copied to `docs/attribution/piper-nl_BE-nathalie-medium.MODEL_CARD` and
committed.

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

`<repo>` defaults to `.`; `--minutes`, `--first` and `--workers` take a positive integer; a flag it does not know
prints the usage line, exit code 1.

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

All written through a `.part` name and a rename, the text files in LF. `.gitattributes` keeps `audio/index.json` and
the `.tsv` files in LF and the packs binary; it has no rule for `report.json`, which a checkout with
`core.autocrlf=true` turns into CRLF. Never by hand: remake, do not edit.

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
