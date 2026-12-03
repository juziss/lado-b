import { Router } from 'express';
import { z } from 'zod';
import { estante, withUsers } from '../clients/estante.js';
import { pool } from '../db.js';
import { groupByWeek, normalizeWeek, shiftWeek, weekStart } from '../services/week.js';
import { followingIds } from './follows.js';

export const recommendationsRouter = Router();

interface Recommendation {
  id: number;
  user_id: number;
  deezer_album_id: number;
  title: string;
  artist: string;
  cover_url: string | null;
  note: string | null;
  week_start: string;
  created_at: string;
  updated_at: string;
}

const COLUMNS = 'id, user_id, deezer_album_id, title, artist, cover_url, note, week_start, created_at, updated_at';

const createBody = z.object({
  deezer_album_id: z.coerce.number().int().positive(),
  note: z.string().trim().max(500).optional(),
});

const weekQuery = z.object({
  week: z.iso.date().optional(),
});

const userIdParam = z.object({ userId: z.coerce.number().int().positive() });

const historyQuery = z.object({
  weeks: z.coerce.number().int().min(1).max(52).default(8),
});

/**
 * Define a recomendação da semana atual. Só existe uma por usuário por semana:
 * mandar de novo substitui a anterior. Os dados do álbum são conferidos no Deezer
 * (via ms-estante), então o cliente só precisa mandar o id.
 */
recommendationsRouter.post('/', async (req, res) => {
  const body = createBody.parse(req.body ?? {});
  const album = await estante.deezerAlbum(body.deezer_album_id, req.token);
  const week = weekStart();

  const { rows } = await pool.query<Recommendation & { inserted: boolean }>(
    `INSERT INTO weekly_recommendations (user_id, deezer_album_id, title, artist, cover_url, note, week_start)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (user_id, week_start) DO UPDATE SET
       deezer_album_id = EXCLUDED.deezer_album_id,
       title = EXCLUDED.title,
       artist = EXCLUDED.artist,
       cover_url = EXCLUDED.cover_url,
       note = EXCLUDED.note,
       updated_at = now()
     RETURNING ${COLUMNS}, (xmax = 0) AS inserted`,
    [req.user.id, album.id, album.title, album.artist, album.cover_big ?? album.cover, body.note ?? null, week],
  );

  const { inserted, ...recommendation } = rows[0]!;
  res.status(inserted ? 201 : 200).json(recommendation);
});

/** Minha recomendação desta semana (ou null). */
recommendationsRouter.get('/me/current', async (req, res) => {
  const { rows } = await pool.query<Recommendation>(
    `SELECT ${COLUMNS} FROM weekly_recommendations WHERE user_id = $1 AND week_start = $2`,
    [req.user.id, weekStart()],
  );
  res.json({ week_start: weekStart(), data: rows[0] ?? null });
});

/** Apaga minha recomendação desta semana. */
recommendationsRouter.delete('/me/current', async (req, res) => {
  await pool.query('DELETE FROM weekly_recommendations WHERE user_id = $1 AND week_start = $2', [
    req.user.id,
    weekStart(),
  ]);
  res.status(204).end();
});

/** Recomendações de quem eu sigo numa semana (padrão: a atual). */
recommendationsRouter.get('/friends', async (req, res) => {
  const { week } = weekQuery.parse(req.query);
  const weekKey = week ? normalizeWeek(week) : weekStart();
  const ids = await followingIds(req.user.id);

  if (ids.length === 0) {
    res.json({ week_start: weekKey, data: [] });
    return;
  }

  const { rows } = await pool.query<Recommendation>(
    `SELECT ${COLUMNS} FROM weekly_recommendations
     WHERE week_start = $1 AND user_id = ANY($2::bigint[])
     ORDER BY updated_at DESC`,
    [weekKey, ids],
  );
  res.json({ week_start: weekKey, data: await withUsers(rows) });
});

/**
 * Semanas anteriores: as minhas recomendações e as de quem eu sigo hoje,
 * agrupadas por semana (da mais recente para a mais antiga). Não inclui a semana
 * atual, que já aparece em /me/current e /friends. ?weeks=N (1 a 52, padrão 8).
 */
recommendationsRouter.get('/history', async (req, res) => {
  const { weeks } = historyQuery.parse(req.query);
  const current = weekStart();
  const from = shiftWeek(current, weeks);
  const ids = [req.user.id, ...(await followingIds(req.user.id))];

  const { rows } = await pool.query<Recommendation>(
    `SELECT ${COLUMNS} FROM weekly_recommendations
     WHERE user_id = ANY($1::bigint[]) AND week_start >= $2 AND week_start < $3
     ORDER BY week_start DESC, (user_id = $4) DESC, updated_at DESC`,
    [ids, from, current, req.user.id],
  );

  res.json({ current_week: current, from_week: from, data: groupByWeek(await withUsers(rows)) });
});

/** Histórico de recomendações de um usuário (inclusive eu). */
recommendationsRouter.get('/users/:userId', async (req, res) => {
  const { userId } = userIdParam.parse(req.params);
  const { rows } = await pool.query<Recommendation>(
    `SELECT ${COLUMNS} FROM weekly_recommendations WHERE user_id = $1 ORDER BY week_start DESC LIMIT 52`,
    [userId],
  );
  res.json({ data: await withUsers(rows) });
});
