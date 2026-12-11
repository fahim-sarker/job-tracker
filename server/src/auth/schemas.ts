import { z } from 'zod';

const email = z.string().trim().toLowerCase().max(254).pipe(z.email());

// bcrypt only uses the first 72 bytes of a password, so longer ones are rejected.
const withinBcryptLimit = (value: string) => Buffer.byteLength(value, 'utf8') <= 72;

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(80),
  email,
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .refine(withinBcryptLimit, 'Password must be at most 72 bytes'),
});

export const loginSchema = z.object({
  email,
  password: z
    .string()
    .min(1, 'Password is required')
    .refine(withinBcryptLimit, 'Password must be at most 72 bytes'),
});
