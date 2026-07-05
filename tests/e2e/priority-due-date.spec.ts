import { expect, test } from '@playwright/test';

function daysFromNow(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

test.describe('US8 - 优先级与计划完成日期', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('creates task with priority high and future dueDate', async ({ page }) => {
    const future = daysFromNow(3);
    await page.getByTestId('task-title-input').fill('高优先级任务');
    await page.getByTestId('task-priority-select').selectOption('high');
    await page.getByTestId('task-due-date-input').fill(future);
    await page.getByTestId('task-submit').click();

    const item = page.getByTestId('task-item');
    await expect(item).toHaveAttribute('data-priority', 'high');
    await expect(item).toContainText('高');
    await expect(item).toContainText(future);
  });

  test('default priority is medium', async ({ page }) => {
    await page.getByTestId('task-title-input').fill('默认任务');
    await page.getByTestId('task-submit').click();
    await expect(page.getByTestId('task-item')).toHaveAttribute('data-priority', 'medium');
  });

  test('overdue task is flagged', async ({ page }) => {
    await page.getByTestId('task-title-input').fill('过期任务');
    await page.getByTestId('task-due-date-input').fill('2020-01-01');
    await page.getByTestId('task-submit').click();

    const item = page.getByTestId('task-item');
    await expect(item).toHaveAttribute('data-overdue', 'true');
    await expect(page.getByTestId('task-due-date-chip')).toHaveAttribute('data-status', 'overdue');
  });

  test('sorts by priority then createdAt DESC', async ({ page }) => {
    await page.getByTestId('task-title-input').fill('low1');
    await page.getByTestId('task-priority-select').selectOption('low');
    await page.getByTestId('task-submit').click();
    await page.getByTestId('task-title-input').fill('high1');
    await page.getByTestId('task-priority-select').selectOption('high');
    await page.getByTestId('task-submit').click();
    await page.getByTestId('task-title-input').fill('med1');
    await page.getByTestId('task-priority-select').selectOption('medium');
    await page.getByTestId('task-submit').click();

    const titles = page.getByTestId('task-title-link');
    await expect(titles).toHaveCount(3);
    await expect(titles.nth(0)).toHaveText('high1');
    await expect(titles.nth(1)).toHaveText('med1');
    await expect(titles.nth(2)).toHaveText('low1');
  });
});
