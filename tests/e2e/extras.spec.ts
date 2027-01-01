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

test('music and sound have their own buttons on every screen', async ({ party }) => {
  const { tv } = party;
  await party.openTv();
  const screens = tv.locator('main > section');
  expect(await screens.count()).toBe(9);
  for (const screen of await screens.all()) {
    await expect(screen.locator('.mus')).toHaveCount(1);
    await expect(screen.locator('.snd')).toHaveCount(1);
  }
  const music = tv.locator('#start .mus');
  const sound = tv.locator('#start .snd');
  await expect(music).toHaveText('Music: loud');
  await expect(sound).toHaveText('Sound: on');
  await sound.click();
  await expect(sound).toHaveText('Sound: off');
  await expect(music).toHaveText('Music: loud');
  for (const level of ['quiet', 'off', 'loud', 'quiet']) {
    await music.click();
    await expect(music).toHaveText(`Music: ${level}`);
  }
  await expect(sound).toHaveText('Sound: off');

  // The M key turns everything off, then puts it back as it was.
  await tv.keyboard.press('m');
  await expect(music).toHaveText('Music: off');
  await expect(sound).toHaveText('Sound: off');
  await tv.keyboard.press('m');
  await expect(music).toHaveText('Music: quiet');
  await expect(sound).toHaveText('Sound: off');
});

test('sound and voting settings are kept', async ({ party }) => {
  const { tv } = party;
  await party.openTv();
  await party.play();
  await tv.locator('#hub .mus').click();
  await tv.locator('#hub .snd').click();
  await tv.locator('.jtog').click();
  await tv.reload();
  await expect(tv.locator('#hub .mus')).toHaveText('Music: quiet');
  await expect(tv.locator('#hub .snd')).toHaveText('Sound: off');
  await expect(tv.locator('.jtog')).toHaveText('Phone voting: off');
});

test('a TV that was muted in an older version stays silent', async ({ party }) => {
  const { tv } = party;
  await party.openTv();
  await party.addBots(['Leo', 'Ana']);
  await party.shuffle();
  await tv.evaluate(() => {
    const key = 'localhost-party-games';
    const saved = JSON.parse(localStorage.getItem(key) ?? '{}');
    localStorage.setItem(key, JSON.stringify({ ...saved, muted: true }));
  });
  await tv.reload();
  await expect(tv.locator('#start .mus')).toHaveText('Music: off');
  await expect(tv.locator('#start .snd')).toHaveText('Sound: off');
  await expect(tv.locator('#start')).toContainText('Leo');
});
