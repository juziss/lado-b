import type { ReactNode } from 'react'
import { Vinyl } from './vinyl/Vinyl'

/** Peças de interface do Lado B (classes de ladob.css + tokens do @theme). */

export function PageHeader({
  kicker,
  title,
  subtitle,
  actions,
}: {
  kicker?: string
  title: string
  subtitle?: ReactNode
  actions?: ReactNode
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {kicker && <p className="t-label mb-2 text-accent">{kicker}</p>}
        <h1 className="t-display text-display-lg text-ink-strong md:text-display-xl">{title}</h1>
        {subtitle && <p className="mt-3 text-body-lg text-ink-soft">{subtitle}</p>}
      </div>
      {actions}
    </header>
  )
}

/** Carregando: vinil girando + "Baixando a agulha…" */
export function Loading({ label = 'Baixando a agulha…' }: { label?: string }) {
  return (
    <div role="status" className="flex flex-col items-center gap-4 py-12 text-ink-soft">
      <Vinyl size={72} spinning />
      <p className="t-label">{label}</p>
    </div>
  )
}

/** Esqueleto de uma grade de capas. */
export function SkeletonGrid({ count = 8 }: { count?: number }) {
  return (
    <div aria-hidden className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          <div className="skeleton aspect-square" />
          <div className="skeleton mt-3 h-4 w-3/4" />
          <div className="skeleton mt-2 h-3 w-1/2" />
        </div>
      ))}
    </div>
  )
}

/** Erro de carregamento: "A agulha pulou.", disco riscado e tentar de novo. */
export function ErrorState({ message, onRetry }: { message?: string | null; onRetry?: () => void }) {
  return (
    <div role="alert" className="card flex flex-col items-center gap-4 px-6 py-10 text-center">
      <div className="relative">
        <Vinyl size={96} />
        {/* risco no disco */}
        <svg aria-hidden viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
          <path d="M18 30 Q 45 48 40 70 T 82 76" fill="none" stroke="#FFEAD6" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </div>
      <p className="t-display text-h2">A agulha pulou.</p>
      {message && <p className="text-ink-soft">{message}</p>}
      {onRetry && (
        <button type="button" className="btn btn-primary" onClick={onRetry}>
          Tentar de novo
        </button>
      )}
    </div>
  )
}

/** Mensagem de erro de uma ação (formulário, botão). */
export function ErrorMessage({ message }: { message: string | null | undefined }) {
  if (!message) return null
  return (
    <p role="alert" className="field-error rounded-sm border-2 border-danger bg-[#fff0ee] px-3 py-2">
      {message}
    </p>
  )
}

/** Mensagem de sucesso de uma ação. */
export function SuccessMessage({ message }: { message: string | null | undefined }) {
  if (!message) return null
  return (
    <p role="status" className="text-body-sm font-semibold text-oliva-700">
      {message}
    </p>
  )
}

/** Estado vazio: disco + texto + ação opcional. */
export function Empty({ children, action, cover }: { children: ReactNode; action?: ReactNode; cover?: string }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-lg border-2 border-dashed border-line-strong px-6 py-12 text-center">
      <Vinyl size={110} material="marble" texture="/textures/marble-mustard.jpg" cover={cover ?? '/covers/cover-lua-de-vinil.jpg'} />
      <p className="max-w-md text-body-lg text-ink">{children}</p>
      {action}
    </div>
  )
}

/** Capa de disco (sleeve). */
export function Cover({ src, alt, className = '' }: { src: string | null | undefined; alt: string; className?: string }) {
  return (
    <div className={`sleeve ${className}`}>
      {src ? (
        <img src={src} alt={alt} loading="lazy" />
      ) : (
        <div className="flex h-full items-center justify-center t-label text-ink-soft">sem capa</div>
      )}
    </div>
  )
}

/** Estrelas de 1 a 5 (botões "N estrelas"). Com onChange, vira editável; clicar na nota atual limpa. */
export function Rating({
  value,
  onChange,
  size = 'md',
}: {
  value: number | null
  onChange?: (v: number | null) => void
  size?: 'sm' | 'md'
}) {
  const label = `Nota ${value ?? 0} de 5`
  if (!onChange) {
    return (
      <span role="img" aria-label={label} className={`tracking-tight ${size === 'sm' ? 'text-body-sm' : 'text-h3'}`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={n <= (value ?? 0) ? 'text-mostarda-500' : 'text-cafe-300/50'}>
            ★
          </span>
        ))}
      </span>
    )
  }

  return (
    <div role="group" aria-label={label} className="flex">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          aria-label={n === 1 ? '1 estrela' : `${n} estrelas`}
          aria-pressed={n <= (value ?? 0)}
          onClick={() => onChange(value === n ? null : n)}
          className={`flex h-11 w-9 items-center justify-center text-[26px] leading-none transition-transform hover:scale-115 ${
            n <= (value ?? 0) ? 'text-mostarda-500 [text-shadow:1px_1px_0_#562915]' : 'text-cafe-300/60'
          }`}
        >
          ★
        </button>
      ))}
    </div>
  )
}

/** Botão-chip com estado (filtros, seguir). */
export function Chip({
  on,
  onClick,
  children,
  disabled,
}: {
  on: boolean
  onClick: () => void
  children: ReactNode
  disabled?: boolean
}) {
  return (
    <button type="button" className={`chip ${on ? 'is-on' : ''}`} aria-pressed={on} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  )
}

/** Foto de perfil redonda (Supabase Storage) ou as iniciais, se não houver foto. */
export function Avatar({ src, name, size = 48 }: { src?: string | null; name: string; size?: number }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('')

  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-cafe-800 bg-mostarda-300 font-display font-semibold text-cafe-900"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {src ? <img src={src} alt={`Foto de ${name}`} className="h-full w-full object-cover" /> : <span aria-hidden>{initials}</span>}
    </span>
  )
}

export function formatMoney(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export function formatDuration(seconds: number | null | undefined): string {
  if (!seconds) return ''
  const m = Math.floor(seconds / 60)
  const s = String(seconds % 60).padStart(2, '0')
  return `${m}:${s}`
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR')
}
