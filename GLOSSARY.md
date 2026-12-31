# Vlaams

Flemish Dutch taught by spaced repetition to someone who already speaks another
language. The vocabulary below is the one the code, the specs and the tickets all use.

## Language

### What is learned

**Item**:
The smallest thing a learner learns: a word, a phrase, a fixed chunk, or a grammar
pattern.
_Avoid_: card, entry, element, élément

**Example sentence**:
A short sentence carrying one item, so the item can be practised in context rather than
alone.
_Avoid_: drill, sentence, phrase

**Gloss**:
An item's meaning, written in the language the learner reads.
_Avoid_: translation, definition, French, English

**be variant**:
The Flemish form of an item, where Flanders says something other than standard Dutch.
_Avoid_: dialect, regional form, Belgicism

**Reference sheet**:
A page of material meant to be consulted, never drilled.
_Avoid_: cheat sheet, cribsheet, reference page

**Anchor**:
The language a reference sheet's help depends on. A sheet anchored to Dutch is put into
the display language; a sheet anchored to the learner's native language stays in it.
_Avoid_: base language, source language

**Own word**:
An item the learner adds themselves, with the gloss they wrote, in the language they
wrote it in.
_Avoid_: custom word, personal word

### How far a learner has got

**Rung**:
A position on the ladder of demand, from recognising an item through hearing and writing
it to saying it aloud.
_Avoid_: stage, échelon, level, step

**Tier**:
The highest rung an item will ever be asked to reach. A ceiling, not a position — so an
item has both a rung and a tier, and they are never the same thing.
_Avoid_: palier, cap, maximum level

**Met**:
Said of an item the learner has encountered at least once.
_Avoid_: seen, introduced, discovered, rencontré

**Due**:
The moment an item is next scheduled to be put in front of the learner.
_Avoid_: scheduled, next review, échéance

**Backlog**:
The items that are due and have not yet been served.
_Avoid_: debt, pile, queue, arriéré

**Lapse**:
A wrong answer on an item that had already climbed above its first rung.
_Avoid_: miss, failure, mistake, rechute

**Said**:
Said of an item the learner has got right in a spoken exercise at least once. Speaking in a
conversation, or repeating after a recording, does not make an item said.
_Avoid_: spoken, pronounced, dit

**Produced**:
Said of an item the learner has written in Dutch, correctly, on the rung that asks for it in
writing. Not the same as free production, which is composing a sentence of one's own.
_Avoid_: known, learned, acquired, acquis

**Retired**:
Said of an item whose interval has grown long enough that it has left the daily rotation.
_Avoid_: graduated, finished, learned, ancré

**Mastered**:
Not used. Progress is described as a count of items **met** and a count the learner can
**produce**.
_Avoid_: mastered, mastery, maîtrisé

### A sitting, and a day

**Exercise**:
One question put to the learner, built from one item.
_Avoid_: task, drill, question, activity

**Spoken exercise**:
An exercise that asks the learner to say an item aloud.
_Avoid_: speak, speaking drill, oral exercise, dis-le

**Session**:
One sitting of exercises, bounded by a maximum number of items.
_Avoid_: lesson, round, séance

**Listening set**:
A run of lines from the scenarios, read aloud one after another for the learner to understand
or to repeat, from the first line to its summary. It is not a session: no item's progress
changes in it.
_Avoid_: lesson, round, série

**Place**:
One of the positions a session has to fill, taken by one item however many exercises that
item leads to. A session has thirty base places; the backlog adds review places to them, one
per forty items due, eleven at most.
_Avoid_: slot, seat, position

**Reserved share**:
The places of a session kept for items never met: thirty per cent of the base places, never
fewer than four, set aside before due items fill the rest. The places the backlog adds give
it nothing.
_Avoid_: quota, allowance, new-item slots

**Reinforcement**:
The second exercise an item gets in the session where it is first met, a few minutes after
the first.
_Avoid_: recall, learning step, same-day review, rappel

**Put off**:
Said of a spoken exercise taken out of a session because the learner cannot talk there. Its
item stays due and is not graded, which is what separates putting off from skipping.
_Avoid_: skipped, muted, postponed, snoozed

**Speech capability**:
What the device the learner is using can do with speech: speak Dutch with a Flemish or a
northern voice, score what the learner says, record it, or none of these. It belongs to the
device and its browser, not to the learner, and it is neither a rung nor a tier.
_Avoid_: tier, level, niveau, audio mode

**Day**:
The period the budget is counted over. Distinct from a session, because several sessions
can happen in one day and the two bound different things.

**Budget**:
The ceiling on how many exercises a day will serve, set by the pace.
_Avoid_: cap, quota, limit, plafond

**Pace**:
The daily intensity a learner has chosen.
_Avoid_: level, speed, difficulty, rythme

### The course

**Unit**:
A themed group of items, taught in a fixed order.
_Avoid_: chapter, lesson, module

**Gate**:
The condition a unit must satisfy before the next unit opens.
_Avoid_: threshold, requirement, seuil

**Frontier**:
The furthest unit a learner has opened. Every unit up to it is available, and it never
moves backwards.
_Avoid_: current unit, progress point, position

**Alias**:
A second listing of an item that is already taught elsewhere, sharing the original's
progress rather than keeping its own.
_Avoid_: duplicate, copy, repeat

**Sibling**:
An item that would also be a right answer to another item's exercise: the same Dutch, or
a meaning the two share in the learner's native language. Unlike an alias, each sibling
keeps its own progress.
_Avoid_: synonym, equivalent, variant

**Slot**:
A place for one word in a new unit, cut by the kit's `words` kind before the word exists and
filled by a drafter; a unit's target is its number of slots. Not a session's place.
_Avoid_: place, gap, vacancy

**Conversation**:
A scripted exchange the learner plays through, one step at a time, in a setting of daily life: the other speaker's lines alternate with the learner's choices. It belongs to a track and to no unit, and the kit's `scenarios` kind drafts those of A1, its `scenarios-a2` kind those of A2. The code calls it a scenario.
_Avoid_: dialogue, role-play, scene

**Text**:
A short passage written for the course, one per unit, read on *Lezen* and graded by nothing.
_Avoid_: story, article

**Reading**:
The screen, *Lezen* in the app, where the texts are read: the list of them, then one text open sentence by sentence. It is the screen; what is read on it is a *Text*.
_Avoid_: reader, library

**Recording**:
One fixed string of the course, spoken ahead of time by the course's voice.
_Avoid_: clip, audio file, sound

**Course's voice**:
The one synthetic Flemish voice that speaks every recording.
_Avoid_: voice B, narrator, TTS

**Device's voice**:
The voice the learner's phone or browser provides. It speaks whatever has no recording.
_Avoid_: system voice, fallback voice, TTS

**Pack**:
One file that holds recordings end to end: a unit's, the conversations', or the rest.
_Avoid_: bundle, archive, sprite

**Recordings table**:
The file that maps each spoken string to its place in a pack.
_Avoid_: index, manifest, map

**Confirmed**:
Said of a string whose recording is vouched for by the check that applies to it: the
dictionary for a single word, the recogniser for two words or more.
_Avoid_: verified, approved, validated

**Unconfirmed**:
Said of a string whose recording ships though no check could vouch for it.
_Avoid_: unchecked, doubtful, failed

**Held**:
Said of a string that has no recording because a check speaks against it, or because it was
pulled. The device's voice speaks it.
_Avoid_: rejected, blocked, missing

**Pulled**:
Held on the maintainer's word: they heard the recording wrong.
_Avoid_: deleted, removed, reported

### Who the learner is

**Display language**:
The language the interface and the glosses appear in. A setting the learner chooses.
_Avoid_: locale, language, UI language

**Native language**:
The language the learner already speaks, which determines what comes free to them. Not
the same as the display language, and not a setting — someone can read English glosses
while French is still what makes a word easy.
_Avoid_: mother tongue, first language, L1

**Cognate**:
An item whose meaning is obvious because it resembles its gloss in the language the
learner reads.
_Avoid_: transparent word, loanword, mot transparent

### Free production

**Open task**:
A prompt asking the learner to compose their own sentence, judged on stated requirements
rather than against one correct answer.
_Avoid_: free exercise, essay, open question

**Need**:
One requirement an open task's answer has to satisfy.
_Avoid_: criterion, rule, check

**Rubric**:
The full set of an open task's needs, taken together.
_Avoid_: marking scheme, grader

**Model answer**:
One answer that satisfies every need, shown after the learner has written theirs. An
example, never the only right answer.
_Avoid_: correct answer, solution, expected answer
