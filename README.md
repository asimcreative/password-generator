# Password Generator: free strong password and passphrase generator

Password Generator is a free, open-source strong password generator for anyone who needs random passwords or memorable passphrases, made entirely in the browser with `crypto.getRandomValues` and unbiased rejection sampling. It shows an honest entropy estimate in bits, creates bulk lists and can clear your clipboard after copying. No build step, no dependencies, works offline, and nothing ever leaves the page. Built by [Muhammad Asim Saleem](https://www.asimsaleem.dev).

[![CI](https://github.com/asimcreative/password-generator/actions/workflows/ci.yml/badge.svg)](https://github.com/asimcreative/password-generator/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-00a67d.svg)](LICENSE) ![No build step](https://img.shields.io/badge/build-none-00a67d.svg)

**Live demo:** https://asimcreative.github.io/password-generator/

**Run locally:** `git clone https://github.com/asimcreative/password-generator.git && cd password-generator && npx serve .`

![Password Generator showing a random 20-character password rated very strong at 129.7 bits of entropy, with length and character options and the entropy explanation](docs/screenshot.png)

## Features

- **Random passwords** from 4 to 128 characters using lowercase, uppercase, digits and symbols.
- **Passphrases** of 3 to 20 words from the EFF Large Wordlist, with a choice of separator, optional capitalisation and an optional number.
- **Cryptographically secure and unbiased.** Every character and word comes from the Web Crypto API, and indices are chosen by rejection sampling, so there is no modulo bias.
- **Avoid look-alike characters** (`I l 1 | O 0 o`) when a password has to be read or typed by hand.
- **Leave out any other characters**, for sites that refuse some symbols. The entropy figure follows the smaller pool.
- **Use every selected set at least once**, without skewing the odds (see [How it works](#how-it-works)).
- **Entropy in bits with the arithmetic shown**, a five-step strength meter and an average time to guess at 10 billion guesses per second.
- **Bulk list** of up to 100 passwords or passphrases, with per-item copy and copy all (one per line).
- **Clipboard auto-clear** (off by default): clear the clipboard 15 seconds to 2 minutes after copying, while this tab stays open. If the browser has already given the page permission to read the clipboard, it is left alone when you have copied something else since; without that permission it is cleared regardless (see [Clipboard auto-clear](#clipboard-auto-clear)).
- **Keyboard shortcuts**, light and dark themes (follows your system, with a toggle), works down to 360px wide, respects reduced motion and high contrast mode, and announces results to screen readers.
- **Private.** No network requests, no analytics, no trackers. Passwords are never stored; only your settings are kept in `localStorage`.

## Keyboard shortcuts

| Keys | Action |
| --- | --- |
| <kbd>Ctrl</kbd> + <kbd>Enter</kbd> (<kbd>Cmd</kbd> + <kbd>Enter</kbd> on Mac) | Make a new one, even while typing in a field |
| <kbd>R</kbd> | Make a new one |
| <kbd>C</kbd> | Copy the current one |
| <kbd>Tab</kbd> / <kbd>Shift</kbd> + <kbd>Tab</kbd> | Move between controls |

Single-key shortcuts are ignored while you type in a field, when a modifier key is held or when text is selected, and they can be switched off on the page.

## How it works

### Randomness

`js/lib/random.js` asks the Web Crypto API for 32-bit values. To pick an index below `n`, any value at or above the largest multiple of `n` that fits in 32 bits is thrown away and drawn again. What is left divides evenly, so `value % n` is exactly uniform. Each draw is accepted with a probability above one half, so this costs less than two draws on average.

### Requiring every character set

Many generators force one character from each set into the password and then shuffle. That makes passwords using each set exactly once more likely than others. This tool instead draws the whole password from the combined pool and, if a selected set is missing, throws it away and draws a fresh one. Every valid password is equally likely, so the entropy figure stays exact.

### Entropy

Entropy is `log2` of the number of equally likely results the settings can produce. It assumes an attacker knows exactly how the password was made and only lacks the random choices.

- **Password:** `length × log2(pool size)`. With *use every set* on, the count of valid passwords is worked out exactly with inclusion-exclusion using `BigInt`, then converted to bits. For 20 characters from all 90 characters that is 129.8 bits without the rule and 129.7 bits with it.
- **Passphrase:** `words × log2(7,775)` (about 12.92 bits per word), plus `log2(100)` ≈ 6.64 bits for the optional number. Capitalising every word is predictable and adds nothing.

The guess time is the average (half the search space) at 10<sup>10</sup> guesses per second, roughly an offline attack on a fast hash with serious hardware. Sites that rate-limit logins or use slow password hashes are far harder to attack. As a rule of thumb, about 64 bits is strong for most accounts, and 80 or more suits a password manager's main password.

### Clipboard auto-clear

It is off by default; pick a delay under *Clipboard & keyboard* and the choice is remembered. Every copy (single, per-item or copy all) restarts the timer for the latest copied text. When the timer runs out, the page reads the clipboard only if the browser has already granted read permission (so you never get a surprise prompt). If it still holds what you copied, it is cleared; if you copied something else, it is left alone. If the clipboard cannot be read, it is cleared, as requested. The page never asks for that permission itself, so unless you have already allowed this site to read the clipboard, it is cleared regardless. The timer only runs while the tab is open: if you close or reload the tab first, nothing is cleared. Writing needs the page to have focus, so if you are in another tab or app when the timer runs out, it is cleared when you come back to this tab. If the browser offers no Clipboard API (for example on plain `http://`), the page says it cannot clear the clipboard. Clipboard history tools (for example Windows <kbd>Win</kbd> + <kbd>V</kbd>) may keep their own copy.

## Run locally

ES modules do not load from `file://`, so serve the folder with any static server:

```bash
git clone https://github.com/asimcreative/password-generator.git
cd password-generator
npx serve .
```

Then open the address it prints. There is nothing to install or build.

## Tests

The pure logic in `js/lib/` is covered by unit tests using the built-in `node:test` runner (Node 20 or newer, no dependencies):

```bash
npm test
```

They check that biased values are rejected (with a deterministic random source), a chi-square uniformity sanity check against the real `crypto` source, that length, character sets, look-alike exclusion and *use every set* are honoured over thousands of runs, exact entropy values (including a brute-force check of the inclusion-exclusion count), passphrase word counts and separators, the word list size and uniqueness, settings validation, the clipboard decision, the auto-clear timer when a new copy arrives while a clear is still in progress, and the keyboard shortcut rules.

## Project structure

```
.
├── index.html            Page markup, SEO and Open Graph tags
├── css/style.css         Styles, dark and light themes
├── assets/favicon.svg
├── js/
│   ├── main.js           Wires the page together
│   ├── lib/              Pure logic, no DOM (unit tested)
│   │   ├── random.js     Unbiased rejection sampling over crypto.getRandomValues
│   │   ├── charsets.js   Character sets and look-alike filter
│   │   ├── password.js   Password creation and validation
│   │   ├── passphrase.js Passphrase creation and options
│   │   ├── wordlist.js   EFF Large Wordlist (CC BY 3.0 US)
│   │   ├── entropy.js    Entropy, strength labels, guess time, explanations
│   │   ├── settings.js   Validation for settings kept in localStorage
│   │   ├── clipboard.js  Auto-clear decision
│   │   └── shortcuts.js  Keyboard shortcut rules
│   └── ui/               DOM helpers: output, bulk list, clipboard timer, theme
├── tests/                node:test unit tests
├── NOTICE.md             Word list attribution and license
├── CHANGELOG.md
└── LICENSE
```

## Word list

Passphrases use the [EFF Large Wordlist for Passphrases](https://www.eff.org/dice) by the Electronic Frontier Foundation, licensed under [CC BY 3.0 US](https://creativecommons.org/licenses/by/3.0/us/). The dice numbers were dropped and one word was removed, leaving 7,775 words; entropy is calculated from that real count. Details are in [NOTICE.md](NOTICE.md).

## FAQ

### Is this password generator safe to use?

Yes. Every password is made on your device with the Web Crypto API (`crypto.getRandomValues`) and is never sent, logged or saved. The page makes no network requests and has no trackers; only your settings are kept in `localStorage`.

### How long should a strong password be?

Around 64 bits of entropy is strong for most accounts, and 80 or more suits a password manager's main password. A random 12-character password from all four character sets is about 78 bits; the default of 20 characters is about 130 bits.

### Password or passphrase: which is better?

Both are strong when they are random. A passphrase uses words from the 7,775-word EFF Large Wordlist, about 12.9 bits per word, so six words give about 77.5 bits and are easier to type and remember than random characters.

### Can I generate many passwords at once?

Yes. The bulk list creates up to 100 passwords or passphrases with your current settings, with a copy button for each one and Copy all for the whole list, one per line.

### Does it work offline, and is it free?

Yes to both. It is a single static page under the MIT License with no external requests, so once it has loaded it keeps working without an internet connection.

## Contributing

Issues and pull requests are welcome. Please keep the project dependency-free with no build step, keep all logic that can be pure in `js/lib/` with tests next to it in `tests/`, and run `npm test` before opening a pull request. Changes must not add network requests or store passwords.

## License

[MIT](LICENSE) © 2026 Muhammad Asim Saleem. The bundled word list keeps its own CC BY 3.0 US license (see [NOTICE.md](NOTICE.md)).

Built by [Muhammad Asim Saleem](https://www.asimsaleem.dev).
