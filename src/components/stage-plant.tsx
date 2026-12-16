import { motion, useReducedMotion } from 'motion/react'
import type { Stage } from '@/lib/journey'
import { cn } from '@/lib/utils'

/**
 * A habit's plant at its stage, drawn from the welcome page's plant (src/features/welcome/plant.tsx):
 * the same soil mound, seed, leaves and fruit, so the garden, Today and the welcome page are one family.
 * seed → sprout → sapling → tree → fruiting (gold fruit only in Ramadan). Never wilts.
 */
const EASE = [0.2, 0.8, 0.2, 1] as const
const LEAVES = [
  { d: 'M80 134 C62 132 52 118 55 104 C72 105 82 120 80 134Z', origin: '80px 134px' },
  { d: 'M80 112 C98 110 108 96 105 82 C88 84 79 98 80 112Z', origin: '80px 112px' },
  { d: 'M80 90 C66 88 59 77 61 66 C74 68 81 78 80 90Z', origin: '80px 90px' },
] as const
const SPROUT = [
  { d: 'M80 134 C80 124 88 119 96 119 C96 128 89 134 80 134Z', origin: '80px 134px' },
  { d: 'M80 140 C80 131 73 127 66 127 C66 135 72 140 80 140Z', origin: '80px 140px' },
] as const
const FRUITS = [
  { cx: 80, cy: 52, r: 9 },
  { cx: 103, cy: 78, r: 6 },
  { cx: 58, cy: 100, r: 6 },
] as const
const STEM_TOP: Record<Stage, number | null> = { seed: null, sprout: 124, sapling: 96, tree: 58, fruiting: 58 }
// Top of the drawing for each stage, so a bed can crop to its tallest plant and keep one baseline.
const VIEW_TOP: Record<Stage, number> = { seed: 120, sprout: 110, sapling: 74, tree: 36, fruiting: 36 }

/** `tallest`: the tallest stage drawn beside this one (defaults to this one), so plants in a row share a scale. */
export function StagePlant({ stage, tallest = stage, className }: { stage: Stage; tallest?: Stage; className?: string }) {
  const reduce = useReducedMotion()
  const leaves = stage === 'sprout' ? SPROUT : stage === 'sapling' ? LEAVES.slice(0, 2) : stage === 'seed' ? [] : LEAVES
  const top = STEM_TOP[stage]
  const grow = (origin: string, delay = 0) => ({
    initial: reduce ? false : ({ scale: 0, opacity: 0 } as const),
    animate: { scale: 1, opacity: 1 },
    transition: { duration: 0.25, ease: EASE, delay },
    style: { transformOrigin: origin, transformBox: 'view-box' as const },
  })
  return (
    <svg viewBox={`16 ${VIEW_TOP[tallest]} 128 ${182 - VIEW_TOP[tallest]}`} aria-hidden fill="none" className={cn('h-auto w-full', className)}>
      {top !== null && <path d={`M80 160 V ${top}`} stroke="var(--growth)" strokeWidth="3.5" strokeLinecap="round" />}
      {leaves.map((leaf, i) => (
        <motion.path key={leaf.d} d={leaf.d} fill="var(--growth)" opacity={i === leaves.length - 1 ? 1 : 0.8} {...grow(leaf.origin, i * 0.06)} />
      ))}
      {stage === 'fruiting' && FRUITS.map((f, i) => (
        <motion.circle key={f.cx} cx={f.cx} cy={f.cy} r={f.r} fill="var(--gold)" {...grow(`${f.cx}px ${f.cy}px`, 0.2 + i * 0.06)} />
      ))}
      <path d="M22 164 Q80 140 138 164 Q80 184 22 164Z" fill="var(--line)" />
      {/* The seed rests in the soil, most of it showing. */}
      {stage === 'seed' && (
        <g transform="translate(0 -9)">
          <path d="M80 141 C89 143 92 153 80 160 C68 153 71 143 80 141Z" fill="var(--muted)" />
          <path d="M80 144 C78 149 78 154 80 158" stroke="var(--line)" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      )}
    </svg>
  )
}
