"use client";

import { useEffect, useRef, useState } from "react";
import type { Phrase } from "@/lib/phrases";

/**
 * Realistic animated signer: detailed SVG person with blinking eyes,
 * expressive brows/mouth, breathing idle motion, jointed arms and
 * hands with five articulated fingers per hand (open, fist, point,
 * flat, pinch, thumbs-up, ILY, peace, cup, spread).
 * Pose keyframes are interpolated with easing via requestAnimationFrame.
 */

type Pose = {
  lArm: number; rArm: number; lFore: number; rFore: number;
  head: number; lHand: number; rHand: number;
};

const REST: Pose = { lArm: 14, rArm: -14, lFore: -10, rFore: 10, head: 0, lHand: 0, rHand: 0 };

/** Finger curls [thumb,index,middle,ring,pinky] 0=extended 1=fully curled, plus spread. */
const HAND_SHAPES: Record<number, { curl: [number, number, number, number, number]; spread: number }> = {
  0: { curl: [0.15, 0.1, 0.1, 0.12, 0.15], spread: 0.5 },   // open
  1: { curl: [0.7, 1, 1, 1, 1], spread: 0.1 },              // fist
  2: { curl: [0.8, 0, 1, 1, 1], spread: 0.1 },              // point
  3: { curl: [0.3, 0.02, 0.02, 0.02, 0.05], spread: 0.08 }, // flat
  4: { curl: [0.55, 0.55, 0.35, 0.2, 0.2], spread: 0.25 },  // pinch
  5: { curl: [0, 1, 1, 1, 1], spread: 0.1 },                // thumbs-up
  6: { curl: [0, 0, 1, 1, 0], spread: 0.6 },                // ILY
  7: { curl: [0.85, 0, 0, 1, 1], spread: 0.7 },             // peace
  8: { curl: [0.35, 0.45, 0.45, 0.45, 0.45], spread: 0.2 }, // cup
  9: { curl: [0, 0, 0, 0, 0], spread: 1 },                  // spread / wave
};

const EXPRESSIONS: Record<string, { mouth: "smile" | "open" | "flat" | "o" | "sad"; brows: number }> = {
  hello: { mouth: "smile", brows: -3 }, thank_you: { mouth: "smile", brows: -2 },
  please: { mouth: "smile", brows: -4 }, yes: { mouth: "smile", brows: -2 },
  no: { mouth: "flat", brows: 3 }, sorry: { mouth: "sad", brows: -5 },
  help: { mouth: "open", brows: -6 }, water: { mouth: "o", brows: -2 },
  food: { mouth: "o", brows: -2 }, doctor: { mouth: "flat", brows: -4 },
  emergency: { mouth: "open", brows: -7 }, good_morning: { mouth: "smile", brows: -3 },
  how_are_you: { mouth: "smile", brows: -6 }, i_am_fine: { mouth: "smile", brows: -2 },
  goodbye: { mouth: "smile", brows: -3 }, wait: { mouth: "flat", brows: -4 },
  come: { mouth: "smile", brows: -3 }, go: { mouth: "flat", brows: 2 },
  love: { mouth: "smile", brows: -4 }, understand: { mouth: "o", brows: -6 },
};

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function poseFromTuple(p: number[]): Pose {
  return { lArm: p[0], rArm: p[1], lFore: p[2], rFore: p[3], head: p[4], lHand: p[5] ?? 0, rHand: p[6] ?? 0 };
}
function mixPose(a: Pose, b: Pose, t: number): Pose {
  return {
    lArm: lerp(a.lArm, b.lArm, t), rArm: lerp(a.rArm, b.rArm, t),
    lFore: lerp(a.lFore, b.lFore, t), rFore: lerp(a.rFore, b.rFore, t),
    head: lerp(a.head, b.head, t),
    lHand: t < 0.5 ? a.lHand : b.lHand, rHand: t < 0.5 ? a.rHand : b.rHand,
  };
}

/** One hand with palm + 5 two-segment fingers. Drawn pointing "up" (-y) from wrist at origin. */
function Hand({ shape, side, curlBlend }: { shape: number; side: "l" | "r"; curlBlend: number }) {
  const def = HAND_SHAPES[shape] ?? HAND_SHAPES[0];
  const mirror = side === "l" ? -1 : 1;
  // finger base x offsets (index..pinky), lengths
  const fingers = [
    { x: -8.5, len: 15, curl: def.curl[1], spreadA: -14 },
    { x: -3, len: 17.5, curl: def.curl[2], spreadA: -4 },
    { x: 2.8, len: 16, curl: def.curl[3], spreadA: 5 },
    { x: 8.2, len: 12.5, curl: def.curl[4], spreadA: 15 },
  ];
  const thumbCurl = def.curl[0];
  const skin = "#f0c297";
  const skinDark = "#dfa878";
  return (
    <g>
      {/* fingers behind palm top */}
      {fingers.map((f, i) => {
        const curl = Math.min(1, f.curl * curlBlend + (1 - curlBlend) * 0.12);
        const a1 = f.spreadA * def.spread;
        const seg1 = f.len * 0.58;
        const seg2 = f.len * 0.42;
        const bend = curl * 105;
        return (
          <g key={i} transform={`translate(${f.x * mirror} -13) rotate(${a1 * mirror})`}>
            <line x1={0} y1={0} x2={0} y2={-seg1} stroke={skin} strokeWidth={5.4} strokeLinecap="round" />
            <g transform={`translate(0 ${-seg1}) rotate(${bend * mirror * 0.55})`}>
              <line x1={0} y1={0} x2={0} y2={-seg2 * (1 - curl * 0.25)} stroke={skin} strokeWidth={4.8} strokeLinecap="round" />
              <circle cx={0} cy={-seg2 * (1 - curl * 0.25)} r={2.5} fill={skin} />
            </g>
            <circle cx={0} cy={0} r={2.9} fill={skinDark} opacity={0.55} />
          </g>
        );
      })}
      {/* palm */}
      <path
        d="M-11 2 Q-12.5 -12 -7 -15.5 L7 -15.5 Q12.5 -12 11 2 Q10 10 0 10.5 Q-10 10 -11 2 Z"
        fill={skin} stroke={skinDark} strokeWidth={1}
      />
      <path d="M-7 -6 Q0 -3.5 7 -6" fill="none" stroke={skinDark} strokeWidth={1} opacity={0.6} />
      {/* thumb */}
      <g transform={`translate(${11.5 * mirror} -2) rotate(${(-38 + thumbCurl * 55) * mirror})`}>
        <line x1={0} y1={0} x2={0} y2={-9} stroke={skin} strokeWidth={5.6} strokeLinecap="round" />
        <g transform={`translate(0 -9) rotate(${thumbCurl * 60 * mirror})`}>
          <line x1={0} y1={0} x2={0} y2={-7.5} stroke={skin} strokeWidth={5} strokeLinecap="round" />
          <circle cx={0} cy={-7.5} r={2.6} fill={skin} />
        </g>
      </g>
    </g>
  );
}

export default function SignAvatar({
  phrase, gloss, label,
}: {
  phrase: Phrase | null;
  gloss: string[];
  label: string;
}) {
  const [pose, setPose] = useState<Pose>(REST);
  const [step, setStep] = useState(-1);
  const [blink, setBlink] = useState(0);
  const [breath, setBreath] = useState(0);
  const [curlBlend, setCurlBlend] = useState(1);
  const rafRef = useRef<number>(0);

  // Blinking + breathing (always alive)
  useEffect(() => {
    let alive = true;
    const blinkLoop = () => {
      if (!alive) return;
      setBlink(1);
      setTimeout(() => alive && setBlink(0), 130);
      setTimeout(blinkLoop, 2200 + Math.random() * 2600);
    };
    const t = setTimeout(blinkLoop, 1400);
    const start = performance.now();
    const breathe = (now: number) => {
      if (!alive) return;
      setBreath(Math.sin((now - start) / 900));
      rafRef.current = requestAnimationFrame(breathe);
    };
    rafRef.current = requestAnimationFrame(breathe);
    return () => { alive = false; clearTimeout(t); cancelAnimationFrame(rafRef.current); };
  }, []);

  // Signing sequence
  useEffect(() => {
    let cancelled = false;
    const frames: Pose[] = phrase
      ? phrase.poses.map(poseFromTuple)
      : gloss.length
        ? gloss.map((_, i) => ({
            lArm: 12, rArm: -95 - (i % 3) * 18, lFore: -12,
            rFore: -70 - (i % 4) * 16, head: i % 2 ? 4 : -4,
            lHand: 0, rHand: [2, 7, 6, 4, 5, 9][i % 6],
          }))
        : [];
    if (!frames.length) { setPose(REST); setStep(-1); return; }

    const seq = [REST, ...frames, REST];
    const segMs = phrase ? 720 : 520;
    const total = (seq.length - 1) * segMs;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      if (cancelled) return;
      const elapsed = now - start;
      if (elapsed >= total) { setPose(REST); setStep(-1); setCurlBlend(1); return; }
      const seg = Math.min(seq.length - 2, Math.floor(elapsed / segMs));
      const t = easeInOut((elapsed - seg * segMs) / segMs);
      setPose(mixPose(seq[seg], seq[seg + 1], t));
      setCurlBlend(0.35 + 0.65 * Math.abs(t - 0.5) * 2);
      setStep(Math.max(0, Math.min(gloss.length - 1, seg - (phrase ? 0 : 0))));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelled = true; cancelAnimationFrame(raf); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phrase, gloss.join("|")]);

  const expr = (phrase && EXPRESSIONS[phrase.id]) || { mouth: "smile" as const, brows: -2 };
  const signing = step >= 0;
  const bob = breath * 1.6;
  const sway = signing ? 0 : breath * 1.2;

  const arm = (side: "l" | "r") => {
    const sx = side === "l" ? 104 : 216;
    const sy = 158 + bob * 0.4;
    const upper = side === "l" ? pose.lArm + sway : pose.rArm - sway;
    const fore = side === "l" ? pose.lFore : pose.rFore;
    const hand = side === "l" ? pose.lHand : pose.rHand;
    const upperLen = 60;
    const foreLen = 54;
    const sleeve = "#1e40af";
    const skin = "#f0c297";
    return (
      <g transform={`rotate(${upper} ${sx} ${sy})`}>
        {/* upper arm (sleeve) */}
        <line x1={sx} y1={sy} x2={sx} y2={sy + upperLen} stroke={sleeve} strokeWidth={25} strokeLinecap="round" />
        <line x1={sx} y1={sy + upperLen - 12} x2={sx} y2={sy + upperLen} stroke="#172554" strokeWidth={25} strokeLinecap="round" opacity={0.35} />
        <circle cx={sx} cy={sy} r={13.5} fill={sleeve} />
        {/* forearm */}
        <g transform={`rotate(${fore} ${sx} ${sy + upperLen})`}>
          <line x1={sx} y1={sy + upperLen} x2={sx} y2={sy + upperLen + foreLen} stroke={skin} strokeWidth={19} strokeLinecap="round" />
          <circle cx={sx} cy={sy + upperLen} r={10} fill={skin} />
          {/* wrist + hand: hand points along forearm direction, rotated so fingers extend outward */}
          <g transform={`translate(${sx} ${sy + upperLen + foreLen + 8}) rotate(180)`}>
            <Hand shape={hand} side={side} curlBlend={curlBlend} />
          </g>
        </g>
      </g>
    );
  };

  const mouthPath =
    expr.mouth === "smile" ? "M146 104 Q160 115 174 104" :
    expr.mouth === "sad" ? "M147 110 Q160 101 173 110" :
    expr.mouth === "flat" ? "M148 106 L172 106" :
    expr.mouth === "o" ? "" : "";
  const eyeScaleY = blink ? 0.08 : 1;

  return (
    <div className="flex flex-col items-center" aria-label={label}>
      <svg viewBox="0 0 320 360" className="w-full h-auto drop-shadow-[0_18px_28px_rgba(0,0,0,0.45)]" role="img">
        <defs>
          <linearGradient id="shirt" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#172554" />
          </linearGradient>
          <radialGradient id="skinG" cx="0.5" cy="0.38" r="0.75">
            <stop offset="0%" stopColor="#f7d3ab" />
            <stop offset="100%" stopColor="#eab586" />
          </radialGradient>
          <radialGradient id="halo" cx="0.5" cy="0.42" r="0.55">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx={160} cy={185} rx={150} ry={165} fill="url(#halo)" />
        <ellipse cx={160} cy={348} rx={92} ry={10} fill="#000" opacity={0.35} />

        {/* torso */}
        <g transform={`translate(0 ${bob * 0.5})`}>
          <path d="M92 360 L98 196 Q100 152 132 142 L188 142 Q220 152 222 196 L228 360 Z" fill="url(#shirt)" />
          <path d="M132 142 L160 178 L188 142 L176 138 L160 158 L144 138 Z" fill="#dbeafe" />
          <path d="M98 196 Q160 214 222 196 L224 232 Q160 250 96 232 Z" fill="#ffffff" opacity={0.07} />
          <circle cx={160} cy={238} r={17} fill="#0ea5e9" opacity={0.9} />
          <text x={160} y={246} textAnchor="middle" fontSize={19}>🤟</text>
        </g>

        {/* arms (behind head, in front of torso sides) */}
        {arm("l")}
        {arm("r")}

        {/* neck + head */}
        <g transform={`rotate(${pose.head + sway * 0.6} 160 128) translate(0 ${bob})`}>
          <rect x={146} y={112} width={28} height={34} rx={10} fill="#e5ac7c" />
          <ellipse cx={114} cy={80} rx={9} ry={13} fill="#eab586" />
          <ellipse cx={206} cy={80} rx={9} ry={13} fill="#eab586" />
          <ellipse cx={160} cy={76} rx={47} ry={52} fill="url(#skinG)" />
          {/* hair */}
          <path d="M112 72 Q108 22 160 20 Q212 22 208 72 Q204 44 184 40 Q196 54 190 58 Q172 38 140 42 Q118 46 112 72 Z" fill="#1f2937" />
          <path d="M112 72 Q110 96 118 104 Q114 82 118 66 Z" fill="#1f2937" />
          <path d="M208 72 Q210 96 202 104 Q206 82 202 66 Z" fill="#1f2937" />
          {/* brows */}
          <path d={`M128 ${66 + expr.brows} Q139 ${60 + expr.brows} 150 ${65 + expr.brows}`} fill="none" stroke="#1f2937" strokeWidth={4.5} strokeLinecap="round" />
          <path d={`M170 ${65 + expr.brows} Q181 ${60 + expr.brows} 192 ${66 + expr.brows}`} fill="none" stroke="#1f2937" strokeWidth={4.5} strokeLinecap="round" />
          {/* eyes */}
          {[139, 181].map((cx) => (
            <g key={cx} transform={`translate(${cx} 78) scale(1 ${eyeScaleY})`}>
              <ellipse cx={0} cy={0} rx={9.5} ry={10.5} fill="#fff" />
              <circle cx={0} cy={0.5} r={5.2} fill="#3b2a1e" />
              <circle cx={0} cy={0.5} r={2.6} fill="#111" />
              <circle cx={1.8} cy={-1.8} r={1.5} fill="#fff" />
            </g>
          ))}
          {/* nose + cheeks */}
          <path d="M160 82 Q166 94 159 99 Q155 101 152 99" fill="none" stroke="#d99a68" strokeWidth={3} strokeLinecap="round" />
          <ellipse cx={128} cy={97} rx={10} ry={6} fill="#f59e8c" opacity={0.45} />
          <ellipse cx={192} cy={97} rx={10} ry={6} fill="#f59e8c" opacity={0.45} />
          {/* mouth */}
          {expr.mouth === "o" ? (
            <ellipse cx={160} cy={108} rx={7} ry={9} fill="#7c2d3e" />
          ) : expr.mouth === "open" ? (
            <g>
              <path d="M145 103 Q160 122 175 103 Q160 110 145 103 Z" fill="#7c2d3e" />
              <path d="M150 112 Q160 118 170 112 Q160 115 150 112 Z" fill="#e26d7d" />
            </g>
          ) : (
            <path d={mouthPath} fill="none" stroke="#9a4a3a" strokeWidth={4} strokeLinecap="round" />
          )}
        </g>
      </svg>
      <div className="flex flex-wrap justify-center gap-1.5 min-h-7 mt-1" dir="ltr">
        {gloss.map((g, i) => (
          <span
            key={i}
            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold transition-all duration-300 ${
              i === step
                ? "bg-sky-400 text-slate-950 scale-110 shadow-lg shadow-sky-500/40"
                : "bg-white/10 text-slate-200"
            }`}
          >
            {g}
          </span>
        ))}
      </div>
    </div>
  );
}
