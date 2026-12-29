import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import modelURL from './ilham aliyev.glb?url'

const tau = Math.PI * 2
const material = (color, roughness = 0.55, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness })

function mesh(parent, geometry, surface, x = 0, y = 0, z = 0) {
  const object = new THREE.Mesh(geometry, surface)
  object.position.set(x, y, z)
  parent.add(object)
  return object
}

function cylinder(parent, surface, top, bottom, height, y, x = 0, z = 0) {
  return mesh(parent, new THREE.CylinderGeometry(top, bottom, height, 40), surface, x, y, z)
}

function texture(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'))
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  return map
}

function star(ctx, x, y, radius) {
  ctx.beginPath()
  for (let i = 0; i < 16; i++) {
    const r = i % 2 ? radius / 2 : radius
    ctx.lineTo(x + r * Math.cos(i * tau / 16), y + r * Math.sin(i * tau / 16))
  }
  ctx.closePath()
  ctx.fill()
}

function flagMap() {
  return texture(2400, 1200, ctx => {
    ctx.scale(2, 2)
    const red = '#ef3340'
    ;['#00b5e2', red, '#509e2f'].forEach((color, i) => {
      ctx.fillStyle = color
      ctx.fillRect(0, 200 * i, 1200, 200)
    })
    for (const [x, r, color] of [[570, 90, 'white'], [590, 75, red]]) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(x, 300, r, 0, tau)
      ctx.fill()
    }
    ctx.fillStyle = 'white'
    star(ctx, 670, 300, 50)
    ctx.strokeStyle = 'rgba(0,0,0,.15)'
    ctx.lineWidth = 4
    ctx.strokeRect(2, 2, 1196, 596)
    ctx.setLineDash([3, 2])
    ctx.lineWidth = 1
    ctx.strokeStyle = 'rgba(255,255,255,.46)'
    ctx.strokeRect(8, 7, 1184, 586)
    ctx.strokeRect(12, 11, 1176, 578)
  })
}

export function flag() {
  const root = new THREE.Group()
  const gold = material(0xe6b767, 0.25, 0.62)
  const bronze = material(0x503727, 0.32, 0.55)
  cylinder(root, bronze, 0.26, 0.31, 0.09, 0.045)
  cylinder(root, gold, 0.25, 0.27, 0.035, 0.1075)
  cylinder(root, bronze, 0.074, 0.23, 0.14, 0.195)
  cylinder(root, gold, 0.032, 0.046, 5.58, 3.04)
  for (const y of [0.28, 0.35, 3.98, 5.74, 5.83]) {
    cylinder(root, gold, 0.056, 0.056, 0.043, y)
  }
  mesh(root, new THREE.SphereGeometry(0.08, 32, 20), gold, 0, 5.92)

  const geometry = new THREE.PlaneGeometry(3.6, 1.8, 100, 48)
  const silk = material(0xffffff, 0.52)
  silk.map = flagMap()
  silk.map.anisotropy = 4
  silk.side = THREE.DoubleSide
  mesh(root, geometry, silk, 1.8, 4.86, 0.037)
  const { position, uv } = geometry.attributes
  position.setUsage(THREE.DynamicDrawUsage)
  geometry.attributes.normal.setUsage(THREE.DynamicDrawUsage)

  function update(t) {
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i), v = uv.getY(i) - 0.5
      const phase = 8.8 * u - 2.65 * t + 1.3 * v + 0.45 * Math.sin(4 * u - t)
      const ripple = Math.sin(phase * 2.1 - 4 * v + 0.8 * t)
      const z = (1 - Math.exp(-5 * u)) * (0.135 * Math.sin(phase) + 0.041 * ripple)
        + 0.055 * u * Math.sin(18 * u + 6 * v - 4.1 * t)
      const y = 1.8 * v - 0.13 * Math.sin(Math.PI * u) + 0.065 * u * Math.sin(phase - 1)
      position.setXYZ(i, 3.6 * u - 1.8, y, z)
    }
    position.needsUpdate = true
    geometry.computeVertexNormals()
  }
  update(0)
  return { root, update }
}

function lectern(scene, gold) {
  const root = new THREE.Group()
  root.position.z = 0.48
  scene.add(root)
  const wood = material(0x48221b, 0.34)
  const trim = material(0x241518, 0.31)
  const black = material(0x101117, 0.45, 0.28)
  const foam = material(0x14151b, 0.94)
  const brass = material(0x946031, 0.32, 0.55)
  function panel(w, h, d, y, surface, z = 0) {
    mesh(root, new RoundedBoxGeometry(w, h, d, 2, 0.009), surface, 0, y, z)
  }
  panel(0.87, 0.095, 0.52, 0.0475, trim)
  panel(0.83, 0.012, 0.49, 0.10, brass)
  panel(0.73, 1.05, 0.39, 0.63, wood)
  panel(0.52, 1.03, 0.018, 0.63, trim, 0.198)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      mesh(root, new THREE.BoxGeometry(0.008, 1.04, 0.014), i ? trim : gold,
        side * (0.264 + 0.017 * i), 0.63, 0.2)
    }
  }
  panel(0.83, 0.08, 0.45, 1.15, trim)
  panel(1.01, 0.11, 0.51, 1.217, wood)
  panel(1.017, 0.009, 0.516, 1.25, gold)
  panel(1.046, 0.036, 0.54, 1.284, trim)

  const seal = material(0xffffff, 0.38, 0.42)
  seal.map = texture(512, 512, ctx => {
    ctx.fillStyle = '#101a29'
    ctx.fillRect(0, 0, 512, 512)
    for (const [r, color] of [[209, '#00b5e2'], [195, '#ef3340'], [181, '#509e2f']]) {
      ctx.strokeStyle = color
      ctx.lineWidth = 14
      ctx.beginPath()
      ctx.arc(256, 256, r, 0, tau)
      ctx.stroke()
    }
    ctx.fillStyle = '#ffda93'
    star(ctx, 256, 256, 170)
    ctx.fillStyle = '#fff9eb'
    star(ctx, 256, 256, 150)
    ctx.fillStyle = '#ba2029'
    ctx.fill(new Path2D('M256 315 C170 283 252 238 239 209 Q262 219 258 256 Q293 222 267 190 C340 271 280 310 256 315'))
  })
  mesh(root, new THREE.CircleGeometry(0.163, 72), seal, 0, 0.92, 0.211)
  mesh(root, new THREE.TorusGeometry(0.164, 0.009, 12, 72), gold, 0, 0.92, 0.211)

  for (const side of [-1, 1]) {
    const x = side * 0.235
    cylinder(root, black, 0.035, 0.046, 0.023, 1.312, x)
    cylinder(root, brass, 0.017, 0.019, 0.012, 1.329, x)
    const neck = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, 1.33, 0), new THREE.Vector3(x, 1.41, -0.01),
      new THREE.Vector3(side * 0.188, 1.49, -0.06), new THREE.Vector3(side * 0.132, 1.537, -0.116)
    ])
    mesh(root, new THREE.TubeGeometry(neck, 32, 0.005, 10), black)
    const head = new THREE.Group()
    head.position.copy(neck.getPoint(1))
    head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), neck.getTangent(1))
    root.add(head)
    cylinder(head, black, 0.012, 0.008, 0.037, 0.017)
    cylinder(head, gold, 0.012, 0.012, 0.003, 0.025)
    mesh(head, new THREE.CapsuleGeometry(0.018, 0.032, 8, 20), foam, 0, 0.059)
  }
}

function auditorium(scene) {
  scene.background = new THREE.Color(0x04060e)
  scene.fog = new THREE.FogExp2(0x080d1b, 0.047)
  const gold = material(0xe4b05f, 0.26, 0.74)
  const floor = material(0x10131d, 0.37, 0.18)
  cylinder(scene, floor, 4.4, 4.4, 0.12, -0.06)
  cylinder(scene, gold, 4.4, 4.4, 0.014, -0.127)
  lectern(scene, gold)

  const velvet = material(0x18284b, 0.93)
  const curtain = new THREE.PlaneGeometry(18, 8, 480, 16)
  const { position } = curtain.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i)
    const fold = 16 * x + 0.22 * Math.sin(x * 5 + y)
    position.setZ(i, 0.105 * Math.sin(fold) + 0.028 * Math.sin(2 * fold))
  }
  curtain.computeVertexNormals()
  mesh(scene, curtain, velvet, 0, 3.5, -3.6)

  const walnut = material(0x301c1b, 0.45)
  const light = new THREE.MeshBasicMaterial({ color: 0xffdb9a, toneMapped: false })
  const glow = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, map: texture(128, 128, ctx => {
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
      g.addColorStop(0, '#ffb96a88')
      g.addColorStop(0.2, '#ff94362a')
      g.addColorStop(1, '#ff802000')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, 128, 128)
    }) })
  for (const side of [-1, 1]) {
    for (const dx of [2.25, 3.6, 4.95, 6.3]) {
      const x = side * dx
      mesh(scene, new THREE.BoxGeometry(0.46, 7, 0.4), walnut, x, 3, -3.2)
      for (const offset of [-0.19, 0.19]) {
        mesh(scene, new THREE.BoxGeometry(0.012, 7, 0.025), gold, x + offset, 3, -2.99)
      }
      mesh(scene, new THREE.BoxGeometry(0.065, 1.74, 0.08), gold, x, 2, -2.96)
      mesh(scene, new THREE.BoxGeometry(0.031, 1.62, 0.02), light, x, 2, -2.912)
      mesh(scene, new THREE.PlaneGeometry(0.9, 3.7), glow, x, 2, -2.89)
    }
    const wash = new THREE.PointLight(0x466fff, 3.6, 3.1)
    wash.position.set(side * 1.32, 0.22, -2.82)
    scene.add(wash)
  }

  // Slim studio reflections keep the metalwork legible without a separate HDR asset.
  scene.environment = texture(512, 256, ctx => {
    ctx.fillStyle = '#101522'
    ctx.fillRect(0, 0, 512, 256)
    ctx.fillStyle = '#ffe7c6'
    ctx.fillRect(50, 40, 26, 130)
    ctx.fillRect(316, 50, 54, 100)
    ctx.fillStyle = '#cfdeff'
    ctx.fillRect(168, 35, 80, 50)
    ctx.fillRect(455, 50, 14, 120)
  })
  scene.environment.mapping = THREE.EquirectangularReflectionMapping
  scene.add(new THREE.HemisphereLight(0xfff2eb, 0x5b6080, 0.55))
  for (const [color, intensity, x, y, z] of [
    [0xffe1c2, 2.65, -3, 4, 4], [0xbad6ff, 1.05, 4, 2, 3], [0xffdfa3, 3.1, 2, 3, -3]
  ]) {
    const source = new THREE.DirectionalLight(color, intensity)
    source.position.set(x, y, z)
    scene.add(source)
  }
}

// The supplied GLB is a single static surface. Pose it in stage metres on the GPU.
function animateSpeaker(speaker) {
  const mouth = { value: 0 }, lift = { value: 0 }, nod = { value: 0 }
  speaker.children[0].material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { mouth, lift, nod })
    const shared = `uniform float mouth, lift, nod;
      varying vec2 lipCoord;\n`
    shader.vertexShader = shared + `
      mat2 turn(float angle) {
        float c = cos(angle), s = sin(angle);
        return mat2(c,s,-s,c);
      }
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec3 p = (modelMatrix * vec4(transformed, 1.)).xyz;
      float arm = smoothstep(.14,.29,-p.x) * smoothstep(1.34,1.46,p.y);
      float forearm = smoothstep(.13,.31,p.z);
      arm = max(arm, forearm * smoothstep(.10,.18,-p.x));
      vec2 elbow = vec2(1.51,.20), shoulder = vec2(1.53,-.025);
      p.yz = elbow + turn(-lift * forearm * .48) * (p.yz - elbow);
      p.yz = shoulder + turn(-lift * arm) * (p.yz - shoulder);

      float x = (p.x - .011) / .037;
      float y = p.y - (1.712 + .002*x - .002*x*x);
      float front = smoothstep(.050,.090,p.z);
      float width = 1. - smoothstep(.12,1.,abs(x));
      float lower = 1. - smoothstep(-.0017,.0017,y);
      float jaw = front * lower * (1. - smoothstep(.2,1.96,abs(x))) * smoothstep(-.093,-.022,y);
      float lips = front * width * (1. - smoothstep(.004,.019,abs(y)));
      p.y += mouth * (.0025*lips - .009*jaw - .004*lips*lower);
      p.z -= .0025 * mouth * jaw;
      lipCoord = vec2(x, y + p.y - (modelMatrix * vec4(position,1.)).y);
      if (front < .3) lipCoord.y = 1.;
      float head = smoothstep(1.58,1.69,p.y) * (1. - smoothstep(.10,.16,abs(p.x)));
      vec2 neck = vec2(1.61,-.025);
      p.yz = neck + turn(nod * head) * (p.yz - neck);
      transformed = transpose(mat3(modelMatrix)) * (p - modelMatrix[3].xyz) / (1.94 * 1.94);
    `)
    shader.fragmentShader = shared + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      float gap = mouth * .0065 * max(0., 1. - lipCoord.x*lipCoord.x);
      float edge = abs(lipCoord.y + .0045*mouth);
      float inside = (1. - smoothstep(gap,gap+.0012,edge)) * smoothstep(.0001,.001,gap);
    `).replace('#include <opaque_fragment>', `
      outgoingLight = mix(outgoingLight, vec3(.012,.002,.0025), inside);
      #include <opaque_fragment>
    `)
  }
  return (time, amplitude) => {
    const ease = (a,b) => THREE.MathUtils.smootherstep(time,a,b)
    const gesture = (a,b,c,d) => ease(a,b) - ease(c,d)
    mouth.value = amplitude
    lift.value = -.29 + .04*Math.sin(time*1.8)
      + .20*gesture(4.8,5.6,6.6,7.6) + .15*gesture(17.9,18.6,19.4,20.2)
      + .24*gesture(22.5,23.2,24.2,25.4) + .32*gesture(25.7,26.3,27.1,27.95)
      + .52*gesture(28,28.55,30,31.8)
    nod.value = .024*Math.sin(time*1.9) + .011*Math.sin(time*3.8) + .032*gesture(28.25,28.7,29,29.6)
  }
}

export async function intro() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const { scene: speaker } = await loader.loadAsync(modelURL)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.03, 40)
  // The supplied mesh faces +X, with the feet at y=-0.49045 and the head near x=-0.06.
  speaker.rotation.y = -Math.PI / 2
  speaker.scale.setScalar(1.94)
  speaker.position.set(0, 0.9515, 0.12)
  scene.add(speaker)
  const pose = animateSpeaker(speaker)
  auditorium(scene)
  const left = flag(), right = flag()
  left.root.position.set(-2.03, 0, -0.83)
  right.root.position.set(0.61, 0, -0.98)
  left.root.rotation.y = 0.1
  right.root.rotation.y = -0.1
  for (const { root } of [left, right]) {
    root.scale.setScalar(0.4)
    scene.add(root)
  }

  function update(t, aspect, time = 0, amplitude = 0) {
    pose(time, amplitude)
    left.update(t + 1.7)
    right.update(t)
    camera.aspect = aspect
    const fit = Math.max(1, 1.5 / aspect)
    if (t < 16) {
      const pull = THREE.MathUtils.smootherstep(t, 2.5, 11) - .9 * THREE.MathUtils.smootherstep(t, 11, 14)
      const angle = 0.23 - 0.32 * t / 16
      const distance = (1.05 + 3.95 * pull) * fit
      const x = -0.075 * (1 - pull)
      camera.position.set(x + Math.sin(angle) * distance, 1.72 - 0.39 * pull,
        0.13 + Math.cos(angle) * distance)
      camera.lookAt(x, 1.695 - 0.43 * pull, 0.13)
    } else {
      // Cut to the fly, then ease back along the cloth to reveal the hoist.
      const reveal = 1 - (1 - (t - 16) / 4) ** 2
      const distance = (1.34 + 0.83 * reveal) * fit
      camera.position.set(1.93 - 0.79 * reveal, 1.82 + 0.14 * reveal, -0.89 + distance)
      camera.lookAt(1.39 - 0.075 * reveal, 1.91, -0.89)
    }
    camera.updateProjectionMatrix()
  }

  function dispose() {
    const resources = new Set([scene.environment])
    scene.traverse(object => {
      if (!object.isMesh) return
      resources.add(object.geometry)
      for (const mat of [object.material].flat()) {
        resources.add(mat)
        for (const value of Object.values(mat)) if (value?.isTexture) resources.add(value)
      }
    })
    for (const resource of resources) {
      resource.dispose()
      if (resource.isTexture) resource.image?.close?.()
    }
    scene.environment = null
    scene.clear()
  }

  update(0, camera.aspect)
  return { scene, camera, update, dispose }
}
