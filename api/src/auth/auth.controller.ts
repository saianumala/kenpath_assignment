import type { NextFunction, Request, Response } from 'express';
import { config } from '../config.ts';
import {
  authenticateUser,
  createUser,
  DuplicateEmailError,
} from './auth.service.ts';
import { signinSchema, signupSchema } from './auth.validation.ts';

const cookieName = 'token';
const cookieMaxAge = 24 * 60 * 60 * 1000;

export async function signup(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error:
        'Invalid email or password; password must be at least 8 characters and at most 72 bytes',
    });
    return;
  }

  try {
    const user = await createUser(
      parsed.data.name,
      parsed.data.email,
      parsed.data.password,
    );
    res.status(201).json({ user });
  } catch (error) {
    if (error instanceof DuplicateEmailError) {
      res.status(409).json({ error: error.message });
      return;
    }
    next(error);
  }
}

export async function signin(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const parsed = signinSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid email or password' });
    return;
  }

  try {
    const result = await authenticateUser(
      parsed.data.email,
      parsed.data.password,
    );
    if (!result) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    res.cookie(cookieName, result.token, {
      httpOnly: true,
      secure: config.isProduction,
      sameSite: 'lax',
      path: '/',
      maxAge: cookieMaxAge,
    });
    res.status(200).json({ user: result.user });
  } catch (error) {
    next(error);
  }
}

export function getCurrentUser(req: Request, res: Response): void {
  res.status(200).json({ user: req.user });
}

export function logout(_req: Request, res: Response): void {
  res.clearCookie(cookieName, {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: 'lax',
    path: '/',
  });
  res.status(204).end();
}
