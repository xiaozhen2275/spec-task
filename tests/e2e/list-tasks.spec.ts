import { expect, test } from '@playwright/test';

test.describe('US2 - 查看任务列表', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('shows empty state when no tasks', async ({ page }) => {
    await expect(page.getByTestId('empty-state')).toBeVisible();
    await expect(page.getByTestId('empty-state-message')).toHaveText(
      '还没有任务，开始创建你的第一个任务吧',
    );
  });

  test('lists multiple tasks sorted newest-first', async ({ page }) => {
    await page.getByTestId('task-title-input').fill('第一个');
    await page.getByTestId('task-submit').click();
    await page.getByTestId('task-title-input').fill('第二个');
    await page.getByTestId('task-submit').click();
    await page.getByTestId('task-title-input').fill('第三个');
    await page.getByTestId('task-submit').click();

    const links = page.getByTestId('task-title-link');
    await expect(links).toHaveCount(3);
    await expect(links.nth(0)).toHaveText('第三个');
    await expect(links.nth(2)).toHaveText('第一个');
  });

  test('list survives page reload', async ({ page }) => {
    await page.getByTestId('task-title-input').fill('保留任务');
    await page.getByTestId('task-submit').click();
    await page.reload();
    await expect(page.getByTestId('task-title-link')).toHaveText('保留任务');
  });
});
