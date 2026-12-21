# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## 1.1.0 - 2026-12-21

### Fixed

- Clipboard auto-clear: copying a new password while an earlier clear was still reading or writing the clipboard could leave the new password uncleared (the old clear reset the tracked value) or leave a stale clear-on-focus that wiped it before its own timer. An old clear now stops as soon as a newer copy or cancel has taken over, with tests that drive the timer and clipboard step by step.
- Screen readers announced only the first of several equal messages, so pressing New password or Copy again was silent when the text did not change ("Copied to clipboard"). A repeated message now clears the live region first and is announced every time.

### Added

- "Leave out these characters": a box for characters the password must not contain, for sites that refuse some symbols such as `<>&%`. It works together with the look-alike option, the bulk list and the entropy figure, and is remembered with the other settings.

## 1.0.1 - 2026-12-16

### Changed

- README now describes clipboard auto-clear exactly as it works: it is off by default, it only runs while the tab is open, it leaves newer clipboard content alone only when the browser has already granted clipboard-read permission (otherwise it clears regardless), and it waits for the tab to regain focus before clearing.

## 1.0.0 - 2026-12-16

First release.

### Added

- Random passwords from 4 to 128 characters with lowercase, uppercase, digits and symbols.
- Option to avoid look-alike characters (`I l 1 | O 0 o`).
- Option to use every selected character set at least once, implemented by redrawing so all valid passwords stay equally likely.
- Passphrases of 3 to 20 words from the EFF Large Wordlist (7,775 words, CC BY 3.0 US) with separator, capitalisation and number options.
- Unbiased index selection over `crypto.getRandomValues` using rejection sampling.
- Entropy in bits with the arithmetic explained, exact counting for the every-set rule, a five-step strength meter and average guess time at 10 billion guesses per second.
- Bulk list of up to 100 with per-item copy and copy all.
- Optional clipboard auto-clear after 15 seconds to 2 minutes that leaves newer clipboard content alone.
- Keyboard shortcuts (Ctrl/Cmd + Enter, R, C) with an option to turn off single-key shortcuts.
- Light and dark themes, responsive layout down to 360px, reduced motion and high contrast support, screen reader announcements.
- Settings remembered in `localStorage`; passwords are never stored.
- Unit tests for all pure logic with `node:test`.
