import { zhCN } from '@/i18n/zh-CN';
import { dueDateStatus, type DueStatus } from '@/features/tasks/sorting';

const palette: Record<Exclude<DueStatus, 'none'>, string> = {
  normal: 'bg-due-normal-bg text-due-normal-text',
  today: 'bg-due-today-bg text-due-today-text',
  overdue: 'bg-due-overdue-bg text-due-overdue-text',
};

export interface DueDateChipProps {
  dueDate: string | null;
  completed: boolean;
}

export function DueDateChip({ dueDate, completed }: DueDateChipProps) {
  const status = dueDateStatus(dueDate, completed);
  if (status === 'none') {
    return (
      <span data-testid="task-due-date-chip" data-status="none" className="text-xs text-muted">
        {zhCN.dueDate.none}
      </span>
    );
  }
  const suffix = status === 'overdue' ? ` ${zhCN.dueDate.overdue}` : status === 'today' ? ` ${zhCN.dueDate.today}` : '';
  return (
    <span
      data-testid="task-due-date-chip"
      data-status={status}
      className={`rounded px-1.5 py-0.5 text-xs font-medium ${palette[status]}`}
    >
      {dueDate}
      {suffix}
    </span>
  );
}
