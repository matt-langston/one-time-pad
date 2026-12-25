# Design

Why the app is built the way it is. The README says what it does and how to run it.

## What matters most

1. **The right answer.** A code made here can be read with the wooden slider or the paper table, and the other way round.
2. **No internet needed.** After the first visit the app opens and works with no connection at all.
3. **Nothing to leak.** The app does not send or save what is typed.
4. **Easy to check.** One person can read all of the code that runs. The app has no dependencies, and what is in this repository is exactly what runs.

## The cipher

The slider has two fixed rows, with each symbol below its letter:

    ABCDEFGHIJKLMNOPQRSTUVWXYZ
    1@2$3&?4+-5/6;7()=89!#0%:.

With its arrow under a key letter, the slider's own A sits one place further right. So, counting A as 0:

    code    = message - key - 1   (mod 26)
    message = code + key + 1      (mod 26)

This is not the usual Vigenère rule. The 1 is what makes the app agree with the slider.

A character always stays on its own row. A symbol coded directly would come out as a symbol and show a stranger where the numbers are. So messages are written in letters only, with `QJ` meaning "read the bottom row until the next X".

### The message rules

| In the message row | Meaning |
|---|---|
| `X` | A space |
| `QJ` ... `X` | Symbols, each written as the letter above it. The X also counts as the space after them |
| `QJX` | A real X |
| `XNNNN` | The end |

Three things cannot be sent as typed. `%` sits below X, so it is spelled out as PERCENT. A message that contains `QJ` or `NNNN` is refused with a reason.

### Padding

A one-time pad hides what a message says, but not its length. The code is filled with random letters to a whole sheet of 40 or 50 boxes. Padding uses no key letters. The app takes these letters from the device's secure random generator. It never makes key letters.

### The end signal

A reader looks for `NNNN`. With the wrong key letters, four Ns in a row still turn up by luck in about 1 sheet in 10,000. The app then shows a message that is plainly nonsense.

In a team message the last reader asks for the full `XNNNN`. Earlier readers see random letters, so a false end would stop the turn too soon, and the X makes that 26 times rarer.

### Team messages

The writer fills the message row to a whole sheet with random letters, and codes it once with each reader's key, the last reader's first. Each reader takes off one layer. The rule adds and subtracts, so the order of the turns does not change the answer. Without one key, every message of that length is still equally possible.

## What it protects against

| Threat | Answer |
|---|---|
| A stranger with the code | Learns how many sheets were filled, and nothing about the words |
| A copying mistake, or a stranger who changes the code | **Not detected.** One wrong letter spoils one box |
| A key letter used twice | **Not detected.** Paper is the record, so the app asks for letters to be crossed out before it shows the code |
| Someone who can see the screen, or controls the device | **Not protected** |
| Someone who can change this repository | **Not protected.** They could change the app, and installed copies update themselves |

[security.md](security.md) says what the app can and cannot send, and how that is checked.

## The app

Plain HTML, CSS and JavaScript, with no build step.

**Scripts are ordinary scripts, not modules.** Browsers refuse to load modules in a page opened from a file, and opening `index.html` with a double click has to work. Each script adds one object to the page (`OneTimePad`, `LetterStats`, `Ui`, `WritePage`, ...) and keeps the rest to itself. Node loads `core.js` and `stats.js` as they are, so the tests check the very files that the app uses.

They load in this order, and each uses only those before it:

| Script | Job |
|---|---|
| `version.js` | The version number |
| `js/core.js` | The cipher and message rules. No page needed |
| `js/stats.js` | The statistics. No page needed |
| `js/ui.js` | Shared helpers: showing pages, drawing boxes, copying |
| `js/write.js`, `js/read.js`, `js/help.js` | One page each |
| `js/histogram.js`, `js/science.js` | The citizen scientist page |
| `js/offline.js` | Offline use and updates |
| `js/main.js` | The menu, and the first page shown |

**Crossing out comes before the code.** Once a code is made the message cannot be edited, because a second version would use the same key letters twice.

## Offline use and updates

`sw.js` saves every file under a name that contains the version, such as `one-time-pad-1.0.0`. It answers from that copy, so the app never mixes files from two versions.

A new `version.js` makes the browser install the new version next to the old one. If any file fails to arrive, the old version stays. When all have arrived, the new version is used the next time the app opens. If the app is open, it offers the update and waits, so nothing typed is lost.

## The statistics

The citizen scientist page uses two tests, and calls a result odd if fair letters would be that extreme less than 1 time in 100.

- **Chi-squared** on the 26 counts, with 25 degrees of freedom. The tail is a regularized incomplete gamma function, by series or by continued fraction.
- **Doubles**, letters that equal the one before. For fair letters these are independent of each other, so the binomial distribution is exact.

The tests compare them with NIST's table, with formulas that are exact for 2 and 4 degrees of freedom, and with cases counted by hand.
