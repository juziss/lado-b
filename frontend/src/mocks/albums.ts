/**
 * Álbuns FICTÍCIOS do handoff (capas em public/covers).
 * Usados só na landing e em estados vazios; as telas usam dados reais da API.
 */
export interface MockAlbum {
  title: string
  artist: string
  cover: string
}

export const MOCK_ALBUMS: MockAlbum[] = [
  { title: 'Brasa', artist: 'Orquestra Fogaréu', cover: '/covers/cover-brasa.jpg' },
  { title: 'Noites de Vitrola', artist: 'Dalva & Os Sulcos', cover: '/covers/cover-noites-de-vitrola.jpg' },
  { title: 'Fita Cassete', artist: 'Lado A', cover: '/covers/cover-fita-cassete.jpg' },
  { title: 'Lua de Vinil', artist: 'Celeste Ramos', cover: '/covers/cover-lua-de-vinil.jpg' },
  { title: 'Veludo', artist: 'Jorge Marfim', cover: '/covers/cover-veludo.jpg' },
  { title: 'Sintonia', artist: 'Rádio Aurora', cover: '/covers/cover-sintonia.jpg' },
  { title: 'Avenida 70', artist: 'Banda Esquina', cover: '/covers/cover-avenida-70.jpg' },
  { title: 'Rio Lento', artist: 'Marina Vau', cover: '/covers/cover-rio-lento.jpg' },
  { title: 'Café com Chuva', artist: 'Os Garoa', cover: '/covers/cover-cafe-com-chuva.jpg' },
  { title: 'Sol de Janeiro', artist: 'Tropicaleza', cover: '/covers/cover-sol-de-janeiro.jpg' },
  { title: 'Ondas Curtas', artist: 'Estação 9', cover: '/covers/cover-ondas-curtas.jpg' },
  { title: 'Cerrado em Flor', artist: 'Ipê Roxo', cover: '/covers/cover-cerrado-em-flor.jpg' },
]

export const TEXTURES = [
  '/textures/splatter-red.jpg',
  '/textures/marble-mustard.jpg',
  '/textures/splatter-olive.jpg',
  '/textures/marble-wine.jpg',
  '/textures/splatter-cream.jpg',
  '/textures/marble-olive.jpg',
]
