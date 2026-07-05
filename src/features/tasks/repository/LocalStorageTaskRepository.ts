import { compareTasks } from '../sorting';
import type { CreateTaskInput, Task, UpdateTaskInput } from '../types';
import { RepositoryError } from './errors';
import type { TaskRepository } from './TaskRepository';

const STORAGE_KEY = 'todo-app:tasks:v1';

interface StorageSchemaV2 {
  version: 2;
  tasks: Task[];
}

interface StorageSchemaV1 {
  version: 1;
  tasks: Array<Omit<Task, 'priority' | 'dueDate'>>;
}

const EMPTY_V2: StorageSchemaV2 = { version: 2, tasks: [] };

function isV2(value: unknown): value is StorageSchemaV2 {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Partial<StorageSchemaV2>;
  return v.version === 2 && Array.isArray(v.tasks);
}

function isV1(value: unknown): value is StorageSchemaV1 {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Partial<StorageSchemaV1>;
  return v.version === 1 && Array.isArray(v.tasks);
}

function migrate(raw: unknown): StorageSchemaV2 {
  if (isV2(raw)) return raw;
  if (isV1(raw)) {
    return {
      version: 2,
      tasks: raw.tasks.map((t) => ({
        ...t,
        priority: 'medium' as const,
        dueDate: null,
      })),
    };
  }
  return { ...EMPTY_V2, tasks: [] };
}

export class LocalStorageTaskRepository implements TaskRepository {
  private readonly storage: Storage;
  private readonly key: string;
  private readonly listeners = new Set<() => void>();
  private readonly onStorage: (e: StorageEvent) => void;

  constructor(storage: Storage = globalThis.localStorage, key: string = STORAGE_KEY) {
    this.storage = storage;
    this.key = key;
    this.onStorage = (e: StorageEvent) => {
      if (e.key === this.key) this.notify();
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', this.onStorage);
    }
  }

  async list(): Promise<Task[]> {
    return this.readSync();
  }

  /** Synchronous read for useSyncExternalStore (localStorage is sync). */
  readSync(): Task[] {
    const schema = this.readSchema();
    return [...schema.tasks].sort(compareTasks);
  }

  async get(id: string): Promise<Task | null> {
    if (typeof id !== 'string' || id.length === 0) {
      throw new RepositoryError('INVALID_ID', `Invalid id: ${id}`);
    }
    const schema = this.readSchema();
    return schema.tasks.find((t) => t.id === id) ?? null;
  }

  async create(input: CreateTaskInput): Promise<Task> {
    const now = new Date().toISOString();
    const task: Task = {
      id: crypto.randomUUID(),
      title: input.title,
      description: input.description ?? '',
      completed: false,
      priority: input.priority ?? 'medium',
      dueDate: input.dueDate ?? null,
      createdAt: now,
    };
    const schema = this.readSchema();
    schema.tasks.push(task);
    this.writeSchema(schema);
    this.notify();
    return task;
  }

  async update(id: string, patch: UpdateTaskInput): Promise<Task> {
    const schema = this.readSchema();
    const idx = schema.tasks.findIndex((t) => t.id === id);
    if (idx === -1) throw new RepositoryError('NOT_FOUND', `Task not found: ${id}`);
    const prev = schema.tasks[idx]!;
    const updated: Task = {
      id: prev.id,
      createdAt: prev.createdAt,
      title: patch.title ?? prev.title,
      description: patch.description ?? prev.description,
      completed: patch.completed ?? prev.completed,
      priority: patch.priority ?? prev.priority,
      dueDate: patch.dueDate ?? prev.dueDate,
    };
    schema.tasks[idx] = updated;
    this.writeSchema(schema);
    this.notify();
    return updated;
  }

  async delete(id: string): Promise<void> {
    const schema = this.readSchema();
    schema.tasks = schema.tasks.filter((t) => t.id !== id);
    this.writeSchema(schema);
    this.notify();
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private notify() {
    this.listeners.forEach((l) => l());
  }

  private readSchema(): StorageSchemaV2 {
    let raw: string | null;
    try {
      raw = this.storage.getItem(this.key);
    } catch {
      throw new RepositoryError('STORAGE_UNAVAILABLE', 'Failed to read from storage');
    }
    if (raw === null) return { ...EMPTY_V2, tasks: [] };
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch (err) {
      console.warn(`[LocalStorageTaskRepository] JSON parse failed:`, err);
      return { ...EMPTY_V2, tasks: [] };
    }
    const migrated = migrate(parsed);
    // Persist upgrade if we migrated from v1
    if (isV1(parsed)) {
      try {
        this.storage.setItem(this.key, JSON.stringify(migrated));
      } catch {
        /* best-effort */
      }
    }
    return migrated;
  }

  private writeSchema(schema: StorageSchemaV2): void {
    try {
      this.storage.setItem(this.key, JSON.stringify(schema));
    } catch (err) {
      throw new RepositoryError('STORAGE_WRITE_FAILED', `Write failed: ${(err as Error).message}`);
    }
  }
}
