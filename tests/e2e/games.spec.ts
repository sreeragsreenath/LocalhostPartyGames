import { expect, test } from './party.ts';

// Shorter celebrations, and no confetti in the way.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const CARD_GAMES = [
  ['Name that film', 2],
  ['Zoomed in', 5],
  ['World tour', 2],
  ['Foodie face-off', 2],
  ['Blurry beasts', 5],
  ['Who said it?', 2],
] as const;

for (const [name, points] of CARD_GAMES) {
  test(`${name}: a right answer, a steal and a pass`, async ({ party }) => {
    const { tv } = party;
    await party.openTv();
    await party.play();
    await party.openGame(name);
    await tv.locator('#is').click();
    await expect(tv.locator('#mt')).toContainText('1 of');
    await party.expectToFit(name);
    await tv.locator('#ops [data-right=true]').click();
    expect(await party.scores()).toEqual([points, 0]);
    await party.settle();
    await party.expectToFit(`${name} answer`);

    await tv.locator('#nx').click();
    await expect(tv.locator('#mt')).toContainText('2 of');
    await tv.locator('#ops [data-right=false]').first().click();
    await expect(tv.locator('#who')).toContainText('can steal');
    await party.settle();
    await tv.locator('#ops [data-right=true]').click();
    expect(await party.scores()).toEqual([points + 1, 0]);
    await party.settle();

    await tv.locator('#nx').click();
    await expect(tv.locator('#mt')).toContainText('3 of');
    await tv.locator('#ops [data-right=false]').first().click();
    await party.settle();
    await tv.locator('#nx').click();
    await expect(tv.locator('#who')).toContainText('Nobody got it');
    await expect(tv.locator('#ops .yes')).toHaveCount(1);
    expect(await party.scores()).toEqual([points + 1, 0]);
  });
}

test('True or fake: one guess each, and no steal', async ({ party }) => {
  const { tv } = party;
  await party.openTv();
  await party.play();
  await party.openGame('True or fake');
  await tv.locator('#is').click();
  await expect(tv.locator('#ops button')).toHaveText([/True/, /Fake/]);
  await tv.locator('#ops [data-right=false]').click();
  await expect(tv.locator('#who')).toContainText('No points this time');
  await expect(tv.locator('#ops .yes')).toHaveCount(1);
  await party.settle();
  await tv.locator('#nx').click();
  await tv.locator('#ops [data-right=true]').click();
  expect(await party.scores()).toEqual([0, 1]);
});

test('a deck plays every question once, then returns to the menu', async ({ party }) => {
  const { tv } = party;
  await party.openTv();
  await party.play();
  await party.openGame('Foodie face-off');
  await tv.locator('#is').click();
  const seen = new Set<string>();
  for (let i = 1; i <= 9; i++) {
    await expect(tv.locator('#mt')).toContainText(`${i} of 9`);
    seen.add((await tv.locator('#clue img').getAttribute('src')) ?? '');
    await expect
      .poll(() => tv.locator('#clue img').evaluate((img) => (img as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
    await tv.locator('#ops [data-right=true]').click();
    await party.settle();
    await tv.locator('#nx').click();
  }
  expect(seen.size).toBe(9);
  await expect(tv.locator('#hub')).toBeVisible();
  await expect(tv.locator('#gs button', { hasText: 'Foodie' })).toContainText('9 of 9 played');
});

test('the quiz calendar plays a month and marks it done', async ({ party }) => {
  const { tv } = party;
  await party.openTv();
  await party.play();
  await party.openGame('2026 quiz');
  await tv.locator('#is').click();
  await expect(tv.locator('#cal button')).toHaveCount(12);
  await expect(tv.locator('#cal')).toContainText('January');
  await party.expectToFit('calendar');
  await tv.locator('#cal button').first().click();
  for (let i = 1; i <= 4; i++) {
    await expect(tv.locator('#mt')).toHaveText(`January, question ${i} of 4`);
    await party.expectToFit(`January ${i}`);
    await tv.locator('#ops [data-right=true]').click();
    await party.settle();
    await party.expectToFit(`January ${i} answer`);
    await tv.locator('#nx').click();
  }
  await expect(tv.locator('#cal button').first()).toBeDisabled();
  expect(await party.scores()).toEqual([4, 4]);
  await tv.locator('#rnd').click();
  await expect(tv.locator('#mt')).toContainText('question 1 of 4');
});

test('pictures clear up and lose points over time', async ({ party }) => {
  const { tv } = party;
  await tv.clock.install();
  await party.openTv();
  await party.play();
  for (const name of ['Zoomed in', 'Blurry beasts']) {
    await party.openGame(name);
    await tv.locator('#is').click();
    await expect(tv.locator('#who')).toContainText('5 points');
    await tv.waitForTimeout(300);
    const canvas = () => tv.locator('#clue canvas').evaluate((element) => (element as HTMLCanvasElement).toDataURL());
    const first = await canvas();
    await tv.clock.runFor(6100);
    await expect(tv.locator('#who')).toContainText('4 points');
    expect(await canvas()).not.toBe(first);
    await tv.clock.runFor(30_000);
    await expect(tv.locator('#who')).toContainText('1 point now');
    await tv.locator('#bk').click();
  }
});

test('rounds without phones: cards, buzzes and the clock', async ({ party }) => {
  const { tv } = party;
  await tv.clock.install();
  await party.openTv();
  await party.play();

  await party.openGame("Don't say it");
  await tv.locator('#is').click();
  await tv.getByRole('button', { name: 'Start 60 seconds' }).click();
  await expect(tv.locator('#rc .ban span')).toHaveCount(4);
  await party.expectToFit("Don't say it");
  await tv.getByRole('button', { name: 'Got it' }).click();
  await tv.getByRole('button', { name: 'Got it' }).click();
  await tv.getByRole('button', { name: 'Got it' }).click();
  await tv.getByRole('button', { name: 'Skip' }).click();
  await tv.getByRole('button', { name: 'Buzz!' }).click();
  await tv.clock.runFor(61_000);
  await expect(tv.locator('#rc')).toContainText('+2 for');
  await expect(tv.locator('#rc')).toContainText('Buzzed 1 time');
  expect(await party.scores()).toEqual([2, 0]);
  await tv.clock.runFor(3000);

  await tv.locator('#rq').click();
  await party.openGame('Dumb charades');
  await tv.locator('#is').click();
  await tv.getByRole('button', { name: 'Hollywood' }).click();
  await expect(tv.getByRole('button', { name: 'Hollywood' })).toHaveClass(/on/);
  await tv.getByRole('button', { name: 'Start 60 seconds' }).click();
  await expect(tv.locator('#rc .ban')).toHaveCount(0);
  await tv.getByRole('button', { name: 'Got it' }).click();
  await tv.clock.runFor(61_000);
  expect(await party.scores()).toEqual([2, 1]);
});

test('charades with phones: a secret card, team guesses and split votes', async ({ party }) => {
  const { tv } = party;
  await party.openTv();
  await party.addBots(['Leo', 'Ana', 'Sam', 'Priya', 'Omar', 'Zoe']);
  await party.shuffle();
  await party.play();
  await party.openGame('Dumb charades');
  await tv.locator('#is').click();
  await expect(tv.locator('#rc')).toContainText('The card is on');

  await expect.poll(() => party.bots.filter((bot) => bot.state.screen?.kind === 'ready').length).toBe(1);
  const performer = party.bots.find((bot) => bot.state.screen?.kind === 'ready');
  if (!performer) throw new Error('Nobody is up');
  await performer.send({ type: 'action', action: 'go', cardId: 0 });
  const card = await performer.waitFor('card');
  expect(card).toMatchObject({ mine: true, teamVotes: true });
  await expect(tv.locator('#rc')).toContainText(`${performer.name} is acting`);
  await expect(tv.locator('#rc')).not.toContainText(card.word);

  const team = party.bots.filter((bot) => bot !== performer && bot.state.team === performer.state.team);
  const others = party.bots.filter((bot) => bot.state.team !== performer.state.team);
  expect(team).toHaveLength(2);
  for (const bot of others) expect(bot.state.screen?.kind).toBe('wait');

  // Both teammates are right: 1 point.
  for (const bot of team) {
    const { cardId, options } = await bot.waitFor('guess');
    await bot.send({ type: 'guess', cardId, choice: options.indexOf(card.word) });
  }
  await expect(tv.locator('#rc p')).toHaveText('1 so far');

  // One of two is right: half a point.
  const nextCard = async (after: number) => {
    await expect
      .poll(() => (performer.state.screen?.kind === 'card' ? performer.state.screen.cardId : after))
      .toBeGreaterThan(after);
    return performer.waitFor('card');
  };
  const second = await nextCard(card.cardId);
  for (const [i, bot] of team.entries()) {
    await expect.poll(() => (bot.state.screen?.kind === 'guess' ? bot.state.screen.cardId : 0)).toBe(second.cardId);
    const { options } = await bot.waitFor('guess');
    const right = options.indexOf(second.word);
    await bot.send({ type: 'guess', cardId: second.cardId, choice: i ? right : (right + 1) % 4 });
  }
  await expect(tv.locator('#rc p')).toHaveText('1.5 so far');

  // Only the performer can skip, and an old card does not count.
  const third = await nextCard(second.cardId);
  await team[0]?.send({ type: 'action', action: 'skip', cardId: third.cardId });
  await performer.send({ type: 'action', action: 'skip', cardId: second.cardId });
  await tv.waitForTimeout(1200);
  expect(performer.state.screen).toMatchObject({ cardId: third.cardId });
  await performer.send({ type: 'action', action: 'skip', cardId: third.cardId });
  await nextCard(third.cardId);
});

test("Don't say it with phones: the other team sees the word and can buzz", async ({ party }) => {
  const { tv } = party;
  await party.openTv();
  await party.addBots(['Leo', 'Ana', 'Sam', 'Priya']);
  await party.shuffle();
  await party.play();
  await party.openGame("Don't say it");
  await tv.locator('#is').click();
  await expect.poll(() => party.bots.some((bot) => bot.state.screen?.kind === 'ready')).toBe(true);
  const performer = party.bots.find((bot) => bot.state.screen?.kind === 'ready');
  const rival = party.bots.find((bot) => bot.state.team !== performer?.state.team);
  if (!performer || !rival) throw new Error('Nobody is up');
  await performer.send({ type: 'action', action: 'go', cardId: 0 });
  const seen = await rival.waitFor('card');
  expect(seen.mine).toBe(false);
  expect(seen.banned).toHaveLength(4);
  await rival.send({ type: 'action', action: 'buzz', cardId: seen.cardId });
  await expect
    .poll(() => (rival.state.screen?.kind === 'card' ? rival.state.screen.cardId : 0))
    .toBeGreaterThan(seen.cardId);
});
