import { motion, useReducedMotion } from 'framer-motion'
import type { CSSProperties } from 'react'

/**
 * Geometria do desenho (viewBox 100 × 200). O pivô fica em (70, 20) e a ponta
 * da agulha em (47, 195): o braço mede ~176 unidades e, parado, aponta 7,5° para
 * a esquerda da vertical. O <Turntable> usa estes números para fazer a agulha
 * cair exatamente sobre os sulcos do disco.
 */
export const TONEARM = { width: 100, height: 200, pivotX: 70, pivotY: 20, length: 176.5 } as const

const pct = (v: number) => `${(v * 100).toFixed(3)}%`

/**
 * Caixa (position: absolute) onde desenhar o braço para que o pivô fique em
 * (pivotX, pivotY) e o braço meça `length`, tudo em frações da largura da
 * caixa-mãe. `aspect` é altura/largura da caixa-mãe (para converter top/height).
 */
export function tonearmBox({ pivotX, pivotY, length }: { pivotX: number; pivotY: number; length: number }, aspect = 1): CSSProperties {
  const unit = length / TONEARM.length
  return {
    position: 'absolute',
    left: pct(pivotX - TONEARM.pivotX * unit),
    width: pct(TONEARM.width * unit),
    top: pct((pivotY - TONEARM.pivotY * unit) / aspect),
    height: pct((TONEARM.height * unit) / aspect),
  }
}

/**
 * Braço da vitrola. HANDOFF.md: rotate: down ? 2 : -18,
 * transition: { duration: .9, ease: [.3,.7,.2,1] }. Gira em torno do pivô.
 * Sem `size`, ocupa 100% da caixa em que for posicionado. Decorativo.
 */
export function Tonearm({ down, size, className = '' }: { down: boolean; size?: number; className?: string }) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.svg
      aria-hidden
      viewBox={`0 0 ${TONEARM.width} ${TONEARM.height}`}
      width={size ? size / 2 : '100%'}
      height={size ?? '100%'}
      className={`pointer-events-none overflow-visible ${className}`}
      style={{ originX: TONEARM.pivotX / TONEARM.width, originY: TONEARM.pivotY / TONEARM.height }}
      initial={false}
      animate={{ rotate: down ? 2 : -18 }}
      transition={reduceMotion ? { duration: 0 } : { duration: 0.9, ease: [0.3, 0.7, 0.2, 1] }}
    >
      {/* sombra da haste */}
      <path d="M73 24 L73 152 Q73 175 55 186" fill="none" stroke="#000" strokeOpacity=".25" strokeWidth="6" strokeLinecap="round" />
      {/* haste */}
      <path d="M70 20 L70 150 Q70 172 52 182" fill="none" stroke="#E7C8A2" strokeWidth="5" strokeLinecap="round" />
      <path d="M70 20 L70 150 Q70 172 52 182" fill="none" stroke="#562915" strokeWidth="1.2" strokeLinecap="round" opacity=".5" />
      {/* cápsula e agulha */}
      <g transform="rotate(30 48 186)">
        <rect x="38" y="178" width="20" height="13" rx="2" fill="#2B140A" />
        <rect x="45" y="191" width="6" height="5" rx="1" fill="#C44C18" />
      </g>
      {/* base com contrapeso */}
      <rect x="64" y="0" width="12" height="9" rx="2" fill="#562915" />
      <circle cx="70" cy="20" r="15" fill="#3E1E0F" />
      <circle cx="70" cy="20" r="8.5" fill="#B08B6E" />
      <circle cx="70" cy="20" r="3.5" fill="#2B140A" />
    </motion.svg>
  )
}
