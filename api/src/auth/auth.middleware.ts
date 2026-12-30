import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config.ts';

export const requireAuth: RequestHandler = (req, res, next) => {
  const token: unknown = req.cookies?.token;
  if (typeof token !== 'string' || token.length === 0) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    if (
      typeof payload !== 'object' ||
      typeof payload.sub !== 'string' ||
      typeof payload.name !== 'string' ||
      typeof payload.email !== 'string'
    ) {
      res
        .status(401)
        .json({ error: 'Invalid or expired authentication token' });
      return;
    }

    req.user = {
      id: payload.sub,
      name: payload.name,
      email: payload.email,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
};
