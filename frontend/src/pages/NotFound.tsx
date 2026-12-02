import { Link } from 'react-router'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4">
      <h1 className="font-display text-4xl font-bold">404</h1>
      <p className="text-muted">Essa faixa não existe no disco.</p>
      <Link to="/" className="btn btn-ghost">Voltar ao início</Link>
    </div>
  )
}
