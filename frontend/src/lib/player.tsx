import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

/** Uma faixa com prévia de 30s do Deezer, mais o álbum (para o mini player). */
export interface PlayerTrack {
  id: number
  title: string
  artist: string | null
  preview: string
  albumId: number
  albumTitle: string
  cover: string | null
}

interface PlayerState {
  track: PlayerTrack | null
  playing: boolean
  /** 0 a 1 */
  progress: number
  /** toca a faixa (ou pausa/retoma se for a atual) */
  toggle: (track: PlayerTrack) => void
  pause: () => void
  resume: () => void
  close: () => void
  isPlaying: (trackId: number) => boolean
}

const PlayerContext = createContext<PlayerState | null>(null)

/** Um único <audio> para o app inteiro: tocar uma faixa para a anterior. */
export function PlayerProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [track, setTrack] = useState<PlayerTrack | null>(null)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)

  if (!audioRef.current && typeof Audio !== 'undefined') audioRef.current = new Audio()

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    const onPlay = () => setPlaying(true)
    const onPause = () => setPlaying(false)
    const onTime = () => setProgress(audio.duration ? audio.currentTime / audio.duration : 0)
    const onEnded = () => {
      setPlaying(false)
      setProgress(1)
    }
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('timeupdate', onTime)
    audio.addEventListener('ended', onEnded)
    return () => {
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('timeupdate', onTime)
      audio.removeEventListener('ended', onEnded)
    }
  }, [])

  const pause = useCallback(() => audioRef.current?.pause(), [])
  const resume = useCallback(() => {
    audioRef.current?.play().catch(() => undefined)
  }, [])

  const toggle = useCallback(
    (next: PlayerTrack) => {
      const audio = audioRef.current
      if (!audio) return
      if (track?.id === next.id) {
        if (audio.paused) resume()
        else pause()
        return
      }
      setTrack(next)
      setProgress(0)
      audio.src = next.preview
      audio.play().catch(() => undefined)
    },
    [track, pause, resume],
  )

  const close = useCallback(() => {
    audioRef.current?.pause()
    setTrack(null)
    setProgress(0)
  }, [])

  const value = useMemo<PlayerState>(
    () => ({
      track,
      playing,
      progress,
      toggle,
      pause,
      resume,
      close,
      isPlaying: (id) => playing && track?.id === id,
    }),
    [track, playing, progress, toggle, pause, resume, close],
  )

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>
}

export function usePlayer(): PlayerState {
  const ctx = useContext(PlayerContext)
  if (!ctx) throw new Error('usePlayer precisa estar dentro de <PlayerProvider>')
  return ctx
}
