import { motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router'
import { BloomGrid } from '../components/landing/BloomGrid'
import { Vinyl } from '../components/vinyl/Vinyl'
import { useAuth } from '../lib/auth'
import { MOCK_ALBUMS } from '../mocks/albums'

const FEATURES = [
  {
    title: 'Monte a estante',
    text: 'Busque no catálogo do Deezer, guarde seus discos, dê nota e favorite.',
    vinyl: { material: 'splatter', texture: '/textures/splatter-red.jpg', cover: MOCK_ALBUMS[0]!.cover },
  },
  {
    title: 'Ouça o lado B',
    text: 'Prévia de 30 segundos de cada faixa, direto na página do álbum.',
    vinyl: { material: 'liquid', color: '#7A1F2B', color2: '#FFBF52', cover: MOCK_ALBUMS[3]!.cover },
  },
  {
    title: 'Compare o gosto',
    text: 'Siga amigos, leia opiniões e descubra o quanto as estantes combinam.',
    vinyl: { material: 'half', color: '#F0A224', color2: '#6E7340', cover: MOCK_ALBUMS[9]!.cover },
  },
] as const

export default function Landing() {
  const { user } = useAuth()
  const reduceMotion = useReducedMotion()

  return (
    <div className="min-h-screen">
      <section className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-16">
        <div className="absolute inset-0 p-2 opacity-90">
          <BloomGrid />
        </div>

        <motion.div
          initial={{ opacity: 0, y: reduceMotion ? 0 : 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.3, 0.7, 0.2, 1] }}
          className="window relative max-w-xl px-8 py-10 text-center md:px-12"
        >
          <p className="t-label text-accent">Estante de discos social</p>
          <h1 className="t-script mt-2 text-[88px] leading-none text-cafe-800 md:text-[112px]">
            Lado <span className="text-laranja-700">B</span>
          </h1>
          <p className="mt-4 text-body-lg text-ink">
            Monte sua coleção, dê notas, escreva opiniões, ouça prévias e descubra o quanto o seu gosto combina com o
            dos seus amigos.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {user ? (
              <Link to="/estante" className="btn btn-accent">
                Ir para minha estante
              </Link>
            ) : (
              <>
                <Link to="/cadastro" className="btn btn-accent">
                  Criar conta
                </Link>
                <Link to="/login" className="btn btn-primary">
                  Entrar
                </Link>
              </>
            )}
          </div>
        </motion.div>
      </section>

      <section className="paper-light border-y-2 border-cafe-700 px-4 py-16">
        <div className="mx-auto grid max-w-5xl gap-10 md:grid-cols-3">
          {FEATURES.map((f) => (
            <article key={f.title} className="flex flex-col items-center text-center">
              <Vinyl size={150} spinning={!reduceMotion} interactiveSheen {...f.vinyl} />
              <h2 className="t-display mt-6 text-h3">{f.title}</h2>
              <p className="mt-2 text-ink-soft">{f.text}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="px-4 py-8 text-center">
        <p className="t-label text-ink-soft">Lado B · trabalho final · dados de música do Deezer</p>
      </footer>
    </div>
  )
}
