import type { ReactNode } from 'react'

/** Peças visuais mínimas. Todas usam só os tokens de tema. */

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-bold">{title}</h1>
        {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
      </div>
      {actions}
    </header>
  )
}

export function Loading({ label = 'Carregando…' }: { label?: string }) {
  return <p className="py-8 text-center text-muted">{label}</p>
}

export function ErrorMessage({ message }: { message: string | null | undefined }) {
  if (!message) return null
  return <p className="rounded-control border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">{message}</p>
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-card border border-dashed border-border py-10 text-center text-muted">{children}</p>
}

export function Cover({ src, alt, className = '' }: { src: string | null | undefined; alt: string; className?: string }) {
  return src ? (
    <img src={src} alt={alt} loading="lazy" className={`aspect-square w-full rounded-control object-cover ${className}`} />
  ) : (
    <div className={`flex aspect-square w-full items-center justify-center rounded-control bg-surface-2 text-muted ${className}`}>
      sem capa
    </div>
  )
}

/** Estrelas de 1 a 5. Com onChange, vira editável (clicar na nota atual limpa). */
export function Rating({ value, onChange }: { value: number | null; onChange?: (v: number | null) => void }) {
  return (
    <div className="flex gap-0.5" role="group" aria-label={`Nota ${value ?? 0} de 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          aria-label={`Dar nota ${n}`}
          aria-pressed={n <= (value ?? 0)}
          disabled={!onChange}
          onClick={() => onChange?.(value === n ? null : n)}
          className={`text-lg leading-none ${n <= (value ?? 0) ? 'text-star' : 'text-border'} ${onChange ? 'hover:scale-110' : 'cursor-default'}`}
        >
          ★
        </button>
      ))}
    </div>
  )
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
