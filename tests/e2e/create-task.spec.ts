import { expect, test } from '@playwright/test';

test.describe('US1 - 创建任务', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('creates task with title only', async ({ page }) => {
    await page.getByTestId('task-title-input').fill('购买日用品');
    await page.getByTestId('task-submit').click();

    await expect(page.getByTestId('toast')).toContainText('任务已创建');
    await expect(page.getByTestId('task-title-link')).toHaveText('购买日用品');
    await expect(page.getByTestId('task-title-input')).toHaveValue('');
  });

  test('creates task with title and description', async ({ page }) => {
    await page.getByTestId('task-title-input').fill('写周报');
    await page.getByTestId('task-description-input').fill('包含本周完成项与下周计划');
    await page.getByTestId('task-submit').click();

    await expect(page.getByTestId('task-item')).toBeVisible();
    await page.getByTestId('task-title-link').click();
    await expect(page.getByTestId('task-detail-description')).toHaveText('包含本周完成项与下周计划');
  });

  test('rejects empty submission', async ({ page }) => {
    await page.getByTestId('task-submit').click();
    await expect(page.getByText('标题不能为空')).toBeVisible();
    await expect(page.getByTestId('task-item')).toHaveCount(0);
  });

  test('rejects whitespace-only title', async ({ page }) => {
    await page.getByTestId('task-title-input').fill('   ');
    await page.getByTestId('task-submit').click();
    await expect(page.getByText('标题不能为空')).toBeVisible();
  });

  test('persists task across reload', async ({ page }) => {
    await page.getByTestId('task-title-input').fill('持久化测试');
    await page.getByTestId('task-submit').click();
    await expect(page.getByTestId('task-item')).toHaveCount(1);

    await page.reload();
    await expect(page.getByTestId('task-title-link')).toHaveText('持久化测试');
  });
});
