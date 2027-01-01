import { expect, test } from './party.ts';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('admin: the first password is kept, and scores can be corrected', async ({ party }) => {
  const { tv } = party;
  await party.openTv();
  await party.addBots(['Leo', 'Ana']);
  await party.shuffle();
  await party.play();
  await tv.locator('#ag').click();
  const password = tv.getByLabel(/Admin password/);
  await password.fill('sesame');
  await tv.getByRole('button', { name: 'Unlock' }).click();
  await expect(tv.getByRole('button', { name: 'Lock admin' })).toBeVisible();
  await tv.getByRole('button', { name: 'Lock admin' }).click();
  await password.fill('wrong');
  await password.press('Enter');
  await expect(tv.locator('#am')).toHaveText('Wrong password. Try again.');
  await password.fill('sesame');
  await password.press('Enter');

  await tv.getByRole('button', { name: 'Give a point to Leo' }).click();
  await tv.getByLabel('Score for Ana').fill('4.5');
  await tv.getByLabel('Score for Ana').press('Enter');
  expect((await party.scores()).sort()).toEqual([1, 4.5]);
  await tv.locator('#ts0').fill('10');
  await tv.locator('#ts0').press('Enter');
  expect((await party.scores())[0]).toBe(10);
  await tv.getByLabel('Score for Ana').fill('-3');
  await tv.getByLabel('Score for Ana').press('Enter');
  await expect(tv.getByLabel('Score for Ana')).toHaveValue('4.5');
  await party.expectToFit('admin');

  await tv.locator('#rst').click();
  await tv.locator('#rst').click();
  expect(await party.scores()).toEqual([0, 0]);
  await expect(tv.locator('#pl .pr')).toHaveCount(2);
});

test('admin: resetting one game takes back only its points', async ({ party }) => {
  const { tv } = party;
  await party.openTv();
  await party.play();
  for (const game of ['World tour', 'Who said it?']) {
    await party.openGame(game);
    await tv.locator('#is').click();
    await tv.locator('#ops [data-right=true]').click();
    await party.settle();
    await tv.locator('#bk').click();
  }
  expect(await party.scores()).toEqual([2, 2]);
  await tv.locator('#ag').click();
  await tv.getByLabel(/Admin password/).fill('x');
  await tv.getByRole('button', { name: 'Unlock' }).click();
  const reset = tv.locator('[data-reset=where]');
  await reset.click();
  await expect(reset).toHaveText('Sure?');
  await reset.click();
  expect(await party.scores()).toEqual([0, 2]);
  await tv.locator('#board [data-go=hub]').click();
  await expect(tv.locator('#gs button', { hasText: 'World tour' })).toContainText('0 of 13 played');
  await expect(tv.locator('#gs button', { hasText: 'Who said it?' })).toContainText('1 of 13 played');
});

test('the winners page names the team', async ({ party }) => {
  const { tv } = party;
  await party.openTv();
  await party.play();
  await tv.locator('#hub [data-go=win]').click();
  await expect(tv.locator('#wt')).toHaveText("It's a tie!");
  await tv.locator('#win [data-go=hub]').click();
  await party.openGame('World tour');
  await tv.locator('#is').click();
  await tv.locator('#ops [data-right=true]').click();
  await party.settle();
  await tv.locator('#bk').click();
  await tv.locator('#hub [data-go=win]').click();
  await expect(tv.locator('#wt')).toHaveText('Team Blue wins!');
  await party.expectToFit('winners');
});

test('the countdown takes over before midnight and celebrates', async ({ party }) => {
  const { tv } = party;
  await tv.clock.install({ time: new Date(2029, 11, 31, 23, 58, 50) });
  await party.openTv();
  await expect(tv.locator('#start')).toBeVisible();
  await tv.clock.runFor(11_000);
  await expect(tv.locator('#count')).toBeVisible();
  await expect(tv.locator('#cl')).toHaveText('Get your drinks ready');
  await tv.clock.runFor(51_000);
  await expect(tv.locator('#count')).toHaveClass('ten');
  await tv.clock.runFor(10_000);
  await expect(tv.locator('#cn')).toHaveText('Happy New Year 2030!');
  await tv.locator('#cx').click();
  await expect(tv.locator('#start')).toBeVisible();
});

test('the practice countdown runs its last ten seconds', async ({ party }) => {
  const { tv } = party;
  await tv.clock.install({ time: new Date(2029, 5, 1) });
  await party.openTv('/#new-year');
  await expect(tv.locator('#cl')).toHaveText('Seattle, 2030 starts in');
  await tv.locator('#ct').click();
  await tv.clock.runFor(1500);
  await expect(tv.locator('#count')).toHaveClass('ten');
  await tv.clock.runFor(10_000);
  await expect(tv.locator('#cn')).toHaveText('Happy New Year 2030!');
});

test('sound and voting settings are kept', async ({ party }) => {
  const { tv } = party;
  await party.openTv();
  await party.play();
  await tv.keyboard.press('m');
  await expect(tv.locator('#hub .mut')).toHaveText('Unmute');
  await tv.locator('.mus').click();
  await expect(tv.locator('.mus')).toHaveText('Music: quiet');
  await tv.locator('.snd').click();
  await tv.locator('.jtog').click();
  await tv.reload();
  await expect(tv.locator('#hub .mut')).toHaveText('Unmute');
  await expect(tv.locator('.mus')).toHaveText('Music: quiet');
  await expect(tv.locator('.snd')).toHaveText('Effects: off');
  await expect(tv.locator('.jtog')).toHaveText('Phone voting: off');
});
