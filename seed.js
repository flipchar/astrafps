// Deterministic scenery generation, independent of canvas and WebGL.
export function seed(n) {
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
}
