import { Router } from 'express';
import { z } from 'zod';
import { estante, withUsers } from '../clients/estante.js';
import { pool } from '../db.js';
import { HttpError } from '../errors.js';

export const followsRouter = Router();

const userIdParam = z.object({ userId: z.coerce.number().int().positive() });

/** Seguir alguém. Idempotente: seguir de novo não dá erro. */
followsRouter.post('/:userId', async (req, res) => {
  const { userId } = userIdParam.parse(req.params);

  if (userId === req.user.id) throw new HttpError(422, 'Você não pode seguir a si mesmo.');

  const [target] = await estante.users([userId]);
  if (!target) throw new HttpError(404, 'Usuário não encontrado.');

  const { rowCount } = await pool.query(
    `INSERT INTO follows (follower_id, followed_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
    [req.user.id, userId],
  );

  res.status(rowCount ? 201 : 200).json({ following: true, user: target });
});

/** Deixar de seguir. */
followsRouter.delete('/:userId', async (req, res) => {
  const { userId } = userIdParam.parse(req.params);
  await pool.query('DELETE FROM follows WHERE follower_id = $1 AND followed_id = $2', [req.user.id, userId]);
  res.status(204).end();
});

/** Quem eu sigo. */
followsRouter.get('/following', async (req, res) => {
  const { rows } = await pool.query<{ user_id: number; since: string }>(
    `SELECT followed_id AS user_id, created_at AS since FROM follows
     WHERE follower_id = $1 ORDER BY created_at DESC`,
    [req.user.id],
  );
  res.json({ data: await withUsers(rows) });
});

/** Quem me segue. */
followsRouter.get('/followers', async (req, res) => {
  const { rows } = await pool.query<{ user_id: number; since: string }>(
    `SELECT follower_id AS user_id, created_at AS since FROM follows
     WHERE followed_id = $1 ORDER BY created_at DESC`,
    [req.user.id],
  );
  res.json({ data: await withUsers(rows) });
});

/** Resumo para a tela de perfil: contagens e se eu sigo / sou seguido por essa pessoa. */
followsRouter.get('/status/:userId', async (req, res) => {
  const { userId } = userIdParam.parse(req.params);
  const { rows } = await pool.query<{
    followers: number;
    following: number;
    i_follow: boolean;
    follows_me: boolean;
  }>(
    `SELECT
       (SELECT count(*)::int FROM follows WHERE followed_id = $1) AS followers,
       (SELECT count(*)::int FROM follows WHERE follower_id = $1) AS following,
       EXISTS (SELECT 1 FROM follows WHERE follower_id = $2 AND followed_id = $1) AS i_follow,
       EXISTS (SELECT 1 FROM follows WHERE follower_id = $1 AND followed_id = $2) AS follows_me`,
    [userId, req.user.id],
  );
  res.json({ user_id: userId, ...rows[0] });
});

/** Ids de quem o usuário segue (usado pelo feed e pelas recomendações). */
export async function followingIds(userId: number): Promise<number[]> {
  const { rows } = await pool.query<{ id: number }>(
    'SELECT followed_id AS id FROM follows WHERE follower_id = $1',
    [userId],
  );
  return rows.map((r) => r.id);
}
