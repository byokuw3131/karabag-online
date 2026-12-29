import * as T from 'three'

function part(group, size, pos, color, shape) {
  const m = new T.Mesh(shape || new T.BoxGeometry(...size), new T.MeshStandardMaterial({ color }))
  m.position.set(...pos)
  m.castShadow = true
  m.receiveShadow = true
  group.add(m)
  return m
}
export function rangeTarget() {
  const g = new T.Group()
  part(g, [0.13, 1.5, 0.13], [0, 0.75, 0], 0x825e3f)
  part(g, [1.2, 0.12, 0.6], [0, 0.06, 0], 0x534337)
  part(g, [1, 1, 0.12], [0, 1.4, 0], 0xded5ba)
  for (let j = 0; j < 5; j++)
    part(
      g,
      null,
      [0, 1.4, 0.065 + j * 0.003],
      j % 2 ? 0xf4e6c8 : 0xb72f1a,
      new T.CircleGeometry(0.45 - 0.09 * j, 32),
    )
  return g
}
export function truck() {
  const g = new T.Group(),
    olive = 0x505439,
    black = 0x1d2020
  part(g, [2, 0.59, 4.3], [0, 0.78, 0], olive)
  part(g, [2.1, 0.22, 4.6], [0, 0.55, 0], black)
  part(g, [1.93, 0.29, 1.42], [0, 1.2, -1.39], olive)
  part(g, [2, 0.12, 2.77], [0, 2.07, 0.65], olive)
  for (const x of [-0.94, 0.94]) {
    for (const z of [-0.68, 0.6, 1.93]) part(g, [0.1, 1, 0.1], [x, 1.55, z], olive)
    for (const z of [-1.38, 1.38]) {
      part(g, null, [x, 0.5, z], black, new T.CylinderGeometry(0.51, 0.51, 0.37, 24)).rotation.z = Math.PI / 2
      part(g, null, [x * 1.03, 0.5, z], olive, new T.CylinderGeometry(0.27, 0.27, 0.39, 12)).rotation.z =
        Math.PI / 2
    }
    part(g, [0.12, 0.36, 2.7], [x, 1.2, 0.65], olive)
    part(g, [0.28, 0.18, 0.1], [x * 0.84, 1, -2.15], 0xffdfac)
    part(g, [0.24, 0.2, 0.1], [x * 0.84, 0.95, 2.15], 0xa62012)
    part(g, [0.62, 0.7, 0.16], [x * 0.52, 1.4, 0.35], black)
  }
  for (let i = -4; i <= 4; i++) part(g, [0.08, 0.34, 0.06], [i * 0.14, 1, -2.16], black)
  return g
}
export function villager(color) {
  const g = new T.Group()
  part(g, null, [0, 1, 0], color, new T.CapsuleGeometry(0.26, 0.49, 6, 12))
  part(g, null, [0, 1.58, 0], 0xb98868, new T.SphereGeometry(0.17))
  part(g, null, [0, 1.68, 0], 0x38302b, new T.SphereGeometry(0.16)).scale.y = 0.63
  for (const x of [-1, 1]) {
    part(g, null, [x * 0.12, 0.38, 0], 0x313a45, new T.CapsuleGeometry(0.102, 0.55))
    part(g, null, [x * 0.29, 1, 0], color, new T.CapsuleGeometry(0.083, 0.48))
  }
  return g
}
