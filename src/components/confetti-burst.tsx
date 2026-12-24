import type { CSSProperties } from "react";

const COLORS = ["#ffffff", "#f58aa2", "#4ade95", "#ffd166"];
const PIECES = 28;

/** Where each piece flies: a fan opening upwards, narrow enough to stay on a 320px screen. */
const pieces = Array.from({ length: PIECES }, (_, index) => {
  const angle = Math.PI * (index / (PIECES - 1));
  const distance = 85 + ((index * 37) % 45);
  return {
    backgroundColor: COLORS[index % COLORS.length],
    animationDelay: `${(index * 29) % 120}ms`,
    "--x": `${Math.round(Math.cos(angle) * distance)}px`,
    "--y": `${Math.round(-Math.sin(angle) * distance - 20)}px`,
    "--turn": `${((index * 97) % 540) - 270}deg`,
  } as CSSProperties;
});

/** Plays once when mounted; fills its positioned parent and ignores taps. */
export function ConfettiBurst() {
  return (
    <div
      className="pointer-events-none absolute inset-0 grid place-items-center"
      aria-hidden="true"
    >
      {pieces.map((style, index) => (
        <span
          key={index}
          style={style}
          className="col-start-1 row-start-1 h-3 w-1.5 animate-confetti rounded-xs opacity-0"
        />
      ))}
    </div>
  );
}
