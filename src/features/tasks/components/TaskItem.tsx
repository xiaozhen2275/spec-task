import { DueDateChip } from '@/components/DueDateChip';
import { PriorityBadge } from '@/components/PriorityBadge';
import { zhCN } from '@/i18n/zh-CN';
import { dueDateStatus } from '../sorting';
import type { Task } from '../types';

export interface TaskItemProps {
  task: Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onOpenDetail: (id: string) => void;
  selected?: boolean;
}

export function TaskItem({ task, onToggle, onDelete, onOpenDetail, selected }: TaskItemProps) {
  const overdue = dueDateStatus(task.dueDate, task.completed) === 'overdue';
  return (
    <li
      data-testid="task-item"
      data-task-id={task.id}
      data-completed={task.completed ? 'true' : 'false'}
      data-priority={task.priority}
      data-overdue={overdue ? 'true' : 'false'}
      className={`flex flex-col gap-2 rounded-md border bg-white p-3 shadow-sm transition-colors hover:bg-gray-50 sm:flex-row sm:items-center ${
        selected ? 'border-primary ring-1 ring-primary' : 'border-gray-200'
      }`}
    >
      <input
        data-testid="task-checkbox"
        type="checkbox"
        checked={task.completed}
        onChange={() => onToggle(task.id)}
        aria-label={zhCN.taskItem.completeLabel(task.title)}
        className="mt-1 h-4 w-4 cursor-pointer rounded border-gray-300 text-primary focus:ring-primary sm:mt-0"
      />
      <div className="flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <PriorityBadge priority={task.priority} />
          <DueDateChip dueDate={task.dueDate} completed={task.completed} />
        </div>
        <a
          data-testid="task-title-link"
          onClick={() => onOpenDetail(task.id)}
          className={`mt-1 block cursor-pointer text-sm font-medium hover:text-primary ${
            task.completed ? 'text-muted line-through' : 'text-gray-900'
          }`}
        >
          {task.title}
        </a>
        <div className="mt-0.5 text-xs text-muted">
          <time data-testid="task-created-at" dateTime={task.createdAt}>
            {zhCN.taskItem.createdAt(task.createdAt)}
          </time>
        </div>
      </div>
      <button
        data-testid="task-delete-button"
        type="button"
        onClick={() => onDelete(task.id)}
        aria-label={zhCN.taskItem.deleteLabel(task.title)}
        className="rounded px-2 py-1 text-xs text-danger hover:bg-red-50"
      >
        {zhCN.detail.delete}
      </button>
    </li>
  );
}
