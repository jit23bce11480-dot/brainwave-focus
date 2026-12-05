import React, { useEffect, useRef } from 'react';
import useReducedMotion from '../hooks/useReducedMotion';

// The living background: an EEG chart recorder drawn on a <canvas>.
// Eight channels (left hemisphere in blue, right in red) are written by pens at the right edge
// while the "paper" slides left.
//
// mode = 'idle'  -> on the landing page the traces start busy and scattered (beta) and settle
//                   into a calm alpha rhythm as you scroll down: scrolling = settling into focus.
// mode = 'focus' -> calm, low alpha traces in light ink (the session screen is dark).
// mode = 'tone'  -> alpha traces that slowly swell and settle every 10 s, matching the breathing guide.
//
// Nothing ever flashes or flickers: 3-30 Hz flashing can trigger seizures, so every trace is a
// smooth sum of sine waves sliding slowly, never random values per frame.

const CHANNELS = ['Fp1', 'Fp2', 'F3', 'F4', 'C3', 'C4', 'O1', 'O2'];
const PX_PER_SEC = 46; // paper speed

const MODES = {
  idle: { amp: 1, calm: null, light: 0, swell: 0 }, // calm comes from scroll position
  focus: { amp: 0.6, calm: 1, light: 1, swell: 0 },
  tone: { amp: 0.75, calm: 1, light: 1, swell: 1 },
};

const INK = [15, 26, 33];
const LEFT = [31, 79, 216];
const RIGHT = [226, 52, 44];
const NIGHT_INK = [233, 238, 232];
const NIGHT_LEFT = [127, 156, 255];
const NIGHT_RIGHT = [255, 122, 112];
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

// One channel's signal at time `tau` (seconds). `busy` and `alpha` are 0-1 weights.
function signal(tau, ch, busy, alpha) {
  const k = ch * 1.7;
  const slow = Math.sin(tau * 0.9 + k) * 0.35; // drifting baseline
  const fast =
    Math.sin(tau * 13.1 + k * 2.3) * 0.42 +
    Math.sin(tau * 21.7 + k * 0.7) * 0.3 +
    Math.sin(tau * 33.3 + k * 3.1) * 0.22 +
    Math.sin(tau * 7.3 + k) * 0.35;
  // alpha: a clean rhythm whose size waxes and wanes, like real alpha "spindles"
  const env = 0.65 + 0.35 * Math.sin(tau * 0.8 + k * 0.5);
  const rhythm = Math.sin(tau * 6.2 + k * 0.4) * env;
  return slow * (0.4 + busy * 0.6) + fast * busy + rhythm * alpha * 1.05;
}

export default function WaveField({ mode = 'idle' }) {
  const canvasRef = useRef(null);
  const modeRef = useRef(mode);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let frameId = null;
    const start = performance.now();

    // Current values glide toward the target (no sudden jumps between modes).
    const cur = { amp: 1, calm: 0.15, light: 0, swell: 0 };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const scrollCalm = () => {
      const p = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 1.3)));
      return 0.12 + p * 0.85;
    };

    const draw = (now, instant) => {
      const t = (now - start) / 1000;
      const target = MODES[modeRef.current] || MODES.idle;
      const tCalm = target.calm === null ? scrollCalm() : target.calm;
      const ease = instant ? 1 : 0.05;
      cur.amp += (target.amp - cur.amp) * ease;
      cur.calm += (tCalm - cur.calm) * (instant ? 1 : 0.08);
      cur.light += (target.light - cur.light) * ease;
      cur.swell += (target.swell - cur.swell) * ease;

      const narrow = width < 860;
      const gutter = narrow ? 34 : 64;
      const penX = width - (narrow ? 16 : 28);
      const top = height * 0.11;
      const rowH = (height * 0.84) / CHANNELS.length;
      const cycle = (t % 10) / 10;
      const breath = cycle < 0.4 ? cycle / 0.4 : 1 - (cycle - 0.4) / 0.6;
      const swell = 1 + cur.swell * 0.6 * (Math.sin((breath - 0.5) * Math.PI) * 0.5 + 0.5);
      const busy = Math.max(0, 1 - cur.calm * 1.15);
      const alpha = Math.min(1, cur.calm * 1.1);
      const ampPx = rowH * 0.3 * cur.amp * swell;

      const ink = mix(INK, NIGHT_INK, cur.light);
      const left = mix(LEFT, NIGHT_LEFT, cur.light);
      const right = mix(RIGHT, NIGHT_RIGHT, cur.light);
      const traceAlpha = narrow ? 0.26 : 0.34;

      ctx.clearRect(0, 0, width, height);

      // pen rail at the right edge
      ctx.strokeStyle = `rgba(${ink.join(',')},0.12)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(penX, top - rowH * 0.4);
      ctx.lineTo(penX, top + rowH * (CHANNELS.length - 0.6));
      ctx.stroke();

      ctx.font = `${narrow ? 10 : 11}px "DM Mono", ui-monospace, monospace`;
      ctx.textBaseline = 'middle';

      CHANNELS.forEach((name, ch) => {
        const baseY = top + rowH * ch;
        const colour = ch % 2 === 0 ? left : right;

        // channel name in the left gutter
        ctx.fillStyle = `rgba(${colour.join(',')},${0.5 + cur.light * 0.1})`;
        ctx.fillText(name, narrow ? 6 : 14, baseY);

        ctx.strokeStyle = `rgba(${colour.join(',')},${traceAlpha})`;
        ctx.lineWidth = narrow ? 1.1 : 1.35;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        let lastY = baseY;
        for (let x = gutter; x <= penX; x += 3) {
          // what the pen wrote (penX - x) / speed seconds ago
          const tau = t - (penX - x) / PX_PER_SEC;
          const y = baseY + signal(tau, ch, busy, alpha) * ampPx;
          if (x === gutter) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
          lastY = y;
        }
        ctx.stroke();

        // the pen tip
        ctx.fillStyle = `rgba(${colour.join(',')},0.85)`;
        ctx.beginPath();
        ctx.arc(penX, lastY, narrow ? 2.2 : 2.8, 0, Math.PI * 2);
        ctx.fill();
      });

      if (!reducedMotion) frameId = requestAnimationFrame((n) => draw(n, false));
    };

    // Reduced motion: still frames only, redrawn when you scroll or the mode changes.
    let still = null;
    const drawStill = () => draw(start + 4000, true);

    resize();
    const onResize = () => {
      resize();
      if (reducedMotion) drawStill();
    };
    window.addEventListener('resize', onResize);
    if (reducedMotion) {
      drawStill();
      window.addEventListener('scroll', drawStill, { passive: true });
      still = setInterval(drawStill, 1000); // picks up mode changes without animating
    } else {
      frameId = requestAnimationFrame((n) => draw(n, false));
    }

    return () => {
      cancelAnimationFrame(frameId);
      clearInterval(still);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', drawStill);
    };
  }, [reducedMotion]);

  return <canvas ref={canvasRef} className="wave-field" aria-hidden="true" />;
}
