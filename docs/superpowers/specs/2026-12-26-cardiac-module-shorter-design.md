# Module 3 (Cardiac Arrest): shorter, less repetition

Status: draft for approval, 26 December 2026

## Goal

Learners should think at every step. The module now repeats the same decisions so often that they may start clicking through.

- 16 lessons become 12, and 7 full arrests become 4.
- Aim for 30–35 minutes. This is a target, not a measurement: the 55-minute label stays until colleagues have been timed.
- Every v2.6 change taught now is still taught.
- No new clinical content. Text that moves keeps its wording and its CPG citation.
- Newborn resuscitation (Module 2) and the TXA lessons are not touched.

## New lesson order

Each topic is read, then practised.

| # | Lesson | Status |
|---|---|---|
| 1 | Rhythm Check | Two lessons merged into one |
| 2 | Adult Medical Arrest (theory) | Shorter |
| 3 | After ROSC (theory) | Shorter, moved before Call 1 |
| 4 | Call 1: Collapse at Home | Unchanged; becomes the main adult VF practice |
| 5 | Adult Trauma Arrest (theory) | Shorter |
| 6 | Adult Trauma Arrest (hands-on) | Unchanged |
| 7 | Paediatric Arrest (theory) | Shorter |
| 8 | Paediatric Arrest (hands-on) | One child instead of two |
| 9 | Special Circumstances | Unchanged |
| 10 | Solo Run | New case mix and repeat rule |
| 11 | Cardioversion & Antiemetics | Unchanged |
| 12 | Cardiac Check | Unchanged |

Removed: Rhythm Check 2, Pads On, the guided Adult Medical Arrest (both cases) and the hands-on After ROSC.

## The five changes

### 1. Rhythm Check: 8 strips, one decision

- Strips 2, 4, 5, 10, 15, 16, 18 and 19: four look-alike pairs, four shockable and four not.
- The only question is "Shockable or non-shockable?", with the 5-second clock.
- Right answer: the verdict and its criteria appear, then the next strip.
- Wrong answer: the P wave, QRS and rate questions open for that strip.
- Strips 8, 9, 12, 13 and 14 are left out because their answers are still to be confirmed.

### 2. Four arrests

| Arrest | What it practises |
|---|---|
| Call 1, adult VF | Pads, energy, drug timing, vector change, CPR-induced consciousness, EtCO₂ rise, ROSC care, cooling, handover |
| Adult trauma, PEA | Reversible causes, 500 ml before adrenaline, early transport |
| Child, 3 years, VF | Anterior-posterior pads, 4 J/kg, weight-based doses, adrenaline after 4 minutes of CPR |
| Solo Run | A random case with no guidance |

The Solo Run will draw from cases not already practised: adult non-shockable, adult asystole changing to VF, child non-shockable, and trauma changing to VF. Adult VF from the start is dropped because Call 1 covers it.

### 3. Empty cycles play by themselves

- In the guided trauma and paediatric arrests, a CPR cycle with no drug, event or vector change due plays for about 2 seconds, then the next rhythm check opens.
- **The saving is small:** three cycles in the paediatric arrest. The trauma arrest and Call 1 have no empty cycles.
- **The Solo Run keeps every cycle.** Skipping one would tell the learner that nothing is due, and that is a decision they should make.

### 4. Theory: 24 steps become 18

| Lesson | Now | New | Removed (practised or covered elsewhere) |
|---|---|---|---|
| Adult Medical | 8 | 6 | Timeline sort, arrest diagram, pads question |
| Trauma | 3 | 2 | 250 ml decision |
| Paediatric | 6 | 4 | Pads and weight case, VF adrenaline timing |
| After ROSC | 3 | 2 | Monitor question |
| Special Circumstances | 4 | 4 | Nothing |

Two additions keep content that would otherwise be lost:

- **Adult Medical** gains the termination of resuscitation question (CPG 2.7), now asked only during the arrests.
- **The paediatric reading page** gains one line: under 25 kg, anterior-posterior pads are first choice, and the actual weight is used where known (CPG 2.3 pp.42–43).

The Zoll energy and PEA adrenaline questions stay, because Call 1 covers only VF on the LP15.

### 5. Solo Run: repeat only what was missed

- The end screen lists the missed stages (pads, arrest, ROSC care, cooling) with a "Repeat missed stages" button.
- Only those stages run again, on a new case. A stage counts once it is right first time without hints.
- The lesson is complete when every stage has been cleared.
- This applies only to the cardiac Solo Run. The other modules keep their current rule.

## Approaches considered

1. **All five changes (chosen).** Removes the most repetition, but the Solo Run and rhythm logic must change.
2. **Changes 1 and 2 only.** Quicker, but long theory and full Solo Run repeats remain.
3. **Keep everything and make lessons optional.** Little work, but the course is mandatory and learners could skip v2.6 content.

## Build notes

- Main files: `js/content/courses/04-cardiac.js`, `js/hands-on/rhythm.js`, `js/hands-on/resus.js`, `js/app.js` (Solo Run completion).
- Lessons that stay keep their ids, so saved progress still loads. Learners who had finished the module may see the changed lessons as already done.
- Links to removed lessons need a new target: `FC4` (`cc-1b` to `cc-1`), `FC5` (`cc-3` to `cl-1`), and the Solo Run stages in `RX_RUNS` (`cc-2`, `cc-3`, `cc-6` to `cl-1`).
- Update `CLAUDE.md` to match.

## Checks before it is finished

- Play all 12 lessons in Edge or Chrome from `index.html`, at desktop and phone width.
- Rhythm Check: a right answer opens no extra questions; a wrong one opens all three.
- Solo Run: miss one stage on purpose, and confirm only that stage repeats and the lesson then completes.
- Load a save made before the change and confirm progress is kept.
- Compare the old and new lessons against the v2.6 points, to confirm nothing was lost.
- Time one or two colleagues, then update the minutes label.

## To confirm

1. Call 1 is marked as a trial. This plan makes it the required adult arrest practice.
2. The eight strips above are the ones to keep.
