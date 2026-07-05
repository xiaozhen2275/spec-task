import { zhCN } from '@/i18n/zh-CN';
import type { Priority } from '@/features/tasks/types';

const palette: Record<Priority, string> = {
  low: 'bg-priority-low-bg text-priority-low-text',
  medium: 'bg-priority-medium-bg text-priority-medium-text',
  high: 'bg-priority-high-bg text-priority-high-text',
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span
      data-testid="task-priority-badge"
      data-priority={priority}
      className={`rounded px-1.5 py-0.5 text-xs font-medium ${palette[priority]}`}
    >
      {zhCN.priority[priority]}
    </span>
  );
}
