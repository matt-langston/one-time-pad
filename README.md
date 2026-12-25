# One-Time Pad

**[Open the app](https://matt-langston.github.io/one-time-pad/)**

<img src="docs/screenshot.png" alt="The Write page with a message and key letters, and the finished code with the steps for each box" width="640">

A small app for writing and reading one-time pad messages with a paper key page. It is inspired by and based on the [Enigma Slide Cipher](https://www.creativecrafthouse.com/products/enigma-slide-cipher-linear-encryption-tool), a wooden slide cipher designed by Dave Janelle and made by [Creative Crafthouse](https://www.creativecrafthouse.com), and gives the same answers as that slider worked by hand. It installs on a phone or computer from the browser and then works without internet.

Once installed, it needs no internet, Wi-Fi or Bluetooth. It saves and sends nothing that is typed, and never makes a key. When there is internet, its only traffic is a check of its own site for a new version. [docs/security.md](docs/security.md) says how this is checked, and what is proved. [docs/design.md](docs/design.md) explains how it is built and why.

## Put it on your iPhone

1. Open <https://matt-langston.github.io/one-time-pad/> in Safari.
2. Tap the Share button. If you do not see it, tap ••• and then Share.
3. Scroll down and tap **Add to Home Screen**. If you see **Open as Web App**, leave it on. Tap **Add**.
4. Open the new icon while you still have internet, and wait for "Works offline" at the bottom.

That is all. It opens like any other app, with no App Store and no internet. **Help** in the app has the steps for Android, Mac, Windows and Linux.

## Things to try

**Help** has a practice message to follow step by step, and an example of each of these:

- words and spaces, numbers and symbols, and a real X
- a longer message on two sheets
- a team message that opens only after every reader takes a turn
- a code somebody made by hand, with no end signal

Every example uses pretend key letters. **Test your own letters** shows how random your "random" letters are, and **Why no AI can break it** explains the proof and what happens when people break the rules.

## Pencil and paper

The app is not needed. [blank-sheets.pdf](pdf/blank-sheets.pdf) has a message sheet, a turn sheet for groups, a key page, a code table that replaces the slider, and a page for making key letters with dice or cards. [worked-example.pdf](pdf/worked-example.pdf) works the app's practice example by hand for one, two, three and four people.

## How a message is made

The slider does step 4. The other steps are not in the slider's instructions. Some are borrowed and some were made up for this project, as listed under Credit.

1. Put X between words.
2. For numbers and symbols write QJ, then the letter above each one on the slider, then X. `7:45` becomes `QJ OYHK X`.
3. End with X NNNN. One X is enough.
4. Code each box with the next unused key letter: code = message - key - 1, counting A as 0 and wrapping at 26.
5. Pad the code with random letters until it fills 40 or 50 boxes. This hides how long the message is. Padding is not coded, is not part of the key and uses no key letters.

`MEET AT 7:45 PM` becomes `MEETX ATXQJ OYHKX PMXNN NN` before coding.

The slider's two rows are:

    ABCDEFGHIJKLMNOPQRSTUVWXYZ
    1@2$3&?4+-5/6;7()=89!#0%:.

### Groups

A code can need several readers. The writer shares a different key page with each reader, fills the message row to a whole sheet with random letters, and codes the whole sheet once with each reader's letters. Each reader decodes the whole sheet once and passes the result on. The message appears after the last turn. With any one key missing, the rest reveal nothing. Everyone uses a whole sheet of key letters, because only the last reader can see where the message ends.

To let each person read alone, write the message once for each person with that person's key page. A rule such as "any three of five" needs a separate message for every possible three, or a different method such as [Shamir's secret sharing](https://en.wikipedia.org/wiki/Shamir%27s_secret_sharing).

## What protects you, and what does not

- The secrecy comes from the key letters. They must be random, secret and used only once. The app cannot check any of that, so cross letters out on paper.
- Random means picked by chance, such as by dice or shuffled cards, and never made up by a person. People [switch too often](https://labs.la.utexas.edu/gilden/files/2016/04/falk.pdf) when they try to look random. Enigma operators chose [initials](https://www.pbs.org/wgbh/nova/decoding/mind2.html) and [keyboard patterns](https://www.codesandciphers.org.uk/anoraks/vulns.htm), and David Kahn describes a one-time pad whose digits showed [a typist changing hands](https://www.johndcook.com/blog/2023/12/29/randomize-then-humanize/).
- A stranger who sees the code learns how many sheets were filled, and nothing about the words.
- A changed or miscopied code letter changes that box of the message. The app does not detect this. It only warns when it finds no end signal.
- Anyone who can see the screen or has control of the device can see what is typed.

## Credit

The slider, its rows of letters and symbols, and the way it is used are the work of Creative Crafthouse. The slider is not an Enigma machine or a copy of one. Its maker credits the Lawrence Secret Code-Maker, a wooden slide rule cipher first sold in 1939. This is an independent project. Creative Crafthouse did not make it and is not responsible for it.

| Convention | Where it comes from |
|---|---|
| One-time pad | [Frank Miller](https://spectrum.ieee.org/tech-talk/telecom/security/how-a-california-banker-received-credit-for-his-unbreakable-cryptography-130-years-later), 1882; [Gilbert Vernam and Joseph Mauborgne](https://ciphermachinesandcryptology.com/en/onetimepad.htm), from 1917; proof by [Claude Shannon](https://www.eecs.yorku.ca/~roumani/book/repo/files/Shannon1949.txt), 1949 |
| X for a space | Early Enigma messages that began [ANX](https://www.codesandciphers.org.uk/anoraks/vulns.htm), "to" and a space |
| QJ for symbols | The idea of a switch signal is borrowed, for example [XXF](https://ciphermachinesandcryptology.com/en/onetimepad.htm). QJ was chosen here because it is [very rare in English](https://norvig.com/ngrams/) |
| NNNN for the end | [Military teleprinter procedure](https://navy-radio.virhistory.com/manuals/acp/acp127g.pdf). The X before it was added here |
| Padding | [Long-standing practice](https://en.wikipedia.org/wiki/Padding_(cryptography)). Filling a whole sheet was chosen here |
| QJX for a real X | Made up here |

## How this was made

Matt Langston used Claude Code, an AI, to build this app, and uses it very often. Please check the work: run the tests, work the example by hand, and follow the links. This is a personal project. It does not represent Matt’s employer.

## Files

| Where | What |
|---|---|
| `index.html`, `style.css`, `js/` | The app. `js/core.js` is the cipher and message rules |
| `sw.js`, `version.js`, `manifest.webmanifest` | Offline use, updates and installing |
| `cli.mjs` | The command-line tool |
| `pdf/`, `icons/` | The sheets to print, the icons and the QR code |
| `test/` | Tests of the cipher, the statistics, the command line and the app's files |
| `e2e/` | Tests of the whole app in a browser |
| `proof/` | A proof in Lean that the cipher is secret and can be read back |
| `tools/` | The programs that draw the PDFs and the QR code |

## Command line

This needs [Node](https://nodejs.org) 22 or later, and nothing else.

    node cli.mjs encode
    node cli.mjs decode
    node cli.mjs encode --team 3
    node cli.mjs decode --turn

## Tests

The first set needs only Node. The second drives the whole app in Chromium and in WebKit, the engine inside Safari.

    npm test

    npm install
    npx playwright install chromium webkit
    npm run test:browser

`npm run coverage` shows how much of the code the first set runs, and fails if any line of the cipher, the statistics or the command-line tool is missed. For the browser tests, run `COVERAGE=1 npm run test:browser` and then `npm run coverage:browser`.

The random choices in the tests repeat exactly. `TEST_SEED=7 npm test` tries different ones.

## Changing the app

1. Make the change, with a test.
2. Raise the version in `version.js` and `package.json`, and say what changed in [CHANGELOG.md](CHANGELOG.md). Phones keep the old copy until the version changes.
3. Run `npm run format`, `npm run lint` and both sets of tests.

Installed copies look for a new version when they are opened with internet, and then offer it.

The PDFs and the QR code come from `tools/`. They need Python, the packages in `tools/requirements.txt` and the fonts named in `tools/drawing.py`.

## License

[MIT](LICENSE). The handwriting font in `tools/fonts/` is Patrick Hand by Patrick Wagesreiter, under the [SIL Open Font License](tools/fonts/OFL.txt).
