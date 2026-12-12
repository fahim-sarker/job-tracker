import { z } from 'zod';

// Keep in sync with the ApplicationStatus enum in prisma/schema.prisma
export const APPLICATION_STATUSES = [
  'APPLIED',
  'INTERVIEW',
  'OFFER',
  'REJECTED',
] as const;

const status = z.enum(APPLICATION_STATUSES);

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

// Forms send '' for empty fields. Those are stored as null.
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === '' ? null : value))
    .nullish();

// Only http(s): a `javascript:` link rendered as an href would be an XSS hole.
const jobUrl = z
  .string()
  .trim()
  .max(2048)
  .refine((value) => value === '' || isHttpUrl(value), 'Must be a valid http(s) URL')
  .transform((value) => (value === '' ? null : value))
  .nullish();

const salary = z.number().int().min(0).max(100_000_000).nullish();

const appliedAt = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Invalid date')
  .transform((value) => new Date(value));

const fields = {
  company: z.string().trim().min(1, 'Company is required').max(120),
  role: z.string().trim().min(1, 'Role is required').max(120),
  status,
  jobUrl,
  location: optionalText(120),
  salary,
  notes: optionalText(2000),
  appliedAt: appliedAt.optional(),
};

// The default lives only here. Putting it on the shared fields would make every
// PATCH silently reset the status to APPLIED.
export const createApplicationSchema = z.object({
  ...fields,
  status: status.default('APPLIED'),
});

export const updateApplicationSchema = z
  .object(fields)
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'At least one field is required');

export const listQuerySchema = z.object({
  status: status.optional(),
  search: z.string().trim().max(100).optional(),
  sort: z.enum(['appliedAt', 'createdAt', 'company', 'status']).default('appliedAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type ListQuery = z.infer<typeof listQuerySchema>;

export const idParamSchema = z.object({ id: z.uuid() });
