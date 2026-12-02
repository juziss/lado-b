import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { AuthShell } from '../components/AuthShell'
import { ErrorMessage } from '../components/ui'
import { errorMessage } from '../lib/api'
import { useAuth } from '../lib/auth'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', password_confirmation: '' })
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  const set = (field: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }))

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setSending(true)
    setError(null)
    try {
      await register(form)
      navigate('/buscar', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSending(false)
    }
  }

  return (
    <AuthShell title="Criar conta">
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <div>
          <label className="label" htmlFor="name">Nome</label>
          <input id="name" required minLength={2} className="input" value={form.name} onChange={set('name')} />
        </div>
        <div>
          <label className="label" htmlFor="email">E-mail</label>
          <input id="email" type="email" required className="input" value={form.email} onChange={set('email')} />
        </div>
        <div>
          <label className="label" htmlFor="password">Senha (mínimo 8)</label>
          <input id="password" type="password" required minLength={8} className="input" value={form.password} onChange={set('password')} />
        </div>
        <div>
          <label className="label" htmlFor="password_confirmation">Confirme a senha</label>
          <input id="password_confirmation" type="password" required className="input" value={form.password_confirmation} onChange={set('password_confirmation')} />
        </div>
        <ErrorMessage message={error} />
        <button className="btn btn-primary" disabled={sending}>
          {sending ? 'Criando…' : 'Criar conta'}
        </button>
        <p className="text-center text-sm text-muted">
          Já tem conta? <Link to="/login" className="text-accent hover:underline">Entrar</Link>
        </p>
      </form>
    </AuthShell>
  )
}
