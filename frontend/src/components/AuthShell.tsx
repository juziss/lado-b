import type { ReactNode } from 'react'
import { Link } from 'react-router'

/** Moldura das telas de login e cadastro. */
export function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="card w-full max-w-sm p-6">
        <Link to="/" className="font-display text-xl font-bold">
          Lado <span className="text-accent">B</span>
        </Link>
        <h1 className="mt-4 mb-6 text-2xl font-semibold">{title}</h1>
        {children}
      </div>
    </div>
  )
}
