import { forge } from './forge.js'
import { alloy } from './finish.js'
import { PI, sin, cos, glow } from './art.js'
import { hues } from './sanctums.js'

const iron = 0x232332,
  ink = 0x100f19,
  brass = 0xb8723c,
  gold = 0xfcc46a,
  chrome = 0x8397b3,
  bone = 0xd4b185
const both = [-1, 1]
const side = (s) => (x, y, z) => [x * s, y, z]

// The mounts are built into the receiver mesh. Only the powered parts
// and the moving latch are separate draws.
export function engrave(f, id, led) {
  f.finish(0.81)
  if (id === 0) {
    // Paired ceramic insulators with a copper spine between them.
    f.bevel(brass, [0, 0.246, 0.04], 0.12, 0.064, 0.502, 0.024)
    f.rod(iron, [0, 0.273, -0.17], [0, 0.273, 0.28], 0.046, 0.058, 16)
    for (let j = 0; j < 12; j++) {
      const z = -0.148 + j * 0.035
      f.hoop(j % 4 ? brass : led, [0, 0.273, z], 0.05, 0.009, 0, 0, 0, 20)
    }
    for (const s of both) {
      const p = side(s)
      f.rod(iron, p(0.098, 0.16, -0.079), p(0.098, 0.31, -0.079), 0.054, 0.031, 16)
      for (let j = 0; j < 4; j++) {
        const y = 0.223 + j * 0.024
        f.rod(j === 1 ? led : bone, p(0.098, y, -0.079), p(0.098, y + 0.014, -0.079), 0.051, 0.032, 16)
      }
      f.oval(gold, p(0.098, 0.325, -0.079), 0.032, 0.023, 0.032)
      f.arc(
        brass,
        [p(0.098, 0.21, -0.135), p(0.117, 0.243, -0.24), p(0.082, 0.18, -0.42), p(0.051, 0.15, -0.71)],
        [0.025, 0.016, 0.018, 0.009],
      )
    }
  } else if (id === 1) {
    // A narrow antlered skull sits over the break-action latch.
    f.finish(0.38)
    f.oval(bone, [0, 0.258, 0.063], 0.106, 0.084, 0.144)
    f.oval(0xc49366, [0, 0.254, 0.212], 0.065, 0.047, 0.09)
    for (const s of both) {
      const p = side(s)
      f.oval(ink, p(0.041, 0.312, 0.127), 0.034, 0.022, 0.051, 0.23, -s * 0.14, -s * 0.17)
      f.oval(led, p(0.041, 0.326, 0.134), 0.014, 0.011, 0.025, 0.23)
      f.arc(
        bone,
        [p(0.003, 0.332, 0.158), p(0.039, 0.345, 0.115), p(0.076, 0.326, 0.072), p(0.098, 0.299, 0.053)],
        [0.01, 0.021, 0.022, 0.006],
      )
      f.oval(ink, p(0.019, 0.3, 0.223), 0.009, 0.008, 0.024)
      f.arc(
        bone,
        [p(0.069, 0.269, 0.104), p(0.136, 0.274, 0.021), p(0.157, 0.286, -0.086), p(0.108, 0.32, -0.218)],
        [0.044, 0.039, 0.028, 0.001],
        18,
        8,
        0.066,
      )
      f.arc(
        bone,
        [p(0.079, 0.262, 0.111), p(0.093, 0.259, 0.175), p(0.062, 0.269, 0.289)],
        [0.03, 0.024, 0.002],
      )
      for (let j = 0; j < 3; j++) {
        const z = 0.209 + j * 0.022
        f.rod(bone, p(0.049, 0.274, z), p(0.06, 0.232, z), 0.014, 0.006, 6)
      }
      f.rod(brass, p(0.125, 0.275, 0.04), p(0.135, 0.28, 0.015), 0.044, 0.044, 12)
    }
  } else if (id === 2) {
    f.bevel(ink, [0, 0.25, 0.034], 0.137, 0.047, 0.54, 0.021)
    for (const s of both) {
      const p = side(s)
      f.rod(chrome, p(0.059, 0.279, -0.19), p(0.059, 0.279, 0.31), 0.019, 0.02, 10)
      for (let j = 0; j < 5; j++) {
        const z = -0.135 + j * 0.084
        f.rod(iron, p(0.06, 0.279, z), p(0.06, 0.279, z + 0.041), 0.026, 0.026, 10)
        f.rod(led, p(0.06, 0.279, z), p(0.06, 0.279, z + 0.008), 0.027, 0.027, 10)
      }
    }
    for (let j = 0; j < 6; j++) f.bevel(0x3e4452, [0, 0.276, -0.126 + j * 0.067], 0.079, 0.014, 0.046, 0.006)
  } else {
    // A miniature orrery acts as a remote detonator indicator.
    f.oval(iron, [0, 0.248, 0.041], 0.104, 0.036, 0.16)
    for (const s of both) {
      const p = side(s)
      f.arc(
        brass,
        [p(0.039, 0.25, 0.231), p(0.112, 0.24, 0.086), p(0.098, 0.276, -0.063), p(0.037, 0.309, -0.197)],
        [0.013, 0.028, 0.022, 0.001],
      )
      for (let j = 0; j < 4; j++) {
        const z = -0.035 + j * 0.047
        f.rod(gold, p(0.098, 0.24, z), p(0.134, 0.217, z - 0.054), 0.013, 0.003, 6)
      }
    }
    f.hoop(gold, [0, 0.303, 0.035], 0.088, 0.009, 1.1, 0, 0, 36)
    f.oval(ink, [0, 0.304, 0.035], 0.056)
  }
  f.finish(0.78)
}

function relicMesh(id) {
  const f = forge(alloy),
    c = hues[id]
  f.finish(0.77)
  for (const s of both) {
    const p = side(s)
    if (id === 0) {
      for (let j = 0; j < 2; j++) {
        let last = p(0.098, 0.346, -0.079)
        for (let i = 1; i <= 8; i++) {
          const pt = p(
            0.098 * (1 - i / 8),
            0.346 + 0.036 * sin((i * PI) / 8) + 0.012 * sin(i * 4 + j * 3),
            -0.079 + j * 0.016,
          )
          f.rod(c, last, pt, 0.0036, 0.002, 5)
          last = pt
        }
      }
      for (let j = 0; j < 3; j++) {
        const z = -0.29 - j * 0.16
        f.arc(
          c,
          [p(0.126, 0.121, z), p(0.143, 0.174, z - 0.066), p(0.062, 0.179, z - 0.154)],
          [0.003, 0.009, 0.002],
          9,
          5,
        )
      }
    } else if (id === 1) {
      for (let i = 0; i < 5; i++) {
        const z = 0.19 - i * 0.075,
          x = 0.11 + 0.01 * cos(i * 2)
        const a = p(x, 0.209, z),
          b = p(x + 0.042, 0.27 + i * 0.005, z - 0.021),
          tip = p(x + 0.088, 0.289 + i * 0.018, z - 0.113)
        f.rod(0x2a719c, a, b, 0.026, 0.031, 5)
        f.rod(0x93d9ed, b, tip, 0.031, 0, 5)
        f.rod(c, p(x + 0.043, 0.298 + i * 0.005, z - 0.017), tip, 0.006, 0.001, 5)
      }
      f.oval(c, p(0.041, 0.331, 0.134), 0.024, 0.012, 0.03)
      f.arc(
        c,
        [p(0.086, 0.308, 0.085), p(0.134, 0.314, 0.021), p(0.159, 0.313, -0.086), p(0.108, 0.32, -0.218)],
        [0.004, 0.008, 0.005, 0.001],
      )
    } else if (id === 2) {
      for (let i = 0; i < 5; i++) {
        const z = 0.192 - i * 0.075
        const pts = [
          p(0.072, 0.264, z),
          p(0.122, 0.256, z - 0.033),
          p(0.15, 0.295, z - 0.087),
          p(0.168, 0.334, z - 0.132),
        ]
        f.arc(i % 2 ? 0x16706b : 0x15434b, pts, [0.013, 0.033, 0.026, 0.001])
        f.arc(
          c,
          pts.map(([x, y, z]) => [x, y + 0.025, z]),
          [0.005, 0.009, 0.007, 0.001],
          10,
          5,
        )
      }
    } else {
      if (s < 0) continue
      f.hoop(c, [0, 0, 0], 0.099, 0.005, 0, 0, 0, 48)
      f.hoop(brass, [0, 0, 0], 0.112, 0.008, 0, 0, 0, 48)
      for (let j = 0; j < 20; j++) {
        const a = (j * PI) / 10
        const radial = (r, d = 0) => [r * cos(a + d), r * sin(a + d), 0]
        f.rod(gold, radial(0.11), radial(j % 2 ? 0.13 : 0.162, 0.078), 0.013, 0.001, 5)
        f.oval(c, radial(0.113), 0.007)
      }
    }
  }
  return f.mesh()
}
export function armature(gun, id) {
  const relic = relicMesh(id)
  gun.add(relic)
  const radiance = glow(gun, hues[id], 0, 0.338, -0.025, 0.34, 0.68)
  if (id === 3) relic.position.set(0, 0.304, 0.025)
  let gear
  const f = forge(alloy)
  f.finish(0.81)
  if (id === 0) {
    f.rod(iron, [0, 0, 0], [0, 0.021, 0.119], 0.032, 0.024, 12)
    f.bevel(gold, [0, 0.026, 0.11], 0.088, 0.035, 0.075, 0.011)
    for (let j = 0; j < 4; j++) f.box(iron, [0, 0.044, 0.086 + 0.016 * j], 0.076, 0.006, 0.006)
    gear = f.mesh()
    gear.position.set(0, 0.27, 0.249)
  } else if (id === 2) {
    for (let i = 0; i < 6; i++) f.box('#66faff', [0, 0, -0.126 + i * 0.067], 0.063, 0.004, 0.031)
    gear = f.mesh()
    gear.position.y = 0.286
  } else if (id === 3) {
    f.hoop('#e651ff', [0, 0, 0], 0.066, 0.006, 0.35)
    f.hoop(gold, [0, 0, 0], 0.079, 0.005, 1.91, 0.73)
    f.oval('#ffda89', [0.079, 0, 0], 0.014)
    gear = f.mesh()
    gear.position.set(0, 0.304, 0.035)
  }
  if (gear) gun.add(gear)
  return (g, motion) => {
    relic.visible = !!(g.journey?.secrets & (64 << id))
    radiance.visible = false
    if (relic.visible) {
      const age = g.time - g.relicPulse[id]
      radiance.visible = age < 0.46
      radiance.scale.setScalar(0.54 * Math.exp(-age * 5))
      if (id === 0) relic.scale.y = 1 + 0.022 * motion * sin(g.time * 53)
      if (id === 3) relic.rotation.set(-0.56, -0.27, -g.time * motion * 0.54)
    }
    if (id === 0) gear.rotation.x = -0.48 * motion * Math.sin(Math.min(1, g.cool / 0.157) * PI)
    if (id === 2) {
      const heat = g.time - g.voltShot < 0.23 ? g.burstIndex + 1 : 0
      gear.geometry.setDrawRange(0, (Math.min(6, heat) * gear.geometry.index.count) / 6)
      gear.visible = heat > 0
    }
    if (id === 3) {
      const active = g.shots.some((b) => b.type === -1)
      gear.rotation.z = g.time * motion * 1.07
      gear.scale.setScalar(active ? 1.32 : 1)
    }
  }
}
