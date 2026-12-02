import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link } from 'react-router'
import { AuthShell, Field } from '../components/AuthShell'
import { ErrorMessage } from '../components/ui'
import { errorMessage } from '../lib/api'
import { useAuth } from '../lib/auth'

export default function Register() {
  const { register } = useAuth()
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
      await register(form) // o <GuestOnly> redireciona para /buscar
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSending(false)
    }
  }

  return (
    <AuthShell title="Criar conta" subtitle="Sua estante começa com um disco.">
      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        <Field id="name" label="Nome" required minLength={2} autoComplete="name" value={form.name} onChange={set('name')} />
        <Field id="email" label="E-mail" type="email" required autoComplete="email" value={form.email} onChange={set('email')} />
        <Field
          id="password"
          label="Senha (mínimo 8)"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={form.password}
          onChange={set('password')}
        />
        <Field
          id="password_confirmation"
          label="Confirme a senha"
          type="password"
          required
          autoComplete="new-password"
          value={form.password_confirmation}
          onChange={set('password_confirmation')}
        />
        <ErrorMessage message={error} />
        <button className="btn btn-accent" disabled={sending}>
          {sending ? 'Criando…' : 'Criar conta'}
        </button>
        <p className="text-center text-body-sm text-ink-soft">
          Já tem conta?{' '}
          <Link to="/login" className="font-semibold text-accent underline underline-offset-4">
            Entrar
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}
