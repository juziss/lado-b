import { useReducedMotion } from 'framer-motion'
import { useEffect, useMemo, useRef } from 'react'
import { MOCK_ALBUMS, TEXTURES } from '../../mocks/albums'

/**
 * Landing: grade de mini vinis (HANDOFF.md, "Movimento").
 * - o ponteiro acende células num raio de ~2,2 (com ruído), com atraso dist × 40ms;
 * - cada célula apaga depois de 900–1400 ms e volta a ponto (escala 0,14) em 0,9 s (CSS .bloom);
 * - sem ponteiro por 2,5 s, um caminho Lissajous anima sozinho;
 * - prefers-reduced-motion: grade estática.
 * Mexe direto no classList (480 células) para não re-renderizar o React a cada movimento.
 */
export function BloomGrid() {
  const reduceMotion = useReducedMotion()
  const gridRef = useRef<HTMLDivElement>(null)
  const isSmall = typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
  const cols = isSmall ? 10 : 30
  const rows = isSmall ? 14 : 16

  const cells = useMemo(
    () =>
      Array.from({ length: cols * rows }, (_, i) => ({
        texture: TEXTURES[(i * 7) % TEXTURES.length]!,
        cover: MOCK_ALBUMS[(i * 5 + Math.floor(i / cols)) % MOCK_ALBUMS.length]!.cover,
      })),
    [cols, rows],
  )

  useEffect(() => {
    const grid = gridRef.current
    if (!grid || reduceMotion) return

    const els = [...grid.querySelectorAll<HTMLElement>('.bloom')]
    const offTimers = new Map<number, number>()
    const pending = new Set<number>()
    let lastPointer = 0
    let raf = 0

    const light = (cx: number, cy: number) => {
      const r = 2.2
      for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++) {
        for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
          if (x < 0 || y < 0 || x >= cols || y >= rows) continue
          const dist = Math.hypot(x - cx, y - cy)
          if (dist > r + (Math.random() - 0.5) * 0.9) continue
          const i = y * cols + x
          const el = els[i]
          if (!el) continue
          pending.add(
            window.setTimeout(() => {
              el.classList.add('is-on')
              window.clearTimeout(offTimers.get(i))
              offTimers.set(i, window.setTimeout(() => el.classList.remove('is-on'), 900 + Math.random() * 500))
            }, dist * 40),
          )
        }
      }
    }

    const cellFromPointer = (e: PointerEvent) => {
      const rect = grid.getBoundingClientRect()
      return [((e.clientX - rect.left) / rect.width) * cols - 0.5, ((e.clientY - rect.top) / rect.height) * rows - 0.5] as const
    }

    let lastCell = ''
    const onMove = (e: PointerEvent) => {
      lastPointer = performance.now()
      const [x, y] = cellFromPointer(e)
      const key = `${Math.round(x)}:${Math.round(y)}`
      if (key === lastCell) return
      lastCell = key
      light(x, y)
    }

    // Lissajous quando ninguém mexe o ponteiro
    let lastIdleStep = 0
    const idle = (t: number) => {
      if (t - lastPointer > 2500 && t - lastIdleStep > 90) {
        lastIdleStep = t
        const s = t / 1000
        light(
          (cols - 1) / 2 + ((cols - 3) / 2) * Math.sin(0.9 * s + Math.PI / 2),
          (rows - 1) / 2 + ((rows - 3) / 2) * Math.sin(0.6 * s),
        )
      }
      raf = requestAnimationFrame(idle)
    }

    window.addEventListener('pointermove', onMove)
    raf = requestAnimationFrame(idle)
    return () => {
      window.removeEventListener('pointermove', onMove)
      cancelAnimationFrame(raf)
      pending.forEach((id) => window.clearTimeout(id))
      offTimers.forEach((id) => window.clearTimeout(id))
    }
  }, [cols, rows, reduceMotion])

  return (
    <div
      ref={gridRef}
      aria-hidden
      className="grid h-full w-full gap-[2px]"
      style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)` }}
    >
      {cells.map((c, i) => (
        <div key={i} className="bloom-cell">
          {/* com movimento reduzido, alguns discos ficam acesos e parados */}
          <div className={`bloom ${reduceMotion && i % 7 === 0 ? 'is-on' : ''}`}>
            <div className="bloom__disc" style={{ background: `#1a1412 url(${c.texture}) center/cover` }} />
            <div className="bloom__g" />
            <div className="bloom__lbl" style={{ background: `url(${c.cover}) center/cover` }} />
            <div className="bloom__sh" />
          </div>
        </div>
      ))}
    </div>
  )
}
