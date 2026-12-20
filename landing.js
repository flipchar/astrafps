// Distances in metres. The two diagonal strips run directly to the lifts.
export function basinOutline(s) {
  const at = (x, z) => (s * x) / 6 + ' ' + z / 6
  const edge = (x, q) => at(x, channel.line - x + q * channel.half * Math.SQRT2)
  const { inner: a, outer: b, front, back } = channel
  return (
    'M' +
    [at(a, front), at(b, front), edge(b, -1), edge(a, -1)].join('L') +
    'ZM' +
    [at(a, back), at(b, back), edge(b, 1), edge(a, 1)].join('L') +
    'Z'
  )
}
export const lamps = [130, 147]
export const channel = { inner: 10.6, outer: 24.6, front: 121, back: 169, line: 164, half: 2.86 }
export function inBasin(x, z) {
  const a = Math.abs(x)
  return (
    a > channel.inner &&
    a < channel.outer &&
    z > channel.front &&
    z < channel.back &&
    Math.abs(a + z - channel.line) > channel.half * Math.SQRT2
  )
}
export function flooded(x, z) {
  return x < -110 || (Math.abs(x + 96) < 8 && Math.abs(z - 120) < 16) || inBasin(x, z)
}
const { inner, outer, front, back, line, half } = channel
export const basinShader = `
 float basinEdge=min(min(abs(x.x)-${inner},${outer}-abs(x.x)),min(x.y-${front}.,${back}.-x.y));
 basinEdge=min(basinEdge,abs(abs(x.x)+x.y-${line}.)*.70710678-${half});
 bool basin=basinEdge>0.;
`
