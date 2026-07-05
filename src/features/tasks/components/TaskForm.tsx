import { useState } from 'react';
import { Button } from '@/components/Button';
import { DateInput, SelectInput, TextArea, TextInput } from '@/components/Input';
import { zhCN } from '@/i18n/zh-CN';
import type { CreateTaskInput, Priority, Task } from '../types';
import { TITLE_MAX } from '../validation';

export type TaskFormMode = 'create' | 'edit';

export interface TaskFormProps {
  mode?: TaskFormMode;
  initialTask?: Task;
  onSubmit: (
    input: CreateTaskInput,
  ) => Promise<{ ok: true } | { ok: false; fieldErrors: Record<string, string> }>;
  onCancel?: () => void;
}

const TITLE_ID = 'task-title-input';
const DESCRIPTION_ID = 'task-description-input';
const PRIORITY_ID = 'task-priority-select';
const DUE_DATE_ID = 'task-due-date-input';

export function TaskForm({ mode = 'create', initialTask, onSubmit, onCancel }: TaskFormProps) {
  const [title, setTitle] = useState(initialTask?.title ?? '');
  const [description, setDescription] = useState(initialTask?.description ?? '');
  const [priority, setPriority] = useState<Priority>(initialTask?.priority ?? 'medium');
  const [dueDate, setDueDate] = useState<string>(initialTask?.dueDate ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    const result = await onSubmit({
      title,
      description,
      priority,
      dueDate: dueDate || null,
    });
    setSubmitting(false);
    if (result.ok) {
      if (mode === 'create') {
        setTitle('');
        setDescription('');
        setPriority('medium');
        setDueDate('');
      }
      setErrors({});
    } else {
      setErrors(result.fieldErrors);
    }
  }

  function handleReset() {
    if (mode === 'create') {
      setTitle('');
      setDescription('');
      setPriority('medium');
      setDueDate('');
    }
    setErrors({});
  }

  const isEdit = mode === 'edit';

  return (
    <form
      data-testid="task-form"
      data-mode={mode}
      data-task-id={initialTask?.id}
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-md border border-gray-200 bg-white p-4 shadow-sm"
      aria-label={isEdit ? zhCN.form.saveEdit : zhCN.form.submit}
    >
      <TextInput
        id={TITLE_ID}
        label={zhCN.form.title.label}
        placeholder={zhCN.form.title.placeholder}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        maxLength={TITLE_MAX}
        error={errors.title ? resolveMessage(errors.title) : undefined}
        data-testid="task-title-input"
      />
      <TextArea
        id={DESCRIPTION_ID}
        label={zhCN.form.description.label}
        placeholder={zhCN.form.description.placeholder}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        rows={3}
        error={errors.description ? resolveMessage(errors.description) : undefined}
        data-testid="task-description-input"
      />
      <SelectInput
        id={PRIORITY_ID}
        label={zhCN.form.priorityLabel}
        value={priority}
        onChange={(e) => setPriority(e.target.value as Priority)}
        data-testid="task-priority-select"
      >
        <option value="low">{zhCN.priority.low}</option>
        <option value="medium">{zhCN.priority.medium}</option>
        <option value="high">{zhCN.priority.high}</option>
      </SelectInput>
      <DateInput
        id={DUE_DATE_ID}
        label={zhCN.form.dueDateLabel}
        value={dueDate}
        onChange={(e) => setDueDate(e.target.value)}
        data-testid="task-due-date-input"
      />
      <div className="flex gap-2">
        <Button type="submit" loading={submitting} data-testid="task-submit">
          {isEdit ? zhCN.form.saveEdit : zhCN.form.submit}
        </Button>
        {isEdit ? (
          <Button type="button" variant="secondary" onClick={onCancel} data-testid="task-reset">
            {zhCN.form.cancelEdit}
          </Button>
        ) : (
          <Button type="button" variant="secondary" onClick={handleReset} data-testid="task-reset">
            {zhCN.form.reset}
          </Button>
        )}
      </div>
    </form>
  );
}

function resolveMessage(code: string): string {
  const map: Record<string, string> = {
    'error.titleEmpty': zhCN.error.titleEmpty,
    'error.titleTooLong': zhCN.error.titleTooLong,
    'error.descriptionTooLong': zhCN.error.descriptionTooLong,
    'error.unknown': zhCN.error.unknown,
  };
  return map[code] ?? zhCN.error.unknown;
}
