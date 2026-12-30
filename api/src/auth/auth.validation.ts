import { z } from 'zod';

const credentialsSchema = z
  .object({
    email: z.string().trim().email().max(254),
    password: z
      .string()
      .min(8)
      .refine((password) => Buffer.byteLength(password, 'utf8') <= 72),
  })
  .strict();

export const signupSchema = credentialsSchema.extend({
  name: z.string().trim().min(1).max(100),
});

export const signinSchema = credentialsSchema;
