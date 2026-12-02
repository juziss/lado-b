import { estante } from './clients/estante.js';
import { pool } from './db.js';

/**
 * Relações de exemplo entre os usuários semeados pelo ms-estante
 * (Ana = 1, Bruno = 2, Carla = 3). Só roda com a tabela vazia.
 */
const DEMO_FOLLOWS: [number, number][] = [
  [1, 2],
  [1, 3],
  [2, 1],
  [2, 3],
  [3, 1],
];

export async function seedDemo(): Promise<void> {
  const { rows } = await pool.query<{ n: number }>('SELECT count(*)::int AS n FROM follows');
  if (rows[0]!.n > 0) return;

  try {
    const users = await estante.users([1, 2, 3]);
    if (users.length < 3) {
      console.log('[ms-social] seed: usuários de exemplo não encontrados no ms-estante, pulando.');
      return;
    }
  } catch (err) {
    console.warn('[ms-social] seed: ms-estante indisponível, pulando.', (err as Error).message);
    return;
  }

  for (const [follower, followed] of DEMO_FOLLOWS) {
    await pool.query('INSERT INTO follows (follower_id, followed_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [
      follower,
      followed,
    ]);
  }
  console.log(`[ms-social] seed: ${DEMO_FOLLOWS.length} relações de exemplo criadas.`);
}
