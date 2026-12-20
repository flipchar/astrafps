import { chromium } from 'playwright-core'
import { replayLook } from './replay-look.mjs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ offline: true })
  // Never capture the desktop pointer during headless playback.
  await page.addInitScript(() => {
    Object.defineProperty(Element.prototype, 'requestPointerLock', {
      value: async () => {},
      configurable: false,
    })
  })
  const failures = []
  page.on('pageerror', (err) => failures.push(err.message))
  page.on('console', (m) => {
    if (m.type() === 'error') failures.push(m.text())
  })
  await page.goto(new URL('./Riftburn.html', import.meta.url).href)
  await page.click('#options')
  const layout = await page
    .locator('#panel')
    .evaluate((p) => ({ scroll: p.scrollHeight, visible: p.clientHeight }))
  assert(layout.scroll <= layout.visible + 1, 'controls require scrolling ' + JSON.stringify(layout))
  await page.selectOption('#warnings', 'hits')
  await page.selectOption('#sights', 'dot')
  await page.reload()
  await page.click('#options')
  assert.equal(await page.inputValue('#warnings'), 'hits')
  assert.equal(await page.inputValue('#sights'), 'dot')
  await page.selectOption('#sights', 'weapon')
  await page.selectOption('#warnings', 'all')
  await page.click('#back')
  await page.click('#play', { timeout: 5000 })
  await page.keyboard.press('3')
  await page.mouse.down()
  await page.waitForFunction(() => +document.querySelector('#cross').dataset.radius > 12)
  await page.waitForTimeout(1400)
  await page.mouse.up()
  console.log(await page.innerText('#hud'))
  assert.match(await page.innerText('#ammo'), /VOLT RIPPER/)
  await page.waitForSelector('#cross.weapon .volt')
  await page.waitForFunction(() => document.querySelector('#cross').dataset.radius === '0.000')
  assert(+(await page.locator('#ammo').evaluate((node) => node.lastChild.textContent)) < 160)
  await page.waitForTimeout(140)
  const cells = () => page.locator('#ammo').evaluate((node) => Number(node.lastChild.textContent))
  const before = await cells()
  assert.equal(await page.locator('#airburst.flux span').innerText(), '24')
  assert(await page.locator('#airburst .mouse').isVisible())
  await page.mouse.click(100, 100, { button: 'right' })
  await page.waitForFunction(() => document.querySelector('#airburst.flux')?.textContent.includes('◇'))
  assert.equal(await cells(), before - 24)
  assert.equal(await page.locator('#airburst.live .mouse').count(), 0)
  await page.keyboard.press('Escape')
  await page.click('#change', { timeout: 3000 })
  await page.click('#change')
  await page.waitForTimeout(500)
  await page.screenshot({ path: 'review/rime-menu.png' })
  await page.click('#play')
  await page.waitForTimeout(1700)
  assert.match(await page.innerText('#stage'), /RIB CROSSING/)
  assert.match(await page.innerText('#stats'), /107/)
  assert.match(await page.innerText('#objective'), /◇/)
  await page.screenshot({ path: 'review/rime-live.png' })
  await page.keyboard.press('Escape')
  await page.click('#change')
  await page.keyboard.press('3')
  await page.waitForTimeout(380)
  await page.screenshot({ path: 'review/current-menu.png' })
  await page.click('#options')
  await page.screenshot({ path: 'review/current-controls.png' })
  assert(
    await page
      .locator('#panel')
      .evaluate(
        (el) => el.scrollHeight <= el.clientHeight && el.getBoundingClientRect().bottom <= innerHeight,
      ),
  )
  await page.click('#back')
  await page.click('#play')
  await page.waitForTimeout(770)
  assert.match(await page.innerText('#stats'), /839/)
  await page.mouse.down()
  await page.mouse.up()
  await page.waitForTimeout(140)
  const pending = page.waitForEvent('download', { timeout: 5000 })
  await page.evaluate(() => {
    const canvas = document.querySelector('canvas')
    Object.defineProperty(document, 'pointerLockElement', { configurable: true, value: canvas })
    for (const [movementX, movementY] of [
      [5, 2],
      [1450, -750],
      [1450, -750],
      [7, 1],
    ]) {
      const event = new PointerEvent('pointermove', { pointerType: 'mouse', movementX, movementY })
      Object.defineProperty(event, 'timeStamp', { value: 100 })
      window.dispatchEvent(event)
    }
    // Two coalesced 8 kHz glitches separated by a browser event boundary.
    for (const packets of [
      [
        [4, 1, 101],
        [300, 20, 101.125],
      ],
      [
        [300, 20, 101.25],
        [-4, -1, 101.375],
      ],
      [
        [145, 0, 102],
        [300, 0, 102.125],
        [300, 0, 102.25],
        [138, 0, 102.375],
      ],
      // One aligned glitch during a fast turn, then a clean return.
      ...[1, -1].map((sign, i) =>
        [145, 420, 495, ...(i ? [] : [930]), 460].map((x, j) => [sign * x, 0, 160 + 100 * i + 8 * j]),
      ),
      // Fine tracking with a smaller diagonal warp. All valid motion cancels.
      [1, -1, 1, -1, 1, -1, 1, -1, 95, 1, -1].map((x, i) => [x, x === 95 ? -90 : 0, 320 + i * 0.125]),
      // A stale flick must not grant an 80-degree warp after a delivery gap.
      [
        [145, 0, 350],
        [420, 0, 358],
        [495, 0, 366],
        [680, 0, 403],
        [3, 0, 411],
      ],
      [
        [-145, 0, 450],
        [-420, 0, 458],
        [-495, 0, 466],
        [-3, 0, 511],
      ],
      // A late first packet after 8 kHz tracking must not pitch the camera.
      [1, -1, 1, -1, 1, -1].map((x, i) => [x, 0, 520 + i / 8]),
      [[0, 145, 557.625]],
      [
        [0, -145, 557.625],
        [-20, 0, 557.75],
        [20, 0, 557.875],
      ],
      // Two stalled frames deliver near-duplicate 54-degree warps.
      [[460, 0, 582.875]],
      [
        [459, 1, 605.875],
        [1, 0, 606],
        [-1, 0, 606.125],
      ],
      [
        [0, -325, 607.125],
        [-1, -324, 608.125],
        [1, 0, 609.125],
        [-1, 0, 610.125],
      ],
    ]) {
      const event = new PointerEvent('pointermove', { pointerType: 'mouse', movementX: 300, movementY: 20 })
      Object.defineProperty(event, 'getCoalescedEvents', {
        value: () =>
          packets.map(([movementX, movementY, timeStamp]) => ({ movementX, movementY, timeStamp })),
      })
      window.dispatchEvent(event)
    }
    for (const movementX of [90, -90]) {
      window.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', movementX, movementY: 0 }))
    }
    delete document.pointerLockElement
  })
  await page.keyboard.press('F8')
  const file = await pending
  const report = JSON.parse(await (await import('node:fs/promises')).readFile(await file.path(), 'utf8'))
  assert.equal(report.level, 9)
  assert.equal(report.mouse.simulation.tickRate, 120)
  assert(report.mouse.simulation.tick > 0)
  assert.equal(report.discharges[0].slot, 0)
  assert.equal(report.discharges[0].aim[2], -1)
  assert.equal(report.mouse.total, 15)
  assert(report.mouse.rejected.some((r) => r.firstX === 460 && r.x === 459 && r.y === 1 && r.gapMs === 23))
  assert(report.mouse.rejected.some((r) => r.firstY === -325 && r.y === -324 && r.x === -1))
  assert(report.mouse.rejected.some((r) => r.y === -145 && r.gapMs === 0))
  assert(report.mouse.rejected.some((r) => r.y === 145 && r.gapMs === 37))
  const replay = replayLook(report.mouse.trace)
  assert.equal(replay.changed, 0)
  assert.deepEqual([replay.dx, replay.dy], [295, 3])
  assert(report.mouse.frames.length > 0)
  const poses=report.mouse.frames.map(f=>f.view)
  assert(poses.every(v=>v.yaw===v.aimYaw && Math.abs(v.pitch-v.aimPitch)<.022))
  assert(poses.some(v=>Math.abs(v.pitch-v.aimPitch)>.00001))
  const frames = [...report.mouse.frames, report.mouse.pendingFrame]
  assert.equal(
    frames.reduce((sum, f) => sum + f.dx, 0),
    295,
  )
  assert.equal(Math.max(...frames.map((f) => f.peakAccepted)), 495)
  assert(report.mouse.rejected.some((r) => r.x === 680 && r.gapMs === 37))
  assert(report.mouse.rejected.some((r) => r.x === 95 && r.y === -90 && r.threshold < 72))
  assert(report.mouse.rejected.some((r) => r.x === 930 && r.previousX === 495))
  assert(report.mouse.recentIntervals.belowHalfMs >= 6)
  assert(report.mouse.rejected.some((r) => r.batchSize === 4 && r.gapMs === 0.125 && r.previousX === 145))
  assert.deepEqual(
    report.mouse.turns.map((t) => t.dx),
    [283, 1520, -1520, 1063, -1063, 90, -90],
  )
  assert(report.mouse.turns[1].time <= report.mouse.captureTimeMs)
  assert(report.mouse.samples >= 8 && report.mouse.largestBatch >= 2)
  assert(Math.abs(report.view.yaw + 295 * 0.00205) < 1e-6)
  assert(Math.abs(report.view.pitch + 3 * 0.00205) < 1e-6)
  assert(report.recent.length > 2 && report.checkpoint && report.nearby.blocks.length)
  assert(report.screenshot.startsWith('data:image/jpeg') && report.screenshot.length > 50000)
  assert.deepEqual(report.position, [report.state.p.x, report.state.p.y, report.state.p.z])
  console.log(file.suggestedFilename(), report.position, report.recent.length)
  await page.keyboard.press('4')
  await page.waitForSelector('#airburst', { timeout: 3000 })
  assert.match(await page.getAttribute('#airburst', 'aria-label'), /Right click • Airburst/)
  assert.equal(await page.innerText('#airburst'), '')
  await page.waitForTimeout(250)
  await page.mouse.down()
  await page.waitForSelector('#airburst.armed', { timeout: 3000 })
  await page.mouse.down({ button: 'right' })
  await page.mouse.up({ button: 'right' })
  await page.waitForSelector('#airburst:not(.armed)', { timeout: 1000 })
  await page.waitForSelector('#airburst.armed', { timeout: 3000 })
  await page.mouse.up()
  assert.match(await page.innerText('#ammo'), /STARFALL/)
  await page.keyboard.press('Tab')
  await page.waitForSelector('#chart')
  await page.keyboard.press('r')
  await page.keyboard.press('Tab')
  assert(await page.isHidden('#chart'))
  await page.waitForSelector('#bearing')
  assert.match(await page.innerText('#destination'), /SLUICE WHEEL/)
  await page.screenshot({ path: 'review/bearing.png' })
  await page.keyboard.press('Tab')
  await page.keyboard.press('f')
  for (let n = 0; n < 9; n++) await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Space')
  await page.screenshot({ path: 'review/sunwalk-guide.png' })
  await page.keyboard.press('Tab')
  await page.waitForFunction(
    () => document.querySelector('#destination').textContent.includes('RIDE LIFT'),
    null,
    { timeout: 3000 },
  )
  await page.screenshot({ path: 'review/sunwalk-bearing.png' })
  await page.keyboard.press('Tab')
  await page.keyboard.press('Backspace')
  await page.keyboard.press('Tab')
  await page.waitForSelector('#bearing', { state: 'hidden', timeout: 3000 })
  assert.deepEqual(failures, [])
} finally {
  await browser.close()
}
