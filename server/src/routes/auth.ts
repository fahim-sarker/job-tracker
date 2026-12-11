import { Router } from 'express';
import { loginSchema, registerSchema } from '../auth/schemas.js';
import { getDummyHash, hashPassword, verifyPassword } from '../auth/password.js';
import { signToken } from '../auth/token.js';
import { prisma } from '../lib/prisma.js';
import { authRateLimit } from '../middleware/rate-limit.js';
import { AppError } from '../utils/app-error.js';

export const authRouter = Router();

authRouter.use(authRateLimit);

authRouter.post('/register', async (req, res) => {
  const { name, email, password } = registerSchema.parse(req.body);

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError(409, 'An account with this email already exists', 'EMAIL_TAKEN');
  }

  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: { name, email, passwordHash },
    select: { id: true, name: true, email: true },
  });

  res.status(201).json({ token: signToken(user.id), user });
});

authRouter.post('/login', async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);

  const user = await prisma.user.findUnique({ where: { email } });

  // Compare against a dummy hash for unknown emails so response time does not
  // reveal whether an account exists.
  const hash = user?.passwordHash ?? (await getDummyHash());
  const valid = await verifyPassword(password, hash);

  if (!user || !valid) {
    throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  }

  res.json({
    token: signToken(user.id),
    user: { id: user.id, name: user.name, email: user.email },
  });
});
