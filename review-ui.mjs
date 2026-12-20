import { simulate } from './simulate.mjs'
import { run } from './pilgrimage.mjs'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
const server = await createServer({
  plugins: [
    {
      name: 'results-test',
      transform(src, id) {
        if (id.endsWith('/main.js'))
          return (
            src +
            `
 window.trial=(op,data)=>{
 if(op==='relic'){
 g.weapon=0
 g.p.set(-54,1.65,156)
 g.journey.step(()=>{},()=>false)
 g.p.copy(g.journey.targets[6]);input.yaw=-1.24
 g.journey.step(()=>{},()=>false)
 }else if(op==='wheel'){
 input.yaw=1.13;input.pitch=-0.16
 g.weapon=2;g.previousWeapon=1;g.ammo[2]=17
 g.p.copy(g.journey.targets[0])
 g.journey.step(()=>{},()=>false)
 }else if(op==='kit')return [g.weapon,g.previousWeapon,g.ammo[2],input.yaw,input.pitch]
 else if(op==='die'){g.weapon=0;g.ammo[2]=0;input.yaw=-2;menu('dead')}
 else if(op==='finish'){g.journey.restore(data);completeArena()}
 return [g.journey.mask,retries,world.doors[0].open]
 }
 window.finishFirst=data=>{
   Object.assign(g,data)
   completeArena()
 }
 window.reportRun=data=>{
    splits=data.slice(0,-1)
    Object.assign(g,data[data.length-1])
    k=data.length===3?8:5
    completeArena()
 }
 `
          )
      },
    },
  ],
  server: { host: '127.0.0.1', port: 5236 },
})
await server.listen()
const b = await chromium.launch({ channel: 'chrome' })
try {
  const page = await b.newPage({ viewport: { width: 1366, height: 768 } })
  // Never capture the desktop pointer during headless playback.
  await page.addInitScript(() => {
    Object.defineProperty(Element.prototype, 'requestPointerLock', {
      value: async () => {},
      configurable: false,
    })
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(server.resolvedUrls.local[0])
  await page.click('#play')
  await page.waitForTimeout(1000)
  const data = simulate()
  await page.evaluate((t) => window.finishFirst(t), data.splits[0])
  await page.waitForTimeout(300)
  await page.reload()
  assert.match(await page.innerText('#continue'), /THE FOUNDRY/)
  await page.click('#change')
  assert(await page.isHidden('#continue'))
  await page.click('#change')
  await page.click('#continue')
  await page.waitForTimeout(700)
  assert.match(await page.innerText('#stage'), /THE FOUNDRY/)
  assert.match(await page.innerText('#stats'), /35/)
  await page.evaluate((t) => window.reportRun(t), data.splits)
  await page.waitForTimeout(650)
  await page.screenshot({ path: 'review/clear.png' })
  assert((await page.innerText('#results')).includes(String(data.kills)))
  assert.equal(await page.evaluate(() => localStorage.getItem('riftburn.checkpoint.0.1')), null)
  await page.click('#restart')
  await page.waitForSelector('#hud', { timeout: 3000 })
  await page.waitForTimeout(600)
  assert.match(await page.innerText('#stage'), /CINDER GATE/)
  await page.keyboard.press('Escape')
  await page.click('#change')
  await page.click('#change')
  await page.click('#play')
  await page.waitForTimeout(500)
  const frost = simulate(664, 6)
  await page.evaluate((t) => window.reportRun(t), frost.splits)
  await page.waitForTimeout(600)
  await page.screenshot({ path: 'review/rime-clear.png' })
  assert.match(await page.innerText('#results'), /RIMEFALL/)
  assert.match(await page.innerText('#results'), /Winter Crown/i)
  await page.click('#home')
  await page.waitForTimeout(500)
  assert.match(await page.innerText('#eyebrow'), /RIMEFALL/)
  await page.click('#third')
  await page.click('#play')
  await page.waitForTimeout(510)
  const trial = (op) => page.evaluate((op) => window.trial(op), op)
  assert.deepEqual(await trial('wheel'), [1, 0, true])
  await page.reload()
  await page.click('#third')
  await page.waitForTimeout(500)
  await page.screenshot({ path: 'review/checkpoint-menu.png' })
  assert.match(await page.innerText('#continue'), /FLOODED ARCHIVE/)
  await page.click('#continue', { timeout: 4000 })
  assert.deepEqual(await trial('read'), [1, 0, true])
  assert.deepEqual(await trial('kit'), [2, 1, 17, 1.13, -0.16])
  await page.waitForTimeout(250)
  await page.screenshot({ path: 'review/checkpoint-play.png' })
  await trial('die')
  await page.click('#play')
  assert.deepEqual(await trial('read'), [1, 1, true])
  assert.deepEqual(await trial('kit'), [2, 1, 17, 1.13, -0.16])
  await trial('relic')
  await page.waitForTimeout(330)
  assert.match(await page.innerText('#ammo'), /CHAIN LIGHTNING/)
  await page.screenshot({ path: 'review/relic-hud.png' })
  await page.reload()
  await page.click('#third')
  await page.click('#continue')
  await page.waitForTimeout(410)
  assert.match(await page.innerText('#ammo'), /CHAIN LIGHTNING/)
  const record = run(false, true, true)
  await page.evaluate((data) => window.trial('finish', data), record)
  await page.waitForTimeout(520)
  assert.match(await page.innerText('#results'), /SECRET CHAMBERS/)
  assert.equal(await page.evaluate(() => localStorage.getItem('riftburn.meridian.run.1')), null)
  await page.screenshot({ path: 'review/meridian-clear.png' })
  assert.equal(await page.locator('.laurels button').count(), 11)
  const found = page.locator('.laurels button.won').first()
  await found.click()
  assert(
    Number(await page.inputValue('.transport input')) <
      Number(await page.getAttribute('.transport input', 'max')),
  )
  await page.keyboard.press('Escape')
  for (let i = 0; i < 4; i++) {
    const chamber = page.locator('[data-chamber="' + i + '"]')
    await chamber.click()
    assert.equal(await page.locator('#vaults').getAttribute('aria-pressed'), 'true')
    assert.equal(await page.locator('#stamps button.current').count(), 1)
    await page.keyboard.press('Escape')
    assert(await chamber.evaluate((b) => b === document.activeElement))
  }
  await page.locator('[data-feat="7"]').click()
  assert.match(await page.innerText('.replay-info'), /offerings/)
  await page.screenshot({ path: 'review/dawncard-chapels.png' })
  await page.keyboard.press('Escape')
  await page.click('#showRoute')
  await page.screenshot({ path: 'review/replay.png' })
  assert.match(await page.innerText('.replay-info'), /839 KILLS/)
  const map = page.locator('.recap canvas')
  const box = await map.boundingBox()
  await map.click({ position: { x: box.width / 2, y: (box.height * 966) / 1040 } })
  await page.screenshot({ path: 'review/trace1-start.png' })
  assert(Number(await page.inputValue('.transport input')) < 3000)
  await page.locator('.transport input').press('End')
  await page.click('#watch')
  await page.waitForTimeout(500)
  await page.click('#watch')
  assert(Number(await page.inputValue('.transport input')) < 3000)
  await page.click('#feats')
  await page.click('#followRoute')
  await page.locator('#stamps button', { hasText: 'Horn Pass' }).click()
  assert.match(await page.innerText('.replay-info'), /cracked wall/)
  await page.screenshot({ path: 'review/trace1-wall.png' })
  await page.locator('#stamps button', { hasText: 'Pearl Dash' }).click()
  await page.screenshot({ path: 'review/trace1-pearl.png' })
  await page.click('#followRoute')
  await page.locator('#stamps button', { hasText: 'Crown wheel' }).click()
  assert.match(await page.innerText('.replay-info'), /hanging walk/)
  await page.locator('#stamps button', { hasText: 'Pearl Dash' }).click()
  await page.screenshot({ path: 'review/replay-feats.png' })
  assert.match(await page.innerText('.replay-info'), /Pearl Reef/i)
  await page.locator('#stamps button', { hasText: 'Twin chapels' }).click()
  assert.match(await page.innerText('.replay-info'), /offerings/)
  await page.screenshot({ path: 'review/replay-hint.png' })
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.screenshot({ path: 'review/replay-small.png' })
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.click('#rate')
  assert.equal(await page.innerText('#rate'), '32×')
  await page.locator('.transport input').press('Home')
  await page.locator('.transport input').press('End')
  assert.match(await page.innerText('.replay-info'), /839 KILLS/)
  await page.keyboard.press('Escape')
  assert(await page.isVisible('#restart'))
  await page.click('#restart')
  assert.deepEqual(await trial('read'), [0, 0, false])
  assert.equal(await page.locator('#results canvas').count(), 0)
  assert.deepEqual(errors, [])
} finally {
  await b.close()
  await server.close()
}
