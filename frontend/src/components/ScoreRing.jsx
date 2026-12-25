/**
 * ScoreRing
 * Animated SVG ring that fills to the given score (0-100).
 */
import { useEffect, useState } from "react";

const SIZE   = 160;
const STROKE = 12;
const R      = (SIZE - STROKE) / 2;
const CIRC   = 2 * Math.PI * R;

const severityColor = {
  excellent:   "#22d3ee",   // sky
  good:        "#34d399",   // green
  needs_work:  "#fbbf24",   // amber
  significant: "#f87171",   // red
};

export default function ScoreRing({ score = 0, severity = "good", label = "" }) {
  const [displayed, setDisplayed] = useState(0);

  useEffect(() => {
    // Animate from 0 to score
    let frame;
    let current = 0;
    const step = () => {
      current += 2;
      if (current >= score) {
        setDisplayed(score);
        return;
      }
      setDisplayed(current);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [score]);

  const color  = severityColor[severity] ?? "#22d3ee";
  const offset = CIRC - (displayed / 100) * CIRC;

  return (
    <div className="flex flex-col items-center gap-3">
      <svg width={SIZE} height={SIZE} className="-rotate-90">
        {/* Track */}
        <circle
          cx={SIZE / 2} cy={SIZE / 2} r={R}
          fill="none"
          stroke="#1e293b"
          strokeWidth={STROKE}
        />
        {/* Progress */}
        <circle
          cx={SIZE / 2} cy={SIZE / 2} r={R}
          fill="none"
          stroke={color}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRC}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.05s linear, stroke 0.4s ease" }}
        />
      </svg>

      {/* Number inside ring — overlay with absolute position */}
      <div
        className="flex flex-col items-center justify-center"
        style={{ marginTop: `-${SIZE + 12}px`, height: SIZE }}
      >
        <span className="text-4xl font-extrabold text-white leading-none" style={{ color }}>
          {displayed}
        </span>
        <span className="text-xs text-slate-400 mt-1">/ 100</span>
      </div>

      {label && (
        <span className="text-sm font-medium" style={{ color }}>
          {label}
        </span>
      )}
    </div>
  );
}
