import type { CSSProperties } from 'react'

/**
 * Geometria do desenho (viewBox 100 × 200). O pivô fica em (70, 20) e a ponta
 * da agulha em (47, 195): o braço mede ~176 unidades e, parado, aponta 7,5° para
 * a esquerda da vertical. O <Turntable> e o login usam estes números para fazer a agulha
 * cair exatamente sobre os sulcos do disco.
 */
export const TONEARM = { width: 100, height: 200, pivotX: 70, pivotY: 20, length: 176.5 } as const

const pct = (v: number) => `${(v * 100).toFixed(3)}%`

/**
 * Caixa (position: absolute) onde desenhar o braço para que o pivô fique em
 * (pivotX, pivotY) e o braço meça `length`, tudo em frações da largura da
 * caixa-mãe. `aspect` é altura/largura da caixa-mãe (para converter top/height).
 */
export function tonearmBox({ pivotX, pivotY, length }: { pivotX: number; pivotY: number; length: number }, aspect = 1): CSSProperties {
  const unit = length / TONEARM.length
  return {
    position: 'absolute',
    left: pct(pivotX - TONEARM.pivotX * unit),
    width: pct(TONEARM.width * unit),
    top: pct((pivotY - TONEARM.pivotY * unit) / aspect),
    height: pct((TONEARM.height * unit) / aspect),
  }
}
