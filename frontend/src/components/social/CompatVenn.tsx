import { motion, useReducedMotion } from 'framer-motion'
import type { Compatibility } from '../../lib/types'

/**
 * Diagrama de Venn da compatibilidade: dois discos que se sobrepõem tanto quanto o placar.
 * Largura fixa de 520px; em telas pequenas é reduzido com scale() (HANDOFF.md).
 */
export function CompatVenn({ data }: { data: Compatibility }) {
  const reduceMotion = useReducedMotion()
  const [a, b] = data.users
  const r = 150
  // 0% → discos só se tocam; 100% → quase sobrepostos
  const gap = 2 * r - (data.score / 100) * r * 1.4
  const cx = 260

  return (
    <div className="flex justify-center overflow-hidden">
      <div className="relative h-[340px] w-[520px] origin-top max-sm:scale-[.62] max-sm:-mb-[130px]">
        <svg viewBox="0 0 520 340" className="h-full w-full" role="img" aria-label={`${a?.name} e ${b?.name}: ${data.score}% de compatibilidade`}>
          <defs>
            <pattern id="grooves" width="6" height="6" patternUnits="userSpaceOnUse">
              <circle cx="3" cy="3" r="2.6" fill="none" stroke="#FFF7EC" strokeOpacity=".08" />
            </pattern>
          </defs>
          <motion.g
            initial={{ x: reduceMotion ? 0 : -40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.8, ease: [0.3, 0.7, 0.2, 1] }}
          >
            <circle cx={cx - gap / 2} cy={170} r={r} fill="#C44C18" fillOpacity=".92" stroke="#2B140A" strokeWidth="3" />
            <circle cx={cx - gap / 2} cy={170} r={r} fill="url(#grooves)" />
            <text x={cx - gap / 2 - r / 2} y={176} textAnchor="middle" className="fill-creme-50 font-mono text-[13px] font-bold uppercase">
              {a?.name.split(' ')[0]}
            </text>
          </motion.g>
          <motion.g
            initial={{ x: reduceMotion ? 0 : 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.8, ease: [0.3, 0.7, 0.2, 1] }}
          >
            <circle cx={cx + gap / 2} cy={170} r={r} fill="#4C5028" fillOpacity=".85" stroke="#2B140A" strokeWidth="3" style={{ mixBlendMode: 'multiply' }} />
            <circle cx={cx + gap / 2} cy={170} r={r} fill="url(#grooves)" />
            <text x={cx + gap / 2 + r / 2} y={176} textAnchor="middle" className="fill-creme-50 font-mono text-[13px] font-bold uppercase">
              {b?.name.split(' ')[0]}
            </text>
          </motion.g>
          {/* selo central com o placar */}
          <circle cx={cx} cy={170} r={54} fill="#FFF7EC" stroke="#2B140A" strokeWidth="3" />
        </svg>
        <p aria-hidden className="absolute top-[170px] left-1/2 -translate-x-1/2 -translate-y-1/2 font-display text-[34px] font-bold text-cafe-900">{data.score}%</p>
      </div>
    </div>
  )
}
