import { describe, expect, it } from 'vitest';
import { compareTasks, dueDateStatus, todayLocalDate } from '@/features/tasks/sorting';
import type { Task } from '@/features/tasks/types';

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: crypto.randomUUID(),
    title: 'sample',
    description: '',
    completed: false,
    priority: 'medium',
    dueDate: null,
    createdAt: '2026-07-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('compareTasks', () => {
  it('orders high before medium before low', () => {
    const high = makeTask({ id: 'h', priority: 'high', createdAt: '2026-07-03T00:00:00.000Z' });
    const med = makeTask({ id: 'm', priority: 'medium', createdAt: '2026-07-02T00:00:00.000Z' });
    const low = makeTask({ id: 'l', priority: 'low', createdAt: '2026-07-01T00:00:00.000Z' });
    const sorted = [low, med, high].sort(compareTasks);
    expect(sorted.map((t) => t.id)).toEqual(['h', 'm', 'l']);
  });

  it('within same priority, sorts createdAt DESC', () => {
    const older = makeTask({ id: 'old', priority: 'medium', createdAt: '2026-01-01T00:00:00.000Z' });
    const newer = makeTask({ id: 'new', priority: 'medium', createdAt: '2026-06-01T00:00:00.000Z' });
    const sorted = [older, newer].sort(compareTasks);
    expect(sorted.map((t) => t.id)).toEqual(['new', 'old']);
  });

  it('priority dominates even when createdAt differs wildly', () => {
    const highOld = makeTask({ id: 'ho', priority: 'high', createdAt: '2020-01-01T00:00:00.000Z' });
    const lowNew = makeTask({ id: 'ln', priority: 'low', createdAt: '2026-07-04T00:00:00.000Z' });
    const sorted = [lowNew, highOld].sort(compareTasks);
    expect(sorted[0]!.id).toBe('ho');
  });
});

describe('dueDateStatus', () => {
  it('returns none when dueDate is null', () => {
    expect(dueDateStatus(null, false)).toBe('none');
  });
  it('returns normal when completed regardless of date', () => {
    const past = '2020-01-01';
    expect(dueDateStatus(past, true)).toBe('normal');
  });
  it('returns overdue when dueDate < today and not completed', () => {
    const today = todayLocalDate();
    const past = '2020-01-01';
    expect(dueDateStatus(past, false)).toBe('overdue');
    expect(today).not.toBe(past);
  });
  it('returns today when dueDate === today and not completed', () => {
    const today = todayLocalDate();
    expect(dueDateStatus(today, false)).toBe('today');
  });
  it('returns normal for future date', () => {
    expect(dueDateStatus('2099-12-31', false)).toBe('normal');
  });
});
