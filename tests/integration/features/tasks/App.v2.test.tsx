import { describe, expect, it, beforeEach, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '@/App';
import { zhCN } from '@/i18n/zh-CN';

const KEY = 'todo-app:tasks:v1';

describe('v2 — layout, priority, dueDate, edit, filter', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders left and right panels (desktop)', async () => {
    render(<App />);
    expect(screen.getByTestId('left-panel')).toBeInTheDocument();
    expect(screen.getByTestId('right-panel')).toBeInTheDocument();
    expect(screen.getByTestId('task-form')).toBeInTheDocument();
  });

  it('creates task with priority=high and a dueDate, displaying badges', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId('task-title-input'), '重要任务');
    await user.selectOptions(screen.getByTestId('task-priority-select'), 'high');

    const today = new Date();
    today.setDate(today.getDate() + 3);
    const future = today.toISOString().slice(0, 10);
    await user.type(screen.getByTestId('task-due-date-input'), future);
    await user.click(screen.getByTestId('task-submit'));

    const item = await screen.findByTestId('task-item');
    expect(item.getAttribute('data-priority')).toBe('high');
    expect(within(item).getByText(zhCN.priority.high)).toBeInTheDocument();
    expect(within(item).getByText(future)).toBeInTheDocument();
  });

  it('default priority is medium', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByTestId('task-title-input'), 'T');
    await user.click(screen.getByTestId('task-submit'));
    const item = await screen.findByTestId('task-item');
    expect(item.getAttribute('data-priority')).toBe('medium');
  });

  it('sorts by priority then createdAt DESC', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId('task-title-input'), 'low1');
    await user.selectOptions(screen.getByTestId('task-priority-select'), 'low');
    await user.click(screen.getByTestId('task-submit'));
    await new Promise((r) => setTimeout(r, 10));

    await user.type(screen.getByTestId('task-title-input'), 'high1');
    await user.selectOptions(screen.getByTestId('task-priority-select'), 'high');
    await user.click(screen.getByTestId('task-submit'));
    await new Promise((r) => setTimeout(r, 10));

    await user.type(screen.getByTestId('task-title-input'), 'med1');
    await user.selectOptions(screen.getByTestId('task-priority-select'), 'medium');
    await user.click(screen.getByTestId('task-submit'));

    const links = await screen.findAllByTestId('task-title-link');
    expect(links.map((l) => l.textContent)).toEqual(['high1', 'med1', 'low1']);
  });

  it('filters tasks by pending/completed/all', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId('task-title-input'), 'A');
    await user.click(screen.getByTestId('task-submit'));
    await user.type(screen.getByTestId('task-title-input'), 'B');
    await user.click(screen.getByTestId('task-submit'));

    const checkboxes = screen.getAllByTestId('task-checkbox');
    // After sort (priority then createdAt DESC), order is [B (newer), A (older)]
    await user.click(checkboxes[0]!); // mark B as completed

    await user.click(screen.getByTestId('filter-pending'));
    await waitFor(() =>
      expect(screen.getAllByTestId('task-title-link').map((l) => l.textContent)).toEqual(['A']),
    );

    await user.click(screen.getByTestId('filter-completed'));
    await waitFor(() =>
      expect(screen.getAllByTestId('task-title-link').map((l) => l.textContent)).toEqual(['B']),
    );

    await user.click(screen.getByTestId('filter-all'));
    expect(screen.getAllByTestId('task-title-link')).toHaveLength(2);
  });

  it('edit flow: detail → edit → save → detail updated', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId('task-title-input'), '原标题');
    await user.click(screen.getByTestId('task-submit'));
    await screen.findByTestId('task-item');

    await user.click(screen.getByTestId('task-title-link'));
    expect(screen.getByTestId('task-detail')).toBeInTheDocument();
    await user.click(screen.getByTestId('task-detail-edit'));

    expect(screen.getByTestId('task-form').getAttribute('data-mode')).toBe('edit');
    const titleInput = screen.getByTestId('task-title-input') as HTMLInputElement;
    await user.clear(titleInput);
    await user.type(titleInput, '修改后标题');
    await user.click(screen.getByTestId('task-submit'));

    await waitFor(() => expect(screen.getByTestId('task-detail-title')).toHaveTextContent('修改后标题'));
    expect(screen.getByTestId('task-title-link')).toHaveTextContent('修改后标题');
  });

  it('edit cancel keeps original', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByTestId('task-title-input'), '原标题');
    await user.click(screen.getByTestId('task-submit'));
    await user.click(await screen.findByTestId('task-title-link'));
    await user.click(screen.getByTestId('task-detail-edit'));

    const titleInput = screen.getByTestId('task-title-input') as HTMLInputElement;
    await user.clear(titleInput);
    await user.type(titleInput, '不该被保存');
    await user.click(screen.getByTestId('task-reset')); // cancel button in edit mode

    expect(screen.getByTestId('task-detail-title')).toHaveTextContent('原标题');
  });

  it('overdue task is marked with overdue chip', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByTestId('task-title-input'), '过期任务');
    await user.type(screen.getByTestId('task-due-date-input'), '2020-01-01');
    await user.click(screen.getByTestId('task-submit'));

    const item = await screen.findByTestId('task-item');
    expect(item.getAttribute('data-overdue')).toBe('true');
    const chip = within(item).getByTestId('task-due-date-chip');
    expect(chip.getAttribute('data-status')).toBe('overdue');
  });

  it('v1→v2 migration: legacy schema gets priority and dueDate defaults', async () => {
    const legacy = {
      version: 1,
      tasks: [
        {
          id: 'legacy-1',
          title: '老任务',
          description: '',
          completed: false,
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      ],
    };
    localStorage.setItem(KEY, JSON.stringify(legacy));

    render(<App />);
    const item = await screen.findByTestId('task-item');
    expect(item.getAttribute('data-priority')).toBe('medium');

    const stored = JSON.parse(localStorage.getItem(KEY)!);
    expect(stored.version).toBe(2);
    expect(stored.tasks[0].priority).toBe('medium');
    expect(stored.tasks[0].dueDate).toBeNull();
  });

  it('Reporter publishes task.created without title/description', async () => {
    const logs: string[] = [];
    const spy = vi.spyOn(console, 'log').mockImplementation((msg: string) => {
      if (typeof msg === 'string' && msg.includes('task.created')) logs.push(msg);
    });
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId('task-title-input'), '机密标题');
    await user.click(screen.getByTestId('task-submit'));

    await waitFor(() => expect(logs.length).toBeGreaterThan(0));
    const payload = JSON.parse(logs[0]!).payload;
    expect(payload).toHaveProperty('taskId');
    expect(payload).toHaveProperty('priority');
    expect(payload).not.toHaveProperty('title');
    expect(payload).not.toHaveProperty('description');
    spy.mockRestore();
  });
});
