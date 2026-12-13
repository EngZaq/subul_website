import { motion, motionValue, useReducedMotion, useScroll, useTransform, type MotionValue } from 'motion/react'

/**
 * The welcome page's one plant: a seed half-buried in soil that grows a stem, then leaves, then fruit
 * as the page is read (DESIGN.md "The garden": flat, two-tone, never wilts). Driven by the page's scroll
 * progress; with reduced motion it is simply the full fruiting plant, still.
 * Motion writes transforms through the CSSOM, which the CSP allows (no inline style attributes in HTML).
 */
// A progress value fixed at 1, for the still (reduced-motion) plant. Hooks still run in the same order.
const FULL = motionValue(1)

const LEAVES = [
  { d: 'M80 134 C62 132 52 118 55 104 C72 105 82 120 80 134Z', origin: '80px 134px', at: [0.22, 0.34], opacity: 1 },
  { d: 'M80 112 C98 110 108 96 105 82 C88 84 79 98 80 112Z', origin: '80px 112px', at: [0.32, 0.44], opacity: 0.85 },
  { d: 'M80 90 C66 88 59 77 61 66 C74 68 81 78 80 90Z', origin: '80px 90px', at: [0.42, 0.54], opacity: 0.7 },
] as const
const FRUITS = [
  { cx: 80, cy: 52, r: 9, at: [0.6, 0.72] },
  { cx: 103, cy: 78, r: 6, at: [0.66, 0.78] },
  { cx: 58, cy: 100, r: 6, at: [0.72, 0.84] },
] as const

function useStage(progress: MotionValue<number>, [from, to]: readonly [number, number]) {
  return useTransform(progress, [from, to], [0, 1], { clamp: true })
}

function Leaf({ leaf, progress }: { leaf: (typeof LEAVES)[number]; progress: MotionValue<number> | null }) {
  const scale = useStage(progress ?? FULL, leaf.at)
  return (
    <motion.path
      d={leaf.d}
      fill="var(--growth)"
      opacity={leaf.opacity}
      style={progress ? { scale, transformOrigin: leaf.origin, transformBox: 'view-box' } : undefined}
    />
  )
}

function Fruit({ fruit, progress }: { fruit: (typeof FRUITS)[number]; progress: MotionValue<number> | null }) {
  const scale = useStage(progress ?? FULL, fruit.at)
  return (
    <motion.circle
      data-fruit
      cx={fruit.cx}
      cy={fruit.cy}
      r={fruit.r}
      fill="var(--gold)"
      style={progress ? { scale, transformOrigin: `${fruit.cx}px ${fruit.cy}px`, transformBox: 'view-box' } : undefined}
    />
  )
}


export function Plant({ className }: { className?: string }) {
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll()
  const progress = reduce ? null : scrollYProgress
  const stem = useStage(progress ?? FULL, [0.06, 0.5])
  const seed = useTransform(progress ?? FULL, [0.04, 0.16], [1, 0], { clamp: true })

  return (
    <svg
      viewBox="0 0 160 180"
      aria-hidden
      data-plant={reduce ? 'still' : 'growing'}
      className={className}
      fill="none"
    >
      <motion.path
        d="M80 158 L80 58"
        stroke="var(--growth)"
        strokeWidth="3.5"
        strokeLinecap="round"
        style={progress ? { pathLength: stem } : undefined}
      />
      {LEAVES.map((leaf) => (
        <Leaf key={leaf.d} leaf={leaf} progress={progress} />
      ))}
      {FRUITS.map((fruit) => (
        <Fruit key={fruit.cx} fruit={fruit} progress={progress} />
      ))}
      <motion.g style={{ opacity: progress ? seed : 0 }}>
        <path d="M80 146 C89 148 92 158 80 165 C68 158 71 148 80 146Z" fill="var(--gold-strong)" />
        <path d="M80 149 C78 154 78 159 80 163" stroke="var(--gold)" strokeWidth="1.5" strokeLinecap="round" />
      </motion.g>
      {/* Soil: the seed sits half in it. */}
      <path d="M22 164 Q80 140 138 164 Q80 184 22 164Z" fill="var(--line)" />
    </svg>
  )
}
