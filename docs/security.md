# What the app sends, and how that is checked

**Once installed, the app needs no internet, Wi-Fi or Bluetooth, and it never sends anything that is typed.**

## What does leave the device

| When | What is sent | To |
|---|---|---|
| The first visit | Ordinary requests for the app's own files | GitHub Pages |
| Later, when the app opens or comes back to the front and there is internet | Requests for `sw.js` and `version.js`, to see whether there is a new version, and then for the new files | GitHub Pages |
| Someone taps a link to another site | An ordinary visit, without saying which page it came from | That site |
| Someone presses a copy icon, "Copy it" or "Send it" | The text beside it, handed to the clipboard or the share sheet | Wherever the person puts it. Apple devices on one account can share a clipboard |

GitHub [logs the internet address](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) of each request, as any web host can. The requests carry nothing about messages or keys. The app uses no Bluetooth, camera, microphone, location, analytics or cookies.

## Can anyone see who uses it?

Not through the app. It has no counter, analytics, account, advertising, cookie or identifier. It loads no picture, font or script from anywhere else, and the links and the QR code are plain addresses with nothing added to them.

GitHub, like any web host, sees the requests in the table above. It does not show them to the author: a repository's [traffic page](https://docs.github.com/en/repositories/viewing-activity-and-data-for-your-repository/viewing-traffic-to-a-repository) counts visits to the repository on github.com, [not to the app](https://github.com/orgs/community/discussions/23048).

The preview tags in `index.html` (`og:image` and the others) are for sites that show a preview of a posted link. The app never loads them.

The app's icons contain a [Content Credentials](https://contentcredentials.org) label, which says that Claude provided the files. It is a signed note inside the picture. Nothing reads it when the app runs, and it contacts nobody.

## How it is checked

| Claim | What it rests on |
|---|---|
| The cipher hides the message, every team member is needed, and the reader gets the message back | **A proof**, `proof/Cipher.lean`, for key letters that are random, secret and used once |
| `js/core.js` follows the same rule | Tests of every letter with every key letter, and thousands of whole messages |
| The app's scripts contain nothing that can reach a network | A scan of every script against a short list of what they may use, `test/network.test.js` |
| The browser blocks requests to other sites | The page's content security policy. A test tries 21 ways to send something to another server, and none arrives |
| Using the installed app sends nothing but the look for updates | A test uses every page while the server writes down each request |
| An update check carries nothing typed | A test reads the whole request |
| It opens with no connection | A test closes the browser, stops the server, and opens the app again |

Lean proves mathematics. It cannot prove what a browser or a phone does, so those lines rest on tests and on reading the code.

The policy cannot block everything. In a trial in Chromium, a script added on purpose could still open another web page or make a WebRTC connection. No setting in the policy stopped those. The scan is what keeps such code out, so a change to its list deserves a careful look.

## What it does not protect against

- **Someone who can change this repository or the author's GitHub account.** Installed copies update themselves. Two-factor sign-in on the account matters more than anything in the code.
- **Another page at `matt-langston.github.io`.** Browsers treat every project at that address as one site, so publish only trusted pages there.
- **The device itself**: a keyboard app, a browser extension, screen recording, or someone looking over a shoulder. Spelling and correction are switched off in every box, because some browsers check spelling online.
- **The saved copy being deleted.** Safari deletes the data of sites that are only visited, not installed, [after seven days of use without a visit](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/). Home Screen apps are exempt. The installed app also asks the device to keep its copy when space runs low.
- **Mistakes with the key letters**: letters that are not random, not secret, or used twice.

This was checked with an AI, Claude Code. Nobody independent has reviewed it.
