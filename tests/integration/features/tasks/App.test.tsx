import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '@/App';
import { LocalStorageTaskRepository } from '@/features/tasks/repository/LocalStorageTaskRepository';
import { zhCN } from '@/i18n/zh-CN';

const KEY = 'todo-app:tasks:v1';

describe('Todo App integration', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('US1+US2: shows empty state, creates task, displays in list, persists', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByTestId('empty-state')).toBeInTheDocument();
    expect(screen.getByTestId('empty-state-message')).toHaveTextContent(zhCN.empty.all);

    await user.type(screen.getByTestId('task-title-input'), '第一个任务');
    await user.type(screen.getByTestId('task-description-input'), '描述内容');
    await user.click(screen.getByTestId('task-submit'));

    expect(screen.getByTestId('task-item')).toBeInTheDocument();
    expect(screen.getByTestId('task-title-link')).toHaveTextContent('第一个任务');
    expect(screen.queryByTestId('empty-state')).not.toBeInTheDocument();

    const stored = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    expect(stored.tasks).toHaveLength(1);
    expect(stored.tasks[0].title).toBe('第一个任务');
    expect(stored.tasks[0].description).toBe('描述内容');
    expect(stored.tasks[0].completed).toBe(false);
  });

  it('US1: rejects empty/whitespace-only title', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId('task-submit'));
    expect(screen.getByText(zhCN.error.titleEmpty)).toBeInTheDocument();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('US3: toggles completion with persistence and visual change', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId('task-title-input'), '可完成任务');
    await user.click(screen.getByTestId('task-submit'));

    const item = await screen.findByTestId('task-item');
    const checkbox = within(item).getByTestId('task-checkbox') as HTMLInputElement;
    expect(checkbox.checked).toBe(false);
    expect(screen.getByTestId('task-title-link')).not.toHaveClass('line-through');

    await user.click(checkbox);
    await waitFor(() => expect(checkbox.checked).toBe(true));
    expect(screen.getByTestId('task-title-link')).toHaveClass('line-through');

    const stored = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    expect(stored.tasks[0].completed).toBe(true);

    await user.click(checkbox);
    await waitFor(() => expect(checkbox.checked).toBe(false));
    const stored2 = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    expect(stored2.tasks[0].completed).toBe(false);
  });

  it('US4: views detail, shows no-description fallback, returns', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId('task-title-input'), '查看详情');
    await user.click(screen.getByTestId('task-submit'));

    await user.click(screen.getByTestId('task-title-link'));
    expect(screen.getByTestId('task-detail')).toBeInTheDocument();
    expect(screen.getByTestId('task-detail-title')).toHaveTextContent('查看详情');
    expect(screen.getByTestId('task-detail-description')).toHaveTextContent(zhCN.detail.noDescription);

    await user.click(screen.getByTestId('task-detail-back'));
    expect(screen.queryByTestId('task-detail')).not.toBeInTheDocument();
    expect(screen.getByTestId('task-list')).toBeInTheDocument();
  });

  it('US5: delete with confirm flow, cancel keeps task, confirm removes', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId('task-title-input'), '待删除');
    await user.click(screen.getByTestId('task-submit'));
    expect(await screen.findByTestId('task-item')).toBeInTheDocument();

    await user.click(screen.getByTestId('task-delete-button'));
    expect(screen.getByTestId('confirm-dialog')).toBeInTheDocument();

    await user.click(screen.getByTestId('confirm-dialog-cancel'));
    expect(screen.queryByTestId('confirm-dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('task-item')).toBeInTheDocument();

    await user.click(screen.getByTestId('task-delete-button'));
    await user.click(screen.getByTestId('confirm-dialog-confirm'));
    await waitFor(() => expect(screen.queryByTestId('task-item')).not.toBeInTheDocument());
    expect(screen.getByTestId('empty-state')).toBeInTheDocument();
  });

  it('XSS safety: script tag in title renders as text', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId('task-title-input'), '<script>alert(1)</script>');
    await user.click(screen.getByTestId('task-submit'));

    const link = await screen.findByTestId('task-title-link');
    expect(link).toHaveTextContent('<script>alert(1)</script>');
    expect(document.querySelector('script')).toBeNull();
  });

  it('renders loading state initially then resolves', async () => {
    new LocalStorageTaskRepository();
    render(<App />);
    expect(screen.getByTestId('task-list-loading')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByTestId('task-list-loading')).not.toBeInTheDocument());
  });
});
