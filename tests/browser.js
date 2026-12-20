import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
try {
  const url = process.env.LAB_URL || pathToFileURL('dist/Lab Rats.html').href
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  p.on('pageerror', (e) => {
    errors.push(e.stack)
    console.log(e.stack)
  })
  p.setDefaultTimeout(22000)
  const click = (id) =>
    p
      .locator('[data-do="' + id + '"]:visible')
      .first()
      .click()
  const press = (key) => p.keyboard.press(key)
  const snap = async (name) => {
    await p.waitForTimeout(300)
    await p.screenshot({ path: 'qa/' + name + '.jpg', quality: 92 })
  }
  const has = (id, str) =>
    p.waitForFunction(([sel, text]) => document.querySelector(sel)?.innerText.includes(text), [id, str])
  await p.goto(url)
  await snap('menu')
  await click('settings')
  await click('fur:1')
  await p.fill('[name=name]', 'Biscuit')
  await click('close')
  await click('help')
  await has('#panel', 'three quirks')
  await click('close')
  await click('solo')
  await has('#target', 'Pick it up')
  await snap('solo')
  await press('e')
  await has('#target', '1/3')
  await snap('paws')
  await press('2')
  await p.mouse.down()
  await p.mouse.up()
  await has('#target', '2/3')
  await snap('hot')
  await press('1')
  await p.mouse.down()
  await p.mouse.up()
  await has('#stats .chip', '150')
  await press('n')
  await has('#panel', 'Floats after impact')
  await snap('notes')
  await click('recall:1')
  await has('#target', '3/3')
  await press('b')
  await snap('supply')
  await click('buy:ball')
  await has('#stats .chip', '142')
  await press('p')
  await click('exit')
  await click('solo')
  await click('load:solo')
  await has('#stats .chip', '142')
  await press('n')
  await has('#panel', 'Floats after impact')
  await press('n')
  await press('v')
  await snap('third')
  await press('v')
  await press('l')
  await has('#hint', 'Lights off')
  await snap('dark')
  await press('p')
  await click('exit')
  await p.setViewportSize({ width: 1024, height: 768 })
  await snap('tablet')
  await p.setViewportSize({ width: 390, height: 844 })
  await snap('phone')
  const mobile = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 844, height: 390 },
  })
  mobile.on('pageerror', (e) => errors.push(e.stack))
  await mobile.goto(url)
  await mobile.tap('[data-do=solo]')
  await mobile.getByText('Grab', { exact: true }).last().tap()
  await mobile.waitForFunction(() => document.querySelector('#target').innerText.includes('1/3'))
  await mobile.screenshot({ path: 'qa/mobile.jpg', quality: 91 })
  assert.deepEqual(errors, [])
  console.log('Passed menus, controls, discovery, recall, shop, save/reload, lighting and touch grab.')
} catch (e) {
  for (const c of browser.contexts())
    for (const p of c.pages()) console.log((await p.locator('body').innerText()).slice(0, 400))
  throw e
} finally {
  await browser.close()
}
