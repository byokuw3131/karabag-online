import './style.css'
import * as T from 'three'
import { intro, flag } from './intro.js'
import { world, checkpoint } from './world.js'
import { loadActors } from './actors.js'
import { campaign, missions } from './campaign.js'
import * as audio from './audio.js'

const $ = (id) => document.getElementById(id),
  canvas = $('game'), recording = $('recording')
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(55, 1, 0.025, 1300)
scene.add(camera)
let renderer,
  map,
  game,
  banner,
  opening,
  mode = 'loading',
  t = 0,
  total = 0,
  last,
  chapter = 0,
  paused = false,
  subtitle = 0,
  spoken = -1
const config = { quality: 1, volume: 55, sens: 1, ...JSON.parse(localStorage.getItem('zy-settings') || '{}') }
const saved = () => Number(localStorage.getItem('zy-stage') || 0)
const clamp = (x) => Math.min(1, Math.max(0, x))
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5) * [0.65, 1, 1.2][config.quality])
  renderer.setSize(innerWidth, innerHeight)
  renderer.shadowMap.enabled = config.quality > 0
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
function say(line, seconds = 4) {
  $('sub').textContent = line
  subtitle = seconds
  audio.speak(line)
}
function change(next) {
  game.release()
  mode = next
  t = 0
  spoken = -1
  for (const id of ['hud', 'menu', 'cinema', 'loading']) $(id).hidden = id !== next
  $('cinema').hidden = !['intro', 'flight', 'end'].includes(next)
  $('black').style.opacity = 0
  $('hurt').style.opacity = 0
  $('sub').textContent = ''
  window.speechSynthesis?.cancel()
  if (next !== 'hud' && next !== 'flight') document.exitPointerLock?.()
  if (next === 'hud') canvas.requestPointerLock?.()?.catch(() => {})
}
function list(rows, selected = 0) {
  const nav = $('items')
  nav.replaceChildren()
  for (const [label, fn] of rows) {
    const b = document.createElement('button')
    b.textContent = label
    b.disabled = !fn
    b.onclick = () => {
      if (!$('sound').hidden) enable()
      audio.click()
      fn()
    }
    b.onpointerenter = () => b.focus()
    nav.append(b)
  }
  nav.children[selected]?.focus()
}
function settings(index = 0) {
  const adjust = (key, value, i) => () => {
    config[key] = value
    localStorage.setItem('zy-settings', JSON.stringify(config))
    audio.level(config.volume / 100)
    resize()
    settings(i)
  }
  list(
    [
      [
        `Grafik  /  ${['Düşük', 'Yüksek', 'Ultra'][config.quality]}`,
        adjust('quality', (config.quality + 1) % 3, 0),
      ],
      [
        `Ses  /  %${config.volume}`,
        adjust('volume', config.volume >= 100 ? 0 : Math.min(100, config.volume + 10), 1),
      ],
      [`Fare hassasiyeti  /  ${config.sens}`, adjust('sens', config.sens >= 2 ? 0.5 : config.sens + 0.25, 2)],
      [
        'Kontroller',
        () =>
          list(
            [
              ['WASD · Shift · C · Boşluk'],
              ['Sol tık: Ateş / Sağ tık: Nişan'],
              ['R: Doldur / V: Kamera'],
              ['E: Etkileşim / Esc: Duraklat'],
              ['Geri', () => settings()],
            ],
            4,
          ),
      ],
      ['Geri', menu],
    ],
    index,
  )
}
function menu() {
  change('menu')
  camera.fov = 48
  camera.updateProjectionMatrix()
  camera.children.forEach((m) => (m.visible = false))
  const n = paused ? chapter : saved()
  document.querySelector('aside small').textContent = `0${n + 1}  /  06`
  document.querySelector('strong').textContent = missions[n][0]
  list(
    [
      ['Yeni Oyun', () => start(0)],
      [
        'Oyuna Devam Et',
        paused
          ? () => change('hud')
          : localStorage.getItem('zy-stage') !== null
            ? () => start(saved())
            : null,
      ],
      [
        'Görevler',
        () => list([...missions.map(([name], i) => [`0${i + 1}   ${name}`, () => start(i)]), ['Geri', menu]]),
      ],
      ['Ayarlar', () => settings()],
      [
        'Oyundan Çıkış',
        () => {
          list([['Sekmeyi kapatabilirsiniz.'], ['Geri', menu]], 1)
          audio.level(0)
          $('sound').hidden = false
          document.exitFullscreen?.()?.catch(() => {})
        },
      ],
    ],
    paused ? 1 : 0,
  )
}
function start(n) {
  chapter = n
  paused = false
  game.reset(n)
  localStorage.setItem('zy-stage', String(n))
  change('flight')
  $('tag').textContent = `KARABAĞ   /   0${n + 1}   ${missions[n][0].toLocaleUpperCase('tr')}`
}
function finish(win) {
  paused = false
  if (!win) {
    menu()
    list([['Görev başarısız'], ['Tekrar dene', () => start(chapter)], ['Ana menü', menu]], 1)
    return
  }
  if (chapter < 5) {
    start(chapter + 1)
    return
  }
  change('end')
  $('tag').textContent = 'ZAFER YOLU   /   SON'
  say('Rəşad: Ana, biz qayıtdıq. Bu dəfə hamımız bir yerdəyik.', 8)
}
function skip() {
  if (mode === 'intro') {
    recording.pause()
    $('sound').classList.remove('start')
    $('sound').textContent = 'SESİ AÇ'
    opening.dispose()
    opening = null
    menu()
  } else if (mode === 'flight') change('hud')
  else if (mode === 'end') menu()
}
function enable() {
  audio.enable()
  audio.level(config.volume / 100)
  $('sound').hidden = true
  if (mode === 'intro' && recording.paused && !recording.ended) {
    recording.volume = config.volume / 100
    recording.play().catch(() => {
      if (mode === 'intro') {
        $('sound').textContent = 'KAYIT BAŞLATILAMADI · TEKRAR DENE'
        $('sound').hidden = false
      }
    })
  }
}
$('sound').onclick = enable
$('skip').onclick = skip
window.addEventListener('keydown', (e) => {
  if (e.repeat) return
  if (mode === 'intro' && e.code === 'Enter' && !$('sound').hidden) {
    e.preventDefault()
    enable()
    return
  }
  if (mode !== 'intro' && mode !== 'loading' && !$('sound').hidden) enable()
  if (mode === 'menu') {
    if (e.code === 'Escape') menu()
    if (['ArrowUp', 'ArrowDown'].includes(e.code)) {
      const entries = [...document.querySelectorAll('nav button:enabled')]
      entries[
        (entries.indexOf(document.activeElement) + (e.code === 'ArrowUp' ? -1 : 1) + entries.length) %
          entries.length
      ].focus()
    }
  } else if (mode === 'hud') {
    if (e.code === 'Escape') {
      paused = true
      menu()
    } else game.key(e.code, true)
  } else if (['Space', 'Escape', 'Enter'].includes(e.code)) {
    e.preventDefault()
    skip()
  }
})
window.addEventListener('keyup', (e) => game?.key(e.code, false))
window.addEventListener('blur', () => {
  if (mode === 'hud') {
    paused = true
    menu()
  }
})
document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement && mode === 'hud') {
    paused = true
    menu()
  }
})
canvas.oncontextmenu = (e) => e.preventDefault()
canvas.onmousedown = (e) => {
  if (mode === 'hud') {
    if (!document.pointerLockElement) canvas.requestPointerLock?.()?.catch(() => {})
    game.mouse(e.button, true)
  }
}
window.onmouseup = (e) => game?.mouse(e.button, false)
window.onmousemove = (e) => {
  if (mode === 'hud') game.look(e.movementX * config.sens, e.movementY * config.sens)
}
const speech = [
  [0.35, 4.6, 'Onsuz da Paşinyan bunu imzalayacaq.'],
  [5.1, 7.6, 'Biz onu məcbur etdik.'],
  [7.9, 13.3, 'Ancaq o, bunu hansısa bağlı bir yerdə, qapalı bir yerdə,'],
  [15, 17.95, 'kameralardan uzaq bir yerdə,'],
  [18.2, 22.45, 'qorxaqcasına, namərdcəsinə imzalayacaq.'],
  [22.75, 25.5, 'Öz xoşu ilə bunu imzalamır!'],
  [25.95, 28.1, 'Bunun hesabına imzalayır!'],
  [28.1, 30.5, 'Dəmir yumruq hesabına!'],
]
function frame(now) {
  const dt = Math.min(0.08, (now - (last ?? now)) / 1000)
  last = now
  total += dt
  t += dt
  subtitle -= dt
  if (subtitle <= 0 && mode !== 'intro') $('sub').textContent = ''
  if (mode === 'intro') {
    // Drive the shot and captions from the media clock even at low frame rates.
    const time = recording.currentTime
    if (recording.paused && !recording.ended && !time) {
      requestAnimationFrame(frame)
      return
    }
    if (!recording.ended) t = 0
    if (t >= 4) {
      skip()
      requestAnimationFrame(frame)
      return
    }
    const shot = recording.ended ? 16 + t : Math.min(15.99, 16 * time / (recording.duration || 31.82))
    opening.update(shot, camera.aspect, time, opening.envelope(time))
    $('black').style.opacity = Math.max(1 - clamp(time / 0.75), clamp(t - 3))
    const line = speech.find(([start, end]) => time >= start && time < end)?.[2] || ''
    if ($('sub').textContent !== line) $('sub').textContent = line
    if (recording.ended) audio.score(false)
    renderer.render(opening.scene, opening.camera)
  } else {
    map.update(total, dt)
    banner.update(total)
    if (mode === 'menu') {
      camera.position.set(-1 + Math.sin(total * 0.11) * 0.35, 3.5, 13)
      camera.lookAt(-1, 3, -15)
      audio.score(false)
    } else if (mode === 'flight' || mode === 'end') {
      const end = mode === 'end',
        duration = end ? 9 : chapter ? 5 : 9,
        z = missions[chapter][2],
        s = clamp(t / duration),
        u = s * s * (3 - 2 * s)
      camera.fov = 55
      camera.updateProjectionMatrix()
      camera.position.set(10 * (1 - u), 2.5 + 26 * (1 - u), z + 4 + 9 * (1 - u))
      camera.lookAt(0, 1, z - 6 - 24 * (1 - u))
      $('black').style.opacity = Math.max(1 - clamp(t * 2), clamp((s - 0.93) / 0.07))
      audio.score(false)
      if (!end && spoken < 0 && t > 0.45) {
        spoken = 0
        say(missions[chapter][1], duration - 0.6)
        audio.shot(0.08)
      }
      if (s === 1) skip()
    } else if (mode === 'hud') game.update(dt)
    renderer.render(scene, camera)
  }
  requestAnimationFrame(frame)
}
async function boot() {
  renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.shadowMap.type = T.PCFSoftShadowMap
  resize()
  window.addEventListener('resize', resize)
  audio.level(config.volume / 100)
  window.speechSynthesis?.getVoices()
  map = world(scene)
  const [stage, factory, envelope] = await Promise.all([
    intro(), loadActors(), audio.speechEnvelope(recording.src), checkpoint(scene, map), audio.loadShot(),
  ])
  opening = stage
  opening.envelope = envelope
  banner = flag()
  banner.root.position.set(1.1, 0, 5)
  scene.add(banner.root)
  game = campaign(scene, camera, map.boxes, factory, finish, say)
  game.reset(0)
  change('intro')
  $('black').style.opacity = 0
  $('sound').hidden = false
  $('sound').classList.add('start')
  $('sound').textContent = 'SESLİ BAŞLAT  [ENTER]'
  $('tag').textContent = 'İLHAM ALİYEV   /   3D CANLANDIRMA'
  requestAnimationFrame(frame)
}
boot().catch((e) => {
  console.error(e)
  $('loading').textContent = 'Yükleme hatası: ' + e.message
})
