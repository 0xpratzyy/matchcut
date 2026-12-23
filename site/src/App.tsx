import {useEffect, useRef, useState} from 'react';
import {Dither} from './Dither';
import {OfferBar, RefsFooter, RefsUpsell} from './RefsFooter';
import {ctaClick, refsUrl, track, trackScrollDepth} from './analytics';

const REPO_URL = 'https://github.com/0xpratzyy/matchcut';
const INSTALL = `git clone ${REPO_URL} ~/.claude/skills/matchcut`;

/** The demo film, "Every launch film taken apart cut by cut": one word per real page, with the skill's own measurements
 *  (demo/demo-9x16.check.json). `t` is when the shot starts in demo-9x16.mp4. */
const DEMO = [
  {t: 0, word: 'Every', host: 'theverge.com', px: 0.0, c: 0.93},
  {t: 0.5, word: 'launch', host: 'spacex.com', px: 0.02, c: 0.71},
  {t: 0.967, word: 'film', host: 'en.wikipedia.org', px: 0.0, c: 0.93},
  {t: 1.467, word: 'taken', host: 'pcgamer.com', px: 0.02, c: 0.73},
  {t: 1.933, word: 'apart', host: 'nonzero.org', px: 0.09, c: 0.78},
  {t: 2.433, word: 'cut', host: 'digiday.com', px: 0.0, c: 1.0},
  {t: 2.9, word: 'by', host: 'arstechnica.com', px: 0.43, c: 0.78},
  {t: 3.4, word: 'cut', host: 'tomshardware.com', px: 0.24, c: 0.8},
];
const END_CARD = 5.333;

type Aspect = '9:16' | '16:9';
type Highlight = 'outline' | 'marker' | 'box' | 'none';
const HIGHLIGHTS: Highlight[] = ['outline', 'marker', 'box', 'none'];

const words = (s: string): string[] => s.match(/[\p{L}\p{N}'’]+(?:-[\p{L}\p{N}]+)*/gu) ?? [];

function buildPrompt(sentence: string, aspect: Aspect, hl: Highlight, bpm: number): string {
  const w = words(sentence);
  const extra = hl !== 'outline' ? `, ${hl === 'none' ? 'no highlight' : `${hl} highlight`}` : '';
  return [
    `Make a matchcut of "${sentence.trim() || '…'}".`,
    `${w.length} word${w.length === 1 ? '' : 's'}, each from a different real web page.`,
    `${aspect}, ${bpm} bpm${extra}.`,
    'Look at every page on the contact sheet before you render, and give me sources.md.',
  ].join(' ');
}

function CopyButton({text, label, where, tone = 'ghost', big}: {text: string; label: string; where: string; tone?: 'primary' | 'ghost'; big?: boolean}) {
  const [done, setDone] = useState(false);
  return (
    <button
      className={`pill ${tone}${big ? ' big' : ''}`}
      onClick={async () => {
        try { await navigator.clipboard.writeText(text); } catch { /* clipboard blocked: the text is on screen to select */ }
        track('matchcut_copied', {what: where});
        setDone(true);
        setTimeout(() => setDone(false), 1400);
      }}
    >
      {done ? 'Copied' : label}
    </button>
  );
}

function Phone({src, poster, onTime, sound}: {src: string; poster: string; onTime?: (t: number) => void; sound?: boolean}) {
  const v = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  useEffect(() => {
    const el = v.current; if (!el) return;
    let raf = 0;
    const loop = () => { onTime?.(el.currentTime); raf = requestAnimationFrame(loop); };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { el.play().catch(() => {}); if (onTime && !raf) raf = requestAnimationFrame(loop); }
      else { el.pause(); cancelAnimationFrame(raf); raf = 0; }
    }, {threshold: 0.25});
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [onTime]);
  return (
    <div className="phone">
      <div className="skeleton" aria-hidden />
      <video ref={v} src={src} poster={poster} muted={muted} loop playsInline preload="metadata" aria-label="Matchcut demo film" />
      {sound && (
        <button className="sound" onClick={() => { const el = v.current; if (!el) return; el.muted = !el.muted; setMuted(el.muted); if (!el.muted) track('matchcut_sound_on'); }}>
          {muted ? 'Sound off' : 'Sound on'}
        </button>
      )}
    </div>
  );
}

function Hero() {
  const [i, setI] = useState(-1);
  const last = useRef(-2);
  const onTime = (t: number) => {
    let k = t >= END_CARD ? -1 : 0;
    if (k === 0) for (let j = 0; j < DEMO.length; j++) if (t >= DEMO[j].t) k = j;
    if (k !== last.current) { last.current = k; setI(k); }
  };
  const s = i >= 0 ? DEMO[i] : null;
  return (
    <section className="hero">
      <div>
        <p className="kicker"><i /> Free skill for Claude Code</p>
        <h1>Every word, a different real page. <span>Locked to one spot.</span></h1>
        <p className="lede">Matchcut makes a text match cut from any sentence. It finds each word in a headline on a different corner of the web, pins it to the same centre, baseline and size, and cuts between the pages on the beat.</p>
        <div className="cta">
          <CopyButton big tone="primary" text={INSTALL} label="Copy install command" where="install_hero" />
          <a className="pill ghost big" href={REPO_URL} target="_blank" rel="noopener" onClick={() => track('matchcut_github_clicked', {where: 'hero'})}>View on GitHub</a>
        </div>
        <p className="fine">No API key. No account. MP4, sources.md and a contact sheet.</p>
      </div>
      <div className="reel-stage">
        <Phone src="/demo/demo-9x16.mp4" poster="/demo/poster.jpg" onTime={onTime} />
        <div className="readout" aria-live="off">
          <div className="cutmap" aria-hidden>
            {DEMO.map((_, k) => <i key={k} data-on={i > k ? '' : undefined} data-now={i === k ? '' : undefined} />)}
          </div>
          <div className="readout-row">
            <span>{s ? <><b>{s.word}</b> · {s.host}</> : <b>every page credited</b>}</span>
            <span>{s ? `${s.px.toFixed(2)} px off · contrast ${s.c.toFixed(2)}` : 'sources.md'}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function Proof() {
  return (
    <section className="sec" id="proof" aria-labelledby="proof-h">
      <div className="proof">
        <Phone src="/demo/match-cut.mp4" poster="/demo/match-cut-poster.jpg" sound />
        <div className="proof-copy">
          <p className="kicker"><i /> Tested on its own name</p>
          <h2 className="h2" id="proof-h">I typed “matchcut”. <span>Nothing on the web prints it as one word.</span></h2>
          <p className="lede">The skill looked for headlines with the glued word and found none, so it asked for the real two. “match cut” became two shots from two dictionaries, aligned within a third of a pixel. It never invents a page to fill a gap.</p>
          <div className="shots" role="list">
            <div className="shot" role="listitem">
              <span className="n">01</span>
              <div><b>match</b><small>dictionary.com · H1</small></div>
              <span className="v">0.21 px off</span>
              <span className="v">contrast <em>0.88</em></span>
            </div>
            <div className="shot" role="listitem">
              <span className="n">02</span>
              <div><b>cut</b><small>en.wiktionary.org · SPAN</small></div>
              <span className="v">0.29 px off</span>
              <span className="v">contrast <em>0.93</em></span>
            </div>
          </div>
          <p className="facts"><span><b>124</b> bpm</span><span><b>0.484</b> s per cut</span><span><b>3.9</b> s</span><span><b>1080×1920</b></span></p>
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  ['Find', 'Claude searches for three to five real pages that print each word in a headline, and picks varied type: serif newspapers, bold sans, all caps, dark sites. Or you hand it your own URLs.'],
  ['Capture', 'Headless Chromium loads the page. Cookie banners are hidden with CSS, never clicked. The word is found in the DOM and re-drawn as crisp vector text, never an upscaled bitmap.'],
  ['Align', 'One transform per shot puts the word’s centre, baseline and cap height in the same place on every page. That is the whole match.'],
  ['Cut', 'On the beats of your music, or a fixed bpm, with a whoosh and impact on every cut and a closing card with the full sentence.'],
];

function How() {
  return (
    <section className="sec" id="how" aria-labelledby="how-h">
      <div className="how">
        <Dither shape="radial" x={1} y={0} reach={0.55} max={0.8} className="dz dz-how" />
        <div className="how-l">
          <p className="kicker"><i /> How it works</p>
          <h2 className="h2" id="how-h">Four steps. <span>One check Claude can’t skip.</span></h2>
          <ol className="steps" role="list">
            {STEPS.map(([h, p], k) => (
              <li key={h}><span className="n">0{k + 1}</span><h3>{h}</h3><p>{p}</p></li>
            ))}
          </ol>
        </div>
        <figure className="sheet" style={{margin: 0}}>
          <img src="/demo/contact.jpg" width="1600" height="900" loading="lazy" alt="Contact sheet of the demo film: eight real web pages, one word each, all in the same spot" />
          <figcaption><b>The contact sheet.</b> Claude looks at every tile before it renders: right word, readable, real page, no cookie wall, aligned within 2 px. Bad ones get re-picked.</figcaption>
        </figure>
      </div>
    </section>
  );
}

function Try() {
  const [sentence, setSentence] = useState('match cut');
  const [aspect, setAspect] = useState<Aspect>('9:16');
  const [hl, setHl] = useState<Highlight>('outline');
  const [bpm, setBpm] = useState(124);
  const w = words(sentence);
  const prompt = buildPrompt(sentence, aspect, hl, bpm);
  return (
    <section className="sec" id="try" aria-labelledby="try-h">
      <div className="try">
        <div>
          <p className="kicker"><i /> Try a word</p>
          <h2 className="h2" id="try-h">Type a sentence. <span>Get the prompt.</span></h2>
          <p className="lede" style={{marginTop: 22}}>Each word will come from its own page. Paste the prompt into Claude Code with the skill installed, and it does the rest.</p>
        </div>
        <div className="try-out">
          <div className="panel">
            <div className="field">
              <label htmlFor="s">Sentence</label>
              <input id="s" type="text" value={sentence} maxLength={90} spellCheck={false} placeholder="match cut" onChange={(e) => setSentence(e.target.value)} onBlur={() => track('matchcut_sentence_typed', {words: w.length})} />
            </div>
            <div className="cells" aria-label="One page per word">
              {w.length === 0 ? <span className="hint">Type at least one word.</span> : w.map((x, k) => <span className="cell" key={k}><span className="num">{String(k + 1).padStart(2, '0')}</span>{x}</span>)}
            </div>
            <div className="field" style={{marginTop: 26}}>
              <span className="lab">Shape</span>
              <div className="row">
                <div className="seg" role="group" aria-label="Aspect">
                  {(['9:16', '16:9'] as Aspect[]).map((a) => <button key={a} aria-pressed={aspect === a} onClick={() => setAspect(a)}>{a}</button>)}
                </div>
                <div className="seg" role="group" aria-label="Highlight">
                  {HIGHLIGHTS.map((h) => <button key={h} aria-pressed={hl === h} onClick={() => setHl(h)}>{h[0].toUpperCase() + h.slice(1)}</button>)}
                </div>
              </div>
            </div>
            <div className="field">
              <label htmlFor="b">Tempo · <span className="num" style={{color: 'var(--ink)'}}>{bpm} bpm</span></label>
              <input id="b" type="range" min={80} max={170} value={bpm} onChange={(e) => setBpm(+e.target.value)} />
            </div>
          </div>
          <pre className="prompt" aria-live="polite">{prompt}</pre>
          <div className="row">
            <span className="hint">Nothing leaves this page. Paste it into Claude Code.</span>
            <CopyButton tone="primary" text={prompt} label="Copy prompt" where="prompt" />
          </div>
        </div>
      </div>
    </section>
  );
}

const RULES: [string, string][] = [
  ['robots', '<strong>robots.txt is respected.</strong> Pages that disallow capture, answer 403, show a captcha or need a login are skipped, never worked around.'],
  ['2 px', '<strong>Alignment is checked, not hoped for.</strong> A shot fails above 2 px of drift or below 0.30 contrast, and Claude re-picks it before rendering.'],
  ['flag', '<strong>Sensitive pages are flagged.</strong> Text about death, violence, war, crime, disasters or politics is never auto-picked, so a real person isn’t put in a punchline. Claude still reads every page.'],
  ['.md', '<strong>sources.md credits every page</strong> with its title, URL and the headline the word came from. The collage is not a statement by any of those sites.'],
  ['you', '<strong>You are responsible for what you publish.</strong> Matchcut makes the cut; the rights stay with the publishers and with you.'],
];

function Rules() {
  return (
    <section className="sec" id="rules" aria-labelledby="rules-h">
      <div className="rules">
        <div>
          <p className="kicker"><i /> Plays fair</p>
          <h2 className="h2" id="rules-h">Real pages, <span>credited and checked.</span></h2>
        </div>
        <ul className="rule-list" role="list">
          {RULES.map(([k, p]) => <li key={k}><b>{k}</b><p dangerouslySetInnerHTML={{__html: p}} /></li>)}
        </ul>
      </div>
    </section>
  );
}

function Install() {
  return (
    <section className="install" id="install" aria-labelledby="inst-h">
      <div className="wrap">
        <div className="inst">
          <Dither shape="radial" x={0.02} y={1} reach={0.5} max={0.8} className="dz dz-up-l" />
          <div>
            <p className="kicker"><i /> Install</p>
            <h2 className="h2" id="inst-h">One command. <span>Then ask for a cut.</span></h2>
          </div>
          <div className="codebox">
            <div className="code">
              <code><i>$ </i>{INSTALL}</code>
              <CopyButton tone="primary" text={INSTALL} label="Copy" where="install_box" />
            </div>
            <p className="req">You need <b>ffmpeg</b> and <b>uv</b> (<b>brew install ffmpeg uv</b>). The first run installs the Python packages and, if there is no Chromium for Playwright, Claude fetches one. Free, MIT, no API key.</p>
            <div className="row">
              <a className="pill ghost" href={REPO_URL} target="_blank" rel="noopener" onClick={() => track('matchcut_github_clicked', {where: 'install'})}>Read the README</a>
              <a className="pill ghost" href={refsUrl('/')} onClick={() => ctaClick('install')}>See how Refs measures films</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function App() {
  useEffect(() => { trackScrollDepth(); }, []);
  return (
    <>
      <OfferBar />
      <header className="top">
        <div className="brandrow">
          <a className="brand" href="/" aria-label="Matchcut"><span className="mark" aria-hidden /> matchcut</a>
          <a className="by" href={refsUrl('/')} onClick={() => ctaClick('header')}><span>by</span><img src="/brand/refs-lockup-white.svg" alt="Refs" /></a>
        </div>
        <nav aria-label="Page">
          <a href="#proof">Proof</a>
          <a href="#how">How</a>
          <a href="#try">Try it</a>
          <a className="pill sm" href="#install">Install</a>
        </nav>
      </header>
      <main>
        <div className="wrap">
          <Hero />
          <Proof />
          <How />
          <Try />
          <Rules />
        </div>
        <Install />
      </main>
      <RefsUpsell />
      <RefsFooter />
    </>
  );
}
