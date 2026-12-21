import { Paintbrush } from "lucide-react"

// Drop colors: gold, teal and cream from the site's palette
const DROPS = ["#E0A247", "#6FC2B9", "#F3E9DC"]

// Loading state for a button: a brush stroke paints across it while a
// brush wiggles and three drops of paint fall and splash.
// Animations live in globals.css (paint-*) and stop with reduced motion.
export function PaintLoader({ label }: { label: string }) {
  return (
    <>
      {/* Brush stroke over the whole button */}
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 300 40"
        preserveAspectRatio="none"
      >
        <path
          className="paint-stroke"
          d="M -10 27 C 40 9, 75 35, 115 21 S 185 7, 225 22 S 280 31, 310 15"
          pathLength={1}
          fill="none"
          stroke="rgba(255,255,255,0.2)"
          strokeWidth={16}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <span className="relative flex items-center justify-center gap-2.5">
        <Paintbrush className="paint-brush h-4 w-4" aria-hidden />
        <span>{label}</span>
        <span className="flex items-end gap-1 h-3" aria-hidden>
          {DROPS.map((color, i) => (
            <span
              key={color}
              className="paint-drop block h-2 w-2 rounded-full"
              style={{ backgroundColor: color, animationDelay: `${i * 0.18}s` }}
            />
          ))}
        </span>
      </span>
    </>
  )
}
