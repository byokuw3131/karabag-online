import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const V = T.Vector3
// Horizontal sections: height, half width, front and back of the fitted shell.
function shell(rows, shape = () => {}, steps = 48) {
  const g = new T.PlaneGeometry(1, 1, steps, rows.length - 1)
  const p = g.attributes.position
  rows.forEach(([y, w, front, back], j) => {
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps - 0.5) * Math.PI * 2,
        c = Math.cos(a)
      const v = new V(w * Math.sin(a), y, (back + front - (back - front) * c) / 2)
      shape(v, a, c, j)
      p.setXYZ(j * (steps + 1) + i, v.x, v.y, v.z)
    }
  })
  g.computeVertexNormals()
  return g
}

function facePanel(enemy) {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 240
  const ctx = canvas.getContext('2d')
  const shade = (x, y, w, h, colors) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(w, h)
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c))
    ctx.fillStyle = g
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
  ctx.fillStyle = '#5e3626'
  ctx.fillRect(0, 0, 768, 240)
  shade(384, 135, 375, 158, ['#d3976e', '#b57a53', '#673c2b', '#35251e'])
  shade(384, 165, 42, 111, ['#edb587', '#b4765100'])
  for (const s of [-1, 1]) {
    ctx.save()
    ctx.translate(384 + s * (enemy ? 130 : 123), 124)
    ctx.scale(s, 1)
    shade(0, -12, 132, 73, ['#281912', '#6c3925', '#85432600'])
    shade(0, 24, 95, 25, ['#582c21', '#6e352300'])
    const eye = new Path2D('M -58 5 Q -9 -29 61 -4 Q 13 20 -58 5')
    ctx.fillStyle = '#bfa388'
    ctx.fill(eye)
    ctx.save()
    ctx.clip(eye)
    shade(0, -3, 22, 22, ['#0d0b09', '#19120d', enemy ? '#705336' : '#60432a', '#1c120e'])
    shade(-7, -7, 5, 4, ['#fffde4', '#fff7df00'])
    ctx.restore()
    ctx.strokeStyle = '#351f15'
    ctx.lineWidth = 4
    ctx.stroke(eye)
    ctx.beginPath()
    ctx.moveTo(-62, -4)
    ctx.quadraticCurveTo(-11, -38, 68, -12)
    ctx.lineWidth = 2
    ctx.stroke()
    for (let i = 0; i < 104; i++) {
      const x = i * 1.65 - 85,
        y = -35 - 21 * Math.sin(i * 0.025) + 5 * Math.sin(i * 8.1)
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + 13, y - 9 + 6 * Math.cos(i))
      ctx.strokeStyle = '#261b13bc'
      ctx.stroke()
    }
    ctx.restore()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const g = new T.PlaneGeometry(0.19, 0.072, 72, 20),
    p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      u = Math.abs(x) / 0.095
    const socket = Math.exp(-(((u - 0.33) * 6) ** 2 + (y * 69) ** 2))
    p.setXYZ(
      i,
      x,
      0.089 + y * (1 - u ** 3),
      -0.114 + 0.071 * u ** 2 + 0.006 * socket - 0.013 * Math.exp(-((x * 70) ** 2)) * (0.5 - y * 14),
    )
  }
  g.computeVertexNormals()
  return new T.Mesh(g, new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: 0.72 }))
}
function camouflage(enemy) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  const palette = enemy
    ? ['#907960', '#52483b', '#b29c79', '#665846', '#37392f']
    : ['#606549', '#323f30', '#96936b', '#464e36', '#353026']
  ctx.fillStyle = '#e5e3df'
  ctx.fillRect(512, 0, 512, 512)
  ctx.fillStyle = palette[0]
  ctx.fillRect(0, 0, 512, 512)
  let seed = 312
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, 512, 512)
  ctx.clip()
  for (let i = 0; i < 880; i++) {
    ctx.fillStyle = palette[Math.floor(rand() * 5)]
    let x = Math.floor(rand() * 128),
      y = Math.floor(rand() * 128)
    for (let j = 0; j < 13; j++) {
      ctx.fillRect((x & 127) * 4, (y & 127) * 4, 4 + 4 * Math.floor(rand() * 4), 8)
      x += Math.round(rand() * 4 - 2)
      y += Math.round(rand() * 3 - 1.5)
    }
  }
  ctx.restore()
  const image = ctx.getImageData(0, 0, 1024, 512)
  for (let i = 0; i < image.data.length; i += 4) {
    const x = (i / 4) % 1024,
      y = Math.floor(i / 4096)
    const d =
      rand() * 32 - 16 + ((x + y) % 4 < 2 ? 7 : -7) + 6 * Math.sin(x * 0.07 + y * 0.03) * Math.sin(y * 0.13)
    for (let k = 0; k < 3; k++) image.data[i + k] += d
  }
  ctx.putImageData(image, 0, 0)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  return new T.MeshStandardMaterial({
    map,
    vertexColors: true,
    roughness: 0.86,
    bumpMap: map,
    bumpScale: 0.00065,
  })
}

export function uniform(enemy) {
  const material = camouflage(enemy),
    pieces = {},
    parts = []
  const web = enemy ? 0x6b5842 : 0x414734,
    trim = enemy ? 0x938163 : 0x63674d
  const dark = 0x22241e,
    rubber = 0x141513,
    cloth = null
  function add(g, c, x, y, z, rx = 0, ry = 0, rz = 0, wrap = false) {
    if (g.index) g = g.toNonIndexed()
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z)
    const { uv, position } = g.attributes,
      color = new T.Color(c ?? 0xffffff)
    const colors = new Float32Array(position.count * 3)
    for (let i = 0; i < position.count; i++) {
      color.toArray(colors, i * 3)
      const a = position.getX(i),
        b = position.getY(i),
        d = position.getZ(i)
      if (wrap) uv.setXY(i, 0.02 + 0.46 * uv.getX(i), 0.08 + 1.85 * b)
      else uv.setXY(i, (c === cloth ? 0.25 : 0.75) + 0.59 * (a + 0.52 * d), 0.4 + 1.53 * (b + 0.52 * d))
      const shadow = 0.85 + 0.14 * g.attributes.normal.getY(i) + 0.03 * Math.sin(a * 90 + b * 63)
      for (let k = 0; k < 3; k++) colors[3 * i + k] *= shadow
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts.push(g)
  }
  function box(c, x, y, z, w, h, d, r = 0.004, rx = 0, ry = 0, rz = 0) {
    add(r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz)
  }
  function oval(c, x, y, z, w, h, d) {
    add(new T.SphereGeometry(1, 16, 12).scale(w, h, d), c, x, y, z)
  }
  function finish(name) {
    const mesh = new T.Mesh(mergeGeometries(parts), material)
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = true
    pieces[name] = mesh
    parts.length = 0
  }
  // Tapered fabric with folds at cuffs, knees and elbows. Local +Y follows the limb.
  function sleeve(length, radius, cuff, color = cloth) {
    const profile = [
      [-0.05, 0.38],
      [-0.027, 0.87],
      [0.01, 1],
      [0.19, 0.97],
      [0.34, 1.04],
      [0.47, 0.91],
      [0.51, 1.02],
      [0.66, 0.92],
      [0.71, 1.03],
      [0.78, 0.91],
      [0.88, 1.04],
      [0.94, 0.94],
      [1, 0.91],
      [1.05, 0.45],
    ]
    const path = profile.map(([u, r]) => new T.Vector2(r * T.MathUtils.lerp(radius, cuff, u), u * length))
    const g = new T.LatheGeometry(new T.SplineCurve(path).getPoints(42), 28),
      p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const a = Math.atan2(z, x),
        fold = Math.sin(y * 112 + 2.3 * Math.sin(a * 2 + y * 22))
      const r = 1 + 0.036 * Math.cos(7 * a + y * 16) + 0.025 * fold - 0.046 * Math.pow(Math.abs(fold), 12)
      p.setXYZ(i, x * r, y + 0.006 * Math.sin(x * 49 + z * 25 + y * 36), z * r * 1.07)
    }
    g.computeVertexNormals()
    add(g, color, 0, 0, 0, 0, 0, 0, true)
  }
  const mask = enemy ? 0x454137 : 0x343832
  oval(mask, 0, 0.078, -0.003, 0.086, 0.122, 0.099)
  add(
    shell(
      [
        [-0.069, 0.095, -0.093, 0.082],
        [-0.045, 0.101, -0.111, 0.092],
        [-0.03, 0.09, -0.102, 0.083],
        [-0.015, 0.094, -0.121, 0.079],
        [0, 0.077, -0.126, 0.084],
        [0.018, 0.079, -0.129, 0.087],
        [0.035, 0.082, -0.123, 0.088],
        [0.052, 0.085, -0.119, 0.09],
        [0.069, 0.088, -0.115, 0.092],
        [0.072, 0.088, -0.116, 0.092],
      ],
      (v, a, c, j) => {
        const nose = Math.exp(-a * a * 11)
        v.z -= nose * 0.026 * T.MathUtils.smoothstep(j, 5, 9)
        v.y += (0.014 * nose - 0.013 * (1 - c)) * T.MathUtils.smoothstep(j, 5, 9)
        v.y += Math.sin(a * 4 + j * 1.4) * 0.003
      },
    ),
    mask,
    0,
    0,
    0,
  )
  for (const s of [-1, 1]) {
    oval(dark, s * 0.087, 0.066, 0, 0.027, 0.054, 0.04)
    oval(web, s * 0.102, 0.065, 0, 0.019, 0.047, 0.036)
    box(trim, s * 0.117, 0.065, 0, 0.008, 0.038, 0.032, 0.004)
    box(web, s * 0.073, 0.054, -0.066, 0.014, 0.126, 0.017, 0.003, 0.43, s * 0.32)
    box(dark, s * 0.067, 0.017, -0.083, 0.017, 0.017, 0.023, 0.002, 0.43)
    for (const z of [-0.036, 0.036]) box(dark, s * 0.107, 0.107, z, 0.006, 0.076, 0.007, 0.002, -z * 7)
  }
  const rim = (v, a, c, j) => {
    v.y -= Math.min(1, (1 - c) * 1.35) * (enemy ? 0.049 : 0.028) * (1 - T.MathUtils.smoothstep(j, 1, 5))
  }
  add(
    shell(
      [
        [0.119, 0.111, -0.146, 0.132],
        [0.14, 0.111, -0.14, 0.13],
        [0.166, 0.105, -0.124, 0.122],
        [0.19, 0.092, -0.105, 0.108],
        [0.207, 0.072, -0.084, 0.084],
        [0.22, 0.044, -0.056, 0.05],
        [0.226, 0.001, -0.003, 0.003],
      ],
      rim,
    ),
    cloth,
    0,
    0,
    0,
    0,
    0,
    0,
    true,
  )
  oval(dark, 0, 0.129, -0.005, 0.108, 0.018, 0.135)
  add(
    shell(
      [
        [0.112, 0.108, -0.144, 0.13],
        [0.114, 0.114, -0.149, 0.135],
        [0.122, 0.113, -0.148, 0.134],
      ],
      rim,
    ),
    dark,
    0,
    0,
    0,
  )
  add(
    shell(
      [
        [0.125, 0.113, -0.146, 0.134],
        [0.138, 0.113, -0.143, 0.133],
      ],
      rim,
    ),
    web,
    0,
    0,
    0,
  )
  const boom = new T.CatmullRomCurve3([
    new V(-0.11, 0.056, -0.025),
    new V(-0.114, 0.036, -0.084),
    new V(-0.078, 0.017, -0.131),
    new V(-0.035, 0.019, -0.144),
  ])
  add(new T.TubeGeometry(boom, 18, 0.003, 6), rubber, 0, 0, 0)
  oval(dark, -0.03, 0.019, -0.144, 0.019, 0.01, 0.01)
  if (!enemy) {
    box(dark, 0, 0.162, -0.143, 0.063, 0.057, 0.014, 0.005, -0.22)
    box(0x383930, 0, 0.162, -0.154, 0.04, 0.037, 0.012, 0.003, -0.22)
    for (const s of [-1, 1]) box(dark, s * 0.115, 0.151, 0.002, 0.018, 0.023, 0.125, 0.005)
  } else {
    for (const s of [-1, 1]) {
      box(dark, s * 0.05, 0.166, -0.127, 0.099, 0.062, 0.031, 0.014, -0.32, -s * 0.32)
      box(0x49493b, s * 0.05, 0.166, -0.143, 0.081, 0.045, 0.017, 0.009, -0.32, -s * 0.32)
    }
  }
  finish('head')
  pieces.head.add(facePanel(enemy))
  add(
    shell([
      [-0.31, 0.14, -0.106, 0.103],
      [-0.25, 0.165, -0.117, 0.114],
      [-0.2, 0.153, -0.11, 0.12],
      [-0.12, 0.181, -0.138, 0.13],
      [0.004, 0.207, -0.135, 0.115],
      [0.068, 0.219, -0.111, 0.104],
      [0.105, 0.168, -0.086, 0.084],
      [0.14, 0.09, -0.064, 0.078],
    ]),
    cloth,
    0,
    0,
    0,
  )
  box(web, 0, -0.075, 0, 0.334, 0.331, 0.277, 0.058)
  box(trim, 0, -0.057, -0.139, 0.295, 0.306, 0.035, 0.016)
  box(web, 0, -0.043, -0.154, 0.279, 0.288, 0.017, 0.008)
  for (const s of [-1, 1]) {
    box(trim, s * 0.116, 0.054, 0, 0.064, 0.137, 0.256, 0.022, 0, 0, -s * 0.17)
    box(dark, s * 0.11, 0.04, -0.139, 0.052, 0.038, 0.017)
    box(web, s * 0.11, 0.04, -0.151, 0.037, 0.023, 0.012)
    box(web, s * 0.182, -0.116, 0.012, 0.054, 0.159, 0.118, 0.014)
    box(trim, s * 0.184, -0.076, 0.012, 0.061, 0.064, 0.126, 0.01)
  }
  for (let i = 0; i < 4; i++)
    for (let j = -3; j <= 3; j++) {
      box(trim, j * 0.036, 0.043 - i * 0.032, -0.165, 0.034, 0.018, 0.006, 0.001)
    }
  box(dark, 0.054, 0.021, -0.171, 0.114, 0.048, 0.006, 0.002)
  for (const x of [0.038, 0.07]) box(trim, x, 0.021, -0.176, 0.007, 0.034, 0.003, 0, 0, 0, 0.45)
  for (const x of [-0.091, 0, 0.091]) {
    box(dark, x, -0.11, -0.188, 0.072, 0.138, 0.039)
    box(web, x, -0.153, -0.19, 0.087, 0.148, 0.064, 0.01)
    box(trim, x, -0.116, -0.223, 0.081, 0.054, 0.012)
    box(dark, x, -0.138, -0.23, 0.023, 0.023, 0.008)
    for (const s of [-1, 1]) box(trim, x + s * 0.031, -0.16, -0.222, 0.003, 0.115, 0.004, 0.001)
    box(trim, x, -0.184, -0.223, 0.08, 0.015, 0.005, 0.001)
  }
  box(cloth, 0, -0.068, 0.183, 0.309, enemy ? 0.334 : 0.397, 0.166, 0.06)
  for (const s of [-1, 1]) {
    box(web, s * 0.155, -0.092, 0.181, 0.069, 0.192, 0.117, 0.027)
    box(trim, s * 0.155, -0.063, 0.181, 0.076, 0.022, 0.121, 0.008)
    box(dark, s * 0.15, -0.07, 0.218, 0.008, 0.272, 0.008, 0.002)
    box(trim, s * 0.15, -0.098, 0.227, 0.012, 0.04, 0.009, 0.003)
  }
  if (!enemy) {
    add(new T.CylinderGeometry(0.054, 0.054, 0.319, 20), web, 0, 0.072, 0.23, 0, 0, Math.PI / 2)
    for (const x of [-0.09, 0.09])
      add(new T.CylinderGeometry(0.057, 0.057, 0.026, 20), dark, x, 0.072, 0.23, 0, 0, Math.PI / 2)
  }
  box(web, 0, -0.12, 0.264, 0.298, 0.21, 0.072, 0.023)
  for (const x of [-0.102, 0.102]) box(trim, x, -0.068, 0.295, 0.027, 0.319, 0.014)
  for (let i = 0; i < 4; i++)
    for (let j = -3; j <= 3; j++) box(trim, j * 0.037, -0.046 - i * 0.039, 0.301, 0.035, 0.018, 0.007, 0.002)
  box(dark, -0.177, 0.006, 0.086, 0.059, 0.145, 0.062)
  box(rubber, -0.181, 0.163, 0.09, 0.009, 0.205, 0.009, 0)
  finish('vest')
  oval(cloth, 0, 0, 0, 0.183, 0.13, 0.131)
  box(cloth, 0, 0.097, 0, 0.307, 0.148, 0.224, 0.04)
  box(dark, 0, 0.048, 0, 0.361, 0.056, 0.267, 0.023)
  box(trim, 0, 0.048, -0.136, 0.082, 0.045, 0.016)
  for (const s of [-1, 1]) box(web, s * 0.16, 0.021, 0.073, 0.076, 0.113, 0.103, 0.01)
  finish('belt')
  sleeve(0.24, 0.078, 0.061)
  oval(cloth, 0, 0.022, 0, 0.081, 0.086, 0.082)
  finish('upper')
  sleeve(0.24, 0.064, 0.043)
  add(new T.CylinderGeometry(0.047, 0.051, 0.037, 18), web, 0, 0.218, 0)
  oval(web, 0, 0.001, 0, 0.067, 0.065, 0.066)
  finish('lower')
  oval(dark, 0, 0.043, 0, 0.047, 0.081, 0.047)
  for (let i = 0; i < 4; i++) oval(rubber, 0, 0.095, i * 0.019 - 0.028, 0.039, 0.029, 0.012)
  finish('glove')
  sleeve(0.43, 0.102, 0.074)
  finish('thigh')
  sleeve(0.43, 0.079, 0.062)
  box(web, 0, 0.007, -0.059, 0.141, 0.166, 0.067, 0.03)
  box(dark, 0, 0.007, -0.082, 0.112, 0.124, 0.048, 0.021)
  for (let i = -1; i <= 1; i++) box(web, 0, 0.008 + i * 0.029, -0.106, 0.084, 0.009, 0.006, 0.003)
  for (const y of [-0.042, 0.061]) add(new T.CylinderGeometry(0.083, 0.083, 0.024, 18), web, 0, y, 0)
  box(dark, 0, 0.36, 0, 0.132, 0.155, 0.15, 0.031)
  finish('shin')
  box(dark, 0, -0.058, -0.052, 0.124, 0.095, 0.284, 0.035)
  box(web, 0, -0.023, -0.019, 0.119, 0.111, 0.165, 0.027, -0.24)
  box(rubber, 0, -0.101, -0.052, 0.131, 0.029, 0.29, 0.011)
  for (let j = 0; j < 9; j++) box(dark, 0, -0.119, 0.063 - j * 0.029, 0.127, 0.013, 0.02, 0.003)
  box(dark, 0, -0.004, -0.096, 0.088, 0.025, 0.121, 0.009, -0.66)
  for (let j = 0; j < 6; j++)
    for (const s of [-1, 1])
      box(
        trim,
        0,
        -0.017 + j * 0.009,
        -0.133 + j * 0.012,
        0.079,
        0.005,
        0.005,
        0.001,
        s * 0.04,
        s * 0.16,
        s * 0.12,
      )
  finish('boot')
  return (frame, bone, pos) => {
    function use(name) {
      const m = pieces[name].clone()
      frame.add(m)
      return m
    }
    const head = use('head'),
      vest = use('vest'),
      belt = use('belt')
    const legs = ['Left', 'Right'].map((prefix) => {
      const pouch = new T.Group()
      const side = prefix === 'Left' ? 1 : -1
      for (const [y, w, h] of [
        [0.21, 0.047, 0.149],
        [0.164, 0.055, 0.049],
      ]) {
        const part = new T.Mesh(
          new RoundedBoxGeometry(w, h, 0.119, 1, 0.009),
          new T.MeshStandardMaterial({ color: web, roughness: 0.92 }),
        )
        part.position.set(0.091 * side, y, 0)
        pouch.add(part)
      }
      const joints = ['Arm', 'ForeArm', 'Hand', 'HandMiddle1', 'UpLeg', 'Leg', 'Foot', 'ToeBase'].map((n) =>
        bone(prefix + n),
      )
      const segments = ['upper', 'lower', 'glove', 'thigh', 'shin'].map(use),
        boot = use('boot')
      segments[3].add(pouch)
      return () => {
        const points = joints.map(pos)
        segments.forEach((m, i) => {
          const j = i < 3 ? i : i + 1,
            origin = points[j],
            axis = points[j + 1].clone().sub(origin)
          m.position.copy(origin)
          m.scale.y = axis.length() / [0.24, 0.24, 0.105, 0.43, 0.43][i]
          const right = new V(1, 0, 0)
          axis.normalize()
          right.addScaledVector(axis, -right.dot(axis)).normalize()
          if (i >= 3) right.negate()
          m.quaternion.setFromRotationMatrix(
            new T.Matrix4().makeBasis(right, axis, new V().crossVectors(right, axis)),
          )
        })
        boot.position.copy(points[6])
        const toe = points[7].sub(points[6])
        boot.rotation.y = Math.atan2(-toe.x, -toe.z)
        boot.rotation.x = T.MathUtils.clamp(Math.atan2(toe.y, toe.length()) + 0.47, -0.65, 0.45)
      }
    })
    return () => {
      head.position.copy(pos(bone('Head')))
      head.rotation.set(-0.082, 0, 0)
      vest.position.copy(pos(bone('Spine2')))
      belt.position.copy(pos(bone('Hips')))
      vest.quaternion.setFromUnitVectors(new V(0, 1, 0), vest.position.clone().sub(belt.position).normalize())
      const shoulders = pos(bone('RightArm')).sub(pos(bone('LeftArm')))
      vest.rotateY(Math.atan2(-shoulders.z, shoulders.x) * 0.64)
      head.rotation.y = vest.rotation.y * 0.21
      for (const update of legs) update()
    }
  }
}
