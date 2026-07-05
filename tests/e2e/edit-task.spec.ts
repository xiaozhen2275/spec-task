import { expect, test } from '@playwright/test';

test.describe('US6 - 编辑任务', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.getByTestId('task-title-input').fill('原标题');
    await page.getByTestId('task-submit').click();
  });

  test('edit title and priority, persists', async ({ page }) => {
    await page.getByTestId('task-title-link').click();
    await page.getByTestId('task-detail-edit').click();

    await expect(page.getByTestId('task-form')).toHaveAttribute('data-mode', 'edit');
    const title = page.getByTestId('task-title-input');
    await title.fill('修改后标题');
    await page.getByTestId('task-priority-select').selectOption('high');
    await page.getByTestId('task-submit').click();

    await expect(page.getByTestId('task-detail-title')).toHaveText('修改后标题');
    await expect(page.getByTestId('task-detail-priority')).toHaveAttribute('data-priority', 'high');
    await expect(page.getByTestId('task-title-link')).toHaveText('修改后标题');

    await page.reload();
    await expect(page.getByTestId('task-title-link')).toHaveText('修改后标题');
    await expect(page.getByTestId('task-item')).toHaveAttribute('data-priority', 'high');
  });

  test('cancel keeps original', async ({ page }) => {
    await page.getByTestId('task-title-link').click();
    await page.getByTestId('task-detail-edit').click();
    await page.getByTestId('task-title-input').fill('不该被保存');
    await page.getByTestId('task-reset').click(); // cancel button in edit mode
    await expect(page.getByTestId('task-detail-title')).toHaveText('原标题');
  });

  test('rejects empty title on save', async ({ page }) => {
    await page.getByTestId('task-title-link').click();
    await page.getByTestId('task-detail-edit').click();
    await page.getByTestId('task-title-input').fill('   ');
    await page.getByTestId('task-submit').click();
    await expect(page.getByText('标题不能为空')).toBeVisible();
  });
});
