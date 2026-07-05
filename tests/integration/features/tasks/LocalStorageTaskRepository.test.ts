import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LocalStorageTaskRepository } from '@/features/tasks/repository/LocalStorageTaskRepository';
import { RepositoryError } from '@/features/tasks/repository/errors';
import type { Task } from '@/features/tasks/types';

const KEY = 'todo-app:tasks:v1';

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: crypto.randomUUID(),
    title: 'sample',
    description: '',
    completed: false,
    priority: 'medium',
    dueDate: null,
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

describe('LocalStorageTaskRepository', () => {
  let repo: LocalStorageTaskRepository;

  beforeEach(() => {
    localStorage.clear();
    repo = new LocalStorageTaskRepository();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('returns empty list when storage empty', async () => {
    const list = await repo.list();
    expect(list).toEqual([]);
  });

  it('lists sorted DESC by createdAt', async () => {
    const older = makeTask({ id: 'old', createdAt: '2024-01-01T00:00:00.000Z' });
    const newer = makeTask({ id: 'new', createdAt: '2025-01-01T00:00:00.000Z' });
    localStorage.setItem(KEY, JSON.stringify({ version: 1, tasks: [older, newer] }));

    const list = await repo.list();
    expect(list.map((t) => t.id)).toEqual(['new', 'old']);
  });

  it('creates and persists task', async () => {
    const task = await repo.create({ title: 'buy milk', description: '2L' });
    expect(task.id).toBeTruthy();
    expect(task.title).toBe('buy milk');
    expect(task.description).toBe('2L');
    expect(task.completed).toBe(false);

    const list = await repo.list();
    expect(list).toHaveLength(1);
    expect(list[0]!.id).toBe(task.id);
  });

  it('get returns null when not found', async () => {
    expect(await repo.get('does-not-exist')).toBeNull();
  });

  it('get throws INVALID_ID for empty id', async () => {
    await expect(repo.get('')).rejects.toBeInstanceOf(RepositoryError);
    await expect(repo.get('')).rejects.toMatchObject({ code: 'INVALID_ID' });
  });

  it('update toggles completed', async () => {
    const created = await repo.create({ title: 'x' });
    const updated = await repo.update(created.id, { completed: true });
    expect(updated.completed).toBe(true);
    const fetched = await repo.get(created.id);
    expect(fetched?.completed).toBe(true);
  });

  it('update throws NOT_FOUND for missing id', async () => {
    await expect(repo.update('missing', { completed: true })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('delete removes the task', async () => {
    const created = await repo.create({ title: 'x' });
    await repo.delete(created.id);
    expect(await repo.get(created.id)).toBeNull();
  });

  it('delete is idempotent for missing id', async () => {
    await expect(repo.delete('missing')).resolves.toBeUndefined();
  });

  it('throws STORAGE_UNAVAILABLE when read fails', async () => {
    const failing = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {},
      removeItem: () => {},
      clear: () => {},
      key: () => null,
      length: 0,
    } as unknown as Storage;
    const r = new LocalStorageTaskRepository(failing);
    await expect(r.list()).rejects.toMatchObject({ code: 'STORAGE_UNAVAILABLE' });
  });

  it('throws STORAGE_WRITE_FAILED when write fails', async () => {
    const failing = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {},
      clear: () => {},
      key: () => null,
      length: 0,
    } as unknown as Storage;
    const r = new LocalStorageTaskRepository(failing);
    await expect(r.create({ title: 'x' })).rejects.toMatchObject({
      code: 'STORAGE_WRITE_FAILED',
    });
  });

  it('resets when stored JSON is corrupted', async () => {
    localStorage.setItem(KEY, 'not-json');
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const list = await repo.list();
    expect(list).toEqual([]);
    spy.mockRestore();
  });
});
