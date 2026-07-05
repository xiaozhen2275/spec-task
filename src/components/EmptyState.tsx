import type { ReactNode } from 'react';

export interface EmptyStateProps {
  icon?: ReactNode;
  message: string;
  action?: ReactNode;
}

export function EmptyState({ icon, message, action }: EmptyStateProps) {
  return (
    <div
      data-testid="empty-state"
      role="status"
      className="flex flex-col items-center gap-2 rounded-md border border-dashed border-gray-300 bg-white p-8 text-center"
    >
      {icon && (
        <span aria-hidden="true" className="text-3xl">
          {icon}
        </span>
      )}
      <p data-testid="empty-state-message" className="text-sm text-muted">
        {message}
      </p>
      {action}
    </div>
  );
}
