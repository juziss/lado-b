import { motion } from 'framer-motion'
import { Link } from 'react-router'
import { useAuth } from '../lib/auth'

export default function Landing() {
  const { user } = useAuth()

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="max-w-xl">
        <h1 className="font-display text-6xl font-bold">
          Lado <span className="text-accent">B</span>
        </h1>
        <p className="mt-4 text-lg text-muted">
          Sua estante de discos social. Monte a coleção, dê notas, escreva opiniões, ouça prévias e descubra o quanto
          seu gosto combina com o dos seus amigos.
        </p>

        <div className="mt-8 flex justify-center gap-3">
          {user ? (
            <Link to="/estante" className="btn btn-primary">
              Ir para minha estante
            </Link>
          ) : (
            <>
              <Link to="/cadastro" className="btn btn-primary">
                Criar conta
              </Link>
              <Link to="/login" className="btn btn-ghost">
                Entrar
              </Link>
            </>
          )}
        </div>
      </motion.div>
    </div>
  )
}
