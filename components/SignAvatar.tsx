"use client";

import { useEffect, useState } from "react";
import type { Phrase } from "@/lib/phrases";

const REST: [number, number, number, number, number] = [12, -12, -8, 8, 0];

/**
 * Simple animated SVG character that "signs" a phrase by moving
 * through the phrase's pose keyframes. This is a placeholder avatar:
 * replace poses with real sign animations / a 3D model later.
 */
export default function SignAvatar({
  phrase,
  gloss,
  label,
}: {
  phrase: Phrase | null;
  gloss: string[];
  label: string;
}) {
  const [pose, setPose] = useState(REST);
  const [step, setStep] = useState(-1);

  useEffect(() => {
    if (!phrase) {
      // Fingerspelling / idle wave
      if (gloss.length === 0) {
        setPose(REST);
        setStep(-1);
        return;
      }
      let i = 0;
      setStep(0);
      const timer = setInterval(() => {
        i += 1;
        if (i >= gloss.length) {
          clearInterval(timer);
          setPose(REST);
          setStep(-1);
          return;
        }
        setStep(i);
        setPose([10, -110 - (i % 3) * 15, 0, -60 - (i % 4) * 15, i % 2 ? 5 : -5]);
      }, 450);
      setPose([10, -110, 0, -60, 0]);
      return () => clearInterval(timer);
    }
    let i = 0;
    setPose(phrase.poses[0]);
    setStep(0);
    const timer = setInterval(() => {
      i += 1;
      if (i >= phrase.poses.length) {
        clearInterval(timer);
        setTimeout(() => {
          setPose(REST);
          setStep(-1);
        }, 500);
        return;
      }
      setPose(phrase.poses[i]);
      setStep(i);
    }, 650);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phrase, gloss.join("|")]);

  const [lArm, rArm, lFore, rFore, head] = pose;
  const arm = (side: "l" | "r", upper: number, fore: number) => {
    const sx = side === "l" ? 78 : 122;
    const sy = 108;
    const len1 = 42;
    const len2 = 38;
    const a1 = ((upper - 90) * Math.PI) / 180;
    const ex = sx + len1 * Math.cos(a1) * (side === "l" ? -1 : 1) * -1;
    const ey = sy + len1 * Math.abs(Math.sin(a1)) * (upper < -90 || upper > 90 ? -1 : 1);
    // Simpler deterministic geometry: rotate groups instead.
    void ex; void ey;
    return (
      <g
        style={{ transform: `rotate(${upper}deg)`, transformOrigin: `${sx}px ${sy}px`, transition: "transform .55s ease" }}
      >
        <line x1={sx} y1={sy} x2={sx} y2={sy + len1} stroke="#2563eb" strokeWidth="13" strokeLinecap="round" />
        <g
          style={{ transform: `rotate(${fore}deg)`, transformOrigin: `${sx}px ${sy + len1}px`, transition: "transform .55s ease" }}
        >
          <line x1={sx} y1={sy + len1} x2={sx} y2={sy + len1 + len2} stroke="#f2c79b" strokeWidth="11" strokeLinecap="round" />
          <circle cx={sx} cy={sy + len1 + len2 + 4} r="9" fill="#f2c79b" />
        </g>
      </g>
    );
  };

  return (
    <div className="avatar-wrap" aria-label={label}>
      <svg viewBox="0 0 200 230" className="avatar-svg" role="img">
        {/* body */}
        <path d="M70 230 L74 118 Q100 104 126 118 L130 230 Z" fill="#1d4ed8" />
        {/* arms behind head */}
        {arm("l", lArm, lFore)}
        {arm("r", rArm, rFore)}
        {/* head */}
        <g style={{ transform: `rotate(${head}deg)`, transformOrigin: "100px 82px", transition: "transform .55s ease" }}>
          <circle cx="100" cy="58" r="30" fill="#f2c79b" />
          <path d="M70 52 Q72 24 100 24 Q128 24 130 52 Q114 38 100 40 Q84 38 70 52Z" fill="#263238" />
          <circle cx="89" cy="58" r="3.2" fill="#263238" />
          <circle cx="111" cy="58" r="3.2" fill="#263238" />
          <path d="M90 72 Q100 79 110 72" stroke="#263238" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      </svg>
      <div className="gloss-row" dir="ltr">
        {gloss.map((g, i) => (
          <span key={i} className={i === step || (phrase && step >= 0) ? "gloss active" : "gloss"}>
            {g}
          </span>
        ))}
      </div>
    </div>
  );
}
