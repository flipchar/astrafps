// Only simulation inputs are recorded. No raw keys, device identifiers or browser history.
const history = []
const fireHistory = new WeakMap()
// Keep actual discharges separately. A short click between the regular
// 20 Hz snapshots may otherwise be invisible in a timing report.
export function recordFire(g, slot) {
  if (!fireHistory.has(g)) fireHistory.set(g, [])
  const shots = fireHistory.get(g)
  if (shots.length === 128) shots.shift()
  shots.push({ time: g.time, slot, origin: g.p.toArray(), aim: g.aim.toArray() })
}
let last
export function sampleRun(g, input) {
  if (last !== g) {
    last = g
    history.length = 0
  }
  if (history.length && g.time - history.at(-1).time < 0.049) return
  if (history.length >= 120) history.shift()
  history.push({
    time: g.time,
    position: g.p.toArray(),
    velocity: g.vel.toArray(),
    ground: g.ground,
    weapon: g.weapon,
    hp: g.hp,
    ...input,
  })
}
export function saveReport(g, k, world, input, camera, renderer, mode, mouse) {
  const { journey, ...state } = g
  const nearby = (list) =>
    list?.filter((b) => Math.abs(g.p.x - b.x) <= 32 + (b.w || 0) && Math.abs(g.p.z - b.z) <= 32 + (b.d || 0))
  const canvas = renderer.domElement
  const stage = document.getElementById('stage').innerText
  const data = {
    format: 'riftburn-1',
    timestamp: new Date().toISOString(),
    stage,
    level: k,
    mode,
    position: g.p.toArray(),
    input,
    mouse,
    view: { yaw: input.yaw, pitch: input.pitch, fov: camera.fov, width: canvas.width, height: canvas.height },
    hud: document.getElementById('hud').innerText,
    recent: last === g ? history : [],
    discharges: (fireHistory.get(g) || []).filter((s) => g.time - s.time <= 6),
    nearby: {
      blocks: nearby(world.blocks),
      terraces: nearby(world.terrain),
      spans: nearby(world.spans),
      pads: nearby(world.pads),
    },
    state,
    checkpoint: journey?.snapshot(),
    landmark: journey?.landmark,
    area: journey?.area,
    screenshot: canvas.toDataURL('image/jpeg', 0.9),
  }
  const stack = []
  const json = JSON.stringify(data, function (key, value) {
    if (typeof value === 'number' && !Number.isFinite(value)) return String(value)
    if (!value || typeof value !== 'object') return value
    if (value.isObject3D || value.isMaterial || value.isBufferGeometry) return undefined
    while (stack.length && stack.at(-1) !== this) stack.pop()
    if (stack.includes(value)) return '[cycle]'
    stack.push(value)
    return value
  })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  a.download =
    'Riftburn-' +
    (journey?.landmark || 'level-' + k).replace(/[^a-z0-9]+/gi, '-') +
    '-' +
    Date.now() +
    '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
