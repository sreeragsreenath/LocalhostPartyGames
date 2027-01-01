import { expect, test } from './party.ts';

const FRIENDS = ['Leo', 'Ana', 'Sam', 'Priya', 'Omar'];

test('a whole party: join, shuffle, vote, score and reset', async ({ party }) => {
  const { tv } = party;
  await party.openTv();
  const phone = await party.openPhone();
  await phone.getByLabel('Your name').fill('Maya');
  await party.screenshot(phone, 'phone-join.png');
  await phone.getByRole('button', { name: 'Join' }).click();
  await expect(tv.locator('#ros')).toContainText('Maya');
  await party.addBots(FRIENDS);

  await phone.getByRole('button', { name: 'Change my name' }).click();
  await phone.getByLabel('Your name').fill('leo');
  await phone.getByRole('button', { name: 'Save' }).click();
  await expect(phone.locator('main')).toContainText('That name is taken');
  await phone.getByLabel('Your name').fill('Mia');
  await phone.getByRole('button', { name: 'Save' }).click();
  await expect(tv.locator('#ros')).toContainText('Mia');
  await expect(tv.locator('#ros')).not.toContainText('Maya');

  await party.shuffle();
  await expect(tv.locator('fieldset.A .pmv')).toHaveCount(3);
  await expect(tv.locator('fieldset.B .pmv')).toHaveCount(3);
  await expect(phone.locator('header')).toContainText(/Team (Blue|Red)/);
  await party.expectToFit('start page');
  await party.screenshot(tv, 'tv-start.png');

  await party.play();
  await expect(tv.locator('#gs button')).toHaveCount(10);
  await party.expectToFit('game menu');
  for (const label of ['#cb', '#hub .jurl']) {
    const fits = await tv.locator(label).evaluate((element) => element.scrollWidth <= element.clientWidth);
    expect(fits, `${label} stays inside its box`).toBe(true);
  }
  await party.screenshot(tv, 'tv-games.png');

  await party.openGame('World tour');
  await expect(phone.locator('main')).toContainText('You see a photo of a famous place');
  await party.expectToFit('rules');
  await tv.locator('#is').click();
  await expect(tv.locator('#who')).toContainText('Vote on your phone!');
  await expect(phone.locator('main')).toContainText('Tap your answer');
  await party.screenshot(tv, 'tv-question.png');
  await party.screenshot(phone, 'phone-vote.png');

  // Everyone is right, except one player who changes to a wrong answer.
  const options = await tv
    .locator('#ops button')
    .evaluateAll((list) => list.map((b) => (b as HTMLElement).dataset.right));
  const right = options.indexOf('true');
  const wrong = options.indexOf('false');
  for (const bot of party.bots) {
    const { questionId } = await bot.waitFor('vote');
    await bot.send({ type: 'vote', questionId, choice: right });
  }
  await phone.locator('main button').nth(right).click();
  await phone.locator('main button').nth(wrong).click();
  await expect(phone.locator('main')).toContainText('Locked in');
  await expect(tv.locator('#ops .yes')).toBeVisible();
  await expect(phone.locator('main')).toContainText('Not this time');
  // 3 of 3 earns 2 points, and 2 of 3 earns part of them.
  expect((await party.scores()).sort()).toEqual([1.3, 2]);
  await expect(tv.locator('#ops .vt i')).toHaveCount(6);
  await party.settle();
  await party.expectToFit('answer');

  await tv.locator('#bk').click();
  await tv.locator('#hub [data-go=board]').click();
  await expect(tv.locator('#pl .pr')).toHaveCount(6);
  await party.expectToFit('scoreboard');
  await party.screenshot(tv, 'tv-scores.png');

  // Everything is still there after a refresh.
  await tv.reload();
  await expect(tv.locator('#hub')).toBeVisible();
  expect((await party.scores()).sort()).toEqual([1.3, 2]);

  for (const bot of party.bots) bot.stop();
  const reset = tv.locator('#hub .rsa');
  await reset.click();
  await expect(reset).toHaveText('Tap again to erase everything');
  await reset.click();
  await expect(tv.locator('#start')).toBeVisible();
  await expect(tv.locator('.pmv')).toHaveCount(0);
  await expect(phone.locator('main')).toContainText('New game! Tap Join to play.');
});

test('selfies are mirrored and show on the TV', async ({ party }) => {
  await party.openTv();
  const phone = await party.joinPhone('Maya');
  const before = await phone.locator('main .mypic').getAttribute('src');
  const red_blue = await phone.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 200;
    const context = canvas.getContext('2d') as CanvasRenderingContext2D;
    context.fillStyle = '#f00';
    context.fillRect(0, 0, 100, 200);
    context.fillStyle = '#00f';
    context.fillRect(100, 0, 100, 200);
    return canvas.toDataURL('image/png').split(',')[1] as string;
  });
  const buffer = Buffer.from(red_blue, 'base64');
  await phone.locator('#f').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer });
  await expect(phone.locator('main .mypic')).not.toHaveAttribute('src', before ?? '');
  const face = (await phone.locator('main .mypic').getAttribute('src')) as string;
  await expect(party.tv.locator('#ros .av')).toHaveAttribute('src', face);
  const [red, , blue] = await phone.locator('main .mypic').evaluate((image) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 96;
    const context = canvas.getContext('2d') as CanvasRenderingContext2D;
    context.drawImage(image as HTMLImageElement, 0, 0);
    return [...context.getImageData(10, 48, 1, 1).data];
  });
  expect(blue).toBeGreaterThan(200);
  expect(red).toBeLessThan(60);

  await phone.locator('#f').setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('no') });
  await expect(phone.locator('main')).toContainText('That picture did not open');
});

test('60 players fit on the TV and vote together', async ({ party }) => {
  const { tv } = party;
  await party.openTv();
  await party.addBots(Array.from({ length: 60 }, (_, i) => `Player ${i + 1}`));
  await party.shuffle();
  await expect(tv.locator('fieldset.A .pmv')).toHaveCount(30);
  await party.expectToFit('start page with 60 players');
  await party.play();
  await party.expectToFit('game menu with 60 players');
  await party.openGame('True or fake');
  await tv.locator('#is').click();
  await Promise.all(
    party.bots.map(async (bot, i) => {
      const { questionId } = await bot.waitFor('vote');
      await bot.send({ type: 'vote', questionId, choice: i % 2 });
    }),
  );
  await expect(tv.locator('#ops .yes')).toBeVisible({ timeout: 20_000 });
  const counts = await tv.locator('#ops .vt i').allTextContents();
  expect(counts.length).toBeLessThanOrEqual(4);
  expect(counts.reduce((sum, text) => sum + Number(text.split(' ').at(-1)), 0)).toBe(60);
  await party.settle();
  await party.expectToFit('answer with 60 players');
  await tv.locator('#bk').click();
  await tv.locator('#hub [data-go=board]').click();
  await party.expectToFit('scoreboard with 60 players');
});

test('the host can move and remove players, and latecomers join the smaller team', async ({ party }) => {
  const { tv } = party;
  await party.openTv();
  const phone = await party.joinPhone('Maya');
  await party.addBots(['Leo', 'Ana', 'Sam']);
  await party.shuffle();
  await tv.locator('fieldset.A .pmv').first().click();
  await expect(tv.locator('fieldset.A .pmv')).toHaveCount(1);
  await expect(tv.locator('fieldset.B .pmv')).toHaveCount(3);
  await party.addBots(['Zoe']);
  await expect(tv.locator('fieldset.A')).toContainText('Zoe');
  await tv.getByRole('button', { name: 'Remove Maya' }).click();
  await expect(phone.locator('main')).toContainText('You were taken off the list');
  await phone.getByRole('button', { name: 'Join' }).click();
  await expect(tv.locator('#tf')).toContainText('Maya');

  await tv.locator('#n0').fill('<b>Tigers</b>');
  await party.play();
  await expect(tv.locator('#bar')).toContainText('<b>Tigers</b>');
});

test('phones and the TV say when the server is gone', async ({ party }) => {
  await party.openTv();
  const phone = await party.joinPhone('Maya');
  party.stopServer();
  await expect(phone.locator('main')).toContainText('Lost the party', { timeout: 20_000 });
  await expect(party.tv.locator('#start .jwho')).toContainText('The server has stopped', { timeout: 20_000 });
});

test('a reset right after a refresh still reaches every phone', async ({ party }) => {
  const { tv } = party;
  await party.openTv();
  const phone = await party.joinPhone('Maya');
  for (let i = 0; i < 3; i++) {
    await tv.reload();
    await tv.locator('#start .rsa').click();
    await tv.locator('#start .rsa').click();
    await expect(phone.locator('main')).toContainText('New game! Tap Join to play.');
    // The phone must wait for its player, and not join again by itself.
    await phone.waitForTimeout(4000);
    await expect(tv.locator('#ros')).not.toContainText('Maya');
    await phone.getByRole('button', { name: 'Join' }).click();
    await expect(tv.locator('#ros')).toContainText('Maya');
  }
});
