import { estante } from './clients/estante.js';
import { pool } from './db.js';
import { shiftWeek, weekStart } from './services/week.js';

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

  await seedRecommendations();
}

/**
 * Recomendações de exemplo: [usuário, semanas atrás (0 = esta), trecho do título, bilhete].
 * A Ana fica sem recomendação na semana atual, para dar para criar uma na demonstração.
 */
const DEMO_RECOMMENDATIONS: [number, number, string, string | null][] = [
  [2, 0, 'In Rainbows', 'Pra ouvir de fone, no escuro.'],
  [3, 0, 'Clube Da Esquina', 'Domingo de manhã pede Milton.'],
  [1, 1, 'Os Mutantes', 'Psicodelia pra começar a semana.'],
  [2, 1, 'Os Mutantes', null],
  [3, 1, 'To Pimp A Butterfly', 'Ouça as letras.'],
  [1, 2, 'Transa', 'Disco de exílio que soa como liberdade.'],
  [3, 3, 'Clube Da Esquina', null],
];

/** Minúsculas, sem pontuação: o Deezer devolve, por exemplo, '"Os Mutantes"' com aspas. */
const normalize = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, '').trim();

/** Usa os discos das opiniões de exemplo (que já trazem id do Deezer, título e capa). */
async function seedRecommendations(): Promise<void> {
  const opinions = await estante.opinions([1, 2, 3], 50);
  const current = weekStart();
  let created = 0;

  for (const [userId, weeksAgo, title, note] of DEMO_RECOMMENDATIONS) {
    const disc = opinions
      .map((o) => o.disc as { deezer_album_id: number; title: string; artist: string; cover_url: string | null } | undefined)
      .find((d) => d && normalize(d.title).startsWith(normalize(title)));
    if (!disc) continue;

    const { rowCount } = await pool.query(
      `INSERT INTO weekly_recommendations (user_id, deezer_album_id, title, artist, cover_url, note, week_start)
       VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (user_id, week_start) DO NOTHING`,
      [userId, disc.deezer_album_id, disc.title, disc.artist, disc.cover_url, note, shiftWeek(current, weeksAgo)],
    );
    created += rowCount ?? 0;
  }
  console.log(`[ms-social] seed: ${created} recomendações de exemplo criadas.`);
}
