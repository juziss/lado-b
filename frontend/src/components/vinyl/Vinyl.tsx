import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion'
import { useMemo, type CSSProperties, type PointerEvent } from 'react'

export type VinylMaterial = 'black' | 'translucent' | 'splatter' | 'marble' | 'half' | 'liquid' | 'picture'
export type VinylFormat = '12' | '10' | '7'

interface VinylProps {
  material?: VinylMaterial
  format?: VinylFormat
  /** largura de um 12" em px; os outros formatos encolhem pela escala */
  size?: number
  /** cor principal (translucent, half, liquid) */
  color?: string
  /** segunda cor (half) ou cor do glitter (liquid) */
  color2?: string
  /** imagem do material (splatter, marble, picture) */
  texture?: string
  /** capa do álbum no selo central */
  cover?: string | null
  spinning?: boolean
  /** ângulo da divisão do "half" */
  split?: number
  /** brilho segue o ponteiro */
  interactiveSheen?: boolean
  className?: string
  /** texto alternativo; sem ele o disco é decorativo (aria-hidden) */
  label?: string
}

/** HANDOFF.md: escala, e rotação em graus por milissegundo (33⅓ rpm = 1,8 s/volta; 45 rpm = 1,33 s/volta). */
const FORMAT = {
  '12': { scale: 1, degPerMs: 360 / 1800 },
  '10': { scale: 0.833, degPerMs: 360 / 1800 },
  '7': { scale: 0.583, degPerMs: 360 / 1333 },
} as const

const DEFAULT_TEXTURE: Partial<Record<VinylMaterial, string>> = {
  splatter: '/textures/splatter-red.jpg',
  marble: '/textures/marble-wine.jpg',
}

/** Números pseudoaleatórios estáveis a partir de uma semente (glitter sempre no mesmo lugar). */
function seeded(seed: string) {
  let h = 2166136261
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
}

/**
 * Disco de vinil em camadas (ver HANDOFF.md, "<Vinyl>: camadas"):
 * shadow · disc (gira) [textura, wobble, sulcos] · liquid (não gira) · label (gira) · sheen (fixo) · rim
 */
export function Vinyl({
  material = 'black',
  format = '12',
  size = 240,
  color = '#c44c18',
  color2 = '#f0a224',
  texture,
  cover,
  spinning = false,
  split = 90,
  interactiveSheen = false,
  className = '',
  label,
}: VinylProps) {
  const reduceMotion = useReducedMotion()
  const { scale, degPerMs } = FORMAT[format]

  // Gira somando dt; ao pausar, simplesmente para de somar (para no ponto exato).
  const rotate = useMotionValue(0)
  useAnimationFrame((_, delta) => {
    if (spinning && !reduceMotion) rotate.set((rotate.get() + delta * degPerMs) % 360)
  })

  // Brilho: ângulo do --sheen com mola, alimentado pelo ponteiro.
  const sheenTarget = useMotionValue(28)
  const sheen = useSpring(sheenTarget, { stiffness: 140, damping: 22 })
  const sheenCss = useTransform(sheen, (v) => `${v}deg`)

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!interactiveSheen || reduceMotion) return
    const r = e.currentTarget.getBoundingClientRect()
    const angle = (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI
    sheenTarget.set(angle + 90)
  }

  const glitter = useMemo(() => {
    if (material !== 'liquid') return []
    const rand = seeded(`${color}${color2}`)
    return Array.from({ length: 22 }, () => ({
      left: `${10 + rand() * 80}%`,
      top: `${10 + rand() * 80}%`,
      g: `${2 + rand() * 4}px`,
      d: `${4 + rand() * 6}s`,
      dl: `${-rand() * 6}s`,
    }))
  }, [material, color, color2])

  const clear = material === 'translucent' || material === 'liquid'
  const tex = material === 'picture' ? (texture ?? cover) : (texture ?? DEFAULT_TEXTURE[material])
  const showLabel = material !== 'picture' && cover !== undefined

  const style = {
    width: size * scale,
    '--c1': color,
    '--c2': color2,
    '--split': `${split}deg`,
    '--sheen': sheenCss,
  } as unknown as CSSProperties

  return (
    <motion.div
      className={`vinyl is-motion m-${material} f-${format === '12' ? '12' : format} ${clear ? 'is-clear' : ''} ${className}`}
      style={style}
      onPointerMove={onPointerMove}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <div className="vinyl__shadow" />
      <motion.div className="vinyl__disc" style={{ rotate }}>
        {tex && <img className="tex" src={tex} alt="" draggable={false} />}
        <div className="vinyl__wobble" />
        <div className="vinyl__grooves" />
      </motion.div>

      {material === 'liquid' && (
        <div className="vinyl__liquid">
          {glitter.map((g, i) => (
            <i
              key={i}
              className="glitter"
              style={{ left: g.left, top: g.top, '--g': g.g, '--d': g.d, '--dl': g.dl } as CSSProperties}
            />
          ))}
        </div>
      )}

      {showLabel && (
        <motion.div className="vinyl__label" style={{ rotate }}>
          {cover && <img src={cover} alt="" crossOrigin="anonymous" draggable={false} />}
        </motion.div>
      )}
      <div className="vinyl__sheen" />
      <div className="vinyl__rim" />
    </motion.div>
  )
}
