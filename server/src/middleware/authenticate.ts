import type { RequestHandler, Response } from 'express';
import { verifyToken } from '../auth/token.js';
import { AppError } from '../utils/app-error.js';

export const authenticate: RequestHandler = (req, res, next) => {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : undefined;
  const userId = token ? verifyToken(token) : null;

  if (!userId) {
    next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
    return;
  }

  res.locals.userId = userId;
  next();
};

export function getUserId(res: Response): string {
  const id: unknown = res.locals.userId;
  if (typeof id !== 'string') {
    throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
  }
  return id;
}
