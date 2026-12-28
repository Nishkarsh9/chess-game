import { expect, test } from '@playwright/test';

const square = (page, name) => page.locator(`[data-square=${name}]`);
const status = (page) => page.getByRole('status');

async function play(page, moves) {
  for (const move of moves.split(' ')) {
    await square(page, move.slice(0, 2)).click();
    await square(page, move.slice(2, 4)).click();
  }
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('plays a full game to checkmate and starts another', async ({ page }) => {
  await play(page, 'f2f3 e7e5 g2g4 d8h4');
  await expect(status(page)).toHaveText('Black wins by checkmate');
  await page.getByRole('dialog').getByRole('button', { name: 'New game' }).click();
  await expect(status(page)).toHaveText('White to move');
});

test('rejects illegal and out-of-turn moves', async ({ page }) => {
  await play(page, 'e2e5');
  await expect(status(page)).toHaveText('White to move');
  await play(page, 'e7e5');
  await expect(status(page)).toHaveText('White to move');
});

test('announces check and undoes a move', async ({ page }) => {
  await play(page, 'e2e4 f7f5 d1h5');
  await expect(status(page)).toHaveText('Black is in check');
  await page.getByRole('button', { name: 'Undo move' }).click();
  await expect(status(page)).toHaveText('White to move');
});

test('promotes a pawn to the chosen piece', async ({ page }) => {
  await play(page, 'a2a4 b7b5 a4b5 a7a6 b5a6 c8b7 a6b7 h7h6 b7a8');
  await page.getByRole('button', { name: 'knight', exact: true }).click();
  await expect(square(page, 'a8')).toHaveAccessibleName('a8, White knight');
});

test('fits the screen without sideways scrolling', async ({ page }) => {
  await expect(page.locator('.board')).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
