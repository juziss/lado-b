import type { CSSProperties } from 'react'
import { Cover } from '../ui'
import { Tonearm } from './Tonearm'
import { tonearmBox } from './tonearmGeometry'
import { Vinyl } from './Vinyl'

/**
 * Medidas em frações da largura (W) da caixa. A caixa tem altura 0,78 W.
 *
 *   capa:  quadrado de 0,60 W, colado à esquerda
 *   disco: 0,60 W, saindo 0,36 W para a direita da capa (60% dele aparece,
 *          inclusive quase todo o selo, então dá para ver o disco girar)
 *   braço: pivô em (0,93 W; 0,03 W), comprimento 0,467 W. Abaixado (2°), a
 *          agulha cai em ~(0,85 W; 0,49 W), a ~0,21 W do centro do disco: nos
 *          sulcos, entre o selo (raio 0,10 W) e a borda (raio 0,30 W).
 *          Levantado (-18°), fica à direita, fora do disco.
 */
const ASPECT = 0.78
const SLEEVE = { left: 0, top: 0.09, size: 0.6 }
const DISC = { left: 0.36, top: 0.09, size: 0.6 }
const PIVOT = { x: 0.93, y: 0.03 }
const ARM_LENGTH = 0.467

const pct = (v: number) => `${(v * 100).toFixed(3)}%`
const box = (left: number, top: number, width: number, height: number): CSSProperties => ({
  position: 'absolute',
  left: pct(left),
  width: pct(width),
  // top/height em % são relativos à altura da caixa (ASPECT × W)
  top: pct(top / ASPECT),
  height: pct(height / ASPECT),
})

interface Props {
  cover: string | null | undefined
  title: string
  /** a prévia deste álbum está tocando: o disco gira e o braço desce */
  playing: boolean
  className?: string
}

/** Capa + vinil saindo da capa + braço da vitrola (detalhe do álbum). */
export function Turntable({ cover, title, playing, className = '' }: Props) {
  return (
    <div className={`relative w-full ${className}`} style={{ aspectRatio: `1 / ${ASPECT}` }}>
      <div style={box(DISC.left, DISC.top, DISC.size, DISC.size)}>
        <Vinyl size={400} cover={cover} spinning={playing} interactiveSheen className="w-full!" />
      </div>

      <div style={box(SLEEVE.left, SLEEVE.top, SLEEVE.size, SLEEVE.size)}>
        <Cover src={cover} alt={`Capa de ${title}`} />
      </div>

      <div style={tonearmBox({ pivotX: PIVOT.x, pivotY: PIVOT.y, length: ARM_LENGTH }, ASPECT)}>
        <Tonearm down={playing} />
      </div>
    </div>
  )
}
