import type { Page } from '@playwright/test';
import { expect, test } from './party.ts';

/** Loads each icon of a page as a picture, and gives their widths. A broken one is 0. */
const iconWidths = (page: Page) =>
  page.evaluate(() =>
    Promise.all(
      [...document.querySelectorAll<HTMLLinkElement>('link[rel="icon"], link[rel="apple-touch-icon"]')].map(
        (link) =>
          new Promise<number>((resolve) => {
            const image = new Image();
            image.onload = () => resolve(image.naturalWidth);
            image.onerror = () => resolve(0);
            image.src = link.href;
          }),
      ),
    ),
  );

test('the TV shows the name and the logo, at every size', async ({ party }) => {
  const { tv } = party;
  await party.openTv();
  await expect(tv).toHaveTitle('NYE Party Games');
  await expect(tv.getByRole('heading', { name: 'NYE Party Games' })).toBeVisible();
  const logo = tv.getByRole('img', { name: 'NYE Party Games' });
  await expect.poll(() => logo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  expect((await iconWidths(tv)).every((width) => width > 0)).toBe(true);
  await party.addBots(Array.from({ length: 12 }, (_, i) => `Player ${i + 1}`));
  await party.shuffle();
  await party.expectToFit('start page with the logo');
  for (const size of [
    { width: 390, height: 844 },
    { width: 1280, height: 720 },
    { width: 1920, height: 1080 },
  ]) {
    await tv.setViewportSize(size);
    const box = await logo.boundingBox();
    if (!box) throw new Error('The logo is not on the page');
    expect(box.width, `width at ${size.width}`).toBeGreaterThan(200);
    expect(box.x, `left edge at ${size.width}`).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, `right edge at ${size.width}`).toBeLessThanOrEqual(size.width);
    expect(box.width / box.height, `shape at ${size.width}`).toBeCloseTo(1066 / 480, 1);
  }
});

test('phones show the name until someone joins, and have icons', async ({ party }) => {
  await party.openTv();
  const phone = await party.openPhone();
  await expect(phone).toHaveTitle('NYE Party Games');
  await expect(phone.locator('header')).toContainText('NYE Party Games');
  const widths = await iconWidths(phone);
  expect(widths).toHaveLength(2);
  expect(widths.every((width) => width > 0)).toBe(true);
  await phone.getByLabel('Your name').fill('Noor');
  await phone.getByRole('button', { name: 'Join' }).click();
  await expect(phone.locator('header')).toContainText('Noor');
  await expect(phone.locator('header')).not.toContainText('NYE Party Games');
});
