import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Prisma } from '../generated/prisma/client.ts';
import { prisma } from '../db.ts';
import { config } from '../config.ts';
import type { AuthenticatedUser } from './auth.types.ts';

const saltRounds = 12;

export class DuplicateEmailError extends Error {}

export async function createUser(
  name: string,
  email: string,
  password: string,
) {
  const passwordHash = await bcrypt.hash(password, saltRounds);

  try {
    return await prisma.user.create({
      data: { name, email: email.toLowerCase(), passwordHash },
      select: { id: true, name: true, email: true, createdAt: true },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new DuplicateEmailError(
        'An account with this email already exists',
      );
    }
    throw error;
  }
}

export async function authenticateUser(email: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return null;
  }

  const authenticatedUser: AuthenticatedUser = {
    id: user.id,
    name: user.name,
    email: user.email,
  };
  const token = jwt.sign(
    { name: authenticatedUser.name, email: authenticatedUser.email },
    config.jwtSecret,
    {
      subject: authenticatedUser.id,
      expiresIn: '1d',
    },
  );

  return { user: authenticatedUser, token };
}
