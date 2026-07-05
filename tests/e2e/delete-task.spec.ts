import { expect, test } from '@playwright/test';

test.describe('US5 - 删除任务', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.getByTestId('task-title-input').fill('待删除');
    await page.getByTestId('task-submit').click();
  });

  test('cancel keeps the task', async ({ page }) => {
    await page.getByTestId('task-delete-button').click();
    await expect(page.getByTestId('confirm-dialog')).toBeVisible();
    await expect(page.getByTestId('confirm-dialog-cancel')).toBeFocused();

    await page.getByTestId('confirm-dialog-cancel').click();
    await expect(page.getByTestId('confirm-dialog')).toHaveCount(0);
    await expect(page.getByTestId('task-item')).toHaveCount(1);
  });

  test('confirm removes task and persists', async ({ page }) => {
    await page.getByTestId('task-delete-button').click();
    await page.getByTestId('confirm-dialog-confirm').click();

    await expect(page.getByTestId('task-item')).toHaveCount(0);
    await expect(page.getByTestId('empty-state')).toBeVisible();
    await expect(page.getByTestId('toast').filter({ hasText: '任务已删除' })).toBeVisible();

    await page.reload();
    await expect(page.getByTestId('empty-state')).toBeVisible();
  });

  test('Escape closes dialog without deleting', async ({ page }) => {
    await page.getByTestId('task-delete-button').click();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('confirm-dialog')).toHaveCount(0);
    await expect(page.getByTestId('task-item')).toHaveCount(1);
  });
});
