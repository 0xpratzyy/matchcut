---
name: matchcut
description: Make the "text match cut" edit. The user gives a sentence; every word appears as a real screenshot of a different web page, newspaper site or headline where that word is printed, locked to the same spot and size while the pages change on the beat. Outputs an MP4 (9:16 or 16:9), sources.md crediting every page, and a contact sheet. Free, local, no API key.
---

# Matchcut: every word from a different real page

You make the viral "every word from a different headline" edit with the tools in this folder. Everything runs on the
user's machine: headless Chromium (Playwright), Pillow, numpy and ffmpeg. No API key, no login, no account. Run commands
from this skill's folder with `uv run scripts/matchcut.py ...` (uv installs the Python packages by itself).

## Hard rules

- Only free methods: no paid APIs, no logins, no captcha bypass, no user-agent impersonation. If a site blocks the
  browser (HTTP 403, a captcha, a robots.txt that disallows the page), skip it and use another. Never work around it.
- The film is a collage of different sources. Do not use it to make one outlet look like it said something it did not.
  Never put words in a real person's mouth.
- **Keep it safe to share.** Never use a page whose visible context is about death, violence, war, crime, disasters,
  disease or politics, even when the word is perfect. Prefer tech, design, film, culture, science and business pages.
  `capture` flags such pages (`sensitive` in the shot data, "FLAGGED" in its output) and never auto-picks one; you still
  read every page yourself, because the filter is blunt and cannot see images. `--allow-sensitive` turns the filter
  off: only for a sentence that is itself about such a subject, and say so.
- Attribution stays on: the small source label in the frame and `sources.md` credit every page. Do not hide both.
- Raw captures stay in the work folder. When the user is done, move it to the Trash (`mv`), never `rm -rf`.
- The user is responsible for the rights to what they publish. Say so once when you hand over the video.

## Inputs

| Input | Default | Notes |
|---|---|---|
| sentence | required | 4 to 12 words work best. Short words ("by", "of") are fine but find fewer headlines |
| aspect | `9:16` | `9:16`, `16:9`, `1:1`, `4:5` |
| music | none | a file: cuts land on its beats (the beat tracker is ffmpeg + numpy). Without it, `--bpm` (default 124) and a generated beat |
| style | marker + vignette | `--highlight outline|marker|box|none` (default `outline`: one thin ice-cyan stroke on every shot, no fill), `--vignette none|dark|blur|both`, `--push`, `--paper`, `--grain`, `--color` |
| sources | any | news, blogs, Wikipedia, docs, product pages: anything public with the word in readable type |

Ask nothing else up front. Show the sentence, the aspect and the rhythm you will use, then start.

## Steps

1. **Check tools.** `ffmpeg -version` and `uv --version`. Playwright needs a Chromium: if
   `uv run scripts/mc_capture.py --help` works but capture says "No Chromium", run
   `uv run --with playwright python -m playwright install chromium-headless-shell`. Or set `MATCHCUT_CHROMIUM` to any
   Chromium binary.
2. **Find 3 to 5 candidate pages per word. This is your job, and it is what makes the film good.**
   Use your own web search first. For each word, search for real pages where it is printed large, ideally in a headline.
   - Prefer headline pages: an article page whose title (the H1) has the word; a section front; a Wikipedia article whose title is the word.
   - Vary the type on purpose: serif newspaper headlines, bold sans, all caps, monospace, a dark site, a coloured site.
     Never two pages from the same site in a row.
   - Search ideas: `"<word>" site:theguardian.com`, `"<word>" headline`, `<word> site:wikipedia.org`, news about the topic of the sentence.
   - Skip sites that need a login, sit behind a hard paywall, or are known to block automation.
   - Write them to a file: JSON `{"film": ["https://...", "..."], "cut": [...]}` or text lines `film https://...`.
   Then run the scripted finder to fill the gaps, which also works with no web search at all (public RSS feeds, the
   Hacker News search API, Wikipedia; no key):
   `uv run scripts/matchcut.py find "<sentence>" --work work/<name> --candidates mine.json`
   It prints the hosts it found per word. A word with no candidates needs your search, or an image (step 6).
3. **Capture.** `uv run scripts/matchcut.py capture --work work/<name> --aspect 9:16`
   It opens every candidate in headless Chromium, hides cookie banners with CSS (it never clicks consent), finds the
   whole word in the DOM (headlines first, case-insensitive), measures the word's ink from pixels (a second draw with only
   the word, and one with a probe letter H for the cap height and baseline), and re-draws the page at the scale where the
   cap height is the target, so the word is crisp vector text. It skips blocked, captcha and wrapped-word pages and says why.
   Then it picks a page per word automatically (readable, headline, varied: it alternates light and dark pages).
4. **Look at the pages. Never skip this.** Check the subject first: no tragedy, violence, war, crime, disasters or politics. Open `work/<name>/candidates.jpg` (every usable page per word, the pick marked)
   and read it with your eyes. Re-pick a word when the pick is a cookie wall, a login wall, a blank page, the word hidden
   behind other things, the wrong word (a different spelling or a name), unreadable (low contrast, tiny) or too similar to
   the next page: `uv run scripts/matchcut.py pick --work work/<name> launch=2 cut#2=0` (`cut#2` is the second "cut").
   If a word has no good page, go back to step 2 with new searches and run `capture` again (finished captures are kept).
5. **Check.** `uv run scripts/matchcut.py check --work work/<name>` prints, per shot, the measured alignment error in
   pixels (word centre, baseline, cap height) and the word's contrast, and writes `contact.jpg` and
   `contact_guides.jpg` (cyan guide lines on the target box). A shot passes at 2 px or less and contrast 0.30 or more.
   **Look at every tile of the contact sheet yourself.** The bar: the right word, readable, aligned, a real page,
   no cookie wall, no blank page, varied looks, reads like a trend edit and not a slideshow. Anything marked FIX or that
   fails your eye: pick another page. Repeat until all pass. (The numbers prove the transform. Only your eyes can tell a
   hidden or wrong word, so both are required.)
6. **Words that only exist in an image** (a newspaper scan, a screenshot): `uv run scripts/matchcut.py image --work work/<name> --image page.png --word film --url <where it is from>`.
   OCR (Tesseract if installed, else Apple Vision on macOS) finds the word. Alignment is approximate: say so.
7. **Render.** `uv run scripts/matchcut.py render --work work/<name> --out out/<name>.mp4 --bpm 124`
   or `--music song.mp3` (cuts land on its beats, starting on a downbeat). Options: `--step 2` (every other beat),
   `--hold 4` (beats on the last word), `--no-labels`, `--no-end-card`, `--mute`. It adds a generated whoosh and impact
   on every cut (synthesised, nothing downloaded) and, without music, a minimal beat. `sources.md` is written next to
   `plan.json` in the work folder: copy it beside the MP4.
8. **Verify the video.** Pull frames (`ffmpeg -ss 1.0 -i out.mp4 -frames:v 1 f.png`) at a few cuts and look. Re-render with
   other picks or style if the rhythm or the look is off.
9. **Hand over.** Give the MP4 path(s), `sources.md`, `contact.jpg`, which pages you re-picked and why, and anything weak.
   Remind the user they are responsible for what they publish.

`uv run scripts/matchcut.py make "<sentence>" --work work/<name> --out out.mp4` runs find, capture, check and render in
one go with the automatic picks. Use it for a first look, then do steps 4 and 5 properly.

## Making it good

- **Rhythm:** one cut per beat at 110 to 130 BPM (0.45 to 0.55 s) reads best on a phone. The last word gets a longer hold.
- **Aspect:** capture is per aspect (the word's size depends on the frame). To make 9:16 and 16:9, copy `plan.json` to a new
  work folder, clear each word's `shots` and `pick`, and run `capture --aspect 16:9` there.
- **Type variety is the whole effect.** If three pages in a row have black serif on white, swap one for a dark or coloured page.
- **Short filler words** (the, of, by): look for a headline with the word in large type; Wikipedia, blogs and product
  pages often have one. A small word in a paragraph is a last resort.
- **One highlight style per video.** The default `outline` is a thin ice-cyan stroke hugging the letters, with a hairline of
  graphite outside it so it reads on white pages too. `marker` (a cyan fill on light pages, an outline on dark ones) and
  `box` are options; the brand rule for Refs videos is that ice cyan is never a fill. There is never an underline.
- **Big type.** Capture ranks the word's occurrences on a page by rendered size and prefers h1/h2 headlines; the picker
  prefers big headlines and flags a pick that is body text ("small body text"). Say so in your report when you keep one.

## Files

- `scripts/matchcut.py`: the CLI (`find`, `capture`, `pick`, `image`, `check`, `render`, `make`).
- `scripts/mc_capture.py`: Playwright capture and measuring. `scripts/mc_render.py`: align, style, render.
- `scripts/mc_check.py`: contact sheet and measured error. `scripts/mc_search.py`: the free finder. `feeds.txt`: its RSS list.
- `scripts/mc_audio.py`: generated whoosh, impact and beat. `scripts/beats.py`: beat tracker (from Subtle). `scripts/mc_ocr.py`: OCR fallback.
- `tests/`: unit tests and an offline end-to-end alignment test on local pages.
