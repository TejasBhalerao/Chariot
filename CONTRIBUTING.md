# Contributing to True Self

Thank you for helping. This is a small static site, so most changes are a few
files.

## Before you start

1. Read [README.md](README.md) and [NOTES.md](NOTES.md). `NOTES.md` records
   decisions already made, so a change does not undo one by accident.
2. Open an issue or a draft pull request for a larger change, such as new
   lessons, new languages or a new feature, so we can agree on the approach first.

## Making a change

1. Fork the repository, then create a branch from `main`.
2. Serve the folder locally on port 8001 (see the README) and check the change
   in a browser, on a desktop and on a phone-sized window.
3. Keep each pull request to one change. Describe what changed and why.
4. Do not commit generated files, large raw exports, personal data, or
   secrets (API keys, tokens, `.env` files, connection URLs).

## Content changes

- Lesson text is in `js/content.js` (English) and `js/content-mr.js` (Marathi).
  Interface strings are in `js/i18n.js`.
- Quotations and verse references must match a source you can name. Say which
  translation you used in the pull request.
- Marathi text needs a native reader's review. Mark any text you are unsure of.

## Code style

- Plain HTML, CSS and JavaScript (ES modules). No build step.
- Match the existing style in the file you edit. Keep comments short and about
  why, not what.

## Privacy

The site collects counts only, with no cookies and no stored IP addresses. It is
off on localhost and when Do Not Track is set. Do not add tracking, third-party
scripts or personal data without discussing it first.

## Questions

Open an issue on this repository.
