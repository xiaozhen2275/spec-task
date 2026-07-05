import { useRef } from 'react';
import { Button } from '@/components/Button';
import { Modal } from '@/components/Modal';
import { zhCN } from '@/i18n/zh-CN';
import type { Task } from '../types';

export interface ConfirmDialogProps {
  task: Task | null;
  onConfirm: () => void;
  onCancel: () => void;
}

const TITLE_ID = 'confirm-delete-title';

export function ConfirmDialog({ task, onConfirm, onCancel }: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  return (
    <Modal
      open={task !== null}
      onClose={onCancel}
      title={zhCN.confirm.title}
      titleId={TITLE_ID}
      initialFocusRef={cancelRef}
    >
      <div data-testid="confirm-dialog" className="flex flex-col">
        <p data-testid="confirm-dialog-message" className="mb-4 text-sm text-gray-700">
          {task ? zhCN.confirm.message(task.title) : ''}
        </p>
        <div className="flex justify-end gap-2">
          <Button ref={cancelRef} variant="secondary" onClick={onCancel} data-testid="confirm-dialog-cancel">
            {zhCN.confirm.cancel}
          </Button>
          <Button variant="danger" onClick={onConfirm} data-testid="confirm-dialog-confirm">
            {zhCN.confirm.confirm}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
