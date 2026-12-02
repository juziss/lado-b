/**
 * Compatibilidade de gosto entre duas estantes pelo índice de Jaccard:
 *
 *   J(A, B) = |A ∩ B| / |A ∪ B|
 *
 * Calculado separadamente para artistas e para gêneros e combinado com pesos.
 * Artistas pesam mais porque dizem mais sobre o gosto do que gêneros amplos ("Pop").
 * Se nenhum dos dois tiver gênero, a nota usa só os artistas.
 */

export const WEIGHTS = { artists: 0.7, genres: 0.3 } as const;

export interface JaccardResult {
  /** Nomes em comum, como aparecem na estante do primeiro usuário. */
  common: string[];
  common_count: number;
  union_count: number;
  /** De 0 a 1. */
  index: number;
}

/** Comparação sem diferenciar maiúsculas, acentos e espaços extras. */
export function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function jaccard(a: string[], b: string[]): JaccardResult {
  const mapA = new Map(a.filter(Boolean).map((v) => [normalize(v), v]));
  const setB = new Set(b.filter(Boolean).map(normalize));

  const common = [...mapA.keys()].filter((k) => setB.has(k));
  const union = new Set([...mapA.keys(), ...setB]);

  return {
    common: common.map((k) => mapA.get(k)!),
    common_count: common.length,
    union_count: union.size,
    index: union.size === 0 ? 0 : common.length / union.size,
  };
}

export interface Taste {
  artists: string[];
  genres: string[];
}

export function compatibility(a: Taste, b: Taste) {
  const artists = jaccard(a.artists, b.artists);
  const genres = jaccard(a.genres, b.genres);

  const weights = genres.union_count === 0 ? { artists: 1, genres: 0 } : WEIGHTS;
  const combined = artists.index * weights.artists + genres.index * weights.genres;

  return {
    /** De 0 a 100. */
    score: Math.round(combined * 100),
    artists,
    genres,
    weights,
  };
}
