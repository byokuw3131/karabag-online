import { chromium } from 'playwright-core'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 500 } })
  const errors = []
  page.on('response', (r) => {
    if (r.status() >= 400) console.error(r.url())
  })
  page.on('pageerror', (e) => {
    console.error(e)
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text())
      errors.push(m.text())
    }
  })
  await page.addInitScript(() => {
    let tick,
      time = 0
    const raf = window.requestAnimationFrame
    window.requestAnimationFrame = (f) => {
      if (f.name === 'frame') tick = f
      else return raf(f)
    }
    window.run = (n) => {
      for (let i = 0; i < n; i++) tick((time += 40))
    }
    window.ready = () => !!tick
  })
  await page.goto('http://localhost:5173')
  await page.waitForFunction(() => window.ready(), null, { polling: 200, timeout: 30000 })
  const run = (n) => page.evaluate((n) => window.run(n), n)
  await run(1)
  await page.locator('#sound').click()
  await page.waitForFunction(() => document.querySelector('audio').currentTime > .4)
  await page.evaluate(() => {
    const recording = document.querySelector('audio')
    if (recording.paused || recording.duration < 31) throw Error('Recording playback failed')
    recording.currentTime = 28.5
    window.run(1)
    if (document.querySelector('#sub').textContent !== 'Dəmir yumruq hesabına!') throw Error('Caption failed')
  })
  await page.keyboard.press('Space')
  if (!await page.locator('audio').evaluate(el => el.paused)) throw Error('Recording still playing')
  await run(1)
  console.log(await page.locator('nav').innerText())
  await page.getByText('Yeni Oyun').click()
  await run(1)
  await page.keyboard.press('Space')
  await run(1)
  console.log(await page.locator('#hud').innerText())
  // Exercise the same game loop without waiting for GPU draws between inputs.
  await page.evaluate(async () => {
    const gl = document.querySelector('canvas').getContext('webgl2')
    for (const name of [
      'drawElements',
      'drawArrays',
      'drawElementsInstanced',
      'drawArraysInstanced',
      'clear',
    ])
      gl[name] = () => {}
  })
  const walk = async (n) => {
    await page.keyboard.down('w')
    await run(n)
    await page.keyboard.up('w')
  }
  await walk(55)
  await page.keyboard.press('e')
  await run(2)
  for (const dx of [-83, 83, 83]) {
    await page.evaluate(
      (dx) => window.dispatchEvent(new MouseEvent('mousemove', { movementX: dx, movementY: dx < 0 ? 9 : 3 })),
      dx,
    )
    await page.mouse.down()
    await run(1)
    await page.mouse.up()
    await run(4)
    console.log(await page.locator('#task').textContent())
  }
  await page.evaluate(() => window.dispatchEvent(new MouseEvent('mousemove', { movementX: -83 })))
  await walk(120)
  console.log(await page.locator('body').innerText())
  if ((await page.evaluate(() => localStorage.getItem('zy-stage'))) !== '1' || errors.length)
    throw Error('Mission smoke failed')
  await page.keyboard.press('Space')
  await run(2)
  await page.keyboard.press('v')
  await run(2)
  await page.keyboard.press('Escape')
  await page.getByText('Görevler', { exact: true }).click()
  await page.getByText(/06 +Eve/).click()
  await page.keyboard.press('Space')
  await run(1)
  await page.keyboard.press('e')
  await run(2)
  await walk(200)
  console.log(await page.locator('body').innerText())
  if (!(await page.locator('#tag').textContent()).includes('SON') || errors.length)
    throw Error('Driving smoke failed')
} finally {
  await browser.close()
}
