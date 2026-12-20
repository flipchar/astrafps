import { chromium } from 'playwright-core'
import { createServer } from 'vite'
const server = await createServer({
  plugins: [
    {
      name: 'test-controls',
      transform(src, id) {
        if (id.endsWith('/main.js'))
          return (
            src +
            `
window.qa={stresstest(){
g.hp=1000;for(let i=0;i<960;i++)g.step(1/120,{yaw:0,pitch:0,x:0,z:0})
}, load(stage){load(stage);g.time=42;g.wave=stage>=6?3:4;g.p.z=12*g.scale
if(stage>=6){g.seals.forEach(s=>s.taken=true);g.claimed=3}}, report(){return [g.enemies.length,renderer.domElement.width,renderer.domElement.height,renderer.getContext().getParameter(renderer.getContext().getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)]}}
`
          )
      },
    },
  ],
  server: { host: '127.0.0.1', port: 5189 },
})
await server.listen()
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader', '--disable-background-timer-throttling'],
})
try {
  let page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  // Never capture the desktop pointer during headless playback.
  await page.addInitScript(() => {
    Object.defineProperty(Element.prototype, 'requestPointerLock', {
      value: async () => {},
      configurable: false,
    })
  })
  page.on('pageerror', (e) => {
    console.error(e)
    process.exitCode = 1
  })
  page.on('response', (x) => {
    if (x.status() >= 400) console.log(x.url())
  })
  page.on('console', (m) => {
    if (m.type() === 'error') process.exitCode = 1
    console.log(m.text().slice(0, 600))
  })
  await page.goto('http://127.0.0.1:5189/')
  await page.waitForTimeout(1400)
  await page.screenshot({ path: 'menu.png' })
  await page.click('#play', { timeout: 5000 })
  await page.waitForTimeout(1800)
  await page.screenshot({ path: 'test.png' })
  await page.keyboard.down('w')
  await page.keyboard.press('2')
  await page.mouse.down()
  await page.waitForTimeout(1600)
  await page.screenshot({ path: 'action.png' })
  await page.keyboard.up('w')
  await page.mouse.up()
  for (let k of process.argv.includes('ice') ? [6, 7, 8] : [1, 2, 3, 4, 5]) {
    await page.evaluate((k) => window.qa.load(k), k)
    await page.waitForTimeout(1000)
    await page.screenshot({ path: 'stage' + k + '.png' })
  }
  console.log(await page.evaluate(() => window.qa.report()))
  await page.evaluate(() => window.qa.stresstest())
  await page.waitForTimeout(300)
  console.log(await page.evaluate(() => window.qa.report()))
  console.log(
    'fps',
    await page.evaluate(async () => {
      let start = performance.now(),
        prev = start,
        frames = []
      for (let n = 0; n < 300; n++) {
        await new Promise(requestAnimationFrame)
        const now = performance.now()
        frames.push(now - prev)
        prev = now
      }
      return {
        meanFps: 300000 / (prev - start),
        p95ms: frames.sort((a, b) => a - b)[284],
        canvas: window.qa.report().slice(1, 3),
      }
    }),
  )
  await page.keyboard.press('Escape')
  await page.waitForSelector('#menu', { timeout: 2000 })
  await page.click('#options')
  await page.click('#back')
  await page.click('#play')
  await page.waitForSelector('#hud', { timeout: 2000 })
} finally {
  await browser.close()
  await server.close()
}
