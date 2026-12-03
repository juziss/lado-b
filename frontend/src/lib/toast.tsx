import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'

type ToastKind = 'success' | 'error'

interface Toast {
  id: number
  kind: ToastKind
  message: string
}

interface ToastApi {
  success: (message: string) => void
  error: (message: string) => void
}

const ToastContext = createContext<ToastApi | null>(null)

/** Quanto tempo cada aviso fica na tela. Erros ficam mais, para dar tempo de ler. */
const DURATION: Record<ToastKind, number> = { success: 3500, error: 7000 }

/**
 * Avisos curtos ("toasts") para ações rápidas: nota, favorito, seguir, recomendar.
 * Ficam no canto superior direito (abaixo da barra no celular), longe do mini player.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextId = useRef(1)
  const reduceMotion = useReducedMotion()

  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((t) => t.id !== id)), [])

  const push = useCallback(
    (kind: ToastKind, message: string) => {
      const id = nextId.current++
      // no máximo 3 avisos ao mesmo tempo; o mais antigo sai
      setToasts((list) => [...list.slice(-2), { id, kind, message }])
      window.setTimeout(() => dismiss(id), DURATION[kind])
    },
    [dismiss],
  )

  const api = useMemo<ToastApi>(
    () => ({ success: (m) => push('success', m), error: (m) => push('error', m) }),
    [push],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed top-20 right-4 left-4 z-50 flex flex-col items-end gap-2 md:top-6 md:left-auto md:w-[22rem]"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout={!reduceMotion}
              role={t.kind === 'error' ? 'alert' : 'status'}
              initial={{ opacity: 0, y: reduceMotion ? 0 : -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className={`pointer-events-auto flex w-full items-start gap-3 rounded-md border-2 px-4 py-3 text-body-sm font-semibold shadow-print ${
                t.kind === 'error'
                  ? 'border-vinho-700 bg-[#fff0ee] text-vinho-700'
                  : 'border-cafe-700 bg-creme-50 text-ink-strong'
              }`}
            >
              <span aria-hidden className={t.kind === 'error' ? 'text-vinho-700' : 'text-oliva-500'}>
                {t.kind === 'error' ? '✕' : '●'}
              </span>
              <span className="flex-1">{t.message}</span>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Fechar aviso"
                className="-my-2 -mr-2 flex size-11 shrink-0 items-center justify-center text-ink-soft hover:text-ink-strong"
              >
                ×
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast precisa estar dentro de <ToastProvider>')
  return ctx
}
