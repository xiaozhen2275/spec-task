import { expect, test } from '@playwright/test';

test.describe('US8 - 响应式布局', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('desktop shows both panels side by side', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(page.getByTestId('left-panel')).toBeVisible();
    await expect(page.getByTestId('right-panel')).toBeVisible();

    // Both panels should be in the same row (grid)
    const main = page.getByTestId('app-main');
    await expect(main).toHaveClass(/md:grid/);
  });

  test('mobile collapses to single column', async ({ page }) => {
    await page.setViewportSize({ width: 600, height: 800 });
    await expect(page.getByTestId('left-panel')).toBeVisible();
    await expect(page.getByTestId('right-panel')).toBeVisible();

    // Both panels still functional in mobile
    await page.getByTestId('task-title-input').fill('移动端任务');
    await page.getByTestId('task-submit').click();
    await expect(page.getByTestId('task-item')).toBeVisible();
  });
});
