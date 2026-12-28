import { IcosahedronGeometry, Float32BufferAttribute, Vector3 } from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Single-axis illustration using ROTPER from the supplied Horizons report.
// The terrain, axis and initial phase are artistic, not measured.
export function spinAt(jd) {
  return ((((jd - 2462238.5) * 24) / 30.56) % 1) * Math.PI * 2
}

function hash(x, y, z) {
  let h =
    Math.imul(x, 73856093) ^
    Math.imul(y, 19349663) ^
    Math.imul(z, 83492791) ^
    99942
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b)
  return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1
}
const smooth = (t) => t * t * (3 - 2 * t)
const mix = (a, b, t) => a + (b - a) * t
function noise(x, y, z) {
  const i = Math.floor(x),
    j = Math.floor(y),
    k = Math.floor(z)
  const u = smooth(x - i),
    v = smooth(y - j),
    w = smooth(z - k)
  const row = (b, c) => mix(hash(i, b, c), hash(i + 1, b, c), u)
  return mix(
    mix(row(j, k), row(j + 1, k), v),
    mix(row(j, k + 1), row(j + 1, k + 1), v),
    w,
  )
}

export function createRock() {
  const base = new IcosahedronGeometry(1, 55)
  base.deleteAttribute('normal')
  base.deleteAttribute('uv')
  const geometry = mergeVertices(base, 1e-5)
  base.dispose()
  const pos = geometry.attributes.position
  const color = new Float32Array(pos.count * 3)
  const p = new Vector3()
  const pits = [
    [1, 0.2, -0.3, 0.29],
    [-0.8, 0.45, 0.2, 0.22],
    [0.6, -0.4, 0.7, 0.18],
    [0.3, 0.8, 0.5, 0.25],
    [-0.3, -0.8, -0.4, 0.31],
    [0.1, 0.3, -1, 0.16],
  ].map(([x, y, z, r]) => [new Vector3(x, y, z).normalize(), r])
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i).normalize()
    const { x, y, z } = p
    const n = (f) => noise(x * f + 13, y * f + 5, z * f - 9)
    const fine = n(31),
      medium = n(11)
    let relief =
      0.15 * n(2.4) + 0.07 * n(5) + 0.033 * medium + 0.016 * n(20) + 0.01 * fine
    let shade = 0
    for (const [axis, r] of pits) {
      const d = p.distanceTo(axis) / r
      if (d > 1.4) continue
      const bowl = Math.max(0, 1 - d * d)
      relief += r * (0.1 * Math.exp(-((d - 0.93) ** 2) / 0.022) - 0.36 * bowl)
      shade += 0.09 * bowl
    }
    const radius =
      0.145 * (1 + relief - 0.115 * Math.exp(-((x - 0.18) ** 2) / 0.055))
    pos.setXYZ(
      i,
      1.49 * x * radius,
      (y * 0.92 + 0.12 * x * x) * radius,
      (z * 0.82 + 0.1 * x) * radius,
    )
    const l = Math.max(
      0.06,
      0.27 + 0.083 * medium + 0.056 * fine + 0.045 * n(47) - shade,
    )
    color.set([l, l * 1.015, l * 1.04], i * 3)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(color, 3))
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}
