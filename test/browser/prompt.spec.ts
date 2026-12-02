import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { open } from './page.js';

const links = [
  { href: 'https://github.com/example/project', label: 'Star on GitHub', icon: 'star', count: 1204 },
  { href: 'https://ko-fi.com/example', label: 'Tip on Ko-fi', icon: 'coffee' },
  { href: 'https://github.com/sponsors/example', label: 'Sponsor on GitHub', icon: 'heart' },
];
const soon = { links, delay: 0.2, scroll: 0.25 };

/** Makes this browser a returning visitor's: one page view already counted. */
async function returning(page: Page): Promise<void> {
  await page.addInitScript(() => {
    if (!localStorage.getItem('tipjar-prompt')) localStorage.setItem('tipjar-prompt', '{"views":1}');
  });
}

async function axe(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).include('.tipjar-prompt').analyze();
  return violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`);
}

test.describe('support prompt card', () => {
  test('shows in the corner after the delay and some scrolling, without taking focus', async ({ page }) => {
    await returning(page);
    await open(page, { footer: true, prompt: soon });
    const card = page.locator('.tipjar-prompt');
    await page.waitForTimeout(400);
    await expect(card).toBeHidden();
    await page.mouse.wheel(0, 900);
    await expect(card).toBeVisible();
    await expect(page.getByRole('complementary', { name: 'Enjoying this?' })).toBeVisible();
    // Let it finish rising before measuring.
    await expect(card).toHaveCSS('opacity', '1');
    await page.waitForTimeout(250);
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
    const box = await card.boundingBox();
    const view = page.viewportSize();
    if (!box || !view) throw new Error('no box');
    expect(Math.round(view.width - (box.x + box.width))).toBe(16);
    expect(Math.round(view.height - (box.y + box.height))).toBe(16);
  });

  test('never shows on a first page view', async ({ page }) => {
    await open(page, { prompt: { ...soon, scroll: 0 } });
    await page.waitForTimeout(600);
    await expect(page.locator('.tipjar-prompt')).toBeHidden();
  });

  test('waits while someone types in a form field', async ({ page }) => {
    await returning(page);
    await open(page, { prompt: { ...soon, scroll: 0 } });
    await page.evaluate(() => {
      const input = document.createElement('input');
      input.setAttribute('aria-label', 'Name');
      document.querySelector('main')?.append(input);
      input.focus();
    });
    await page.waitForTimeout(600);
    await expect(page.locator('.tipjar-prompt')).toBeHidden();
    await page.locator('input').blur();
    await expect(page.locator('.tipjar-prompt')).toBeVisible();
  });

  test('Escape closes it from the keyboard, and it stays closed on the next page', async ({ page }) => {
    await returning(page);
    await open(page, { prompt: { ...soon, scroll: 0 } });
    const card = page.locator('.tipjar-prompt');
    await expect(card).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(card).toBeHidden();
    await page.reload();
    await page.waitForTimeout(600);
    await expect(card).toBeHidden();
  });

  test('the close button closes it and gives focus back', async ({ page }) => {
    await open(page, { buttons: [{}], prompt: { links } });
    await page.locator('.tipjar').focus();
    await page.evaluate(() => (window as unknown as { tipjarPrompt: { show: () => void } }).tipjarPrompt.show());
    await page.locator('.tipjar-prompt-close').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.tipjar-prompt')).toBeHidden();
    await expect(page.locator('.tipjar')).toBeFocused();
  });
});

test.describe('support prompt modal', () => {
  test('opens centred, holds focus, and Escape closes it and gives focus back', async ({ page }) => {
    await returning(page);
    await open(page, { buttons: [{}], prompt: { ...soon, scroll: 0, delay: 0.5, display: 'modal' } });
    await page.locator('.tipjar').focus();
    const dialog = page.getByRole('dialog', { name: 'Enjoying this?' });
    await expect(dialog).toBeVisible();
    await expect(page.locator('.tipjar-prompt-close')).toBeFocused();
    const box = await dialog.boundingBox();
    const view = page.viewportSize();
    if (!box || !view) throw new Error('no box');
    expect(Math.abs(box.x + box.width / 2 - view.width / 2)).toBeLessThan(1);
    for (const key of ['Tab', 'Tab', 'Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab']) {
      await page.keyboard.press(key);
      expect(await page.evaluate(() => !!document.activeElement?.closest('dialog'))).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.locator('.tipjar')).toBeFocused();
  });

  test('a click on the backdrop closes it, a click inside does not', async ({ page }) => {
    await open(page, { prompt: { links, display: 'modal' }, show: true });
    const dialog = page.locator('.tipjar-prompt');
    await dialog.locator('.tipjar-prompt-message').click();
    await expect(dialog).toBeVisible();
    await page.mouse.click(8, 8);
    await expect(dialog).toBeHidden();
  });
});

for (const colorScheme of ['light', 'dark'] as const) {
  for (const display of ['card', 'modal'] as const) {
    test(`axe: the ${display} passes on a ${colorScheme} page`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await open(page, { prompt: { links, display, newTab: true }, show: true });
      await expect(page.locator('.tipjar-prompt')).toBeVisible();
      expect(await axe(page)).toEqual([]);
    });
  }
}

test('nothing slides for people who ask for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, { prompt: { links }, show: true });
  const motion = await page
    .locator('.tipjar-prompt')
    .evaluate((el) => [getComputedStyle(el).transitionDuration, getComputedStyle(el).translate]);
  expect(motion[0]?.split(', ').every((d) => d === '0s')).toBe(true);
  expect(motion[1]).toBe('none');
});
