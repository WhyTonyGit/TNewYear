// Take the same visible shortcuts as a returning player.
export async function enter(page) {
  await page.click('#play')
  if (await page.locator('#skip').count()) await page.click('#skip')
  await page.waitForSelector('#game[data-view="front"]', { timeout: 10000 })
}
