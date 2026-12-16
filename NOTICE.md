# Third-party notice

## EFF Large Wordlist

`js/lib/wordlist.js` contains the **EFF Large Wordlist for Passphrases**,
published by the Electronic Frontier Foundation.

- Original: https://www.eff.org/files/2016/07/18/eff_large_wordlist.txt
- About the list: https://www.eff.org/dice
- License: [Creative Commons Attribution 3.0 United States (CC BY 3.0 US)](https://creativecommons.org/licenses/by/3.0/us/)

Changes made for this project:

- The five-digit dice numbers in front of each word were removed.
- One of the 7,776 words was removed, leaving 7,775 words. No words were
  added or edited, and the remaining words keep their original order.

Because the list is no longer exactly 6^5 words, it is not meant for use with
physical dice. This tool picks words with a secure random number source
instead, and its entropy figures use the real count (log2 7775 ≈ 12.92 bits
per word).

The rest of this project is released under the MIT License (see `LICENSE`).
The word list keeps its own CC BY 3.0 US license.
