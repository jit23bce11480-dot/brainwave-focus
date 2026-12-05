import React, { useMemo, useState } from 'react';
import { ArrowRight, Headphones } from 'lucide-react';
import MagneticButton from './MagneticButton';
import BrandMark from './BrandMark';
import useReveal from '../hooks/useReveal';

// The five EEG bands. `cycles` is how many waves we draw across the scope:
// a picture of "faster" vs "slower", not a real-speed signal (that would flicker).
const BANDS = [
  { name: 'Delta', hz: '0.5–4 Hz', cycles: 2, state: 'Deep, dreamless sleep', text: 'The slowest rhythm. Big, rolling waves while you are fully asleep.' },
  { name: 'Theta', hz: '4–8 Hz', cycles: 4, state: 'Drowsy and drifting', text: 'Shows up as you fall asleep, daydream or zone out.' },
  { name: 'Alpha', hz: '8–12 Hz', cycles: 7, state: 'Relaxed but awake', text: 'Calm, alert rest. The band BrainWave’s tone aims for when you lose focus.' },
  { name: 'Beta', hz: '12–30 Hz', cycles: 14, state: 'Busy, active thinking', text: 'Problem solving, talking, concentrating hard. Too much feels like stress.' },
  { name: 'Gamma', hz: '30+ Hz', cycles: 26, state: 'Intense processing', text: 'The fastest rhythm, linked to binding information together.' },
];

// Builds an SVG path of `cycles` sine waves across a 1000 x 150 box, twice over
// (so the strip can slide left by half its width and loop without a seam).
function wavePath(cycles) {
  const width = 2000;
  const points = [];
  for (let x = 0; x <= width; x += 4) {
    const y = 75 + Math.sin((x / 1000) * cycles * Math.PI * 2) * 48;
    points.push(`${x === 0 ? 'M' : 'L'}${x} ${y.toFixed(1)}`);
  }
  return points.join(' ');
}

// The headline, letter by letter. Each letter's width (and a little of its weight) follows a
// sine wave, so the words themselves look like a brainwave. Anybody is a variable font with a
// width axis from 50 to 150.
const TITLE = ['Find your', 'focus', 'window.'];

function WaveTitle() {
  let n = 0;
  return (
    <h1 className="wave-title" aria-label={TITLE.join(' ')}>
      {TITLE.map((line) => (
        <span className="line" aria-hidden="true" key={line}>
          {[...line].map((ch, i) => {
            const k = n++;
            const w = Math.round(100 + Math.sin(k * 0.62) * 42);
            const wt = Math.round(780 + Math.sin(k * 0.62 + 1.2) * 110);
            return (
              <span className="ch" style={{ '--w': w, '--wt': wt, '--i': k }} key={i}>
                {ch === ' ' ? '\u00a0' : ch}
              </span>
            );
          })}
        </span>
      ))}
    </h1>
  );
}

// Two tones, one per ear, and the slow beat the brain hears between them.
function StereoDiagram() {
  const W = 520;
  const row = (y, cycles, amp = 16) => {
    const pts = [];
    for (let x = 0; x <= W; x += 2) {
      pts.push(`${x === 0 ? 'M' : 'L'}${x} ${(y + Math.sin((x / W) * cycles * Math.PI * 2) * amp).toFixed(1)}`);
    }
    return pts.join(' ');
  };
  const beat = [];
  for (let x = 0; x <= W; x += 2) {
    const a = Math.sin((x / W) * 20 * Math.PI * 2) + Math.sin((x / W) * 21 * Math.PI * 2);
    beat.push(`${x === 0 ? 'M' : 'L'}${x} ${(178 + a * 13).toFixed(1)}`);
  }
  const env = [];
  for (let x = 0; x <= W; x += 4) {
    env.push(`${x === 0 ? 'M' : 'L'}${x} ${(178 - Math.abs(Math.cos((x / W) * Math.PI)) * 27).toFixed(1)}`);
  }
  return (
    <svg className="stereo" viewBox="0 -6 520 216" role="img" aria-label="A 200 hertz tone in the left ear and a 210 hertz tone in the right ear combine into a slow 10 hertz beat">
      <text x="0" y="8" fill="#1f4fd8">Left ear · 200 Hz</text>
      <path d={row(40, 20)} fill="none" stroke="#1f4fd8" strokeWidth="1.6" />
      <text x="0" y="86" fill="#e2342c">Right ear · 210 Hz</text>
      <path d={row(118, 21)} fill="none" stroke="#e2342c" strokeWidth="1.6" />
      <text x="0" y="146" fill="#0f1a21">What you perceive · a 10 Hz beat</text>
      <path d={beat.join(' ')} fill="none" stroke="#0f1a21" strokeOpacity="0.35" strokeWidth="1.2" />
      <path d={env.join(' ')} fill="none" stroke="#0f1a21" strokeWidth="2.2" />
    </svg>
  );
}

export default function Landing({ onStart, onTestAudio }) {
  const [active, setActive] = useState(2); // start on Alpha
  const band = BANDS[active];
  const path = useMemo(() => wavePath(band.cycles), [band.cycles]);
  useReveal();

  return (
    <main className="screen">
      <header className="topbar">
        <div className="brand">
          <BrandMark /> BrainWave
        </div>
        <button className="link-btn" onClick={onStart}>
          Start analysis
        </button>
      </header>

      <section className="hero">
        <div className="epoch" aria-hidden="true" />
        <p className="eyebrow fade-up" style={{ '--delay': '0.1s' }}>
          <span className="dot" />A focus timer built around how you live
        </p>

        <WaveTitle />

        <div className="hero-bottom">
          <p className="lead fade-up" style={{ '--delay': '0.75s' }}>
            Seven quick questions give you an estimate of how long you can really concentrate. Then a timer
            holds you to it, and a binaural tone helps you reset when your mind drifts.
          </p>
          <div className="hero-actions fade-up" style={{ '--delay': '0.9s' }}>
            <MagneticButton className="btn-primary btn-lg" onClick={onStart} strength={0.15}>
              Start your analysis <ArrowRight className="arrow" size={20} />
            </MagneticButton>
            <MagneticButton className="btn-ghost btn-lg" onClick={onTestAudio} strength={0.12}>
              <Headphones size={20} /> Test audio
            </MagneticButton>
          </div>
        </div>

        <div className="hero-meta fade-up" style={{ '--delay': '1.2s' }}>
          <span className="scroll-cue">
            <span className="bar" /> Scroll and watch the traces settle
          </span>
          <span className="hide-sm">Rule-based estimate · Not medical advice · Free</span>
        </div>
      </section>


      <section className="section" aria-labelledby="how-title">
        <div className="section-head">
          <p className="eyebrow reveal">How it works</p>
          <h2 id="how-title" className="h2 reveal" style={{ '--delay': '0.1s' }}>
            Three steps. No sign-up.
          </h2>
        </div>
        <ol className="steps" style={{ listStyle: 'none' }}>
          {[
            ['Answer seven questions', 'Age, sleep, stress, exercise, caffeine, screen time and the kind of work you do. About a minute.'],
            ['Get your focus window', 'A rule-based model turns your answers into a focus length, a break length and a beat frequency.'],
            ['Focus, drift, return', 'Start the timer. When your mind wanders, press one button: the timer pauses and a calming tone plays.'],
          ].map(([title, text], i) => (
            <li className="step reveal" style={{ '--delay': `${i * 0.12}s` }} key={title}>
              <span className="step-num">0{i + 1}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="section" aria-labelledby="bands-title">
        <div className="section-head">
          <p className="eyebrow reveal">The science, honestly</p>
          <h2 id="bands-title" className="h2 reveal" style={{ '--delay': '0.1s' }}>
            Your brain hums at different speeds.
          </h2>
        </div>

        <div className="bands">
          <ul className="band-list reveal">
            {BANDS.map((b, i) => (
              <li className="band-item" key={b.name}>
                <button
                  className="band-btn"
                  aria-pressed={i === active}
                  onClick={() => setActive(i)}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && setActive(i)}
                >
                  <span className="name">{b.name}</span>
                  <span className="hz">{b.hz}</span>
                </button>
              </li>
            ))}
          </ul>

          <div className="band-visual reveal" style={{ '--delay': '0.15s' }} aria-live="polite">
            <div className="band-scope">
              <svg viewBox="0 0 2000 150" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <linearGradient id="scope-gradient" x1="0" x2="1">
                    <stop offset="0" stopColor="#1f4fd8" />
                    <stop offset="1" stopColor="#e2342c" />
                  </linearGradient>
                </defs>
                <path d={path} fill="none" stroke="url(#scope-gradient)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
              </svg>
            </div>
            <p className="eyebrow">{band.name} · {band.hz}</p>
            <p className="state">{band.state}</p>
            <p>{band.text}</p>
          </div>
        </div>

        <div className="note reveal">
          <p>
            <strong>You can’t hear 10 Hz.</strong> Human hearing starts around 20 Hz. So BrainWave plays 200 Hz in one
            ear and 210 Hz in the other, and your brain perceives the 10 Hz difference as a slow beat. Research on
            whether this improves focus is mixed: treat it as a calming cue, not medicine.
          </p>
          <StereoDiagram />
        </div>
      </section>

      <section className="cta">
        <p className="eyebrow reveal">One minute to start</p>
        <h2 className="display cta-title reveal" style={{ '--delay': '0.1s' }}>
          Ready when
          <br />
          you are.
        </h2>
        <div className="reveal" style={{ '--delay': '0.2s' }}>
          <MagneticButton className="btn-primary btn-lg" onClick={onStart}>
            Start your analysis <ArrowRight className="arrow" size={20} />
          </MagneticButton>
        </div>
      </section>

      <footer className="site-foot">
        <span>BrainWave Focus</span>
        <span>Rule-based estimate · Not medical advice</span>
      </footer>
    </main>
  );
}
