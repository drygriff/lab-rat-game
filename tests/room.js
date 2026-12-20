import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const br = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
  ],
})
try {
  const pages = [],
    errors = []
  const url = process.env.LAB_URL || pathToFileURL('index.html').href
  async function player() {
    const p = await br.newPage({ viewport: { width: 900, height: 560 } })
    pages.push(p)
    p.on('pageerror', (e) => {
      errors.push(e.stack)
      console.log(e.stack)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') console.log(m.text().slice(0, 200))
    })
    p.on('websocket', (ws) => ws.on('socketerror', (e) => console.log(e)))
    await p.goto(url)
    await p.evaluate(() => localStorage.setItem('labrats.options', JSON.stringify({ hd: false })))
    await p.reload()
    p.setDefaultTimeout(28000)
    return p
  }
  const host = await player(),
    guest = await player()
  await host.click('[data-do=host]')
  await host.waitForFunction(
    () =>
      document.querySelector('[data-do=invite]') ||
      document.querySelector('#panel').innerText.includes('Couldn’t'),
  )
  const code = await host
    .locator('[data-do=invite]')
    .first()
    .textContent({ timeout: 2000 })
    .catch(() => null)
  assert.ok(code, await host.locator('#panel').innerText())
  console.log('Host ready')
  await guest.click('[data-do=join]')
  await guest.fill('[name=code]', code)
  await guest.click('[data-do=connect]')
  await guest.waitForFunction(
    () =>
      document.querySelector('#hint').innerText.includes('2/4') ||
      document.querySelector('#panel').innerText.includes('Couldn’t'),
  )
  assert.match(await guest.locator('#hint').innerText(), /2\/4/, await guest.locator('#panel').innerText())
  console.log('Two players connected')
  const before = Number(await guest.locator('#stats .chip').first().innerText())
  console.log('Before pickup', before)
  await host.keyboard.press('e')
  await guest.waitForFunction(
    (n) => Number(document.querySelector('#stats .chip').innerText) >= n,
    before + 20,
  )
  const earned = Number(await guest.locator('#stats .chip').first().innerText())
  console.log('After pickup', earned)
  await guest.keyboard.press('b')
  await guest.click('[data-do="buy:ball"]')
  await host.waitForFunction(
    (n) => Number(document.querySelector('#stats .chip').innerText) === n,
    earned - 8,
  )
  console.log('Shared reward and guest shop purchase replicated')
  if (process.argv.includes('--four')) {
    const extra = []
    for (let i = 0; i < 2; i++) {
      const p = await player()
      extra.push(p)
      await p.click('[data-do=join]')
      await p.fill('[name=code]', code)
      await p.click('[data-do=connect]')
      await p.waitForFunction((n) => document.querySelector('#hint').innerText.includes(n + '/4'), i + 3)
    }
    await host.waitForFunction(() => document.querySelector('#hint').innerText.includes('4/4'))
    console.log('All four rats connected')
    await extra[1].keyboard.press('l')
    await guest.waitForFunction(() => document.querySelector('#hint').innerText.includes('Lights off'))
    console.log('Fourth player switched lights off for the group')
    for (const p of extra) await p.close()
  }
  await guest.screenshot({ path: 'qa/guest.jpg' })
  await host.screenshot({ path: 'qa/host.jpg' })
  await guest.keyboard.press('p')
  await guest.click('[data-do=exit]')
  await host.waitForFunction(() => document.querySelector('#hint').innerText.includes('1/4'))
  assert.deepEqual(errors, [])
  console.log('Guest left cleanly')
} catch (e) {
  for (const c of br.contexts())
    for (const p of c.pages()) console.log((await p.locator('body').innerText()).slice(0, 400))
  throw e
} finally {
  await br.close()
}
