import { useEffect, useState } from 'react'

/**
 * Toca o preview de 30s do Deezer. Um único <audio> para o app inteiro:
 * dar play em uma faixa para a anterior.
 */
const audio = typeof Audio !== 'undefined' ? new Audio() : null
const EVENT = 'ladob:preview'

export function PreviewButton({ url }: { url: string | null }) {
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const onChange = () => setPlaying(Boolean(audio && !audio.paused && audio.src === url))
    window.addEventListener(EVENT, onChange)
    audio?.addEventListener('ended', onChange)
    audio?.addEventListener('pause', onChange)
    return () => {
      window.removeEventListener(EVENT, onChange)
      audio?.removeEventListener('ended', onChange)
      audio?.removeEventListener('pause', onChange)
    }
  }, [url])

  if (!url || !audio) return <span className="w-16 text-xs text-muted">sem prévia</span>

  const toggle = async () => {
    if (playing) {
      audio.pause()
    } else {
      audio.src = url
      await audio.play().catch(() => undefined)
    }
    window.dispatchEvent(new Event(EVENT))
  }

  return (
    <button type="button" onClick={toggle} className="w-16 text-xs font-medium text-accent hover:underline">
      {playing ? '❚❚ pausar' : '▶ ouvir'}
    </button>
  )
}
