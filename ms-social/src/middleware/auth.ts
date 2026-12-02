import type { RequestHandler } from 'express';
import { estante, type EstanteUser } from '../clients/estante.js';
import { config } from '../config.js';
import { HttpError } from '../errors.js';

declare global {
  namespace Express {
    interface Request {
      user: EstanteUser;
      token: string;
    }
  }
}

/** Cache curto de tokens já validados, para não consultar o ms-estante a cada requisição. */
const cache = new Map<string, { user: EstanteUser; expiresAt: number }>();

/**
 * Exige "Authorization: Bearer <token Sanctum>".
 * O token é validado no ms-estante (GET /api/auth/me).
 */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const header = req.header('authorization') ?? '';
  const [scheme, token] = header.split(' ');

  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    throw new HttpError(401, 'Envie o token no cabeçalho Authorization: Bearer <token>.');
  }

  const now = Date.now();
  const cached = cache.get(token);

  if (cached && cached.expiresAt > now) {
    req.user = cached.user;
  } else {
    req.user = await estante.me(token);
    if (cache.size > 1000) cache.clear();
    cache.set(token, { user: req.user, expiresAt: now + config.authCacheMs });
  }

  req.token = token;
  next();
};
