import { useReducedMotion } from 'framer-motion'
import type { InputHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router'
import { MOCK_ALBUMS } from '../mocks/albums'
import { Tonearm } from './vinyl/Tonearm'
import { tonearmBox } from './vinyl/tonearmGeometry'
import { Vinyl } from './vinyl/Vinyl'

/** Moldura de login e cadastro: vitrola à esquerda, formulário numa "janela" à direita. */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  const reduceMotion = useReducedMotion()

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_minmax(420px,520px)]">
      <aside aria-hidden className="paper-dark relative hidden items-center justify-center overflow-hidden lg:flex">
        {/* disco com largura relativa ao painel; braço posicionado em frações dela
            (pivô no canto superior direito, agulha nos sulcos, a ~0,39 do raio) */}
        <div className="relative -translate-x-[4%] w-[min(420px,70%)]">
          <Vinyl size={420} material="liquid" color="#C44C18" color2="#FFBF52" cover={MOCK_ALBUMS[1]!.cover} spinning={!reduceMotion} className="w-full!" />
          <div style={tonearmBox({ pivotX: 0.98, pivotY: 0.02, length: 0.61 })}>
            <Tonearm down />
          </div>
        </div>
        <p className="t-script absolute bottom-10 left-10 text-[56px] text-creme-50">
          Lado <span className="text-mostarda-300">B</span>
        </p>
      </aside>

      <div className="flex items-center justify-center px-4 py-12">
        <div className="window w-full max-w-md p-8">
          <Link to="/" className="t-script text-[40px] text-cafe-800 lg:hidden">
            Lado <span className="text-laranja-700">B</span>
          </Link>
          <h1 className="t-display mt-2 text-display-lg">{title}</h1>
          <p className="mt-2 mb-8 text-ink-soft">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  )
}

/** Campo de formulário com rótulo (classes .field do handoff). */
export function Field({
  id,
  label,
  hint,
  ...input
}: { id: string; label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <input id={id} className="input" aria-describedby={hint ? `${id}-hint` : undefined} {...input} />
      {hint && (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      )}
    </div>
  )
}
