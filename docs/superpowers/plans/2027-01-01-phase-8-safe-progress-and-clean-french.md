# Phase 8 — nothing lost without a word, and clean French — Implementation Plan

> **For agentic workers:** this plan runs with `docs/agents/plan-runs/run-controller.md`, Mode: one session
> (`one-session.md`), code lane only. Where « How this run differs from the kit » and the kit disagree, this file wins.
> Decisions D9–D112 of the earlier plans hold; this plan's are D113–D120. Steps use checkbox (`- [ ]`) syntax.

**Goal:** a learner never loses answers, settings or progress without being told; someone without an account learns how to
bring their progress to the home-screen app; « het » on its own shows what it means; French keeps its marks on the line.

**Architecture:** the sign-in gives the account's settings the last word, and stops to ask before it clears another
account's unsent answers. Importing and signing out ask before they erase. One function puts the no-break space in French as
it is read, so no content file changes for it. « het » takes one of two fixed glosses in the texts, by the `texts` kind's rows.

**Tech Stack:** as before: plain browser JavaScript, `build.sh`, Node suites, the kit `tools/content/`. No new dependency.

**Spec:** issue #12; the tickets #215, #216, #217, #218, #220, #222; the decisions below, which are this plan's design.

## The maintainer's decisions, 1 January 2027

| D | Decision | Task |
|---|---|---|
| D113 | Signing in on a device no account owns: the account's settings win, always. Words, answers and score made there are added. A setting changed there before signing in is lost. (« A ») | 1 |
| D114 | Before another account's unsent answers are deleted, the app says how many, and the person stops or continues. (« A ») | 2, 3 |
| D115 | « het » on its own shows « il, ce, ça, le / it ». Before a noun, or in a fixed expression the course teaches, it keeps what it shows. (« A ») | 7 |
| D116 | Importing a backup asks first and says what it replaces. (« Yes ») | 4 |
| D117 | The installed app's sign-in screen says how to bring progress from the browser. (« Yes ») | 5 |
| D118 | French spacing is put in by the app as it shows French, not in the files. (« Yes ») | 6 |
| D119 | « uw » with « tu » is right in Flanders: #221 is closed, no text changes. (« Yes ») | — |
| D120 | The run controller settles what a reader and a drafter still dispute, for this run only, and logs why. (« Yes ») | 7 |

Approaches set aside: merging settings field by field (D113: a theme tried once would spread to every device); keeping another
account's answers hidden on the device (D114: they would stay on someone else's device); a closer phrase for each « het » (D115:
many sentences have none); correcting over 12,000 marks in 19 files (D118: every new text would need it again).

## Calls made while writing, for the maintainer to know

| Call | What | Why |
|---|---|---|
| L1 | **Signing out with unsent answers asks too.** | Found while writing: offline, `signOut()` sends nothing, then clears the device and the outbox. The learner's own answers go without a word. It is D114's fault in another place, in the same file. |
| L2 | « Stop » signs the second person out of this device only, and touches nothing of the first one's. | The first person then signs in and their answers leave. |
| L3 | The warning comes up for anything earned or done here and not sent: answers, own words, a conversation, the score, a reset. Changed settings alone do not raise it. | A conversation leaves no answer in the outbox; counting answers alone would drop it unsaid. |
| L4 | The text about the browser's separate copy shows on iPhone and iPad only. | An installed Android or desktop app shares the browser's storage. |
| L5 | « in het zwart » takes « le, la / the ». | « het » is an article there, before a word no unit teaches as a noun. |
| L7 | Four faults of today's code are fixed with these, in Tasks 2 and 4, for they lose or mix answers in the same places: see « What was measured ». | The question would be wrong, or never asked, over them. |
| L8 | A sentence of *Lezen* that is a whole phrase of the course (« Het is kwart voor acht. ») shows « it » for « het » too. | Its translation is one tap away, and « het » there is no fixed expression. |
| L6 | The *Lezen* files keep the no-break spaces phase 7 wrote, and their rule. | They are right, and removing them would change 725 sentences for nothing. |

## What was measured for this plan

At `b0d1bf4`, with throwaway scripts outside the repository:

- 171 « het » in the texts: 91 name a noun, 80 name a phrase. Of the 80, 8 stay (« Hoe gaat het » four times, « ik ben het
  ermee eens », « het weekend », « aan het leren », « het Nederlands »), 1 is L5's, and 71 stand on their own.
- « het » is taught by no single word, so an own gloss would count in a text's five outside words unless the rule frees it.
- French content goes through `NL.gloss.of`, `bare` and what is built on them, but for the sound notes (`library.js:220,222`), and the interface
  through `NL.tables.fr` (71 of its 450 strings have a plain space; 56 entries are functions).
- Played on today's code by the plan's reviewer, on the suites' fake server and the real sign-in library:
  - a backup imported while the session has expired, then the same account signed in: the account is emptied, and the device holds
    progress it never sends;
  - `doFlush` stores an empty outbox before it sends: a page closed mid-send loses what it was sending, and another account that
    arrives mid-send gets the first one's answers;
  - two tabs, one of which changes account: the other sends the first person's answers to the second person's account;
  - offline with an expired token, the library's `signOut` waits 25 s, fails and leaves the session stored.
- `U.norm` folds every blank, U+00A0 included: comparing and searching French do not change.
- `mergeMeta` takes the side with the later `updatedAt` for a setting, and the maximum or the union for what was earned.

## How this run differs from the kit

- **Briefs give decisions, not bodies:** a brief is its task below, word for word. A choice left open is the implementer's; one
  that changes a listed name, text or value is a ruling.
- **The whole suite** runs after Task 7 and after Task 8's fixes if there are any; otherwise a task runs the suites it names.
  Never beside a pass in Edge.
- **Models:** `engine` tasks, reviewers and the content reader Opus; `mechanical` tasks Sonnet; verifiers Haiku.
- The run controller settles what a reader and a drafter still dispute, for this run only, and logs why (D120).

## Set-up

On the maintainer's word to start, and not before. That word covers this plan's ticket and pushing `phase-8`, and nothing else
on GitHub.

1. Branch `phase-8` from `phase-8-plan`, worktree `.claude/worktrees/phase-8`.
2. `<WS>` = `.superpowers/sdd/2027-01-01-phase-8-safe-progress-and-clean-french/` in it.
3. Ticket: « Phase 8: nothing lost without a word, and clean French », first line `Part of #12`, no parent.
4. `npm ci --ignore-scripts` in `tools/learner-pass`. No recording is made: no Dutch changes.

## Global Constraints

- No storage key, stored field or item id is added or renamed. No change to `compose()`, the scheduler, `said`, `ENGINE_EPOCH`
  or the server. Read ADR 0006 before Tasks 1 to 4.
- No Dutch changes, and no translation changes.
- Content tables are written by a kind's Merge, never by hand.
- User-facing text in `src/core/fr.js` and `src/core/en.js`, same keys. `const`/`let`, no optional chaining.
- Every fix leaves a test seen failing on the old code.
- `sh build.sh`, then `index.html` and `artifact.html` committed, with any change under `src/` or to `styles.css`.
- No attribution line in a commit, a PR or an issue; no personal data and no credential in a tracked file.
- No `rm`, `rmdir`, `del` or `Remove-Item` in a command. No push to `main`, no merge.

## Review Focus

1. The network drops between reading the account's settings and the first pull, and the learner studies meanwhile: the account's
   settings still win (Task 1, step 1).
2. The page is reloaded, or closed in the middle of a send: the warning comes back with everything it counted (Tasks 2 and 3).
3. The same app is open in two tabs when the account changes: nobody's answers reach someone else (Task 2, step 1).
4. A backup is imported while the session has expired: signing in again keeps it, in the account too (Task 4, step 1).
5. French inside HTML, a time (« 10 : 30 ») and an address in a sentence keep their form (Task 6, step 1).

## Run order

```
1  The account's settings win                 engine      waits none
2  The outbox never loses or mixes            engine      waits 1
3  Ask before deleting what was not sent      engine      waits 2
4  Importing asks first                       engine      waits 3
5  Bringing progress to the installed app     mechanical  waits 3
6  French spaces, in one place                engine      waits 4, 5
7  « het » on its own                         mechanical  waits 6      then the whole suite
8  GATE: closing review, learner pass, release  gate      waits all
```

Expected length: 11 to 16 hours, mostly unattended. Phase 7's first three tasks took 4 h 32 min, about an hour and a half each;
its closing took several hours more.

---

### Task 1: The account's settings win
Class: engine — Ticket: #215

**Files:** Modify `src/core/sync.js` (`doAdopt`, its branch `!prev`). Test `test/sync.js`.

- Right after `rebase(at)`, when `readMeta()` gave settings: merge them with this device's, this device's taken as undated
  (`updatedAt: 0`), by `mergeMeta`, and apply by `takeMeta`, before `setOwner`. `mergeMeta` does not change.
- An account with no settings, or whose settings have no `updatedAt` (made by a device only opened), keeps today's behaviour: the
  device's become the account's. `test/sync.js`'s « COMPTE CRÉÉ PAR UN APPAREIL SEULEMENT OUVERT » stays green.
- A key the account lacks (`sfx`, `displayLang`) keeps the device's value. `NL.content.refresh()` follows, so the texts take the
  account's name and town even if the pull fails.
- A device the account already owns keeps today's rule: the later change wins.

- [ ] Step 1: failing tests in `test/sync.js`, beside « UN APPAREIL NEUF REJOINT LE COMPTE »: a new device answers an item and
  changes its theme and its daily goal, then signs in: name, town, company, goal, pace and theme are the account's, on the
  device, on the server and on a second device; the answer, the score's maximum and the frontier's maximum are kept. The same
  with the first pull failing once and `creditDay(1)` called before the retry. An account created by a device that
  chose its settings keeps them.
- [ ] Step 2: they fail. Step 3: implement, `sh build.sh`.
- [ ] Step 4: `sync.js`, `engine.js`, `firstrun.js`, `smoke.js` pass. Commit
  `fix(sync): signing in on a new device keeps the account's settings (#215)`.

### Task 2: The outbox never loses or mixes
Class: engine — Ticket: #218

**Files:** Modify `src/core/sync.js`, `src/ui/account.js` (`verify`). Test `test/sync.js`, `test/lib/supabase.js` (its `signOut`
learns to fail and leave the session, as the real library does offline with an expired token).

**Produces:** `unsent()` inside `sync.js`: `{ n, any }`. `n` counts the distinct answers (`t|id`) and own words waiting, what is
being sent included; `any` is true when `n` > 0, or a record, a reset, or a change of `progress`, `xp` or `streak` waits.

- While a send runs, what is stored under `vlaams/outbox` keeps what is being sent, until it has succeeded. The key and its shape
  do not change. `queueAll` queues no log twice.
- `doAdopt` waits for a send in flight before it judges the device. A failed send never puts its content back once the device has
  another owner.
- A page attached to one account that finds another in `vlaams/owner` reloads before it stores or sends anything. An owner that
  could not be written (null) is not another account: today's case N5 stays green.
- `verifyCode` resolves after the adoption, even when `SIGNED_IN` came first.
- Signing out leaves no session stored, whatever the library answers, and the screen does not wait for its 25 seconds.

- [ ] Step 1: failing tests: the page closed mid-send, then reopened: everything is still waiting, then arrives once; another account
  arriving mid-send gets nothing of the first's; two pages on one storage, the account changed in one: the other sends nothing and
  reloads; three answers given, signed in, network lost: `n` is 3; a conversation done offline: `n` is 0 and `any` true; a theme
  changed alone: `any` false; signed out offline with a session that the library leaves: a reload is signed out.
- [ ] Step 2: they fail. Step 3: implement, `sh build.sh`.
- [ ] Step 4: `sync.js`, `engine.js`, `smoke.js`, `store.js` pass. Commit
  `fix(sync): what waits to be sent survives a closed page, and never changes owner (#218)`.

### Task 3: Ask before deleting what was not sent
Class: engine — Ticket: #218

**Files:** Modify `src/core/sync.js`, `src/ui/account.js`, `src/ui/shell.js`, `src/app.js`, `src/core/{fr,en}.js`. Test
`test/sync.js`, `test/screens.js`.

**Consumes:** `unsent()`. **Produces:** `NL.sync.status().held`: `null`, or `{ n }`; `NL.sync.confirmHeld()` and `NL.sync.leave()`,
promises; `NL.sync.signOut(force)`, a promise of `{ held: null | { n } }`.

- **Another account.** In `doAdopt`, `prev && prev !== user.id` with `unsent().any` and no confirmation for this account: nothing is
  cleared, sent or owned, and `held` is set; every later try finds it again without effect. `confirmHeld()` clears and adopts as
  today. `leave()` signs this device out only (scope `local`), leaves the data, the outbox and the owner. `held` is `null` again
  after either, and whenever the session ends.
- **Nothing else shows while it is held.** `render()` enforces it, whatever set the route (Back, a reload, a button, a session
  that arrives): the route is `compte`, no sheet is open, and the account screen shows the question alone. A lesson or a
  conversation in progress is given up; its answers are already counted.
- **Signing out.** `signOut()` sends first, as today. If `unsent().any` still and `force` is not true, it clears nothing, stays signed
  in and gives the count; the account screen asks. `signOut(true)` signs out and clears. While held, `signOut()` is `leave()`.
- Texts. Where `n` is 0 the sentence says « une partie de ta progression » / « some progress », and at 1 it is singular throughout
  (« la sauver », « elle est effacée » / « save it », « it is deleted »):

| Key | fr | en |
|---|---|---|
| `accHeldTitle` | Des réponses jamais envoyées | Answers never sent |
| `accHeldBody(n)` | Cet appareil garde n réponses ou mots d’un autre compte, jamais envoyés. Pour les sauver, arrête ici et connecte-toi avec cet autre compte. Si tu continues, ils sont effacés. | This device holds n answers or words from another account, never sent. To save them, stop here and sign in with that other account. If you continue, they are deleted. |
| `accHeldBody(0)` | Cet appareil garde une partie de la progression d’un autre compte, jamais envoyée. Pour la sauver, arrête ici et connecte-toi avec cet autre compte. Si tu continues, elle est effacée. | This device holds some progress from another account, never sent. To save it, stop here and sign in with that other account. If you continue, it is deleted. |
| `accHeldStop` | Arrêter ici | Stop here |
| `accHeldGo` | Continuer et effacer | Continue and delete |
| `accOutTitle` | Tout n’est pas encore envoyé | Not everything is sent yet |
| `accOutBody(n)` | n réponses ou mots ne sont pas encore dans ton compte. Reste connecté et retrouve le réseau pour les envoyer. Si tu te déconnectes maintenant, ils sont effacés. | n answers or words are not in your account yet. Stay signed in and get back online to send them. If you sign out now, they are deleted. |
| `accOutBody(0)` | Une partie de ta progression n’est pas encore dans ton compte. Reste connecté et retrouve le réseau pour l’envoyer. Si tu te déconnectes maintenant, elle est effacée. | Some of your progress is not in your account yet. Stay signed in and get back online to send it. If you sign out now, it is deleted. |
| `accOutStay` | Rester connecté | Stay signed in |
| `accOutGo` | Me déconnecter et effacer | Sign out and delete |

- [ ] Step 1: failing tests in `test/sync.js`: an expired session with three answers and one word unsent, then another account, by the
  code and by a session that arrives: `held` is `{ n: 4 }`, the device is as it was, the server has nothing for the second account; a
  reload shows the same; `leave()`, then the first account: its three answers and its word reach the server; `confirmHeld()`
  instead: the device is empty and the second account's. Nothing unsent: today's silent switch. Offline, `signOut()` gives
  `{ held: { n } }` and clears nothing; back online, `{ held: null }` and the answers are on the server; `signOut(true)` offline
  clears. A reset pressed offline asks too. In `test/screens.js`: both questions at 0, 1 and 4, in both languages; while held,
  `go('vandaag')`, Back, a reload, and an account arriving in the middle of a lesson all show the question and nothing else.
- [ ] Step 2: they fail. Step 3: implement, `sh build.sh`.
- [ ] Step 4: `sync.js`, `screens.js`, `smoke.js`, `lang.js` pass. Commit
  `fix(sync): what was not sent is never deleted without asking (#218)`.

### Task 4: Importing asks first
Class: engine — Ticket: #217

**Files:** Modify `src/ui/shell.js` (`restore`, and the actions it listens to), `src/core/state.js` (export `isBackup`),
`src/core/{fr,en}.js`, `tools/learner-pass/release.js` (it imports: it confirms too). Test `test/screens.js`, `test/sync.js`,
`test/tools/learner-pass.js` (it pins how `release.js` pastes).

- `NL.state.isBackup(data)` is the check `importAll` makes today, which calls it. A bad file: the toast `importFailed`, no question.
- A good one opens a sheet and changes nothing until `data-act="import-yes"`; Cancel drops it. Both routes, file and paste, ask.
- An account that owns the device counts as signed in, its session expired or not: `restore` queues everything then too, so the next
  sign-in sends the backup instead of emptying the account.
- Own words not sent yet go out before the import. If they cannot, the sheet adds `importAskUnsent`.
- The sheet says `importAskBody(date)`, then `importAskAccount` when an account owns the device, then `importAskOld` for a backup of the old engine.
  The date is `data.at` in the display language, or the form without a date when the file has none.

| Key | fr | en |
|---|---|---|
| `importAskTitle` | Remplacer ta progression ? | Replace your progress? |
| `importAskBody(d)` | La sauvegarde du d remplace la progression, les réglages et tes mots sur cet appareil. C’est définitif. | The backup of d replaces the progress, the settings and your words on this device. This is final. |
| `importAskAccount` | Elle remplace aussi la progression de ton compte, sur tous tes appareils. Ton meilleur score et les mots déjà dans ton compte restent. | It also replaces the progress in your account, on all your devices. Your best score and the words already in your account stay. |
| `importAskUnsent` | Les mots que tu as ajoutés ici ne sont pas encore envoyés : ils seront perdus. | The words you added here are not sent yet: they will be lost. |
| `importAskOld` | Elle vient de l’ancien moteur : la progression repart de zéro. | It comes from the old engine: progress starts again from zero. |
| `importAskYes` | Oui, remplacer | Yes, replace |

  Without a date: « Cette sauvegarde remplace… » / « This backup replaces… ».

- [ ] Step 1: failing tests: pasted and by file, the records are unchanged until the confirmation, and after Cancel; then replaced.
  The three sentences appear when they should, in both languages. A bad file opens no sheet. In `test/sync.js`, signed in: what
  `importAskAccount` says holds on the server (earlier records gone, a word already there and the higher score kept); imported with the
  session expired, then signed in: a second device gets the whole backup; a word added offline: the sheet says it goes.
- [ ] Step 2: they fail. Step 3: implement, `sh build.sh`.
- [ ] Step 4: `screens.js`, `sync.js`, `firstrun.js`, `journey.js`, `lang.js`, `tools/learner-pass.js` pass. Commit
  `fix(app): importing a backup asks before it replaces (#217)`.

### Task 5: Bringing progress to the installed app
Class: mechanical — Ticket: #216

**Files:** Modify `src/core/util.js`, `src/ui/account.js`, `src/ui/doctor.js`, `src/core/{fr,en}.js`, `README.md` (« Sur l'écran
d'accueil »). Test `test/screens.js`.

- `NL.util.ownCopy()`: `navigator.standalone === true`, which only an iPhone's or iPad's installed app says (L4). `accInstalled`,
  `accBring` and `accSkipNoteOwn` show there only; another installed app keeps `accSkipNote`, whose
  last words become « rien de ce que tu as appris ne sera perdu » / « nothing you learned will be lost » (Task 1 makes « rien » false).
  The lines of `test/screens.js` that pin `accInstalled` for every installed app, and `accSentCode` after « I have a code », change.
- « I have a code » leads to `accTypeCode(e)` in place of `accSentCode(e)`: this tap sent no mail. A mail sent from there, by
  « Resend the email », brings `accSentCode` back.
- `accSentCode` in French says « Un mail a été envoyé ». Installed, the audio doctor reads `docBrowserApp` and `docRecNoStoreApp`.

| Key | fr | en |
|---|---|---|
| `accBring` | Tu as appris dans le navigateur sans compte ? Ta progression y est restée. Ouvre Vlaams dans le navigateur, va dans les réglages et connecte-toi ; puis connecte-toi ici avec la même adresse. Ou exporte ta progression là-bas, et importe-la ici, dans les réglages. | Did you learn in the browser without an account? Your progress stayed there. Open Vlaams in the browser, go to the settings and sign in; then sign in here with the same address. Or export your progress there, and import it here, in the settings. |
| `accSkipNoteOwn` | Sans compte, la progression reste dans cette app, à part de celle du navigateur. Tu pourras te connecter plus tard depuis les réglages. | Without an account, progress stays in this app, apart from the browser’s. You can sign in later from the settings. |
| `accTypeCode(e)` | Tape ici le code du dernier mail envoyé à e. Ne touche pas le lien : il s’ouvre dans le navigateur. | Type here the code from the last email sent to e. Do not tap the link: it opens in the browser. |
| `docBrowserApp` | L’app | The app |
| `docRecNoStoreApp` | Cette app ne garde pas les enregistrements : ils se jouent tant que tu es en ligne. | This app keeps no recordings: they play while you are online. |

- [ ] Step 1: failing tests: installed on iOS, the email step has the three texts and never « rien ne sera perdu » / « nothing will
  be lost »; installed elsewhere, and in a browser tab, today's texts; « I have a code » names no mail just sent, and after
  « Resend » it does; the doctor installed never says « navigateur » / « browser » in those two places.
- [ ] Step 2: they fail. Step 3: implement, `sh build.sh`; the README's section says the two ways of `accBring`.
- [ ] Step 4: `screens.js`, `smoke.js`, `store.js`, `lang.js` pass. Commit
  `fix(app): the home-screen app says how to bring progress over (#216)`.

### Task 6: French spaces, in one place
Class: engine — Ticket: #220

**Files:** Modify `src/core/util.js`, `src/core/gloss.js` (`of`, `bare`), `src/ui/library.js` (the sound notes
`s.g` and `s.say` go through `of`), `src/core/fr.js` (its last line), `CLAUDE.md`, `TESTING.md`.
Test `test/engine.js` or `test/smoke.js` (the function), `test/lang.js` (every screen).

- `NL.util.frenchSpaces(s)`: U+00A0 for the plain space before « ? », « ! », « ; », « : » and « » », and after « « »; not between two
  digits around « : ». Anything that is not a string comes back as it is; twice gives the same as once.
- `NL.gloss.of` and `NL.gloss.bare` pass what they return through it when it is read as French. `meaning`, `has`, `senses` and the
  stored course do not change.
- `NL.tables.fr` is wrapped once, in `fr.js`, before `NL.t` is made: its strings, those of its lists, and what its functions return.
- No file under `src/content/` changes. A suite that compares a screen with a raw `.fr` is brought to read it as the screen does.

- [ ] Step 1: failing tests: the function on each mark, on « 10 : 30 », on a time range, on HTML with attributes, on U+00A0 and
  U+202F already there, on a number and `null`. In `test/lang.js`, every screen it already walks in French shows no plain space
  at those marks, and the walk in English changes only inside what is marked `lang="fr"`.
- [ ] Step 2: they fail (unit 1, « Comment dit-on ça en néerlandais ? »). Step 3: implement, `sh build.sh`.
- [ ] Step 4: `engine.js`, `smoke.js`, `screens.js`, `content.js`, `firstrun.js`, `journey.js`, `lang.js`, `recordings.js` pass.
  `CLAUDE.md` says a new French text may use plain spaces outside *Lezen*. Commit
  `fix(app): French marks never stand alone on a line (#220)`.

### Task 7: « het » on its own
Class: mechanical, its reader Opus — Ticket: #222

**Files:** Modify `test/lib/texts.js`; by Merge, `src/content/texts.js`. Modify `TESTING.md`. Test `test/content.js`,
`test/tools/fanout.js`.

- Two glosses, and no other, for « het »: `{ fr: 'il, ce, ça, le', en: 'it' }` on its own, `{ fr: 'le, la', en: 'the' }` for an article
  before a word no unit teaches as a noun. Neither counts in the five.
- « het » names a phrase only here: `familie:p3`, `overleg:p4`, and, before the word given, `dedag:p8` (*weekend*), `overleven:p0`
  (*leren*), `overleven:p1` (*Nederlands*). Any other phrase is refused, a sentence that is a whole
  phrase of the course included (L8), with a reason that gives the two glosses. Naming a noun
  keeps its rules.
- The 72 places go through the `texts` kind: a named Split of their units, rows made by a script from `current`, changing only those
  `words`; Check; an Opus reader that did not write them reads all 80 places in their sentences, in Dutch, French and English;
  Merge. What the reader disputes is settled before Merge.
- « het koud hebben » (`kleren/10/8` counted from 0, `kleren/11/8` in `CORRECTED`, which counts sentences from 1) takes « il, ce, ça, le / it » like the rest.

- [ ] Step 1: failing tests: in `test/content.js`, 91 « het » name a noun, 8 a phrase, 71 show « it » and 1 « the »; the `CORRECTED`
  places that were « het » say their new value; the rule refuses `tijd:p1` for « het is laat », a third gloss, and `overleven:p1`
  before *is*; a text at five outside words still passes with a « het » glossed. In `fanout.js`, Check says the same.
- [ ] Step 2: they fail. Step 3: the rule, then the rows and the Merge; `git diff` of `texts.js` touches `words` only.
- [ ] Step 4: `content.js`, `fanout.js`, `screens.js`, `recordings.js` (nothing owed), `lang.js` pass; build; commit
  `fix(content): « het » on its own shows what it means (#222)`. Then the whole suite → « TOUTE LA SUITE EST PASSÉE ».

### Task 8: GATE — closing review, learner pass, release
Class: gate — Ticket: this plan's

- [ ] Step 1: the closing review (`closing-review.md`, Opus lead). Beside it the learner pass's scripts in Edge on the built folder, and
  one explorer: two accounts on one device, offline and back, both languages and themes, an import cancelled then confirmed, French
  texts at 320 px. Every real fault is fixed in the run, read by an agent that did not write the fix; then the whole suite if
  anything changed.
- [ ] Step 2: ask the maintainer: « Open the pull request `phase-8` → `main`? Merging it releases. » On yes, open it and wait for CI.
- [ ] Step 3: push-notify when it can be merged. The merge is the maintainer's.
- [ ] Step 4: after the merge, the pass on `https://vlaams-gold.vercel.app`: a session, a « het » tapped, French texts, offline.
- [ ] Step 5: on the iPhone the maintainer closes the app fully and opens it once, online: the worker asks the network first.
- [ ] Step 6: on their yes, close #215, #216, #217, #218, #220, #222 and the plan's ticket, each checked on `main` first.
- [ ] Step 7: measure, report, and remove the run's own temporary files as the maintainer's rules allow.

## How far to trust this plan

Measured: the 171 « het », the routes of French, the settings' merge, and, by reading the code, the offline sign-out (L1). Not run:
any code of these tasks. An Opus reviewer measured it against the code on 1 January and played the sign-in cases; its 3
Critical, 8 Important and 8 Minor findings are written in. Where time may go: `sync.js` (Tasks 1 to 4), and the suites that compare a
screen with raw French (Task 6).
