import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { zhCN } from '@/i18n/zh-CN';
import { useReporter } from '@/features/tasks/observability/ReporterContext';
import { useToast } from '@/components/Toast';
import { RepositoryError } from '../repository/errors';
import { LocalStorageTaskRepository } from '../repository/LocalStorageTaskRepository';
import type { TaskRepository } from '../repository/TaskRepository';
import type { CreateTaskInput, Task, UpdateTaskInput } from '../types';
import { validateCreate, validateUpdate } from '../validation';

export type Filter = 'all' | 'pending' | 'completed';
export type TasksError = 'LOAD_FAILED' | 'NONE';

type CreateResult = { ok: true; task: Task } | { ok: false; fieldErrors: Record<string, string> };
type UpdateResult = {
  ok: true;
  task: Task;
} | { ok: false; fieldErrors: Record<string, string>; notFound?: boolean };

interface UseTasksResult {
  tasks: Task[];
  visibleTasks: Task[];
  filter: Filter;
  setFilter: (f: Filter) => void;
  loading: boolean;
  error: TasksError;
  createTask: (input: CreateTaskInput) => Promise<CreateResult>;
  updateTask: (id: string, patch: UpdateTaskInput) => Promise<UpdateResult>;
  toggleComplete: (id: string) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  getTask: (id: string) => Task | null;
}

function applyFilter(tasks: Task[], filter: Filter): Task[] {
  if (filter === 'all') return tasks;
  return tasks.filter((t) => (filter === 'pending' ? !t.completed : t.completed));
}

export function useTasks(repoOverride?: TaskRepository): UseTasksResult {
  const repoRef = useRef<TaskRepository | null>(null);
  if (repoRef.current === null) {
    repoRef.current = repoOverride ?? new LocalStorageTaskRepository();
  }
  const repo = repoRef.current;
  const { showToast } = useToast();
  const reporter = useReporter();

  const cacheRef = useRef<Task[] | null>(null);

  const subscribe = useMemo(
    () => (listener: () => void) =>
      repo.subscribe(() => {
        cacheRef.current = null;
        listener();
      }),
    [repo],
  );

  const getSnapshot = useCallback((): Task[] => {
    if (cacheRef.current === null) {
      cacheRef.current = repo instanceof LocalStorageTaskRepository ? repo.readSync() : [];
    }
    return cacheRef.current;
  }, [repo]);

  const rawTasks = useSyncExternalStore(subscribe, getSnapshot, () => [] as Task[]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<TasksError>('NONE');
  const [filter, setFilter] = useState<Filter>('all');

  useEffect(() => {
    let cancelled = false;
    repo
      .list()
      .then((list) => {
        if (cancelled) return;
        cacheRef.current = list;
        setError('NONE');
      })
      .catch((err) => {
        if (cancelled) return;
        setError('LOAD_FAILED');
        showToast(zhCN.toast.loadFailed, 'error');
        reporter.error(err instanceof Error ? err : new Error(String(err)));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [repo, reporter, showToast]);

  const tasks = useMemo(() => rawTasks, [rawTasks]);
  const visibleTasks = useMemo(() => applyFilter(tasks, filter), [tasks, filter]);

  const createTask = useCallback(
    async (input: CreateTaskInput): Promise<CreateResult> => {
      const v = validateCreate(input);
      if (!v.ok) return { ok: false, fieldErrors: { [v.field]: v.code } };
      try {
        const task = await repo.create(v.data);
        reporter.event('task.created', {
          taskId: task.id,
          priority: task.priority,
          hasDueDate: !!task.dueDate,
        });
        showToast(zhCN.toast.createSuccess, 'success');
        return { ok: true, task };
      } catch (err) {
        reporter.error(err instanceof Error ? err : new Error(String(err)));
        showToast(zhCN.toast.createFailed, 'error');
        return { ok: false, fieldErrors: {} };
      }
    },
    [repo, reporter, showToast],
  );

  const updateTask = useCallback(
    async (id: string, patch: UpdateTaskInput): Promise<UpdateResult> => {
      const v = validateUpdate(patch);
      if (!v.ok) return { ok: false, fieldErrors: { [v.field]: v.code } };
      try {
        const task = await repo.update(id, v.data);
        reporter.event('task.updated', { taskId: id, fields: Object.keys(patch) });
        showToast(zhCN.toast.updateSuccess, 'success');
        return { ok: true, task };
      } catch (err) {
        if (err instanceof RepositoryError && err.code === 'NOT_FOUND') {
          reporter.error(err);
          showToast(zhCN.toast.taskDeletedElsewhere, 'error');
          return { ok: false, fieldErrors: {}, notFound: true };
        }
        reporter.error(err instanceof Error ? err : new Error(String(err)));
        showToast(zhCN.toast.updateFailed, 'error');
        return { ok: false, fieldErrors: {} };
      }
    },
    [repo, reporter, showToast],
  );

  const toggleComplete = useCallback(
    async (id: string) => {
      const current = tasks.find((t) => t.id === id);
      if (!current) return;
      const nextCompleted = !current.completed;
      try {
        await repo.update(id, { completed: nextCompleted });
        reporter.event(nextCompleted ? 'task.completed' : 'task.uncompleted', { taskId: id });
        showToast(nextCompleted ? zhCN.toast.completeOn : zhCN.toast.completeOff, 'success');
      } catch (err) {
        reporter.error(err instanceof Error ? err : new Error(String(err)));
        showToast(zhCN.toast.updateFailed, 'error');
      }
    },
    [repo, tasks, reporter, showToast],
  );

  const deleteTask = useCallback(
    async (id: string) => {
      try {
        await repo.delete(id);
        reporter.event('task.deleted', { taskId: id });
        showToast(zhCN.toast.deleteSuccess, 'success');
      } catch (err) {
        reporter.error(err instanceof Error ? err : new Error(String(err)));
        showToast(zhCN.toast.deleteFailed, 'error');
      }
    },
    [repo, reporter, showToast],
  );

  const getTask = useCallback((id: string) => tasks.find((t) => t.id === id) ?? null, [tasks]);

  return useMemo(
    () => ({
      tasks,
      visibleTasks,
      filter,
      setFilter,
      loading,
      error,
      createTask,
      updateTask,
      toggleComplete,
      deleteTask,
      getTask,
    }),
    [tasks, visibleTasks, filter, loading, error, createTask, updateTask, toggleComplete, deleteTask, getTask],
  );
}
