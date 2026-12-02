import { Link } from 'react-router'
import { Vinyl } from '../components/vinyl/Vinyl'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-4 text-center">
      <div className="relative">
        <Vinyl size={200} material="marble" texture="/textures/marble-wine.jpg" cover="/covers/cover-fita-cassete.jpg" />
        <svg aria-hidden viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
          <path d="M14 34 Q 40 50 36 68 T 86 72" fill="none" stroke="#FFEAD6" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
      <h1 className="t-display text-display-xl">404</h1>
      <p className="t-script text-[36px] leading-none text-laranja-700">A agulha pulou.</p>
      <p className="text-body-lg text-ink-soft">Essa faixa não existe no disco.</p>
      <Link to="/" className="btn btn-primary">
        Voltar ao início
      </Link>
    </div>
  )
}
