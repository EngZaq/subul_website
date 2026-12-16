/**
 * Subul motion kit. React components that draw Subul's plant and path motifs and animate them
 * with the CSS in subul-motion.css (no runtime dependency, CSP-safe: no inline <style>, no eval).
 * Colours come only from the DESIGN.md tokens (--growth, --gold, --sky, --line, --muted, --ink, --paper).
 * Every SVG is decorative (aria-hidden); the screen around it carries the words.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'

const cx = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(' ')

/** Replays an animation each time `trigger` changes (0 = rest, no animation). */
function usePlay(trigger: number) {
  return { key: trigger, playing: trigger > 0 }
}

/* 1. Watering ------------------------------------------------------------------------------ */
/** A drop falls, the soil ripples, the sprout drinks. Bump `trigger` each time a habit is logged. */
export function Watering({ trigger, size = 64, className }: { trigger: number; size?: number; className?: string }) {
  const { key, playing } = usePlay(trigger)
  return (
    <svg key={key} viewBox="0 0 64 64" width={size} height={size} aria-hidden
      className={cx('sm-svg sm-water', playing && 'is-play', className)}>
      <path className="sm-water-drop" d="M32 2c3 5 5 8 5 11a5 5 0 0 1-10 0c0-3 2-6 5-11Z" />
      <g className="sm-water-plant">
        <path className="sm-stem" d="M32 53c0-6-1-11 0-17" />
        <path className="sm-leaf" d="M32 45c-6 0-10-4-10-9 6 0 10 4 10 9Z" />
        <path className="sm-leaf" d="M32 40c6 0 10-4 10-9-6 0-10 4-10 9Z" />
      </g>
      <path className="sm-soil" d="M16 53q16-6 32 0v3q-16 5-32 0Z" />
      <ellipse className="sm-water-ripple" cx="32" cy="53" rx="15" ry="3.5" />
    </svg>
  )
}

/* 2. Prayer check ---------------------------------------------------------------------------- */
/** The ring closes, the fill pops and three small leaves burst — only when it turns on by a tap,
 *  never on first render (a day reopened later shows the finished state, quietly). */
export function PrayerCheck({ checked, size = 44, className }: { checked: boolean; size?: number; className?: string }) {
  const prev = useRef(checked)
  const [burst, setBurst] = useState(0)
  useEffect(() => {
    if (checked && !prev.current) setBurst((b) => b + 1)
    prev.current = checked
  }, [checked])
  return (
    <svg key={burst} viewBox="0 0 44 44" width={size} height={size} aria-hidden
      className={cx('sm-svg sm-check', checked && 'is-on', checked && burst > 0 && 'is-play', className)}>
      <circle className="sm-check-ring" cx="22" cy="22" r="19" pathLength={1} />
      <circle className="sm-check-fill" cx="22" cy="22" r="19" />
      <path className="sm-check-mark" d="M14.5 22.5l5 5 10-11" pathLength={1} />
      <ellipse className="sm-burst sm-b1" cx="22" cy="22" rx="2" ry="3.6" />
      <ellipse className="sm-burst sm-b2" cx="22" cy="22" rx="2" ry="3.6" />
      <ellipse className="sm-burst sm-b3" cx="22" cy="22" rx="2" ry="3.6" />
    </svg>
  )
}

/* 3. Day kept -------------------------------------------------------------------------------- */
/** The «يومك محفوظ» moment: a soft halo, the gold fruit, leaves drifting up. Bump `trigger` when
 *  the day is completed; at rest it shows the fruiting plant. */
export function DayKept({ trigger, size = 120, className }: { trigger: number; size?: number; className?: string }) {
  const { key, playing } = usePlay(trigger)
  return (
    <svg key={key} viewBox="0 0 120 120" width={size} height={size} aria-hidden
      className={cx('sm-svg sm-kept', playing && 'is-play', className)}>
      <circle className="sm-kept-halo" cx="60" cy="46" r="26" />
      <g className="sm-kept-plant">
        <path className="sm-stem" d="M60 104c0-16-1-30 0-50" />
        <path className="sm-leaf" d="M60 88c-14-1-22-10-21-21 13 0 21 9 21 21Z" />
        <path className="sm-leaf" d="M60 74c14-1 22-10 21-21-13 0-21 9-21 21Z" />
        <path className="sm-leaf" d="M60 62c-9-1-14-7-13-14 9 0 13 6 13 14Z" />
        <circle className="sm-kept-fruit" cx="60" cy="46" r="7" />
      </g>
      <path className="sm-soil" d="M34 104q26-9 52 0v4q-26 8-52 0Z" />
      <path className="sm-kept-petal sm-p1" d="M58 70c-4 0-6-3-6-6 4 0 6 3 6 6Z" />
      <path className="sm-kept-petal sm-p2" d="M62 66c4 0 6-3 6-6-4 0-6 3-6 6Z" />
      <path className="sm-kept-petal sm-p3" d="M58 58c-3 0-5-2-5-5 3 0 5 2 5 5Z" />
      <path className="sm-kept-petal sm-p4" d="M62 56c3 0 5-2 5-5-3 0-5 2-5 5Z" />
    </svg>
  )
}

/* 4. Week path ------------------------------------------------------------------------------- */
export type WeekDay = 'kept' | 'hard' | 'empty' | 'future'

/** Seven days on a winding road, read right to left. The road draws in and the days light up one
 *  by one; today breathes. `labels` are optional short day names. */
export function WeekPath({ days, today, labels, play = true, className }: {
  days: WeekDay[]; today: number; labels?: string[]; play?: boolean; className?: string
}) {
  const W = 320, H = labels ? 76 : 60
  const pts = days.map((_, i) => ({ x: W - 22 - i * ((W - 44) / 6), y: 28 + Math.sin(i * 1.05) * 11 }))
  const d = pts.reduce((acc, p, i) => {
    if (i === 0) return `M${p.x} ${p.y}`
    const a = pts[i - 1]!, mx = (a.x + p.x) / 2
    return `${acc} C${mx} ${a.y} ${mx} ${p.y} ${p.x} ${p.y}`
  }, '')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" aria-hidden className={cx('sm-svg sm-week', play && 'is-play', className)}>
      <path className="sm-week-road" d={d} pathLength={1} />
      {pts.map((p, i) => (
        <g key={i}>
          {i === today && <circle className="sm-week-today" cx={p.x} cy={p.y} r="9" />}
          <circle className={cx('sm-week-node', `is-${days[i]}`, `sm-d${i}`)} cx={p.x} cy={p.y} r={days[i] === 'future' ? 6 : 9} />
          {days[i] === 'hard' && <circle className={cx('sm-week-dot', `sm-d${i}`)} cx={p.x} cy={p.y} r="3.5" />}
          {labels?.[i] && <text className={cx('sm-week-label', i === today && 'is-today')} x={p.x} y={H - 4}>{labels[i]}</text>}
        </g>
      ))}
    </svg>
  )
}

/* 5. Seed loader ----------------------------------------------------------------------------- */
/** Loading state: a seed breathes and a shoot tries the air. */
export function SeedLoader({ label = 'لحظة…', size = 48, className }: { label?: string; size?: number; className?: string }) {
  return (
    <span role="status" className={cx('sm-loader', className)}>
      <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden className="sm-svg">
        <path className="sm-loader-shoot" d="M24 33c0-4 0-8 1-12" pathLength={1} />
        <path className="sm-loader-leaf" d="M25 23c4 0 7-2 7-6-4 0-7 2-7 6Z" />
        <ellipse className="sm-loader-seed" cx="24" cy="34" rx="5.5" ry="3.6" />
        <path className="sm-soil" d="M8 37q16-5 32 0v2q-16 4-32 0Z" />
      </svg>
      <span className="sm-sr">{label}</span>
    </span>
  )
}

/* 6. Ward done ------------------------------------------------------------------------------- */
/** After «أتممت الورد»: Subul's path draws from right to left, a sprout rises and bears fruit,
 *  then `children` (e.g. «إنت واحد من 4,215 أتمّوا هالورد») fades in. */
export function WardDone({ children, play = true, className }: { children: ReactNode; play?: boolean; className?: string }) {
  return (
    <figure className={cx('sm-ward', play && 'is-play', className)}>
      <svg viewBox="0 0 220 124" width="220" height="124" aria-hidden className="sm-svg">
        <circle className="sm-ward-start" cx="206" cy="92" r="5" />
        <path className="sm-ward-road" d="M206 92c-26-26-44 12-72-4s-44-30-70-6" pathLength={1} />
        <path className="sm-ward-stem" d="M64 82c0-14-1-26 0-40" pathLength={1} />
        <path className="sm-ward-leaf" d="M64 64c-11 0-17-7-17-15 10 0 17 7 17 15Z" />
        <path className="sm-ward-leaf" d="M64 56c11 0 17-7 17-15-10 0-17 7-17 15Z" />
        <circle className="sm-ward-fruit" cx="64" cy="36" r="6.5" />
      </svg>
      <figcaption className="sm-ward-text">{children}</figcaption>
    </figure>
  )
}
