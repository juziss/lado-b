import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { AuthShell } from '../components/AuthShell'
import { ErrorMessage } from '../components/ui'
import { errorMessage } from '../lib/api'
import { useAuth } from '../lib/auth'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setSending(true)
    setError(null)
    try {
      await login(email, password)
      const from = (location.state as { from?: string } | null)?.from
      navigate(from ?? '/estante', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSending(false)
    }
  }

  return (
    <AuthShell title="Entrar">
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <div>
          <label className="label" htmlFor="email">E-mail</label>
          <input id="email" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="password">Senha</label>
          <input id="password" type="password" required className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <ErrorMessage message={error} />
        <button className="btn btn-primary" disabled={sending}>
          {sending ? 'Entrando…' : 'Entrar'}
        </button>
        <p className="text-center text-sm text-muted">
          Não tem conta? <Link to="/cadastro" className="text-accent hover:underline">Cadastre-se</Link>
        </p>
        <p className="text-center text-xs text-muted">Demo: ana@ladob.test / password</p>
      </form>
    </AuthShell>
  )
}
