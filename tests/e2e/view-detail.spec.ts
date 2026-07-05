import { expect, test } from '@playwright/test';

test.describe('US4 - 查看详情', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('views detail with description and returns', async ({ page }) => {
    await page.getByTestId('task-title-input').fill('写周报');
    await page.getByTestId('task-description-input').fill('本周完成项');
    await page.getByTestId('task-submit').click();

    await page.getByTestId('task-title-link').click();
    await expect(page.getByTestId('task-detail-title')).toHaveText('写周报');
    await expect(page.getByTestId('task-detail-description')).toHaveText('本周完成项');

    await page.getByTestId('task-detail-back').click();
    await expect(page.getByTestId('task-list')).toBeVisible();
  });

  test('shows "无描述" when description empty', async ({ page }) => {
    await page.getByTestId('task-title-input').fill('无描述任务');
    await page.getByTestId('task-submit').click();

    await page.getByTestId('task-title-link').click();
    await expect(page.getByTestId('task-detail-description')).toHaveText('无描述');
  });
});
