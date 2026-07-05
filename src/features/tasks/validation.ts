import { z } from 'zod';
import type { UpdateTaskInput, Priority } from './types';

export const TITLE_MAX = 200;
export const DESCRIPTION_MAX = 10_000;
export const PRIORITIES = ['low', 'medium', 'high'] as const;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'error.titleEmpty').max(TITLE_MAX, 'error.titleTooLong'),
  description: z.string().max(DESCRIPTION_MAX, 'error.descriptionTooLong').optional().default(''),
  priority: z.enum(PRIORITIES).default('medium'),
  dueDate: z
    .union([z.string().regex(DATE_RE), z.null()])
    .optional()
    .default(null),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(1, 'error.titleEmpty').max(TITLE_MAX, 'error.titleTooLong').optional(),
  description: z.string().max(DESCRIPTION_MAX, 'error.descriptionTooLong').optional(),
  completed: z.boolean().optional(),
  priority: z.enum(PRIORITIES).optional(),
  dueDate: z.union([z.string().regex(DATE_RE), z.null()]).optional(),
});

export type ValidationResult<T> = { ok: true; data: T } | { ok: false; field: string; code: string };

export interface ValidatedCreate {
  title: string;
  description: string;
  priority: Priority;
  dueDate: string | null;
}

function issueToResult(issue: z.ZodIssue | undefined): ValidationResult<never> {
  if (!issue) return { ok: false, field: 'unknown', code: 'error.unknown' };
  return {
    ok: false,
    field: issue.path[0]?.toString() ?? 'unknown',
    code: typeof issue.message === 'string' ? issue.message : 'error.unknown',
  };
}

export function validateCreate(input: {
  title: string;
  description?: string;
  priority?: Priority;
  dueDate?: string | null;
}): ValidationResult<ValidatedCreate> {
  const parsed = createTaskSchema.safeParse(input);
  if (!parsed.success) return issueToResult(parsed.error.issues[0]);
  return { ok: true, data: parsed.data as ValidatedCreate };
}

export function validateUpdate(input: UpdateTaskInput): ValidationResult<UpdateTaskInput> {
  const parsed = updateTaskSchema.safeParse(input);
  if (!parsed.success) return issueToResult(parsed.error.issues[0]);
  return { ok: true, data: parsed.data as UpdateTaskInput };
}
