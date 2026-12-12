import { Router } from 'express';
import { getDummyHash, hashPassword, verifyPassword } from '../auth/password.js';
import { loginSchema, registerSchema } from '../auth/schemas.js';
import { signToken } from '../auth/token.js';
import { prisma } from '../lib/prisma.js';
import { authenticate, getUserId } from '../middleware/authenticate.js';
import { authRateLimit } from '../middleware/rate-limit.js';
import { AppError } from '../utils/app-error.js';

export const authRouter = Router();

const publicUser = { id: true, name: true, email: true, createdAt: true } as const;

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'P2002'
  );
}

authRouter.post('/register', authRateLimit, async (req, res) => {
  const { name, email, password } = registerSchema.parse(req.body);
  const passwordHash = await hashPassword(password);

  try {
    const user = await prisma.user.create({
      data: { name, email, passwordHash },
      select: publicUser,
    });
    res.status(201).json({ user, token: signToken(user.id) });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError(409, 'An account with this email already exists', 'EMAIL_TAKEN');
    }
    throw error;
  }
});

authRouter.post('/login', authRateLimit, async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);

  const user = await prisma.user.findUnique({ where: { email } });
  const valid = await verifyPassword(
    password,
    user?.passwordHash ?? (await getDummyHash()),
  );

  if (!user || !valid) {
    throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  }

  res.json({
    user: { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt },
    token: signToken(user.id),
  });
});

authRouter.get('/me', authenticate, async (_req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: getUserId(res) },
    select: publicUser,
  });

  if (!user) {
    throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  res.json({ user });
});
