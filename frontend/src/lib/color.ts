import { useEffect, useState } from 'react'

/**
 * Cor dominante de uma capa, calculada no navegador (canvas).
 * As capas do Deezer vêm com Access-Control-Allow-Origin: *, então o canvas
 * não fica "contaminado" se a imagem for carregada com crossOrigin="anonymous".
 *
 * HANDOFF.md: "extrair da capa no cliente e escurecer até o creme ter 4,5:1 sobre ela".
 */

const CREME_50: RGB = [0xff, 0xf7, 0xec]
export const FALLBACK_COLOR = '#562915' // cafe-700

type RGB = [number, number, number]

const cache = new Map<string, string>()

function luminance([r, g, b]: RGB): number {
  const lin = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

export function contrast(a: RGB, b: RGB): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (l1 + 0.05) / (l2 + 0.05)
}

const toHex = (rgb: RGB) => `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`

/** Escurece até o creme-50 ter pelo menos 4,5:1 sobre a cor. */
export function darkenForCreme(rgb: RGB): RGB {
  let c: RGB = [...rgb]
  for (let i = 0; i < 40 && contrast(c, CREME_50) < 4.5; i++) {
    c = c.map((v) => v * 0.92) as RGB
  }
  return c
}

/** Média dos pixels, pesando mais os saturados (evita que fundo cinza/branco domine). */
function dominant(data: Uint8ClampedArray): RGB {
  let r = 0, g = 0, b = 0, total = 0
  for (let i = 0; i < data.length; i += 4) {
    const [pr, pg, pb, pa] = [data[i]!, data[i + 1]!, data[i + 2]!, data[i + 3]!]
    if (pa < 128) continue
    const max = Math.max(pr, pg, pb), min = Math.min(pr, pg, pb)
    const saturation = max === 0 ? 0 : (max - min) / max
    const w = 0.15 + saturation * saturation * 4
    r += pr * w; g += pg * w; b += pb * w; total += w
  }
  return total ? [r / total, g / total, b / total] : [0x56, 0x29, 0x15]
}

export function extractColor(url: string): Promise<string> {
  const hit = cache.get(url)
  if (hit) return Promise.resolve(hit)

  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 24
        const ctx = canvas.getContext('2d', { willReadFrequently: true })!
        ctx.drawImage(img, 0, 0, 24, 24)
        const color = toHex(darkenForCreme(dominant(ctx.getImageData(0, 0, 24, 24).data)))
        cache.set(url, color)
        resolve(color)
      } catch {
        resolve(FALLBACK_COLOR) // canvas bloqueado por CORS
      }
    }
    img.onerror = () => resolve(FALLBACK_COLOR)
    img.src = url
  })
}

/** Cor dominante (já com contraste para texto creme) de uma capa. */
export function useDominantColor(url: string | null | undefined): string {
  const [color, setColor] = useState(() => (url && cache.get(url)) || FALLBACK_COLOR)

  useEffect(() => {
    if (!url) return
    let alive = true
    extractColor(url).then((c) => alive && setColor(c))
    return () => {
      alive = false
    }
  }, [url])

  return color
}
