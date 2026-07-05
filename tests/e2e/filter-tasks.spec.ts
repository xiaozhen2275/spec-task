import { expect, test } from '@playwright/test';

test.describe('US7 - 三态筛选', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    await page.getByTestId('task-title-input').fill('未完成任务');
    await page.getByTestId('task-submit').click();
    await page.getByTestId('task-title-input').fill('已完成任务');
    await page.getByTestId('task-submit').click();
    // After sort: completed task B is newer, so first
    const checkboxes = page.getByTestId('task-checkbox');
    await checkboxes.nth(0).check();
  });

  test('filter pending shows only pending', async ({ page }) => {
    await page.getByTestId('filter-pending').click();
    const titles = page.getByTestId('task-title-link');
    await expect(titles).toHaveCount(1);
    await expect(titles.nth(0)).toHaveText('未完成任务');
  });

  test('filter completed shows only completed', async ({ page }) => {
    await page.getByTestId('filter-completed').click();
    const titles = page.getByTestId('task-title-link');
    await expect(titles).toHaveCount(1);
    await expect(titles.nth(0)).toHaveText('已完成任务');
  });

  test('filter all shows everything', async ({ page }) => {
    await page.getByTestId('filter-all').click();
    await expect(page.getByTestId('task-title-link')).toHaveCount(2);
  });

  test('aria-selected reflects current filter', async ({ page }) => {
    await page.getByTestId('filter-pending').click();
    await expect(page.getByTestId('filter-pending')).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByTestId('filter-all')).toHaveAttribute('aria-selected', 'false');
  });
});
