import * as T from 'three'
import { rangeTarget, truck, villager } from './props.js'
import { weapon } from './actors.js'
import * as audio from './audio.js'

export const missions = [
  ['Birliğe Katılım', 'Murad: Rəşad, xoş gəlmisən. Bu gündən bir ailəyik.', 10],
  ['Keşif', 'Rəşad: Atam bu yolu piyada gedərdi. İndi kənddən bir səs də gəlmir.', -14],
  ['Tahliye', 'Aysel: Anam körpünün yanındadır. Onu tək qoya bilmərəm.', -39],
  ['Savunma', 'Murad: Son maşın çıxana qədər buranı qorumalıyıq.', -24],
  ['Kurtarma', 'Rəşad: Muradın səsi kəsildi. Onu orada qoymayacağıq.', -34],
  ['Eve Giden Yol', 'Murad: Anama söz vermişəm, bu yoldan birlikdə qayıdacağıq.', -64],
]
const v = (...a) => new T.Vector3(...a),
  clamp = T.MathUtils.clamp
const $ = (id) => document.getElementById(id)
export function campaign(scene, camera, boxes, makeActor, finish, say) {
  const gun = weapon(camera),
    ray = new T.Ray(),
    keys = new Set(),
    p = v(),
    car = truck()
  scene.add(car)
  const player = makeActor('player'),
    friends = [makeActor('friend'), makeActor('friend')],
    foes = Array.from({ length: 5 }, () => makeActor('enemy'))
  const targets = [rangeTarget(), rangeTarget(), rangeTarget()],
    people = [villager(0x6e3841), villager(0x647881)]
  for (const a of [player, ...friends, ...foes]) scene.add(a.root)
  scene.add(...targets, ...people)
  const sparks = Array.from({ length: 12 }, () => {
    const m = new T.Mesh(new T.SphereGeometry(0.035, 4, 3), new T.MeshBasicMaterial({ color: 0xffbb60 }))
    scene.add(m)
    m.visible = false
    return m
  })
  let mission,
    phase,
    hp,
    ammo,
    stock,
    reload,
    cool,
    aim,
    kick,
    flash,
    hit,
    elapsed,
    vertical,
    yaw,
    pitch,
    zoom,
    fire,
    crouch,
    drive,
    carYaw,
    velocity,
    foot,
    tps = false,
    goal,
    interact,
    help,
    damage,
    finished
  function reset(n) {
    mission = n
    phase =
      reload =
      cool =
      aim =
      kick =
      flash =
      hit =
      elapsed =
      vertical =
      yaw =
      pitch =
      velocity =
      foot =
      damage =
        0
    drive = crouch = finished = false
    hp = 100
    ammo = 30
    stock = 120
    release()
    p.set(0, 0, missions[n][2])
    car.position.set(n === 5 ? 0 : 2.8, 0, n === 5 ? -67 : 7)
    carYaw = n === 5 ? Math.PI : 0
    car.rotation.y = carYaw
    car.visible = n === 5 || n === 0
    friends.forEach((a, i) => {
      a.hp = 100
      a.cool = 0
      a.root.position.set(i ? 2 : -2, 0, n === 0 ? 2 : p.z + 2)
      a.root.visible = true
    })
    if (n === 4) friends[0].root.position.set(0, 0, -64)
    foes.forEach((a, i) => {
      a.hp = i < [0, 2, 0, 5, 3, 0][n] ? 60 : 0
      a.cool = 2 + i * 0.55
      a.root.visible = !!a.hp
      a.root.position.set([-2, 2, 0, 3, -3][i], 0, [-42, -46, -58, -66, -70][i] - (n === 4 ? 11 : 0))
    })
    targets.forEach((m, i) => {
      m.position.set((i - 1) * 2, 0, -10)
      m.visible = n === 0
    })
    people.forEach((m, i) => {
      m.visible = n === 2
      m.position.set(i ? 1 : -1, 0, -54)
    })
    sparks.forEach((m) => (m.visible = false))
    camera.children.forEach((m) => (m.visible = false))
    player.root.visible = false
    $('chapter').textContent = `0${n + 1} / ${missions[n][0].toLocaleUpperCase('tr')}`
    $('hurt').style.opacity = 0
  }
  function release() {
    keys.clear()
    zoom = fire = interact = false
  }
  function load() {
    if (!reload && stock && ammo < 30 && !drive) {
      reload = 1.7
      audio.click()
    }
  }
  function key(code, down) {
    if (!down) {
      keys.delete(code)
      return
    }
    if (keys.has(code)) return
    keys.add(code)
    if (code === 'KeyV') tps = !tps
    if (code === 'KeyE') interact = true
    if (code === 'KeyR') load()
    if (code === 'KeyC' && !drive) crouch = !crouch
    if (code === 'Space' && !p.y && !drive) {
      vertical = 5
      crouch = false
    }
  }
  function look(dx, dy) {
    yaw -= dx * 0.002 * (1 - aim * 0.57)
    pitch = clamp(pitch - dy * 0.002 * (1 - aim * 0.57), -1.34, 1.34)
  }
  function move(pos, x, z, r = 0.37) {
    for (const [axis, d, lo, hi] of [
      ['x', x, -23, 23],
      ['z', z, -78, 14],
    ]) {
      const before = pos[axis]
      pos[axis] = clamp(before + d, lo + r, hi - r)
      if (
        boxes.some(
          (b) =>
            pos.y + 1.85 > b.min.y &&
            pos.y < b.max.y &&
            pos.x > b.min.x - r &&
            pos.x < b.max.x + r &&
            pos.z > b.min.z - r &&
            pos.z < b.max.z + r,
        )
      )
        pos[axis] = before
    }
  }
  const collision = v()
  function distance(origin, dir, max) {
    ray.set(origin, dir)
    for (const b of boxes)
      if (ray.intersectBox(b, collision)) max = Math.min(max, collision.distanceTo(origin))
    return max
  }
  function visible(a, b) {
    const d = b.clone().sub(a),
      len = d.length()
    return distance(a, d.normalize(), len) >= len - 0.01
  }
  function shoot() {
    if (!ammo) {
      load()
      return
    }
    audio.shot()
    ammo--
    cool = 0.108
    kick = 1
    pitch = Math.min(1.34, pitch + 0.006)
    const dir = camera.getWorldDirection(v()),
      origin = camera.position
    let len = distance(origin, dir, 110),
      victim
    for (const a of [...targets, ...foes]) {
      const m = a.root || a
      if (!m.visible) continue
      const box = new T.Box3().setFromCenterAndSize(
        m.position.clone().add(v(0, a.root ? 0.91 : 1.4, 0)),
        a.root ? v(0.85, 1.85, 0.8) : v(1, 1, 0.14),
      )
      if (ray.intersectBox(box, collision) && collision.distanceTo(origin) < len) {
        len = collision.distanceTo(origin)
        victim = a
      }
    }
    if (victim) {
      hit = 0.16
      if (victim.root) {
        victim.hp -= 34
        victim.root.visible = victim.hp > 0
      } else victim.visible = false
    }
    flash = 0.14
    for (const m of sparks) {
      m.visible = true
      m.position.copy(ray.at(len, v()))
    }
  }
  function follow(m, dest, speed, dt) {
    const d = dest.clone().sub(m.position)
    d.y = 0
    if (d.length() < 0.5) return 0
    d.normalize()
    m.rotation.y = Math.atan2(-d.x, -d.z)
    move(m.position, d.x * speed * dt, d.z * speed * dt)
    return speed
  }
  function squad(dt) {
    const eye = p.clone().add(v(0, crouch ? 1 : 1.55, 0)),
      living = foes.filter((a) => a.hp > 0)
    for (const [i, a] of living.entries()) {
      const m = a.root,
        pos = m.position,
        d = pos.distanceTo(p),
        can = d < 36 && visible(pos.clone().add(v(0, 1.4, 0)), eye)
      a.cool -= dt
      const speed = (!can || d > 19) && d < 55 ? follow(m, v(((i % 3) - 1) * 2, 0, p.z - 9), 1.65, dt) : 0
      m.rotation.y = Math.atan2(pos.x - p.x, pos.z - p.z)
      if (can && a.cool <= 0) {
        audio.shot(0.22)
        a.cool = 1.45 + Math.random() * 1.2
        const ally = friends[i % 2]
        if (
          ally.hp > 0 &&
          Math.random() < 0.35 &&
          visible(pos.clone().add(v(0, 1.4, 0)), ally.root.position.clone().add(v(0, 1, 0)))
        )
          ally.hp = Math.max(0, ally.hp - 12)
        else if (Math.random() < (crouch ? 0.32 : 0.67)) {
          hp -= 9
          damage = 1
        }
      }
      a.update(dt, speed, !speed && can && a.cool > 0.8, a.cool > 2.3)
    }
    friends.forEach((a, i) => {
      const m = a.root,
        wounded = (mission === 4 && !i && !phase) || !a.hp
      const enemy = living.find(
        (b) =>
          b.hp > 0 &&
          b.root.position.distanceTo(m.position) < 25 &&
          visible(m.position.clone().add(v(0, 1.35, 0)), b.root.position.clone().add(v(0, 1.2, 0))),
      )
      let speed = 0
      a.cool -= dt
      if (wounded) m.rotation.z = 1.24
      else {
        m.rotation.z = 0
        if (enemy) {
          const d = m.position.clone().sub(enemy.root.position)
          m.rotation.y = Math.atan2(d.x, d.z)
          if (a.cool <= 0) {
            a.cool = 2.3
            audio.shot(0.2)
            enemy.hp -= 9
            enemy.root.visible = enemy.hp > 0
          }
        } else if ((mission || phase) && !drive)
          speed = follow(m, v(p.x + (i ? 1.75 : -1.75), 0, p.z + 1.7), 4.2, dt)
      }
      a.update(dt, speed, wounded || !!enemy, a.cool > 2.2)
    })
    return living
  }
  function done(win = true) {
    if (!finished) {
      finished = true
      finish(win)
    }
  }
  function objective(dt, living) {
    let text = ''
    help = ''
    goal = null
    function point(label, x, z, r = 2.6, action = '') {
      text = label
      goal = v(x, 1.5, z)
      if (Math.hypot(p.x - x, p.z - z) > r) return false
      help = action ? '[E] ' + action : ''
      return !action || interact
    }
    const clear = () => {
      text = `Bölgeyi koru · ${living.length} rakip`
      goal = living[0].root.position.clone().add(v(0, 2, 0))
    }
    if (mission === 0) {
      const left = targets.filter((m) => m.visible)
      if (!phase) {
        if (point('Murad ile konuş', -2, 2, 3, 'Konuş')) {
          phase++
          say('Murad: Üç hədəfi vur. Sonra məntəqədə görüşərik.')
        }
      } else if (left.length) {
        text = `Eğitim hedeflerini vur · ${3 - left.length}/3`
        goal = left[0].position.clone().add(v(0, 2.35, 0))
        help = 'Sağ tık: Nişan   /   Sol tık: Ateş'
      } else if (point('Kontrol noktasına ulaş', 0, -15)) done()
    } else if (mission === 1) {
      if (living.length) clear()
      else if (point('Geçidi gözlemle', 0, -39, 3, 'Telsizle bildir')) done()
    } else if (mission === 2) {
      if (!phase) {
        if (point('Aileyi bul', 0, -54, 3, 'Yanına al')) {
          phase++
          say('Aysel: Ana, əlimi buraxma. Az qalıb.')
        }
      } else {
        people.forEach((m, i) => follow(m, v(p.x + (i ? 1 : -1), 0, p.z - 1), 3.6, dt))
        if (point('Aileyi güvenli alana götür', 0, -24, 4)) {
          help = 'Aileyi bekle'
          if (people.every((m) => m.position.distanceTo(p) < 5)) done()
        }
      }
    } else if (mission === 3) {
      if (living.length) clear()
      else if (point('Mevziye dön', 0, -34, 4)) done()
    } else if (mission === 4) {
      if (!phase) {
        if (point('Murad’a ulaş', 0, -64, 3, 'İlk yardım')) {
          phase++
          say('Murad: Sağ ol, qardaş. Ayağa qalxa bilərəm.')
        }
      } else if (living.length) clear()
      else done()
    } else if (!drive) {
      if (point('Arazi aracına bin', car.position.x, car.position.z, 4, 'Bin')) {
        drive = true
        crouch = false
        p.copy(car.position)
        yaw = carYaw
        pitch = -0.12
      }
    } else {
      if (point('Birliğe geri dön', 0, 8, 5)) done()
      help = 'W / S   Gaz ve fren     A / D   Yön     E   İn'
      if (interact) {
        drive = false
        velocity = 0
        move(p, 2, 0)
      }
    }
    interact = false
    $('task').textContent = text
    $('prompt').textContent = help
    const marker = $('target')
    marker.hidden = !goal
    if (goal) {
      const d = goal.distanceTo(p),
        q = goal.project(camera)
      if (q.z > 1) {
        q.x = q.x < 0 ? 2 : -2
        q.y = 0
      }
      marker.style.left = clamp(50 + q.x * 50, 6, 94) + '%'
      marker.style.top = clamp(50 - q.y * 50, 14, 80) + '%'
      marker.textContent = Math.round(d) + ' m'
    }
  }
  function update(dt) {
    if (finished) return
    elapsed += dt
    cool -= dt
    hit -= dt
    flash -= dt
    damage = Math.max(0, damage - dt * 1.8)
    kick = Math.max(0, kick - dt * 8)
    const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b)),
      x = axis('KeyD', 'KeyA'),
      z = axis('KeyS', 'KeyW')
    aim = T.MathUtils.damp(aim, zoom && !drive && !reload ? 1 : 0, 15, dt)
    const speed = x || z ? (crouch ? 1.7 : aim > 0.5 ? 2 : keys.has('ShiftLeft') ? 6.4 : 3.6) : 0
    if (drive) {
      velocity = T.MathUtils.damp(velocity, -z * 10, 2, dt)
      carYaw -= x * dt * velocity * 0.19
      yaw = carYaw
      move(p, -Math.sin(yaw) * velocity * dt, -Math.cos(yaw) * velocity * dt, 1)
      car.position.copy(p)
      car.rotation.y = yaw
      if ((foot -= dt) < 0) {
        audio.step()
        foot = 0.14 - Math.abs(velocity) * 0.009
      }
    } else {
      vertical -= dt * 13
      p.y = Math.max(0, p.y + vertical * dt)
      if (!p.y) vertical = 0
      const d = v(x, 0, z)
        .normalize()
        .applyAxisAngle(v(0, 1, 0), yaw)
        .multiplyScalar(dt * speed)
      move(p, d.x, d.z)
      if (speed && !p.y && (foot -= dt) < 0) {
        audio.step()
        foot = 1.45 / speed
      }
    }
    if (reload && (reload = Math.max(0, reload - dt)) === 0) {
      const n = Math.min(stock, 30 - ammo)
      ammo += n
      stock -= n
      audio.click()
    }
    const third = tps || drive
    camera.fov = T.MathUtils.lerp(72, 48, aim)
    camera.updateProjectionMatrix()
    camera.rotation.set(pitch + kick * 0.019, yaw, 0, 'YXZ')
    camera.position.copy(p).y += drive ? 2.4 : crouch ? 1.03 : 1.62
    if (third) {
      const offset = v(drive ? 0 : 0.62, 0.35, drive ? 6 : 3 - aim * 1.6).applyQuaternion(camera.quaternion),
        len = offset.length()
      offset.normalize()
      camera.position.addScaledVector(offset, Math.max(0, distance(camera.position, offset, len) - 0.12))
      camera.position.y = Math.max(0.4, camera.position.y)
    }
    camera.updateMatrixWorld()
    player.root.visible = tps && !drive
    player.root.position.copy(p)
    player.root.rotation.y = yaw
    player.update(dt, speed, crouch, kick > 0.4)
    camera.children.forEach((m) => (m.visible = !third))
    if (fire && cool <= 0 && !reload && !drive) shoot()
    gun(dt, speed, aim, reload ? 1 - reload / 1.7 : 0, kick)
    for (const m of sparks) {
      m.visible = flash > 0
      if (m.visible)
        m.position.add(v(Math.random() - 0.5, Math.random(), Math.random() - 0.5).multiplyScalar(dt * 3))
    }
    const living = squad(dt)
    if (hp <= 0) {
      done(false)
      return
    }
    if (living.length) audio.score(true)
    objective(dt, living)
    $('hurt').style.opacity = damage
    $('cross').textContent = drive ? '' : hit > 0 ? '×' : '+'
    $('cross').style.color = hit > 0 ? '#ffab67' : 'white'
    $('health').innerHTML = `<b>+ ${hp}</b>　${crouch ? 'ÇÖMEL' : ''}`
    $('ammo').innerHTML = drive
      ? `${Math.round(Math.abs(velocity) * 3.6)} km/h`
      : reload
        ? 'DOLDURULUYOR'
        : `<b>${ammo}</b> / ${stock}`
    $('team').textContent =
      `MURAD ${mission === 4 && !phase ? 'SOS' : friends[0].hp}   ·   ELÇİN ${friends[1].hp}`
    $('compass').textContent = `${Math.round(((((-yaw * 180) / Math.PI) % 360) + 360) % 360)}°`
    $('tips').hidden = elapsed > 15
  }
  return {
    reset,
    update,
    key,
    look,
    release,
    mouse(button, down) {
      if (!button) fire = down
      if (button === 2) zoom = down
    },
  }
}
