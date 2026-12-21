import { test, expect } from '@playwright/test';

test.describe.configure({ timeout: 120000 });

test('journey renders 3D and adapts to viewport', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('สุเทพ จันทวี');
  await expect(page.locator('canvas')).toHaveCount(1);
  await expect(page.locator('.world-fallback')).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: `/tmp/suthep-${testInfo.project.name}.png`, fullPage: false });
  await page.screenshot({ path: `/tmp/suthep-${testInfo.project.name}-full.png`, fullPage: true });
  await page.getByRole('button', { name: 'หยุดภาพเคลื่อนไหว' }).click();
  await expect(page.getByRole('button', { name: 'เปิดภาพเคลื่อนไหว' })).toHaveAttribute('aria-pressed', 'true');
  if (testInfo.project.name === 'mobile') {
    await page.getByRole('button', { name: 'เปิดเมนู' }).click();
    await page.getByRole('navigation', { name: 'เมนูหลัก' }).getByRole('link', { name: 'ประสบการณ์' }).click();
    await expect(page.getByRole('button', { name: 'เปิดเมนู' })).toHaveAttribute('aria-expanded', 'false');
  } else {
    await page.getByRole('link', { name: 'ไปที่ประสบการณ์' }).click();
  }
  await expect(page.locator('.chapter-rail a[aria-current="location"]')).toHaveAttribute('href', '#mountain');
  await page.getByRole('button', { name: 'แสดงอีก 3 งาน' }).click();
  await expect(page.locator('.work-row')).toHaveCount(7);
  await page.locator('.work-row').filter({ hasText: 'iApp EKYB' }).click();
  await expect(page.getByRole('dialog')).toContainText('5,000');
  await page.getByRole('button', { name: 'ปิดรายละเอียด' }).click();
  expect(errors).toEqual([]);
});

test('project search, filters, pagination and accessible dialog work', async ({ page }) => {
  await page.goto('/#sky');
  await expect(page.locator('.project-card')).toHaveCount(6);
  await expect(page.locator('.project-grid')).toContainText('Money Maow');
  await expect(page.locator('.project-grid')).toContainText('NestJS JWT');
  await page.getByRole('button', { name: 'หน้า 5' }).click();
  await expect(page.locator('.project-card')).toHaveCount(1);
  await expect(page).toHaveURL(/page=5/);
  await page.getByRole('button', { name: 'หน้าก่อนหน้า' }).click();
  await expect(page.locator('.project-card')).toHaveCount(6);
  await page.getByRole('button', { name: 'ปรับตัวกรอง' }).click();
  await expect(page.getByRole('textbox', { name: 'ค้นหาโปรเจกต์' })).toBeFocused();
  await page.getByRole('button', { name: 'API', exact: true }).click();
  await expect(page.locator('.project-card')).toHaveCount(2);
  await page.getByRole('button', { name: /^ทั้งหมด/ }).click();
  await page.getByRole('textbox', { name: 'ค้นหาโปรเจกต์' }).fill('Chatbot AI with RAG');
  await expect(page.locator('.project-card')).toHaveCount(1);
  await page.locator('.project-card').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Source code' })).toHaveAttribute('href', 'https://github.com/unikonkon/NextJS_Chatbot_AI_with_RAG');
  await expect(dialog.getByRole('link', { name: 'เปิดเว็บไซต์' })).toHaveAttribute('href', 'https://chatbot-ai-with-sell-products.vercel.app/');
  await expect(dialog.locator('.dialog-links')).toBeInViewport();
  await expect(page).toHaveURL(/project=chatbot-ai-with-rag/);
  await dialog.getByRole('button', { name: 'ภาพก่อนหน้า' }).click();
  await expect(dialog.locator('.gallery-thumbs .selected')).toBeInViewport();
  await dialog.getByRole('button', { name: 'ดูภาพเต็ม' }).click();
  await expect(page.locator('.full-gallery')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.full-gallery')).not.toBeVisible();
  await expect(dialog.locator('.gallery-tools').first()).toContainText('9 / 9');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('.project-card')).toBeFocused();
  await page.getByRole('textbox', { name: 'ค้นหาโปรเจกต์' }).fill('no-matching-project-123');
  await expect(page.getByRole('heading', { name: 'ยังไม่พบโปรเจกต์ที่ค้นหา' })).toBeVisible();
  await page.getByRole('button', { name: 'ล้างคำค้น' }).click();
  await expect(page.locator('.project-card')).toHaveCount(6);
});

test('reduced motion, resume download, and clipboard work', async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'เปิดภาพเคลื่อนไหว' })).toHaveAttribute('aria-pressed', 'true');
  const downloading = page.waitForEvent('download');
  await page.getByRole('link', { name: 'ดาวน์โหลดเรซูเม่' }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe('Suthep-Jantawee-Resume.pdf');
  expect(await download.failure()).toBeNull();
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'คัดลอกอีเมล' }).click();
  await expect(page.locator('.copy-feedback')).toContainText('คัดลอกแล้ว');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('bananammm0001@gmail.com');
});

test('content remains usable when WebGL is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type.includes('webgl')) return null;
      return original.apply(this, [type, ...args] as Parameters<typeof original>);
    } as typeof original;
  });
  await page.goto('/');
  await expect(page.locator('.world-fallback')).toHaveCount(1);
  await page.locator('#space').evaluate(el => el.scrollIntoView({behavior:'instant'}));
  await expect(page.locator('.app')).toHaveAttribute('data-chapter', 'space');
  await expect(page.locator('.toolkit-group')).toHaveCount(8);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.getByRole('textbox', { name: 'ค้นหาโปรเจกต์' }).fill('Chatbot AI with RAG');
  await expect(page.locator('.project-card')).toHaveCount(1);
});

test('reading mode, skill navigation, email fallback and mobile menu', async ({page}, testInfo) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('denied')) } });
  });
  await page.goto('/');
  if (testInfo.project.name === 'mobile') {
    const toggle = page.locator('.menu-toggle');
    await toggle.click();
    await page.keyboard.press('Tab');
    await expect(page.locator('.main-nav > a').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await page.locator('.hero-facts strong').first().click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await page.getByRole('button', { name: 'จุดพักถัดไป' }).click();
    await expect(page.locator('.camp-slider')).toContainText('จุดพัก 2 จาก 4');
  }
  await page.getByRole('button', { name: 'ดูครบ 8 หมวด' }).click();
  await expect(page.locator('.toolkit-grid .toolkit-group')).toHaveCount(8);
  await page.getByRole('button', { name: 'โหมดอ่าน' }).click();
  await expect(page.locator('canvas')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.app')).toHaveClass(/reading/);
  await expect(page.locator('.toolkit-group')).toHaveCount(8);
  await page.getByRole('button', { name: 'คัดลอกอีเมล' }).click();
  await expect(page.locator('.copy-feedback')).toContainText('คัดลอกไม่ได้');
  expect(await page.evaluate(() => getSelection()?.toString())).toContain('@gmail.com');
  await page.getByRole('button', { name: 'กลับสู่ฉาก 3D' }).click();
  await expect(page.locator('canvas')).toHaveCount(1);
});

test('compact layouts keep the main action in view and skill groups within the page', async ({page}, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  for (const viewport of [{width:320,height:640},{width:844,height:390}]) {
    await page.setViewportSize(viewport);
    await expect(page.locator('.hero-actions .primary')).toBeInViewport({ratio:1});
    await expect(page.locator('.toolkit-grid .toolkit-group')).toHaveCount(8);
    expect(await page.locator('.toolkit-group').evaluateAll(groups => groups.every(el => {
      const r = el.getBoundingClientRect();
      return r.x >= 0 && r.right <= innerWidth;
    }))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});
