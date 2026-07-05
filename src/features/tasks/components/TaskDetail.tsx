import { Button } from '@/components/Button';
import { DueDateChip } from '@/components/DueDateChip';
import { PriorityBadge } from '@/components/PriorityBadge';
import { zhCN } from '@/i18n/zh-CN';
import type { Task } from '../types';

export interface TaskDetailProps {
  task: Task | null;
  onEdit?: (id: string) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onBack: () => void;
}

export function TaskDetail({ task, onEdit, onToggle, onDelete, onBack }: TaskDetailProps) {
  if (!task) {
    return (
      <article className="rounded-md border border-gray-200 bg-white p-4">
        <p className="text-sm text-muted">{zhCN.detail.notFound}</p>
        <Button variant="secondary" onClick={onBack} className="mt-3">
          {zhCN.detail.back}
        </Button>
      </article>
    );
  }
  return (
    <article
      data-testid="task-detail"
      data-task-id={task.id}
      aria-labelledby="task-detail-title"
      className="rounded-md border border-gray-200 bg-white p-4 shadow-sm"
    >
      <h2 id="task-detail-title" data-testid="task-detail-title" className="text-lg font-semibold text-gray-900">
        {task.title}
      </h2>
      <p className="mt-1">
        <span
          data-testid="task-detail-status"
          className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
            task.completed ? 'bg-success/10 text-success' : 'bg-gray-100 text-muted'
          }`}
        >
          {task.completed ? zhCN.detail.statusDone : zhCN.detail.statusPending}
        </span>
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        <div>
          <h3 className="text-xs font-semibold uppercase text-muted">{zhCN.detail.priorityLabel}</h3>
          <div className="mt-1">
            <span data-testid="task-detail-priority" data-priority={task.priority}>
              <PriorityBadge priority={task.priority} />
            </span>
          </div>
        </div>
        <div>
          <h3 className="text-xs font-semibold uppercase text-muted">{zhCN.detail.dueDateLabel}</h3>
          <div className="mt-1" data-testid="task-detail-due-date" data-status={task.dueDate ? 'normal' : 'none'}>
            <DueDateChip dueDate={task.dueDate} completed={task.completed} />
          </div>
        </div>
        <div>
          <h3 className="text-xs font-semibold uppercase text-muted">{zhCN.detail.createdAtLabel}</h3>
          <p>
            <time data-testid="task-detail-created-at" dateTime={task.createdAt}>
              {zhCN.taskItem.createdAt(task.createdAt)}
            </time>
          </p>
        </div>
      </div>
      <div className="mt-3">
        <h3 className="text-xs font-semibold uppercase text-muted">{zhCN.form.description.label}</h3>
        <p
          data-testid="task-detail-description"
          className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-800"
        >
          {task.description ? task.description : zhCN.detail.noDescription}
        </p>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="secondary" data-testid="task-detail-back" onClick={onBack}>
          {zhCN.detail.back}
        </Button>
        {onEdit && (
          <Button variant="secondary" data-testid="task-detail-edit" onClick={() => onEdit(task.id)}>
            {zhCN.detail.edit}
          </Button>
        )}
        <Button variant="primary" data-testid="task-detail-toggle" onClick={() => onToggle(task.id)}>
          {task.completed ? zhCN.detail.toggleToPending : zhCN.detail.toggleToComplete}
        </Button>
        <Button variant="danger" data-testid="task-detail-delete" onClick={() => onDelete(task.id)}>
          {zhCN.detail.delete}
        </Button>
      </div>
    </article>
  );
}
