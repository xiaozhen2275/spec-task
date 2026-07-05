import { useCallback, useEffect, useState } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { FilterTabs } from '@/components/FilterTabs';
import { ToastProvider } from '@/components/Toast';
import { zhCN } from '@/i18n/zh-CN';
import { ReporterProvider, useReporter } from '@/features/tasks/observability/ReporterContext';
import { ConfirmDialog } from '@/features/tasks/components/ConfirmDialog';
import { TaskDetail } from '@/features/tasks/components/TaskDetail';
import { TaskForm } from '@/features/tasks/components/TaskForm';
import { TaskList } from '@/features/tasks/components/TaskList';
import { useTasks } from '@/features/tasks/hooks/useTasks';

type View =
  | { type: 'create' }
  | { type: 'detail'; id: string }
  | { type: 'edit'; id: string };

export default function App() {
  return (
    <ToastProvider>
      <ReporterProvider>
        <AppContent />
      </ReporterProvider>
    </ToastProvider>
  );
}

function AppContent() {
  const {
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
  } = useTasks();
  const reporter = useReporter();

  const [view, setView] = useState<View>({ type: 'create' });
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  // Cross-tab safety: if the task we are viewing/editing gets removed, return to create.
  useEffect(() => {
    if (view.type === 'create') return;
    const exists = tasks.some((t) => t.id === view.id);
    if (!exists) {
      setView({ type: 'create' });
    }
  }, [tasks, view]);

  // Global error + unhandled rejection listeners (FR-037).
  useEffect(() => {
    const onError = (e: ErrorEvent) => {
      reporter.error(e.error instanceof Error ? e.error : new Error(e.message));
    };
    const onRejection = (e: PromiseRejectionEvent) => {
      reporter.error(e.reason instanceof Error ? e.reason : new Error(String(e.reason)));
    };
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, [reporter]);

  const selectedTask = view.type === 'create' ? null : getTask(view.id);
  const pendingDeleteTask = pendingDeleteId ? getTask(pendingDeleteId) : null;

  const handleCreate = useCallback(
    async (input: Parameters<typeof createTask>[0]) => {
      const r = await createTask(input);
      if (r.ok) return { ok: true } as const;
      return { ok: false, fieldErrors: r.fieldErrors } as const;
    },
    [createTask],
  );

  const handleEdit = useCallback((id: string) => setView({ type: 'edit', id }), []);

  const handleSaveEdit = useCallback(
    async (input: Parameters<typeof updateTask>[1]) => {
      if (view.type !== 'edit') return { ok: true } as const;
      const r = await updateTask(view.id, input);
      if (r.ok) {
        setView({ type: 'detail', id: view.id });
        return { ok: true } as const;
      }
      if (r.notFound) {
        setView({ type: 'create' });
      }
      return { ok: false, fieldErrors: r.fieldErrors } as const;
    },
    [updateTask, view],
  );

  const handleDeleteRequest = useCallback((id: string) => setPendingDeleteId(id), []);
  const handleDeleteCancel = useCallback(() => setPendingDeleteId(null), []);
  const handleDeleteConfirm = useCallback(async () => {
    if (!pendingDeleteId) return;
    const id = pendingDeleteId;
    setPendingDeleteId(null);
    if (view.type !== 'create' && view.id === id) setView({ type: 'create' });
    await deleteTask(id);
  }, [pendingDeleteId, view, deleteTask]);

  return (
    <main
      data-testid="app-main"
      className="mx-auto max-w-5xl px-4 py-6 md:grid md:grid-cols-[minmax(280px,2fr)_3fr] md:gap-6"
    >
      <header className="mb-4 md:col-span-2 md:mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{zhCN.app.title}</h1>
        <p className="text-sm text-muted">{zhCN.app.subtitle}</p>
      </header>

      <section
        data-testid="left-panel"
        aria-label={zhCN.list.title}
        className="flex flex-col gap-3 md:max-h-[calc(100vh-150px)] md:overflow-y-auto"
      >
        <FilterTabs value={filter} onChange={setFilter} />
        {filter !== 'all' && visibleTasks.length === 0 && !loading && error === 'NONE' ? (
          <EmptyState icon={zhCN.empty.icon} message={zhCN.empty[filter]} />
        ) : (
          <TaskList
            tasks={tasks}
            visibleTasks={visibleTasks}
            filter={filter}
            loading={loading}
            loadFailed={error === 'LOAD_FAILED'}
            selectedId={view.type === 'create' ? null : view.id}
            onToggle={toggleComplete}
            onDelete={handleDeleteRequest}
            onOpenDetail={(id) => setView({ type: 'detail', id })}
          />
        )}
      </section>

      <section
        data-testid="right-panel"
        aria-label={zhCN.detail.titleHeading}
        className="mt-4 md:mt-0 md:max-h-[calc(100vh-150px)] md:overflow-y-auto"
      >
        {view.type === 'create' ? (
          <TaskForm onSubmit={handleCreate} />
        ) : view.type === 'detail' ? (
          <TaskDetail
            task={selectedTask}
            onEdit={handleEdit}
            onToggle={toggleComplete}
            onDelete={handleDeleteRequest}
            onBack={() => setView({ type: 'create' })}
          />
        ) : (
          <TaskForm
            mode="edit"
            initialTask={selectedTask ?? undefined}
            onSubmit={handleSaveEdit}
            onCancel={() => setView({ type: 'detail', id: view.id })}
          />
        )}
      </section>

      <ConfirmDialog
        task={pendingDeleteTask}
        onConfirm={handleDeleteConfirm}
        onCancel={handleDeleteCancel}
      />
    </main>
  );
}
