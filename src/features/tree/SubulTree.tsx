import { createContext, createElement, Fragment, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject, type SVGAttributes } from 'react'
import { AnimatePresence, motion, useReducedMotion, type MotionProps } from 'motion/react'
import { SeedLoader } from '@/components/motion'
import { Button } from '@/components/ui/button'
import { getLocalPreviewDate } from '@/lib/preview-date'
import { getSubulTree, myTreeContributionLast7Days, type TreeSnapshot } from '@/lib/data'
import { monthOf } from '@/lib/journey'
import { play } from '@/lib/sound'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'

const SEEN_STAGE_KEY = 'subul:tree:seen'
const TREE_STAGE_NAMES: Record<number, string> = {
  1: 'بذرة',
  2: 'ورقتين',
  3: 'شتلة',
  4: 'ساق',
  5: 'أول غصن',
  6: 'أغصان',
  7: 'أول زهرة',
  8: 'زهر',
  9: 'أول ثمرة',
  10: 'ثمر',
  11: 'شجرة بظل',
  12: 'فوانيس رمضان',
}

const TREE_URLS = import.meta.glob<string>('/src/assets/tree/stage-*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
})

const svgCache = new Map<number, Promise<SVGSVGElement>>()
const NEW_GROUPS_BY_STAGE: Record<number, string[]> = {
  2: ['leaves'],
  3: ['leaves'],
  4: ['leaves'],
  5: ['leaves'],
  6: ['leaves'],
  7: ['flowers'],
  8: ['flowers'],
  9: ['fruits'],
  10: ['fruits'],
  11: ['leaves'],
  12: ['lanterns'],
}

interface StageCelebration {
  from: number
  to: number
  name: string
  contributedRecently: boolean
}

interface DropFlight {
  id: number
  fromX: number
  fromY: number
  toX: number
  toY: number
  fallback: boolean
}

interface TreeContextValue {
  tree: TreeSnapshot | null
  error: boolean
  contributedRecently: boolean
  treeTargetRef: RefObject<HTMLDivElement | null>
  dropCycle: number
  dropFrom: (source: HTMLElement | null, soundAlreadyPlayed?: boolean) => void
  refreshTree: () => Promise<void>
}

const TreeContext = createContext<TreeContextValue | null>(null)

function projectForPreview(snapshot: TreeSnapshot): TreeSnapshot {
  const previewDate = getLocalPreviewDate()
  if (!previewDate) return snapshot
  const inRamadan = monthOf(previewDate) === 'ramadan'

  if (inRamadan && snapshot.stage === 11 && snapshot.progress === 1) {
    return { ...snapshot, stage: 12, nameAr: TREE_STAGE_NAMES[12]!, near: false }
  }
  if (!inRamadan && snapshot.stage === 12) {
    return { ...snapshot, stage: 11, nameAr: TREE_STAGE_NAMES[11]!, progress: 1, near: true }
  }
  return snapshot
}

function readSeenStage(): number | null {
  const value = Number(localStorage.getItem(SEEN_STAGE_KEY))
  return Number.isInteger(value) && value >= 1 && value <= 12 ? value : null
}

function persistSeenStage(stage: number) {
  localStorage.setItem(SEEN_STAGE_KEY, String(stage))
}

export function SubulTreeProvider({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion()
  const reducedMotion = reduce !== false
  const [tree, setTree] = useState<TreeSnapshot | null>(null)
  const [error, setError] = useState(false)
  const [contributedRecently, setContributedRecently] = useState(false)
  const [celebration, setCelebration] = useState<StageCelebration | null>(null)
  const [dropFlights, setDropFlights] = useState<DropFlight[]>([])
  const [dropToast, setDropToast] = useState(false)
  const [dropCycle, setDropCycle] = useState(0)
  const treeTargetRef = useRef<HTMLDivElement>(null)
  const treeRef = useRef(tree)
  const requestId = useRef(0)
  const seenStage = useRef<number | null>(null)
  const seenStageLoaded = useRef(false)
  const nextDropId = useRef(0)
  const toastTimer = useRef<number | null>(null)

  useEffect(() => {
    treeRef.current = tree
  }, [tree])

  const refreshTree = useCallback(async () => {
    const request = ++requestId.current
    try {
      const [snapshot, recent] = await Promise.all([
        getSubulTree(),
        myTreeContributionLast7Days(),
      ])
      if (request !== requestId.current) return
      const visibleTree = projectForPreview(snapshot)
      setTree(visibleTree)
      setContributedRecently(recent)
      setError(false)

      try {
        if (!seenStageLoaded.current) {
          seenStage.current = readSeenStage()
          seenStageLoaded.current = true
        }
        const previous = seenStage.current
        if (previous === null) {
          seenStage.current = visibleTree.stage
          persistSeenStage(visibleTree.stage)
        } else if (visibleTree.stage > previous) {
          seenStage.current = visibleTree.stage
          persistSeenStage(visibleTree.stage)
          setCelebration({
            from: previous,
            to: visibleTree.stage,
            name: visibleTree.nameAr,
            contributedRecently: recent,
          })
          void play('birds')
          void play('mashallah')
        }
      } catch (reason) {
        console.error('Could not read or save the tree stage on this device.', reason)
        seenStageLoaded.current = true
        seenStage.current = visibleTree.stage
      }
    } catch (reason) {
      if (request !== requestId.current) return
      console.error('Could not load the Subul tree.', reason)
      setError(true)
    }
  }, [])

  useEffect(() => {
    const initialRequest = window.setTimeout(() => void refreshTree(), 0)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      window.setTimeout(() => void refreshTree(), 0)
    })
    const onOnline = () => void refreshTree()
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refreshTree()
    }
    window.addEventListener('online', onOnline)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearTimeout(initialRequest)
      subscription.unsubscribe()
      window.removeEventListener('online', onOnline)
      document.removeEventListener('visibilitychange', onVisible)
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
    }
  }, [refreshTree])

  const dropFrom = useCallback((source: HTMLElement | null, soundAlreadyPlayed = false) => {
    const bounds = source?.getBoundingClientRect()
    const originX = bounds ? bounds.left + bounds.width / 2 : window.innerWidth / 2
    const originY = bounds ? bounds.top + bounds.height / 2 : window.innerHeight / 2
    const targetBounds = treeTargetRef.current?.getBoundingClientRect()
    const fallback = !targetBounds
    const targetX = targetBounds
      ? targetBounds.left + targetBounds.width / 2
      : window.innerWidth / 2
    const fallbackTop = 16
    const currentTree = treeRef.current
    const targetY = targetBounds
      ? targetBounds.top + targetBounds.height * (currentTree && currentTree.stage >= 7 ? 0.46 : currentTree && currentTree.stage <= 4 ? 0.72 : 0.58)
      : fallbackTop + 43

    nextDropId.current += 1
    setDropFlights((current) => [...current, {
      id: nextDropId.current,
      fromX: originX,
      fromY: originY,
      toX: targetX,
      toY: targetY,
      fallback,
    }])
    if (!soundAlreadyPlayed) void play('drop')
  }, [])

  const onDropComplete = useCallback((id: number) => {
    setDropFlights((current) => current.filter((flight) => flight.id !== id))
    setDropCycle((cycle) => cycle + 1)
    setDropToast(true)
    void refreshTree()
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setDropToast(false), 1800)
  }, [refreshTree])

  const value = useMemo<TreeContextValue>(() => ({
    tree,
    error,
    contributedRecently,
    treeTargetRef,
    dropCycle,
    dropFrom,
    refreshTree,
  }), [tree, error, contributedRecently, dropCycle, dropFrom, refreshTree])

  return (
    <TreeContext.Provider value={value}>
      {children}
      <AnimatePresence>
        {dropFlights.map((flight) => (
          <Fragment key={flight.id}>
            {flight.fallback && (
              <div
                dir="ltr"
                className="pointer-events-none fixed z-[80] size-[4.5rem]"
                style={{ insetInlineStart: flight.toX - 36, top: 16 }}
                aria-hidden="true"
              >
                <TreeArtwork stage={tree?.stage ?? 1} />
                <ProgressRing progress={tree?.progress ?? 0} />
              </div>
            )}
            <div dir="ltr" className="pointer-events-none fixed inset-0 z-[90]">
              <motion.svg
                className="absolute start-0 top-0 size-7"
                viewBox="0 0 24 32"
                aria-hidden="true"
                initial={{ x: flight.fromX - 14, y: flight.fromY - 18, opacity: 0 }}
                animate={reducedMotion
                  ? { x: flight.fromX - 14, y: flight.fromY - 18, opacity: [0, 1, 0] }
                  : { x: flight.toX - 14, y: flight.toY - 18, opacity: [0, 1, 1, 0] }}
                transition={{ duration: reducedMotion ? 0.3 : 0.9, ease: 'easeInOut' }}
                onAnimationComplete={() => onDropComplete(flight.id)}
              >
                <path d="M12 1C9 7 3 13 3 20a9 9 0 0 0 18 0c0-7-6-13-9-19Z" fill="var(--sky-strong)" />
              </motion.svg>
            </div>
          </Fragment>
        ))}
      </AnimatePresence>
      <AnimatePresence>
        {dropToast && (
          <motion.p
            role="status"
            className="fixed inset-x-0 top-4 z-[100] mx-auto w-fit rounded-pill border border-line bg-surface px-4 py-2 text-sm text-text shadow-lg"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            قطرتك وصلت 💧
          </motion.p>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {celebration && (
          <StageUpOverlay celebration={celebration} onClose={() => setCelebration(null)} />
        )}
      </AnimatePresence>
    </TreeContext.Provider>
  )
}

export function useSubulTree(): TreeContextValue {
  const context = useContext(TreeContext)
  if (!context) throw new Error('useSubulTree must be used within SubulTreeProvider')
  return context
}

export function SubulTree({ compact = false, hero = false, className }: { compact?: boolean; hero?: boolean; className?: string }) {
  const { tree, error, treeTargetRef, dropCycle } = useSubulTree()
  const reduce = useReducedMotion()
  const cardClass = hero
    ? 'flex flex-col items-center gap-3 rounded-card border border-line bg-surface p-4 text-center'
    : 'flex min-h-[120px] items-center gap-3 rounded-card border border-line bg-surface p-3'
  const artworkClass = hero
    ? 'h-[240px] w-[200px]'
    : compact
      ? 'h-[120px] w-[100px]'
      : 'aspect-[5/6] w-24'

  if (!tree) {
    return (
      <section className={cn(cardClass, className)} aria-labelledby="subul-tree-title">
        <h2 id="subul-tree-title" className={hero ? 'font-display text-title text-ink' : 'sr-only'}>شجرة سُبُل</h2>
        <div data-tree-artwork className={cn('relative shrink-0', artworkClass)}>
          {error ? (
            <p role="alert" className="absolute inset-0 flex items-center justify-center text-sm text-muted">الشجرة مش متاحة هسا. جرّب كمان شوي.</p>
          ) : (
            <SeedLoader label="عم نحمّل الشجرة" className="absolute inset-0 justify-center" />
          )}
        </div>
        {hero && (
          <p className="max-w-sm text-sm text-muted">كل يوم بيحافظ عليه حدا فينا بيسقيها. لما تكبر، بتكبر فينا كلنا.</p>
        )}
      </section>
    )
  }

  const nextName = TREE_STAGE_NAMES[tree.stage + 1]
  return (
    <section className={cn(cardClass, className)} aria-labelledby="subul-tree-title">
      {hero && <h2 id="subul-tree-title" className="font-display text-title text-ink">شجرة سُبُل</h2>}
      {hero && tree.near && nextName && (
        <p className="text-sm text-growth">الشجرة قرّبت تطلع {nextName}…</p>
      )}
      <div
        ref={treeTargetRef}
        data-tree-artwork
        className={cn('relative shrink-0', artworkClass)}
        aria-hidden="true"
      >
        <motion.div
          key={dropCycle}
          className="absolute inset-0"
          initial={dropCycle > 0 ? { filter: 'brightness(1)' } : false}
          animate={dropCycle > 0
            ? reduce
              ? { opacity: [0.75, 1] }
              : { filter: ['brightness(1)', 'brightness(1.25)', 'brightness(1)'] }
            : undefined}
          transition={{ duration: reduce ? 0.25 : 0.9 }}
        >
          <TreeArtwork stage={tree.stage} />
        </motion.div>
        <ProgressRing progress={tree.progress} />
      </div>
      {hero ? (
        <p className="max-w-sm text-sm text-muted">كل يوم بيحافظ عليه حدا فينا بيسقيها. لما تكبر، بتكبر فينا كلنا.</p>
      ) : (
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id="subul-tree-title" className="font-display text-base text-ink">شجرة سُبُل</h2>
          {tree.near && nextName && (
            <p className="text-sm text-growth">الشجرة قرّبت تطلع {nextName}…</p>
          )}
        </div>
      )}
    </section>
  )
}

function ProgressRing({ progress }: { progress: number }) {
  const circumference = 2 * Math.PI * 190
  const reduce = useReducedMotion()
  return (
    <motion.svg
      className="pointer-events-none absolute inset-0 size-full"
      viewBox="0 0 400 480"
      aria-hidden="true"
      initial={false}
    >
      <circle cx="200" cy="220" r="190" fill="none" stroke="var(--line)" strokeWidth="3" />
      <motion.circle
        cx="200"
        cy="220"
        r="190"
        fill="none"
        stroke="var(--growth)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={circumference}
        initial={false}
        animate={{ strokeDashoffset: circumference * (1 - progress) }}
        transition={{ duration: reduce ? 0.25 : 0.9, ease: 'easeInOut' }}
        transform="rotate(-90 200 220)"
      />
    </motion.svg>
  )
}

function StageUpOverlay({
  celebration,
  onClose,
}: {
  celebration: StageCelebration
  onClose: () => void
}) {
  const reduce = useReducedMotion()
  const reducedMotion = reduce !== false
  const groups = useMemo(() => {
    const names = new Set<string>()
    for (let stage = celebration.from + 1; stage <= celebration.to; stage += 1) {
      for (const name of NEW_GROUPS_BY_STAGE[stage] ?? []) names.add(name)
    }
    return names
  }, [celebration.from, celebration.to])
  const duration = reducedMotion ? 0.3 : 2.4

  return (
    <motion.div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-ink/90 p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tree-stage-title"
    >
      <motion.section
        className="flex w-full max-w-md flex-col items-center gap-4 rounded-card bg-paper p-5 text-center shadow-xl"
        initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration }}
      >
        <div className="relative aspect-[5/6] w-56 max-w-full">
          <motion.div
            className="absolute inset-0"
            initial={{ opacity: 1, scale: 1 }}
            animate={{ opacity: 0, scale: reducedMotion ? 1 : 0.94 }}
            transition={{ duration }}
          >
            <TreeArtwork stage={celebration.from} />
          </motion.div>
          <motion.div
            className="absolute inset-0"
            initial={{ opacity: 0, scale: reducedMotion ? 1 : 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration }}
          >
            <TreeArtwork stage={celebration.to} animatedGroups={groups} reducedMotion={reducedMotion} />
          </motion.div>
        </div>
        <p className="text-sm text-muted">
          {TREE_STAGE_NAMES[celebration.from]} ← {TREE_STAGE_NAMES[celebration.to]}
        </p>
        <div>
          <h2 id="tree-stage-title" className="font-display text-heading text-ink">
            الشجرة كبرت! صارت {celebration.name}
          </h2>
          {celebration.contributedRecently && (
            <p className="mt-2 text-base text-text">وإنت كنت من اللي سقوها 💧</p>
          )}
        </div>
        <Button type="button" size="lg" autoFocus onClick={onClose}>يا سلام</Button>
      </motion.section>
    </motion.div>
  )
}

function TreeArtwork({
  stage,
  animatedGroups = new Set<string>(),
  reducedMotion = false,
}: {
  stage: number
  animatedGroups?: ReadonlySet<string>
  reducedMotion?: boolean
}) {
  const [loadedSvg, setLoadedSvg] = useState<{ stage: number; svg: SVGSVGElement } | null>(null)
  const [errorStage, setErrorStage] = useState<number | null>(null)

  useEffect(() => {
    let active = true
    loadSvg(stage).then(
      (root) => {
        if (active) setLoadedSvg({ stage, svg: root })
      },
      (reason: unknown) => {
        if (active) {
          console.error('Could not load a Subul tree illustration.', reason)
          setErrorStage(stage)
        }
      },
    )
    return () => {
      active = false
    }
  }, [stage])

  if (loadedSvg?.stage !== stage) {
    return errorStage === stage
      ? <span role="img" aria-label="الشجرة مش متاحة" className="flex h-full items-center justify-center text-xs text-muted">—</span>
      : <SeedLoader label="عم نحمّل رسم الشجرة" className="absolute inset-0 justify-center" size={32} />
  }

  return renderSvg(loadedSvg.svg, animatedGroups, reducedMotion)
}

function loadSvg(stage: number): Promise<SVGSVGElement> {
  const cached = svgCache.get(stage)
  if (cached) return cached
  const path = `/src/assets/tree/stage-${String(stage).padStart(2, '0')}.svg`
  const url = TREE_URLS[path]
  if (!url) return Promise.reject(new Error(`Missing Subul tree illustration for stage ${stage}`))

  const pending = fetch(url).then(async (response) => {
    if (!response.ok) throw new Error(`Tree illustration request failed: ${response.status}`)
    const source = await response.text()
    const document = new DOMParser().parseFromString(source, 'image/svg+xml')
    const root = document.querySelector('svg')
    if (document.querySelector('parsererror') || !root || root.namespaceURI !== 'http://www.w3.org/2000/svg') {
      throw new Error(`Tree illustration for stage ${stage} is invalid SVG`)
    }
    return root as SVGSVGElement
  }).catch((reason: unknown) => {
    svgCache.delete(stage)
    throw reason
  })
  svgCache.set(stage, pending)
  return pending
}

function renderSvg(root: SVGSVGElement, animatedGroups: ReadonlySet<string>, reducedMotion: boolean): ReactNode {
  return renderSvgNode(root, 'root', animatedGroups, reducedMotion)
}

function renderSvgNode(node: Node, key: string, animatedGroups: ReadonlySet<string>, reducedMotion: boolean): ReactNode {
  if (node.nodeType === 3) return node.textContent
  if (node.nodeType !== 1) return null
  const element = node as Element
  if (element.localName === 'metadata') return null

  const props: Record<string, string> = {}
  for (const attribute of Array.from(element.attributes)) {
    if (attribute.name.startsWith('xmlns:')) continue
    props[attribute.name === 'class' ? 'className' : attribute.name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase())] = attribute.value
  }
  props.key = key
  if (element.localName === 'svg') {
    props.className = 'h-full w-full'
    props['aria-hidden'] = 'true'
    props.focusable = 'false'
  }
  const children = Array.from(element.childNodes).map((child, index) => renderSvgNode(child, `${key}-${index}`, animatedGroups, reducedMotion))

  if (element.localName === 'g' && animatedGroups.has(element.id)) {
    const motionProps: Omit<SVGAttributes<SVGGElement>, keyof MotionProps> & MotionProps = {
      ...(props as Omit<SVGAttributes<SVGGElement>, keyof MotionProps>),
      initial: reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.85 },
      animate: reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 },
      transition: { duration: 2.4, ease: 'easeOut' },
      style: { transformBox: 'fill-box', transformOrigin: 'center' },
    }
    return createElement(motion.g, motionProps, ...children)
  }
  return createElement(element.localName, props as SVGAttributes<SVGElement>, ...children)
}
