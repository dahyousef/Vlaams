# The course speaks from recordings made ahead, and machines are the only check

Every fixed string of the course is spoken from a recording: made ahead of time on the
maintainer's desktop, by one synthetic Flemish voice, committed to the repository and
downloaded by the page. The device's own voice stays for what cannot be recorded ahead (a word
the learner adds, a string that holds their own name, town or company) and for what is held.

The device's voice differs from one phone or browser to the next, and some have no Flemish
voice at all. A recording is the same everywhere, and it works offline once downloaded.

Nobody hears a recording before it ships (D78). The maintainer is the learner and cannot judge
the Dutch, and nobody who can was brought in. So two machine checks decide, and a string that
fails is held: it has no recording, and the device's voice speaks it.

- **The reading**, before any sound: how the voice's front end reads each word is compared
  with the Wiktionary's pronunciation. A wrong stress and five ruled kinds of wrong sound are
  corrected; any other difference holds the word when it stands alone.
- **The sound**, for two words or more: a recogniser writes down what it hears of the file that
  will ship, and must give the text back in one of two tries. If a second voice is given back
  where the course's voice is not, the string is held.

What no check could vouch for, and none speaks against, ships and is recorded as unconfirmed.
After the release, a recording the maintainer hears wrong is pulled (D92).

The recogniser is Whisper large-v3-turbo on the desktop's graphics card, through WebGPU in
Edge. The design had named the same family of models on the processor, through `sherpa-onnx`.
Measured on the design's control set (phase 6b's plan, call K1), the graphics card's gave back 28 of the 30 sentences
within two tries, and flagged all 30 recordings in which one word had been replaced. It takes
about 0.7 s a clip, against 7.7 to 12.8 s, so the whole course is checked in one command.

## Considered options

Commons recordings of real speakers for single words, and a synthetic voice for the rest, was
the first idea. It was rejected for one voice throughout (D81): the course would have changed
speaker from a word to its sentence.

The device's voice alone, as before, was rejected as the main voice (D77). It stays as the net
under the recordings.

An ear was recommended: someone Flemish the maintainer knows, or a teacher paid for one lesson.
The maintainer chose neither (D78). Nothing prevents it later: a listener's verdict on a string
is a pull.

Correcting every difference from the dictionary was rejected. It would put sounds the voice
hardly met into loanwords, and replace what is taken for everyday Flemish by the dictionary's
standard, and nobody on the project can rule between the two.

## Consequences

The checks say that the right words are said, and that the dictionary does not speak against
the reading. They do not say that an accent is Flemish, that a sentence sounds natural, or that
a single word, which the recogniser never hears, came out clear. The voice's accent rests on
its own card, which says `nl_BE`.

A number is attached to none of this in the app: which strings are held or unconfirmed is in
`tools/audio/`, for a session to read.

The recordings are remade, not edited. A changed text, correction or voice makes its strings
owed, and `test/recordings.js` fails until they are made. That needs the maintainer's desktop:
its graphics card, its Edge and its ffmpeg. The tool has dependencies and the page has none, as
ADR 0005 has it.

Some points about the voice's papers are cleared by nobody: whether a voice's sound derives
from its training recordings, the consent of the people recorded, a licence for the sound
itself. They are accepted while the app is free (D88). Before any sale a lawyer reads them, and
if the answer is no, the recordings are remade with another voice.
