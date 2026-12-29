import shotUrl from './freesound_community-ak-47-89833.mp3?url'

let shotBuffer
export async function loadShot() {
  const response = await fetch(shotUrl)
  const decoder = new OfflineAudioContext(2, 1, 48000)
  shotBuffer = await decoder.decodeAudioData(await response.arrayBuffer())
}

let ctx,
  master,
  wind,
  next = 0,
  index = 0,
  volume = 0.55
// Sample a short RMS window at each timestamp, independent of playback volume and FPS.
export async function speechEnvelope(url) {
  const bytes = await (await fetch(url)).arrayBuffer()
  const decoder = new OfflineAudioContext(1, 1, 22050)
  const buffer = await decoder.decodeAudioData(bytes)
  const samples = buffer.getChannelData(0)
  return time => {
    const center = Math.round(time * buffer.sampleRate)
    let energy = 0
    for (let i = Math.max(0, center - 600); i < Math.min(samples.length, center + 600); i++) {
      energy += samples[i] ** 2 * (1 - Math.abs(i - center) / 600)
    }
    const rms = Math.sqrt(energy / 600)
    return Math.max(0, Math.min(1, (rms - .012) * 7)) ** .7
  }
}

export function enable() {
  if (ctx) {
    ctx.resume()
    return
  }
  ctx = new AudioContext()
  master = ctx.createGain()
  master.gain.value = volume
  master.connect(ctx.destination)
  wind = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
  const data = wind.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const source = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter()
  source.buffer = wind
  source.loop = true
  filter.frequency.value = 370
  source.connect(filter).connect(master)
  source.start()
}
export function level(v) {
  volume = v
  if (master) master.gain.value = v
  if (!v) window.speechSynthesis?.cancel()
}
function play(freq, duration, gain, noise = false, attack = 0.005) {
  if (!ctx) return
  const t = ctx.currentTime,
    g = ctx.createGain(),
    s = noise ? ctx.createBufferSource() : ctx.createOscillator()
  if (noise) {
    s.buffer = wind
    const f = ctx.createBiquadFilter()
    f.frequency.value = freq
    s.connect(f).connect(g)
  } else {
    s.type = attack > 0.1 ? 'triangle' : 'sine'
    s.frequency.value = freq
    if (attack < 0.1) s.frequency.exponentialRampToValueAtTime(freq * 0.32, t + duration)
    s.connect(g)
  }
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(gain, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  g.connect(master)
  s.start()
  s.stop(t + duration)
}
export function shot(power = 1) {
  if (!ctx || !shotBuffer) return
  const source = ctx.createBufferSource(), gain = ctx.createGain()
  source.buffer = shotBuffer
  const now = ctx.currentTime
  gain.gain.setValueAtTime(.48 * power, now + .075)
  gain.gain.exponentialRampToValueAtTime(.055 * power, now + .36)
  gain.gain.exponentialRampToValueAtTime(.0001, now + 1.3)
  source.connect(gain).connect(master)
  source.start(now, .04, 1.3)
}
export function click() {
  play(1450, 0.09, 0.22, true)
}
export function step() {
  play(510, 0.18, 0.38, true)
  play(110, 0.1, 0.1)
}
export function score(combat) {
  if (!ctx || ctx.currentTime < next) return
  next = ctx.currentTime + (combat ? 0.38 : 1.45)
  const f = [73.42, 110, 87.31, 65.41, 73.42, 98, 58.27, 65.41][index++ % 8]
  if (combat) play(90, 0.34, 0.18)
  play(f, combat ? 0.7 : 3, 0.105, false, 0.27)
  play(f * 3, 2.6, 0.033, false, 0.38)
}
export function speak(line) {
  const synth = window.speechSynthesis,
    voice = synth?.getVoices().find((v) => /^az/i.test(v.lang))
  if (!voice || !volume || !ctx) return
  synth.cancel()
  const u = new SpeechSynthesisUtterance(line)
  u.voice = voice
  u.volume = volume
  u.lang = voice.lang
  synth.speak(u)
}
