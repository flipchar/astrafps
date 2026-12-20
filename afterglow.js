// A single painted frame for the results page. No gameplay render loop
// or network assets are needed once the player steps through the gate.
export function afterglow() {
  const canvas = document.createElement('canvas')
  canvas.width = 1920
  canvas.height = 1080
  canvas.className = 'afterglow'
  canvas.setAttribute('aria-hidden', 'true')
  const c = canvas.getContext('2d')
  let seed = 712
  const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function rect(color, x, y, w, h) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function path(color, d) {
    c.fillStyle = color
    c.fill(new Path2D(d))
  }
  function disc(x, y, r, fill) {
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fillStyle = fill
    c.fill()
  }
  function gradient(stops, ...points) {
    const g = points.length === 4 ? c.createLinearGradient(...points) : c.createRadialGradient(...points)
    stops.forEach(([at, col]) => g.addColorStop(at, col))
    return g
  }
  rect(
    gradient(
      [
        [0, '#1c112b'],
        [0.32, '#7c3454'],
        [0.56, '#ff8154'],
        [0.68, '#ffc678'],
        [1, '#481c39'],
      ],
      0,
      0,
      0,
      1080,
    ),
    0,
    0,
    1920,
    1080,
  )
  const sx = 1645,
    sy = 475
  disc(
    sx,
    sy,
    720,
    gradient(
      [
        [0, '#ffffb3'],
        [0.44, '#ff933e80'],
        [1, '#fc2b1100'],
      ],
      sx,
      sy,
      35,
      sx,
      sy,
      720,
    ),
  )
  for (let i = 0; i < 56; i++) {
    c.save()
    c.translate(sx, sy)
    c.rotate((i * Math.PI) / 28)
    path('#ffdfa71b', 'M130 -2L720 -10L720 10L130 2Z')
    c.restore()
  }
  disc(sx, sy, 131, '#fff1bd')
  for (let i = 0; i < 950; i++) {
    const x = r() * 1920,
      y = r() * 650
    rect(
      y < 205 ? '#ffbf870d' : '#ffd78818',
      x,
      y + Math.sin(x * 0.012) * 21,
      22 + r() ** 4 * 272,
      0.8 + r() ** 4 * 10,
    )
  }
  const water = 731
  for (let layer = 0; layer < 3; layer++) {
    const color = ['#a34750', '#6c3051', '#361d39'][layer]
    for (let x = -15; x < 1980; x += 16 + r() * 43) {
      const y = water - 35 - r() ** 2 * (100 + layer * 52),
        w = 5 + r() * 14
      rect(color, x - w, y, 2 * w, water - y)
      path(color, `M${x - w} ${y + 1}l${w} ${-w * 3.1}l${w} ${w * 3.1}Z`)
      for (let k = 0; k < 8; k++) rect('#ffc07599', x - w * 0.68, y + 8 + k * 14, 2, 7)
    }
  }
  function turret(x, y, w, dir) {
    c.save()
    c.translate(x, y)
    c.scale(w * dir, w)
    const ink = '#160f23',
      edge = '#ffd188'
    rect(ink, -45, 0, 90, 900)
    path(ink, 'M-49 14L-32 -52L-31 -140L0 -304L31 -140L32 -52L49 14Z')
    for (const s of [-1, 1]) {
      c.save()
      c.scale(s, 1)
      path(ink, 'M27 33L41 -41L54 -163L66 -35L74 46L60 57L60 280H30Z')
      path(edge, 'M40 -29L54 -163L44 -29Z')
      for (let i = 0; i < 3; i++) rect('#ff9766', 11 + i * 13, 12, 3, 95 - i * 11)
      c.restore()
    }
    for (let j = 0; j < 12; j++) {
      rect('#342039', -60, j * 63, 120, 7)
      rect('#ef8853', -60, j * 63, 120, 1.3)
    }
    path(edge, 'M-31 -140L0 -304L-27 -140Z')
    c.restore()
  }
  turret(1487, 517, 0.69, 1)
  turret(1791, 493, 0.76, -1)
  turret(212, 348, 1, 1)
  turret(406, 477, 0.83, -1)
  for (const flip of [false, true]) {
    c.save()
    if (flip) {
      c.translate(1920, 0)
      c.scale(-1, 1)
    }
    for (let i = 0; i < 4; i++) {
      c.save()
      c.translate(i * 148, 0)
      path('#1c1027', 'M0 558H151V760H143V696Q143 635 75 592Q7 635 7 696V760H0Z')
      rect('#ffb666', 0, 558, 151, 3)
      c.restore()
    }
    c.restore()
  }
  const sea = gradient(
    [
      [0, '#ff926840'],
      [0.4, '#29132a99'],
      [1, '#100d20'],
    ],
    0,
    731,
    0,
    1080,
  )
  for (let y = water; y < 1080; y += 2) {
    const shift = (r() - 0.5) * (y - water) * 0.18
    c.drawImage(canvas, 0, water - 3 - (y - water) * 0.88, 1920, 2, shift, y, 1920, 2)
    rect('#ffb76d42', sx + (r() - 0.5) * 310, y, r() * 110, 2)
  }
  rect(sea, 0, water, 1920, 350)
  turret(38, 150, 1.63, 1)
  turret(1902, 193, 1.37, -1)
  rect(
    gradient(
      [
        [0, '#0d0918cc'],
        [0.15, '#120b19d9'],
        [0.5, '#100919fe'],
        [0.75, '#140b1bde'],
        [0.92, '#13091b2a'],
        [1, '#10091c70'],
      ],
      0,
      0,
      1920,
      0,
    ),
    0,
    0,
    1920,
    1080,
  )
  for (let i = 0; i < 450; i++) disc(r() * 1920, r() * 1080, r() ** 3 * 1.9, '#ffd68067')
  return canvas
}
