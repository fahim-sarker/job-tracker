// Keep in sync with the ApplicationStatus enum in server/prisma/schema.prisma
export const STATUSES = ['APPLIED', 'INTERVIEW', 'OFFER', 'REJECTED'] as const;
export type ApplicationStatus = (typeof STATUSES)[number];

export const STATUS_META: Record<
  ApplicationStatus,
  { label: string; short: string; hint: string }
> = {
  APPLIED: { label: 'Applied', short: 'Applied', hint: 'Waiting to hear back' },
  INTERVIEW: { label: 'Interviewing', short: 'Interview', hint: 'Calls and rounds' },
  OFFER: { label: 'Offer', short: 'Offer', hint: 'Negotiate and decide' },
  REJECTED: { label: 'Rejected', short: 'Rejected', hint: 'Learn and move on' },
};

export interface Application {
  id: string;
  company: string;
  role: string;
  status: ApplicationStatus;
  jobUrl: string | null;
  location: string | null;
  salary: number | null;
  notes: string | null;
  appliedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface ApplicationInput {
  company: string;
  role: string;
  status: ApplicationStatus;
  jobUrl: string;
  location: string;
  salary: string;
  notes: string;
  appliedAt: string;
}

export interface Page<T> {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}
