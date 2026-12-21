import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('portfolio-reading', '1'));
});

test('shared links restore the right section, results and originating card', async ({ page }) => {
  await page.goto('/?category=api#sky');
  await expect(page.locator('#sky h2')).toBeInViewport();
  await expect(page.locator('.project-card')).toHaveCount(2);
  const search = page.getByRole('textbox', { name: 'ค้นหาโปรเจกต์' });
  await search.fill('  Backend Developer  ');
  await expect(page.locator('.project-card')).toHaveCount(2);
  await expect(page).toHaveURL(/category=api&q=Backend\+Developer#sky$/);
  await page.locator('.project-card').first().click();
  await expect(page.locator('.project-dialog')).toBeVisible();
  await page.goBack();
  await expect(page.locator('.project-card').first()).toBeFocused();
  await page.goForward();
  await expect(page.locator('.project-dialog')).toBeVisible();

  await page.goto('/?project=work-ekyb#work');
  await expect(page.getByRole('dialog')).toContainText('5,000');
  await page.keyboard.press('Escape');
  await expect(page.locator('#work-ekyb')).toBeFocused();
  await expect(page.locator('#work-ekyb')).toBeInViewport();
});

test('gallery retries failed loads, zooms and preserves selection across dialogs', async ({ page }) => {
  let failImages = true;
  await page.route('**/project-web/*', route => failImages ? route.abort() : route.continue());
  await page.goto('/?project=chatbot-ai-with-rag#sky');
  const retry = page.getByRole('button', { name: /ลองใหม่/ });
  await expect(retry).toBeVisible();
  failImages = false;
  await retry.click();
  await expect(page.locator('.dialog-gallery > .gallery-stage img')).toHaveCSS('opacity', '1');
  await page.getByRole('button', { name: 'ดูภาพเต็ม' }).click();
  await page.keyboard.press('ArrowLeft');
  await page.getByRole('button', { name: 'ขยาย 2 เท่า' }).click();
  const image = page.locator('.full-gallery .gallery-stage');
  await expect.poll(() => image.evaluate(el => el.scrollWidth / el.clientWidth)).toBeCloseTo(2, 1);
  await page.keyboard.press('Escape');
  await expect(page.locator('.gallery-thumbs .selected')).toBeInViewport();
  await expect(page.locator('.gallery-tools').first()).toContainText('9 / 9');
});
