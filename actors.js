import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import url from './Soldier.glb?url'
import { uniform } from './uniform.js'

const { damp, smoothstep, lerp } = T.MathUtils
const V = T.Vector3
const halfPi = Math.PI / 2

// Bake rigid parts together, keeping moving assemblies in their own local frames.
function assembly(parent, detailed = true, metalness = .55) {
  const parts = []
  function part(g, color, x, y, z, rx = 0, ry = 0, rz = 0) {
    if (g.index) g = g.toNonIndexed()
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z)
    const c = new T.Color(color), count = g.attributes.position.count
    const colors = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) c.toArray(colors, i * 3)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts.push(g)
  }
  function box(c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, bevel = .002) {
    const g = detailed && bevel ? new RoundedBoxGeometry(w, h, d, 1, bevel) : new T.BoxGeometry(w, h, d)
    part(g, c, x, y, z, rx, ry, rz)
  }
  function tube(c, x, y, z, radius, length, rx = halfPi, rz = 0, end = radius) {
    part(new T.CylinderGeometry(end, radius, length, detailed ? 24 : 10), c, x, y, z, rx, 0, rz)
  }
  function finish() {
    const mesh = new T.Mesh(mergeGeometries(parts), new T.MeshStandardMaterial({
      vertexColors: true, metalness, roughness: metalness ? .47 : .86
    }))
    parent.add(mesh)
    return mesh
  }
  return { part, box, tube, finish }
}

const black = 0x101419, steel = 0x505962, graphite = 0x30373e, polymer = 0x22282b

function rifle(fps) {
  const gun = new T.Group(), mag = new T.Group()
  mag.name = 'Magazine'
  gun.add(mag)
  const { box, tube, part, finish } = assembly(gun, fps)
  const walnut = 0x894021, amber = 0xb46230
  box(graphite, 0, 0, 0, .058, .077, .215, 0, 0, 0, .008)
  box(polymer, 0, -.043, -.031, .052, .038, .145)
  tube(graphite, 0, .019, 0, .029, .214)
  box(walnut, 0, -.025, .208, .049, .064, .235, .16, 0, 0, .012)
  box(walnut, 0, -.056, .278, .048, .084, .1, .35, 0, 0, .012)
  box(black, 0, -.053, .327, .051, .117, .009, -.09)
  box(0x592a1e, 0, -.09, .064, .036, .116, .051, -.31, 0, 0, .008)
  box(graphite, 0, -.08, .006, .011, .006, .062)
  box(black, 0, -.071, .009, .008, .021, .008, .29)
  box(amber, 0, -.012, -.203, .056, .054, .192, 0, 0, 0, .013)
  box(walnut, 0, .026, -.207, .045, .035, .151, 0, 0, 0, .012)
  tube(steel, 0, 0, -.398, .011, .245)
  tube(black, 0, 0, -.517, .015, .034)
  tube(graphite, 0, .029, -.318, .012, .086)
  box(graphite, 0, .017, -.366, .023, .052, .018, -.55)
  box(black, 0, .029, -.474, .017, .074, .022, -.18)
  part(new T.TorusGeometry(.012,.003,6,18), black, 0,.07,-.48)
  box(black, 0, .069, -.48, .003, .019, .004)
  box(black, 0, .05, .01, .047, .018, .097)
  const sight = .098
  if (fps) {
    for (let i = 0; i < 12; i++) box(steel, 0, .045, .093 - i * .0113, .029, .006, .007, 0, 0, 0, .0008)
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) box(black, s*.022,.014,-.154-i*.034,.003,.009,.019)
      for (const z of [.083, .024, -.082, -.118]) {
        tube(steel, .029 * s, -.009, z, .0045, .004, 0, halfPi)
        tube(black, .031 * s, -.009, z, .002, .001, 0, halfPi)
      }
      box(steel, s * .033, .024, .098, .022, .012, .02)
      box(graphite, s * .024, .055, .011, .006, .017, .08)
      for (let i = 0; i < 3; i++) box(graphite, s * .015, 0, -.486 - .015 * i, .004, .019, .007)
    }
    box(black, -.03, .005, -.013, .004, .023, .088)
    box(steel, -.033, .007, -.023, .003, .014, .06)
    box(graphite, -.038, -.024, .04, .012, .009, .035, .38)
    box(0xdba457, -.032, -.021, .067, .002, .004, .009)
    tube(graphite, 0, 0, -.407, .018, .025)
    // Open optical path with concentric retaining rings and a knurled turret.
    for (const [z, r, thickness, color] of [[.011,.036,.006,graphite],[.021,.036,.006,graphite],
      [.031,.036,.006,graphite],[.04,.035,.005,black],[.044,.034,.002,steel],[.045,.031,.001,black]]) {
      part(new T.TorusGeometry(r, thickness, 10, 48), color, 0, sight, z)
    }
    tube(graphite, -.042, sight, .02, .014, .018, 0, halfPi)
    tube(black, -.052, sight, .02, .012, .008, 0, halfPi)
    tube(steel, 0, .143, .02, .011, .009, 0)
    for (let i = 0; i < 20; i++) {
      const a = i * Math.PI / 10
      box(black, .011 * Math.sin(a), .143, .02 + .011 * Math.cos(a), .002, .01, .002, 0, a, 0, 0)
    }
    for (let i = -2; i <= 2; i++) box(0xb5b9ac, i * .004, .055, .059, .001, i ? .003 : .006, .001, 0, 0, 0, 0)
  } else {
    tube(black, 0, .081, .014, .026, .083)
  }
  box(graphite, 0, .063, .017, .049, .024, .058)
  finish()
  const m = assembly(mag, fps)
  for (let i = 0; i <= 10; i++) {
    const a = i * .082, y = -.055 - .235*Math.sin(a), z = -.065 - .235*(1-Math.cos(a))
    m.box(i === 10 ? black : graphite, 0, y, z, .042, .025, .071, a)
    if (fps) for (const d of [-.021,0,.021]) {
      m.box(black, 0, y-d*Math.sin(a), z+d*Math.cos(a), .045, .023, .004, a)
    }
  }
  m.finish()
  const flash = new T.Group()
  flash.name = 'Flash'
  flash.position.z = -.534
  flash.visible = false
  gun.add(flash)
  for (let i = 0; i < 6; i++) {
    const flame = new T.Mesh(new T.ConeGeometry(i ? .016 : .029, i ? .11 : .19, 6).translate(0, .05, 0),
      new T.MeshBasicMaterial({ color: i ? 0xff9027 : 0xffefab, blending: T.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }))
    flame.rotation.set(i ? -.45 : -halfPi, 0, i * Math.PI * .4, 'ZXY')
    flash.add(flame)
  }
  return gun
}

function insignia(enemy) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (enemy) {
    for (const [i, c] of ['#d90012', '#0033a0', '#f2a800'].entries()) {
      ctx.fillStyle = c
      ctx.fillRect(0, i * 43, 256, 43)
    }
  } else {
    for (const [i, c] of ['#0092bc', '#e4002b', '#00af66'].entries()) {
      ctx.fillStyle = c
      ctx.fillRect(0, i * 43, 256, 43)
    }
    for (const [x, r, c] of [[117, 19, 'white'], [122, 16, '#e4002b']]) {
      ctx.fillStyle = c
      ctx.beginPath(); ctx.arc(x, 64, r, 0, 2 * Math.PI); ctx.fill()
    }
    ctx.fillStyle = 'white'
    ctx.beginPath()
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, r = i % 2 ? 6 : 12
      ctx.lineTo(148 + r * Math.cos(a), 64 + r * Math.sin(a))
    }
    ctx.fill()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const panel = new T.PlaneGeometry(.084, .046, 14, 1)
  const points = panel.attributes.position
  for (let i=0;i<points.count;i++) {
    const angle=points.getX(i)/.078
    points.setX(i,Math.sin(angle)*.078)
    points.setZ(i,(Math.cos(angle)-1)*.078)
  }
  panel.computeVertexNormals()
  return new T.Mesh(panel, new T.MeshStandardMaterial({ map, side:T.DoubleSide }))
}

export async function loadActors() {
  const { scene, animations } = await new GLTFLoader().loadAsync(url)
  const template = rifle(false), patches = [insignia(false), insignia(true)]
  const uniforms = [uniform(false), uniform(true)]
  return side => {
    const root = new T.Group(), frame = new T.Group(), body = clone(scene)
    const enemy = side === 'enemy', gun = template.clone(), flash = gun.getObjectByName('Flash')
    root.add(frame)
    frame.scale.setScalar(1.04)
    frame.add(body, gun)
    // Retain only the motion rig; the original sci-fi suit is never rendered.
    body.visible = false
    const mixer = new T.AnimationMixer(body)
    const [idle, walk, run] = ['Idle', 'Walk', 'Run'].map(name => mixer.clipAction(T.AnimationClip.findByName(animations, name)).play())
    const bone = name => body.getObjectByName('mixamorig' + name)
    const hips = bone('Hips'), spine = bone('Spine2')
    const limbs = ['Left', 'Right'].map((prefix, i) => {
      const patch = patches[+enemy].clone()
      frame.add(patch)
      return { sign: i ? 1 : -1, patch, joints: ['Arm','ForeArm','Hand','HandMiddle1','UpLeg','Leg','Foot'].map(k => bone(prefix + k)) }
    })
    // Restore the sampled pose before mixing: Three skips writes for unchanged tracks.
    const adjusted = limbs.flatMap(l => l.joints).map(n => [n, n.quaternion.clone()])
    const base = hips.position.clone(), inverse = new T.Matrix4(), rotation = new T.Quaternion()
    const pos = n => new V().setFromMatrixPosition(n.matrixWorld).applyMatrix4(inverse)
    const dress = uniforms[+enemy](frame, bone, pos)
    function point(joint, child, target) {
      const origin = pos(joint)
      const delta = new T.Quaternion().setFromUnitVectors(pos(child).sub(origin).normalize(), target.clone().sub(origin).normalize())
      const parent = joint.parent.getWorldQuaternion(new T.Quaternion()).premultiply(rotation)
      joint.quaternion.premultiply(parent.clone().invert().multiply(delta).multiply(parent))
      joint.updateMatrixWorld(true)
    }
    // Two-link IK with an explicit elbow/knee bend direction.
    function reach(a, b, c, target, pole) {
      const start = pos(a), mid = pos(b), axis = target.clone().sub(start)
      const l = mid.distanceTo(start), r = mid.distanceTo(pos(c))
      const d = T.MathUtils.clamp(axis.length(), Math.abs(l - r) + .001, l + r - .001)
      const along = (l*l + d*d - r*r) / (2*d)
      axis.normalize()
      pole.addScaledVector(axis, -pole.dot(axis)).normalize()
      point(a, b, start.addScaledVector(axis, along).addScaledVector(pole, Math.sqrt(Math.max(0, l*l - along*along))))
      point(b, c, target)
    }
    let move = 0, sprint = 0, low = 0, recoil = 0
    function update(dt, speed, crouch, firing) {
      move = damp(move, smoothstep(speed, 0, 1.25), 12, dt)
      sprint = damp(sprint, smoothstep(speed, 1.8, 4), 10, dt)
      low = damp(low, +crouch, 13, dt)
      recoil = firing ? 1 : damp(recoil, 0, 24, dt)
      idle.setEffectiveWeight(1 - move)
      walk.setEffectiveWeight(move * (1 - sprint)).setEffectiveTimeScale(T.MathUtils.clamp(speed / 1.65, .6, 1.6))
      run.setEffectiveWeight(move * sprint).setEffectiveTimeScale(T.MathUtils.clamp(speed / 4.8, .7, 1.5))
      hips.position.copy(base)
      for (const [n, q] of adjusted) n.quaternion.copy(q)
      mixer.update(dt)
      base.copy(hips.position)
      for (const [n, q] of adjusted) q.copy(n.quaternion)
      frame.updateWorldMatrix(true, true)
      inverse.copy(frame.matrixWorld).invert()
      frame.getWorldQuaternion(rotation).invert()
      if (low > .001) {
        const feet = limbs.map(({ joints }) => [pos(joints[6]), joints[6].getWorldQuaternion(new T.Quaternion())])
        // Soldier's armature uses Z-up centimeters.
        hips.position.z -= 31 * low
        hips.updateMatrixWorld(true)
        limbs.forEach(({ joints: j, sign }, i) => {
          reach(j[4], j[5], j[6], feet[i][0], new V(.32 * sign, 0, -1))
          j[6].quaternion.copy(j[5].getWorldQuaternion(new T.Quaternion()).invert().multiply(feet[i][1]))
        })
      }
      gun.position.copy(pos(spine)).add(new V(.079, .056, -.25 + .026 * recoil))
      gun.rotation.x = -.1 * sprint * (1 - recoil) + .05 * recoil
      flash.visible = firing
      if (firing) flash.rotation.z = Math.random() * 6.28
      for (const { sign, joints: [arm, elbow, hand, finger], patch } of limbs) {
        const right = sign > 0
        const grip = new V(0, right ? -.073 : -.037, right ? .054 : -.189).applyQuaternion(gun.quaternion).add(gun.position)
        reach(arm, elbow, hand, grip.clone().add(new V(sign * .053, -.029, .072)), new V(sign * .54, -1, .3))
        point(hand, finger, grip)
        const down = pos(elbow).sub(pos(arm)).normalize()
        const out = new V(sign, 0, 0)
        out.addScaledVector(down, -down.dot(out)).normalize()
        patch.position.copy(pos(arm)).addScaledVector(down, .107).addScaledVector(out, .078)
        patch.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new V().crossVectors(out, down), down.negate(), out))
      }
      dress()
    }
    update(0, 0, false, false)
    return { root, update }
  }
}

export function weapon(camera) {
  const gun = rifle(true), mag = gun.getObjectByName('Magazine'), flash = gun.getObjectByName('Flash')
  camera.add(gun)
  const dot = new T.Mesh(new T.CircleGeometry(.00125, 16), new T.MeshBasicMaterial({ color: 0xff3621, toneMapped: false }))
  dot.position.set(0, .098, .021)
  gun.add(dot)
  const light = new T.PointLight(0xffa452, 1.3, 1.6)
  flash.add(light)
  const support = new T.Group()
  gun.add(support)
  for (const s of [-1, 1]) {
    const left = s < 0, hand = assembly(left ? support : gun, true, 0)
    const x = s * .036, y = left ? -.056 : -.087, z = left ? -.207 : .065
    const glove = 0x353939, pad = 0x191e21, fabric = 0x505841
    hand.box(glove, x, y, z, .053, .075, .108, 0, 0, -.25 * s, .019)
    hand.box(pad, x * 1.62, y, z, .016, .053, .073, 0, 0, -.25 * s, .007)
    for (let i = 0; i < 4; i++) {
      const fz = z - .04 + i * .023
      if (left) {
        hand.box(glove, .003, -.061, fz, .083, .031, .021, 0, 0, .19, .008)
        hand.box(pad, .036, -.033, fz, .024, .053, .021, 0, 0, -.21, .009)
      } else hand.box(glove, .003, -.056 - i * .022, i ? .038 : .013, .067, .021, .029, 0, 0, .1, .008)
    }
    hand.box(glove, x, y + .044, z - .026, .03, .036, .087, .34, 0, 0, .013)
    const wrist = new V(x, y - .02, z + .043)
    const end = new V(left ? -.27 : .21, -.291, .33)
    const axis = end.clone().sub(wrist), length = axis.length()
    axis.normalize()
    const q = new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), axis)
    function cuff(c, distance, depth, r, r2 = r) {
      const p = wrist.clone().addScaledVector(axis, distance)
      hand.part(new T.CylinderGeometry(r2, r, depth, 16).applyQuaternion(q), c, p.x, p.y, p.z)
    }
    cuff(fabric, length / 2, length, .043, .082)
    cuff(pad, .025, .053, .049)
    cuff(glove, .027, .03, .051)
    for (let i = 0; i < 6; i++) cuff(i % 2 ? 0x444c39 : fabric, .069 + i * .025, .029, .059 + .001 * i, .051 + .002 * i)
    hand.finish()
  }
  let phase = 0, time = 0, motion = 0, ads = 0, recoil = 0
  function update(dt, speed, aim, reload, kick) {
    time += dt
    phase += dt * (6 + speed * 1.65)
    const drop = Math.sin(Math.PI * reload) ** 2
    const swap = smoothstep(reload, .13, .4) - smoothstep(reload, .56, .81)
    ads = damp(ads, aim * (1 - drop), 25, dt)
    motion = damp(motion, Math.min(speed / 4, 1), 10, dt)
    recoil = Math.max(kick, damp(recoil, 0, 19, dt))
    const sway = (1 - .94 * ads) * motion
    gun.position.set(lerp(.169, 0, ads) + .013 * sway * Math.sin(phase) - .062 * drop,
      lerp(-.192, -.105, ads) + .008 * sway * Math.cos(2 * phase) + .002 * Math.sin(time * 2) * (1 - ads) - .075 * drop,
      lerp(-.422, -.384, ads) + .035 * recoil + .041 * drop)
    gun.rotation.set(-.036 * (1 - ads) + .065 * recoil + .24 * drop,
      .117 * (1 - ads) + .012 * sway * Math.sin(phase) - .28 * drop,
      -.032 * (1 - ads) + .019 * sway * Math.cos(phase) - .86 * drop)
    mag.position.set(-.055 * swap, -.32 * swap, .043 * swap)
    mag.rotation.x = -.18 * swap
    const grab = smoothstep(reload, 0, .15) - smoothstep(reload, .8, 1)
    support.position.copy(mag.position).add(new V(0, -.092 * grab, .133 * grab))
    dot.visible = ads > .78
    flash.visible = kick > .45
    if (flash.visible) {
      flash.rotation.z = Math.random() * 6.28
      flash.scale.setScalar(kick * (.8 + Math.random() * .5))
    }
  }
  update(0, 0, 0, 0, 0)
  return update
}
