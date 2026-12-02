import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { AuthShell, Field } from '../components/AuthShell'
import { ErrorMessage } from '../components/ui'
import { errorMessage } from '../lib/api'
import { useAuth } from '../lib/auth'

export default function Login() {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setSending(true)
    setError(null)
    try {
      await login(email, password) // o <GuestOnly> redireciona
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSending(false)
    }
  }

  return (
    <AuthShell title="Entrar" subtitle="Bem-vindo de volta. A agulha está esperando.">
      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        <Field id="email" label="E-mail" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field id="password" label="Senha" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <ErrorMessage message={error} />
        <button className="btn btn-accent" disabled={sending}>
          {sending ? 'Entrando…' : 'Entrar'}
        </button>
        <p className="text-center text-body-sm text-ink-soft">
          Não tem conta?{' '}
          <Link to="/cadastro" className="font-semibold text-accent underline underline-offset-4">
            Cadastre-se
          </Link>
        </p>
        <p className="t-label text-center text-cafe-500">Demo: ana@ladob.test / password</p>
      </form>
    </AuthShell>
  )
}
