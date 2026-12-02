import { Router } from 'express';
import { z } from 'zod';
import { estante } from '../clients/estante.js';
import { followingIds } from './follows.js';

export const feedRouter = Router();

const query = z.object({ limit: z.coerce.number().int().min(1).max(100).default(30) });

/** Opiniões mais recentes de quem eu sigo (os dados vêm do ms-estante). */
feedRouter.get('/', async (req, res) => {
  const { limit } = query.parse(req.query);
  const ids = await followingIds(req.user.id);
  const data = await estante.opinions(ids, limit);
  res.json({ data, following_count: ids.length });
});
