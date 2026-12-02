import { motion, useReducedMotion } from 'framer-motion'

/**
 * Braço da vitrola. HANDOFF.md: rotate: down ? 2 : -18,
 * transition: { duration: .9, ease: [.3,.7,.2,1] }. Decorativo.
 */
export function Tonearm({ down, size = 220, className = '' }: { down: boolean; size?: number; className?: string }) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.svg
      aria-hidden
      viewBox="0 0 120 220"
      width={size * 0.55}
      height={size}
      className={`pointer-events-none ${className}`}
      style={{ originX: '78%', originY: '12%' }}
      initial={false}
      animate={{ rotate: down ? 2 : -18 }}
      transition={reduceMotion ? { duration: 0 } : { duration: 0.9, ease: [0.3, 0.7, 0.2, 1] }}
    >
      {/* base */}
      <circle cx="94" cy="26" r="20" fill="#3E1E0F" />
      <circle cx="94" cy="26" r="11" fill="#B08B6E" />
      <circle cx="94" cy="26" r="4" fill="#2B140A" />
      {/* contrapeso */}
      <rect x="88" y="0" width="12" height="12" rx="2" fill="#562915" />
      {/* haste */}
      <path d="M94 26 L94 150 Q94 176 72 190" fill="none" stroke="#E7C8A2" strokeWidth="6" strokeLinecap="round" />
      <path d="M94 26 L94 150 Q94 176 72 190" fill="none" stroke="#562915" strokeWidth="1.5" strokeLinecap="round" opacity=".5" />
      {/* cápsula */}
      <g transform="rotate(32 66 196)">
        <rect x="54" y="186" width="26" height="18" rx="3" fill="#2B140A" />
        <rect x="60" y="204" width="8" height="6" rx="1" fill="#C44C18" />
      </g>
    </motion.svg>
  )
}
