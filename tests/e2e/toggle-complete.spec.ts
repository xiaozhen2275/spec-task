import { expect, test } from '@playwright/test';

test.describe('US3 - 标记完成', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.getByTestId('task-title-input').fill('可完成任务');
    await page.getByTestId('task-submit').click();
  });

  test('marks complete and persists', async ({ page }) => {
    const checkbox = page.getByTestId('task-checkbox');
    await expect(checkbox).not.toBeChecked();
    await expect(page.getByTestId('task-title-link')).not.toHaveClass(/line-through/);

    await checkbox.check();
    await expect(checkbox).toBeChecked();
    await expect(page.getByTestId('task-title-link')).toHaveClass(/line-through/);
    await expect(page.getByTestId('toast').filter({ hasText: '任务已完成' })).toBeVisible();

    await page.reload();
    await expect(page.getByTestId('task-checkbox')).toBeChecked();
    await expect(page.getByTestId('task-title-link')).toHaveClass(/line-through/);
  });

  test('reverts completion', async ({ page }) => {
    const checkbox = page.getByTestId('task-checkbox');
    await checkbox.check();
    await checkbox.uncheck();
    await expect(checkbox).not.toBeChecked();
    await expect(page.getByTestId('task-title-link')).not.toHaveClass(/line-through/);
  });
});
