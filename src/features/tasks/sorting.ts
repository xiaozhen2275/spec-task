import type { Priority, Task } from './types';

export const PRIORITY_WEIGHT: Record<Priority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function compareTasks(a: Task, b: Task): number {
  const byPriority = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
  if (byPriority !== 0) return byPriority;
  return b.createdAt.localeCompare(a.createdAt);
}

export function todayLocalDate(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export type DueStatus = 'none' | 'normal' | 'today' | 'overdue';

export function dueDateStatus(dueDate: string | null, completed: boolean, now: Date = new Date()): DueStatus {
  if (!dueDate) return 'none';
  if (completed) return 'normal';
  const today = todayLocalDate(now);
  if (dueDate < today) return 'overdue';
  if (dueDate === today) return 'today';
  return 'normal';
}
