import type { CreateTaskInput, Task, UpdateTaskInput } from '../types';

export interface TaskRepository {
  list(): Promise<Task[]>;
  get(id: string): Promise<Task | null>;
  create(input: CreateTaskInput): Promise<Task>;
  update(id: string, patch: UpdateTaskInput): Promise<Task>;
  delete(id: string): Promise<void>;
  subscribe(listener: () => void): () => void;
}
