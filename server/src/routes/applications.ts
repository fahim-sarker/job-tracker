import { Router } from 'express';
import {
  createApplicationSchema,
  idParamSchema,
  listQuerySchema,
  updateApplicationSchema,
  type ListQuery,
} from '../applications/schemas.js';
import { prisma } from '../lib/prisma.js';
import { authenticate, getUserId } from '../middleware/authenticate.js';
import { AppError } from '../utils/app-error.js';

export const applicationsRouter = Router();

applicationsRouter.use(authenticate);

// Every lookup includes the userId, so one user can never reach another user's data.
// A foreign id gets the same 404 as a missing one.
async function findOwned(id: string, userId: string) {
  const application = await prisma.application.findFirst({ where: { id, userId } });
  if (!application) {
    throw new AppError(404, 'Application not found', 'NOT_FOUND');
  }
  return application;
}

function buildOrderBy(sort: ListQuery['sort'], order: ListQuery['order']) {
  // The id tie-breaker keeps pagination stable when many rows share the same value.
  const tieBreaker = { id: 'asc' as const };
  switch (sort) {
    case 'company':
      return [{ company: order }, tieBreaker];
    case 'status':
      return [{ status: order }, tieBreaker];
    case 'createdAt':
      return [{ createdAt: order }, tieBreaker];
    default:
      return [{ appliedAt: order }, tieBreaker];
  }
}

applicationsRouter.get('/', async (req, res) => {
  const userId = getUserId(res);
  const { status, search, sort, order, page, limit } = listQuerySchema.parse(req.query);

  const where = {
    userId,
    ...(status ? { status } : {}),
    ...(search
      ? {
          OR: [
            { company: { contains: search, mode: 'insensitive' as const } },
            { role: { contains: search, mode: 'insensitive' as const } },
            { location: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  };

  const [data, total] = await Promise.all([
    prisma.application.findMany({
      where,
      orderBy: buildOrderBy(sort, order),
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.application.count({ where }),
  ]);

  res.json({
    data,
    meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

applicationsRouter.post('/', async (req, res) => {
  const data = createApplicationSchema.parse(req.body);
  const application = await prisma.application.create({
    data: { ...data, userId: getUserId(res) },
  });
  res.status(201).json({ data: application });
});

applicationsRouter.get('/:id', async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const application = await findOwned(id, getUserId(res));
  res.json({ data: application });
});

applicationsRouter.patch('/:id', async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const data = updateApplicationSchema.parse(req.body);
  await findOwned(id, getUserId(res));

  const application = await prisma.application.update({ where: { id }, data });
  res.json({ data: application });
});

applicationsRouter.delete('/:id', async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  await findOwned(id, getUserId(res));

  await prisma.application.delete({ where: { id } });
  res.status(204).send();
});
