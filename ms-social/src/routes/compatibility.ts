import { Router } from 'express';
import { z } from 'zod';
import { estante } from '../clients/estante.js';
import { compatibility } from '../services/compatibility.js';

export const compatibilityRouter = Router();

const id = z.coerce.number().int().positive();

async function compare(a: number, b: number) {
  const [tasteA, tasteB] = await Promise.all([estante.taste(a), estante.taste(b)]);
  const result = compatibility(tasteA, tasteB);

  return {
    users: [
      { id: tasteA.user_id, name: tasteA.name, discs_count: tasteA.discs_count },
      { id: tasteB.user_id, name: tasteB.name, discs_count: tasteB.discs_count },
    ],
    ...result,
    method: 'Jaccard (interseção / união), artistas e gêneros combinados pelos pesos',
  };
}

/** Eu x outro usuário. */
compatibilityRouter.get('/:userId', async (req, res) => {
  const other = id.parse(req.params.userId);
  res.json(await compare(req.user.id, other));
});

/** Quaisquer dois usuários. */
compatibilityRouter.get('/:userA/:userB', async (req, res) => {
  res.json(await compare(id.parse(req.params.userA), id.parse(req.params.userB)));
});
