/** Starts a private server for each test, with a TV page and as many phones as needed. */
import type { Server } from 'node:http';
import { join } from 'node:path';
import { type Browser, test as base, expect, type Page } from '@playwright/test';
import { createApp, listen } from '../../server/app.ts';
import type { PhoneMessage, PhoneScreen, PhoneState } from '../../web/src/shared/protocol.ts';

const root = join(import.meta.dirname, '../../dist');

/** A phone without a page. Much lighter than a browser, for filling a party. */
class Bot {
  state: Partial<PhoneState> = {};
  readonly name: string;
  private url: string;
  private timer: NodeJS.Timeout;

  constructor(url: string, name: string) {
    this.url = url;
    this.name = name;
    this.timer = setInterval(() => this.send(), 300);
    this.send({ type: 'join', name });
  }

  async send(message?: PhoneMessage) {
    try {
      const response = await fetch(this.url, { method: 'POST', body: JSON.stringify(message ?? {}) });
      this.state = (await response.json()) as PhoneState;
    } catch {
      // The server may stop before the bot does.
    }
  }

  async waitFor<K extends PhoneScreen['kind']>(kind: K): Promise<Extract<PhoneScreen, { kind: K }>> {
    await expect
      .poll(() => this.state.screen?.kind, { message: `${this.name} sees ${kind}`, timeout: 15_000 })
      .toBe(kind);
    return this.state.screen as Extract<PhoneScreen, { kind: K }>;
  }

  stop() {
    clearInterval(this.timer);
  }
}

export class Party {
  readonly bots: Bot[] = [];
  readonly errors: string[] = [];
  readonly tv: Page;
  readonly url: string;
  private browser: Browser;
  private app: Server;

  constructor(tv: Page, browser: Browser, app: Server, url: string) {
    this.tv = tv;
    this.browser = browser;
    this.app = app;
    this.url = url;
    this.watch(tv);
  }

  private watch(page: Page) {
    page.on('pageerror', (error) => this.errors.push(error.message));
  }

  async openTv(hash = '') {
    // Screenshots show an example address, not the one of this computer.
    await this.tv.route('**/api/address', (route) => route.fulfill({ body: '192.168.1.50:8026' }));
    await this.tv.goto(this.url + hash);
  }

  /** A real phone page, with its own storage. */
  async openPhone(): Promise<Page> {
    const context = await this.browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    this.watch(page);
    await page.goto(`${this.url}/phone`);
    return page;
  }

  async joinPhone(name: string): Promise<Page> {
    const phone = await this.openPhone();
    await phone.getByLabel('Your name').fill(name);
    await phone.getByRole('button', { name: 'Join' }).click();
    await expect(phone.locator('header')).toContainText(name);
    return phone;
  }

  async addBots(names: string[]) {
    for (const name of names) this.bots.push(new Bot(`${this.url}/api/phone?id=bot-${this.bots.length}`, name));
    for (const bot of this.bots) await expect.poll(() => bot.state.name, { timeout: 15_000 }).toBe(bot.name);
  }

  async shuffle() {
    await this.tv.getByRole('button', { name: 'Shuffle' }).click();
    await expect(this.tv.locator('#go')).toBeEnabled();
  }

  async play() {
    await this.tv.getByRole('button', { name: "Let's play" }).click();
    await expect(this.tv.locator('#hub')).toBeVisible();
  }

  async openGame(name: string) {
    await this.tv.locator('#gs button', { hasText: name }).click();
    await expect(this.tv.locator('#it')).toHaveText(name);
  }

  /** The celebration blocks clicks, so wait until it is over. */
  async settle() {
    await expect(this.tv.locator('#fx .say')).toHaveCount(0);
  }

  /** Nothing on the TV may need scrolling. */
  async expectToFit(what: string) {
    for (const size of [
      { width: 1280, height: 720 },
      { width: 1440, height: 760 },
      { width: 1920, height: 1080 },
    ]) {
      await this.tv.setViewportSize(size);
      await expect
        .poll(
          () =>
            this.tv.evaluate(() => {
              const main = document.querySelector('main') as HTMLElement;
              return Math.max(main.scrollHeight - main.clientHeight, main.scrollWidth - main.clientWidth);
            }),
          { message: `${what} fits ${size.width}x${size.height}`, timeout: 3000 },
        )
        .toBeLessThanOrEqual(1);
    }
  }

  scores(): Promise<number[]> {
    return this.tv
      .locator('#bar .d')
      .allTextContents()
      .then((texts) => texts.map(Number));
  }

  async screenshot(page: Page, name: string) {
    if (!process.env.SCREENSHOTS) return;
    await page.waitForTimeout(700);
    await page.screenshot({ path: join(root, '../docs', name) });
  }

  stopServer() {
    this.app.closeAllConnections();
    this.app.close();
  }

  stop() {
    for (const bot of this.bots) bot.stop();
    this.stopServer();
  }
}

export const test = base.extend<{ party: Party }>({
  party: async ({ page, browser }, use) => {
    const app = createApp(root);
    const port = await listen(app, [0], '127.0.0.1');
    const party = new Party(page, browser, app, `http://localhost:${port}`);
    await use(party);
    party.stop();
    expect(party.errors, 'errors on the pages').toEqual([]);
  },
});

export { expect };
