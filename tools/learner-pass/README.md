# Learner pass

Plays the built page the way a learner does, in a real browser: headless Chrome dressed as
Safari on iPhone (390×844, touch, `fr-BE`). Its fake recogniser behaves like Safari's did in
October 2026: interim results only, never marked final, and no end until `stop()`. Speech
synthesis is silent: each text the device's voice would speak is logged as `tts:<text>` (its start fires at once, then its end), and each recording that starts is logged as
`rec: <playback rate> <text>`. The silent utterance of a page's first tap (the priming of the player) is logged nowhere: `window.__primes` counts it. A text that has a
recording gives a `rec:` line and no `tts:` line.

Run it before asking the maintainer for a learner's check: after a release, or after any
change to a screen, the mic or the shell. The vm suite (`test/run-all.sh`) calls screens'
click handlers directly, so it cannot see a tap the shell never routes, nor a recogniser's
real timing. Phase 3 shipped with « Je ne peux pas parler » dead and Safari's mic never
scoring, while that suite was green.

## Setup

Once: `npm install` in this folder. It installs `playwright-core` only, which drives the
Chrome already installed on the machine (`channel: 'chrome'`), or Edge when
`LEARNER_PASS_CHANNEL=msedge` is set (any Playwright channel name works); it downloads no browser.
Nothing here is part of the app, the build or CI.

## Run

Build first (`sh build.sh`). Each script takes the folder that holds `index.html`, the
repository by default, and exits 1 with one `PROBLEM:` line per fault.

| Script | What it plays | Clean run ends with |
|---|---|---|
| `node tools/learner-pass/days.js` | sessions on study days 0–20, the clock moved forward, until spoken cards come up; each mic path once: right, wrong then right, ending by itself, and « Je ne peux pas parler » | `THE STUDY DAYS PLAY THROUGH` |
| `node tools/learner-pass/corners.js` | listening (Comprendre, Répéter), every conversation in `NL.content.scenarios` (one `CONVERSATION <id>` block each, played once per choice position, so every choice of every step is tapped; at every draw the last line is measured: in view, above the panel), the first conversation read back (scrolled up, a redraw that adds no line leaves the page where it was), the challenge | `LISTENING, CONVERSATION AND CHALLENGE PLAY THROUGH` |
| `node tools/learner-pass/looks.js` | what only a real browser computes, at 390 px: the colour of a typed text on its box (free writing and typing, asking and checked, both themes, 4.5:1 at least); the gap card of 42 words and of every example of the course (the line of the gap at least 4 px above the meaning, nothing cut), asking and answered; the de/het families in both themes (each heading on one line with its tag under it, in both languages; each example under its rule, 44 px high, nothing wider than the screen); `color-scheme` under each theme of the system and each choice | `THE LOOKS HOLD` |
| `node tools/learner-pass/sweep.js` | every tappable thing on 19 screens: one that changes nothing, one a finger cannot reach, a sheet that jumps from where it was scrolled, overflow at 390 px, console errors | `EVERY TAP DOES SOMETHING` |
| `node tools/learner-pass/rules.js` | the leerpad, then every grammar rule's chip (`data-act="gram"`) tapped and its sheet checked at 390 px: title, rule, explanation, up to three drill rows, nothing wider than the screen, a close button that works. One line `RULE <id>` per rule; the first line, `RULES <n> (<c> chips …)`, compares the chips on the page with the rules the course lists on its units (a rule listed on several units has one chip each and one sheet) | `EVERY RULE SHEET OPENS` |
| `node tools/learner-pass/phone.js` | rows 1, 2, 3, 5 and 6 of the phone check (D89), in the browser: the doctor's four test buttons; a session, the first conversation whose lines are all recorded and its Luisteren clips; the slow button (`rec: 0.62`); two sentences of a *Lezen* text; the doctor's count at `n of n`, then offline and three speakers; a new page in the same browser context, where the count is still there. Every sentence is chosen from `audio/index.json` at run time: a text in the table is a `rec:` line, any other a `tts:` line. A host's answer to a byte range (206, or 200 with the whole pack) is printed as a measured line, never a fault. `LEARNER_PASS_ROWS=1,5` plays only those rows | `THE PHONE ROWS PLAY THROUGH` |
| `node tools/learner-pass/release.js <folder> <backup.json>` | the release check (D54): the backup pasted in through Settings, the first day (nothing to review, only unit 46 new), one session, then the first, the middle and the last open text of units 35 to 45 (« . » is the repository's folder) | `THE RELEASE CHECK PLAYS THROUGH` |
| `node tools/learner-pass/backup.js <repository> <out.json>` | makes that backup with the app's own `NL.state.exportAll()`: every item of units 1 to 45 at rung 3, due in 56 days, nothing of units 46 to 56, no name, town or company. It refuses an output inside any repository: the file goes to the system temp folder, never under the repository, never committed | `BACKUP WRITTEN: …` |

`days.js` takes about a minute and a half, `corners.js` under four minutes (it plays every conversation once per choice position), `rules.js` a little over half a minute, `looks.js` under half a minute, `sweep.js` a little over six minutes, `phone.js` about half a minute. Screenshots of
each step go to `shots/` (ignored): look at them, as a learner would see the screens.

### A page already online

`LEARNER_PASS_URL=https://… node tools/learner-pass/phone.js` (or `release.js . <backup.json>`) plays a page that is already
online (a preview) instead of serving the folder. No header and no secret is sent: the maintainer's
Deployment Protection Exception (D75) is the only way in. An address with a login, a token as a query or a
fragment is refused, and the message never repeats it; a token written into the path cannot be told from a
path, so use an address without one. When the page has sync on it opens on the account screen: the pass taps
« Continuer sans compte » once (not waited for again when the page, reopened, has kept that choice). On a preview Vercel's feedback toolbar (`<vercel-live-feedback>`), which covers buttons, is hidden and removed from the page (not by a Playwright route, which would switch the cache off). Without the variable the folder is served as before.

## Reading a fault

Confirm a fault by hand before reporting it as an app bug. The known harness traps:

- the mic pulses for as long as it listens, so tapping it needs `force: true`, or
  Playwright waits for it to stop moving;
- a tap must land on the element's centre: off-centre, it falls under the fixed nav;
- a line `rec: <rate> <text>` in `window.__log` is a recording that started (rate `0.62` is the slow button), a line `tts:<text>` is the device's voice, and a text of `audio/index.json` that gives `tts:` fell back to the device's voice;
- a `PROBLEM:` line that expected `rec:` and saw `tts:` is true, since the learner would have heard the device's voice, and is not always a fault of the build: the page hands a text to the device's voice when its recording has not started within its own wait of 1.2 s, and a headless browser sometimes starts a sound later than that (seen on the maintainer's desktop, with a full suite running beside it and without one). Play the row again alone, twice (`LEARNER_PASS_ROWS=<row>`): the same line in both runs is a fault; a run without it shows a late start, no fault.
