import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  const code = ['voices.js', 'audio.js']
    .map((file) =>
      readFileSync(file, 'utf8')
        .replace(/^import .*$/gm, '')
        .replaceAll('export function', 'function'),
    )
    .join('\n')
  for (const [name, x, z, area] of [
    ['shell break', -228, -345, 13],
    ['surge ray', -318, -285, 13],
    ['tide clock', -177, -396, 13],
    ['wing lead', -70, -340, 12],
    ['collapse', 0, 46, 1],
    ['portal left', 0, 46, 1],
    ['portal right', 0, 46, 1],
    ['foundry', 258, -7, 8],
    ['loft', -36, -189, 9],
    ['dive', -102, -209, 10],
    ['requiem', -120, -198, 10],
    ['glassRun', 126, -192, 11],
    ['sweep', 0, -310, 12],
    ['sunrise', 0, -310, 12],
    ['broadside', 168, -3, 15],
    ['mines', -123, 48, 2],
    ['spillway left', -90, 41, 2],
    ['spillway right', -114, 41, 2],
    ['shrike', 30, 78, 0],
    ['bank', 228, -126, 8],
    ['fang', 30, 78, 0],
    ['fang pack', 30, 78, 0],
    ['pursuit', 150, -96, 8],
    ['ram', 0, 162, 0],
    ['buck', 0, 162, 0],
    ['breach', -71, -186, 10],
    ['cinders', 30, 78, 0],
    ['rain', -96, 120, 18],
    ['reef', -318, -139, 16],
    ['siren', -318, -186, 16],
    ['siege', -228, 120, 3],
    ['flood', -228, 116, 3],
    ['bonebreaker', -228, 120, 3],
    ['volt', -228, 120, 3],
    ['helix', 0, -220, 4],
    ['relic', -90, 162, 4],
    ['supply', -228, 115, 3],
    ['lunarium', -260, 105, 3],
    ['fork', 0, 162, 0],
    ['spark', -228, 120, 7],
    ['starfall', 228, 131, 7],
    ['breath', -215, -282, 13],
    ['prism', 276, -258, 14],
    ['west beacon', -156, -342, 13],
    ['east beacon', 144, -336, 14],
    ['west coast', -132, -300, 13],
    ['Weaver', -144, -263, 13],
    ['Bone wake', -184, -252, 13],
    ['east coast', 138, -295, 14],
    ['organ', 117, 77, 6],
    ['sunwalk', 0, 108, 0],
    ['mill', -169, 126, 2],
    ['shatter', 0, 162, 0],
    ['shield', -45, -6, 0],
    ['falls', -275, -74, 4],
    ['hoist', 265, 105, 7],
    ['ratchet', 228, 162, 17],
    ['combat', 0, -330, 12],
  ]) {
    await page.goto('about:blank')
    await page.setContent('<input id="music" value="0"><input id="sfx" value="100">')
    await page.addScriptTag({ content: code })
    const result = await page.evaluate(
      async ({ name, x, z, area }) => {
        const rate = 48000,
          ctx = new OfflineAudioContext(2, rate * 3, rate)
        const resume = ctx.resume.bind(ctx)
        window.AudioContext = function () {
          return ctx
        }
        ctx.resume = () => {}
        audio()
        const g = { p: { x, z }, enemies: [], journey: { area } }
        score(9, g, 0)
        const actions = [
          'dash',
          'jump',
          'step',
          'fire',
          'alert',
          'fire',
          'snarl',
          'fire',
          'burst',
          'hurt',
          'door',
          'crash',
          'fire',
          'boss',
        ]
        const jobs = actions.map((act, i) =>
          ctx.suspend(0.05 + i * 0.156).then(() => {
            if (name === 'surge ray') {
              const call = { 0: 'ionize', 6: 'surge', 8: 'surgeLift' }[i]
              if (call) sound(call, 0, { x: -303, y: 1.28, z: -288 }, g.p, 0)
            } else if (name === 'wing lead') {
              g.p.y = 16.15
              const m = { x: -60, y: 18, z: -332 }
              if (i % 10 === 1) sound('draw', 1, m, g.p, 0)
              if (i % 10 === 6) sound('bowLift', 0, { x: -76, y: 15.73, z }, g.p, 0)
              if (i % 10 === 8) sound('loose', 3, m, g.p, 0)
            }
            if (name === 'tide clock') {
              const dial = { x: -153.94, y: 18, z: -393 }
              if (i === 0) sound('tideStop', 0, dial, g.p)
              if (i % 3 === 1) sound('tideBeat', 1 + (i % 7), dial, g.p)
              if (i % 9 === 5) sound('tideReturn', 12, g.p, g.p)
            }
            if (name === 'collapse' && i % 4 === 0) {
              sound('alert', i / 4, { x: 4, z }, g.p)
            }
            if (name === 'collapse' && i % 4 === 1) {
              for (let j = 0; j < 6; j++) sound('collapse', i % 5, { x: 4, z }, g.p)
            }
            if (name.startsWith('portal') && i % 5 === 0) {
              const s = name === 'portal left' ? -1 : 1
              for (let j = 0; j < 26; j++) sound('alert', j % 5, { x: -s * (8 + j), z }, g.p)
              sound('alert', i / 5, { x: 4 * s, z }, g.p)
            }
            if (name === 'helix') sound(['spool', 'whirl', 'threaded'][i % 3], 0, g.p, g.p)
            if (name === 'breach' && i === 0)
              for (const id of ['crash', 'breach', 'burst']) sound(id, 0, g.p, g.p)
            if (name === 'buck' && i === 0)
              for (const id of ['stampede', 'jet', 'buck']) sound(id, 3, { x: -5, z: 162 }, g.p, 0)
            if (name === 'ram' && i % 4 === 0)
              sound(['warn', 'stampede', 'crash', 'warn'][i / 4], 0, { x: -5, z: 162 }, g.p, 0)
            if (name === 'ram' && i === 6) for (const id of ['dash', 'clash']) sound(id, 0, g.p, g.p)
            if (name === 'relic' && i % 3 === 0) sound('relic', (i / 3) % 4, g.p, g.p)
            if (name === 'fork' && i % 5 === 0) sound('fork', 2, g.p, g.p)
            if (name === 'fork' && i % 5 === 2) sound('primeVenom', 2, { x: -8, z: z - 4 }, g.p)
            if (name === 'fork' && i % 5 === 4) sound('puncture', 2, { x: -8, z: z - 4 }, g.p)
            if (name === 'supply' && i % 4 === 0)
              for (const item of ['hp', 'armor', 'ammo', 1, 2, 3]) sound('loot', item, g.p, g.p)
            if (name === 'lunarium' && i % 5 === 0) sound('lunarPulse', (i / 5) % 3, g.p, g.p)
            if (name === 'spark') {
              if (i % 8 <= 5) sound('fire', 0, g.p, g.p)
              if (i % 8 === 4) sound('sparkReady', 0, g.p, g.p)
              if (i % 8 === 5) sound('pierce', 0, g.p, g.p)
            }
            if (name === 'starfall') {
              if (i % 6 === 0) sound('fire', 3, g.p, g.p)
              if (i % 6 === 2) sound('inRange', 0, g.p, g.p)
              if (i % 6 === 3) {
                const remote = i%12===3
                if(remote)sound('airburst', 3, g.p, g.p)
                sound('burst', -1, g.p, g.p,0,remote?'remote':'impact')
              }
            }
            if (name === 'rain') {
              if (i === 2 || i === 10) sound(i === 2 ? 'jet' : 'rainReady', 0, g.p, g.p)
              if (i % 2 === 0) sound('pluck', i / 2, g.p, g.p)
              if (i === 4) for (const id of ['dash', 'thunder', 'fire']) sound(id, 1, g.p, g.p)
            }
            if (name === 'cinders' && i < 6) {
              sound('kill', i, { x: 34, z: 78 }, g.p, 0)
              if (i === 2) for (let k = 0; k < 8; k++) sound('kill', k % 5, g.p, g.p)
            }
            if (name === 'shell break' && i % 5 === 1) {
              const makeTone = ctx.createOscillator.bind(ctx)
              const makePan = ctx.createStereoPanner.bind(ctx)
              let tones = 0,
                pans = 0
              ctx.createOscillator = () => {
                tones++
                return makeTone()
              }
              ctx.createStereoPanner = () => {
                pans++
                return makePan()
              }
              for (let j = 0; j < 30; j++) sound('hit', 2, g.p, g.p)
              if (tones !== 1) throw Error('stacked pellet hits ' + tones)
              for (let j = 0; j < 10; j++) sound('kill', 2, { x: x + 2, z }, g.p, 0, 'nautilus')
              if (pans !== 1) throw Error('duplicate spatial buses ' + pans)
              ctx.createOscillator = makeTone
              ctx.createStereoPanner = makePan
              sound('fire', 1, g.p, g.p)
            }
            if (name === 'rain' && i === 5) sound('manta', 0, g.p, g.p)
            if (name === 'rain' && i === 7) sound('refraction', 3, g.p, g.p)
            if (name === 'shield' && [2, 3, 7].includes(i))
              sound(i === 7 ? 'shieldReply' : 'shieldPing', i === 2 ? 1 : 0, { x: -53, z: -9.35 }, g.p, 0)
            if (name === 'mill' && i === 2) sound('gallery', 0, g.p, g.p)
            if (name === 'shatter' && i === 2) for (const id of ['hurt', 'armorBreak']) sound(id, 0, g.p, g.p)
            if (name === 'rain' && i === 0) sound('ascend', 0, g.p, g.p)
            if (name === 'rain' && i === 3) sound('vaultLift', 0, g.p, g.p)
            if (name === 'rain' && i === 12) sound('halo', 0, g.p, g.p)
            if (name === 'volt' && i < 3) sound(['chord', 'resolve', 'splinter'][i], 0, g.p, g.p)
            if (name === 'volt') {
              if (i === 0) sound('fluxCast', 0, g.p, g.p)
              if (i % 3 === 1 && i < 13) {
                sound('fluxPulse', 1 + (i - 1) / 3, g.p, g.p)
                sound('fluxCatch', 1 + (i - 1) / 3, g.p, g.p)
              }
              if (i === 13) sound('fluxBreak', 4, g.p, g.p)
              sound('fire', 2, g.p, g.p)
              if (i === 6 || i === 10) sound('lowCell', 0, g.p, g.p)
              if (i === 13) sound('dryCell', 0, g.p, g.p)
            }
            if (name === 'ratchet') sound(name, i % 4, g.p, g.p)
            if (name === 'hoist' && [0, 5].includes(i)) sound(i ? 'slag' : 'unseal', 0, g.p, g.p)
            if (name === 'bonebreaker' && i === 5) sound('kickback', 1, g.p, g.p)
            if (name === 'bonebreaker')
              sound(['fire', 'unlatch', 'eject', 'chamber', 'latch'][i % 5], 1, g.p, g.p)
            if (name === 'siege' && [0, 6, 10, 13].includes(i))
              sound(
                { 0: 'brace', 6: 'salute', 10: 'incoming', 13: 'detonate' }[i],
                0,
                { x, z: i < 10 ? 102 : z },
                g.p,
              )
            if (name === 'siren' && [0, 5, 10].includes(i)) sound('siren', i / 5 + 1, g.p, g.p)
            if (name === 'reef' && [0, 5, 9].includes(i))
              sound(i === 9 ? 'reflect' : 'pearl', i ? 3 : 1, g.p, g.p)
            if (name === 'mill' && i % 4 === 0) sound(['board', 'wings', 'jump', 'flap'][i / 4], 0, g.p, g.p)
            if (name === 'sunwalk' && (i === 0 || i === 6)) sound(i ? 'overdrive' : 'ascend', 0, g.p, g.p)
            if (name === 'broadside' && i === 0) sound('broadside', 0, g.p, g.p)
            if (name === 'fang' && i === 2) sound('bound', 0, { x: 24, z: 78 }, g.p, 0)
            if (name === 'fang pack') {
              if (i % 5 === 0) sound('fire', 1, g.p, g.p)
              if (i % 7 === 0 || i % 7 === 2) {
                for (let j = 0; j < 32; j++) {
                  const m = { x: x + 2 * Math.cos(j), z: z + 2 * Math.sin(j) }
                  sound(i % 7 ? 'talons' : 'inhale', j % 2 ? 1 : -1, m, g.p, 0)
                }
              }
            }
            if (name === 'pursuit') {
              if (i === 0) {
                document.querySelector('#music').value = '100'
                mix()
                g.p.y = 21.15
                g.enemies = Array.from({ length: 8 }, (_, j) => ({
                  hp: 48,
                  vault: { progress: 0 },
                  m: {
                    x: x + j - 3,
                    y: 22,
                    z: z + 6,
                    distanceToSquared(p) {
                      return (this.x - p.x) ** 2 + (this.y - p.y) ** 2 + (this.z - p.z) ** 2
                    },
                  },
                }))
              }
              for (const e of g.enemies) {
                e.vault.progress = Math.min(1, (i * 0.156) / 1.18)
                e.m.z = z + 6 - i * 0.6
              }
              if (i === 8) g.enemies = []
              if ((leaps(g, 0) || 0) !== (i < 8 ? 4 : 0)) throw Error('unexpected pursuit voice count')
              if (i % 3 === 0) sound('fire', 1, g.p, g.p)
              if (i === 8) sound('rake', 0, g.p, g.p)
            }
            if (name === 'fang' && [0, 8].includes(i))
              sound(i ? 'rake' : 'claws', 0, { x: 24, z: 78 }, g.p, 0)
            if (name === 'bank' && [0, 6, 9, 13].includes(i))
              sound(
                i === 6 ? 'draw' : i === 9 ? 'loose' : 'bank',
                i === 13 ? 1 : 0,
                { x: 210, z: -119 },
                g.p,
                Math.PI / 2,
              )
            if (name === 'shrike' && [0, 5, 8].includes(i))
              sound(i === 0 ? 'shriek' : i === 5 ? 'plunge' : 'crash', 0, { x: 34, z: 66 }, g.p, 0)
            if (name === 'mines' && i < 6)
              sound(['hatch', 'prime', 'prime', 'sting', 'popMine', 'rupture'][i], 0, g.p, g.p)
            if (name === 'loft' && i === 1) sound('canticle', 0, g.p, g.p)
            if (name === 'glassRun' && i >= 11)
              sound('reflect', 1, { x: x + (i % 2 ? 3 : -3), z: z - 1 }, g.p)
            if (name === 'glassRun' && [0, 10].includes(i)) {
              sound('dash', 0, g.p, g.p)
              sound(i ? 'glassPair' : 'glassStep', -1, g.p, g.p)
            }
            if (name === 'requiem') {
              if (i === 0) sound('requiem', 6, g.p, g.p)
              if (i >= 5 && i <= 10) sound('soulHit', 0, { x: -125 + i, z: -199 }, g.p)
              if (i >= 10) sound('offering', i - 9, g.p, g.p)
            }
            if (name === 'dive') {
              if (!i) sound('dash', 0, g.p, g.p)
              if (i === 3) sound('ascend', 0, g.p, g.p)
              if (i === 10) for (const id of ['slam', 'burst', 'deflect']) sound(id, 0, g.p, g.p)
            }
            if (name === 'sunrise' && i === 0) sound('sunrise', 0, g.p, g.p)
            if (name.endsWith(' coast') && i === 0) {
              sound('dash', 0, g.p, g.p)
              sound('coast', name.startsWith('west') ? -1 : 1, g.p, g.p)
            }
            if (name === 'Bone wake' && !i) sound('awaken', 0, { x: -184, y: 12, z: -245 }, g.p)
            if (name === 'Bone wake' && i >= 2 && i <= 26 && (i - 2) % 3 === 0)
              sound('boneChime', (i - 2) / 3, { x: -174 - 3 * (i - 2), y: 7, z: -252 }, g.p)
            if (name === 'Weaver' && [0, 8, 12].includes(i))
              sound(i === 0 ? 'weave' : i === 8 ? 'taut' : 'silkBreak', 0, { x: -150, y: 1.28, z: -251 }, g.p)
            if (name.endsWith(' beacon') && i === 0) sound('bloom', name.startsWith('west') ? 4 : 5, g.p, g.p)
            if (name === 'sweep' && [0, 7, 10].includes(i))
              sound(i === 0 ? 'focus' : i === 7 ? 'sweep' : 'sunstrike', 0, g.p, g.p)
            if ((name === 'breath' || name === 'prism') && i === 0) {
              document.querySelector('#music').value = '100'
              mix()
              sound(name, 0, g.p, g.p)
            }
            if (name === 'foundry' && i % 5 === 1)
              sound(['bind', 'deflect', 'shatterWard'][(i - 1) / 5], 0, g.p, g.p)
            if (name === 'foundry' && [0, 2, 6, 9].includes(i))
              sound(['draw', 'toll', 'loose', 'toll'][[0, 2, 6, 9].indexOf(i)], i, { x: 264, z: -25 }, g.p, 0)
            if (name === 'organ' && i < 7) sound('reed', i, { x: 117 + (i - 3) * 2.35, z: 69.57 }, g.p, 0)
            if (name === 'flood') {
              document.querySelector('#music').value = '100'
              mix()
              for (let j = 0; j < 25; j++) {
                const pos = { x: x + Math.cos(j) * 5, z: z + Math.sin(j) * 4 }
                sound('wash', 0.55, pos, g.p, 0, 'foot')
                sound('wash', 1.38, pos, g.p, 0, 'charge')
                sound('wash', j === 3 ? 2.4 : 0.85, pos, g.p)
              }
              sound('fire', i % 4, g.p, g.p)
              if (i % 4 === 3) sound('burst', -1, { x: x + 5, z }, g.p)
            }
            if (name === 'combat') {
              document.querySelector('#music').value = '100'
              mix()
              sound(act, act === 'burst' ? -1 : i % 4, { x: 6, z: z + 2 }, g.p, 0)
              if (act === 'fire') sound('cast', 2, g.p, g.p)
            }
            score(9, g, 0)
            return resume()
          }),
        )
        const buffer = await ctx.startRendering()
        await Promise.all(jobs)
        return [0, 1].map((i) => {
          const a = buffer.getChannelData(i)
          let peak = 0,
            power = 0
          for (const x of a) {
            peak = Math.max(peak, Math.abs(x))
            power += x * x
          }
          return { peak, rms: Math.sqrt(power / a.length) }
        })
      },
      { name, x, z, area },
    )
    if (name.startsWith('portal')) {
      const [a, b] = name === 'portal left' ? result : [result[1], result[0]]
      assert(a.rms > b.rms * 2)
    }
    console.log(name, result)
    assert(result.every(({ peak, rms }) => rms > 0.0005 && peak < 1))
    if (name === 'ram' || name === 'fang' || name === 'mill' || name === 'spillway left')
      assert(result[0].rms > result[1].rms)
    if (name === 'mines' || name === 'spillway right' || name === 'falls')
      assert(result[0].rms < result[1].rms)
  }
} finally {
  await browser.close()
}
