# Matchcut

**Type a sentence. Every word becomes a real page from a different corner of the web, locked to the same spot, cut on the beat.**

<p align="center"><img src="demo/demo.gif" width="300" alt="Matchcut demo: 'Every launch film taken apart cut by cut', each word from a different real web page"></p>

A free, open-source text match cut generator: a skill for [Claude Code](https://claude.com/claude-code). No API key, no account. Claude finds the
pages, a local headless browser captures them, the word is measured and locked in place, and you get an MP4 (9:16 and
16:9), a `sources.md` that credits every page, and a contact sheet.

[Watch the full demo (9:16)](demo/demo-9x16.mp4) · [16:9](demo/demo-16x9.mp4) · Playground: https://matchcut.refs.video · Made by [Refs](https://refs.video?from=matchcut)

## Install in Claude Code (one command)

```bash
git clone https://github.com/0xpratzyy/matchcut ~/.claude/skills/matchcut
```

You need `ffmpeg` and [`uv`](https://docs.astral.sh/uv/) (`brew install ffmpeg uv`). The first run installs the Python
packages and, if you have no Chromium for Playwright, Claude runs one more command to get it.

## Three prompts to try

```text
Make a matchcut of "AI is coming for your job", 9:16, 120 bpm.
```
```text
Matchcut "Every launch film taken apart cut by cut" in 16:9 with the song in ~/Music/loop.mp3, hold the last word for two bars.
```
```text
Find my brand name "Refs" on 8 different websites and make a matchcut of "Refs, Refs, Refs, Refs" with a box highlight.
```

## What it makes

For each word of your sentence:

1. **Find.** Claude searches the web for 3 to 5 real pages that print the word in a headline, and picks varied type:
   serif newspaper, bold sans, all caps, a dark site, a coloured one. A scripted fallback needs no search at all: public
   RSS feeds, the Hacker News search API and Wikipedia, all free and keyless. Or give it your own list of URLs.
2. **Capture.** Headless Chromium (Playwright) loads the page. Cookie banners are hidden with CSS, never clicked. The
   word is found in the DOM, whole word, case-insensitive, headlines first. Its ink is then measured from pixels (the page
   is drawn again with only the word, and with a probe letter for the cap height and baseline), and the page is re-drawn
   at the exact scale that makes the cap height equal the target. The word is crisp vector text, never an upscaled bitmap.
3. **Align.** One transform per shot puts the word's centre, baseline and cap height at the same place on every page.
4. **Style.** One highlight style for the whole film (a thin ice-cyan `outline` by default; `marker`, `box` and `none` are options; never an underline), a blur and darken around the word, a
   slight push-in, paper and grain texture, a small source label.
5. **Cut.** On the beats of your music file or a fixed `--bpm`, with a generated whoosh and impact on every cut, and a
   closing card with the whole sentence.
6. **Check.** `check` prints the measured alignment error per shot and builds a contact sheet. Claude looks at every tile:
   right word, readable, aligned within 2 px, real page, no cookie wall, no blank page, and re-picks the bad ones.

The demo above: `Every launch film taken apart cut by cut`, 8 words from 8 sites. The alignment report for it is in
`demo/demo-9x16.check.json` (every shot within 0.5 px at 1080 px wide), the pages are in `demo/demo-9x16.sources.md`.

## Use it without Claude

```bash
uv run scripts/matchcut.py make "Every launch film taken apart cut by cut" --work work/demo --out demo.mp4 --aspect 9:16 --bpm 124
uv run scripts/matchcut.py find    "your sentence" --work work/x --candidates my-urls.json   # my-urls.json: {"word": ["https://..."]}
uv run scripts/matchcut.py capture --work work/x --aspect 16:9
uv run scripts/matchcut.py pick    --work work/x launch=2 cut#2=0
uv run scripts/matchcut.py check   --work work/x
uv run scripts/matchcut.py render  --work work/x --music song.mp3 --out x.mp4 --highlight box
```

Options: `--highlight`, `--vignette`, `--push`, `--paper`, `--grain`, `--color`, `--step`, `--hold`, `--no-labels`,
`--no-end-card`, `--mute`. `uv run scripts/matchcut.py render --help` lists them all. For a word that only exists in a
picture (a newspaper scan), `matchcut.py image` uses OCR (Tesseract, or Apple Vision on macOS).

## Tests

```bash
uv run --with pillow --with numpy --with playwright python -m unittest discover -s tests -v
```

Covers the timing, the finder's parsing, the generated audio, the alignment math, and an offline end-to-end capture of
three local pages (serif, uppercase sans behind a cookie banner, a word inside a paragraph) that must align within 2 px.

## Rights: you're responsible for what you publish

Matchcut captures public web pages as screenshots, the way a person's browser would. The pages belong to their
publishers. **You are responsible for the rights to what you publish.** `sources.md` credits every page, and the video
shows a small label with each site. Keep it short, keep the credit, and use it for commentary, news, education or art.

The film is a collage of many sources. Do not use it to make one outlet appear to say something it did not, and never
put words in a real person's mouth. Matchcut avoids pages whose visible text is about death, violence, war, crime, disasters or politics (a blunt filter; Claude also reads every page; `--allow-sensitive` turns it off) and skips pages that block automation (HTTP 403, captcha, `robots.txt` that
disallows the path) and does not log in, solve captchas or change its user agent.

## License

MIT, see `LICENSE`. Third-party items: `THIRD_PARTY.md`. Made by [Refs](https://refs.video?from=matchcut), a library of
launch videos taken apart shot by shot.
