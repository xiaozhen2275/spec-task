import { EmptyState } from '@/components/EmptyState';
import { zhCN } from '@/i18n/zh-CN';
import type { FilterValue } from '@/components/FilterTabs';
import type { Task } from '../types';
import { TaskItem } from './TaskItem';

export interface TaskListProps {
  tasks: Task[];
  visibleTasks: Task[];
  filter: FilterValue;
  loading: boolean;
  loadFailed: boolean;
  selectedId?: string | null;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onOpenDetail: (id: string) => void;
}

function emptyMessage(filter: FilterValue): string {
  if (filter === 'pending') return zhCN.empty.pending;
  if (filter === 'completed') return zhCN.empty.completed;
  return zhCN.empty.all;
}

// Resolve ESLint unused warning by exporting the type narrowing helper.
export type { FilterValue };

export function TaskList({
  visibleTasks,
  filter,
  loading,
  loadFailed,
  selectedId,
  onToggle,
  onDelete,
  onOpenDetail,
}: TaskListProps) {
  if (loading) {
    return (
      <div
        data-testid="task-list-loading"
        className="rounded-md border border-gray-200 bg-white p-4 text-center text-sm text-muted"
      >
        {zhCN.loading}
      </div>
    );
  }
  if (loadFailed) {
    return (
      <div
        data-testid="task-list-error"
        className="rounded-md border border-danger bg-red-50 p-4 text-center text-sm text-danger"
      >
        {zhCN.toast.loadFailed}
      </div>
    );
  }
  if (visibleTasks.length === 0) {
    return <EmptyState icon={zhCN.empty.icon} message={emptyMessage(filter)} />;
  }
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-700">{zhCN.list.title}</h2>
        <span className="text-xs text-muted">{zhCN.list.itemCount(visibleTasks.length)}</span>
      </div>
      <ul data-testid="task-list" role="list" className="flex flex-col gap-2">
        {visibleTasks.map((task) => (
          <TaskItem
            key={task.id}
            task={task}
            selected={selectedId === task.id}
            onToggle={onToggle}
            onDelete={onDelete}
            onOpenDetail={onOpenDetail}
          />
        ))}
      </ul>
    </div>
  );
}
